import { useEffect, useRef, useState, type ReactNode } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ShopProvider } from "./context/ShopContext";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { CartDrawer } from "./components/CartDrawer";
import { Preloader } from "./components/Preloader";
import { ScrollProgress } from "./components/fx";
import { IntroContext } from "./lib/intro";
import { scrollToTarget, startLenis, stopLenis } from "./lib/scroll";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Checkout from "./pages/Checkout";
import NotFound from "./pages/NotFound";

const TITLES: Record<string, string> = {
  "/": "Delta Solar Glass — Sgomberi professionali",
  "/negozio": "Negozio — Delta Solar Glass",
  "/checkout": "Checkout — Delta Solar Glass",
};

/** Ogni pagina entra e esce con due sipari, rosso e blu. */
function Page({ children }: { children: ReactNode }) {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) scrollToTarget(0, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const curtain = (delay: number) => ({
    initial: { scaleY: 1 },
    animate: { scaleY: 0, transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] as const, delay } },
    exit: { scaleY: 1, transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1] as const, delay: 0.25 - delay } },
  });
  return (
    <>
      <motion.div className="curtain curtain-red" style={{ originY: 0 }} variants={curtain(0)} initial="initial" animate="animate" exit="exit" aria-hidden="true" />
      <motion.div className="curtain curtain-blue" style={{ originY: 0 }} variants={curtain(0.12)} initial="initial" animate="animate" exit="exit" aria-hidden="true" />
      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.2 } }} exit={{ opacity: 1 }}>
        {children}
      </motion.main>
    </>
  );
}

export default function App() {
  const location = useLocation();
  const [introDone, setIntroDone] = useState(false);
  const prevPath = useRef(location.pathname);

  useEffect(() => {
    startLenis();
    return () => stopLenis();
  }, []);

  // link con #sezione: aspetto che la pagina sia pronta, poi scorro fin lì
  useEffect(() => {
    const samePage = prevPath.current === location.pathname;
    prevPath.current = location.pathname;
    document.title = TITLES[location.pathname] ?? "Delta Solar Glass";
    if (!location.hash) return;
    const t = setTimeout(() => scrollToTarget(location.hash), samePage ? 0 : 950);
    return () => clearTimeout(t);
  }, [location.key, location.pathname, location.hash]);

  return (
    <MotionConfig reducedMotion="user">
      <IntroContext.Provider value={introDone}>
        <ShopProvider>
          <Preloader onDone={() => setIntroDone(true)} />
          <ScrollProgress />
          <a href="#contenuto" className="skip-link">Vai al contenuto</a>
          <Header />
          <CartDrawer />
          <div id="contenuto">
            <AnimatePresence mode="wait">
              <Routes location={location} key={location.pathname}>
                <Route path="/" element={<Page><Home /></Page>} />
                <Route path="/negozio" element={<Page><Shop /></Page>} />
                <Route path="/checkout" element={<Page><Checkout /></Page>} />
                <Route path="*" element={<Page><NotFound /></Page>} />
              </Routes>
            </AnimatePresence>
          </div>
          <Footer />
          <div className="grain" aria-hidden="true" />
        </ShopProvider>
      </IntroContext.Provider>
    </MotionConfig>
  );
}
