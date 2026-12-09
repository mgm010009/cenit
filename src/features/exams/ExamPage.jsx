import { useState } from 'react';
import { BookOpen, CalendarPlus, Pencil, Play, Plus, Star, Trash2, WandSparkles } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { CONTENT_STATUS, DIFFICULTY } from '../../data/constants.js';
import { byId, examGrade, examStats } from '../../data/selectors.js';
import { fmtLong, fmtRelative } from '../../lib/dates.js';
import { fmtGrade, fmtMin, fmtMinShort } from '../../lib/format.js';
import { goBack, navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { EmptyState, MissingPage, PageHeader } from '../../ui/Layout.jsx';
import { Ring } from '../../ui/Progress.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useAddDefaults, useUI } from '../../ui/UIContext.jsx';
import { SessionRow } from '../sessions/SessionRow.jsx';
import { useActions } from '../useActions.js';
import { ContentsBar, pct, prepLabel } from './ExamPieces.jsx';

const TABS = [{ value: 'plan', label: 'Plan' }, { value: 'temario', label: 'Temario' }, { value: 'detalles', label: 'Detalles' }];

export function ExamPage({ id }) {
  const { state, today } = useStore();
  const { open } = useUI();
  const [tab, setTab] = useState('plan');
  const exam = byId(state.exams, id);
  useAddDefaults({ subjectId: exam?.subjectId, examId: exam?.id });
  if (!exam) return <MissingPage />;

  const subject = byId(state.subjects, exam.subjectId);
  const stats = examStats(state, exam);
  const grade = examGrade(state, id);
  const past = exam.date < today;

  return (
    <>
      <PageHeader back="asignaturas/examenes" title={exam.title} eyebrow={subject.name}
        actions={<IconButton icon={Pencil} label="Editar examen" onClick={() => open('exam', { id })} />} />

      <div className="exam-hero" style={{ '--c': subject.color }}>
        <button type="button" className="exam-hero-subject" onClick={() => navigate(`asignatura/${subject.id}`)} aria-label={`Ver ${subject.name}`}>
          <SubjectIcon subject={subject} size={46} />
        </button>
        <div className="exam-hero-date">
          <strong>{fmtRelative(exam.date, today)}</strong>
          <span>{fmtLong(exam.date)}</span>
        </div>
        {grade
          ? <div className="exam-hero-grade"><strong>{fmtGrade(grade.value)}</strong><span>Nota</span></div>
          : (
            <Ring value={stats.progress} size={68} stroke={6} color={stats.prep === 'listo' ? 'var(--green)' : 'var(--blue)'} label={`Preparación: ${pct(stats.progress)}`}>
              <b>{pct(stats.progress)}</b>
            </Ring>
          )}
        <dl className="metrics">
          <div><dt>Necesitas</dt><dd>{exam.estimatedMin ? fmtMinShort(exam.estimatedMin) : '–'}</dd></div>
          <div className="m-planned"><dt>Planificado</dt><dd>{fmtMinShort(stats.planned)}</dd></div>
          <div className="m-real"><dt>Hecho</dt><dd>{fmtMinShort(stats.real)}</dd></div>
          <div><dt>Falta</dt><dd>{fmtMinShort(stats.pending)}</dd></div>
        </dl>
      </div>

      {past && !grade && (
        <div className="notice">
          <Star size={20} aria-hidden="true" /><p><b>¿Ya tienes la nota?</b>Añádela para que cuente en tus medias.</p>
          <Button small onClick={() => open('grade', { defaults: { examId: id } })}>Añadir</Button>
        </div>
      )}

      <Segmented label="Apartados del examen" options={TABS} value={tab} onChange={setTab} />
      <div className="tab-panel" key={tab}>
        {tab === 'plan' && <PlanTab {...{ exam, stats, past }} />}
        {tab === 'temario' && <ContentsTab exam={exam} />}
        {tab === 'detalles' && <DetailsTab {...{ exam, stats, grade }} />}
      </div>
    </>
  );
}

function PlanTab({ exam, stats, past }) {
  const { today } = useStore();
  const { open } = useUI();
  const actions = useActions();
  const addSession = () => open('session', { defaults: { examId: exam.id, subjectId: exam.subjectId, date: today, plannedMin: Math.min(stats.unassigned || 60, 60) } });
  const distribute = () => open('plan', { examId: exam.id });

  if (!stats.sessions.length) {
    if (past) return <EmptyState compact icon={CalendarPlus} title="Sin sesiones" text="No registraste estudio para este examen." />;
    return (
      <EmptyState icon={CalendarPlus} title="Reparte tu estudio"
        text={exam.estimatedMin ? `Necesitas ${fmtMin(exam.estimatedMin)}. Decide qué días les dedicas.` : 'Añade sesiones en los días que prefieras.'}
        action={(
          <div className="stack">
            {exam.estimatedMin > 0 && <Button icon={CalendarPlus} block onClick={distribute}>Repartir las horas</Button>}
            <Button variant={exam.estimatedMin ? 'secondary' : 'primary'} icon={Plus} block onClick={addSession}>Añadir una sesión</Button>
          </div>
        )} />
    );
  }
  return (
    <>
      {!past && stats.unassigned > 0 && (
        <div className="notice notice-warn">
          <CalendarPlus size={20} aria-hidden="true" /><p><b>{fmtMin(stats.unassigned)} sin repartir</b>Aún no tienen día.</p>
          <Button small onClick={distribute}>Repartir</Button>
        </div>
      )}
      <div className="panel list">{stats.sessions.map((s) => <SessionRow key={s.id} session={s} inExam />)}</div>
      {!past && (
        <div className="btn-pair">
          <Button variant="secondary" icon={Plus} onClick={addSession}>Sesión</Button>
          {exam.estimatedMin > 0
            ? <Button variant="secondary" icon={WandSparkles} onClick={distribute}>Cambiar reparto</Button>
            : <Button variant="secondary" icon={Play} onClick={() => actions.studyExam(exam)}>Estudiar ahora</Button>}
        </div>
      )}
    </>
  );
}

function ContentsTab({ exam }) {
  const { dispatch } = useStore();
  const { open } = useUI();
  const add = () => open('content', { examId: exam.id });
  if (!exam.contents.length) {
    return (
      <EmptyState icon={BookOpen} title="¿Qué entra en el examen?" text="Apunta los contenidos con tus palabras y marca cómo llevas cada uno."
        action={<Button icon={Plus} onClick={add}>Añadir contenido</Button>} />
    );
  }
  const advance = (c, i) => dispatch({
    type: 'content/save', examId: exam.id, content: { ...c, status: CONTENT_STATUS[(i + 1) % CONTENT_STATUS.length].value },
  });
  return (
    <>
      <ContentsBar contents={exam.contents} />
      <div className="panel list">
        {exam.contents.map((c) => {
          const i = CONTENT_STATUS.findIndex((s) => s.value === c.status);
          const label = CONTENT_STATUS[i]?.label;
          return (
            <div className="row content-row" key={c.id}>
              <button type="button" className="row-main" onClick={() => open('content', { examId: exam.id, id: c.id })}><strong>{c.text}</strong></button>
              <button type="button" className={`status-pill st-${c.status}`} onClick={() => advance(c, i)} aria-label={`${c.text}: ${label}. Pasar al siguiente estado`}><i />{label}</button>
            </div>
          );
        })}
      </div>
      <p className="field-hint center">Toca el estado para pasar al siguiente.</p>
      <Button variant="secondary" icon={Plus} block onClick={add}>Añadir contenido</Button>
    </>
  );
}

function DetailsTab({ exam, stats, grade }) {
  const { open } = useUI();
  const actions = useActions();
  return (
    <>
      <dl className="details">
        <div><dt>Estado</dt><dd>{prepLabel(stats.prep)}</dd></div>
        <div><dt>Dificultad</dt><dd>{DIFFICULTY.find((d) => d.value === exam.difficulty)?.label}</dd></div>
        <div>
          <dt>Nota</dt>
          <dd>
            <button type="button" className="link-btn" onClick={() => open('grade', grade ? { id: grade.id } : { defaults: { examId: exam.id } })}>
              {grade ? `${fmtGrade(grade.value)} · Editar` : 'Añadir nota'}
            </button>
          </dd>
        </div>
        {exam.description && <div className="details-wide"><dt>Descripción</dt><dd>{exam.description}</dd></div>}
      </dl>
      <div className="stack">
        <Button variant="secondary" icon={Pencil} block onClick={() => open('exam', { id: exam.id })}>Editar examen</Button>
        <Button variant="danger-quiet" icon={Trash2} block onClick={async () => { if (await actions.deleteExam(exam)) goBack('asignaturas/examenes'); }}>Eliminar examen</Button>
      </div>
    </>
  );
}
