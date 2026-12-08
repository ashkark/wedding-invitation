"""API v1 router registry."""

from fastapi import APIRouter

from app.api.v1 import (
    admin,
    auth,
    cms_support,
    guests,
    invitations,
    payments,
    storage,
    templates,
    videos,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(storage.router)
api_router.include_router(templates.router)
api_router.include_router(invitations.router)
api_router.include_router(guests.router)
api_router.include_router(videos.router)
api_router.include_router(payments.router)
api_router.include_router(cms_support.router)
api_router.include_router(admin.router)
