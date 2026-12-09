import { ClipboardList, GraduationCap } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { byId, upcomingExams } from '../../data/selectors.js';
import { fmtDayMonth } from '../../lib/dates.js';
import { ChoiceField } from '../../ui/Fields.jsx';

/** Para qué se estudia: un examen o una tarea de la asignatura. Sin asignatura elegida los enseña todos y la deduce. */
export function LinkField({ subjectId, examId, taskId, onChange }) {
  const { state, today } = useStore();
  const match = (x) => !subjectId || x.subjectId === subjectId;
  const withCurrent = (items, all, id) => (id && !items.some((x) => x.id === id) ? [byId(all, id), ...items].filter(Boolean) : items);
  const exams = withCurrent(upcomingExams(state, today).filter(match), state.exams, examId);
  const tasks = withCurrent(state.tasks.filter((t) => t.status !== 'completada' && match(t)), state.tasks, taskId);
  if (!exams.length && !tasks.length) return null;

  const options = [
    ...exams.map((e) => ({ value: `exam:${e.id}`, label: e.title, note: fmtDayMonth(e.date), icon: GraduationCap, color: 'var(--pink)' })),
    ...tasks.map((t) => ({ value: `task:${t.id}`, label: t.title, icon: ClipboardList, color: 'var(--cyan)' })),
  ];
  const current = examId ? `exam:${examId}` : taskId ? `task:${taskId}` : null;
  const select = (value) => {
    // Volver a tocar la elegida la quita.
    const [kind, id] = value === current ? [] : value.split(':');
    const item = kind === 'exam' ? byId(state.exams, id) : kind === 'task' ? byId(state.tasks, id) : null;
    onChange({
      examId: kind === 'exam' ? id : null,
      taskId: kind === 'task' ? id : null,
      subjectId: item?.subjectId ?? subjectId,
      contentIds: [],
    });
  };
  return <ChoiceField label="¿Para qué es?" optional options={options} value={current} onChange={select} />;
}
