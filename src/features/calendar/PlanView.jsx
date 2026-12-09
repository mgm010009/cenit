import { CalendarClock, NotebookPen, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { examStats, groupByDate, isOverdue, upcomingExams } from '../../data/selectors.js';
import { fmtLong, fmtRelative } from '../../lib/dates.js';
import { fmtMin, plural } from '../../lib/format.js';
import { Button } from '../../ui/Button.jsx';
import { EmptyState, Section } from '../../ui/Layout.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { SessionRow } from '../sessions/SessionRow.jsx';

/** Sesiones que se quedaron sin hacer: se pueden traer a hoy de un toque. */
export function OverdueNotice() {
  const { state, dispatch, today } = useStore();
  const { notify } = useUI();
  const late = state.sessions.filter((s) => isOverdue(s, today));
  if (!late.length) return null;
  const moveAll = () => {
    dispatch({ type: 'session/move', ids: late.map((s) => s.id), date: today });
    notify(late.length === 1 ? 'Sesión pasada a hoy' : `${late.length} sesiones pasadas a hoy`, {
      label: 'Deshacer', run: () => late.forEach((s) => dispatch({ type: 'session/move', ids: [s.id], date: s.date })),
    });
  };
  return (
    <div className="notice notice-warn">
      <CalendarClock size={20} aria-hidden="true" />
      <p><b>{plural(late.length, 'sesión atrasada', 'sesiones atrasadas')}</b>{late.length === 1 ? `Era de ${fmtRelative(late[0].date, today).toLowerCase()}.` : 'De días anteriores.'}</p>
      <Button small onClick={moveAll}>Pasar a hoy</Button>
    </div>
  );
}

export function PlanView() {
  const { state, today } = useStore();
  const { open } = useUI();
  const next = state.sessions.filter((s) => s.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.done - b.done);
  const late = state.sessions.filter((s) => isOverdue(s, today)).sort((a, b) => a.date.localeCompare(b.date));
  const toAssign = upcomingExams(state, today).map((exam) => ({ exam, min: examStats(state, exam).unassigned })).filter((x) => x.min > 0);
  const days = Object.entries(groupByDate(next));

  if (!next.length && !late.length && !toAssign.length) {
    return (
      <EmptyState icon={NotebookPen} title="Tu plan está en blanco" text="Elige un día, una asignatura y cuánto tiempo quieres dedicarle."
        action={<Button icon={Plus} onClick={() => open('session')}>Añadir sesión</Button>} />
    );
  }
  return (
    <>
      <OverdueNotice />
      {late.length > 0 && <div className="panel list">{late.map((s) => <SessionRow key={s.id} session={s} showDate />)}</div>}
      {toAssign.length > 0 && (
        <Section title="Horas por repartir">
          <div className="cards">
            {toAssign.map(({ exam, min }) => (
              <div className="assign-card" key={exam.id}>
                <p><strong>{exam.title}</strong><small>{fmtMin(min)} sin día · examen {fmtRelative(exam.date, today).toLowerCase()}</small></p>
                <Button small variant="secondary" onClick={() => open('plan', { examId: exam.id })}>Repartir</Button>
              </div>
            ))}
          </div>
        </Section>
      )}
      {days.map(([day, sessions]) => (
        <Section key={day} title={day === today ? 'Hoy' : fmtLong(day)} action={<span className="section-total">{fmtMin(sessions.reduce((t, s) => t + s.plannedMin, 0))}</span>}>
          <div className="panel list">{sessions.map((s) => <SessionRow key={s.id} session={s} />)}</div>
        </Section>
      ))}
      <Button variant="secondary" icon={Plus} block onClick={() => open('session')}>Añadir sesión</Button>
    </>
  );
}
