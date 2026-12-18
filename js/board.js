// Dibuja una sopa de letras (letras + líneas de palabras encontradas) en un contenedor.
const SVGNS = 'http://www.w3.org/2000/svg';

export function makeBoard(el) {
  el.classList.add('sopa');
  el.innerHTML = '';
  const cells = document.createElement('div'); cells.className = 'cells';
  const svg = document.createElementNS(SVGNS, 'svg'); svg.classList.add('lines');
  const found = document.createElementNS(SVGNS, 'g');
  const prev = document.createElementNS(SVGNS, 'g');
  svg.append(found, prev);
  el.append(cells, svg);
  let size = 0, key = '';

  function setGrid(n, grid) {
    const k = n + ':' + grid.join('');
    if (k === key) return;
    key = k; size = n;
    el.style.setProperty('--n', n);
    svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
    cells.innerHTML = '';
    for (const row of grid) for (const ch of row) {
      const s = document.createElement('span'); s.textContent = ch; cells.append(s);
    }
  }
  function line(g, { r, c, dr, dc, len }, color, cls) {
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('x1', c + 0.5); l.setAttribute('y1', r + 0.5);
    l.setAttribute('x2', c + dc * (len - 1) + 0.5); l.setAttribute('y2', r + dr * (len - 1) + 0.5);
    l.setAttribute('stroke', color);
    if (cls) l.setAttribute('class', cls);
    g.append(l);
  }
  function setLines(list) {
    found.innerHTML = '';
    for (const x of list) line(found, x, x.color, x.cls);
  }
  function setPreview(sel, color) {
    prev.innerHTML = '';
    if (sel) line(prev, sel, color, 'preview');
  }
  // Convierte un punto de pantalla en (fila, columna) de la cuadrícula.
  function cellAt(x, y) {
    const b = cells.getBoundingClientRect();
    const c = Math.floor((x - b.left) / (b.width / size));
    const r = Math.floor((y - b.top) / (b.height / size));
    return { r: Math.max(0, Math.min(size - 1, r)), c: Math.max(0, Math.min(size - 1, c)), inside: r >= 0 && c >= 0 && r < size && c < size };
  }
  return { setGrid, setLines, setPreview, cellAt, get size() { return size; } };
}
