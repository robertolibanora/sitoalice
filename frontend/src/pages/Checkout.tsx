import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useShop } from "../context/ShopContext";
import { Check, Field, Honeypot, SuccessMark } from "../components/Field";
import { Magnetic, SplitText } from "../components/fx";
import { ProductThumb } from "../components/ProductThumb";
import { ApiError, api } from "../lib/api";
import { euro, rules, validate } from "../lib/utils";
import { scrollToTarget } from "../lib/scroll";

const PAYMENT_LABELS: Record<string, { label: string; hint: string }> = {
  bonifico: { label: "Bonifico bancario", hint: "Ti inviamo le coordinate via email dopo l'ordine." },
  contanti: { label: "Contanti alla consegna o al ritiro", hint: "Paghi direttamente al nostro incaricato." },
};

const EMPTY = { nome: "", cognome: "", email: "", telefono: "", indirizzo: "", citta: "", cap: "", provincia: "", note: "" };
type Values = typeof EMPTY;

// percorso dell'errore restituito dal backend -> campo del modulo
const SERVER_FIELDS: Record<string, keyof Values | "condizioni"> = {
  "customer.firstName": "nome",
  "customer.lastName": "cognome",
  "customer.email": "email",
  "customer.phone": "telefono",
  "shippingAddress.street": "indirizzo",
  "shippingAddress.city": "citta",
  "shippingAddress.zip": "cap",
  "shippingAddress.province": "provincia",
  termsAccepted: "condizioni",
};

export default function Checkout() {
  const { catalog, totals, clear, reloadCatalog, setQty, qtyOf } = useShop();
  const [values, setValues] = useState<Values>(EMPTY);
  const [terms, setTerms] = useState(false);
  const [payment, setPayment] = useState("bonifico");
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ code: string; email: string; total: number } | null>(null);

  const methods = (catalog?.paymentMethods ?? ["bonifico", "contanti"]).filter((m) => PAYMENT_LABELS[m]);
  const empty = totals.lines.length === 0;

  const set = (key: keyof Values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors(({ [key]: _, ...rest }) => rest);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    const schema = {
      nome: rules.name("il nome"),
      cognome: rules.name("il cognome"),
      email: rules.email,
      telefono: rules.phone,
      ...(totals.needsShipping ? { indirizzo: rules.street, citta: rules.name("la città"), cap: rules.zip, provincia: rules.province } : {}),
    };
    const found = validate(values, schema) as Record<string, string>;
    if (!terms) found.condizioni = "Devi accettare le condizioni di vendita e l'informativa privacy.";
    setErrors(found);
    if (Object.keys(found).length) {
      scrollToTarget(".checkout-form");
      return;
    }

    setSending(true);
    try {
      const res = await api.order({
        customer: { firstName: values.nome, lastName: values.cognome, email: values.email, phone: values.telefono },
        shippingAddress: totals.needsShipping
          ? { street: values.indirizzo, city: values.citta, zip: values.cap, province: values.provincia, country: "IT" }
          : null,
        items: totals.lines.map((l) => ({ id: l.product.id, qty: l.qty })),
        paymentMethod: payment,
        notes: values.note,
        termsAccepted: terms,
        website,
      });
      setDone({ code: res.orderId, email: values.email, total: res.totals.total });
      clear();
      reloadCatalog();
      scrollToTarget(0);
    } catch (err) {
      if (!(err instanceof ApiError)) {
        setMessage("Si è verificato un errore, riprova.");
        return;
      }
      if (err.status === 409) {
        // disponibilità cambiata nel frattempo: aggiorno catalogo e quantità nel carrello
        const fresh = await reloadCatalog();
        err.products.forEach((id) => {
          const max = fresh?.products.find((p) => p.id === id)?.stock ?? 0;
          setQty(id, Math.min(qtyOf(id), max));
        });
      }
      const mapped = Object.fromEntries(
        Object.entries(err.fields).flatMap(([path, msg]) => (SERVER_FIELDS[path] ? [[SERVER_FIELDS[path], msg]] : []))
      );
      setErrors(mapped);
      if (!Object.keys(mapped).length) setMessage(err.message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <section className="page-top">
        <div className="container">
          <motion.div className="order-done" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <SuccessMark />
            <h1>Grazie, ordine ricevuto!</h1>
            <p>
              Numero ordine <strong>{done.code}</strong> · Totale <strong>{euro(done.total)}</strong>
            </p>
            <p>Ti scriveremo a <strong>{done.email}</strong> con i dettagli per pagamento e consegna.</p>
            <Link to="/negozio" className="btn btn-red">Torna al negozio →</Link>
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-top checkout">
      <div className="container">
        <Link to="/negozio" className="back-link">← Torna al negozio</Link>
        <SplitText as="h1" className="checkout-title" text="Completa *l'ordine*" delay={0.3} />

        <div className={`checkout-grid ${empty ? "is-empty" : ""}`}>
          <form className="checkout-form" noValidate onSubmit={submit}>
            <Honeypot value={website} onChange={setWebsite} />
            <motion.fieldset initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <legend><span>01</span> I tuoi dati</legend>
              <div className="form-row">
                <Field label="Nome *" autoComplete="given-name" value={values.nome} onChange={set("nome")} error={errors.nome} />
                <Field label="Cognome *" autoComplete="family-name" value={values.cognome} onChange={set("cognome")} error={errors.cognome} />
              </div>
              <div className="form-row">
                <Field label="Email *" type="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
                <Field label="Telefono *" type="tel" autoComplete="tel" inputMode="tel" value={values.telefono} onChange={set("telefono")} error={errors.telefono} />
              </div>
            </motion.fieldset>

            <AnimatePresence initial={false}>
              {totals.needsShipping && (
                <motion.fieldset
                  key="ship"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ overflow: "hidden" }}
                >
                  <legend><span>02</span> Indirizzo di consegna</legend>
                  <Field label="Via e numero civico *" autoComplete="street-address" value={values.indirizzo} onChange={set("indirizzo")} error={errors.indirizzo} />
                  <div className="form-row form-row-3">
                    <Field label="Città *" autoComplete="address-level2" value={values.citta} onChange={set("citta")} error={errors.citta} />
                    <Field label="CAP *" inputMode="numeric" maxLength={5} autoComplete="postal-code" value={values.cap} onChange={set("cap")} error={errors.cap} />
                    <Field label="Prov. *" maxLength={2} autoComplete="address-level1" value={values.provincia} onChange={set("provincia")} error={errors.provincia} />
                  </div>
                </motion.fieldset>
              )}
            </AnimatePresence>

            <motion.fieldset initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <legend><span>{totals.needsShipping ? "03" : "02"}</span> Pagamento</legend>
              <div className="pay-options" role="radiogroup" aria-label="Metodo di pagamento">
                {methods.map((m) => (
                  <label key={m} className={`pay-option ${payment === m ? "is-active" : ""}`}>
                    <input type="radio" name="pagamento" value={m} checked={payment === m} onChange={() => setPayment(m)} />
                    <span className="pay-radio" aria-hidden="true" />
                    <span>
                      <strong>{PAYMENT_LABELS[m].label}</strong>
                      <small>{PAYMENT_LABELS[m].hint}</small>
                    </span>
                  </label>
                ))}
                <div className="pay-option is-disabled" aria-disabled="true">
                  <span className="pay-radio" aria-hidden="true" />
                  <span>
                    <strong>Carta di credito / PayPal</strong>
                    <small>Pagamento online in arrivo.</small>
                  </span>
                </div>
              </div>
              <Field multiline label="Note sull'ordine (orari, citofono...)" rows={3} value={values.note} onChange={set("note")} />
            </motion.fieldset>

            <Check
              label="Ho letto e accetto le condizioni di vendita e l'informativa privacy (Regolamento UE 2016/679). *"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked);
                if (e.target.checked) setErrors(({ condizioni: _, ...rest }) => rest);
              }}
              error={errors.condizioni}
            />
            <Magnetic className="magnetic-block" strength={0.12}>
              <button type="submit" className="btn btn-red btn-full btn-lg" disabled={sending || empty}>
                {sending ? <span className="spinner" aria-label="Invio in corso" /> : `Conferma ordine · ${euro(totals.total)}`}
              </button>
            </Magnetic>
            <p className="form-status" role="status">{message}</p>
          </form>

          <motion.aside
            className="summary"
            aria-labelledby="summary-title"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.45, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <h2 id="summary-title">Riepilogo</h2>
            {empty ? (
              <div className="cart-empty">
                <p>Il carrello è vuoto.</p>
                <Link to="/negozio" className="btn btn-red">Vai al negozio</Link>
              </div>
            ) : (
              <>
                <ul className="summary-lines">
                  <AnimatePresence initial={false}>
                    {totals.lines.map(({ product: p, qty }) => (
                      <motion.li key={p.id} layout exit={{ opacity: 0, height: 0 }}>
                        <ProductThumb product={p} className="summary-thumb" />
                        <span className="summary-name">
                          {p.name}
                          <small>{qty} × {euro(p.price)}</small>
                        </span>
                        <span className="summary-price">{euro(p.price * qty)}</span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <dl className="totals">
                  <div><dt>Subtotale</dt><dd>{euro(totals.subtotal)}</dd></div>
                  <div><dt>Spedizione</dt><dd>{totals.shipping ? euro(totals.shipping) : "Gratuita"}</dd></div>
                  <div className="totals-grand">
                    <dt>Totale</dt>
                    <dd>
                      <motion.span key={totals.total} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                        {euro(totals.total)}
                      </motion.span>
                    </dd>
                  </div>
                  <div className="totals-vat"><dt>di cui IVA</dt><dd>{euro(totals.vat)}</dd></div>
                </dl>
              </>
            )}
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
