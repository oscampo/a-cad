// Tablas del dibujo (doc.tables): un objeto como las graficas. Su contenido sale de expresiones que se evaluan en su lugar de la pagina:
//   src (el cuerpo: una matriz, que puede guardar otras matrices en sus celdas) y, aparte y opcionales, header (filas de arriba),
//   stubL / stubR (columnas a la izquierda y a la derecha) y footer (filas de abajo): no siempre una tabla tiene cabecera o etiquetas.
// Una celda que guarda una matriz se dibuja como sub-tabla y hereda el estilo de su celda. El tamaño sale del contenido (automatico).
// Modulo puro: sin DOM. El dibujo lo hace main.js con las primitivas de layoutText (opt.grid, ver mathlayout.js).
import { gridOf as valueGrid } from './cells.js';
import { tableCellText } from './text.js';
import { layoutText } from './mathlayout.js';
import { varsAt } from './params.js';
import { evalExpr, setAngleMode } from './expr.js';

export const TABLE_DEFAULTS = { align: 'c', border: 1, hdrBg: '#96bab5', bandBg: '', bg: '' };
const MAXC = 200; // filas y columnas que se dibujan como maximo (una matriz enorme no cuelga el dibujo)

// Color de texto legible sobre un fondo hexadecimal (negro o blanco segun su luminosidad); null si no es un hex.
export function contrastOn(bg) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(bg || ''));
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (d) => d + d) : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#000000' : '#ffffff';
}

// El resultado de evalExpr en la forma de cells.js ({ m, mi, d } y { v, im, d })
const norm = (v) => (v.cells || v.strs || v.str !== undefined || v.m ? v : v.mat ? { m: v.mat, ...(v.mi ? { mi: v.mi } : {}), ...(v.dim && v.dim.some((e) => e) ? { d: v.dim } : {}) } : { v: v.value, ...(v.im ? { im: v.im } : {}), ...(v.dim && v.dim.some((e) => e) ? { d: v.dim } : {}), r: !!v.rad });
// Valor del evaluador -> filas de celdas { text, raw } o { sub: T }; un vector es una fila (como en SMath) salvo col=true
function toCells(v, st, depth = 0) {
  const grid = valueGrid(v.obj !== undefined || v.m || v.cells || v.strs || v.str !== undefined ? v : norm(v));
  return grid.slice(0, MAXC).map((row) => row.slice(0, MAXC).map((c) => {
    if (c.obj !== undefined && depth < 6) return { sub: subTable(c.obj, st, depth + 1), al: st.align };
    return { text: tableCellText(c), raw: true, al: typeof c.v === 'number' || c.obj !== undefined ? (st.alignNum || st.align) : st.align };
  }));
}
// una sub-tabla hereda el estilo de su celda: mismo borde, color de texto y alineacion; sin fondo propio (se ve el de la celda)
function subTable(v, st, depth) {
  const rows = toCells(v, st, depth).map((cells) => ({ cells: cells.map((c) => ({ rs: 1, cs: 1, th: false, va: 'm', ...c, ...(st.col ? { col: st.col } : {}) })) }));
  return { border: st.border, ...(st.bcol ? { bcol: st.bcol } : {}), rows };
}
const wrap = (cells, o) => cells.map((c) => ({ rs: 1, cs: 1, th: false, va: 'm', ...c, ...o }));

// Arma el modelo de cuadricula de la tabla t. ev(expresion) -> valor. Devuelve { T } o { err }.
export function buildTable(t, ev) {
  const st = { ...TABLE_DEFAULTS, ...Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined && v !== '')) };
  const part = (src) => { if (!String(src ?? '').trim()) return null; try { return toCells(ev(src), st); } catch (e) { throw new Error(e.message); } };
  let body, head, footer, stubL, stubR;
  try {
    if (!String(t.src ?? '').trim()) return { err: 'Escribe la expresión de los datos, por ejemplo calendar(2026)' };
    body = part(t.src); head = part(t.header); footer = part(t.footer); stubL = part(t.stubL); stubR = part(t.stubR);
  } catch (e) { return { err: e.message }; }
  const nC = Math.max(0, ...body.map((r) => r.length)), nR = body.length;
  if ([head, footer].some((a) => a && a.some((r) => r.length > nC))) return { err: 'La cabecera o el pie tienen más columnas que los datos' };
  if ([stubL, stubR].some((a) => a && a.length > nR)) return { err: 'La columna izquierda o la derecha tienen más filas que los datos' };
  const nL = stubL ? Math.max(...stubL.map((r) => r.length)) : 0, nRr = stubR ? Math.max(...stubR.map((r) => r.length)) : 0;
  const pad = (n) => Array.from({ length: n }, () => ({ text: '', raw: true }));
  const rows = [], zone = (cells, bg, bold) => wrap(cells, { ...(bg ? { bg, col: contrastOn(bg) || undefined } : {}), b: !!bold });
  const full = (mid, rowIdx, kind) => { // una fila completa: columna izquierda + datos + columna derecha
    const bandBg = kind === 'body' && st.bandBg && rowIdx % 2 === 1 ? st.bandBg : st.bg;
    const L = kind === 'body' && stubL ? [...(stubL[rowIdx] || []), ...pad(nL - (stubL[rowIdx] || []).length)] : pad(stubL ? nL : 0);
    const R = kind === 'body' && stubR ? [...(stubR[rowIdx] || []), ...pad(nRr - (stubR[rowIdx] || []).length)] : pad(stubR ? nRr : 0);
    const D = [...mid, ...pad(nC - mid.length)];
    const hb = kind === 'body' ? bandBg : st.hdrBg;
    return [...zone(L, kind === 'body' ? st.hdrBg : hb, true), ...zone(D, kind === 'body' ? bandBg : st.hdrBg, kind !== 'body'), ...zone(R, kind === 'body' ? st.hdrBg : hb, true)];
  };
  for (const r of head || []) rows.push({ cells: full(r, 0, 'head') });
  body.forEach((r, i) => rows.push({ cells: full(r, i, 'body') }));
  for (const r of footer || []) rows.push({ cells: full(r, 0, 'foot') });
  return { T: { border: st.border, ...(st.bcol ? { bcol: st.bcol } : {}), rows } };
}

// Evalua una expresion en el lugar de la tabla en la pagina (esquina superior izquierda), como una grafica o una cota con formula.
export function evalAt(doc, top, left) {
  const clone = { ...doc, tables: undefined };
  setAngleMode(clone);
  const { vars } = varsAt(clone, top, left);
  return (src) => evalExpr(src, { vars, allowMat: true, allowCplx: true });
}

// Tabla -> { w, hh, prims } en alturas de letra, o { err }.
export function layoutTable(t, ev, measure) {
  const r = buildTable(t, ev);
  if (r.err) return { err: r.err };
  const m = layoutText('', measure, t.font || '', { grid: r.T });
  return { w: m.w, hh: m.hh, prims: m.prims };
}
