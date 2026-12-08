"""RBAC helpers, permission sets, and immutable audit trail writer."""

from typing import Any
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import AdminActivityLog, AuditLog, Role, RolePermission, User, UserRole


ROLE_DEFINITIONS = {
    "customer": "Registered Wedding Customer",
    "template_designer": "Template & Cultural Asset Designer",
    "video_producer": "Wedding Video Production Specialist",
    "support_agent": "Customer Support Specialist",
    "finance_admin": "Payments, Coupons & Finance Manager",
    "super_admin": "Platform Super Administrator",
}

PERMISSION_CODES = [
    ("templates:read", "templates", "View all templates including drafts"),
    ("templates:write", "templates", "Create, edit, publish templates & assets"),
    ("videos:read", "videos", "View video catalog and all orders"),
    ("videos:produce", "videos", "Manage video production statuses, notes & deliveries"),
    ("customers:read", "customers", "View customer profiles and activity"),
    ("customers:write", "customers", "Suspend or reactivate customer accounts"),
    ("invitations:manage", "invitations", "Moderate published invitations"),
    ("payments:read", "payments", "View orders, transactions, webhooks and financial reports"),
    ("payments:refund", "payments", "Issue refunds and manage coupons & pricing plans"),
    ("cms:write", "cms", "Edit homepage sections, banners, testimonials, notifications, settings"),
    ("support:manage", "support", "Respond to and resolve customer support tickets"),
    ("rbac:manage", "rbac", "Manage admin users, roles, and permissions"),
    ("audit:read", "audit", "Inspect audit logs and admin activity"),
]

ROLE_PERMISSION_MAP = {
    "customer": [],
    "template_designer": ["templates:read", "templates:write", "videos:read"],
    "video_producer": ["videos:read", "videos:produce"],
    "support_agent": ["customers:read", "invitations:manage", "support:manage", "videos:read"],
    "finance_admin": ["payments:read", "payments:refund", "customers:read", "audit:read"],
    "super_admin": [code for code, _, _ in PERMISSION_CODES],
}


def get_user_roles_and_permissions(db: Session, user_id: uuid.UUID) -> tuple[list[str], list[str]]:
    stmt = (
        select(UserRole)
        .where(UserRole.user_id == user_id)
        .options(
            selectinload(UserRole.role)
            .selectinload(Role.role_permissions)
            .selectinload(RolePermission.permission)
        )
    )
    user_roles = db.scalars(stmt).all()
    roles: list[str] = []
    perms: set[str] = set()
    for ur in user_roles:
        if ur.role:
            roles.append(ur.role.name)
            for rp in ur.role.role_permissions:
                if rp.permission:
                    perms.add(rp.permission.code)
    return sorted(set(roles)), sorted(perms)


def assign_role_to_user(db: Session, user_id: uuid.UUID, role_name: str, assigned_by: uuid.UUID | None = None) -> None:
    role = db.scalar(select(Role).where(Role.name == role_name))
    if not role:
        return
    existing = db.scalar(
        select(UserRole).where(UserRole.user_id == user_id, UserRole.role_id == role.id)
    )
    if not existing:
        db.add(UserRole(user_id=user_id, role_id=role.id, assigned_by=assigned_by))


def record_audit_log(
    db: Session,
    *,
    actor: User | None,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    before_state: dict[str, Any] | None = None,
    after_state: dict[str, Any] | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
    summary: str | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_id=actor.id if actor else None,
            actor_email=actor.email if actor else None,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            before_state=before_state,
            after_state=after_state,
            ip_address=ip_address,
            user_agent=user_agent,
        )
    )
    if actor and summary:
        db.add(
            AdminActivityLog(
                admin_user_id=actor.id,
                action=action,
                resource_type=entity_type,
                resource_id=entity_id,
                summary=summary[:400],
                ip_address=ip_address,
            )
        )
