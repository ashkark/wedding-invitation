# Deployment & Operations Guide
## Pranaya Studio

---

## 1. Local & Containerized Stack Overview

The platform is packaged with production-ready containers in `docker-compose.yml`:

| Service | Purpose | Default Port |
|---|---|---|
| `postgres` | Local PostgreSQL 16 (dev/staging; replace `DATABASE_URL` with Supabase Pooler in prod) | `5432` |
| `redis` | Celery broker, result backend & rate limiter | `6379` |
| `backend` | FastAPI + Uvicorn ASGI API server (runs Alembic migrations on startup entrypoint) | `8000` |
| `celery_worker` | Celery worker with FFmpeg for video transcoding, MP4/PDF generation, email/WhatsApp | — |
| `celery_beat` | Scheduled reminders & expired-invitation maintenance | — |
| `frontend` | Multi-stage Vite React build served by Nginx with `/api` proxy & SPA fallback | `3000` (mapped to container `:80`) |

---

## 2. Supabase Production Configuration

1. Create a Supabase project and obtain the **Transaction Pooler** `DATABASE_URL` (port `6543`) or **Session Pooler** (port `5432`).
2. Create two Storage Buckets in Supabase:
   - `wedding-public-assets` (Public read enabled for template SVGs, sample video thumbnails, CMS banners)
   - `wedding-private-uploads` (Private; accessed exclusively via backend `SUPABASE_SERVICE_ROLE_KEY` signed URLs)
3. Set `STORAGE_PROVIDER=supabase` and supply `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

---

## 3. Running with Docker Compose

```bash
cp .env.example .env
# Populate JWT_SECRET_KEY, DATABASE_URL, RAZORPAY_*, SMTP_*, etc.
docker compose up --build -d
```

Health checks:
- Backend Liveness: `GET http://localhost:8000/health`
- Backend Readiness (DB check): `GET http://localhost:8000/health/ready`
- Frontend: `http://localhost:3000`

---

## 4. Database Migrations & Seed Data

```bash
# Inside backend container or local virtualenv
alembic upgrade head
python -m app.seed.run_seed
```

The seed script is idempotent and populates:
- System RBAC roles & granular permissions + demo Super Admin & Demo Customer (non-prod only / env gated)
- 105 distinct wedding templates across all categories with custom generated SVG design assets
- 15 video categories & curated wedding video catalog with packages
- Pricing plans, sample coupons, curated licensed audio catalog, CMS homepage blocks, testimonials, FAQs, and notification templates.
