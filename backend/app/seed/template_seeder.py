"""Idempotent template category, 105-template, SVG asset, palette, and tag seeder."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.integrations.storage import StorageProvider
from app.models import (
    Tag,
    Template,
    TemplateAsset,
    TemplateCategory,
    TemplateColourPalette,
    TemplatePricing,
    TemplateRegionalMapping,
    TemplateTag,
    TemplateTagMapping,
)
from app.seed.template_catalog_data import TEMPLATE_CATEGORY_SEEDS, build_105_templates
from app.services.template_artwork import generate_template_svg_bundle


def seed_templates_and_assets(db: Session, storage: StorageProvider) -> int:
    """Seed all 48 categories and 105 distinct templates with SVG assets."""
    cat_map: dict[str, TemplateCategory] = {}
    for c in TEMPLATE_CATEGORY_SEEDS:
        existing = db.scalar(select(TemplateCategory).where(TemplateCategory.slug == c["slug"]))
        if not existing:
            existing = TemplateCategory(
                slug=c["slug"],
                name=c["name"],
                group_type=c["group_type"],
                description=f"{c['name']} wedding invitation designs.",
                display_order=c["display_order"],
                is_active=True,
            )
            db.add(existing)
            db.flush()
        cat_map[c["slug"]] = existing

    tag_cache: dict[tuple[str, str], Tag] = {}

    def _get_or_create_tag(tag_type: str, name: str) -> Tag:
        key = (tag_type, name.lower())
        if key in tag_cache:
            return tag_cache[key]
        slug = f"{tag_type}-{name.lower().replace(' ', '-').replace('&', 'and').replace(',', '')}"
        existing = db.scalar(select(Tag).where(Tag.slug == slug))
        if not existing:
            existing = Tag(slug=slug, name=name, tag_type=tag_type)
            db.add(existing)
            db.flush()
        tag_cache[key] = existing
        return existing

    specs = build_105_templates()
    created_count = 0

    def _upload_bundle(spec_item: dict) -> tuple[dict[str, str], dict[str, str], dict[str, str]]:
        bundle = generate_template_svg_bundle(spec_item)
        urls_out: dict[str, str] = {}
        keys_out: dict[str, str] = {}
        mimes_out: dict[str, str] = {}
        for raw_key, data in bundle.items():
            if raw_key == "background_webp":
                asset_type = "background"
                ext = "webp"
                mime = "image/webp"
            else:
                asset_type = raw_key
                ext = "svg"
                mime = "image/svg+xml"
            storage_key = f"templates/{spec_item['slug']}/{asset_type}.{ext}"
            storage.upload_bytes(
                bucket_kind="public",
                key=storage_key,
                data=data,
                content_type=mime,
            )
            keys_out[asset_type] = storage_key
            urls_out[asset_type] = storage.get_public_url(storage_key)
            mimes_out[asset_type] = mime
        return urls_out, keys_out, mimes_out

    for idx, spec in enumerate(specs):
        existing_tpl = db.scalar(select(Template).where(Template.slug == spec["slug"]))
        if existing_tpl is None and spec.get("legacy_code"):
            # Renamed template: adopt the row seeded under its previous code so invitations keep their template.
            existing_tpl = db.scalar(select(Template).where(Template.code == spec["legacy_code"]))
        if existing_tpl:
            renamed = existing_tpl.slug != spec["slug"] or existing_tpl.name != spec["name"]
            if renamed:
                existing_tpl.code = spec["code"]
                existing_tpl.slug = spec["slug"]
                existing_tpl.name = spec["name"]
                existing_tpl.description = spec["description"]
            stale_artwork = (existing_tpl.design_config or {}).get("artwork_version") != spec["design_config"].get("artwork_version")
            existing_tpl.design_config = spec["design_config"]
            has_webp_bg = any(
                a.asset_type == "background" and a.storage_key.endswith(".webp")
                for a in existing_tpl.assets
            )
            if renamed or stale_artwork or not has_webp_bg:
                urls, keys, mimes = _upload_bundle(spec)
                existing_tpl.thumbnail_url = urls["thumbnail"]
                existing_tpl.preview_desktop_url = urls["desktop_preview"]
                existing_tpl.preview_mobile_url = urls["mobile_preview"]
                existing_tpl.assets.clear()
                db.flush()
                for order_i, (asset_type, storage_key) in enumerate(keys.items()):
                    db.add(
                        TemplateAsset(
                            template_id=existing_tpl.id,
                            asset_type=asset_type,
                            storage_key=storage_key,
                            public_url=urls[asset_type],
                            mime_type=mimes[asset_type],
                            display_order=order_i,
                        )
                    )
            continue

        # Generate and upload unique SVG + WebP painted background bundle to public storage
        urls, keys, mimes = _upload_bundle(spec)

        cat = cat_map.get(spec["category_slug"]) or next(iter(cat_map.values()))
        tpl = Template(
            code=spec["code"],
            slug=spec["slug"],
            name=spec["name"],
            description=spec["description"],
            category_id=cat.id,
            subcategory=spec["subcategory"],
            country=spec["country"],
            state=spec["state"],
            region=spec["region"],
            tradition_type=spec["tradition_type"],
            luxury_tier=spec["luxury_tier"],
            orientation=spec["orientation"],
            is_premium=spec["is_premium"],
            is_featured=spec["is_featured"],
            is_active=True,
            popularity_score=spec["popularity_score"],
            display_order=idx + 1,
            default_language=spec["default_language"],
            supported_sections=spec["supported_sections"],
            design_config=spec["design_config"],
            thumbnail_url=urls["thumbnail"],
            preview_desktop_url=urls["desktop_preview"],
            preview_mobile_url=urls["mobile_preview"],
        )
        db.add(tpl)
        db.flush()

        for order_i, (asset_type, storage_key) in enumerate(keys.items()):
            db.add(
                TemplateAsset(
                    template_id=tpl.id,
                    asset_type=asset_type,
                    storage_key=storage_key,
                    public_url=urls[asset_type],
                    mime_type=mimes[asset_type],
                    display_order=order_i,
                )
            )

        pal = spec["palette"]
        db.add(
            TemplateColourPalette(
                template_id=tpl.id,
                name=pal["name"],
                primary_hex=pal["primary_hex"],
                secondary_hex=pal["secondary_hex"],
                accent_hex=pal["accent_hex"],
                background_hex=pal["background_hex"],
                text_hex=pal["text_hex"],
                is_default=True,
            )
        )
        # Offer a secondary luxury ivory/forest palette variant on every template
        db.add(
            TemplateColourPalette(
                template_id=tpl.id,
                name="Studio Ivory & Forest",
                primary_hex="#173F35",
                secondary_hex="#F8F5EF",
                accent_hex="#C6A66B",
                background_hex="#FCF9F3",
                text_hex="#292B29",
                is_default=False,
            )
        )

        db.add(
            TemplateRegionalMapping(
                template_id=tpl.id,
                country=spec["country"],
                state=spec["state"],
                region=spec["region"],
                community=spec["community"],
                religion=spec["religion"],
            )
        )

        tag_pairs = [
            ("religion", spec["religion"]),
            ("community", spec["community"]),
            ("style", spec["style"]),
            ("color", spec["color"]),
            ("wedding_type", spec["wedding_type"]),
            ("element", spec["design_config"]["motif"]),
        ]
        for ttype, tval in tag_pairs:
            if tval:
                db.add(TemplateTag(template_id=tpl.id, tag_type=ttype, value=tval))
                tag_obj = _get_or_create_tag(ttype, tval)
                db.add(TemplateTagMapping(template_id=tpl.id, tag_id=tag_obj.id))

        db.add(
            TemplatePricing(
                template_id=tpl.id,
                currency="INR",
                amount_minor=spec["price_minor"],
                plan_code="free_draft" if not spec["is_premium"] else "standard_invite",
                is_active=True,
            )
        )
        created_count += 1

    db.commit()
    return created_count
