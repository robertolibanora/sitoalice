"""Calcolo dei totali: unica fonte di verità per prezzi, spedizione e IVA.

Usa solo i prezzi del database, mai quelli inviati dal browser.
La stessa logica è replicata in assets/js/shop/store.js solo per l'anteprima nel carrello.
"""

from __future__ import annotations

from dataclasses import dataclass

from .config import Settings


@dataclass(frozen=True)
class PricedLine:
    product_id: str
    sku: str
    name: str
    unit_price: int
    qty: int
    shippable: bool

    @property
    def line_total(self) -> int:
        return self.unit_price * self.qty


@dataclass(frozen=True)
class Totals:
    subtotal: int
    shipping: int
    vat: int
    total: int
    needs_shipping: bool


def compute_totals(lines: list[PricedLine], cfg: Settings) -> Totals:
    subtotal = sum(line.line_total for line in lines)
    needs_shipping = any(line.shippable for line in lines)
    shipping = 0 if not needs_shipping or subtotal >= cfg.shipping_free_from else cfg.shipping_flat
    total = subtotal + shipping
    # prezzi IVA inclusa: quota IVA = totale - totale / (1 + aliquota)
    vat = round(total - total / (1 + cfg.vat_rate))
    return Totals(subtotal=subtotal, shipping=shipping, vat=vat, total=total, needs_shipping=needs_shipping)
