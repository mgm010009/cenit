import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { reducer } from './reducer.js';
import { loadState, parse, saveState, STORAGE_KEY } from './storage.js';
import { useTodayClock } from '../lib/hooks.js';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [saveFailed, setSaveFailed] = useState(false);
  const fromOtherTab = useRef(null);
  const today = useTodayClock();

  useEffect(() => {
    if (fromOtherTab.current === state) return; // ya está guardado: lo escribió la otra pestaña
    setSaveFailed(!saveState(state));
  }, [state]);

  // Si la app está abierta en dos pestañas, ambas enseñan lo mismo y ninguna pisa a la otra.
  useEffect(() => {
    const sync = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const next = parse(e.newValue);
        fromOtherTab.current = next;
        dispatch({ type: 'replace', state: next });
      } catch { /* se conserva lo que hay en pantalla */ }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const value = useMemo(() => ({ state, dispatch, today, saveFailed }), [state, today, saveFailed]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
