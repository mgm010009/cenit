import { useStore } from '../data/StoreContext.jsx';
import { byId, examGrade, realMin, remainingMin } from '../data/selectors.js';
import { useUI } from '../ui/UIContext.jsx';
import { navigate } from '../lib/router.js';
import { fmtMin, plural } from '../lib/format.js';

/** Acciones compartidas por varias pantallas, con sus avisos y confirmaciones. */
export function useActions() {
  const { state, dispatch, today } = useStore();
  const { open, confirm, notify } = useUI();

  const prepareTimer = (patch) => {
    if (state.timer.status !== 'idle') {
      notify('Ya tienes un cronómetro en marcha');
    } else {
      dispatch({
        type: 'timer/setup',
        patch: { subjectId: null, examId: null, taskId: null, sessionId: null, contentIds: [], topic: '', ...patch },
      });
    }
    navigate('concentracion');
  };

  return {
    toggleSession(session) {
      dispatch({ type: 'session/toggle', id: session.id, today });
      if (session.done) return;
      const studied = realMin({ ...session, done: true, doneAt: today });
      notify(`Hecha · ${fmtMin(studied)}`, { label: 'Ajustar tiempo', run: () => open('session', { id: session.id }) });
    },
    toggleTask(task) {
      dispatch({ type: 'task/toggle', id: task.id, today });
      if (task.status !== 'completada') notify('¡Hecho! Tarea completada', { label: 'Deshacer', run: () => dispatch({ type: 'task/status', id: task.id, status: task.status, today }) });
    },
    toggleSubtask: (taskId, id) => dispatch({ type: 'subtask/toggle', taskId, id, today }),

    studySession(session) {
      const left = remainingMin(session);
      prepareTimer({
        sessionId: session.id, subjectId: session.subjectId, examId: session.examId, taskId: session.taskId,
        contentIds: session.contentIds, topic: session.note, targetMin: left || null,
      });
    },
    studyExam: (exam) => prepareTimer({ subjectId: exam.subjectId, examId: exam.id }),
    studyTask: (task) => prepareTimer({ subjectId: task.subjectId, taskId: task.id, targetMin: task.estimatedMin || null }),

    async deleteSession(session) {
      const studied = realMin(session);
      const ok = await confirm({
        title: '¿Eliminar esta sesión?',
        text: studied ? `También se restarán los ${fmtMin(studied)} que habías estudiado.` : 'Desaparecerá de tu plan de estudio.',
      });
      if (ok) dispatch({ type: 'session/delete', id: session.id });
      return ok;
    },
    async deleteExam(exam) {
      const pending = state.sessions.filter((s) => s.examId === exam.id && !s.done && !s.logs.length).length;
      const lost = ['su temario', pending && plural(pending, 'sesión pendiente', 'sesiones pendientes'), examGrade(state, exam.id) && 'su nota'].filter(Boolean);
      const ok = await confirm({
        title: `¿Eliminar «${exam.title}»?`,
        text: `Se borrará también ${lost.join(', ').replace(/, ([^,]*)$/, ' y $1')}. El tiempo que ya has estudiado se conserva.`,
      });
      if (ok) {
        dispatch({ type: 'exam/delete', id: exam.id });
        notify('Examen eliminado');
      }
      return ok;
    },
    async deleteTask(task) {
      const ok = await confirm({ title: `¿Eliminar «${task.title}»?`, text: 'Se borrará con sus pasos y sus sesiones pendientes. El tiempo ya estudiado se conserva.' });
      if (ok) dispatch({ type: 'task/delete', id: task.id });
      return ok;
    },
    async deleteGrade(grade) {
      const ok = await confirm({ title: '¿Eliminar esta nota?', text: 'Las medias se volverán a calcular sin ella.' });
      if (ok) dispatch({ type: 'grade/delete', id: grade.id });
      return ok;
    },
    async deleteSubject(subject) {
      const count = (items) => items.filter((x) => x.subjectId === subject.id).length;
      const parts = [
        [count(state.exams), 'examen', 'exámenes'], [count(state.sessions), 'sesión', 'sesiones'],
        [count(state.tasks), 'tarea', 'tareas'], [count(state.grades), 'nota', 'notas'],
      ].filter(([n]) => n).map((p) => plural(...p));
      const ok = await confirm({
        title: `¿Eliminar ${subject.name}?`,
        text: parts.length ? `Se borrará todo lo suyo: ${parts.join(', ')}. No se puede deshacer.` : 'No tiene nada guardado todavía.',
      });
      if (ok) dispatch({ type: 'subject/delete', id: subject.id });
      return ok;
    },
    openEvent(event) {
      if (event.type === 'examen') navigate(`examen/${event.id}`);
      else if (event.type === 'estudio') open('session', { id: event.id });
      else open('taskDetail', { id: event.id });
    },
    toggleEvent(event) {
      if (event.type === 'estudio') this.toggleSession(byId(state.sessions, event.id));
      else if (event.subtaskId) this.toggleSubtask(event.id, event.subtaskId);
      else this.toggleTask(byId(state.tasks, event.id));
    },
  };
}
