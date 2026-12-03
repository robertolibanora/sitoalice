/** Apertura: foto del furgone sullo sfondo, titolo grande a sinistra, l'omino del trasloco a destra. */
import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Magnetic } from "../components/fx";
import { WhatsAppIcon } from "../components/icons";
import { WHATSAPP_URL } from "../lib/contacts";
import { useIntroDone } from "../lib/intro";
import { useCalm } from "../lib/hooks";

const EASE = [0.2, 0.8, 0.2, 1] as const;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const ready = useIntroDone();
  const calm = useCalm();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const moverY = useTransform(scrollYProgress, [0, 1], ["0%", "-12%"]);

  const appear = (delay: number, x = 0) => ({
    initial: calm ? false : { opacity: 0, y: x ? 0 : 30, x },
    animate: ready ? { opacity: 1, y: 0, x: 0 } : undefined,
    transition: { duration: 0.9, ease: EASE, delay },
  });

  return (
    <section ref={ref} className="hero">
      <motion.div className="hero-photo" style={calm ? undefined : { y: bgY }} aria-hidden="true" />
      <span className="hero-flag" aria-hidden="true"><i /><i /><i /></span>

      <div className="container hero-inner">
        <div className="hero-text">
          <h1 className="hero-title">
            <motion.span className="ht-1" {...appear(0.05)}>Delta</motion.span>
            <motion.span className="ht-2" {...appear(0.15)}>Solar Glass</motion.span>
            <motion.span className="ht-3" {...appear(0.25)}>Sgomberi professionali</motion.span>
          </h1>
          <motion.p className="hero-lead" {...appear(0.35)}>
            <strong>Liberiamo i tuoi spazi.</strong>
            <br />
            In modo rapido, professionale e affidabile.
          </motion.p>
          <motion.div className="hero-actions" {...appear(0.45)}>
            <Magnetic>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-green btn-lg">
                <WhatsAppIcon /> Scrivici su WhatsApp
              </a>
            </Magnetic>
          </motion.div>
        </div>

        <motion.div className="hero-mover" style={calm ? undefined : { y: moverY }} {...appear(0.3, 60)}>
          <img src="/images/omino-trasloco.webp" alt="L'omino di Delta Solar Glass che porta mobili e scatoloni" width={362} height={362} />
        </motion.div>
      </div>
    </section>
  );
}
