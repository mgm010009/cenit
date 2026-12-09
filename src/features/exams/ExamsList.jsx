import { GraduationCap, Plus } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { awaitingGrade, examGrade, upcomingExams } from '../../data/selectors.js';
import { Button } from '../../ui/Button.jsx';
import { EmptyState, Section } from '../../ui/Layout.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { ExamCard } from './ExamPieces.jsx';

export function ExamsList() {
  const { state, today } = useStore();
  const { open } = useUI();
  const next = upcomingExams(state, today);
  const waiting = awaitingGrade(state, today);
  const graded = state.exams.filter((e) => examGrade(state, e.id)).sort((a, b) => b.date.localeCompare(a.date));
  const add = () => open('exam');

  if (!state.exams.length) {
    return (
      <EmptyState icon={GraduationCap} title="Ningún examen todavía" text="Añade el primero: fecha, qué entra y cuánto tiempo necesitas. Después lo repartes en días."
        action={<Button icon={Plus} onClick={add}>Añadir examen</Button>} />
    );
  }
  return (
    <>
      <Section title="Próximos">
        {next.length
          ? <div className="cards">{next.map((e, i) => <ExamCard key={e.id} exam={e} featured={i === 0} />)}</div>
          : <p className="quiet">No tienes exámenes a la vista.</p>}
      </Section>
      {waiting.length > 0 && <Section title="Esperando nota"><div className="cards">{waiting.map((e) => <ExamCard key={e.id} exam={e} />)}</div></Section>}
      {graded.length > 0 && <Section title="Con nota"><div className="cards">{graded.map((e) => <ExamCard key={e.id} exam={e} />)}</div></Section>}
    </>
  );
}
