import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { SUBJECT_COLORS } from '../../data/constants.js';
import { byId } from '../../data/selectors.js';
import { makeSubject } from '../../data/schema.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { TextArea, TextField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SUBJECT_ICONS } from '../../ui/Subject.jsx';
import { useActions } from '../useActions.js';

export function SubjectSheet({ id }) {
  const { state, dispatch } = useStore();
  const { close } = useSheet();
  const actions = useActions();
  const [original] = useState(() => (id ? byId(state.subjects, id) : null));
  const [form, setForm] = useState(() => original || makeSubject({ color: SUBJECT_COLORS[state.subjects.length % SUBJECT_COLORS.length] }));
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setError(''); };

  const save = () => {
    const name = form.name.trim();
    if (!name) { setError('Escribe el nombre'); return; }
    if (state.subjects.some((s) => s.id !== form.id && s.name.toLowerCase() === name.toLowerCase())) {
      setError('Ya tienes una asignatura con ese nombre');
      return;
    }
    // El temario se toma del estado actual: este formulario no lo edita.
    const topics = byId(state.subjects, form.id)?.topics || [];
    dispatch({ type: 'subject/save', subject: { ...form, name, topics, description: form.description.trim(), info: form.info.trim() } });
    if (original) close();
    else navigate(`asignatura/${form.id}`);
  };
  const remove = async () => {
    if (await actions.deleteSubject(original)) navigate('asignaturas', { replace: true });
  };

  return (
    <Sheet tone="grade" title={original ? 'Editar asignatura' : 'Nueva asignatura'} dirty={dirty} onSubmit={save}
      footer={(
        <>
          {original && <IconButton icon={Trash2} label="Eliminar asignatura" className="icon-danger" onClick={remove} />}
          <Button type="submit" block>{original ? 'Guardar cambios' : 'Crear asignatura'}</Button>
        </>
      )}>
      <TextField label="Nombre" value={form.name} error={error} onChange={(name) => set({ name })} placeholder="Biología" />
      <div className="field">
        <span className="field-label">Color</span>
        <div className="swatches" role="radiogroup" aria-label="Color">
          {SUBJECT_COLORS.map((c, i) => (
            <button key={c} type="button" role="radio" aria-checked={form.color === c} aria-label={`Color ${i + 1}`} style={{ '--c': c }} onClick={() => set({ color: c })}>
              {form.color === c && <Check size={18} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">Icono</span>
        <div className="icon-options" role="radiogroup" aria-label="Icono" style={{ '--c': form.color }}>
          {Object.entries(SUBJECT_ICONS).map(([key, Icon], i) => (
            <button key={key} type="button" role="radio" aria-checked={form.icon === key} aria-label={`Icono ${i + 1}`} onClick={() => set({ icon: key })}><Icon size={20} /></button>
          ))}
        </div>
      </div>
      <TextField label="Descripción" optional value={form.description} onChange={(description) => set({ description })} placeholder="Grupo B, aula 12" />
      <TextArea label="Información general" optional rows={4} value={form.info} onChange={(info) => set({ info })} placeholder="Profesorado, libro, cómo se evalúa…" />
    </Sheet>
  );
}
