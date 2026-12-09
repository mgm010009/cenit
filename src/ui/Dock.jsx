import { useEffect, useRef } from 'react';
import { ClipboardList, GraduationCap, NotebookPen, Star } from 'lucide-react';
import { navigate } from '../lib/router.js';
import { useUI } from './UIContext.jsx';

// Iconos propios en dos tonos: la forma rellena se enciende al estar en la sección.
const ICONS = {
  inicio: <><path className="tone" d="M4 11.1 10.7 5a2 2 0 0 1 2.6 0L20 11.1V18a2.6 2.6 0 0 1-2.6 2.6H6.6A2.6 2.6 0 0 1 4 18z" /><path d="M9.4 20.4v-3.6a2.6 2.6 0 0 1 5.2 0v3.6" /></>,
  asignaturas: <><path className="tone" d="M12 6.9C9.9 5.2 7 4.6 3.7 4.9v12.9c3.3-.3 6.2.4 8.3 2.1 2.1-1.7 5-2.4 8.3-2.1V4.9C17 4.6 14.1 5.2 12 6.9z" /><path d="M12 7v12.6" /></>,
  calendario: <><rect className="tone" x="3.8" y="5.2" width="16.4" height="15.4" rx="4.2" /><path d="M8.2 3.1v4M15.8 3.1v4M4 10.6h16" /><circle className="dot" cx="15.6" cy="15.6" r="1.5" /></>,
  concentracion: <><circle className="tone" cx="12" cy="13.4" r="7.6" /><path d="M9.6 2.9h4.8M12 13.4V9.2M18.4 6.5l1 -1" /></>,
};

const TABS = [
  { path: 'inicio', label: 'Inicio', color: '#ffb545', sections: ['inicio'] },
  { path: 'asignaturas', label: 'Asignaturas', color: '#a67bff', sections: ['asignaturas', 'asignatura', 'examen'] },
  { path: 'calendario', label: 'Calendario', color: '#ff6b9d', sections: ['calendario'] },
  { path: 'concentracion', label: 'Concentración', color: '#36dca0', sections: ['concentracion'] },
];

// Posición de cada opción respecto al +: un arco, como el resto de la app.
const ADD = [
  { sheet: 'exam', label: 'Examen', tone: 'exam', icon: GraduationCap, x: -124, y: -94, defaults: (d) => ({ date: d.date }) },
  { sheet: 'task', label: 'Tarea', tone: 'task', icon: ClipboardList, x: -46, y: -160, defaults: (d) => ({ dueDate: d.date }) },
  { sheet: 'session', label: 'Estudio', tone: 'study', icon: NotebookPen, x: 46, y: -160, defaults: (d) => ({ date: d.date, examId: d.examId }) },
  { sheet: 'grade', label: 'Nota', tone: 'grade', icon: Star, x: 124, y: -94, defaults: () => ({}) },
];
const defined = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));

export function Dock({ section }) {
  const { open, adding, setAdding, addDefaults } = useUI();
  const first = useRef(null);
  const plus = useRef(null);
  const index = Math.max(0, TABS.findIndex((t) => t.sections.includes(section)));

  useEffect(() => { if (adding) first.current?.focus({ preventScroll: true }); }, [adding]);

  const choose = (item) => {
    const known = addDefaults.current;
    setAdding(false);
    open(item.sheet, { defaults: defined({ subjectId: known.subjectId, ...item.defaults(known) }) });
  };

  return (
    <div className={`dock-layer ${adding ? 'is-adding' : ''}`} onKeyDown={(e) => { if (e.key === 'Escape' && adding) { setAdding(false); plus.current?.focus(); } }}>
      <div className="dock-veil" onClick={() => setAdding(false)} />
      <nav className="dock" aria-label="Secciones" style={{ '--i': index, '--skip': index > 1 ? 1 : 0, '--t': TABS[index].color }}>
        <div className="dock-shape" aria-hidden="true">
          <span />
          <svg viewBox="0 0 132 84"><defs><linearGradient id="loma" x1="0" x2="0" y1="0" y2="84" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#4a4590" /><stop offset="0.27" stopColor="#36346b" /><stop offset="1" stopColor="#25234c" /></linearGradient></defs><path className="fill" d="M0 22C24 22 28 1 66 1S108 22 132 22V84H0z" /><path className="edge" d="M0 22.5C24 22.5 28 1 66 1S108 22.5 132 22.5" /><path className="edge edge-low" d="M0 83.5H132" /></svg>
          <span />
        </div>
        <span className="dock-light" aria-hidden="true" />
        {TABS.map((t, i) => (
          <button key={t.path} type="button" className={`dock-tab dock-tab-${i}`} style={{ '--t': t.color }} aria-label={t.label} aria-current={i === index ? 'page' : undefined}
            tabIndex={adding ? -1 : undefined} onClick={() => navigate(t.path)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[t.path]}</svg>
          </button>
        ))}
        <div className="dock-add">
          <svg className="add-arc" viewBox="0 0 300 160" aria-hidden="true"><path d="M8 150A150 150 0 0 1 292 150" /></svg>
          <div role="group" aria-label="Añadir" aria-hidden={!adding}>
            {ADD.map((item, i) => (
              <button key={item.sheet} ref={i === 0 ? first : undefined} type="button" className={`add-item tone-${item.tone}`} tabIndex={adding ? 0 : -1}
                style={{ '--x': `${item.x}px`, '--y': `${item.y}px`, '--d': `${i * 32}ms` }} onClick={() => choose(item)}>
                <i><item.icon size={26} aria-hidden="true" /></i><span>{item.label}</span>
              </button>
            ))}
          </div>
          <button ref={plus} type="button" className="plus" aria-label={adding ? 'Cerrar el menú de añadir' : 'Añadir'} aria-expanded={adding} onClick={() => setAdding(!adding)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </button>
        </div>
      </nav>
    </div>
  );
}
