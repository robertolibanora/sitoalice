/**
 * Piccoli componenti di animazione riutilizzati in tutto il sito.
 */
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import {
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "motion/react";
import { useCalm, useFinePointer } from "../lib/hooks";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/* ---------- Testo che entra parola per parola, da sotto una maschera ---------- */
export function SplitText({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  stagger = 0.06,
  once = true,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  stagger?: number;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once, margin: "0px 0px -10% 0px" });
  const calm = useCalm();
  // Le parole tra *asterischi* (anche più di una) ricevono l'evidenziazione a gradiente;
  // "|" (o "\n") va a capo. Lo spazio sta FUORI dalla maschera inline-block, altrimenti sparisce.
  const tokens: { word: string; hl: boolean; br: boolean }[] = [];
  let inHl = false;
  for (const raw of text.replace(/\\n|\n/g, " | ").split(/\s+/).filter(Boolean)) {
    if (raw === "|") { tokens.push({ word: "", hl: false, br: true }); continue; }
    const opens = raw.startsWith("*");
    const closes = raw.length > 1 && raw.endsWith("*");
    const hl = inHl || opens;
    tokens.push({ word: raw.replace(/\*/g, ""), hl, br: false });
    if (opens && !closes) inHl = true;
    if (closes) inHl = false;
  }
  let n = 0;
  return (
    <Tag ref={ref} className={className} aria-label={text.replace(/\*|\\n|\n|\|/g, " ").replace(/\s+/g, " ").trim()}>
      {tokens.map((t, i) => {
        if (t.br) return <br key={i} />;
        const idx = n++;
        const next = tokens[i + 1];
        return (
          <Fragment key={i}>
            <span className="split-mask" aria-hidden="true">
              <motion.span
                className={t.hl ? "split-word hl" : "split-word"}
                initial={calm ? false : { y: "110%", rotate: 4 }}
                animate={inView || calm ? { y: "0%", rotate: 0 } : undefined}
                transition={{ duration: 0.9, ease: EASE, delay: delay + idx * stagger }}
              >
                {t.word}
              </motion.span>
            </span>
            {next && !next.br && " "}
          </Fragment>
        );
      })}
    </Tag>
  );
}

/* ---------- Comparsa generica allo scorrimento ---------- */
export function Reveal({
  children,
  delay = 0,
  y = 40,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "p" | "li" | "section" | "article";
}) {
  const calm = useCalm();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={calm ? false : { opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </Comp>
  );
}

/* ---------- Elemento "magnetico": segue leggermente il cursore ---------- */
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(0, { stiffness: 220, damping: 15, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 15, mass: 0.4 });
  const fine = useFinePointer();
  const calm = useCalm();
  const active = fine && !calm;
  return (
    <motion.span
      ref={ref}
      className={`magnetic ${className ?? ""}`}
      style={active ? { x, y } : undefined}
      onPointerMove={(e) => {
        if (!active || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/* ---------- Card inclinabile in 3D con riflesso che segue il cursore ---------- */
export function Tilt({
  children,
  className,
  max = 10,
  style,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  style?: CSSProperties;
  as?: "div" | "article";
}) {
  const fine = useFinePointer();
  const calm = useCalm();
  const rx = useSpring(0, { stiffness: 180, damping: 18 });
  const ry = useSpring(0, { stiffness: 180, damping: 18 });
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const glow = useMotionTemplate`radial-gradient(520px circle at ${mx}% ${my}%, rgba(255,255,255,.22), transparent 42%)`;
  const active = fine && !calm;
  const Comp = motion[as];
  return (
    <Comp
      className={`tilt ${className ?? ""}`}
      style={{ ...style, ...(active ? { rotateX: rx, rotateY: ry, transformPerspective: 1000 } : {}) }}
      onPointerMove={(e) => {
        if (!active) return;
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ry.set((px - 0.5) * max * 2);
        rx.set((0.5 - py) * max * 2);
        mx.set(px * 100);
        my.set(py * 100);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
      {active && <motion.span className="tilt-glow" style={{ background: glow }} aria-hidden="true" />}
    </Comp>
  );
}

/* ---------- Nastro a scorrimento infinito: accelera e si inclina con la velocità di scroll ---------- */
export function Marquee({ items, direction = 1, className }: { items: string[]; direction?: 1 | -1; className?: string }) {
  const calm = useCalm();
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const boost = useTransform(smooth, [-2000, 0, 2000], [-6, 0, 6], { clamp: false });
  const skew = useTransform(smooth, [-2000, 0, 2000], [-8, 0, 8]);
  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`);
  const dir = useRef(direction);

  useAnimationFrame((_, delta) => {
    if (calm) return;
    let move = dir.current * -2.2 * (delta / 1000);
    const b = boost.get();
    if (b < 0) dir.current = (-direction as 1 | -1);
    else if (b > 0) dir.current = direction;
    move += dir.current * -Math.abs(b) * (delta / 1000);
    base.set(base.get() + move);
  });

  const row = [...items, ...items];
  return (
    <div className={`marquee ${className ?? ""}`} aria-hidden="true">
      <motion.div className="marquee-track" style={{ x, skewX: calm ? 0 : skew }}>
        {[0, 1].map((copy) => (
          <div className="marquee-group" key={copy}>
            {row.map((t, i) => (
              <span key={i} className="marquee-item">
                {t}
                <i>✦</i>
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/* ---------- Numero che conta fino al valore quando entra nello schermo ---------- */
export function Counter({ to, suffix = "", duration = 1.6 }: { to: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const [value, setValue] = useState(0);
  const calm = useCalm();
  useEffect(() => {
    if (!inView) return;
    if (calm) return setValue(to);
    const controls = animate(0, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [inView, to, duration, calm]);
  return (
    <span ref={ref} className="counter">
      {value}
      {suffix}
    </span>
  );
}

/* ---------- Barra di avanzamento della pagina ---------- */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}

/* ---------- Omino del trasloco: attraversa la sua "strada" mentre la sezione scorre sullo schermo ---------- */
export function MoverLane({ className = "" }: { className?: string }) {
  const calm = useCalm();
  const laneRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const { scrollYProgress } = useScroll({ target: laneRef, offset: ["start end", "end start"] });
  const velocity = useVelocity(scrollY);
  const progress = useSpring(scrollYProgress, { stiffness: 70, damping: 20 });
  const [span, setSpan] = useState(0);

  useEffect(() => {
    const measure = () => setSpan(Math.max(0, (laneRef.current?.offsetWidth ?? 0) - (walkerRef.current?.offsetWidth ?? 0)));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const x = useTransform(progress, (p) => p * span);
  const bob = useMotionValue(0);
  const tilt = useMotionValue(0);
  const face = useSpring(1, { stiffness: 300, damping: 26 });
  const shadow = useMotionValue(1);
  const state = useRef({ phase: 0, amp: 0, last: 0 });

  useAnimationFrame((_, delta) => {
    const s = state.current;
    const y = scrollY.get();
    const moved = Math.abs(y - s.last);
    s.last = y;
    const v = velocity.get();
    // il passo si accende quando si scorre e si spegne piano quando ci si ferma
    const target = Math.min(1, Math.abs(v) / 600);
    s.amp += (target - s.amp) * Math.min(1, delta / 120);
    s.phase += moved * 0.045 + s.amp * delta * 0.012;
    if (v > 30) face.set(1);
    else if (v < -30) face.set(-1);
    const step = Math.abs(Math.sin(s.phase));
    bob.set(-step * 9 * s.amp);
    tilt.set(Math.sin(s.phase) * 5 * s.amp);
    shadow.set(1 - step * 0.25 * s.amp);
  });

  return (
    <div ref={laneRef} className={`mover-lane ${className}`} aria-hidden="true">
      <motion.div ref={walkerRef} className="mover-walker" style={calm ? undefined : { x }}>
        <motion.span className="mover-shadow" style={{ scaleX: shadow }} />
        <motion.img
          src="/images/omino-trasloco.webp"
          alt=""
          width={362}
          height={362}
          draggable={false}
          style={calm ? undefined : { y: bob, rotate: tilt, scaleX: face }}
        />
      </motion.div>
    </div>
  );
}

/* ---------- Cursore personalizzato (solo mouse) ---------- */
export function Cursor() {
  const fine = useFinePointer();
  const calm = useCalm();
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 500, damping: 40, mass: 0.6 });
  const [mode, setMode] = useState<"" | "hover" | "view" | "down">("");
  const [label, setLabel] = useState("");
  const enabled = fine && !calm;

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("has-cursor");
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const t = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor], a, button, input, textarea, select, label");
      const custom = t?.dataset.cursor;
      setLabel(custom && custom !== "hover" ? custom : "");
      setMode(custom && custom !== "hover" ? "view" : t ? "hover" : "");
    };
    const down = () => setMode((m) => (m === "view" ? m : "down"));
    const up = () => setMode((m) => (m === "down" ? "hover" : m));
    const leave = () => {
      x.set(-100);
      y.set(-100);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", leave);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;
  return (
    <>
      <motion.div className="cursor-dot" style={{ x, y }} aria-hidden="true" />
      <motion.div className={`cursor-ring ${mode}`} style={{ x: rx, y: ry }} aria-hidden="true">
        {label && <span>{label}</span>}
      </motion.div>
    </>
  );
}
