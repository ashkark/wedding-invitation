"""Storage endpoint for public template/media assets and HMAC-signed private file downloads."""

import mimetypes

from fastapi import APIRouter, Query
from fastapi.responses import Response

from app.core.exceptions import ForbiddenError, NotFoundError
from app.integrations.storage import LocalDiskStorageProvider, get_storage_provider

router = APIRouter(prefix="/storage", tags=["Storage"])


def _guess_media_type(key: str) -> str:
    guessed, _ = mimetypes.guess_type(key)
    if key.endswith(".svg"):
        return "image/svg+xml"
    return guessed or "application/octet-stream"


@router.get("/public/{file_path:path}")
def serve_public_object(file_path: str):
    storage = get_storage_provider()
    try:
        data = storage.read_bytes("public", file_path)
    except FileNotFoundError as exc:
        raise NotFoundError("Public asset not found.") from exc
    return Response(content=data, media_type=_guess_media_type(file_path))


@router.get("/signed/{file_path:path}")
def serve_signed_private_object(
    file_path: str,
    expires: int = Query(...),
    sig: str = Query(...),
):
    storage = get_storage_provider()
    if not isinstance(storage, LocalDiskStorageProvider):
        raise ForbiddenError("Direct local signed endpoint inactive for remote storage backend.")
    if not storage.verify_signature(file_path, expires, sig):
        raise ForbiddenError("Signed download URL is invalid or expired.")
    try:
        data = storage.read_bytes("private", file_path)
    except FileNotFoundError as exc:
        raise NotFoundError("Private file not found.") from exc
    return Response(content=data, media_type=_guess_media_type(file_path))
