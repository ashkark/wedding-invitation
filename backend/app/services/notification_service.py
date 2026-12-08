"""Notification orchestration: in-app inbox, templated emails, and WhatsApp dispatch."""

import html
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import EmailLog, Notification, NotificationTemplate, WhatsAppLog
from app.workers.tasks import send_email_task, send_whatsapp_task


def _render_template(raw: str, context: dict[str, str]) -> str:
    rendered = raw
    for k, v in context.items():
        rendered = rendered.replace(f"{{{{{k}}}}}", html.escape(str(v)))
    return rendered


def create_in_app_notification(
    db: Session,
    *,
    user_id: uuid.UUID,
    title: str,
    body: str,
    category: str = "system",
    action_url: str | None = None,
) -> Notification:
    note = Notification(
        user_id=user_id,
        title=title,
        body=body,
        category=category,
        action_url=action_url,
    )
    db.add(note)
    return note


def dispatch_templated_email(
    db: Session,
    *,
    user_id: uuid.UUID | None,
    recipient_email: str,
    template_code: str,
    variables: dict[str, str],
    fallback_subject: str,
    fallback_html: str,
) -> EmailLog:
    tpl = db.scalar(
        select(NotificationTemplate).where(
            NotificationTemplate.code == template_code,
            NotificationTemplate.channel == "email",
            NotificationTemplate.is_active.is_(True),
        )
    )
    if tpl:
        subject = _render_template(tpl.subject_template or fallback_subject, variables)
        body = _render_template(tpl.body_template, variables)
    else:
        subject = _render_template(fallback_subject, variables)
        body = _render_template(fallback_html, variables)

    log = EmailLog(
        user_id=user_id,
        recipient_email=recipient_email,
        template_code=template_code,
        subject=subject,
        status="queued",
    )
    db.add(log)
    db.flush()
    try:
        send_email_task.delay(str(log.id), recipient_email, subject, body)
    except Exception:
        # Broker unavailable in offline dev mode; log remains cleanly recorded
        log.status = "queued"
    return log


def dispatch_whatsapp_notification(
    db: Session,
    *,
    user_id: uuid.UUID | None,
    recipient_phone: str,
    template_code: str,
    variables: list[str],
) -> WhatsAppLog:
    log = WhatsAppLog(
        user_id=user_id,
        recipient_phone=recipient_phone,
        template_code=template_code,
        payload_json={"variables": variables},
        status="queued",
    )
    db.add(log)
    db.flush()
    try:
        send_whatsapp_task.delay(str(log.id), recipient_phone, template_code, variables)
    except Exception:
        log.status = "fallback_link"
    return log
