import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useShop } from "../context/ShopContext";
import { euro } from "../lib/utils";
import { lockScroll } from "../lib/scroll";
import { ProductThumb } from "./ProductThumb";

export function CartDrawer() {
  const { drawerOpen, setDrawerOpen, totals, setQty, remove } = useShop();
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (drawerOpen) {
      lastFocus.current = document.activeElement as HTMLElement;
      lockScroll(true);
      setTimeout(() => closeRef.current?.focus(), 50);
    } else {
      lockScroll(false);
      lastFocus.current?.focus?.();
    }
  }, [drawerOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setDrawerOpen]);

  const freeProgress = totals.needsShipping ? 1 - totals.toFreeShipping / (totals.subtotal + totals.toFreeShipping || 1) : 1;

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="cart-drawer">
          <motion.div
            className="cart-backdrop"
            onClick={() => setDrawerOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            className="cart-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
            data-lenis-prevent
          >
            <header className="cart-head">
              <h2 id="cart-title">Il tuo carrello</h2>
              <button ref={closeRef} type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Chiudi carrello">
                ×
              </button>
            </header>

            {totals.lines.length === 0 ? (
              <motion.div className="cart-empty" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <span className="cart-empty-mark" aria-hidden="true">Δ</span>
                <p>Il carrello è vuoto.</p>
                <Link to="/negozio" className="btn btn-red" onClick={() => setDrawerOpen(false)}>
                  Vai al negozio
                </Link>
              </motion.div>
            ) : (
              <>
                <ul className="cart-body">
                  <AnimatePresence initial={false}>
                    {totals.lines.map(({ product: p, qty }, i) => (
                      <motion.li
                        key={p.id}
                        className="cart-line"
                        layout
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0, transition: { delay: i * 0.05 } }}
                        exit={{ opacity: 0, x: 60, height: 0, paddingTop: 0, paddingBottom: 0 }}
                      >
                        <ProductThumb product={p} className="cart-thumb" />
                        <div className="cart-info">
                          <p className="cart-name">{p.name}</p>
                          <p className="cart-price">{euro(p.price)}</p>
                          <div className="qty" role="group" aria-label={`Quantità di ${p.name}`}>
                            <button type="button" onClick={() => setQty(p.id, qty - 1)} aria-label="Diminuisci">−</button>
                            <motion.span key={qty} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                              {qty}
                            </motion.span>
                            <button type="button" onClick={() => setQty(p.id, qty + 1)} disabled={qty >= p.stock} aria-label="Aumenta">+</button>
                          </div>
                        </div>
                        <button type="button" className="link-btn" onClick={() => remove(p.id)} aria-label={`Rimuovi ${p.name}`}>
                          Rimuovi
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <footer className="cart-foot">
                  {totals.needsShipping && (
                    <div className="free-ship">
                      <p>
                        {totals.toFreeShipping > 0 ? (
                          <>Ti mancano <strong>{euro(totals.toFreeShipping)}</strong> per la spedizione gratuita</>
                        ) : (
                          <>Spedizione gratuita sbloccata ✓</>
                        )}
                      </p>
                      <div className="free-ship-bar">
                        <motion.span animate={{ scaleX: freeProgress }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
                      </div>
                    </div>
                  )}
                  <dl className="totals">
                    <div><dt>Subtotale</dt><dd>{euro(totals.subtotal)}</dd></div>
                    <div><dt>Spedizione</dt><dd>{totals.shipping ? euro(totals.shipping) : "Gratuita"}</dd></div>
                    <div className="totals-grand"><dt>Totale</dt><dd>{euro(totals.total)}</dd></div>
                  </dl>
                  <Link to="/checkout" className="btn btn-red btn-full" onClick={() => setDrawerOpen(false)}>
                    Procedi all'ordine →
                  </Link>
                </footer>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
