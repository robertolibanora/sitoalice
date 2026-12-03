import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Field, Honeypot, SuccessMark } from "../components/Field";
import { Magnetic, Reveal } from "../components/fx";
import { PhoneIcon, WhatsAppIcon } from "../components/icons";
import { PHONES, WHATSAPP_URL } from "../lib/contacts";
import { ApiError, api } from "../lib/api";
import { rules, validate } from "../lib/utils";

const EMPTY = { nome: "", cognome: "", email: "", telefono: "", localita: "", note: "" };
type Values = typeof EMPTY;

const SCHEMA = {
  nome: rules.name("il nome"),
  cognome: rules.name("il cognome"),
  email: rules.email,
  telefono: rules.phone,
  localita: rules.name("la località"),
};

export function Contact() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [privacy, setPrivacy] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [message, setMessage] = useState("");

  const set = (key: keyof Values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors(({ [key]: _, ...rest }) => rest);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    const found: Record<string, string> = validate(values, SCHEMA) as Record<string, string>;
    if (!privacy) found.privacy = "È necessario accettare il trattamento dei dati.";
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`contact-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setState("sending");
    try {
      await api.contact({ ...values, privacy, website });
      setState("sent");
      setValues(EMPTY);
      setPrivacy(false);
    } catch (err) {
      setState("idle");
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields);
      else setMessage(err instanceof ApiError ? err.message : "Si è verificato un errore, riprova.");
    }
  }

  return (
    <>
    <section id="contatti" className="contact-band">
      <div className="contact-red">
        <div className="contact-red-inner">
          <span className="contact-phone-badge" aria-hidden="true"><PhoneIcon size={34} /></span>
          <div>
            <h2>Contattaci subito</h2>
            <p>Siamo a tua disposizione per un sopralluogo e un preventivo gratuito.</p>
            <p className="script">Il tuo spazio, la nostra priorità.</p>
          </div>
        </div>
      </div>
      <div className="contact-white">
        <Reveal as="div" className="contact-numbers">
          <p className="numbers-title"><PhoneIcon size={18} /> I nostri numeri</p>
          <ul>
            {PHONES.map((p) => (
              <li key={p.tel}>
                <a href={`tel:${p.tel}`}>
                  <span className="num-icon"><PhoneIcon size={16} /></span>
                  <span className="num-name">{p.name}</span>
                  <span className="num-value">{p.display}</span>
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal as="div" className="contact-cta" delay={0.15}>
          <a href="#preventivo" className="brush">Richiedi un preventivo</a>
          <svg className="brush-arrow" viewBox="0 0 60 70" aria-hidden="true">
            <path d="M40 4C12 14 6 40 26 62M26 62l-2-14M26 62l13-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <Magnetic>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-green btn-lg">
              <WhatsAppIcon size={26} /> WhatsApp
            </a>
          </Magnetic>
        </Reveal>
      </div>
    </section>

    <section id="preventivo" className="section quote">
      <div className="container contact-inner">
        <div className="contact-intro">
          <p className="kicker">Preventivo gratuito</p>
          <h2>Preferisci scriverci?</h2>
          <Reveal as="p" className="lead" delay={0.1}>
            Lasciaci i tuoi dati e una breve descrizione: ti ricontattiamo entro 24 ore lavorative.
          </Reveal>
          <Reveal as="div" className="contact-points" delay={0.2}>
            <span>✓ Sopralluogo gratuito</span>
            <span>✓ Preventivo chiaro</span>
            <span>✓ Nessun impegno</span>
          </Reveal>
        </div>

        <Reveal className="form-card" delay={0.1}>
          <AnimatePresence mode="wait">
            {state === "sent" ? (
              <motion.div key="ok" className="form-success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <SuccessMark />
                <h3>Grazie, richiesta inviata!</h3>
                <p>Ti ricontatteremo entro 24 ore lavorative.</p>
                <button type="button" className="btn btn-outline-dark" onClick={() => setState("idle")}>
                  Invia un'altra richiesta
                </button>
              </motion.div>
            ) : (
              <motion.form key="form" noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}>
                <Honeypot value={website} onChange={setWebsite} />
                <div className="form-row">
                  <Field label="Nome *" id="contact-nome" name="nome" autoComplete="given-name" value={values.nome} onChange={set("nome")} error={errors.nome} />
                  <Field label="Cognome *" name="cognome" autoComplete="family-name" value={values.cognome} onChange={set("cognome")} error={errors.cognome} />
                </div>
                <div className="form-row">
                  <Field label="Email *" type="email" name="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
                  <Field label="Telefono *" type="tel" name="telefono" autoComplete="tel" inputMode="tel" value={values.telefono} onChange={set("telefono")} error={errors.telefono} />
                </div>
                <Field label="Località *" name="localita" autoComplete="address-level2" value={values.localita} onChange={set("localita")} error={errors.localita} />
                <Field
                  multiline
                  label="Note: cosa c'è da sgomberare, metratura, piano, tempistiche..."
                  name="note"
                  rows={4}
                  value={values.note}
                  onChange={set("note")}
                />
                <Check
                  label="Acconsento al trattamento dei dati personali ai sensi del Regolamento UE 2016/679 (GDPR). *"
                  checked={privacy}
                  onChange={(e) => {
                    setPrivacy(e.target.checked);
                    if (e.target.checked) setErrors(({ privacy: _, ...rest }) => rest);
                  }}
                  error={errors.privacy}
                />
                <Magnetic className="magnetic-block" strength={0.15}>
                  <button type="submit" className="btn btn-red btn-full btn-lg" disabled={state === "sending"}>
                    {state === "sending" ? <span className="spinner" aria-label="Invio in corso" /> : "Invia richiesta →"}
                  </button>
                </Magnetic>
                <p className="form-status" role="status">{message}</p>
              </motion.form>
            )}
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
    </>
  );
}
