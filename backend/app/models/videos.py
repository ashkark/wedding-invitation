"""Wedding Video Marketplace, Custom Video Orders, and 14-Stage Production Workflow models."""

from datetime import date, datetime
from typing import Any
import uuid

from sqlalchemy import BigInteger, Boolean, Date, DateTime, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, JSONType, SoftDeleteMixin, TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class VideoCategory(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_categories"

    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    videos: Mapped[list["VideoTemplate"]] = relationship(back_populates="category")


class VideoTemplate(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "video_templates"

    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("video_categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    duration_seconds: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    orientation: Mapped[str] = mapped_column(
        String(24), default="portrait", nullable=False
    )  # portrait | landscape | square
    resolution: Mapped[str] = mapped_column(String(24), default="1080p", nullable=False)
    thumbnail_url: Mapped[str] = mapped_column(String(500), nullable=False)
    sample_video_url: Mapped[str] = mapped_column(String(500), nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    customisation_options: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)

    category: Mapped["VideoCategory"] = relationship(back_populates="videos")
    assets: Mapped[list["VideoAsset"]] = relationship(
        back_populates="video_template", cascade="all, delete-orphan"
    )
    pricing_packages: Mapped[list["VideoPricing"]] = relationship(
        back_populates="video_template", cascade="all, delete-orphan"
    )


class VideoAsset(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_assets"

    video_template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("video_templates.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    asset_type: Mapped[str] = mapped_column(String(40), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    public_url: Mapped[str] = mapped_column(String(500), nullable=False)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)

    video_template: Mapped["VideoTemplate"] = relationship(back_populates="assets")


class VideoPricing(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_pricing"

    video_template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("video_templates.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    package_name: Mapped[str] = mapped_column(String(100), nullable=False)
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    amount_minor: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    requires_quote: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    delivery_days: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    revisions_included: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    features_json: Mapped[list[str]] = mapped_column(JSONType, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    video_template: Mapped["VideoTemplate"] = relationship(back_populates="pricing_packages")


class VideoOrder(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "video_orders"

    order_number: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    video_template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_templates.id", ondelete="RESTRICT"), nullable=False
    )
    pricing_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_pricing.id", ondelete="SET NULL"), nullable=True
    )
    status: Mapped[str] = mapped_column(
        String(40), default="new_order", nullable=False, index=True
    )  # 14 statuses
    payment_status: Mapped[str] = mapped_column(
        String(32), default="pending", nullable=False
    )  # unpaid | pending | paid | quote_requested | refunded
    assigned_to_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    quoted_amount_minor: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    expected_delivery_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    revision_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    delivery_method: Mapped[str] = mapped_column(String(40), default="all", nullable=False)

    video_template: Mapped["VideoTemplate"] = relationship("VideoTemplate")
    pricing: Mapped["VideoPricing | None"] = relationship("VideoPricing")
    details: Mapped["VideoOrderDetail | None"] = relationship(
        back_populates="video_order", uselist=False, cascade="all, delete-orphan"
    )
    photos: Mapped[list["VideoOrderPhoto"]] = relationship(
        back_populates="video_order", cascade="all, delete-orphan"
    )
    status_history: Mapped[list["VideoOrderStatusHistory"]] = relationship(
        back_populates="video_order",
        order_by="VideoOrderStatusHistory.created_at.desc()",
        cascade="all, delete-orphan",
    )
    notes: Mapped[list["VideoOrderNote"]] = relationship(
        back_populates="video_order", cascade="all, delete-orphan"
    )
    revisions: Mapped[list["VideoRevision"]] = relationship(
        back_populates="video_order", cascade="all, delete-orphan"
    )
    deliveries: Mapped[list["VideoDelivery"]] = relationship(
        back_populates="video_order",
        order_by="VideoDelivery.delivered_at.desc()",
        cascade="all, delete-orphan",
    )


class VideoOrderDetail(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_order_details"

    video_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_orders.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    bride_name: Mapped[str] = mapped_column(String(160), nullable=False)
    groom_name: Mapped[str] = mapped_column(String(160), nullable=False)
    wedding_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    engagement_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(24), default="en", nullable=False)
    wedding_location: Mapped[str | None] = mapped_column(String(240), nullable=True)
    desired_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    preferred_color_scheme: Mapped[str | None] = mapped_column(String(120), nullable=True)
    preferred_music: Mapped[str | None] = mapped_column(String(160), nullable=True)
    video_concept: Mapped[str | None] = mapped_column(Text, nullable=True)
    special_instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    customer_email: Mapped[str] = mapped_column(String(255), nullable=False)
    customer_whatsapp: Mapped[str] = mapped_column(String(32), nullable=False)

    video_order: Mapped["VideoOrder"] = relationship(back_populates="details")


class VideoOrderPhoto(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_order_photos"

    video_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    photo_category: Mapped[str] = mapped_column(
        String(40), default="couple", nullable=False
    )  # couple | bride_solo | groom_solo | family | reference
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    consent_confirmed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    video_order: Mapped["VideoOrder"] = relationship(back_populates="photos")


class VideoOrderStatusHistory(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_order_status_history"

    video_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    from_status: Mapped[str | None] = mapped_column(String(40), nullable=True)
    to_status: Mapped[str] = mapped_column(String(40), nullable=False)
    changed_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)

    video_order: Mapped["VideoOrder"] = relationship(back_populates="status_history")


class VideoOrderNote(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_order_notes"

    video_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    author_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    is_internal: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    note_text: Mapped[str] = mapped_column(Text, nullable=False)

    video_order: Mapped["VideoOrder"] = relationship(back_populates="notes")


class VideoRevision(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_revisions"

    video_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    revision_number: Mapped[int] = mapped_column(Integer, nullable=False)
    requested_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    feedback_text: Mapped[str] = mapped_column(Text, nullable=False)
    preview_storage_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(
        String(32), default="requested", nullable=False
    )  # requested | in_progress | preview_uploaded | approved

    video_order: Mapped["VideoOrder"] = relationship(back_populates="revisions")


class VideoDelivery(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "video_deliveries"

    video_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("video_orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    delivery_type: Mapped[str] = mapped_column(String(24), nullable=False)  # preview | final
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    delivery_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    download_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    email_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    whatsapp_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    delivered_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    delivered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    video_order: Mapped["VideoOrder"] = relationship(back_populates="deliveries")
