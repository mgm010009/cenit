import { useState } from 'react';
import { CircleCheckBig, ClipboardList, Hourglass, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { TASK_STATUS } from '../../data/constants.js';
import { addDays, startOfWeek } from '../../lib/dates.js';
import { Button } from '../../ui/Button.jsx';
import { EmptyState, Section } from '../../ui/Layout.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { TaskCard } from './TaskCard.jsx';

const EMPTY = {
  pendiente: { icon: ClipboardList, title: 'Nada pendiente', text: 'Apunta aquí deberes sueltos o trabajos con varios pasos.' },
  proceso: { icon: Hourglass, title: 'Nada a medias', text: 'Cuando completes un paso de un trabajo o marques una tarea «En proceso», aparecerá aquí.' },
  completada: { icon: CircleCheckBig, title: 'Aún no hay completadas', text: 'Toca el círculo de una tarea cuando la termines.' },
};

function groupByDue(tasks, today) {
  const sunday = addDays(startOfWeek(today), 6);
  const defs = [
    ['Atrasadas', (d) => d < today],
    ['Hoy', (d) => d === today],
    ['Mañana', (d) => d === addDays(today, 1)],
    ['Esta semana', (d) => d <= sunday],
    ['Más adelante', () => true],
  ];
  const groups = defs.map(([title]) => ({ title, items: [] }));
  for (const t of tasks) groups[defs.findIndex(([, match]) => match(t.dueDate))].items.push(t);
  return groups.filter((g) => g.items.length);
}

export function TasksList() {
  const { state, today } = useStore();
  const { open } = useUI();
  const [filter, setFilter] = useState('pendiente');
  const list = state.tasks.filter((t) => t.status === filter);
  const groups = filter === 'completada'
    ? [{ title: null, items: list.sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || '')) }]
    : groupByDue(list.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.priority - a.priority), today);

  return (
    <>
      <div className="chips chips-fill tone-task" role="radiogroup" aria-label="Filtrar tareas">
        {TASK_STATUS.map((s) => {
          const count = state.tasks.filter((t) => t.status === s.value).length;
          return <button key={s.value} type="button" role="radio" className="chip" aria-checked={filter === s.value} onClick={() => setFilter(s.value)}>{s.label}{count > 0 && <small>{count}</small>}</button>;
        })}
      </div>
      {list.length
        ? groups.map((g) => (
          <Section key={g.title || 'todas'} title={g.title}>
            <div className="cards">{g.items.map((t) => <TaskCard key={t.id} task={t} />)}</div>
          </Section>
        ))
        : <EmptyState {...EMPTY[filter]} action={filter === 'pendiente' && <Button icon={Plus} onClick={() => open('task')}>Añadir tarea</Button>} />}
    </>
  );
}
