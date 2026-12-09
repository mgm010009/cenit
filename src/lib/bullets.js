import { newId } from './id.js';

// Listas escritas con guiones: una línea, un apartado.
const BULLET = '– ';
const MARKER = /^\s*(?:[-–—•*·]+|\d{1,2}[.)](?=\s))\s*/;

/**
 * Deja cada línea con su guion mientras se escribe.
 * Borrar el espacio que sigue al guion une la línea con la anterior, como en una app de notas.
 */
export function formatBullets(text) {
  if (!text) return '';
  const lines = [];
  for (const line of text.split('\n')) {
    if (line.startsWith(BULLET)) lines.push(line);
    else if (line.startsWith('–') && lines.length) lines[lines.length - 1] += line.slice(1);
    else if (line === '–') continue;
    else lines.push(BULLET + line.replace(MARKER, ''));
  }
  return lines.join('\n');
}

/** Texto con guiones → textos limpios, sin vacíos ni repetidos. */
export function bulletTexts(text) {
  const seen = new Set();
  return text.split('\n').map((l) => l.replace(MARKER, '').trim()).filter((t) => {
    const key = t.toLowerCase();
    if (!t || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const toBullets = (items) => items.map((i) => BULLET + i.text).join('\n');

/**
 * Convierte el texto en apartados sin perder lo que ya se sabía de ellos (estado, día…).
 * Primero empareja por texto igual; lo que se ha reescrito, por posición entre lo que queda.
 */
export function parseBullets(text, previous, make) {
  const texts = bulletTexts(text);
  const free = new Set(previous);
  const result = texts.map((t) => {
    const same = [...free].find((p) => p.text.toLowerCase() === t.toLowerCase());
    if (same) free.delete(same);
    return same ? { ...same, text: t } : null;
  });
  return result.map((item, i) => {
    if (item) return item;
    const old = previous[i] && free.has(previous[i]) ? previous[i] : null;
    if (old) free.delete(old);
    return old ? { ...old, text: texts[i] } : { id: newId(), text: texts[i], ...make };
  });
}
