/**
 * Introduzione alla prima visita della sessione: logo, contatore 0→100 e sipario che si apre.
 * Dura circa 1,6 secondi; non compare con "riduci movimento" o nelle visite successive.
 */
import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion } from "motion/react";

const KEY = "dsg-intro-seen";

export function Preloader({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return !calm && !sessionStorage.getItem(KEY);
  });
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!show) {
      onDone();
      return;
    }
    sessionStorage.setItem(KEY, "1");
    document.documentElement.classList.add("is-locked");
    const c = animate(0, 100, {
      duration: 1.3,
      ease: [0.65, 0, 0.35, 1],
      onUpdate: (v) => setN(Math.round(v)),
      onComplete: () => setTimeout(() => setShow(false), 150),
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence
      onExitComplete={() => {
        document.documentElement.classList.remove("is-locked");
        onDone();
      }}
    >
      {show && (
        <motion.div className="preloader" exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}>
          <motion.span
            className="preloader-mark"
            initial={{ scale: 0.4, rotate: -90, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <img src="/images/omino-trasloco.webp" alt="" width={140} height={140} />
          </motion.span>
          <div className="preloader-bar">
            <motion.span style={{ scaleX: n / 100 }} />
          </div>
          <span className="preloader-count">{String(n).padStart(3, "0")}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
