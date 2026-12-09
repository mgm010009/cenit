import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

function Field({ label, hint, error, optional, children }) {
  const id = useId();
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}{optional && <em>opcional</em>}</label>
      {children(id)}
      {error ? <p className="field-error" role="alert">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export const TextField = ({ label, hint, error, optional, onChange, ...props }) => (
  <Field {...{ label, hint, error, optional }}>
    {(id) => <input id={id} className="input" autoComplete="off" aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} {...props} />}
  </Field>
);

/** El dato principal de un formulario: grande, sin caja, lo primero que se escribe. */
export function TitleField({ label, value, onChange, error, placeholder }) {
  return (
    <div className={`title-field ${error ? 'has-error' : ''}`}>
      <input value={value} aria-label={label} aria-invalid={!!error} placeholder={placeholder} autoComplete="off" enterKeyHint="done" onChange={(e) => onChange(e.target.value)} />
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}

export const TextArea = ({ label, hint, optional, onChange, rows = 2, ...props }) => (
  <Field {...{ label, hint, optional }}>
    {(id) => <textarea id={id} className="input" rows={rows} onChange={(e) => onChange(e.target.value)} {...props} />}
  </Field>
);

/**
 * Grupo de opciones con un indicador que se desliza. Cada opción puede llevar `size`
 * para ocupar más ancho cuando su texto es más largo.
 */
export function Segmented({ options, value, onChange, label, size }) {
  const sizes = options.map((o) => o.size || 1);
  const total = sizes.reduce((a, b) => a + b, 0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const before = sizes.slice(0, index).reduce((a, b) => a + b, 0);
  return (
    <div className={`segmented ${size === 'small' ? 'segmented-small' : ''}`} role="radiogroup" aria-label={label}
      style={{ '--cols': sizes.map((s) => `minmax(0, ${s}fr)`).join(' '), '--w': sizes[index] / total, '--x': before / sizes[index] }}>
      <span className="segmented-thumb" aria-hidden="true" />
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}{o.count !== undefined && <small>{o.count}</small>}
        </button>
      ))}
    </div>
  );
}

export const SegmentedField = ({ label, hint, ...props }) => (
  <div className="field">
    <span className="field-label">{label}</span>
    <Segmented label={label} {...props} />
    {hint && <p className="field-hint">{hint}</p>}
  </div>
);

/** Elegir una opción entre pocas, con textos de cualquier largo. */
export function ChoiceField({ label, optional, options, value, onChange }) {
  return (
    <div className="field">
      <span className="field-label">{label}{optional && <em>opcional</em>}</span>
      <div className="chips" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.value ?? 'ninguno'} type="button" role="radio" className="chip" aria-checked={o.value === value} style={o.color ? { '--a': o.color } : undefined} onClick={() => onChange(o.value)}>
            {o.icon && <o.icon size={15} aria-hidden="true" />}{o.label}{o.note && <small>{o.note}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch-row" onClick={() => onChange(!checked)}>
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <i className="switch" aria-hidden="true" />
    </button>
  );
}

/** Lo que casi nunca se cambia, plegado para que el formulario sea corto. */
export function MoreOptions({ open, onToggle, summary, children }) {
  return (
    <div className="more">
      <button type="button" className="disclosure" aria-expanded={open} onClick={onToggle}>
        <span>Más opciones{summary && !open && <small>{summary}</small>}</span><ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && <div className="reveal">{children}</div>}
    </div>
  );
}
