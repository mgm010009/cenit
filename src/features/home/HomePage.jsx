import { ChartNoAxesColumn, ClipboardList, GraduationCap, NotebookPen, Plus, Star } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { EVENT_TYPES } from '../../data/constants.js';
import { average, awaitingGrade, byId, events, isLateTask, upcomingExams } from '../../data/selectors.js';
import { addDays, dayNumber, fmtMonthShort, fmtMonthYear, fmtRelative, fmtWeekdayLong } from '../../lib/dates.js';
import { fmtGrade, plural } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { PageHeader, Section } from '../../ui/Layout.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { EventRow } from '../calendar/EventRow.jsx';
import { OverdueNotice } from '../calendar/PlanView.jsx';
import { SessionRow } from '../sessions/SessionRow.jsx';
import { TaskCard } from '../tasks/TaskCard.jsx';
import { useActions } from '../useActions.js';
import { DayArc } from './DayArc.jsx';

export function HomePage() {
  const { state, today } = useStore();
  const mean = average(state.grades);
  return (
    <>
      <PageHeader title={`${fmtWeekdayLong(today)} ${dayNumber(today)}`} eyebrow={fmtMonthYear(today)}
        actions={(
          <>
            <button type="button" className="mean-chip" aria-label={mean === null ? 'Notas' : `Notas. Media de exámenes ${fmtGrade(mean)}`} onClick={() => navigate('asignaturas/notas')}>
              <Star size={17} aria-hidden="true" />{mean === null ? 'Notas' : fmtGrade(mean)}
            </button>
            <IconButton icon={ChartNoAxesColumn} label="Estadísticas" onClick={() => navigate('concentracion/estadisticas')} />
          </>
        )} />
      <DayArc />
      <Tiles />
      <TodayPlan />
      <Upcoming />
    </>
  );
}

/** Cuántos quedan, cuál es el siguiente, y añadir otro sin salir de aquí. */
function Tile({ tone, icon: Icon, count, label, next, when, soon, empty, onOpen, onAdd, addLabel }) {
  return (
    <div className={`tile tone-${tone}`}>
      <button type="button" className="tile-main" onClick={onOpen}>
        <span className="tile-icon" aria-hidden="true"><Icon size={20} /></span>
        <span className="tile-count"><strong>{count}</strong>{label}</span>
        <span className="tile-next">{next ? <><em>{next}</em><b className={soon ? 'is-soon' : ''}>{when}</b></> : <em>{empty}</em>}</span>
      </button>
      <button type="button" className="tile-add" aria-label={addLabel} onClick={onAdd}><Plus size={18} strokeWidth={2.6} /></button>
    </div>
  );
}

function Tiles() {
  const { state, today } = useStore();
  const { open } = useUI();
  const exams = upcomingExams(state, today);
  const tasks = state.tasks.filter((t) => t.status !== 'completada').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const soon = (date) => date <= addDays(today, 2);
  const when = (date) => (date < today ? 'Atrasada' : fmtRelative(date, today));
  const name = (x) => byId(state.subjects, x.subjectId)?.name;
  return (
    <div className="tiles">
      <Tile tone="exam" icon={GraduationCap} count={exams.length} label={exams.length === 1 ? 'examen' : 'exámenes'} empty="Ninguno a la vista"
        next={exams[0] && name(exams[0])} when={exams[0] && when(exams[0].date)} soon={exams[0] && soon(exams[0].date)}
        onOpen={() => navigate('asignaturas/examenes')} onAdd={() => open('exam')} addLabel="Añadir examen" />
      <Tile tone="task" icon={ClipboardList} count={tasks.length} label={tasks.length === 1 ? 'tarea' : 'tareas'} empty="Todo entregado"
        next={tasks[0] && name(tasks[0])} when={tasks[0] && when(tasks[0].dueDate)} soon={tasks[0] && soon(tasks[0].dueDate)}
        onOpen={() => navigate('asignaturas/tareas')} onAdd={() => open('task')} addLabel="Añadir tarea" />
    </div>
  );
}

function TodayPlan() {
  const { state, today } = useStore();
  const { open } = useUI();
  const sessions = state.sessions.filter((s) => s.date === today).sort((a, b) => a.done - b.done);
  const tasks = state.tasks.filter((t) => t.dueDate === today || isLateTask(t, today)).sort((a, b) => (a.status === 'completada') - (b.status === 'completada'));
  const steps = events(state, { from: today, to: today }).filter((e) => e.type === 'trabajo');
  const waiting = awaitingGrade(state, today);
  const empty = !sessions.length && !tasks.length && !steps.length;
  return (
    <Section title="Plan de hoy">
      <OverdueNotice />
      {waiting.length > 0 && (
        <div className="notice notice-grade">
          <Star size={20} aria-hidden="true" /><p><b>{plural(waiting.length, 'examen sin nota', 'exámenes sin nota')}</b>{waiting[0].title}</p>
          <Button small variant="secondary" onClick={() => open('grade', { defaults: { examId: waiting[0].id } })}>Poner nota</Button>
        </div>
      )}
      {empty && (
        <button type="button" className="invite" onClick={() => open('session')}>
          <span className="tile-icon tone-study" aria-hidden="true"><NotebookPen size={20} /></span>
          <span><strong>Hoy no tienes nada previsto</strong><small>Toca para reservar un rato de estudio</small></span>
          <Plus size={20} aria-hidden="true" />
        </button>
      )}
      {(sessions.length > 0 || steps.length > 0) && (
        <div className="panel list today-list">
          {sessions.map((s) => <SessionRow key={s.id} session={s} />)}
          {steps.map((e) => <EventRow key={e.key} event={e} />)}
        </div>
      )}
      {tasks.length > 0 && <div className="cards">{tasks.map((t) => <TaskCard key={t.id} task={t} />)}</div>}
    </Section>
  );
}

const LIMIT = 5;

function Upcoming() {
  const { state, today } = useStore();
  const actions = useActions();
  const list = events(state, { from: addDays(today, 1), to: '9999-12-31' }).filter((e) => !e.done && e.type !== 'estudio');
  if (!list.length) return null;
  return (
    <Section title="Lo que viene" action={<button type="button" className="link-btn" onClick={() => navigate('calendario')}>Calendario</button>}>
      <ol className="upcoming">
        {list.slice(0, LIMIT).map((e) => (
          <li key={e.key} style={{ '--c': EVENT_TYPES[e.type].color }}>
            <button type="button" onClick={() => actions.openEvent(e)}>
              <time dateTime={e.date}><b>{dayNumber(e.date)}</b>{fmtMonthShort(e.date)}</time>
              <span><small><b>{EVENT_TYPES[e.type].label}</b> {byId(state.subjects, e.subjectId)?.name}</small><strong>{e.title}</strong></span>
              <em>{fmtRelative(e.date, today)}</em>
            </button>
          </li>
        ))}
      </ol>
    </Section>
  );
}
