import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartColumn, ChevronLeft, ChevronRight, CircleCheck, CircleDashed, ClipboardCheck } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { examStats, studyStats, upcomingExams, weeklyHistory, weekTotals } from '../../data/selectors.js';
import { addDays, fmtDayMonth, fmtLong, fmtWeekdayShort, fmtWeekRange, startOfWeek } from '../../lib/dates.js';
import { fmtMin } from '../../lib/format.js';
import { navigate } from '../../lib/router.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { Segmented } from '../../ui/Fields.jsx';
import { EmptyState, Section } from '../../ui/Layout.jsx';
import { Bar as ProgressBar, PlannedRealBar, PlannedRealLegend } from '../../ui/Progress.jsx';
import { SubjectName } from '../../ui/Subject.jsx';
import { pct } from '../exams/ExamPieces.jsx';

const SCOPES = [{ value: 'semana', label: 'Semana' }, { value: 'general', label: 'General' }];

export default function StatsView() {
  const { state, today } = useStore();
  const [scope, setScope] = useState('semana');
  const [week, setWeek] = useState(startOfWeek(today));
  const weekly = scope === 'semana';
  const stats = studyStats(state, weekly ? { from: week, to: addDays(week, 6) } : null);
  const exams = upcomingExams(state, today);
  const data = weekly ? weekTotals(state, week) : weeklyHistory(state, today);
  const thisWeek = week === startOfWeek(today);
  const max = Math.max(...stats.bySubject.flatMap((x) => [x.planned, x.real]), 1);

  if (!state.sessions.length && !state.tasks.length && !exams.length) {
    return (
      <EmptyState icon={ChartColumn} title="Todavía no hay datos" text="Estudia con el cronómetro o completa una sesión de tu plan y aquí verás tu progreso."
        action={<Button onClick={() => navigate('concentracion', { replace: true })}>Ir al cronómetro</Button>} />
    );
  }
  return (
    <>
      <div className="stats-scope">
        <Segmented size="small" label="Periodo" options={SCOPES} value={scope} onChange={setScope} />
        {weekly && (
          <div className="week-nav">
            <IconButton icon={ChevronLeft} size={18} label="Semana anterior" onClick={() => setWeek(addDays(week, -7))} />
            <b>{thisWeek ? 'Esta semana' : fmtWeekRange(week)}</b>
            <IconButton icon={ChevronRight} size={18} label="Semana siguiente" onClick={() => setWeek(addDays(week, 7))} />
          </div>
        )}
      </div>

      <div className="panel pad">
        <div className="time-pair">
          <div className="m-planned"><span>Planificado</span><strong>{fmtMin(stats.planned)}</strong></div>
          <div className="m-real"><span>Estudiado de verdad</span><strong>{fmtMin(stats.real)}</strong></div>
        </div>
        <StudyChart data={data} weekly={weekly} />
      </div>

      <dl className="stat-trio">
        <div className="is-ok"><CircleCheck size={18} aria-hidden="true" /><dd>{stats.done}</dd><dt>Sesiones hechas</dt></div>
        <div><CircleDashed size={18} aria-hidden="true" /><dd>{stats.pending}</dd><dt>Sesiones pendientes</dt></div>
        <div className="is-ok"><ClipboardCheck size={18} aria-hidden="true" /><dd>{stats.tasksDone}</dd><dt>Tareas completadas</dt></div>
      </dl>

      <Section title="Tiempo por asignatura">
        {stats.bySubject.length
          ? (
            <div className="panel pad subject-times">
              {stats.bySubject.map(({ subject, planned, real }) => (
                <div key={subject.id}>
                  <p><SubjectName id={subject.id} /><span><b>{fmtMin(real)}</b>{planned > 0 && ` de ${fmtMin(planned)}`}</span></p>
                  <PlannedRealBar planned={planned} real={real} max={max} />
                </div>
              ))}
              <PlannedRealLegend />
            </div>
          )
          : <p className="quiet">{weekly ? 'Nada previsto ni estudiado esta semana.' : 'Aún no has planificado ni estudiado.'}</p>}
      </Section>

      <Section title="Progreso de los exámenes">
        {exams.length
          ? (
            <div className="panel list">
              {exams.map((e) => {
                const s = examStats(state, e);
                return (
                  <button key={e.id} type="button" className="exam-progress" onClick={() => navigate(`examen/${e.id}`)}>
                    <span><strong>{e.title}</strong><b>{pct(s.progress)}</b></span>
                    <ProgressBar value={s.progress} thin color={s.prep === 'listo' ? 'var(--green)' : 'var(--blue)'} />
                  </button>
                );
              })}
            </div>
          )
          : <p className="quiet">No tienes exámenes a la vista.</p>}
      </Section>
    </>
  );
}

const hours = (min) => `${Math.round((min / 60) * 10) / 10}`.replace('.', ',');

function StudyChart({ data, weekly }) {
  const top = Math.max(...data.flatMap((d) => [d.planned, d.real]), 60);
  const step = [30, 60, 120, 180, 300, 600, 1200].find((s) => top / s <= 4) || 2400;
  const ticks = Array.from({ length: Math.ceil(top / step) + 1 }, (_, i) => i * step);
  const bar = { barSize: weekly ? 11 : 9, radius: [4, 4, 0, 0], animationDuration: 450 };
  return (
    <div className="chart" role="img" aria-label={data.map((d) => `${weekly ? fmtWeekdayShort(d.date) : `Semana del ${fmtDayMonth(d.date)}`}: previsto ${fmtMin(d.planned)}, estudiado ${fmtMin(d.real)}`).join('. ')}>
      <ResponsiveContainer width="100%" height={170}>
        <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: -24 }} barGap={2} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="date" tickFormatter={weekly ? fmtWeekdayShort : fmtDayMonth} tickLine={false} axisLine={false} tickMargin={8} interval={weekly ? 0 : 'preserveStartEnd'} minTickGap={12} />
          <YAxis ticks={ticks} domain={[0, ticks.at(-1)]} tickFormatter={(m) => (m ? `${hours(m)} h` : '0')} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'var(--s3)', opacity: 0.5 }} content={({ active, payload }) => {
            const d = active && payload?.[0]?.payload;
            if (!d) return null;
            return (
              <div className="chart-tip">
                <b>{weekly ? fmtLong(d.date) : `Semana del ${fmtDayMonth(d.date)}`}</b>
                <span><i style={{ background: 'var(--planned)' }} />Previsto {fmtMin(d.planned)}</span>
                <span><i style={{ background: 'var(--green)' }} />Estudiado {fmtMin(d.real)}</span>
              </div>
            );
          }} />
          <Bar dataKey="planned" fill="var(--planned)" {...bar} />
          <Bar dataKey="real" fill="var(--green)" {...bar} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
