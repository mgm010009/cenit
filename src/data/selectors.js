import { addDays, weekDays } from '../lib/dates.js';
import { CONTENT_STATUS } from './constants.js';
import { bySlot } from './grading.js';

const sum = (items, fn) => items.reduce((total, x) => total + fn(x), 0);
const inRange = (date, range) => !range || (date >= range.from && date <= range.to);

export const byId = (items, id) => items.find((x) => x.id === id) || null;

/* ---------- Tiempo: previsto y real nunca se mezclan ---------- */

/**
 * Tiempo realmente estudiado en una sesión, repartido por día.
 * Con registros (cronómetro o ajuste manual) mandan los registros; si solo se ha marcado
 * como completada, se da por hecho el tiempo previsto.
 */
export function realEntries(session) {
  if (session.logs.length) return session.logs;
  if (!session.done || !session.plannedMin) return [];
  const date = session.doneAt && session.doneAt < session.date ? session.doneAt : session.date;
  return [{ date, min: session.plannedMin }];
}

export const realMin = (session, range) => sum(realEntries(session).filter((e) => inRange(e.date, range)), (e) => e.min);

/** Lo que queda por hacer de una sesión sin completar. */
export const remainingMin = (session) => (session.done ? 0 : Math.max(0, session.plannedMin - realMin(session)));

export const isOverdue = (session, today) => !session.done && session.date < today;

/* ---------- Exámenes ---------- */

export const examGrade = (state, examId) => state.grades.find((g) => g.examId === examId) || null;
export const isUpcomingExam = (state, exam, today) => exam.date >= today && !examGrade(state, exam.id);
export const upcomingExams = (state, today) =>
  state.exams.filter((e) => isUpcomingExam(state, e, today)).sort((a, b) => a.date.localeCompare(b.date));
export const awaitingGrade = (state, today) =>
  state.exams.filter((e) => e.date < today && !examGrade(state, e.id)).sort((a, b) => b.date.localeCompare(a.date));

const statusWeight = Object.fromEntries(CONTENT_STATUS.map((s) => [s.value, s.weight]));

export function examStats(state, exam) {
  const sessions = state.sessions.filter((s) => s.examId === exam.id).sort((a, b) => a.date.localeCompare(b.date));
  const planned = sum(sessions, (s) => s.plannedMin);
  const real = sum(sessions, (s) => realMin(s));
  const scheduled = sum(sessions, remainingMin); // aún por hacer, ya con día asignado
  const pending = exam.estimatedMin ? Math.max(0, exam.estimatedMin - real) : scheduled;
  const unassigned = exam.estimatedMin ? Math.max(0, exam.estimatedMin - real - scheduled) : 0;

  const goal = exam.estimatedMin || planned;
  const time = goal ? Math.min(1, real / goal) : null;
  const contents = exam.contents.length
    ? sum(exam.contents, (c) => statusWeight[c.status] ?? 0) / exam.contents.length
    : null;
  const parts = [time, contents].filter((p) => p !== null);
  const measured = parts.length ? sum(parts, (p) => p) / parts.length : null;

  let prep = exam.prep;
  if (prep === 'auto') prep = !measured ? 'sin' : measured >= 0.9 ? 'listo' : 'proceso';
  const progress = exam.prep === 'listo' ? 1 : measured;

  return { sessions, planned, real, scheduled, pending, unassigned, time, contents, progress, prep };
}

/* ---------- Contenidos de una sesión ---------- */

export function contentOptions(state, { subjectId, examId }) {
  const exam = examId && byId(state.exams, examId);
  if (exam) return exam.contents;
  return byId(state.subjects, subjectId)?.topics || [];
}

export function sessionTopic(state, session) {
  const names = contentOptions(state, session).filter((c) => session.contentIds.includes(c.id)).map((c) => c.text);
  if (names.length) return names.join(', ');
  if (session.note) return session.note;
  const exam = session.examId && byId(state.exams, session.examId);
  if (exam) return exam.title;
  const task = session.taskId && byId(state.tasks, session.taskId);
  return task ? task.title : 'Estudio libre';
}

/* ---------- Notas ---------- */

/** Media ponderada. Todas las notas pesan 1, así que hoy equivale a la media aritmética. */
export function average(grades) {
  const valid = grades.filter((g) => Number.isFinite(g.value) && g.weight > 0);
  const weight = sum(valid, (g) => g.weight);
  return weight ? sum(valid, (g) => g.value * g.weight) / weight : null;
}

export const subjectGrades = (state, subjectId) => state.grades.filter((g) => g.subjectId === subjectId);

/** Tema de la nota: el del examen vinculado o el que se escribió. Puede no haberlo. */
export const gradeTopic = (state, grade) => (grade.examId && byId(state.exams, grade.examId)?.title) || grade.title || '';

/** Un punto por examen (evaluación y número), con la media de las notas que haya en él. */
export function gradeEvolution(grades) {
  const slots = new Map();
  for (const g of [...grades].sort(bySlot)) {
    const key = `${g.term}-${g.number}`;
    slots.set(key, [...(slots.get(key) || []), g]);
  }
  return [...slots.values()].map((list) => ({ term: list[0].term, number: list[0].number, value: average(list), count: list.length }));
}

/* ---------- Asignaturas ---------- */

export function subjectStats(state, subjectId, today) {
  const sessions = state.sessions.filter((s) => s.subjectId === subjectId);
  const exams = upcomingExams(state, today).filter((e) => e.subjectId === subjectId);
  const progress = exams.map((e) => examStats(state, e).progress ?? 0);
  return {
    planned: sum(sessions, (s) => s.plannedMin),
    real: sum(sessions, (s) => realMin(s)),
    exams,
    progress: progress.length ? sum(progress, (p) => p) / progress.length : null,
    openTasks: state.tasks.filter((t) => t.subjectId === subjectId && t.status !== 'completada'),
    average: average(state.grades.filter((g) => g.subjectId === subjectId)),
  };
}

/* ---------- Tareas ---------- */

export const isLateTask = (task, today) => task.status !== 'completada' && task.dueDate < today;
export const taskProgress = (task) =>
  task.subtasks.length ? task.subtasks.filter((s) => s.done).length / task.subtasks.length : null;
export const taskRealMin = (state, taskId) => sum(state.sessions.filter((s) => s.taskId === taskId), (s) => realMin(s));

/* ---------- Calendario ---------- */

const TYPE_ORDER = ['examen', 'entrega', 'trabajo', 'deberes', 'estudio'];

export function events(state, range) {
  const out = [];
  for (const e of state.exams) {
    if (inRange(e.date, range)) {
      out.push({ key: e.id, type: 'examen', date: e.date, title: e.title, subjectId: e.subjectId, done: !!examGrade(state, e.id), id: e.id });
    }
  }
  for (const t of state.tasks) {
    const done = t.status === 'completada';
    if (inRange(t.dueDate, range)) {
      out.push({ key: t.id, type: t.type === 'trabajo' ? 'entrega' : 'deberes', date: t.dueDate, title: t.title, subjectId: t.subjectId, done, id: t.id });
    }
    for (const s of t.type === 'trabajo' ? t.subtasks : []) {
      if (s.date && inRange(s.date, range)) {
        out.push({ key: s.id, type: 'trabajo', date: s.date, title: s.text, context: t.title, subjectId: t.subjectId, done: done || s.done, id: t.id, subtaskId: s.id });
      }
    }
  }
  for (const s of state.sessions) {
    if (inRange(s.date, range)) {
      out.push({ key: s.id, type: 'estudio', date: s.date, title: sessionTopic(state, s), subjectId: s.subjectId, done: s.done, min: s.plannedMin || realMin(s), id: s.id });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));
}

export function groupByDate(items) {
  const map = {};
  for (const item of items) (map[item.date] ||= []).push(item);
  return map;
}

/* ---------- Estadísticas ---------- */

export function dayTotals(state, date) {
  const range = { from: date, to: date };
  return {
    date,
    planned: sum(state.sessions.filter((s) => s.date === date), (s) => s.plannedMin),
    real: sum(state.sessions, (s) => realMin(s, range)),
  };
}

export const weekTotals = (state, iso) => weekDays(iso).map((d) => dayTotals(state, d));

/** range = null significa todo el curso. */
export function studyStats(state, range) {
  const sessions = state.sessions.filter((s) => inRange(s.date, range));
  const bySubject = state.subjects
    .map((subject) => ({
      subject,
      planned: sum(sessions.filter((s) => s.subjectId === subject.id), (s) => s.plannedMin),
      real: sum(state.sessions.filter((s) => s.subjectId === subject.id), (s) => realMin(s, range)),
    }))
    .filter((x) => x.planned || x.real)
    .sort((a, b) => b.real - a.real || b.planned - a.planned);
  return {
    planned: sum(sessions, (s) => s.plannedMin),
    real: sum(state.sessions, (s) => realMin(s, range)),
    done: sessions.filter((s) => s.done).length,
    pending: sessions.filter((s) => !s.done).length,
    bySubject,
    tasksDone: state.tasks.filter((t) => t.status === 'completada' && (!range || (t.completedAt && inRange(t.completedAt, range)))).length,
    tasksOpen: state.tasks.filter((t) => t.status !== 'completada' && inRange(t.dueDate, range)).length,
  };
}

/** Últimas n semanas, incluida la actual. */
export function weeklyHistory(state, today, n = 8) {
  const monday = weekDays(today)[0];
  return Array.from({ length: n }, (_, i) => {
    const from = addDays(monday, (i - n + 1) * 7);
    const range = { from, to: addDays(from, 6) };
    return {
      date: from,
      planned: sum(state.sessions.filter((s) => inRange(s.date, range)), (s) => s.plannedMin),
      real: sum(state.sessions, (s) => realMin(s, range)),
    };
  });
}
