import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRoute } from '../lib/router.js';

const UIContext = createContext(null);
export const useUI = () => useContext(UIContext);

/** Paneles abiertos, confirmaciones y avisos breves de toda la app. */
export function UIProvider({ children }) {
  const [sheets, setSheets] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const counter = useRef(0);
  const { section, rest } = useRoute();

  const open = useCallback((name, props = {}) => {
    counter.current += 1;
    const key = counter.current;
    setSheets((s) => [...s, { key, name, props }]);
  }, []);
  const closeSheet = useCallback((key) => setSheets((s) => s.filter((x) => x.key !== key)), []);

  const confirm = useCallback((options) => new Promise((resolve) => {
    setDialog({ ...options, resolve: (ok) => { setDialog(null); resolve(ok); } });
  }), []);

  const notify = useCallback((text, action) => {
    counter.current += 1;
    setToast({ key: counter.current, text, action });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), toast.action ? 5000 : 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Al ir a otra pantalla (también con el gesto "atrás") no quedan paneles abiertos encima.
  const page = `${section}/${rest[0] || ''}`;
  useEffect(() => { setSheets([]); }, [page]);

  useEffect(() => {
    document.documentElement.classList.toggle('locked', sheets.length > 0 || !!dialog);
  }, [sheets.length, dialog]);

  const value = useMemo(
    () => ({ sheets, open, closeSheet, dialog, confirm, toast, notify, dismissToast: () => setToast(null) }),
    [sheets, open, closeSheet, dialog, confirm, toast, notify],
  );
  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}
