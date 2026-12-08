"""Tests for health checks, authentication, refresh rotation, RBAC, and signed private storage."""

from app.integrations.storage import get_storage_provider


def test_health_and_seo_endpoints(client):
    assert client.get("/health").status_code == 200
    assert client.get("/health/ready").status_code == 200
    assert "Sitemap:" in client.get("/robots.txt").text
    assert "<urlset" in client.get("/sitemap.xml").text


def test_register_login_refresh_rotation_and_reuse_detection(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "meera@example.com",
            "full_name": "Meera Nair",
            "password": "StrongPassword123!",
            "phone": "+919876543210",
            "preferred_language": "ml",
        },
    )
    assert reg.status_code == 200
    body = reg.json()["data"]
    access = body["access_token"]
    refresh_1 = body["refresh_token"]
    assert body["user"]["roles"] == ["customer"]

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access}"})
    assert me.status_code == 200
    assert me.json()["data"]["preferred_language"] == "ml"

    # Rotate refresh token
    ref = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_1})
    assert ref.status_code == 200
    refresh_2 = ref.json()["data"]["refresh_token"]
    assert refresh_2 != refresh_1

    # Reusing refresh_1 must trigger family revocation and fail
    reused = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_1})
    assert reused.status_code == 401
    # Subsequent use of refresh_2 from same family is also revoked
    revoked_family = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_2})
    assert revoked_family.status_code == 401


def test_private_storage_requires_valid_signature(client):
    storage = get_storage_provider()
    key = storage.upload_bytes(
        bucket_kind="private",
        key="orders/couple.png",
        data=b"\x89PNG\r\n\x1a\nfake",
        content_type="image/png",
    )
    signed_url = storage.create_signed_download_url(key, expires_in=120)
    path_and_query = "/api/v1/storage/signed/" + signed_url.split("/api/v1/storage/signed/", 1)[1]

    ok = client.get(path_and_query)
    assert ok.status_code == 200
    assert ok.content.startswith(b"\x89PNG")

    tampered = path_and_query[:-4] + "0000"
    bad = client.get(tampered)
    assert bad.status_code == 403
