import { newId } from '../lib/id.js';
import { isISODate, todayISO } from '../lib/dates.js';
import { DEFAULT_SUBJECTS, SUBJECT_COLORS } from './constants.js';
import { placeGrades } from './grading.js';

export const SCHEMA_VERSION = 1;

export const emptyTimer = () => ({
  status: 'idle', // idle | running | paused
  startedAt: null, // marca de tiempo real del último arranque
  accumulatedMs: 0, // tiempo de los tramos anteriores a la última pausa
  firstStart: null,
  subjectId: null,
  examId: null,
  taskId: null,
  sessionId: null,
  contentIds: [],
  topic: '',
  targetMin: null,
});

export const makeSubject = (s) => ({
  id: newId(), name: '', color: SUBJECT_COLORS[0], icon: 'book', description: '', info: '', topics: [], ...s,
});

export const initialState = () => ({
  version: SCHEMA_VERSION,
  subjects: DEFAULT_SUBJECTS.map(makeSubject),
  exams: [],
  sessions: [],
  tasks: [],
  grades: [],
  timer: emptyTimer(),
});

const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && x.id) : []);
const uniqueById = (items) => [...new Map(items.map((x) => [x.id, x])).values()];
const minutes = (v) => Math.max(0, Math.round(Number(v) || 0));
const date = (v) => (isISODate(v) ? v : todayISO());

/** Completa lo que falte y elimina referencias rotas: lo que se carga siempre es coherente. */
export function normalize(raw) {
  const subjects = uniqueById(list(raw.subjects)).map((s) => ({ ...makeSubject(s), topics: list(s.topics) }));
  const subjectIds = new Set(subjects.map((s) => s.id));
  const ofSubject = (x) => subjectIds.has(x.subjectId);

  const exams = uniqueById(list(raw.exams)).filter(ofSubject).map((e) => ({
    title: '', description: '', difficulty: 2, prep: 'auto', ...e,
    date: date(e.date), estimatedMin: minutes(e.estimatedMin), contents: list(e.contents),
  }));
  const examIds = new Set(exams.map((e) => e.id));

  const tasks = uniqueById(list(raw.tasks)).filter(ofSubject).map((t) => ({
    type: 'deberes', title: '', description: '', priority: 2, status: 'pendiente', completedAt: null, ...t,
    dueDate: date(t.dueDate), estimatedMin: minutes(t.estimatedMin), subtasks: list(t.subtasks),
  }));
  const taskIds = new Set(tasks.map((t) => t.id));

  const sessions = uniqueById(list(raw.sessions)).filter(ofSubject).map((s) => ({
    note: '', done: false, doneAt: null, ...s,
    date: date(s.date),
    plannedMin: minutes(s.plannedMin),
    contentIds: Array.isArray(s.contentIds) ? s.contentIds : [],
    logs: (Array.isArray(s.logs) ? s.logs : []).filter((l) => l && isISODate(l.date) && l.min > 0),
    examId: examIds.has(s.examId) ? s.examId : null,
    taskId: taskIds.has(s.taskId) ? s.taskId : null,
  }));
  const sessionIds = new Set(sessions.map((s) => s.id));

  // Un examen tiene como mucho una nota.
  const gradedExams = new Set();
  const grades = uniqueById(list(raw.grades)).filter((g) => {
    if (!ofSubject(g) || !Number.isFinite(g.value)) return false;
    if (!g.examId) return true;
    if (gradedExams.has(g.examId)) return false;
    gradedExams.add(g.examId);
    return true;
  }).map((g) => ({
    title: '', description: '', weight: 1, ...g, date: date(g.date), examId: examIds.has(g.examId) ? g.examId : null,
  }));

  const t = { ...emptyTimer(), ...(raw.timer || {}) };
  const timer = {
    ...t,
    subjectId: subjectIds.has(t.subjectId) ? t.subjectId : null,
    examId: examIds.has(t.examId) ? t.examId : null,
    taskId: taskIds.has(t.taskId) ? t.taskId : null,
    sessionId: sessionIds.has(t.sessionId) ? t.sessionId : null,
  };

  return { version: SCHEMA_VERSION, subjects, exams, sessions, tasks, grades: placeGrades(grades), timer };
}
