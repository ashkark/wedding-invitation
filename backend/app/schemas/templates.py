"""Pydantic schemas for Template Marketplace, Categories, Filters, Assets, and Wishlist."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import BaseModel


class TemplateCategoryOut(BaseModel):
    id: uuid.UUID
    slug: str
    name: str
    group_type: str
    description: str | None
    display_order: int


class TemplatePaletteOut(BaseModel):
    id: uuid.UUID
    name: str
    primary_hex: str
    secondary_hex: str
    accent_hex: str
    background_hex: str
    text_hex: str
    is_default: bool


class TemplateAssetOut(BaseModel):
    id: uuid.UUID
    asset_type: str
    public_url: str
    mime_type: str


class TemplatePricingOut(BaseModel):
    currency: str
    amount_minor: int
    sale_amount_minor: int | None
    plan_code: str


class TemplateSummaryOut(BaseModel):
    id: uuid.UUID
    code: str
    slug: str
    name: str
    description: str
    category_slug: str
    category_name: str
    subcategory: str | None
    country: str
    state: str | None
    region: str | None
    religion: str | None = None
    community: str | None = None
    color: str | None = None
    style: str | None = None
    tradition_type: str
    luxury_tier: str
    orientation: str
    is_premium: bool
    is_featured: bool
    popularity_score: int
    default_language: str
    thumbnail_url: str
    preview_desktop_url: str
    preview_mobile_url: str
    price_minor: int
    currency: str = "INR"
    palettes: list[TemplatePaletteOut] = []
    tags: list[str] = []
    wishlisted: bool = False
    created_at: datetime


class TemplateDetailOut(TemplateSummaryOut):
    supported_sections: list[str]
    design_config: dict[str, Any]
    assets: list[TemplateAssetOut]
    pricing: list[TemplatePricingOut]
