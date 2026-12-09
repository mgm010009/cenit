import { useSyncExternalStore } from 'react';

// Rutas con # para que GitHub Pages no necesite configuración y el gesto "atrás" funcione.
const subscribe = (fn) => {
  window.addEventListener('hashchange', fn);
  window.addEventListener('popstate', fn);
  return () => {
    window.removeEventListener('hashchange', fn);
    window.removeEventListener('popstate', fn);
  };
};
const read = () => window.location.hash.replace(/^#\/?/, '');

export function useRoute() {
  const path = useSyncExternalStore(subscribe, read);
  const [section = '', ...rest] = path.split('/');
  return { path, section: section || 'inicio', rest };
}

const depth = () => window.history.state?.depth || 0;

export function navigate(path, { replace = false } = {}) {
  if (read() === path) return;
  if (replace) window.history.replaceState({ depth: depth() }, '', `#/${path}`);
  else window.history.pushState({ depth: depth() + 1 }, '', `#/${path}`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Vuelve atrás si se llegó navegando; si se abrió directamente, va a la pantalla superior. */
export function goBack(fallback) {
  if (depth() > 0) window.history.back();
  else navigate(fallback, { replace: true });
}
