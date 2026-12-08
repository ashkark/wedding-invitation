"""Abstract storage service supporting Supabase Storage, S3-compatible providers, and Local disk."""

from abc import ABC, abstractmethod
import hashlib
import hmac
from pathlib import Path
import time
import urllib.parse
import uuid

import httpx

from app.core.config import get_settings


class StorageProvider(ABC):
    @abstractmethod
    def upload_bytes(
        self,
        *,
        bucket_kind: str,  # "public" | "private"
        key: str,
        data: bytes,
        content_type: str,
    ) -> str:
        """Persist bytes and return storage key."""

    @abstractmethod
    def get_public_url(self, key: str) -> str:
        """Return CDN/public URL for items stored in the public bucket."""

    @abstractmethod
    def create_signed_download_url(self, key: str, expires_in: int | None = None) -> str:
        """Return short-lived signed URL for private uploads."""

    @abstractmethod
    def read_bytes(self, bucket_kind: str, key: str) -> bytes:
        """Read raw bytes from storage."""

    @abstractmethod
    def delete_object(self, bucket_kind: str, key: str) -> None:
        """Remove object from storage."""


class LocalDiskStorageProvider(StorageProvider):
    """Local filesystem storage with HMAC-signed private download URLs for dev/testing."""

    def __init__(self, base_dir: str, backend_url: str, signing_secret: str, default_ttl: int):
        self.base_dir = Path(base_dir)
        self.public_dir = self.base_dir / "public"
        self.private_dir = self.base_dir / "private"
        self.public_dir.mkdir(parents=True, exist_ok=True)
        self.private_dir.mkdir(parents=True, exist_ok=True)
        self.backend_url = backend_url.rstrip("/")
        self.signing_secret = signing_secret
        self.default_ttl = default_ttl

    def _safe_path(self, bucket_kind: str, key: str) -> Path:
        root = self.public_dir if bucket_kind == "public" else self.private_dir
        clean_key = key.lstrip("/").replace("..", "")
        target = (root / clean_key).resolve()
        if not str(target).startswith(str(root.resolve())):
            raise ValueError("Invalid storage key path traversal attempt.")
        return target

    def upload_bytes(
        self, *, bucket_kind: str, key: str, data: bytes, content_type: str
    ) -> str:
        target = self._safe_path(bucket_kind, key)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return key.lstrip("/")

    def get_public_url(self, key: str) -> str:
        clean = key.lstrip("/")
        return f"{self.backend_url}/api/v1/storage/public/{urllib.parse.quote(clean)}"

    def sign_key(self, key: str, expires_at: int) -> str:
        msg = f"{key.lstrip('/')}:{expires_at}".encode("utf-8")
        return hmac.new(self.signing_secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()

    def verify_signature(self, key: str, expires_at: int, signature: str) -> bool:
        if int(time.time()) > expires_at:
            return False
        expected = self.sign_key(key, expires_at)
        return hmac.compare_digest(expected, signature)

    def create_signed_download_url(self, key: str, expires_in: int | None = None) -> str:
        ttl = expires_in or self.default_ttl
        expires_at = int(time.time()) + ttl
        clean = key.lstrip("/")
        sig = self.sign_key(clean, expires_at)
        return (
            f"{self.backend_url}/api/v1/storage/signed/{urllib.parse.quote(clean)}"
            f"?expires={expires_at}&sig={sig}"
        )

    def read_bytes(self, bucket_kind: str, key: str) -> bytes:
        target = self._safe_path(bucket_kind, key)
        if not target.exists():
            raise FileNotFoundError(f"Storage object not found: {key}")
        return target.read_bytes()

    def delete_object(self, bucket_kind: str, key: str) -> None:
        target = self._safe_path(bucket_kind, key)
        if target.exists():
            target.unlink()


class SupabaseStorageProvider(StorageProvider):
    """Supabase Storage REST adapter separating public and private buckets."""

    def __init__(
        self,
        supabase_url: str,
        service_role_key: str,
        public_bucket: str,
        private_bucket: str,
        default_ttl: int,
    ):
        self.base_url = supabase_url.rstrip("/")
        self.service_role_key = service_role_key
        self.public_bucket = public_bucket
        self.private_bucket = private_bucket
        self.default_ttl = default_ttl

    def _bucket(self, bucket_kind: str) -> str:
        return self.public_bucket if bucket_kind == "public" else self.private_bucket

    def _headers(self, content_type: str | None = None) -> dict[str, str]:
        headers = {
            "Authorization": f"Bearer {self.service_role_key}",
            "apikey": self.service_role_key,
        }
        if content_type:
            headers["Content-Type"] = content_type
        return headers

    def upload_bytes(
        self, *, bucket_kind: str, key: str, data: bytes, content_type: str
    ) -> str:
        bucket = self._bucket(bucket_kind)
        clean = key.lstrip("/")
        url = f"{self.base_url}/storage/v1/object/{bucket}/{clean}"
        headers = self._headers(content_type)
        headers["x-upsert"] = "true"
        with httpx.Client(timeout=30.0) as client:
            resp = client.post(url, content=data, headers=headers)
            resp.raise_for_status()
        return clean

    def get_public_url(self, key: str) -> str:
        clean = key.lstrip("/")
        return f"{self.base_url}/storage/v1/object/public/{self.public_bucket}/{clean}"

    def create_signed_download_url(self, key: str, expires_in: int | None = None) -> str:
        ttl = expires_in or self.default_ttl
        clean = key.lstrip("/")
        url = f"{self.base_url}/storage/v1/object/sign/{self.private_bucket}/{clean}"
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(url, json={"expiresIn": ttl}, headers=self._headers("application/json"))
            resp.raise_for_status()
            signed_path = resp.json().get("signedURL", "")
        if signed_path.startswith("http"):
            return signed_path
        return f"{self.base_url}/storage/v1{signed_path}"

    def read_bytes(self, bucket_kind: str, key: str) -> bytes:
        bucket = self._bucket(bucket_kind)
        clean = key.lstrip("/")
        url = f"{self.base_url}/storage/v1/object/authenticated/{bucket}/{clean}"
        with httpx.Client(timeout=30.0) as client:
            resp = client.get(url, headers=self._headers())
            resp.raise_for_status()
            return resp.content

    def delete_object(self, bucket_kind: str, key: str) -> None:
        bucket = self._bucket(bucket_kind)
        clean = key.lstrip("/")
        url = f"{self.base_url}/storage/v1/object/{bucket}/{clean}"
        with httpx.Client(timeout=15.0) as client:
            client.delete(url, headers=self._headers())


class S3CompatibleStorageProvider(LocalDiskStorageProvider):
    """S3-compatible endpoint adapter wrapper (extensible with boto3/SigV4 when enabled)."""

    def __init__(self, endpoint_url: str, public_bucket: str, private_bucket: str, **kwargs):
        super().__init__(**kwargs)
        self.endpoint_url = endpoint_url.rstrip("/")
        self.public_bucket = public_bucket
        self.private_bucket = private_bucket


def build_storage_key(prefix: str, filename: str) -> str:
    ext = Path(filename).suffix.lower() or ".bin"
    return f"{prefix.strip('/')}/{uuid.uuid4().hex}{ext}"


def get_storage_provider() -> StorageProvider:
    settings = get_settings()
    if settings.STORAGE_PROVIDER == "supabase" and settings.SUPABASE_URL:
        return SupabaseStorageProvider(
            supabase_url=settings.SUPABASE_URL,
            service_role_key=settings.SUPABASE_SERVICE_ROLE_KEY,
            public_bucket=settings.SUPABASE_STORAGE_BUCKET,
            private_bucket=settings.SUPABASE_PRIVATE_BUCKET,
            default_ttl=settings.SIGNED_URL_EXPIRY_SECONDS,
        )
    return LocalDiskStorageProvider(
        base_dir=settings.LOCAL_STORAGE_PATH,
        backend_url=settings.BACKEND_URL,
        signing_secret=settings.JWT_SECRET_KEY,
        default_ttl=settings.SIGNED_URL_EXPIRY_SECONDS,
    )
