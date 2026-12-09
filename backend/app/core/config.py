"""Application configuration and startup environment validation."""

from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Strongly typed runtime configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Application
    APP_NAME: str = "Pranaya Studio"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # URLs
    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_URL: str = "http://localhost:8000"

    # Database (PostgreSQL / Supabase Pooler)
    DATABASE_URL: str = "sqlite:///./local_dev.db"
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20
    DB_POOL_PRE_PING: bool = True
    DB_DISABLE_PREPARED_STATEMENTS: bool = False

    # Storage
    STORAGE_PROVIDER: str = "local"  # local | supabase | s3
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "wedding-public-assets"
    SUPABASE_PRIVATE_BUCKET: str = "wedding-private-uploads"
    LOCAL_STORAGE_PATH: str = "./local_storage"
    SIGNED_URL_EXPIRY_SECONDS: int = 900

    # Optional S3
    S3_ENDPOINT_URL: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_REGION: str = "ap-south-1"
    S3_PUBLIC_BUCKET: str = ""
    S3_PRIVATE_BUCKET: str = ""

    # Security & JWT
    JWT_SECRET_KEY: str = "dev-insecure-secret-change-in-production-32chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 14
    RATE_LIMIT_ENABLED: bool = True
    MAX_UPLOAD_SIZE_MB: int = 15

    # Social OAuth (Free tier OAuth 2.0 providers)
    GOOGLE_OAUTH_CLIENT_ID: str = ""
    FACEBOOK_APP_ID: str = ""
    FACEBOOK_APP_SECRET: str = ""

    # Free Trial Defaults (configurable)
    TRIAL_DURATION_DAYS: int = 3
    TRIAL_GUEST_VIEW_LIMIT: int = 20

    # Payments (Razorpay primary; Cashfree extensible)
    PAYMENT_PROVIDER: str = "razorpay"
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""

    # Redis & Celery
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/1"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/2"

    # Email
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_USE_TLS: bool = True
    EMAIL_FROM: str = "Pranaya Studio <notifications@pranayastudio.example>"

    # WhatsApp
    WHATSAPP_PROVIDER: str = "meta_cloud"
    WHATSAPP_ACCESS_TOKEN: str = ""
    WHATSAPP_PHONE_NUMBER_ID: str = ""
    WHATSAPP_API_VERSION: str = "v20.0"

    # Maps & Observability
    GOOGLE_MAPS_API_KEY: str = ""
    SENTRY_DSN: str = ""

    # Non-production seeding toggle
    SEED_DEMO_USERS: bool = True

    @field_validator("JWT_SECRET_KEY")
    @classmethod
    def validate_jwt_length(cls, value: str) -> str:
        if len(value) < 16:
            raise ValueError("JWT_SECRET_KEY must be at least 16 characters.")
        return value

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    def validate_startup(self) -> None:
        """Fail fast in production when mandatory external secrets are missing."""
        if self.APP_ENV.lower() == "production":
            required = {
                "DATABASE_URL": self.DATABASE_URL,
                "JWT_SECRET_KEY": self.JWT_SECRET_KEY,
                "RAZORPAY_KEY_ID": self.RAZORPAY_KEY_ID,
                "RAZORPAY_KEY_SECRET": self.RAZORPAY_KEY_SECRET,
                "RAZORPAY_WEBHOOK_SECRET": self.RAZORPAY_WEBHOOK_SECRET,
            }
            missing = [k for k, v in required.items() if not v or "change" in v.lower()]
            if missing:
                raise RuntimeError(
                    f"Missing required production configuration keys: {', '.join(missing)}"
                )
            if self.STORAGE_PROVIDER == "supabase" and (
                not self.SUPABASE_URL or not self.SUPABASE_SERVICE_ROLE_KEY
            ):
                raise RuntimeError(
                    "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required when STORAGE_PROVIDER=supabase"
                )


@lru_cache
def get_settings() -> Settings:
    return Settings()
