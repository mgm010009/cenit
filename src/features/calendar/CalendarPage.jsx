import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ClipboardList, GraduationCap, Layers, PackageCheck, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { EVENT_TYPES } from '../../data/constants.js';
import { byId, dayTotals, events, groupByDate, weekTotals } from '../../data/selectors.js';
import { addDays, addMonths, dayNumber, fmtLong, fmtMonthYear, fmtRelative, fmtWeekdayShort, fmtWeekRange, monthGrid, startOfMonth, startOfWeek, weekDays } from '../../lib/dates.js';
import { fmtMin, fmtMinShort } from '../../lib/format.js';
import { useSwipe } from '../../lib/hooks.js';
import { navigate } from '../../lib/router.js';
import { IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { PageHeader } from '../../ui/Layout.jsx';
import { subjectIcon } from '../../ui/Subject.jsx';
import { useAddDefaults, useUI } from '../../ui/UIContext.jsx';
import { EventRow } from './EventRow.jsx';
import { PlanView } from './PlanView.jsx';

const VIEWS = [{ value: 'mes', label: 'Mes' }, { value: 'semana', label: 'Semana' }, { value: 'plan', label: 'Plan de estudio', size: 1.5 }];
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MARK_ICONS = { examen: GraduationCap, entrega: PackageCheck, deberes: ClipboardList, trabajo: Layers };

/** Arriba se elige el día; debajo se ve entero. El + central añade a ese mismo día. */
export function CalendarPage({ view = 'mes' }) {
  const { today } = useStore();
  const [day, setDay] = useState(today);
  const [cursor, setCursor] = useState(today);
  const [direction, setDirection] = useState(0);
  const current = VIEWS.some((v) => v.value === view) ? view : 'mes';
  const month = current === 'mes';
  useAddDefaults({ date: current === 'plan' ? undefined : day });

  const same = (a, b) => (month ? startOfMonth(a) === startOfMonth(b) : startOfWeek(a) === startOfWeek(b));
  const show = (date, dir) => {
    setDirection(dir);
    setCursor(date);
    setDay(same(date, today) ? today : date);
  };
  const move = (dir) => show(month ? addMonths(cursor, dir) : addDays(startOfWeek(cursor), dir * 7), dir);
  const swipe = useSwipe(move);
  const select = (d) => {
    setDay(d);
    if (!same(d, cursor)) { setDirection(d > cursor ? 1 : -1); setCursor(d); }
  };
  const changeView = (v) => {
    setDirection(0);
    setCursor(day);
    navigate(v === 'mes' ? 'calendario' : `calendario/${v}`, { replace: true });
  };
  const isNow = same(cursor, today);
  const title = month ? fmtMonthYear(cursor) : fmtWeekRange(cursor);

  if (current === 'plan') {
    return (
      <>
        <PageHeader title="Calendario" />
        <Segmented label="Vista del calendario" size="small" options={VIEWS} value={current} onChange={changeView} />
        <div className="tab-panel"><PlanView /></div>
      </>
    );
  }
  return (
    <>
      <PageHeader title={title}
        actions={(
          <>
            {!isNow && <button type="button" className="today-btn" onClick={() => show(today, cursor > today ? -1 : 1)}>Hoy</button>}
            <div className="arrows">
              <IconButton icon={ChevronLeft} label={month ? 'Mes anterior' : 'Semana anterior'} onClick={() => move(-1)} />
              <IconButton icon={ChevronRight} label={month ? 'Mes siguiente' : 'Semana siguiente'} onClick={() => move(1)} />
            </div>
          </>
        )} />
      <Segmented label="Vista del calendario" size="small" options={VIEWS} value={current} onChange={changeView} />
      <div className="tab-panel" key={current}>
        <div className="cal-stage" {...swipe}>
          <div key={month ? startOfMonth(cursor) : startOfWeek(cursor)} className={direction > 0 ? 'slide-next' : direction < 0 ? 'slide-prev' : ''}>
            {month ? <MonthView cursor={cursor} day={day} onSelect={select} /> : <WeekView cursor={cursor} day={day} onSelect={select} />}
          </div>
        </div>
        <DayAgenda key={day} day={day} />
      </div>
    </>
  );
}

function MonthView({ cursor, day: selected, onSelect }) {
  const { state, today } = useStore();
  const days = monthGrid(cursor);
  const byDate = groupByDate(events(state, { from: days[0], to: days.at(-1) }));
  const month = cursor.slice(0, 7);
  return (
    <div className="month panel">
      {WEEKDAYS.map((d) => <span key={d} className="month-weekday" aria-hidden="true">{d}</span>)}
      {days.map((day) => {
        const list = byDate[day] || [];
        const exam = list.some((e) => e.type === 'examen');
        const types = Object.keys(EVENT_TYPES).filter((t) => t !== 'examen' && list.some((e) => e.type === t));
        const flags = [day.slice(0, 7) !== month && 'is-out', day === today && 'is-today', exam && 'has-exam', day === selected && 'is-selected'].filter(Boolean).join(' ');
        return (
          <button key={day} type="button" className={`month-day ${flags}`} aria-pressed={day === selected}
            aria-label={`${fmtLong(day)}${list.length ? `, ${list.length} en la agenda` : ''}${exam ? ', con examen' : ''}`} onClick={() => onSelect(day)}>
            <b>{dayNumber(day)}</b>
            <span>{types.map((t) => <i key={t} className={list.every((e) => e.type !== t || e.done) ? 'is-done' : ''} style={{ background: EVENT_TYPES[t].color }} />)}</span>
          </button>
        );
      })}
      <p className="legend legend-center">
        {Object.values(EVENT_TYPES).map((t) => <span key={t.label}><i className="dot" style={{ background: t.color }} />{t.label}</span>)}
      </p>
    </div>
  );
}

const COLUMN = 148; // alto útil de las columnas, en px

function WeekView({ cursor, day: selected, onSelect }) {
  const { state, today } = useStore();
  const days = weekDays(cursor);
  const byDate = groupByDate(events(state, { from: days[0], to: days[6] }));
  const totals = weekTotals(state, cursor);
  const study = days.map((d) => (byDate[d] || []).filter((e) => e.type === 'estudio'));
  // Una hora mide lo mismo todos los días, para comparar de un vistazo.
  const scale = Math.max(120, ...study.map((list) => list.reduce((t, e) => t + e.min, 0)));

  return (
    <div className="week panel">
      <div className="week-total">
        <div className="m-planned"><span>Previsto</span><strong>{fmtMin(totals.reduce((t, d) => t + d.planned, 0))}</strong></div>
        <div className="m-real"><span>Estudiado</span><strong>{fmtMin(totals.reduce((t, d) => t + d.real, 0))}</strong></div>
      </div>
      <div className="week-columns">
        {days.map((day, i) => {
          const marks = (byDate[day] || []).filter((e) => e.type !== 'estudio');
          const flags = [day === today && 'is-today', day === selected && 'is-selected'].filter(Boolean).join(' ');
          return (
            <button key={day} type="button" className={`week-col ${flags}`} aria-pressed={day === selected}
              aria-label={`${fmtLong(day)}: ${fmtMin(totals[i].planned)} previstos${marks.length ? `, ${marks.length} en la agenda` : ''}`} onClick={() => onSelect(day)}>
              <span className="week-stack" style={{ height: COLUMN + 30 }}>
                {marks.length > 0 && <span className="week-marks">{marks.slice(0, 2).map((e) => <Mark key={e.key} event={e} />)}</span>}
                {study[i].map((e) => <StudyBlock key={e.key} event={e} height={Math.max(20, (e.min / scale) * COLUMN)} />)}
              </span>
              <small>{totals[i].planned ? fmtMinShort(totals[i].planned) : '–'}</small>
              <span className="week-date">{fmtWeekdayShort(day).slice(0, 2)}<b>{dayNumber(day)}</b></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Mark({ event }) {
  const Icon = MARK_ICONS[event.type];
  return <i className={event.done ? 'is-done' : ''} style={{ '--c': EVENT_TYPES[event.type].color }}><Icon size={13} strokeWidth={2.4} /></i>;
}

/** Bloque tan alto como su tiempo, del color de la asignatura. */
function StudyBlock({ event, height }) {
  const { state } = useStore();
  const subject = byId(state.subjects, event.subjectId);
  const Icon = event.done ? Check : subjectIcon(subject);
  return <span className={`week-block ${event.done ? 'is-done' : ''}`} style={{ '--c': subject?.color, height }}><Icon size={14} strokeWidth={event.done ? 3.4 : 2.2} aria-hidden="true" /></span>;
}

function DayAgenda({ day }) {
  const { state, today } = useStore();
  const { setAdding } = useUI();
  const list = events(state, { from: day, to: day });
  const totals = dayTotals(state, day);
  const relative = fmtRelative(day, today);
  return (
    <section className="agenda">
      <div className="agenda-head">
        <h2>{fmtLong(day)}</h2>
        <p>{relative}{totals.planned > 0 && ` · ${fmtMin(totals.planned)} de estudio`}{totals.real > 0 && ` · hecho ${fmtMin(totals.real)}`}</p>
      </div>
      {list.length > 0 && <div className="panel list">{list.map((e) => <EventRow key={e.key} event={e} />)}</div>}
      {!list.length && (
        <button type="button" className="invite" onClick={() => setAdding(true)}>
          <span><strong>Día libre</strong><small>Toca para añadir un examen, una tarea o estudio</small></span>
          <Plus size={20} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
