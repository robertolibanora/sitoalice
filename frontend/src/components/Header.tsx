import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useShop } from "../context/ShopContext";
import { registerCartTarget } from "../lib/flyToCart";
import { lockScroll } from "../lib/scroll";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/#servizi", label: "Servizi" },
  { to: "/#perche-noi", label: "Perché sceglierci" },
  { to: "/#galleria", label: "Galleria" },
  { to: "/negozio", label: "Negozio" },
  { to: "/#contatti", label: "Contatti" },
];

export function Header() {
  const { totals, setDrawerOpen } = useShop();
  const { pathname } = useLocation();
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const cartRef = useRef<HTMLButtonElement>(null);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setSolid(y > 40);
    setHidden(y > prev && y > 600 && !menuOpen);
  });

  useEffect(() => registerCartTarget(cartRef.current), []);
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    lockScroll(menuOpen);
    return () => lockScroll(false);
  }, [menuOpen]);

  return (
    <motion.header
      className={`site-header ${solid || menuOpen ? "is-solid" : ""}`}
      animate={{ y: hidden ? "-110%" : "0%" }}
      transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="Delta Solar Glass, vai alla home">
          <img className="logo-mark" src="/images/omino-trasloco.webp" alt="" width={64} height={64} />
          <span className="logo-text">
            <strong>Delta Solar Glass</strong>
            <small>Sgomberi professionali</small>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Principale">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end
              className={({ isActive }) => (isActive && !l.to.includes("#") ? "is-active" : "")}>
              <span className="nav-roll" data-text={l.label}>{l.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <button
            ref={cartRef}
            type="button"
            className="cart-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label={totals.count ? `Carrello, ${totals.count} articoli` : "Carrello vuoto"}
            data-cursor="hover"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2M10 21h.01M17 21h.01" />
            </svg>
            <AnimatePresence>
              {totals.count > 0 && (
                <motion.span
                  key={totals.count}
                  className="cart-badge"
                  initial={{ scale: 0.3, y: -6 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                >
                  {totals.count > 99 ? "99+" : totals.count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          <button
            type="button"
            className={`nav-toggle ${menuOpen ? "is-open" : ""}`}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Chiudi menu" : "Apri menu"}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-menu"
            className="mobile-menu"
            aria-label="Menu"
            initial={{ clipPath: "circle(0% at 100% 0%)" }}
            animate={{ clipPath: "circle(150% at 100% 0%)" }}
            exit={{ clipPath: "circle(0% at 100% 0%)" }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            {LINKS.map((l, i) => (
              <motion.div
                key={l.to}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.06, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <Link to={l.to} onClick={() => setMenuOpen(false)}>
                  <span className="mm-num">0{i + 1}</span>
                  {l.label}
                </Link>
              </motion.div>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
