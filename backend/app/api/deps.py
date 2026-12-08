"""FastAPI authentication, optional user resolution, and RBAC permission dependencies."""

from dataclasses import dataclass
import uuid

from fastapi import Depends, Header
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.models import User
from app.services.rbac_service import get_user_roles_and_permissions

_bearer = HTTPBearer(auto_error=False)


@dataclass
class AuthContext:
    user: User
    roles: list[str]
    permissions: list[str]

    @property
    def is_admin(self) -> bool:
        return any(r != "customer" for r in self.roles)


def _resolve_user_from_token(token: str, db: Session) -> AuthContext:
    try:
        payload = decode_access_token(token)
        user_id = uuid.UUID(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError) as exc:
        raise UnauthorizedError("Invalid or expired authentication token.") from exc

    user = db.scalar(select(User).where(User.id == user_id, User.deleted_at.is_(None)))
    if not user:
        raise UnauthorizedError("User account not found.")
    if not user.is_active or user.is_suspended:
        raise ForbiddenError("Your account is inactive or suspended.")

    roles, permissions = get_user_roles_and_permissions(db, user.id)
    return AuthContext(user=user, roles=roles, permissions=permissions)


def get_current_auth(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> AuthContext:
    if not credentials or not credentials.credentials:
        raise UnauthorizedError("Missing bearer token.")
    return _resolve_user_from_token(credentials.credentials, db)


def get_optional_auth(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> AuthContext | None:
    token = credentials.credentials if credentials else None
    if not token and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
    if not token:
        return None
    try:
        return _resolve_user_from_token(token, db)
    except Exception:
        return None


def require_permission(permission_code: str):
    """Dependency enforcing granular RBAC permission on admin endpoints."""

    def _checker(auth: AuthContext = Depends(get_current_auth)) -> AuthContext:
        if "super_admin" in auth.roles or permission_code in auth.permissions:
            return auth
        raise ForbiddenError(f"Missing required permission: {permission_code}")

    return _checker


def require_any_admin(auth: AuthContext = Depends(get_current_auth)) -> AuthContext:
    if auth.is_admin:
        return auth
    raise ForbiddenError("Administrative access required.")
