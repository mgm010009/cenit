import { useState } from 'react';
import { useStore } from '../../data/StoreContext.jsx';
import { CONTENT_STATUS } from '../../data/constants.js';
import { timerElapsed } from '../../data/reducer.js';
import { byId, realMin } from '../../data/selectors.js';
import { toISO } from '../../lib/dates.js';
import { fmtClock, fmtMin } from '../../lib/format.js';
import { Button } from '../../ui/Button.jsx';
import { Segmented, Switch, TextArea } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { DurationField } from '../../ui/Wheel.jsx';

/** Se abre con el cronómetro en pausa. Cerrar el panel vuelve a donde estaba. */
export function FinishSheet({ wasRunning }) {
  const { state, dispatch, today } = useStore();
  const { confirm, notify } = useUI();
  const { close } = useSheet();
  // Foto del cronómetro al finalizar: tras guardar se vacía, pero el panel aún se está cerrando.
  const [timer] = useState(state.timer);
  const elapsed = timerElapsed(timer, Date.now());
  const [minutes, setMinutes] = useState(Math.max(1, Math.round(elapsed / 60000)));
  const planned = byId(state.sessions, timer.sessionId);
  const already = planned ? realMin({ ...planned, done: false }) : 0;
  const [done, setDone] = useState(() => !planned || already + minutes >= planned.plannedMin * 0.8);
  const [note, setNote] = useState(timer.topic);
  const [subjectId, setSubjectId] = useState(timer.subjectId);
  const [statuses, setStatuses] = useState({});
  const [errors, setErrors] = useState({});
  const exam = byId(state.exams, timer.examId);
  const contents = exam?.contents.filter((c) => timer.contentIds.includes(c.id)) || [];

  const resume = () => { if (wasRunning) dispatch({ type: 'timer/start', now: Date.now() }); };
  const save = () => {
    const found = { subjectId: !subjectId && 'Elige la asignatura para guardar el tiempo', minutes: !minutes && 'Indica cuánto has estudiado' };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    // El estudio cuenta el día en que empezó, aunque termine pasada la medianoche.
    const date = timer.firstStart ? toISO(new Date(timer.firstStart)) : today;
    dispatch({ type: 'timer/save', minutes, date, done, note: note.trim(), subjectId, statuses });
    notify(`${fmtMin(minutes)} de estudio guardados`);
    close();
  };
  const discard = async () => {
    if (!(await confirm({ title: '¿Descartar este tiempo?', text: `No se guardarán los ${fmtClock(elapsed).text} del cronómetro.`, ok: 'Descartar' }))) return;
    dispatch({ type: 'timer/reset' });
    close();
  };

  return (
    <Sheet tone="focus" title="Guardar lo estudiado" eyebrow={`El cronómetro marca ${fmtClock(elapsed).text}`} onSubmit={save} onDismiss={resume}
      footer={<><Button variant="danger-quiet" onClick={discard}>Descartar</Button><Button type="submit" block>Guardar</Button></>}>
      <DurationField open label="Tiempo real" step={1} value={minutes} onChange={setMinutes} error={errors.minutes} hint="Ajústalo si te dejaste el cronómetro puesto." />
      {!timer.subjectId && <SubjectField value={subjectId} onChange={setSubjectId} error={errors.subjectId} />}
      {planned && (
        <Switch checked={done} onChange={setDone} label="Dar la sesión por completada"
          hint={`Prevista de ${fmtMin(planned.plannedMin)}${already ? `, ya llevabas ${fmtMin(already)}` : ''}`} />
      )}
      {contents.map((c) => (
        <div className="field" key={c.id}>
          <span className="field-label">{c.text}</span>
          <Segmented size="small" label={`Estado de ${c.text}`} options={CONTENT_STATUS} value={statuses[c.id] || c.status} onChange={(v) => setStatuses((s) => ({ ...s, [c.id]: v }))} />
        </div>
      ))}
      <TextArea label="Descripción" optional value={note} onChange={setNote} placeholder="Qué has hecho, dudas pendientes…" />
    </Sheet>
  );
}
