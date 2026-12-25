// Cuanto le falta a cada ecuacion para cumplirse, medido en la geometria que devolvio el solver. planegcs puede responder que resolvio y dejar algo sin
// cumplir: una ecuacion entre puntos que son todos fijos no entra al calculo, y al descartar una redundante puede quedar rota otra. Aqui se mide cada
// tipo de primitiva que le manda solver.js, sin fiarse de su respuesta. test/residual.test.mjs comprueba que no falte ninguno.
const wrap = (x) => x - 2 * Math.PI * Math.round(x / (2 * Math.PI)), wrapHalf = (x) => x - Math.PI * Math.round(x / Math.PI);
const len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y), dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const off = (p, a, b) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / len(a, b); // distancia de p a la recta ab
const TINY = 1e-6; // una linea mas corta no tiene direccion que medir
const on = (p, a, b) => (len(a, b) < TINY ? null : { e: off(p, a, b), size: Math.max(len(a, b), len(a, p)) });
// un giro de error se mide como el arco que barre la mas corta de las dos: en una linea diminuta el redondeo da angulos grandes que no se ven
const turn = (d, ...ls) => (Math.min(...ls) < TINY ? null : { e: Math.abs(d) * Math.min(...ls), size: Math.min(...ls) });
const same = (a, b) => ({ e: Math.abs(a - b), size: Math.max(Math.abs(a), Math.abs(b)) });

// Medidas por tipo. c: ver context. Devuelven { e, size } (error en unidades del dibujo y tamaño de lo medido) o null si no se puede medir.
const symLine = (c, p, a, b) => { const A = c.pt(p.p1_id), B = c.pt(p.p2_id), m = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, L = len(a, b); if (L < TINY) return null; return { e: Math.max(off(m, a, b), Math.abs((B.x - A.x) * (b.x - a.x) + (B.y - A.y) * (b.y - a.y)) / L), size: Math.max(len(A, B), len(a, m), L) }; };
const touch = (c, i, j) => { const A = c.round(i), B = c.round(j), d = len(A.c, B.c); return { e: Math.min(Math.abs(d - A.r - B.r), Math.abs(d - Math.abs(A.r - B.r))), size: Math.max(A.r, B.r) }; };
const lineRound = (c, l, i) => { const [a, b] = c.line(l), o = c.round(i); return len(a, b) < TINY ? null : { e: Math.abs(off(o.c, a, b) - o.r), size: Math.max(o.r, len(a, b), len(a, o.c)) }; };
const onRound = (c, p, i) => { const o = c.round(i); return { e: Math.abs(len(o.c, c.pt(p)) - o.r), size: o.r }; };
const onEllipse = (c, p, i) => { const o = c.ell(i), q = c.pt(p), g = { x: 2 * o.c.x - o.f.x, y: 2 * o.c.y - o.f.y }, R = Math.hypot(o.b, len(o.c, o.f)); return { e: Math.abs(len(q, o.f) + len(q, g) - 2 * R) / 2, size: R }; };
const radii = (c, i, j) => same(c.round(i).r, c.round(j).r);
const lines = (c, p) => { const A = c.line(p.l1_id), B = c.line(p.l2_id); return { d: dir(...B) - dir(...A), l: [len(...A), len(...B)] }; };
// las dos curvas llevan la misma direccion (o la contraria) en el punto: el sentido lo eligio el dibujo al mandar la ecuacion
const cross = (c, p, u) => { const q = c.pt(p.p_id), a = c.tangent(p.crv1_id, q, u), b = c.tangent(p.crv2_id, q, u); return a && b ? turn(wrapHalf(b.a - a.a - c.val(p.angle)), a.size, b.size) : null; };
export const MEASURES = {
  p2p_coincident: (c, p) => ({ e: len(c.pt(p.p1_id), c.pt(p.p2_id)), size: 1 }),
  p2p_distance: (c, p) => same(len(c.pt(p.p1_id), c.pt(p.p2_id)), Math.abs(c.val(p.distance))),
  p2l_distance: (c, p) => { const [a, b] = c.line(p.l_id), q = c.pt(p.p_id); return len(a, b) < TINY ? null : { e: Math.abs(off(q, a, b) - Math.abs(c.val(p.distance))), size: Math.max(len(a, b), len(a, q)) }; },
  horizontal_pp: (c, p) => { const a = c.pt(p.p1_id), b = c.pt(p.p2_id); return { e: Math.abs(a.y - b.y), size: len(a, b) }; },
  vertical_pp: (c, p) => { const a = c.pt(p.p1_id), b = c.pt(p.p2_id); return { e: Math.abs(a.x - b.x), size: len(a, b) }; },
  horizontal_l: (c, p) => { const [a, b] = c.line(p.l_id); return { e: Math.abs(a.y - b.y), size: len(a, b) }; },
  vertical_l: (c, p) => { const [a, b] = c.line(p.l_id); return { e: Math.abs(a.x - b.x), size: len(a, b) }; },
  p2p_angle: (c, p) => { const a = c.pt(p.p1_id), b = c.pt(p.p2_id); return turn(wrap(dir(a, b) - c.val(p.angle)), len(a, b)); },
  l2l_angle_ll: (c, p) => { const { d, l } = lines(c, p); return turn(wrap(d - c.val(p.angle)), ...l); },
  l2l_angle_pppp: (c, p) => { const A = [c.pt(p.l1p1_id), c.pt(p.l1p2_id)], B = [c.pt(p.l2p1_id), c.pt(p.l2p2_id)]; return turn(wrap(dir(...B) - dir(...A) - c.val(p.angle)), len(...A), len(...B)); },
  parallel: (c, p) => { const { d, l } = lines(c, p); return turn(wrapHalf(d), ...l); },
  perpendicular_ll: (c, p) => { const { d, l } = lines(c, p); return turn(wrapHalf(d - Math.PI / 2), ...l); },
  perpendicular_pppp: (c, p) => { const A = [c.pt(p.l1p1_id), c.pt(p.l1p2_id)], B = [c.pt(p.l2p1_id), c.pt(p.l2p2_id)]; return turn(wrapHalf(dir(...B) - dir(...A) - Math.PI / 2), len(...A), len(...B)); },
  equal_length: (c, p) => same(len(...c.line(p.l1_id)), len(...c.line(p.l2_id))),
  equal_radius_cc: (c, p) => radii(c, p.c1_id, p.c2_id), equal_radius_ca: (c, p) => radii(c, p.c1_id, p.a2_id), equal_radius_aa: (c, p) => radii(c, p.a1_id, p.a2_id),
  circle_radius: (c, p) => same(c.round(p.c_id).r, Math.abs(c.val(p.radius))), arc_radius: (c, p) => same(c.round(p.a_id).r, Math.abs(c.val(p.radius))),
  difference: (c, p) => ({ e: Math.abs(c.val(p.param2) - c.val(p.param1) - c.val(p.difference)), size: Math.max(Math.abs(c.val(p.param1)), Math.abs(c.val(p.param2))) }),
  equal: (c, p) => same(c.val(p.param1), c.val(p.param2)),
  point_on_line_pl: (c, p) => on(c.pt(p.p_id), ...c.line(p.l_id)), point_on_line_ppp: (c, p) => on(c.pt(p.p_id), c.pt(p.lp1_id), c.pt(p.lp2_id)),
  point_on_circle: (c, p) => onRound(c, p.p_id, p.c_id), point_on_arc: (c, p) => onRound(c, p.p_id, p.a_id), point_on_ellipse: (c, p) => onEllipse(c, p.p_id, p.e_id),
  p2p_symmetric_ppp: (c, p) => { const a = c.pt(p.p1_id), b = c.pt(p.p2_id), m = c.pt(p.p_id); return { e: Math.hypot((a.x + b.x) / 2 - m.x, (a.y + b.y) / 2 - m.y), size: len(a, b) }; },
  p2p_symmetric_ppl: (c, p) => symLine(c, p, ...c.line(p.l_id)),
  tangent_lc: (c, p) => lineRound(c, p.l_id, p.c_id), tangent_la: (c, p) => lineRound(c, p.l_id, p.a_id),
  tangent_cc: (c, p) => touch(c, p.c1_id, p.c2_id), tangent_ca: (c, p) => touch(c, p.c_id, p.a_id), tangent_aa: (c, p) => touch(c, p.a1_id, p.a2_id),
  angle_via_point: (c, p) => cross(c, p), angle_via_point_and_param: (c, p) => cross(c, p, c.val(p.cparam)),
  arc_rules: (c, p) => { const a = c.prim(p.a_id), A = onRound(c, a.start_id, a.id), B = onRound(c, a.end_id, a.id); return A.e > B.e ? A : B; },
  arc_of_ellipse_rules: (c, p) => { const a = c.prim(p.a_id), A = onEllipse(c, a.start_id, a.id), B = onEllipse(c, a.end_id, a.id); return A.e > B.e ? A : B; },
};
// Las que no se miden aqui, y por que. Los puntos sobre splines los comprueba splineResidual (solver.js), con la curva que de verdad se dibuja.
export const UNMEASURED = { point: 'geometria', line: 'geometria', circle: 'geometria', arc: 'geometria', ellipse: 'geometria', arc_of_ellipse: 'geometria', bspline: 'geometria', param: 'incognita', point_on_bspline: 'splineResidual', internal_alignment_knot_point: 'splineResidual' };

// Lo que las medidas consultan. prims: lo que se mando al solver; res: lo que devolvio; pts, circles, arcs, lines del dibujo para lo que no se mando.
// splineDir(id, u): direccion de la spline id en el parametro u, o null.
function context(doc, prims, res, splineDir) {
  const geo = new Map(); for (const p of prims) if (UNMEASURED[p.type] === 'geometria') geo.set(p.id, p);
  const c = {
    prim: (id) => geo.get(id),
    pt: (id) => res.pts[id] || doc.pts[id] || geo.get(id),
    line: (id) => { const l = geo.get(id), o = l || doc.lines[id]; return l ? [c.pt(l.p1_id), c.pt(l.p2_id)] : [c.pt(o.a), c.pt(o.b)]; },
    round: (id) => { const o = geo.get(id), d = doc.circles[id] || doc.arcs[id]; return { c: c.pt(o ? o.c_id : d.c), r: Math.abs(res.circles[id] ?? res.arcs[id] ?? d.r) }; },
    ell: (id) => { const o = geo.get(id); return { c: c.pt(o.c_id), f: c.pt(o.focus1_id), b: Math.abs(res.ellipses?.[id] ?? o.radmin) }; },
    val: (v) => (typeof v === 'number' ? v : typeof v === 'string' ? res.params[v] : v.prop === 'radius' ? c.round(v.o_id).r : v.prop === 'radmin' ? c.ell(v.o_id).b : c.pt(v.o_id)[v.prop]),
    tangent: (id, q, u) => {
      const o = geo.get(id), t = o?.type;
      if (t === 'bspline') { const a = splineDir(id, u); return a === null ? null : { a, size: 1 }; }
      if (t === 'circle' || t === 'arc') { const k = c.round(id); return { a: dir(k.c, q) + Math.PI / 2, size: k.r }; }
      if (t === 'ellipse' || t === 'arc_of_ellipse') { const e = c.ell(id), g = { x: 2 * e.c.x - e.f.x, y: 2 * e.c.y - e.f.y }, a = dir(q, e.f), b = dir(q, g); return { a: a + wrap(b - a) / 2 + Math.PI / 2, size: e.b }; } // la normal biseca los radios focales
      const [a, b] = c.line(id); return { a: dir(a, b), size: len(a, b) };
    },
  };
  return c;
}
// Relativa al tamaño de lo que se mide (o a 1 si es menor). Lo bien resuelto suele quedar por debajo de 1e-9; con relaciones redundantes, hasta unas
// millonesimas, que no se ven y no son un fallo. Las roturas de verdad pasan de 1e-3.
export const BROKEN_TOL = 1e-5;
// Error de cada primitiva: [{ p, e }], con e relativo. tol: solo las que lo superan
export function residuals(doc, prims, res, splineDir, tol = -1) {
  const c = context(doc, prims, res, splineDir), out = [];
  for (const p of prims) {
    const m = MEASURES[p.type]; if (!m) continue;
    const r = m(c, p); if (!r) continue;
    const e = r.e / Math.max(1, r.size);
    if (!(e <= tol)) out.push({ p, e }); // un NaN tambien es un fallo
  }
  return out;
}
