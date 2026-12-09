import { useState } from 'react';
import { Play, Trash2 } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { byId } from '../../data/selectors.js';
import { isISODate } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { newId } from '../../lib/id.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { DayField } from '../../ui/DayField.jsx';
import { Switch, TextArea } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { DurationField, SESSION_PRESETS } from '../../ui/Wheel.jsx';
import { useActions } from '../useActions.js';
import { ContentPicker } from './ContentPicker.jsx';
import { LinkField } from './LinkField.jsx';

export function SessionSheet({ id, defaults = {} }) {
  const { state, dispatch, today } = useStore();
  const { close } = useSheet();
  const actions = useActions();
  const [original] = useState(() => (id ? byId(state.sessions, id) : null));
  const [form, setForm] = useState(() => original || {
    id: newId(), date: today, subjectId: null, examId: null, taskId: null, contentIds: [], plannedMin: 60, note: '', done: false, doneAt: null, logs: [], ...defaults,
  });
  const [real, setReal] = useState(null); // null = sin tocar
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setErrors({}); };

  const logged = form.logs.reduce((t, l) => t + l.min, 0);
  const unplanned = !!original && original.plannedMin === 0 && logged > 0;
  const shownReal = real ?? (logged || form.plannedMin);
  const exam = byId(state.exams, form.examId);

  const save = () => {
    const found = {
      subjectId: !form.subjectId && 'Elige la asignatura',
      date: !isISODate(form.date) && 'Elige el día',
      plannedMin: !unplanned && !form.plannedMin && 'Gira la rueda para indicar cuánto tiempo',
      real: form.done && !shownReal && 'Indica cuánto has estudiado',
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    let { logs } = form;
    if (form.done && real !== null && real !== logged) {
      const day = logs.at(-1)?.date || (form.date < today ? form.date : today);
      logs = [{ date: day, min: real }];
    }
    dispatch({ type: 'session/save', session: { ...form, note: form.note.trim(), logs, doneAt: form.done ? form.doneAt || today : null } });
    close();
  };

  return (
    <Sheet
      tone="study"
      title={original ? 'Sesión de estudio' : 'Planear estudio'}
      dirty={dirty}
      onSubmit={save}
      footer={(
        <>
          {original && <IconButton icon={Trash2} label="Eliminar sesión" className="icon-danger" onClick={async () => { if (await actions.deleteSession(original)) close(); }} />}
          {original && !form.done && !dirty
            ? <Button icon={Play} block onClick={() => actions.studySession(original)}>Estudiar ahora</Button>
            : <Button type="submit" block>{original ? 'Guardar cambios' : 'Añadir al plan'}</Button>}
        </>
      )}
    >
      {original && (
        <Switch checked={form.done} onChange={(done) => set({ done })} label="Completada"
          hint={!form.done && logged ? `Llevas ${fmtMin(logged)} estudiados` : undefined} />
      )}
      <SubjectField value={form.subjectId} error={errors.subjectId}
        onChange={(subjectId) => set({ subjectId, examId: null, taskId: null, contentIds: [] })} />
      <LinkField {...form} onChange={set} />
      <DayField label="Día" value={form.date} error={errors.date} onChange={(date) => set({ date })} marks={exam ? { [exam.date]: 'var(--pink)' } : {}}
        hint={exam && form.date > exam.date ? 'Ojo: este día es posterior al examen.' : undefined} />
      {form.done && (
        <DurationField open label="Tiempo estudiado de verdad" step={1} value={shownReal} error={errors.real}
          onChange={(v) => { setReal(v); setDirty(true); }} />
      )}
      {!unplanned && (
        <DurationField key={form.done ? 'hecha' : 'prevista'} open={!form.done} label="Tiempo previsto" value={form.plannedMin} onChange={(plannedMin) => set({ plannedMin })}
          presets={form.done ? [] : SESSION_PRESETS} error={errors.plannedMin} />
      )}
      <ContentPicker subjectId={form.subjectId} examId={form.examId} value={form.contentIds} onChange={(contentIds) => set({ contentIds })} />
      <TextArea label="Descripción" optional value={form.note} onChange={(note) => set({ note })} placeholder="Esquema, ejercicios, repasar dudas…" />
    </Sheet>
  );
}
