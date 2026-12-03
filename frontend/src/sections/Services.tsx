/** Servizi: sette card con foto, icona e nome. Su telefono diventano un carosello da scorrere col dito. */
import { motion } from "motion/react";
import { Icon, type IconName } from "../components/icons";
import { Reveal } from "../components/fx";
import { useCalm } from "../lib/hooks";

const SERVICES: { title: string; img: string; icon: IconName }[] = [
  { title: "Sgomberi appartamenti", img: "/images/appartamento.webp", icon: "home" },
  { title: "Sgomberi cantine e soffitte", img: "/images/cantina.webp", icon: "stairs" },
  { title: "Sgomberi garage", img: "/images/garage.webp", icon: "car" },
  { title: "Sgomberi uffici e locali commerciali", img: "/images/ufficio.webp", icon: "briefcase" },
  { title: "Sgomberi dopo traslochi", img: "/images/sgombero.webp", icon: "truck" },
  { title: "Sgomberi completi", img: "/images/sgombero-completo.jpg", icon: "sofa" },
  { title: "Ritiro mobili e arredamento", img: "/images/ritiro-mobili.jpg", icon: "recycle" },
];

export function Services() {
  const calm = useCalm();
  return (
    <section id="servizi" className="section services">
      <div className="container">
        <Reveal as="div" className="section-head center">
          <p className="kicker">I nostri servizi</p>
          <h2>Tutti gli sgomberi, un solo partner</h2>
          <p>Offriamo soluzioni complete per liberare i tuoi spazi, in casa, in ufficio e in ogni ambiente.</p>
        </Reveal>
        <ul className="services-grid">
          {SERVICES.map((s, i) => (
            <motion.li
              key={s.title}
              className="service-card"
              initial={calm ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -8% 0px" }}
              transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1], delay: i * 0.06 }}
            >
              <div className="service-media">
                <img src={s.img} alt="" loading="lazy" decoding="async" />
              </div>
              <div className="service-body">
                <span className="service-icon"><Icon name={s.icon} size={30} /></span>
                <h3>{s.title}</h3>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
