"""Background Celery tasks: media optimization, PDF/MP4 generation, FFmpeg, emails, WhatsApp, reminders."""

from datetime import datetime, timezone
import io
from pathlib import Path
import shutil
import subprocess
import tempfile
import uuid

from PIL import Image
import qrcode
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from sqlalchemy import select

from app.core.database import SessionLocal
from app.integrations.notifications import get_email_provider, get_whatsapp_provider
from app.integrations.storage import get_storage_provider
from app.models import EmailLog, Invitation, Notification, WhatsAppLog
from app.workers.celery_app import celery_app


@celery_app.task(bind=True, max_retries=3, default_retry_delay=30)
def send_email_task(self, log_id: str, to_email: str, subject: str, html_body: str) -> dict:
    db = SessionLocal()
    try:
        provider = get_email_provider()
        msg_id = provider.send_email(to_email=to_email, subject=subject, html_body=html_body)
        parsed_id = uuid.UUID(str(log_id))
        log = db.get(EmailLog, parsed_id)
        if log:
            log.status = "sent"
            log.provider_message_id = msg_id
            db.commit()
        return {"status": "sent", "message_id": msg_id}
    except Exception as exc:
        log = db.get(EmailLog, uuid.UUID(str(log_id)))
        if log:
            log.status = "failed"
            log.error_message = str(exc)
            db.commit()
        raise self.retry(exc=exc)
    finally:
        db.close()


@celery_app.task(bind=True, max_retries=2, default_retry_delay=20)
def send_whatsapp_task(
    self, log_id: str, to_phone: str, template_name: str, variables: list[str]
) -> dict:
    db = SessionLocal()
    try:
        provider = get_whatsapp_provider()
        res = provider.send_template_message(
            to_phone=to_phone, template_name=template_name, variables=variables
        )
        log = db.get(WhatsAppLog, uuid.UUID(str(log_id)))
        if log:
            log.status = res["status"]
            log.provider_message_id = res.get("message_id")
            db.commit()
        return res
    except Exception as exc:
        log = db.get(WhatsAppLog, uuid.UUID(str(log_id)))
        if log:
            log.status = "failed"
            log.error_message = str(exc)
            db.commit()
        raise self.retry(exc=exc)
    finally:
        db.close()


@celery_app.task
def optimize_uploaded_image(bucket_kind: str, storage_key: str, max_width: int = 1920) -> dict:
    """Create optimized WebP thumbnail alongside uploaded invitation image."""
    storage = get_storage_provider()
    raw = storage.read_bytes(bucket_kind, storage_key)
    img = Image.open(io.BytesIO(raw))
    img = img.convert("RGB")
    if img.width > max_width:
        ratio = max_width / float(img.width)
        img = img.resize((max_width, int(img.height * ratio)), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=84)
    thumb_key = f"{storage_key.rsplit('.', 1)[0]}_opt.webp"
    storage.upload_bytes(
        bucket_kind=bucket_kind,
        key=thumb_key,
        data=buf.getvalue(),
        content_type="image/webp",
    )
    return {"optimized_key": thumb_key, "width": img.width, "height": img.height}


def render_invitation_pdf_bytes(
    *,
    title: str,
    bride_name: str,
    groom_name: str,
    wedding_date_str: str,
    wording: str,
    events: list[dict],
    share_url: str,
) -> bytes:
    """Generate luxury A4 invitation keepsake PDF with embedded share QR."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4

    # Deep Forest Green border & Warm Ivory card tone
    c.setFillColorRGB(0.973, 0.961, 0.937)
    c.rect(0, 0, width, height, stroke=0, fill=1)
    c.setStrokeColorRGB(0.09, 0.247, 0.208)
    c.setLineWidth(3)
    c.rect(16 * mm, 16 * mm, width - 32 * mm, height - 32 * mm, stroke=1, fill=0)
    c.setStrokeColorRGB(0.776, 0.651, 0.42)
    c.setLineWidth(1)
    c.rect(19 * mm, 19 * mm, width - 38 * mm, height - 38 * mm, stroke=1, fill=0)

    c.setFillColorRGB(0.09, 0.247, 0.208)
    c.setFont("Times-Bold", 14)
    c.drawCentredString(width / 2, height - 36 * mm, "WEDDING INVITATION")

    c.setFont("Times-Bold", 28)
    c.drawCentredString(width / 2, height - 56 * mm, f"{bride_name}  &  {groom_name}")

    c.setFillColorRGB(0.45, 0.38, 0.25)
    c.setFont("Times-Italic", 13)
    c.drawCentredString(width / 2, height - 67 * mm, wedding_date_str or title)

    c.setFillColorRGB(0.16, 0.17, 0.16)
    c.setFont("Times-Roman", 11)
    y = height - 86 * mm
    for line in (wording or "Together with our families, we joyfully invite you to celebrate our union.").split("\n"):
        c.drawCentredString(width / 2, y, line[:90])
        y -= 6 * mm

    y -= 8 * mm
    c.setFont("Times-Bold", 13)
    c.setFillColorRGB(0.09, 0.247, 0.208)
    c.drawCentredString(width / 2, y, "Celebration Schedule")
    y -= 10 * mm

    c.setFont("Times-Roman", 10.5)
    c.setFillColorRGB(0.16, 0.17, 0.16)
    for ev in events[:6]:
        line = f"{ev.get('event_name', '')} — {ev.get('event_date', '')} {ev.get('start_time', '')} | {ev.get('venue_name', '')}"
        c.drawCentredString(width / 2, y, line[:92])
        y -= 7 * mm

    # QR code pointing to interactive invitation
    qr_img = qrcode.make(share_url)
    qr_buf = io.BytesIO()
    qr_img.save(qr_buf, format="PNG")
    qr_buf.seek(0)
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
        tmp.write(qr_buf.read())
        tmp_path = tmp.name
    try:
        c.drawImage(tmp_path, (width - 36 * mm) / 2, 32 * mm, width=36 * mm, height=36 * mm)
    finally:
        Path(tmp_path).unlink(missing_ok=True)

    c.setFont("Helvetica", 8.5)
    c.drawCentredString(width / 2, 26 * mm, f"Scan for live map, RSVP & wishes: {share_url}")
    c.showPage()
    c.save()
    return buf.getvalue()


@celery_app.task
def generate_invitation_mp4_task(invitation_id: str, output_key: str) -> dict:
    """Render portrait invitation slide video with FFmpeg when available."""
    if not shutil.which("ffmpeg"):
        return {
            "status": "skipped_ffmpeg_missing",
            "detail": "FFmpeg binary unavailable in current host environment.",
            "output_key": output_key,
        }

    storage = get_storage_provider()
    with tempfile.TemporaryDirectory() as tmpdir:
        slide_path = Path(tmpdir) / "slide.png"
        out_path = Path(tmpdir) / "invite.mp4"
        img = Image.new("RGB", (1080, 1920), color=(248, 245, 239))
        img.save(slide_path, format="PNG")
        cmd = [
            "ffmpeg",
            "-y",
            "-loop",
            "1",
            "-i",
            str(slide_path),
            "-t",
            "6",
            "-vf",
            "scale=1080:1920,format=yuv420p",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            str(out_path),
        ]
        subprocess.run(cmd, check=True, capture_output=True)
        storage.upload_bytes(
            bucket_kind="private",
            key=output_key,
            data=out_path.read_bytes(),
            content_type="video/mp4",
        )
    return {"status": "completed", "output_key": output_key}


@celery_app.task
def transcode_video_preview_task(bucket_kind: str, source_key: str, target_key: str) -> dict:
    """Transcode uploaded customer or studio video into web-optimized H.264 MP4."""
    if not shutil.which("ffmpeg"):
        return {"status": "skipped_ffmpeg_missing", "source_key": source_key}
    storage = get_storage_provider()
    data = storage.read_bytes(bucket_kind, source_key)
    with tempfile.TemporaryDirectory() as tmpdir:
        src = Path(tmpdir) / "src.mp4"
        dst = Path(tmpdir) / "dst.mp4"
        src.write_bytes(data)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(src),
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-crf",
                "23",
                "-movflags",
                "+faststart",
                str(dst),
            ],
            check=True,
            capture_output=True,
        )
        storage.upload_bytes(
            bucket_kind=bucket_kind,
            key=target_key,
            data=dst.read_bytes(),
            content_type="video/mp4",
        )
    return {"status": "completed", "target_key": target_key}


@celery_app.task
def send_scheduled_wedding_reminders() -> dict:
    """Send reminders for upcoming published invitations within 7 days."""
    db = SessionLocal()
    try:
        today = datetime.now(timezone.utc).date()
        invites = db.scalars(
            select(Invitation).where(
                Invitation.status == "published",
                Invitation.deleted_at.is_(None),
                Invitation.wedding_date.is_not(None),
            )
        ).all()
        notified = 0
        for inv in invites:
            if inv.wedding_date and 0 <= (inv.wedding_date - today).days <= 7:
                db.add(
                    Notification(
                        user_id=inv.user_id,
                        title="Upcoming Wedding Week Reminder",
                        body=f"Your wedding invitation '{inv.title}' is live for guests.",
                        category="reminder",
                        action_url=f"/dashboard/invitations/{inv.id}",
                    )
                )
                notified += 1
        db.commit()
        return {"reminded": notified}
    finally:
        db.close()


@celery_app.task
def expire_lapsed_invitations() -> dict:
    """Mark published invitations past expires_at as expired."""
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        invites = db.scalars(
            select(Invitation).where(
                Invitation.status == "published",
                Invitation.expires_at.is_not(None),
                Invitation.expires_at < now,
            )
        ).all()
        for inv in invites:
            inv.status = "expired"
        db.commit()
        return {"expired": len(invites)}
    finally:
        db.close()
