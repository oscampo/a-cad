// Tablas del dibujo (doc.tables): un objeto como las graficas. Su contenido sale de expresiones que se evaluan en su lugar de la pagina:
//   src (el cuerpo: una matriz, que puede guardar otras matrices en sus celdas) y, aparte y opcionales, header (filas de arriba),
//   stubL / stubR (columnas a la izquierda y a la derecha) y footer (filas de abajo): no siempre una tabla tiene cabecera o etiquetas.
// Una celda que guarda una matriz se dibuja como sub-tabla y hereda el estilo de su celda. El tamaño sale del contenido (automatico).
// Modulo puro: sin DOM. El dibujo lo hace main.js con las primitivas de layoutText (opt.grid, ver mathlayout.js).
import { gridOf as valueGrid } from './cells.js';
import { tableCellText } from './text.js';
import { localNum } from './locale.js';
import { layoutText } from './mathlayout.js';
import { varsAt } from './params.js';
import { evalExpr, setAngleMode } from './expr.js';

export const ZONES = ['body', 'header', 'stubL', 'stubR', 'footer'];
const HDR = '#96bab5';
// Estilo por zona. Un dibujo de la fase 0 guardaba align, hdrBg y bandBg sueltos: siguen valiendo como valores de partida.
export const ZONE_DEFAULTS = { body: { al: 'c' }, header: { al: 'c', b: true, bg: HDR }, stubL: { al: 'c', b: true, bg: HDR }, stubR: { al: 'c', b: true, bg: HDR }, footer: { al: 'c', b: true, bg: HDR } };
export const FRAME_DEFAULTS = { border: 1, inner: 'hv', padx: 0.4, pady: 0.15 };
const hasOwn = (o, k) => o && o[k] !== undefined && o[k] !== '';
export function zoneStyle(t, z) {
  const d = { ...ZONE_DEFAULTS[z] };
  if (hasOwn(t, 'align')) d.al = t.align;
  if (z !== 'body' && t.hdrBg !== undefined) d.bg = t.hdrBg || undefined;
  if (z === 'body' && hasOwn(t, 'bandBg')) d.bg2 = t.bandBg;
  return { ...d, ...(t.zones?.[z] || {}) };
}
export function frameStyle(t) {
  const f = { ...FRAME_DEFAULTS, ...(t.frame || {}) };
  if (hasOwn(t, 'border') && !t.frame?.border && t.frame?.border !== 0) f.border = Number(t.border);
  return f;
}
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
const plainNum = (c) => c.str === undefined && c.obj === undefined && !c.im && !c.d && Number.isFinite(c.v);
const cellStr = (c, z) => (z.dec != null && z.dec !== '' && plainNum(c) ? localNum(c.v.toFixed(Math.max(0, Math.min(15, Number(z.dec))))) : tableCellText(c));

// Valor del evaluador -> filas de celdas { text, raw } o { sub: T } (un vector es una fila). z: estilo de la zona; fr: el marco (la sub-tabla lo hereda)
function toCells(v, z, fr, depth = 0, sty = null, path = []) {
  const grid = valueGrid(v.obj !== undefined || v.m || v.cells || v.strs || v.str !== undefined ? v : norm(v));
  return grid.slice(0, MAXC).map((row, r) => row.slice(0, MAXC).map((c, q) => {
    if (c.obj !== undefined && depth < 6) return { sub: subTable(c.obj, z, fr, depth + 1, sty, [...path, [r + 1, q + 1]]), al: z.al };
    return { text: cellStr(c, z), raw: true, al: z.al, _c: c };
  }));
}
// una sub-tabla hereda el estilo de su celda: mismo marco, separadores, color de texto, negrita y alineacion; sin fondo propio (se ve el de la celda)
function subTable(v, z, fr, depth, sty, path) {
  const rows = toCells(v, z, fr, depth, sty, path).map((cells, i) => ({ cells: cells.map((c, j) => { const x = { rs: 1, cs: 1, th: false, va: 'm', ...c, ...(z.fg ? { col: z.fg } : {}), ...(z.b ? { b: true } : {}), ...(z.font ? { font: z.font } : {}), ...(z.k > 0 && z.k !== 1 ? { k: z.k } : {}) }; return sty && !x.sub ? sty(x, [...path, [i + 1, j + 1]]) : (delete x._c, x); }) }));
  return { border: fr.border, inb: fr.inb ?? fr.border, inner: fr.inner, padx: fr.padx, pady: fr.pady, ...(fr.bcol ? { bcol: fr.bcol } : {}), rows };
}
// celdas de una zona ya con su fondo (el texto sin color propio toma uno legible sobre el fondo)
const wrap = (cells, z, bg) => cells.map((c) => {
  const col = z.fg || (bg ? contrastOn(bg) : null);
  return { rs: 1, cs: 1, th: false, va: 'm', ...c, ...(bg ? { bg } : {}), ...(col ? { col } : {}), ...(z.b ? { b: true } : {}), ...(z.font ? { font: z.font } : {}), ...(z.k > 0 && z.k !== 1 ? { k: z.k } : {}) };
});
const keys = (s, r) => String(s).replace(/%([TSRC])/g, (_, k) => ({ T: r.src, S: `${r.R}×${r.C}`, R: r.R, C: r.C }[k]));

// Arma el modelo de cuadricula de la tabla t. ev(expresion) -> valor. Devuelve { T } o { err }.
export function buildTable(t, ev) {
  const fr = frameStyle(t), Z = Object.fromEntries(ZONES.map((z) => [z, zoneStyle(t, z)]));
  fr.inb = fr.inb ?? fr.border;
  const MAXRULE = 4000; // celdas que se prueban contra las reglas como maximo
  let ruleErr = null, tested = 0;
  const rules = (Array.isArray(t.rules) ? t.rules : []).filter((r) => String(r?.when ?? '').trim());
  // Un indice escrito con numeros fija la celda de la regla: «v_(2,2)» (sin i ni j en la regla) la limita a la sub-tabla de la posicion (2,2), y
  // «(v_(2,2))_(4,3)» (sin m ni n) a esa celda de adentro. Sin esto, «(v_(2,2))_(m,n)==…» pintaria la posicion (m,n) en todas las sub-tablas.
  const pinOf = (w) => {
    const num = '(\\d+)\\s*,\\s*(\\d+)', l0 = [...w.matchAll(new RegExp(`\\bv_\\(\\s*${num}\\s*\\)`, 'g'))].map((x) => [+x[1], +x[2]]);
    const l1 = [...w.matchAll(new RegExp(`\\(\\s*v_\\(\\s*${num}\\s*\\)\\s*\\)_\\(\\s*${num}\\s*\\)`, 'g'))].map((x) => [+x[3], +x[4]]);
    const one = (L) => (L.length && L.every((q) => q[0] === L[0][0] && q[1] === L[0][1]) ? L[0] : null); // varias posiciones distintas: se comparan celdas, no se fija ninguna
    return { p0: !/\b[ij]\b/.test(w) ? one(l0) : null, p1: !/\b[mn]\b/.test(w) ? one(l1) : null };
  };
  const pins = rules.map((r) => pinOf(String(r.when)));
  // Coordenadas que ven las reglas, con la sintaxis de la app: (i,j) en la tabla, (m,n) dentro de la sub-tabla de esa celda, (p,q) un nivel mas
  const COORD = [['i', 'j'], ['m', 'n'], ['p', 'q']];
  let V = null; // el valor completo de los datos: en una regla, v_(i,j) es la celda de la posicion actual y (v_(i,j))_(m,n) la de su sub-tabla
  // una regla que no se puede calcular en esta celda (texto con numero, indice fuera de la matriz, coordenada de un nivel que no existe) no aplica
  const skip = (e) => /cadena|texto|matriz|índice|fuera|dimensi|escalar|No reconozco «[ijmnpq]»|Se esperaba/i.test(e.message);
  const styled = (cell, path) => { // reglas y excepciones de una celda de datos; path = [[i,j], [m,n], ...] desde 1
    delete cell._c;
    const depth = path.length - 1;
    let st = null;
    const merge = (o) => { st = { ...(st || {}), ...Object.fromEntries(['bg', 'fg', 'b', 'al', 'k'].filter((k) => o[k] !== undefined && o[k] !== '').map((k) => [k, o[k]])) }; };
    if (rules.length && tested < MAXRULE) {
      tested++;
      const extra = { v: V };
      path.forEach(([a, b], l) => { if (COORD[l]) { extra[COORD[l][0]] = { v: a, r: false }; extra[COORD[l][1]] = { v: b, r: false }; } });
      for (const [n, r] of rules.entries()) {
        try {
          const pn = pins[n];
          if ((pn.p0 && (path[0][0] !== pn.p0[0] || path[0][1] !== pn.p0[1])) || (pn.p1 && (!path[1] || path[1][0] !== pn.p1[0] || path[1][1] !== pn.p1[1]))) continue; // la regla apunta a otra celda
          const res = ev(r.when, extra);
          if (Number.isFinite(res.value) && res.value !== 0) merge(r);
        } catch (e) { if (!skip(e)) ruleErr ||= `Regla ${n + 1}: ${e.message}`; }
      }
    }
    const [i, j] = path[0];
    if (depth === 0) for (const x of Array.isArray(t.cells) ? t.cells : []) if (Number(x.r) === i && Number(x.c) === j) merge(x);
    if (!st) return cell;
    const col = st.fg || (st.bg ? contrastOn(st.bg) : null) || cell.col;
    return { ...cell, ...(st.bg ? { bg: st.bg } : {}), ...(col ? { col } : {}), ...(st.b !== undefined ? { b: !!st.b } : {}), ...(st.al ? { al: st.al } : {}), ...(st.k > 0 ? { k: Number(st.k) } : {}) };
  };
  const part = (src, z) => (String(src ?? '').trim() ? toCells(ev(src), Z[z], fr) : null);
  let body, head, footer, stubL, stubR;
  try {
    if (!String(t.src ?? '').trim()) return { err: 'Escribe la expresión de los datos, por ejemplo calendar(2026)' };
    V = ev(t.src); body = toCells(V, Z.body, fr, 0, styled); head = part(t.header, 'header'); footer = part(t.footer, 'footer'); stubL = part(t.stubL, 'stubL'); stubR = part(t.stubR, 'stubR');
  } catch (e) { return { err: e.message }; }
  const maxR = Number(t.maxR) > 0 ? Math.floor(Number(t.maxR)) : 0, maxC = Number(t.maxC) > 0 ? Math.floor(Number(t.maxC)) : 0;
  const R0 = body.length, C0 = Math.max(0, ...body.map((r) => r.length));
  const cut = !!((maxR && R0 > maxR) || (maxC && C0 > maxC));
  if (maxR && R0 > maxR) body = body.slice(0, maxR);
  if (maxC) body = body.map((r) => r.slice(0, maxC));
  const nC = Math.max(0, ...body.map((r) => r.length)), nR = body.length;
  if ([head, footer].some((a) => a && a.some((r) => r.length > nC))) return { err: 'La cabecera o el pie tienen más columnas que los datos' };
  if ([stubL, stubR].some((a) => a && a.length > nR)) return { err: 'La columna izquierda o la derecha tienen más filas que los datos' };
  const nL = stubL ? Math.max(...stubL.map((r) => r.length)) : 0, nRr = stubR ? Math.max(...stubR.map((r) => r.length)) : 0;
  const pad = (n) => Array.from({ length: n }, () => ({ text: '', raw: true }));
  const fill = (a, n) => [...a, ...pad(n - a.length)];
  const rows = [];
  const full = (mid, i, kind) => {
    const body_ = kind === 'body', zm = Z[kind === 'head' ? 'header' : kind === 'foot' ? 'footer' : 'body'];
    const bgm = body_ ? ((i % 2 === 1 && zm.bg2) || zm.bg) : zm.bg;
    const L = body_ && stubL ? fill(stubL[i] || [], nL) : pad(stubL ? nL : 0), R = body_ && stubR ? fill(stubR[i] || [], nRr) : pad(stubR ? nRr : 0);
    const cornerL = body_ ? Z.stubL : zm, cornerR = body_ ? Z.stubR : zm;
    const D = wrap(fill(mid, nC), zm, bgm).map((cell, j) => (body_ ? styled(cell, [[i + 1, j + 1]]) : (delete cell._c, cell)));
    return [...wrap(L, cornerL, cornerL.bg).map((c) => (delete c._c, c)), ...D, ...wrap(R, cornerR, cornerR.bg).map((c) => (delete c._c, c))];
  };
  for (const r of head || []) rows.push({ cells: full(r, 0, 'head') });
  body.forEach((r, i) => rows.push({ cells: full(r, i, 'body') }));
  if (cut) { // se cortaron filas o columnas: una fila de puntos suspensivos lo avisa
    rows.push({ cells: wrap([{ text: `… ${R0}×${C0}`, raw: true }], Z.body, null).map((c) => ({ ...c, cs: nL + nC + nRr, al: 'c', nob: false })) });
  }
  for (const r of footer || []) rows.push({ cells: full(r, 0, 'foot') });
  if (ruleErr) return { err: ruleErr };
  const total = nL + nC + nRr, info = { src: String(t.src).trim(), R: R0, C: C0 };
  const textRow = (s, b) => ({ cells: [{ rs: 1, cs: Math.max(1, total), th: false, va: 'm', text: keys(s, info), raw: true, al: 'c', nob: true, b }] });
  if (String(t.caption ?? '').trim()) rows.unshift(textRow(t.caption, true));
  if (String(t.note ?? '').trim()) rows.push(textRow(t.note, false));
  return { T: { border: fr.border, inb: fr.inb, inner: fr.inner, padx: fr.padx, pady: fr.pady, ...(fr.bcol ? { bcol: fr.bcol } : {}), rows } };
}

// Evalua una expresion en el lugar de la tabla en la pagina (esquina superior izquierda), como una grafica o una cota con formula.
export function evalAt(doc, top, left) {
  const clone = { ...doc, tables: undefined };
  setAngleMode(clone);
  const { vars } = varsAt(clone, top, left);
  // extra (v, i, j, m, n…) solo lo ve la expresion: las funciones del dibujo que se llaman desde ella leen las variables del dibujo (una «m» o una «i» suyas no se pisan)
  return (src, extra) => evalExpr(src, { vars: extra ? { ...vars, ...extra } : vars, ...(extra ? { globals: vars } : {}), allowMat: true, allowCplx: true });
}

// Tabla -> { w, hh, prims } en alturas de letra, o { err }.
export function layoutTable(t, ev, measure) {
  const r = buildTable(t, ev);
  if (r.err) return { err: r.err };
  const m = layoutText('', measure, t.font || '', { grid: r.T });
  return { w: m.w, hh: m.hh, prims: m.prims };
}
