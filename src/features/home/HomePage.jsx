import { useState } from 'react';
import { CalendarPlus, ChartColumn, ClipboardPlus, GraduationCap, Plus, Star, Timer } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { awaitingGrade, byId, events, isLateTask, upcomingExams, weekTotals } from '../../data/selectors.js';
import { addDays, dayNumber, fmtLong, fmtMonthShort, fmtRelative, fmtWeekdayShort } from '../../lib/dates.js';
import { fmtMin, fmtMinShort, plural } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { AddLink, EmptyState, PageHeader, Section } from '../../ui/Layout.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { EVENT_TYPES } from '../../data/constants.js';
import { EventRow } from '../calendar/EventRow.jsx';
import { OverdueNotice } from '../calendar/PlanView.jsx';
import { ExamCard } from '../exams/ExamPieces.jsx';
import { SessionRow } from '../sessions/SessionRow.jsx';
import { TaskCard } from '../tasks/TaskCard.jsx';
import { useActions } from '../useActions.js';
import { DayArc } from './DayArc.jsx';

export function HomePage() {
  const { today } = useStore();
  const { open } = useUI();
  return (
    <>
      <PageHeader title="Hoy" eyebrow={fmtLong(today)}
        actions={(
          <>
            <IconButton icon={Star} label="Notas" onClick={() => navigate('asignaturas/notas')} />
            <IconButton icon={ChartColumn} label="Estadísticas" onClick={() => navigate('concentracion/estadisticas')} />
          </>
        )} />
      <DayArc />
      <div className="quick">
        <button type="button" onClick={() => open('exam')}><GraduationCap size={21} aria-hidden="true" />Examen</button>
        <button type="button" onClick={() => open('task')}><ClipboardPlus size={21} aria-hidden="true" />Tarea</button>
        <button type="button" className="is-main" onClick={() => navigate('concentracion')}><Timer size={21} aria-hidden="true" />Cronómetro</button>
      </div>
      <TodayPlan />
      <NextExams />
      <WeekSummary />
      <Upcoming />
    </>
  );
}

function TodayPlan() {
  const { state, today } = useStore();
  const { open } = useUI();
  const sessions = state.sessions.filter((s) => s.date === today).sort((a, b) => a.done - b.done);
  const tasks = state.tasks.filter((t) => t.dueDate === today || isLateTask(t, today)).sort((a, b) => (a.status === 'completada') - (b.status === 'completada'));
  const steps = events(state, { from: today, to: today }).filter((e) => e.type === 'trabajo');
  const empty = !sessions.length && !tasks.length && !steps.length;
  return (
    <Section title="Plan de hoy" action={!empty && <AddLink onClick={() => open('session')}>Sesión</AddLink>}>
      <OverdueNotice />
      {empty && (
        <EmptyState compact icon={CalendarPlus} title="Hoy no tienes nada previsto" text="Reserva un rato para estudiar o disfruta del día libre."
          action={<Button small icon={Plus} onClick={() => open('session')}>Añadir sesión</Button>} />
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

function NextExams() {
  const { state, today } = useStore();
  const { open } = useUI();
  const exams = upcomingExams(state, today);
  const waiting = awaitingGrade(state, today);
  return (
    <Section title="Próximos exámenes" action={exams.length > 0 && <button type="button" className="link-btn" onClick={() => navigate('asignaturas/examenes')}>Ver todos</button>}>
      {waiting.length > 0 && (
        <div className="notice">
          <Star size={20} aria-hidden="true" /><p><b>{plural(waiting.length, 'examen sin nota', 'exámenes sin nota')}</b>{waiting[0].title}</p>
          <Button small onClick={() => open('grade', { defaults: { examId: waiting[0].id } })}>Añadir</Button>
        </div>
      )}
      {exams.length
        ? <div className="cards">{exams.slice(0, 3).map((e, i) => <ExamCard key={e.id} exam={e} featured={i === 0} />)}</div>
        : (
          <EmptyState compact icon={GraduationCap} title="Sin exámenes a la vista" text="Añade el próximo y reparte las horas de estudio."
            action={<Button small icon={Plus} onClick={() => open('exam')}>Añadir examen</Button>} />
        )}
    </Section>
  );
}

function WeekSummary() {
  const { state, today } = useStore();
  const days = weekTotals(state, today);
  const planned = days.reduce((t, d) => t + d.planned, 0);
  const real = days.reduce((t, d) => t + d.real, 0);
  const max = Math.max(...days.flatMap((d) => [d.planned, d.real]), 60);
  return (
    <Section title="Tu semana" action={<button type="button" className="link-btn" onClick={() => navigate('calendario/semana')}>Ver semana</button>}>
      <button type="button" className="panel pad week-summary" onClick={() => navigate('calendario/semana')}>
        <span className="time-pair">
          <span className="m-planned"><span>Previsto</span><strong>{fmtMin(planned)}</strong></span>
          <span className="m-real"><span>Estudiado</span><strong>{fmtMin(real)}</strong></span>
        </span>
        <span className="week-bars">
          {days.map((d) => (
            <span key={d.date} className={d.date === today ? 'is-today' : ''} aria-label={`${fmtLong(d.date)}: previsto ${fmtMin(d.planned)}, estudiado ${fmtMin(d.real)}`} role="img">
              <span className="week-bar">
                <i className="pr-planned" style={{ height: `${(d.planned / max) * 100}%` }} />
                <i className="pr-real" style={{ height: `${(d.real / max) * 100}%` }} />
              </span>
              <b>{fmtWeekdayShort(d.date).charAt(0)}</b>
              <small>{d.planned ? fmtMinShort(d.planned) : ''}</small>
            </span>
          ))}
        </span>
      </button>
    </Section>
  );
}

const FILTERS = [{ value: 'todo', label: 'Todo' }, { value: 'tareas', label: 'Solo tareas' }];
const LIMIT = 6;

function Upcoming() {
  const { state, today } = useStore();
  const actions = useActions();
  const [filter, setFilter] = useState('todo');
  const list = events(state, { from: addDays(today, 1), to: '9999-12-31' })
    .filter((e) => !e.done && e.type !== 'estudio' && (filter === 'todo' || e.type !== 'examen'));
  return (
    <Section title="Próximos acontecimientos">
      <Segmented size="small" label="Filtrar acontecimientos" options={FILTERS} value={filter} onChange={setFilter} />
      {list.length
        ? (
          <ol className="timeline">
            {list.slice(0, LIMIT).map((e) => (
              <li key={e.key} style={{ '--c': EVENT_TYPES[e.type].color }}>
                <button type="button" onClick={() => actions.openEvent(e)}>
                  <time dateTime={e.date}><b>{dayNumber(e.date)}</b>{fmtMonthShort(e.date)}</time>
                  <span className="timeline-text">
                    <small>{EVENT_TYPES[e.type].label} · {byId(state.subjects, e.subjectId)?.name}</small>
                    <strong>{e.title}</strong>
                  </span>
                  <em>{fmtRelative(e.date, today)}</em>
                </button>
              </li>
            ))}
          </ol>
        )
        : <p className="quiet">{filter === 'todo' ? 'Aquí verás tus próximos exámenes, deberes y entregas.' : 'No tienes deberes ni trabajos próximos.'}</p>}
      {list.length > LIMIT && <Button variant="secondary" block onClick={() => navigate('calendario')}>Ver el calendario</Button>}
    </Section>
  );
}
