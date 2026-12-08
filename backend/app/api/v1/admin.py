"""RBAC-Protected Admin Studio APIs covering Dashboard, Templates, Videos, Orders, Payments, CMS, RBAC & Audit."""

from collections import defaultdict
import csv
from datetime import timedelta
import io
import secrets
from typing import Any
import uuid

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import AuthContext, require_any_admin, require_permission
from app.core.config import get_settings
from app.core.database import get_db, utcnow
from app.core.exceptions import AppException, ConflictError, NotFoundError
from app.core.security import validate_upload_content
from app.integrations.payments import get_payment_gateway
from app.integrations.storage import build_storage_key, get_storage_provider
from app.models import (
    ApplicationSetting,
    AuditLog,
    Banner,
    Coupon,
    Invitation,
    Notification,
    NotificationTemplate,
    PaymentOrder,
    PricingPlan,
    Refund,
    Role,
    SupportMessage,
    SupportTicket,
    Template,
    TemplateAsset,
    TemplateCategory,
    TemplateColourPalette,
    TemplatePricing,
    TemplateRegionalMapping,
    User,
    UserRole,
    VideoCategory,
    VideoDelivery,
    VideoOrder,
    VideoOrderNote,
    VideoOrderStatusHistory,
    VideoPricing,
    VideoTemplate,
    WebsiteContent,
)
from app.schemas.common import APIResponse
from app.services.notification_service import (
    create_in_app_notification,
    dispatch_templated_email,
    dispatch_whatsapp_notification,
)
from app.services.rbac_service import assign_role_to_user, record_audit_log
from app.services.template_artwork import generate_template_svg_bundle

router = APIRouter(prefix="/admin", tags=["Admin Studio"])


# --- Request Schemas ---
class AdminTemplateUpsert(BaseModel):
    code: str
    name: str
    slug: str
    description: str
    category_id: uuid.UUID
    subcategory: str | None = None
    country: str = "India"
    state: str | None = None
    region: str | None = None
    religion: str | None = "Hindu"
    community: str | None = "Indian"
    tradition_type: str = "traditional"
    luxury_tier: str = "luxury"
    orientation: str = "portrait"
    is_premium: bool = True
    is_featured: bool = False
    is_active: bool = True
    display_order: int = 100
    price_minor: int = 149900
    supported_sections: list[str] = ["hero", "couple", "family", "countdown", "events", "gallery", "maps", "rsvp", "wishes", "gift"]
    design_config: dict[str, Any] = {}
    palette: dict[str, str] = {
        "name": "Signature Forest & Gold",
        "primary_hex": "#173F35",
        "secondary_hex": "#F8F5EF",
        "accent_hex": "#C6A66B",
        "background_hex": "#FCF9F3",
        "text_hex": "#292B29",
    }


class AdminCategoryUpsert(BaseModel):
    slug: str
    name: str
    group_type: str = "indian_traditional"
    description: str | None = None
    display_order: int = 0
    is_active: bool = True


class AdminVideoUpsert(BaseModel):
    code: str
    slug: str
    title: str
    description: str
    category_id: uuid.UUID
    duration_seconds: int = 45
    orientation: str = "portrait"
    resolution: str = "1080p"
    thumbnail_url: str
    sample_video_url: str
    is_featured: bool = False
    is_active: bool = True
    price_minor: int = 399900


class AdminVideoOrderStatusUpdate(BaseModel):
    status: str
    assigned_to_user_id: uuid.UUID | None = None
    quoted_amount_minor: int | None = None
    comment: str | None = None


class AdminVideoNoteRequest(BaseModel):
    note_text: str = Field(min_length=1, max_length=2000)
    is_internal: bool = True


class AdminCouponUpsert(BaseModel):
    code: str
    description: str | None = None
    discount_type: str = "percentage"
    discount_value: int
    max_discount_minor: int | None = None
    min_order_minor: int = 0
    applicable_to: str = "all"
    max_redemptions: int | None = None
    is_active: bool = True


class AdminPlanUpsert(BaseModel):
    code: str
    name: str
    description: str
    plan_type: str = "invitation"
    currency: str = "INR"
    amount_minor: int
    tax_rate_bps: int = 1800
    guest_limit: int = 300
    allows_mp4_export: bool = True
    allows_pdf_export: bool = True
    allows_custom_slug: bool = True
    validity_days: int | None = None
    features_json: list[str] = []
    is_active: bool = True


class AdminRefundRequest(BaseModel):
    amount_minor: int = Field(gt=0)
    reason: str = Field(min_length=3, max_length=400)


class AdminCMSUpdate(BaseModel):
    section_key: str
    title: str
    subtitle: str | None = None
    content_json: dict[str, Any]
    is_published: bool = True


class AdminBannerCreate(BaseModel):
    slug: str
    title: str
    subtitle: str | None = None
    cta_label: str | None = None
    cta_url: str | None = None
    placement: str = "homepage_top"
    is_active: bool = True


class AssignRoleRequest(BaseModel):
    user_id: uuid.UUID
    role_name: str


# --- 1. Dashboard & Analytics ---
@router.get("/dashboard", response_model=APIResponse[dict])
def admin_dashboard(auth: AuthContext = Depends(require_any_admin), db: Session = Depends(get_db)):
    total_users = db.scalar(select(func.count()).select_from(User).where(User.deleted_at.is_(None))) or 0
    total_invites = db.scalar(select(func.count()).select_from(Invitation).where(Invitation.deleted_at.is_(None))) or 0
    published_invites = db.scalar(
        select(func.count()).select_from(Invitation).where(Invitation.status == "published", Invitation.deleted_at.is_(None))
    ) or 0
    total_templates = db.scalar(select(func.count()).select_from(Template).where(Template.deleted_at.is_(None))) or 0
    total_video_orders = db.scalar(select(func.count()).select_from(VideoOrder).where(VideoOrder.deleted_at.is_(None))) or 0
    pending_video_orders = db.scalar(
        select(func.count()).select_from(VideoOrder).where(
            VideoOrder.status.notin_(["delivered", "completed", "cancelled", "refunded"]),
            VideoOrder.deleted_at.is_(None),
        )
    ) or 0
    completed_videos = db.scalar(
        select(func.count()).select_from(VideoOrder).where(VideoOrder.status.in_(["delivered", "completed"]))
    ) or 0

    paid_orders = db.scalars(select(PaymentOrder).where(PaymentOrder.status == "paid")).all()
    total_revenue_minor = sum(p.total_minor for p in paid_orders)
    invitation_sales = sum(1 for p in paid_orders if p.entity_type == "invitation")
    pending_payments = db.scalar(select(func.count()).select_from(PaymentOrder).where(PaymentOrder.status == "pending")) or 0
    failed_payments = db.scalar(select(func.count()).select_from(PaymentOrder).where(PaymentOrder.status == "failed")) or 0

    monthly_buckets: dict[str, int] = defaultdict(int)
    for po in paid_orders:
        monthly_buckets[po.created_at.strftime("%Y-%m")] += po.total_minor
    monthly_chart = [{"month": k, "revenue_minor": v} for k, v in sorted(monthly_buckets.items())]

    recent_users = db.scalars(
        select(User).where(User.deleted_at.is_(None)).order_by(desc(User.created_at)).limit(5)
    ).all()
    recent_purchases = db.scalars(select(PaymentOrder).order_by(desc(PaymentOrder.created_at)).limit(5)).all()
    popular_templates = db.scalars(
        select(Template).where(Template.deleted_at.is_(None)).order_by(desc(Template.popularity_score)).limit(5)
    ).all()

    return APIResponse(
        data={
            "kpis": {
                "total_registered_users": total_users,
                "total_invitations": total_invites,
                "published_invitations": published_invites,
                "total_templates": total_templates,
                "total_revenue_minor": total_revenue_minor,
                "invitation_sales": invitation_sales,
                "video_orders": total_video_orders,
                "pending_video_orders": pending_video_orders,
                "completed_videos": completed_videos,
                "pending_payments": pending_payments,
                "failed_payments": failed_payments,
            },
            "monthly_revenue": monthly_chart,
            "popular_templates": [{"name": t.name, "slug": t.slug, "popularity_score": t.popularity_score} for t in popular_templates],
            "recent_registrations": [{"email": u.email, "full_name": u.full_name, "created_at": u.created_at.isoformat()} for u in recent_users],
            "recent_purchases": [{"order_reference": p.order_reference, "total_minor": p.total_minor, "status": p.status} for p in recent_purchases],
        }
    )


# --- 2. Template Management ---
@router.get("/templates", response_model=APIResponse[list[dict]])
def admin_list_templates(
    q: str | None = None,
    auth: AuthContext = Depends(require_permission("templates:read")),
    db: Session = Depends(get_db),
):
    stmt = select(Template).where(Template.deleted_at.is_(None)).options(selectinload(Template.category), selectinload(Template.pricing))
    if q:
        stmt = stmt.where(or_(Template.name.ilike(f"%{q}%"), Template.code.ilike(f"%{q}%")))
    rows = db.scalars(stmt.order_by(Template.display_order.asc())).all()
    return APIResponse(
        data=[
            {
                "id": str(t.id),
                "code": t.code,
                "slug": t.slug,
                "name": t.name,
                "category_name": t.category.name if t.category else "",
                "country": t.country,
                "state": t.state,
                "is_premium": t.is_premium,
                "is_featured": t.is_featured,
                "is_active": t.is_active,
                "thumbnail_url": t.thumbnail_url,
                "price_minor": t.pricing[0].amount_minor if t.pricing else 0,
            }
            for t in rows
        ]
    )


@router.post("/templates", response_model=APIResponse[dict])
def admin_create_template(
    payload: AdminTemplateUpsert,
    request: Request,
    auth: AuthContext = Depends(require_permission("templates:write")),
    db: Session = Depends(get_db),
):
    if db.scalar(select(Template).where(or_(Template.slug == payload.slug, Template.code == payload.code))):
        raise ConflictError("Template code or slug already exists.")
    storage = get_storage_provider()
    spec = {
        "code": payload.code,
        "name": payload.name,
        "state": payload.state,
        "region": payload.region,
        "country": payload.country,
        "palette": payload.palette,
        "design_config": payload.design_config or {"motif": "botanical_wreath", "border_style": "double_royal"},
    }
    svg_bundle = generate_template_svg_bundle(spec)
    urls = {}
    keys = {}
    for atype, data in svg_bundle.items():
        key = f"templates/{payload.slug}/{atype}.svg"
        storage.upload_bytes(bucket_kind="public", key=key, data=data, content_type="image/svg+xml")
        keys[atype] = key
        urls[atype] = storage.get_public_url(key)

    tpl = Template(
        code=payload.code,
        slug=payload.slug,
        name=payload.name,
        description=payload.description,
        category_id=payload.category_id,
        subcategory=payload.subcategory,
        country=payload.country,
        state=payload.state,
        region=payload.region,
        tradition_type=payload.tradition_type,
        luxury_tier=payload.luxury_tier,
        orientation=payload.orientation,
        is_premium=payload.is_premium,
        is_featured=payload.is_featured,
        is_active=payload.is_active,
        display_order=payload.display_order,
        supported_sections=payload.supported_sections,
        design_config=spec["design_config"],
        thumbnail_url=urls["thumbnail"],
        preview_desktop_url=urls["desktop_preview"],
        preview_mobile_url=urls["mobile_preview"],
    )
    db.add(tpl)
    db.flush()
    for i, (atype, k) in enumerate(keys.items()):
        db.add(TemplateAsset(template_id=tpl.id, asset_type=atype, storage_key=k, public_url=urls[atype], display_order=i))
    db.add(TemplateColourPalette(template_id=tpl.id, is_default=True, **payload.palette))
    db.add(TemplateRegionalMapping(template_id=tpl.id, country=payload.country, state=payload.state, region=payload.region, community=payload.community, religion=payload.religion))
    db.add(TemplatePricing(template_id=tpl.id, currency="INR", amount_minor=payload.price_minor))
    record_audit_log(
        db,
        actor=auth.user,
        action="template.create",
        entity_type="template",
        entity_id=str(tpl.id),
        after_state={"slug": tpl.slug, "name": tpl.name},
        ip_address=request.client.host if request.client else None,
        summary=f"Created template {tpl.name}",
    )
    db.commit()
    return APIResponse(message="Template created.", data={"id": str(tpl.id), "slug": tpl.slug, "thumbnail_url": tpl.thumbnail_url})


@router.put("/templates/{template_id}", response_model=APIResponse[dict])
def admin_update_template(
    template_id: uuid.UUID,
    payload: dict[str, Any],
    request: Request,
    auth: AuthContext = Depends(require_permission("templates:write")),
    db: Session = Depends(get_db),
):
    tpl = db.get(Template, template_id)
    if not tpl or tpl.deleted_at is not None:
        raise NotFoundError("Template not found.")
    before = {"name": tpl.name, "is_active": tpl.is_active, "is_featured": tpl.is_featured}
    for field in ("name", "description", "is_active", "is_featured", "is_premium", "display_order", "design_config", "supported_sections"):
        if field in payload:
            setattr(tpl, field, payload[field])
    if "price_minor" in payload:
        pr = db.scalar(select(TemplatePricing).where(TemplatePricing.template_id == tpl.id))
        if pr:
            pr.amount_minor = int(payload["price_minor"])
    record_audit_log(
        db,
        actor=auth.user,
        action="template.update",
        entity_type="template",
        entity_id=str(tpl.id),
        before_state=before,
        after_state={"name": tpl.name, "is_active": tpl.is_active},
        ip_address=request.client.host if request.client else None,
        summary=f"Updated template {tpl.name}",
    )
    db.commit()
    return APIResponse(message="Template updated.", data={"id": str(tpl.id), "is_active": tpl.is_active})


@router.post("/templates/{template_id}/assets", response_model=APIResponse[dict])
async def admin_upload_template_asset(
    template_id: uuid.UUID,
    asset_type: str = Form(...),
    file: UploadFile = File(...),
    auth: AuthContext = Depends(require_permission("templates:write")),
    db: Session = Depends(get_db),
):
    tpl = db.get(Template, template_id)
    if not tpl:
        raise NotFoundError("Template not found.")
    raw = await file.read()
    settings = get_settings()
    try:
        validate_upload_content(raw, file.content_type or "image/svg+xml", settings.max_upload_size_bytes)
    except ValueError as exc:
        raise AppException(str(exc), status_code=400) from exc

    storage = get_storage_provider()
    key = build_storage_key(f"templates/{tpl.slug}", file.filename or f"{asset_type}.svg")
    storage.upload_bytes(bucket_kind="public", key=key, data=raw, content_type=file.content_type or "image/svg+xml")
    public_url = storage.get_public_url(key)
    db.add(TemplateAsset(template_id=tpl.id, asset_type=asset_type, storage_key=key, public_url=public_url, mime_type=file.content_type or "image/svg+xml"))
    if asset_type == "thumbnail":
        tpl.thumbnail_url = public_url
    elif asset_type == "desktop_preview":
        tpl.preview_desktop_url = public_url
    elif asset_type == "mobile_preview":
        tpl.preview_mobile_url = public_url
    db.commit()
    return APIResponse(message="Template asset uploaded.", data={"public_url": public_url, "asset_type": asset_type})


@router.delete("/templates/{template_id}", response_model=APIResponse[dict])
def admin_delete_template(
    template_id: uuid.UUID,
    auth: AuthContext = Depends(require_permission("templates:write")),
    db: Session = Depends(get_db),
):
    tpl = db.get(Template, template_id)
    if not tpl:
        raise NotFoundError("Template not found.")
    tpl.deleted_at = utcnow()
    tpl.is_active = False
    db.commit()
    return APIResponse(message="Template archived.", data={"deleted": True})


@router.post("/template-categories", response_model=APIResponse[dict])
def admin_create_template_category(
    payload: AdminCategoryUpsert,
    auth: AuthContext = Depends(require_permission("templates:write")),
    db: Session = Depends(get_db),
):
    cat = TemplateCategory(**payload.model_dump())
    db.add(cat)
    db.commit()
    return APIResponse(message="Category created.", data={"id": str(cat.id), "slug": cat.slug})


# --- 3. Video Catalog & 14-Stage Production Workflow ---
@router.post("/videos", response_model=APIResponse[dict])
def admin_create_video(
    payload: AdminVideoUpsert,
    auth: AuthContext = Depends(require_permission("videos:produce")),
    db: Session = Depends(get_db),
):
    vt = VideoTemplate(
        code=payload.code,
        slug=payload.slug,
        title=payload.title,
        description=payload.description,
        category_id=payload.category_id,
        duration_seconds=payload.duration_seconds,
        orientation=payload.orientation,
        resolution=payload.resolution,
        thumbnail_url=payload.thumbnail_url,
        sample_video_url=payload.sample_video_url,
        is_featured=payload.is_featured,
        is_active=payload.is_active,
    )
    db.add(vt)
    db.flush()
    db.add(
        VideoPricing(
            video_template_id=vt.id,
            package_name="Signature Custom",
            currency="INR",
            amount_minor=payload.price_minor,
            delivery_days=4,
            revisions_included=2,
            features_json=["Full HD / 4K Export", "Custom Names & Music", "2 Revisions"],
        )
    )
    record_audit_log(db, actor=auth.user, action="video.create", entity_type="video_template", entity_id=str(vt.id), summary=f"Created video {vt.title}")
    db.commit()
    return APIResponse(message="Wedding video template added.", data={"id": str(vt.id), "slug": vt.slug})


@router.post("/video-categories", response_model=APIResponse[dict])
def admin_create_video_category(
    payload: dict[str, Any],
    auth: AuthContext = Depends(require_permission("videos:produce")),
    db: Session = Depends(get_db),
):
    cat = VideoCategory(slug=payload["slug"], name=payload["name"], description=payload.get("description"))
    db.add(cat)
    db.commit()
    return APIResponse(data={"id": str(cat.id), "slug": cat.slug})


@router.get("/video-orders", response_model=APIResponse[list[dict]])
def admin_list_video_orders(
    status: str | None = None,
    auth: AuthContext = Depends(require_permission("videos:read")),
    db: Session = Depends(get_db),
):
    stmt = (
        select(VideoOrder)
        .where(VideoOrder.deleted_at.is_(None))
        .options(
            selectinload(VideoOrder.video_template),
            selectinload(VideoOrder.details),
            selectinload(VideoOrder.photos),
            selectinload(VideoOrder.deliveries),
        )
        .order_by(desc(VideoOrder.created_at))
    )
    if status:
        stmt = stmt.where(VideoOrder.status == status)
    orders = db.scalars(stmt).all()
    return APIResponse(
        data=[
            {
                "id": str(o.id),
                "order_number": o.order_number,
                "status": o.status,
                "payment_status": o.payment_status,
                "quoted_amount_minor": o.quoted_amount_minor,
                "currency": o.currency,
                "revision_count": o.revision_count,
                "video_title": o.video_template.title if o.video_template else "",
                "couple": f"{o.details.bride_name} & {o.details.groom_name}" if o.details else "",
                "customer_email": o.details.customer_email if o.details else "",
                "customer_whatsapp": o.details.customer_whatsapp if o.details else "",
                "photo_count": len(o.photos),
                "created_at": o.created_at.isoformat(),
            }
            for o in orders
        ]
    )


@router.patch("/video-orders/{order_id}/status", response_model=APIResponse[dict])
def admin_update_video_order_status(
    order_id: uuid.UUID,
    payload: AdminVideoOrderStatusUpdate,
    request: Request,
    auth: AuthContext = Depends(require_permission("videos:produce")),
    db: Session = Depends(get_db),
):
    order = db.scalar(select(VideoOrder).where(VideoOrder.id == order_id).options(selectinload(VideoOrder.details)))
    if not order:
        raise NotFoundError("Video order not found.")
    prev = order.status
    order.status = payload.status
    if payload.assigned_to_user_id is not None:
        order.assigned_to_user_id = payload.assigned_to_user_id
    if payload.quoted_amount_minor is not None:
        order.quoted_amount_minor = payload.quoted_amount_minor
    db.add(
        VideoOrderStatusHistory(
            video_order_id=order.id,
            from_status=prev,
            to_status=payload.status,
            changed_by=auth.user.id,
            comment=payload.comment,
        )
    )
    create_in_app_notification(
        db,
        user_id=order.user_id,
        title=f"Video Order {order.order_number} Updated",
        body=f"Status is now: {payload.status.replace('_', ' ').title()}",
        category="video_order",
        action_url=f"/dashboard/videos/{order.id}",
    )
    if order.details:
        dispatch_templated_email(
            db,
            user_id=order.user_id,
            recipient_email=order.details.customer_email,
            template_code="video_status_updated",
            variables={"order_number": order.order_number, "status": payload.status},
            fallback_subject=f"Video Order {order.order_number} Update",
            fallback_html="<p>Your video order <strong>{{order_number}}</strong> moved to status <strong>{{status}}</strong>.</p>",
        )
    record_audit_log(
        db,
        actor=auth.user,
        action="video_order.status_update",
        entity_type="video_order",
        entity_id=str(order.id),
        before_state={"status": prev},
        after_state={"status": payload.status},
        ip_address=request.client.host if request.client else None,
        summary=f"Order {order.order_number}: {prev} -> {payload.status}",
    )
    db.commit()
    return APIResponse(message="Order status updated.", data={"status": order.status})


@router.post("/video-orders/{order_id}/notes", response_model=APIResponse[dict])
def admin_add_video_order_note(
    order_id: uuid.UUID,
    payload: AdminVideoNoteRequest,
    auth: AuthContext = Depends(require_permission("videos:produce")),
    db: Session = Depends(get_db),
):
    order = db.get(VideoOrder, order_id)
    if not order:
        raise NotFoundError("Video order not found.")
    note = VideoOrderNote(
        video_order_id=order.id,
        author_id=auth.user.id,
        is_internal=payload.is_internal,
        note_text=payload.note_text,
    )
    db.add(note)
    db.commit()
    return APIResponse(message="Note saved.", data={"id": str(note.id)})


@router.post("/video-orders/{order_id}/deliveries", response_model=APIResponse[dict])
async def admin_deliver_video(
    order_id: uuid.UUID,
    delivery_type: str = Form(default="final"),  # preview | final
    delivery_message: str = Form(default="Your bespoke wedding video is ready!"),
    expiry_days: int = Form(default=30),
    file: UploadFile = File(...),
    auth: AuthContext = Depends(require_permission("videos:produce")),
    db: Session = Depends(get_db),
):
    order = db.scalar(select(VideoOrder).where(VideoOrder.id == order_id).options(selectinload(VideoOrder.details)))
    if not order:
        raise NotFoundError("Video order not found.")
    raw = await file.read()
    storage = get_storage_provider()
    key = build_storage_key(f"video_orders/{order.id}/deliveries/{delivery_type}", file.filename or "video.mp4")
    storage.upload_bytes(bucket_kind="private", key=key, data=raw, content_type=file.content_type or "video/mp4")

    deliv = VideoDelivery(
        video_order_id=order.id,
        delivery_type=delivery_type,
        storage_key=key,
        delivery_message=delivery_message,
        download_expires_at=utcnow() + timedelta(days=expiry_days),
        email_sent=True,
        whatsapp_sent=True,
        delivered_by=auth.user.id,
    )
    db.add(deliv)
    prev = order.status
    order.status = "customer_preview_ready" if delivery_type == "preview" else "delivered"
    db.add(
        VideoOrderStatusHistory(
            video_order_id=order.id,
            from_status=prev,
            to_status=order.status,
            changed_by=auth.user.id,
            comment=f"Uploaded {delivery_type} video delivery.",
        )
    )
    signed_url = storage.create_signed_download_url(key, expires_in=expiry_days * 86400)
    if order.details:
        dispatch_templated_email(
            db,
            user_id=order.user_id,
            recipient_email=order.details.customer_email,
            template_code="final_video_delivered" if delivery_type == "final" else "video_preview_ready",
            variables={"order_number": order.order_number, "download_url": signed_url, "message": delivery_message},
            fallback_subject=f"Your Wedding Video {delivery_type.title()} Is Ready ({order.order_number})",
            fallback_html="<p>{{message}}</p><p><a href='{{download_url}}'>Download Secure Video</a></p>",
        )
        dispatch_whatsapp_notification(
            db,
            user_id=order.user_id,
            recipient_phone=order.details.customer_whatsapp,
            template_code="video_delivery",
            variables=[order.order_number, delivery_type, signed_url],
        )
    create_in_app_notification(
        db,
        user_id=order.user_id,
        title=f"Wedding Video {delivery_type.title()} Ready",
        body=delivery_message,
        category="video_delivery",
        action_url=f"/dashboard/videos/{order.id}",
    )
    db.commit()
    return APIResponse(
        message="Video delivered and customer notified.",
        data={"delivery_id": str(deliv.id), "download_url": signed_url, "status": order.status},
    )


# --- 4. Customers, Invitations, Payments, Refunds, Coupons, Reports ---
@router.get("/customers", response_model=APIResponse[list[dict]])
def admin_list_customers(
    q: str | None = None,
    auth: AuthContext = Depends(require_permission("customers:read")),
    db: Session = Depends(get_db),
):
    stmt = select(User).where(User.deleted_at.is_(None)).order_by(desc(User.created_at))
    if q:
        stmt = stmt.where(or_(User.email.ilike(f"%{q}%"), User.full_name.ilike(f"%{q}%")))
    users = db.scalars(stmt.limit(100)).all()
    return APIResponse(
        data=[
            {
                "id": str(u.id),
                "email": u.email,
                "full_name": u.full_name,
                "phone": u.phone,
                "is_active": u.is_active,
                "is_suspended": u.is_suspended,
                "created_at": u.created_at.isoformat(),
            }
            for u in users
        ]
    )


@router.patch("/customers/{customer_id}/status", response_model=APIResponse[dict])
def admin_toggle_customer_status(
    customer_id: uuid.UUID,
    is_suspended: bool,
    auth: AuthContext = Depends(require_permission("customers:write")),
    db: Session = Depends(get_db),
):
    user = db.get(User, customer_id)
    if not user:
        raise NotFoundError("Customer not found.")
    user.is_suspended = is_suspended
    record_audit_log(
        db,
        actor=auth.user,
        action="customer.suspend_toggle",
        entity_type="user",
        entity_id=str(user.id),
        after_state={"is_suspended": is_suspended},
        summary=f"{'Suspended' if is_suspended else 'Reactivated'} {user.email}",
    )
    db.commit()
    return APIResponse(message="Customer status updated.", data={"is_suspended": user.is_suspended})


@router.get("/invitations", response_model=APIResponse[list[dict]])
def admin_list_invitations(
    auth: AuthContext = Depends(require_permission("invitations:manage")),
    db: Session = Depends(get_db),
):
    invs = db.scalars(select(Invitation).where(Invitation.deleted_at.is_(None)).order_by(desc(Invitation.created_at)).limit(100)).all()
    return APIResponse(
        data=[
            {
                "id": str(i.id),
                "slug": i.slug,
                "title": i.title,
                "status": i.status,
                "is_paid": i.is_paid,
                "view_count": i.view_count,
                "created_at": i.created_at.isoformat(),
            }
            for i in invs
        ]
    )


@router.get("/payments", response_model=APIResponse[list[dict]])
def admin_list_payments(
    auth: AuthContext = Depends(require_permission("payments:read")),
    db: Session = Depends(get_db),
):
    orders = db.scalars(select(PaymentOrder).order_by(desc(PaymentOrder.created_at)).limit(100)).all()
    return APIResponse(
        data=[
            {
                "id": str(p.id),
                "order_reference": p.order_reference,
                "entity_type": p.entity_type,
                "currency": p.currency,
                "total_minor": p.total_minor,
                "status": p.status,
                "gateway_order_id": p.gateway_order_id,
                "created_at": p.created_at.isoformat(),
            }
            for p in orders
        ]
    )


@router.post("/payments/{payment_order_id}/refund", response_model=APIResponse[dict])
def admin_refund_payment(
    payment_order_id: uuid.UUID,
    payload: AdminRefundRequest,
    auth: AuthContext = Depends(require_permission("payments:refund")),
    db: Session = Depends(get_db),
):
    po = db.scalar(
        select(PaymentOrder).where(PaymentOrder.id == payment_order_id).options(selectinload(PaymentOrder.transactions))
    )
    if not po:
        raise NotFoundError("Payment order not found.")
    gw_refund_id = f"rfnd_local_{secrets.token_hex(4)}"
    captured_tx = next((t for t in po.transactions if t.status == "captured" and t.gateway_payment_id), None)
    if captured_tx and get_settings().RAZORPAY_KEY_ID:
        try:
            gw_resp = get_payment_gateway().create_refund(
                payment_id=captured_tx.gateway_payment_id,
                amount_minor=payload.amount_minor,
                notes={"reason": payload.reason},
            )
            gw_refund_id = gw_resp.get("id", gw_refund_id)
        except Exception:
            pass
    ref = Refund(
        payment_order_id=po.id,
        gateway_refund_id=gw_refund_id,
        amount_minor=payload.amount_minor,
        reason=payload.reason,
        status="processed",
        initiated_by=auth.user.id,
    )
    po.status = "refunded"
    db.add(ref)
    record_audit_log(
        db,
        actor=auth.user,
        action="payment.refund",
        entity_type="payment_order",
        entity_id=str(po.id),
        after_state={"refund_minor": payload.amount_minor, "reason": payload.reason},
        summary=f"Refunded {po.order_reference}",
    )
    db.commit()
    return APIResponse(message="Refund recorded.", data={"refund_id": str(ref.id), "status": ref.status})


@router.get("/coupons", response_model=APIResponse[list[dict]])
def admin_list_coupons(auth: AuthContext = Depends(require_permission("payments:read")), db: Session = Depends(get_db)):
    rows = db.scalars(select(Coupon).order_by(desc(Coupon.created_at))).all()
    return APIResponse(
        data=[
            {
                "id": str(c.id),
                "code": c.code,
                "discount_type": c.discount_type,
                "discount_value": c.discount_value,
                "redemption_count": c.redemption_count,
                "is_active": c.is_active,
            }
            for c in rows
        ]
    )


@router.post("/coupons", response_model=APIResponse[dict])
def admin_create_coupon(
    payload: AdminCouponUpsert,
    auth: AuthContext = Depends(require_permission("payments:refund")),
    db: Session = Depends(get_db),
):
    c = Coupon(**payload.model_dump())
    c.code = c.code.strip().upper()
    db.add(c)
    db.commit()
    return APIResponse(message="Coupon created.", data={"id": str(c.id), "code": c.code})


@router.post("/pricing-plans", response_model=APIResponse[dict])
def admin_create_pricing_plan(
    payload: AdminPlanUpsert,
    auth: AuthContext = Depends(require_permission("payments:refund")),
    db: Session = Depends(get_db),
):
    plan = PricingPlan(**payload.model_dump())
    db.add(plan)
    db.commit()
    return APIResponse(message="Pricing plan created.", data={"id": str(plan.id), "code": plan.code})


@router.get("/reports/revenue")
def admin_revenue_report(
    format: str = Query(default="json", pattern="^(json|csv)$"),
    auth: AuthContext = Depends(require_permission("payments:read")),
    db: Session = Depends(get_db),
):
    orders = db.scalars(select(PaymentOrder).order_by(desc(PaymentOrder.created_at))).all()
    if format == "csv":
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(["Order Ref", "Type", "Currency", "Subtotal", "Discount", "Tax", "Total", "Status", "Created At"])
        for o in orders:
            w.writerow([o.order_reference, o.entity_type, o.currency, o.subtotal_minor, o.discount_minor, o.tax_minor, o.total_minor, o.status, o.created_at.isoformat()])
        return Response(
            content=buf.getvalue().encode("utf-8"),
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="revenue-report.csv"'},
        )
    return APIResponse(
        data={
            "total_orders": len(orders),
            "paid_total_minor": sum(o.total_minor for o in orders if o.status == "paid"),
            "orders": [
                {"order_reference": o.order_reference, "entity_type": o.entity_type, "total_minor": o.total_minor, "status": o.status}
                for o in orders[:100]
            ],
        }
    )


# --- 5. CMS, Support, RBAC & Audit Logs ---
@router.put("/cms/content", response_model=APIResponse[dict])
def admin_upsert_cms_content(
    payload: AdminCMSUpdate,
    auth: AuthContext = Depends(require_permission("cms:write")),
    db: Session = Depends(get_db),
):
    row = db.scalar(select(WebsiteContent).where(WebsiteContent.section_key == payload.section_key))
    if row:
        row.title = payload.title
        row.subtitle = payload.subtitle
        row.content_json = payload.content_json
        row.is_published = payload.is_published
    else:
        row = WebsiteContent(**payload.model_dump())
        db.add(row)
    record_audit_log(db, actor=auth.user, action="cms.update", entity_type="website_content", entity_id=payload.section_key, summary=f"Updated CMS {payload.section_key}")
    db.commit()
    return APIResponse(message="Website content saved.", data={"section_key": row.section_key})


@router.post("/cms/banners", response_model=APIResponse[dict])
def admin_create_banner(
    payload: AdminBannerCreate,
    auth: AuthContext = Depends(require_permission("cms:write")),
    db: Session = Depends(get_db),
):
    b = Banner(**payload.model_dump())
    db.add(b)
    db.commit()
    return APIResponse(data={"id": str(b.id), "slug": b.slug})


@router.get("/cms/notification-templates", response_model=APIResponse[list[dict]])
def admin_list_notification_templates(
    auth: AuthContext = Depends(require_permission("cms:write")),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(NotificationTemplate)).all()
    return APIResponse(
        data=[
            {"id": str(r.id), "code": r.code, "channel": r.channel, "name": r.name, "subject_template": r.subject_template, "is_active": r.is_active}
            for r in rows
        ]
    )


@router.get("/support/tickets", response_model=APIResponse[list[dict]])
def admin_list_support_tickets(
    auth: AuthContext = Depends(require_permission("support:manage")),
    db: Session = Depends(get_db),
):
    tickets = db.scalars(select(SupportTicket).options(selectinload(SupportTicket.messages)).order_by(desc(SupportTicket.created_at))).all()
    return APIResponse(
        data=[
            {
                "id": str(t.id),
                "ticket_number": t.ticket_number,
                "subject": t.subject,
                "status": t.status,
                "priority": t.priority,
                "messages": [{"is_staff_reply": m.is_staff_reply, "message_body": m.message_body} for m in t.messages],
            }
            for t in tickets
        ]
    )


@router.post("/support/tickets/{ticket_id}/reply", response_model=APIResponse[dict])
def admin_reply_ticket(
    ticket_id: uuid.UUID,
    message_body: str,
    status: str = "resolved",
    auth: AuthContext = Depends(require_permission("support:manage")),
    db: Session = Depends(get_db),
):
    ticket = db.get(SupportTicket, ticket_id)
    if not ticket:
        raise NotFoundError("Ticket not found.")
    db.add(SupportMessage(ticket_id=ticket.id, sender_id=auth.user.id, is_staff_reply=True, message_body=message_body))
    ticket.status = status
    db.commit()
    return APIResponse(message="Staff reply sent.", data={"status": ticket.status})


@router.get("/roles", response_model=APIResponse[list[dict]])
def admin_list_roles(auth: AuthContext = Depends(require_permission("rbac:manage")), db: Session = Depends(get_db)):
    roles = db.scalars(select(Role)).all()
    return APIResponse(data=[{"id": str(r.id), "name": r.name, "display_name": r.display_name} for r in roles])


@router.post("/users/assign-role", response_model=APIResponse[dict])
def admin_assign_role(
    payload: AssignRoleRequest,
    auth: AuthContext = Depends(require_permission("rbac:manage")),
    db: Session = Depends(get_db),
):
    assign_role_to_user(db, payload.user_id, payload.role_name, assigned_by=auth.user.id)
    record_audit_log(db, actor=auth.user, action="rbac.assign", entity_type="user", entity_id=str(payload.user_id), after_state={"role": payload.role_name}, summary=f"Assigned {payload.role_name}")
    db.commit()
    return APIResponse(message="Role assigned.", data={"role_name": payload.role_name})


@router.get("/audit-logs", response_model=APIResponse[list[dict]])
def admin_list_audit_logs(
    auth: AuthContext = Depends(require_permission("audit:read")),
    db: Session = Depends(get_db),
):
    logs = db.scalars(select(AuditLog).order_by(desc(AuditLog.created_at)).limit(100)).all()
    return APIResponse(
        data=[
            {
                "id": str(l.id),
                "actor_email": l.actor_email,
                "action": l.action,
                "entity_type": l.entity_type,
                "entity_id": l.entity_id,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ]
    )
