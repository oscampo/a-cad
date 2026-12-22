// Equidistante de lineas, arcos y circulos (sueltos o en contorno), de elipses y de splines.
//  - Circulo, arco y linea (y contornos de lineas y arcos): la copia queda atada al original con UNA cota visible; las demas
//    distancias son restricciones ocultas que la siguen (campo of, ver syncFollowers).
//  - Elipse, arco eliptico y spline: la equidistante no es de la misma familia; sale un spline suelto que la aproxima.
// Sentido de d: en curvas cerradas, circulos y arcos, positiva = hacia afuera; en una linea o contorno abierto, positiva = a la
// izquierda del recorrido (que empieza en el elemento mas antiguo).
import { addPoint, addLine, addArc, addCircle, addSpline, addCon, withOp, ellipsePolyline, splinePolyline, arcOf } from './model.js';
import { offsetPolyline } from './curves.js';
import { resamplePolyline } from './geom.js';
import { argChar } from './locale.js';

const TAU = 2 * Math.PI, DEG = 180 / Math.PI;
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const len = (a) => Math.hypot(a.x, a.y);
const unit = (a) => { const L = len(a) || 1; return { x: a.x / L, y: a.y / L }; };
const left = (t) => ({ x: -t.y, y: t.x });
const along = (p, u, s) => ({ x: p.x + u.x * s, y: p.y + u.y * s });
const degOf = (u, v) => { const a = Math.atan2(cross(u, v), dot(u, v)) * DEG; return Math.abs(a + 180) < 1e-9 ? 180 : a; };
const coll = { ln: 'lines', ar: 'arcs', ci: 'circles', el: 'ellipses', sp: 'splines' };
const styleOf = (e) => ({ color: e.color, ltype: e.ltype, w: e.w, ls: e.ls, ...(e.layer ? { layer: e.layer } : {}) });
export const OFFSET_KINDS = new Set(Object.keys(coll));

// Dos distancias, una a cada lado, separadas por el separador de argumentos del dibujo: «3,-2» con punto decimal y «3;-2» con
// coma decimal (locale.js). null: es un solo valor.
export function splitPair(text, mode) {
  const sep = argChar(mode), parts = [];
  let depth = 0, cur = '';
  for (const ch of String(text ?? '')) {
    if ('(['.includes(ch)) depth++; else if (')]'.includes(ch)) depth--;
    if (!depth && ch === sep) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  parts.push(cur.trim());
  return parts.length > 1 ? parts : null;
}

// Las distancias ocultas de una equidistante valen lo que su cota visible.
export function syncFollowers(doc) {
  for (const k of Object.values(doc.cons)) if (k.of) { const m = doc.cons[k.of]; if (m && Number.isFinite(m.v)) k.v = m.v; }
}

// ---- la equidistante frente a dividir y recortar
// Al dividir, las relaciones del elemento se recrean sobre el primer trozo (split.js): lo que apuntaba a la cota o al original sigue a las nuevas.
export function offsetTransfer(doc, elId, first, ids) {
  for (const k of Object.values(doc.cons)) if (k.of && ids.has(k.of)) k.of = ids.get(k.of);
  for (const l of Object.values(doc.lines)) {
    if (l.eqOf === elId) l.eqOf = first;
    if (ids.has(l.eqM)) l.eqM = ids.get(l.eqM);
  }
}
const used = (doc, p) => [...Object.values(doc.lines), ...Object.values(doc.arcs), ...Object.values(doc.circles), ...Object.values(doc.ellipses || {})].some((e) => [e.a, e.b, e.c, e.p1, e.p2].includes(p))
  || Object.values(doc.splines || {}).some((sp) => sp.pts.includes(p));
// Recorte: «gone» (un trozo ya dividido) va a borrarse y quedan «rest». Sus relaciones pasan al que queda, y cada tramo recto de la
// copia afectado (el trozo recortado, o la copia de un original recortado) vuelve a quedar paralelo y a la distancia de su original.
// Devuelve true si el recorte del original rompio una union tangente: ahi la equidistante ya no puede seguirlo con exactitud.
export function offsetCut(doc, gone, rest, copyOf) {
  if (!rest.length) return false;
  const first = rest[0], isLine = first in doc.lines;
  for (const k of Object.values(doc.cons)) if (k.eq && k.refs.includes(gone)) k.refs = k.refs.map((r) => (r === gone ? first : r));
  for (const l of Object.values(doc.lines)) if (l.eqOf === gone) l.eqOf = first;
  if (!isLine) { // arcos: la diferencia de radios se repite en los demas trozos
    for (const [id, k] of Object.entries(doc.cons)) if (k.eq && k.t === 'DRAD' && k.refs.includes(first)) {
      for (const s of rest.slice(1)) addCon(doc, { ...k, refs: k.refs.map((r) => (r === first ? s : r)), of: k.of || id, hidden: true });
    }
    return false;
  }
  const reaches = (p) => rest.some((i) => doc.lines[i].a === p || doc.lines[i].b === p);
  let broken = false;
  const affected = copyOf ? rest : Object.entries(doc.lines).filter(([, l]) => l.eqOf && rest.includes(l.eqOf)).map(([i]) => i);
  for (const i of affected) {
    const l = doc.lines[i], O = l.eqOf, m = doc.cons[l.eqM];
    if (!doc.lines[O] || !m) continue;
    if (!copyOf && Object.values(doc.cons).some((k) => k.eq && k.t === 'ANG4' && k.refs[0] === k.refs[2] && (k.refs[3] === l.a || k.refs[3] === l.b) && !reaches(k.refs[1]))) broken = true;
    const has = (t, f) => Object.values(doc.cons).some((k) => k.eq && k.t === t && f(k.refs));
    // igual que al crearla: un extremo tangente a un arco ya esta fijado por el radio; con los dos, el tramo no necesita nada
    const held = (p) => Object.values(doc.cons).some((k) => k.eq && k.t === 'ANG4' && k.refs[0] === k.refs[2] && k.refs[3] === p);
    const ends = (held(l.a) ? 1 : 0) + (held(l.b) ? 1 : 0);
    if (ends < 2 && !has('PAR', (r) => r.includes(i))) addCon(doc, { t: 'PAR', refs: [O, i], hidden: true, eq: true });
    if (!ends && !has('DISTPL', (r) => r[1] === O && (r[0] === l.a || r[0] === l.b))) addCon(doc, { t: 'DISTPL', refs: [l.a, O], v: m.v, of: l.eqM, hidden: true, eq: true });
  }
  return broken;
}
// Tras borrar el trozo: la cota que quedo en un punto suelto pasa a un extremo vivo, y se quitan las alineaciones que colgaban de el.
export function offsetSweep(doc) {
  for (const [id, k] of Object.entries(doc.cons)) {
    if (!k.eq) continue;
    if (k.t === 'ANG4' && k.refs.some((p) => !used(doc, p))) delete doc.cons[id];
    else if (k.t === 'DISTPL' && !used(doc, k.refs[0])) {
      const l = Object.values(doc.lines).find((x) => x.eqOf === k.refs[1] && x.eqM === (k.of || id));
      if (!l || k.of) { delete doc.cons[id]; continue; }
      for (const [j, f] of Object.entries(doc.cons)) if (f.of === id && f.t === 'DISTPL' && f.refs[1] === k.refs[1] && (f.refs[0] === l.a || f.refs[0] === l.b)) delete doc.cons[j];
      k.refs = [l.a, k.refs[1]];
    }
  }
}

function sampled(doc, kind, e, d) {
  if (kind === 'sp') {
    const dense = splinePolyline(doc, e, 24);
    return { closed: !!e.closed, P: e.closed ? dense.slice(0, -1) : dense, d, n: Math.max(48, e.pts.length * 3) };
  }
  const poly = ellipsePolyline(doc, e, 240), closed = !(e.p1 && e.p2);
  // arco eliptico: va en sentido antihorario, asi que «afuera» es su derecha
  return { closed, P: closed ? poly.slice(0, -1) : poly, d: closed ? d : -d, n: 48 };
}
function offsetCurve(doc, kind, id, d) {
  const e = doc[coll[kind]][id], s = sampled(doc, kind, e, d), o = offsetPolyline(s.P, s.d, s.closed);
  if (!o) return { msg: 'El spline necesita al menos 3 puntos' };
  const R = s.closed ? resamplePolyline([...o.pts, o.pts[0]], s.n + 1).slice(0, -1) : resamplePolyline(o.pts, s.n);
  const ids = R.map((q) => { const p = addPoint(doc, q.x, q.y, true); doc.pts[p].splOnly = true; return p; });
  return { made: [{ k: 'sp', id: addSpline(doc, ids, styleOf(e), s.closed) }], undercut: o.undercut, minRadius: o.minRadius };
}

// Une las lineas y arcos elegidos en cadenas ordenadas. Los puntos unidos por una coincidencia cuentan como uno.
function chains(doc, items) {
  const up = new Map(), find = (p) => { while (up.has(p)) p = up.get(p); return p; };
  for (const k of Object.values(doc.cons)) if (k.t === 'COI' && !k.ref) { const [a, b] = k.refs.map(find); if (a !== b) up.set(a, b); }
  const segs = items.map(({ k, id }) => { const e = doc[coll[k]][id]; return { k, id, e, a: find(e.a), b: find(e.b) }; })
    .sort((x, y) => Number(x.id.slice(1)) - Number(y.id.slice(1)));
  const at = new Map();
  for (const s of segs) for (const v of [s.a, s.b]) at.set(v, [...(at.get(v) || []), s]);
  if ([...at.values()].some((l) => l.length > 2)) return { msg: 'El contorno se bifurca: en cada unión solo pueden juntarse dos elementos' };
  const used = new Set(), out = [];
  const walk = (first, from) => {
    const list = [];
    for (let s = first, v = from; s && !used.has(s);) {
      used.add(s);
      const rev = s.a !== v, end = rev ? s.a : s.b;
      list.push({ ...s, rev });
      v = end; s = at.get(end).find((x) => !used.has(x));
    }
    out.push({ segs: list, closed: list.length > 1 && (list[0].rev ? list[0].b : list[0].a) === (list.at(-1).rev ? list.at(-1).a : list.at(-1).b) });
  };
  for (const s of segs) { // primero las abiertas, desde un extremo libre
    if (used.has(s)) continue;
    const end = [s.a, s.b].find((v) => at.get(v).length === 1);
    if (end) walk(s, end);
  }
  for (const s of segs) if (!used.has(s)) walk(s, s.a);
  return { out };
}

// Geometria de un tramo recorrido: puntos inicial y final (ids del dibujo) y tangente en cada uno.
function geom(doc, s) {
  const p0 = s.rev ? s.e.b : s.e.a, p1 = s.rev ? s.e.a : s.e.b, A = doc.pts[p0], B = doc.pts[p1];
  if (s.k === 'ln') { const t = unit(sub(B, A)); return { ...s, p0, p1, A, B, t0: t, t1: t }; }
  const C = doc.pts[s.e.c], sg = s.rev ? -1 : 1, tan = (P) => { const r = unit(sub(P, C)); return { x: -r.y * sg, y: r.x * sg }; };
  return { ...s, p0, p1, A, B, C, r: s.e.r, sg, sweep: arcOf(doc, s.e).sweep, t0: tan(A), t1: tan(B) };
}
function meet(x, y) { // cortes entre las curvas desplazadas (recta {q, u} o circulo {C, r})
  if (x.u && y.u) { const den = cross(x.u, y.u); return Math.abs(den) < 1e-12 ? [] : [along(x.q, x.u, cross(sub(y.q, x.q), y.u) / den)]; }
  if (x.u || y.u) {
    const l = x.u ? x : y, c = x.u ? y : x, f = along(l.q, l.u, dot(sub(c.C, l.q), l.u)), h2 = c.r * c.r - len(sub(f, c.C)) ** 2;
    if (h2 < -1e-9 * c.r * c.r) return [];
    const h = Math.sqrt(Math.max(h2, 0));
    return [along(f, l.u, h), along(f, l.u, -h)];
  }
  const D = sub(y.C, x.C), L = len(D);
  if (L < 1e-12) return [];
  const a = (x.r * x.r - y.r * y.r + L * L) / (2 * L), h2 = x.r * x.r - a * a;
  if (h2 < -1e-9 * x.r * x.r) return [];
  const h = Math.sqrt(Math.max(h2, 0)), m = along(x.C, D, a / L), n = left(unit(D));
  return [along(m, n, h), along(m, n, -h)];
}

// Calcula la equidistante de una cadena sin tocar el dibujo.
function plan(doc, chain, d) {
  const S = chain.segs.map((s) => geom(doc, s)), n = S.length, closed = chain.closed;
  let sgn = 1; // distancia con signo hacia la izquierda del recorrido
  if (closed) {
    const P = S.flatMap((s) => (s.k === 'ln' ? [s.A] : Array.from({ length: 16 }, (_, i) => { const a0 = Math.atan2(s.A.y - s.C.y, s.A.x - s.C.x), a = a0 + (s.sg * s.sweep * i) / 16; return { x: s.C.x + s.r * Math.cos(a), y: s.C.y + s.r * Math.sin(a) }; })));
    if (P.reduce((z, p, i) => z + cross(p, P[(i + 1) % P.length]), 0) > 0) sgn = -1;
  } else if (n === 1 && S[0].k === 'ar') sgn = -1;
  const off = sgn * d;
  for (const s of S) {
    if (s.k === 'ln') s.off = { q: along(s.A, left(s.t0), off), u: s.t0 };
    else { const r = s.r - off * s.sg; if (!(r > 1e-9)) return { msg: 'La distancia es mayor que el radio de un arco' }; s.off = { C: s.C, r }; }
  }
  const radial = (s, P) => along(s.C, unit(sub(P, s.C)), s.off.r);
  const free = (s, P, t) => (s.k === 'ln' ? along(P, left(t), off) : radial(s, P));
  const verts = [];
  const count = closed ? n : n + 1;
  for (let i = 0; i < count; i++) {
    const s = closed ? S[(i - 1 + n) % n] : S[i - 1], q = closed ? S[i] : S[i]; // s llega al vertice, q sale
    if (!s) { verts.push({ at: free(q, q.A, q.t0), end: q, P: q.p0 }); continue; }
    if (!q) { verts.push({ at: free(s, s.B, s.t1), end: s, P: s.p1 }); continue; }
    const P = s.B, c = cross(s.t1, q.t0), along1 = dot(s.t1, q.t0);
    if (Math.abs(c) < 1e-5 && along1 < 0) return { msg: 'El contorno se dobla sobre sí mismo en una unión' };
    if (Math.abs(c) < 1e-5) { const a = s.k === 'ar' ? s : q.k === 'ar' ? q : s; verts.push({ at: free(a, P, s.t1), tan: [s, q], P: s.p1 }); continue; }
    const n1 = left(s.t1), n2 = left(q.t0), guess = along(P, { x: n1.x + n2.x, y: n1.y + n2.y }, off / (1 + dot(n1, n2)));
    const hits = meet(s.off, q.off).sort((x, y) => len(sub(x, guess)) - len(sub(y, guess)));
    if (!hits.length) return { msg: 'Las equidistantes de dos tramos vecinos no se cortan: usa una distancia menor' };
    verts.push({ at: hits[0], P: s.p1 });
  }
  for (let i = 0; i < n; i++) {
    const s = S[i], a = verts[i].at, b = verts[closed ? (i + 1) % n : i + 1].at;
    let bad = s.k === 'ln' ? dot(sub(b, a), s.t0) <= 1e-9 : false;
    if (s.k === 'ar') {
      const ang = (p) => Math.atan2(p.y - s.C.y, p.x - s.C.x), sw = (((s.sg * (ang(b) - ang(a))) % TAU) + TAU) % TAU;
      bad = sw < 1e-9 || Math.abs(sw - s.sweep) > Math.PI;
    }
    if (bad) return { msg: 'La distancia es demasiado grande: un tramo se invierte' };
  }
  return { S, verts, off, closed };
}

function build(doc, { S, verts, off, closed }, master) {
  const n = S.length, D = Math.abs(off), made = [];
  const ids = verts.map((v) => addPoint(doc, v.at.x, v.at.y, true));
  const end = (i) => ids[closed ? (i + 1) % n : i + 1];
  S.forEach((s, i) => {
    const a = ids[i], b = end(i);
    s.nid = s.k === 'ln' ? addLine(doc, a, b, styleOf(s.e)) : addArc(doc, s.e.c, s.rev ? b : a, s.rev ? a : b, s.off.r, styleOf(s.e));
    s.na = a;
    made.push({ k: s.k, id: s.nid });
  });
  // la primera distancia es la cota visible; el resto la sigue. eq marca las relaciones de una equidistante
  const rel = (con) => addCon(doc, { ...con, eq: true });
  const dist = (con) => {
    if (master.id) return rel({ ...con, v: D, hidden: true, of: master.id });
    master.id = rel({ ...con, v: D });
    return master.id;
  };
  for (const s of S) if (s.k === 'ar') dist({ t: 'DRAD', refs: s.off.r > s.r ? [s.id, s.nid] : [s.nid, s.id] });
  verts.forEach((v, i) => {
    const s = v.tan ? v.tan.find((x) => x.k === 'ar') || v.tan[0] : v.end;
    if (!s) return;
    if (s.k === 'ar') rel({ t: 'ANG4', refs: [s.e.c, v.P, s.e.c, ids[i]], v: 0, hidden: true });
    else rel({ t: 'ANG4', refs: [s.e.a, s.e.b, v.P, ids[i]], v: degOf(sub(doc.pts[s.e.b], doc.pts[s.e.a]), sub(v.at, doc.pts[v.P])), hidden: true });
  });
  // tramos rectos unidos por tangencia: comparten la distancia; si alguno toca un arco, la fija el radio de ese arco
  const group = S.map((_, i) => i), root = (i) => { while (group[i] !== i) i = group[i]; return i; };
  const tanArc = S.map(() => 0);
  for (const v of verts) {
    if (!v.tan) continue;
    const [x, y] = v.tan, i = S.indexOf(x), j = S.indexOf(y);
    if (x.k === 'ln' && y.k === 'ln') group[root(i)] = root(j);
    else if (x.k === 'ln') tanArc[i]++;
    else if (y.k === 'ln') tanArc[j]++;
  }
  const arced = new Set(S.map((_, i) => i).filter((i) => tanArc[i]).map(root)), dimmed = new Set();
  S.forEach((s, i) => {
    if (s.k !== 'ln') return;
    if (tanArc[i] < 2) rel({ t: 'PAR', refs: [s.id, s.nid], hidden: true });
    const g = root(i);
    if (!arced.has(g) && !dimmed.has(g)) { dimmed.add(g); dist({ t: 'DISTPL', refs: [s.na, s.id] }); }
  });
  // cada tramo recto recuerda su original y su cota: al recortarlo o dividirlo se vuelve a atar (offsetCut)
  for (const s of S) if (s.k === 'ln') Object.assign(doc.lines[s.nid], { eqOf: s.id, eqM: master.id });
  return made;
}

// items: [{ k, id }] con k en ln, ar, ci, el, sp. d: una distancia o varias (cada una con su cota). Devuelve { ok, made, msg, undercut, minRadius }.
export const offsetElements = (doc, items, d) => withOp(doc, 'OFFS', () => {
  const ds = [].concat(d);
  if (!ds.every((x) => Number.isFinite(x) && x !== 0)) return { ok: false, msg: 'La distancia no puede ser cero' };
  const its = items.filter((x) => OFFSET_KINDS.has(x.k) && doc[coll[x.k]]?.[x.id]);
  if (!its.length) return { ok: false, msg: 'Selecciona líneas, arcos, círculos, elipses o splines' };
  const segs = its.filter((x) => x.k === 'ln' || x.k === 'ar');
  const ch = segs.length ? chains(doc, segs) : { out: [] };
  if (ch.msg) return { ok: false, msg: ch.msg };
  const plans = ds.flatMap((x) => ch.out.map((c) => plan(doc, c, x))), badPlan = plans.find((p) => p.msg);
  if (badPlan) return { ok: false, msg: badPlan.msg }; // nada se crea si algo no se puede
  for (const x of its) if (x.k === 'ci' && !(doc.circles[x.id].r + Math.min(...ds) > 1e-9)) return { ok: false, msg: 'La distancia es mayor que el radio del círculo' };
  // union tangente (solo por geometria) sin relacion de tangencia en el original: si se deforma, la distancia en los tramos rectos ya no es exacta
  const related = (x, y) => Object.values(doc.cons).some((k) => /^TAN/.test(k.t) && !k.ref && k.refs.includes(x) && k.refs.includes(y));
  const loose = plans.some((p) => p.verts.some((v) => v.tan && (v.tan[0].k === 'ar' || v.tan[1].k === 'ar') && !related(v.tan[0].id, v.tan[1].id)));
  const made = [];
  let undercut = 0, minRadius = Infinity;
  for (const p of plans) made.push(...build(doc, p, {}));
  for (const d of ds) for (const x of its) {
    if (x.k === 'ci') {
      const o = doc.circles[x.id], id = addCircle(doc, o.c, o.r + d, styleOf(o));
      addCon(doc, { t: 'DRAD', refs: d > 0 ? [x.id, id] : [id, x.id], v: Math.abs(d), eq: true });
      made.push({ k: 'ci', id });
    } else if (x.k === 'el' || x.k === 'sp') {
      const r = offsetCurve(doc, x.k, x.id, d);
      if (r.msg) return { ok: false, msg: r.msg };
      made.push(...r.made); undercut += r.undercut; minRadius = Math.min(minRadius, r.minRadius);
    }
  }
  return { ok: true, made, undercut, minRadius, loose };
});
