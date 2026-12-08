# Testing & Quality Assurance Strategy
## Pranaya Studio

---

## 1. Automated Test Suites

### Backend (`pytest` + `httpx` TestClient / AsyncClient)
- **Authentication & RBAC:** Registration, Argon2 verification, refresh token rotation, reuse revocation, role permission denial (`403`) vs grant (`200`).
- **Template Marketplace:** 105+ templates seeded, multi-facet filtering (`state`, `religion`, `style`, `color`, `is_premium`), debounced search, wishlist toggle, admin CRUD & asset upload.
- **Invitation Builder & Publishing:** Draft creation, couple/family/events/customisations updates, **template switching preserves all content**, version snapshot & rollback, publish/unpublish lifecycle, public slug view without auth.
- **Guest Management & RSVP:** Guest CRUD, CSV bulk import, personalized token tracking (`opened_count`), public RSVP submission (attending/maybe/not attending + dietary + custom answers), guest wishes moderation, analytics aggregation, CSV export.
- **Wedding Video Marketplace & Workflow:** Catalog & categories, 15-step order submission, photo upload with consent validation, 14-stage admin state transitions, preview/final delivery recording.
- **Payments & Webhooks:** Order total minor-unit calculation with coupons & GST, mocked Razorpay order creation, HMAC-SHA256 payment verification, Razorpay webhook signature verification & duplicate `event_id` idempotency.
- **Admin CMS, Reports & Audit Logs:** Revenue CSV reports, CMS content updates, immutable audit log insertion.

### Frontend (`Vitest` + `React Testing Library`)
- Component unit & integration tests covering:
  - Registration & Login validation forms
  - Template discovery search & multi-filter interaction
  - Invitation builder live preview updates & template switching
  - Guest management table & public RSVP form submission
  - Video ordering flow & sample modal player
  - Razorpay checkout flow (mocked gateway callback)
  - Admin template & video production workflow components

### End-to-End (`Playwright` / Full API + UI Integration)
- Verifies Workflows A through F across real running services.

---

## 2. Running Tests

```bash
# Backend tests
cd backend
pytest -v

# Frontend unit & component tests
cd frontend
npm test

# Frontend production typecheck & build
npm run build
```
