import { useState } from 'react';
import { useStore } from '../../data/StoreContext.jsx';
import { DIFFICULTY, PREP_STATUS } from '../../data/constants.js';
import { byId, examGrade } from '../../data/selectors.js';
import { planDays } from '../../data/planner.js';
import { parseBullets, toBullets } from '../../lib/bullets.js';
import { addDays, isISODate } from '../../lib/dates.js';
import { fmtGrade, parseGrade } from '../../lib/format.js';
import { newId } from '../../lib/id.js';
import { BulletField } from '../../ui/BulletField.jsx';
import { Button } from '../../ui/Button.jsx';
import { DayField } from '../../ui/DayField.jsx';
import { MoreOptions, SegmentedField, TextArea, TextField, TitleField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { DurationField, EXAM_PRESETS } from '../../ui/Wheel.jsx';

export function ExamSheet({ id, defaults = {} }) {
  const { state, dispatch, today } = useStore();
  const { open, notify } = useUI();
  const { close } = useSheet();
  const [original] = useState(() => (id ? byId(state.exams, id) : null));
  const grade = id ? examGrade(state, id) : null;
  const [form, setForm] = useState(() => original || {
    id: newId(), subjectId: null, title: '', date: addDays(today, 7), description: '', contents: [], estimatedMin: 180, difficulty: 2, prep: 'auto', ...defaults,
  });
  const [contents, setContents] = useState(() => toBullets(form.contents));
  const [gradeText, setGradeText] = useState(grade ? fmtGrade(grade.value) : '');
  const [more, setMore] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const touch = () => { setDirty(true); setErrors({}); };
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); touch(); };
  const canGrade = !!grade || form.date <= today;
  const topics = byId(state.subjects, form.subjectId)?.topics.map((t) => t.text) || [];
  const others = Object.fromEntries(state.exams.filter((e) => e.id !== form.id).map((e) => [e.date, 'var(--pink)']));

  const save = () => {
    const value = gradeText.trim() ? parseGrade(gradeText) : null;
    const found = {
      title: !form.title.trim() && 'Ponle un nombre al examen',
      subjectId: !form.subjectId && 'Elige la asignatura',
      date: !isISODate(form.date) && 'Elige la fecha',
      grade: canGrade && gradeText.trim() && value === null && 'Escribe una nota de 0 a 10, por ejemplo 7,5',
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    const exam = {
      ...form, title: form.title.trim(), description: form.description.trim(), contents: parseBullets(contents, form.contents, { status: 'sin' }),
    };
    dispatch({ type: 'exam/save', exam, grade: canGrade ? value : undefined });
    close();
    if (original) return;
    notify('Examen añadido');
    // Segundo paso natural: decidir qué días se estudia.
    if (exam.estimatedMin && value === null && planDays(exam.date, today).length) open('plan', { examId: exam.id, isNew: true });
  };

  return (
    <Sheet tone="exam" title={original ? 'Editar examen' : 'Nuevo examen'} dirty={dirty} onSubmit={save}
      footer={<Button type="submit" block>{original ? 'Guardar cambios' : 'Añadir examen'}</Button>}>
      <TitleField label="Nombre del examen" value={form.title} error={errors.title} onChange={(title) => set({ title })} placeholder="¿De qué es el examen?" />
      <SubjectField value={form.subjectId} error={errors.subjectId} onChange={(subjectId) => set({ subjectId })} />
      <DayField label="Fecha" value={form.date} error={errors.date} onChange={(date) => set({ date })} marks={others} />
      {canGrade && (
        <TextField label="Nota obtenida" optional inputMode="decimal" value={gradeText} error={errors.grade}
          onChange={(v) => { setGradeText(v); touch(); }} placeholder="7,5" />
      )}
      <BulletField label="Qué entra" value={contents} onChange={(v) => { if (v !== '– ' && v !== contents) touch(); setContents(v); }}
        placeholder={['Humanización', 'Proceso de hominización', 'Evolución biológica']} suggestions={topics} suggestionsLabel="Del temario que estáis dando:" />
      <DurationField label="Tiempo para prepararlo" value={form.estimatedMin} onChange={(estimatedMin) => set({ estimatedMin })} presets={EXAM_PRESETS} maxHours={60} />
      <MoreOptions open={more} onToggle={() => setMore(!more)} summary="Dificultad, estado y descripción">
        <SegmentedField label="Dificultad" options={DIFFICULTY} value={form.difficulty} onChange={(difficulty) => set({ difficulty })} />
        <SegmentedField label="Estado de preparación" size="small" options={PREP_STATUS} value={form.prep} onChange={(prep) => set({ prep })}
          hint={form.prep === 'auto' ? 'Se calcula con el temario y el tiempo estudiado.' : 'Lo decides tú: no cambiará solo.'} />
        <TextArea label="Descripción" optional value={form.description} onChange={(description) => set({ description })} placeholder="Tipo de examen, material permitido…" />
      </MoreOptions>
    </Sheet>
  );
}
