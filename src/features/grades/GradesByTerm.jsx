import { bySlot, TERMS } from '../../data/grading.js';
import { average } from '../../data/selectors.js';
import { fmtGrade, termName } from '../../lib/format.js';
import { GradeRow } from './GradeRow.jsx';

/** Notas agrupadas por evaluación, la más reciente primero, con la media de cada una. */
export function GradesByTerm({ grades, hideSubject }) {
  return [...TERMS].reverse().map((term) => {
    const list = grades.filter((g) => g.term === term).sort((a, b) => bySlot(b, a));
    if (!list.length) return null;
    return (
      <div className="panel term-group" key={term}>
        <header><h3>{termName(term)}</h3><span>Media <b>{fmtGrade(average(list))}</b></span></header>
        <div className="list">{list.map((g) => <GradeRow key={g.id} grade={g} hideSubject={hideSubject} />)}</div>
      </div>
    );
  });
}
