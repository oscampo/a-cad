// La parte pura del editor de matrices: leer el literal «[...]» de una formula como una rejilla de celdas (cada una, el texto fuente de su elemento), editarla
// (insertar y quitar filas y columnas, pegar una tabla de una hoja de calculo) y volver a escribir el literal alineado. Sin DOM: se prueba en Node.
import { mathCtx, closeOf, splitTop, matrixAlign, isQuote } from './autopair.js';

// Los literales de matriz «[...]» de src (dentro de formulas, no dentro de cadenas): [{ open, close }] con close el indice del «]». whole: src es solo la formula (sin los «$$»).
export function matrixLiterals(src, whole = false) {
  const out = [];
  for (let i = 0; i < src.length; i++) {
    if (src[i] !== '[') continue;
    const cx = mathCtx(src, i, whole);
    if (!cx.math || cx.q) continue;
    const close = closeOf(src, i);
    if (close > 0) out.push({ open: i, close });
  }
  return out;
}
// El literal mas interno que contiene la posicion k (de «[» a «]»), o null.
export function matrixAtPos(src, k, whole = false) {
  let best = null;
  for (const m of matrixLiterals(src, whole)) if (k >= m.open && k <= m.close + 1 && (!best || m.open > best.open)) best = m;
  return best;
}

// El literal como rejilla: { rows: [[texto]], ragged } con los elementos recortados; las filas mas cortas se completan con celdas vacias (ragged: habia alguna).
// Una fila final vacia («[1,2;3,4;]») no cuenta. Un elemento que es la cadena vacia ("") se lee como celda vacia. Al escribir, una celda vacia es 0 (por defecto, para que
// se pueda calcular) o "" si el dibujo lo pide (doc.emptyCells, la casilla del editor): ver writeMatrix.
export const EMPTY_CELL = '""';
export function parseMatrix(src, m, elemCh = ',', rowCh = ';') {
  const inner = src.slice(m.open + 1, m.close);
  let rows = splitTop(inner, rowCh).map((r) => splitTop(r.text, elemCh).map((e) => { const t = e.text.trim().replace(/\s*\n\s*/g, ' '); return t === EMPTY_CELL ? '' : t; }));
  while (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
  const nc = Math.max(1, ...rows.map((r) => r.length));
  const ragged = rows.some((r) => r.length !== nc);
  rows = rows.map((r) => [...r, ...new Array(nc - r.length).fill('')]);
  return { rows, ragged };
}

export const emptyCells = (rows) => rows.reduce((n, r) => n + r.filter((c) => c.trim() === '').length, 0);

// ¿Vale ese texto como un solo elemento de la matriz? null si si; si no, un mensaje: no puede llevar fuera de cadenas ni parentesis la marca de columna o de fila
// (en un dibujo con punto decimal, «1,5» seria dos elementos), ni dejar parentesis, corchetes o comillas sin cerrar.
export function cellProblem(text, elemCh = ',', rowCh = ';') {
  const t = text.trim();
  if (t === '') return null;
  if (splitTop(t, elemCh).length > 1) return `lleva «${elemCh}», que separa las columnas`;
  if (splitTop(t, rowCh).length > 1) return `lleva «${rowCh}», que separa las filas`;
  let d = 0, q = false;
  for (const c of t) {
    if (isQuote(c)) { q = !q; continue; }
    if (q) continue;
    if (c === '(' || c === '[' || c === '{') d++; else if (c === ')' || c === ']' || c === '}') { d--; if (d < 0) return 'cierra un paréntesis que no abrió'; }
  }
  if (q) return 'tiene una comilla sin cerrar';
  if (d !== 0) return 'tiene un paréntesis sin cerrar';
  return null;
}
// La primera celda con problema: { r, c, msg } o null.
export function gridProblem(rows, elemCh = ',', rowCh = ';') {
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) { const msg = cellProblem(rows[r][c], elemCh, rowCh); if (msg) return { r, c, msg }; }
  return null;
}

// Cambios de la rejilla (devuelven una rejilla nueva).
export const insertRow = (rows, i) => { const nc = rows[0]?.length || 1; const out = rows.map((r) => [...r]); out.splice(Math.max(0, Math.min(rows.length, i)), 0, new Array(nc).fill('')); return out; };
export const deleteRow = (rows, i) => (rows.length <= 1 ? rows.map((r) => r.map(() => '')) : rows.filter((_, k) => k !== i).map((r) => [...r]));
export const insertCol = (rows, j) => rows.map((r) => { const o = [...r]; o.splice(Math.max(0, Math.min(r.length, j)), 0, ''); return o; });
export const deleteCol = (rows, j) => (rows[0].length <= 1 ? rows.map((r) => r.map(() => '')) : rows.map((r) => r.filter((_, k) => k !== j)));

// Pegar un texto de una hoja de calculo (columnas con tabulador, filas por linea) desde la celda (r0, c0): la rejilla crece si hace falta. Con decimal «.», un valor como
// «1,5» (coma decimal de la hoja) pasa a «1.5». null si el texto es una sola celda (que el campo lo pegue normal).
export function pasteInto(rows, r0, c0, text, decimalCh = '.') {
  const lines = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n');
  const cells = lines.map((l) => l.split('\t'));
  if (cells.length === 1 && cells[0].length === 1) return null;
  // las comillas tipograficas del teclado («“ ”») pasan a rectas
  const fix = (v) => { const t = v.trim().replace(/[“”]/g, '"'); return decimalCh === '.' && /^[-+]?\d+,\d+$/.test(t) ? t.replace(',', '.') : decimalCh === ',' && /^[-+]?\d+\.\d+$/.test(t) ? t.replace('.', ',') : t; };
  const nr = Math.max(rows.length, r0 + cells.length), nc = Math.max(rows[0].length, c0 + Math.max(...cells.map((r) => r.length)));
  const out = Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => rows[i]?.[j] ?? ''));
  cells.forEach((r, i) => r.forEach((v, j) => { out[r0 + i][c0 + j] = fix(v); }));
  return out;
}

// Escribe la rejilla en el literal m de src y la alinea. Una sola fila queda en una linea; si no, una fila por linea. { src, m } con el literal nuevo (open igual; close nuevo).
export function writeMatrix(src, m, rows, elemCh = ',', rowCh = ';', whole = false, empty = '0') {
  const w = rows.map((r) => r.map((c) => (c.trim() === '' ? empty : c))); // las celdas vacias valen 0, o la cadena vacia ("") si el dibujo lo pide
  const body = w.length === 1 ? w[0].join(elemCh) : w.map((r) => r.join(elemCh)).join(rowCh + '\n');
  let out = src.slice(0, m.open + 1) + body + src.slice(m.close);
  const al = rows.length > 1 ? matrixAlign(out, m.open + 1, whole, elemCh, rowCh, true) : null;
  if (al) out = al.v;
  const close = closeOf(out, m.open);
  return { src: out, m: { open: m.open, close } };
}

// ¿El texto (la formula sin los «$$») es solo la definicion de esa matriz? Un nombre y «:» antes (o nada) y, despues, nada o una unidad («'mm», «'(N·m)»). Entonces la ventana de
// propiedades no muestra el campo «Texto»: la rejilla es su editor. Si el texto trae mas (otra formula, una salida, una explicacion), el campo se queda.
export function isMatrixOnly(src, m) {
  const before = src.slice(0, m.open), after = src.slice(m.close + 1);
  return /^\s*(?:[\p{L}_][\p{L}\p{N}_]*(?:_\([^()]*\))?\s*:\s*)?$/u.test(before) && /^\s*(?:'(?:\([^()]*\)|[^\s[\]]+))?\s*$/.test(after);
}
