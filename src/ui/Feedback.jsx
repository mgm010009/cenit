import { useEffect, useRef } from 'react';
import { useUI } from './UIContext.jsx';
import { Button } from './Button.jsx';

export function ConfirmDialog() {
  const { dialog } = useUI();
  const cancelRef = useRef(null);
  useEffect(() => { if (dialog) cancelRef.current?.focus(); }, [dialog]);
  if (!dialog) return null;
  const { title, text, ok = 'Eliminar', cancel = 'Cancelar', danger = true, resolve } = dialog;
  return (
    <div className="dialog-layer" onClick={() => resolve(false)} onKeyDown={(e) => e.key === 'Escape' && resolve(false)}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        <div className="dialog-actions">
          <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={() => resolve(false)}>{cancel}</button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={() => resolve(true)}>{ok}</Button>
        </div>
      </div>
    </div>
  );
}

export function Toast() {
  const { toast, dismissToast } = useUI();
  return (
    <div className="toast-layer" role="status">
      {toast && (
        <div className="toast" key={toast.key}>
          <span>{toast.text}</span>
          {toast.action && (
            <button type="button" onClick={() => { dismissToast(); toast.action.run(); }}>{toast.action.label}</button>
          )}
        </div>
      )}
    </div>
  );
}
