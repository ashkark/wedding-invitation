"""Digital Wedding Invitation builder, customization, versioning, and publishing models."""

from datetime import date, datetime
from typing import Any
import uuid

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, JSONType, SoftDeleteMixin, TimestampMixin, UUIDPrimaryKeyMixin


class Invitation(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "invitations"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("templates.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    palette_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("template_colour_palettes.id", ondelete="SET NULL"),
        nullable=True,
    )
    slug: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default="draft", nullable=False, index=True
    )  # draft | published | unpublished | expired | archived
    wedding_category: Mapped[str] = mapped_column(String(80), default="indian_traditional", nullable=False)
    religion_style: Mapped[str] = mapped_column(String(80), default="hindu", nullable=False)
    invitation_language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    website_timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kolkata", nullable=False)
    time_format: Mapped[str] = mapped_column(String(8), default="12h", nullable=False)
    wedding_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    plan_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pricing_plans.id", ondelete="SET NULL"), nullable=True
    )
    is_paid: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_trial: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    trial_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    trial_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    trial_guest_limit: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    trial_views_used: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    co_edit_token: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True)
    guest_limit: Mapped[int] = mapped_column(Integer, default=150, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    template: Mapped["Template"] = relationship("Template")
    couple_details: Mapped["InvitationCoupleDetail | None"] = relationship(
        back_populates="invitation", uselist=False, cascade="all, delete-orphan"
    )
    family_details: Mapped["InvitationFamilyDetail | None"] = relationship(
        back_populates="invitation", uselist=False, cascade="all, delete-orphan"
    )
    venues: Mapped[list["InvitationVenue"]] = relationship(
        back_populates="invitation", cascade="all, delete-orphan"
    )
    events: Mapped[list["InvitationEvent"]] = relationship(
        back_populates="invitation",
        order_by="InvitationEvent.sort_order",
        cascade="all, delete-orphan",
    )
    photos: Mapped[list["InvitationPhoto"]] = relationship(
        back_populates="invitation",
        order_by="InvitationPhoto.sort_order",
        cascade="all, delete-orphan",
    )
    music: Mapped["InvitationMusic | None"] = relationship(
        back_populates="invitation", uselist=False, cascade="all, delete-orphan"
    )
    sections: Mapped[list["InvitationSection"]] = relationship(
        back_populates="invitation",
        order_by="InvitationSection.sort_order",
        cascade="all, delete-orphan",
    )
    customisations: Mapped["InvitationCustomisation | None"] = relationship(
        back_populates="invitation", uselist=False, cascade="all, delete-orphan"
    )
    versions: Mapped[list["InvitationVersion"]] = relationship(
        back_populates="invitation",
        order_by="InvitationVersion.version_number.desc()",
        cascade="all, delete-orphan",
    )
    publish_history: Mapped[list["InvitationPublishHistory"]] = relationship(
        back_populates="invitation", cascade="all, delete-orphan"
    )


class InvitationCoupleDetail(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_couple_details"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    bride_full_name: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    groom_full_name: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    bride_display_name: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    groom_display_name: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    bride_photo_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    groom_photo_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    couple_photo_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    bride_dob: Mapped[date | None] = mapped_column(Date, nullable=True)
    groom_dob: Mapped[date | None] = mapped_column(Date, nullable=True)
    love_story: Mapped[str | None] = mapped_column(Text, nullable=True)
    couple_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    invitation_wording: Mapped[str | None] = mapped_column(Text, nullable=True)

    invitation: Mapped["Invitation"] = relationship(back_populates="couple_details")


class InvitationFamilyDetail(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_family_details"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    show_family_section: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    bride_father_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    bride_mother_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    bride_family_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    bride_family_address: Mapped[str | None] = mapped_column(String(400), nullable=True)
    bride_family_photo_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    groom_father_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    groom_mother_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    groom_family_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    groom_family_address: Mapped[str | None] = mapped_column(String(400), nullable=True)
    groom_family_photo_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    cultural_blessing_header: Mapped[str | None] = mapped_column(String(250), nullable=True)

    invitation: Mapped["Invitation"] = relationship(back_populates="family_details")


class InvitationVenue(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_venues"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    venue_name: Mapped[str] = mapped_column(String(200), nullable=False)
    address_line: Mapped[str] = mapped_column(String(400), nullable=False)
    city: Mapped[str | None] = mapped_column(String(120), nullable=True)
    state: Mapped[str | None] = mapped_column(String(120), nullable=True)
    country: Mapped[str | None] = mapped_column(String(120), nullable=True)
    postal_code: Mapped[str | None] = mapped_column(String(32), nullable=True)
    google_maps_url: Mapped[str | None] = mapped_column(String(800), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    embed_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    invitation: Mapped["Invitation"] = relationship(back_populates="venues")


class InvitationEvent(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_events"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    venue_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitation_venues.id", ondelete="SET NULL"), nullable=True
    )
    event_type: Mapped[str] = mapped_column(String(80), default="ceremony", nullable=False)
    event_name: Mapped[str] = mapped_column(String(160), nullable=False)
    event_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    start_time: Mapped[str | None] = mapped_column(String(20), nullable=True)
    end_time: Mapped[str | None] = mapped_column(String(20), nullable=True)
    venue_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    google_maps_url: Mapped[str | None] = mapped_column(String(800), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    dress_code: Mapped[str | None] = mapped_column(String(160), nullable=True)
    event_image_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    rsvp_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    invitation: Mapped["Invitation"] = relationship(back_populates="events")


class InvitationPhoto(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_photos"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    thumbnail_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    caption: Mapped[str | None] = mapped_column(String(300), nullable=True)
    alt_text: Mapped[str | None] = mapped_column(String(300), nullable=True)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_cover: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    invitation: Mapped["Invitation"] = relationship(back_populates="photos")


class InvitationMusic(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_music"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    source_type: Mapped[str] = mapped_column(
        String(32), default="library", nullable=False
    )  # library | custom_upload | none
    library_track_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    track_title: Mapped[str | None] = mapped_column(String(160), nullable=True)
    artist_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    audio_storage_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    volume_percent: Mapped[int] = mapped_column(Integer, default=65, nullable=False)
    autoplay_after_interaction: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    music_start_sec: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    music_end_sec: Mapped[int | None] = mapped_column(Integer, nullable=True)

    invitation: Mapped["Invitation"] = relationship(back_populates="music")


class InvitationSection(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_sections"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    section_key: Mapped[str] = mapped_column(String(64), nullable=False)
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    title_override: Mapped[str | None] = mapped_column(String(160), nullable=True)
    background_override: Mapped[str | None] = mapped_column(String(64), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    config_json: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)

    invitation: Mapped["Invitation"] = relationship(back_populates="sections")


class InvitationCustomisation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_customisations"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    primary_color: Mapped[str | None] = mapped_column(String(20), nullable=True)
    secondary_color: Mapped[str | None] = mapped_column(String(20), nullable=True)
    accent_color: Mapped[str | None] = mapped_column(String(20), nullable=True)
    background_color: Mapped[str | None] = mapped_column(String(20), nullable=True)
    text_color: Mapped[str | None] = mapped_column(String(20), nullable=True)
    heading_font: Mapped[str | None] = mapped_column(String(100), nullable=True)
    body_font: Mapped[str | None] = mapped_column(String(100), nullable=True)
    font_scale: Mapped[str] = mapped_column(String(16), default="md", nullable=False)
    gallery_layout: Mapped[str] = mapped_column(String(32), default="masonry", nullable=False)
    animation_preset: Mapped[str] = mapped_column(String(40), default="subtle", nullable=False)
    decorative_motif: Mapped[str | None] = mapped_column(String(80), nullable=True)
    display_format: Mapped[str] = mapped_column(String(40), default="scroll_story", nullable=False)
    gift_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    gift_side: Mapped[str] = mapped_column(String(20), default="both", nullable=False)
    gift_upi_id: Mapped[str | None] = mapped_column(String(160), nullable=True)
    gift_qr_storage_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    gift_bank_details: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)
    rsvp_custom_questions: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONType, default=list, nullable=False
    )
    custom_styles: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)

    invitation: Mapped["Invitation"] = relationship(back_populates="customisations")


class InvitationVersion(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_versions"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    change_summary: Mapped[str] = mapped_column(String(250), default="Snapshot", nullable=False)
    snapshot_data: Mapped[dict[str, Any]] = mapped_column(JSONType, nullable=False)

    invitation: Mapped["Invitation"] = relationship(back_populates="versions")


class InvitationPublishHistory(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_publish_history"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    action: Mapped[str] = mapped_column(String(40), nullable=False)
    actor_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    slug_snapshot: Mapped[str] = mapped_column(String(160), nullable=False)
    notes: Mapped[str | None] = mapped_column(String(300), nullable=True)

    invitation: Mapped["Invitation"] = relationship(back_populates="publish_history")


class InvitationMember(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "invitation_members"
    __table_args__ = (UniqueConstraint("invitation_id", "invited_email"),)

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    invited_email: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="editor", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
