// Cada nota se sitúa por evaluación (1-3) y número de examen dentro de ella, no por fecha.

export const TERMS = [1, 2, 3];

const isTerm = (v) => TERMS.includes(v);
const isNumber = (v) => Number.isInteger(v) && v > 0;

/** Evaluación más probable para un día: de septiembre a diciembre, de enero a marzo y el resto. */
export function termOf(date) {
  const month = Number(date.slice(5, 7));
  if (month >= 9) return 1;
  return month <= 3 ? 2 : 3;
}

/** Número que tendrá la próxima nota de esa asignatura en esa evaluación. */
export const nextNumber = (grades, subjectId, term) => grades.filter((g) => g.subjectId === subjectId && g.term === term).length + 1;

/**
 * Numera solas las notas: 1, 2, 3… dentro de cada asignatura y evaluación, sin huecos ni repetidos.
 * Respeta el orden que ya tuvieran; las que no tienen número van detrás, por fecha.
 */
export function placeGrades(grades) {
  const withTerm = grades.map((g) => ({ ...g, term: isTerm(g.term) ? g.term : termOf(g.date) }));
  const order = (g) => (isNumber(g.number) ? g.number : Infinity);
  const sorted = [...withTerm].sort((a, b) => (order(a) === order(b) ? a.date.localeCompare(b.date) : order(a) - order(b)));
  const count = {};
  const numbers = new Map(sorted.map((g) => {
    const slot = `${g.subjectId}/${g.term}`;
    count[slot] = (count[slot] || 0) + 1;
    return [g.id, count[slot]];
  }));
  return withTerm.map((g) => ({ ...g, number: numbers.get(g.id) }));
}

export const bySlot = (a, b) => a.term - b.term || a.number - b.number || a.date.localeCompare(b.date);
