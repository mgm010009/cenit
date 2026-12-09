export function fmtMin(min) {
  const total = Math.max(0, Math.round(min || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Versión corta para espacios pequeños: 6 h, 1h 30, 45 min */
export function fmtMinShort(min) {
  const total = Math.max(0, Math.round(min || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h ${String(m).padStart(2, '0')}` : `${h} h`;
}

const gradeFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
export const fmtGrade = (n) => gradeFormat.format(n);

/** "1.er examen", "2.º examen" */
export const examName = (n) => `${n}.${n === 1 || n === 3 ? 'er' : 'º'} examen`;
export const termName = (t) => `${t}.ª evaluación`;

/** Acepta "7,5" y "7.5". Devuelve null si no es una nota válida entre 0 y 10. */
export function parseGrade(text) {
  const clean = String(text ?? '').trim().replace(',', '.');
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(clean)) return null;
  const n = Number(clean);
  return n >= 0 && n <= 10 ? n : null;
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function fmtClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return { h, text: `${h ? `${h}:` : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` };
}
