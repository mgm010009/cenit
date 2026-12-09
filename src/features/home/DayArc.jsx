import { useStore } from '../../data/StoreContext.jsx';
import { dayTotals, realMin } from '../../data/selectors.js';
import { fmtMin, plural } from '../../lib/format.js';

const [W, CX, CY, R] = [320, 160, 152, 128];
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

/** El arco del día: cada tramo es una sesión de hoy, tan largo como su tiempo, y verde al completarla. */
export function DayArc() {
  const { state, today } = useStore();
  const sessions = state.sessions.filter((s) => s.date === today).sort((a, b) => b.done - a.done);
  const totals = dayTotals(state, today);
  const done = sessions.filter((s) => s.done).length;
  const size = (s) => Math.max(15, s.plannedMin || realMin(s));
  const all = sessions.reduce((t, s) => t + size(s), 0);
  const room = 1 - GAP * Math.max(0, sessions.length - 1);
  const complete = sessions.length > 0 && done === sessions.length;

  let cursor = 0;
  const segments = sessions.map((s) => {
    const from = cursor;
    const to = from + (size(s) / all) * room;
    cursor = to + GAP;
    return { id: s.id, done: s.done, from, to };
  });
  const lastDone = segments.filter((s) => s.done).at(-1);
  const [sx, sy] = point(lastDone ? lastDone.to : 0);

  let caption = 'Sin sesiones para hoy';
  if (complete) caption = 'Plan del día completado';
  else if (sessions.length) caption = done ? `${plural(done, 'sesión hecha', 'sesiones hechas')}, ${plural(sessions.length - done, 'pendiente', 'pendientes')}` : plural(sessions.length, 'sesión pendiente', 'sesiones pendientes');

  return (
    <div className={`day-arc ${complete ? 'is-complete' : ''}`}>
      <svg viewBox={`0 0 ${W} 166`} aria-hidden="true">
        <path className="arc-base" d={arc(0, 1)} />
        {segments.map((s) => <path key={s.id} className={`arc-seg ${s.done ? 'is-done' : ''}`} d={arc(s.from, s.to)} />)}
        {lastDone && <circle className="arc-star" cx={sx} cy={sy} r="8" />}
        <line className="arc-horizon" x1="8" x2={W - 8} y1={CY + 12} y2={CY + 12} />
      </svg>
      <div className="day-arc-text">
        <span>Estudiado hoy</span>
        <strong>{fmtMin(totals.real)}</strong>
        {totals.planned > 0 && <small>de {fmtMin(totals.planned)} previstos</small>}
      </div>
      <p>{caption}</p>
    </div>
  );
}
