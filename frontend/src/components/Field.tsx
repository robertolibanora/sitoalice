/** Campo di testo con etichetta che "galleggia" sopra il valore e messaggio di errore animato. */
import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { AnimatePresence, motion } from "motion/react";

type Common = { label: string; error?: string; className?: string };

export function Field({
  label,
  error,
  className,
  multiline,
  ...props
}: Common &
  ({ multiline?: false } & InputHTMLAttributes<HTMLInputElement> | ({ multiline: true } & TextareaHTMLAttributes<HTMLTextAreaElement>))) {
  const generated = useId();
  const id = (props as { id?: string }).id ?? generated;
  const errId = `${id}-err`;
  const shared = {
    id,
    placeholder: " ", // serve al CSS (:placeholder-shown) per far salire l'etichetta
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errId : undefined,
  };
  return (
    <div className={`field ${error ? "is-invalid" : ""} ${className ?? ""}`}>
      {multiline ? (
        <textarea {...(props as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...shared} />
      ) : (
        <input {...(props as InputHTMLAttributes<HTMLInputElement>)} {...shared} />
      )}
      <label htmlFor={id}>{label}</label>
      <span className="field-line" aria-hidden="true" />
      <AnimatePresence>
        {error && (
          <motion.span id={errId} className="field-error" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            {error}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Check({ label, error, ...props }: { label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={`check ${error ? "is-invalid" : ""}`}>
      <input type="checkbox" id={id} aria-invalid={error ? true : undefined} {...props} />
      <label htmlFor={id}>
        <span className="check-box" aria-hidden="true">
          <svg viewBox="0 0 16 16"><path d="M3 8.5 6.5 12 13 4.5" /></svg>
        </span>
        {label}
      </label>
      <AnimatePresence>
        {error && (
          <motion.span className="field-error" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {error}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Spunta disegnata a mano per i messaggi di conferma. */
export function SuccessMark() {
  return (
    <svg className="success-mark" viewBox="0 0 80 80" aria-hidden="true">
      <motion.circle cx="40" cy="40" r="36" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: "easeOut" }} />
      <motion.path d="M24 41 35 52 57 29" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.55, ease: "easeOut" }} />
    </svg>
  );
}

/** Campo nascosto anti-spam: le persone non lo vedono, i bot lo compilano. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        Sito web
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
