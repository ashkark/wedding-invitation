"""Payments API: server-side pricing, Razorpay orders, HMAC verification, and idempotent webhooks."""

from datetime import timedelta, timezone
import json
import secrets
import uuid

from fastapi import APIRouter, Depends, Header, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_current_auth
from app.core.config import get_settings
from app.core.database import get_db, utcnow
from app.core.exceptions import AppException, ForbiddenError, NotFoundError
from app.integrations.payments import get_payment_gateway
from app.models import (
    Coupon,
    CouponRedemption,
    Invitation,
    PaymentOrder,
    PaymentTransaction,
    PaymentWebhook,
    PricingPlan,
    TemplatePricing,
    VideoOrder,
    VideoOrderStatusHistory,
)
from app.schemas.common import APIResponse
from app.schemas.payments import (
    CouponValidateRequest,
    CreatePaymentOrderRequest,
    VerifyPaymentRequest,
)
from app.services.notification_service import create_in_app_notification, dispatch_templated_email

router = APIRouter(prefix="/payments", tags=["Payments"])


def _compute_discount(coupon: Coupon, subtotal_minor: int) -> int:
    now = utcnow()
    if not coupon.is_active:
        raise AppException("Coupon is inactive.")
    if coupon.valid_from:
        vf = coupon.valid_from if coupon.valid_from.tzinfo else coupon.valid_from.replace(tzinfo=timezone.utc)
        if now < vf:
            raise AppException("Coupon is not yet active.")
    if coupon.valid_until:
        vu = coupon.valid_until if coupon.valid_until.tzinfo else coupon.valid_until.replace(tzinfo=timezone.utc)
        if now > vu:
            raise AppException("Coupon has expired.")
    if coupon.max_redemptions is not None and coupon.redemption_count >= coupon.max_redemptions:
        raise AppException("Coupon redemption limit reached.")
    if subtotal_minor < coupon.min_order_minor:
        raise AppException("Order amount does not meet minimum spend for this coupon.")

    if coupon.discount_type == "percentage":
        disc = (subtotal_minor * coupon.discount_value) // 100
        if coupon.max_discount_minor is not None:
            disc = min(disc, coupon.max_discount_minor)
        return min(disc, subtotal_minor)
    return min(coupon.discount_value, subtotal_minor)


def _activate_paid_order(db: Session, po: PaymentOrder) -> None:
    """Fulfill invitation plan or mark video order payment confirmed idempotently."""
    if po.status == "paid":
        return
    po.status = "paid"

    if po.coupon_id:
        coupon = db.get(Coupon, po.coupon_id)
        if coupon:
            coupon.redemption_count += 1
            db.add(
                CouponRedemption(
                    coupon_id=coupon.id,
                    user_id=po.user_id,
                    payment_order_id=po.id,
                    discount_applied_minor=po.discount_minor,
                )
            )

    if po.entity_type == "invitation":
        inv = db.get(Invitation, po.entity_id)
        if inv:
            inv.is_paid = True
            if po.plan_id:
                plan = db.get(PricingPlan, po.plan_id)
                if plan:
                    inv.plan_id = plan.id
                    inv.guest_limit = plan.guest_limit
                    if plan.validity_days:
                        inv.expires_at = utcnow() + timedelta(days=plan.validity_days)
            create_in_app_notification(
                db,
                user_id=po.user_id,
                title="Payment Confirmed — Invitation Unlocked",
                body=f"Payment {po.order_reference} succeeded. You can now publish and export '{inv.title}'.",
                category="payment",
                action_url=f"/builder/{inv.id}",
            )
    elif po.entity_type == "video_order":
        vo = db.get(VideoOrder, po.entity_id)
        if vo:
            prev = vo.status
            vo.payment_status = "paid"
            vo.status = "payment_confirmed"
            db.add(
                VideoOrderStatusHistory(
                    video_order_id=vo.id,
                    from_status=prev,
                    to_status="payment_confirmed",
                    comment=f"Verified payment {po.order_reference}",
                )
            )
            create_in_app_notification(
                db,
                user_id=po.user_id,
                title="Video Order Payment Confirmed",
                body=f"Order {vo.order_number} has entered studio review.",
                category="payment",
                action_url=f"/dashboard/videos/{vo.id}",
            )


@router.get("/plans", response_model=APIResponse[list[dict]])
def list_pricing_plans(db: Session = Depends(get_db)):
    plans = db.scalars(
        select(PricingPlan).where(PricingPlan.is_active.is_(True)).order_by(PricingPlan.amount_minor.asc())
    ).all()
    return APIResponse(
        data=[
            {
                "id": str(p.id),
                "code": p.code,
                "name": p.name,
                "description": p.description,
                "plan_type": p.plan_type,
                "currency": p.currency,
                "amount_minor": p.amount_minor,
                "tax_rate_bps": p.tax_rate_bps,
                "guest_limit": p.guest_limit,
                "allows_mp4_export": p.allows_mp4_export,
                "allows_pdf_export": p.allows_pdf_export,
                "allows_custom_slug": p.allows_custom_slug,
                "validity_days": p.validity_days,
                "features_json": p.features_json,
            }
            for p in plans
        ]
    )


@router.post("/validate-coupon", response_model=APIResponse[dict])
def validate_coupon(payload: CouponValidateRequest, db: Session = Depends(get_db)):
    coupon = db.scalar(select(Coupon).where(Coupon.code == payload.code.strip().upper()))
    if not coupon:
        raise NotFoundError("Coupon code not found.")
    if coupon.applicable_to not in ("all", payload.entity_type):
        raise AppException(f"Coupon is only valid for {coupon.applicable_to} orders.")
    discount = _compute_discount(coupon, payload.subtotal_minor)
    return APIResponse(
        data={
            "code": coupon.code,
            "discount_minor": discount,
            "final_subtotal_minor": max(0, payload.subtotal_minor - discount),
        }
    )


@router.post("/create-order", response_model=APIResponse[dict])
def create_payment_order(
    payload: CreatePaymentOrderRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    idem_key = payload.idempotency_key or f"{auth.user.id}:{payload.entity_type}:{payload.entity_id}:{secrets.token_hex(4)}"
    existing = db.scalar(select(PaymentOrder).where(PaymentOrder.idempotency_key == idem_key))
    if existing:
        settings = get_settings()
        return APIResponse(
            data={
                "payment_order_id": str(existing.id),
                "order_reference": existing.order_reference,
                "gateway_order_id": existing.gateway_order_id,
                "razorpay_key_id": settings.RAZORPAY_KEY_ID,
                "currency": existing.currency,
                "subtotal_minor": existing.subtotal_minor,
                "discount_minor": existing.discount_minor,
                "tax_minor": existing.tax_minor,
                "total_minor": existing.total_minor,
            }
        )

    subtotal_minor = 0
    tax_bps = 1800
    currency = "INR"
    plan = None

    if payload.entity_type == "invitation":
        inv = db.get(Invitation, payload.entity_id)
        if not inv or inv.user_id != auth.user.id:
            raise NotFoundError("Invitation not found.")
        if payload.plan_id:
            plan = db.get(PricingPlan, payload.plan_id)
            if not plan or not plan.is_active:
                raise NotFoundError("Pricing plan not found.")
            subtotal_minor = plan.amount_minor
            tax_bps = plan.tax_rate_bps
            currency = plan.currency
        else:
            tp = db.scalar(
                select(TemplatePricing).where(
                    TemplatePricing.template_id == inv.template_id, TemplatePricing.is_active.is_(True)
                )
            )
            subtotal_minor = (tp.sale_amount_minor or tp.amount_minor) if tp else 149900
    else:
        vo = db.get(VideoOrder, payload.entity_id)
        if not vo or vo.user_id != auth.user.id:
            raise NotFoundError("Video order not found.")
        subtotal_minor = vo.quoted_amount_minor
        currency = vo.currency

    discount_minor = 0
    coupon_id = None
    if payload.coupon_code:
        coupon = db.scalar(select(Coupon).where(Coupon.code == payload.coupon_code.strip().upper()))
        if not coupon:
            raise NotFoundError("Invalid coupon code.")
        discount_minor = _compute_discount(coupon, subtotal_minor)
        coupon_id = coupon.id

    taxable = max(0, subtotal_minor - discount_minor)
    tax_minor = (taxable * tax_bps) // 10000
    total_minor = taxable + tax_minor
    order_ref = f"PRN-ORD-{secrets.token_hex(5).upper()}"

    gateway_order_id = None
    if total_minor > 0:
        gateway = get_payment_gateway()
        gw_order = gateway.create_order(
            amount_minor=total_minor,
            currency=currency,
            receipt=order_ref,
            notes={"entity_type": payload.entity_type, "entity_id": str(payload.entity_id)},
        )
        gateway_order_id = gw_order["id"]

    po = PaymentOrder(
        order_reference=order_ref,
        user_id=auth.user.id,
        entity_type=payload.entity_type,
        entity_id=payload.entity_id,
        plan_id=plan.id if plan else None,
        coupon_id=coupon_id,
        gateway_provider="razorpay",
        gateway_order_id=gateway_order_id,
        currency=currency,
        subtotal_minor=subtotal_minor,
        discount_minor=discount_minor,
        tax_minor=tax_minor,
        total_minor=total_minor,
        status="pending" if total_minor > 0 else "created",
        idempotency_key=idem_key,
    )
    db.add(po)
    db.flush()

    if total_minor == 0:
        _activate_paid_order(db, po)

    db.commit()
    settings = get_settings()
    return APIResponse(
        message="Payment order created.",
        data={
            "payment_order_id": str(po.id),
            "order_reference": po.order_reference,
            "gateway_order_id": po.gateway_order_id,
            "razorpay_key_id": settings.RAZORPAY_KEY_ID,
            "currency": po.currency,
            "subtotal_minor": po.subtotal_minor,
            "discount_minor": po.discount_minor,
            "tax_minor": po.tax_minor,
            "total_minor": po.total_minor,
            "status": po.status,
        },
    )


@router.post("/verify", response_model=APIResponse[dict])
def verify_payment(
    payload: VerifyPaymentRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    po = db.get(PaymentOrder, payload.payment_order_id)
    if not po or po.user_id != auth.user.id:
        raise NotFoundError("Payment order not found.")
    if po.gateway_order_id != payload.razorpay_order_id:
        raise ForbiddenError("Razorpay order mismatch.")

    gateway = get_payment_gateway()
    is_valid = gateway.verify_payment_signature(
        order_id=payload.razorpay_order_id,
        payment_id=payload.razorpay_payment_id,
        signature=payload.razorpay_signature,
    )
    if not is_valid:
        db.add(
            PaymentTransaction(
                payment_order_id=po.id,
                gateway_payment_id=payload.razorpay_payment_id,
                gateway_signature=payload.razorpay_signature,
                payment_method=payload.payment_method,
                amount_minor=po.total_minor,
                currency=po.currency,
                status="failed",
                failure_reason="Invalid Razorpay HMAC signature.",
            )
        )
        po.status = "failed"
        db.commit()
        raise ForbiddenError("Payment signature verification failed.")

    existing_tx = db.scalar(
        select(PaymentTransaction).where(PaymentTransaction.gateway_payment_id == payload.razorpay_payment_id)
    )
    if not existing_tx:
        db.add(
            PaymentTransaction(
                payment_order_id=po.id,
                gateway_payment_id=payload.razorpay_payment_id,
                gateway_signature=payload.razorpay_signature,
                payment_method=payload.payment_method,
                amount_minor=po.total_minor,
                currency=po.currency,
                status="captured",
            )
        )
    _activate_paid_order(db, po)
    dispatch_templated_email(
        db,
        user_id=auth.user.id,
        recipient_email=auth.user.email,
        template_code="payment_success",
        variables={
            "full_name": auth.user.full_name,
            "order_reference": po.order_reference,
            "amount_display": f"{po.currency} {po.total_minor / 100:.2f}",
        },
        fallback_subject=f"Payment Receipt: {po.order_reference}",
        fallback_html="<p>Dear {{full_name}}, your payment of <strong>{{amount_display}}</strong> for {{order_reference}} is confirmed.</p>",
    )
    db.commit()
    return APIResponse(
        message="Payment verified and service activated.",
        data={"order_reference": po.order_reference, "status": po.status},
    )


@router.post("/webhooks/razorpay", response_model=APIResponse[dict])
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str | None = Header(default=None),
    x_razorpay_event_id: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    raw_body = await request.body()
    gateway = get_payment_gateway()
    verified = bool(
        x_razorpay_signature
        and gateway.verify_webhook_signature(payload=raw_body, signature=x_razorpay_signature)
    )
    if not verified:
        raise ForbiddenError("Invalid Razorpay webhook signature.")

    data = json.loads(raw_body.decode("utf-8"))
    event_id = x_razorpay_event_id or data.get("id") or f"evt_{secrets.token_hex(8)}"
    event_type = data.get("event", "unknown")

    # Idempotency guard against duplicate webhook deliveries
    existing_wh = db.scalar(select(PaymentWebhook).where(PaymentWebhook.event_id == event_id))
    if existing_wh:
        return APIResponse(message="Duplicate webhook ignored.", data={"idempotent": True})

    wh = PaymentWebhook(
        provider="razorpay",
        event_id=event_id,
        event_type=event_type,
        signature_verified=True,
        processed=False,
        payload=data,
    )
    db.add(wh)
    db.flush()

    payment_entity = (data.get("payload") or {}).get("payment", {}).get("entity", {})
    gw_order_id = payment_entity.get("order_id")
    gw_payment_id = payment_entity.get("id")

    if gw_order_id:
        po = db.scalar(select(PaymentOrder).where(PaymentOrder.gateway_order_id == gw_order_id))
        if po:
            if event_type == "payment.captured":
                if gw_payment_id and not db.scalar(
                    select(PaymentTransaction).where(PaymentTransaction.gateway_payment_id == gw_payment_id)
                ):
                    db.add(
                        PaymentTransaction(
                            payment_order_id=po.id,
                            gateway_payment_id=gw_payment_id,
                            payment_method=payment_entity.get("method"),
                            amount_minor=payment_entity.get("amount", po.total_minor),
                            currency=payment_entity.get("currency", po.currency),
                            status="captured",
                            raw_payload=payment_entity,
                        )
                    )
                _activate_paid_order(db, po)
            elif event_type == "payment.failed":
                po.status = "failed"
                db.add(
                    PaymentTransaction(
                        payment_order_id=po.id,
                        gateway_payment_id=gw_payment_id,
                        payment_method=payment_entity.get("method"),
                        amount_minor=po.total_minor,
                        currency=po.currency,
                        status="failed",
                        failure_reason=payment_entity.get("error_description") or "Gateway failure",
                        raw_payload=payment_entity,
                    )
                )

    wh.processed = True
    db.commit()
    return APIResponse(message="Webhook processed.", data={"event_id": event_id, "processed": True})


@router.get("/history", response_model=APIResponse[list[dict]])
def payment_history(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    orders = db.scalars(
        select(PaymentOrder)
        .where(PaymentOrder.user_id == auth.user.id)
        .order_by(PaymentOrder.created_at.desc())
    ).all()
    return APIResponse(
        data=[
            {
                "id": str(o.id),
                "order_reference": o.order_reference,
                "entity_type": o.entity_type,
                "entity_id": str(o.entity_id),
                "currency": o.currency,
                "subtotal_minor": o.subtotal_minor,
                "discount_minor": o.discount_minor,
                "tax_minor": o.tax_minor,
                "total_minor": o.total_minor,
                "status": o.status,
                "gateway_order_id": o.gateway_order_id,
                "created_at": o.created_at.isoformat(),
            }
            for o in orders
        ]
    )
