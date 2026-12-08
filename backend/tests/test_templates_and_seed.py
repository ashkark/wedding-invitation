"""Tests for 105-template seed, multi-facet filtering, sorting, SVG assets, and wishlist."""

from app.seed.run_seed import run_seed


def test_seed_creates_105_distinct_templates_and_filters(client, test_db):
    db, _ = test_db
    summary = run_seed(db)
    assert summary["templates_created"] == 105
    assert summary["videos_created"] == 16

    # Verify total active templates >= 105
    all_res = client.get("/api/v1/templates?page=1&page_size=24")
    assert all_res.status_code == 200
    payload = all_res.json()
    assert payload["meta"]["total"] == 105
    assert len(payload["data"]) == 24

    # Filter by Kerala + South India + Malayalam/Hindu
    kerala = client.get("/api/v1/templates?state=Kerala&region=South+India")
    assert kerala.status_code == 200
    kerala_names = [t["name"] for t in kerala.json()["data"]]
    assert "Kerala Kasavu Elegance" in kerala_names
    assert "Mural Heritage" in kerala_names

    # Verify distinct SVG thumbnail asset loads via public storage URL
    kasavu = next(t for t in kerala.json()["data"] if t["slug"] == "kerala-kasavu-elegance")
    thumb_path = "/api/v1/storage/public/" + kasavu["thumbnail_url"].split("/api/v1/storage/public/", 1)[1]
    svg_resp = client.get(thumb_path)
    assert svg_resp.status_code == 200
    assert b"<svg" in svg_resp.content
    assert b"Kerala Kasavu Elegance" in svg_resp.content

    # Search suggestions & religion filter
    sugg = client.get("/api/v1/templates/suggestions?q=Kasavu")
    assert sugg.status_code == 200
    assert any(s["slug"] == "kerala-kasavu-elegance" for s in sugg.json()["data"])

    muslim = client.get("/api/v1/templates?religion=Muslim")
    assert muslim.status_code == 200
    assert any(t["slug"] == "muslim-nikah-gold" for t in muslim.json()["data"])

    # Facets & categories endpoints
    cats = client.get("/api/v1/templates/categories")
    assert cats.status_code == 200
    assert len(cats.json()["data"]) >= 45

    facets = client.get("/api/v1/templates/filters")
    assert facets.status_code == 200
    assert "Kerala" in facets.json()["data"]["states"]

    # Wishlist requires auth and persists
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": "wl@example.com", "full_name": "Wishlist User", "password": "Password123!"},
    )
    token = reg.json()["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    add_wl = client.post(f"/api/v1/wishlist/{kasavu['id']}", headers=headers)
    assert add_wl.status_code == 200
    wl_list = client.get("/api/v1/wishlist", headers=headers)
    assert len(wl_list.json()["data"]) == 1
    assert wl_list.json()["data"][0]["slug"] == "kerala-kasavu-elegance"
