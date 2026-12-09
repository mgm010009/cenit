const clamp = (v) => Math.min(1, Math.max(0, v || 0));

export function Ring({ value, size = 52, stroke = 5, color = 'var(--blue)', children, label }) {
  const r = (size - stroke) / 2;
  const v = clamp(value);
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        <circle className="ring-value" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} stroke={color}
          pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - v} style={{ opacity: v ? 1 : 0 }} />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}

export function Bar({ value, color = 'var(--blue)', thin }) {
  return (
    <div className={`bar ${thin ? 'bar-thin' : ''}`} aria-hidden="true">
      <span style={{ transform: `scaleX(${clamp(value)})`, background: color }} />
    </div>
  );
}

/** Previsto (contorno azul) frente a hecho (relleno verde), sobre la misma escala. */
export function PlannedRealBar({ planned, real, max }) {
  const top = max || Math.max(planned, real, 1);
  return (
    <div className="pr-bar" aria-hidden="true">
      <span className="pr-planned" style={{ width: `${(planned / top) * 100}%` }} />
      <span className="pr-real" style={{ width: `${(real / top) * 100}%` }} />
    </div>
  );
}

export function PlannedRealLegend() {
  return (
    <p className="legend">
      <span><i style={{ background: 'var(--planned)' }} />Previsto</span>
      <span><i style={{ background: 'var(--green)' }} />Estudiado de verdad</span>
    </p>
  );
}
