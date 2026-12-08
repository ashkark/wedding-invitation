# Security, Privacy & Compliance Architecture
## Pranaya Studio

---

## 1. Authentication & Token Lifecycle

- **Password Hashing:** `Argon2id` via `argon2-cffi` (with constant-time verification). Passwords must be at least 8 characters and are never logged or returned.
- **Access Tokens:** Short-lived JWT (`HS256`, default 30 minutes) carrying `sub` (user UUID), `jti`, `roles`, and `exp`.
- **Refresh Token Rotation & Theft Detection:** Refresh tokens (`14d`) are stored strictly as SHA-256 hashes in `refresh_tokens` grouped by `family_id`. Presenting an already-rotated/revoked refresh token immediately revokes the entire `family_id` and terminates the session.
- **Role-Based Access Control (RBAC):** All `/api/v1/admin/*` endpoints require both authenticated identity (`is_active=True`, `is_suspended=False`) and explicit permission resolution (`require_permission("...")`).

---

## 2. Input, Injection & Browser Security

- **SQL Injection Prevention:** Strict SQLAlchemy 2.x parameterized queries; zero string-interpolated SQL.
- **XSS & Sanitization:** Pydantic schemas validate lengths/formats; uploaded SVGs are scanned and rejected if `<script`, `javascript:`, or inline event attributes (`onload=`, `onerror=`) appear. React escapes interpolated text by default.
- **Security Headers Middleware:** Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (except configurable preview framing if needed), `Referrer-Policy: strict-origin-when-cross-origin`, and strict CORS origins from `CORS_ORIGINS`.
- **Rate Limiting:** Redis-backed (with in-memory sliding-window fallback in tests/dev) rate limiting on `/auth/login`, `/auth/register`, `/auth/forgot-password`, and public `/public/rsvp/*` endpoints.

---

## 3. Storage & File Upload Security

- **Public vs. Private Bucket Isolation:**
  - Public bucket (`SUPABASE_STORAGE_BUCKET`): Template artwork, sample video previews, CMS banners, curated audio.
  - Private bucket (`SUPABASE_PRIVATE_BUCKET`): Customer photos, Gift UPI QR codes, video order raw uploads, preview/final video masters.
- **Signed URLs:** Private assets are never exposed via permanent public URLs. Authenticated owners and authorized admins/producers request short-lived signed download URLs (`SIGNED_URL_EXPIRY_SECONDS=900`).
- **Upload Validation:** Enforces MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/svg+xml`, `audio/mpeg`, `video/mp4`, `text/csv`) plus magic-byte verification and `MAX_UPLOAD_SIZE_MB` limit.

---

## 4. Payment & Webhook Integrity

- Server calculates exact `subtotal_minor`, `discount_minor`, `tax_minor`, and `total_minor`—client totals are ignored.
- Razorpay callback verification validates HMAC-SHA256(`razorpay_order_id + "|" + razorpay_payment_id`, `RAZORPAY_KEY_SECRET`).
- Razorpay webhook verifies `X-Razorpay-Signature` against `RAZORPAY_WEBHOOK_SECRET` over raw request bytes and enforces `event_id` uniqueness in `payment_webhooks`.

---

## 5. Data Privacy & Indian DPDP Alignment

- Explicit upload consent checkbox (`consent_confirmed=true`, `privacy_consent_at`) recorded before processing couple/family photographs.
- Self-service data export (`GET /api/v1/auth/me/export`) and account deletion (`DELETE /api/v1/auth/me`) available in Customer Profile.
- Every administrative action modifying templates, customer status, video orders, payments, refunds, or RBAC creates an immutable entry in `audit_logs`.
