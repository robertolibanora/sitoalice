"""Notifiche email per nuovi ordini e richieste di contatto.

Se SMTP non è configurato, la notifica viene solo scritta nel log.
Viene eseguita in background: un errore email non blocca mai l'ordine.
"""

from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

from .config import settings

log = logging.getLogger("deltasolarglass.notify")


def euro(cents: int) -> str:
    return f"{cents / 100:,.2f} €".replace(",", "X").replace(".", ",").replace("X", ".")


def send_email(subject: str, body: str, to: str | None = None, reply_to: str | None = None) -> None:
    recipient = to or settings.notify_to
    if not (settings.smtp_host and settings.smtp_from and recipient):
        log.info("Email non inviata (SMTP non configurato): %s\n%s", subject, body)
        return
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = recipient
    if reply_to:
        msg["Reply-To"] = reply_to
    msg.set_content(body)
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            smtp.starttls()
            if settings.smtp_user:
                smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(msg)
    except Exception:  # noqa: BLE001 - la notifica non deve mai far fallire la richiesta
        log.exception("Invio email fallito: %s", subject)


def order_text(order) -> str:
    lines = "\n".join(f"  {i.qty} × {i.name} ({i.sku})  {euro(i.line_total)}" for i in order.items)
    address = (
        f"{order.ship_street}, {order.ship_zip} {order.ship_city} ({order.ship_province})"
        if order.ship_street
        else "nessuna spedizione"
    )
    return (
        f"Ordine {order.code}\n\n"
        f"Cliente: {order.first_name} {order.last_name}\n"
        f"Email: {order.email}\nTelefono: {order.phone}\n"
        f"Consegna: {address}\nPagamento: {order.payment_method}\n\n"
        f"{lines}\n\n"
        f"Subtotale: {euro(order.subtotal)}\nSpedizione: {euro(order.shipping)}\n"
        f"Totale: {euro(order.total)} (di cui IVA {euro(order.vat)})\n\n"
        f"Note: {order.notes or '-'}\n"
    )


def notify_new_order(order) -> None:
    text = order_text(order)
    send_email(f"Nuovo ordine {order.code} – {euro(order.total)}", text, reply_to=order.email)
    send_email(
        f"Abbiamo ricevuto il tuo ordine {order.code}",
        f"Ciao {order.first_name},\n\ngrazie per il tuo ordine. Ti contatteremo a breve per pagamento e consegna.\n\n{text}",
        to=order.email,
    )


def notify_new_contact(c) -> None:
    send_email(
        f"Nuova richiesta di preventivo – {c.first_name} {c.last_name}",
        f"Nome: {c.first_name} {c.last_name}\nEmail: {c.email}\nTelefono: {c.phone}\n"
        f"Località: {c.location}\n\nNote:\n{c.notes or '-'}\n",
        reply_to=c.email,
    )
