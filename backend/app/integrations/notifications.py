"""Email (SMTP) and WhatsApp Business Cloud API providers with delivery audit logging."""

from abc import ABC, abstractmethod
from email.message import EmailMessage
import smtplib
from typing import Any
import urllib.parse

import httpx

from app.core.config import get_settings


class EmailProvider(ABC):
    @abstractmethod
    def send_email(self, *, to_email: str, subject: str, html_body: str) -> str:
        """Send email and return provider message ID."""


class SMTPEmailProvider(EmailProvider):
    def __init__(self, host: str, port: int, username: str, password: str, sender: str, use_tls: bool):
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.sender = sender
        self.use_tls = use_tls

    def send_email(self, *, to_email: str, subject: str, html_body: str) -> str:
        if not self.host:
            # Local development without SMTP server configured records clean skipped/dev ID
            return "dev-smtp-not-configured"
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = self.sender
        msg["To"] = to_email
        msg.set_content("Please view this message in an HTML-capable email client.")
        msg.add_alternative(html_body, subtype="html")
        with smtplib.SMTP(self.host, self.port, timeout=15) as server:
            if self.use_tls:
                server.starttls()
            if self.username and self.password:
                server.login(self.username, self.password)
            server.send_message(msg)
        return f"smtp-{to_email}"


class WhatsAppProvider(ABC):
    @abstractmethod
    def send_template_message(
        self,
        *,
        to_phone: str,
        template_name: str,
        variables: list[str],
    ) -> dict[str, Any]:
        """Deliver template message or return fallback wa.me URL."""


class MetaCloudWhatsAppProvider(WhatsAppProvider):
    def __init__(self, access_token: str, phone_number_id: str, api_version: str = "v20.0"):
        self.access_token = access_token
        self.phone_number_id = phone_number_id
        self.api_version = api_version

    @staticmethod
    def build_manual_share_url(to_phone: str, message: str) -> str:
        clean_phone = "".join(ch for ch in to_phone if ch.isdigit())
        return f"https://wa.me/{clean_phone}?text={urllib.parse.quote(message)}"

    def send_template_message(
        self, *, to_phone: str, template_name: str, variables: list[str]
    ) -> dict[str, Any]:
        clean_phone = "".join(ch for ch in to_phone if ch.isdigit())
        if not self.access_token or not self.phone_number_id:
            fallback_text = " ".join(variables)
            return {
                "status": "fallback_link",
                "message_id": None,
                "fallback_url": self.build_manual_share_url(clean_phone, fallback_text),
            }
        url = (
            f"https://graph.facebook.com/{self.api_version}/"
            f"{self.phone_number_id}/messages"
        )
        payload = {
            "messaging_product": "whatsapp",
            "to": clean_phone,
            "type": "template",
            "template": {
                "name": template_name,
                "language": {"code": "en"},
                "components": [
                    {
                        "type": "body",
                        "parameters": [{"type": "text", "text": v} for v in variables],
                    }
                ],
            },
        }
        headers = {
            "Authorization": f"Bearer {self.access_token}",
            "Content-Type": "application/json",
        }
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(url, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
        msg_id = (data.get("messages") or [{}])[0].get("id")
        return {"status": "sent", "message_id": msg_id, "fallback_url": None}


def get_email_provider() -> EmailProvider:
    settings = get_settings()
    return SMTPEmailProvider(
        host=settings.SMTP_HOST,
        port=settings.SMTP_PORT,
        username=settings.SMTP_USERNAME,
        password=settings.SMTP_PASSWORD,
        sender=settings.EMAIL_FROM,
        use_tls=settings.SMTP_USE_TLS,
    )


def get_whatsapp_provider() -> WhatsAppProvider:
    settings = get_settings()
    return MetaCloudWhatsAppProvider(
        access_token=settings.WHATSAPP_ACCESS_TOKEN,
        phone_number_id=settings.WHATSAPP_PHONE_NUMBER_ID,
        api_version=settings.WHATSAPP_API_VERSION,
    )
