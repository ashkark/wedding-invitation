# System Architecture & Implementation Roadmap
## Pranaya Studio Platform

---

## 1. High-Level Architecture

Pranaya Studio follows a strictly decoupled client-server architecture where **all business rules, pricing calculations, authorization checks, payment verification, and storage signing execute inside the FastAPI backend**. The frontend never accesses Supabase PostgreSQL or privileged storage keys directly.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Client Surfaces                               │
│  Public Showcase & SEO Pages │ Customer Studio │ Public Invites (/i/..) │
│  Admin Operations Studio (/admin)  — React + TypeScript + Vite + TW    │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS / REST JSON (/api/v1/*)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        FastAPI Application Tier                         │
│  Auth & RBAC Middleware │ Rate Limiter │ Pydantic Validation │ OpenAPI  │
│  ┌──────────────┬───────────────┬──────────────┬─────────────────────┐  │
│  │ Marketplace  │ Invitation    │ Video Studio │ Payments & Webhooks │  │
│  │ & Search     │ & Guests/RSVP │ & Production │ (Razorpay Adapter)  │  │
│  └──────┬───────┴───────┬───────┴──────┬───────┴──────────┬──────────┘  │
└─────────┼───────────────┼──────────────┼──────────────────┼─────────────┘
          │               │              │                  │
          ▼               ▼              ▼                  ▼
┌───────────────────┐ ┌───────────┐ ┌─────────────┐ ┌──────────────────┐
│ PostgreSQL        │ │ Redis     │ │ Storage     │ │ External APIs    │
│ (Supabase Pooler  │ │ (Broker,  │ │ Abstraction │ │ - Razorpay       │
│  & SQLAlchemy 2)  │ │  Cache,   │ │ (Supabase   │ │ - SMTP / Email   │
│                   │ │  Limits)  │ │  S3 / Local)│ │ - WhatsApp Cloud │
└───────────────────┘ └─────┬─────┘ └─────────────┘ └──────────────────┘
                            │
                            ▼
                 ┌─────────────────────┐
                 │ Celery Worker Tier  │
                 │ - Image WebP/Resize │
                 │ - PDF/PNG Invite    │
                 │ - FFmpeg Video Gen  │
                 │ - Email & WhatsApp  │
                 │ - Scheduled Digest  │
                 └─────────────────────┘
```

---

## 2. Backend Layered Architecture (`backend/app/`)

1. **`api/v1/` (Routers):** Thin HTTP transport layer handling request parsing, OpenAPI annotations, dependency injection (`get_db`, `get_current_user`, `require_permission(...)`), and standardized `APIResponse` envelopes.
2. **`services/` (Domain Logic):** Pure business workflows (invitation publishing, template switching without data loss, RSVP tallying, minor-unit order pricing + coupon validation, Razorpay signature verification, 14-stage video production state machine, audit logging).
3. **`repositories/` (Data Access):** SQLAlchemy 2.x queries, eager loading (`selectinload`/`joinedload`), pagination, and soft-delete filters (`deleted_at IS NULL`).
4. **`models/` (ORM):** Normalized SQLAlchemy 2.x declarative models with UUID primary keys, strict foreign key cascades, and explicit indexes.
5. **`integrations/` (Adapters):**
   - `storage/`: `StorageProvider` interface with `SupabaseStorageProvider`, `S3CompatibleStorageProvider`, and `LocalDiskStorageProvider`.
   - `payments/`: `PaymentGateway` interface with `RazorpayGateway` (Cashfree extensible).
   - `notifications/`: `EmailProvider` (SMTP) and `WhatsAppProvider` (Meta Cloud API + manual `wa.me` link builder).
6. **`workers/` (Celery Tasks):** Asynchronous background workers with exponential retry for image optimization, PDF/PNG/MP4 generation (FFmpeg), email/WhatsApp delivery, and scheduled event reminders.

---

## 3. Frontend Feature-Based Architecture (`frontend/src/`)

- **`app/`**: Router configuration, Auth/RBAC route guards, TanStack Query client, i18n provider (`en`, `ml`, `ta`, `te`, `kn`, `hi`, plus RTL config for `ar`, `ur`).
- **`components/`**: Luxury design system primitives (`Button`, `Card`, `Modal`, `Drawer`, `Input`, `Select`, `Tabs`, `Table`, `Toast`, `Skeleton`, `EmptyState`, `ConfirmDialog`) following Deep Forest Green `#173F35`, Warm Ivory `#F8F5EF`, Champagne Gold `#C6A66B`.
- **`features/`**:
  - `auth`: Registration, login, token refresh interceptor, password reset.
  - `templates`: Multi-facet search/filter catalog, wishlist, template comparison, live preview modal, configurable SVG/palette template renderer (`ConfigurableInvitationRenderer`).
  - `invitations`: 12-step guided creation wizard, 2-column live editor, gallery/music/countdown/maps/gift QR/version history, public `/i/:slug` guest view.
  - `guests`: Guest table, CSV bulk importer, household groups, family contributor links, personalized invite link generator, RSVP & wishes moderation, CSV/XLSX export.
  - `videos`: Video marketplace, sample modal player, 15-step custom order wizard, customer order progress tracker & secure final download.
  - `payments`: Razorpay checkout modal integration, coupon validation, transaction history & invoices.
  - `dashboard`: Customer overview KPIs, notifications, profile/DPDP export/delete, support tickets.
  - `admin`: Dedicated `/admin` shell with KPIs, revenue charts, template/asset CMS, video production board, payments/refunds, coupons/pricing, website CMS, RBAC management, audit logs.

---

## 4. Role-Based Access Control (RBAC) Matrix

| Role | Scope & Permissions |
|---|---|
| `customer` | Own invitations, drafts, guests, RSVP moderation, video orders, payments, wishlist, profile, support tickets. |
| `family_contributor` | Scoped token access to add/edit guests on a specific invited couple's invitation (no billing/publishing access). |
| `video_producer` | View assigned video orders, download customer photo assets via signed URL, update production status (`In Production` → `Customer Preview Ready` → `Delivered`), upload preview/final videos, add internal notes. |
| `template_designer` | Create/edit templates, categories, palettes, and upload SVG/preview assets. |
| `support_agent` | View customer profiles (read-only), manage support tickets, trigger password resets / resend notifications. |
| `finance_admin` | View payments, webhooks, issue refunds, manage coupons & pricing plans, export financial CSV reports. |
| `super_admin` | Full unrestricted access (`*`), including RBAC role assignments, CMS settings, and immutable audit log review. |

Every `/api/v1/admin/*` endpoint enforces explicit permission checks (`templates:write`, `videos:produce`, `payments:refund`, `cms:write`, `rbac:manage`, `audit:read`, etc.) and writes an `audit_logs` + `admin_activity_logs` record on mutations.

---

## 5. Storage Strategy (Public vs. Private Separation)

| Bucket | Access Policy | Contents |
|---|---|---|
| `wedding-public-assets` | Public CDN / Signed Public Read | Template SVG borders/backgrounds/illustrations, template desktop/mobile previews, curated licensed audio previews, video marketplace sample thumbnails & previews, public CMS banners, published invitation rendered assets. |
| `wedding-private-uploads` | Strictly Private (Signed URL Only, 15 min TTL) | Customer raw high-res couple & family photos, guest CSV imports, Gift UPI QR images, video order source photos & reference clips, watermarked preview videos, final master videos (with configurable expiry). |

All file uploads validate MIME magic bytes, strip dangerous SVG script tags when applicable, enforce `MAX_UPLOAD_SIZE_MB`, and sanitize filenames to UUID storage keys.

---

## 6. Database Pooling & Supabase Strategy

- FastAPI uses SQLAlchemy 2.x with `psycopg` (v3) connection pooling tuned for Supabase (`pool_pre_ping=True`, configurable `DB_POOL_SIZE` and `DB_MAX_OVERFLOW`).
- When connecting via Supabase Transaction Pooler (port `6543` / PgBouncer), prepared statements are safely disabled (`prepare_threshold=None` in psycopg connect args when detected or configured).

---

## 7. Phased Implementation Roadmap

1. **Phase 1–2 (Completed first):** Reference study, PRD, Architecture, Database Schema, ER Diagram, API Spec, Security, Deployment, Testing Plan.
2. **Phase 3–4 (Backend Foundation):** FastAPI skeleton, config validation, SQLAlchemy models, Alembic initial migration, JWT + Argon2 + refresh rotation, RBAC, storage & rate limiting.
3. **Phase 5 (Template Marketplace):** 105 seeded distinct templates + custom SVG artwork asset generator, 15-filter search endpoint, wishlist, admin asset endpoints.
4. **Phase 6–7 (Invitations & Guests):** Guided builder APIs, version snapshots/rollback, public `/public/invitations/{slug}`, guest CRUD, CSV import/export, personalized tokens, RSVP & wishes.
5. **Phase 8–11 (Videos, Payments, Notifications, Admin):** Video marketplace + 14-stage workflow, Razorpay + HMAC webhooks + coupons + refunds, Email/WhatsApp + Celery workers, Admin CMS & financial reports.
6. **Phase 3 & Frontend Build:** Luxury design system (`#173F35` / `#F8F5EF` / `#C6A66B`), configurable renderer, public pages, 12-step wizard & 2-column live editor, dashboards, video order flow, admin console, i18n.
7. **Phase 12 (QA & Deployment):** Full `pytest` suite, Vitest + React Testing Library suite, Playwright E2E workflow tests, Dockerfiles & Docker Compose verification, final documentation sync.
