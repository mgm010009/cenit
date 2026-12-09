import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { contentOptions } from '../../data/selectors.js';
import { newId } from '../../lib/id.js';

/** Elige contenidos del examen (o del temario de la asignatura) y permite añadir uno nuevo al vuelo. */
export function ContentPicker({ subjectId, examId, value, onChange }) {
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  if (!subjectId && !examId) return null;
  const options = contentOptions(state, { subjectId, examId });

  const add = () => {
    const clean = text.trim();
    if (!clean) return;
    const existing = options.find((o) => o.text.toLowerCase() === clean.toLowerCase());
    const id = existing?.id || newId();
    if (!existing) {
      dispatch(examId
        ? { type: 'content/save', examId, content: { id, text: clean, status: 'sin' } }
        : { type: 'topic/save', subjectId, topic: { id, text: clean } });
    }
    if (!value.includes(id)) onChange([...value, id]);
    setText('');
  };

  return (
    <div className="field">
      <span className="field-label">¿Qué vas a estudiar?<em>opcional</em></span>
      {options.length > 0 && (
        <div className="chips">
          {options.map((o) => {
            const on = value.includes(o.id);
            return (
              <button key={o.id} type="button" className="chip" aria-pressed={on}
                onClick={() => onChange(on ? value.filter((id) => id !== o.id) : [...value, o.id])}>
                {on && <Check size={14} strokeWidth={3} />}{o.text}
              </button>
            );
          })}
        </div>
      )}
      <div className="inline-add">
        <input className="input" value={text} placeholder={examId ? 'Añadir contenido al examen' : 'Añadir contenido al temario'} aria-label="Nuevo contenido"
          enterKeyHint="done" onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" className="icon-btn" onClick={add} disabled={!text.trim()} aria-label="Añadir contenido"><Plus size={20} /></button>
      </div>
    </div>
  );
}
