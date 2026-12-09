import { Plus, X } from 'lucide-react';
import { newId } from '../../lib/id.js';

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Lista libre de apartados (temario de un examen o pasos de un trabajo).
 * `draft` es el texto aún sin añadir: lo guarda el formulario para no perderlo al guardar.
 */
export function ContentEditor({ label, items, onChange, draft, onDraft, make, suggestions = [], placeholder, renderExtra }) {
  const has = (t) => items.some((i) => same(i.text, t));
  const add = (value) => {
    // Pegar una lista crea un apartado por línea.
    const fresh = value.split('\n').map((t) => t.trim()).filter((t, i, all) => t && !has(t) && all.indexOf(t) === i);
    if (fresh.length) onChange([...items, ...fresh.map((t) => ({ id: newId(), text: t, ...make }))]);
    return fresh.length;
  };
  const addDraft = () => { add(draft); onDraft(''); };
  const update = (id, patch) => onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const pending = suggestions.filter((s) => !has(s));

  return (
    <div className="field">
      <span className="field-label">{label}<em>opcional</em></span>
      {items.length > 0 && (
        <ul className="edit-list">
          {items.map((item) => (
            <li key={item.id}>
              <input value={item.text} aria-label="Texto del apartado" onChange={(e) => update(item.id, { text: e.target.value })} />
              {renderExtra?.(item, (patch) => update(item.id, patch))}
              <button type="button" className="icon-btn icon-quiet" aria-label={`Quitar ${item.text}`} onClick={() => onChange(items.filter((i) => i.id !== item.id))}><X size={17} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="inline-add">
        <input
          className="input"
          value={draft}
          placeholder={placeholder}
          aria-label={`${label}: nuevo apartado`}
          enterKeyHint="done"
          onChange={(e) => onDraft(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text');
            if (pasted.trim().includes('\n')) { e.preventDefault(); add(draft + pasted); onDraft(''); }
          }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addDraft(); } }}
        />
        <button type="button" className="icon-btn" onClick={addDraft} disabled={!draft.trim()} aria-label="Añadir apartado"><Plus size={20} /></button>
      </div>
      {pending.length > 0 && (
        <>
          <p className="field-hint">Del temario que estáis dando:</p>
          <div className="chips">
            {pending.map((s) => <button key={s} type="button" className="chip" onClick={() => add(s)}><Plus size={14} />{s}</button>)}
          </div>
        </>
      )}
    </div>
  );
}

/** Quita apartados vacíos e incluye lo que se haya quedado escrito sin pulsar "+". */
export function finishItems(items, draft, make) {
  const clean = items.map((i) => ({ ...i, text: i.text.trim() })).filter((i) => i.text);
  const last = draft.trim();
  if (last && !clean.some((i) => same(i.text, last))) clean.push({ id: newId(), text: last, ...make });
  return clean;
}
