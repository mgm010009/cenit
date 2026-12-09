import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { EVENT_TYPES } from '../../data/constants.js';
import { byId, dayTotals, events, groupByDate, weekTotals } from '../../data/selectors.js';
import { addDays, addMonths, dayNumber, fmtLong, fmtMonthYear, fmtWeekdayShort, fmtWeekRange, monthGrid, startOfMonth, startOfWeek, weekDays } from '../../lib/dates.js';
import { fmtMin, fmtMinShort } from '../../lib/format.js';
import { useSwipe } from '../../lib/hooks.js';
import { navigate } from '../../lib/router.js';
import { IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { PageHeader } from '../../ui/Layout.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { PlanView } from './PlanView.jsx';

const VIEWS = [{ value: 'mes', label: 'Mes' }, { value: 'semana', label: 'Semana' }, { value: 'plan', label: 'Plan de estudio' }];
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function CalendarPage({ view = 'mes' }) {
  const { today } = useStore();
  const { open } = useUI();
  const [cursor, setCursor] = useState(today);
  const [direction, setDirection] = useState(0);
  const current = VIEWS.some((v) => v.value === view) ? view : 'mes';
  const month = current === 'mes';

  const move = (dir) => {
    setDirection(dir);
    setCursor((c) => (month ? addMonths(c, dir) : addDays(c, dir * 7)));
  };
  const swipe = useSwipe(move);
  const isNow = month ? startOfMonth(cursor) === startOfMonth(today) : startOfWeek(cursor) === startOfWeek(today);
  const changeView = (v) => {
    setDirection(0);
    // Al pasar de mes a semana en el mes actual, se enseña la semana de hoy.
    if (isNow) setCursor(today);
    navigate(v === 'mes' ? 'calendario' : `calendario/${v}`, { replace: true });
  };

  return (
    <>
      <PageHeader title="Calendario"
        actions={<IconButton icon={Plus} label="Añadir al calendario" className="icon-primary" onClick={() => (current === 'plan' ? open('session') : open('day', { date: today }))} />} />
      <Segmented label="Vista del calendario" size="small" options={VIEWS} value={current} onChange={changeView} />
      {current === 'plan' ? <div className="tab-panel"><PlanView /></div> : (
        <div className="tab-panel" key={current}>
          <div className="cal-nav">
            <IconButton icon={ChevronLeft} label={month ? 'Mes anterior' : 'Semana anterior'} onClick={() => move(-1)} />
            <button type="button" className="cal-title" disabled={isNow} onClick={() => { setDirection(cursor > today ? -1 : 1); setCursor(today); }}>
              <strong>{month ? fmtMonthYear(cursor) : fmtWeekRange(cursor)}</strong>
              {!isNow && <small>Volver a hoy</small>}
            </button>
            <IconButton icon={ChevronRight} label={month ? 'Mes siguiente' : 'Semana siguiente'} onClick={() => move(1)} />
          </div>
          <div className="cal-stage" {...swipe}>
            <div key={month ? startOfMonth(cursor) : startOfWeek(cursor)} className={direction > 0 ? 'slide-next' : direction < 0 ? 'slide-prev' : ''}>
              {month ? <MonthView cursor={cursor} /> : <WeekView cursor={cursor} />}
            </div>
          </div>
          <p className="legend legend-center">
            {Object.values(EVENT_TYPES).map((t) => <span key={t.label}><i className="dot" style={{ background: t.color }} />{t.label}</span>)}
          </p>
        </div>
      )}
    </>
  );
}

function MonthView({ cursor }) {
  const { state, today } = useStore();
  const { open } = useUI();
  const days = monthGrid(cursor);
  const byDate = groupByDate(events(state, { from: days[0], to: days.at(-1) }));
  const month = cursor.slice(0, 7);
  return (
    <div className="month panel">
      {WEEKDAYS.map((d) => <span key={d} className="month-weekday" aria-hidden="true">{d}</span>)}
      {days.map((day) => {
        const list = byDate[day] || [];
        const types = Object.keys(EVENT_TYPES).filter((t) => list.some((e) => e.type === t));
        const exam = types.includes('examen');
        return (
          <button key={day} type="button" className={`month-day ${day.slice(0, 7) !== month ? 'is-out' : ''} ${day === today ? 'is-today' : ''} ${exam ? 'has-exam' : ''}`}
            aria-label={`${fmtLong(day)}${list.length ? `, ${list.length} en la agenda` : ''}`} onClick={() => open('day', { date: day })}>
            <b>{dayNumber(day)}</b>
            <span>{types.map((t) => <i key={t} style={{ background: EVENT_TYPES[t].color, opacity: list.every((e) => e.type !== t || e.done) ? 0.4 : 1 }} />)}</span>
          </button>
        );
      })}
    </div>
  );
}

function WeekView({ cursor }) {
  const { state, today } = useStore();
  const { open } = useUI();
  const days = weekDays(cursor);
  const byDate = groupByDate(events(state, { from: days[0], to: days[6] }));
  const totals = weekTotals(state, cursor);
  const planned = totals.reduce((t, d) => t + d.planned, 0);
  const real = totals.reduce((t, d) => t + d.real, 0);
  // Una hora ocupa lo mismo todos los días, para comparar de un vistazo.
  const blocks = days.map((d) => (byDate[d] || []).filter((e) => e.type === 'estudio'));
  const scale = Math.max(150, ...blocks.map((list) => list.reduce((t, e) => t + e.min, 0)));

  return (
    <>
      <div className="week-total">
        <div className="m-planned"><span>Previsto</span><strong>{fmtMin(planned)}</strong></div>
        <div className="m-real"><span>Estudiado</span><strong>{fmtMin(real)}</strong></div>
      </div>
      <div className="week panel">
        {days.map((day, i) => {
          const others = (byDate[day] || []).filter((e) => e.type !== 'estudio');
          const min = dayTotals(state, day).planned;
          return (
            <button key={day} type="button" className={`week-day ${day === today ? 'is-today' : ''} ${day < today ? 'is-past' : ''}`} onClick={() => open('day', { date: day })}>
              <span className="week-date"><small>{fmtWeekdayShort(day)}</small><b>{dayNumber(day)}</b></span>
              <span className="week-content">
                {blocks[i].length > 0 && (
                  <span className="week-blocks">
                    {blocks[i].map((e) => <StudyBlock key={e.key} event={e} share={e.min / scale} />)}
                  </span>
                )}
                {others.map((e) => (
                  <span key={e.key} className={`week-event ${e.done ? 'is-done' : ''}`}><i style={{ background: EVENT_TYPES[e.type].color }} /><em>{EVENT_TYPES[e.type].label}: {e.title}</em></span>
                ))}
                {!blocks[i].length && !others.length && <span className="week-free">Libre</span>}
              </span>
              {min > 0 && <span className="week-min">{fmtMinShort(min)}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Bloque tan ancho como su tiempo; si el nombre no cabe, se abrevia. */
function StudyBlock({ event, share }) {
  const { state } = useStore();
  const subject = byId(state.subjects, event.subjectId);
  const small = share < 0.35;
  return (
    <span className={event.done ? 'is-done' : ''} style={{ '--c': subject?.color, width: `${share * 100}%` }}>
      {event.done && <Check size={12} strokeWidth={3.5} aria-label="Hecha" />}
      {!(small && event.done) && <em>{small ? subject?.name.slice(0, 3) : subject?.name}</em>}
    </span>
  );
}
