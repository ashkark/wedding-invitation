# Project Status — Pranaya Studio

**Last Updated:** 2026-12-09  
**Current Status:** Upgraded & Verified Live in Docker Compose (183 Templates + Guest-First Studio + Free Auth Providers + 3-Day/20-Guest Trial)

---

## Phase Checklist

- [x] **Phase 1: Product Planning** — Reference analysis (`chungdoi.com` live browser walkthrough across editor, preview, dashboard, trial, and templates), PRD, Personas, User Journeys, Assumptions, Feature Matrix (`docs/REFERENCE_COMPARISON.md`, `docs/PRD.md`).
- [x] **Phase 2: Architecture** — System Architecture, RBAC Matrix, Storage & Pooling Strategy, Normalized DB Schema (`docs/DATABASE.md`), Mermaid ER Diagrams (`docs/ER_DIAGRAM.md`), Versioned API Spec (`docs/API.md`), Security, Deployment, Testing docs.
- [x] **Phase 3: Design System & UI** — Luxury studio identity (`#173F35`, `#F8F5EF`, `#C6A66B`), typography, reusable component system, responsive layout, homepage, marketing pages.
- [x] **Phase 4: Backend Foundation & Free Auth** — FastAPI app, SQLAlchemy 2.x models, Alembic migrations (`03d2485e00f8` + `0953297e05d5_social_otp_trial_coedit.py`), Argon2id + JWT + refresh rotation, Google OAuth, Facebook OAuth, Email 6-digit OTP, Mobile Number + Password, Mobile OTP, RBAC, storage abstraction.
- [x] **Phase 5: Template Marketplace** — 48 categories, **183 distinct curated templates** (105 regional/Indian/religious + 78 ChungDoi-inspired international & floral/royal/minimalist/botanical/Arabic/Chinese collections with bespoke SVG artwork assets), 15 simultaneous filters + 12 collection quick-pills, 7 sort modes, search suggestions, wishlist, compare, recently viewed.
- [x] **Phase 6: Guest-First Invitation Builder & Publishing** — Immediate `/edit/:id?template=...` & `/dashboard` without mandatory login (`localStorage` auto-save + `"Log in to protect your invitation"` sync prompt + `POST /invitations/import-local-draft`), 4-step Onboarding Tour, all 15 editor panels (Opening Words, Hero Photo, Couple + Birth Order + Parents, Ceremony/Reception + Welcome/Party Times + Countdown + Calendar Grid, Venue Map Embed, Photo Gallery Grid/Collage/Coverflow, Dress Code Hex Swatches, Wedding Day Schedule Timeline, 15 Global + UPI Gift Methods + Save QR, RSVP Button/Inline, AI Wish Suggestions, 58-Track Music Picker + Trimmer, 22 Card Languages), Co-Editing Members (`co_edit_token`), 3-Day / 20-Guest Free Trial (`start-trial` + view limit enforcement), QR/PDF/MP4 export, public `/i/{slug}` & SEO sitemap/robots.
- [x] **Phase 7: Guest Management & RSVP** — Guest CRUD, CSV import, personalized guest tokens (`?g=`), family contributor links, public RSVP & wishes, wish moderation, analytics & CSV/XLSX exports.
- [x] **Phase 8: Wedding Video Marketplace** — 15 categories, 16 curated video templates, muted modal sample player, 15-step ordering wizard, private photo upload with consent, 14-stage admin production queue, revision requests & final signed delivery.
- [x] **Phase 9: Payments** — Razorpay order creation, server-side minor-unit pricing, coupons (`PRANAYA10`, `KERALA500`), GST calculation, HMAC-SHA256 verification, idempotent webhook handler, refunds.
- [x] **Phase 10: Notifications** — Email (SMTP) & Meta WhatsApp Cloud API adapters + `wa.me` fallback, notification templates, delivery logs, Celery tasks & beat schedules.
- [x] **Phase 11: Admin Studio** — RBAC-protected `/admin` console: KPIs, monthly revenue trend, template & video order management, customer suspension, coupons, support replies, CSV revenue reports, immutable audit logs.
- [x] **Phase 12: Testing & Containerization** — Backend `pytest` suite (`8/8`), Frontend `Vitest` + RTL suite (`7/7`), `tsc -b && vite build`, and live 6-container `docker compose up --build -d` verified healthy.

---

## Tests & Live Stack Verified (After Final Edits)
- `backend/.venv/Scripts/python.exe -m pytest -v` — **8/8 tests passed** covering auth/refresh rotation, Email 6-digit OTP, Mobile + Password/OTP, signed private storage, local-draft import, 3-day/20-guest trial enforcement, co-editing members, 58-track music library, AI wish suggestions, **183-template seed & filtering**, and end-to-end Workflows A–F.
- `frontend`: `npx vitest run` — **7/7 tests passed** covering homepage, registration validation, template marketplace, video marketplace, configurable preview RSVP/map, guest no-login local drafting, and dashboard protection banner + `ContextualAuthModal`.
- `frontend`: `npm run build` (`tsc -b && vite build`) — Passed with zero errors.
- `docker compose down -v; docker compose up --build -d` — All 6 containers (`postgres`, `redis`, `backend`, `celery_worker`, `celery_beat`, `frontend`) running and `(healthy)`.
- Live endpoints verified against `http://localhost:3001`: `/health/ready` (`database: connected`), `/api/v1/templates` (`total: 183`), `/api/v1/invitations/music-library` (`58` tracks), `/api/v1/auth/providers`.

## Environment Configuration Notes
- To enable **Google Sign-In** button and **Facebook Login** button in UI without code changes, add `GOOGLE_OAUTH_CLIENT_ID`, `FACEBOOK_APP_ID`, and `FACEBOOK_APP_SECRET` in `.env` and rebuild/restart backend.
- **Email 6-digit OTP**, **Mobile Number + Password**, and **Email + Password** work free out-of-the-box (`dev_otp` shown directly in development mode when SMTP is unconfigured). Live carrier SMS OTP is disabled by default so there are zero SMS gateway fees unless you explicitly wire an SMS/WhatsApp BSP.
