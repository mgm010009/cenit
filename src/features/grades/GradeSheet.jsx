import { useState } from 'react';
import { GraduationCap, Trash2 } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { nextNumber, TERMS, termOf } from '../../data/grading.js';
import { byId, examGrade } from '../../data/selectors.js';
import { fmtDayMonth } from '../../lib/dates.js';
import { examName, fmtGrade, parseGrade, termName } from '../../lib/format.js';
import { newId } from '../../lib/id.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { ChoiceField, SegmentedField, TextArea, TextField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { useActions } from '../useActions.js';

const TERM_OPTIONS = TERMS.map((t) => ({ value: t, label: `${t}.ª` }));
const USUAL = 5;

export function GradeSheet({ id, defaults = {} }) {
  const { state, dispatch, today } = useStore();
  const { notify } = useUI();
  const { close } = useSheet();
  const actions = useActions();
  const fromExam = (examId) => {
    const exam = byId(state.exams, examId);
    if (!exam) return { examId: null, title: '' };
    const date = exam.date < today ? exam.date : today;
    return { examId, subjectId: exam.subjectId, title: exam.title, date, term: termOf(date) };
  };
  const [original] = useState(() => (id ? byId(state.grades, id) : null));
  // number = null mientras no se toque: se propone el siguiente de esa asignatura y evaluación.
  const [form, setForm] = useState(() => original || {
    id: newId(), subjectId: null, examId: null, title: '', date: today, term: termOf(today), number: null, description: '', weight: 1,
    ...defaults, ...(defaults.examId ? fromExam(defaults.examId) : {}),
  });
  const [value, setValue] = useState(original ? fmtGrade(original.value) : '');
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setErrors({}); };

  const others = state.grades.filter((g) => g.id !== form.id);
  const number = form.number ?? nextNumber(others, form.subjectId, form.term);
  const repeated = others.some((g) => g.subjectId === form.subjectId && g.term === form.term && g.number === number);
  const numbers = Array.from({ length: Math.max(USUAL, number) }, (_, i) => i + 1);

  // Solo exámenes ya hechos y sin nota: cada examen tiene una.
  const exams = state.exams
    .filter((e) => (!form.subjectId || e.subjectId === form.subjectId) && (e.id === form.examId || (e.date <= today && !examGrade(state, e.id))))
    .sort((a, b) => b.date.localeCompare(a.date));

  const save = () => {
    const parsed = parseGrade(value);
    const found = {
      value: parsed === null && 'Escribe una nota de 0 a 10, por ejemplo 7,5',
      subjectId: !form.subjectId && 'Elige la asignatura',
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    dispatch({ type: 'grade/save', grade: { ...form, number, value: parsed, title: form.title.trim(), description: form.description.trim() } });
    close();
    if (!original) notify('Nota añadida', { label: 'Ver notas', run: () => navigate('asignaturas/notas') });
  };

  return (
    <Sheet tone="grade" title={original ? 'Editar nota' : 'Nueva nota'} dirty={dirty} onSubmit={save}
      footer={(
        <>
          {original && <IconButton icon={Trash2} label="Eliminar nota" className="icon-danger" onClick={async () => { if (await actions.deleteGrade(original)) close(); }} />}
          <Button type="submit" block>{original ? 'Guardar cambios' : 'Añadir nota'}</Button>
        </>
      )}>
      <div className={`grade-input ${errors.value ? 'has-error' : ''}`}>
        <input inputMode="decimal" aria-label="Nota de 0 a 10" placeholder="0" value={value} maxLength={5}
          onChange={(e) => { setValue(e.target.value); setDirty(true); setErrors({}); }} />
        <span>sobre 10</span>
        {errors.value && <p className="field-error" role="alert">{errors.value}</p>}
      </div>
      <SubjectField value={form.subjectId} error={errors.subjectId} onChange={(subjectId) => set({ subjectId, number: null, ...(form.examId ? { examId: null, title: '' } : {}) })} />
      <SegmentedField label="Evaluación" options={TERM_OPTIONS} value={form.term} onChange={(term) => set({ term, number: null })} />
      <div className="field">
        <span className="field-label field-label-split">¿Qué examen ha sido?<b>{examName(number)}</b></span>
        <div className="number-picker" role="radiogroup" aria-label="Número de examen">
          {numbers.map((n) => <button key={n} type="button" role="radio" aria-checked={n === number} aria-label={examName(n)} onClick={() => set({ number: n })}>{n}.º</button>)}
          <button type="button" aria-label="Más exámenes" onClick={() => set({ number: numbers.length + 1 })}>+</button>
        </div>
        {repeated && <p className="field-hint text-warn">Ya tienes una nota del {examName(number)} en la {termName(form.term)}.</p>}
      </div>
      {exams.length > 0 && (
        <ChoiceField label="¿Es uno de estos?" optional value={form.examId} onChange={(examId) => set(examId === form.examId ? fromExam(null) : { ...fromExam(examId), number: null })}
          options={exams.map((e) => ({ value: e.id, label: e.title, note: fmtDayMonth(e.date), icon: GraduationCap }))} />
      )}
      {!form.examId && <TextField label="Tema" optional value={form.title} onChange={(title) => set({ title })} placeholder="La Guerra Fría" />}
      <TextArea label="Descripción" optional value={form.description} onChange={(description) => set({ description })} placeholder="En qué mejorar, comentarios…" />
    </Sheet>
  );
}
