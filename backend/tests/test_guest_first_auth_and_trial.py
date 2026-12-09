"""Tests for free social/OTP/mobile auth, local-draft sync, 3-day/20-guest trial, co-editing, music, and AI wishes."""

from app.seed.run_seed import run_seed


def test_email_otp_and_mobile_auth_flows(client, test_db):
    db, _ = test_db
    run_seed(db)

    # 1. Check auth provider discovery
    prov = client.get("/api/v1/auth/providers")
    assert prov.status_code == 200
    pdata = prov.json()["data"]
    assert pdata["email_otp_enabled"] is True
    assert pdata["mobile_password_enabled"] is True

    # 2. Email 6-digit OTP send + verify creates account & returns JWT
    send_res = client.post("/api/v1/auth/email-otp/send", json={"identifier": "otp.couple@example.com"})
    assert send_res.status_code == 200
    dev_otp = send_res.json()["data"]["dev_otp"]
    assert len(dev_otp) == 6

    ver_res = client.post(
        "/api/v1/auth/email-otp/verify",
        json={"identifier": "otp.couple@example.com", "code": dev_otp, "full_name": "Kavya & Rohan"},
    )
    assert ver_res.status_code == 200
    assert ver_res.json()["data"]["user"]["email"] == "otp.couple@example.com"
    assert ver_res.json()["data"]["access_token"]

    # 3. Mobile Number + Password register & login
    mreg = client.post(
        "/api/v1/auth/mobile/register",
        json={"phone": "+919876543210", "full_name": "Nikhil Nair", "password": "Password123!"},
    )
    assert mreg.status_code == 200
    assert mreg.json()["data"]["user"]["phone"] == "+919876543210"

    mlog = client.post(
        "/api/v1/auth/mobile/login",
        json={"phone": "+919876543210", "password": "Password123!"},
    )
    assert mlog.status_code == 200
    assert mlog.json()["data"]["access_token"]

    # 4. Mobile OTP send + verify
    motp_send = client.post("/api/v1/auth/mobile/otp/send", json={"identifier": "+919998887776"})
    assert motp_send.status_code == 200
    m_code = motp_send.json()["data"]["dev_otp"]
    motp_ver = client.post(
        "/api/v1/auth/mobile/otp/verify",
        json={"identifier": "+919998887776", "code": m_code},
    )
    assert motp_ver.status_code == 200
    assert motp_ver.json()["data"]["access_token"]


def test_local_draft_import_free_trial_coedit_music_and_wishes(client, test_db):
    db, _ = test_db
    run_seed(db)

    # Register host + second co-editor
    host = client.post(
        "/api/v1/auth/register",
        json={"email": "host.bride@example.com", "full_name": "Ananya", "password": "Password123!"},
    ).json()["data"]
    host_headers = {"Authorization": f"Bearer {host['access_token']}"}

    partner = client.post(
        "/api/v1/auth/register",
        json={"email": "partner.groom@example.com", "full_name": "Siddharth", "password": "Password123!"},
    ).json()["data"]
    partner_headers = {"Authorization": f"Bearer {partner['access_token']}"}

    # Verify 58-track Music Library & search
    mus = client.get("/api/v1/invitations/music-library")
    assert mus.status_code == 200
    assert len(mus.json()["data"]) == 58
    mus_q = client.get("/api/v1/invitations/music-library?q=Flute")
    assert mus_q.status_code == 200
    assert len(mus_q.json()["data"]) >= 1

    # Pick an explicitly premium template so free-trial rules apply cleanly
    premium_tpl = client.get("/api/v1/templates?is_premium=true&page_size=24").json()["data"][0]

    # Import local guest draft into cloud account
    imp = client.post(
        "/api/v1/invitations/import-local-draft",
        headers=host_headers,
        json={
            "template_slug_or_id": premium_tpl["id"],
            "title": "Ananya & Siddharth Wedding",
            "wedding_category": "kerala_traditional",
            "religion_style": "hindu",
            "invitation_language": "en",
            "wedding_date": "2027-02-14",
            "couple_details": {
                "bride_full_name": "Ananya Iyer",
                "groom_full_name": "Siddharth Menon",
            },
            "customisations": {
                "custom_styles": {
                    "dress_code_colors": ["#173F35", "#C6A66B"],
                    "envelope_greeting": "Together With Our Families",
                }
            },
            "events": [
                {
                    "event_type": "ceremony",
                    "event_name": "Morning Muhurtham",
                    "event_date": "2027-02-14",
                    "start_time": "09:30 AM",
                    "venue_name": "Taj Malabar Resort",
                    "rsvp_enabled": True,
                    "sort_order": 0,
                }
            ],
        },
    )
    assert imp.status_code == 200
    inv = imp.json()["data"]
    inv_id = inv["id"]
    slug = inv["slug"]
    assert inv["customisations"]["custom_styles"]["envelope_greeting"] == "Together With Our Families"

    # Start 3-day / 20-guest Free Trial on unpaid premium template
    trial = client.post(f"/api/v1/invitations/{inv_id}/start-trial", headers=host_headers)
    assert trial.status_code == 200
    t_data = trial.json()["data"]
    assert t_data["status"] == "published"
    assert t_data["is_trial"] is True
    assert t_data["trial_guest_limit"] == 20

    # Visit public invitation 21 times to confirm 20-guest trial limit enforces trial_expired=True
    for _ in range(20):
        pub_ok = client.get(f"/api/v1/public/invitations/{slug}")
        assert pub_ok.status_code == 200
        assert pub_ok.json()["data"]["trial_expired"] is False

    pub_limit = client.get(f"/api/v1/public/invitations/{slug}")
    assert pub_limit.status_code == 200
    assert pub_limit.json()["data"]["trial_expired"] is True

    # AI Wish Suggestions endpoint
    wishes_sug = client.get(f"/api/v1/public/invitations/{slug}/wish-suggestions?relationship=friend&tone=warm")
    assert wishes_sug.status_code == 200
    assert len(wishes_sug.json()["data"]) >= 3

    # Co-Editing Members flow: get/regenerate join token -> partner joins -> partner can read/edit
    mem_res = client.get(f"/api/v1/invitations/{inv_id}/members", headers=host_headers)
    assert mem_res.status_code == 200
    join_tok = mem_res.json()["data"]["co_edit_token"]
    assert join_tok

    join_res = client.post(f"/api/v1/invitations/join/{join_tok}", headers=partner_headers)
    assert join_res.status_code == 200
    assert join_res.json()["data"]["invitation_id"] == inv_id

    partner_read = client.get(f"/api/v1/invitations/{inv_id}", headers=partner_headers)
    assert partner_read.status_code == 200
    assert partner_read.json()["data"]["id"] == inv_id
