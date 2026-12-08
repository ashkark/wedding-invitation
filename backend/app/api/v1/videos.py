"""Wedding Video Marketplace, 15-Step Custom Video Ordering, Photo Uploads, and Revisions API."""

import secrets
import uuid

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import AuthContext, get_current_auth
from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import AppException, NotFoundError
from app.core.security import validate_upload_content
from app.integrations.storage import build_storage_key, get_storage_provider
from app.models import (
    VideoCategory,
    VideoOrder,
    VideoOrderDetail,
    VideoOrderPhoto,
    VideoOrderStatusHistory,
    VideoPricing,
    VideoRevision,
    VideoTemplate,
)
from app.schemas.common import APIResponse
from app.schemas.videos import VideoOrderCreateRequest, VideoRevisionRequest
from app.services.notification_service import create_in_app_notification, dispatch_templated_email

router = APIRouter(tags=["Wedding Videos"])

VIDEO_ORDER_STATUSES = [
    "new_order",
    "payment_pending",
    "payment_confirmed",
    "requirements_review",
    "awaiting_customer_info",
    "in_production",
    "internal_review",
    "customer_preview_ready",
    "revision_requested",
    "final_approved",
    "delivered",
    "completed",
    "cancelled",
    "refunded",
]


def _serialize_video_template(vt: VideoTemplate) -> dict:
    starting_price = min((p.amount_minor for p in vt.pricing_packages if p.is_active), default=0)
    return {
        "id": str(vt.id),
        "code": vt.code,
        "slug": vt.slug,
        "title": vt.title,
        "description": vt.description,
        "category_slug": vt.category.slug if vt.category else "",
        "category_name": vt.category.name if vt.category else "",
        "duration_seconds": vt.duration_seconds,
        "orientation": vt.orientation,
        "resolution": vt.resolution,
        "thumbnail_url": vt.thumbnail_url,
        "sample_video_url": vt.sample_video_url,
        "is_featured": vt.is_featured,
        "starting_price_minor": starting_price,
        "currency": vt.pricing_packages[0].currency if vt.pricing_packages else "INR",
        "customisation_options": vt.customisation_options,
        "packages": [
            {
                "id": str(p.id),
                "package_name": p.package_name,
                "currency": p.currency,
                "amount_minor": p.amount_minor,
                "requires_quote": p.requires_quote,
                "delivery_days": p.delivery_days,
                "revisions_included": p.revisions_included,
                "features_json": p.features_json,
            }
            for p in vt.pricing_packages
            if p.is_active
        ],
    }


def _serialize_video_order(order: VideoOrder) -> dict:
    storage = get_storage_provider()
    d = order.details
    return {
        "id": str(order.id),
        "order_number": order.order_number,
        "status": order.status,
        "payment_status": order.payment_status,
        "currency": order.currency,
        "quoted_amount_minor": order.quoted_amount_minor,
        "expected_delivery_date": order.expected_delivery_date.isoformat() if order.expected_delivery_date else None,
        "revision_count": order.revision_count,
        "delivery_method": order.delivery_method,
        "created_at": order.created_at.isoformat(),
        "video_template": {
            "id": str(order.video_template.id),
            "title": order.video_template.title,
            "slug": order.video_template.slug,
            "thumbnail_url": order.video_template.thumbnail_url,
        } if order.video_template else None,
        "package_name": order.pricing.package_name if order.pricing else "Custom",
        "details": {
            "bride_name": d.bride_name,
            "groom_name": d.groom_name,
            "wedding_date": d.wedding_date.isoformat() if d.wedding_date else None,
            "engagement_date": d.engagement_date.isoformat() if d.engagement_date else None,
            "preferred_language": d.preferred_language,
            "wedding_location": d.wedding_location,
            "desired_text": d.desired_text,
            "preferred_color_scheme": d.preferred_color_scheme,
            "preferred_music": d.preferred_music,
            "video_concept": d.video_concept,
            "special_instructions": d.special_instructions,
            "customer_email": d.customer_email,
            "customer_whatsapp": d.customer_whatsapp,
        } if d else None,
        "photos": [
            {
                "id": str(ph.id),
                "photo_category": ph.photo_category,
                "original_filename": ph.original_filename,
                "signed_url": storage.create_signed_download_url(ph.storage_key),
            }
            for ph in order.photos
        ],
        "status_history": [
            {
                "from_status": h.from_status,
                "to_status": h.to_status,
                "comment": h.comment,
                "created_at": h.created_at.isoformat(),
            }
            for h in order.status_history
        ],
        "revisions": [
            {
                "id": str(r.id),
                "revision_number": r.revision_number,
                "feedback_text": r.feedback_text,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in order.revisions
        ],
        "deliveries": [
            {
                "id": str(deliv.id),
                "delivery_type": deliv.delivery_type,
                "download_url": storage.create_signed_download_url(deliv.storage_key),
                "delivery_message": deliv.delivery_message,
                "download_expires_at": deliv.download_expires_at.isoformat() if deliv.download_expires_at else None,
                "delivered_at": deliv.delivered_at.isoformat(),
            }
            for deliv in order.deliveries
        ],
    }


@router.get("/videos/categories", response_model=APIResponse[list[dict]])
def list_video_categories(db: Session = Depends(get_db)):
    cats = db.scalars(
        select(VideoCategory)
        .where(VideoCategory.is_active.is_(True))
        .order_by(VideoCategory.display_order.asc())
    ).all()
    return APIResponse(
        data=[
            {
                "id": str(c.id),
                "slug": c.slug,
                "name": c.name,
                "description": c.description,
            }
            for c in cats
        ]
    )


@router.get("/videos", response_model=APIResponse[list[dict]])
def list_video_catalog(
    q: str | None = None,
    category: str | None = None,
    orientation: str | None = None,
    featured: bool | None = None,
    db: Session = Depends(get_db),
):
    stmt = (
        select(VideoTemplate)
        .where(VideoTemplate.is_active.is_(True), VideoTemplate.deleted_at.is_(None))
        .options(selectinload(VideoTemplate.category), selectinload(VideoTemplate.pricing_packages))
    )
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(VideoTemplate.title.ilike(like), VideoTemplate.description.ilike(like)))
    if category:
        stmt = stmt.join(VideoTemplate.category).where(VideoCategory.slug == category)
    if orientation:
        stmt = stmt.where(func.lower(VideoTemplate.orientation) == orientation.lower())
    if featured is not None:
        stmt = stmt.where(VideoTemplate.is_featured.is_(featured))

    stmt = stmt.order_by(desc(VideoTemplate.is_featured), asc(VideoTemplate.display_order))
    rows = db.scalars(stmt).all()
    return APIResponse(data=[_serialize_video_template(v) for v in rows])


@router.get("/videos/{slug}", response_model=APIResponse[dict])
def get_video_detail(slug: str, db: Session = Depends(get_db)):
    vt = db.scalar(
        select(VideoTemplate)
        .where(VideoTemplate.slug == slug, VideoTemplate.is_active.is_(True), VideoTemplate.deleted_at.is_(None))
        .options(selectinload(VideoTemplate.category), selectinload(VideoTemplate.pricing_packages))
    )
    if not vt:
        raise NotFoundError("Wedding video template not found.")
    return APIResponse(data=_serialize_video_template(vt))


@router.post("/video-orders", response_model=APIResponse[dict])
def create_video_order(
    payload: VideoOrderCreateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    vt = db.scalar(
        select(VideoTemplate)
        .where(VideoTemplate.id == payload.video_template_id, VideoTemplate.is_active.is_(True))
        .options(selectinload(VideoTemplate.pricing_packages))
    )
    if not vt:
        raise NotFoundError("Selected wedding video template not found.")

    pkg = None
    if payload.pricing_id:
        pkg = db.get(VideoPricing, payload.pricing_id)
    if not pkg and vt.pricing_packages:
        pkg = vt.pricing_packages[0]

    requires_quote = pkg.requires_quote if pkg else True
    amount_minor = pkg.amount_minor if pkg else 0
    order_number = f"PRN-VID-{secrets.token_hex(4).upper()}"

    initial_status = "new_order" if requires_quote else "payment_pending"
    pay_status = "quote_requested" if requires_quote else "pending"

    order = VideoOrder(
        order_number=order_number,
        user_id=auth.user.id,
        video_template_id=vt.id,
        pricing_id=pkg.id if pkg else None,
        status=initial_status,
        payment_status=pay_status,
        currency=pkg.currency if pkg else "INR",
        quoted_amount_minor=amount_minor,
        delivery_method=payload.delivery_method,
    )
    db.add(order)
    db.flush()

    db.add(
        VideoOrderDetail(
            video_order_id=order.id,
            bride_name=payload.bride_name.strip(),
            groom_name=payload.groom_name.strip(),
            wedding_date=payload.wedding_date,
            engagement_date=payload.engagement_date,
            preferred_language=payload.preferred_language,
            wedding_location=payload.wedding_location,
            desired_text=payload.desired_text,
            preferred_color_scheme=payload.preferred_color_scheme,
            preferred_music=payload.preferred_music,
            video_concept=payload.video_concept,
            special_instructions=payload.special_instructions,
            customer_email=str(payload.customer_email),
            customer_whatsapp=payload.customer_whatsapp,
        )
    )
    db.add(
        VideoOrderStatusHistory(
            video_order_id=order.id,
            from_status=None,
            to_status=initial_status,
            changed_by=auth.user.id,
            comment="Custom video order submitted by customer.",
        )
    )
    create_in_app_notification(
        db,
        user_id=auth.user.id,
        title=f"Video Order {order_number} Received",
        body=f"Your custom '{vt.title}' order is registered.",
        category="video_order",
        action_url=f"/dashboard/videos/{order.id}",
    )
    dispatch_templated_email(
        db,
        user_id=auth.user.id,
        recipient_email=str(payload.customer_email),
        template_code="video_order_received",
        variables={
            "full_name": auth.user.full_name,
            "order_number": order_number,
            "video_title": vt.title,
        },
        fallback_subject=f"Video Order Confirmed: {order_number}",
        fallback_html="<p>Hi {{full_name}}, we received your wedding video order <strong>{{order_number}}</strong> ({{video_title}}).</p>",
    )
    db.commit()

    hydrated = db.scalar(
        select(VideoOrder)
        .where(VideoOrder.id == order.id)
        .options(
            selectinload(VideoOrder.video_template),
            selectinload(VideoOrder.pricing),
            selectinload(VideoOrder.details),
            selectinload(VideoOrder.photos),
            selectinload(VideoOrder.status_history),
            selectinload(VideoOrder.revisions),
            selectinload(VideoOrder.deliveries),
        )
    )
    return APIResponse(message="Video order created.", data=_serialize_video_order(hydrated))


@router.get("/video-orders", response_model=APIResponse[list[dict]])
def list_my_video_orders(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    orders = db.scalars(
        select(VideoOrder)
        .where(VideoOrder.user_id == auth.user.id, VideoOrder.deleted_at.is_(None))
        .options(
            selectinload(VideoOrder.video_template),
            selectinload(VideoOrder.pricing),
            selectinload(VideoOrder.details),
            selectinload(VideoOrder.photos),
            selectinload(VideoOrder.status_history),
            selectinload(VideoOrder.revisions),
            selectinload(VideoOrder.deliveries),
        )
        .order_by(VideoOrder.created_at.desc())
    ).all()
    return APIResponse(data=[_serialize_video_order(o) for o in orders])


@router.get("/video-orders/{order_id}", response_model=APIResponse[dict])
def get_my_video_order(
    order_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(VideoOrder)
        .where(VideoOrder.id == order_id, VideoOrder.user_id == auth.user.id, VideoOrder.deleted_at.is_(None))
        .options(
            selectinload(VideoOrder.video_template),
            selectinload(VideoOrder.pricing),
            selectinload(VideoOrder.details),
            selectinload(VideoOrder.photos),
            selectinload(VideoOrder.status_history),
            selectinload(VideoOrder.revisions),
            selectinload(VideoOrder.deliveries),
        )
    )
    if not order:
        raise NotFoundError("Video order not found.")
    return APIResponse(data=_serialize_video_order(order))


@router.post("/video-orders/{order_id}/photos", response_model=APIResponse[dict])
async def upload_video_order_photo(
    order_id: uuid.UUID,
    file: UploadFile = File(...),
    photo_category: str = Form(default="couple"),
    consent_confirmed: bool = Form(default=True),
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    if not consent_confirmed:
        raise AppException("Privacy consent is required before uploading wedding media.", status_code=400)
    order = db.scalar(
        select(VideoOrder).where(VideoOrder.id == order_id, VideoOrder.user_id == auth.user.id)
    )
    if not order:
        raise NotFoundError("Video order not found.")

    raw = await file.read()
    settings = get_settings()
    try:
        validate_upload_content(raw, file.content_type or "image/png", settings.max_upload_size_bytes)
    except ValueError as exc:
        raise AppException(str(exc), status_code=400) from exc

    storage = get_storage_provider()
    key = build_storage_key(f"video_orders/{order.id}/assets", file.filename or "photo.png")
    storage.upload_bytes(bucket_kind="private", key=key, data=raw, content_type=file.content_type or "image/png")

    photo = VideoOrderPhoto(
        video_order_id=order.id,
        photo_category=photo_category,
        storage_key=key,
        original_filename=file.filename or "photo.png",
        mime_type=file.content_type or "image/png",
        file_size_bytes=len(raw),
        consent_confirmed=True,
    )
    db.add(photo)
    db.commit()
    return APIResponse(
        message="Photo uploaded securely for video production.",
        data={
            "id": str(photo.id),
            "photo_category": photo.photo_category,
            "signed_url": storage.create_signed_download_url(key),
        },
    )


@router.post("/video-orders/{order_id}/revisions", response_model=APIResponse[dict])
def submit_video_revision_or_approval(
    order_id: uuid.UUID,
    payload: VideoRevisionRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(VideoOrder).where(VideoOrder.id == order_id, VideoOrder.user_id == auth.user.id)
    )
    if not order:
        raise NotFoundError("Video order not found.")

    prev = order.status
    if payload.action == "approve_final":
        order.status = "final_approved"
        db.add(
            VideoOrderStatusHistory(
                video_order_id=order.id,
                from_status=prev,
                to_status="final_approved",
                changed_by=auth.user.id,
                comment="Customer approved the preview for final delivery.",
            )
        )
        db.commit()
        return APIResponse(message="Final preview approved.", data={"status": order.status})

    order.revision_count += 1
    order.status = "revision_requested"
    db.add(
        VideoRevision(
            video_order_id=order.id,
            revision_number=order.revision_count,
            requested_by=auth.user.id,
            feedback_text=payload.feedback_text or "Customer requested adjustments.",
            status="requested",
        )
    )
    db.add(
        VideoOrderStatusHistory(
            video_order_id=order.id,
            from_status=prev,
            to_status="revision_requested",
            changed_by=auth.user.id,
            comment=payload.feedback_text,
        )
    )
    db.commit()
    return APIResponse(
        message="Revision request submitted to studio team.",
        data={"status": order.status, "revision_count": order.revision_count},
    )
