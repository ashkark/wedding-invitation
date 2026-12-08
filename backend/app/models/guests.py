"""Guest management, household groups, personalized invite links, RSVPs, and wishes models."""

from datetime import datetime
from typing import Any
import uuid

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, JSONType, SoftDeleteMixin, TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class Guest(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "guests"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    full_name: Mapped[str] = mapped_column(String(180), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    whatsapp_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    category: Mapped[str] = mapped_column(
        String(40), default="friends", nullable=False, index=True
    )  # bride_family | groom_family | friends | relatives | colleagues | vip | other
    household_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    max_party_size: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    personal_greeting: Mapped[str | None] = mapped_column(String(500), nullable=True)
    invite_status: Mapped[str] = mapped_column(
        String(32), default="pending", nullable=False, index=True
    )  # pending | sent | opened | rsvped
    added_by_contributor_name: Mapped[str | None] = mapped_column(String(120), nullable=True)

    invitation_link: Mapped["GuestInvitationLink | None"] = relationship(
        back_populates="guest", uselist=False, cascade="all, delete-orphan"
    )
    group_mappings: Mapped[list["GuestGroupMapping"]] = relationship(
        back_populates="guest", cascade="all, delete-orphan"
    )


class GuestGroup(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "guest_groups"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    group_type: Mapped[str] = mapped_column(
        String(40), default="family", nullable=False
    )  # family | household | friends | office | custom
    contributor_token: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True, index=True)
    contributor_can_edit: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    guest_mappings: Mapped[list["GuestGroupMapping"]] = relationship(
        back_populates="group", cascade="all, delete-orphan"
    )


class GuestGroupMapping(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "guest_group_mapping"
    __table_args__ = (UniqueConstraint("guest_id", "group_id"),)

    guest_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guests.id", ondelete="CASCADE"), nullable=False, index=True
    )
    group_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guest_groups.id", ondelete="CASCADE"), nullable=False, index=True
    )

    guest: Mapped["Guest"] = relationship(back_populates="group_mappings")
    group: Mapped["GuestGroup"] = relationship(back_populates="guest_mappings")


class GuestInvitationLink(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "guest_invitation_links"

    guest_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guests.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    opened_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    first_opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_channel: Mapped[str | None] = mapped_column(String(32), nullable=True)

    guest: Mapped["Guest"] = relationship(back_populates="invitation_link")


class GuestRSVP(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "guest_rsvps"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    guest_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guests.id", ondelete="SET NULL"), nullable=True, index=True
    )
    event_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitation_events.id", ondelete="SET NULL"), nullable=True, index=True
    )
    respondent_name: Mapped[str] = mapped_column(String(180), nullable=False)
    respondent_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    respondent_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    attendance_status: Mapped[str] = mapped_column(
        String(24), nullable=False, index=True
    )  # attending | not_attending | maybe
    guest_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    dietary_requirements: Mapped[str | None] = mapped_column(String(300), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    answers: Mapped[list["GuestRSVPAnswer"]] = relationship(
        back_populates="rsvp", cascade="all, delete-orphan"
    )


class GuestRSVPAnswer(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "guest_rsvp_answers"

    rsvp_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guest_rsvps.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question_key: Mapped[str] = mapped_column(String(80), nullable=False)
    question_label: Mapped[str] = mapped_column(String(250), nullable=False)
    answer_text: Mapped[str] = mapped_column(Text, nullable=False)

    rsvp: Mapped["GuestRSVP"] = relationship(back_populates="answers")


class GuestWish(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "guest_wishes"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    guest_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guests.id", ondelete="SET NULL"), nullable=True
    )
    sender_name: Mapped[str] = mapped_column(String(160), nullable=False)
    relationship_label: Mapped[str | None] = mapped_column(String(80), nullable=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_approved: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_hidden: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class GuestActivityLog(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "guest_activity_logs"

    invitation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("invitations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    guest_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guests.id", ondelete="SET NULL"), nullable=True
    )
    activity_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    metadata_json: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)
