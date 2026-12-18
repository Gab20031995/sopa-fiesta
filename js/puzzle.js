// Generador de sopas de letras.
import { CATEGORIES, norm } from './words.js';

// Direcciones según dificultad: [fila, columna]
export const DIFFICULTIES = [
  { name: 'Fácil', desc: '→ ↓', dirs: [[0, 1], [1, 0]] },
  { name: 'Normal', desc: '→ ↓ ↘ ↗', dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
  { name: 'Difícil', desc: 'en las 8 direcciones', dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] },
];

// Letras de relleno con frecuencia parecida al español.
const FILL = 'AAAAAAAAAAAAEEEEEEEEEEEEOOOOOOOOOIIIIIIUUUUSSSSSSSRRRRRRNNNNNNLLLLLDDDDDTTTTCCCCMMMPPBBGGVYQHFZJÑXK';

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Elige `count` palabras del tema (o de todos si cat < 0) evitando repetidas
// y palabras que estén dentro de otras (para que no haya ambigüedad).
export function pickWords(cat, count, maxLen = 12) {
  const cats = cat < 0 ? CATEGORIES : [CATEGORIES[cat]];
  const seen = new Set();
  let pool = [];
  for (const c of cats) for (const w of c.list) {
    const n = norm(w);
    if (n.length < 3 || n.length > maxLen || seen.has(n)) continue;
    seen.add(n); pool.push({ word: w, key: n });
  }
  shuffle(pool);
  const out = [];
  for (const p of pool) {
    if (out.some((o) => o.key.includes(p.key) || p.key.includes(o.key))) continue;
    out.push(p);
    if (out.length >= count) break;
  }
  return out;
}

export function gridSizeFor(words) {
  const longest = Math.max(...words.map((w) => w.key.length));
  const letters = words.reduce((n, w) => n + w.key.length, 0);
  return Math.min(16, Math.max(10, longest, Math.ceil(Math.sqrt(letters * 2.3))));
}

// Coloca las palabras en una cuadrícula size×size. Devuelve { size, grid: [filas de texto], placed: [...] }
export function buildPuzzle(words, difficulty, sizeHint) {
  const dirs = DIFFICULTIES[difficulty].dirs;
  let size = sizeHint || gridSizeFor(words);
  for (let attempt = 0; attempt < 60; attempt++) {
    if (attempt && attempt % 15 === 0 && size < 18) size++;
    const g = Array.from({ length: size }, () => Array(size).fill(''));
    const placed = [];
    const order = words.slice().sort((a, b) => b.key.length - a.key.length);
    let ok = true;
    for (const w of order) {
      const L = w.key.length;
      const opts = [];
      for (const [dr, dc] of dirs) for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
        const er = r + dr * (L - 1), ec = c + dc * (L - 1);
        if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
        let overlap = 0, fits = true;
        for (let i = 0; i < L; i++) {
          const ch = g[r + dr * i][c + dc * i];
          if (ch === '') continue;
          if (ch !== w.key[i]) { fits = false; break; }
          overlap++;
        }
        if (fits && overlap < L) opts.push({ r, c, dr, dc, overlap });
      }
      if (!opts.length) { ok = false; break; }
      // Preferimos algunas intersecciones, pero con variedad.
      shuffle(opts);
      const withCross = opts.filter((o) => o.overlap > 0);
      const pick = withCross.length && Math.random() < 0.35 ? withCross[0] : opts[0];
      for (let i = 0; i < L; i++) g[pick.r + pick.dr * i][pick.c + pick.dc * i] = w.key[i];
      placed.push({ word: w.word, key: w.key, r: pick.r, c: pick.c, dr: pick.dr, dc: pick.dc, len: L });
    }
    if (!ok) continue;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!g[r][c]) g[r][c] = FILL[Math.floor(Math.random() * FILL.length)];
    // Orden alfabético para la lista visible.
    placed.sort((a, b) => a.key.localeCompare(b.key, 'es'));
    return { size, grid: g.map((row) => row.join('')), placed };
  }
  throw new Error('No se pudo generar la sopa de letras');
}

// Revisa una selección (r1,c1)→(r2,c2). Devuelve el índice de la palabra encontrada o -1.
export function checkSelection(puz, found, r1, c1, r2, c2) {
  const dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1);
  const len = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1)) + 1;
  // Tiene que ser una línea recta (horizontal, vertical o diagonal exacta).
  if (!(r1 === r2 || c1 === c2 || Math.abs(r2 - r1) === Math.abs(c2 - c1))) return -1;
  if (len < 2) return -1;
  let s = '';
  for (let i = 0; i < len; i++) {
    const r = r1 + dr * i, c = c1 + dc * i;
    if (r < 0 || c < 0 || r >= puz.size || c >= puz.size) return -1;
    s += [...puz.grid[r]][c];
  }
  const rev = [...s].reverse().join('');
  for (let i = 0; i < puz.placed.length; i++) {
    if (found.has(i)) continue;
    const k = puz.placed[i].key;
    if (k === s || k === rev) return i;
  }
  return -1;
}
