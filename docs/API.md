# REST API Specification (`/api/v1`)
## Pranaya Studio Backend

**Base URL:** `/api/v1`  
**OpenAPI / Swagger:** `/docs` and `/redoc`  
**Auth Header:** `Authorization: Bearer <access_token>`

### Standard Response Envelope

```json
{
  "success": true,
  "message": "OK",
  "data": {},
  "meta": {
    "page": 1,
    "page_size": 24,
    "total": 105
  }
}
```

---

## 1. Authentication & Profile (`/auth`, `/users`)

- `POST /api/v1/auth/register` — Register user (`email`, `full_name`, `password`, `phone`, `preferred_language`).
- `POST /api/v1/auth/login` — Email/password login; returns access JWT + refresh token + user/roles/permissions.
- `POST /api/v1/auth/logout` — Revokes refresh token family and active session.
- `POST /api/v1/auth/refresh` — Rotates refresh token and issues new token pair.
- `POST /api/v1/auth/forgot-password` — Queues password reset token email.
- `POST /api/v1/auth/reset-password` — Validates token and updates Argon2 password hash.
- `GET /api/v1/auth/me` — Current authenticated user profile, roles, permissions.
- `PUT /api/v1/auth/me` — Update user profile & language preference.
- `GET /api/v1/auth/me/export` — DPDP data portability export (JSON archive of invitations, guests, orders, payments).
- `DELETE /api/v1/auth/me` — Account soft deletion & active session revocation.

## 2. Template Marketplace (`/templates`)

- `GET /api/v1/templates` — Paginated search & multi-facet filter (`q`, `country`, `state`, `region`, `religion`, `community`, `style`, `color`, `theme`, `tradition_type`, `luxury_tier`, `wedding_type`, `orientation`, `is_premium`, `sort`, `page`, `page_size`).
- `GET /api/v1/templates/categories` — All active categories grouped by `indian_traditional`, `religious`, `western`, `design_style`.
- `GET /api/v1/templates/filters` — Dynamic filter facets & counts for filter sidebar.
- `GET /api/v1/templates/featured` — Featured curated templates.
- `GET /api/v1/templates/popular` — Sorted by popularity score.
- `GET /api/v1/templates/{slug}` — Full template metadata, palettes, assets, pricing, supported sections.
- `GET /api/v1/wishlist` / `POST /api/v1/wishlist/{template_id}` / `DELETE /api/v1/wishlist/{template_id}`.

## 3. Digital Invitations & Public Viewing (`/invitations`, `/public`)

- `POST /api/v1/invitations` — Create draft invitation from selected `template_id`.
- `GET /api/v1/invitations` — List customer's invitations with guest/RSVP counts.
- `GET /api/v1/invitations/{id}` — Full hydrated invitation details (couple, family, events, photos, music, sections, customisations).
- `PUT /api/v1/invitations/{id}` — Update invitation metadata, couple, family, events, music, customisations, sections; creates version snapshot when requested.
- `POST /api/v1/invitations/{id}/switch-template` — Switch template while preserving all couple/family/event/photo/guest/RSVP content.
- `POST /api/v1/invitations/{id}/events` / `PUT /api/v1/invitations/{id}/events/reorder` / `DELETE /api/v1/invitations/{id}/events/{event_id}`.
- `POST /api/v1/invitations/{id}/photos` / `PUT /api/v1/invitations/{id}/photos/reorder` / `DELETE /api/v1/invitations/{id}/photos/{photo_id}`.
- `POST /api/v1/invitations/{id}/gift-qr` — Upload private UPI/bank QR image.
- `POST /api/v1/invitations/{id}/publish` — Validate & publish (enforces plan/payment rules, creates publish history & snapshot).
- `POST /api/v1/invitations/{id}/unpublish` — Take invitation offline cleanly.
- `POST /api/v1/invitations/{id}/duplicate` — Clone draft invitation.
- `GET /api/v1/invitations/{id}/versions` / `POST /api/v1/invitations/{id}/versions/{version_id}/rollback`.
- `GET /api/v1/invitations/{id}/preview` / `GET /api/v1/invitations/{id}/qr` / `POST /api/v1/invitations/{id}/export` (PNG/PDF/MP4 Celery job).
- `DELETE /api/v1/invitations/{id}` — Soft-delete invitation.
- `GET /api/v1/public/invitations/{slug}` — Public guest view (`?g={guest_token}` personalizes greeting & increments open telemetry).

## 4. Guests, RSVP & Wishes (`/guests`, `/public/rsvp`)

- `POST /api/v1/invitations/{id}/guests` — Add guest + generate unique `guest_invitation_links` token.
- `GET /api/v1/invitations/{id}/guests` — Search/filter guests by category, group, status.
- `POST /api/v1/invitations/{id}/guests/import` — CSV/bulk guest import.
- `GET /api/v1/invitations/{id}/guests/export` — Download CSV or Excel-compatible export.
- `PUT /api/v1/guests/{id}` / `DELETE /api/v1/guests/{id}`.
- `POST /api/v1/invitations/{id}/guest-groups` / `GET /api/v1/invitations/{id}/guest-groups`.
- `GET /api/v1/public/contributor/{token}` / `POST /api/v1/public/contributor/{token}/guests` — Family contributor link.
- `GET /api/v1/invitations/{id}/guest-analytics` — Invited, opened, confirmed, declined, pending, expected headcount, per-event breakdown, response rate.
- `GET /api/v1/invitations/{id}/wishes` / `PATCH /api/v1/wishes/{wish_id}` / `DELETE /api/v1/wishes/{wish_id}`.
- `POST /api/v1/public/rsvp/{slug_or_token}` — Public RSVP submission (supports personal token or open guest RSVP).
- `POST /api/v1/public/invitations/{slug}/wishes` — Public wedding wish submission.

## 5. Wedding Videos & Production Orders (`/videos`, `/video-orders`)

- `GET /api/v1/videos` — Filterable catalog of sample wedding videos (`category`, `orientation`, `resolution`, `q`, `sort`).
- `GET /api/v1/videos/categories` — All 15 video categories.
- `GET /api/v1/videos/{slug}` — Video details, preview URL, packages (`video_pricing`).
- `POST /api/v1/video-orders` — Create custom video order (`New Order` / `Payment Pending` / `Quote Requested`).
- `GET /api/v1/video-orders` / `GET /api/v1/video-orders/{id}` — Customer orders with 14-stage history, previews & signed final downloads.
- `POST /api/v1/video-orders/{id}/photos` — Upload private customer photos with consent flag.
- `POST /api/v1/video-orders/{id}/revisions` — Customer submits revision request or approves final preview.

## 6. Payments & Webhooks (`/payments`)

- `GET /api/v1/payments/plans` — Public pricing plans & video packages.
- `POST /api/v1/payments/validate-coupon` — Server-side discount preview.
- `POST /api/v1/payments/create-order` — Backend calculates minor-unit subtotal, coupon discount, GST, creates `payment_orders` + Razorpay order.
- `POST /api/v1/payments/verify` — Verifies Razorpay HMAC-SHA256 signature, records transaction, activates invitation or marks video order `Payment Confirmed`.
- `POST /api/v1/payments/webhooks/razorpay` — Verifies `X-Razorpay-Signature`, enforces `event_id` idempotency in `payment_webhooks`, updates payment/refund state.
- `GET /api/v1/payments/history` — Customer's transaction & invoice history.

## 7. Notifications & Customer Support (`/notifications`, `/support`, `/cms`)

- `GET /api/v1/notifications` / `PATCH /api/v1/notifications/{id}/read` / `POST /api/v1/notifications/read-all`.
- `POST /api/v1/support/tickets` / `GET /api/v1/support/tickets` / `POST /api/v1/support/tickets/{id}/messages`.
- `GET /api/v1/cms/homepage` / `GET /api/v1/cms/pricing` / `GET /api/v1/cms/banners` — Dynamic public content.

## 8. Admin Studio APIs (`/admin/*`)

Protected by JWT + role permission dependencies (`require_permission`):
- `GET /api/v1/admin/dashboard` — Live KPIs, monthly revenue series, popular templates/categories, recent activity.
- `GET/POST/PUT/DELETE /api/v1/admin/templates` & `/api/v1/admin/templates/{id}/assets` & `/api/v1/admin/template-categories`.
- `GET/POST/PUT/DELETE /api/v1/admin/videos` & `/api/v1/admin/video-categories`.
- `GET /api/v1/admin/video-orders` / `PATCH /api/v1/admin/video-orders/{id}/status` / `POST /api/v1/admin/video-orders/{id}/deliveries` / `POST /api/v1/admin/video-orders/{id}/notes` / `GET /api/v1/admin/video-orders/{id}/assets`.
- `GET /api/v1/admin/customers` / `GET /api/v1/admin/customers/{id}` / `PATCH /api/v1/admin/customers/{id}/status`.
- `GET /api/v1/admin/invitations` / `PATCH /api/v1/admin/invitations/{id}/status`.
- `GET /api/v1/admin/payments` / `POST /api/v1/admin/payments/{id}/refund` / `CRUD /api/v1/admin/coupons` / `CRUD /api/v1/admin/pricing-plans`.
- `GET /api/v1/admin/reports/revenue` (JSON & `?format=csv`).
- `CRUD /api/v1/admin/cms/content`, `banners`, `notification-templates`, `settings`.
- `GET/PATCH/POST /api/v1/admin/support/tickets`.
- `GET /api/v1/admin/users`, `/api/v1/admin/roles`, `/api/v1/admin/audit-logs`.
