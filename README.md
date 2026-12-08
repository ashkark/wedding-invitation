# Pranaya Studio — Premium Digital Wedding Invitation & Wedding Video Platform

A luxury, production-ready wedding technology platform combining a **105-template cultural invitation marketplace**, a **guided two-column live invitation builder**, **guest & RSVP management**, and a **bespoke artist-crafted wedding video production marketplace** with Razorpay payments and full RBAC administration.

Designed initially for Kerala & South India while seamlessly supporting Pan-Indian, religious, interfaith, and international destination weddings.

---

## Key Capabilities

- **105 Distinct Wedding Templates (`KRL`, `TML`, `TEL`, `KAR`, `NRT`, `REL`, `WST`, `BSL`):** Each template features its own color palette, font pairing, culturally respectful SVG motif & border artwork, desktop & mobile preview, and configurable section renderer.
- **Advanced Marketplace Discovery:** Debounced search, suggestions, **15 simultaneous filters** (Country, State, Region, Religion, Community, Style, Colour, Motif, Tradition/Modern, Luxury/Budget, Wedding Type, Orientation, Free/Premium, Newly Added, Most Popular), 7 sorting modes, wishlist, recently viewed, and comparison drawer.
- **12-Step Guided Invitation Builder & Live Editor:** Real-time two-column editor (controls left, responsive Mobile/Tablet/Desktop/Fullscreen preview right), template switching without data loss, unlimited reorderable events with per-event Google Maps & RSVP, photo gallery (Grid/Masonry/Carousel/Slideshow + Lightbox), curated background music, Gift UPI/QR box, and version history with one-click rollback.
- **Publishing, SEO & Exports:** Custom slugs, `/i/{slug}` guest pages without login, personalized guest links (`?g={token}`), QR code download, printable PDF keepsakes, MP4 export task queue (Celery + FFmpeg), `sitemap.xml`, and `robots.txt`.
- **Guest Management & Analytics:** Single/bulk/CSV guest import, family contributor permission links, personalized link open/RSVP telemetry, wish moderation, and CSV + Excel (`.xlsx`) exports.
- **Wedding Video Marketplace & 14-Stage Production Workflow:** 15 categories, sample modal player, 15-step ordering wizard with private photo uploads, 14-stage studio status board (`new_order` → `payment_confirmed` → `in_production` → `customer_preview_ready` → `revision_requested` → `delivered`), revision tracking, and secure signed final downloads.
- **Razorpay Payments & Webhooks:** Server-side minor-unit (`paise`) calculation, coupons, GST tax, HMAC-SHA256 payment verification, and idempotent webhook processing.
- **Security & RBAC:** Argon2id passwords, JWT + refresh token rotation with reuse detection, separated public/private storage buckets with signed URLs, audit logging, and DPDP data export/account deletion.

---

## Documentation Index

- [Reference Analysis & Feature Comparison](docs/REFERENCE_COMPARISON.md)
- [Product Requirements Document (PRD)](docs/PRD.md)
- [System Architecture & Roadmap](docs/ARCHITECTURE.md)
- [PostgreSQL Database Schema](docs/DATABASE.md)
- [Entity Relationship Diagrams](docs/ER_DIAGRAM.md)
- [REST API Specification (`/api/v1`)](docs/API.md)
- [Security & Privacy Architecture](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Testing & QA Strategy](docs/TESTING.md)
- [Project Status Tracker](PROJECT_STATUS.md)

---

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker compose up --build -d
```

- Frontend App: `http://localhost:3000`
- Backend API & OpenAPI Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health/ready`

---

## Local Development & Testing

### Backend (FastAPI + SQLAlchemy + Alembic + Pytest)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python -m app.seed.run_seed
uvicorn app.main:app --reload
```

Run backend tests:
```bash
cd backend
python -m pytest -v
```

### Frontend (React + TypeScript + Vite + Tailwind + Vitest)

```bash
cd frontend
npm install
npm run dev
```

Run frontend unit/component tests & production build:
```bash
cd frontend
npm test
npm run build
```
