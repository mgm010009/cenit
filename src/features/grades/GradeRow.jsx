import { useStore } from '../../data/StoreContext.jsx';
import { byId, gradeTopic } from '../../data/selectors.js';
import { examName } from '../../lib/format.js';
import { SubjectName } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { GradePill } from '../exams/ExamPieces.jsx';

export function GradeRow({ grade, hideSubject }) {
  const { state } = useStore();
  const { open } = useUI();
  const note = [gradeTopic(state, grade), grade.description].filter(Boolean).join(' · ');
  return (
    <div className="row" style={{ '--c': byId(state.subjects, grade.subjectId)?.color }}>
      <button type="button" className="row-main" onClick={() => open('grade', { id: grade.id })}>
        {!hideSubject && <SubjectName id={grade.subjectId} />}
        <strong>{examName(grade.number)}</strong>
        {note && <span className="row-note">{note}</span>}
      </button>
      <GradePill value={grade.value} />
    </div>
  );
}
