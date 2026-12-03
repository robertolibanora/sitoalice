"""API di amministrazione: ordini, richieste di contatto, prodotti.

Tutte richiedono l'header  Authorization: Bearer <ADMIN_TOKEN>.
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import CONTACT_STATUSES, ORDER_STATUSES, Category, ContactRequest, Order, Product
from ..schemas import (
    ContactAdminOut,
    ContactStatusIn,
    OrderAdminOut,
    OrderStatusIn,
    Page,
    ProductAdminOut,
    ProductPatch,
    ProductUpsert,
)
from ..security import require_admin

router = APIRouter(prefix="/api/admin", tags=["amministrazione"], dependencies=[Depends(require_admin)])


def _page(db: Session, stmt, limit: int, offset: int):
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    items = db.scalars(stmt.limit(limit).offset(offset)).all()
    return {"items": items, "total": total, "limit": limit, "offset": offset}


# ---------- Ordini ----------
@router.get("/orders", response_model=Page[OrderAdminOut])
def list_orders(
    db: Session = Depends(get_db),
    status_: Literal[ORDER_STATUSES] | None = Query(None, alias="status"),  # type: ignore[valid-type]
    q: str | None = Query(None, description="Cerca per codice, email o cognome"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    stmt = select(Order).order_by(Order.created_at.desc())
    if status_:
        stmt = stmt.where(Order.status == status_)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(Order.code.ilike(like) | Order.email.ilike(like) | Order.last_name.ilike(like))
    return _page(db, stmt, limit, offset)


@router.get("/orders/{code}", response_model=OrderAdminOut)
def get_order(code: str, db: Session = Depends(get_db)):
    return _order_or_404(db, code)


@router.patch("/orders/{code}", response_model=OrderAdminOut)
def set_order_status(code: str, payload: OrderStatusIn, db: Session = Depends(get_db)):
    order = _order_or_404(db, code)
    if order.status == "annullato" and payload.status != "annullato":
        raise HTTPException(status.HTTP_409_CONFLICT, "Un ordine annullato non può essere riaperto.")
    if payload.status == "annullato" and order.status != "annullato":
        # annullando l'ordine i pezzi tornano disponibili
        for item in order.items:
            db.execute(update(Product).where(Product.id == item.product_id).values(stock=Product.stock + item.qty))
    order.status = payload.status
    db.commit()
    return order


def _order_or_404(db: Session, code: str) -> Order:
    order = db.scalar(select(Order).where(Order.code == code.upper()))
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ordine non trovato.")
    return order


# ---------- Richieste di contatto ----------
@router.get("/contacts", response_model=Page[ContactAdminOut])
def list_contacts(
    db: Session = Depends(get_db),
    status_: Literal[CONTACT_STATUSES] | None = Query(None, alias="status"),  # type: ignore[valid-type]
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    stmt = select(ContactRequest).order_by(ContactRequest.created_at.desc())
    if status_:
        stmt = stmt.where(ContactRequest.status == status_)
    return _page(db, stmt, limit, offset)


@router.patch("/contacts/{contact_id}", response_model=ContactAdminOut)
def set_contact_status(contact_id: int, payload: ContactStatusIn, db: Session = Depends(get_db)):
    contact = db.get(ContactRequest, contact_id)
    if not contact:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Richiesta non trovata.")
    contact.status = payload.status
    db.commit()
    return contact


# ---------- Prodotti ----------
@router.get("/products", response_model=list[ProductAdminOut])
def list_products(db: Session = Depends(get_db)):
    return db.scalars(select(Product).order_by(Product.position, Product.name)).all()


@router.put("/products/{product_id}", response_model=ProductAdminOut)
def upsert_product(product_id: str, payload: ProductUpsert, db: Session = Depends(get_db)):
    if not db.get(Category, payload.category):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"Categoria «{payload.category}» inesistente.")
    clash = db.scalar(select(Product).where(Product.sku == payload.sku, Product.id != product_id))
    if clash:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Lo SKU {payload.sku} è già usato da «{clash.name}».")
    product = db.get(Product, product_id) or Product(id=product_id)
    data = payload.model_dump()
    product.category_id = data.pop("category")
    for key, value in data.items():
        setattr(product, key, value)
    db.add(product)
    db.commit()
    return product


@router.patch("/products/{product_id}", response_model=ProductAdminOut)
def patch_product(product_id: str, payload: ProductPatch, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Prodotto non trovato.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    db.commit()
    return product
