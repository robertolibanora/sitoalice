"""Schemi Pydantic: validano tutto ciò che entra e definiscono ciò che esce dalle API.

I nomi dei campi in ingresso coincidono con quelli già inviati dal sito
(modulo contatti in italiano, checkout in inglese), così il frontend non va riscritto.
"""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator

from .models import CONTACT_STATUSES, ORDER_STATUSES

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=80)]
Phone = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\+?[\d\s.\-/()]{6,20}$")]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Lenient(BaseModel):
    # il sito invia anche campi informativi (es. prezzi calcolati nel browser): vengono ignorati
    model_config = ConfigDict(extra="ignore")


# ---------- Catalogo ----------
class CategoryOut(BaseModel):
    id: str
    name: str


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    sku: str
    name: str
    category: str = Field(validation_alias="category_id")
    price: int
    description: str
    image: str
    stock: int
    shippable: bool


class ShippingOut(BaseModel):
    flat: int
    freeFrom: int


class CatalogOut(BaseModel):
    categories: list[CategoryOut]
    products: list[ProductOut]
    shipping: ShippingOut
    vatRate: float
    paymentMethods: list[str]


# ---------- Contatti ----------
class ContactIn(Lenient):
    nome: Name
    cognome: Name
    email: EmailStr
    telefono: Phone
    localita: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=200)]
    note: ShortText = ""
    privacy: bool
    website: str = ""  # campo trappola anti-spam: invisibile alle persone, i bot lo compilano

    @field_validator("privacy")
    @classmethod
    def must_accept(cls, v: bool) -> bool:
        if not v:
            raise ValueError("È necessario accettare il trattamento dei dati.")
        return v


class ContactAck(BaseModel):
    ok: bool = True
    id: int


# ---------- Ordini ----------
class CustomerIn(Lenient):
    firstName: Name
    lastName: Name
    email: EmailStr
    phone: Phone


class AddressIn(Lenient):
    street: Annotated[str, StringConstraints(strip_whitespace=True, min_length=4, max_length=200)]
    city: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
    zip: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\d{5}$")]
    province: Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[A-Za-z]{2}$")]
    country: Literal["IT"] = "IT"


class OrderItemIn(Lenient):
    id: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    qty: int = Field(ge=1, le=99)


class OrderIn(Lenient):
    customer: CustomerIn
    shippingAddress: AddressIn | None = None
    items: list[OrderItemIn] = Field(min_length=1, max_length=50)
    paymentMethod: str
    notes: ShortText = ""
    termsAccepted: bool = False
    website: str = ""  # campo trappola anti-spam

    @field_validator("termsAccepted")
    @classmethod
    def must_accept(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Devi accettare le condizioni di vendita e l'informativa privacy.")
        return v


class TotalsOut(BaseModel):
    subtotal: int
    shipping: int
    vat: int
    total: int


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id: str
    sku: str
    name: str
    unit_price: int
    qty: int
    line_total: int


class OrderCreated(BaseModel):
    orderId: str
    status: str
    totals: TotalsOut
    items: list[OrderItemOut]


# ---------- Amministrazione ----------
class OrderAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    status: str
    created_at: datetime
    first_name: str
    last_name: str
    email: str
    phone: str
    ship_street: str | None
    ship_city: str | None
    ship_zip: str | None
    ship_province: str | None
    payment_method: str
    notes: str
    subtotal: int
    shipping: int
    vat: int
    total: int
    items: list[OrderItemOut]


class OrderStatusIn(Strict):
    status: Literal[ORDER_STATUSES]  # type: ignore[valid-type]


class ContactAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    status: str
    first_name: str
    last_name: str
    email: str
    phone: str
    location: str
    notes: str


class ContactStatusIn(Strict):
    status: Literal[CONTACT_STATUSES]  # type: ignore[valid-type]


class ProductUpsert(Strict):
    sku: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    category: str
    price: int = Field(ge=0)
    description: ShortText = ""
    image: Annotated[str, StringConstraints(max_length=300)] = ""
    stock: int = Field(ge=0)
    shippable: bool = True
    active: bool = True


class ProductPatch(Strict):
    name: str | None = None
    price: int | None = Field(default=None, ge=0)
    description: str | None = None
    image: str | None = None
    stock: int | None = Field(default=None, ge=0)
    shippable: bool | None = None
    active: bool | None = None


class ProductAdminOut(ProductOut):
    active: bool


class Page[T](BaseModel):
    items: list[T]
    total: int
    limit: int
    offset: int
