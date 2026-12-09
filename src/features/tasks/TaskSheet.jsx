import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { PRIORITY, TASK_STATUS } from '../../data/constants.js';
import { byId } from '../../data/selectors.js';
import { addDays, fmtDayMonth, isISODate } from '../../lib/dates.js';
import { newId } from '../../lib/id.js';
import { Button } from '../../ui/Button.jsx';
import { DateField, DurationField, SegmentedField, SESSION_PRESETS, TextArea, TextField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { ContentEditor, finishItems } from '../exams/ContentEditor.jsx';

const TYPES = [{ value: 'deberes', label: 'Deberes' }, { value: 'trabajo', label: 'Trabajo' }];
const NEW_STEP = { done: false, date: null };
const USUAL_STEPS = ['Buscar información', 'Elaborar el documento', 'Preparar la presentación', 'Revisar y entregar'];

/** Día opcional de un paso: sale en el calendario como «Trabajo». */
function StepDate({ item, onChange }) {
  return (
    <label className={`step-date ${item.date ? 'is-set' : ''}`}>
      <CalendarDays size={15} aria-hidden="true" />{item.date ? fmtDayMonth(item.date) : 'Día'}
      <input type="date" aria-label={`Día para ${item.text}`} value={item.date || ''} onChange={(e) => onChange({ date: e.target.value || null })}
        onClick={(e) => { try { e.target.showPicker(); } catch { /* el móvil lo abre solo */ } }} />
    </label>
  );
}

export function TaskSheet({ id, defaults = {} }) {
  const { state, dispatch, today } = useStore();
  const { close } = useSheet();
  const [original] = useState(() => (id ? byId(state.tasks, id) : null));
  const [form, setForm] = useState(() => original || {
    id: newId(), type: 'deberes', title: '', subjectId: null, description: '', dueDate: addDays(today, 1), estimatedMin: 30,
    priority: 2, status: 'pendiente', completedAt: null, subtasks: [], ...defaults,
  });
  const [draft, setDraft] = useState('');
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setErrors({}); };
  const project = form.type === 'trabajo';

  const save = () => {
    const found = {
      title: !form.title.trim() && 'Ponle un nombre',
      subjectId: !form.subjectId && 'Elige la asignatura',
      dueDate: !isISODate(form.dueDate) && 'Elige la fecha de entrega',
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    dispatch({
      type: 'task/save',
      task: {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        subtasks: project ? finishItems(form.subtasks, draft, NEW_STEP) : [],
        completedAt: form.status === 'completada' ? form.completedAt || today : null,
      },
    });
    close();
  };

  return (
    <Sheet title={original ? 'Editar tarea' : 'Nueva tarea'} dirty={dirty} onSubmit={save}
      footer={<Button type="submit" block>{original ? 'Guardar cambios' : 'Añadir tarea'}</Button>}>
      <SegmentedField label="Tipo" options={TYPES} value={form.type} onChange={(type) => set({ type })}
        hint={project ? 'Un trabajo se divide en pasos que vas completando.' : 'Una tarea puntual, sin pasos.'} />
      <TextField label="Nombre" value={form.title} error={errors.title} onChange={(title) => set({ title })} placeholder={project ? 'Trabajo sobre la inflación' : 'Ejercicios 4 y 5'} />
      <SubjectField value={form.subjectId} error={errors.subjectId} onChange={(subjectId) => set({ subjectId })} />
      <DateField label="Fecha de entrega" value={form.dueDate} error={errors.dueDate} onChange={(dueDate) => set({ dueDate })} />
      {project && (
        <ContentEditor label="Pasos" items={form.subtasks} onChange={(subtasks) => set({ subtasks })} draft={draft}
          onDraft={(v) => { setDraft(v); setDirty(true); }} make={NEW_STEP} placeholder="Añadir un paso"
          renderExtra={(item, onChange) => <StepDate item={item} onChange={onChange} />} />
      )}
      {project && !form.subtasks.length && (
        <Button variant="secondary" small onClick={() => set({ subtasks: USUAL_STEPS.map((text) => ({ id: newId(), text, ...NEW_STEP })) })}>Usar los pasos habituales</Button>
      )}
      <DurationField label="Tiempo estimado" optional value={form.estimatedMin} onChange={(estimatedMin) => set({ estimatedMin })} presets={SESSION_PRESETS} />
      <SegmentedField label="Prioridad" options={PRIORITY} value={form.priority} onChange={(priority) => set({ priority })} />
      {original && (
        <SegmentedField label="Estado" size="small" options={TASK_STATUS.map((s) => ({ value: s.value, label: s.one }))} value={form.status} onChange={(status) => set({ status })} />
      )}
      <TextArea label="Descripción" optional value={form.description} onChange={(description) => set({ description })} placeholder="Página, formato, normas de entrega…" />
    </Sheet>
  );
}
