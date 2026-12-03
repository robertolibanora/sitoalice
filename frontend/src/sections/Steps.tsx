/** Come funziona: tre card che si impilano; quelle coperte si rimpiccioliscono e si scuriscono. */
import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { SplitText } from "../components/fx";
import { useCalm } from "../lib/hooks";

const STEPS = [
  { title: "Contattaci", text: "Compila il modulo o chiamaci: ci racconti cosa c'è da sgomberare e dove.", tone: "blue", icon: "✉" },
  { title: "Sopralluogo e preventivo", text: "Valutiamo gli spazi e ti inviamo un preventivo chiaro, senza costi nascosti.", tone: "red", icon: "◎" },
  { title: "Sgombero e pulizia", text: "Nel giorno concordato svuotiamo, smaltiamo a norma e lasciamo gli ambienti puliti.", tone: "light", icon: "✓" },
];

export function Steps() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section id="come-funziona" className="section steps">
      <div className="container">
        <header className="section-head">
          <p className="eyebrow"><span className="dot" />Come funziona</p>
          <SplitText as="h2" text="Tre passi, *nessun pensiero*" />
        </header>
        <ol ref={ref} className="stack">
          {STEPS.map((s, i) => (
            <StepCard key={s.title} s={s} i={i} total={STEPS.length} progress={scrollYProgress} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function StepCard({ s, i, total, progress }: { s: (typeof STEPS)[number]; i: number; total: number; progress: MotionValue<number> }) {
  const calm = useCalm();
  const target = 1 - (total - 1 - i) * 0.06;
  const scale = useTransform(progress, [i / total, 1], [1, target]);
  const brightness = useTransform(progress, [i / total, 1], [1, 1 - (total - 1 - i) * 0.18]);
  const filter = useTransform(brightness, (b) => `brightness(${b})`);
  return (
    <li className="stack-item" style={{ top: `calc(110px + ${i * 28}px)` }}>
      <motion.div className={`stack-card tone-${s.tone}`} style={calm ? undefined : { scale, filter }}>
        <span className="stack-num">0{i + 1}</span>
        <div className="stack-body">
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </div>
        <span className="stack-icon" aria-hidden="true">{s.icon}</span>
      </motion.div>
    </li>
  );
}
