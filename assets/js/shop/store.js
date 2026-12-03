/*
 * Nucleo del negozio: catalogo, carrello e calcolo dei totali.
 * Espone window.Shop, usato da cart-ui.js, catalog.js e checkout.js.
 *
 * Il carrello salva solo { id, qty }: prezzi e nomi si leggono sempre dal catalogo,
 * così un prezzo modificato nel browser non finisce nell'ordine.
 * (Con un vero backend i totali vanno comunque ricalcolati sul server.)
 */
(function () {
  const cfg = window.SHOP_CONFIG;
  const money = new Intl.NumberFormat(cfg.locale, { style: "currency", currency: cfg.currency });
  let catalogPromise = null;

  function format(cents) {
    return money.format(cents / 100);
  }

  async function fetchJson(url) {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`Catalogo non disponibile (${res.status})`);
    return res.json();
  }

  function loadCatalog() {
    if (!catalogPromise) {
      catalogPromise = fetchJson(cfg.productsUrl)
        .then((data) => ({ data, live: true }))
        .catch((err) => {
          if (!cfg.productsFallbackUrl) throw err;
          return fetchJson(cfg.productsFallbackUrl).then((data) => ({ data, live: false }));
        })
        .then(({ data, live }) => ({
          live, // true = catalogo dal backend: ordini reali possibili
          categories: data.categories || [],
          products: data.products || [],
          byId: Object.fromEntries((data.products || []).map((p) => [p.id, p])),
          shipping: data.shipping || cfg.shipping,
          vatRate: data.vatRate ?? cfg.vatRate,
        }))
        .catch((err) => {
          catalogPromise = null; // permette di riprovare
          throw err;
        });
    }
    return catalogPromise;
  }

  // dopo un ordine il magazzino cambia: il prossimo caricamento rilegge il catalogo
  function refreshCatalog() {
    catalogPromise = null;
    return loadCatalog();
  }

  /* ---------- Carrello ---------- */
  function read() {
    try {
      const items = JSON.parse(localStorage.getItem(cfg.storageKey)) || [];
      return items.filter((i) => i && typeof i.id === "string" && Number.isInteger(i.qty) && i.qty > 0);
    } catch {
      return [];
    }
  }

  function write(items) {
    localStorage.setItem(cfg.storageKey, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent("cart:change", { detail: { items } }));
  }

  const cart = {
    items: read,
    count: () => read().reduce((n, i) => n + i.qty, 0),
    qtyOf: (id) => read().find((i) => i.id === id)?.qty || 0,
    add(id, qty = 1, max = Infinity) {
      const items = read();
      const line = items.find((i) => i.id === id);
      if (line) line.qty = Math.min(line.qty + qty, max);
      else items.push({ id, qty: Math.min(qty, max) });
      write(items);
    },
    set(id, qty, max = Infinity) {
      const items = read();
      const line = items.find((i) => i.id === id);
      if (!line) return;
      line.qty = Math.min(Math.max(0, qty), max);
      write(items.filter((i) => i.qty > 0));
    },
    remove(id) {
      write(read().filter((i) => i.id !== id));
    },
    clear() {
      write([]);
    },
  };

  // Aggiorna le altre schede aperte del sito
  window.addEventListener("storage", (e) => {
    if (e.key === cfg.storageKey) document.dispatchEvent(new CustomEvent("cart:change", { detail: { items: read() } }));
  });

  /* ---------- Totali ---------- */
  function totals(catalog) {
    const lines = read()
      .map((i) => ({ ...i, product: catalog.byId[i.id] }))
      .filter((l) => l.product); // prodotti tolti dal catalogo spariscono dal carrello
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
    const needsShipping = lines.some((l) => l.product.shippable !== false);
    const rules = catalog.shipping;
    const shipping = !needsShipping || subtotal >= rules.freeFrom ? 0 : rules.flat;
    const total = subtotal + shipping;
    const vat = Math.round(total - total / (1 + catalog.vatRate));
    return { lines, subtotal, shipping, needsShipping, total, vat, toFreeShipping: Math.max(0, rules.freeFrom - subtotal) };
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  // Legge la risposta di errore del backend: { detail, errors: { campo: messaggio } }
  async function apiError(res) {
    let body = {};
    try {
      body = await res.json();
    } catch {}
    const detail = typeof body.detail === "string" ? body.detail : body.detail?.message;
    return { status: res.status, message: detail || "Si è verificato un errore.", errors: body.errors || {}, products: body.detail?.products || [] };
  }

  window.Shop = { config: cfg, format, loadCatalog, refreshCatalog, cart, totals, escapeHtml, apiError };
})();
