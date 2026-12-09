import { memo, useMemo, useState } from 'react';
import { fmtClock, fmtMin } from '../../lib/format.js';
import { Wheel } from '../../ui/Wheel.jsx';

const TARGETS = [
  { value: null, label: 'Libre' },
  ...[...Array.from({ length: 12 }, (_, i) => (i + 1) * 5), 75, 90, 105, 120, 150, 180, 240].map((m) => ({ value: m, label: fmtMin(m) })),
];
const isUsual = (value) => TARGETS.some((t) => t.value === value);

/** Un objetivo poco habitual (los 65 min que quedan de una sesión) entra en la lista y se queda: quitarlo movería la rueda. */
function useTargets(value) {
  const [odd, setOdd] = useState(null);
  const extra = isUsual(value) ? odd : value;
  if (extra !== odd) setOdd(extra);
  return useMemo(() => (extra === null ? TARGETS : [...TARGETS, { value: extra, label: fmtMin(extra) }].sort((a, b) => (a.value || 0) - (b.value || 0))), [extra]);
}

/** 60 marcas; se encienden según avanza el arco. */
const Ticks = memo(function Ticks({ lit }) {
  return (
    <svg className="orb-ticks" viewBox="0 0 300 300" aria-hidden="true">
      {Array.from({ length: 60 }, (_, i) => <line key={i} className={`${i % 5 ? '' : 'is-major'} ${i < lit ? 'is-lit' : ''}`} x1="150" x2="150" y1={i % 5 ? 10 : 6} y2="16" transform={`rotate(${i * 6} 150 150)`} />)}
    </svg>
  );
});

/** Cada cifra es una tira del 0 al 9 que se desliza hasta su número. */
const Digit = memo(function Digit({ n }) {
  return <span className="digit"><span style={{ transform: `translateY(${-n * 10}%)` }}>{Array.from({ length: 10 }, (_, i) => <i key={i}>{i}</i>)}</span></span>;
});

/**
 * En reposo, la esfera es una rueda para elegir cuánto tiempo. Al empezar se convierte en el
 * cronómetro: con objetivo, el arco es lo que llevas; sin él, un cometa da una vuelta por minuto.
 */
export function Orb({ elapsed, timer, color, onTarget }) {
  const { status, targetMin, startedAt } = timer;
  const idle = status === 'idle';
  const targets = useTargets(targetMin);
  const target = (targetMin || 0) * 60000;
  const reached = target > 0 && elapsed >= target;
  const turn = target ? Math.min(1, elapsed / target) : (elapsed % 60000) / 60000;
  const progress = idle ? Math.min(1, (targetMin || 0) / 60) : turn;
  const comet = !idle && !target;
  // El cometa lo mueve la animación del navegador: solo necesita saber dónde empieza.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const start = useMemo(() => elapsed % 60000, [startedAt, status]);
  const { h, text } = fmtClock(elapsed);

  let caption = 'Concentración';
  if (status === 'paused') caption = 'En pausa';
  else if (reached) caption = 'Objetivo cumplido';
  else if (target) caption = `Quedan ${fmtMin(Math.ceil((target - elapsed) / 60000))}`;

  return (
    <div className={`orb is-${status} ${reached ? 'is-reached' : ''} ${comet ? 'is-comet' : ''}`} style={{ '--c': color, '--p': progress }}>
      <div className="orb-aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="orb-waves" aria-hidden="true"><i /><i /><i /></div>
      <Ticks lit={Math.round(progress * 60)} />
      <div className="orb-track" aria-hidden="true" />
      <div className="orb-spin" aria-hidden="true" key={comet ? `cometa-${startedAt}` : 'arco'} style={comet ? { animationDelay: `${-start}ms` } : undefined}>
        <div className="orb-arc" />
        <div className="orb-head"><i /></div>
      </div>
      <div className="orb-core">
        {idle
          ? (
            <div className="orb-pick">
              <small>¿Cuánto tiempo?</small>
              <Wheel label="Duración objetivo" options={targets} value={targetMin} onChange={onTarget} />
            </div>
          )
          : (
            <div className="orb-run">
              <p className={`orb-time ${h ? 'has-hours' : ''}`} role="timer" aria-label={fmtMin(elapsed / 60000)}>
                {[...text].map((ch, i) => (ch === ':' ? <span key={text.length - i} className="sep">:</span> : <Digit key={text.length - i} n={Number(ch)} />))}
              </p>
              <p className="orb-caption">{caption}</p>
            </div>
          )}
      </div>
    </div>
  );
}
