// Fechas como texto local 'AAAA-MM-DD'. Nunca se usa toISOString() para "hoy",
// porque en España devolvería el día anterior durante la madrugada.

const DAY_MS = 86400000;
const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

export function fromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // mediodía: inmune a los cambios de hora
}

const utc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const isISODate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && toISO(fromISO(v)) === v;
export const diffDays = (from, to) => Math.round((utc(to) - utc(from)) / DAY_MS);

export function addDays(iso, n) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function addMonths(iso, n) {
  const d = fromISO(iso);
  return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1, 12));
}

/** Lunes = 0 … domingo = 6 */
export const weekdayIndex = (iso) => (fromISO(iso).getDay() + 6) % 7;
export const startOfWeek = (iso) => addDays(iso, -weekdayIndex(iso));
export const weekDays = (iso) => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(iso), i));
export const startOfMonth = (iso) => `${iso.slice(0, 7)}-01`;

/** Semanas completas que cubren el mes. */
export function monthGrid(iso) {
  const first = startOfMonth(iso);
  const lastDay = addDays(addMonths(first, 1), -1);
  const start = startOfWeek(first);
  const weeks = Math.ceil((diffDays(start, lastDay) + 1) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
}

export function dateRange(from, to) {
  const n = diffDays(from, to);
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => addDays(from, i));
}

const fmt = (options) => {
  const f = new Intl.DateTimeFormat('es-ES', options);
  return (iso) => f.format(fromISO(iso)).replace('.', '');
};

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const fmtLong = (iso) => capital(fmt({ weekday: 'long', day: 'numeric', month: 'long' })(iso).replace(',', ''));
export const fmtMedium = (iso) => capital(fmt({ weekday: 'short' })(iso)) + ` ${fromISO(iso).getDate()} ` + fmtMonthShort(iso);
export const fmtMonthShort = fmt({ month: 'short' });
export const fmtWeekdayLong = (iso) => capital(fmt({ weekday: 'long' })(iso));
export const fmtWeekdayShort = (iso) => capital(fmt({ weekday: 'short' })(iso));
export const fmtMonthYear = (iso) => capital(fmt({ month: 'long', year: 'numeric' })(iso).replace(' de ', ' '));
export const fmtDayMonth = (iso) => `${fromISO(iso).getDate()} ${fmtMonthShort(iso)}`;
export const dayNumber = (iso) => fromISO(iso).getDate();

/** "Hoy", "Mañana", "En 5 días", "Hace 2 días" */
export function fmtRelative(iso, today) {
  const n = diffDays(today, iso);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n === -1) return 'Ayer';
  return n > 0 ? `En ${n} días` : `Hace ${-n} días`;
}

export function fmtWeekRange(iso) {
  const days = weekDays(iso);
  const [a, b] = [days[0], days[6]];
  return a.slice(0, 7) === b.slice(0, 7)
    ? `${dayNumber(a)} – ${fmtDayMonth(b)}`
    : `${fmtDayMonth(a)} – ${fmtDayMonth(b)}`;
}
