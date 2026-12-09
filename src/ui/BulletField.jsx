import { useId, useLayoutEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { bulletTexts, formatBullets } from '../lib/bullets.js';

/** Lista libre: cada línea empieza sola con un guion. También admite pegar una lista entera. */
export function BulletField({ label, hint, value, onChange, placeholder, suggestions = [], suggestionsLabel }) {
  const id = useId();
  const area = useRef(null);
  const caret = useRef(null);
  const has = new Set(bulletTexts(value).map((t) => t.toLowerCase()));
  const pending = suggestions.filter((s) => !has.has(s.toLowerCase()));

  useLayoutEffect(() => {
    const el = area.current;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
    if (caret.current !== null && document.activeElement === el) el.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [value]);

  const change = (e) => {
    const raw = e.target.value;
    const next = formatBullets(raw);
    // Si se ha añadido o quitado un guion, el cursor se coloca donde toca.
    if (next !== raw) caret.current = formatBullets(raw.slice(0, e.target.selectionStart)).length;
    onChange(next);
  };
  const add = (text) => onChange(formatBullets([value.replace(/\n?– ?$/, ''), text].filter(Boolean).join('\n')));

  return (
    <div className="field">
      <label htmlFor={id}>{label}<em>opcional</em></label>
      <textarea
        ref={area}
        id={id}
        className="input bullets"
        rows={3}
        value={value}
        placeholder={placeholder.map((p) => `– ${p}`).join('\n')}
        onChange={change}
        onFocus={() => { if (!value) { caret.current = 2; onChange('– '); } }}
        onBlur={() => { if (!bulletTexts(value).length) onChange(''); }}
      />
      {pending.length > 0 && (
        <>
          {suggestionsLabel && <p className="field-hint">{suggestionsLabel}</p>}
          <div className="chips">
            {pending.map((s) => <button key={s} type="button" className="chip" onClick={() => add(s)}><Plus size={14} aria-hidden="true" />{s}</button>)}
          </div>
        </>
      )}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}
