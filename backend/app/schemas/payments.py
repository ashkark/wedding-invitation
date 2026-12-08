"""Pydantic schemas for Razorpay Orders, Coupons, Payment Verification, and History."""

import uuid

from pydantic import BaseModel, Field


class CouponValidateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    entity_type: str = "invitation"
    subtotal_minor: int = Field(ge=0)


class CreatePaymentOrderRequest(BaseModel):
    entity_type: str = Field(pattern="^(invitation|video_order)$")
    entity_id: uuid.UUID
    plan_id: uuid.UUID | None = None
    coupon_code: str | None = None
    idempotency_key: str | None = None


class VerifyPaymentRequest(BaseModel):
    payment_order_id: uuid.UUID
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    payment_method: str | None = "upi"
