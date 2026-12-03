import Lenis from "lenis";

/** Istanza unica di Lenis (scorrimento fluido). null se l'utente preferisce meno animazioni. */
let lenis: Lenis | null = null;

export function startLenis() {
  if (lenis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return lenis;
  lenis = new Lenis({ autoRaf: true, lerp: 0.09, smoothWheel: true });
  return lenis;
}

export function stopLenis() {
  lenis?.destroy();
  lenis = null;
}

export const HEADER_OFFSET = -84;

/** Scorre a un elemento (o in cima) rispettando la barra in alto. */
export function scrollToTarget(target: string | HTMLElement | number, immediate = false) {
  if (lenis) {
    lenis.scrollTo(target, { offset: typeof target === "number" ? 0 : HEADER_OFFSET, immediate, duration: 1.4 });
    return;
  }
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (typeof el === "number") window.scrollTo({ top: el, behavior: immediate ? "auto" : "smooth" });
  else if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET, behavior: immediate ? "auto" : "smooth" });
}

/** Blocca lo scorrimento della pagina (es. con il carrello aperto). */
export function lockScroll(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.classList.toggle("is-locked", locked);
}
