import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useUI } from './UIContext.jsx';

const SheetContext = createContext({ close: () => {} });
/** close() cierra el panel actual con su animación. */
export const useSheet = () => useContext(SheetContext);

const EXIT_MS = 220;

export function SheetHost({ registry }) {
  const { sheets, closeSheet } = useUI();
  return sheets.map(({ key, name, props }) => {
    const Component = registry[name];
    return <SheetFrame key={key} onClosed={() => closeSheet(key)}><Component {...props} /></SheetFrame>;
  });
}

function SheetFrame({ children, onClosed }) {
  const [closing, setClosing] = useState(false);
  const done = useRef(onClosed);
  done.current = onClosed;
  const close = useCallback(() => setClosing(true), []);

  useEffect(() => {
    if (!closing) return undefined;
    const t = setTimeout(() => done.current(), EXIT_MS);
    return () => clearTimeout(t);
  }, [closing]);

  return <SheetContext.Provider value={{ close, closing }}>{children}</SheetContext.Provider>;
}

/**
 * Panel inferior. `tone` le da el color de lo que se añade: examen, tarea, estudio, nota…
 * `dirty` pide confirmación antes de perder lo escrito.
 * `onSubmit` convierte el panel en formulario (la tecla Intro guarda).
 */
export function Sheet({ title, eyebrow, tone = 'study', children, footer, dirty = false, onSubmit, onDismiss }) {
  const { close, closing } = useSheet();
  const { confirm } = useUI();
  const panel = useRef(null);

  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, []);

  const dismiss = async () => {
    if (dirty && !(await confirm({ title: '¿Salir sin guardar?', text: 'Se perderá lo que has cambiado en este panel.', ok: 'Salir', cancel: 'Seguir aquí' }))) return;
    onDismiss?.();
    close();
  };

  const Tag = onSubmit ? 'form' : 'div';
  return (
    <div className={`sheet-layer ${closing ? 'is-closing' : ''}`}>
      <div className="sheet-backdrop" onClick={dismiss} />
      <Tag
        ref={panel}
        className={`sheet tone-${tone}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        noValidate={onSubmit ? true : undefined}
        onSubmit={onSubmit ? (e) => { e.preventDefault(); if (!closing) onSubmit(); } : undefined}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); dismiss(); } }}
      >
        <header className="sheet-head">
          <div>
            {eyebrow && <p className="sheet-eyebrow">{eyebrow}</p>}
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={dismiss} aria-label="Cerrar"><X size={20} /></button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </Tag>
    </div>
  );
}
