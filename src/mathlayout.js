// Matematica en los textos: «$formula$» (en linea) y «$$formula$$» (en bloque, una ecuacion por linea), escritas en AsciiMath.
// Sin DOM: la formula se reparte en cajas y sale como una lista de primitivas (texto y trazos) que el lienzo y las exportaciones dibujan igual.
// Unidades: em (altura de texto 1). En una caja: x a la derecha desde su borde, y hacia ABAJO desde su linea base (a: alto sobre ella, d: bajo ella).
import { parse } from './asciimath.js';
import { runsOf } from './tvars.js';
import { hasMd, mdInline, mdBlock, H_SIZE, calloutOf, LINK_COLOR, MUTED_COLOR } from './markdown.js';
import { iconStrokes } from './iconpaths.js';
import { hasSyms, splitSyms, symOps, symAdvance } from './symbols.js';

// Icono en un texto (![Linea](icon:line)): ocupa ICON_W de ancho (en alturas de letra), se dibuja en un cuadro de ICON_BOX centrado,
// con su borde de arriba ICON_TOP por encima de la linea base.
const ICON_W = 1.15, ICON_BOX = 0.95, ICON_TOP = 0.78;
// Marcas de formula dentro de un bloque de codigo (solo las pone un script abierto, ver scriptShown en text.js): MC0 formula MC1.
export const MC0 = '', MC1 = '';
const MC_RE = /([^]*)/;
const noIT = (s) => s.replace(/[\uE000\uE001]/g, ''); // las marcas de cursiva no van a la formula; las de vector (VB0/VB1) si

const MF = 'serif'; // fuente de la formula (claves de FONTS en text.js)
const AXIS = 0.26; // altura del eje (barra de fraccion, signo menos) sobre la linea base

export const hasMath = (s) => typeof s === 'string' && s.includes('$');

// ---- reparto del texto en tramos ----
// «\$» es un signo de pesos literal. «$$...$$» (puede abarcar lineas) o «$...$» (una sola linea; sin espacio tras el de apertura ni antes
// del de cierre, y el de cierre sin una cifra detras: «cuesta $5 y $6» no es una formula, como en pandoc). Un «$$» sin cierre queda tal cual con ⚠.
export function splitMath(s) {
  const out = [];
  let buf = '', raw = '', i = 0;
  const n = s.length;
  const flush = () => { if (buf || raw) { out.push({ t: 'txt', s: buf, raw }); buf = ''; raw = ''; } };
  const closeBlock = (from) => { let j = s.indexOf('$$', from); while (j > 0 && s[j - 1] === '\\') j = s.indexOf('$$', j + 2); return j; };
  const closeInline = (from) => {
    if (from >= n || /\s/.test(s[from])) return -1;
    for (let j = from; j < n; j++) {
      const ch = s[j];
      if (ch === '\n') return -1;
      if (ch === '\\' && s[j + 1] === '$') { j++; continue; }
      if (ch === '$' && !/\s/.test(s[j - 1]) && !/\d/.test(s[j + 1] ?? '')) return j;
    }
    return -1;
  };
  while (i < n) {
    const ch = s[i];
    if (ch === '\\' && s[i + 1] === '$') { buf += '$'; raw += '\\$'; i += 2; continue; }
    if (ch === '$') {
      if (s[i + 1] === '$') {
        const j = closeBlock(i + 2);
        if (j >= 0) { flush(); out.push({ t: 'math', src: s.slice(i + 2, j), disp: true }); i = j + 2; continue; }
        buf += '$$⚠'; raw += '$$'; i += 2; continue;
      }
      const j = closeInline(i + 1);
      if (j >= 0) { flush(); out.push({ t: 'math', src: s.slice(i + 1, j), disp: false }); i = j + 1; continue; }
    }
    buf += ch; raw += ch; i++;
  }
  flush();
  return out;
}

// ---- cajas ----
const XH = /^[acemnorsuvwxzαειμνοπρστυω]+$/; // solo altura de x
const DESC = /[gjpqyβγζμξρφχψ,;∫∑∏∮]/;
const BR = /^[()[\]{}|‖⟨⟩⌊⌋⌈⌉]$/;
// Alfabetos matematicos (negrita doble «bbb», caligrafico «cc», gotico «fr») por codigo Unicode; algunas letras viven aparte.
const ALPHA = {
  bbb: { up: 0x1d538, lo: 0x1d552, dg: 0x1d7d8, ex: { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' } },
  cc: { up: 0x1d49c, lo: 0x1d4b6, ex: { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' } },
  fr: { up: 0x1d504, lo: 0x1d51e, ex: { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' } },
};
function alphaMap(s, k) {
  const m = ALPHA[k];
  return [...s].map((ch) => {
    if (m.ex[ch]) return m.ex[ch];
    if (/[A-Z]/.test(ch)) return String.fromCodePoint(m.up + ch.charCodeAt(0) - 65);
    if (/[a-z]/.test(ch)) return String.fromCodePoint(m.lo + ch.charCodeAt(0) - 97);
    if (m.dg && /\d/.test(ch)) return String.fromCodePoint(m.dg + ch.charCodeAt(0) - 48);
    return ch;
  }).join('');
}
function glyph(ctx, s, it = false, sz = ctx.sz) {
  if (ctx.alpha) s = alphaMap(s, ctx.alpha);
  if (ctx.upright) it = false;
  const font = ctx.fam ?? MF, br = BR.test(s); // fam '' es la fuente de la interfaz (una cota sin fuente propia)
  const a = XH.test(s) ? 0.46 : br ? 0.75 : 0.7;
  const d = br ? 0.25 : DESC.test(s) ? 0.22 : 0;
  const w = ctx.measure(s, font, it) * sz * (ctx.bold ? 1.06 : 1);
  return { w, a: a * sz, d: d * sz, ops: s ? [{ k: 't', s, x: 0, y: 0, sz, w, it, font, ...(ctx.bold ? { bold: true } : {}) }] : [] };
}
const shift = (ops, dx, dy) => ops.map((o) => (o.k === 't' ? { ...o, x: o.x + dx, y: o.y + dy } : { ...o, pts: o.pts.map(([x, y]) => [x + dx, y + dy]) }));
const pad = (b, l, r) => ({ ...b, w: b.w + l + r, ops: shift(b.ops, l, 0) });
const stroke = (pts, lw) => ({ k: 'p', pts, lw });

function layRow(n, ctx) {
  let x = 0, a = 0, d = 0, prev = 'start';
  const ops = [];
  for (const c of n.c) {
    const b = lay(c, ctx, prev);
    ops.push(...shift(b.ops, x, 0));
    x += b.w; a = Math.max(a, b.a); d = Math.max(d, b.d);
    prev = b.kind || 'ord';
  }
  return { w: x, a, d, ops };
}

function frac(n, ctx) {
  const sz = ctx.sz, cs = { ...ctx, sz: ctx.disp ? sz : Math.max(0.5, sz * 0.8), disp: false };
  const N = lay(n.a, cs), D = lay(n.b, cs);
  const bar = 0.045 * sz, gap = 0.1 * sz, edge = 0.06 * sz;
  const w = Math.max(N.w, D.w) + 2 * edge, ax = AXIS * sz;
  // Puntal fijo (como TeX): la posicion de numerador y denominador no depende de si llevan solo letras bajas («x») o cifras y mayusculas.
  const nd = Math.max(N.d, 0.22 * cs.sz), da = Math.max(D.a, 0.7 * cs.sz);
  const yn = -ax - bar / 2 - gap - nd, yd = -ax + bar / 2 + gap + da;
  // ./ (elemento a elemento): un punto antes de la raya, a su altura (el «⋅» del producto ya va sobre el eje)
  const dot = n.ew ? glyph({ ...ctx, alpha: null, upright: true }, '⋅') : null, x0 = dot ? dot.w * 0.95 : 0;
  return {
    w: w + x0, a: ax + bar / 2 + gap + nd + N.a, d: -ax + bar / 2 + gap + da + D.d,
    ops: [...(dot ? shift(dot.ops, -dot.w * 0.1, 0) : []), ...shift(N.ops, x0 + (w - N.w) / 2, yn), stroke([[x0, -ax], [x0 + w, -ax]], bar), ...shift(D.ops, x0 + (w - D.w) / 2, yd)],
  };
}

function scripts(B, S, U, ctx) {
  const sz = ctx.sz;
  let up = 0, dn = 0;
  if (S) up = Math.max(0.38 * sz, B.a - 0.28 * sz, S.d + 0.25 * sz);
  if (U) dn = Math.max(0.16 * sz, B.d + 0.1 * sz, U.a - 0.4 * sz);
  if (S && U) { const def = 0.2 * sz - ((up - S.d) - (U.a - dn)); if (def > 0) { up += def / 2; dn += def / 2; } }
  const x = B.w + 0.03 * sz;
  return {
    w: x + Math.max(S?.w || 0, U?.w || 0), a: Math.max(B.a, S ? up + S.a : 0), d: Math.max(B.d, U ? dn + U.d : 0),
    ops: [...B.ops, ...(S ? shift(S.ops, x, -up) : []), ...(U ? shift(U.ops, x, dn) : [])],
  };
}

function sqrt(n, ctx) {
  const sz = ctx.sz, B = lay(n.body, ctx), lw = 0.04 * sz, gap = 0.1 * sz;
  const yt = -(B.a + gap), yb = B.d + 0.03 * sz, H = yb - yt;
  const I = n.idx ? lay(n.idx, { ...ctx, sz: Math.max(0.5, sz * 0.6), disp: false }) : null;
  const sh = I ? Math.max(0, I.w - 0.2 * sz) : 0, rw = 0.45 * sz;
  const x0 = sh, x1 = sh + rw, w = x1 + B.w + 0.05 * sz;
  const ops = [
    stroke([[x0, yb - 0.42 * H], [x0 + 0.1 * sz, yb - 0.47 * H], [x0 + 0.27 * sz, yb], [x1, yt], [w, yt]], lw),
    ...shift(B.ops, x1, 0),
  ];
  if (I) ops.push(...shift(I.ops, 0, yb - 0.55 * H));
  return { w, a: B.a + gap + lw, d: B.d + 0.03 * sz, ops };
}

// Un cierre «:}» o un abre «{:» no se dibujan.
const stretchy = new Set(['(', ')', '[', ']', '{', '}', '|', '‖', '⟨', '⟩', '⌊', '⌋', '⌈', '⌉']);
const CLOSERS = new Set([')', ']', '}', '⟩', '⌋', '⌉']);
function bracketOps(ch, bw, cy, hh, lw) {
  const top = cy - hh, bot = cy + hh, right = CLOSERS.has(ch);
  const mir = (pts) => (right ? pts.map(([x, y]) => [bw - x, y]) : pts);
  if (ch === '(' || ch === ')') {
    const pts = [];
    for (let k = 0; k <= 16; k++) { const u = (k / 16) * 2 - 1; pts.push([bw * (0.55 * u * u + 0.45 * u ** 4), cy + u * hh]); }
    return [stroke(mir(pts), lw)];
  }
  if (ch === '[' || ch === ']') return [stroke(mir([[bw, top], [0.1 * bw, top], [0.1 * bw, bot], [bw, bot]]), lw)];
  if (ch === '⌊' || ch === '⌋') return [stroke(mir([[0.1 * bw, top], [0.1 * bw, bot], [bw, bot]]), lw)];
  if (ch === '⌈' || ch === '⌉') return [stroke(mir([[bw, top], [0.1 * bw, top], [0.1 * bw, bot]]), lw)];
  if (ch === '⟨' || ch === '⟩') return [stroke(mir([[bw, top], [0.1 * bw, cy], [bw, bot]]), lw)];
  if (ch === '{' || ch === '}') {
    const r = bw * 0.5;
    return [stroke(mir([[bw, top], [0.62 * bw, top + 0.3 * r], [0.5 * bw, top + r], [0.5 * bw, cy - r], [0.3 * bw, cy - 0.3 * r], [0, cy], [0.3 * bw, cy + 0.3 * r], [0.5 * bw, cy + r], [0.5 * bw, bot - r], [0.62 * bw, bot - 0.3 * r], [bw, bot]]), lw)];
  }
  if (ch === '|') return [stroke([[bw / 2, top], [bw / 2, bot]], lw)];
  if (ch === '‖') return [stroke([[bw * 0.25, top], [bw * 0.25, bot]], lw), stroke([[bw * 0.75, top], [bw * 0.75, bot]], lw)];
  return [];
}
const bracketW = (ch, sz, hh) => ({ '(': 0.12 * sz + 0.03 * hh, ')': 0.12 * sz + 0.03 * hh, '[': 0.12 * sz, ']': 0.12 * sz, '{': 0.2 * sz + 0.04 * hh, '}': 0.2 * sz + 0.04 * hh, '|': 0.08 * sz, '‖': 0.16 * sz,
  '⟨': 0.16 * sz, '⟩': 0.16 * sz, '⌊': 0.12 * sz, '⌋': 0.12 * sz, '⌈': 0.12 * sz, '⌉': 0.12 * sz }[ch] || 0);

// Rodea la caja B con los signos l y r (cadenas; '' = ninguno). Si B es mas alta que una linea (o force), los signos se dibujan como trazos del alto de B.
function wrap(B, l, r, ctx, force) {
  const sz = ctx.sz, lw = 0.045 * sz, m = 0.04 * sz;
  l = l === '{:' ? '' : l || ''; r = r === ':}' ? '' : r || '';
  if (!(force || B.a + B.d > 1.12 * sz) || (!stretchy.has(l) && !stretchy.has(r))) { // tamano natural: los signos son letras de la fuente
    const L = l ? glyph(ctx, l) : { w: 0, a: 0, d: 0, ops: [] }, R = r ? glyph(ctx, r) : { w: 0, a: 0, d: 0, ops: [] };
    return { w: L.w + B.w + R.w, a: Math.max(L.a, B.a, R.a), d: Math.max(L.d, B.d, R.d), ops: [...L.ops, ...shift(B.ops, L.w, 0), ...shift(R.ops, L.w + B.w, 0)] };
  }
  const ax = AXIS * sz, hh = Math.max(B.a - ax, B.d + ax) + 0.06 * sz, cy = -ax;
  const lwid = l ? bracketW(l, sz, hh) : 0, rwid = r ? bracketW(r, sz, hh) : 0;
  const bx = lwid + (l ? m : 0), rx = bx + B.w + (r ? m : 0);
  return {
    w: rx + rwid, a: ax + hh, d: hh - ax,
    ops: [...(l ? bracketOps(l, lwid, cy, hh, lw) : []), ...shift(B.ops, bx, 0), ...(r ? shift(bracketOps(r, rwid, cy, hh, lw), rx, 0) : [])],
  };
}
const group = (n, ctx) => wrap(lay(n.body, ctx), n.l, n.r, ctx, false);

// Matriz: columnas centradas, filas con puntal; lineas verticales en las columnas «|» (matriz aumentada); los signos crecen con su alto.
function matrix(n, ctx) {
  const sz = ctx.sz, cs = { ...ctx, disp: false };
  const cells = n.rows.map((r) => r.map((c) => lay(c, cs)));
  const nc = cells[0].length, colW = Array.from({ length: nc }, (_, k) => Math.max(...cells.map((r) => r[k].w)));
  const rowA = cells.map((r) => Math.max(0.7 * sz, ...r.map((c) => c.a))), rowD = cells.map((r) => Math.max(0.22 * sz, ...r.map((c) => c.d)));
  const gapX = (n.rows.length === 1 ? 0.55 : 0.8) * sz, gapY = 0.28 * sz, ax = AXIS * sz;
  const xs = []; let x = 0;
  colW.forEach((w, k) => { xs.push(x); x += w + (k < nc - 1 ? gapX : 0); });
  const W = x;
  const ys = []; let y = 0;
  rowA.forEach((a, i) => { y += a; ys.push(y); y += rowD[i] + (i < rowA.length - 1 ? gapY : 0); });
  const H = y, top = -ax - H / 2;
  const ops = [];
  cells.forEach((r, i) => r.forEach((c, k) => ops.push(...shift(c.ops, xs[k] + (colW[k] - c.w) / 2, top + ys[i]))));
  for (const b of n.bars) { const bx = b === 0 ? -gapX / 2 : b >= nc ? W + gapX / 2 : xs[b] - gapX / 2; ops.push(stroke([[bx, top], [bx, top + H]], 0.04 * sz)); }
  const body = { w: W, a: ax + H / 2, d: H / 2 - ax, ops };
  return wrap(body, n.l, n.r, ctx, n.rows.length > 1);
}

const BIG = { sum: '∑', prod: '∏', int: '∫', oint: '∮', bigwedge: '⋀', bigvee: '⋁', bigcap: '⋂', bigcup: '⋃' };
function big(n, ctx) {
  const sz = ctx.sz, side = n.s === 'int' || n.s === 'oint';
  let G;
  if (n.s === 'lim') { G = glyph({ ...ctx, upright: true }, 'lim'); G.w += 0.1 * sz; } else {
    const k = ctx.disp ? 1.35 : 1.0;
    G = glyph(ctx, BIG[n.s], false, sz * k);
    G.a = (side ? 0.8 : 0.75) * k * sz; G.d = (side ? 0.3 : 0.2) * k * sz;
    G.w += 0.08 * sz;
  }
  const sc = { ...ctx, sz: Math.max(0.5, sz * 0.7), disp: false };
  const S = n.sup ? lay(n.sup, sc) : null, U = n.sub ? lay(n.sub, sc) : null;
  G.kind = 'ord';
  if (!S && !U) return G;
  if (ctx.disp && !side) { // limites encima y debajo
    const gap = 0.1 * sz, w = Math.max(G.w, S?.w || 0, U?.w || 0);
    const ops = [...shift(G.ops, (w - G.w) / 2, 0)];
    let a = G.a, d = G.d;
    if (S) { ops.push(...shift(S.ops, (w - S.w) / 2, -(G.a + gap + S.d))); a = G.a + gap + S.d + S.a; }
    if (U) { ops.push(...shift(U.ops, (w - U.w) / 2, G.d + gap + U.a)); d = G.d + gap + U.a + U.d; }
    return { w, a, d, ops, kind: 'ord' };
  }
  return { ...scripts(G, S, U, ctx), kind: 'ord' };
}

// Una anotacion (caja A) centrada encima (up) o debajo de la caja B.
function annotate(B, A, up, gap, ctx) {
  const w = Math.max(B.w, A.w), ops = shift(B.ops, (w - B.w) / 2, 0);
  if (up) { ops.push(...shift(A.ops, (w - A.w) / 2, -(B.a + gap + A.d))); return { w, a: B.a + gap + A.d + A.a, d: B.d, ops }; }
  ops.push(...shift(A.ops, (w - A.w) / 2, B.d + gap + A.a));
  return { w, a: B.a, d: B.d + gap + A.a + A.d, ops };
}
function stack(n, ctx) {
  const sz = ctx.sz, B = lay(n.base, ctx), A = lay(n.top, { ...ctx, sz: Math.max(0.5, sz * 0.7), disp: false });
  return annotate(B, A, n.k === 'over', 0.06 * sz, ctx);
}

// Llave horizontal debajo («ubrace») o encima («obrace») de una expresion, con una anotacion opcional.
function brace(n, ctx) {
  const sz = ctx.sz, B = lay(n.body, ctx), lw = 0.04 * sz, h = 0.12 * sz, r = Math.min(0.15 * sz, B.w / 4), under = n.k === 'u';
  const y0 = under ? B.d + 0.08 * sz : -(B.a + 0.08 * sz), s = under ? 1 : -1, w = B.w, ops = [...B.ops];
  ops.push(stroke([[0, y0], [r, y0 + s * h], [w / 2 - r, y0 + s * h], [w / 2, y0 + s * 2 * h], [w / 2 + r, y0 + s * h], [w - r, y0 + s * h], [w, y0]], lw));
  const lab = under ? n.sub : n.sup;
  let R = { w, a: under ? B.a : B.a + 0.08 * sz + 2 * h, d: under ? B.d + 0.08 * sz + 2 * h : B.d, ops };
  if (lab) R = annotate(R, lay(lab, { ...ctx, sz: Math.max(0.5, sz * 0.7), disp: false }), !under, 0.04 * sz, ctx);
  return R;
}

function accent(n, ctx) {
  const sz = ctx.sz, B = lay(n.body, ctx), lw = 0.04 * sz, y = -(B.a + 0.06 * sz), cx = B.w / 2, w = B.w;
  let ops = [], a = B.a + 0.2 * sz, d = B.d;
  switch (n.k) {
    case 'hat': ops = [stroke([[cx - 0.13 * sz, y], [cx, y - 0.12 * sz], [cx + 0.13 * sz, y]], lw)]; break;
    case 'bar': ops = [stroke([[0, y - 0.04 * sz], [w, y - 0.04 * sz]], lw)]; break;
    case 'vec': ops = [stroke([[0, y - 0.05 * sz], [w, y - 0.05 * sz]], lw), stroke([[w - 0.1 * sz, y - 0.1 * sz], [w, y - 0.05 * sz], [w - 0.1 * sz, y]], lw)]; break;
    case 'tilde': { const p = []; for (let k = 0; k <= 12; k++) p.push([cx - 0.15 * sz + (0.3 * sz * k) / 12, y - 0.07 * sz - 0.04 * sz * Math.sin((k / 12) * 2 * Math.PI)]); ops = [stroke(p, lw)]; break; }
    case 'dot': ops = [stroke([[cx, y - 0.04 * sz], [cx + 0.001, y - 0.04 * sz]], 0.08 * sz)]; break;
    case 'ddot': ops = [stroke([[cx - 0.07 * sz, y - 0.04 * sz], [cx - 0.069 * sz, y - 0.04 * sz]], 0.08 * sz), stroke([[cx + 0.07 * sz, y - 0.04 * sz], [cx + 0.071 * sz, y - 0.04 * sz]], 0.08 * sz)]; break;
    case 'ul': ops = [stroke([[0, B.d + 0.07 * sz], [w, B.d + 0.07 * sz]], lw)]; a = B.a; d = B.d + 0.1 * sz; break;
    case 'arc': { const p = []; for (let k = 0; k <= 16; k++) { const u = k / 16; p.push([u * w, y - 0.04 * sz - 0.1 * sz * Math.sin(u * Math.PI)]); } ops = [stroke(p, lw)]; break; }
    case 'cancel': ops = [stroke([[-0.07 * sz, B.d + 0.08 * sz], [w + 0.07 * sz, -(B.a + 0.08 * sz)]], lw)]; a = B.a + 0.08 * sz; d = B.d + 0.08 * sz; break;
    default: break;
  }
  return { w, a, d, ops: [...B.ops, ...ops] };
}

const OPPAD = { bin: 0.2, rel: 0.26, ord: 0, punct: 0, word: 0.3 };
const FONTS_CTX = { bb: { bold: true, upright: true }, tt: { fam: 'mono', upright: true }, sf: { fam: 'sans', upright: true }, bbb: { alpha: 'bbb' }, cc: { alpha: 'cc' }, fr: { alpha: 'fr' } };
function lay(n, ctx, prev = 'start') {
  const sz = ctx.sz;
  switch (n.t) {
    case 'row': return layRow(n, ctx);
    case 'n': case 'sym': case 'txt': return glyph(ctx, n.s, false);
    case 'v': return glyph(ctx, n.s, true);
    case 'fn': return pad(glyph({ ...ctx, upright: true }, n.s, false), 0, 0.12 * sz);
    case 'space': return { w: n.w * sz, a: 0, d: 0, ops: [] };
    case 'o': {
      let k = n.k;
      if (k === 'bin' && ['start', 'bin', 'rel', 'open', 'punct'].includes(prev)) k = 'ord'; // «-x»: menos unario, sin espacios
      const g = glyph({ ...ctx, upright: true }, n.s, false), p = (sz >= 0.99 ? OPPAD[k] : OPPAD[k] / 2) * sz;
      return { ...(k === 'punct' ? pad(g, 0, 0.15 * sz) : pad(g, p, p)), kind: k };
    }
    case 'frac': return frac(n, ctx);
    case 'ss': {
      const B = lay(n.base, ctx), sc = { ...ctx, sz: Math.max(0.5, sz * 0.7), disp: false };
      return scripts(B, n.sup ? lay(n.sup, sc) : null, n.sub ? lay(n.sub, sc) : null, ctx);
    }
    case 'sqrt': return sqrt(n, ctx);
    case 'group': return group(n, ctx);
    case 'mat': return matrix(n, ctx);
    case 'big': return big(n, ctx);
    case 'acc': return accent(n, ctx);
    case 'brace': return brace(n, ctx);
    case 'stack': return stack(n, ctx);
    case 'font': return lay(n.body, { ...ctx, ...FONTS_CTX[n.k] });
    case 'color': {
      const B = lay(n.body, ctx);
      return n.col ? { ...B, ops: B.ops.map((o) => ({ ...o, col: o.col ?? n.col })) } : B;
    }
    default: return { w: 0, a: 0, d: 0, ops: [] };
  }
}

// Una formula AsciiMath -> caja { w, a, d, ops }. disp: en bloque (fracciones y sumatorias a tamano pleno).
// fam: la fuente de la formula (las cotas usan la suya); sin ella, la de las ecuaciones (MF).
export function layoutMath(src, disp, measure, fam) {
  const ctx = { measure, sz: 1, disp, ...(fam !== undefined ? { fam } : {}) };
  try { return layRow(parse(src), ctx); } catch (e) { return layRow({ c: [{ t: 'txt', s: String(src) + ' ⚠' }] }, ctx); }
}


// ---- texto completo ----
// Devuelve { w, hh, prims } en unidades de altura de texto, con el origen en la esquina superior izquierda de la caja (y hacia abajo):
//  { k:'t', s, x, y, sz, it, font, bold?, col? } (y = linea base) y { k:'p', pts:[[x,y]...], lw, col? } (trazo abierto).
// Las lineas sin formulas conservan su altura de siempre (1.2); las que llevan formulas crecen lo que necesiten.
// opt.reflow: el texto va en una pagina (con opt.maxW, el ancho hasta el margen: una linea que no cabe se parte en los espacios).
// Cada salto de linea es siempre un salto de linea (ver joinLines).
const CACHE = new WeakMap();
// Simbolos de taladro (\u2300 \u21A7 \u2334 \u2335) dentro de un texto: ocupan su ancho vectorial (por la altura de las cifras, 0,72 de la letra), no el del glifo de la fuente.
const SYM_H = 0.72, SYM_MEAS = new WeakMap();
const symMeasure = (m) => { let w = SYM_MEAS.get(m); if (!w) { w = (s, f, it) => (hasSyms(s) ? splitSyms(s).reduce((a, g) => a + (g.sym ? symAdvance(g.sym, SYM_H) : m(g.s, f, it)), 0) : m(s, f, it)); SYM_MEAS.set(m, w); } return w; };
// Trazos del simbolo en el sistema del layout (y hacia abajo): centrado en cx, a la altura media de las cifras sobre la linea base
function symPrims(sym, cx, base, sz, col) {
  const H = SYM_H * sz, o = symOps(sym, H), lw = o.lwf * H, cy = base - H / 2, out = [];
  for (const op of o.ops) {
    const pts = op.c ? Array.from({ length: 25 }, (_, i) => [cx + op.c[0] + op.c[2] * Math.cos((i * Math.PI) / 12), cy - op.c[1] + op.c[2] * Math.sin((i * Math.PI) / 12)]) : op.l.map(([x, y]) => [cx + x, cy - y]);
    out.push({ k: 'p', pts, lw, ...(col ? { col } : {}) });
  }
  return out;
}
// ---- marco de tolerancia: «\frame{celda | celda | ...}» ----
// Cada celda lleva texto y simbolos (\nombre o su caracter); una celda sola es una cota teoricamente exacta o un datum. Alto del marco 2H
// y celdas con H/2 de margen a cada lado, con H la altura de las cifras (ISO 1101). El cuadro es una caja en linea, como una formula.
const FRAME_TAG = '\\frame{';
export const hasFrame = (s) => typeof s === 'string' && s.includes(FRAME_TAG);
// Los «\frame{...}» de una linea: [{ a, b, src }] (a..b es todo el cierre incluido). Las llaves de adentro se emparejan; «\\frame» (barra escapada) no cuenta.
export function frameSpans(s) {
  const out = [];
  for (let i = s.indexOf(FRAME_TAG); i >= 0; i = s.indexOf(FRAME_TAG, i + 1)) {
    if (s[i - 1] === '\\') continue;
    let d = 1, j = i + FRAME_TAG.length;
    for (; j < s.length && d; j++) { if (s[j] === '{') d++; else if (s[j] === '}') d--; }
    if (d) break; // sin cierre: queda como texto
    out.push({ a: i, b: j, src: s.slice(i + FRAME_TAG.length, j - 1) });
    i = j - 1;
  }
  return out;
}
// Las celdas de un marco: se parten en las barras «|» de primer nivel
export function frameCells(src) {
  const out = []; let d = 0, from = 0;
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '{') d++; else if (src[i] === '}') d--; else if (src[i] === '|' && !d) { out.push(src.slice(from, i)); from = i + 1; }
  }
  out.push(src.slice(from));
  return out.map((c) => c.trim());
}
function layoutFrame(src, measure, font) {
  const H = SYM_H, pad = H / 2, lw = 0.07, cy = -H / 2, top = cy - H, bot = cy + H, ops = [];
  let x = 0;
  const cells = frameCells(src);
  cells.forEach((c, k) => {
    let px = x + pad;
    for (const g of c ? splitSyms(c) : []) {
      if (g.sym) { const adv = symAdvance(g.sym, H); ops.push(...symPrims(g.sym, px + adv / 2, 0, 1)); px += adv; }
      else { const w = measure(g.s, font, false); ops.push({ k: 't', s: g.s, x: px, y: 0, sz: 1, w, it: false, font }); px += w; }
    }
    x = px + pad;
    if (k < cells.length - 1) ops.push({ k: 'p', pts: [[x, top], [x, bot]], lw });
  });
  ops.push({ k: 'p', pts: [[0, top], [x, top], [x, bot], [0, bot], [0, top]], lw });
  return pad_(shiftOps(ops, 0.08), x, 0.16);
}
const shiftOps = (ops, dx) => ops.map((o) => (o.k === 't' ? { ...o, x: o.x + dx } : { ...o, pts: o.pts.map(([x, y]) => [x + dx, y]) }));
const pad_ = (ops, w, gap) => ({ w: w + gap, a: 1.5 * SYM_H, d: 0.5 * SYM_H, ops });
export function layoutText(text, measure0, font, opt = {}) {
  const measure = symMeasure(measure0);
  let m = CACHE.get(measure0);
  if (!m) { m = new Map(); CACHE.set(measure0, m); }
  const key = (font || '') + '\u0001' + (opt.mathFont !== undefined ? 'f' + opt.mathFont : '') + '\u0001' + (opt.reflow ? 'r' : '') + (opt.maxW > 0 ? Math.round(opt.maxW * 100) : '') + '\u0001' + (opt.grid ? JSON.stringify(opt.grid) : text);
  let r = m.get(key);
  if (!r) { if (m.size > 300) m.clear(); r = compute(text, measure, font, opt); m.set(key, r); }
  return r;
}

// cuantos «$$» sin escapar tiene una linea (si es impar, abre o cierra una formula en bloque)
const countDD = (ln) => { let n = 0; for (let i = ln.indexOf('$$'); i >= 0; i = ln.indexOf('$$', i + 2)) if (ln[i - 1] !== '\\') n++; return n; };
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const DELIM = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const INDENT = /^(?: {4}|\t)/;
const isList = (ln) => /^ *(?:[-*+]|\d+[.)]) /.test(ln);
const hardEnd = (ln) => /(?:^|[^\\])(?:\\\\)*\\$/.test(ln); // termina en «\» sin escapar

// Celdas de una fila de tabla: separadas por «|» fuera de `codigo` y de $formulas$; «\|» es una barra dentro de la celda.
export function tableCells(ln) {
  let s = ln.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const out = [];
  let cur = '', q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
    if ((c === '`' || c === '$') && s[i - 1] !== '\\') { if (q === c) q = null; else if (!q) q = c; }
    if (c === '|' && !q) { out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  out.push(cur.trim());
  return out;
}

// Reparte el texto en bloques: { t:'md', lines } (parrafos, listas, citas, titulos y formulas), { t:'code', lines } (cercado con ``` o
// ~~~, o sangrado con 4 espacios tras una linea en blanco) y { t:'table', head, al, body }. Quita los comentarios <!-- -->, las
// definiciones de enlaces «[ref]: url» (van a refs) y las de notas al pie «[^id]: texto» (van a notes; las lineas que siguen con
// sangria son parte de la nota). «Texto» seguido de una linea «===» es un titulo; «---» bajo un texto es siempre una raya (no un
// titulo), porque asi se usa en los dibujos.
function blocks(text) {
  const refs = new Map(), notes = new Map(), chunks = [];
  const lines = text.replace(/<!--[\s\S]*?-->/g, '\u0000').split('\n').filter((l) => !/^[ \t]*\u0000[\s\u0000]*$/.test(l)).map((l) => l.replace(/\u0000/g, ''));
  let md = [], inMath = false, lastNB = '';
  const flush = () => { if (md.length) { chunks.push({ t: 'md', lines: md }); md = []; } };
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (inMath) { md.push(ln); if (countDD(ln) % 2) inMath = false; continue; }
    let m = FENCE.exec(ln);
    if (m && !(m[1][0] === '`' && m[2].includes('`'))) {
      const body = [];
      let j = i + 1;
      for (; j < lines.length; j++) { const e = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(lines[j]); if (e && e[1][0] === m[1][0] && e[1].length >= m[1].length) break; body.push(lines[j]); }
      flush(); chunks.push({ t: 'code', lines: body }); i = j; lastNB = ''; continue;
    }
    if (/^[ \t]*<table[\s>]/i.test(ln)) { // una tabla HTML: hasta la linea que contiene </table>
      let j = i;
      while (j < lines.length && !/<\/table\s*>/i.test(lines[j])) j++;
      flush(); chunks.push({ t: 'html', src: lines.slice(i, j + 1).join('\n') }); i = j; lastNB = ''; continue;
    }
    if (ln.includes('|') && lines[i + 1]?.includes('|') && DELIM.test(lines[i + 1])) {
      const head = tableCells(ln), al = tableCells(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'c' : /-:$/.test(c) ? 'r' : 'l'));
      if (head.length === al.length) {
        const body = [];
        let j = i + 2;
        for (; j < lines.length && lines[j].trim() && lines[j].includes('|'); j++) body.push(tableCells(lines[j]));
        flush(); chunks.push({ t: 'table', head, al, body }); i = j - 1; lastNB = ''; continue;
      }
    }
    m = /^ {0,3}\[\^([^\]\s]+)\]:[ \t]?(.*)$/.exec(ln);
    if (m) { let s = m[2]; while (i + 1 < lines.length && /^(?: {2,}|\t)\S/.test(lines[i + 1])) s += ' ' + lines[++i].trim(); notes.set(m[1], s); continue; }
    m = /^ {0,3}\[([^\]^][^\]]*)\]:[ \t]*<?([^\s<>]+)>?(?:[ \t]+(?:"[^"]*"|'[^']*'|\([^)]*\)))?[ \t]*$/.exec(ln);
    if (m) { refs.set(m[1].toLowerCase(), m[2]); continue; }
    if (INDENT.test(ln) && ln.trim() && !isList(ln) && (i === 0 || !lines[i - 1].trim()) && !isList(lastNB)) {
      const body = [];
      let j = i;
      while (j < lines.length) {
        if (INDENT.test(lines[j]) || (!lines[j].trim() && lines.slice(j).find((l) => l.trim())?.match(INDENT))) { body.push(lines[j].replace(INDENT, '')); j++; } else break;
      }
      while (body.length && !body.at(-1).trim()) { body.pop(); j--; }
      flush(); chunks.push({ t: 'code', lines: body }); i = j - 1; lastNB = ''; continue;
    }
    if (/^=+[ \t]*$/.test(ln) && md.length && md.at(-1).trim() && mdBlock(md.at(-1)).kind === 'p' && !countDD(md.at(-1))) { md[md.length - 1] = '# ' + md.at(-1).trim(); continue; }
    md.push(ln);
    if (ln.trim()) lastNB = ln;
    if (countDD(ln) % 2) inMath = true;
  }
  flush();
  return { chunks, refs, notes };
}

// Saltos de linea de un bloque de Markdown: cada salto de linea es un salto de linea, con pagina o sin ella. No se unen las lineas
// de un parrafo como en Markdown estandar (decision de Oscar, 2026-11-19: en el dibujo se escribe linea por linea, como en papel);
// con pagina, una linea que no cabe se parte en el margen. Quita la «\» final: el corte forzado de Markdown ya no hace falta, pero
// los dibujos que lo usan no deben mostrarla.
const joinLines = (lines) => lines.map((ln) => (hardEnd(ln) ? ln.slice(0, -1) : ln));

const PADC = 0.4; // margen de una celda de tabla y de un bloque de codigo

// ---- tablas HTML (un subconjunto): <table>, <thead>/<tbody>, <tr>, <th>, <td> con colspan, rowspan, align, bgcolor y style (background,
// color, text-align, font-weight, vertical-align), y <br> dentro de una celda. Se lee a mano (nunca innerHTML). Lo demas se ignora.
const HCOLORS = { white: '#ffffff', black: '#000000', red: '#dc2626', green: '#16a34a', blue: '#2563eb', yellow: '#facc15', orange: '#ea580c', gray: '#9ca3af', grey: '#9ca3af', lightgray: '#e5e7eb', lightgrey: '#e5e7eb' };
const hcolor = (v) => { v = String(v || '').trim().toLowerCase(); return /^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/.test(v) ? v : HCOLORS[v] || null; };
const hattrs = (s) => { const o = {}; for (const m of s.matchAll(/([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) o[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4]; return o; };
const hdec = (s) => s.replace(/&nbsp;/g, '\u00a0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function parseHtmlTable(src) {
  const T = { border: 1, rows: [] };
  const tg = /<(\/?)(table|thead|tbody|tfoot|tr|th|td)\b([^>]*)>/gi;
  let row = null, cell = null, last = 0, m;
  const text = (to) => { if (cell) cell.text += src.slice(last, to); };
  while ((m = tg.exec(src))) {
    text(m.index); last = tg.lastIndex;
    const close = !!m[1], name = m[2].toLowerCase(), at = hattrs(m[3]);
    if (name === 'table' && !close) { if (at.border != null) T.border = Math.max(0, Number(at.border) || 0); }
    else if (name === 'tr') { cell = null; if (!close) { row = { cells: [] }; T.rows.push(row); } else row = null; }
    else if (name === 'th' || name === 'td') {
      cell = null;
      if (close) continue;
      if (!row) { row = { cells: [] }; T.rows.push(row); }
      const st = {}; for (const kv of String(at.style || '').split(';')) { const i = kv.indexOf(':'); if (i > 0) st[kv.slice(0, i).trim().toLowerCase()] = kv.slice(i + 1).trim(); }
      const th = name === 'th', al = String(st['text-align'] || at.align || (th ? 'center' : 'left')).toLowerCase();
      cell = { text: '', th, cs: Math.min(Math.max(parseInt(at.colspan) || 1, 1), 60), rs: Math.min(Math.max(parseInt(at.rowspan) || 1, 1), 60), al: al[0] === 'c' ? 'c' : al[0] === 'r' ? 'r' : 'l', va: /top/i.test(st['vertical-align'] || at.valign || '') ? 't' : /bottom/i.test(st['vertical-align'] || at.valign || '') ? 'b' : 'm', bg: hcolor(st.background || st['background-color'] || at.bgcolor), col: hcolor(st.color), b: th || /bold|[6-9]00/.test(st['font-weight'] || '') };
      row.cells.push(cell);
    }
  }
  return T;
}
// Coloca las celdas en una cuadricula (con colspan y rowspan) y calcula sus lineas; itemsOf(texto) da los tramos de una linea.
function gridOf(T, itemsOf, itemsW, vert) {
  const occ = [], cells = [];
  T.rows.forEach((row, ri) => {
    let c = 0;
    for (const cell of row.cells) {
      occ[ri] ||= []; while (occ[ri][c]) c++;
      cell.r = ri; cell.c = c; cell.rs = Math.min(cell.rs, T.rows.length - ri);
      for (let dr = 0; dr < cell.rs; dr++) for (let dc = 0; dc < cell.cs; dc++) (occ[ri + dr] ||= [])[c + dc] = true;
      c += cell.cs; cells.push(cell);
    }
  });
  const nR = T.rows.length, nC = Math.max(0, ...cells.map((c) => c.c + c.cs)), px = T.padx ?? PADC, py = T.pady ?? 0.15;
  for (const cell of cells) {
    if (cell.sub) { // una sub-tabla (matriz anidada): su propia cuadricula, dentro de la celda
      cell.g = gridOf(cell.sub, itemsOf, itemsW, vert); cell.ln = [];
      cell.w = cell.g.W + px; cell.h = cell.g.H + 2 * py;
      continue;
    }
    cell.lines = (cell.raw ? [String(cell.text ?? '')] : hdec(cell.text).trim().split(/<br\s*\/?>/i)).map((l) => itemsOf(cell.raw ? l : l.trim()));
    if (cell.b) for (const items of cell.lines) for (const it of items) it.runs?.forEach((u) => { u.b = true; });
    if (cell.font) for (const items of cell.lines) for (const it of items) it.runs?.forEach((u) => { u.font = cell.font; });
    const k = cell.k > 0 ? cell.k : 1; // tamaño de la letra de la celda, como multiplo del de la tabla
    cell.ln = cell.lines.map((items) => { const [a, d] = vert(items, 0.98 * k, 0.22 * k); return { items, a, d, w: itemsW(items, k) }; });
    cell.w = Math.max(0, ...cell.ln.map((l) => l.w)) + 2 * px;
    cell.h = cell.ln.reduce((s, l) => s + l.a + l.d, 0) + 2 * py;
  }
  const colW = Array(nC).fill(0), rowH = Array(nR).fill(0);
  for (const c of cells) { if (c.cs === 1) colW[c.c] = Math.max(colW[c.c], c.w); if (c.rs === 1) rowH[c.r] = Math.max(rowH[c.r], c.h); }
  for (const c of cells) { // una celda combinada reparte lo que le falta entre las columnas (o filas) que cubre
    if (c.cs > 1) { const have = colW.slice(c.c, c.c + c.cs).reduce((s, w) => s + w, 0); if (c.w > have) for (let k = c.c; k < c.c + c.cs; k++) colW[k] += (c.w - have) / c.cs; }
    if (c.rs > 1) { const have = rowH.slice(c.r, c.r + c.rs).reduce((s, w) => s + w, 0); if (c.h > have) for (let k = c.r; k < c.r + c.rs; k++) rowH[k] += (c.h - have) / c.rs; }
  }
  const xs = [0], ys = [0];
  colW.forEach((w, k) => xs.push(xs[k] + w)); rowH.forEach((h, k) => ys.push(ys[k] + h));
  return { cells, xs, ys, W: xs[nC] || 0, H: ys[nR] || 0, border: T.border, padx: px, nR, nC, inner: T.inner ?? 'hv', inb: T.inb ?? T.border, ...(T.bcol ? { bcol: T.bcol } : {}) };
}
function compute(text, measure, font, opt = {}) {
  const md = hasMd(text) || !!opt.reflow; // con la pagina, un texto sin marcas tambien pasa por aqui (para ajustarse al margen)
  const rows = [];
  // notas al pie: numeradas en el orden en que se las llama
  const fnNum = new Map();
  const ictx = { refs: new Map(), fn: (id) => { if (!fnNum.has(id)) fnNum.set(id, fnNum.size + 1); return fnNum.get(id); } };
  const txtItem = (p) => ({ k: 't', runs: md ? mdInline(p, ictx).flatMap((r) => runsOf(r.s).map((u) => ({ ...r, s: u.s, it: r.it || u.it }))) : runsOf(p).map((u) => ({ s: u.s, it: u.it })) });
  // un trozo de texto de una linea: lo que va fuera de un marco \frame{...} es texto, y cada marco una caja en linea
  const txtItems = (p) => {
    if (!hasFrame(p)) return p ? [txtItem(p)] : [];
    const out = []; let at = 0;
    for (const f of frameSpans(p)) { if (f.a > at) out.push(txtItem(p.slice(at, f.a))); out.push({ k: 'm', box: layoutFrame(f.src, measure, font) }); at = f.b; }
    if (at < p.length) out.push(txtItem(p.slice(at)));
    return out;
  };
  // los tramos de una sola linea (celdas, notas): texto y formulas en linea
  const itemsOf = (str) => splitMath(str).flatMap((tk) => (tk.t === 'txt' ? txtItems(tk.s) : [{ k: 'm', box: layoutMath(noIT(tk.src), false, measure, opt.mathFont) }]));

  // un bloque de texto: parrafos, listas, citas y formulas
  const mdRows = (src) => {
    let cur = [], skipNL = false, blk = null;
    // un trozo de texto plano; al comienzo de una linea, su forma de bloque (titulo, lista, cita, raya)
    const addTxt = (p) => {
      if (md && !cur.length && !blk) { blk = mdBlock(p); p = blk.callout ? blk.rest || calloutOf(blk.callout).label : blk.rest ?? ''; }
      if (p) cur.push(...txtItems(p));
    };
    const endRow = (o = {}) => { rows.push({ items: cur, blk, ...o }); cur = []; blk = null; };
    for (const tk of splitMath(src)) {
      if (tk.t === 'txt') {
        let s = tk.s;
        if (skipNL && s[0] === '\n') s = s.slice(1);
        skipNL = false;
        s.split('\n').forEach((p, i) => { if (i > 0) endRow(); addTxt(p); });
      } else if (!tk.disp) {
        if (!cur.length && !blk) blk = { kind: 'p' };
        cur.push({ k: 'm', box: layoutMath(noIT(tk.src), false, measure, opt.mathFont) }); skipNL = false;
      } else {
        if (cur.length || blk) endRow();
        const ms = noIT(tk.src).replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, '');
        // un bloque con sangria (un programa: line(, for(, while() se dibuja como se escribio: a la izquierda y con su sangria
        const lns = ms.split('\n'), ind = lns.length > 1 && lns.some((ln) => /^[ \t]+\S/.test(ln));
        for (const ln of lns) {
          const pad = ind ? /^[ \t]*/.exec(ln)[0].replace(/\t/g, '    ').length : 0;
          rows.push({ items: ln.trim() ? [...(pad ? [txtItem('\u00a0'.repeat(pad * 2))] : []), { k: 'm', box: layoutMath(ln, true, measure, opt.mathFont) }] : [], center: !ind });
        }
        skipNL = true;
      }
    }
    if (!(skipNL && !cur.length)) endRow();
  };

  if (opt.grid) rows.push({ html: opt.grid, items: [] }); // una tabla del dibujo (ver tables.js): ya viene estructurada
  else if (!md) mdRows(text);
  else {
    const B = blocks(text);
    ictx.refs = B.refs;
    for (const c of B.chunks) {
      if (c.t === 'md') mdRows(joinLines(c.lines).join('\n'));
      else if (c.t === 'code') {
        const ls = c.lines.length ? c.lines : [''];
        // un script abierto (scriptShown en text.js) marca sus expresiones entre MC0 y MC1: se dibujan como formula dentro del cuadro de codigo
        const codeItems = (ln) => ln.split(MC_RE).map((p, k) => (k % 2 ? { k: 'm', box: layoutMath(noIT(p), false, measure, opt.mathFont) } : p ? { k: 't', runs: [{ s: noIT(p).replace(/\t/g, '    '), code: true, blk: true }] } : null)).filter(Boolean);
        ls.forEach((ln, i) => rows.push({ items: ln ? codeItems(ln) : [], code: { first: i === 0, last: i === ls.length - 1 } }));
      } else if (c.t === 'html') { rows.push({ html: parseHtmlTable(c.src), items: [] });
      } else {
        const T = { al: c.al, n: c.head.length, colW: [] };
        [c.head, ...c.body].forEach((cs, ri) => rows.push({ tbl: T, hdr: ri === 0, cells: Array.from({ length: T.n }, (_, k) => itemsOf(cs[k] ?? '')), items: [] }));
      }
    }
    // notas al pie al final, en letra mas pequeña bajo una raya corta (las que nadie llama van al final)
    if (B.notes.size) {
      for (const id of B.notes.keys()) ictx.fn(id); // numera las que nadie llamo (tras las llamadas)
      const ns = [...B.notes.entries()].map(([id, s]) => [ictx.fn(id), s]).sort((a, b) => a[0] - b[0]);
      rows.push({ items: [], blk: { kind: 'hr', short: true } });
      for (const [n, s] of ns) rows.push({ items: [{ k: 't', runs: [{ s: n + '. ' }] }, ...itemsOf(s)], foot: true });
    }
  }

  const runSz = (u, sz) => sz * (u.sup ? 0.62 : 1);
  // el codigo va en monoespaciada; un bloque de codigo (cercado con ```), en la fuente del texto si se eligio una (la consola de un juego, por ejemplo)
  const runFont = (u) => u.font || (u.code ? (u.blk && font ? font : 'mono') : font);
  const runW = (r, sz) => (r.icon ? ICON_W * runSz(r, sz) : measure(r.s, runFont(r), r.it) * runSz(r, sz) * (r.b ? 1.06 : 1));
  const itemsW = (items, sz) => items.reduce((w, it) => w + (it.k === 't' ? (it.w = it.runs.reduce((s, u) => s + runW(u, sz), 0)) : (it.w = it.box.w)), 0);
  const vert = (items, a, d) => { for (const it of items) if (it.k === 'm') { a = Math.max(a, it.box.a + 0.04); d = Math.max(d, it.box.d + 0.04); } return [a, d]; };
  // Ajuste al ancho (opt.maxW, el de la pagina): una linea de texto mas ancha se parte en los espacios; las siguientes van con la misma
  // sangria y sin viñeta. Una formula no se parte (se sale del margen: para seguirla en otra linea, «...» al final y al comienzo de la
  // siguiente), ni una palabra mas ancha que la linea, ni las tablas, el codigo y las formulas en bloque.
  const wrapRow = (r, maxW) => {
    const b = r.blk || { kind: 'p' };
    if (r.tbl || r.html || r.code || r.center || b.kind === 'hr' || !(r.w > maxW)) return [r];
    const words = [];
    let cur = [], gap = null;
    const push = () => { if (cur.length) words.push({ gap, parts: cur }); cur = []; gap = null; };
    for (const it of r.items) {
      if (it.k === 'm') { cur.push(it); continue; }
      for (const u of it.runs) for (const s of u.s.split(/( +)/)) {
        if (!s) continue;
        if (s[0] === ' ') { push(); gap = { ...u, s }; } else cur.push({ k: 'u', u: { ...u, s } });
      }
    }
    push();
    const pw = (p) => (p.k === 'm' ? p.box.w : runW(p.u, r.sz));
    const lines = [];
    let line = null, lw = 0;
    for (const wd of words) {
      const ww = wd.parts.reduce((s, p) => s + pw(p), 0), gw = wd.gap ? runW(wd.gap, r.sz) : 0;
      if (line && line.length && lw + gw + ww > maxW - r.x0) { line = [{ ...wd, gap: null }]; lines.push(line); lw = ww; }
      else { if (!line) lines.push((line = [])); line.push(wd); lw += gw + ww; }
    }
    return lines.map((ln, i) => {
      const items = [];
      const addU = (u) => { const l = items.at(-1); if (l?.k === 't') l.runs.push(u); else items.push({ k: 't', runs: [u] }); };
      for (const wd of ln) { if (wd.gap) addU(wd.gap); for (const p of wd.parts) if (p.k === 'm') items.push(p); else addU(p.u); }
      let [a, d] = vert(items, 0.98 * r.sz, 0.22 * r.sz);
      const nr = { ...r, items, a, d, w: itemsW(items, r.sz) + r.x0 };
      if (i > 0 && r.blk) nr.blk = { ...r.blk, mark: undefined };
      return nr;
    });
  };
  // los avisos (callouts): su color sigue en las lineas de cita que vienen detras
  let co = null;
  for (const r of rows) {
    if (r.blk?.kind === 'quote') { if (r.blk.callout) co = calloutOf(r.blk.callout); r.co = co; } else co = null;
  }
  for (const r of rows) {
    const b = r.blk || { kind: 'p' };
    r.sz = b.kind === 'h' ? H_SIZE[b.level] : r.foot ? 0.8 : 1;
    r.x0 = b.kind === 'ul' || b.kind === 'ol' ? b.level * 1.4 : b.kind === 'quote' ? b.level * 0.8 + (r.co ? 0.2 : 0) : r.code ? PADC : 0;
    let a = 0.98 * r.sz, d = 0.22 * r.sz;
    if (b.kind === 'hr') { a = 0.6; d = 0.6; }
    if (r.html) { r.g = gridOf(r.html, itemsOf, itemsW, vert); r.a = r.g.H; r.d = 0; r.w = r.g.W; continue; }
    if (r.tbl) {
      if (r.hdr) r.cells.forEach((items) => items.forEach((it) => it.runs?.forEach((u) => { u.b = true; })));
      r.cells.forEach((items, k) => { r.tbl.colW[k] = Math.max(r.tbl.colW[k] || 0, itemsW(items, 1)); [a, d] = vert(items, a, d); });
      a += 0.15; d += 0.15;
      r.a = a; r.d = d;
      continue;
    }
    for (const it of r.items) if (it.k === 't' && (b.kind === 'h' || b.callout)) it.runs.forEach((u) => { u.b = true; if (b.callout) u.col = r.co.col; });
    [a, d] = vert(r.items, a, d);
    if (r.center && r.items.length) { a += 0.06; d += 0.06; }
    if (r.code?.first) a += 0.25;
    if (r.code?.last) d += 0.25;
    r.w = itemsW(r.items, r.sz) + r.x0 + (r.code ? PADC : 0); r.a = a; r.d = d;
  }
  if (opt.maxW > 0) rows.splice(0, rows.length, ...rows.flatMap((r) => wrapRow(r, opt.maxW)));
  for (const r of rows) if (r.tbl) { r.w =r.tbl.colW.reduce((s, w) => s + w + 2 * PADC, 0); }
  const W = Math.max(rows.some((r) => r.blk?.kind === 'hr' || r.code) ? 2 : 0.0001, ...rows.map((r) => r.w));
  const prims = [], links = []; // links: cajas de los enlaces { url, s, x0, x1, y0, y1 } (y hacia abajo, como prims)
  // los tramos de una linea, desde x sobre la linea base
  const emit = (items, x, base, sz) => {
    for (const it of items) {
      if (it.k === 't') {
        let xx = x;
        for (const u of it.runs) {
          const uw = runW(u, sz), col = u.col || (u.link ? LINK_COLOR : u.img ? MUTED_COLOR : undefined);
          if (u.icon) { // icono de la app: sus trazos de 24x24 escalados a la letra (de la altura de una mayuscula a un poco bajo la linea base)
            const z = runSz(u, sz), S = ICON_BOX * z, x0 = xx + ((ICON_W - ICON_BOX) / 2) * z, y0 = (u.sup ? base - 0.4 * sz : base) - ICON_TOP * z;
            for (const st of iconStrokes(u.icon) || []) prims.push({ k: 'p', pts: st.pts.map(([px, py]) => [x0 + (px / 24) * S, y0 + (py / 24) * S]), lw: (2 / 24) * S, ...(col ? { col } : {}), ...(st.fill ? { fill: true } : {}), ...(st.op < 1 ? { op: st.op } : {}) });
          } else if (hasSyms(u.s)) { // con simbolos: los trozos de texto y los simbolos (vectores) uno tras otro
            const zz = runSz(u, sz), yy = u.sup ? base - 0.4 * sz : base; let px = xx;
            for (const g of splitSyms(u.s)) {
              if (g.sym) { const adv = symAdvance(g.sym, SYM_H * zz); prims.push(...symPrims(g.sym, px + adv / 2, yy, zz, col)); px += adv; }
              else { const gw = measure(g.s, runFont(u), u.it) * zz * (u.b ? 1.06 : 1); prims.push({ k: 't', s: g.s, x: px, y: yy, sz: zz, w: gw, it: u.it, font: runFont(u), ...(u.b ? { bold: true } : {}), ...(col ? { col } : {}) }); px += gw; }
            }
          } else prims.push({ k: 't', s: u.s, x: xx, y: u.sup ? base - 0.4 * sz : base, sz: runSz(u, sz), w: uw, it: u.it, font: runFont(u), ...(u.b ? { bold: true } : {}), ...(col ? { col } : {}) });
          if (u.st) prims.push({ k: 'p', pts: [[xx, base - 0.3 * sz], [xx + uw, base - 0.3 * sz]], lw: 0.06 * sz });
          if (u.link) {
            prims.push({ k: 'p', pts: [[xx, base + 0.1 * sz], [xx + uw, base + 0.1 * sz]], lw: 0.05 * sz, col: LINK_COLOR });
            links.push({ url: u.link, s: u.s, x0: xx, x1: xx + uw, y0: base - 0.85 * sz, y1: base + 0.3 * sz }); // su caja, para tocarlo
          }
          xx += uw;
        }
      } else prims.push(...shift(it.box.ops, x, base));
      x += it.w;
    }
  };
  // una cuadricula (tabla HTML o tabla del dibujo) en (left, top); una celda con sub-tabla la dibuja dentro, de forma recursiva
  const emitGrid = (G, left, top) => {
    const rect = (x0, y0, x1, y1) => [[left + x0, top + y0], [left + x1, top + y0], [left + x1, top + y1], [left + x0, top + y1], [left + x0, top + y0]];
    for (const c of G.cells) if (c.bg) prims.push({ k: 'p', pts: rect(G.xs[c.c], G.ys[c.r], G.xs[c.c + c.cs], G.ys[c.r + c.rs]), lw: 0.01, fill: true, col: c.bg });
    for (const c of G.cells) {
      const x0 = G.xs[c.c], x1 = G.xs[c.c + c.cs], y0 = G.ys[c.r], y1c = G.ys[c.r + c.rs];
      if (c.g) {
        const gx = c.al === 'l' ? x0 + G.padx / 2 : c.al === 'r' ? x1 - G.padx / 2 - c.g.W : x0 + (x1 - x0 - c.g.W) / 2;
        emitGrid(c.g, left + gx, top + y0 + (y1c - y0 - c.g.H) / 2);
        continue;
      }
      const tot = c.ln.reduce((s2, l) => s2 + l.a + l.d, 0);
      let yy = c.va === 't' ? y0 + 0.15 : c.va === 'b' ? y1c - tot - 0.15 : y0 + (y1c - y0 - tot) / 2;
      for (const l of c.ln) {
        const xx = c.al === 'c' ? x0 + (x1 - x0 - l.w) / 2 : c.al === 'r' ? x1 - G.padx - l.w : x0 + G.padx;
        if (c.col) l.items.forEach((it) => it.runs?.forEach((u) => { u.col ||= c.col; }));
        emit(l.items, left + xx, top + yy + l.a, c.k > 0 ? c.k : 1);
        yy += l.a + l.d;
      }
    }
    const col = G.bcol ? { col: G.bcol } : {};
    if (G.inb > 0 && G.inner) { // separadores de adentro: de filas (h), de columnas (v) o ambos
      const lw = 0.04 * Math.min(G.inb, 3), hh = G.inner.includes('h'), vv = G.inner.includes('v');
      for (const c of G.cells) {
        if (c.nob) continue;
        const x0 = G.xs[c.c], x1 = G.xs[c.c + c.cs], y0 = G.ys[c.r], y1c = G.ys[c.r + c.rs];
        if (hh && c.r + c.rs < G.nR) prims.push({ k: 'p', pts: [[left + x0, top + y1c], [left + x1, top + y1c]], lw, ...col });
        if (vv && c.c + c.cs < G.nC) prims.push({ k: 'p', pts: [[left + x1, top + y0], [left + x1, top + y1c]], lw, ...col });
      }
    }
    if (G.border > 0) prims.push({ k: 'p', pts: rect(0, 0, G.W, G.H), lw: 0.04 * Math.min(G.border, 3) * 1.6, ...col });
  };
  let y = 0, codeTop = 0, tblTop = 0;
  rows.forEach((r, ri) => {
    const base = y + r.a, b = r.blk || { kind: 'p' }, y1 = y + r.a + r.d;
    if (r.g) {
      emitGrid(r.g, 0, y);
      y += r.a + r.d;
      return;
    }
    if (r.tbl) {
      const T = r.tbl, first = rows[ri - 1]?.tbl !== T, last = rows[ri + 1]?.tbl !== T;
      if (first) tblTop = y;
      let x = 0;
      r.cells.forEach((items, k) => {
        const cw = T.colW[k], iw = items.reduce((s, it) => s + it.w, 0);
        emit(items, x + PADC + (T.al[k] === 'c' ? (cw - iw) / 2 : T.al[k] === 'r' ? cw - iw : 0), base, 1);
        x += cw + 2 * PADC;
      });
      prims.push({ k: 'p', pts: [[0, y1], [r.w, y1]], lw: r.hdr ? 0.08 : 0.04 });
      if (first) prims.push({ k: 'p', pts: [[0, y], [r.w, y]], lw: 0.06 });
      if (last) {
        let xv = 0;
        prims.push({ k: 'p', pts: [[0, tblTop], [0, y1]], lw: 0.04 });
        for (const cw of T.colW) { xv += cw + 2 * PADC; prims.push({ k: 'p', pts: [[xv, tblTop], [xv, y1]], lw: 0.04 }); }
      }
      y = y1;
      return;
    }
    if (r.code?.first) codeTop = y;
    if (r.code?.last) prims.push({ k: 'p', pts: [[0, codeTop + 0.08], [W, codeTop + 0.08], [W, y1 - 0.08], [0, y1 - 0.08], [0, codeTop + 0.08]], lw: 0.04, col: MUTED_COLOR });
    if (b.kind === 'hr') prims.push({ k: 'p', pts: [[0, y + r.a], [b.short ? Math.min(W, 6) : W, y + r.a]], lw: b.short ? 0.05 : 0.07 });
    if (b.kind === 'quote') for (let q = 0; q < b.level; q++) prims.push({ k: 'p', pts: [[0.25 + q * 0.8, y], [0.25 + q * 0.8, y1]], lw: r.co ? 0.14 : 0.1, ...(r.co ? { col: r.co.col } : {}) });
    if (b.mark) prims.push({ k: 't', s: b.mark, x: r.x0 - 0.35 - measure(b.mark, font, false), y: base, sz: 1, it: false, font });
    emit(r.items, r.center ? (W - r.w) / 2 : r.x0, base, r.sz);
    y = y1;
  });
  return { w: W, hh: Math.max(y, 1.2), prims, links };
}
