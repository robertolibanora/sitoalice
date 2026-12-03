/** Frase gigante le cui parole si "accendono" una alla volta mentre scorri. */
import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useCalm } from "../lib/hooks";

const TEXT =
  "Ogni spazio liberato è un nuovo inizio. Svuotiamo, separiamo, ricicliamo e puliamo: tu ritrovi casa, garage o ufficio pronti per ciò che verrà.";
const HIGHLIGHT = new Set(["nuovo", "inizio.", "ricicliamo", "pronti"]);

export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const calm = useCalm();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = TEXT.split(" ");
  return (
    <section className="manifesto" aria-label="La nostra filosofia">
      <div className="container">
        <p ref={ref} className="manifesto-text">
          {words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} hl={HIGHLIGHT.has(w)} calm={calm}>
              {w}
            </Word>
          ))}
        </p>
      </div>
    </section>
  );
}

function Word({
  children,
  progress,
  range,
  hl,
  calm,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
  hl: boolean;
  calm: boolean;
}) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [12, 0]);
  return (
    <motion.span className={hl ? "mw hl" : "mw"} style={calm ? undefined : { opacity, y }}>
      {children}{" "}
    </motion.span>
  );
}
