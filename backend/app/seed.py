"""Importa categorie e prodotti da data/products.json nel database.

    python -m app.seed            # aggiunge solo ciò che manca (non tocca prezzi e magazzino esistenti)
    python -m app.seed --update   # aggiorna anche i prodotti già presenti
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import SITE_DIR
from .db import SessionLocal, init_db
from .models import Category, Product

DEFAULT_FILE = SITE_DIR / "data" / "products.json"


def seed(db: Session, path: Path = DEFAULT_FILE, update_existing: bool = False) -> tuple[int, int]:
    data = json.loads(path.read_text(encoding="utf-8"))
    added = updated = 0

    for pos, c in enumerate(data.get("categories", [])):
        cat = db.get(Category, c["id"])
        if cat is None:
            db.add(Category(id=c["id"], name=c["name"], position=pos))
        elif update_existing:
            cat.name, cat.position = c["name"], pos
    db.flush()

    for pos, p in enumerate(data.get("products", [])):
        fields = dict(
            sku=p["sku"],
            name=p["name"],
            category_id=p["category"],
            price=int(p["price"]),
            description=p.get("description", ""),
            image=p.get("image", ""),
            stock=int(p.get("stock", 0)),
            shippable=bool(p.get("shippable", True)),
            position=pos,
        )
        product = db.get(Product, p["id"])
        if product is None:
            db.add(Product(id=p["id"], **fields))
            added += 1
        elif update_existing:
            for k, v in fields.items():
                setattr(product, k, v)
            updated += 1

    db.commit()
    return added, updated


def seed_if_empty(db: Session) -> None:
    if db.scalar(select(Product.id).limit(1)) is None and DEFAULT_FILE.is_file():
        seed(db)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--file", type=Path, default=DEFAULT_FILE)
    parser.add_argument("--update", action="store_true", help="aggiorna anche i prodotti già presenti")
    args = parser.parse_args()
    init_db()
    with SessionLocal() as db:
        added, updated = seed(db, args.file, args.update)
    print(f"Prodotti aggiunti: {added}, aggiornati: {updated}")


if __name__ == "__main__":
    main()
