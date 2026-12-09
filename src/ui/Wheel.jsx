import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { fmtMin } from '../lib/format.js';

const ROW = 42; // igual que --row en forms.css
const NONE = Symbol('ninguno');

/**
 * Rueda como las del iPhone. El giro es el desplazamiento propio del navegador (inercia y encaje
 * incluidos); aquí solo se pinta el relieve y se avisa del valor en cuanto pasa por el centro,
 * así que guardar con la rueda aún girando no pierde nada.
 */
export const Wheel = memo(function Wheel({ options, value, onChange, label, unit, rows = 3 }) {
  const box = useRef(null);
  const frame = useRef(0);
  const own = useRef(NONE); // último valor que salió de la propia rueda
  const latest = useRef({ options, value, onChange });
  latest.current = { options, value, onChange };
  const selected = Math.max(0, options.findIndex((o) => o.value === value));

  const paint = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const position = el.scrollTop / ROW;
    const first = Math.max(0, Math.floor(position) - 3);
    const items = el.firstChild.children;
    for (let i = first; i < Math.min(items.length, first + 8); i += 1) {
      const d = i - position;
      const away = Math.min(1, Math.abs(d) / 2);
      items[i].style.transform = `perspective(420px) rotateX(${(-d * 26).toFixed(1)}deg) scale(${(1 - away * 0.24).toFixed(3)})`;
      items[i].style.opacity = (1 - away * 0.78).toFixed(3);
    }
  }, []);

  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      paint();
      const { options: list, value: current, onChange: emit } = latest.current;
      const next = list[Math.min(list.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)))].value;
      if (next === current) return;
      own.current = next;
      emit(next);
    });
  };

  // Coloca la rueda solo cuando el valor llega de fuera (un atajo): si lo ha marcado ella, aún está girando.
  useLayoutEffect(() => {
    if (own.current !== value) box.current.scrollTop = selected * ROW;
    own.current = NONE;
    paint();
  }, [selected, value, paint]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const go = (i) => {
    const target = Math.min(options.length - 1, Math.max(0, i));
    box.current.scrollTo({ top: target * ROW, behavior: 'smooth' });
  };

  return (
    <div className="wheel" style={{ '--rows': rows }}>
      <div
        ref={box}
        className="wheel-scroll"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={selected}
        aria-valuemin={0}
        aria-valuemax={options.length - 1}
        aria-valuetext={`${options[selected]?.label} ${unit || ''}`}
        onScroll={onScroll}
        onKeyDown={(e) => {
          const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[e.key];
          if (!step) return;
          e.preventDefault();
          const next = options[Math.min(options.length - 1, Math.max(0, selected + step))];
          if (next.value !== value) onChange(next.value);
        }}
      >
        <ul>{options.map((o, i) => <li key={o.value} onClick={() => go(i)}>{o.label}</li>)}</ul>
      </div>
      {unit && <span className="wheel-unit" aria-hidden="true">{unit}</span>}
    </div>
  );
});

const range = (n, step = 1) => Array.from({ length: n }, (_, i) => ({ value: i * step, label: String(i * step) }));
const HOURS = {};
const hoursUpTo = (n) => (HOURS[n] ||= range(n + 1));
const MINUTES = { 1: range(60), 5: range(12, 5) };

/** Horas y minutos. Con pasos de 5, un valor suelto (37 min) abre la rueda de minuto en minuto. */
export function DurationWheel({ label, value, onChange, maxHours = 12, step = 5 }) {
  const h = Math.floor(value / 60);
  const m = value % 60;
  const [minutes] = useState(() => (m % step ? MINUTES[1] : MINUTES[step]));
  // Cada rueda respeta lo que marque la otra aunque giren a la vez.
  const now = useRef({});
  now.current = { h, m, onChange };
  const setHours = useCallback((v) => { now.current.h = v; now.current.onChange(v * 60 + now.current.m); }, []);
  const setMinutes = useCallback((v) => { now.current.m = v; now.current.onChange(now.current.h * 60 + v); }, []);
  return (
    <div className="duration-wheel" role="group" aria-label={label}>
      <Wheel label={`${label}: horas`} options={hoursUpTo(Math.max(maxHours, h))} value={h} onChange={setHours} unit="h" />
      <Wheel label={`${label}: minutos`} options={minutes} value={m} onChange={setMinutes} unit="min" />
    </div>
  );
}

/**
 * Campo de tiempo. Plegado enseña el valor y los atajos; al tocarlo se abre la rueda.
 * `open` la deja siempre a la vista, para los paneles donde el tiempo es lo principal.
 */
export function DurationField({ label, value, onChange, presets = [], hint, error, optional, open = false, ...wheel }) {
  const [shown, setShown] = useState(open);
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">{label}{optional && <em>opcional</em>}</span>
      <div className={`duration ${shown ? 'is-open' : ''}`}>
        {!open && (
          <button type="button" className="duration-value" aria-expanded={shown} onClick={() => setShown(!shown)}>
            <b>{value ? fmtMin(value) : 'Sin tiempo'}</b><ChevronDown size={18} aria-hidden="true" />
          </button>
        )}
        {shown && <DurationWheel label={label} value={value} onChange={onChange} {...wheel} />}
        {presets.length > 0 && (
          <div className="duration-presets">
            {presets.map((p) => <button key={p.value} type="button" aria-pressed={value === p.value} onClick={() => onChange(p.value)}>{p.label}</button>)}
          </div>
        )}
      </div>
      {error ? <p className="field-error" role="alert">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export const SESSION_PRESETS = [
  { value: 30, label: '30 min' }, { value: 45, label: '45 min' }, { value: 60, label: '1 h' }, { value: 90, label: '1 h 30' }, { value: 120, label: '2 h' },
];
export const EXAM_PRESETS = [1, 2, 3, 6, 10].map((h) => ({ value: h * 60, label: `${h} h` }));
