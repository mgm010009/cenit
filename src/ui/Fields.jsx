import { useId, useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';

export function Field({ label, hint, error, optional, children }) {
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

export const TextArea = ({ label, hint, optional, onChange, rows = 2, ...props }) => (
  <Field {...{ label, hint, optional }}>
    {(id) => <textarea id={id} className="input" rows={rows} onChange={(e) => onChange(e.target.value)} {...props} />}
  </Field>
);

export const DateField = ({ label, hint, error, optional, onChange, ...props }) => (
  <Field {...{ label, hint, error, optional }}>
    {(id) => <input id={id} type="date" className="input" aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} {...props} />}
  </Field>
);

export const SelectField = ({ label, hint, error, optional, value, onChange, children }) => (
  <Field {...{ label, hint, error, optional }}>
    {(id) => (
      <span className="select">
        <select id={id} className="input" value={value ?? ''} aria-invalid={!!error} onChange={(e) => onChange(e.target.value || null)}>{children}</select>
        <ChevronDown size={18} aria-hidden="true" />
      </span>
    )}
  </Field>
);

/** Grupo de opciones con un indicador que se desliza. */
export function Segmented({ options, value, onChange, label, size }) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className={`segmented ${size === 'small' ? 'segmented-small' : ''}`} role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': index }}>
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

export function Switch({ checked, onChange, label, hint }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch-row" onClick={() => onChange(!checked)}>
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <i className="switch" aria-hidden="true" />
    </button>
  );
}

const digits = (text, max) => Math.min(max, Number(text.replace(/\D/g, '')) || 0);

/** Duración en horas y minutos: se puede escribir, sumar o restar, o tocar un valor habitual. */
export function DurationField({ label, value, onChange, step = 15, presets = [], hint, error, optional, max = 59940 }) {
  const [editing, setEditing] = useState(null);
  const h = Math.floor(value / 60);
  const m = value % 60;
  const box = (key, shown, limit, apply, name) => (
    <label className="duration-box">
      <input
        inputMode="numeric"
        aria-label={`${label}: ${name}`}
        value={editing?.key === key ? editing.text : shown}
        onFocus={(e) => { setEditing({ key, text: shown ? String(shown) : '' }); e.target.select(); }}
        onBlur={() => setEditing(null)}
        onChange={(e) => { const n = digits(e.target.value, limit); setEditing({ key, text: e.target.value ? String(n) : '' }); onChange(Math.min(max, apply(n))); }}
      />
      <span>{name === 'horas' ? 'h' : 'min'}</span>
    </label>
  );
  const nudge = (dir) => onChange(Math.min(max, Math.max(0, dir > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step)));
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">{label}{optional && <em>opcional</em>}</span>
      <div className="duration">
        <button type="button" className="icon-btn" onClick={() => nudge(-1)} disabled={!value} aria-label={`Quitar ${step} minutos`}><Minus size={18} /></button>
        <div className="duration-boxes">
          {box('h', h, 999, (n) => n * 60 + m, 'horas')}
          {box('m', m, 59, (n) => h * 60 + n, 'minutos')}
        </div>
        <button type="button" className="icon-btn" onClick={() => nudge(1)} aria-label={`Añadir ${step} minutos`}><Plus size={18} /></button>
      </div>
      {presets.length > 0 && (
        <div className="chips chips-fill">
          {presets.map((p) => (
            <button key={p.value} type="button" className="chip" aria-pressed={value === p.value} onClick={() => onChange(p.value)}>{p.label}</button>
          ))}
        </div>
      )}
      {error ? <p className="field-error" role="alert">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export const SESSION_PRESETS = [
  { value: 30, label: '30 min' }, { value: 45, label: '45 min' }, { value: 60, label: '1 h' }, { value: 90, label: '1 h 30' }, { value: 120, label: '2 h' },
];
export const EXAM_PRESETS = [1, 2, 3, 6, 10].map((h) => ({ value: h * 60, label: `${h} h` }));
