import { useMemo, useState, type MouseEvent } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useShop } from "../context/ShopContext";
import { Reveal } from "../components/fx";
import { Icon, WhatsAppIcon, type IconName } from "../components/icons";
import { WHATSAPP_URL } from "../lib/contacts";
import { useCalm } from "../lib/hooks";
import { ProductThumb } from "../components/ProductThumb";
import { flyToCart } from "../lib/flyToCart";
import { euro } from "../lib/utils";
import type { Product } from "../lib/api";

type Sort = "default" | "price-asc" | "price-desc" | "name";

const PERKS: { icon: IconName; label: string }[] = [
  { icon: "delivery", label: "Consegna o ritiro in sede" },
  { icon: "recycle", label: "Pezzi unici recuperati" },
  { icon: "ticket", label: "Buoni regalo" },
];

export default function Shop() {
  const { catalog, catalogError, reloadCatalog } = useShop();
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("default");
  const calm = useCalm();

  const list = useMemo(() => {
    if (!catalog) return [];
    const q = query.trim().toLowerCase();
    const filtered = catalog.products.filter(
      (p) => (category === "all" || p.category === category) && (!q || `${p.name} ${p.description}`.toLowerCase().includes(q))
    );
    const sorters: Record<Sort, ((a: Product, b: Product) => number) | null> = {
      default: null,
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      name: (a, b) => a.name.localeCompare(b.name, "it"),
    };
    return sorters[sort] ? [...filtered].sort(sorters[sort]!) : filtered;
  }, [catalog, category, query, sort]);

  const chips = [{ id: "all", name: "Tutti" }, ...(catalog?.categories ?? [])];

  return (
    <>
      <section className="page-hero shop-hero">
        <span className="hero-flag" aria-hidden="true"><i /><i /><i /></span>
        <div className="container shop-hero-inner">
          <div>
            <Reveal as="p" className="kicker" y={20}>Il nostro negozio</Reveal>
            <h1 className="shop-title">
              <motion.span initial={calm ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
                Tutto per
              </motion.span>
              <motion.span className="red" initial={calm ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.42 }}>
                liberare spazio
              </motion.span>
            </h1>
            <Reveal as="p" className="lead" delay={0.5} y={20}>
              Materiali per traslochi e sgomberi, pezzi unici recuperati e buoni servizio da regalare o usare quando vuoi.
            </Reveal>
            <Reveal as="div" className="shop-perks" delay={0.6} y={20}>
              {PERKS.map((k) => (
                <span key={k.label}><Icon name={k.icon} size={22} /> {k.label}</span>
              ))}
            </Reveal>
          </div>
          <motion.img
            className="shop-hero-mover"
            src="/images/omino-trasloco.webp"
            alt=""
            width={362}
            height={362}
            initial={calm ? false : { opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 0.35 }}
          />
        </div>
      </section>

      <section className="section shop">
        <div className="container">
          <div className="shop-toolbar">
            <LayoutGroup id="chips">
              <div className="chips" role="group" aria-label="Filtra per categoria">
                {chips.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${category === c.id ? "is-active" : ""}`}
                    aria-pressed={category === c.id}
                    onClick={() => setCategory(c.id)}
                  >
                    {category === c.id && <motion.span layoutId="chip-pill" className="chip-pill" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                    <span className="chip-label">{c.name}</span>
                  </button>
                ))}
              </div>
            </LayoutGroup>
            <div className="shop-controls">
              <label className="search">
                <span className="visually-hidden">Cerca prodotti</span>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                <input type="search" placeholder="Cerca prodotti..." value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
              <label>
                <span className="visually-hidden">Ordina per</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="default">In evidenza</option>
                  <option value="price-asc">Prezzo crescente</option>
                  <option value="price-desc">Prezzo decrescente</option>
                  <option value="name">Nome A–Z</option>
                </select>
              </label>
            </div>
          </div>

          <div className="shop-meta">
            <p className="shop-count" aria-live="polite">
              {catalog ? `${list.length} ${list.length === 1 ? "prodotto" : "prodotti"}` : ""}
            </p>
            <p className="demo-note">Catalogo di esempio: prodotti e prezzi sono provvisori.</p>
          </div>

          {catalogError ? (
            <div className="shop-empty">
              <p>{catalogError}</p>
              <button type="button" className="btn btn-red" onClick={() => reloadCatalog()}>Riprova</button>
            </div>
          ) : !catalog ? (
            <div className="product-grid">{[0, 1, 2].map((i) => <div key={i} className="product skeleton" />)}</div>
          ) : (
            <motion.div layout className="product-grid">
              <AnimatePresence mode="popLayout">
                {list.map((p, i) => (
                  <ProductCard key={p.id} p={p} i={i} categoryName={catalog.categories.find((c) => c.id === p.category)?.name ?? ""} />
                ))}
              </AnimatePresence>
              {list.length === 0 && <p className="shop-empty">Nessun prodotto trovato. Prova a cambiare filtro o ricerca.</p>}
            </motion.div>
          )}

          <Reveal as="div" className="shop-help">
            <div>
              <h2>Non trovi quello che cerchi?</h2>
              <p>Scrivici: recuperiamo spesso mobili e oggetti che non sono ancora in catalogo.</p>
            </div>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-green btn-lg">
              <WhatsAppIcon /> Scrivici su WhatsApp
            </a>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function ProductCard({ p, i, categoryName }: { p: Product; i: number; categoryName: string }) {
  const { add, qtyOf } = useShop();
  const inCart = qtyOf(p.id);
  const soldOut = p.stock <= 0;
  const maxed = inCart >= p.stock;
  const [justAdded, setJustAdded] = useState(false);

  const onAdd = (e: MouseEvent<HTMLButtonElement>) => {
    flyToCart(e.currentTarget, () => add(p.id));
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, filter: "blur(6px)" }}
      transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1], delay: Math.min(i, 8) * 0.05 }}
    >
      <article className="product">
        <div className="product-media">
          <ProductThumb product={p} />
          <span className="product-tag">{categoryName}</span>
          {p.stock === 1 && <span className="product-flag">Pezzo unico</span>}
        </div>
        <div className="product-body">
          <h3>{p.name}</h3>
          <p>{p.description}</p>
          <div className="product-foot">
            <strong className="product-price">{euro(p.price)}</strong>
            <button type="button" className={`btn btn-blue btn-small add-btn ${justAdded ? "is-added" : ""}`} disabled={soldOut || maxed} onClick={onAdd}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={soldOut ? "s" : maxed ? "m" : justAdded ? "a" : "d"} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.2 }}>
                  {soldOut ? "Esaurito" : maxed ? "Nel carrello" : justAdded ? "Aggiunto ✓" : "Aggiungi +"}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>
      </article>
    </motion.div>
  );
}
