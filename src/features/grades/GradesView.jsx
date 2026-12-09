import { useState } from 'react';
import { CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Star } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { average, byId, gradeEvolution, gradeTitle } from '../../data/selectors.js';
import { fmtDayMonth } from '../../lib/dates.js';
import { fmtGrade, plural } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button } from '../../ui/Button.jsx';
import { EmptyState, Section } from '../../ui/Layout.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { GradeRow } from './GradeRow.jsx';

const FIRST = 6;

export default function GradesView() {
  const { state } = useStore();
  const { open } = useUI();
  const [all, setAll] = useState(false);
  const mean = average(state.grades);

  if (mean === null) {
    return (
      <EmptyState icon={Star} title="Aún no hay notas" text="Añade la primera y aquí verás tu media general, la de cada asignatura y cómo evolucionas."
        action={<Button icon={Plus} onClick={() => open('grade')}>Añadir nota</Button>} />
    );
  }
  const history = [...state.grades].sort((a, b) => b.date.localeCompare(a.date));
  const subjects = state.subjects
    .map((subject) => ({ subject, grades: state.grades.filter((g) => g.subjectId === subject.id) }))
    .filter((x) => x.grades.length)
    .map((x) => ({ ...x, mean: average(x.grades) }))
    .sort((a, b) => b.mean - a.mean);
  const missing = state.subjects.length - subjects.length;

  return (
    <>
      <div className="mean-hero">
        <div><span>Media general del curso</span><strong>{fmtGrade(mean)}</strong><small>con {plural(state.grades.length, 'evaluación', 'evaluaciones')}</small></div>
        <MeanArc value={mean} />
      </div>

      <Section title="Evolución">
        {state.grades.length < 2
          ? <p className="panel pad quiet">Con una nota más podrás ver aquí cómo evolucionas.</p>
          : <EvolutionChart grades={state.grades} />}
      </Section>

      <Section title="Por asignatura">
        <div className="mean-grid">
          {subjects.map(({ subject, mean: m, grades }) => {
            const diff = Math.round((m - mean) * 100) / 100;
            return (
              <button key={subject.id} type="button" className="mean-card" style={{ '--c': subject.color }} onClick={() => navigate(`asignatura/${subject.id}/notas`)}>
                <span className="mean-card-top"><SubjectIcon subject={subject} size={30} /><strong>{fmtGrade(m)}</strong></span>
                <b>{subject.name}</b>
                <span className="mean-scale" aria-hidden="true"><i style={{ width: `${m * 10}%` }} /><em style={{ left: `${mean * 10}%` }} /></span>
                <small>{subjects.length < 2 || diff === 0 ? plural(grades.length, 'nota', 'notas') : `${diff > 0 ? '+' : '−'}${fmtGrade(Math.abs(diff))} que tu media`}</small>
              </button>
            );
          })}
        </div>
        <p className="field-hint">
          La raya blanca marca tu media general.{missing > 0 && ` ${plural(missing, 'asignatura aún no tiene', 'asignaturas aún no tienen')} notas y no ${missing === 1 ? 'cuenta' : 'cuentan'}.`}
        </p>
      </Section>

      <Section title="Historial">
        <div className="panel list">{(all ? history : history.slice(0, FIRST)).map((g) => <GradeRow key={g.id} grade={g} />)}</div>
        {!all && history.length > FIRST && <Button variant="secondary" block onClick={() => setAll(true)}>Ver las {history.length} notas</Button>}
      </Section>
    </>
  );
}

function MeanArc({ value }) {
  return (
    <svg className="mean-arc" viewBox="0 0 120 68" aria-hidden="true">
      <path d="M10 62 A50 50 0 0 1 110 62" pathLength="10" />
      <path className="mean-arc-value" d="M10 62 A50 50 0 0 1 110 62" pathLength="10" strokeDasharray={`${value} 10`} style={{ opacity: value ? 1 : 0 }} />
    </svg>
  );
}

function EvolutionChart({ grades }) {
  const { state } = useStore();
  const data = gradeEvolution(grades).map((p, i) => ({ ...p, i }));
  return (
    <div className="panel pad">
      <div className="chart" role="img" aria-label={`Evolución de ${data.length} notas. Media actual ${fmtGrade(data.at(-1).mean)}. El detalle está en el historial.`}>
        <ResponsiveContainer width="100%" height={190}>
          <ComposedChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: -26 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="i" tickFormatter={(i) => fmtDayMonth(data[i].date)} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} tickMargin={8} padding={{ left: 10, right: 10 }} />
            <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tickLine={false} axisLine={false} />
            <ReferenceLine y={5} stroke="var(--line-strong)" />
            <Tooltip cursor={{ stroke: 'var(--line-strong)' }} content={({ active, payload }) => {
              const p = active && payload?.[0]?.payload;
              if (!p) return null;
              const grade = byId(grades, p.id);
              return (
                <div className="chart-tip">
                  <b>{gradeTitle(state, grade)}</b>
                  <span>{byId(state.subjects, grade.subjectId)?.name} · {fmtDayMonth(p.date)}</span>
                  <span><i style={{ background: 'var(--violet)' }} />Nota {fmtGrade(p.value)}</span>
                  <span><i style={{ background: 'var(--blue)' }} />Media {fmtGrade(p.mean)}</span>
                </div>
              );
            }} />
            <Line dataKey="mean" stroke="var(--blue)" strokeWidth={2} dot={false} activeDot={false} type="monotone" animationDuration={500} />
            <Line dataKey="value" stroke="none" dot={{ r: 4.5, fill: 'var(--violet)', stroke: 'var(--s1)', strokeWidth: 2 }} activeDot={{ r: 6, fill: 'var(--violet)', stroke: 'var(--s1)', strokeWidth: 2 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="legend"><span><i className="dot" style={{ background: 'var(--violet)' }} />Cada nota</span><span><i style={{ background: 'var(--blue)' }} />Media acumulada</span></p>
    </div>
  );
}
