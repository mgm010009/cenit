import { addDays, dateRange } from '../lib/dates.js';

/** Días en los que se puede preparar un examen: de hoy a la víspera (o hoy, si es hoy). */
export function planDays(examDate, today) {
  if (examDate < today) return [];
  return examDate === today ? [today] : dateRange(today, addDays(examDate, -1));
}

/** Sesiones que el reparto puede tocar: pendientes y sin tiempo registrado. */
export const isPlannable = (s, examId, days) =>
  s.examId === examId && !s.done && !s.logs.length && days.includes(s.date);

/** Minutos por día que ya están puestos en esas sesiones. */
export function currentPlan(sessions, examId, days) {
  const plan = {};
  for (const s of sessions) if (isPlannable(s, examId, days)) plan[s.date] = (plan[s.date] || 0) + s.plannedMin;
  return plan;
}

/** Carga de cada día con el resto del estudio pendiente, para no amontonar. */
export function otherLoad(sessions, examId, days) {
  const load = {};
  for (const s of sessions) {
    if (!s.done && days.includes(s.date) && !isPlannable(s, examId, days)) load[s.date] = (load[s.date] || 0) + s.plannedMin;
  }
  return load;
}

/**
 * Reparto automático: bloques de media hora, uno a uno, al día con menos tiempo de este
 * examen; si empatan, al menos cargado; y si empatan, al más cercano al examen.
 */
export function autoDistribute(total, days, load = {}, block = 30) {
  const plan = {};
  if (!days.length) return plan;
  let left = Math.max(0, Math.round(total));
  while (left > 0) {
    const chunk = Math.min(block, left);
    const best = days.reduce((a, b) => {
      const diff = (plan[b] || 0) - (plan[a] || 0) || (load[b] || 0) - (load[a] || 0);
      return diff < 0 || (diff === 0 && b > a) ? b : a;
    });
    plan[best] = (plan[best] || 0) + chunk;
    left -= chunk;
  }
  return plan;
}
