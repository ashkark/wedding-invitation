"""Authentication, refresh token rotation, password reset, and DPDP data governance API."""

from datetime import datetime, timedelta, timezone
import uuid

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_current_auth
from app.core.config import get_settings
from app.core.database import get_db, utcnow
from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.rate_limit import rate_limit
from app.core.security import (
    create_access_token,
    generate_secure_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models import (
    Guest,
    Invitation,
    LoginSession,
    PasswordResetToken,
    PaymentOrder,
    RefreshToken,
    SupportTicket,
    User,
    VideoOrder,
)
from app.schemas.auth import (
    AuthTokenResponse,
    ForgotPasswordRequest,
    LoginRequest,
    LogoutRequest,
    ProfileUpdateRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserProfileResponse,
)
from app.schemas.common import APIResponse
from app.services.notification_service import create_in_app_notification, dispatch_templated_email
from app.services.rbac_service import assign_role_to_user, get_user_roles_and_permissions

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _build_user_profile(user: User, roles: list[str], permissions: list[str]) -> UserProfileResponse:
    return UserProfileResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        preferred_language=user.preferred_language,
        is_active=user.is_active,
        is_verified=user.is_verified,
        roles=roles,
        permissions=permissions,
        created_at=user.created_at,
    )


def _issue_session_tokens(
    db: Session,
    *,
    user: User,
    request: Request,
    family_id: uuid.UUID | None = None,
) -> AuthTokenResponse:
    settings = get_settings()
    roles, permissions = get_user_roles_and_permissions(db, user.id)
    access_token = create_access_token(
        subject=str(user.id),
        roles=roles,
        permissions=permissions,
    )
    raw_refresh = generate_secure_token(36)
    fam = family_id or uuid.uuid4()
    refresh_row = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw_refresh),
        family_id=fam,
        expires_at=utcnow() + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
    )
    db.add(refresh_row)
    db.flush()

    if family_id is None:
        db.add(
            LoginSession(
                user_id=user.id,
                ip_address=request.client.host if request.client else None,
                user_agent=(request.headers.get("user-agent") or "")[:500],
                expires_at=refresh_row.expires_at,
            )
        )

    return AuthTokenResponse(
        access_token=access_token,
        refresh_token=raw_refresh,
        expires_in_seconds=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=_build_user_profile(user, roles, permissions),
    )


@router.post("/register", response_model=APIResponse[AuthTokenResponse], dependencies=[Depends(rate_limit("auth_register", 15, 60))])
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        raise ConflictError("An account with this email already exists.")

    user = User(
        email=email,
        phone=payload.phone,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        preferred_language=payload.preferred_language,
        is_active=True,
        is_verified=False,
        privacy_consent_at=utcnow() if payload.privacy_consent else None,
        last_login_at=utcnow(),
    )
    db.add(user)
    db.flush()
    assign_role_to_user(db, user.id, "customer")
    db.flush()

    tokens = _issue_session_tokens(db, user=user, request=request)
    create_in_app_notification(
        db,
        user_id=user.id,
        title="Welcome to Pranaya Studio",
        body="Explore over 100 wedding invitation designs and bespoke wedding video templates.",
        category="welcome",
        action_url="/templates",
    )
    dispatch_templated_email(
        db,
        user_id=user.id,
        recipient_email=user.email,
        template_code="registration_welcome",
        variables={"full_name": user.full_name},
        fallback_subject="Welcome to Pranaya Studio",
        fallback_html="<p>Dear {{full_name}}, welcome to Pranaya Studio! Begin crafting your wedding invitation anytime.</p>",
    )
    db.commit()
    return APIResponse(message="Account created successfully.", data=tokens)


@router.post("/login", response_model=APIResponse[AuthTokenResponse], dependencies=[Depends(rate_limit("auth_login", 20, 60))])
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    user = db.scalar(select(User).where(User.email == email, User.deleted_at.is_(None)))
    if not user or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password.")
    if not user.is_active or user.is_suspended:
        raise ForbiddenError("Account is currently suspended or inactive.")

    user.last_login_at = utcnow()
    tokens = _issue_session_tokens(db, user=user, request=request)
    db.commit()
    return APIResponse(message="Logged in successfully.", data=tokens)


@router.post("/refresh", response_model=APIResponse[AuthTokenResponse])
def refresh_token(payload: RefreshRequest, request: Request, db: Session = Depends(get_db)):
    token_digest = hash_token(payload.refresh_token)
    stored = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_digest))
    if not stored:
        raise UnauthorizedError("Invalid refresh token.")

    now = utcnow()
    # Reuse detection: if token already revoked, revoke entire family immediately
    if stored.revoked_at is not None:
        family_tokens = db.scalars(
            select(RefreshToken).where(
                RefreshToken.family_id == stored.family_id,
                RefreshToken.revoked_at.is_(None),
            )
        ).all()
        for ft in family_tokens:
            ft.revoked_at = now
        db.commit()
        raise UnauthorizedError("Refresh token reuse detected. Please log in again.")

    expires_at = stored.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < now:
        raise UnauthorizedError("Refresh token has expired.")

    user = db.scalar(select(User).where(User.id == stored.user_id, User.deleted_at.is_(None)))
    if not user or not user.is_active or user.is_suspended:
        raise ForbiddenError("Account unavailable.")

    new_tokens = _issue_session_tokens(db, user=user, request=request, family_id=stored.family_id)
    stored.revoked_at = now
    db.commit()
    return APIResponse(message="Token refreshed.", data=new_tokens)


@router.post("/logout", response_model=APIResponse[dict])
def logout(
    payload: LogoutRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    now = utcnow()
    if payload.refresh_token:
        digest = hash_token(payload.refresh_token)
        rt = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == digest))
        if rt and rt.user_id == auth.user.id:
            family_rows = db.scalars(
                select(RefreshToken).where(
                    RefreshToken.family_id == rt.family_id,
                    RefreshToken.revoked_at.is_(None),
                )
            ).all()
            for row in family_rows:
                row.revoked_at = now
    else:
        rows = db.scalars(
            select(RefreshToken).where(
                RefreshToken.user_id == auth.user.id,
                RefreshToken.revoked_at.is_(None),
            )
        ).all()
        for row in rows:
            row.revoked_at = now
    db.commit()
    return APIResponse(message="Logged out.", data={"logged_out": True})


@router.post("/forgot-password", response_model=APIResponse[dict], dependencies=[Depends(rate_limit("forgot_pw", 10, 60))])
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    user = db.scalar(select(User).where(User.email == email, User.deleted_at.is_(None)))
    if user:
        raw_token = generate_secure_token(32)
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=hash_token(raw_token),
                expires_at=utcnow() + timedelta(hours=2),
            )
        )
        settings = get_settings()
        reset_link = f"{settings.FRONTEND_URL}/reset-password?token={raw_token}"
        dispatch_templated_email(
            db,
            user_id=user.id,
            recipient_email=user.email,
            template_code="password_reset",
            variables={"full_name": user.full_name, "reset_link": reset_link},
            fallback_subject="Reset Your Pranaya Studio Password",
            fallback_html="<p>Hi {{full_name}}, reset your password using this link: <a href='{{reset_link}}'>Reset Password</a></p>",
        )
        db.commit()
    return APIResponse(
        message="If an account matches that email, password reset instructions have been sent.",
        data={"accepted": True},
    )


@router.post("/reset-password", response_model=APIResponse[dict])
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    digest = hash_token(payload.token)
    rec = db.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == digest,
            PasswordResetToken.used_at.is_(None),
        )
    )
    now = utcnow()
    if not rec:
        raise UnauthorizedError("Invalid or already used password reset token.")
    exp = rec.expires_at if rec.expires_at.tzinfo else rec.expires_at.replace(tzinfo=timezone.utc)
    if exp < now:
        raise UnauthorizedError("Password reset token has expired.")

    user = db.get(User, rec.user_id)
    if not user or user.deleted_at is not None:
        raise UnauthorizedError("Account not found.")
    user.password_hash = hash_password(payload.new_password)
    rec.used_at = now
    # Revoke active refresh tokens after password change
    for rt in db.scalars(select(RefreshToken).where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))).all():
        rt.revoked_at = now
    db.commit()
    return APIResponse(message="Password updated successfully.", data={"reset": True})


@router.get("/me", response_model=APIResponse[UserProfileResponse])
def get_me(auth: AuthContext = Depends(get_current_auth)):
    return APIResponse(
        data=_build_user_profile(auth.user, auth.roles, auth.permissions)
    )


@router.put("/me", response_model=APIResponse[UserProfileResponse])
def update_me(
    payload: ProfileUpdateRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        auth.user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        auth.user.phone = payload.phone.strip()
    if payload.preferred_language is not None:
        auth.user.preferred_language = payload.preferred_language
    db.commit()
    db.refresh(auth.user)
    return APIResponse(
        message="Profile updated.",
        data=_build_user_profile(auth.user, auth.roles, auth.permissions),
    )


@router.get("/me/export", response_model=APIResponse[dict])
def export_my_data(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    """DPDP-aligned personal data export."""
    invitations = db.scalars(
        select(Invitation).where(Invitation.user_id == auth.user.id, Invitation.deleted_at.is_(None))
    ).all()
    inv_ids = [i.id for i in invitations]
    guests = (
        db.scalars(select(Guest).where(Guest.invitation_id.in_(inv_ids), Guest.deleted_at.is_(None))).all()
        if inv_ids
        else []
    )
    video_orders = db.scalars(
        select(VideoOrder).where(VideoOrder.user_id == auth.user.id, VideoOrder.deleted_at.is_(None))
    ).all()
    payments = db.scalars(select(PaymentOrder).where(PaymentOrder.user_id == auth.user.id)).all()
    tickets = db.scalars(select(SupportTicket).where(SupportTicket.user_id == auth.user.id)).all()

    return APIResponse(
        data={
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "profile": {
                "id": str(auth.user.id),
                "email": auth.user.email,
                "full_name": auth.user.full_name,
                "phone": auth.user.phone,
                "preferred_language": auth.user.preferred_language,
            },
            "invitations": [{"id": str(i.id), "slug": i.slug, "title": i.title, "status": i.status} for i in invitations],
            "guests": [{"id": str(g.id), "full_name": g.full_name, "email": g.email, "category": g.category} for g in guests],
            "video_orders": [{"id": str(v.id), "order_number": v.order_number, "status": v.status} for v in video_orders],
            "payments": [{"order_reference": p.order_reference, "total_minor": p.total_minor, "currency": p.currency, "status": p.status} for p in payments],
            "support_tickets": [{"ticket_number": t.ticket_number, "subject": t.subject, "status": t.status} for t in tickets],
        }
    )


@router.delete("/me", response_model=APIResponse[dict])
def delete_my_account(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    now = utcnow()
    auth.user.deleted_at = now
    auth.user.is_active = False
    auth.user.email = f"deleted_{auth.user.id}@anonymized.local"
    for rt in db.scalars(select(RefreshToken).where(RefreshToken.user_id == auth.user.id, RefreshToken.revoked_at.is_(None))).all():
        rt.revoked_at = now
    db.commit()
    return APIResponse(message="Account deleted and active sessions revoked.", data={"deleted": True})
