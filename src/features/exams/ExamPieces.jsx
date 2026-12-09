import { Star } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { CONTENT_STATUS, PREP_STATUS } from '../../data/constants.js';
import { byId, examGrade, examStats } from '../../data/selectors.js';
import { diffDays, fmtMedium } from '../../lib/dates.js';
import { fmtGrade, fmtMin } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Bar } from '../../ui/Progress.jsx';
import { SubjectName } from '../../ui/Subject.jsx';

export const prepLabel = (prep) => PREP_STATUS.find((p) => p.value === prep)?.label;
export const pct = (v) => `${Math.round((v || 0) * 100)} %`;

/** Cuenta atrás: naranja cuando quedan tres días o menos. */
export function DaysLeft({ date, big }) {
  const { today } = useStore();
  const n = diffDays(today, date);
  return (
    <span className={`days-left ${big ? 'days-left-big' : ''} ${n <= 3 ? 'is-soon' : ''}`}>
      {n === 0 ? <b className="days-word">Hoy</b> : <><b>{n}</b><small>{n === 1 ? 'día' : 'días'}</small></>}
    </span>
  );
}

export const GradePill = ({ value }) => (
  <span className={`grade-pill ${value < 5 ? 'is-low' : ''}`}><Star size={13} aria-hidden="true" />{fmtGrade(value)}</span>
);

export function ExamCard({ exam, featured }) {
  const { state, today } = useStore();
  const grade = examGrade(state, exam.id);
  const stats = examStats(state, exam);
  const color = byId(state.subjects, exam.subjectId)?.color;
  const upcoming = !grade && exam.date >= today;
  const status = stats.pending ? `faltan ${fmtMin(stats.pending)}` : prepLabel(stats.prep).toLowerCase();
  return (
    <button type="button" className={`exam-card ${featured ? 'is-featured' : ''}`} style={{ '--c': color }} onClick={() => navigate(`examen/${exam.id}`)}>
      <span className="exam-card-text">
        <SubjectName id={exam.subjectId} />
        <strong>{exam.title}</strong>
        <small>{fmtMedium(exam.date)}{upcoming && ` · ${status}`}</small>
      </span>
      {grade && <GradePill value={grade.value} />}
      {upcoming && <DaysLeft date={exam.date} big={featured} />}
      {!grade && !upcoming && <span className="tag tag-warn">Falta la nota</span>}
      {upcoming && <Bar value={stats.progress} thin color={stats.prep === 'listo' ? 'var(--green)' : 'var(--blue)'} />}
    </button>
  );
}

/** Barra del temario partida por estado, con su recuento. */
export function ContentsBar({ contents }) {
  const count = (status) => contents.filter((c) => c.status === status).length;
  return (
    <div className="contents-bar">
      <div className="contents-track" aria-hidden="true">
        {[...CONTENT_STATUS].reverse().map((s) => <span key={s.value} className={`st-${s.value}`} style={{ flexGrow: count(s.value) }} hidden={!count(s.value)} />)}
      </div>
      <p className="legend legend-grid">
        {CONTENT_STATUS.map((s) => <span key={s.value} className={`st-${s.value}`}><i />{s.label}<b>{count(s.value)}</b></span>)}
      </p>
    </div>
  );
}
