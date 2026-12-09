"""Pydantic schemas for Digital Invitation Builder, Events, Media, Versioning, and Public View."""

from datetime import date, datetime
from typing import Any
import uuid

from pydantic import BaseModel, Field


class CoupleDetailPayload(BaseModel):
    bride_full_name: str = ""
    groom_full_name: str = ""
    bride_display_name: str = ""
    groom_display_name: str = ""
    bride_dob: date | None = None
    groom_dob: date | None = None
    love_story: str | None = None
    couple_description: str | None = None
    invitation_wording: str | None = None


class FamilyDetailPayload(BaseModel):
    show_family_section: bool = True
    bride_father_name: str | None = None
    bride_mother_name: str | None = None
    bride_family_name: str | None = None
    bride_family_address: str | None = None
    groom_father_name: str | None = None
    groom_mother_name: str | None = None
    groom_family_name: str | None = None
    groom_family_address: str | None = None
    cultural_blessing_header: str | None = None


class EventPayload(BaseModel):
    id: uuid.UUID | None = None
    event_type: str = "ceremony"
    event_name: str = Field(min_length=1, max_length=160)
    event_date: date | None = None
    start_time: str | None = None
    end_time: str | None = None
    venue_name: str | None = None
    address: str | None = None
    google_maps_url: str | None = None
    description: str | None = None
    dress_code: str | None = None
    rsvp_enabled: bool = True
    sort_order: int = 0


class MusicPayload(BaseModel):
    source_type: str = "library"  # library | custom_upload | none
    library_track_id: str | None = None
    track_title: str | None = None
    artist_name: str | None = None
    is_enabled: bool = True
    volume_percent: int = Field(default=65, ge=0, le=100)
    autoplay_after_interaction: bool = True
    music_start_sec: int = Field(default=0, ge=0)
    music_end_sec: int | None = None


class SectionPayload(BaseModel):
    section_key: str
    is_visible: bool = True
    title_override: str | None = None
    background_override: str | None = None
    sort_order: int = 0
    config_json: dict[str, Any] = {}


class CustomisationPayload(BaseModel):
    primary_color: str | None = None
    secondary_color: str | None = None
    accent_color: str | None = None
    background_color: str | None = None
    text_color: str | None = None
    heading_font: str | None = None
    body_font: str | None = None
    font_scale: str = "md"
    gallery_layout: str = "masonry"
    animation_preset: str = "subtle"
    decorative_motif: str | None = None
    display_format: str = "scroll_story"
    gift_enabled: bool = False
    gift_side: str = "both"
    gift_upi_id: str | None = None
    gift_bank_details: dict[str, Any] = {}
    rsvp_custom_questions: list[dict[str, Any]] = []
    custom_styles: dict[str, Any] = {}


class InvitationCreateRequest(BaseModel):
    template_id: uuid.UUID
    title: str = Field(min_length=2, max_length=200)
    slug: str | None = Field(default=None, max_length=120)
    wedding_category: str = "indian_traditional"
    religion_style: str = "hindu"
    invitation_language: str = "en"
    website_timezone: str = "Asia/Kolkata"
    time_format: str = "12h"
    wedding_date: date | None = None
    couple_details: CoupleDetailPayload | None = None


class InvitationUpdateRequest(BaseModel):
    title: str | None = None
    slug: str | None = None
    wedding_category: str | None = None
    religion_style: str | None = None
    invitation_language: str | None = None
    website_timezone: str | None = None
    time_format: str | None = None
    wedding_date: date | None = None
    palette_id: uuid.UUID | None = None
    couple_details: CoupleDetailPayload | None = None
    family_details: FamilyDetailPayload | None = None
    music: MusicPayload | None = None
    customisations: CustomisationPayload | None = None
    sections: list[SectionPayload] | None = None
    events: list[EventPayload] | None = None
    save_version: bool = False
    change_summary: str | None = None


class SwitchTemplateRequest(BaseModel):
    template_id: uuid.UUID
    palette_id: uuid.UUID | None = None


class EventReorderRequest(BaseModel):
    event_ids: list[uuid.UUID]


class PhotoReorderRequest(BaseModel):
    photo_ids: list[uuid.UUID]


class ExportRequest(BaseModel):
    format: str = "pdf"  # pdf | mp4


class ImportLocalDraftRequest(BaseModel):
    template_slug_or_id: str
    title: str = Field(min_length=1, max_length=200)
    wedding_category: str = "indian_traditional"
    religion_style: str = "hindu"
    invitation_language: str = "en"
    website_timezone: str = "Asia/Kolkata"
    time_format: str = "12h"
    wedding_date: date | None = None
    couple_details: CoupleDetailPayload | None = None
    family_details: FamilyDetailPayload | None = None
    events: list[EventPayload] = []
    music: MusicPayload | None = None
    customisations: CustomisationPayload | None = None
    sections: list[SectionPayload] = []


class PublishInvitationRequest(BaseModel):
    start_trial: bool = False


class MemberInviteRequest(BaseModel):
    email: str = Field(min_length=4, max_length=255)
    role: str = "editor"
