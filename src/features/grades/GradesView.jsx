import { useState } from 'react';
import { Area, CartesianGrid, ComposedChart, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Star, TrendingDown, TrendingUp } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { TERMS } from '../../data/grading.js';
import { average, gradeEvolution } from '../../data/selectors.js';
import { examName, fmtGrade, plural, termName } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button } from '../../ui/Button.jsx';
import { EmptyState, Section } from '../../ui/Layout.jsx';
import { Ring } from '../../ui/Progress.jsx';
import { SubjectIcon } from '../../ui/Subject.jsx';
import { useUI } from '../../ui/UIContext.jsx';
import { GradesByTerm } from './GradesByTerm.jsx';

export default function GradesView() {
  const { state } = useStore();
  const { open } = useUI();
  const mean = average(state.grades);

  if (mean === null) {
    return (
      <EmptyState icon={Star} title="Aún no hay notas" text="Añade la primera y aquí verás tu media de exámenes, la de cada asignatura y cómo evolucionas."
        action={<Button icon={Plus} onClick={() => open('grade')}>Añadir nota</Button>} />
    );
  }
  const subjects = state.subjects
    .map((subject) => ({ subject, grades: state.grades.filter((g) => g.subjectId === subject.id) }))
    .filter((x) => x.grades.length)
    .map((x) => ({ ...x, mean: average(x.grades) }))
    .sort((a, b) => b.mean - a.mean);

  return (
    <>
      <MeanHero grades={state.grades} mean={mean} />
      <Evolution grades={state.grades} subjects={subjects.map((x) => x.subject)} />
      <Section title="Por asignatura">
        <div className="mean-grid">{subjects.map((x) => <MeanCard key={x.subject.id} {...x} overall={mean} compare={subjects.length > 1} />)}</div>
      </Section>
      <Section title="Todas las notas"><GradesByTerm grades={state.grades} /></Section>
    </>
  );
}

/** La media de todos los exámenes y, debajo, la de cada evaluación. */
function MeanHero({ grades, mean }) {
  return (
    <div className="mean-hero">
      <div className="mean-main">
        <div><span>Media de exámenes</span><strong>{fmtGrade(mean)}</strong><small>{plural(grades.length, 'examen', 'exámenes')}</small></div>
        <svg className="mean-arc" viewBox="0 0 120 68" aria-hidden="true">
          <path d="M10 62 A50 50 0 0 1 110 62" pathLength="10" />
          <path className="mean-arc-value" d="M10 62 A50 50 0 0 1 110 62" pathLength="10" strokeDasharray={`${mean} 10`} style={{ opacity: mean ? 1 : 0 }} />
        </svg>
      </div>
      <dl className="mean-terms">
        {TERMS.map((t) => {
          const m = average(grades.filter((g) => g.term === t));
          return <div key={t} className={m === null ? 'is-empty' : ''}><dt>{t}.ª evaluación</dt><dd>{m === null ? '–' : fmtGrade(m)}</dd></div>;
        })}
      </dl>
    </div>
  );
}

function MeanCard({ subject, grades, mean, overall, compare }) {
  const diff = Math.round((mean - overall) * 100) / 100;
  const Trend = diff < 0 ? TrendingDown : TrendingUp;
  return (
    <button type="button" className="mean-card" style={{ '--c': subject.color }} onClick={() => navigate(`asignatura/${subject.id}/notas`)}>
      <span className="mean-card-top">
        <SubjectIcon subject={subject} size={36} />
        <Ring value={mean / 10} size={62} stroke={6} color="color-mix(in srgb, var(--c) 72%, #fff)" label={`Media ${fmtGrade(mean)}`}><b>{fmtGrade(mean)}</b></Ring>
      </span>
      <b>{subject.name}</b>
      <small>{plural(grades.length, 'examen', 'exámenes')}</small>
      {compare && diff !== 0 && (
        <small className={`mean-diff ${diff < 0 ? 'is-down' : ''}`}><Trend size={14} aria-hidden="true" />{fmtGrade(Math.abs(diff))} {diff < 0 ? 'bajo' : 'sobre'} tu media</small>
      )}
    </button>
  );
}

/** Nota de cada examen en orden: 1.º, 2.º… de cada evaluación. Con todas las asignaturas, la media de ese examen. */
function Evolution({ grades, subjects }) {
  const [chosen, setChosen] = useState(null);
  const subject = subjects.find((s) => s.id === chosen);
  const data = gradeEvolution(subject ? grades.filter((g) => g.subjectId === subject.id) : grades).map((p, i) => ({ ...p, i }));
  const color = subject?.color || 'var(--violet)';
  return (
    <Section title="Evolución por examen">
      {subjects.length > 1 && (
        <div className="evo-subjects" role="radiogroup" aria-label="Asignatura de la gráfica">
          <button type="button" role="radio" className="chip" aria-checked={!subject} onClick={() => setChosen(null)}>Todas</button>
          {subjects.map((s) => <button key={s.id} type="button" role="radio" className="chip" aria-checked={s.id === subject?.id} style={{ '--a': s.color }} onClick={() => setChosen(s.id)}>{s.name}</button>)}
        </div>
      )}
      <div className="panel pad evo" style={{ '--c': color }}>
        {data.length < 2
          ? <p className="quiet">{subject ? `En ${subject.name} solo hay un examen.` : 'Solo hay notas de un examen.'} Cuando añadas el siguiente verás aquí cómo evolucionas.</p>
          : <EvolutionChart data={data} />}
      </div>
    </Section>
  );
}

function SlotTick({ x, y, payload, data }) {
  const p = data[payload.value];
  if (!p) return null;
  const first = payload.value === 0 || data[payload.value - 1].term !== p.term;
  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="middle" dy={10}>{p.number}.º</text>
      {first && <text className="tick-term" textAnchor="middle" dy={27}>{p.term}.ª ev.</text>}
    </g>
  );
}

function EvolutionChart({ data }) {
  return (
    <div className="chart" role="img" aria-label={data.map((p) => `${termName(p.term)}, ${examName(p.number)}: ${fmtGrade(p.value)}`).join('. ')}>
      <ResponsiveContainer width="100%" height={216}>
        <ComposedChart data={data} margin={{ top: 22, right: 10, bottom: 18, left: -28 }} accessibilityLayer={false}>
          <defs>
            <linearGradient id="evo" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--c)" stopOpacity="0.42" /><stop offset="1" stopColor="var(--c)" stopOpacity="0" /></linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="i" interval={0} tickLine={false} axisLine={false} tickMargin={6} padding={{ left: 20, right: 20 }} tick={<SlotTick data={data} />} />
          <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tickLine={false} axisLine={false} />
          <ReferenceLine y={5} stroke="var(--line-strong)" />
          <Tooltip cursor={{ stroke: 'var(--line-strong)' }} content={({ active, payload }) => {
            const p = active && payload?.[0]?.payload;
            if (!p) return null;
            return (
              <div className="chart-tip">
                <b>{examName(p.number)}</b><span>{termName(p.term)}</span>
                <span><i style={{ background: 'var(--c)' }} />{p.count > 1 ? `Media de ${p.count} notas: ` : 'Nota: '}{fmtGrade(p.value)}</span>
              </div>
            );
          }} />
          <Area dataKey="value" type="monotone" stroke="var(--c)" strokeWidth={2.5} fill="url(#evo)" animationDuration={600}
            dot={{ r: 5, fill: 'var(--c)', fillOpacity: 1, stroke: 'var(--s1)', strokeWidth: 2 }} activeDot={{ r: 7, fill: 'var(--c)', stroke: '#fff', strokeWidth: 2 }}>
            {data.length <= 8 && <LabelList dataKey="value" position="top" offset={10} formatter={fmtGrade} className="evo-label" />}
          </Area>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
