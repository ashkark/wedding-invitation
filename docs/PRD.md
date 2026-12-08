# Product Requirements Document (PRD)
## Pranaya Studio — Premium Wedding Invitation & Wedding Video Creation Platform

**Version:** 1.0  
**Target Market:** India (Kerala & South India launch focus, Pan-India) and Global/NRI Couples  
**Architecture:** FastAPI + PostgreSQL (Supabase) + Celery/Redis + React/TypeScript/Tailwind

---

## 1. Executive Summary

**Pranaya Studio** combines a luxury wedding design studio, a modern self-serve SaaS invitation builder, and a bespoke wedding video production marketplace. Couples, families, and wedding planners can discover 100+ culturally authentic invitation designs, personalize them in minutes using a live no-design-skill editor, manage guests and multi-event RSVPs, accept digital blessings (UPI/bank details) safely, and commission professionally crafted custom wedding videos with end-to-end production tracking.

---

## 2. Documented Product Assumptions

Where specifications allowed flexibility, the following product decisions are established:

1. **Brand Identity:** Named **Pranaya Studio** (`pranaya` evokes warmth and romance across Malayalam, Sanskrit, Kannada, Telugu, and Hindi while reading elegantly to international audiences).
2. **Flexible Pricing & Plans (No Hardcoded Trial/Lifetime Rules):** All pricing is governed dynamically by `pricing_plans` and `template_pricing` / `video_pricing` tables configurable by Admin. Default seed plans include Free Draft/Preview, Standard Invitation (₹1,499), Royal Invitation Pack (₹2,999 with higher guest quota & MP4/PDF downloads), plus configurable Video Packages (Standard ₹3,999 / Signature ₹6,999 / Custom Quotation).
3. **Configurable Template Engine (>100 Unique Templates):** Rather than hardcoding 100 separate React views or duplicating a single stub, the database stores **105 distinct templates** (50 named signature templates from the Kerala, Tamil, Andhra/Telangana, Karnataka, North Indian, Religious, and Western collections + 55 additional curated baseline/regional/palette-adapted templates). Every template links to dedicated custom-generated SVG vector artwork assets (background pattern, ornamental border, crest/motif illustration, desktop preview, mobile preview), a distinct `TemplateDesignConfig`, color palette, font pairing, and supported section list.
4. **Storage & Media Fallback:** Storage uses an abstract `StorageService` supporting `supabase` (Supabase Storage signed URLs + public/private buckets), `s3`, or `local` filesystem during isolated local/CI testing without external credentials.
5. **Payment Abstraction:** Razorpay is the primary gateway (with test-mode compatibility, server-side signature verification, and webhook idempotency). A clean `PaymentGateway` interface allows future Cashfree onboarding without refactoring business services.
6. **FFmpeg & Video Rendering:** Invitation MP4 slide-video downloads and video preview transcoding run via Celery tasks using FFmpeg when installed, with graceful asynchronous job status tracking and clean fallback handling in containerized deployments.
7. **WhatsApp Integration:** Built with a `WhatsAppProvider` abstraction defaulting to Meta WhatsApp Business Cloud API, logging every send attempt in `whatsapp_logs`, and always generating a one-click `wa.me` manual share fallback for customers and admins.

---

## 3. Target Personas

| Persona | Profile | Primary Goals | Key Pain Points Solved |
|---|---|---|---|
| **1. Meera & Arjun (Kerala / NRI Couple)** | Tech-savvy couple in Bengaluru/Dubai hosting a Kerala Hindu/Christian wedding across Kochi & Thrissur. | Authentic Kasavu/Mural design, Malayalam + English support, Haldi + Muhurtham + Reception schedules, Google Maps, WhatsApp guest links. | Generic Western apps lack Kerala aesthetics; paper cards don't handle NRI guests or RSVP headcounts. |
| **2. Sharma Family (North Indian Destination Wedding)** | Parents & wedding coordinator hosting a 3-day Udaipur wedding (500+ guests, 6 events). | Multi-event RSVPs per function, CSV guest import, family co-contributor links, Royal Rajasthani templates, custom Save-the-Date video. | Tracking 500 guests across Mehndi, Sangeet, Baraat, and Reception in spreadsheets causes chaos. |
| **3. Claire & Ethan (Western / Interfaith Couple)** | Couple in London/Goa planning a minimalist chapel/beach destination celebration. | Clean editorial serif aesthetics, interfaith respectful wording, dietary & shuttle RSVP questions, multi-currency payment. | Overly cluttered wedding website builders feel dated and hard to customize cleanly. |
| **4. Priya (Wedding Designer / Planner)** | Manages multiple client weddings simultaneously. | One dashboard for multiple client invitations, rapid template switching, guest export to Excel, priority video orders. | Re-entering event data from scratch when clients change themes. |
| **5. Studio Operations & Video Producer (Admin)** | Internal Pranaya Studio team managing catalog, orders, payments, and video production. | Upload/update template SVG artwork, track 14-stage video production queue, upload customer previews/finals, audit revenue & refunds. | Disconnected WhatsApp threads, lost customer photos, unverified manual UPI screenshots. |

---

## 4. End-to-End User Journeys (Definition of Done Workflows)

- **Workflow A (Customer Invitation):** Register/Login → Browse Templates → Multi-Facet Filter & Search → Select Template → Guided 12-Step Setup / Live 2-Column Editor → Upload Photos & Pick Music → Desktop/Tablet/Mobile Preview → Save Draft → Purchase (if premium) / Publish → Copy Unique Slug URL & QR Share.
- **Workflow B (Guest Experience):** Open Public Invite URL (`/i/{slug}` or `/i/{slug}?g={guest_token}`) without login → Play/Toggle Music → View Countdown & Couple Story → Browse Multi-Event Schedule → Open Venue Map / Get Directions → Submit Per-Event RSVP + Dietary/Custom Answers → Leave Wedding Wish → View Optional Gift QR.
- **Workflow C (Customer Management):** Login → Dashboard Overview → View Invitations → Switch Template (Content Preserved) → Open Guest Manager (Single Add / CSV Import / Group / Family Contributor Link) → Review RSVP Analytics & Moderate Wishes → Export CSV/Excel.
- **Workflow D (Wedding Video Order):** Browse Video Marketplace → Watch Sample Video in Modal Player → Start 15-Step Video Order Flow → Pick Package → Enter Details & Upload Couple/Individual Photos → Pay via Razorpay or Request Quote → Track 14-Stage Production Status → Preview & Request Revision or Approve → Download Final Video.
- **Workflow E (Admin Operations):** Admin Login → View Revenue & Ops KPIs → Create/Publish Template + Upload Assets → Add Video Sample → Receive Video Order → Assign Team & Advance Production Status → Upload Preview & Final Video → Deliver Notification to Customer → View Audit Logs & CSV Financial Reports.
- **Workflow F (Payment Lifecycle):** Backend computes minor-unit total (with coupons & taxes) → Creates `payment_orders` + Razorpay Order → Customer completes checkout → Backend verifies HMAC signature → Webhook triggers idempotent confirmation → Activates Invitation Plan or Video Order `Payment Confirmed` → Dispatches Email/WhatsApp receipt.

---

## 5. Module Scope Matrix (14 Core Modules)

| # | Module | MVP Scope (Delivered in This Build) | Future Phase Extensions |
|---|---|---|---|
| 1 | **Public Website** | Dynamic CMS-driven Homepage (all 14 required sections), About, Pricing, How It Works, Contact, SEO meta/sitemap/robots. | Wedding planning blog CMS with rich editorial long-form articles. |
| 2 | **Template Marketplace** | 105 distinct templates across Indian Traditional, Religious, Western, and Design Styles; 15 simultaneous filters, debounced search, sorting, wishlist, compare drawer, quick preview. | Community designer marketplace & seasonal limited drops. |
| 3 | **Digital Invitation Builder** | 12-step guided wizard + live 2-column editor (left controls, right live preview), template switching preserving data, font/color/layout/music/gallery/map/gift presets. | Custom CSS override sandbox for enterprise studio partners. |
| 4 | **Invitation Publishing** | Custom slugs, Draft/Published/Unpublished/Expired/Archived states, version history & rollback, QR code generator, PNG/PDF/MP4 export pipeline, Open Graph SSR/meta endpoint. | Custom user-owned CNAME domains (`rahulwedspriya.com`). |
| 5 | **Customer Dashboard** | Overview KPIs, My Invitations, My Videos, My Orders, My Guests, RSVP Analytics, Wishlist, Payments, Notifications, Profile (incl. export & deletion), Support Tickets. | Collaborative real-time multi-cursor editing via WebSockets. |
| 6 | **Guest Management** | Single/bulk/CSV import, guest categories & groups, family contributor permission links, personalized guest URLs, open/RSVP tracking, CSV/Excel exports. | Automated scheduled SMS/WhatsApp reminder blasts 7 days prior. |
| 7 | **Wedding Video Marketplace** | 15 categories, curated sample video catalog, muted autoplay/modal full player, duration/orientation/resolution metadata, starting prices & packages. | AI-assisted photo face-framing preview generator. |
| 8 | **Custom Video Orders** | 15-step ordering wizard, multi-photo private uploads, reference files, language/music/color preferences, 14-stage production tracking, revision & final delivery downloads. | Direct After Effects project templating automation. |
| 9 | **Payment Management** | Razorpay test/live integration, UPI/Cards/NetBanking/Wallets, minor-unit (`paise`) precision, coupons, GST tax config, HMAC verification, webhook idempotency, refunds. | Cashfree secondary routing & multi-currency Stripe adapter. |
| 10 | **Notifications** | SMTP HTML email templates, WhatsApp Business Cloud API integration + manual fallback, in-app notifications, Celery async dispatch, full delivery logs. | Push notifications & SMS DLT integration. |
| 11 | **Admin Dashboard** | Separate `/admin` RBAC portal: KPIs, revenue charts, Customers, Invitations, Templates/Categories/Assets, Videos/Orders/Production, Payments/Refunds/Coupons/Pricing, Reports. | Role delegation approval workflows for multi-branch studios. |
| 12 | **CMS** | Dynamic Homepage sections, Testimonials, FAQs, Promotional Banners, Notification Email/WhatsApp Templates, System Settings. | Visual drag-and-drop landing page block builder. |
| 13 | **Analytics & Reporting** | Real-time guest/RSVP funnel, popular templates/videos, daily/monthly/yearly revenue, order & refund reports with CSV exports. | Cohort retention & funnel attribution heatmaps. |
| 14 | **Customer Support** | Authenticated ticket creation, threaded admin/customer messages, status lifecycle, linked orders/invitations. | Live WhatsApp chat widget synced directly to tickets. |
