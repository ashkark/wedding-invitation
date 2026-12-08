"""Redis-backed sliding-window rate limiter with safe in-memory fallback."""

from collections import defaultdict, deque
import time
from typing import Callable

from fastapi import HTTPException, Request, status

from app.core.config import get_settings

_memory_buckets: dict[str, deque[float]] = defaultdict(deque)
_redis_client = None


def _get_redis():
    global _redis_client
    if _redis_client is not None:
        return _redis_client
    settings = get_settings()
    try:
        import redis

        client = redis.from_url(settings.REDIS_URL, socket_connect_timeout=0.5)
        client.ping()
        _redis_client = client
    except Exception:
        _redis_client = False
    return _redis_client


def rate_limit(scope: str, max_requests: int = 20, window_seconds: int = 60) -> Callable:
    """FastAPI dependency enforcing per-IP sliding-window limits."""

    async def _limiter(request: Request) -> None:
        settings = get_settings()
        if not settings.RATE_LIMIT_ENABLED:
            return
        client_ip = request.client.host if request.client else "unknown"
        key = f"rl:{scope}:{client_ip}"
        now = time.time()
        redis_conn = _get_redis()

        if redis_conn:
            try:
                pipe = redis_conn.pipeline()
                pipe.zremrangebyscore(key, 0, now - window_seconds)
                pipe.zadd(key, {str(now): now})
                pipe.zcard(key)
                pipe.expire(key, window_seconds)
                _, _, count, _ = pipe.execute()
                if count > max_requests:
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail="Too many requests. Please wait a moment and try again.",
                    )
                return
            except HTTPException:
                raise
            except Exception:
                pass

        bucket = _memory_buckets[key]
        cutoff = now - window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
            )
        bucket.append(now)

    return _limiter
