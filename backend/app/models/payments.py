"""Payments, Razorpay order/webhook tracking, coupons, pricing plans, and refunds models."""

from datetime import datetime
from typing import Any
import uuid

from sqlalchemy import BigInteger, Boolean, DateTime, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, JSONType, TimestampMixin, UUIDPrimaryKeyMixin


class PricingPlan(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pricing_plans"

    code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    plan_type: Mapped[str] = mapped_column(
        String(32), default="invitation", nullable=False
    )  # invitation | bundle | addon
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    amount_minor: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    tax_rate_bps: Mapped[int] = mapped_column(Integer, default=1800, nullable=False)  # 18.00% GST
    guest_limit: Mapped[int] = mapped_column(Integer, default=250, nullable=False)
    allows_mp4_export: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    allows_pdf_export: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    allows_custom_slug: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    validity_days: Mapped[int | None] = mapped_column(Integer, nullable=True)  # Configurable; NULL = perpetual
    features_json: Mapped[list[str]] = mapped_column(JSONType, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Coupon(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "coupons"

    code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(300), nullable=True)
    discount_type: Mapped[str] = mapped_column(
        String(24), default="percentage", nullable=False
    )  # percentage | fixed_minor
    discount_value: Mapped[int] = mapped_column(Integer, nullable=False)
    max_discount_minor: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    min_order_minor: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    applicable_to: Mapped[str] = mapped_column(String(32), default="all", nullable=False)
    max_redemptions: Mapped[int | None] = mapped_column(Integer, nullable=True)
    redemption_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    valid_from: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    valid_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class PaymentOrder(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "payment_orders"

    order_reference: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    entity_type: Mapped[str] = mapped_column(
        String(32), nullable=False, index=True
    )  # invitation | video_order
    entity_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False, index=True)
    plan_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pricing_plans.id", ondelete="SET NULL"), nullable=True
    )
    coupon_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("coupons.id", ondelete="SET NULL"), nullable=True
    )
    gateway_provider: Mapped[str] = mapped_column(String(32), default="razorpay", nullable=False)
    gateway_order_id: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True, index=True)
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    subtotal_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    discount_minor: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    tax_minor: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    total_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default="created", nullable=False, index=True
    )  # created | pending | paid | failed | refunded
    idempotency_key: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)

    transactions: Mapped[list["PaymentTransaction"]] = relationship(
        back_populates="payment_order", cascade="all, delete-orphan"
    )
    refunds: Mapped[list["Refund"]] = relationship(
        back_populates="payment_order", cascade="all, delete-orphan"
    )


class PaymentTransaction(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "payment_transactions"

    payment_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("payment_orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    gateway_payment_id: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True)
    gateway_signature: Mapped[str | None] = mapped_column(String(255), nullable=True)
    payment_method: Mapped[str | None] = mapped_column(String(40), nullable=True)
    amount_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # authorized | captured | failed
    failure_reason: Mapped[str | None] = mapped_column(String(400), nullable=True)
    raw_payload: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)

    payment_order: Mapped["PaymentOrder"] = relationship(back_populates="transactions")


class PaymentWebhook(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "payment_webhooks"

    provider: Mapped[str] = mapped_column(String(32), default="razorpay", nullable=False)
    event_id: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    event_type: Mapped[str] = mapped_column(String(80), nullable=False)
    signature_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    processed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)


class Refund(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "refunds"

    payment_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("payment_orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    gateway_refund_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    amount_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    reason: Mapped[str] = mapped_column(String(400), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="requested", nullable=False)
    initiated_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    payment_order: Mapped["PaymentOrder"] = relationship(back_populates="refunds")


class CouponRedemption(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "coupon_redemptions"

    coupon_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("coupons.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    payment_order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("payment_orders.id", ondelete="CASCADE"), nullable=False
    )
    discount_applied_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
