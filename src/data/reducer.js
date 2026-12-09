import { newId } from '../lib/id.js';
import { placeGrades } from './grading.js';
import { contentOptions, byId } from './selectors.js';
import { isPlannable } from './planner.js';
import { emptyTimer } from './schema.js';

const upsert = (items, item) =>
  items.some((x) => x.id === item.id) ? items.map((x) => (x.id === item.id ? item : x)) : [...items, item];
const patch = (items, id, fn) => items.map((x) => (x.id === id ? fn(x) : x));
const without = (items, id) => items.filter((x) => x.id !== id);

/** Una sesión hereda la asignatura de su examen o tarea y solo conserva contenidos que existen. */
function linkSession(state, session) {
  const exam = byId(state.exams, session.examId);
  const task = exam ? null : byId(state.tasks, session.taskId);
  const s = {
    ...session,
    examId: exam?.id ?? null,
    taskId: task?.id ?? null,
    subjectId: exam?.subjectId ?? task?.subjectId ?? session.subjectId,
  };
  const valid = new Set(contentOptions(state, s).map((c) => c.id));
  return { ...s, contentIds: s.contentIds.filter((id) => valid.has(id)) };
}

const relinkSessions = (state) => ({ ...state, sessions: state.sessions.map((s) => linkSession(state, s)) });

/** Quita del cronómetro lo que ya no existe, sin pararlo ni perder el tiempo. */
function cleanTimer(state) {
  const t = state.timer;
  const linked = linkSession(state, { ...t });
  return {
    ...state,
    timer: {
      ...t,
      examId: linked.examId,
      taskId: linked.taskId,
      contentIds: linked.contentIds,
      subjectId: byId(state.subjects, linked.subjectId)?.id ?? null,
      sessionId: byId(state.sessions, t.sessionId)?.id ?? null,
    },
  };
}

/** Al borrar un examen o tarea se van sus sesiones pendientes, pero nunca el tiempo ya estudiado. */
function detachSessions(state, field, id) {
  const label = field === 'examId' ? byId(state.exams, id)?.title : byId(state.tasks, id)?.title;
  return state.sessions.flatMap((s) => {
    if (s[field] !== id) return [s];
    if (!s.done && !s.logs.length) return [];
    const topics = contentOptions(state, s).filter((c) => s.contentIds.includes(c.id)).map((c) => c.text).join(', ');
    return [{ ...s, [field]: null, contentIds: [], done: true, doneAt: s.doneAt || s.logs.at(-1)?.date || s.date, note: s.note || topics || label || '' }];
  });
}

function setExamGrade(state, exam, value) {
  const current = state.grades.find((g) => g.examId === exam.id);
  if (value === null) return current ? without(state.grades, current.id) : state.grades;
  if (current) return patch(state.grades, current.id, (g) => ({ ...g, value, subjectId: exam.subjectId }));
  return [...state.grades, {
    id: newId(), subjectId: exam.subjectId, examId: exam.id, title: exam.title, date: exam.date, value, description: '', weight: 1,
  }];
}

const pausedTimer = (t, now) =>
  t.status === 'running'
    ? { ...t, status: 'paused', accumulatedMs: t.accumulatedMs + Math.max(0, now - t.startedAt), startedAt: null }
    : t;

export const timerElapsed = (t, now) =>
  t.accumulatedMs + (t.status === 'running' ? Math.max(0, now - t.startedAt) : 0);

const taskStatus = (task, status, today) => ({
  ...task, status, completedAt: status === 'completada' ? task.completedAt || today : null,
});

export function reducer(state, action) {
  switch (action.type) {
    case 'replace':
      return action.state;

    /* Asignaturas y temario actual */
    case 'subject/save':
      return { ...state, subjects: upsert(state.subjects, action.subject) };
    case 'subject/delete': {
      const keep = (x) => x.subjectId !== action.id;
      return cleanTimer({
        ...state,
        subjects: without(state.subjects, action.id),
        exams: state.exams.filter(keep),
        tasks: state.tasks.filter(keep),
        sessions: state.sessions.filter(keep),
        grades: state.grades.filter(keep),
      });
    }
    case 'topic/save':
      return {
        ...state,
        subjects: patch(state.subjects, action.subjectId, (s) => ({ ...s, topics: upsert(s.topics, action.topic) })),
      };
    case 'topic/delete':
      return cleanTimer(relinkSessions({
        ...state,
        subjects: patch(state.subjects, action.subjectId, (s) => ({ ...s, topics: without(s.topics, action.id) })),
      }));

    /* Exámenes */
    case 'exam/save': {
      let next = { ...state, exams: upsert(state.exams, action.exam) };
      next.grades = action.grade === undefined ? state.grades : setExamGrade(state, action.exam, action.grade);
      next.grades = placeGrades(next.grades.map((g) => {
        if (g.examId !== action.exam.id) return g;
        const before = byId(state.grades, g.id);
        const moved = before && before.subjectId !== action.exam.subjectId;
        return { ...g, subjectId: action.exam.subjectId, title: action.exam.title, number: moved ? null : g.number };
      }));
      return cleanTimer(relinkSessions(next));
    }
    case 'exam/delete':
      return cleanTimer({
        ...state,
        sessions: detachSessions(state, 'examId', action.id),
        exams: without(state.exams, action.id),
        grades: placeGrades(state.grades.filter((g) => g.examId !== action.id)),
      });
    case 'content/save':
      return {
        ...state,
        exams: patch(state.exams, action.examId, (e) => ({ ...e, contents: upsert(e.contents, action.content) })),
      };
    case 'content/delete':
      return cleanTimer(relinkSessions({
        ...state,
        exams: patch(state.exams, action.examId, (e) => ({ ...e, contents: without(e.contents, action.id) })),
      }));
    case 'plan/apply': {
      // action.plan = { 'AAAA-MM-DD': minutos }. Solo toca sesiones pendientes de este examen.
      const exam = byId(state.exams, action.examId);
      if (!exam) return state;
      let sessions = state.sessions;
      for (const day of action.days) {
        const target = action.plan[day] || 0;
        const current = sessions.filter((s) => isPlannable(s, exam.id, [day]));
        let diff = target - current.reduce((t, s) => t + s.plannedMin, 0);
        if (!diff) continue;
        if (!current.length) {
          sessions = [...sessions, {
            id: newId(), date: day, subjectId: exam.subjectId, examId: exam.id, taskId: null, contentIds: [],
            plannedMin: target, note: '', done: false, doneAt: null, logs: [],
          }];
          continue;
        }
        // Si hay varias sesiones ese día, se ajusta desde la última.
        for (const s of [...current].reverse()) {
          if (!diff) break;
          const value = Math.max(0, s.plannedMin + diff);
          diff -= value - s.plannedMin;
          sessions = value ? patch(sessions, s.id, (x) => ({ ...x, plannedMin: value })) : without(sessions, s.id);
        }
      }
      return cleanTimer({ ...state, sessions });
    }

    /* Sesiones de estudio */
    case 'session/save':
      return { ...state, sessions: upsert(state.sessions, linkSession(state, action.session)) };
    case 'session/delete':
      return cleanTimer({ ...state, sessions: without(state.sessions, action.id) });
    case 'session/toggle':
      return {
        ...state,
        sessions: patch(state.sessions, action.id, (s) => ({ ...s, done: !s.done, doneAt: s.done ? null : action.today })),
      };
    case 'session/move':
      return {
        ...state,
        sessions: state.sessions.map((s) => (action.ids.includes(s.id) ? { ...s, date: action.date } : s)),
      };

    /* Tareas */
    case 'task/save':
      return cleanTimer(relinkSessions({ ...state, tasks: upsert(state.tasks, action.task) }));
    case 'task/delete':
      return cleanTimer({ ...state, sessions: detachSessions(state, 'taskId', action.id), tasks: without(state.tasks, action.id) });
    case 'task/status':
      return { ...state, tasks: patch(state.tasks, action.id, (t) => taskStatus(t, action.status, action.today)) };
    case 'task/toggle':
      return {
        ...state,
        tasks: patch(state.tasks, action.id, (t) => {
          if (t.status !== 'completada') return taskStatus(t, 'completada', action.today);
          return taskStatus(t, t.subtasks.some((s) => s.done) ? 'proceso' : 'pendiente', action.today);
        }),
      };
    case 'subtask/toggle':
      return {
        ...state,
        tasks: patch(state.tasks, action.taskId, (t) => {
          const subtasks = patch(t.subtasks, action.id, (s) => ({ ...s, done: !s.done }));
          const done = subtasks.filter((s) => s.done).length;
          const status = done === subtasks.length ? 'completada' : done || t.status !== 'pendiente' ? 'proceso' : 'pendiente';
          return taskStatus({ ...t, subtasks }, status, action.today);
        }),
      };

    /* Notas */
    case 'grade/save': {
      const exam = byId(state.exams, action.grade.examId);
      const grade = exam ? { ...action.grade, subjectId: exam.subjectId, title: exam.title } : { ...action.grade, examId: null };
      // Nunca dos notas para el mismo examen.
      const grades = exam ? state.grades.filter((g) => g.examId !== exam.id || g.id === grade.id) : state.grades;
      // Si cambia de asignatura o de evaluación, pasa a ser la última de su nuevo grupo.
      const before = byId(state.grades, grade.id);
      const stays = before && before.subjectId === grade.subjectId && before.term === grade.term;
      return { ...state, grades: placeGrades(upsert(grades, { ...grade, number: stays ? before.number : null })) };
    }
    case 'grade/delete':
      return { ...state, grades: placeGrades(without(state.grades, action.id)) };

    /* Cronómetro: solo marcas de tiempo, ningún contador */
    case 'timer/setup':
      return cleanTimer({ ...state, timer: { ...state.timer, ...action.patch } });
    case 'timer/start':
      if (state.timer.status === 'running') return state;
      return {
        ...state,
        timer: { ...state.timer, status: 'running', startedAt: action.now, firstStart: state.timer.firstStart || action.now },
      };
    case 'timer/pause':
      return { ...state, timer: pausedTimer(state.timer, action.now) };
    case 'timer/reset':
      return { ...state, timer: { ...state.timer, status: 'idle', startedAt: null, accumulatedMs: 0, firstStart: null } };
    case 'timer/save': {
      const t = state.timer;
      if (t.status === 'idle') return state; // evita guardar dos veces la misma sesión
      const { minutes, date, done, note, subjectId, statuses = {} } = action;
      const log = { date, min: minutes };
      const planned = byId(state.sessions, t.sessionId);
      const sessions = planned
        ? patch(state.sessions, planned.id, (s) => ({
          ...s, logs: [...s.logs, log], done, doneAt: done ? date : null, note: note || s.note,
        }))
        : [...state.sessions, linkSession(state, {
          id: newId(), date, subjectId, examId: t.examId, taskId: t.taskId, contentIds: t.contentIds,
          plannedMin: 0, note, done: true, doneAt: date, logs: [log],
        })];
      const examId = planned ? planned.examId : t.examId;
      return {
        ...state,
        sessions,
        exams: patch(state.exams, examId, (e) => ({
          ...e, contents: e.contents.map((c) => (statuses[c.id] ? { ...c, status: statuses[c.id] } : c)),
        })),
        timer: { ...emptyTimer(), targetMin: t.targetMin },
      };
    }

    default:
      throw new Error(`Acción desconocida: ${action.type}`);
  }
}
