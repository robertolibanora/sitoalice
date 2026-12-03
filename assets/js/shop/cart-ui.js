/*
 * Pulsante carrello nell'header + pannello laterale del carrello.
 * Funziona su tutte le pagine che includono config.js e store.js.
 */
(function () {
  const { cart, format, loadCatalog, totals, escapeHtml } = window.Shop;
  const headerInner = document.querySelector(".header-inner");
  if (!headerInner) return;

  // Pulsante nell'header
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cart-btn";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML = `
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2M10 21h.01M17 21h.01"/></svg>
    <span class="cart-badge" hidden>0</span>`;
  (headerInner.querySelector(".main-nav") || headerInner.lastElementChild).after(btn);

  // Pannello laterale
  const drawer = document.createElement("div");
  drawer.className = "cart-drawer";
  drawer.hidden = true;
  drawer.innerHTML = `
    <div class="cart-backdrop" data-close></div>
    <aside class="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
      <header class="cart-head">
        <h2 id="cart-title">Il tuo carrello</h2>
        <button type="button" class="cart-close" data-close aria-label="Chiudi carrello">×</button>
      </header>
      <div class="cart-body" aria-live="polite"></div>
      <footer class="cart-foot"></footer>
    </aside>`;
  document.body.appendChild(drawer);
  const body = drawer.querySelector(".cart-body");
  const foot = drawer.querySelector(".cart-foot");
  let lastFocus = null;

  function updateBadge() {
    const n = cart.count();
    const badge = btn.querySelector(".cart-badge");
    badge.hidden = n === 0;
    badge.textContent = n > 99 ? "99+" : n;
    btn.setAttribute("aria-label", n ? `Carrello, ${n} articoli` : "Carrello vuoto");
  }

  async function render() {
    let catalog;
    try {
      catalog = await loadCatalog();
    } catch {
      body.innerHTML = `<p class="cart-empty">Impossibile caricare il catalogo. Riprova più tardi.</p>`;
      foot.innerHTML = "";
      return;
    }
    const t = totals(catalog);
    if (!t.lines.length) {
      body.innerHTML = `<div class="cart-empty"><p>Il carrello è vuoto.</p><a class="btn btn-red" href="negozio.html">Vai al negozio</a></div>`;
      foot.innerHTML = "";
      return;
    }
    body.innerHTML = t.lines.map(lineHtml).join("");
    foot.innerHTML = `
      ${t.needsShipping && t.toFreeShipping > 0 ? `<p class="cart-note">Ti mancano <strong>${format(t.toFreeShipping)}</strong> per la spedizione gratuita.</p>` : ""}
      <dl class="cart-totals">
        <div><dt>Subtotale</dt><dd>${format(t.subtotal)}</dd></div>
        <div><dt>Spedizione</dt><dd>${t.shipping ? format(t.shipping) : "Gratuita"}</dd></div>
        <div class="cart-total"><dt>Totale</dt><dd>${format(t.total)}</dd></div>
      </dl>
      <a class="btn btn-red btn-full" href="checkout.html">Procedi all'ordine</a>`;
  }

  function lineHtml({ product: p, qty }) {
    return `
      <div class="cart-line" data-id="${escapeHtml(p.id)}">
        <div class="cart-thumb" data-cat="${escapeHtml(p.category)}">${p.image ? `<img src="${escapeHtml(p.image)}" alt="" loading="lazy">` : ""}</div>
        <div class="cart-info">
          <p class="cart-name">${escapeHtml(p.name)}</p>
          <p class="cart-price">${format(p.price)}</p>
          <div class="qty" role="group" aria-label="Quantità di ${escapeHtml(p.name)}">
            <button type="button" data-step="-1" aria-label="Diminuisci">−</button>
            <span>${qty}</span>
            <button type="button" data-step="1" aria-label="Aumenta" ${qty >= p.stock ? "disabled" : ""}>+</button>
          </div>
        </div>
        <button type="button" class="cart-remove" aria-label="Rimuovi ${escapeHtml(p.name)}">Rimuovi</button>
      </div>`;
  }

  body.addEventListener("click", async (e) => {
    const line = e.target.closest(".cart-line");
    if (!line) return;
    const id = line.dataset.id;
    const { byId } = await loadCatalog();
    const step = e.target.closest("[data-step]");
    if (step) cart.set(id, cart.qtyOf(id) + Number(step.dataset.step), byId[id]?.stock);
    if (e.target.closest(".cart-remove")) cart.remove(id);
  });

  function open() {
    lastFocus = document.activeElement;
    drawer.hidden = false;
    document.body.classList.add("no-scroll");
    requestAnimationFrame(() => drawer.classList.add("open"));
    render();
    drawer.querySelector(".cart-close").focus();
  }

  function close() {
    drawer.classList.remove("open");
    document.body.classList.remove("no-scroll");
    setTimeout(() => (drawer.hidden = true), 350);
    lastFocus?.focus();
  }

  btn.addEventListener("click", open);
  drawer.addEventListener("click", (e) => e.target.closest("[data-close]") && close());
  document.addEventListener("keydown", (e) => e.key === "Escape" && !drawer.hidden && close());
  document.addEventListener("cart:change", () => {
    updateBadge();
    if (!drawer.hidden) render();
  });
  document.addEventListener("cart:open", open);

  updateBadge();
})();
