export const SUBJECT_COLORS = ['#4a86ff', '#e0832f', '#14a8bd', '#e5568a', '#8f6cf5', '#3fa45b', '#d9574a', '#b58a14'];

export const DEFAULT_SUBJECTS = [
  { name: 'Filosofía', color: '#8f6cf5', icon: 'brain' },
  { name: 'Historia', color: '#e0832f', icon: 'landmark' },
  { name: 'Inglés', color: '#e5568a', icon: 'languages' },
  { name: 'Educación Física', color: '#3fa45b', icon: 'dumbbell' },
  { name: 'Matemáticas', color: '#4a86ff', icon: 'sigma' },
  { name: 'Lengua', color: '#d9574a', icon: 'feather' },
  { name: 'Economía', color: '#b58a14', icon: 'chart' },
  { name: 'TIC', color: '#14a8bd', icon: 'cpu' },
];

export const CONTENT_STATUS = [
  { value: 'sin', label: 'Sin empezar', weight: 0 },
  { value: 'proceso', label: 'En proceso', weight: 1 / 3 },
  { value: 'estudiado', label: 'Estudiado', weight: 2 / 3 },
  { value: 'repasado', label: 'Repasado', weight: 1 },
];

export const DIFFICULTY = [
  { value: 1, label: 'Fácil' },
  { value: 2, label: 'Media' },
  { value: 3, label: 'Difícil' },
];

/** 'auto' deduce el estado a partir del temario y del tiempo estudiado. */
export const PREP_STATUS = [
  { value: 'auto', label: 'Automático' },
  { value: 'sin', label: 'Sin empezar' },
  { value: 'proceso', label: 'En marcha' },
  { value: 'listo', label: 'Preparado' },
];

export const TASK_STATUS = [
  { value: 'pendiente', label: 'Pendientes', one: 'Pendiente' },
  { value: 'proceso', label: 'En proceso', one: 'En proceso' },
  { value: 'completada', label: 'Completadas', one: 'Completada' },
];

export const PRIORITY = [
  { value: 1, label: 'Baja' },
  { value: 2, label: 'Media' },
  { value: 3, label: 'Alta' },
];

/** Tipos de acontecimiento del calendario (colores comprobados sobre fondo oscuro). */
export const EVENT_TYPES = {
  examen: { label: 'Examen', color: '#f0568a' },
  estudio: { label: 'Estudio', color: '#5b7cff' },
  deberes: { label: 'Deberes', color: '#17a6bd' },
  trabajo: { label: 'Trabajo', color: '#9a6bf5' },
  entrega: { label: 'Entrega', color: '#e0832f' },
};
