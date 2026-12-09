import { lazy, Suspense } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { subjectStats } from '../../data/selectors.js';
import { fmtRelative } from '../../lib/dates.js';
import { fmtGrade, plural } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { EmptyState, PageHeader } from '../../ui/Layout.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { ExamsList } from '../exams/ExamsList.jsx';

// Las gráficas pesan: solo se descargan al abrir las notas.
const GradesView = lazy(() => import('../grades/GradesView.jsx'));

const VIEWS = [{ value: 'fichas', label: 'Asignaturas' }, { value: 'examenes', label: 'Exámenes' }, { value: 'notas', label: 'Notas' }];
const ADD = {
  fichas: { sheet: 'subject', label: 'Añadir asignatura' },
  examenes: { sheet: 'exam', label: 'Añadir examen' },
  notas: { sheet: 'grade', label: 'Añadir nota' },
};

export function SubjectsPage({ view = 'fichas' }) {
  const { open } = useUI();
  const current = ADD[view] ? view : 'fichas';
  return (
    <>
      <PageHeader title={VIEWS.find((v) => v.value === current).label}
        actions={<IconButton icon={Plus} label={ADD[current].label} className="icon-primary" onClick={() => open(ADD[current].sheet)} />} />
      <Segmented label="Vista" options={VIEWS} value={current} onChange={(v) => navigate(v === 'fichas' ? 'asignaturas' : `asignaturas/${v}`, { replace: true })} />
      <div className="tab-panel" key={current}>
        {current === 'fichas' && <SubjectGrid />}
        {current === 'examenes' && <ExamsList />}
        {current === 'notas' && <Suspense fallback={<div className="loading" />}><GradesView /></Suspense>}
      </div>
    </>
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
    </div>
  );
}
