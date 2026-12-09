import { lazy, Suspense } from 'react';
import { ChevronRight, Pause, Play, RotateCcw, Square, Target } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { timerElapsed } from '../../data/reducer.js';
import { byId, sessionTopic } from '../../data/selectors.js';
import { fmtMin } from '../../lib/format.js';
import { useNow } from '../../lib/hooks.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { PageHeader } from '../../ui/Layout.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { Dial } from './Dial.jsx';

const StatsView = lazy(() => import('../stats/StatsView.jsx'));

const VIEWS = [{ value: 'cronometro', label: 'Cronómetro' }, { value: 'estadisticas', label: 'Estadísticas' }];
const TARGETS = [{ value: null, label: 'Libre' }, { value: 25, label: '25 min' }, { value: 45, label: '45 min' }, { value: 60, label: '1 h' }];

export function FocusPage({ view = 'cronometro' }) {
  const current = view === 'estadisticas' ? view : 'cronometro';
  return (
    <>
      <PageHeader title="Concentración" />
      <Segmented label="Vista" options={VIEWS} value={current} onChange={(v) => navigate(v === 'cronometro' ? 'concentracion' : `concentracion/${v}`, { replace: true })} />
      <div className="tab-panel" key={current}>
        {current === 'cronometro' ? <TimerView /> : <Suspense fallback={<div className="loading" />}><StatsView /></Suspense>}
      </div>
    </>
  );
}

/** Qué se está estudiando, en una línea. */
export function timerTopic(state) {
  const t = state.timer;
  if (!t.subjectId) return 'Asignatura y contenido';
  const topic = sessionTopic(state, { ...t, note: t.topic });
  return topic === 'Estudio libre' ? 'Sin contenido concreto' : topic;
}

function TimerView() {
  const { state, dispatch } = useStore();
  const { open, confirm } = useUI();
  const { timer } = state;
  const idle = timer.status === 'idle';
  const running = timer.status === 'running';
  const now = useNow(running);
  const elapsed = timerElapsed(timer, Math.max(now, timer.startedAt || 0));
  const subject = byId(state.subjects, timer.subjectId);
  const preset = TARGETS.some((t) => t.value === timer.targetMin);

  const finish = () => {
    dispatch({ type: 'timer/pause', now: Date.now() });
    open('finish', { wasRunning: running });
  };
  const reset = async () => {
    if (await confirm({ title: '¿Poner el cronómetro a cero?', text: 'Se perderá el tiempo de esta sesión sin guardarlo.', ok: 'Poner a cero' })) dispatch({ type: 'timer/reset' });
  };

  return (
    <div className={`focus ${running ? 'is-running' : ''}`}>
      <Dial elapsed={elapsed} targetMin={timer.targetMin} status={timer.status} />

      <button type="button" className="focus-subject" style={{ '--c': subject?.color || 'var(--blue)' }} onClick={() => open('timerSetup')}>
        <SubjectIcon subject={subject || { color: 'var(--blue)' }} size={42} />
        <span><strong>{subject?.name || '¿Qué vas a estudiar?'}</strong><small>{timerTopic(state)}</small></span>
        <ChevronRight size={20} aria-hidden="true" />
      </button>

      {idle && (
        <div className="focus-target">
          <span><Target size={16} aria-hidden="true" />Objetivo</span>
          <div className="chips chips-fill" role="radiogroup" aria-label="Duración objetivo">
            {TARGETS.map((t) => (
              <button key={t.label} type="button" role="radio" className="chip" aria-checked={timer.targetMin === t.value} onClick={() => dispatch({ type: 'timer/setup', patch: { targetMin: t.value } })}>{t.label}</button>
            ))}
            <button type="button" role="radio" className="chip" aria-checked={!preset} onClick={() => open('timerSetup')}>{preset ? 'Otro' : fmtMin(timer.targetMin)}</button>
          </div>
        </div>
      )}

      {idle
        ? <Button icon={Play} block className="btn-big" onClick={() => dispatch({ type: 'timer/start', now: Date.now() })}>Empezar</Button>
        : (
          <div className="focus-controls">
            <IconButton icon={RotateCcw} label="Poner a cero" onClick={reset} />
            {running
              ? <Button icon={Pause} className="btn-big" onClick={() => dispatch({ type: 'timer/pause', now: Date.now() })}>Pausar</Button>
              : <Button icon={Play} className="btn-big" onClick={() => dispatch({ type: 'timer/start', now: Date.now() })}>Reanudar</Button>}
            <Button variant="secondary" icon={Square} className="btn-big" onClick={finish}>Finalizar</Button>
          </div>
        )}
    </div>
  );
}
