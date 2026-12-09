import { useStore } from '../../data/StoreContext.jsx';
import { dayTotals, realMin, weekTotals } from '../../data/selectors.js';
import { fmtLong, fmtWeekdayShort } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';

const [W, CX, CY, R] = [320, 160, 148, 124];
const GAP = 0.035;
/** t = 0 a la izquierda del horizonte, 0.5 en el cénit, 1 a la derecha. */
const point = (t) => {
  const a = Math.PI * (1 - t);
  return [CX + Math.cos(a) * R, CY - Math.sin(a) * R];
};
const arc = (from, to) => {
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

/** El cielo de la tarjeta es el de la hora que es. */
function sky() {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return 'manana';
  if (h >= 12 && h < 18) return 'tarde';
  if (h >= 18 && h < 21) return 'ocaso';
  return 'noche';
}

/**
 * Arriba, el día: cada tramo del arco es una sesión de hoy, tan larga como su tiempo, y el sol
 * avanza al completarlas. Bajo el horizonte, la semana.
 */
export function DayArc() {
  const { state, today } = useStore();
  const sessions = state.sessions.filter((s) => s.date === today).sort((a, b) => b.done - a.done);
  const totals = dayTotals(state, today);
  const done = sessions.filter((s) => s.done).length;
  const size = (s) => Math.max(15, s.plannedMin || realMin(s));
  const all = sessions.reduce((t, s) => t + size(s), 0);
  const room = 1 - GAP * Math.max(0, sessions.length - 1);
  const pending = sessions.length - done;

  let cursor = 0;
  const segments = sessions.map((s) => {
    const from = cursor;
    const to = from + (size(s) / all) * room;
    cursor = to + GAP;
    return { id: s.id, done: s.done, from, to };
  });
  const [sx, sy] = point(segments.filter((s) => s.done).at(-1)?.to ?? 0);

  let caption = 'Sin sesiones para hoy';
  if (sessions.length) caption = pending ? `${pending === 1 ? 'Queda 1 sesión' : `Quedan ${pending} sesiones`}` : 'Plan del día completado';

  return (
    <section className={`sky sky-${sky()}`} aria-label="Tiempo de estudio">
      <div className="sky-day">
        <svg viewBox={`0 0 ${W} 156`} aria-hidden="true">
          <path className="arc-base" d={arc(0, 1)} />
          {segments.map((s) => <path key={s.id} className={`arc-seg ${s.done ? 'is-done' : ''}`} d={arc(s.from, s.to)} />)}
          <g className="sun" style={{ transform: `translate(${sx}px, ${sy}px)` }}><circle className="sun-glow" r="24" /><circle className="sun-core" r="9.5" /></g>
        </svg>
        <div className="sky-text">
          <span>Hoy has estudiado</span>
          <strong>{fmtMin(totals.real)}</strong>
          <small>{totals.planned > 0 ? `de ${fmtMin(totals.planned)} · ${caption.toLowerCase()}` : caption}</small>
        </div>
      </div>
      <WeekStrip />
    </section>
  );
}

function WeekStrip() {
  const { state, today } = useStore();
  const days = weekTotals(state, today);
  const planned = days.reduce((t, d) => t + d.planned, 0);
  const real = days.reduce((t, d) => t + d.real, 0);
  const max = Math.max(...days.flatMap((d) => [d.planned, d.real]), 60);
  return (
    <button type="button" className="sky-week" onClick={() => navigate('concentracion/estadisticas')}>
      <span className="sky-week-text">
        <span>Esta semana</span>
        <strong>{fmtMin(real)}</strong>
        <small>{planned ? `de ${fmtMin(planned)}` : 'sin plan todavía'}</small>
      </span>
      <span className="sky-bars">
        {days.map((d) => (
          <span key={d.date} className={d.date === today ? 'is-today' : ''} role="img" aria-label={`${fmtLong(d.date)}: estudiado ${fmtMin(d.real)} de ${fmtMin(d.planned)}`}>
            <i><em style={{ height: `${(d.planned / max) * 100}%` }} /><b style={{ height: `${(d.real / max) * 100}%` }} /></i>
            {fmtWeekdayShort(d.date).charAt(0)}
          </span>
        ))}
      </span>
    </button>
  );
}
