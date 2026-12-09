import { useState } from 'react';
import { useStore } from '../../data/StoreContext.jsx';
import { PRIORITY, TASK_STATUS } from '../../data/constants.js';
import { byId } from '../../data/selectors.js';
import { parseBullets, toBullets } from '../../lib/bullets.js';
import { addDays, isISODate } from '../../lib/dates.js';
import { newId } from '../../lib/id.js';
import { navigate } from '../../lib/router.js';
import { BulletField } from '../../ui/BulletField.jsx';
import { Button } from '../../ui/Button.jsx';
import { DayField } from '../../ui/DayField.jsx';
import { MoreOptions, Segmented, SegmentedField, TextArea, TitleField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { DurationField, SESSION_PRESETS } from '../../ui/Wheel.jsx';

const TYPES = [{ value: 'deberes', label: 'Deberes' }, { value: 'trabajo', label: 'Trabajo por pasos' }];
const STEP_IDEAS = ['Buscar información', 'Elaborar el documento', 'Preparar la presentación', 'Revisar y entregar'];

export function TaskSheet({ id, defaults = {} }) {
  const { state, dispatch, today } = useStore();
  const { notify } = useUI();
  const { close } = useSheet();
  const [original] = useState(() => (id ? byId(state.tasks, id) : null));
  const [form, setForm] = useState(() => original || {
    id: newId(), type: 'deberes', title: '', subjectId: null, description: '', dueDate: addDays(today, 1), estimatedMin: 30,
    priority: 2, status: 'pendiente', completedAt: null, subtasks: [], ...defaults,
  });
  const [steps, setSteps] = useState(() => toBullets(form.subtasks));
  const [more, setMore] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const touch = () => { setDirty(true); setErrors({}); };
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); touch(); };
  const project = form.type === 'trabajo';

  const save = () => {
    const found = {
      title: !form.title.trim() && 'Escribe qué tienes que hacer',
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
        subtasks: project ? parseBullets(steps, form.subtasks, { done: false, date: null }) : [],
        completedAt: form.status === 'completada' ? form.completedAt || today : null,
      },
    });
    close();
    if (!original) notify('Tarea añadida', { label: 'Ver tareas', run: () => navigate('asignaturas/tareas') });
  };

  return (
    <Sheet tone="task" title={original ? 'Editar tarea' : 'Nueva tarea'} dirty={dirty} onSubmit={save}
      footer={<Button type="submit" block>{original ? 'Guardar cambios' : 'Añadir tarea'}</Button>}>
      <TitleField label="Nombre de la tarea" value={form.title} error={errors.title} onChange={(title) => set({ title })} placeholder="¿Qué tienes que hacer?" />
      <Segmented label="Tipo de tarea" size="small" options={TYPES} value={form.type} onChange={(type) => set({ type })} />
      <SubjectField value={form.subjectId} error={errors.subjectId} onChange={(subjectId) => set({ subjectId })} />
      <DayField label="Se entrega" value={form.dueDate} error={errors.dueDate} onChange={(dueDate) => set({ dueDate })} />
      {project && (
        <BulletField label="Pasos" value={steps} onChange={(v) => { if (v !== '– ' && v !== steps) touch(); setSteps(v); }}
          placeholder={STEP_IDEAS.slice(0, 3)} suggestions={STEP_IDEAS} />
      )}
      <MoreOptions open={more} onToggle={() => setMore(!more)} summary="Tiempo, prioridad y descripción">
        <DurationField label="Tiempo estimado" optional value={form.estimatedMin} onChange={(estimatedMin) => set({ estimatedMin })} presets={SESSION_PRESETS} maxHours={40} />
        <SegmentedField label="Prioridad" options={PRIORITY} value={form.priority} onChange={(priority) => set({ priority })} />
        {original && (
          <SegmentedField label="Estado" size="small" options={TASK_STATUS.map((s) => ({ value: s.value, label: s.one }))} value={form.status} onChange={(status) => set({ status })} />
        )}
        <TextArea label="Descripción" optional value={form.description} onChange={(description) => set({ description })} placeholder="Página, formato, normas de entrega…" />
      </MoreOptions>
    </Sheet>
  );
}
