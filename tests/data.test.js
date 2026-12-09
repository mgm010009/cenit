import test from 'node:test';
import assert from 'node:assert/strict';
import { reducer, timerElapsed } from '../src/data/reducer.js';
import { initialState, normalize } from '../src/data/schema.js';
import * as sel from '../src/data/selectors.js';
import { autoDistribute, currentPlan, otherLoad, planDays } from '../src/data/planner.js';
import * as dates from '../src/lib/dates.js';
import { parseGrade, fmtMin, fmtClock } from '../src/lib/format.js';

const TODAY = '2026-12-10';
const run = (state, ...actions) => actions.reduce(reducer, state);
const subject = (state, name) => state.subjects.find((s) => s.name === name);

const examOf = (state, extra = {}) => ({
  id: 'ex', subjectId: subject(state, 'Filosofía').id, title: 'Antropología', date: '2026-12-18', description: '',
  contents: [{ id: 'c1', text: 'Humanización', status: 'sin' }, { id: 'c2', text: 'Evolución biológica', status: 'sin' }],
  estimatedMin: 360, difficulty: 2, prep: 'auto', ...extra,
});
const sessionOf = (id, date, plannedMin, extra = {}) => ({
  id, date, plannedMin, subjectId: null, examId: 'ex', taskId: null, contentIds: [], note: '', done: false, doneAt: null, logs: [], ...extra,
});

/** El ejemplo del encargo: examen el 18, seis horas en cuatro sesiones. */
function philosophy() {
  const s = initialState();
  return run(s,
    { type: 'exam/save', exam: examOf(s) },
    { type: 'session/save', session: sessionOf('s1', '2026-12-12', 60, { contentIds: ['c1'] }) },
    { type: 'session/save', session: sessionOf('s2', '2026-12-14', 120) },
    { type: 'session/save', session: sessionOf('s3', '2026-12-16', 120) },
    { type: 'session/save', session: sessionOf('s4', '2026-12-17', 60) });
}
const stats = (state) => sel.examStats(state, state.exams[0]);

test('asignaturas iniciales', () => {
  assert.deepEqual(initialState().subjects.map((s) => s.name),
    ['Filosofía', 'Historia', 'Inglés', 'Educación Física', 'Matemáticas', 'Lengua', 'Economía', 'TIC']);
});

test('planificar un examen y completar una sesión actualiza todo', () => {
  let s = philosophy();
  const id = subject(s, 'Filosofía').id;
  assert.equal(s.sessions[0].subjectId, id, 'la sesión hereda la asignatura del examen');
  assert.deepEqual([stats(s).planned, stats(s).real, stats(s).pending, stats(s).unassigned], [360, 0, 360, 0]);

  s = run(s, { type: 'session/toggle', id: 's1', today: '2026-12-12' });
  assert.deepEqual([stats(s).planned, stats(s).real, stats(s).pending], [360, 60, 300]);
  assert.ok(stats(s).progress > 0);
  assert.equal(sel.subjectStats(s, id, TODAY).real, 60);
  assert.equal(sel.studyStats(s, null).real, 60);
  assert.equal(sel.studyStats(s, null).done, 1);

  s = run(s, { type: 'session/toggle', id: 's1', today: '2026-12-12' });
  assert.equal(stats(s).real, 0, 'desmarcar lo deshace');
});

test('mover una sesión no cambia la fecha del examen', () => {
  const s = run(philosophy(), { type: 'session/move', ids: ['s1'], date: '2026-12-13' });
  assert.equal(s.exams[0].date, '2026-12-18');
  assert.equal(sel.events(s, { from: '2026-12-12', to: '2026-12-12' }).length, 0);
  assert.equal(sel.events(s, { from: '2026-12-13', to: '2026-12-13' }).length, 1);
});

test('lo estudiado cuenta el día real, lo previsto el día previsto', () => {
  let s = run(philosophy(),
    { type: 'timer/setup', patch: { sessionId: 's2', examId: 'ex' } },
    { type: 'timer/start', now: 1000 },
    { type: 'timer/save', minutes: 45, date: TODAY, done: false, note: '', statuses: { c1: 'estudiado' } });
  assert.equal(sel.dayTotals(s, TODAY).real, 45);
  assert.equal(sel.dayTotals(s, '2026-12-14').planned, 120);
  assert.equal(sel.dayTotals(s, '2026-12-14').real, 0);
  assert.equal(stats(s).scheduled, 360 - 45);
  assert.equal(s.exams[0].contents[0].status, 'estudiado');
  assert.equal(s.sessions.length, 4, 'no duplica la sesión prevista');
  const twice = run(s, { type: 'timer/save', minutes: 45, date: TODAY, done: true, note: '' });
  assert.equal(stats(twice).real, 45, 'guardar dos veces no suma dos veces');
});

test('cronómetro libre: tiempo real sin horas previstas', () => {
  let s = initialState();
  const id = subject(s, 'TIC').id;
  s = run(s, { type: 'timer/setup', patch: { subjectId: id } }, { type: 'timer/start', now: 0 },
    { type: 'timer/pause', now: 600000 }, { type: 'timer/start', now: 5000000 });
  assert.equal(timerElapsed(s.timer, 5060000), 660000, 'la pausa no cuenta y el bloqueo no lo detiene');
  s = run(s, { type: 'timer/save', minutes: 11, date: TODAY, done: true, note: 'Redes', subjectId: id });
  const st = sel.studyStats(s, null);
  assert.deepEqual([st.planned, st.real, st.done], [0, 11, 1]);
  assert.equal(s.timer.status, 'idle');
});

test('borrar un examen conserva el tiempo estudiado y limpia el resto', () => {
  let t = philosophy();
  t = run(t, { type: 'session/toggle', id: 's1', today: TODAY }, { type: 'exam/save', exam: t.exams[0], grade: 8 }, { type: 'exam/delete', id: 'ex' });
  assert.equal(t.sessions.length, 1);
  assert.equal(t.sessions[0].examId, null);
  assert.equal(t.sessions[0].note, 'Humanización');
  assert.equal(sel.studyStats(t, null).real, 60);
  assert.equal(t.grades.length, 0);
});

test('borrar una asignatura no deja nada huérfano', () => {
  let s = philosophy();
  const id = subject(s, 'Filosofía').id;
  s = run(s, { type: 'timer/setup', patch: { examId: 'ex', subjectId: id } }, { type: 'subject/delete', id });
  assert.deepEqual([s.exams.length, s.sessions.length, s.timer.subjectId, s.timer.examId], [0, 0, null, null]);
  assert.equal(s.subjects.length, 7);
});

test('cambiar la asignatura de un examen arrastra sesiones y nota', () => {
  let s = philosophy();
  const lengua = subject(s, 'Lengua').id;
  s = run(s, { type: 'exam/save', exam: s.exams[0], grade: 7 }, { type: 'exam/save', exam: { ...s.exams[0], subjectId: lengua } });
  assert.ok(s.sessions.every((x) => x.subjectId === lengua));
  assert.equal(s.grades[0].subjectId, lengua);
});

test('quitar un contenido lo quita de las sesiones', () => {
  const s = run(philosophy(), { type: 'content/delete', examId: 'ex', id: 'c1' });
  assert.deepEqual(s.sessions[0].contentIds, []);
});

test('notas: medias, sin ceros falsos y una por examen', () => {
  let s = philosophy();
  const fil = subject(s, 'Filosofía').id;
  const mat = subject(s, 'Matemáticas').id;
  assert.equal(sel.average([]), null);
  const g = (id, subjectId, value, date, examId = null) => ({ type: 'grade/save', grade: { id, subjectId, examId, title: 'x', date, value, description: '', weight: 1 } });
  s = run(s, g('g1', fil, 7.5, '2026-12-18', 'ex'), g('g2', mat, 5, '2026-12-01'), g('g3', mat, 6, '2026-12-05'));
  assert.equal(sel.average(sel.subjectGrades(s, mat)), 5.5);
  assert.ok(Math.abs(sel.average(s.grades) - 18.5 / 3) < 1e-9, 'media de todas las evaluaciones');
  assert.equal(sel.subjectStats(s, subject(s, 'TIC').id, TODAY).average, null);
  s = run(s, g('g4', fil, 9, '2026-12-18', 'ex'));
  assert.equal(s.grades.filter((x) => x.examId === 'ex').length, 1);
  assert.equal(sel.examGrade(s, 'ex').value, 9);
  assert.deepEqual(sel.gradeEvolution(s.grades).map((x) => [x.term, x.number, x.value, x.count]), [[1, 1, 7, 2], [1, 2, 6, 1]], 'el 1.er examen junta las dos asignaturas');
  s = run(s, { type: 'exam/save', exam: s.exams[0], grade: null });
  assert.equal(sel.examGrade(s, 'ex'), null);
  const zero = run(s, g('g5', mat, 0, '2026-12-06'));
  assert.ok(Math.abs(sel.average(sel.subjectGrades(zero, mat)) - 11 / 3) < 1e-9, 'un cero real sí cuenta');
});

test('trabajos: las subtareas mueven el estado', () => {
  let s = initialState();
  const task = { id: 't', type: 'trabajo', title: 'Economía', subjectId: s.subjects[6].id, description: '', dueDate: '2026-12-20', estimatedMin: 0, priority: 2, status: 'pendiente', completedAt: null,
    subtasks: [{ id: 'a', text: 'Buscar', done: false, date: '2026-12-15' }, { id: 'b', text: 'Entregar', done: false, date: null }] };
  s = run(s, { type: 'task/save', task }, { type: 'subtask/toggle', taskId: 't', id: 'a', today: TODAY });
  assert.equal(s.tasks[0].status, 'proceso');
  assert.deepEqual(sel.events(s, null).map((e) => e.type), ['trabajo', 'entrega']);
  s = run(s, { type: 'subtask/toggle', taskId: 't', id: 'b', today: TODAY });
  assert.deepEqual([s.tasks[0].status, s.tasks[0].completedAt], ['completada', TODAY]);
  s = run(s, { type: 'task/toggle', id: 't', today: TODAY });
  assert.deepEqual([s.tasks[0].status, s.tasks[0].completedAt], ['proceso', null]);
});

test('reparto automático y manual', () => {
  const days = planDays('2026-12-18', '2026-12-12');
  assert.deepEqual([days[0], days.at(-1), days.length], ['2026-12-12', '2026-12-17', 6]);
  assert.deepEqual(planDays('2026-12-12', '2026-12-12'), ['2026-12-12']);
  assert.deepEqual(planDays('2026-12-11', '2026-12-12'), []);
  const plan = autoDistribute(360, days);
  assert.deepEqual(Object.values(plan), [60, 60, 60, 60, 60, 60]);
  assert.equal(Object.values(autoDistribute(200, days)).reduce((a, b) => a + b), 200);
  assert.deepEqual(autoDistribute(30, ['a', 'b', 'c'], { c: 60 }), { b: 30 });
  assert.deepEqual(autoDistribute(90, []), {});

  let s = philosophy();
  const all = planDays('2026-12-18', TODAY);
  assert.deepEqual(currentPlan(s.sessions, 'ex', all), { '2026-12-12': 60, '2026-12-14': 120, '2026-12-16': 120, '2026-12-17': 60 });
  assert.deepEqual(otherLoad(s.sessions, 'ex', all), {});
  s = run(s, { type: 'plan/apply', examId: 'ex', days: all, plan: { '2026-12-12': 90, '2026-12-13': 30, '2026-12-16': 120, '2026-12-17': 60 } });
  assert.deepEqual(currentPlan(s.sessions, 'ex', all), { '2026-12-12': 90, '2026-12-13': 30, '2026-12-16': 120, '2026-12-17': 60 });
  assert.deepEqual(s.sessions.find((x) => x.id === 's1').contentIds, ['c1'], 'conserva el contenido elegido');
});

test('varias sesiones el mismo día se ajustan sin perder minutos', () => {
  let s = run(philosophy(), { type: 'session/save', session: sessionOf('s5', '2026-12-12', 30) });
  s = run(s, { type: 'plan/apply', examId: 'ex', days: ['2026-12-12'], plan: { '2026-12-12': 45 } });
  assert.deepEqual(currentPlan(s.sessions, 'ex', ['2026-12-12']), { '2026-12-12': 45 });
  s = run(s, { type: 'plan/apply', examId: 'ex', days: ['2026-12-12'], plan: {} });
  assert.deepEqual(currentPlan(s.sessions, 'ex', ['2026-12-12']), {});
});

test('los datos guardados se recuperan igual y sin referencias rotas', () => {
  const s = philosophy();
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(s))), s);
  const broken = JSON.parse(JSON.stringify(s));
  broken.exams = [];
  broken.sessions.push(broken.sessions[0]);
  const fixed = normalize(broken);
  assert.equal(fixed.sessions.length, 4);
  assert.ok(fixed.sessions.every((x) => x.examId === null));
});

test('fechas, incluidos cambios de hora y de año', () => {
  assert.equal(dates.diffDays('2026-03-28', '2026-03-30'), 2);
  assert.equal(dates.addDays('2026-10-24', 2), '2026-10-26');
  assert.equal(dates.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(dates.startOfWeek('2026-12-13'), '2026-12-07');
  assert.equal(dates.monthGrid('2026-02-10').length, 35);
  assert.equal(dates.addMonths('2026-01-31', 1), '2026-02-01');
  assert.equal(dates.fmtRelative('2026-12-11', TODAY), 'Mañana');
  assert.equal(dates.fmtMedium('2026-12-11'), 'Vie 11 dic');
});

test('formatos', () => {
  assert.deepEqual(['7,5', '10', '0', '10,1', '-1', 'a', '', '6.255'].map(parseGrade), [7.5, 10, 0, null, null, null, null, null]);
  assert.equal(fmtMin(90), '1 h 30 min');
  assert.equal(fmtClock(3723000).text, '1:02:03');
});

test('guardar y recuperar; unos datos ilegibles se apartan sin borrarse', async () => {
  const box = new Map();
  globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  const { loadState, saveState, STORAGE_KEY } = await import('../src/data/storage.js');
  const s = philosophy();
  assert.equal(saveState(s), true);
  assert.deepEqual(loadState(), s);
  box.set(STORAGE_KEY, '{roto');
  assert.equal(loadState().subjects.length, 8);
  assert.equal(box.get(`${STORAGE_KEY}-ilegibles`), '{roto');
});

test('listas con guiones: escribir, unir líneas y pegar', async () => {
  const { formatBullets, bulletTexts, parseBullets, toBullets } = await import('../src/lib/bullets.js');
  assert.equal(formatBullets('Humanización'), '– Humanización');
  assert.equal(formatBullets('– Humanización\n'), '– Humanización\n– ', 'Intro abre otro guion');
  assert.equal(formatBullets('– Uno\n–'), '– Uno', 'borrar en un guion vacío lo quita');
  assert.equal(formatBullets('– Uno\n–dos'), '– Unodos', 'borrar al principio une con la anterior');
  assert.equal(formatBullets('- a\n* b\n2. c\n1984'), '– a\n– b\n– c\n– 1984', 'admite otras marcas sin comerse un año');
  assert.equal(formatBullets('–'), '');
  assert.deepEqual(bulletTexts('– a\n– \n–  A\n– b'), ['a', 'b']);

  const before = [{ id: '1', text: 'Uno', status: 'repasado' }, { id: '2', text: 'Dos', status: 'proceso' }, { id: '3', text: 'Tres', status: 'sin' }];
  assert.deepEqual(parseBullets(toBullets(before), before, {}), before, 'sin cambios, todo igual');
  const edited = parseBullets('– Cero\n– Uno\n– Dos corregido\n– Tres', before, { status: 'sin' });
  assert.deepEqual(edited.slice(1, 2), [before[0]], 'insertar arriba no mueve los estados');
  assert.equal(edited[0].status, 'sin');
  assert.equal(new Set(edited.map((e) => e.id)).size, 4);
  const renamed = parseBullets('– Uno\n– Dos corregido\n– Tres', before, { status: 'sin' });
  assert.deepEqual(renamed[1], { id: '2', text: 'Dos corregido', status: 'proceso' }, 'corregir un texto conserva su estado');
});

test('las notas antiguas reciben evaluación y número sin perderse', () => {
  const s = JSON.parse(JSON.stringify(philosophy()));
  const mat = subject(s, 'Matemáticas').id;
  const old = (id, date, value, extra = {}) => ({ id, subjectId: mat, examId: null, title: '', date, value, description: '', weight: 1, ...extra });
  s.grades = [old('c', '2027-02-10', 8), old('b', '2026-11-12', 5), old('a', '2026-10-14', 6), old('d', '2027-05-03', 9, { term: 2, number: 1 })];
  const n = normalize(s);
  assert.deepEqual(n.grades.map((g) => [g.id, g.term, g.number]), [['c', 2, 2], ['b', 1, 2], ['a', 1, 1], ['d', 2, 1]], 'lo ya puesto manda');
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(n))), n, 'no vuelve a cambiar');
  const graded = run(n, { type: 'exam/save', exam: n.exams[0], grade: 7 });
  assert.deepEqual([graded.grades.at(-1).term, graded.grades.at(-1).number], [1, 1], 'poner la nota desde el examen también la sitúa');
});

test('el número de examen se pone solo y no deja huecos', () => {
  let s = initialState();
  const [a, b] = [subject(s, 'Historia').id, subject(s, 'TIC').id];
  const add = (id, subjectId, term) => ({ type: 'grade/save', grade: { id, subjectId, term, examId: null, title: '', date: TODAY, value: 5, description: '', weight: 1 } });
  const numbers = () => Object.fromEntries(s.grades.map((g) => [g.id, g.number]));
  s = run(s, add('x1', a, 1), add('x2', a, 1), add('y1', b, 1), add('x3', a, 1), add('z1', a, 2));
  assert.deepEqual(numbers(), { x1: 1, x2: 2, y1: 1, x3: 3, z1: 1 });
  s = run(s, { type: 'grade/save', grade: { ...s.grades[0], value: 9 } });
  assert.equal(numbers().x1, 1, 'editar la nota no la mueve');
  s = run(s, { type: 'grade/delete', id: 'x1' });
  assert.deepEqual(numbers(), { x2: 1, y1: 1, x3: 2, z1: 1 });
  s = run(s, { type: 'grade/save', grade: { ...s.grades[0], term: 2 } });
  assert.deepEqual(numbers(), { x2: 2, y1: 1, x3: 1, z1: 1 }, 'cambiar de evaluación la pone al final de la otra');
});
