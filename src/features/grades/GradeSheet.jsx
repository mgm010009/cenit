import { useState } from 'react';
import { GraduationCap, Trash2 } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { byId, examGrade } from '../../data/selectors.js';
import { fmtDayMonth, isISODate } from '../../lib/dates.js';
import { fmtGrade, parseGrade } from '../../lib/format.js';
import { newId } from '../../lib/id.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { DayField } from '../../ui/DayField.jsx';
import { ChoiceField, TextArea, TextField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { useActions } from '../useActions.js';

export function GradeSheet({ id, defaults = {} }) {
  const { state, dispatch, today } = useStore();
  const { notify } = useUI();
  const { close } = useSheet();
  const actions = useActions();
  const fromExam = (examId) => {
    const exam = byId(state.exams, examId);
    return exam ? { examId, subjectId: exam.subjectId, title: exam.title, date: exam.date < today ? exam.date : today } : { examId: null, title: '' };
  };
  const [original] = useState(() => (id ? byId(state.grades, id) : null));
  const [form, setForm] = useState(() => original || {
    id: newId(), subjectId: null, examId: null, title: '', date: today, description: '', weight: 1, ...defaults, ...(defaults.examId ? fromExam(defaults.examId) : {}),
  });
  const [value, setValue] = useState(original ? fmtGrade(original.value) : '');
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setErrors({}); };

  // Solo exámenes ya hechos y sin nota: cada examen tiene una.
  const exams = state.exams
    .filter((e) => (!form.subjectId || e.subjectId === form.subjectId) && (e.id === form.examId || (e.date <= today && !examGrade(state, e.id))))
    .sort((a, b) => b.date.localeCompare(a.date));

  const save = () => {
    const parsed = parseGrade(value);
    const found = {
      value: parsed === null && 'Escribe una nota de 0 a 10, por ejemplo 7,5',
      subjectId: !form.subjectId && 'Elige la asignatura',
      title: !form.examId && !form.title.trim() && 'Di de qué es la nota',
      date: !isISODate(form.date) && 'Elige la fecha',
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    dispatch({ type: 'grade/save', grade: { ...form, value: parsed, title: form.title.trim(), description: form.description.trim() } });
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
      <SubjectField value={form.subjectId} error={errors.subjectId} onChange={(subjectId) => set({ subjectId, examId: null })} />
      {exams.length > 0 && (
        <ChoiceField label="¿De qué examen?" value={form.examId} onChange={(examId) => set(fromExam(examId))}
          options={[...exams.map((e) => ({ value: e.id, label: e.title, note: fmtDayMonth(e.date), icon: GraduationCap })), { value: null, label: 'Otra evaluación' }]} />
      )}
      {!form.examId && <TextField label="¿De qué es la nota?" value={form.title} error={errors.title} onChange={(title) => set({ title })} placeholder="Exposición oral" />}
      <DayField past label="Fecha" value={form.date} error={errors.date} onChange={(date) => set({ date })} />
      <TextArea label="Descripción" optional value={form.description} onChange={(description) => set({ description })} placeholder="En qué mejorar, comentarios…" />
    </Sheet>
  );
}
