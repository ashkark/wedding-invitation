"""Cryptographic primitives, JWT utilities, upload validation, and sanitization."""

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import re
import secrets
import uuid
from typing import Any

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
import jwt

from app.core.config import get_settings

_password_hasher = PasswordHasher(time_cost=2, memory_cost=65536, parallelism=2)

ALLOWED_UPLOAD_MIME_PREFIXES = {
    "image/jpeg": [b"\xff\xd8\xff"],
    "image/png": [b"\x89PNG\r\n\x1a\n"],
    "image/webp": [b"RIFF"],
    "image/svg+xml": [b"<svg", b"<?xml"],
    "audio/mpeg": [b"ID3", b"\xff\xfb", b"\xff\xf3", b"\xff\xf2"],
    "audio/wav": [b"RIFF"],
    "video/mp4": [b"\x00\x00\x00"],
    "text/csv": [],
}

DANGEROUS_SVG_PATTERN = re.compile(
    r"(<script\b|javascript:|on\w+\s*=|<foreignObject\b)", re.IGNORECASE
)


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def generate_secure_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def create_access_token(
    subject: str,
    roles: list[str],
    permissions: list[str],
    expires_delta: timedelta | None = None,
) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire = now + (
        expires_delta or timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload: dict[str, Any] = {
        "sub": subject,
        "roles": roles,
        "permissions": permissions,
        "jti": str(uuid.uuid4()),
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    return jwt.decode(
        token,
        settings.JWT_SECRET_KEY,
        algorithms=[settings.JWT_ALGORITHM],
    )


def verify_hmac_sha256(payload: bytes | str, secret: str, expected_signature: str) -> bool:
    data = payload.encode("utf-8") if isinstance(payload, str) else payload
    computed = hmac.new(secret.encode("utf-8"), data, hashlib.sha256).hexdigest()
    return hmac.compare_digest(computed, expected_signature)


def validate_upload_content(content: bytes, content_type: str, max_bytes: int) -> None:
    """Validate upload size, MIME allowlist, magic bytes, and SVG script safety."""
    if not content:
        raise ValueError("Uploaded file is empty.")
    if len(content) > max_bytes:
        raise ValueError(f"File exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.")

    mime = content_type.split(";")[0].strip().lower()
    if mime not in ALLOWED_UPLOAD_MIME_PREFIXES:
        raise ValueError(f"Unsupported upload MIME type: {mime}")

    signatures = ALLOWED_UPLOAD_MIME_PREFIXES[mime]
    if signatures:
        head = content[:64].lstrip()
        if mime == "video/mp4":
            if b"ftyp" not in content[:32]:
                raise ValueError("Invalid MP4 file signature.")
        elif mime == "image/svg+xml":
            text = content.decode("utf-8", errors="ignore")
            if "<svg" not in text.lower():
                raise ValueError("Invalid SVG markup.")
            if DANGEROUS_SVG_PATTERN.search(text):
                raise ValueError("Unsafe executable content detected inside SVG.")
        elif not any(head.startswith(sig) for sig in signatures):
            raise ValueError(f"File contents do not match declared MIME type {mime}.")
