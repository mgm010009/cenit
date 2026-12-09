import { ClipboardList, GraduationCap, NotebookPen } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { dayTotals, events } from '../../data/selectors.js';
import { fmtLong, fmtRelative } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { Sheet } from '../../ui/Sheet.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { EventRow } from './EventRow.jsx';

/** Todo lo de un día, y añadir algo nuevo con esa fecha ya puesta. */
export function DaySheet({ date }) {
  const { state, today } = useStore();
  const { open } = useUI();
  const list = events(state, { from: date, to: date });
  const totals = dayTotals(state, date);
  return (
    <Sheet title={fmtLong(date)} eyebrow={fmtRelative(date, today)}
      footer={(
        <div className="day-add" role="group" aria-label="Añadir a este día">
          <button type="button" onClick={() => open('exam', { defaults: { date } })}><GraduationCap size={20} aria-hidden="true" />Examen</button>
          <button type="button" onClick={() => open('session', { defaults: { date } })}><NotebookPen size={20} aria-hidden="true" />Estudio</button>
          <button type="button" onClick={() => open('task', { defaults: { dueDate: date } })}><ClipboardList size={20} aria-hidden="true" />Tarea</button>
        </div>
      )}>
      {list.length
        ? (
          <>
            <div className="panel list">{list.map((e) => <EventRow key={e.key} event={e} />)}</div>
            {(totals.planned > 0 || totals.real > 0) && (
              <p className="quiet center">{fmtMin(totals.planned)} de estudio previsto{totals.real > 0 && ` · ${fmtMin(totals.real)} hechos`}</p>
            )}
          </>
        )
        : <p className="quiet center day-empty">No hay nada este día. ¿Qué quieres añadir?</p>}
    </Sheet>
  );
}
