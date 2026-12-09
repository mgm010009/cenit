import { useState } from 'react';
import { ChevronDown, Coffee, WandSparkles } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { byId, examStats } from '../../data/selectors.js';
import { autoDistribute, currentPlan, otherLoad, planDays } from '../../data/planner.js';
import { dayNumber, fmtMonthShort, fmtWeekdayShort } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { Button } from '../../ui/Button.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { DurationWheel } from '../../ui/Wheel.jsx';

const VISIBLE_DAYS = 14;
const total = (plan) => Object.values(plan).reduce((a, b) => a + b, 0);

/** Reparte las horas de un examen: se toca un día y se gira la rueda. Nada se guarda hasta confirmar. */
export function PlanSheet({ examId, isNew }) {
  const { state, dispatch, today } = useStore();
  const { close } = useSheet();
  const { notify } = useUI();
  const exam = byId(state.exams, examId);
  const days = planDays(exam.date, today);
  const initial = currentPlan(state.sessions, examId, days);
  const load = otherLoad(state.sessions, examId, days);
  const [plan, setPlan] = useState(initial);
  const [blocked, setBlocked] = useState([]);
  const [active, setActive] = useState(null);
  const [showAll, setShowAll] = useState(false);

  const stats = examStats(state, exam);
  // Lo necesario menos lo estudiado y menos lo que está en sesiones que este panel no toca.
  const goal = Math.max(0, exam.estimatedMin - stats.real - (stats.scheduled - total(initial)));
  const assigned = total(plan);
  const left = goal - assigned;
  const visible = showAll ? days : days.slice(-VISIBLE_DAYS);
  const available = days.filter((d) => !blocked.includes(d));
  const dirty = days.some((d) => (plan[d] || 0) !== (initial[d] || 0));

  const toggleFree = (day) => {
    const off = !blocked.includes(day);
    setBlocked((b) => (off ? [...b, day] : b.filter((d) => d !== day)));
    if (off) setPlan((p) => ({ ...p, [day]: 0 }));
    setActive(off ? null : day);
  };
  const choose = (day) => (blocked.includes(day) ? toggleFree(day) : setActive(active === day ? null : day));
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
    <Sheet tone="study" title={isNew ? '¿Qué días lo estudias?' : 'Repartir las horas'} eyebrow={exam.title} dirty={dirty} onSubmit={save}
      footer={(
        <>
          {isNew && !dirty && <Button variant="secondary" block onClick={close}>Ahora no</Button>}
          <Button type="submit" block disabled={!dirty}>Guardar el plan</Button>
        </>
      )}>
      <div className="plan-summary">
        <p>
          <strong>{fmtMin(assigned)}</strong> de {fmtMin(goal)}
          <span className={left > 0 ? 'text-warn' : 'text-ok'}>{left > 0 ? `Faltan ${fmtMin(left)}` : left < 0 ? `${fmtMin(-left)} de más` : 'Todo repartido'}</span>
        </p>
        <div className="plan-meter" aria-hidden="true"><span style={{ transform: `scaleX(${goal ? Math.min(1, assigned / goal) : 0})` }} /></div>
      </div>
      <Button variant="secondary" icon={WandSparkles} block disabled={!goal || !available.length}
        onClick={() => { setActive(null); setPlan(autoDistribute(goal, available, load)); }}>
        Repartir automáticamente
      </Button>
      <p className="field-hint">O toca un día y gira la rueda. La propuesta automática también se puede cambiar.</p>

      {visible.length < days.length && (
        <button type="button" className="link-btn" onClick={() => setShowAll(true)}>Ver también los {days.length - visible.length} días anteriores</button>
      )}
      <ul className="plan-days">
        {visible.map((day) => {
          const off = blocked.includes(day);
          const min = plan[day] || 0;
          const on = active === day;
          return (
            <li key={day} className={`${off ? 'is-off' : ''} ${min ? 'is-on' : ''} ${on ? 'is-active' : ''}`}>
              <button type="button" className="plan-day" aria-expanded={on} aria-label={`${fmtWeekdayShort(day)} ${dayNumber(day)}: ${off ? 'día libre' : min ? fmtMin(min) : 'sin estudio'}`} onClick={() => choose(day)}>
                <b>{dayNumber(day)}</b>
                <span>{fmtWeekdayShort(day)}<small>{note(day)}</small></span>
                <strong>{off ? <Coffee size={18} aria-hidden="true" /> : min ? fmtMin(min) : '–'}</strong>
                <ChevronDown size={17} aria-hidden="true" />
              </button>
              {on && (
                <div className="plan-wheel">
                  <DurationWheel label={`Estudio del ${fmtWeekdayShort(day)} ${dayNumber(day)}`} value={min} maxHours={10} onChange={(v) => setPlan((p) => ({ ...p, [day]: v }))} />
                  <button type="button" className="link-btn" onClick={() => toggleFree(day)}><Coffee size={16} aria-hidden="true" />Dejar este día libre</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
