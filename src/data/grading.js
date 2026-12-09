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

const inSlot = (grades, subjectId, term) => grades.filter((g) => g.subjectId === subjectId && g.term === term);

/** El siguiente examen de esa asignatura en esa evaluación. */
export const nextNumber = (grades, subjectId, term) =>
  inSlot(grades, subjectId, term).reduce((max, g) => Math.max(max, g.number), 0) + 1;

/** Da evaluación y número a las notas guardadas antes de que existieran, por orden de fecha. */
export function placeGrades(grades) {
  const placed = new Map(grades.filter((g) => isTerm(g.term) && isNumber(g.number)).map((g) => [g.id, g]));
  for (const g of [...grades].sort((a, b) => a.date.localeCompare(b.date))) {
    if (placed.has(g.id)) continue;
    const term = isTerm(g.term) ? g.term : termOf(g.date);
    placed.set(g.id, { ...g, term, number: nextNumber([...placed.values()], g.subjectId, term) });
  }
  return grades.map((g) => placed.get(g.id));
}

export const bySlot = (a, b) => a.term - b.term || a.number - b.number || a.date.localeCompare(b.date);
