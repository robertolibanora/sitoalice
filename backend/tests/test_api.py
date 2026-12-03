from tests.conftest import ADMIN, address, order_payload


# ---------- Catalogo ----------
def test_catalog_lists_products_and_rules(client):
    r = client.get("/api/catalog")
    assert r.status_code == 200
    data = r.json()
    assert len(data["products"]) == 6
    assert {c["id"] for c in data["categories"]} == {"materiali", "usato", "buoni"}
    assert data["shipping"] == {"flat": 690, "freeFrom": 9900}
    assert data["products"][0]["category"] == "materiali"


def test_inactive_products_are_hidden(client):
    client.patch("/api/admin/products/big-bag-1m3", json={"active": False}, headers=ADMIN)
    ids = [p["id"] for p in client.get("/api/catalog").json()["products"]]
    assert "big-bag-1m3" not in ids


# ---------- Ordini ----------
def test_order_uses_server_prices_not_client_ones(client):
    payload = order_payload([{"id": "kit-imballo", "qty": 2, "unitPrice": 1}])
    payload["totals"] = {"total": 1}  # valori falsificati dal browser: devono essere ignorati
    r = client.post("/api/orders", json=payload)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["orderId"].startswith("DSG-")
    assert body["totals"] == {"subtotal": 1380, "shipping": 690, "vat": 373, "total": 2070}


def test_free_shipping_above_threshold(client):
    r = client.post("/api/orders", json=order_payload([{"id": "kit-scatoloni-10", "qty": 4}]))
    assert r.json()["totals"]["shipping"] == 0
    assert r.json()["totals"]["total"] == 9960


def test_voucher_only_needs_no_address(client):
    r = client.post("/api/orders", json=order_payload([{"id": "buono-sgombero-cantina", "qty": 1}], shippingAddress=None))
    assert r.status_code == 201, r.text
    assert r.json()["totals"]["shipping"] == 0


def test_physical_product_requires_address(client):
    r = client.post("/api/orders", json=order_payload([{"id": "kit-imballo", "qty": 1}], shippingAddress=None))
    assert r.status_code == 422


def test_duplicate_lines_are_merged(client):
    r = client.post("/api/orders", json=order_payload([{"id": "kit-imballo", "qty": 1}, {"id": "kit-imballo", "qty": 2}]))
    items = r.json()["items"]
    assert len(items) == 1 and items[0]["qty"] == 3


def test_stock_is_decremented_and_enforced(client):
    first = client.post("/api/orders", json=order_payload([{"id": "tavolo-legno-recupero", "qty": 1}]))
    assert first.status_code == 201
    second = client.post("/api/orders", json=order_payload([{"id": "tavolo-legno-recupero", "qty": 1}]))
    assert second.status_code == 409
    assert "tavolo-legno-recupero" in second.json()["detail"]["products"]
    stock = {p["id"]: p["stock"] for p in client.get("/api/catalog").json()["products"]}
    assert stock["tavolo-legno-recupero"] == 0


def test_failed_order_rolls_back_stock(client):
    # il tavolo c'è, le sedie no (qty 2 > stock 1): l'ordine fallisce e il tavolo non deve risultare scalato
    r = client.post(
        "/api/orders",
        json=order_payload([{"id": "tavolo-legno-recupero", "qty": 1}, {"id": "set-sedie-vintage", "qty": 2}]),
    )
    assert r.status_code == 409
    stock = {p["id"]: p["stock"] for p in client.get("/api/catalog").json()["products"]}
    assert stock["tavolo-legno-recupero"] == 1


def test_unknown_product_is_rejected(client):
    r = client.post("/api/orders", json=order_payload([{"id": "non-esiste", "qty": 1}]))
    assert r.status_code == 409


def test_terms_must_be_accepted(client):
    r = client.post("/api/orders", json=order_payload([{"id": "kit-imballo", "qty": 1}], termsAccepted=False))
    assert r.status_code == 422
    assert "termsAccepted" in r.json()["errors"]


def test_disabled_payment_method_is_rejected(client):
    r = client.post("/api/orders", json=order_payload([{"id": "kit-imballo", "qty": 1}], paymentMethod="online"))
    assert r.status_code == 422


def test_invalid_address_fields(client):
    r = client.post("/api/orders", json=order_payload([{"id": "kit-imballo", "qty": 1}], shippingAddress=address(zip="123", province="Torino")))
    assert r.status_code == 422
    errors = r.json()["errors"]
    assert "shippingAddress.zip" in errors and "shippingAddress.province" in errors


def test_honeypot_blocks_bots(client):
    r = client.post("/api/orders", json=order_payload([{"id": "kit-imballo", "qty": 1}], website="http://spam"))
    assert r.status_code == 400


# ---------- Contatti ----------
CONTACT = {
    "nome": "Anna",
    "cognome": "Bianchi",
    "email": "anna@esempio.it",
    "telefono": "+39 333 7654321",
    "localita": "Milano",
    "note": "Garage 20 mq",
    "privacy": "on",  # così lo invia il modulo HTML
}


def test_contact_is_saved(client):
    r = client.post("/api/contacts", json=CONTACT)
    assert r.status_code == 201, r.text
    listed = client.get("/api/admin/contacts", headers=ADMIN).json()
    assert listed["total"] == 1 and listed["items"][0]["location"] == "Milano"


def test_contact_requires_privacy_and_valid_email(client):
    r = client.post("/api/contacts", json={**CONTACT, "privacy": False, "email": "non-una-email"})
    assert r.status_code == 422
    assert {"privacy", "email"} <= set(r.json()["errors"])


# ---------- Amministrazione ----------
def test_admin_requires_token(client):
    assert client.get("/api/admin/orders").status_code == 401
    assert client.get("/api/admin/orders", headers={"Authorization": "Bearer sbagliato"}).status_code == 401


def test_admin_lists_and_updates_orders(client):
    code = client.post("/api/orders", json=order_payload([{"id": "kit-imballo", "qty": 1}])).json()["orderId"]
    listed = client.get("/api/admin/orders", headers=ADMIN, params={"status": "nuovo"}).json()
    assert listed["total"] == 1 and listed["items"][0]["code"] == code
    r = client.patch(f"/api/admin/orders/{code}", json={"status": "pagato"}, headers=ADMIN)
    assert r.json()["status"] == "pagato"


def test_cancelling_order_restores_stock(client):
    code = client.post("/api/orders", json=order_payload([{"id": "tavolo-legno-recupero", "qty": 1}])).json()["orderId"]
    client.patch(f"/api/admin/orders/{code}", json={"status": "annullato"}, headers=ADMIN)
    stock = {p["id"]: p["stock"] for p in client.get("/api/catalog").json()["products"]}
    assert stock["tavolo-legno-recupero"] == 1
    # un ordine annullato non si riapre (eviterebbe di vendere due volte lo stesso pezzo)
    assert client.patch(f"/api/admin/orders/{code}", json={"status": "pagato"}, headers=ADMIN).status_code == 409


def test_admin_upserts_product(client):
    body = {"sku": "MAT-099", "name": "Pluriball 10 m", "category": "materiali", "price": 990, "stock": 5}
    r = client.put("/api/admin/products/pluriball-10m", json=body, headers=ADMIN)
    assert r.status_code == 200, r.text
    assert any(p["id"] == "pluriball-10m" for p in client.get("/api/catalog").json()["products"])
    dup = client.put("/api/admin/products/altro", json={**body, "name": "Altro"}, headers=ADMIN)
    assert dup.status_code == 409


# ---------- Sito (frontend React compilato) ----------
def test_spa_routes_serve_index_and_private_files_are_hidden(client):
    for path in ("/", "/negozio", "/checkout", "/una/pagina/qualsiasi"):
        r = client.get(path)
        assert r.status_code == 200 and "<title>app</title>" in r.text, path
    assert client.get("/assets/app.js").headers["cache-control"].startswith("public, max-age=31536000")
    assert client.get("/negozio").headers["cache-control"] == "no-cache"
    for path in ("/.env", "/assets/manca.js", "/backend/app/main.py"):
        assert client.get(path).status_code == 404, path


def test_unknown_api_path_is_json_404(client):
    r = client.get("/api/non-esiste")
    assert r.status_code == 404 and r.json()["detail"] == "Endpoint non trovato."
