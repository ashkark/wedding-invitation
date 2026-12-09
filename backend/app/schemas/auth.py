"""Pydantic schemas for authentication, user profile, OTP, OAuth, mobile login, and DPDP export."""

from datetime import datetime
import uuid

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=8, max_length=128)
    phone: str | None = Field(default=None, max_length=32)
    preferred_language: str = Field(default="en", max_length=10)
    privacy_consent: bool = True


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class MobileRegisterRequest(BaseModel):
    phone: str = Field(min_length=7, max_length=32)
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=8, max_length=128)
    email: EmailStr | None = None
    preferred_language: str = Field(default="en", max_length=10)


class MobileLoginRequest(BaseModel):
    phone: str = Field(min_length=7, max_length=32)
    password: str = Field(min_length=1, max_length=128)


class OTPSendRequest(BaseModel):
    identifier: str = Field(min_length=4, max_length=255)


class OTPVerifyRequest(BaseModel):
    identifier: str = Field(min_length=4, max_length=255)
    code: str = Field(min_length=6, max_length=6)
    full_name: str | None = None


class GoogleOAuthRequest(BaseModel):
    id_token: str = Field(min_length=10)


class FacebookOAuthRequest(BaseModel):
    access_token: str = Field(min_length=10)


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str | None = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=160)
    phone: str | None = Field(default=None, max_length=32)
    preferred_language: str | None = Field(default=None, max_length=10)


class UserProfileResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    phone: str | None
    preferred_language: str
    is_active: bool
    is_verified: bool
    roles: list[str]
    permissions: list[str]
    created_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in_seconds: int
    user: UserProfileResponse
