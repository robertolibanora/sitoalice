/*
 * Pagina negozio: elenco prodotti con filtro per categoria, ricerca e ordinamento.
 */
(function () {
  const { cart, format, loadCatalog, escapeHtml } = window.Shop;
  const grid = document.getElementById("product-grid");
  const filters = document.getElementById("shop-filters");
  const search = document.getElementById("shop-search");
  const sort = document.getElementById("shop-sort");
  const countEl = document.getElementById("shop-count");
  if (!grid) return;

  const state = { category: "all", query: "", sort: "default" };
  let catalog;

  function card(p) {
    const inCart = cart.qtyOf(p.id);
    const soldOut = p.stock <= 0;
    const maxed = inCart >= p.stock;
    const catName = catalog.categories.find((c) => c.id === p.category)?.name || "";
    return `
      <article class="product" data-id="${escapeHtml(p.id)}">
        <div class="product-media" data-cat="${escapeHtml(p.category)}">
          ${p.image ? `<img src="${escapeHtml(p.image)}" alt="" loading="lazy" decoding="async">` : ""}
          <span class="product-tag">${escapeHtml(catName)}</span>
          ${p.stock === 1 ? `<span class="product-flag">Pezzo unico</span>` : ""}
        </div>
        <div class="product-body">
          <h3>${escapeHtml(p.name)}</h3>
          <p>${escapeHtml(p.description)}</p>
          <div class="product-foot">
            <strong class="product-price">${format(p.price)}</strong>
            <button type="button" class="btn btn-red btn-small add-to-cart" ${soldOut || maxed ? "disabled" : ""}>
              ${soldOut ? "Esaurito" : maxed ? "Nel carrello" : "Aggiungi"}
            </button>
          </div>
        </div>
      </article>`;
  }

  function render() {
    const q = state.query.trim().toLowerCase();
    let list = catalog.products.filter(
      (p) =>
        (state.category === "all" || p.category === state.category) &&
        (!q || `${p.name} ${p.description}`.toLowerCase().includes(q))
    );
    if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "it"));

    countEl.textContent = `${list.length} ${list.length === 1 ? "prodotto" : "prodotti"}`;
    grid.innerHTML = list.length
      ? list.map(card).join("")
      : `<p class="shop-empty">Nessun prodotto trovato. Prova a cambiare filtro o ricerca.</p>`;
  }

  function renderFilters() {
    const all = [{ id: "all", name: "Tutti" }, ...catalog.categories];
    filters.innerHTML = all
      .map((c) => `<button type="button" class="chip" data-cat="${escapeHtml(c.id)}" aria-pressed="${c.id === state.category}">${escapeHtml(c.name)}</button>`)
      .join("");
  }

  filters.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.category = chip.dataset.cat;
    filters.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    render();
  });
  search.addEventListener("input", () => {
    state.query = search.value;
    render();
  });
  sort.addEventListener("change", () => {
    state.sort = sort.value;
    render();
  });

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".add-to-cart");
    if (!btn) return;
    const p = catalog.byId[btn.closest(".product").dataset.id];
    cart.add(p.id, 1, p.stock);
    btn.classList.add("added");
    document.dispatchEvent(new CustomEvent("cart:open"));
  });

  document.addEventListener("cart:change", () => catalog && render());

  loadCatalog()
    .then((data) => {
      catalog = data;
      renderFilters();
      render();
    })
    .catch(() => {
      grid.innerHTML = `<p class="shop-empty">Impossibile caricare il catalogo. Riprova più tardi.</p>`;
    });
})();
