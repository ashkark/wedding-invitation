"""Public Template Marketplace discovery, multi-facet filtering, sorting, suggestions, and wishlist."""

import io
import math
import uuid

import qrcode

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import AuthContext, get_current_auth, get_optional_auth
from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.models import (
    Template,
    TemplateCategory,
    TemplateColourPalette,
    TemplatePricing,
    TemplateRegionalMapping,
    TemplateTag,
    Wishlist,
)
from app.schemas.common import APIResponse
from app.schemas.templates import (
    TemplateAssetOut,
    TemplateCategoryOut,
    TemplateDetailOut,
    TemplatePaletteOut,
    TemplatePricingOut,
    TemplateSummaryOut,
)

router = APIRouter(tags=["Templates & Wishlist"])


def _serialize_template(
    tpl: Template, wishlisted_ids: set[uuid.UUID], detail: bool = False
) -> TemplateSummaryOut | TemplateDetailOut:
    reg = tpl.regional_mappings[0] if tpl.regional_mappings else None
    tag_map = {t.tag_type: t.value for t in tpl.template_tags}
    price = tpl.pricing[0].amount_minor if tpl.pricing else 0
    if tpl.pricing and tpl.pricing[0].sale_amount_minor is not None:
        price = tpl.pricing[0].sale_amount_minor

    base_kwargs = dict(
        id=tpl.id,
        code=tpl.code,
        slug=tpl.slug,
        name=tpl.name,
        description=tpl.description,
        category_slug=tpl.category.slug if tpl.category else "",
        category_name=tpl.category.name if tpl.category else "",
        subcategory=tpl.subcategory,
        country=tpl.country,
        state=tpl.state,
        region=tpl.region,
        religion=reg.religion if reg else tag_map.get("religion"),
        community=reg.community if reg else tag_map.get("community"),
        color=tag_map.get("color"),
        style=tag_map.get("style") or tpl.subcategory,
        tradition_type=tpl.tradition_type,
        luxury_tier=tpl.luxury_tier,
        orientation=tpl.orientation,
        is_premium=tpl.is_premium,
        is_featured=tpl.is_featured,
        popularity_score=tpl.popularity_score,
        default_language=tpl.default_language,
        thumbnail_url=tpl.thumbnail_url,
        preview_desktop_url=tpl.preview_desktop_url,
        preview_mobile_url=tpl.preview_mobile_url,
        price_minor=price,
        currency=tpl.pricing[0].currency if tpl.pricing else "INR",
        palettes=[
            TemplatePaletteOut(
                id=p.id,
                name=p.name,
                primary_hex=p.primary_hex,
                secondary_hex=p.secondary_hex,
                accent_hex=p.accent_hex,
                background_hex=p.background_hex,
                text_hex=p.text_hex,
                is_default=p.is_default,
            )
            for p in tpl.colour_palettes
        ],
        tags=[t.value for t in tpl.template_tags],
        wishlisted=tpl.id in wishlisted_ids,
        created_at=tpl.created_at,
    )
    if not detail:
        return TemplateSummaryOut(**base_kwargs)
    return TemplateDetailOut(
        **base_kwargs,
        supported_sections=tpl.supported_sections,
        design_config=tpl.design_config,
        assets=[
            TemplateAssetOut(
                id=a.id,
                asset_type=a.asset_type,
                public_url=a.public_url,
                mime_type=a.mime_type,
            )
            for a in tpl.assets
        ],
        pricing=[
            TemplatePricingOut(
                currency=pr.currency,
                amount_minor=pr.amount_minor,
                sale_amount_minor=pr.sale_amount_minor,
                plan_code=pr.plan_code,
            )
            for pr in tpl.pricing
        ],
    )


def _wishlisted_set(db: Session, auth: AuthContext | None) -> set[uuid.UUID]:
    if not auth:
        return set()
    rows = db.scalars(select(Wishlist.template_id).where(Wishlist.user_id == auth.user.id)).all()
    return set(rows)


def _base_template_query():
    return (
        select(Template)
        .where(Template.is_active.is_(True), Template.deleted_at.is_(None))
        .options(
            selectinload(Template.category),
            selectinload(Template.colour_palettes),
            selectinload(Template.regional_mappings),
            selectinload(Template.template_tags),
            selectinload(Template.pricing),
        )
    )


@router.get("/templates/categories", response_model=APIResponse[list[TemplateCategoryOut]])
def list_template_categories(db: Session = Depends(get_db)):
    cats = db.scalars(
        select(TemplateCategory)
        .where(TemplateCategory.is_active.is_(True))
        .order_by(TemplateCategory.display_order.asc(), TemplateCategory.name.asc())
    ).all()
    return APIResponse(
        data=[
            TemplateCategoryOut(
                id=c.id,
                slug=c.slug,
                name=c.name,
                group_type=c.group_type,
                description=c.description,
                display_order=c.display_order,
            )
            for c in cats
        ]
    )


def _apply_template_filters(
    stmt,
    *,
    q: str | None = None,
    category: str | None = None,
    country: str | None = None,
    state: str | None = None,
    region: str | None = None,
    religion: str | None = None,
    community: str | None = None,
    style: str | None = None,
    color: str | None = None,
    theme: str | None = None,
    tradition_type: str | None = None,
    luxury_tier: str | None = None,
    wedding_type: str | None = None,
    orientation: str | None = None,
    is_premium: bool | None = None,
    most_popular: bool | None = None,
):
    if q:
        like = f"%{q.strip()}%"
        tag_subq = select(TemplateTag.template_id).where(TemplateTag.value.ilike(like))
        reg_subq = select(TemplateRegionalMapping.template_id).where(
            or_(
                TemplateRegionalMapping.religion.ilike(like),
                TemplateRegionalMapping.community.ilike(like),
                TemplateRegionalMapping.state.ilike(like),
                TemplateRegionalMapping.region.ilike(like),
            )
        )
        stmt = stmt.where(
            or_(
                Template.name.ilike(like),
                Template.description.ilike(like),
                Template.country.ilike(like),
                Template.state.ilike(like),
                Template.region.ilike(like),
                Template.subcategory.ilike(like),
                Template.id.in_(tag_subq),
                Template.id.in_(reg_subq),
            )
        )

    if category:
        stmt = stmt.join(Template.category).where(TemplateCategory.slug == category)
    if country:
        stmt = stmt.where(func.lower(Template.country) == country.lower())
    if state:
        stmt = stmt.where(func.lower(Template.state) == state.lower())
    if region:
        stmt = stmt.where(func.lower(Template.region) == region.lower())
    if tradition_type:
        stmt = stmt.where(func.lower(Template.tradition_type) == tradition_type.lower())
    if luxury_tier:
        stmt = stmt.where(func.lower(Template.luxury_tier) == luxury_tier.lower())
    if orientation:
        stmt = stmt.where(func.lower(Template.orientation) == orientation.lower())
    if is_premium is not None:
        stmt = stmt.where(Template.is_premium.is_(is_premium))
    if most_popular:
        stmt = stmt.where(Template.popularity_score >= 88)

    if religion:
        stmt = stmt.where(
            Template.id.in_(
                select(TemplateRegionalMapping.template_id).where(
                    func.lower(TemplateRegionalMapping.religion) == religion.lower()
                )
            )
        )
    if community:
        stmt = stmt.where(
            Template.id.in_(
                select(TemplateRegionalMapping.template_id).where(
                    func.lower(TemplateRegionalMapping.community) == community.lower()
                )
            )
        )
    for tag_type, val in (
        ("style", style),
        ("color", color),
        ("element", theme),
        ("wedding_type", wedding_type),
    ):
        if val:
            stmt = stmt.where(
                Template.id.in_(
                    select(TemplateTag.template_id).where(
                        TemplateTag.tag_type == tag_type,
                        TemplateTag.value.ilike(f"%{val.strip()}%"),
                    )
                )
            )
    return stmt


@router.get("/templates/filters", response_model=APIResponse[dict])
def get_template_filter_facets(
    q: str | None = None,
    category: str | None = None,
    country: str | None = None,
    state: str | None = None,
    region: str | None = None,
    religion: str | None = None,
    style: str | None = None,
    color: str | None = None,
    theme: str | None = None,
    tradition_type: str | None = None,
    luxury_tier: str | None = None,
    wedding_type: str | None = None,
    orientation: str | None = None,
    is_premium: bool | None = None,
    db: Session = Depends(get_db),
):
    """Return dynamic cascading filter facets dependent on active filter selections."""

    def _matching_ids(exclude: str | None = None):
        base = select(Template.id).where(Template.is_active.is_(True), Template.deleted_at.is_(None))
        return _apply_template_filters(
            base,
            q=q,
            category=category,
            country=None if exclude == "country" else country,
            state=None if exclude == "state" else state,
            region=None if exclude == "region" else region,
            religion=None if exclude == "religion" else religion,
            style=None if exclude == "style" else style,
            color=None if exclude == "color" else color,
            theme=None if exclude == "theme" else theme,
            tradition_type=None if exclude == "tradition_type" else tradition_type,
            luxury_tier=None if exclude == "luxury_tier" else luxury_tier,
            wedding_type=None if exclude == "wedding_type" else wedding_type,
            orientation=None if exclude == "orientation" else orientation,
            is_premium=is_premium,
        )

    countries = sorted(
        {
            r
            for r in db.scalars(
                select(Template.country).where(Template.id.in_(_matching_ids("country")))
            ).all()
            if r
        }
    )
    states = sorted(
        {
            r
            for r in db.scalars(
                select(Template.state).where(Template.id.in_(_matching_ids("state")))
            ).all()
            if r
        }
    )
    regions = sorted(
        {
            r
            for r in db.scalars(
                select(Template.region).where(Template.id.in_(_matching_ids("region")))
            ).all()
            if r
        }
    )
    religions = sorted(
        {
            r
            for r in db.scalars(
                select(TemplateRegionalMapping.religion).where(
                    TemplateRegionalMapping.template_id.in_(_matching_ids("religion"))
                )
            ).all()
            if r
        }
    )

    styles = sorted(
        {
            v
            for v in db.scalars(
                select(TemplateTag.value).where(
                    TemplateTag.tag_type == "style",
                    TemplateTag.template_id.in_(_matching_ids("style")),
                )
            ).all()
            if v
        }
    )
    themes = sorted(
        {
            v
            for v in db.scalars(
                select(TemplateTag.value).where(
                    TemplateTag.tag_type == "element",
                    TemplateTag.template_id.in_(_matching_ids("theme")),
                )
            ).all()
            if v
        }
    )
    wedding_types = sorted(
        {
            v
            for v in db.scalars(
                select(TemplateTag.value).where(
                    TemplateTag.tag_type == "wedding_type",
                    TemplateTag.template_id.in_(_matching_ids("wedding_type")),
                )
            ).all()
            if v
        }
    )

    color_rows = db.execute(
        select(
            TemplateTag.value,
            TemplateColourPalette.primary_hex,
            TemplateColourPalette.accent_hex,
        )
        .join(
            TemplateColourPalette,
            (TemplateColourPalette.template_id == TemplateTag.template_id)
            & (TemplateColourPalette.is_default.is_(True)),
        )
        .where(
            TemplateTag.tag_type == "color",
            TemplateTag.template_id.in_(_matching_ids("color")),
        )
    ).all()
    color_map: dict[str, dict[str, str]] = {}
    for cname, phex, ahex in color_rows:
        if cname and cname not in color_map:
            color_map[cname] = {
                "name": cname,
                "primary_hex": phex or "#173F35",
                "accent_hex": ahex or "#C6A66B",
            }
    colors_with_hex = [color_map[k] for k in sorted(color_map.keys())]
    colors = list(sorted(color_map.keys()))

    tradition_types = sorted(
        {
            v
            for v in db.scalars(
                select(Template.tradition_type).where(
                    Template.id.in_(_matching_ids("tradition_type"))
                )
            ).all()
            if v
        }
    )
    luxury_tiers = sorted(
        {
            v
            for v in db.scalars(
                select(Template.luxury_tier).where(
                    Template.id.in_(_matching_ids("luxury_tier"))
                )
            ).all()
            if v
        }
    )
    orientations = sorted(
        {
            v
            for v in db.scalars(
                select(Template.orientation).where(
                    Template.id.in_(_matching_ids("orientation"))
                )
            ).all()
            if v
        }
    )

    return APIResponse(
        data={
            "countries": countries,
            "states": states,
            "regions": regions,
            "religions": religions,
            "styles": styles,
            "colors": colors,
            "colors_with_hex": colors_with_hex,
            "themes": themes,
            "wedding_types": wedding_types,
            "tradition_types": tradition_types or ["traditional", "modern", "fusion"],
            "luxury_tiers": luxury_tiers or ["budget", "standard", "luxury", "royal"],
            "orientations": orientations or ["portrait", "square", "responsive"],
        }
    )


@router.get("/templates/suggestions", response_model=APIResponse[list[dict]])
def search_suggestions(q: str = Query(min_length=1, max_length=100), db: Session = Depends(get_db)):
    like = f"%{q.strip()}%"
    rows = db.scalars(
        select(Template)
        .where(
            Template.is_active.is_(True),
            Template.deleted_at.is_(None),
            or_(
                Template.name.ilike(like),
                Template.state.ilike(like),
                Template.region.ilike(like),
                Template.subcategory.ilike(like),
            ),
        )
        .limit(8)
    ).all()
    return APIResponse(
        data=[{"slug": t.slug, "name": t.name, "state": t.state, "country": t.country} for t in rows]
    )


@router.get("/templates/featured", response_model=APIResponse[list[TemplateSummaryOut]])
def list_featured_templates(
    limit: int = Query(default=8, le=24),
    auth: AuthContext | None = Depends(get_optional_auth),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        _base_template_query()
        .where(Template.is_featured.is_(True))
        .order_by(Template.popularity_score.desc())
        .limit(limit)
    ).all()
    wl = _wishlisted_set(db, auth)
    return APIResponse(data=[_serialize_template(t, wl) for t in rows])


@router.get("/templates/popular", response_model=APIResponse[list[TemplateSummaryOut]])
def list_popular_templates(
    limit: int = Query(default=12, le=30),
    auth: AuthContext | None = Depends(get_optional_auth),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        _base_template_query().order_by(Template.popularity_score.desc()).limit(limit)
    ).all()
    wl = _wishlisted_set(db, auth)
    return APIResponse(data=[_serialize_template(t, wl) for t in rows])


@router.get("/templates", response_model=APIResponse[list[TemplateSummaryOut]])
def search_templates(
    q: str | None = None,
    category: str | None = None,
    country: str | None = None,
    state: str | None = None,
    region: str | None = None,
    religion: str | None = None,
    community: str | None = None,
    style: str | None = None,
    color: str | None = None,
    theme: str | None = None,
    tradition_type: str | None = None,
    luxury_tier: str | None = None,
    wedding_type: str | None = None,
    orientation: str | None = None,
    is_premium: bool | None = None,
    newly_added: bool | None = None,
    most_popular: bool | None = None,
    sort: str = Query(default="recommended"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=24, ge=1, le=120),
    auth: AuthContext | None = Depends(get_optional_auth),
    db: Session = Depends(get_db),
):
    stmt = _apply_template_filters(
        _base_template_query(),
        q=q,
        category=category,
        country=country,
        state=state,
        region=region,
        religion=religion,
        community=community,
        style=style,
        color=color,
        theme=theme,
        tradition_type=tradition_type,
        luxury_tier=luxury_tier,
        wedding_type=wedding_type,
        orientation=orientation,
        is_premium=is_premium,
        most_popular=most_popular,
    )

    # Sorting
    if sort == "newest" or newly_added:
        stmt = stmt.order_by(desc(Template.created_at), asc(Template.display_order))
    elif sort == "popular":
        stmt = stmt.order_by(desc(Template.popularity_score), asc(Template.name))
    elif sort == "featured":
        stmt = stmt.order_by(desc(Template.is_featured), desc(Template.popularity_score))
    elif sort == "alphabetical":
        stmt = stmt.order_by(asc(Template.name))
    elif sort == "price_asc":
        price_sub = (
            select(func.min(TemplatePricing.amount_minor))
            .where(TemplatePricing.template_id == Template.id)
            .scalar_subquery()
        )
        stmt = stmt.order_by(asc(func.coalesce(price_sub, 0)), asc(Template.name))
    elif sort == "price_desc":
        price_sub = (
            select(func.max(TemplatePricing.amount_minor))
            .where(TemplatePricing.template_id == Template.id)
            .scalar_subquery()
        )
        stmt = stmt.order_by(desc(func.coalesce(price_sub, 0)), asc(Template.name))
    else:
        stmt = stmt.order_by(
            asc(Template.display_order),
            desc(Template.is_featured),
            desc(Template.popularity_score),
        )

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all()
    wl = _wishlisted_set(db, auth)
    return APIResponse(
        data=[_serialize_template(t, wl) for t in rows],
        meta={
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": max(1, math.ceil(total / page_size)),
        },
    )


@router.get("/templates/{slug}/demo-qr")
def get_template_demo_qr(slug: str, db: Session = Depends(get_db)):
    """PNG QR code that opens the template's live demo on a phone."""
    if not db.scalar(select(Template.id).where(Template.slug == slug, Template.is_active.is_(True))):
        raise NotFoundError("Template not found.")
    demo_url = f"{get_settings().FRONTEND_URL.rstrip('/')}/templates/{slug}/demo"
    img = qrcode.make(demo_url, box_size=8, border=2)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png", headers={"Cache-Control": "public, max-age=86400"})


@router.get("/templates/{slug}", response_model=APIResponse[TemplateDetailOut])
def get_template_detail(
    slug: str,
    auth: AuthContext | None = Depends(get_optional_auth),
    db: Session = Depends(get_db),
):
    tpl = db.scalar(
        _base_template_query()
        .where(Template.slug == slug)
        .options(selectinload(Template.assets))
    )
    if not tpl:
        raise NotFoundError("Template not found.")
    wl = _wishlisted_set(db, auth)
    return APIResponse(data=_serialize_template(tpl, wl, detail=True))


@router.get("/wishlist", response_model=APIResponse[list[TemplateSummaryOut]])
def get_my_wishlist(
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    wl_ids = _wishlisted_set(db, auth)
    if not wl_ids:
        return APIResponse(data=[])
    rows = db.scalars(_base_template_query().where(Template.id.in_(wl_ids))).all()
    return APIResponse(data=[_serialize_template(t, wl_ids) for t in rows])


@router.post("/wishlist/{template_id}", response_model=APIResponse[dict])
def add_to_wishlist(
    template_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    tpl = db.get(Template, template_id)
    if not tpl or tpl.deleted_at is not None:
        raise NotFoundError("Template not found.")
    exists = db.scalar(
        select(Wishlist).where(Wishlist.user_id == auth.user.id, Wishlist.template_id == template_id)
    )
    if not exists:
        db.add(Wishlist(user_id=auth.user.id, template_id=template_id))
        db.commit()
    return APIResponse(message="Added to wishlist.", data={"wishlisted": True})


@router.delete("/wishlist/{template_id}", response_model=APIResponse[dict])
def remove_from_wishlist(
    template_id: uuid.UUID,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    row = db.scalar(
        select(Wishlist).where(Wishlist.user_id == auth.user.id, Wishlist.template_id == template_id)
    )
    if row:
        db.delete(row)
        db.commit()
    return APIResponse(message="Removed from wishlist.", data={"wishlisted": False})
