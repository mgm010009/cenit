import { Play } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { byId, isOverdue, realMin, sessionTopic } from '../../data/selectors.js';
import { fmtMedium, fmtRelative } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { CheckButton, IconButton } from '../../ui/Button.jsx';
import { SubjectName } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { useActions } from '../useActions.js';

function timeLabel(session) {
  const real = realMin(session);
  const planned = fmtMin(session.plannedMin);
  if (session.done) return `Hecho · ${fmtMin(real)}${session.plannedMin && session.plannedMin !== real ? ` de ${planned}` : ''}`;
  return real ? `${fmtMin(real)} de ${planned}` : planned;
}

/**
 * Una sesión: qué, cuánto y si está hecha.
 * `showDate` añade el día. `inExam` es para la ficha del examen: manda el día y no se repite la asignatura.
 */
export function SessionRow({ session, showDate, inExam }) {
  const { state, today } = useStore();
  const { open } = useUI();
  const actions = useActions();
  const subject = byId(state.subjects, session.subjectId);
  const late = isOverdue(session, today);
  const day = session.date === today || late ? fmtRelative(session.date, today) : fmtMedium(session.date);
  const time = <span className={session.done ? 'text-ok' : ''}>{timeLabel(session)}</span>;
  const chosen = session.contentIds.length > 0 || session.note;

  return (
    <div className={`row ${session.done ? 'is-done' : ''}`} style={{ '--c': subject?.color }}>
      <CheckButton checked={session.done} onChange={() => actions.toggleSession(session)}
        label={`${session.done ? 'Desmarcar' : 'Completar'} sesión de ${subject?.name}`} />
      <button type="button" className="row-main" onClick={() => open('session', { id: session.id })}>
        {inExam
          ? (
            <>
              <span className="row-lead"><b className={late ? 'text-warn' : ''}>{day}</b>{time}</span>
              <span className={`row-note ${chosen ? '' : 'is-empty'}`}>{chosen ? sessionTopic(state, session) : 'Toca para elegir el contenido'}</span>
            </>
          )
          : (
            <>
              <SubjectName id={session.subjectId} />
              <strong>{sessionTopic(state, session)}</strong>
              <span className="row-meta">{showDate && <b className={late ? 'text-warn' : ''}>{day}</b>}{time}</span>
            </>
          )}
      </button>
      {!session.done && <IconButton icon={Play} size={17} label={`Estudiar ${subject?.name} ahora`} className="icon-tint" onClick={() => actions.studySession(session)} />}
    </div>
  );
}
