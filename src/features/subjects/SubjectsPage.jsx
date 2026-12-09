import { lazy, Suspense } from 'react';
import { BookOpen, ClipboardList, GraduationCap, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { subjectStats, upcomingExams } from '../../data/selectors.js';
import { fmtRelative } from '../../lib/dates.js';
import { fmtGrade, plural } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { EmptyState, PageHeader } from '../../ui/Layout.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { ExamsList } from '../exams/ExamsList.jsx';
import { TasksList } from '../tasks/TasksList.jsx';

// Las gráficas pesan: solo se descargan al abrir las notas.
const GradesView = lazy(() => import('../grades/GradesView.jsx'));

const VIEWS = [{ value: 'fichas', label: 'Asignaturas', size: 1.15 }, { value: 'trabajo', label: 'Exámenes y tareas', size: 1.65 }, { value: 'notas', label: 'Notas', size: 0.8 }];
const PATHS = { fichas: 'asignaturas', trabajo: 'asignaturas/examenes', notas: 'asignaturas/notas' };
const TITLES = { examenes: 'Exámenes', tareas: 'Tareas', notas: 'Notas' };

export function SubjectsPage({ view }) {
  const work = view === 'examenes' || view === 'tareas';
  const current = work ? 'trabajo' : view === 'notas' ? 'notas' : 'fichas';
  return (
    <>
      <PageHeader title={TITLES[view] || 'Asignaturas'} />
      <Segmented label="Vista" size="small" options={VIEWS} value={current} onChange={(v) => navigate(PATHS[v], { replace: true })} />
      <div className="tab-panel" key={current}>
        {current === 'fichas' && <SubjectGrid />}
        {work && (
          <>
            <WorkSwitch view={view} />
            <div className="tab-panel tab-panel-inner" key={view}>{view === 'tareas' ? <TasksList /> : <ExamsList />}</div>
          </>
        )}
        {current === 'notas' && <Suspense fallback={<div className="loading" />}><GradesView /></Suspense>}
      </div>
    </>
  );
}

/** Exámenes y tareas, uno al lado del otro, cada uno con su color y cuántos quedan. */
function WorkSwitch({ view }) {
  const { state, today } = useStore();
  const items = [
    { id: 'examenes', label: 'Exámenes', tone: 'exam', icon: GraduationCap, count: upcomingExams(state, today).length },
    { id: 'tareas', label: 'Tareas', tone: 'task', icon: ClipboardList, count: state.tasks.filter((t) => t.status !== 'completada').length },
  ];
  return (
    <div className="work-switch" role="radiogroup" aria-label="Exámenes o tareas">
      {items.map((x) => (
        <button key={x.id} type="button" role="radio" aria-checked={view === x.id} className={`tone-${x.tone}`} onClick={() => navigate(`asignaturas/${x.id}`, { replace: true })}>
          <span className="tile-icon" aria-hidden="true"><x.icon size={19} /></span>{x.label}<b>{x.count}</b>
        </button>
      ))}
    </div>
  );
}

function SubjectGrid() {
  const { state, today } = useStore();
  const { open } = useUI();
  if (!state.subjects.length) {
    return (
      <EmptyState icon={BookOpen} title="Sin asignaturas" text="Crea las de este curso para colgar de ellas exámenes, tareas y notas."
        action={<Button icon={Plus} onClick={() => open('subject')}>Añadir asignatura</Button>} />
    );
  }
  const note = (stats) => {
    if (stats.exams[0]) return `Examen ${fmtRelative(stats.exams[0].date, today).toLowerCase()}`;
    return stats.openTasks.length ? plural(stats.openTasks.length, 'tarea abierta', 'tareas abiertas') : 'Sin exámenes';
  };
  return (
    <div className="subject-grid">
      {state.subjects.map((s) => {
        const stats = subjectStats(state, s.id, today);
        return (
          <button key={s.id} type="button" className="subject-card" style={{ '--c': s.color }} onClick={() => navigate(`asignatura/${s.id}`)}>
            <span className="subject-card-top">
              <SubjectIcon subject={s} size={38} />
              {stats.average !== null && <span className="subject-card-mean" aria-label={`Media ${fmtGrade(stats.average)}`}>{fmtGrade(stats.average)}</span>}
            </span>
            <strong>{s.name}</strong>
            <small className={stats.exams[0] ? 'has-exam' : ''}>{note(stats)}</small>
          </button>
        );
      })}
      <button type="button" className="subject-new" onClick={() => open('subject')}><Plus size={22} aria-hidden="true" />Nueva asignatura</button>
    </div>
  );
}
