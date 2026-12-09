"""Invitation Builder, Live Editor, Photo/Audio/QR, Versioning, Publishing, and Public View APIs."""

from datetime import timedelta, timezone
import io
import re
import secrets
import uuid

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import Response
import qrcode
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import AuthContext, get_current_auth
from app.core.config import get_settings
from app.core.database import get_db, utcnow
from app.core.exceptions import AppException, ConflictError, NotFoundError
from app.core.security import generate_secure_token, validate_upload_content
from app.integrations.storage import build_storage_key, get_storage_provider
from app.models import (
    Guest,
    GuestActivityLog,
    GuestInvitationLink,
    GuestRSVP,
    GuestWish,
    Invitation,
    InvitationCoupleDetail,
    InvitationCustomisation,
    InvitationEvent,
    InvitationFamilyDetail,
    InvitationMember,
    InvitationMusic,
    InvitationPhoto,
    InvitationPublishHistory,
    InvitationSection,
    InvitationVersion,
    Template,
    TemplateColourPalette,
)
from app.schemas.common import APIResponse
from app.schemas.invitations import (
    EventPayload,
    EventReorderRequest,
    ExportRequest,
    ImportLocalDraftRequest,
    InvitationCreateRequest,
    InvitationUpdateRequest,
    MemberInviteRequest,
    PhotoReorderRequest,
    PublishInvitationRequest,
    SwitchTemplateRequest,
)
from app.seed.music_library_data import CURATED_MUSIC_LIBRARY
from app.services.notification_service import create_in_app_notification, dispatch_templated_email
from app.workers.tasks import (
    generate_invitation_mp4_task,
    optimize_uploaded_image,
    render_invitation_pdf_bytes,
)

router = APIRouter(tags=["Invitations"])

DEFAULT_SECTION_ORDER = [
    "hero", "couple", "family", "countdown", "story", "events", "gallery", "maps", "dress_code", "schedule", "rsvp", "wishes", "gift", "thank_you", "music"
]


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", value.lower()).strip("-")
    return cleaned[:90] or "wedding-invitation"


def _unique_slug(db: Session, base: str, exclude_id: uuid.UUID | None = None) -> str:
    candidate = _slugify(base)
    stmt = select(Invitation).where(Invitation.slug == candidate)
    if exclude_id:
        stmt = stmt.where(Invitation.id != exclude_id)
    if not db.scalar(stmt):
        return candidate
    return f"{candidate}-{secrets.token_hex(3)}"


def _hydrate_invitation_stmt(inv_id: uuid.UUID | None = None, slug: str | None = None):
    stmt = select(Invitation).where(Invitation.deleted_at.is_(None)).options(
        selectinload(Invitation.template).selectinload(Template.colour_palettes),
        selectinload(Invitation.template).selectinload(Template.assets),
        selectinload(Invitation.couple_details),
        selectinload(Invitation.family_details),
        selectinload(Invitation.events),
        selectinload(Invitation.photos),
        selectinload(Invitation.music),
        selectinload(Invitation.sections),
        selectinload(Invitation.customisations),
    )
    if inv_id is not None:
        stmt = stmt.where(Invitation.id == inv_id)
    if slug is not None:
        stmt = stmt.where(Invitation.slug == slug)
    return stmt


def _get_owned_invitation(db: Session, inv_id: uuid.UUID, user_id: uuid.UUID) -> Invitation:
    inv = db.scalar(_hydrate_invitation_stmt(inv_id=inv_id))
    if not inv:
        raise NotFoundError("Invitation not found.")
    if inv.user_id == user_id:
        return inv
    member = db.scalar(
        select(InvitationMember).where(
            InvitationMember.invitation_id == inv.id,
            InvitationMember.user_id == user_id,
        )
    )
    if not member:
        raise NotFoundError("Invitation not found.")
    return inv


def _serialize_invitation(db: Session, inv: Invitation, include_private_urls: bool = True) -> dict:
    storage = get_storage_provider()
    settings = get_settings()

    def _photo_url(key: str | None, is_public: bool = False) -> str | None:
        if not key:
            return None
        if is_public:
            return storage.get_public_url(key)
        return storage.create_signed_download_url(key) if include_private_urls else storage.create_signed_download_url(key)

    couple = inv.couple_details
    family = inv.family_details
    cust = inv.customisations
    music = inv.music
    tpl = inv.template

    return {
        "id": str(inv.id),
        "slug": inv.slug,
        "public_url": f"{settings.FRONTEND_URL.rstrip('/')}/i/{inv.slug}",
        "title": inv.title,
        "status": inv.status,
        "wedding_category": inv.wedding_category,
        "religion_style": inv.religion_style,
        "invitation_language": inv.invitation_language,
        "website_timezone": inv.website_timezone,
        "time_format": inv.time_format,
        "wedding_date": inv.wedding_date.isoformat() if inv.wedding_date else None,
        "is_paid": inv.is_paid,
        "is_trial": inv.is_trial,
        "trial_started_at": inv.trial_started_at.isoformat() if inv.trial_started_at else None,
        "trial_expires_at": inv.trial_expires_at.isoformat() if inv.trial_expires_at else None,
        "trial_guest_limit": inv.trial_guest_limit,
        "trial_views_used": inv.trial_views_used,
        "co_edit_token": inv.co_edit_token,
        "guest_limit": inv.guest_limit,
        "published_at": inv.published_at.isoformat() if inv.published_at else None,
        "view_count": inv.view_count,
        "created_at": inv.created_at.isoformat(),
        "updated_at": inv.updated_at.isoformat(),
        "template": {
            "id": str(tpl.id),
            "code": tpl.code,
            "slug": tpl.slug,
            "name": tpl.name,
            "thumbnail_url": tpl.thumbnail_url,
            "is_premium": tpl.is_premium,
            "design_config": tpl.design_config,
            "supported_sections": tpl.supported_sections,
            "palettes": [
                {
                    "id": str(p.id),
                    "name": p.name,
                    "primary_hex": p.primary_hex,
                    "secondary_hex": p.secondary_hex,
                    "accent_hex": p.accent_hex,
                    "background_hex": p.background_hex,
                    "text_hex": p.text_hex,
                    "is_default": p.is_default,
                }
                for p in tpl.colour_palettes
            ],
            "assets": {a.asset_type: a.public_url for a in tpl.assets},
        } if tpl else None,
        "couple_details": {
            "bride_full_name": couple.bride_full_name if couple else "",
            "groom_full_name": couple.groom_full_name if couple else "",
            "bride_display_name": couple.bride_display_name if couple else "",
            "groom_display_name": couple.groom_display_name if couple else "",
            "bride_photo_url": _photo_url(couple.bride_photo_key) if couple else None,
            "groom_photo_url": _photo_url(couple.groom_photo_key) if couple else None,
            "couple_photo_url": _photo_url(couple.couple_photo_key) if couple else None,
            "bride_dob": couple.bride_dob.isoformat() if couple and couple.bride_dob else None,
            "groom_dob": couple.groom_dob.isoformat() if couple and couple.groom_dob else None,
            "love_story": couple.love_story if couple else "",
            "couple_description": couple.couple_description if couple else "",
            "invitation_wording": couple.invitation_wording if couple else "",
        },
        "family_details": {
            "show_family_section": family.show_family_section if family else True,
            "bride_father_name": family.bride_father_name if family else None,
            "bride_mother_name": family.bride_mother_name if family else None,
            "bride_family_name": family.bride_family_name if family else None,
            "bride_family_address": family.bride_family_address if family else None,
            "groom_father_name": family.groom_father_name if family else None,
            "groom_mother_name": family.groom_mother_name if family else None,
            "groom_family_name": family.groom_family_name if family else None,
            "groom_family_address": family.groom_family_address if family else None,
            "cultural_blessing_header": family.cultural_blessing_header if family else None,
        },
        "events": [
            {
                "id": str(e.id),
                "event_type": e.event_type,
                "event_name": e.event_name,
                "event_date": e.event_date.isoformat() if e.event_date else None,
                "start_time": e.start_time,
                "end_time": e.end_time,
                "venue_name": e.venue_name,
                "address": e.address,
                "google_maps_url": e.google_maps_url,
                "description": e.description,
                "dress_code": e.dress_code,
                "rsvp_enabled": e.rsvp_enabled,
                "sort_order": e.sort_order,
            }
            for e in inv.events
        ],
        "photos": [
            {
                "id": str(ph.id),
                "url": _photo_url(ph.storage_key),
                "caption": ph.caption,
                "alt_text": ph.alt_text,
                "sort_order": ph.sort_order,
                "is_cover": ph.is_cover,
            }
            for ph in inv.photos
        ],
        "music": {
            "source_type": music.source_type if music else "library",
            "library_track_id": music.library_track_id if music else "track-kasavu-flute",
            "track_title": music.track_title if music else "Malabar Morning Flute",
            "artist_name": music.artist_name if music else "Pranaya Classical Ensemble",
            "is_enabled": music.is_enabled if music else True,
            "volume_percent": music.volume_percent if music else 65,
            "autoplay_after_interaction": music.autoplay_after_interaction if music else True,
            "music_start_sec": music.music_start_sec if music else 0,
            "music_end_sec": music.music_end_sec if music else None,
            "audio_url": _photo_url(music.audio_storage_key) if music and music.audio_storage_key else None,
        },
        "sections": [
            {
                "section_key": s.section_key,
                "is_visible": s.is_visible,
                "title_override": s.title_override,
                "background_override": s.background_override,
                "sort_order": s.sort_order,
                "config_json": s.config_json,
            }
            for s in inv.sections
        ],
        "customisations": {
            "primary_color": cust.primary_color if cust else None,
            "secondary_color": cust.secondary_color if cust else None,
            "accent_color": cust.accent_color if cust else None,
            "background_color": cust.background_color if cust else None,
            "text_color": cust.text_color if cust else None,
            "heading_font": cust.heading_font if cust else None,
            "body_font": cust.body_font if cust else None,
            "font_scale": cust.font_scale if cust else "md",
            "gallery_layout": cust.gallery_layout if cust else "masonry",
            "animation_preset": cust.animation_preset if cust else "subtle",
            "decorative_motif": cust.decorative_motif if cust else None,
            "display_format": cust.display_format if cust else "scroll_story",
            "gift_enabled": cust.gift_enabled if cust else False,
            "gift_side": cust.gift_side if cust else "both",
            "gift_upi_id": cust.gift_upi_id if cust else None,
            "gift_qr_url": _photo_url(cust.gift_qr_storage_key) if cust and cust.gift_qr_storage_key else None,
            "gift_bank_details": cust.gift_bank_details if cust else {},
            "rsvp_custom_questions": cust.rsvp_custom_questions if cust else [],
            "custom_styles": cust.custom_styles if cust else {},
        },
    }


def _create_version_snapshot(db: Session, inv: Invitation, actor_id: uuid.UUID, summary: str) -> None:
    latest = db.scalar(
        select(InvitationVersion)
        .where(InvitationVersion.invitation_id == inv.id)
        .order_by(InvitationVersion.version_number.desc())
    )
    next_num = (latest.version_number + 1) if latest else 1
    snapshot = _serialize_invitation(db, inv, include_private_urls=False)
    db.add(
        InvitationVersion(
            invitation_id=inv.id,
            version_number=next_num,
            created_by=actor_id,
            change_summary=summary[:250],
            snapshot_data=snapshot,
        )
    )


@router.get("/invitations/music-library", response_model=APIResponse[list[dict]])
def list_curated_music(q: str | None = None):
    if q:
        low = q.strip().lower()
        return APIResponse(
            data=[
                t for t in CURATED_MUSIC_LIBRARY
                if low in t["title"].lower() or low in t["artist"].lower() or low in t["mood"].lower()
            ]
        )
    return APIResponse(data=CURATED_MUSIC_LIBRARY)


@router.post("/invitations/import-local-draft", response_model=APIResponse[dict])
def import_local_draft(
    payload: ImportLocalDraftRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    """Persist a guest's localStorage draft into their authenticated account without losing any edits."""
    tpl = None
    try:
        tpl_uuid = uuid.UUID(payload.template_slug_or_id)
        tpl = db.get(Template, tpl_uuid)
    except ValueError:
        tpl = db.scalar(select(Template).where(Template.slug == payload.template_slug_or_id))
    if not tpl:
        tpl = db.scalar(select(Template).where(Template.is_active.is_(True)).limit(1))
    if not tpl:
        raise NotFoundError("No active template found.")

    slug = _unique_slug(db, payload.title)
    inv = Invitation(
        user_id=auth.user.id,
        template_id=tpl.id,
        slug=slug,
        title=payload.title.strip(),
        status="draft",
        wedding_category=payload.wedding_category,
        religion_style=payload.religion_style,
        invitation_language=payload.invitation_language,
        website_timezone=payload.website_timezone,
        time_format=payload.time_format,
        wedding_date=payload.wedding_date,
        is_paid=not tpl.is_premium,
        guest_limit=200,
    )
    db.add(inv)
    db.flush()

    cd = payload.couple_details
    db.add(
        InvitationCoupleDetail(
            invitation_id=inv.id,
            **(cd.model_dump() if cd else {"invitation_wording": "Together with our families, we joyfully invite you to celebrate our wedding."}),
        )
    )
    fd = payload.family_details
    db.add(
        InvitationFamilyDetail(
            invitation_id=inv.id,
            **(fd.model_dump() if fd else {"show_family_section": True}),
        )
    )
    m = payload.music
    db.add(
        InvitationMusic(
            invitation_id=inv.id,
            **(m.model_dump() if m else {"source_type": "library", "library_track_id": CURATED_MUSIC_LIBRARY[0]["id"], "track_title": CURATED_MUSIC_LIBRARY[0]["title"], "artist_name": CURATED_MUSIC_LIBRARY[0]["artist"]}),
        )
    )
    cs = payload.customisations
    db.add(
        InvitationCustomisation(
            invitation_id=inv.id,
            **(cs.model_dump() if cs else {}),
        )
    )
    for idx, ev in enumerate(payload.events):
        db.add(InvitationEvent(invitation_id=inv.id, **{**ev.model_dump(exclude={"id"}), "sort_order": idx}))
    sec_keys = payload.sections or [
        {"section_key": k, "is_visible": k not in ("dress_code", "schedule"), "sort_order": i}
        for i, k in enumerate(DEFAULT_SECTION_ORDER)
    ]
    for idx, s in enumerate(sec_keys):
        if isinstance(s, dict):
            db.add(InvitationSection(invitation_id=inv.id, **s))
        else:
            db.add(InvitationSection(invitation_id=inv.id, **s.model_dump()))

    db.commit()
    hydrated = _get_owned_invitation(db, inv.id, auth.user.id)
    _create_version_snapshot(db, hydrated, auth.user.id, "Imported from guest device draft")
    db.commit()
    return APIResponse(message="Draft saved permanently to your account.", data=_serialize_invitation(db, hydrated))


@router.post("/invitations/join/{co_edit_token}", response_model=APIResponse[dict])
def join_co_edit_invitation(
    co_edit_token: str,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = db.scalar(select(Invitation).where(Invitation.co_edit_token == co_edit_token, Invitation.deleted_at.is_(None)))
    if not inv:
        raise NotFoundError("Co-editing invitation link is invalid or revoked.")
    if inv.user_id != auth.user.id:
        existing = db.scalar(
            select(InvitationMember).where(
                InvitationMember.invitation_id == inv.id,
                InvitationMember.user_id == auth.user.id,
            )
        )
        if not existing:
            db.add(
                InvitationMember(
                    invitation_id=inv.id,
                    user_id=auth.user.id,
                    invited_email=auth.user.email,
                    role="editor",
                    status="accepted",
                )
            )
            db.commit()
    return APIResponse(message="Joined invitation as co-editor.", data={"invitation_id": str(inv.id)})


@router.post("/invitations", response_model=APIResponse[dict])
def create_invitation(
    payload: InvitationCreateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    tpl = db.scalar(
        select(Template)
        .where(Template.id == payload.template_id, Template.is_active.is_(True), Template.deleted_at.is_(None))
        .options(selectinload(Template.colour_palettes))
    )
    if not tpl:
        raise NotFoundError("Selected template does not exist or is inactive.")

    slug = _unique_slug(db, payload.slug or payload.title)
    default_pal = next((p for p in tpl.colour_palettes if p.is_default), tpl.colour_palettes[0] if tpl.colour_palettes else None)

    inv = Invitation(
        user_id=auth.user.id,
        template_id=tpl.id,
        palette_id=default_pal.id if default_pal else None,
        slug=slug,
        title=payload.title.strip(),
        status="draft",
        wedding_category=payload.wedding_category,
        religion_style=payload.religion_style,
        invitation_language=payload.invitation_language,
        website_timezone=payload.website_timezone,
        time_format=payload.time_format,
        wedding_date=payload.wedding_date,
        is_paid=not tpl.is_premium,
        guest_limit=200,
    )
    db.add(inv)
    db.flush()

    cd = payload.couple_details
    db.add(
        InvitationCoupleDetail(
            invitation_id=inv.id,
            bride_full_name=cd.bride_full_name if cd else "",
            groom_full_name=cd.groom_full_name if cd else "",
            bride_display_name=cd.bride_display_name if cd else "",
            groom_display_name=cd.groom_display_name if cd else "",
            love_story=cd.love_story if cd else "",
            couple_description=cd.couple_description if cd else "",
            invitation_wording=cd.invitation_wording
            if cd and cd.invitation_wording
            else "Together with our families, we joyfully invite you to celebrate our wedding.",
        )
    )
    db.add(
        InvitationFamilyDetail(
            invitation_id=inv.id,
            show_family_section=payload.wedding_category != "western",
        )
    )
    db.add(
        InvitationMusic(
            invitation_id=inv.id,
            source_type="library",
            library_track_id=CURATED_MUSIC_LIBRARY[0]["id"],
            track_title=CURATED_MUSIC_LIBRARY[0]["title"],
            artist_name=CURATED_MUSIC_LIBRARY[0]["artist"],
            is_enabled=True,
        )
    )
    db.add(
        InvitationCustomisation(
            invitation_id=inv.id,
            primary_color=default_pal.primary_hex if default_pal else "#173F35",
            secondary_color=default_pal.secondary_hex if default_pal else "#F8F5EF",
            accent_color=default_pal.accent_hex if default_pal else "#C6A66B",
            background_color=default_pal.background_hex if default_pal else "#FCF9F3",
            text_color=default_pal.text_hex if default_pal else "#292B29",
            heading_font=tpl.design_config.get("heading_font", "Cormorant Garamond, serif"),
            body_font=tpl.design_config.get("body_font", "Plus Jakarta Sans, sans-serif"),
            decorative_motif=tpl.design_config.get("motif"),
        )
    )
    for idx, skey in enumerate(DEFAULT_SECTION_ORDER):
        db.add(
            InvitationSection(
                invitation_id=inv.id,
                section_key=skey,
                is_visible=skey in (tpl.supported_sections or DEFAULT_SECTION_ORDER),
                sort_order=idx,
            )
        )
    db.commit()
    hydrated = _get_owned_invitation(db, inv.id, auth.user.id)
    _create_version_snapshot(db, hydrated, auth.user.id, "Initial draft created")
    db.commit()
    return APIResponse(message="Invitation draft created.", data=_serialize_invitation(db, hydrated))


@router.get("/invitations", response_model=APIResponse[list[dict]])
def list_my_invitations(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    shared_ids = select(InvitationMember.invitation_id).where(
        or_(InvitationMember.user_id == auth.user.id, InvitationMember.invited_email == auth.user.email)
    )
    invs = db.scalars(
        select(Invitation)
        .where(
            Invitation.deleted_at.is_(None),
            or_(Invitation.user_id == auth.user.id, Invitation.id.in_(shared_ids)),
        )
        .options(
            selectinload(Invitation.template),
            selectinload(Invitation.couple_details),
        )
        .order_by(Invitation.updated_at.desc())
    ).all()

    results = []
    for inv in invs:
        total_guests = db.query(Guest).filter(Guest.invitation_id == inv.id, Guest.deleted_at.is_(None)).count()
        confirmed = db.query(GuestRSVP).filter(GuestRSVP.invitation_id == inv.id, GuestRSVP.attendance_status == "attending").count()
        results.append(
            {
                "id": str(inv.id),
                "slug": inv.slug,
                "title": inv.title,
                "status": inv.status,
                "is_paid": inv.is_paid,
                "is_trial": inv.is_trial,
                "trial_expires_at": inv.trial_expires_at.isoformat() if inv.trial_expires_at else None,
                "trial_guest_limit": inv.trial_guest_limit,
                "trial_views_used": inv.trial_views_used,
                "wedding_date": inv.wedding_date.isoformat() if inv.wedding_date else None,
                "created_at": inv.created_at.isoformat(),
                "updated_at": inv.updated_at.isoformat(),
                "view_count": inv.view_count,
                "template_name": inv.template.name if inv.template else "",
                "template_thumbnail": inv.template.thumbnail_url if inv.template else "",
                "bride_name": inv.couple_details.bride_display_name or inv.couple_details.bride_full_name if inv.couple_details else "",
                "groom_name": inv.couple_details.groom_display_name or inv.couple_details.groom_full_name if inv.couple_details else "",
                "guest_count": total_guests,
                "confirmed_rsvps": confirmed,
            }
        )
    return APIResponse(data=results)


@router.get("/invitations/{invitation_id}", response_model=APIResponse[dict])
def get_invitation(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    return APIResponse(data=_serialize_invitation(db, inv))


@router.put("/invitations/{invitation_id}", response_model=APIResponse[dict])
def update_invitation(
    invitation_id: uuid.UUID,
    payload: InvitationUpdateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)

    if payload.title is not None:
        inv.title = payload.title.strip()
    if payload.slug is not None and _slugify(payload.slug) != inv.slug:
        candidate = _slugify(payload.slug)
        taken = db.scalar(select(Invitation).where(Invitation.slug == candidate, Invitation.id != inv.id))
        if taken:
            raise ConflictError("That custom URL slug is already in use.")
        inv.slug = candidate
    for field in ("wedding_category", "religion_style", "invitation_language", "website_timezone", "time_format", "wedding_date", "palette_id"):
        val = getattr(payload, field)
        if val is not None:
            setattr(inv, field, val)

    if payload.couple_details and inv.couple_details:
        for k, v in payload.couple_details.model_dump().items():
            setattr(inv.couple_details, k, v)
    if payload.family_details and inv.family_details:
        for k, v in payload.family_details.model_dump().items():
            setattr(inv.family_details, k, v)
    if payload.music and inv.music:
        for k, v in payload.music.model_dump().items():
            setattr(inv.music, k, v)
    if payload.customisations and inv.customisations:
        for k, v in payload.customisations.model_dump().items():
            setattr(inv.customisations, k, v)

    if payload.sections is not None:
        sec_map = {s.section_key: s for s in inv.sections}
        for sp in payload.sections:
            row = sec_map.get(sp.section_key)
            if row:
                row.is_visible = sp.is_visible
                row.title_override = sp.title_override
                row.background_override = sp.background_override
                row.sort_order = sp.sort_order
                row.config_json = sp.config_json

    if payload.events is not None:
        existing_map = {e.id: e for e in inv.events}
        keep_ids: set[uuid.UUID] = set()
        for idx, ep in enumerate(payload.events):
            if ep.id and ep.id in existing_map:
                ev = existing_map[ep.id]
                for k, v in ep.model_dump(exclude={"id"}).items():
                    setattr(ev, k, v)
                ev.sort_order = ep.sort_order if ep.sort_order is not None else idx
                keep_ids.add(ev.id)
            else:
                new_ev = InvitationEvent(
                    invitation_id=inv.id,
                    **ep.model_dump(exclude={"id"}),
                )
                new_ev.sort_order = ep.sort_order if ep.sort_order else idx
                db.add(new_ev)
                db.flush()
                keep_ids.add(new_ev.id)
        for eid, ev in existing_map.items():
            if eid not in keep_ids:
                db.delete(ev)

    db.commit()
    refreshed = _get_owned_invitation(db, inv.id, auth.user.id)
    if payload.save_version:
        _create_version_snapshot(db, refreshed, auth.user.id, payload.change_summary or "Saved edits")
        db.commit()
    return APIResponse(message="Invitation updated.", data=_serialize_invitation(db, refreshed))


@router.post("/invitations/{invitation_id}/switch-template", response_model=APIResponse[dict])
def switch_invitation_template(
    invitation_id: uuid.UUID,
    payload: SwitchTemplateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    """Switch template seamlessly without modifying couple, family, events, photos, or RSVP data."""
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    tpl = db.scalar(
        select(Template)
        .where(Template.id == payload.template_id, Template.is_active.is_(True), Template.deleted_at.is_(None))
        .options(selectinload(Template.colour_palettes))
    )
    if not tpl:
        raise NotFoundError("Target template not found.")

    _create_version_snapshot(db, inv, auth.user.id, f"Before switching template to {tpl.name}")
    inv.template_id = tpl.id
    pal = None
    if payload.palette_id:
        pal = db.get(TemplateColourPalette, payload.palette_id)
    if not pal:
        pal = next((p for p in tpl.colour_palettes if p.is_default), tpl.colour_palettes[0] if tpl.colour_palettes else None)
    if pal and inv.customisations:
        inv.palette_id = pal.id
        inv.customisations.primary_color = pal.primary_hex
        inv.customisations.secondary_color = pal.secondary_hex
        inv.customisations.accent_color = pal.accent_hex
        inv.customisations.background_color = pal.background_hex
        inv.customisations.text_color = pal.text_hex
        inv.customisations.decorative_motif = tpl.design_config.get("motif")
        inv.customisations.heading_font = tpl.design_config.get("heading_font", inv.customisations.heading_font)
        inv.customisations.body_font = tpl.design_config.get("body_font", inv.customisations.body_font)

    db.commit()
    refreshed = _get_owned_invitation(db, inv.id, auth.user.id)
    return APIResponse(message=f"Switched template to {tpl.name} with all content preserved.", data=_serialize_invitation(db, refreshed))


@router.post("/invitations/{invitation_id}/events", response_model=APIResponse[dict])
def add_invitation_event(
    invitation_id: uuid.UUID,
    payload: EventPayload,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    ev = InvitationEvent(
        invitation_id=inv.id,
        **payload.model_dump(exclude={"id"}),
    )
    if ev.sort_order == 0:
        ev.sort_order = len(inv.events)
    db.add(ev)
    db.commit()
    return APIResponse(message="Event added.", data={"id": str(ev.id), "event_name": ev.event_name})


@router.put("/invitations/{invitation_id}/events/reorder", response_model=APIResponse[dict])
def reorder_events(
    invitation_id: uuid.UUID,
    payload: EventReorderRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    ev_map = {e.id: e for e in inv.events}
    for idx, eid in enumerate(payload.event_ids):
        if eid in ev_map:
            ev_map[eid].sort_order = idx
    db.commit()
    return APIResponse(message="Events reordered.", data={"reordered": True})


@router.delete("/invitations/{invitation_id}/events/{event_id}", response_model=APIResponse[dict])
def delete_invitation_event(
    invitation_id: uuid.UUID,
    event_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    ev = next((e for e in inv.events if e.id == event_id), None)
    if not ev:
        raise NotFoundError("Event not found.")
    db.delete(ev)
    db.commit()
    return APIResponse(message="Event deleted.", data={"deleted": True})


@router.post("/invitations/{invitation_id}/photos", response_model=APIResponse[dict])
async def upload_invitation_photo(
    invitation_id: uuid.UUID,
    file: UploadFile = File(...),
    caption: str | None = Form(default=None),
    is_cover: bool = Form(default=False),
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    settings = get_settings()
    raw = await file.read()
    try:
        validate_upload_content(raw, file.content_type or "application/octet-stream", settings.max_upload_size_bytes)
    except ValueError as exc:
        raise AppException(str(exc), status_code=400) from exc

    storage = get_storage_provider()
    key = build_storage_key(f"invitations/{inv.id}/photos", file.filename or "photo.png")
    storage.upload_bytes(bucket_kind="private", key=key, data=raw, content_type=file.content_type or "image/png")

    photo = InvitationPhoto(
        invitation_id=inv.id,
        storage_key=key,
        caption=caption,
        alt_text=caption or f"{inv.title} photo",
        sort_order=len(inv.photos),
        is_cover=is_cover,
    )
    db.add(photo)
    db.commit()
    try:
        optimize_uploaded_image.delay("private", key)
    except Exception:
        pass

    return APIResponse(
        message="Photo uploaded.",
        data={
            "id": str(photo.id),
            "url": storage.create_signed_download_url(key),
            "caption": photo.caption,
            "is_cover": photo.is_cover,
        },
    )


@router.put("/invitations/{invitation_id}/photos/reorder", response_model=APIResponse[dict])
def reorder_photos(
    invitation_id: uuid.UUID,
    payload: PhotoReorderRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    pmap = {p.id: p for p in inv.photos}
    for idx, pid in enumerate(payload.photo_ids):
        if pid in pmap:
            pmap[pid].sort_order = idx
    db.commit()
    return APIResponse(message="Gallery reordered.", data={"reordered": True})


@router.delete("/invitations/{invitation_id}/photos/{photo_id}", response_model=APIResponse[dict])
def delete_invitation_photo(
    invitation_id: uuid.UUID,
    photo_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    photo = next((p for p in inv.photos if p.id == photo_id), None)
    if not photo:
        raise NotFoundError("Photo not found.")
    storage = get_storage_provider()
    storage.delete_object("private", photo.storage_key)
    db.delete(photo)
    db.commit()
    return APIResponse(message="Photo deleted.", data={"deleted": True})


@router.post("/invitations/{invitation_id}/gift-qr", response_model=APIResponse[dict])
async def upload_gift_qr(
    invitation_id: uuid.UUID,
    file: UploadFile = File(...),
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    settings = get_settings()
    raw = await file.read()
    try:
        validate_upload_content(raw, file.content_type or "image/png", settings.max_upload_size_bytes)
    except ValueError as exc:
        raise AppException(str(exc), status_code=400) from exc

    storage = get_storage_provider()
    key = build_storage_key(f"invitations/{inv.id}/gift", file.filename or "gift-qr.png")
    storage.upload_bytes(bucket_kind="private", key=key, data=raw, content_type=file.content_type or "image/png")
    if inv.customisations:
        inv.customisations.gift_qr_storage_key = key
        inv.customisations.gift_enabled = True
    db.commit()
    return APIResponse(
        message="Gift QR uploaded securely.",
        data={"gift_qr_url": storage.create_signed_download_url(key)},
    )


@router.post("/invitations/{invitation_id}/publish", response_model=APIResponse[dict])
def publish_invitation(
    invitation_id: uuid.UUID,
    payload: PublishInvitationRequest | None = None,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    settings = get_settings()
    start_trial = bool(payload and payload.start_trial)

    if inv.template and inv.template.is_premium and not inv.is_paid:
        if start_trial:
            now = utcnow()
            inv.is_trial = True
            if not inv.trial_started_at:
                inv.trial_started_at = now
                inv.trial_expires_at = now + timedelta(days=settings.TRIAL_DURATION_DAYS)
                inv.trial_guest_limit = settings.TRIAL_GUEST_VIEW_LIMIT
        else:
            raise AppException(
                "This premium template requires checkout completion before publishing.",
                status_code=402,
                code="PAYMENT_REQUIRED",
            )
    else:
        inv.is_trial = False

    inv.status = "published"
    inv.published_at = utcnow()
    db.add(
        InvitationPublishHistory(
            invitation_id=inv.id,
            action="published_trial" if inv.is_trial else "published",
            actor_id=auth.user.id,
            slug_snapshot=inv.slug,
        )
    )
    _create_version_snapshot(db, inv, auth.user.id, "Published live (trial)" if inv.is_trial else "Published live")
    create_in_app_notification(
        db,
        user_id=auth.user.id,
        title="Invitation Published",
        body=f"'{inv.title}' is live at /i/{inv.slug}",
        category="invitation",
        action_url=f"/i/{inv.slug}",
    )
    dispatch_templated_email(
        db,
        user_id=auth.user.id,
        recipient_email=auth.user.email,
        template_code="invitation_published",
        variables={
            "full_name": auth.user.full_name,
            "title": inv.title,
            "public_url": f"{settings.FRONTEND_URL.rstrip('/')}/i/{inv.slug}",
        },
        fallback_subject=f"Your Invitation '{inv.title}' Is Now Live",
        fallback_html="<p>Hi {{full_name}}, your wedding invitation <strong>{{title}}</strong> is live at <a href='{{public_url}}'>{{public_url}}</a>.</p>",
    )
    db.commit()
    return APIResponse(
        message="Free trial activated and invitation published!" if inv.is_trial else "Invitation published.",
        data=_serialize_invitation(db, inv),
    )


@router.post("/invitations/{invitation_id}/start-trial", response_model=APIResponse[dict])
def start_invitation_trial(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    return publish_invitation(
        invitation_id=invitation_id,
        payload=PublishInvitationRequest(start_trial=True),
        auth=auth,
        db=db,
    )


@router.get("/invitations/{invitation_id}/members", response_model=APIResponse[dict])
def list_invitation_members(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    if not inv.co_edit_token:
        inv.co_edit_token = generate_secure_token(16)
        db.commit()
    members = db.scalars(select(InvitationMember).where(InvitationMember.invitation_id == inv.id)).all()
    settings = get_settings()
    return APIResponse(
        data={
            "co_edit_token": inv.co_edit_token,
            "co_edit_url": f"{settings.FRONTEND_URL.rstrip('/')}/join-invite/{inv.co_edit_token}",
            "members": [
                {
                    "id": str(m.id),
                    "invited_email": m.invited_email,
                    "role": m.role,
                    "status": m.status,
                }
                for m in members
            ],
        }
    )


@router.post("/invitations/{invitation_id}/members", response_model=APIResponse[dict])
def invite_co_editor(
    invitation_id: uuid.UUID,
    payload: MemberInviteRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    email = payload.email.lower().strip()
    existing = db.scalar(
        select(InvitationMember).where(
            InvitationMember.invitation_id == inv.id,
            InvitationMember.invited_email == email,
        )
    )
    if existing:
        return APIResponse(message="Partner already invited.", data={"id": str(existing.id)})
    m = InvitationMember(
        invitation_id=inv.id,
        invited_email=email,
        role=payload.role,
        status="pending",
    )
    db.add(m)
    db.commit()
    return APIResponse(message=f"Co-edit invite sent to {email}.", data={"id": str(m.id), "invited_email": email})


@router.post("/invitations/{invitation_id}/members/regenerate-link", response_model=APIResponse[dict])
def regenerate_co_edit_link(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    inv.co_edit_token = generate_secure_token(16)
    db.commit()
    settings = get_settings()
    return APIResponse(
        message="Generated a new co-edit link (previous link revoked).",
        data={
            "co_edit_token": inv.co_edit_token,
            "co_edit_url": f"{settings.FRONTEND_URL.rstrip('/')}/join-invite/{inv.co_edit_token}",
        },
    )


@router.delete("/invitations/{invitation_id}/members/{member_id}", response_model=APIResponse[dict])
def remove_co_editor(
    invitation_id: uuid.UUID,
    member_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    m = db.get(InvitationMember, member_id)
    if m and m.invitation_id == inv.id:
        db.delete(m)
        db.commit()
    return APIResponse(message="Member removed.", data={"deleted": True})


@router.post("/invitations/{invitation_id}/unpublish", response_model=APIResponse[dict])
def unpublish_invitation(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    inv.status = "unpublished"
    db.add(
        InvitationPublishHistory(
            invitation_id=inv.id,
            action="unpublished",
            actor_id=auth.user.id,
            slug_snapshot=inv.slug,
        )
    )
    db.commit()
    return APIResponse(message="Invitation unpublished.", data={"status": inv.status})


@router.post("/invitations/{invitation_id}/duplicate", response_model=APIResponse[dict])
def duplicate_invitation(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    src = _get_owned_invitation(db, invitation_id, auth.user.id)
    new_slug = _unique_slug(db, f"{src.slug}-copy")
    clone = Invitation(
        user_id=auth.user.id,
        template_id=src.template_id,
        palette_id=src.palette_id,
        slug=new_slug,
        title=f"{src.title} (Copy)",
        status="draft",
        wedding_category=src.wedding_category,
        religion_style=src.religion_style,
        invitation_language=src.invitation_language,
        website_timezone=src.website_timezone,
        time_format=src.time_format,
        wedding_date=src.wedding_date,
        is_paid=False if (src.template and src.template.is_premium) else True,
        guest_limit=src.guest_limit,
    )
    db.add(clone)
    db.flush()

    if src.couple_details:
        db.add(
            InvitationCoupleDetail(
                invitation_id=clone.id,
                bride_full_name=src.couple_details.bride_full_name,
                groom_full_name=src.couple_details.groom_full_name,
                bride_display_name=src.couple_details.bride_display_name,
                groom_display_name=src.couple_details.groom_display_name,
                love_story=src.couple_details.love_story,
                couple_description=src.couple_details.couple_description,
                invitation_wording=src.couple_details.invitation_wording,
            )
        )
    if src.family_details:
        db.add(
            InvitationFamilyDetail(
                invitation_id=clone.id,
                show_family_section=src.family_details.show_family_section,
                bride_father_name=src.family_details.bride_father_name,
                bride_mother_name=src.family_details.bride_mother_name,
                bride_family_name=src.family_details.bride_family_name,
                groom_father_name=src.family_details.groom_father_name,
                groom_mother_name=src.family_details.groom_mother_name,
                groom_family_name=src.family_details.groom_family_name,
            )
        )
    for ev in src.events:
        db.add(
            InvitationEvent(
                invitation_id=clone.id,
                event_type=ev.event_type,
                event_name=ev.event_name,
                event_date=ev.event_date,
                start_time=ev.start_time,
                end_time=ev.end_time,
                venue_name=ev.venue_name,
                address=ev.address,
                google_maps_url=ev.google_maps_url,
                description=ev.description,
                dress_code=ev.dress_code,
                rsvp_enabled=ev.rsvp_enabled,
                sort_order=ev.sort_order,
            )
        )
    if src.customisations:
        db.add(
            InvitationCustomisation(
                invitation_id=clone.id,
                primary_color=src.customisations.primary_color,
                secondary_color=src.customisations.secondary_color,
                accent_color=src.customisations.accent_color,
                background_color=src.customisations.background_color,
                text_color=src.customisations.text_color,
                heading_font=src.customisations.heading_font,
                body_font=src.customisations.body_font,
                gallery_layout=src.customisations.gallery_layout,
                animation_preset=src.customisations.animation_preset,
                decorative_motif=src.customisations.decorative_motif,
            )
        )
    for sec in src.sections:
        db.add(
            InvitationSection(
                invitation_id=clone.id,
                section_key=sec.section_key,
                is_visible=sec.is_visible,
                title_override=sec.title_override,
                sort_order=sec.sort_order,
            )
        )
    db.commit()
    hydrated = _get_owned_invitation(db, clone.id, auth.user.id)
    return APIResponse(message="Invitation duplicated.", data=_serialize_invitation(db, hydrated))


@router.get("/invitations/{invitation_id}/versions", response_model=APIResponse[list[dict]])
def list_versions(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    versions = db.scalars(
        select(InvitationVersion)
        .where(InvitationVersion.invitation_id == inv.id)
        .order_by(InvitationVersion.version_number.desc())
    ).all()
    return APIResponse(
        data=[
            {
                "id": str(v.id),
                "version_number": v.version_number,
                "change_summary": v.change_summary,
                "created_at": v.created_at.isoformat(),
            }
            for v in versions
        ]
    )


@router.post("/invitations/{invitation_id}/versions/{version_id}/rollback", response_model=APIResponse[dict])
def rollback_version(
    invitation_id: uuid.UUID,
    version_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    version = db.get(InvitationVersion, version_id)
    if not version or version.invitation_id != inv.id:
        raise NotFoundError("Version snapshot not found.")

    snap = version.snapshot_data
    inv.title = snap.get("title", inv.title)
    inv.invitation_language = snap.get("invitation_language", inv.invitation_language)
    if inv.couple_details and snap.get("couple_details"):
        cd = snap["couple_details"]
        for field in ("bride_full_name", "groom_full_name", "bride_display_name", "groom_display_name", "love_story", "couple_description", "invitation_wording"):
            if field in cd:
                setattr(inv.couple_details, field, cd[field])
    if inv.customisations and snap.get("customisations"):
        cs = snap["customisations"]
        for field in ("primary_color", "secondary_color", "accent_color", "background_color", "text_color", "heading_font", "body_font", "gallery_layout", "animation_preset"):
            if field in cs:
                setattr(inv.customisations, field, cs[field])

    db.commit()
    refreshed = _get_owned_invitation(db, inv.id, auth.user.id)
    _create_version_snapshot(db, refreshed, auth.user.id, f"Rolled back to v{version.version_number}")
    db.commit()
    return APIResponse(message=f"Restored version {version.version_number}.", data=_serialize_invitation(db, refreshed))


@router.get("/invitations/{invitation_id}/preview", response_model=APIResponse[dict])
def preview_invitation(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    return APIResponse(data=_serialize_invitation(db, inv))


@router.get("/invitations/{invitation_id}/qr")
def download_invitation_qr(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    settings = get_settings()
    share_url = f"{settings.FRONTEND_URL.rstrip('/')}/i/{inv.slug}"
    img = qrcode.make(share_url)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png")


@router.get("/invitations/{invitation_id}/download-pdf")
def download_invitation_pdf(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    settings = get_settings()
    share_url = f"{settings.FRONTEND_URL.rstrip('/')}/i/{inv.slug}"
    cd = inv.couple_details
    pdf_bytes = render_invitation_pdf_bytes(
        title=inv.title,
        bride_name=(cd.bride_display_name or cd.bride_full_name or "Bride") if cd else "Bride",
        groom_name=(cd.groom_display_name or cd.groom_full_name or "Groom") if cd else "Groom",
        wedding_date_str=inv.wedding_date.isoformat() if inv.wedding_date else "",
        wording=(cd.invitation_wording or "") if cd else "",
        events=[
            {
                "event_name": e.event_name,
                "event_date": e.event_date.isoformat() if e.event_date else "",
                "start_time": e.start_time or "",
                "venue_name": e.venue_name or "",
            }
            for e in inv.events
        ],
        share_url=share_url,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{inv.slug}.pdf"'},
    )


@router.post("/invitations/{invitation_id}/export", response_model=APIResponse[dict])
def queue_invitation_export(
    invitation_id: uuid.UUID,
    payload: ExportRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    if payload.format == "pdf":
        return APIResponse(
            message="PDF ready for download.",
            data={"download_url": f"/api/v1/invitations/{inv.id}/download-pdf"},
        )
    output_key = f"exports/{inv.id}/{inv.slug}.mp4"
    try:
        task = generate_invitation_mp4_task.delay(str(inv.id), output_key)
        task_id = task.id
    except Exception:
        task_id = "local-queued"
    return APIResponse(message="Video export queued.", data={"task_id": task_id, "output_key": output_key})


@router.delete("/invitations/{invitation_id}", response_model=APIResponse[dict])
def delete_invitation(
    invitation_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    inv = _get_owned_invitation(db, invitation_id, auth.user.id)
    inv.deleted_at = utcnow()
    inv.status = "archived"
    db.commit()
    return APIResponse(message="Invitation archived.", data={"deleted": True})


@router.get("/public/invitations/{slug}/wish-suggestions", response_model=APIResponse[list[str]])
def get_ai_wish_suggestions(
    slug: str,
    relationship: str = Query(default="A friend"),
    tone: str = Query(default="All"),
    db: Session = Depends(get_db),
):
    inv = db.scalar(_hydrate_invitation_stmt(slug=slug))
    bride = (inv.couple_details.bride_display_name or inv.couple_details.bride_full_name or "Bride") if inv and inv.couple_details else "the Bride"
    groom = (inv.couple_details.groom_display_name or inv.couple_details.groom_full_name or "Groom") if inv and inv.couple_details else "the Groom"

    pool = [
        ("Short", f"Wishing {bride} & {groom} a lifetime of love, laughter, and timeless memories!"),
        ("Heartfelt", f"As {relationship.lower()}, seeing {bride} and {groom} begin this sacred chapter fills my heart with joy. May every season bring deeper grace."),
        ("Funny", f"Congratulations {bride} & {groom}! Remember: a happy marriage is 50% love and 50% agreeing on what to eat for dinner."),
        ("Rhymes", f"Two hearts united, skies shining bright—blessings on {bride} & {groom} from morning to night!"),
        ("Classic lines", f"May your union be blessed with patience, prosperity, and endless warmth. Heartiest congratulations to {bride} & {groom}."),
        ("Can't attend", f"Though distance keeps me away on your wedding day, I'm sending warmest hugs and blessings to {bride} & {groom}!"),
        ("Religious", f"May the Almighty shower infinite grace, harmony, and peace upon {bride} & {groom} as two families unite today."),
    ]
    filtered = [msg for t_tag, msg in pool if tone == "All" or t_tag.lower() == tone.lower()]
    if not filtered:
        filtered = [msg for _, msg in pool]
    return APIResponse(data=filtered)


@router.get("/public/invitations/{slug}", response_model=APIResponse[dict])
def get_public_invitation(
    slug: str,
    g: str | None = Query(default=None, description="Optional personalized guest invite token"),
    db: Session = Depends(get_db),
):
    """Public guest endpoint: no login required; enforces trial quota & personalizes greeting."""
    inv = db.scalar(_hydrate_invitation_stmt(slug=slug))
    if not inv or inv.status != "published":
        raise NotFoundError("Wedding invitation not found or not currently published.")

    now = utcnow()
    trial_expired = False
    if inv.is_trial and not inv.is_paid:
        exp = inv.trial_expires_at
        if exp and exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if (exp and now > exp) or (inv.trial_views_used >= inv.trial_guest_limit):
            trial_expired = True
        else:
            inv.trial_views_used += 1

    inv.view_count += 1
    personalized_guest = None
    if g:
        link = db.scalar(
            select(GuestInvitationLink)
            .where(GuestInvitationLink.token == g, GuestInvitationLink.invitation_id == inv.id)
        )
        if link:
            guest = db.get(Guest, link.guest_id)
            if guest and guest.deleted_at is None:
                now = utcnow()
                link.opened_count += 1
                if link.first_opened_at is None:
                    link.first_opened_at = now
                link.last_opened_at = now
                if guest.invite_status in ("pending", "sent"):
                    guest.invite_status = "opened"
                db.add(
                    GuestActivityLog(
                        invitation_id=inv.id,
                        guest_id=guest.id,
                        activity_type="link_opened",
                        metadata_json={"opened_count": link.opened_count},
                    )
                )
                personalized_guest = {
                    "guest_id": str(guest.id),
                    "full_name": guest.full_name,
                    "personal_greeting": guest.personal_greeting,
                    "max_party_size": guest.max_party_size,
                    "token": link.token,
                }

    wishes = db.scalars(
        select(GuestWish)
        .where(
            GuestWish.invitation_id == inv.id,
            GuestWish.is_approved.is_(True),
            GuestWish.is_hidden.is_(False),
        )
        .order_by(GuestWish.created_at.desc())
        .limit(50)
    ).all()
    db.commit()

    payload = _serialize_invitation(db, inv)
    # Strip sensitive private UPI/bank info if gift section disabled
    if not payload["customisations"]["gift_enabled"]:
        payload["customisations"]["gift_upi_id"] = None
        payload["customisations"]["gift_qr_url"] = None
        payload["customisations"]["gift_bank_details"] = {}

    payload["trial_expired"] = trial_expired
    payload["personalized_guest"] = personalized_guest
    payload["wishes"] = [
        {
            "id": str(w.id),
            "sender_name": w.sender_name,
            "relationship_label": w.relationship_label,
            "message": w.message,
            "created_at": w.created_at.isoformat(),
        }
        for w in wishes
    ]
    return APIResponse(data=payload)
