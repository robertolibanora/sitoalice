const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Anno nel footer
document.querySelectorAll("#year").forEach((el) => (el.textContent = new Date().getFullYear()));

// Immagini mancanti: nascondo l'icona "rotta" e lascio lo sfondo colorato
document.querySelectorAll("img").forEach((img) => {
  const hide = () => (img.style.visibility = "hidden");
  if (img.complete && img.naturalWidth === 0) hide();
  img.addEventListener("error", hide);
});

/* ---------- Menu mobile ---------- */
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("main-nav");

toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Chiudi menu" : "Apri menu");
});
nav.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

/* ---------- Comparsa allo scorrimento ---------- */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      revealObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);
document.querySelectorAll(".reveal").forEach((el, i) => {
  // piccolo ritardo a cascata tra elementi vicini
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
  revealObserver.observe(el);
});

/* ---------- Contatori ---------- */
const countObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number(el.dataset.count);
      countObserver.unobserve(el);
      if (reduceMotion || target === 0) return (el.textContent = target);
      const start = performance.now();
      const dur = 1400;
      const step = (now) => {
        const t = clamp((now - start) / dur, 0, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  },
  { threshold: 0.6 }
);
document.querySelectorAll(".count").forEach((el) => countObserver.observe(el));

/* ---------- Card inclinabili e pulsanti magnetici (solo mouse) ---------- */
if (finePointer && !reduceMotion) {
  document.querySelectorAll(".tilt").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.classList.add("is-tilting");
      card.style.setProperty("--ry", `${(x - 0.5) * 10}deg`);
      card.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
      card.style.setProperty("--mx", `${x * 100}%`);
      card.style.setProperty("--my", `${y * 100}%`);
    });
    card.addEventListener("pointerleave", () => {
      card.classList.remove("is-tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });

  document.querySelectorAll(".magnetic").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      btn.style.transform = `translate(${x * 0.2}px, ${y * 0.3}px)`;
    });
    btn.addEventListener("pointerleave", () => (btn.style.transform = ""));
  });
}

/* ---------- Effetti legati allo scorrimento ---------- */
const header = document.querySelector(".site-header");
const progress = document.querySelector(".scroll-progress span");
const parallaxEls = [...document.querySelectorAll("[data-parallax]")];
const ribbons = [...document.querySelectorAll(".ribbon-track")];
const stackCards = [...document.querySelectorAll(".stack-card")];

const hSection = document.querySelector(".hscroll");
const hTrack = hSection?.querySelector(".hscroll-track");
const hMeter = hSection?.querySelector(".hscroll-meter span");
const desktop = window.matchMedia("(min-width: 900px)");
let hDistance = 0;

// I nastri vengono duplicati finché non coprono due volte lo schermo, così lo scorrimento è continuo
ribbons.forEach((track) => {
  const original = track.innerHTML;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  let copies = 1;
  while (track.scrollWidth < window.innerWidth * 3 && copies < 20) {
    track.insertAdjacentHTML("beforeend", original);
    copies++;
  }
  // larghezza di una copia (gap compreso): spostandosi di questa misura il nastro si ripete identico
  track._unit = (track.scrollWidth + gap) / copies;
  track._x = 0;
});

function layoutHScroll() {
  if (!hSection) return;
  const pin = desktop.matches && !reduceMotion;
  hSection.classList.toggle("is-pinned", pin);
  if (!pin) {
    hSection.style.height = "";
    hTrack.style.transform = "";
    return;
  }
  hDistance = Math.max(0, hTrack.scrollWidth - window.innerWidth);
  hSection.style.height = `${hDistance + window.innerHeight}px`;
}
layoutHScroll();
window.addEventListener("resize", layoutHScroll);
window.addEventListener("load", layoutHScroll);

// Su mobile la barrina segue lo scorrimento manuale delle card
hTrack?.addEventListener("scroll", () => {
  if (hSection.classList.contains("is-pinned")) return;
  const max = hTrack.scrollWidth - hTrack.clientWidth;
  hMeter.style.transform = `scaleX(${max ? hTrack.scrollLeft / max : 0})`;
}, { passive: true });

let lastY = window.scrollY;
let velocity = 0;

function frame() {
  const y = window.scrollY;
  const vh = window.innerHeight;
  const delta = y - lastY;
  velocity += (delta - velocity) * 0.15;

  // header: diventa solido dopo l'apertura e si nasconde scendendo
  header.classList.toggle("scrolled", y > 40);
  header.classList.toggle("hidden", delta > 4 && y > vh && !nav.classList.contains("open"));
  if (delta < -4) header.classList.remove("hidden");

  // barra di avanzamento
  const max = document.documentElement.scrollHeight - vh;
  if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  if (!reduceMotion) {
    // parallasse
    parallaxEls.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      const offset = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax);
      el.style.translate = `0 ${offset}px`;
    });

    // nastri: velocità base + spinta in base a quanto velocemente scorri
    ribbons.forEach((track) => {
      const dir = Number(track.dataset.speed);
      track._x -= dir * (0.6 + Math.abs(velocity) * 0.35);
      const unit = track._unit;
      if (track._x <= -unit) track._x += unit;
      if (track._x > 0) track._x -= unit;
      track.style.transform = `translate3d(${track._x}px,0,0)`;
    });

    // card impilate: quelle coperte si rimpiccioliscono un po'
    stackCards.forEach((card, i) => {
      const next = stackCards[i + 1];
      if (!next) return;
      const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
      const t = clamp(1 - gap / card.offsetHeight, 0, 1);
      card.style.transform = `scale(${1 - t * 0.06})`;
      card.style.filter = `brightness(${1 - t * 0.2})`;
    });
  }

  // servizi: scorrimento verticale trasformato in orizzontale
  if (hSection?.classList.contains("is-pinned")) {
    const r = hSection.getBoundingClientRect();
    const p = clamp(-r.top / (hSection.offsetHeight - vh), 0, 1);
    hTrack.style.transform = `translate3d(${-p * hDistance}px,0,0)`;
    hMeter.style.transform = `scaleX(${p})`;
  }

  lastY = y;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- Form contatti ---------- */
const form = document.getElementById("contact-form");
if (form) {
const statusEl = form.querySelector(".form-status");

/*
 * Indirizzo a cui inviare i dati del form: l'API del backend FastAPI.
 * Lascialo vuoto per la modalità demo (nessun invio reale).
 */
const FORM_ENDPOINT = "/api/contacts";

const rules = {
  nome: (v) => v.trim().length >= 2 || "Inserisci il nome.",
  cognome: (v) => v.trim().length >= 2 || "Inserisci il cognome.",
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Inserisci un indirizzo email valido.",
  telefono: (v) => /^\+?[\d\s.\-/()]{6,20}$/.test(v.trim()) || "Inserisci un numero di telefono valido.",
  localita: (v) => v.trim().length >= 2 || "Inserisci la località.",
  privacy: (_, el) => el.checked || "È necessario accettare il trattamento dei dati.",
};

function validateField(name) {
  const el = form.elements[name];
  const field = el.closest(".field");
  const result = rules[name](el.value, el);
  const message = result === true ? "" : result;
  field.querySelector(".error").textContent = message;
  field.classList.toggle("invalid", Boolean(message));
  el.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}

Object.keys(rules).forEach((name) => {
  const el = form.elements[name];
  el.addEventListener("blur", () => validateField(name));
  el.addEventListener("input", () => {
    if (el.closest(".field").classList.contains("invalid")) validateField(name);
  });
  el.addEventListener("change", () => validateField(name));
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.textContent = "";
  statusEl.className = "form-status";

  const invalid = Object.keys(rules).filter((name) => !validateField(name));
  if (invalid.length) {
    form.elements[invalid[0]].focus();
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Invio in corso...";

  try {
    if (FORM_ENDPOINT) {
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        // errori di validazione del server: li mostro sotto i campi
        const fields = Object.entries(body.errors || {}).filter(([name]) => form.elements[name]);
        fields.forEach(([name, message]) => {
          const field = form.elements[name].closest(".field");
          field.querySelector(".error").textContent = message;
          field.classList.add("invalid");
        });
        if (fields.length) {
          form.elements[fields[0][0]].focus();
          return;
        }
        throw new Error(res.status === 429 ? "rate" : "Invio non riuscito");
      }
    } else {
      console.info("Modalità demo: dati del form", data);
    }
    form.reset();
    statusEl.textContent = "Grazie! Abbiamo ricevuto la tua richiesta, ti ricontatteremo a breve.";
    statusEl.classList.add("ok");
  } catch (err) {
    statusEl.textContent =
      err.message === "rate"
        ? "Hai inviato troppe richieste, riprova tra un minuto."
        : "Si è verificato un errore. Riprova o contattaci telefonicamente.";
    statusEl.classList.add("ko");
  } finally {
    button.disabled = false;
    button.textContent = "Invia richiesta";
  }
});
} // fine form contatti
