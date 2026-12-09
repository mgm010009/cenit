import { memo } from 'react';
import { fmtClock, fmtMin } from '../../lib/format.js';

const SIZE = 264;
const C = SIZE / 2;
const R = 108;

const Ticks = memo(function Ticks() {
  return Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2;
    const [r1, r2] = [R + 13, R + (i % 5 ? 17 : 21)];
    return <line key={i} className={i % 5 ? '' : 'is-major'} x1={C + Math.sin(a) * r1} y1={C - Math.cos(a) * r1} x2={C + Math.sin(a) * r2} y2={C - Math.cos(a) * r2} />;
  });
});

/** Con objetivo, el arco es lo que llevas de él. Sin objetivo, da una vuelta por minuto. */
export function Dial({ elapsed, targetMin, status }) {
  const target = (targetMin || 0) * 60000;
  const reached = target > 0 && elapsed >= target;
  const value = target ? Math.min(1, elapsed / target) : (elapsed % 60000) / 60000;
  const angle = value * Math.PI * 2;
  const { h, text } = fmtClock(elapsed);
  // Cuando el minuto da la vuelta, el arco salta a cero sin animación hacia atrás.
  const smooth = target || value > 0.03;

  let caption = targetMin ? `Objetivo ${fmtMin(targetMin)}` : 'Sin límite de tiempo';
  if (status === 'paused') caption = 'En pausa';
  else if (reached) caption = 'Objetivo cumplido';
  else if (status === 'running') caption = target ? `Quedan ${fmtMin(Math.ceil((target - elapsed) / 60000))}` : 'Concentración';

  return (
    <div className={`dial is-${status} ${reached ? 'is-reached' : ''}`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <g className="dial-ticks"><Ticks /></g>
        <circle className="dial-track" cx={C} cy={C} r={R} />
        <circle className="dial-value" cx={C} cy={C} r={R} pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - value}
          transform={`rotate(-90 ${C} ${C})`} style={{ opacity: value > 0.002 ? 1 : 0, transition: smooth ? undefined : 'none' }} />
        {status !== 'idle' && <circle className="dial-star" cx={C + Math.sin(angle) * R} cy={C - Math.cos(angle) * R} r="7" />}
      </svg>
      <div className="dial-text">
        <p className={`dial-time ${h ? 'has-hours' : ''}`} role="timer" aria-label={fmtMin(elapsed / 60000)}>
          {[...text].map((ch, i) => <span key={text.length - i} className={ch === ':' ? 'sep' : ''}>{ch}</span>)}
        </p>
        <p className="dial-caption">{caption}</p>
      </div>
    </div>
  );
}
