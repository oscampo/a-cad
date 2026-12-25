// Verificacion de la solucion del solver (residual.js): mide todos los tipos de ecuacion que manda solver.js, y ve cuando no se cumplen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { residuals, MEASURES, UNMEASURED, BROKEN_TOL } from '../src/residual.js';
import { initSolver, solve, whyStuck } from '../src/solver.js';
import { newDoc, addPoint, addLine, addCircle, addCon } from '../src/model.js';
await initSolver();
let passed = 0; const t = (n, f) => { f(); passed++; console.log('ok  ' + n); };

t('todo tipo de ecuación que manda el solver tiene su medida', () => {
  const types = new Set([...fs.readFileSync(new URL('../src/solver.js', import.meta.url), 'utf8').matchAll(/type: '([a-z0-9_]+)'/g)].map((m) => m[1]));
  assert.ok(types.size > 35); assert.deepEqual([...types].filter((x) => !MEASURES[x] && !UNMEASURED[x]), []);
});

// Una postura que cumple todo: o (0,0), a (10,0), b (10,10), c (0,10); circulo k1 centro o radio 10; k2 centro (20,0) radio 10 (tangente exterior); arcos iguales; elipse e de semiejes 10 y 6
const S = Math.SQRT1_2 * 10;
const PTS = { o: [0, 0], a: [10, 0], b: [10, 10], c: [0, 10], m: [5, 0], p: [S, S], q: [20, 0], n: [30, 0], f: [8, 0], g: [0, 6], t: [0, 10], u: [20, 10], w: [5, 10] };
const GEO = [{ id: 'oa', type: 'line', p1_id: 'o', p2_id: 'a' }, { id: 'cb', type: 'line', p1_id: 'c', p2_id: 'b' }, { id: 'ab', type: 'line', p1_id: 'a', p2_id: 'b' }, { id: 'ob', type: 'line', p1_id: 'o', p2_id: 'b' },
  { id: 'k1', type: 'circle', c_id: 'o', radius: 10 }, { id: 'k2', type: 'circle', c_id: 'q', radius: 10 }, { id: 'r1', type: 'arc', c_id: 'o', start_id: 'a', end_id: 't', radius: 10 }, { id: 'r2', type: 'arc', c_id: 'q', start_id: 'n', end_id: 'u', radius: 10 },
  { id: 'e', type: 'ellipse', c_id: 'o', focus1_id: 'f', radmin: 6 }, { id: 'ea', type: 'arc_of_ellipse', c_id: 'o', focus1_id: 'f', start_id: 'a', end_id: 'g', radmin: 6 }];
const R4 = Math.PI / 4;
// [primitiva, lo que se estropea: un punto, o el radio de una curva]
const CASES = [
  [{ type: 'p2p_coincident', p1_id: 'c', p2_id: 't' }, 't'], [{ type: 'p2p_distance', p1_id: 'o', p2_id: 'a', distance: 10 }, 'a'], [{ type: 'p2l_distance', p_id: 'c', l_id: 'oa', distance: 10 }, 'c'],
  [{ type: 'horizontal_pp', p1_id: 'o', p2_id: 'a' }, 'a'], [{ type: 'vertical_pp', p1_id: 'a', p2_id: 'b' }, 'b'], [{ type: 'horizontal_l', l_id: 'oa' }, 'a'], [{ type: 'vertical_l', l_id: 'ab' }, 'b'],
  [{ type: 'p2p_angle', p1_id: 'o', p2_id: 'b', angle: R4 }, 'b'], [{ type: 'l2l_angle_ll', l1_id: 'oa', l2_id: 'ob', angle: R4 }, 'a'], [{ type: 'l2l_angle_pppp', l1p1_id: 'o', l1p2_id: 'a', l2p1_id: 'o', l2p2_id: 'b', angle: R4 }, 'a'],
  [{ type: 'parallel', l1_id: 'oa', l2_id: 'cb' }, 'b'], [{ type: 'perpendicular_ll', l1_id: 'oa', l2_id: 'ab' }, 'b'], [{ type: 'perpendicular_pppp', l1p1_id: 'o', l1p2_id: 'a', l2p1_id: 'a', l2p2_id: 'b' }, 'b'],
  [{ type: 'equal_length', l1_id: 'oa', l2_id: 'ab' }, 'b'], [{ type: 'equal_radius_cc', c1_id: 'k1', c2_id: 'k2' }, 'k2'], [{ type: 'equal_radius_ca', c1_id: 'k1', a2_id: 'r2' }, 'r2'], [{ type: 'equal_radius_aa', a1_id: 'r1', a2_id: 'r2' }, 'r2'],
  [{ type: 'circle_radius', c_id: 'k1', radius: 10 }, 'k1'], [{ type: 'arc_radius', a_id: 'r1', radius: 10 }, 'r1'], [{ type: 'difference', param1: { o_id: 'o', prop: 'x' }, param2: { o_id: 'a', prop: 'x' }, difference: 'par' }, 'a'],
  [{ type: 'equal', param1: { o_id: 'k1', prop: 'radius' }, param2: { o_id: 'k2', prop: 'radius' } }, 'k1'], [{ type: 'point_on_line_pl', p_id: 'm', l_id: 'oa' }, 'm'], [{ type: 'point_on_line_ppp', p_id: 'm', lp1_id: 'o', lp2_id: 'a' }, 'm'],
  [{ type: 'point_on_circle', p_id: 'p', c_id: 'k1' }, 'p'], [{ type: 'point_on_arc', p_id: 'p', a_id: 'r1' }, 'p'], [{ type: 'point_on_ellipse', p_id: 'g', e_id: 'e' }, 'g'], [{ type: 'point_on_ellipse', p_id: 'a', e_id: 'e' }, 'e'],
  [{ type: 'p2p_symmetric_ppp', p1_id: 'o', p2_id: 'a', p_id: 'm' }, 'm'], [{ type: 'p2p_symmetric_ppl', p1_id: 'a', p2_id: 'c', l_id: 'ob' }, 'a'], [{ type: 'tangent_lc', l_id: 'cb', c_id: 'k1' }, 'k1'], [{ type: 'tangent_la', l_id: 'cb', a_id: 'r1' }, 'r1'],
  [{ type: 'tangent_cc', c1_id: 'k1', c2_id: 'k2' }, 'q'], [{ type: 'tangent_ca', c_id: 'k1', a_id: 'r2' }, 'q'], [{ type: 'tangent_aa', a1_id: 'r1', a2_id: 'r2' }, 'q'],
  [{ type: 'angle_via_point', crv1_id: 'k1', crv2_id: 'cb', p_id: 't', angle: 0 }, 'b'], [{ type: 'angle_via_point', crv1_id: 'e', crv2_id: 'ab', p_id: 'a', angle: 0 }, 'b'], [{ type: 'angle_via_point_and_param', crv1_id: 'sp', crv2_id: 'oa', p_id: 'o', cparam: 'par', angle: 0 }, 'a'],
  [{ type: 'arc_rules', a_id: 'r1' }, 't'], [{ type: 'arc_of_ellipse_rules', a_id: 'ea' }, 'g'],
];
t('cada medida da cero cuando se cumple y lo ve cuando se rompe un poco', () => {
  assert.deepEqual(Object.keys(MEASURES).filter((x) => !CASES.some(([p]) => p.type === x)), [], 'todas tienen caso');
  const doc = { pts: {}, lines: {}, circles: {}, arcs: {} };
  for (const [p, brk] of CASES) {
    const mk = () => ({ pts: Object.fromEntries(Object.entries(PTS).map(([k, [x, y]]) => [k, { x, y }])), circles: { k1: 10, k2: 10 }, arcs: { r1: 10, r2: 10 }, ellipses: { e: 6, ea: 6 }, params: { par: 10 } });
    const run = (r) => residuals(doc, [...GEO, { id: 'sp', type: 'bspline' }, { id: 'z', ...p }], r, () => 0);
    const good = run(mk()); assert.equal(good.length, 1, p.type); assert.ok(good[0].e < 1e-12, `${p.type} cumplida: ${good[0].e}`);
    const bad = mk(); if (bad.pts[brk]) { bad.pts[brk].x += 0.012; bad.pts[brk].y += 0.005; } else for (const m of [bad.circles, bad.arcs, bad.ellipses]) if (brk in m) m[brk] += 0.01;
    assert.ok(run(bad)[0].e > 10 * BROKEN_TOL, `${p.type} rota: ${run(bad)[0].e}`);
  }
});

const tira = (d, id, dx, dy) => [{ id, x: d.pts[id].x + dx, y: d.pts[id].y + dy }];
t('un mecanismo sin engranajes trabado por un punto fijo: dice cuáles soltar', () => {
  const d = newDoc(), A = addPoint(d, 0, 0), B = addPoint(d, 10, 30), C = addPoint(d, 60, 40), D = addPoint(d, 70, 0); d.pts[A].fixed = d.pts[D].fixed = true;
  for (const [p, q] of [[A, B], [B, C], [C, D]]) { addLine(d, p, q, {}); addCon(d, { t: 'DIST', refs: [p, q], v: Math.hypot(d.pts[p].x - d.pts[q].x, d.pts[p].y - d.pts[q].y) }); }
  assert.equal(whyStuck(d, tira(d, C, 5, -1)), null, 'sin trabar se mueve');
  d.pts[B].fixed = true; const r = whyStuck(d, tira(d, C, 5, -1)); assert.ok(r.pins.includes(B), JSON.stringify(r)); const antes = JSON.stringify(d); whyStuck(d, tira(d, C, 5, -1)); assert.equal(JSON.stringify(d), antes);
});
t('una pieza definida por completo no culpa a su único punto fijo; y un punto que solo desliza no se da por trabado', () => {
  const d = newDoc(), p = [[0, 0], [40, 0], [40, 20], [0, 20]].map(([x, y]) => addPoint(d, x, y)), l = p.map((a, i) => addLine(d, a, p[(i + 1) % 4], {})); d.pts[p[0]].fixed = true;
  addCon(d, { t: 'H', refs: [l[0]] }); addCon(d, { t: 'H', refs: [l[2]] }); addCon(d, { t: 'V', refs: [l[1]] }); addCon(d, { t: 'V', refs: [l[3]] }); addCon(d, { t: 'DIST', refs: [p[0], p[1]], v: 40 }); const k = addCon(d, { t: 'DIST', refs: [p[1], p[2]], v: 20 });
  assert.equal(solve(d, []).ok, true); assert.deepEqual(whyStuck(d, tira(d, p[2], 6, 4)), { pins: [] });
  delete d.cons[k]; assert.equal(whyStuck(d, tira(d, p[2], 6, 0)), null, 'puede subir y bajar');
});
console.log(`\n${passed} pruebas de verificación pasaron`);
