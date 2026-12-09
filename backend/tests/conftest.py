"""Pytest fixtures providing isolated test database, TestClient, and seeded RBAC roles."""

import os
from pathlib import Path
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

os.environ["APP_ENV"] = "test"
os.environ["RATE_LIMIT_ENABLED"] = "false"
os.environ["STORAGE_PROVIDER"] = "local"
os.environ["JWT_SECRET_KEY"] = "test-only-super-secret-jwt-key-minimum-32-chars"
os.environ["RAZORPAY_KEY_ID"] = "rzp_test_mock_id"
os.environ["RAZORPAY_KEY_SECRET"] = "rzp_test_mock_secret"
os.environ["RAZORPAY_WEBHOOK_SECRET"] = "rzp_test_webhook_secret"

from app.core.database import Base, build_engine
from app.core.config import get_settings
from app.core.security import hash_password
from app.main import app
from app.core.database import get_db
from app.models import Permission, Role, RolePermission, User
from app.services.rbac_service import (
    PERMISSION_CODES,
    ROLE_DEFINITIONS,
    ROLE_PERMISSION_MAP,
    assign_role_to_user,
)


def seed_rbac(db: Session) -> None:
    perm_objs: dict[str, Permission] = {}
    for code, module, desc in PERMISSION_CODES:
        p = Permission(code=code, module=module, description=desc)
        db.add(p)
        perm_objs[code] = p
    db.flush()

    for role_name, display_name in ROLE_DEFINITIONS.items():
        role = Role(name=role_name, display_name=display_name, is_system=True)
        db.add(role)
        db.flush()
        for pcode in ROLE_PERMISSION_MAP.get(role_name, []):
            db.add(RolePermission(role_id=role.id, permission_id=perm_objs[pcode].id))
    db.commit()


@pytest.fixture()
def test_db(tmp_path: Path):
    db_file = tmp_path / "test_pranaya.db"
    storage_dir = tmp_path / "storage"
    os.environ["LOCAL_STORAGE_PATH"] = str(storage_dir)
    get_settings.cache_clear()

    engine = build_engine(f"sqlite:///{db_file}")
    Base.metadata.create_all(bind=engine)

    from sqlalchemy.orm import sessionmaker

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    seed_rbac(db)

    try:
        yield db, TestingSessionLocal
    finally:
        db.close()
        engine.dispose()


@pytest.fixture()
def client(test_db, monkeypatch):
    _db, session_factory = test_db
    import app.workers.tasks as worker_tasks

    monkeypatch.setattr(worker_tasks, "SessionLocal", session_factory)

    def _override_get_db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def create_user_with_role(db: Session, email: str, password: str, role_name: str = "customer") -> User:
    u = User(
        id=uuid.uuid4(),
        email=email,
        full_name=email.split("@")[0].title(),
        password_hash=hash_password(password),
        is_active=True,
        is_verified=True,
    )
    db.add(u)
    db.flush()
    assign_role_to_user(db, u.id, role_name)
    db.commit()
    db.refresh(u)
    return u
