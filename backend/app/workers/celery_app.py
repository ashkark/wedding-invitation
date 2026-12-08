"""Celery application instance and beat schedule configuration."""

from celery import Celery
from celery.schedules import crontab

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "pranaya_workers",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.workers.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_always_eager=settings.APP_ENV == "test",
    beat_schedule={
        "daily-wedding-reminders": {
            "task": "app.workers.tasks.send_scheduled_wedding_reminders",
            "schedule": crontab(hour=3, minute=30),  # 09:00 IST
        },
        "expire-lapsed-invitations": {
            "task": "app.workers.tasks.expire_lapsed_invitations",
            "schedule": crontab(hour=1, minute=0),
        },
    },
)
