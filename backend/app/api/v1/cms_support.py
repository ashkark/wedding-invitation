"""Notifications inbox, Customer Support tickets, and Public CMS content endpoints."""

import secrets
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import AuthContext, get_current_auth
from app.core.database import get_db, utcnow
from app.core.exceptions import NotFoundError
from app.models import (
    ApplicationSetting,
    Banner,
    Notification,
    PricingPlan,
    SupportMessage,
    SupportTicket,
    WebsiteContent,
)
from app.schemas.common import APIResponse

router = APIRouter(tags=["Notifications, Support & CMS"])


class TicketCreateRequest(BaseModel):
    subject: str = Field(min_length=3, max_length=240)
    category: str = "general"
    priority: str = "normal"
    message_body: str = Field(min_length=5, max_length=3000)
    related_entity_type: str | None = None
    related_entity_id: str | None = None


class TicketReplyRequest(BaseModel):
    message_body: str = Field(min_length=1, max_length=3000)


@router.get("/notifications", response_model=APIResponse[list[dict]])
def list_notifications(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    notes = db.scalars(
        select(Notification)
        .where(Notification.user_id == auth.user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
    ).all()
    return APIResponse(
        data=[
            {
                "id": str(n.id),
                "title": n.title,
                "body": n.body,
                "category": n.category,
                "action_url": n.action_url,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat(),
            }
            for n in notes
        ]
    )


@router.patch("/notifications/{note_id}/read", response_model=APIResponse[dict])
def mark_notification_read(
    note_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    note = db.get(Notification, note_id)
    if not note or note.user_id != auth.user.id:
        raise NotFoundError("Notification not found.")
    note.is_read = True
    note.read_at = utcnow()
    db.commit()
    return APIResponse(data={"is_read": True})


@router.post("/notifications/read-all", response_model=APIResponse[dict])
def mark_all_notifications_read(
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    notes = db.scalars(
        select(Notification).where(Notification.user_id == auth.user.id, Notification.is_read.is_(False))
    ).all()
    now = utcnow()
    for n in notes:
        n.is_read = True
        n.read_at = now
    db.commit()
    return APIResponse(data={"marked": len(notes)})


@router.post("/support/tickets", response_model=APIResponse[dict])
def create_support_ticket(
    payload: TicketCreateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    ticket = SupportTicket(
        ticket_number=f"TKT-{secrets.token_hex(3).upper()}",
        user_id=auth.user.id,
        subject=payload.subject.strip(),
        category=payload.category,
        priority=payload.priority,
        status="open",
        related_entity_type=payload.related_entity_type,
        related_entity_id=payload.related_entity_id,
    )
    db.add(ticket)
    db.flush()
    db.add(
        SupportMessage(
            ticket_id=ticket.id,
            sender_id=auth.user.id,
            is_staff_reply=False,
            message_body=payload.message_body.strip(),
        )
    )
    db.commit()
    return APIResponse(
        message="Support ticket created.",
        data={"id": str(ticket.id), "ticket_number": ticket.ticket_number, "status": ticket.status},
    )


@router.get("/support/tickets", response_model=APIResponse[list[dict]])
def list_my_tickets(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    tickets = db.scalars(
        select(SupportTicket)
        .where(SupportTicket.user_id == auth.user.id)
        .options(selectinload(SupportTicket.messages))
        .order_by(SupportTicket.created_at.desc())
    ).all()
    return APIResponse(
        data=[
            {
                "id": str(t.id),
                "ticket_number": t.ticket_number,
                "subject": t.subject,
                "category": t.category,
                "priority": t.priority,
                "status": t.status,
                "created_at": t.created_at.isoformat(),
                "messages": [
                    {
                        "id": str(m.id),
                        "is_staff_reply": m.is_staff_reply,
                        "message_body": m.message_body,
                        "created_at": m.created_at.isoformat(),
                    }
                    for m in t.messages
                ],
            }
            for t in tickets
        ]
    )


@router.post("/support/tickets/{ticket_id}/messages", response_model=APIResponse[dict])
def reply_support_ticket(
    ticket_id: uuid.UUID,
    payload: TicketReplyRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    ticket = db.get(SupportTicket, ticket_id)
    if not ticket or ticket.user_id != auth.user.id:
        raise NotFoundError("Support ticket not found.")
    msg = SupportMessage(
        ticket_id=ticket.id,
        sender_id=auth.user.id,
        is_staff_reply=False,
        message_body=payload.message_body.strip(),
    )
    ticket.status = "open"
    db.add(msg)
    db.commit()
    return APIResponse(message="Reply added.", data={"id": str(msg.id)})


@router.get("/cms/homepage", response_model=APIResponse[dict])
def get_public_cms_homepage(db: Session = Depends(get_db)):
    blocks = db.scalars(
        select(WebsiteContent)
        .where(WebsiteContent.is_published.is_(True))
        .order_by(WebsiteContent.display_order.asc())
    ).all()
    banners = db.scalars(select(Banner).where(Banner.is_active.is_(True))).all()
    plans = db.scalars(
        select(PricingPlan).where(PricingPlan.is_active.is_(True)).order_by(PricingPlan.amount_minor.asc())
    ).all()
    public_settings = db.scalars(
        select(ApplicationSetting).where(ApplicationSetting.is_public.is_(True))
    ).all()

    return APIResponse(
        data={
            "sections": {
                b.section_key: {
                    "title": b.title,
                    "subtitle": b.subtitle,
                    "content": b.content_json,
                }
                for b in blocks
            },
            "banners": [
                {
                    "slug": bn.slug,
                    "title": bn.title,
                    "subtitle": bn.subtitle,
                    "cta_label": bn.cta_label,
                    "cta_url": bn.cta_url,
                    "placement": bn.placement,
                }
                for bn in banners
            ],
            "pricing_plans": [
                {
                    "id": str(p.id),
                    "code": p.code,
                    "name": p.name,
                    "description": p.description,
                    "currency": p.currency,
                    "amount_minor": p.amount_minor,
                    "guest_limit": p.guest_limit,
                    "features": p.features_json,
                }
                for p in plans
            ],
            "settings": {s.setting_key: s.setting_value for s in public_settings},
        }
    )
