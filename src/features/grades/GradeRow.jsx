import { useStore } from '../../data/StoreContext.jsx';
import { byId, gradeTitle } from '../../data/selectors.js';
import { fmtDayMonth } from '../../lib/dates.js';
import { SubjectName } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { GradePill } from '../exams/ExamPieces.jsx';

export function GradeRow({ grade, hideSubject }) {
  const { state } = useStore();
  const { open } = useUI();
  return (
    <div className="row" style={{ '--c': byId(state.subjects, grade.subjectId)?.color }}>
      <button type="button" className="row-main" onClick={() => open('grade', { id: grade.id })}>
        {!hideSubject && <SubjectName id={grade.subjectId} />}
        <strong>{gradeTitle(state, grade)}</strong>
        <span className="row-meta"><span>{fmtDayMonth(grade.date)}</span>{grade.description && <span className="ellipsis">{grade.description}</span>}</span>
      </button>
      <GradePill value={grade.value} />
    </div>
  );
}
