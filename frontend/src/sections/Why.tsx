/** Perché sceglierci: testo a sinistra, sei punti con icona a destra. */
import { Reveal } from "../components/fx";
import { Icon, type IconName } from "../components/icons";

const POINTS: { icon: IconName; label: string }[] = [
  { icon: "stopwatch", label: "Interventi rapidi" },
  { icon: "worker", label: "Personale professionale" },
  { icon: "search", label: "Sopralluogo gratuito" },
  { icon: "doc", label: "Preventivo senza impegno" },
  { icon: "recycle", label: "Smaltimento a norma" },
  { icon: "shield", label: "Massima attenzione agli ambienti" },
];

export function Why() {
  return (
    <section id="perche-noi" className="why">
      <div className="container why-inner">
        <Reveal as="div" className="why-intro">
          <p className="kicker">Perché scegliere</p>
          <h2>Delta Solar Glass</h2>
          <p>
            La tua soddisfazione è la nostra priorità. Ogni intervento è seguito con cura, professionalità e attenzione ai
            dettagli.
          </p>
        </Reveal>
        <ul className="why-points">
          {POINTS.map((p, i) => (
            <Reveal as="li" key={p.label} delay={i * 0.07} y={24}>
              <span className="why-icon"><Icon name={p.icon} size={38} /></span>
              <span>{p.label}</span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
