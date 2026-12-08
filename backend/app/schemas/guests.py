"""Pydantic schemas for Guest Management, Groups, Contributor Links, RSVP, and Wishes."""

from typing import Any
import uuid

from pydantic import BaseModel, Field


class GuestCreateRequest(BaseModel):
    full_name: str = Field(min_length=1, max_length=180)
    email: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=32)
    whatsapp_number: str | None = Field(default=None, max_length=32)
    category: str = "friends"
    household_name: str | None = None
    max_party_size: int = Field(default=2, ge=1, le=20)
    personal_greeting: str | None = None
    group_ids: list[uuid.UUID] = []


class GuestBulkCreateRequest(BaseModel):
    guests: list[GuestCreateRequest]


class GuestUpdateRequest(BaseModel):
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    whatsapp_number: str | None = None
    category: str | None = None
    household_name: str | None = None
    max_party_size: int | None = Field(default=None, ge=1, le=20)
    personal_greeting: str | None = None
    invite_status: str | None = None


class GuestGroupCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    group_type: str = "family"
    enable_contributor_link: bool = True


class RSVPAnswerPayload(BaseModel):
    question_key: str
    question_label: str
    answer_text: str


class PublicRSVPRequest(BaseModel):
    event_id: uuid.UUID | None = None
    respondent_name: str = Field(min_length=1, max_length=180)
    respondent_email: str | None = None
    respondent_phone: str | None = None
    attendance_status: str = Field(pattern="^(attending|not_attending|maybe)$")
    guest_count: int = Field(default=1, ge=1, le=20)
    dietary_requirements: str | None = None
    notes: str | None = None
    answers: list[RSVPAnswerPayload] = []


class PublicWishRequest(BaseModel):
    sender_name: str = Field(min_length=1, max_length=160)
    relationship_label: str | None = None
    message: str = Field(min_length=2, max_length=1000)
    guest_token: str | None = None


class WishModerateRequest(BaseModel):
    is_approved: bool | None = None
    is_hidden: bool | None = None
