const money = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });

/** 2490 -> "24,90 €" */
export const euro = (cents: number) => money.format(cents / 100);

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/* ---------- Validazione (stesse regole del backend) ---------- */
type Rule = (value: string) => string | null;

export const rules = {
  name: (label: string): Rule => (v) => (v.trim().length >= 2 ? null : `Inserisci ${label}.`),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : "Inserisci un indirizzo email valido."),
  phone: (v: string) => (/^\+?[\d\s.\-/()]{6,20}$/.test(v.trim()) ? null : "Inserisci un numero di telefono valido."),
  street: (v: string) => (v.trim().length >= 4 ? null : "Inserisci via e numero civico."),
  zip: (v: string) => (/^\d{5}$/.test(v.trim()) ? null : "Il CAP deve avere 5 cifre."),
  province: (v: string) => (/^[A-Za-z]{2}$/.test(v.trim()) ? null : "Usa la sigla di 2 lettere (es. MI)."),
};

export function validate<T extends Record<string, string>>(values: T, schema: Partial<Record<keyof T, Rule>>) {
  const errors: Partial<Record<keyof T, string>> = {};
  for (const key in schema) {
    const msg = schema[key]!(values[key] ?? "");
    if (msg) errors[key] = msg;
  }
  return errors;
}
