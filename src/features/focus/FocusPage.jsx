import { lazy, Suspense, useCallback } from 'react';
import { ChevronRight, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { timerElapsed } from '../../data/reducer.js';
import { byId, sessionTopic } from '../../data/selectors.js';
import { useNow } from '../../lib/hooks.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { PageHeader } from '../../ui/Layout.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { Orb } from './Orb.jsx';

const StatsView = lazy(() => import('../stats/StatsView.jsx'));

const VIEWS = [{ value: 'cronometro', label: 'Cronómetro' }, { value: 'estadisticas', label: 'Estadísticas' }];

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
  const color = subject?.color || 'var(--mint)';
  const setTarget = useCallback((targetMin) => dispatch({ type: 'timer/setup', patch: { targetMin } }), [dispatch]);

  const finish = () => {
    dispatch({ type: 'timer/pause', now: Date.now() });
    open('finish', { wasRunning: running });
  };
  const reset = async () => {
    if (await confirm({ title: '¿Poner el cronómetro a cero?', text: 'Se perderá el tiempo de esta sesión sin guardarlo.', ok: 'Poner a cero' })) dispatch({ type: 'timer/reset' });
  };

  return (
    <div className={`focus is-${timer.status}`} style={{ '--c': color }}>
      <div className="focus-sky" aria-hidden="true" />
      <Orb elapsed={elapsed} timer={timer} color={color} onTarget={setTarget} />

      <button type="button" className={`focus-subject ${subject ? '' : 'is-empty'}`} onClick={() => open('timerSetup')}>
        <SubjectIcon subject={subject || { color }} size={44} />
        <span><strong>{subject?.name || '¿Qué vas a estudiar?'}</strong><small>{timerTopic(state)}</small></span>
        <ChevronRight size={20} aria-hidden="true" />
      </button>

      {idle
        ? <Button icon={Play} block variant="focus" className="btn-big" onClick={() => dispatch({ type: 'timer/start', now: Date.now() })}>Empezar</Button>
        : (
          <div className="focus-controls">
            <IconButton icon={RotateCcw} label="Poner a cero" onClick={reset} />
            {running
              ? <Button variant="focus" icon={Pause} className="btn-big" onClick={() => dispatch({ type: 'timer/pause', now: Date.now() })}>Pausar</Button>
              : <Button variant="focus" icon={Play} className="btn-big" onClick={() => dispatch({ type: 'timer/start', now: Date.now() })}>Seguir</Button>}
            <IconButton icon={Square} label="Finalizar y guardar" onClick={finish} />
          </div>
        )}
    </div>
  );
}
