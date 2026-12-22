// Equidistante de lineas, arcos y circulos (sueltos o en contorno), de elipses y de splines.
//  - Circulo, arco y linea (y contornos de lineas y arcos): la copia queda atada al original con UNA cota visible; las demas
//    distancias son restricciones ocultas que la siguen (campo of, ver syncFollowers).
//  - Elipse, arco eliptico y spline: la equidistante no es de la misma familia; sale un spline suelto que la aproxima.
// Sentido de d: en curvas cerradas, circulos y arcos, positiva = hacia afuera; en una linea o contorno abierto, positiva = a la
// izquierda del recorrido (que empieza en el elemento mas antiguo).
import { addPoint, addLine, addArc, addCircle, addSpline, addCon, withOp, ellipsePolyline, splinePolyline, arcOf } from './model.js';
import { offsetPolyline } from './curves.js';
import { resamplePolyline } from './geom.js';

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

// Las distancias ocultas de una equidistante valen lo que su cota visible.
export function syncFollowers(doc) {
  for (const k of Object.values(doc.cons)) if (k.of) { const m = doc.cons[k.of]; if (m && Number.isFinite(m.v)) k.v = m.v; }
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
  // la primera distancia es la cota visible; el resto la sigue
  const dist = (con) => {
    if (master.id) return addCon(doc, { ...con, v: D, hidden: true, of: master.id });
    master.id = addCon(doc, { ...con, v: D });
    return master.id;
  };
  for (const s of S) if (s.k === 'ar') dist({ t: 'DRAD', refs: s.off.r > s.r ? [s.id, s.nid] : [s.nid, s.id] });
  verts.forEach((v, i) => {
    const s = v.tan ? v.tan.find((x) => x.k === 'ar') || v.tan[0] : v.end;
    if (!s) return;
    if (s.k === 'ar') addCon(doc, { t: 'ANG4', refs: [s.e.c, v.P, s.e.c, ids[i]], v: 0, hidden: true });
    else addCon(doc, { t: 'ANG4', refs: [s.e.a, s.e.b, v.P, ids[i]], v: degOf(sub(doc.pts[s.e.b], doc.pts[s.e.a]), sub(v.at, doc.pts[v.P])), hidden: true });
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
    if (tanArc[i] < 2) addCon(doc, { t: 'PAR', refs: [s.id, s.nid], hidden: true });
    const g = root(i);
    if (!arced.has(g) && !dimmed.has(g)) { dimmed.add(g); dist({ t: 'DISTPL', refs: [s.na, s.id] }); }
  });
  return made;
}

// items: [{ k, id }] con k en ln, ar, ci, el, sp. Devuelve { ok, made, msg, undercut, minRadius }.
export const offsetElements = (doc, items, d) => withOp(doc, 'OFFS', () => {
  if (!Number.isFinite(d) || d === 0) return { ok: false, msg: 'La distancia no puede ser cero' };
  const its = items.filter((x) => OFFSET_KINDS.has(x.k) && doc[coll[x.k]]?.[x.id]);
  if (!its.length) return { ok: false, msg: 'Selecciona líneas, arcos, círculos, elipses o splines' };
  const segs = its.filter((x) => x.k === 'ln' || x.k === 'ar');
  const ch = segs.length ? chains(doc, segs) : { out: [] };
  if (ch.msg) return { ok: false, msg: ch.msg };
  const plans = ch.out.map((c) => plan(doc, c, d)), badPlan = plans.find((p) => p.msg);
  if (badPlan) return { ok: false, msg: badPlan.msg }; // nada se crea si algo no se puede
  for (const x of its) if (x.k === 'ci' && !(doc.circles[x.id].r + d > 1e-9)) return { ok: false, msg: 'La distancia es mayor que el radio del círculo' };
  // union tangente (solo por geometria) sin relacion de tangencia en el original: si se deforma, la distancia en los tramos rectos ya no es exacta
  const related = (x, y) => Object.values(doc.cons).some((k) => /^TAN/.test(k.t) && !k.ref && k.refs.includes(x) && k.refs.includes(y));
  const loose = plans.some((p) => p.verts.some((v) => v.tan && (v.tan[0].k === 'ar' || v.tan[1].k === 'ar') && !related(v.tan[0].id, v.tan[1].id)));
  const made = [];
  let undercut = 0, minRadius = Infinity;
  for (const p of plans) made.push(...build(doc, p, {}));
  for (const x of its) {
    if (x.k === 'ci') {
      const o = doc.circles[x.id], id = addCircle(doc, o.c, o.r + d, styleOf(o));
      addCon(doc, { t: 'DRAD', refs: d > 0 ? [x.id, id] : [id, x.id], v: Math.abs(d) });
      made.push({ k: 'ci', id });
    } else if (x.k === 'el' || x.k === 'sp') {
      const r = offsetCurve(doc, x.k, x.id, d);
      if (r.msg) return { ok: false, msg: r.msg };
      made.push(...r.made); undercut += r.undercut; minRadius = Math.min(minRadius, r.minRadius);
    }
  }
  return { ok: true, made, undercut, minRadius, loose };
});
