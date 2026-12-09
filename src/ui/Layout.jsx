import { ChevronLeft, Plus, SearchX } from 'lucide-react';
import { goBack, navigate } from '../lib/router.js';
import { Button } from './Button.jsx';

export function PageHeader({ title, eyebrow, actions, back }) {
  return (
    <header className={`page-head ${back ? 'has-back' : ''}`}>
      {back && (
        <button type="button" className="icon-btn" onClick={() => goBack(back)} aria-label="Volver"><ChevronLeft size={22} /></button>
      )}
      <div className="page-title">
        {eyebrow && <p>{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Section({ title, action, children, className = '' }) {
  return (
    <section className={`section ${className}`}>
      {(title || action) && <div className="section-head">{title && <h2>{title}</h2>}{action}</div>}
      {children}
    </section>
  );
}

export function EmptyState({ icon: Icon, title, text, action, compact }) {
  return (
    <div className={`empty ${compact ? 'empty-compact' : ''}`}>
      <span className="empty-icon" aria-hidden="true">
        <svg viewBox="0 0 120 66"><path d="M8 60 A52 52 0 0 1 112 60" /><circle cx="60" cy="8" r="4" /></svg>
        <Icon size={compact ? 22 : 26} />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function MissingPage() {
  return (
    <>
      <PageHeader back="inicio" title="No encontrado" />
      <EmptyState icon={SearchX} title="Esto ya no existe" text="Puede que lo hayas eliminado."
        action={<Button onClick={() => navigate('inicio', { replace: true })}>Ir al inicio</Button>} />
    </>
  );
}

export const AddLink = ({ onClick, children = 'Añadir' }) => (
  <button type="button" className="link-btn" onClick={onClick}><Plus size={16} aria-hidden="true" />{children}</button>
);
