// Las curvas del borde de una región: rectas, arcos, elipses y splines, con su forma exacta para Gmsh; y cuentas con polígonos. Sin DOM.
import { arcOf, ellipseOf, ellipsePoint, ellipseParam, ellipseRange, isPartial } from './model.js';
import { splineBezier } from './geom.js';

export const TAU = 2 * Math.PI, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lado = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
export const enSeg = (a, b, p) => { const L = dist(a, b) ** 2, t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L)) : 0, q = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }; return { ...q, t, d: dist(p, q) }; };
export const adentro = (P, q) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i].y > q.y !== P[j].y > q.y && q.x < ((P[j].x - P[i].x) * (q.y - P[i].y)) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; };
export const area = (P) => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + (a.x * b.y - b.x * a.y) / 2; }, 0);

// Un tramo de Bézier (p0, c1, c2, p1): su punto y su radio en t, y la parte que va de a hasta b
const mezcla = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
const parte = (B, t) => { const [p, q, r, s] = B, a = mezcla(p, q, t), b = mezcla(q, r, t), c = mezcla(r, s, t), d = mezcla(a, b, t), e = mezcla(b, c, t), f = mezcla(d, e, t); return [[p, a, d, f], [f, e, c, s]]; };
const tramo = (B, a, b) => { const Q = a > 0 ? parte(B, a)[1] : B; return b < 1 ? parte(Q, (b - a) / (1 - a))[0] : Q; };
const radio = (p, q, r) => { const S = Math.abs(lado(p, q, r)), L = dist(p, q); return S > 1e-12 ? (1.5 * L ** 3) / S : Infinity; }; // en el extremo p de un tramo que sigue con q y r

// Cada elemento del borde como una curva que se recorre con t, de 0 a T: en(t) da el punto y el radio, cerca(q) el t más próximo, hitos dónde se parte y arma cómo se escribe un pedazo.
export function elemento(doc, e) {
  const P = (i) => doc.pts[i], l = doc.lines[e], c = doc.circles[e] ?? doc.arcs[e], el = doc.ellipses?.[e], s = doc.splines?.[e];
  if (l) return { T: 1, ends: [l.a, l.b], hitos: [], en: (t) => mezcla(P(l.a), P(l.b), t), cerca: (q) => enSeg(P(l.a), P(l.b), q), arma: () => ({ tipo: 'Line' }) };
  if (c || el) { // un arco de Gmsh mide menos de media vuelta
    const g = el ? ellipseOf(doc, el) : { cx: P(c.c).x, cy: P(c.c).y, ra: c.r, rb: c.r, ux: 1, uy: 0 }, w = el ? ellipseRange(doc, el, g) : doc.arcs[e] ? { t0: arcOf(doc, c).a0, sweep: arcOf(doc, c).sweep } : { t0: 0, sweep: TAU };
    const ends = el ? (isPartial(el) ? [el.p1, el.p2] : []) : doc.arcs[e] ? [c.a, c.b] : [], O = { x: g.cx, y: g.cy }, may = ellipsePoint(g, g.ra >= g.rb ? 0 : TAU / 4), n = Math.ceil(w.sweep / (TAU / (el ? 8 : 4)) - 0.6);
    const en = (t) => ({ ...ellipsePoint(g, w.t0 + t), r: ((g.ra * Math.sin(w.t0 + t)) ** 2 + (g.rb * Math.cos(w.t0 + t)) ** 2) ** 1.5 / (g.ra * g.rb) });
    const cerca = (q) => { let t = ellipseParam(g, q); for (let k = 0; k < 20 && el; k++) { const p = ellipsePoint(g, t), h = 1e-4, a = ellipsePoint(g, t + h), d = { x: (a.x - p.x) / h, y: (a.y - p.y) / h }; t += ((q.x - p.x) * d.x + (q.y - p.y) * d.y) / (d.x ** 2 + d.y ** 2); } t = (((t - w.t0) % TAU) + TAU) % TAU; return { t, d: t <= w.sweep + 1e-9 ? dist(q, en(t)) : Infinity }; };
    const tangente = t => {
      const x = -g.ra * Math.sin(w.t0 + t), y = g.rb * Math.cos(w.t0 + t);
      return { x: x * g.ux - y * g.uy, y: x * g.uy + y * g.ux };
    };
    return { T: w.sweep, tangente, ends, cierra: !ends.length, junto: 0.2, hitos: Array.from({ length: ends.length ? n - 1 : n }, (_, i) => ((i + (ends.length ? 1 : 0)) * w.sweep) / n), en, cerca, arma: () => (el ? { tipo: 'Ellipse', c: O, may } : { tipo: 'Circle', c: O }) };
  }
  const B = splineBezier(s.pts.map(P), s.closed, s.ts).map((b) => [b.p0, b.c1, b.c2, b.p1]), n = B.length, cual = (t) => Math.min(n - 1, Math.floor(t + 1e-9));
  const en = (t) => { const i = cual(t), f = t - i, [a, b] = parte(B[i], f); return { ...a[3], r: f < 0.5 ? radio(b[0], b[1], b[2]) : radio(a[3], a[2], a[1]) }; };
  const cerca = (q) => {
    let t = 0, d = Infinity; for (let i = 0; i <= 24 * n; i++) { const x = dist(q, en(i / 24)); if (x < d) { d = x; t = i / 24; } }
    for (let h = 1 / 48; h > 1e-7; h /= 2) for (const z of [t - h, t + h]) if (z >= 0 && z <= n && dist(q, en(z)) < d) { d = dist(q, en(z)); t = z; }
    return { t: Math.abs(t - Math.round(t)) < 1e-3 ? Math.round(t) : t, d };
  };
  return { T: n, ends: s.closed ? [] : [s.pts[0], s.pts.at(-1)], cierra: s.closed, junto: 1e-6, hitos: Array.from({ length: n }, (_, i) => i).filter((i) => s.closed || i), en, cerca, arma: (a, b) => { const i = cual(a), z = tramo(B[i], a - i, b - i); return { tipo: 'Bezier', med: [z[1], z[2]] }; } };
}
