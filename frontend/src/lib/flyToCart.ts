/** Animazione "vola nel carrello": un pallino parte dal pulsante e atterra sull'icona del carrello. */

let cartTarget: HTMLElement | null = null;

export function registerCartTarget(el: HTMLElement | null) {
  cartTarget = el;
}

export function flyToCart(from: HTMLElement, onLand?: () => void) {
  if (!cartTarget || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    onLand?.();
    return;
  }
  const a = from.getBoundingClientRect();
  const b = cartTarget.getBoundingClientRect();
  const dot = document.createElement("span");
  dot.className = "fly-dot";
  dot.style.left = `${a.left + a.width / 2 - 12}px`;
  dot.style.top = `${a.top + a.height / 2 - 12}px`;
  document.body.appendChild(dot);

  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = dot.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy - 140}px) scale(1.4)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0.9 },
    ],
    { duration: 800, easing: "cubic-bezier(.5,0,.25,1)" }
  );
  anim.onfinish = () => {
    dot.remove();
    cartTarget?.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], { duration: 400, easing: "ease-out" });
    onLand?.();
  };
}
