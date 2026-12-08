"""Payment gateway abstraction with Razorpay primary integration (Cashfree extensible)."""

from abc import ABC, abstractmethod
from typing import Any

import razorpay

from app.core.config import get_settings
from app.core.security import verify_hmac_sha256


class PaymentGateway(ABC):
    @abstractmethod
    def create_order(
        self,
        *,
        amount_minor: int,
        currency: str,
        receipt: str,
        notes: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        """Create a payment order with the upstream gateway."""

    @abstractmethod
    def verify_payment_signature(
        self, *, order_id: str, payment_id: str, signature: str
    ) -> bool:
        """Verify checkout callback HMAC signature."""

    @abstractmethod
    def verify_webhook_signature(self, *, payload: bytes, signature: str) -> bool:
        """Verify raw webhook HMAC signature."""

    @abstractmethod
    def create_refund(
        self, *, payment_id: str, amount_minor: int, notes: dict[str, str] | None = None
    ) -> dict[str, Any]:
        """Initiate partial or full refund."""


class RazorpayGateway(PaymentGateway):
    """Official Razorpay SDK adapter with test-mode and production signature verification."""

    def __init__(self, key_id: str, key_secret: str, webhook_secret: str):
        self.key_id = key_id
        self.key_secret = key_secret
        self.webhook_secret = webhook_secret
        self._client = razorpay.Client(auth=(key_id, key_secret)) if key_id and key_secret else None

    def create_order(
        self,
        *,
        amount_minor: int,
        currency: str,
        receipt: str,
        notes: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        if not self._client:
            raise RuntimeError(
                "Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured."
            )
        return self._client.order.create(
            {
                "amount": amount_minor,
                "currency": currency,
                "receipt": receipt,
                "notes": notes or {},
            }
        )

    def verify_payment_signature(
        self, *, order_id: str, payment_id: str, signature: str
    ) -> bool:
        if not self.key_secret:
            return False
        message = f"{order_id}|{payment_id}"
        return verify_hmac_sha256(message, self.key_secret, signature)

    def verify_webhook_signature(self, *, payload: bytes, signature: str) -> bool:
        if not self.webhook_secret:
            return False
        return verify_hmac_sha256(payload, self.webhook_secret, signature)

    def create_refund(
        self, *, payment_id: str, amount_minor: int, notes: dict[str, str] | None = None
    ) -> dict[str, Any]:
        if not self._client:
            raise RuntimeError("Razorpay credentials are not configured for refunds.")
        return self._client.payment.refund(
            payment_id,
            {"amount": amount_minor, "notes": notes or {}},
        )


def get_payment_gateway() -> PaymentGateway:
    settings = get_settings()
    if settings.PAYMENT_PROVIDER == "razorpay":
        return RazorpayGateway(
            key_id=settings.RAZORPAY_KEY_ID,
            key_secret=settings.RAZORPAY_KEY_SECRET,
            webhook_secret=settings.RAZORPAY_WEBHOOK_SECRET,
        )
    raise ValueError(f"Unsupported payment provider: {settings.PAYMENT_PROVIDER}")
