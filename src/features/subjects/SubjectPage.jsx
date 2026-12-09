import { BookOpen, ChevronRight, ClipboardList, Pencil, Plus, Star } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { awaitingGrade, byId, subjectGrades, subjectStats } from '../../data/selectors.js';
import { fmtGrade, fmtMin, plural } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { AddLink, EmptyState, MissingPage, PageHeader, Section } from '../../ui/Layout.jsx';
import { PlannedRealBar, Ring } from '../../ui/Progress.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useAddDefaults, useUI } from '../../ui/UIContext.jsx';
import { ExamCard, pct } from '../exams/ExamPieces.jsx';
import { GradeRow } from '../grades/GradeRow.jsx';
import { TaskCard } from '../tasks/TaskCard.jsx';

export function SubjectPage({ id, tab = 'resumen' }) {
  const { state, today } = useStore();
  const { open } = useUI();
  const subject = byId(state.subjects, id);
  useAddDefaults({ subjectId: subject?.id });
  if (!subject) return <MissingPage />;

  const stats = subjectStats(state, id, today);
  const tabs = [
    { value: 'resumen', label: 'Resumen' },
    { value: 'temario', label: 'Temario' },
    { value: 'tareas', label: 'Tareas' },
    { value: 'notas', label: 'Notas' },
  ];
  return (
    <div style={{ '--c': subject.color }}>
      <PageHeader back="asignaturas" title={subject.name} eyebrow={subject.description}
        actions={<IconButton icon={Pencil} label="Editar asignatura" onClick={() => open('subject', { id })} />} />

      <div className="subject-hero">
        <SubjectIcon subject={subject} size={54} />
        <div><span>Media</span><strong>{stats.average === null ? 'Sin notas' : fmtGrade(stats.average)}</strong></div>
        <div><span>Estudiado</span><strong>{fmtMin(stats.real)}</strong></div>
        {stats.progress !== null && (
          <Ring value={stats.progress} size={58} color={subject.color} label={`Preparación de sus exámenes: ${pct(stats.progress)}`}><b>{pct(stats.progress)}</b></Ring>
        )}
      </div>

      <Segmented label="Apartados de la asignatura" options={tabs} value={tab} onChange={(t) => navigate(`asignatura/${id}/${t}`, { replace: true })} />
      <div className="tab-panel" key={tab}>
        {tab === 'resumen' && <SummaryTab {...{ subject, stats }} />}
        {tab === 'temario' && <TopicsTab subject={subject} />}
        {tab === 'tareas' && <TasksTab subjectId={id} />}
        {tab === 'notas' && <GradesTab {...{ subject, stats }} />}
      </div>
    </div>
  );
}

function SummaryTab({ subject, stats }) {
  const { state, today } = useStore();
  const { open } = useUI();
  const waiting = awaitingGrade(state, today).filter((e) => e.subjectId === subject.id);
  return (
    <>
      <Section title="Próximos exámenes" action={<AddLink onClick={() => open('exam', { defaults: { subjectId: subject.id } })} />}>
        {stats.exams.length || waiting.length
          ? <div className="cards">{[...stats.exams, ...waiting].map((e) => <ExamCard key={e.id} exam={e} />)}</div>
          : <p className="quiet">No hay exámenes a la vista.</p>}
      </Section>
      <Section title="Tiempo de estudio" action={<AddLink onClick={() => open('session', { defaults: { subjectId: subject.id } })}>Sesión</AddLink>}>
        <div className="panel pad">
          <div className="time-pair">
            <div className="m-planned"><span>Planificado</span><strong>{fmtMin(stats.planned)}</strong></div>
            <div className="m-real"><span>Completado</span><strong>{fmtMin(stats.real)}</strong></div>
          </div>
          <PlannedRealBar planned={stats.planned} real={stats.real} />
        </div>
      </Section>
      {subject.info && <Section title="Información general"><p className="panel pad prose">{subject.info}</p></Section>}
    </>
  );
}

function TopicsTab({ subject }) {
  const { open } = useUI();
  const add = () => open('content', { subjectId: subject.id });
  if (!subject.topics.length) {
    return (
      <EmptyState icon={BookOpen} title="¿Qué estáis dando ahora?" text="Apunta los contenidos de clase con tus palabras. Luego podrás añadirlos a un examen con un toque."
        action={<Button icon={Plus} onClick={add}>Añadir contenido</Button>} />
    );
  }
  return (
    <>
      <div className="panel list">
        {subject.topics.map((t) => (
          <div className="row content-row" key={t.id}>
            <button type="button" className="row-main" onClick={() => open('content', { subjectId: subject.id, id: t.id })}><strong>{t.text}</strong></button>
            <ChevronRight size={18} className="row-arrow" aria-hidden="true" />
          </div>
        ))}
      </div>
      <Button variant="secondary" icon={Plus} block onClick={add}>Añadir contenido</Button>
    </>
  );
}

function TasksTab({ subjectId }) {
  const { state } = useStore();
  const { open } = useUI();
  const tasks = state.tasks.filter((t) => t.subjectId === subjectId)
    .sort((a, b) => (a.status === 'completada') - (b.status === 'completada') || a.dueDate.localeCompare(b.dueDate));
  const add = () => open('task', { defaults: { subjectId } });
  if (!tasks.length) {
    return (
      <EmptyState icon={ClipboardList} title="Nada que entregar" text="Los deberes y trabajos de esta asignatura aparecerán aquí."
        action={<Button icon={Plus} onClick={add}>Añadir tarea</Button>} />
    );
  }
  return (
    <>
      <div className="cards">{tasks.map((t) => <TaskCard key={t.id} task={t} hideSubject />)}</div>
      <Button variant="secondary" icon={Plus} block onClick={add}>Añadir tarea</Button>
    </>
  );
}

function GradesTab({ subject, stats }) {
  const { state } = useStore();
  const { open } = useUI();
  const grades = subjectGrades(state, subject.id);
  const add = () => open('grade', { defaults: { subjectId: subject.id } });
  if (!grades.length) {
    return (
      <EmptyState icon={Star} title="Sin notas todavía" text="Cuando añadas la primera, aquí verás la media de la asignatura."
        action={<Button icon={Plus} onClick={add}>Añadir nota</Button>} />
    );
  }
  return (
    <>
      <p className="quiet">Media de {fmtGrade(stats.average)} con {plural(grades.length, 'nota', 'notas')}.</p>
      <div className="panel list">{grades.map((g) => <GradeRow key={g.id} grade={g} hideSubject />)}</div>
      <Button variant="secondary" icon={Plus} block onClick={add}>Añadir nota</Button>
    </>
  );
}
