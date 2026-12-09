import { useState } from 'react';
import { Minus, Plus, WandSparkles } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { byId, examStats } from '../../data/selectors.js';
import { autoDistribute, currentPlan, otherLoad, planDays } from '../../data/planner.js';
import { dayNumber, fmtMonthShort, fmtWeekdayShort } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { Button } from '../../ui/Button.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { useUI } from '../../ui/UIContext.jsx';

const STEP = 30;
const VISIBLE_DAYS = 14;
const total = (plan) => Object.values(plan).reduce((a, b) => a + b, 0);

/** Reparte las horas de un examen día a día. Nada se guarda hasta confirmar. */
export function PlanSheet({ examId }) {
  const { state, dispatch, today } = useStore();
  const { close } = useSheet();
  const { notify } = useUI();
  const exam = byId(state.exams, examId);
  const days = planDays(exam.date, today);
  const initial = currentPlan(state.sessions, examId, days);
  const load = otherLoad(state.sessions, examId, days);
  const [plan, setPlan] = useState(initial);
  const [blocked, setBlocked] = useState([]);
  const [showAll, setShowAll] = useState(false);

  const stats = examStats(state, exam);
  // Lo necesario menos lo estudiado y menos lo que está en sesiones que este panel no toca.
  const goal = Math.max(0, exam.estimatedMin - stats.real - (stats.scheduled - total(initial)));
  const assigned = total(plan);
  const left = goal - assigned;
  const visible = showAll ? days : days.slice(-VISIBLE_DAYS);
  const available = days.filter((d) => !blocked.includes(d));
  const dirty = days.some((d) => (plan[d] || 0) !== (initial[d] || 0));

  const change = (day, delta) => setPlan((p) => ({ ...p, [day]: Math.max(0, (p[day] || 0) + delta) }));
  const toggleDay = (day) => {
    const off = !blocked.includes(day);
    setBlocked((b) => (off ? [...b, day] : b.filter((d) => d !== day)));
    if (off) setPlan((p) => ({ ...p, [day]: 0 }));
  };
  const save = () => {
    dispatch({ type: 'plan/apply', examId, days, plan });
    notify('Plan de estudio guardado');
    close();
  };
  const note = (day) => {
    if (blocked.includes(day)) return 'Día libre';
    if (load[day]) return `Ya tienes ${fmtMin(load[day])}`;
    return day === today ? 'Hoy' : fmtMonthShort(day);
  };

  return (
    <Sheet title="Repartir las horas" eyebrow={exam.title} dirty={dirty} onSubmit={save}
      footer={<Button type="submit" block disabled={!dirty}>Guardar el plan</Button>}>
      <div className="plan-summary">
        <div><span>Por repartir</span><strong>{fmtMin(goal)}</strong></div>
        <div><span>Repartido</span><strong>{fmtMin(assigned)}</strong></div>
        <div className={left > 0 ? 'text-warn' : 'text-ok'}>
          <span>{left < 0 ? 'De más' : 'Faltan'}</span><strong>{fmtMin(Math.abs(left))}</strong>
        </div>
      </div>
      <Button variant="secondary" icon={WandSparkles} block disabled={!goal || !available.length} onClick={() => setPlan(autoDistribute(goal, available, load))}>
        Repartir automáticamente
      </Button>
      <p className="field-hint">Es solo una propuesta: cambia lo que quieras. Toca un día para dejarlo libre.</p>

      {visible.length < days.length && (
        <button type="button" className="link-btn" onClick={() => setShowAll(true)}>Ver también los {days.length - visible.length} días anteriores</button>
      )}
      <ul className="plan-days">
        {visible.map((day) => {
          const off = blocked.includes(day);
          const min = plan[day] || 0;
          return (
            <li key={day} className={`${off ? 'is-off' : ''} ${min ? 'is-on' : ''}`}>
              <button type="button" className="plan-day" aria-pressed={off} aria-label={`Dejar libre el ${fmtWeekdayShort(day)} ${dayNumber(day)}`} onClick={() => toggleDay(day)}>
                <b>{dayNumber(day)}</b>
                <span>{fmtWeekdayShort(day)}<small>{note(day)}</small></span>
              </button>
              {!off && (
                <div className="stepper">
                  <button type="button" className="icon-btn" disabled={!min} onClick={() => change(day, -STEP)} aria-label={`Quitar ${STEP} minutos el día ${dayNumber(day)}`}><Minus size={17} /></button>
                  <output>{min ? fmtMin(min) : '–'}</output>
                  <button type="button" className="icon-btn" onClick={() => change(day, STEP)} aria-label={`Añadir ${STEP} minutos el día ${dayNumber(day)}`}><Plus size={17} /></button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
