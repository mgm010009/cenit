import { useEffect, useRef, useState } from 'react';
import { todayISO } from './dates.js';

/** Vuelve a ejecutar fn al recuperar la pantalla (desbloqueo, cambio de app). */
function onWake(fn) {
  document.addEventListener('visibilitychange', fn);
  window.addEventListener('pageshow', fn);
  window.addEventListener('focus', fn);
  return () => {
    document.removeEventListener('visibilitychange', fn);
    window.removeEventListener('pageshow', fn);
    window.removeEventListener('focus', fn);
  };
}

/** Día actual; cambia solo a medianoche aunque la app se quede abierta. */
export function useTodayClock() {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const check = () => setToday(todayISO());
    const timer = setInterval(check, 30000);
    const off = onWake(check);
    return () => { clearInterval(timer); off(); };
  }, []);
  return today;
}

/** Hora actual para pintar el cronómetro. El tiempo se calcula con marcas reales, esto solo repinta. */
export function useNow(active) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    if (!active) return undefined;
    const timer = setInterval(tick, 250);
    const off = onWake(tick);
    return () => { clearInterval(timer); off(); };
  }, [active]);
  return now;
}

/** Deslizar a los lados para cambiar de semana o de mes. */
export function useSwipe(onSwipe) {
  const start = useRef(null);
  return {
    onTouchStart: (e) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; },
    onTouchEnd: (e) => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) onSwipe(dx < 0 ? 1 : -1);
    },
  };
}
