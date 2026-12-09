import { useStore } from '../../data/StoreContext.jsx';
import { byId, remainingMin, sessionTopic } from '../../data/selectors.js';
import { fmtMin } from '../../lib/format.js';
import { Button } from '../../ui/Button.jsx';
import { DurationField, TextField } from '../../ui/Fields.jsx';
import { Section } from '../../ui/Layout.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField, SubjectIcon } from '../../ui/Subject.jsx';
import { ContentPicker } from '../sessions/ContentPicker.jsx';
import { LinkField } from '../sessions/LinkField.jsx';

/** Los cambios se aplican al momento, también con el cronómetro en marcha. */
export function TimerSetupSheet() {
  const { state, dispatch, today } = useStore();
  const { close } = useSheet();
  const { timer } = state;
  const set = (patch) => dispatch({ type: 'timer/setup', patch });
  const todays = state.sessions.filter((s) => s.date === today && !s.done);

  const choose = (s) => {
    set({ sessionId: s.id, subjectId: s.subjectId, examId: s.examId, taskId: s.taskId, contentIds: s.contentIds, topic: s.note, ...(timer.status === 'idle' ? { targetMin: remainingMin(s) || null } : {}) });
    close();
  };

  return (
    <Sheet title="¿Qué vas a estudiar?" footer={<Button block onClick={close}>Listo</Button>}>
      {todays.length > 0 && (
        <Section title="De tu plan de hoy">
          <div className="pick-list">
            {todays.map((s) => (
              <button key={s.id} type="button" aria-pressed={timer.sessionId === s.id} onClick={() => choose(s)}>
                <SubjectIcon subject={byId(state.subjects, s.subjectId)} size={36} />
                <span><strong>{byId(state.subjects, s.subjectId)?.name}</strong><small>{sessionTopic(state, s)}</small></span>
                <b>{fmtMin(s.plannedMin)}</b>
              </button>
            ))}
          </div>
        </Section>
      )}
      {/* Cambiar de asignatura o de examen deja de ser la sesión prevista que se eligió. */}
      <SubjectField value={timer.subjectId} onChange={(subjectId) => set({ subjectId, examId: null, taskId: null, sessionId: null, contentIds: [] })} />
      <LinkField {...timer} onChange={(patch) => set({ ...patch, sessionId: null })} />
      <ContentPicker subjectId={timer.subjectId} examId={timer.examId} value={timer.contentIds} onChange={(contentIds) => set({ contentIds })} />
      <TextField label="Nota rápida" optional value={timer.topic} onChange={(topic) => set({ topic })} placeholder="Ejercicios de repaso" />
      <DurationField label="Duración objetivo" optional step={5} max={600} value={timer.targetMin || 0} onChange={(v) => set({ targetMin: v || null })} hint="A cero, el cronómetro corre sin límite." />
    </Sheet>
  );
}
