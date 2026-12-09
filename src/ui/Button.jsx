export function Button({ variant = 'primary', icon: Icon, block, small, className = '', children, ...props }) {
  const classes = ['btn', `btn-${variant}`, block && 'btn-block', small && 'btn-small', className].filter(Boolean).join(' ');
  return (
    <button type="button" className={classes} {...props}>
      {Icon && <Icon size={small ? 16 : 19} strokeWidth={2.2} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className = '', size = 20, ...props }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...props}>
      <Icon size={size} />
    </button>
  );
}

/** Casilla redonda: el trazo del tic se dibuja al completar. */
export function CheckButton({ checked, onChange, label }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} className="check"
      onClick={(e) => { e.stopPropagation(); onChange(); }}>
      <span className="check-dot">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 12.5l3.8 3.8 7.4-8.3" pathLength="1" /></svg>
      </span>
    </button>
  );
}
