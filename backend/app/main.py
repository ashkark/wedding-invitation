"""FastAPI application entrypoint, security middleware, health checks, and SEO endpoints."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import register_exception_handlers
from app.models import Invitation

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.validate_startup()
    yield


app = FastAPI(
    title="Pranaya Studio API",
    version="1.0.0",
    description="Premium Digital Wedding Invitation & Bespoke Wedding Video Platform API",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


register_exception_handlers(app)
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/health", tags=["Health"])
def health_liveness():
    return {"status": "ok", "service": settings.APP_NAME}


@app.get("/health/ready", tags=["Health"])
def health_readiness(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ready", "database": "connected"}


@app.get("/robots.txt", response_class=PlainTextResponse, include_in_schema=False)
def robots_txt():
    return (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin\n"
        "Disallow: /dashboard\n"
        f"Sitemap: {settings.FRONTEND_URL.rstrip('/')}/sitemap.xml\n"
    )


@app.get("/sitemap.xml", include_in_schema=False)
def sitemap_xml(db: Session = Depends(get_db)):
    base = settings.FRONTEND_URL.rstrip("/")
    static_urls = ["", "/templates", "/videos", "/pricing", "/how-it-works", "/about", "/contact"]
    published_slugs = db.scalars(
        select(Invitation.slug).where(
            Invitation.status == "published",
            Invitation.deleted_at.is_(None),
        )
    ).all()
    entries = [f"<url><loc>{base}{path}</loc></url>" for path in static_urls]
    entries.extend(f"<url><loc>{base}/i/{slug}</loc></url>" for slug in published_slugs)
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join(entries)
        + "</urlset>"
    )
    return Response(content=xml, media_type="application/xml")
