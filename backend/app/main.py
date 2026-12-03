"""Applicazione FastAPI: API del negozio + (facoltativo) il sito statico.

Avvio in sviluppo:   uvicorn app.main:app --reload
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import PurePosixPath

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.staticfiles import StaticFiles

from .config import settings
from .db import SessionLocal, init_db
from .routers import admin, public
from .seed import seed_if_empty

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with SessionLocal() as db:
        seed_if_empty(db)
    yield


app = FastAPI(
    title="Delta Solar Glass API",
    version="1.0.0",
    lifespan=lifespan,
    # la documentazione interattiva resta solo in sviluppo
    docs_url=None if settings.is_production else "/api/docs",
    redoc_url=None,
    openapi_url=None if settings.is_production else "/api/openapi.json",
)

if settings.cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST", "PATCH", "PUT"],
        allow_headers=["Content-Type", "Authorization"],
    )


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("X-Frame-Options", "DENY")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


# messaggi in italiano per il campo (ultima parte del percorso); per gli altri resta quello di Pydantic
FIELD_MESSAGES = {
    "nome": "Inserisci il nome.",
    "cognome": "Inserisci il cognome.",
    "firstName": "Inserisci il nome.",
    "lastName": "Inserisci il cognome.",
    "email": "Inserisci un indirizzo email valido.",
    "telefono": "Inserisci un numero di telefono valido.",
    "phone": "Inserisci un numero di telefono valido.",
    "localita": "Inserisci la località.",
    "street": "Inserisci via e numero civico.",
    "city": "Inserisci la città.",
    "zip": "Il CAP deve avere 5 cifre.",
    "province": "Usa la sigla di 2 lettere (es. MI).",
    "qty": "Quantità non valida.",
    "items": "Il carrello è vuoto o contiene troppi prodotti.",
}


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, exc: RequestValidationError):
    """Errori di validazione in un formato semplice da mostrare nel sito: {campo: messaggio}."""
    errors: dict[str, str] = {}
    for err in exc.errors():
        loc = [str(p) for p in err["loc"] if p not in ("body", "query", "path")]
        msg = err["msg"].removeprefix("Value error, ")
        if loc and loc[-1] in FIELD_MESSAGES:
            msg = FIELD_MESSAGES[loc[-1]]
        errors.setdefault(".".join(loc) or "_", msg)
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content={"detail": "Alcuni dati non sono validi.", "errors": errors},
    )


app.include_router(public.router)
app.include_router(admin.router)


class SiteFiles(StaticFiles):
    """Serve il frontend React compilato.

    - solo file pubblici: mai file nascosti, cartelle riservate o estensioni non previste;
    - gli indirizzi dell'app (/negozio, /checkout...) ricevono index.html: ci pensa React Router;
    - un indirizzo /api/... inesistente resta un 404 JSON, non diventa una pagina.
    """

    BLOCKED_DIRS = {"backend", "generated_images", "node_modules", "api"}
    ALLOWED_EXT = {".html", ".css", ".js", ".mjs", ".json", ".webp", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".gif", ".avif", ".woff", ".woff2", ".txt", ".xml", ".webmanifest", ".map"}

    async def get_response(self, path: str, scope):
        parts = PurePosixPath(path).parts
        suffix = PurePosixPath(path).suffix.lower()
        if any(p.startswith(".") for p in parts) or (parts and parts[0] in self.BLOCKED_DIRS) or (suffix and suffix not in self.ALLOWED_EXT):
            raise StarletteHTTPException(status_code=404)
        try:
            response = await super().get_response(path, scope)
        except StarletteHTTPException as exc:
            if exc.status_code != 404 or suffix:
                raise
            response = await super().get_response("index.html", scope)
            suffix = ".html"
        # index.html non va in cache, così dopo un aggiornamento i visitatori ricevono subito la nuova versione;
        # i file in assets/ hanno nomi con impronta e possono restare in cache a lungo
        if path.startswith("assets/"):
            response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        elif suffix in ("", ".html"):
            response.headers["Cache-Control"] = "no-cache"
        return response


@app.api_route("/api/{rest:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"], include_in_schema=False)
async def api_not_found(rest: str):
    return JSONResponse({"detail": "Endpoint non trovato."}, status_code=404)


if settings.serve_static and settings.static_dir.is_dir():
    app.mount("/", SiteFiles(directory=settings.static_dir, html=True), name="site")
elif settings.serve_static:
    logging.getLogger("deltasolarglass").warning(
        "Frontend non trovato in %s: esegui 'npm run build' in frontend/ (le API funzionano comunque).", settings.static_dir
    )
