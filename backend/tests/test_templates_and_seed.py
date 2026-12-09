"""Tests for 208-template seed, painted WebP backgrounds, dependent filters, color swatches, and wishlist."""

from app.seed.run_seed import run_seed


def test_seed_creates_208_distinct_templates_and_filters(client, test_db):
    db, _ = test_db
    summary = run_seed(db)
    assert summary["templates_created"] == 208
    assert summary["videos_created"] == 16

    # Verify total active templates == 208
    all_res = client.get("/api/v1/templates?page=1&page_size=24")
    assert all_res.status_code == 200
    payload = all_res.json()
    assert payload["meta"]["total"] == 208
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

    magnolia = client.get("/api/v1/templates?q=Magnolia")
    assert magnolia.status_code == 200
    assert any("magnolia-vow" in t["slug"] for t in magnolia.json()["data"])

    # Facets & categories endpoints
    cats = client.get("/api/v1/templates/categories")
    assert cats.status_code == 200
    assert len(cats.json()["data"]) >= 45

    facets = client.get("/api/v1/templates/filters")
    assert facets.status_code == 200
    fdata = facets.json()["data"]
    assert "Kerala" in fdata["states"]
    assert len(fdata["colors_with_hex"]) > 5
    assert fdata["colors_with_hex"][0]["primary_hex"].startswith("#")

    # Dependent cascading filter facets: France has no Indian states; India has Kerala
    fr_facets = client.get("/api/v1/templates/filters?country=France").json()["data"]
    assert fr_facets["states"] == []
    assert "Europe" in fr_facets["regions"]

    # Painted WebP background asset on detail view
    det = client.get("/api/v1/templates/kerala-kasavu-elegance").json()["data"]
    bg_asset = next(a for a in det["assets"] if a["asset_type"] == "background")
    assert bg_asset["mime_type"] == "image/webp"
    bg_path = "/api/v1/storage/public/" + bg_asset["public_url"].split("/api/v1/storage/public/", 1)[1]
    assert client.get(bg_path).status_code == 200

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

    # Demo QR code opens the template's live demo
    qr = client.get("/api/v1/templates/kerala-kasavu-elegance/demo-qr")
    assert qr.status_code == 200
    assert qr.headers["content-type"] == "image/png"
    assert qr.content[:8] == b"\x89PNG\r\n\x1a\n"
    assert client.get("/api/v1/templates/no-such-template/demo-qr").status_code == 404


def test_every_template_has_one_sample_couple_and_date_for_card_and_demo():
    from app.seed.sample_details import js_hash, resolve_locale
    from app.seed.template_catalog_data import build_105_templates

    items = {t["slug"]: t for t in build_105_templates()}
    for t in items.values():
        sample = t["design_config"]["sample"]
        assert sample["bride"] and sample["groom"] and sample["date"] > "2027-01-01"
        assert t["sample_couple"] == f"{sample['bride']} & {sample['groom']}"
    # Curated catalogue couples are kept; generated ones follow the template's culture.
    assert items["kanchipuram-gold"]["design_config"]["sample"]["bride"] == "Janani"
    assert items["noor-palace-blue"]["sample_couple"] == "Layla & Khalid"
    assert items["imperial-union-red"]["sample_couple"] == "Yan & Wei"
    assert resolve_locale(items["haveli-gold"]) == "north"
    # Same FNV-1a as the frontend's hash() (value checked against demoProfiles.ts).
    assert js_hash("magnolia-vow-green") == 483745568
