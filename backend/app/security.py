"""Autenticazione delle API di amministrazione e limite di richieste per IP."""

from __future__ import annotations

import secrets
import threading
import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import settings

_bearer = HTTPBearer(auto_error=False)


def require_admin(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> None:
    if not settings.admin_token:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "API di amministrazione disattivate: imposta ADMIN_TOKEN.")
    if credentials is None or not secrets.compare_digest(credentials.credentials, settings.admin_token):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token non valido.", headers={"WWW-Authenticate": "Bearer"})


def client_ip(request: Request) -> str:
    # dietro un proxy (Nginx, Caddy...) avviare uvicorn con --proxy-headers per avere l'IP reale
    return request.client.host if request.client else "unknown"


class RateLimiter:
    """Finestra scorrevole in memoria. Adatta a un solo processo: con più istanze serve Redis o simili."""

    def __init__(self, per_minute: int) -> None:
        self.per_minute = per_minute
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def __call__(self, request: Request) -> None:
        if self.per_minute <= 0:
            return
        key = f"{request.url.path}:{client_ip(request)}"
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] > 60:
                hits.popleft()
            if len(hits) >= self.per_minute:
                retry = int(60 - (now - hits[0])) + 1
                raise HTTPException(
                    status.HTTP_429_TOO_MANY_REQUESTS,
                    "Troppe richieste, riprova tra poco.",
                    headers={"Retry-After": str(retry)},
                )
            hits.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limit = RateLimiter(settings.rate_limit_per_minute)
