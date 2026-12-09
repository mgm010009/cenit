import { useEffect } from 'react';
import { BookOpen, CalendarDays, House, ListChecks, Pause, Timer, TriangleAlert } from 'lucide-react';
import { useStore } from './data/StoreContext.jsx';
import { timerElapsed } from './data/reducer.js';
import { byId } from './data/selectors.js';
import { fmtClock } from './lib/format.js';
import { useNow } from './lib/hooks.js';
import { navigate, useRoute } from './lib/router.js';
import { ConfirmDialog, Toast } from './ui/Feedback.jsx';
import { SheetHost } from './ui/Sheet.jsx';
import { CalendarPage } from './features/calendar/CalendarPage.jsx';
import { DaySheet } from './features/calendar/DaySheet.jsx';
import { ContentSheet } from './features/exams/ContentSheet.jsx';
import { ExamPage } from './features/exams/ExamPage.jsx';
import { ExamSheet } from './features/exams/ExamSheet.jsx';
import { PlanSheet } from './features/exams/PlanSheet.jsx';
import { FinishSheet } from './features/focus/FinishSheet.jsx';
import { FocusPage } from './features/focus/FocusPage.jsx';
import { TimerSetupSheet } from './features/focus/TimerSetupSheet.jsx';
import { GradeSheet } from './features/grades/GradeSheet.jsx';
import { HomePage } from './features/home/HomePage.jsx';
import { SessionSheet } from './features/sessions/SessionSheet.jsx';
import { SubjectPage } from './features/subjects/SubjectPage.jsx';
import { SubjectSheet } from './features/subjects/SubjectSheet.jsx';
import { SubjectsPage } from './features/subjects/SubjectsPage.jsx';
import { TaskDetailSheet } from './features/tasks/TaskDetailSheet.jsx';
import { TaskSheet } from './features/tasks/TaskSheet.jsx';
import { TasksPage } from './features/tasks/TasksPage.jsx';

const SHEETS = {
  exam: ExamSheet, plan: PlanSheet, content: ContentSheet, session: SessionSheet, day: DaySheet, task: TaskSheet, taskDetail: TaskDetailSheet,
  grade: GradeSheet, subject: SubjectSheet, timerSetup: TimerSetupSheet, finish: FinishSheet,
};

const TABS = [
  { path: 'inicio', label: 'Inicio', icon: House, sections: ['inicio'] },
  { path: 'asignaturas', label: 'Asignaturas', icon: BookOpen, sections: ['asignaturas', 'asignatura', 'examen'] },
  { path: 'calendario', label: 'Calendario', icon: CalendarDays, sections: ['calendario'] },
  { path: 'tareas', label: 'Tareas', icon: ListChecks, sections: ['tareas'] },
  { path: 'concentracion', label: 'Concentración', icon: Timer, sections: ['concentracion'] },
];

function Page({ section, rest }) {
  switch (section) {
    case 'asignaturas': return <SubjectsPage view={rest[0]} />;
    case 'asignatura': return <SubjectPage id={rest[0]} tab={rest[1]} />;
    case 'examen': return <ExamPage id={rest[0]} />;
    case 'calendario': return <CalendarPage view={rest[0]} />;
    case 'tareas': return <TasksPage />;
    case 'concentracion': return <FocusPage view={rest[0]} />;
    default: return <HomePage />;
  }
}

export function App() {
  const { section, rest } = useRoute();
  const { saveFailed } = useStore();
  // Las pestañas internas no cuentan como página nueva: no animan ni suben el desplazamiento.
  const pageKey = section === 'asignatura' || section === 'examen' ? `${section}/${rest[0]}` : section;
  const index = TABS.findIndex((t) => t.sections.includes(section));
  const active = index < 0 ? 0 : index;

  // Con llaves: en navegadores recientes scrollTo devuelve una promesa y React la tomaría por limpieza.
  useEffect(() => { window.scrollTo(0, 0); }, [pageKey]);

  return (
    <div className="app">
      {saveFailed && (
        <p className="save-error" role="alert"><TriangleAlert size={18} aria-hidden="true" />El navegador no deja guardar. Comprueba que no estás en modo privado y que queda espacio en el móvil.</p>
      )}
      <main className="page" key={pageKey}><Page section={section} rest={rest} /></main>
      {section !== 'concentracion' && <MiniTimer />}
      <nav className="tabbar" aria-label="Secciones" style={{ '--i': active }}>
        <span className="tabbar-light" aria-hidden="true" />
        {TABS.map(({ path, label, icon: Icon }, i) => (
          <button key={path} type="button" aria-current={i === active ? 'page' : undefined} onClick={() => navigate(path)}>
            <Icon size={22} strokeWidth={i === active ? 2.3 : 1.9} aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </nav>
      <SheetHost registry={SHEETS} />
      <ConfirmDialog />
      <Toast />
    </div>
  );
}

/** El cronómetro sigue a la vista desde cualquier sección. */
function MiniTimer() {
  const { state } = useStore();
  const { timer } = state;
  const running = timer.status === 'running';
  const now = useNow(running);
  if (timer.status === 'idle') return null;
  return (
    <button type="button" className={`mini-timer ${running ? 'is-running' : ''}`} onClick={() => navigate('concentracion')}>
      {running ? <i aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
      <span>{byId(state.subjects, timer.subjectId)?.name || 'Cronómetro'}{!running && ' · en pausa'}</span>
      <b>{fmtClock(timerElapsed(timer, Math.max(now, timer.startedAt || 0))).text}</b>
    </button>
  );
}
