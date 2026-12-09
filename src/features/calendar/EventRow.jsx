import { ChevronRight, ClipboardList, GraduationCap, NotebookPen, PackageCheck, Layers } from 'lucide-react';
import { EVENT_TYPES } from '../../data/constants.js';
import { fmtMin } from '../../lib/format.js';
import { CheckButton } from '../../ui/Button.jsx';
import { SubjectName } from '../../ui/Subject.jsx';
import { useActions } from '../useActions.js';

const ICONS = { examen: GraduationCap, estudio: NotebookPen, deberes: ClipboardList, trabajo: Layers, entrega: PackageCheck };

export function EventRow({ event }) {
  const actions = useActions();
  const type = EVENT_TYPES[event.type];
  const Icon = ICONS[event.type];
  return (
    <div className={`row event-row ${event.done ? 'is-done' : ''}`} style={{ '--c': type.color }}>
      <span className="event-icon" aria-hidden="true"><Icon size={18} /></span>
      <button type="button" className="row-main" onClick={() => actions.openEvent(event)}>
        <span className="row-meta"><b>{type.label}</b>{event.min > 0 && <span>{fmtMin(event.min)}</span>}</span>
        <strong>{event.title}</strong>
        <span className="row-meta"><SubjectName id={event.subjectId} />{event.context && <span className="ellipsis">{event.context}</span>}</span>
      </button>
      {event.type === 'examen'
        ? <ChevronRight size={18} className="row-arrow" aria-hidden="true" />
        : <CheckButton checked={event.done} onChange={() => actions.toggleEvent(event)} label={`Completar ${event.title}`} />}
    </div>
  );
}
