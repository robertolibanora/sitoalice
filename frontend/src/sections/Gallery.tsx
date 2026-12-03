/** Galleria: banda blu con un "prima e dopo" e un pulsante che apre tutte le foto. */
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Reveal } from "../components/fx";
import { Icon } from "../components/icons";
import { lockScroll } from "../lib/scroll";

const BEFORE = { src: "/images/cantina.webp", alt: "Cantina piena di scatoloni e mobili prima dello sgombero" };
const AFTER = { src: "/images/appartamento.webp", alt: "Stanza vuota e pulita dopo lo sgombero" };

const PHOTOS = [
  BEFORE,
  AFTER,
  { src: "/images/garage.webp", alt: "Garage con scaffali e attrezzi" },
  { src: "/images/ufficio.webp", alt: "Ufficio liberato e in ordine" },
  { src: "/images/sgombero.webp", alt: "Operaio che carica scatoloni sul furgone" },
];

export function Gallery() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <section id="galleria" className="gallery">
      <div className="container gallery-inner">
        <Reveal as="div" className="gallery-intro">
          <p className="kicker">Galleria</p>
          <h2>Prima e dopo i nostri interventi</h2>
          <p>Sgomberiamo, puliamo, valorizziamo i tuoi spazi.</p>
          <button type="button" className="btn btn-outline" onClick={() => setOpen(true)}>
            <Icon name="image" size={20} /> Guarda tutte le foto
          </button>
        </Reveal>

        <Reveal as="div" className="ba" delay={0.15}>
          <figure className="ba-photo">
            <img src={BEFORE.src} alt={BEFORE.alt} loading="lazy" />
            <figcaption>Prima</figcaption>
          </figure>
          <span className="ba-arrow" aria-hidden="true"><Icon name="chevron" size={22} /></span>
          <figure className="ba-photo">
            <img src={AFTER.src} alt={AFTER.alt} loading="lazy" />
            <figcaption>Dopo</figcaption>
          </figure>
        </Reveal>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Tutte le foto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <button type="button" className="lightbox-close" aria-label="Chiudi" onClick={() => setOpen(false)} autoFocus>
              <Icon name="close" />
            </button>
            <div className="lightbox-grid" onClick={(e) => e.stopPropagation()}>
              {PHOTOS.map((p, i) => (
                <motion.img
                  key={p.src}
                  src={p.src}
                  alt={p.alt}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i }}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
