"""Pydantic schemas for Wedding Video Marketplace and 15-Step Custom Video Ordering."""

from datetime import date
from typing import Any
import uuid

from pydantic import BaseModel, EmailStr, Field


class VideoOrderCreateRequest(BaseModel):
    video_template_id: uuid.UUID
    pricing_id: uuid.UUID | None = None
    bride_name: str = Field(min_length=1, max_length=160)
    groom_name: str = Field(min_length=1, max_length=160)
    wedding_date: date | None = None
    engagement_date: date | None = None
    preferred_language: str = "en"
    wedding_location: str | None = None
    desired_text: str | None = None
    preferred_color_scheme: str | None = None
    preferred_music: str | None = None
    video_concept: str | None = None
    special_instructions: str | None = None
    customer_email: EmailStr
    customer_whatsapp: str = Field(min_length=6, max_length=32)
    delivery_method: str = "all"


class VideoRevisionRequest(BaseModel):
    action: str = Field(pattern="^(request_revision|approve_final)$")
    feedback_text: str = ""
