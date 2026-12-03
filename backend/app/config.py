"""Configurazione letta dalle variabili d'ambiente (vedi .env.example)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
SITE_DIR = BACKEND_DIR.parent


def _load_dotenv(path: Path) -> None:
    """Legge un file .env semplice (CHIAVE=valore) senza dipendenze esterne.
    Le variabili già presenti nell'ambiente hanno la precedenza."""
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv(BACKEND_DIR / ".env")


def _bool(name: str, default: bool) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "si", "sì", "on"}


def _int(name: str, default: int) -> int:
    return int(os.getenv(name, default))


def _list(name: str) -> list[str]:
    return [v.strip() for v in os.getenv(name, "").split(",") if v.strip()]


@dataclass(frozen=True)
class Settings:
    env: str = field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    database_url: str = field(default_factory=lambda: os.getenv("DATABASE_URL", f"sqlite:///{BACKEND_DIR / 'data' / 'shop.db'}"))

    # Token per le API di amministrazione (header "Authorization: Bearer <token>").
    # Vuoto = API di amministrazione disattivate.
    admin_token: str = field(default_factory=lambda: os.getenv("ADMIN_TOKEN", ""))

    # Il backend serve anche il sito (frontend React compilato), così basta un solo processo.
    serve_static: bool = field(default_factory=lambda: _bool("SERVE_STATIC", True))
    # cartella del frontend React compilato (npm run build)
    static_dir: Path = field(default_factory=lambda: Path(os.getenv("STATIC_DIR", str(SITE_DIR / "frontend" / "dist"))))

    # Origini ammesse per CORS, solo se sito e API stanno su domini diversi.
    cors_origins: list[str] = field(default_factory=lambda: _list("CORS_ORIGINS"))

    # Regole del negozio (importi in centesimi). Sono la fonte di verità: il sito le legge da /api/catalog.
    shipping_flat: int = field(default_factory=lambda: _int("SHIPPING_FLAT_CENTS", 690))
    shipping_free_from: int = field(default_factory=lambda: _int("SHIPPING_FREE_FROM_CENTS", 9900))
    vat_rate: float = field(default_factory=lambda: float(os.getenv("VAT_RATE", "0.22")))
    payment_methods: tuple[str, ...] = ("bonifico", "contanti")
    max_items_per_order: int = 50

    # Limite di richieste per IP sugli endpoint pubblici in scrittura.
    rate_limit_per_minute: int = field(default_factory=lambda: _int("RATE_LIMIT_PER_MINUTE", 10))

    # Notifiche email (facoltative): se SMTP_HOST è vuoto le notifiche vanno solo nel log.
    smtp_host: str = field(default_factory=lambda: os.getenv("SMTP_HOST", ""))
    smtp_port: int = field(default_factory=lambda: _int("SMTP_PORT", 587))
    smtp_user: str = field(default_factory=lambda: os.getenv("SMTP_USER", ""))
    smtp_password: str = field(default_factory=lambda: os.getenv("SMTP_PASSWORD", ""))
    smtp_from: str = field(default_factory=lambda: os.getenv("SMTP_FROM", ""))
    notify_to: str = field(default_factory=lambda: os.getenv("NOTIFY_TO", ""))

    @property
    def is_production(self) -> bool:
        return self.env == "production"


settings = Settings()
