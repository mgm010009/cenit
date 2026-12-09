import { Flag } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { byId, taskProgress } from '../../data/selectors.js';
import { diffDays, fmtDayMonth, fmtRelative } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { CheckButton } from '../../ui/Button.jsx';
import { Bar } from '../../ui/Progress.jsx';
import { SubjectName } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { useActions } from '../useActions.js';

/** Fecha de entrega: cercana en palabras, lejana con el día. */
function DueDate({ task }) {
  const { today } = useStore();
  if (task.status === 'completada') return <span className="text-ok">Completada</span>;
  const n = diffDays(today, task.dueDate);
  const near = fmtRelative(task.dueDate, today);
  return <b className={n <= 1 ? 'text-warn' : ''}>{n > 6 ? fmtDayMonth(task.dueDate) : n < 0 ? `Venció ${near.toLowerCase()}` : near}</b>;
}

export function TaskCard({ task, hideSubject }) {
  const { state } = useStore();
  const { open } = useUI();
  const actions = useActions();
  const done = task.status === 'completada';
  const progress = taskProgress(task);
  return (
    <div className={`task-card ${done ? 'is-done' : ''}`} style={{ '--c': byId(state.subjects, task.subjectId)?.color }}>
      <CheckButton checked={done} onChange={() => actions.toggleTask(task)} label={`${done ? 'Reabrir' : 'Completar'} ${task.title}`} />
      <button type="button" className="row-main" onClick={() => open('taskDetail', { id: task.id })}>
        {!hideSubject && <SubjectName id={task.subjectId} />}
        <strong>{task.title}</strong>
        <span className="row-meta">
          <DueDate task={task} />
          {task.estimatedMin > 0 && <span>{fmtMin(task.estimatedMin)}</span>}
          {task.priority === 3 && !done && <span className="priority"><Flag size={12} aria-hidden="true" />Alta</span>}
        </span>
        {progress !== null && !done && (
          <span className="task-progress"><Bar value={progress} thin color="var(--violet)" /><small>{task.subtasks.filter((s) => s.done).length} de {task.subtasks.length}</small></span>
        )}
      </button>
    </div>
  );
}
