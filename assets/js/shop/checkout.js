/*
 * Pagina checkout: riepilogo ordine, dati cliente, scelta pagamento, invio ordine.
 *
 * L'ordine va al backend (SHOP_CONFIG.orderEndpoint), che ricalcola prezzi e totali,
 * controlla il magazzino e restituisce il numero d'ordine definitivo.
 * Se il backend non è raggiungibile (catalogo letto dal file statico) è solo una simulazione.
 */
(function () {
  const { cart, format, loadCatalog, refreshCatalog, totals, escapeHtml, config, apiError } = window.Shop;
  const form = document.getElementById("checkout-form");
  if (!form) return;

  const summary = document.getElementById("order-summary");
  const paymentBox = document.getElementById("payment-methods");
  const statusEl = form.querySelector(".form-status");
  const layout = document.querySelector(".checkout");
  const done = document.getElementById("checkout-done");
  let catalog;

  /* ---------- Riepilogo ---------- */
  function renderSummary() {
    const t = totals(catalog);
    if (!t.lines.length) {
      layout.classList.add("is-empty");
      summary.innerHTML = `<div class="cart-empty"><p>Il carrello è vuoto.</p><a class="btn btn-red" href="negozio.html">Vai al negozio</a></div>`;
      return t;
    }
    layout.classList.remove("is-empty");
    summary.innerHTML = `
      <ul class="summary-lines">
        ${t.lines
          .map(
            ({ product: p, qty }) => `
          <li>
            <span class="summary-qty">${qty}×</span>
            <span class="summary-name">${escapeHtml(p.name)}</span>
            <span class="summary-price">${format(p.price * qty)}</span>
          </li>`
          )
          .join("")}
      </ul>
      <dl class="cart-totals">
        <div><dt>Subtotale</dt><dd>${format(t.subtotal)}</dd></div>
        <div><dt>Spedizione</dt><dd>${t.shipping ? format(t.shipping) : "Gratuita"}</dd></div>
        <div class="cart-total"><dt>Totale</dt><dd>${format(t.total)}</dd></div>
        <div class="cart-vat"><dt>di cui IVA</dt><dd>${format(t.vat)}</dd></div>
      </dl>`;
    // l'indirizzo serve solo se c'è qualcosa da spedire
    form.querySelector(".shipping-fields").hidden = !t.needsShipping;
    form.querySelectorAll(".shipping-fields input").forEach((i) => (i.required = t.needsShipping));
    return t;
  }

  /* ---------- Pagamento ---------- */
  paymentBox.innerHTML = config.paymentMethods
    .map(
      (m, i) => `
      <label class="pay-option ${m.enabled ? "" : "is-disabled"}">
        <input type="radio" name="pagamento" value="${escapeHtml(m.id)}" ${m.enabled ? "" : "disabled"} ${i === 0 && m.enabled ? "checked" : ""}>
        <span><strong>${escapeHtml(m.label)}</strong><small>${escapeHtml(m.hint)}</small></span>
      </label>`
    )
    .join("");

  /* ---------- Validazione ---------- */
  const rules = {
    nome: (v) => v.trim().length >= 2 || "Inserisci il nome.",
    cognome: (v) => v.trim().length >= 2 || "Inserisci il cognome.",
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Inserisci un indirizzo email valido.",
    telefono: (v) => /^\+?[\d\s.\-/()]{6,20}$/.test(v.trim()) || "Inserisci un numero di telefono valido.",
    indirizzo: (v, el) => !el.required || v.trim().length >= 4 || "Inserisci via e numero civico.",
    citta: (v, el) => !el.required || v.trim().length >= 2 || "Inserisci la città.",
    cap: (v, el) => !el.required || /^\d{5}$/.test(v.trim()) || "Il CAP deve avere 5 cifre.",
    provincia: (v, el) => !el.required || /^[A-Za-z]{2}$/.test(v.trim()) || "Usa la sigla di 2 lettere (es. MI).",
    condizioni: (_, el) => el.checked || "Devi accettare le condizioni di vendita e l'informativa privacy.",
  };

  function validateField(name) {
    const el = form.elements[name];
    const field = el.closest(".field");
    const result = rules[name](el.value, el);
    const message = result === true ? "" : result;
    field.querySelector(".error").textContent = message;
    field.classList.toggle("invalid", Boolean(message));
    el.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  Object.keys(rules).forEach((name) => {
    const el = form.elements[name];
    el.addEventListener("blur", () => validateField(name));
    el.addEventListener("input", () => el.closest(".field").classList.contains("invalid") && validateField(name));
    el.addEventListener("change", () => validateField(name));
  });

  // percorso dell'errore restituito dal backend -> nome del campo nel modulo
  const SERVER_FIELDS = {
    "customer.firstName": "nome",
    "customer.lastName": "cognome",
    "customer.email": "email",
    "customer.phone": "telefono",
    "shippingAddress.street": "indirizzo",
    "shippingAddress.city": "citta",
    "shippingAddress.zip": "cap",
    "shippingAddress.province": "provincia",
    termsAccepted: "condizioni",
  };

  function showServerErrors(errors) {
    let first = null;
    Object.entries(errors).forEach(([path, message]) => {
      const name = SERVER_FIELDS[path];
      const el = name && form.elements[name];
      if (!el) return;
      const field = el.closest(".field");
      field.querySelector(".error").textContent = message;
      field.classList.add("invalid");
      el.setAttribute("aria-invalid", "true");
      first ||= el;
    });
    first?.focus();
    return Boolean(first);
  }

  /* ---------- Ordine ---------- */
  function buildOrder(t) {
    const f = Object.fromEntries(new FormData(form));
    return {
      orderId: `DSG-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      currency: config.currency,
      customer: {
        firstName: f.nome.trim(),
        lastName: f.cognome.trim(),
        email: f.email.trim(),
        phone: f.telefono.trim(),
      },
      shippingAddress: t.needsShipping
        ? { street: f.indirizzo.trim(), city: f.citta.trim(), zip: f.cap.trim(), province: f.provincia.trim().toUpperCase(), country: "IT" }
        : null,
      items: t.lines.map(({ product: p, qty }) => ({ id: p.id, sku: p.sku, name: p.name, qty, unitPrice: p.price })),
      totals: { subtotal: t.subtotal, shipping: t.shipping, vat: t.vat, total: t.total },
      paymentMethod: f.pagamento,
      notes: (f.note || "").trim(),
      termsAccepted: f.condizioni === "on",
      website: f.website || "", // campo trappola anti-spam
    };
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.textContent = "";
    statusEl.className = "form-status";

    const t = totals(catalog);
    if (!t.lines.length) return renderSummary();

    const invalid = Object.keys(rules).filter((n) => !validateField(n));
    if (invalid.length) return form.elements[invalid[0]].focus();
    if (!form.elements.pagamento.value) {
      statusEl.textContent = "Scegli un metodo di pagamento.";
      statusEl.classList.add("ko");
      return;
    }

    const order = buildOrder(t);
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Invio ordine...";

    try {
      let orderId = order.orderId;
      const live = catalog.live && config.orderEndpoint;
      if (live) {
        const res = await fetch(config.orderEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(order),
        });
        if (!res.ok) {
          const err = await apiError(res);
          if (res.status === 409) {
            // prezzi o disponibilità cambiati nel frattempo: ricarico il catalogo e il riepilogo
            catalog = await refreshCatalog();
            err.products.forEach((id) => {
              const max = catalog.byId[id]?.stock ?? 0;
              cart.set(id, Math.min(cart.qtyOf(id), max), max);
            });
            renderSummary();
          }
          if (!showServerErrors(err.errors)) {
            statusEl.textContent = res.status === 429 ? "Troppi tentativi, riprova tra un minuto." : err.message;
            statusEl.classList.add("ko");
          }
          return;
        }
        orderId = (await res.json()).orderId;
        refreshCatalog();
      } else {
        console.info("Modalità demo: ordine non inviato", order);
      }
      cart.clear();
      layout.hidden = true;
      document.querySelectorAll("[data-demo-only]").forEach((el) => (el.hidden = true));
      done.hidden = false;
      done.querySelector("[data-order-id]").textContent = orderId;
      done.querySelector("[data-order-email]").textContent = order.customer.email;
      done.querySelector("[data-demo]").hidden = Boolean(live);
      done.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      statusEl.textContent = "Non siamo riusciti a inviare l'ordine. Controlla la connessione e riprova.";
      statusEl.classList.add("ko");
    } finally {
      button.disabled = false;
      button.textContent = "Conferma ordine";
    }
  });

  document.addEventListener("cart:change", () => catalog && renderSummary());

  loadCatalog()
    .then((data) => {
      catalog = data;
      document.querySelectorAll("[data-demo-only]").forEach((el) => (el.hidden = data.live));
      renderSummary();
    })
    .catch(() => {
      summary.innerHTML = `<p class="cart-empty">Impossibile caricare il catalogo. Riprova più tardi.</p>`;
    });
})();
