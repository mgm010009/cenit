import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { DIFFICULTY, PREP_STATUS } from '../../data/constants.js';
import { byId, examGrade } from '../../data/selectors.js';
import { addDays, isISODate } from '../../lib/dates.js';
import { fmtGrade, parseGrade } from '../../lib/format.js';
import { newId } from '../../lib/id.js';
import { navigate } from '../../lib/router.js';
import { Button } from '../../ui/Button.jsx';
import { DateField, DurationField, EXAM_PRESETS, SegmentedField, TextArea, TextField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { SubjectField } from '../../ui/Subject.jsx';
import { ContentEditor, finishItems } from './ContentEditor.jsx';

const NEW_CONTENT = { status: 'sin' };

export function ExamSheet({ id, defaults = {} }) {
  const { state, dispatch, today } = useStore();
  const { close } = useSheet();
  const original = id ? byId(state.exams, id) : null;
  const grade = id ? examGrade(state, id) : null;
  const [form, setForm] = useState(() => original || {
    id: newId(), subjectId: null, title: '', date: addDays(today, 7), description: '', contents: [], estimatedMin: 180, difficulty: 2, prep: 'auto', ...defaults,
  });
  const [gradeText, setGradeText] = useState(grade ? fmtGrade(grade.value) : '');
  const [draft, setDraft] = useState('');
  const [more, setMore] = useState(!!original);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setErrors({}); };
  const canGrade = !!grade || form.date <= today;
  const topics = byId(state.subjects, form.subjectId)?.topics.map((t) => t.text) || [];

  const save = () => {
    const value = gradeText.trim() ? parseGrade(gradeText) : null;
    const found = {
      subjectId: !form.subjectId && 'Elige la asignatura',
      title: !form.title.trim() && 'Ponle un nombre al examen',
      date: !isISODate(form.date) && 'Elige la fecha',
      grade: canGrade && gradeText.trim() && value === null && 'Escribe una nota de 0 a 10, por ejemplo 7,5',
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    const exam = { ...form, title: form.title.trim(), description: form.description.trim(), contents: finishItems(form.contents, draft, NEW_CONTENT) };
    dispatch({ type: 'exam/save', exam, grade: canGrade ? value : undefined });
    if (original) close();
    else navigate(`examen/${exam.id}`);
  };

  return (
    <Sheet title={original ? 'Editar examen' : 'Nuevo examen'} dirty={dirty} onSubmit={save}
      footer={<Button type="submit" block>{original ? 'Guardar cambios' : 'Crear examen'}</Button>}>
      <SubjectField value={form.subjectId} error={errors.subjectId} onChange={(subjectId) => set({ subjectId })} />
      <TextField label="Nombre del examen" value={form.title} error={errors.title} onChange={(title) => set({ title })} placeholder="El ser humano y su origen" />
      <DateField label="Fecha del examen" value={form.date} error={errors.date} onChange={(date) => set({ date })} />
      {canGrade && (
        <TextField label="Nota obtenida" optional inputMode="decimal" value={gradeText} error={errors.grade}
          onChange={(v) => { setGradeText(v); setDirty(true); }} placeholder="7,5" />
      )}
      <DurationField label="Tiempo que necesitas para prepararlo" step={30} value={form.estimatedMin} onChange={(estimatedMin) => set({ estimatedMin })}
        presets={EXAM_PRESETS} hint="Aproximado. Después lo repartes entre los días que quieras." />
      <ContentEditor label="Qué entra" items={form.contents} onChange={(contents) => set({ contents })} draft={draft}
        onDraft={(v) => { setDraft(v); setDirty(true); }} make={NEW_CONTENT} suggestions={topics} placeholder="Proceso de hominización" />

      <button type="button" className="disclosure" aria-expanded={more} onClick={() => setMore(!more)}>Más detalles<ChevronDown size={18} /></button>
      {more && (
        <div className="reveal">
          <SegmentedField label="Dificultad" options={DIFFICULTY} value={form.difficulty} onChange={(difficulty) => set({ difficulty })} />
          <SegmentedField label="Estado de preparación" size="small" options={PREP_STATUS} value={form.prep} onChange={(prep) => set({ prep })}
            hint={form.prep === 'auto' ? 'Se calcula con el temario y el tiempo estudiado.' : 'Lo decides tú: no cambiará solo.'} />
          <TextArea label="Descripción" optional value={form.description} onChange={(description) => set({ description })} placeholder="Tipo de examen, material permitido…" />
        </div>
      )}
    </Sheet>
  );
}
