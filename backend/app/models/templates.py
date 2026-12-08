"""Template marketplace, cultural categorization, assets, palettes, and pricing models."""

from typing import Any
import uuid

from sqlalchemy import (
    BigInteger,
    Boolean,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, JSONType, SoftDeleteMixin, TimestampMixin, UUIDPrimaryKeyMixin


class TemplateCategory(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "template_categories"

    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    group_type: Mapped[str] = mapped_column(
        String(40), nullable=False, index=True
    )  # indian_traditional | religious | western | design_style
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    templates: Mapped[list["Template"]] = relationship(back_populates="category")


class Template(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "templates"
    __table_args__ = (
        Index("ix_templates_filters", "country", "state", "region", "is_premium", "is_active"),
    )

    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("template_categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    subcategory: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    country: Mapped[str] = mapped_column(String(80), default="India", nullable=False)
    state: Mapped[str | None] = mapped_column(String(80), nullable=True)
    region: Mapped[str | None] = mapped_column(String(80), nullable=True)
    tradition_type: Mapped[str] = mapped_column(
        String(40), default="traditional", nullable=False
    )  # traditional | modern | fusion
    luxury_tier: Mapped[str] = mapped_column(
        String(40), default="standard", nullable=False
    )  # budget | standard | luxury | royal
    orientation: Mapped[str] = mapped_column(
        String(32), default="portrait", nullable=False
    )  # portrait | square | responsive
    is_premium: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    popularity_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    default_language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    supported_sections: Mapped[list[str]] = mapped_column(JSONType, default=list, nullable=False)
    design_config: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)
    thumbnail_url: Mapped[str] = mapped_column(String(500), nullable=False)
    preview_desktop_url: Mapped[str] = mapped_column(String(500), nullable=False)
    preview_mobile_url: Mapped[str] = mapped_column(String(500), nullable=False)

    category: Mapped["TemplateCategory"] = relationship(back_populates="templates")
    assets: Mapped[list["TemplateAsset"]] = relationship(
        back_populates="template", cascade="all, delete-orphan"
    )
    colour_palettes: Mapped[list["TemplateColourPalette"]] = relationship(
        back_populates="template", cascade="all, delete-orphan"
    )
    regional_mappings: Mapped[list["TemplateRegionalMapping"]] = relationship(
        back_populates="template", cascade="all, delete-orphan"
    )
    template_tags: Mapped[list["TemplateTag"]] = relationship(
        back_populates="template", cascade="all, delete-orphan"
    )
    tag_mappings: Mapped[list["TemplateTagMapping"]] = relationship(
        back_populates="template", cascade="all, delete-orphan"
    )
    pricing: Mapped[list["TemplatePricing"]] = relationship(
        back_populates="template", cascade="all, delete-orphan"
    )


class TemplateAsset(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "template_assets"

    template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False, index=True
    )
    asset_type: Mapped[str] = mapped_column(
        String(40), nullable=False
    )  # background | border | motif | crest | thumbnail | desktop_preview | mobile_preview
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    public_url: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), default="image/svg+xml", nullable=False)
    metadata_json: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    template: Mapped["Template"] = relationship(back_populates="assets")


class Tag(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "tags"

    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    tag_type: Mapped[str] = mapped_column(
        String(40), nullable=False, index=True
    )  # religion | community | style | wedding_type | element | color


class TemplateTag(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "template_tags"

    template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tag_type: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    value: Mapped[str] = mapped_column(String(120), nullable=False, index=True)

    template: Mapped["Template"] = relationship(back_populates="template_tags")


class TemplateTagMapping(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "template_tag_mapping"
    __table_args__ = (UniqueConstraint("template_id", "tag_id"),)

    template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tag_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tags.id", ondelete="CASCADE"), nullable=False, index=True
    )

    template: Mapped["Template"] = relationship(back_populates="tag_mappings")
    tag: Mapped["Tag"] = relationship()


class TemplateRegionalMapping(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "template_regional_mapping"

    template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False, index=True
    )
    country: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    state: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    region: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    community: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    religion: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)

    template: Mapped["Template"] = relationship(back_populates="regional_mappings")


class TemplateColourPalette(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "template_colour_palettes"

    template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    primary_hex: Mapped[str] = mapped_column(String(16), nullable=False)
    secondary_hex: Mapped[str] = mapped_column(String(16), nullable=False)
    accent_hex: Mapped[str] = mapped_column(String(16), nullable=False)
    background_hex: Mapped[str] = mapped_column(String(16), nullable=False)
    text_hex: Mapped[str] = mapped_column(String(16), nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    template: Mapped["Template"] = relationship(back_populates="colour_palettes")


class TemplatePricing(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "template_pricing"

    template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False, index=True
    )
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    amount_minor: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    sale_amount_minor: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    plan_code: Mapped[str] = mapped_column(String(64), default="standard_invite", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    template: Mapped["Template"] = relationship(back_populates="pricing")
