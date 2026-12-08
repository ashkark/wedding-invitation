"""End-to-end tests covering Workflows A, B, C, D, E, and F."""

import hashlib
import hmac
import json

from app.seed.run_seed import run_seed
from tests.conftest import create_user_with_role


class FakeRazorpayGateway:
    """Deterministic mocked Razorpay gateway preserving real HMAC signature verification."""

    def __init__(self, key_secret: str, webhook_secret: str):
        self.key_secret = key_secret
        self.webhook_secret = webhook_secret

    def create_order(self, *, amount_minor: int, currency: str, receipt: str, notes=None):
        return {"id": f"order_mock_{receipt}", "amount": amount_minor, "currency": currency}

    def verify_payment_signature(self, *, order_id: str, payment_id: str, signature: str) -> bool:
        expected = hmac.new(
            self.key_secret.encode(), f"{order_id}|{payment_id}".encode(), hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(expected, signature)

    def verify_webhook_signature(self, *, payload: bytes, signature: str) -> bool:
        expected = hmac.new(self.webhook_secret.encode(), payload, hashlib.sha256).hexdigest()
        return hmac.compare_digest(expected, signature)

    def create_refund(self, *, payment_id: str, amount_minor: int, notes=None):
        return {"id": f"rfnd_mock_{payment_id}", "amount": amount_minor}


def _sign_rzp(order_id: str, payment_id: str, secret: str) -> str:
    return hmac.new(secret.encode(), f"{order_id}|{payment_id}".encode(), hashlib.sha256).hexdigest()


def test_workflows_a_b_c_invitation_guest_rsvp_export(client, test_db, monkeypatch):
    db, _ = test_db
    run_seed(db)
    fake_gw = FakeRazorpayGateway("rzp_test_mock_secret", "rzp_test_webhook_secret")
    monkeypatch.setattr("app.api.v1.payments.get_payment_gateway", lambda: fake_gw)

    # WORKFLOW A: Register -> Select Template -> Create Draft -> Edit -> Switch Template -> Pay -> Publish
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": "arjun@example.com", "full_name": "Arjun Menon", "password": "Password123!"},
    )
    token = reg.json()["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    tpls = client.get("/api/v1/templates?state=Kerala").json()["data"]
    kasavu = next(t for t in tpls if t["slug"] == "kerala-kasavu-elegance")
    mural = next(t for t in tpls if t["slug"] == "mural-heritage")

    create_inv = client.post(
        "/api/v1/invitations",
        headers=headers,
        json={
            "template_id": kasavu["id"],
            "title": "Meera & Arjun Wedding",
            "wedding_category": "kerala_traditional",
            "religion_style": "hindu",
            "invitation_language": "ml",
            "wedding_date": "2026-12-20",
            "couple_details": {
                "bride_full_name": "Meera Nair",
                "groom_full_name": "Arjun Menon",
                "bride_display_name": "Meera",
                "groom_display_name": "Arjun",
                "love_story": "Met in Kochi.",
            },
        },
    )
    assert create_inv.status_code == 200
    inv = create_inv.json()["data"]
    inv_id = inv["id"]

    # Add two events + update family + save version
    upd = client.put(
        f"/api/v1/invitations/{inv_id}",
        headers=headers,
        json={
            "family_details": {
                "show_family_section": True,
                "bride_father_name": "Ramesh Nair",
                "bride_mother_name": "Latha Nair",
                "groom_father_name": "Suresh Menon",
                "groom_mother_name": "Geetha Menon",
            },
            "events": [
                {"event_type": "haldi", "event_name": "Haldi Morning", "event_date": "2026-12-19", "start_time": "10:00 AM", "venue_name": "Bolgatty Palace", "rsvp_enabled": True, "sort_order": 0},
                {"event_type": "ceremony", "event_name": "Muhurtham", "event_date": "2026-12-20", "start_time": "09:30 AM", "venue_name": "Guruvayoor Hall", "google_maps_url": "https://maps.google.com/?q=Kochi", "rsvp_enabled": True, "sort_order": 1},
            ],
            "save_version": True,
            "change_summary": "Added family and events",
        },
    )
    assert upd.status_code == 200
    assert len(upd.json()["data"]["events"]) == 2

    # Upload gallery photo
    up_photo = client.post(
        f"/api/v1/invitations/{inv_id}/photos",
        headers=headers,
        files={"file": ("couple.png", b"\x89PNG\r\n\x1a\nfakeimagebytes", "image/png")},
        data={"caption": "Backwater shoot", "is_cover": "true"},
    )
    assert up_photo.status_code == 200

    # Switch template -> content MUST be preserved!
    sw = client.post(
        f"/api/v1/invitations/{inv_id}/switch-template",
        headers=headers,
        json={"template_id": mural["id"]},
    )
    assert sw.status_code == 200
    sw_data = sw.json()["data"]
    assert sw_data["template"]["slug"] == "mural-heritage"
    assert sw_data["couple_details"]["bride_full_name"] == "Meera Nair"
    assert len(sw_data["events"]) == 2
    assert len(sw_data["photos"]) == 1

    # Publishing unpaid premium invitation returns 402
    pub_blocked = client.post(f"/api/v1/invitations/{inv_id}/publish", headers=headers)
    assert pub_blocked.status_code == 402

    # Checkout payment (WORKFLOW F) with coupon PRANAYA10
    plans = client.get("/api/v1/payments/plans").json()["data"]
    std_plan = next(p for p in plans if p["code"] == "standard_invite")
    po_res = client.post(
        "/api/v1/payments/create-order",
        headers=headers,
        json={
            "entity_type": "invitation",
            "entity_id": inv_id,
            "plan_id": std_plan["id"],
            "coupon_code": "PRANAYA10",
        },
    )
    assert po_res.status_code == 200
    po_data = po_res.json()["data"]
    assert po_data["discount_minor"] > 0

    sig = _sign_rzp(po_data["gateway_order_id"], "pay_mock_101", "rzp_test_mock_secret")
    verify = client.post(
        "/api/v1/payments/verify",
        headers=headers,
        json={
            "payment_order_id": po_data["payment_order_id"],
            "razorpay_order_id": po_data["gateway_order_id"],
            "razorpay_payment_id": "pay_mock_101",
            "razorpay_signature": sig,
        },
    )
    assert verify.status_code == 200

    # Publish succeeds
    pub = client.post(f"/api/v1/invitations/{inv_id}/publish", headers=headers)
    assert pub.status_code == 200
    slug = pub.json()["data"]["slug"]

    # QR & PDF export succeed
    assert client.get(f"/api/v1/invitations/{inv_id}/qr", headers=headers).status_code == 200
    pdf_res = client.get(f"/api/v1/invitations/{inv_id}/download-pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.content.startswith(b"%PDF")

    # WORKFLOW C: Add guest + CSV import + group contributor link
    g_res = client.post(
        f"/api/v1/invitations/{inv_id}/guests",
        headers=headers,
        json={"full_name": "Dr. Kavita Iyer", "category": "vip", "max_party_size": 3},
    )
    assert g_res.status_code == 200
    guest_token = g_res.json()["data"]["invite_token"]

    csv_data = b"full_name,email,category,max_party_size\nSuresh Kumar,suresh@example.com,friends,2\n"
    imp_res = client.post(
        f"/api/v1/invitations/{inv_id}/guests/import",
        headers=headers,
        files={"file": ("guests.csv", csv_data, "text/csv")},
    )
    assert imp_res.status_code == 200
    assert imp_res.json()["data"]["imported"] == 1

    # WORKFLOW B: Guest opens personalized invite (no login) -> RSVP -> Wish
    pub_view = client.get(f"/api/v1/public/invitations/{slug}?g={guest_token}")
    assert pub_view.status_code == 200
    assert pub_view.json()["data"]["personalized_guest"]["full_name"] == "Dr. Kavita Iyer"

    rsvp_res = client.post(
        f"/api/v1/public/rsvp/{guest_token}",
        json={
            "event_id": sw_data["events"][1]["id"],
            "respondent_name": "Dr. Kavita Iyer",
            "attendance_status": "attending",
            "guest_count": 3,
            "dietary_requirements": "Vegetarian",
        },
    )
    assert rsvp_res.status_code == 200

    wish_res = client.post(
        f"/api/v1/public/invitations/{slug}/wishes",
        json={"sender_name": "Dr. Kavita Iyer", "message": "Wishing you lifetime joy!"},
    )
    assert wish_res.status_code == 200

    # Customer analytics & exports
    analytics = client.get(f"/api/v1/invitations/{inv_id}/guest-analytics", headers=headers).json()["data"]
    assert analytics["total_invited"] == 2
    assert analytics["total_opened"] == 1
    assert analytics["confirmed"] == 1
    assert analytics["total_expected_attendees"] == 3

    assert client.get(f"/api/v1/invitations/{inv_id}/guests/export?format=csv", headers=headers).status_code == 200
    assert client.get(f"/api/v1/invitations/{inv_id}/guests/export?format=xlsx", headers=headers).status_code == 200


def test_workflows_d_e_f_video_order_webhook_and_admin(client, test_db, monkeypatch):
    db, _ = test_db
    run_seed(db)
    fake_gw = FakeRazorpayGateway("rzp_test_mock_secret", "rzp_test_webhook_secret")
    monkeypatch.setattr("app.api.v1.payments.get_payment_gateway", lambda: fake_gw)

    # Customer orders video
    cust = create_user_with_role(db, "bride@example.com", "BridePass123!", "customer")
    cust_login = client.post("/api/v1/auth/login", json={"email": "bride@example.com", "password": "BridePass123!"})
    cust_headers = {"Authorization": f"Bearer {cust_login.json()['data']['access_token']}"}

    videos = client.get("/api/v1/videos").json()["data"]
    assert len(videos) == 16
    target_video = videos[0]
    pkg_id = target_video["packages"][0]["id"]

    vo_res = client.post(
        "/api/v1/video-orders",
        headers=cust_headers,
        json={
            "video_template_id": target_video["id"],
            "pricing_id": pkg_id,
            "bride_name": "Nandini",
            "groom_name": "Vivek",
            "wedding_date": "2026-12-28",
            "preferred_language": "ml",
            "wedding_location": "Alappuzha, Kerala",
            "customer_email": "bride@example.com",
            "customer_whatsapp": "+919876543210",
        },
    )
    assert vo_res.status_code == 200
    vo = vo_res.json()["data"]
    vo_id = vo["id"]

    # Upload private customer photo with consent
    ph = client.post(
        f"/api/v1/video-orders/{vo_id}/photos",
        headers=cust_headers,
        files={"file": ("couple.png", b"\x89PNG\r\n\x1a\nrawcouplephoto", "image/png")},
        data={"photo_category": "couple", "consent_confirmed": "true"},
    )
    assert ph.status_code == 200

    # Payment order + Razorpay Webhook idempotency test
    po = client.post(
        "/api/v1/payments/create-order",
        headers=cust_headers,
        json={"entity_type": "video_order", "entity_id": vo_id},
    ).json()["data"]

    wh_payload = json.dumps(
        {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_wh_999",
                        "order_id": po["gateway_order_id"],
                        "amount": po["total_minor"],
                        "currency": "INR",
                        "method": "upi",
                    }
                }
            },
        }
    ).encode("utf-8")
    wh_sig = hmac.new(b"rzp_test_webhook_secret", wh_payload, hashlib.sha256).hexdigest()

    wh1 = client.post(
        "/api/v1/payments/webhooks/razorpay",
        content=wh_payload,
        headers={"X-Razorpay-Signature": wh_sig, "X-Razorpay-Event-Id": "evt_unique_1"},
    )
    assert wh1.status_code == 200
    assert wh1.json()["data"]["processed"] is True

    # Duplicate webhook is cleanly ignored
    wh2 = client.post(
        "/api/v1/payments/webhooks/razorpay",
        content=wh_payload,
        headers={"X-Razorpay-Signature": wh_sig, "X-Razorpay-Event-Id": "evt_unique_1"},
    )
    assert wh2.status_code == 200
    assert wh2.json()["data"]["idempotent"] is True

    # Verify customer RBAC cannot access admin routes
    assert client.get("/api/v1/admin/dashboard", headers=cust_headers).status_code == 403

    # WORKFLOW E: Admin logs in -> views dashboard -> produces & delivers final video -> checks audit & CSV report
    admin_user = create_user_with_role(db, "studioadmin@example.com", "AdminPass123!", "super_admin")
    admin_login = client.post("/api/v1/auth/login", json={"email": "studioadmin@example.com", "password": "AdminPass123!"})
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    dash = client.get("/api/v1/admin/dashboard", headers=admin_headers)
    assert dash.status_code == 200
    assert dash.json()["data"]["kpis"]["total_revenue_minor"] > 0

    st_upd = client.patch(
        f"/api/v1/admin/video-orders/{vo_id}/status",
        headers=admin_headers,
        json={"status": "in_production", "comment": "Assigned to senior motion artist"},
    )
    assert st_upd.status_code == 200

    deliv = client.post(
        f"/api/v1/admin/video-orders/{vo_id}/deliveries",
        headers=admin_headers,
        files={"file": ("final_master.mp4", b"\x00\x00\x00\x18ftypmp42fakevideo", "video/mp4")},
        data={"delivery_type": "final", "delivery_message": "Enjoy your 4K wedding invite!"},
    )
    assert deliv.status_code == 200
    assert deliv.json()["data"]["status"] == "delivered"

    # Customer sees final delivery + signed download URL
    cust_vo = client.get(f"/api/v1/video-orders/{vo_id}", headers=cust_headers).json()["data"]
    assert cust_vo["status"] == "delivered"
    assert len(cust_vo["deliveries"]) == 1

    # Audit logs & CSV revenue report
    audits = client.get("/api/v1/admin/audit-logs", headers=admin_headers).json()["data"]
    assert any(a["action"] == "video_order.status_update" for a in audits)
    csv_rep = client.get("/api/v1/admin/reports/revenue?format=csv", headers=admin_headers)
    assert csv_rep.status_code == 200
    assert b"Order Ref" in csv_rep.content
