"""Guest Management, CSV/Excel Import & Export, Contributor Links, RSVP, and Wishes APIs."""

import csv
import io
import uuid

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import Response
from openpyxl import Workbook
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import AuthContext, get_current_auth
from app.core.config import get_settings
from app.core.database import get_db, utcnow
from app.core.exceptions import AppException, ForbiddenError, NotFoundError
from app.core.rate_limit import rate_limit
from app.core.security import generate_secure_token
from app.models import (
    Guest,
    GuestActivityLog,
    GuestGroup,
    GuestGroupMapping,
    GuestInvitationLink,
    GuestRSVP,
    GuestRSVPAnswer,
    GuestWish,
    Invitation,
    InvitationEvent,
)
from app.schemas.common import APIResponse
from app.schemas.guests import (
    GuestBulkCreateRequest,
    GuestCreateRequest,
    GuestGroupCreateRequest,
    GuestUpdateRequest,
    PublicRSVPRequest,
    PublicWishRequest,
    WishModerateRequest,
)

router = APIRouter(tags=["Guests & RSVP"])


def _owned_invitation(db: Session, inv_id: uuid.UUID, user_id: uuid.UUID) -> Invitation:
    inv = db.scalar(
        select(Invitation).where(
            Invitation.id == inv_id,
            Invitation.user_id == user_id,
            Invitation.deleted_at.is_(None),
        )
    )
    if not inv:
        raise NotFoundError("Invitation not found.")
    return inv


def _create_guest_record(
    db: Session,
    inv: Invitation,
    req: GuestCreateRequest,
    contributor_name: str | None = None,
) -> Guest:
    current_count = (
        db.scalar(
            select(func.count()).select_from(Guest).where(
                Guest.invitation_id == inv.id, Guest.deleted_at.is_(None)
            )
        )
        or 0
    )
    if current_count >= inv.guest_limit:
        raise AppException(
            f"Guest limit ({inv.guest_limit}) reached for your current plan. Upgrade plan to invite more guests.",
            status_code=402,
            code="GUEST_LIMIT_REACHED",
        )

    guest = Guest(
        invitation_id=inv.id,
        full_name=req.full_name.strip(),
        email=req.email,
        phone=req.phone,
        whatsapp_number=req.whatsapp_number,
        category=req.category,
        household_name=req.household_name,
        max_party_size=req.max_party_size,
        personal_greeting=req.personal_greeting or f"Dear {req.full_name.strip()}, we warmly await your presence.",
        invite_status="pending",
        added_by_contributor_name=contributor_name,
    )
    db.add(guest)
    db.flush()

    token = generate_secure_token(16)
    db.add(
        GuestInvitationLink(
            guest_id=guest.id,
            invitation_id=inv.id,
            token=token,
        )
    )
    for gid in req.group_ids:
        grp = db.get(GuestGroup, gid)
        if grp and grp.invitation_id == inv.id:
            db.add(GuestGroupMapping(guest_id=guest.id, group_id=gid))
    db.add(
        GuestActivityLog(
            invitation_id=inv.id,
            guest_id=guest.id,
            activity_type="link_generated",
            metadata_json={"contributor": contributor_name},
        )
    )
    return guest


def _serialize_guest(g: Guest, inv_slug: str, rsvps: list[GuestRSVP]) -> dict:
    settings = get_settings()
    token = g.invitation_link.token if g.invitation_link else ""
    personal_url = f"{settings.FRONTEND_URL.rstrip('/')}/i/{inv_slug}?g={token}" if token else ""
    latest_rsvp = rsvps[0] if rsvps else None
    return {
        "id": str(g.id),
        "invitation_id": str(g.invitation_id),
        "full_name": g.full_name,
        "email": g.email,
        "phone": g.phone,
        "whatsapp_number": g.whatsapp_number,
        "category": g.category,
        "household_name": g.household_name,
        "max_party_size": g.max_party_size,
        "personal_greeting": g.personal_greeting,
        "invite_status": g.invite_status,
        "added_by_contributor_name": g.added_by_contributor_name,
        "invite_token": token,
        "personal_url": personal_url,
        "opened_count": g.invitation_link.opened_count if g.invitation_link else 0,
        "sent_at": g.invitation_link.sent_at.isoformat() if g.invitation_link and g.invitation_link.sent_at else None,
        "rsvp_status": latest_rsvp.attendance_status if latest_rsvp else "pending",
        "rsvp_guest_count": latest_rsvp.guest_count if latest_rsvp else 0,
        "created_at": g.created_at.isoformat(),
    }


@router.post("/invitations/{invitation_id}/guests", response_model=APIResponse[dict])
def add_guest(
    invitation_id: uuid.UUID,
    payload: GuestCreateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    guest = _create_guest_record(db, inv, payload)
    db.commit()
    db.refresh(guest)
    return APIResponse(message="Guest added.", data=_serialize_guest(guest, inv.slug, []))


@router.post("/invitations/{invitation_id}/guests/bulk", response_model=APIResponse[dict])
def bulk_add_guests(
    invitation_id: uuid.UUID,
    payload: GuestBulkCreateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    created = 0
    for item in payload.guests:
        _create_guest_record(db, inv, item)
        created += 1
    db.commit()
    return APIResponse(message=f"Added {created} guests.", data={"created": created})


@router.post("/guests/import", response_model=APIResponse[dict])
@router.post("/invitations/{invitation_id}/guests/import", response_model=APIResponse[dict])
async def import_guests_csv(
    invitation_id: uuid.UUID | None = None,
    invitation_id_form: uuid.UUID | None = Form(default=None, alias="invitation_id"),
    file: UploadFile = File(...),
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    target_inv_id = invitation_id or invitation_id_form
    if not target_inv_id:
        raise AppException("invitation_id is required.", status_code=400)
    inv = _owned_invitation(db, target_inv_id, auth.user.id)

    raw = await file.read()
    text = raw.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    imported = 0
    for row in reader:
        name = (row.get("full_name") or row.get("name") or "").strip()
        if not name:
            continue
        _create_guest_record(
            db,
            inv,
            GuestCreateRequest(
                full_name=name,
                email=(row.get("email") or "").strip() or None,
                phone=(row.get("phone") or "").strip() or None,
                whatsapp_number=(row.get("whatsapp") or row.get("whatsapp_number") or "").strip() or None,
                category=(row.get("category") or "friends").strip() or "friends",
                household_name=(row.get("household") or row.get("household_name") or "").strip() or None,
                max_party_size=int(row.get("max_party_size") or 2),
                personal_greeting=(row.get("personal_greeting") or "").strip() or None,
            ),
        )
        imported += 1
    db.commit()
    return APIResponse(message=f"Imported {imported} guests from CSV.", data={"imported": imported})


@router.get("/invitations/{invitation_id}/guests", response_model=APIResponse[list[dict]])
def list_guests(
    invitation_id: uuid.UUID,
    q: str | None = None,
    category: str | None = None,
    invite_status: str | None = None,
    group_id: uuid.UUID | None = None,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    stmt = (
        select(Guest)
        .where(Guest.invitation_id == inv.id, Guest.deleted_at.is_(None))
        .options(selectinload(Guest.invitation_link))
        .order_by(Guest.created_at.desc())
    )
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(Guest.full_name.ilike(like), Guest.email.ilike(like), Guest.household_name.ilike(like))
        )
    if category:
        stmt = stmt.where(Guest.category == category)
    if invite_status:
        stmt = stmt.where(Guest.invite_status == invite_status)
    if group_id:
        stmt = stmt.where(
            Guest.id.in_(
                select(GuestGroupMapping.guest_id).where(GuestGroupMapping.group_id == group_id)
            )
        )

    guests = db.scalars(stmt).all()
    all_rsvps = db.scalars(
        select(GuestRSVP).where(GuestRSVP.invitation_id == inv.id).order_by(GuestRSVP.submitted_at.desc())
    ).all()
    rsvp_by_guest: dict[uuid.UUID, list[GuestRSVP]] = {}
    for r in all_rsvps:
        if r.guest_id:
            rsvp_by_guest.setdefault(r.guest_id, []).append(r)

    return APIResponse(
        data=[_serialize_guest(g, inv.slug, rsvp_by_guest.get(g.id, [])) for g in guests]
    )


@router.put("/guests/{guest_id}", response_model=APIResponse[dict])
def update_guest(
    guest_id: uuid.UUID,
    payload: GuestUpdateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    guest = db.get(Guest, guest_id)
    if not guest or guest.deleted_at is not None:
        raise NotFoundError("Guest not found.")
    inv = _owned_invitation(db, guest.invitation_id, auth.user.id)
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(guest, k, v)
    db.commit()
    db.refresh(guest)
    return APIResponse(message="Guest updated.", data=_serialize_guest(guest, inv.slug, []))


@router.post("/guests/{guest_id}/mark-sent", response_model=APIResponse[dict])
def mark_guest_sent(
    guest_id: uuid.UUID,
    channel: str = Query(default="whatsapp"),
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    guest = db.get(Guest, guest_id)
    if not guest or guest.deleted_at is not None:
        raise NotFoundError("Guest not found.")
    inv = _owned_invitation(db, guest.invitation_id, auth.user.id)
    if guest.invite_status == "pending":
        guest.invite_status = "sent"
    if guest.invitation_link:
        guest.invitation_link.sent_at = utcnow()
        guest.invitation_link.sent_channel = channel
    db.add(
        GuestActivityLog(
            invitation_id=inv.id,
            guest_id=guest.id,
            activity_type="link_sent",
            metadata_json={"channel": channel},
        )
    )
    db.commit()
    return APIResponse(message="Guest marked as invited.", data={"invite_status": guest.invite_status})


@router.delete("/guests/{guest_id}", response_model=APIResponse[dict])
def delete_guest(
    guest_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    guest = db.get(Guest, guest_id)
    if not guest or guest.deleted_at is not None:
        raise NotFoundError("Guest not found.")
    _owned_invitation(db, guest.invitation_id, auth.user.id)
    guest.deleted_at = utcnow()
    db.commit()
    return APIResponse(message="Guest removed.", data={"deleted": True})


@router.post("/invitations/{invitation_id}/guest-groups", response_model=APIResponse[dict])
def create_guest_group(
    invitation_id: uuid.UUID,
    payload: GuestGroupCreateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    token = generate_secure_token(18) if payload.enable_contributor_link else None
    grp = GuestGroup(
        invitation_id=inv.id,
        name=payload.name.strip(),
        group_type=payload.group_type,
        contributor_token=token,
        contributor_can_edit=payload.enable_contributor_link,
    )
    db.add(grp)
    db.commit()
    settings = get_settings()
    return APIResponse(
        message="Guest group created.",
        data={
            "id": str(grp.id),
            "name": grp.name,
            "group_type": grp.group_type,
            "contributor_token": grp.contributor_token,
            "contributor_url": f"{settings.FRONTEND_URL.rstrip('/')}/contribute/{grp.contributor_token}"
            if grp.contributor_token
            else None,
        },
    )


@router.get("/invitations/{invitation_id}/guest-groups", response_model=APIResponse[list[dict]])
def list_guest_groups(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    groups = db.scalars(select(GuestGroup).where(GuestGroup.invitation_id == inv.id)).all()
    settings = get_settings()
    return APIResponse(
        data=[
            {
                "id": str(g.id),
                "name": g.name,
                "group_type": g.group_type,
                "contributor_token": g.contributor_token,
                "contributor_url": f"{settings.FRONTEND_URL.rstrip('/')}/contribute/{g.contributor_token}"
                if g.contributor_token
                else None,
            }
            for g in groups
        ]
    )


@router.get("/public/contributor/{token}", response_model=APIResponse[dict])
def get_contributor_group_context(token: str, db: Session = Depends(get_db)):
    grp = db.scalar(select(GuestGroup).where(GuestGroup.contributor_token == token))
    if not grp or not grp.contributor_can_edit:
        raise NotFoundError("Contributor invite link is invalid or disabled.")
    inv = db.get(Invitation, grp.invitation_id)
    if not inv or inv.deleted_at is not None:
        raise NotFoundError("Invitation not found.")
    guests = db.scalars(
        select(Guest)
        .join(GuestGroupMapping, GuestGroupMapping.guest_id == Guest.id)
        .where(GuestGroupMapping.group_id == grp.id, Guest.deleted_at.is_(None))
    ).all()
    return APIResponse(
        data={
            "group_name": grp.name,
            "invitation_title": inv.title,
            "guests": [
                {"id": str(g.id), "full_name": g.full_name, "phone": g.phone, "category": g.category}
                for g in guests
            ],
        }
    )


@router.post("/public/contributor/{token}/guests", response_model=APIResponse[dict])
def add_guest_via_contributor(
    token: str,
    payload: GuestCreateRequest,
    contributor_name: str = Query(default="Family Contributor"),
    db: Session = Depends(get_db),
):
    grp = db.scalar(select(GuestGroup).where(GuestGroup.contributor_token == token))
    if not grp or not grp.contributor_can_edit:
        raise ForbiddenError("Contributor access disabled.")
    inv = db.get(Invitation, grp.invitation_id)
    if not inv or inv.deleted_at is not None:
        raise NotFoundError("Invitation not found.")
    payload.group_ids = [grp.id]
    guest = _create_guest_record(db, inv, payload, contributor_name=contributor_name)
    db.commit()
    return APIResponse(message="Guest added by family contributor.", data={"id": str(guest.id), "full_name": guest.full_name})


@router.get("/invitations/{invitation_id}/guest-analytics", response_model=APIResponse[dict])
def get_guest_analytics(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    guests = db.scalars(
        select(Guest)
        .where(Guest.invitation_id == inv.id, Guest.deleted_at.is_(None))
        .options(selectinload(Guest.invitation_link))
    ).all()
    rsvps = db.scalars(select(GuestRSVP).where(GuestRSVP.invitation_id == inv.id)).all()
    events = db.scalars(select(InvitationEvent).where(InvitationEvent.invitation_id == inv.id)).all()

    total_invited = len(guests)
    total_opened = sum(
        1 for g in guests if g.invitation_link and g.invitation_link.opened_count > 0
    )
    confirmed_rsvps = [r for r in rsvps if r.attendance_status == "attending"]
    declined_rsvps = [r for r in rsvps if r.attendance_status == "not_attending"]
    maybe_rsvps = [r for r in rsvps if r.attendance_status == "maybe"]

    expected_attendees = sum(r.guest_count for r in confirmed_rsvps)
    responded_guest_ids = {r.guest_id for r in rsvps if r.guest_id}
    pending_count = max(0, total_invited - len(responded_guest_ids))
    response_rate = round((len(rsvps) / total_invited) * 100, 1) if total_invited else 0.0

    event_breakdown = []
    for ev in events:
        ev_rsvps = [r for r in confirmed_rsvps if r.event_id == ev.id]
        event_breakdown.append(
            {
                "event_id": str(ev.id),
                "event_name": ev.event_name,
                "confirmed_responses": len(ev_rsvps),
                "expected_headcount": sum(r.guest_count for r in ev_rsvps),
            }
        )

    return APIResponse(
        data={
            "total_invited": total_invited,
            "total_opened": total_opened,
            "confirmed": len(confirmed_rsvps),
            "declined": len(declined_rsvps),
            "maybe": len(maybe_rsvps),
            "pending": pending_count,
            "total_expected_attendees": expected_attendees,
            "response_rate_percent": response_rate,
            "event_breakdown": event_breakdown,
        }
    )


@router.get("/invitations/{invitation_id}/guests/export")
def export_guests(
    invitation_id: uuid.UUID,
    format: str = Query(default="csv", pattern="^(csv|xlsx)$"),
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    guests = db.scalars(
        select(Guest)
        .where(Guest.invitation_id == inv.id, Guest.deleted_at.is_(None))
        .options(selectinload(Guest.invitation_link))
    ).all()
    rsvps = db.scalars(select(GuestRSVP).where(GuestRSVP.invitation_id == inv.id)).all()
    rsvp_map = {r.guest_id: r for r in rsvps if r.guest_id}

    headers = [
        "Full Name",
        "Category",
        "Household",
        "Email",
        "Phone",
        "WhatsApp",
        "Invite Status",
        "RSVP Status",
        "Party Size",
        "Dietary Requirements",
    ]
    rows = []
    for g in guests:
        r = rsvp_map.get(g.id)
        rows.append(
            [
                g.full_name,
                g.category,
                g.household_name or "",
                g.email or "",
                g.phone or "",
                g.whatsapp_number or "",
                g.invite_status,
                r.attendance_status if r else "pending",
                r.guest_count if r else 0,
                r.dietary_requirements if r else "",
            ]
        )

    if format == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Guests"
        ws.append(headers)
        for row in rows:
            ws.append(row)
        out = io.BytesIO()
        wb.save(out)
        return Response(
            content=out.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{inv.slug}-guests.xlsx"'},
        )

    csv_buf = io.StringIO()
    writer = csv.writer(csv_buf)
    writer.writerow(headers)
    writer.writerows(rows)
    return Response(
        content=csv_buf.getvalue().encode("utf-8"),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{inv.slug}-guests.csv"'},
    )


@router.post("/public/rsvp/{token}", response_model=APIResponse[dict], dependencies=[Depends(rate_limit("public_rsvp", 30, 60))])
def submit_rsvp_by_token(token: str, payload: PublicRSVPRequest, db: Session = Depends(get_db)):
    """Submit RSVP via guest personal token OR invitation slug."""
    link = db.scalar(select(GuestInvitationLink).where(GuestInvitationLink.token == token))
    guest = db.get(Guest, link.guest_id) if link else None
    inv = None
    if link:
        inv = db.get(Invitation, link.invitation_id)
    else:
        inv = db.scalar(
            select(Invitation).where(
                Invitation.slug == token,
                Invitation.status == "published",
                Invitation.deleted_at.is_(None),
            )
        )
    if not inv or inv.deleted_at is not None or inv.status != "published":
        raise NotFoundError("Invitation or guest RSVP link not found.")

    rsvp = GuestRSVP(
        invitation_id=inv.id,
        guest_id=guest.id if guest else None,
        event_id=payload.event_id,
        respondent_name=payload.respondent_name.strip(),
        respondent_email=payload.respondent_email,
        respondent_phone=payload.respondent_phone,
        attendance_status=payload.attendance_status,
        guest_count=payload.guest_count,
        dietary_requirements=payload.dietary_requirements,
        notes=payload.notes,
    )
    db.add(rsvp)
    db.flush()
    for ans in payload.answers:
        db.add(
            GuestRSVPAnswer(
                rsvp_id=rsvp.id,
                question_key=ans.question_key,
                question_label=ans.question_label,
                answer_text=ans.answer_text,
            )
        )
    if guest:
        guest.invite_status = "rsvped"
    db.add(
        GuestActivityLog(
            invitation_id=inv.id,
            guest_id=guest.id if guest else None,
            activity_type="rsvp_submitted",
            metadata_json={"status": payload.attendance_status, "count": payload.guest_count},
        )
    )
    db.commit()
    return APIResponse(
        message="Thank you! Your RSVP has been recorded.",
        data={"rsvp_id": str(rsvp.id), "attendance_status": rsvp.attendance_status},
    )


@router.post("/public/invitations/{slug}/wishes", response_model=APIResponse[dict], dependencies=[Depends(rate_limit("public_wishes", 20, 60))])
def submit_guest_wish(slug: str, payload: PublicWishRequest, db: Session = Depends(get_db)):
    inv = db.scalar(
        select(Invitation).where(
            Invitation.slug == slug,
            Invitation.status == "published",
            Invitation.deleted_at.is_(None),
        )
    )
    if not inv:
        raise NotFoundError("Published invitation not found.")
    guest_id = None
    if payload.guest_token:
        link = db.scalar(
            select(GuestInvitationLink).where(
                GuestInvitationLink.token == payload.guest_token,
                GuestInvitationLink.invitation_id == inv.id,
            )
        )
        if link:
            guest_id = link.guest_id
    wish = GuestWish(
        invitation_id=inv.id,
        guest_id=guest_id,
        sender_name=payload.sender_name.strip(),
        relationship_label=payload.relationship_label,
        message=payload.message.strip(),
        is_approved=True,
        is_hidden=False,
    )
    db.add(wish)
    db.commit()
    return APIResponse(
        message="Your blessing has been shared with the couple.",
        data={"id": str(wish.id), "sender_name": wish.sender_name, "message": wish.message},
    )


@router.get("/invitations/{invitation_id}/wishes", response_model=APIResponse[list[dict]])
def list_invitation_wishes(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _owned_invitation(db, invitation_id, auth.user.id)
    wishes = db.scalars(
        select(GuestWish)
        .where(GuestWish.invitation_id == inv.id)
        .order_by(GuestWish.created_at.desc())
    ).all()
    return APIResponse(
        data=[
            {
                "id": str(w.id),
                "sender_name": w.sender_name,
                "relationship_label": w.relationship_label,
                "message": w.message,
                "is_approved": w.is_approved,
                "is_hidden": w.is_hidden,
                "created_at": w.created_at.isoformat(),
            }
            for w in wishes
        ]
    )


@router.patch("/wishes/{wish_id}", response_model=APIResponse[dict])
def moderate_wish(
    wish_id: uuid.UUID,
    payload: WishModerateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    wish = db.get(GuestWish, wish_id)
    if not wish:
        raise NotFoundError("Wish not found.")
    _owned_invitation(db, wish.invitation_id, auth.user.id)
    if payload.is_approved is not None:
        wish.is_approved = payload.is_approved
    if payload.is_hidden is not None:
        wish.is_hidden = payload.is_hidden
    db.commit()
    return APIResponse(message="Wish visibility updated.", data={"is_hidden": wish.is_hidden})


@router.delete("/wishes/{wish_id}", response_model=APIResponse[dict])
def delete_wish(
    wish_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    wish = db.get(GuestWish, wish_id)
    if not wish:
        raise NotFoundError("Wish not found.")
    _owned_invitation(db, wish.invitation_id, auth.user.id)
    db.delete(wish)
    db.commit()
    return APIResponse(message="Wish deleted.", data={"deleted": True})
