import { useEffect, useRef } from 'react';
import { CalendarSearch } from 'lucide-react';
import { useStore } from '../data/StoreContext.jsx';
import { addDays, dayNumber, diffDays, fmtMedium, fmtMonthShort, fmtRelative, fmtWeekdayShort, isISODate, weekdayIndex } from '../lib/dates.js';

const AHEAD = 35;
const BEHIND = 7;

/**
 * Tira de días: elegir una fecha cercana es un toque. La última casilla abre el calendario
 * del móvil para las lejanas. `past` empieza unos días antes de hoy.
 */
export function DayField({ label, value, onChange, error, hint, past = false, marks = {} }) {
  const { today } = useStore();
  const strip = useRef(null);
  const valid = isISODate(value);
  const offset = valid ? diffDays(today, value) : 0;
  const start = past || (offset < 0 && offset >= -BEHIND) ? -BEHIND : 0;
  const days = Array.from({ length: (past ? 1 : AHEAD) - start }, (_, i) => addDays(today, start + i));
  const inside = days.includes(value);

  // Al abrir, el día elegido queda a la vista.
  useEffect(() => {
    const el = strip.current?.querySelector('[aria-checked="true"]');
    if (el) strip.current.scrollLeft = el.offsetLeft - strip.current.clientWidth / 2 + el.clientWidth / 2;
  }, [label]);

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label field-label-split">{label}{valid && <b>{fmtMedium(value)} · {fmtRelative(value, today).toLowerCase()}</b>}</span>
      <div className="day-strip" ref={strip} role="radiogroup" aria-label={label}>
        {days.map((day, i) => (
          <button key={day} type="button" role="radio" aria-checked={day === value} aria-label={fmtMedium(day)}
            className={`${day === today ? 'is-today' : ''} ${weekdayIndex(day) > 4 ? 'is-weekend' : ''}`} onClick={() => onChange(day)}>
            <small>{day === today ? 'Hoy' : fmtWeekdayShort(day)}</small>
            <b>{dayNumber(day)}</b>
            <i>{i === 0 || dayNumber(day) === 1 ? fmtMonthShort(day) : marks[day] ? <span style={{ background: marks[day] }} /> : ''}</i>
          </button>
        ))}
        <label className={`day-other ${valid && !inside ? 'is-set' : ''}`}>
          <CalendarSearch size={20} aria-hidden="true" />
          <small>{valid && !inside ? fmtMedium(value).slice(4) : 'Otro día'}</small>
          <input type="date" aria-label={`${label}: otro día`} value={value || ''} onChange={(e) => { if (e.target.value) onChange(e.target.value); }}
            onClick={(e) => { try { e.target.showPicker(); } catch { /* el móvil lo abre solo */ } }} />
        </label>
      </div>
      {error ? <p className="field-error" role="alert">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}
