import {
  Atom, BookOpen, Brain, Calculator, ChartNoAxesCombined, Cpu, Dumbbell, Feather, FlaskConical, Globe, Landmark, Languages, Leaf, Music, Palette, Scale, Sigma,
} from 'lucide-react';
import { useStore } from '../data/StoreContext.jsx';
import { byId } from '../data/selectors.js';
import { SelectField } from './Fields.jsx';

export const SUBJECT_ICONS = {
  book: BookOpen, brain: Brain, landmark: Landmark, languages: Languages, dumbbell: Dumbbell, sigma: Sigma, feather: Feather,
  chart: ChartNoAxesCombined, cpu: Cpu, flask: FlaskConical, atom: Atom, leaf: Leaf, globe: Globe, palette: Palette, music: Music, scale: Scale, calculator: Calculator,
};

export function SubjectIcon({ subject, size = 40 }) {
  const Icon = SUBJECT_ICONS[subject?.icon] || BookOpen;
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

export function SubjectField({ value, onChange, error, label = 'Asignatura' }) {
  const { state } = useStore();
  return (
    <SelectField label={label} value={value} onChange={onChange} error={error}>
      <option value="">Elige una asignatura</option>
      {state.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
    </SelectField>
  );
}
