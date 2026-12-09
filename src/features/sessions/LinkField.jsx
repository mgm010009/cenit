import { useStore } from '../../data/StoreContext.jsx';
import { byId, upcomingExams } from '../../data/selectors.js';
import { SelectField } from '../../ui/Fields.jsx';
import { fmtDayMonth } from '../../lib/dates.js';

/** Vincula a un examen o a una tarea. Sin asignatura elegida los enseña todos y la deduce. */
export function LinkField({ subjectId, examId, taskId, onChange }) {
  const { state, today } = useStore();
  const match = (x) => !subjectId || x.subjectId === subjectId;
  const withCurrent = (items, all, id) => (id && !items.some((x) => x.id === id) ? [byId(all, id), ...items].filter(Boolean) : items);
  const exams = withCurrent(upcomingExams(state, today).filter(match), state.exams, examId);
  const tasks = withCurrent(state.tasks.filter((t) => t.status !== 'completada' && match(t)), state.tasks, taskId);
  if (!exams.length && !tasks.length) return null;

  const prefix = (x) => (subjectId ? '' : `${byId(state.subjects, x.subjectId)?.name} · `);
  const select = (value) => {
    const [kind, id] = (value || '').split(':');
    const item = kind === 'exam' ? byId(state.exams, id) : kind === 'task' ? byId(state.tasks, id) : null;
    onChange({
      examId: kind === 'exam' ? id : null,
      taskId: kind === 'task' ? id : null,
      subjectId: item?.subjectId ?? subjectId,
      contentIds: [],
    });
  };
  return (
    <SelectField label="Para el examen o la tarea" optional value={examId ? `exam:${examId}` : taskId ? `task:${taskId}` : ''} onChange={select}>
      <option value="">Ninguno en concreto</option>
      {exams.length > 0 && (
        <optgroup label="Exámenes">
          {exams.map((e) => <option key={e.id} value={`exam:${e.id}`}>{prefix(e)}{e.title} ({fmtDayMonth(e.date)})</option>)}
        </optgroup>
      )}
      {tasks.length > 0 && (
        <optgroup label="Tareas y trabajos">
          {tasks.map((t) => <option key={t.id} value={`task:${t.id}`}>{prefix(t)}{t.title}</option>)}
        </optgroup>
      )}
    </SelectField>
  );
}
