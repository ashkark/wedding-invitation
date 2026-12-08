"""Idempotent full database & asset seeder for Pranaya Studio."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.integrations.storage import get_storage_provider
from app.models import (
    ApplicationSetting,
    Banner,
    Coupon,
    NotificationTemplate,
    Permission,
    PricingPlan,
    Role,
    RolePermission,
    User,
    VideoAsset,
    VideoCategory,
    VideoPricing,
    VideoTemplate,
    WebsiteContent,
)
from app.seed.template_seeder import seed_templates_and_assets
from app.services.rbac_service import (
    PERMISSION_CODES,
    ROLE_DEFINITIONS,
    ROLE_PERMISSION_MAP,
    assign_role_to_user,
)

VIDEO_CATEGORIES_SEED = [
    ("save-the-date", "Save the Date"),
    ("wedding-calendar-reveal", "Wedding Calendar Reveal"),
    ("couple-photoshoot", "Couple Photoshoot"),
    ("pre-wedding-cinematic", "Pre-Wedding Cinematic"),
    ("traditional-craft-invitation", "Traditional Craft Invitation"),
    ("floral-invitation", "Floral Invitation"),
    ("luxury-reel", "Luxury Reel"),
    ("minimalist-reel", "Minimalist Reel"),
    ("religious-invitation", "Religious Invitation"),
    ("engagement-announcement", "Engagement Announcement"),
    ("wedding-countdown", "Wedding Countdown"),
    ("destination-wedding", "Destination Wedding"),
    ("animated-invitation", "Animated Invitation"),
    ("family-wedding-announcement", "Family Wedding Announcement"),
    ("custom-concept", "Custom Concept"),
]

VIDEO_TEMPLATES_SEED = [
    ("VID-001", "kerala-kasavu-save-the-date", "Kerala Kasavu Save The Date", "save-the-date", 35, "portrait", "4K", True, 399900, "#173F35", "#C6A66B"),
    ("VID-002", "royal-calendar-gold-reveal", "Royal Calendar Gold Reveal", "wedding-calendar-reveal", 30, "portrait", "1080p", True, 349900, "#6E1E2B", "#D4AC45"),
    ("VID-003", "backwater-sunset-cinematic", "Backwater Sunset Cinematic", "pre-wedding-cinematic", 60, "landscape", "4K", True, 699900, "#1B5E54", "#D48C6A"),
    ("VID-004", "mural-heritage-craft-invite", "Mural Heritage Craft Invite", "traditional-craft-invitation", 45, "portrait", "1080p", False, 449900, "#7E2A22", "#C49A45"),
    ("VID-005", "ivory-peony-floral-reel", "Ivory Peony Floral Reel", "floral-invitation", 30, "portrait", "1080p", True, 299900, "#2A443C", "#D8B9B4"),
    ("VID-006", "taj-palace-luxury-reel", "Palace Courtyard Luxury Reel", "luxury-reel", 45, "portrait", "4K", True, 599900, "#8A1C24", "#D2A241"),
    ("VID-007", "scandi-editorial-minimal-reel", "Editorial Serif Minimalist Reel", "minimalist-reel", 25, "portrait", "1080p", False, 249900, "#292B29", "#C6A66B"),
    ("VID-008", "sacred-temple-bell-invite", "Sacred Temple Bell Invite", "religious-invitation", 50, "portrait", "1080p", False, 429900, "#5A3921", "#D4AF37"),
    ("VID-009", "emerald-nikah-crescent-reel", "Emerald Nikah Crescent Reel", "religious-invitation", 45, "portrait", "4K", False, 449900, "#123D32", "#C9A555"),
    ("VID-010", "ring-ceremony-announcement", "Emerald Engagement Announcement", "engagement-announcement", 30, "square", "1080p", False, 279900, "#173F35", "#C6A66B"),
    ("VID-011", "seven-days-countdown-story", "Seven Days Countdown Reel", "wedding-countdown", 20, "portrait", "1080p", False, 199900, "#4F2142", "#C9A24B"),
    ("VID-012", "amalfi-destination-postcard", "Amalfi Coast Destination Video", "destination-wedding", 55, "landscape", "4K", True, 649900, "#1A4472", "#D6B047"),
    ("VID-013", "illustrated-baraat-procession", "Illustrated Baraat Animated Invite", "animated-invitation", 60, "portrait", "1080p", False, 749900, "#8F1D51", "#E09426"),
    ("VID-014", "polaroid-couple-memories", "Polaroid Couple Photoshoot Film", "couple-photoshoot", 50, "landscape", "4K", False, 499900, "#354A3E", "#D8B9B4"),
    ("VID-015", "joint-family-blessing-reel", "Family Blessing Video Invite", "family-wedding-announcement", 45, "portrait", "1080p", False, 399900, "#173F35", "#C6A66B"),
    ("VID-016", "bespoke-studio-custom-film", "Bespoke Director Custom Concept", "custom-concept", 75, "portrait", "4K", True, 999900, "#173F35", "#C6A66B"),
]


def _video_thumbnail_svg(title: str, code: str, primary: str, accent: str) -> bytes:
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
      <rect width="640" height="360" fill="{primary}"/>
      <rect x="16" y="16" width="608" height="328" rx="12" fill="none" stroke="{accent}" stroke-width="2"/>
      <circle cx="320" cy="150" r="36" fill="{accent}" opacity="0.92"/>
      <polygon points="310,134 310,166 338,150" fill="{primary}"/>
      <text x="320" y="232" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#F8F5EF">{title}</text>
      <text x="320" y="264" text-anchor="middle" font-family="sans-serif" font-size="12" letter-spacing="2.5" fill="{accent}">{code} · HANDCRAFTED STUDIO SAMPLE</text>
    </svg>"""
    return svg.encode("utf-8")


def run_seed(db: Session) -> dict[str, int]:
    settings = get_settings()
    storage = get_storage_provider()

    # 1. RBAC
    perm_map: dict[str, Permission] = {}
    for code, mod, desc in PERMISSION_CODES:
        p = db.scalar(select(Permission).where(Permission.code == code))
        if not p:
            p = Permission(code=code, module=mod, description=desc)
            db.add(p)
            db.flush()
        perm_map[code] = p

    for rname, dname in ROLE_DEFINITIONS.items():
        role = db.scalar(select(Role).where(Role.name == rname))
        if not role:
            role = Role(name=rname, display_name=dname, is_system=True)
            db.add(role)
            db.flush()
        existing_rp = {rp.permission_id for rp in role.role_permissions}
        for pcode in ROLE_PERMISSION_MAP.get(rname, []):
            p = perm_map[pcode]
            if p.id not in existing_rp:
                db.add(RolePermission(role_id=role.id, permission_id=p.id))
    db.commit()

    # 2. Optional non-production demo accounts
    if settings.SEED_DEMO_USERS and settings.APP_ENV != "production":
        for email, full_name, pwd, role_name in (
            ("admin@pranaya.studio", "Arundhati Menon (Studio Admin)", "AdminPranaya#2026", "super_admin"),
            ("couple@pranaya.studio", "Meera & Arjun", "CouplePranaya#2026", "customer"),
        ):
            u = db.scalar(select(User).where(User.email == email))
            if not u:
                u = User(
                    email=email,
                    full_name=full_name,
                    password_hash=hash_password(pwd),
                    is_active=True,
                    is_verified=True,
                    preferred_language="en",
                )
                db.add(u)
                db.flush()
                assign_role_to_user(db, u.id, role_name)
        db.commit()

    # 3. 105 Templates + SVG assets
    templates_created = seed_templates_and_assets(db, storage)

    # 4. 15 Video Categories & 16 Video Templates
    vcat_map: dict[str, VideoCategory] = {}
    for idx, (slug, name) in enumerate(VIDEO_CATEGORIES_SEED):
        vc = db.scalar(select(VideoCategory).where(VideoCategory.slug == slug))
        if not vc:
            vc = VideoCategory(slug=slug, name=name, description=f"{name} handcrafted wedding videos.", display_order=idx + 1)
            db.add(vc)
            db.flush()
        vcat_map[slug] = vc

    videos_created = 0
    for idx, (code, slug, title, cslug, dur, orient, res, feat, price_minor, primary, accent) in enumerate(VIDEO_TEMPLATES_SEED):
        if db.scalar(select(VideoTemplate).where(VideoTemplate.slug == slug)):
            continue
        thumb_key = f"videos/{slug}/thumbnail.svg"
        storage.upload_bytes(bucket_kind="public", key=thumb_key, data=_video_thumbnail_svg(title, code, primary, accent), content_type="image/svg+xml")
        thumb_url = storage.get_public_url(thumb_key)

        vt = VideoTemplate(
            code=code,
            slug=slug,
            title=title,
            description=f"{title} — professionally animated and colour-graded by Pranaya Studio artists.",
            category_id=vcat_map[cslug].id,
            duration_seconds=dur,
            orientation=orient,
            resolution=res,
            thumbnail_url=thumb_url,
            sample_video_url=thumb_url,
            is_featured=feat,
            is_active=True,
            display_order=idx + 1,
            customisation_options={"languages": ["English", "Malayalam", "Tamil", "Telugu", "Kannada", "Hindi"], "music_customizable": True},
        )
        db.add(vt)
        db.flush()
        db.add(VideoAsset(video_template_id=vt.id, asset_type="thumbnail", storage_key=thumb_key, public_url=thumb_url, duration_seconds=dur))
        db.add_all(
            [
                VideoPricing(
                    video_template_id=vt.id,
                    package_name="Signature Standard",
                    currency="INR",
                    amount_minor=price_minor,
                    requires_quote=False,
                    delivery_days=5,
                    revisions_included=2,
                    features_json=["1080p/4K Master", "Custom Names, Dates & Music", "2 Free Revisions", "WhatsApp + Email Delivery"],
                ),
                VideoPricing(
                    video_template_id=vt.id,
                    package_name="Royal Express (48h)",
                    currency="INR",
                    amount_minor=price_minor + 150000,
                    requires_quote=False,
                    delivery_days=2,
                    revisions_included=4,
                    features_json=["48-Hour Priority Studio Delivery", "4K + Vertical Reel Cut", "4 Revisions"],
                ),
                VideoPricing(
                    video_template_id=vt.id,
                    package_name="Bespoke Quotation",
                    currency="INR",
                    amount_minor=0,
                    requires_quote=True,
                    delivery_days=7,
                    revisions_included=5,
                    features_json=["Custom Storyboard & Script", "Multi-Language Subtitles", "Dedicated Producer"],
                ),
            ]
        )
        videos_created += 1

    # 5. Pricing Plans & Coupons
    plans_seed = [
        ("free_draft", "Studio Draft Preview", "Design, preview, and test invitations before upgrading.", "invitation", 0, 50, False, False, False, None, ["Full Template Editor", "Desktop & Mobile Preview", "Up to 50 Test Guests"]),
        ("standard_invite", "Signature Digital Invitation", "Complete interactive digital invitation with RSVP, Maps & QR.", "invitation", 149900, 350, True, True, True, 365, ["Unlimited Multi-Event Schedules", "Custom URL Slug & QR Code", "350 Guest Links & RSVP Analytics", "PDF Keepsake Download"]),
        ("royal_invite", "Royal Studio Suite", "Elevated package with expanded guest quota & HD Reel export.", "invitation", 299900, 1500, True, True, True, None, ["1,500 Guest Links & CSV/Excel Export", "Family Contributor Group Links", "MP4 Story Video Export & PDF", "Priority Support"]),
    ]
    for code, name, desc, ptype, amt, glim, mp4, pdf, cslug, vdays, feats in plans_seed:
        if not db.scalar(select(PricingPlan).where(PricingPlan.code == code)):
            db.add(
                PricingPlan(
                    code=code, name=name, description=desc, plan_type=ptype,
                    currency="INR", amount_minor=amt, guest_limit=glim,
                    allows_mp4_export=mp4, allows_pdf_export=pdf,
                    allows_custom_slug=cslug, validity_days=vdays, features_json=feats,
                )
            )

    for ccode, desc, dtype, dval, maxd in (
        ("PRANAYA10", "10% Inaugural Studio Privilege", "percentage", 10, 50000),
        ("KERALA500", "₹500 Celebration Launch Offer", "fixed_minor", 50000, None),
    ):
        if not db.scalar(select(Coupon).where(Coupon.code == ccode)):
            db.add(Coupon(code=ccode, description=desc, discount_type=dtype, discount_value=dval, max_discount_minor=maxd))

    # 6. CMS Website Content, Banners, Notification Templates & Public Settings
    cms_sections = [
        ("hero", "Your Love Story Deserves a Beautiful Invitation.", "Create extraordinary wedding invitations and personalised wedding videos that make every celebration unforgettable.", {"primary_cta": "Create Your Invitation", "secondary_cta": "Explore Wedding Videos"}, 1),
        ("how_it_works", "Crafted Without Effort", "Three simple steps from design discovery to guest RSVPs.", {"steps": [{"step": "01", "title": "Choose Your Cultural Aesthetic", "desc": "Select from 105+ handcrafted Kerala, Indian, Religious, and Western templates."}, {"step": "02", "title": "Personalise in Real Time", "desc": "Edit couple details, multi-day events, venues, music, and photo galleries with live preview."}, {"step": "03", "title": "Publish, Share & Track RSVPs", "desc": "Share personalized guest links on WhatsApp, collect RSVPs, and moderate warm wishes."}]}, 2),
        ("why_choose", "Why Couples & Planners Choose Pranaya", "Built like a luxury wedding studio paired with modern engineering.", {"highlights": ["Switch templates anytime without losing your wedding details", "Unlimited wedding ceremonies with individual Google Maps & RSVPs", "Private storage with signed URLs protecting your family photographs", "Bespoke handcrafted wedding video production by real studio artists"]}, 3),
        ("testimonials", "Loved by Couples Worldwide", "From Kochi backwaters to Udaipur palaces and London chapels.", {"items": [{"couple": "Meera & Arjun", "location": "Kochi, Kerala", "quote": "Our Kerala Kasavu invitation felt effortlessly regal on every relative's phone."}, {"couple": "Rhea & Vikramaditya", "location": "Udaipur, Rajasthan", "quote": "Managing 550 guests across Haldi, Sangeet, and Reception was seamless."}, {"couple": "Claire & Ethan", "location": "London & Goa", "quote": "The editorial serif design and custom Save-the-Date film stunned our guests."}]}, 4),
        ("faqs", "Frequently Asked Questions", "Everything you need to know about invitations, RSVPs, and custom wedding videos.", {"items": [{"q": "Can I switch templates after entering my wedding details?", "a": "Yes! Switching templates preserves all couple names, family info, event schedules, photos, music, and guest RSVPs."}, {"q": "Do my guests need an account or app to RSVP?", "a": "Never. Guests open your personalized link in any mobile browser and confirm attendance in seconds."}, {"q": "How are custom wedding videos created?", "a": "Our studio artists craft your video manually from your photos and preferences, sending a watermarked preview before final HD/4K delivery."}]}, 5),
    ]
    for skey, title, sub, cjson, order in cms_sections:
        if not db.scalar(select(WebsiteContent).where(WebsiteContent.section_key == skey)):
            db.add(WebsiteContent(section_key=skey, title=title, subtitle=sub, content_json=cjson, display_order=order))

    if not db.scalar(select(Banner).where(Banner.slug == "monsoon-launch")):
        db.add(Banner(slug="monsoon-launch", title="Kerala & South India Wedding Season Collection", subtitle="Use code PRANAYA10 for 10% off your Royal Studio Suite.", cta_label="Browse Templates", cta_url="/templates?state=Kerala"))

    for tcode, ch, name, subj, body in (
        ("registration_welcome", "email", "Welcome Email", "Welcome to Pranaya Studio", "<p>Dear {{full_name}}, welcome to Pranaya Studio.</p>"),
        ("invitation_published", "email", "Invitation Published", "Your Invitation '{{title}}' Is Live", "<p>Dear {{full_name}}, share your live invitation: {{public_url}}</p>"),
        ("payment_success", "email", "Payment Receipt", "Payment Confirmed: {{order_reference}}", "<p>Thank you {{full_name}}. Amount confirmed: {{amount_display}}</p>"),
        ("video_order_received", "email", "Video Order Received", "Video Order {{order_number}} Received", "<p>Hi {{full_name}}, we started reviewing {{video_title}} ({{order_number}}).</p>"),
        ("final_video_delivered", "email", "Final Video Ready", "Your Final Wedding Video Is Ready", "<p>{{message}} — Download: {{download_url}}</p>"),
    ):
        if not db.scalar(select(NotificationTemplate).where(NotificationTemplate.code == tcode)):
            db.add(NotificationTemplate(code=tcode, channel=ch, name=name, subject_template=subj, body_template=body))

    if not db.scalar(select(ApplicationSetting).where(ApplicationSetting.setting_key == "brand_info")):
        db.add(ApplicationSetting(setting_key="brand_info", setting_value={"name": "Pranaya Studio", "support_email": "concierge@pranaya.studio", "location": "Kochi, Kerala & Bengaluru"}, is_public=True))

    db.commit()
    return {"templates_created": templates_created, "videos_created": videos_created}


if __name__ == "__main__":
    db = SessionLocal()
    try:
        res = run_seed(db)
        print("SEED_COMPLETE:", res)
    finally:
        db.close()
