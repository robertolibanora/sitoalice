"""API pubbliche usate dal sito: catalogo, richieste di contatto, ordini."""

from __future__ import annotations

import logging
import secrets
import string
from collections import Counter
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..models import Category, ContactRequest, Order, OrderItem, Product
from ..notify import notify_new_contact, notify_new_order
from ..pricing import PricedLine, compute_totals
from ..schemas import CatalogOut, ContactAck, ContactIn, OrderCreated, OrderIn, OrderItemOut, ShippingOut, TotalsOut
from ..security import client_ip, rate_limit

log = logging.getLogger("deltasolarglass.api")
router = APIRouter(prefix="/api", tags=["pubblico"])

_CODE_ALPHABET = string.ascii_uppercase + string.digits


def _reject_bots(honeypot: str) -> None:
    if honeypot:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Richiesta non valida.")


@router.get("/health", tags=["sistema"])
def health(db: Session = Depends(get_db)) -> dict:
    db.execute(select(1))
    return {"status": "ok"}


@router.get("/catalog", response_model=CatalogOut)
def catalog(db: Session = Depends(get_db)) -> CatalogOut:
    categories = db.scalars(select(Category).order_by(Category.position, Category.name)).all()
    products = db.scalars(select(Product).where(Product.active.is_(True)).order_by(Product.position, Product.name)).all()
    return CatalogOut(
        categories=[{"id": c.id, "name": c.name} for c in categories],
        products=products,
        shipping=ShippingOut(flat=settings.shipping_flat, freeFrom=settings.shipping_free_from),
        vatRate=settings.vat_rate,
        paymentMethods=list(settings.payment_methods),
    )


@router.post("/contacts", response_model=ContactAck, status_code=status.HTTP_201_CREATED, dependencies=[Depends(rate_limit)])
def create_contact(payload: ContactIn, request: Request, background: BackgroundTasks, db: Session = Depends(get_db)) -> ContactAck:
    _reject_bots(payload.website)
    contact = ContactRequest(
        first_name=payload.nome,
        last_name=payload.cognome,
        email=str(payload.email),
        phone=payload.telefono,
        location=payload.localita,
        notes=payload.note,
        privacy_accepted_at=datetime.now(timezone.utc),
        client_ip=client_ip(request),
    )
    db.add(contact)
    db.commit()
    background.add_task(notify_new_contact, contact)
    return ContactAck(id=contact.id)


@router.post("/orders", response_model=OrderCreated, status_code=status.HTTP_201_CREATED, dependencies=[Depends(rate_limit)])
def create_order(payload: OrderIn, request: Request, background: BackgroundTasks, db: Session = Depends(get_db)) -> OrderCreated:
    _reject_bots(payload.website)

    if payload.paymentMethod not in settings.payment_methods:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Metodo di pagamento non disponibile.")

    # righe duplicate dello stesso prodotto vengono sommate
    wanted = Counter()
    for item in payload.items:
        wanted[item.id] += item.qty
    if sum(wanted.values()) > settings.max_items_per_order:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Troppi articoli in un solo ordine: contattaci.")

    products = {
        p.id: p
        for p in db.scalars(select(Product).where(Product.id.in_(wanted), Product.active.is_(True))).all()
    }
    missing = [pid for pid in wanted if pid not in products]
    if missing:
        raise HTTPException(status.HTTP_409_CONFLICT, {"message": "Alcuni prodotti non sono più disponibili.", "products": missing})

    lines = [
        PricedLine(product_id=p.id, sku=p.sku, name=p.name, unit_price=p.price, qty=wanted[p.id], shippable=p.shippable)
        for p in (products[pid] for pid in wanted)
    ]
    totals = compute_totals(lines, settings)

    address = payload.shippingAddress
    if totals.needs_shipping and address is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Serve l'indirizzo di consegna.")
    if not totals.needs_shipping:
        address = None

    try:
        # scalo il magazzino con un aggiornamento condizionato: se due clienti comprano
        # l'ultimo pezzo nello stesso momento, solo uno dei due ci riesce
        for line in lines:
            result = db.execute(
                update(Product)
                .where(Product.id == line.product_id, Product.stock >= line.qty)
                .values(stock=Product.stock - line.qty)
            )
            if result.rowcount != 1:
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    {"message": f"Disponibilità insufficiente per «{line.name}».", "products": [line.product_id]},
                )

        order = Order(
            code=_new_code(db),
            first_name=payload.customer.firstName,
            last_name=payload.customer.lastName,
            email=str(payload.customer.email),
            phone=payload.customer.phone,
            ship_street=address.street if address else None,
            ship_city=address.city if address else None,
            ship_zip=address.zip if address else None,
            ship_province=address.province if address else None,
            ship_country=address.country if address else None,
            payment_method=payload.paymentMethod,
            notes=payload.notes,
            subtotal=totals.subtotal,
            shipping=totals.shipping,
            vat=totals.vat,
            total=totals.total,
            terms_accepted_at=datetime.now(timezone.utc),
            client_ip=client_ip(request),
            items=[
                OrderItem(
                    product_id=line.product_id,
                    sku=line.sku,
                    name=line.name,
                    unit_price=line.unit_price,
                    qty=line.qty,
                    line_total=line.line_total,
                )
                for line in lines
            ],
        )
        db.add(order)
        db.commit()
    except Exception:
        db.rollback()
        raise

    log.info("Nuovo ordine %s (%s centesimi)", order.code, order.total)
    background.add_task(notify_new_order, order)
    return OrderCreated(
        orderId=order.code,
        status=order.status,
        totals=TotalsOut(subtotal=order.subtotal, shipping=order.shipping, vat=order.vat, total=order.total),
        items=[OrderItemOut.model_validate(i) for i in order.items],
    )


def _new_code(db: Session) -> str:
    for _ in range(10):
        code = "DSG-" + "".join(secrets.choice(_CODE_ALPHABET) for _ in range(8))
        if db.scalar(select(Order.id).where(Order.code == code)) is None:
            return code
    raise IntegrityError("generazione codice ordine", None, Exception("collisioni ripetute"))
