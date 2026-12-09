import { initialState, normalize } from './schema.js';

// github.io comparte almacenamiento entre todas las apps del usuario: la clave debe ser propia.
export const STORAGE_KEY = 'cenit:datos';
const DAMAGED_KEY = 'cenit:datos-ilegibles';

export function parse(raw) {
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || !Array.isArray(data.subjects)) throw new Error('Formato desconocido');
  return normalize(data);
}

export function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parse(raw);
  } catch {
    // Si los datos no se pueden leer se apartan en vez de sobrescribirlos.
    try { if (raw) localStorage.setItem(DAMAGED_KEY, raw); } catch { /* sin espacio */ }
  }
  return initialState();
}

/** Devuelve false si el navegador no ha podido guardar. */
export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
