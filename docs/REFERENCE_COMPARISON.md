# Reference Platform Analysis & Feature Comparison

**Reference Studied:** `https://chungdoi.com/`  
**Target Platform:** **Pranaya Studio** — Premium Digital Wedding Invitation & Custom Wedding Video Creation Platform  
**Market Focus:** India (Kerala & South India beachhead, Pan-India expansion) and International / NRI Weddings

---

## 1. Existing Reference Functionality (`chungdoi.com`)

Based on product research across ChungDoi's public pages, template gallery, pricing, and help documentation, its existing capabilities include:

| Functional Area | Observed Reference Capability |
|---|---|
| **Homepage & Navigation** | Mobile-first landing page highlighting digital e-invites over paper cards; top nav covering Templates, Pricing, How It Works, Help Center (`/help/`), Blog (`/blog/`), Login/Register. |
| **Template Listing & Details** | Curated gallery of handcrafted templates categorized by aesthetic/cultural themes (Minimalist, Floral/Botanical, Traditional Asian/Indian motifs like Double Happiness/Dragon Phoenix/Mandap/Mahal, Classic Marble/Silk/Baroque). Live preview per template. |
| **Invitation Creation & Editor** | Structured template editor where couples input names, parent details, dates, schedules, venues, and photos; supports switching templates at any time without losing entered text, schedules, or guest data. |
| **Preview Functionality** | Interactive preview showing animated envelope opening and mobile/tablet/desktop view before publishing. |
| **Guest Management & RSVP** | Host dashboard to add guests individually or in bulk, organize groups, generate personalized guest links (displaying guest's name on card), collect attendance/plus-ones/custom RSVP questions, collaborate with family cohosts, and export guest replies. |
| **Photo Gallery & Music** | Built-in pre-wedding photo album and background music playback toggle inside the invitation page. |
| **Google Maps** | Embedded interactive map per venue with one-tap turn-by-turn directions in Google Maps. |
| **Gift QR Functionality** | Built-in "Gift Box" displaying bank transfer details or QR code (e.g., VietQR / UPI) plus optional wishes. |
| **Guestbook / Wishes** | Guests submit blessings directly on the card; hosts moderate/hide wishes in the dashboard. |
| **Sharing & QR Generation** | Single shareable invitation link via WhatsApp/Zalo/Messenger/SMS plus printable QR code pointing to the digital invite. |
| **Pricing Model** | 3-day free trial upon creation; one-time payment (~$59.99 USD first invitation, ~$29.99 additional) for lifetime hosting and feature unlock; reseller packs for agencies/studios. |
| **Publishing & Downloading** | Instant public link publishing; paid users can export portrait PNG (1440x1920), print-ready PDF, and automated MP4 scroll/envelope video downloads for Reels/Stories. |
| **Help Documentation** | Categorized Help Center (`/help/`) covering Getting Started, Templates, Guests & RSVP, Cohosts, Billing, and Troubleshooting. |

---

## 2. Features We Will Implement (Core Parity + Foundation)

We retain all proven user-friendly concepts from the reference while re-engineering every layer for luxury quality, India/South India depth, and scalable multi-service SaaS operations:

1. **Template-Safe Content Portability:** Customers can switch across 100+ templates at any time without losing couple details, family metadata, events, photos, music, or RSVP history.
2. **Guided Setup + Real-Time Two-Column Editor:** Beginner-friendly 12-step guided onboarding paired with a live desktop two-column editor (controls left, live mobile/tablet/desktop preview right).
3. **Interactive Digital Invitation Sections:** Envelope reveal / entrance animation, couple & optional family cards, live countdown timer (with automatic post-wedding celebration state), unlimited multi-event timeline, per-event Google Maps & directions, gallery (grid/masonry/carousel/lightbox), curated background music with browser-safe play controls, Gift/Shagun UPI & bank box (bride/groom side selectable), RSVP form, and moderated Guest Wishes.
4. **Guest Management & Personalization:** Single/bulk/CSV guest import, category & household groups, family contributor links, unique personalized guest invite links (`/i/{slug}?g={token}`), engagement tracking (generated, sent, opened, RSVPed), and CSV/Excel exports.
5. **Publishing, Versioning & QR:** Custom slugs, draft/published/unpublished/expired/archived lifecycle, version snapshots with rollback, SEO & Open Graph tags for WhatsApp link previews, instant QR code generation, and downloadable invitation assets (PDF/PNG/MP4 scroll export via Celery + FFmpeg).
6. **Help & FAQ Center:** Dynamic CMS-driven FAQs, how-it-works guides, and in-app Customer Support ticketing.

---

## 3. Improvements We Will Introduce

| Area | Reference Limitation / Gap | Our Improvement |
|---|---|---|
| **Cultural & Regional Depth** | Limited Asian/Western mix; only a few generic Indian tags (`Mandap`, `Mahal`). | **100+ distinct template concepts** including 50 signature collections specifically honoring **Kerala** (Kasavu Elegance, Mural Heritage, Temple Grandeur, Backwater Romance, Onam Floral), **Tamil Nadu** (Chettinad, Kanchipuram, Meenakshi), **Andhra/Telangana**, **Karnataka**, **North India**, **8 Religious traditions** (respectful, never mixing sacred iconography), and **10 Western/International collections**. |
| **Visual Luxury & Configurable Engine** | Fixed visual templates with constrained color swaps. | **Deep Forest Green (`#173F35`), Warm Ivory (`#F8F5EF`), Champagne Gold (`#C6A66B`)** editorial studio aesthetic + a data-driven **Configurable Template Rendering Engine** (custom SVG artwork layers, border motifs, corner ornaments, color palettes, font pairings, RTL/Indic scripts, layout presets) manageable in Admin without deploying new React code. |
| **Indian + International Payment Readiness** | USD card-centric checkout and fixed $59.99 / 3-day trial model. | **Configurable Razorpay-first checkout** supporting UPI, Cards, NetBanking, Wallets, international currencies, GST/tax breakdown, coupons, bundle discounts, HMAC webhook verification, idempotency, and admin-configurable pricing plans (no hardcoded 3-day trial or forced lifetime rules). |
| **Multi-Event Indian Wedding Architecture** | Primarily designed around 1–2 events (ceremony + reception). | **Unlimited reorderable wedding functions** (Engagement, Haldi, Mehndi, Sangeet, Nalangu, Vratham, Muhurtham, Nikah, Anand Karaj, Church Ceremony, Reception) each with independent date/time, venue, dress code, Google Map, photo, and **per-event RSVP toggle**. |
| **Language Independence & Indic Support** | Shared UI/invite language; limited South Indian scripts. | **Website UI language independent of Invitation content language** — full UTF-8 support for English, Malayalam, Tamil, Telugu, Kannada, Hindi, plus RTL layout readiness for Arabic & Urdu and extensible hooks for Bengali, Marathi, Gujarati, Punjabi, French, Spanish. |
| **Privacy & Storage Security** | Publicly accessible media links without strict tiering. | **Separated Public & Private Storage Buckets**: public template/published invite media vs. private customer raw photos, gift QR uploads, and bespoke video assets served strictly via short-lived **signed URLs**. |
| **Version Control & Safe Editing** | Direct overwrite of published state. | **Invitation Version History & One-Click Rollback** while keeping the published URL permanently intact. |

---

## 4. Additional Differentiating Features

These major capabilities go well beyond `chungdoi.com` and turn our platform into a multi-revenue wedding technology company:

1. **Bespoke Wedding Video Marketplace & Studio Production Pipeline:**
   - Dedicated marketplace for professionally crafted wedding videos (Save the Date, Calendar Reveal, Pre-Wedding Cinematic, Traditional Craft, Luxury Reels, Religious & Destination concepts).
   - 15-step Video Order Wizard with package selection, multi-photo uploads, reference material, language/music choice, and payment or custom quotation flow.
   - Full **14-stage Admin Video Production Workflow** (`New Order` → `Payment Pending` → `Payment Confirmed` → `Requirements Review` → `Awaiting Customer Info` → `In Production` → `Internal Review` → `Customer Preview Ready` → `Revision Requested` → `Final Approved` → `Delivered` → `Completed` / `Cancelled` / `Refunded`), team assignment, revision tracking, preview/final video uploads, and expiry-controlled secure downloads.
2. **Dual-Channel Automated Notifications (Email + WhatsApp Business Cloud API):**
   - Admin-editable notification templates, Celery background dispatch, delivery logs (`email_logs`, `whatsapp_logs`), and fallback manual WhatsApp share links.
3. **Enterprise-Grade Admin Panel & Analytics Suite:**
   - Dedicated RBAC-protected `/admin` studio for managing Templates, Categories, Assets, Video Catalog, Video Production Queue, Customers, Invitations, Payments, Refunds, Coupons, Pricing Plans, Revenue/Conversion Reports (CSV export), CMS Website Content & Testimonials, Banners, Support Tickets, and immutable Audit Logs.
4. **Template Compare & Wishlist Experience:**
   - Side-by-side template comparison drawer, persistent user wishlist, recently viewed history, and 15 simultaneous faceted marketplace filters.
5. **DPDP-Aligned Privacy & Data Governance:**
   - Explicit media processing consent during photo/video upload, full customer data export (JSON/CSV), and account self-deletion pipeline.
