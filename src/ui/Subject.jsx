import { useState } from 'react';
import {
  Atom, BookOpen, Brain, Calculator, ChartNoAxesCombined, Cpu, Dumbbell, Feather, FlaskConical, Globe, Landmark, Languages, Leaf, Music, Palette, Scale, Sigma,
} from 'lucide-react';
import { useStore } from '../data/StoreContext.jsx';
import { byId } from '../data/selectors.js';

export const SUBJECT_ICONS = {
  book: BookOpen, brain: Brain, landmark: Landmark, languages: Languages, dumbbell: Dumbbell, sigma: Sigma, feather: Feather,
  chart: ChartNoAxesCombined, cpu: Cpu, flask: FlaskConical, atom: Atom, leaf: Leaf, globe: Globe, palette: Palette, music: Music, scale: Scale, calculator: Calculator,
};

export const subjectIcon = (subject) => SUBJECT_ICONS[subject?.icon] || BookOpen;

export function SubjectIcon({ subject, size = 40 }) {
  const Icon = subjectIcon(subject);
  return (
    <span className="subject-icon" style={{ '--c': subject?.color, width: size, height: size }} aria-hidden="true">
      <Icon size={Math.round(size * 0.5)} />
    </span>
  );
}

export function SubjectName({ id }) {
  const { state } = useStore();
  const subject = byId(state.subjects, id);
  return <span className="subject-name" style={{ '--c': subject?.color }}>{subject?.name || 'Sin asignatura'}</span>;
}

/** Todas las asignaturas a la vista con su icono. Al elegir se pliega en una línea. */
export function SubjectField({ value, onChange, error, label = 'Asignatura' }) {
  const { state } = useStore();
  const [picking, setPicking] = useState(false);
  const subject = byId(state.subjects, value);

  if (subject && !picking) {
    return (
      <div className="field">
        <span className="field-label">{label}</span>
        <button type="button" className="subject-chosen" style={{ '--c': subject.color }} onClick={() => setPicking(true)}>
          <SubjectIcon subject={subject} size={38} /><strong>{subject.name}</strong><span>Cambiar</span>
        </button>
      </div>
    );
  }
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">{label}</span>
      <div className="subject-picker" role="radiogroup" aria-label={label}>
        {state.subjects.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={s.id === value} style={{ '--c': s.color }}
            onClick={() => { setPicking(false); if (s.id !== value) onChange(s.id); }}>
            <SubjectIcon subject={s} size={42} /><span>{s.name}</span>
          </button>
        ))}
      </div>
      {!state.subjects.length && <p className="field-hint">Crea antes una asignatura en su apartado.</p>}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
