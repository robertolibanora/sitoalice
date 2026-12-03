import os
import tempfile
from pathlib import Path

# configurazione di test PRIMA di importare l'app
_tmp = Path(tempfile.mkdtemp(prefix="dsg-test-"))
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp / 'test.db'}"
os.environ["ADMIN_TOKEN"] = "test-admin-token"
os.environ["SMTP_HOST"] = ""
os.environ["RATE_LIMIT_PER_MINUTE"] = "1000"
_static = _tmp / "dist"
(_static / "assets").mkdir(parents=True)
(_static / "index.html").write_text("<!doctype html><title>app</title>", encoding="utf-8")
(_static / "assets" / "app.js").write_text("console.log(1)", encoding="utf-8")
(_static / ".env").write_text("SEGRETO=1", encoding="utf-8")
os.environ["STATIC_DIR"] = str(_static)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.security import rate_limit  # noqa: E402
from app.seed import seed  # noqa: E402

ADMIN = {"Authorization": "Bearer test-admin-token"}


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    rate_limit.reset()
    with TestClient(app) as c:
        yield c


def customer(**over):
    data = {"firstName": "Mario", "lastName": "Rossi", "email": "mario@esempio.it", "phone": "333 1234567"}
    data.update(over)
    return data


def address(**over):
    data = {"street": "Via Roma 1", "city": "Torino", "zip": "10100", "province": "to"}
    data.update(over)
    return data


def order_payload(items, **over):
    data = {
        "customer": customer(),
        "shippingAddress": address(),
        "items": items,
        "paymentMethod": "bonifico",
        "termsAccepted": True,
    }
    data.update(over)
    return data
