import { useRef } from 'react';
import { CalendarDays, CalendarPlus, Pencil, Play, Trash2 } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { PRIORITY, TASK_STATUS } from '../../data/constants.js';
import { byId, taskProgress, taskRealMin } from '../../data/selectors.js';
import { fmtDayMonth, fmtLong } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { Button, CheckButton, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { Bar } from '../../ui/Progress.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { useActions } from '../useActions.js';

/** Día opcional de un paso: sale en el calendario como «Trabajo». */
function StepDate({ step, late, onChange }) {
  return (
    <label className={`step-date ${step.date ? 'is-set' : ''} ${late ? 'is-late' : ''}`}>
      <CalendarDays size={15} aria-hidden="true" />{step.date ? fmtDayMonth(step.date) : 'Día'}
      <input type="date" aria-label={`Día para ${step.text}`} value={step.date || ''} onChange={(e) => onChange(e.target.value || null)}
        onClick={(e) => { try { e.target.showPicker(); } catch { /* el móvil lo abre solo */ } }} />
    </label>
  );
}

export function TaskDetailSheet({ id }) {
  const { state, dispatch, today } = useStore();
  const { open } = useUI();
  const { close } = useSheet();
  const actions = useActions();
  // Al eliminarla, el panel sigue enseñando la tarea mientras se cierra.
  const last = useRef(null);
  last.current = byId(state.tasks, id) || last.current;
  const task = last.current;
  if (!task) return null;

  const real = taskRealMin(state, id);
  const done = task.status === 'completada';
  const time = [real > 0 && `${fmtMin(real)} dedicados`, task.estimatedMin > 0 && `${fmtMin(task.estimatedMin)} estimados`].filter(Boolean).join(' · ');

  return (
    <Sheet tone="task" title={task.title} eyebrow={`${task.type === 'trabajo' ? 'Trabajo' : 'Deberes'} · ${byId(state.subjects, task.subjectId)?.name}`}
      footer={(
        <>
          <IconButton icon={Trash2} label="Eliminar tarea" className="icon-danger" onClick={async () => { if (await actions.deleteTask(task)) close(); }} />
          <IconButton icon={Pencil} label="Editar tarea" onClick={() => open('task', { id })} />
          {done
            ? <Button variant="secondary" block onClick={() => actions.toggleTask(task)}>Volver a abrir</Button>
            : <Button icon={Play} block onClick={() => actions.studyTask(task)}>Hacerla ahora</Button>}
        </>
      )}>
      <Segmented label="Estado" size="small" options={TASK_STATUS.map((s) => ({ value: s.value, label: s.one }))} value={task.status}
        onChange={(status) => dispatch({ type: 'task/status', id, status, today })} />

      {task.subtasks.length > 0 && (
        <div>
          <div className="steps-head"><Bar value={taskProgress(task)} color="var(--violet)" /><b>{task.subtasks.filter((s) => s.done).length} de {task.subtasks.length}</b></div>
          <div className="panel list">
            {task.subtasks.map((s) => (
              <div className={`row ${s.done ? 'is-done' : ''}`} key={s.id}>
                <CheckButton checked={s.done} onChange={() => actions.toggleSubtask(id, s.id)} label={s.text} />
                <div className="row-main" onClick={() => actions.toggleSubtask(id, s.id)}>
                  <strong>{s.text}</strong>
                </div>
                {!s.done && <StepDate step={s} late={!!s.date && s.date < today} onChange={(date) => dispatch({ type: 'task/save', task: { ...task, subtasks: task.subtasks.map((x) => (x.id === s.id ? { ...x, date } : x)) } })} />}
              </div>
            ))}
          </div>
        </div>
      )}

      <dl className="details">
        <div><dt>Entrega</dt><dd className={!done && task.dueDate < today ? 'text-warn' : ''}>{fmtLong(task.dueDate)}</dd></div>
        <div><dt>Prioridad</dt><dd>{PRIORITY.find((p) => p.value === task.priority)?.label}</dd></div>
        {time && <div><dt>Tiempo</dt><dd>{time}</dd></div>}
        {task.description && <div className="details-wide"><dt>Descripción</dt><dd>{task.description}</dd></div>}
      </dl>
      {!done && (
        <Button variant="secondary" icon={CalendarPlus} block onClick={() => open('session', { defaults: { subjectId: task.subjectId, taskId: id, plannedMin: task.estimatedMin || 60 } })}>
          Reservar un rato para hacerla
        </Button>
      )}
    </Sheet>
  );
}
