// Puntos libres del contorno (freedom.js)
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCircle, addArc, addCon } from '../src/model.js';
import { initSolver, solve, finiteInactive, heldPoints } from '../src/solver.js';
import { circularArray, mirrorCopy } from '../src/edit.js';
import { freeContour, freeCategories, freeSummary } from '../src/freedom.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const run = (d) => { const b = JSON.stringify(d), r = freeContour(d, { solve, finiteInactive, heldPoints }); assert.equal(JSON.stringify(d), b, 'no modifica el dibujo'); return r; };
const ids = (r) => r.points.map((p) => p.id).sort();
function rect(fix = true) {
  const d = newDoc(), p = [[0, 0], [40, 0], [40, 20], [0, 20]].map(([x, y]) => addPoint(d, x, y)), l = p.map((a, i) => addLine(d, a, p[(i + 1) % 4], {}));
  addCon(d, { t: 'PERP', refs: [l[0], l[1]] }); addCon(d, { t: 'PAR', refs: [l[0], l[2]] }); addCon(d, { t: 'PAR', refs: [l[1], l[3]] });
  if (fix) { d.pts[p[0]].fixed = true; addCon(d, { t: 'H', refs: [l[0]] }); }
  const w = addCon(d, { t: 'DIST', refs: [p[0], p[1]], v: 40 }), h = addCon(d, { t: 'DIST', refs: [p[1], p[2]], v: 20 });
  return { d, p, l, w, h };
}
t('rectángulo definido: nada libre; sin la cota de alto, dos esquinas libres solo en vertical', () => {
  const { d, p, h } = rect(); let r = run(d);
  assert.ok(r.ok); assert.deepEqual([r.points, r.radii, r.loose, r.unknown], [[], [], [], []]); assert.equal(r.total, 4);
  assert.match(freeSummary(r), /^Contorno definido/); assert.deepEqual(freeCategories(r), []);
  delete d.cons[h]; r = run(d);
  assert.deepEqual(ids(r), [p[2], p[3]].sort()); assert.ok(r.points.every((q) => q.dir === 'y'));
  assert.match(freeCategories(r)[0].items[0].text, /línea .*solo en vertical/); assert.match(freeSummary(r), /2 de 4 puntos libres/);
});
t('una cota de solo lectura no sujeta', () => { const { d, w } = rect(); d.cons[w].ref = true; assert.equal(run(d).points.length, 2); });
t('sin nada fijo se mueve entero: es una parte sin fijar, no puntos libres; y si además le falta una cota, solo esa se cuenta', () => {
  const { d } = rect(false); const r = run(d);
  assert.deepEqual(r.points, []); assert.equal(r.loose.length, 1); assert.equal(r.loose[0].length, 4); assert.equal(freeCategories(r)[0].id, 'loose');
});
t('los auxiliares no cuentan como contorno', () => {
  const { d, l } = rect(), a = addPoint(d, 10, 10), b = addPoint(d, 30, 12); addLine(d, a, b, { ltype: 'eje' });
  const c = addPoint(d, 5, 0); addCon(d, { t: 'PONL', refs: [c, l[0]] });
  const r = run(d); assert.deepEqual(r.points, []); assert.equal(r.total, 4); assert.equal(r.aux, 3);
});
t('círculo: centro y radio', () => {
  const { d, p } = rect(), c = addPoint(d, 20, 10), ci = addCircle(d, c, 5, {});
  let r = run(d); assert.deepEqual(ids(r), [c]); assert.deepEqual(r.radii, [ci]);
  addCon(d, { t: 'RAD', refs: [ci], v: 5 }); addCon(d, { t: 'DIST', refs: [p[0], c], v: Math.hypot(20, 10) }); addCon(d, { t: 'DIST', refs: [p[1], c], v: Math.hypot(20, 10) });
  r = run(d); assert.deepEqual([r.points, r.radii], [[], []]);
});
t('cota que llega a un punto apoyado en lo alto de un arco, sin tangencia: el centro cede y se detecta; con tangencia queda sujeto', () => {
  const d = newDoc(), c = addPoint(d, 0, 10), a = addPoint(d, 5, 10), b = addPoint(d, -5, 10), ar = addArc(d, c, a, b, 5, {}), o = addPoint(d, 0, 0), o2 = addPoint(d, 10, 0);
  d.pts[o].fixed = d.pts[o2].fixed = true;
  const base = addLine(d, o, o2, {}), q = addPoint(d, 0, 15), e = addPoint(d, 8, 15), l = addLine(d, q, e, { ltype: 'constructiva' });
  addCon(d, { t: 'RAD', refs: [ar], v: 5 }); addCon(d, { t: 'V', refs: [o, c] }); addCon(d, { t: 'H', refs: [c, a] }); addCon(d, { t: 'H', refs: [b, c] });
  addCon(d, { t: 'PONC', refs: [q, ar] }); addCon(d, { t: 'H', refs: [l] }); addCon(d, { t: 'DISTPL', refs: [q, base], v: 15 });
  assert.ok(ids(run(d)).includes(c));
  addCon(d, { t: 'TANLC', refs: [l, ar] });
  assert.deepEqual(run(d).points, []);
});
t('círculo dividido en dos y en tres arcos, y copias de una matriz: se comprueban igual', () => {
  for (const n of [2, 3]) for (const radio of [true, false]) {
    const d = newDoc(), c = addPoint(d, 0, 0), ps = [...Array(n)].map((_, i) => addPoint(d, 10 * Math.cos(2 * Math.PI * i / n), 10 * Math.sin(2 * Math.PI * i / n)));
    const ar = ps.map((p, i) => addArc(d, c, p, ps[(i + 1) % n], 10, {})); d.pts[c].fixed = true;
    if (radio) addCon(d, { t: 'RAD', refs: [ar[n - 1]], v: 10 }); // la cota está en el arco que cierra
    ps.forEach((p, i) => { const e = addPoint(d, 20 * Math.cos(2 * Math.PI * i / n), 20 * Math.sin(2 * Math.PI * i / n)); d.pts[e].fixed = true; addCon(d, { t: 'PONL', refs: [p, addLine(d, c, e, { ltype: 'eje' })] }); });
    const r = run(d); assert.deepEqual(r.unknown, []); assert.equal(r.points.length, radio ? 0 : n, `${n} arcos, radio ${radio}`);
  }
});
t('un dibujo que no resuelve no da un resultado falso', () => {
  const { d, p } = rect(); addCon(d, { t: 'DIST', refs: [p[3], p[2]], v: 55 });
  const r = run(d); assert.equal(r.ok, false); assert.match(freeSummary(r), /no resuelve/);
});
// Solver que imita un dibujo dificil: no converge si se empujan mas de max puntos, salvo con un empujon tan chico que lo libre casi no se mueve
const terco = (d, max) => { let n = 0; return { finiteInactive, heldPoints, veces: () => n, solve: (e, x) => {
  n++; const m = Object.keys(d.pts).map((p) => Math.hypot(e.pts[p].x - d.pts[p].x, e.pts[p].y - d.pts[p].y)).filter((v) => v > 0);
  if (m.length <= max) return solve(e, x);
  if (Math.max(...m) > 1e-3) return { ok: false, conflicts: [] };
  for (const p of Object.keys(d.pts)) Object.assign(e.pts[p], { x: d.pts[p].x, y: d.pts[p].y });
  return { ok: true, conflicts: [] };
} }; };
t('si solo resuelve con empujones chicos, lo que parece sujeto se confirma por tandas', () => {
  const { d, p, h } = rect(); delete d.cons[h];
  for (const max of [1, 2]) { const r = freeContour(d, terco(d, max)); assert.deepEqual(ids(r), [p[2], p[3]].sort(), `max ${max}`); assert.deepEqual(r.unknown, []); }
  const def = rect(), r = freeContour(def.d, terco(def.d, 1)); assert.deepEqual([r.points, r.unknown], [[], []]);
});
t('lo que no se pudo probar sale como sin comprobar, no como sujeto', () => {
  const { d, h } = rect(); delete d.cons[h]; const s = terco(d, 0), r = freeContour(d, { ...s, solve: (e, x) => (s.solve(e, x), { ok: Object.keys(d.pts).every((q) => e.pts[q].x === d.pts[q].x && e.pts[q].y === d.pts[q].y), conflicts: [] }) });
  assert.equal(r.points.length + r.unknown.length, 3); assert.ok(s.veces() < 100);
  assert.ok(!/^Contorno definido/.test(freeSummary(r)), freeSummary(r));
});
// Una copia ligada (giro o simetria) no agrega libertad: vale lo que valga su original. Sin vinculo si esta libre.
t('las copias ligadas están tan sujetas como su original', () => {
  for (const sim of [false, true]) for (const [cotas, link, orig, cop] of [[4, true, 0, 0], [3, true, 1, 1], [4, false, 0, 2]]) {
    const d = newDoc(), o = addPoint(d, 0, 0), q = addPoint(d, 0, 50), axis = addLine(d, o, q, { ltype: 'eje' }); d.pts[o].fixed = d.pts[q].fixed = true;
    const a = addPoint(d, 20, 5), b = addPoint(d, 30, 12), l = addLine(d, a, b, {}), n = new Set(Object.keys(d.pts)), sl = [{ k: 'ln', id: l }];
    [[a, o], [a, q], [b, o], [b, q]].slice(0, cotas).forEach(([x, y]) => addCon(d, { t: 'DIST', refs: [x, y], v: Math.hypot(d.pts[x].x - d.pts[y].x, d.pts[x].y - d.pts[y].y) }));
    assert.ok((sim ? mirrorCopy(d, sl, d.pts[o], d.pts[q], link ? { axis } : {}) : circularArray(d, sl, { c: { x: 0, y: 0 }, cid: o, step: 1, n: 2, link })).ok);
    const r = run(d), no = r.points.filter((p) => n.has(p.id)).length; assert.deepEqual([no, r.points.length - no], [orig, cop], `sim ${sim}, ${cotas} cotas, ligada ${link}`);
  }
});
t('engranaje: si una rueda está trabada, la otra también; si no, giran las dos', () => {
  const mk = () => { const d = newDoc(), w = [0, 100].map((x) => { const c = addPoint(d, x, 0), e = addPoint(d, x + 12, 16), l = addLine(d, c, e, {}); d.pts[c].fixed = true; addCon(d, { t: 'DIST', refs: [c, e], v: 20 }); return { c, e, l }; }), a = Math.atan2(16, 12); addCon(d, { t: 'GEAR', refs: [w[0].l, w[1].l], ratio: -2, a0: [a, a], cur: [a, a] }); return { d, w }; };
  let { d, w } = mk(); assert.deepEqual(ids(run(d)), [w[0].e, w[1].e].sort());
  for (const i of [0, 1]) {
    ({ d, w } = mk()); d.pts[w[i].e].fixed = true; let r = run(d); assert.deepEqual([r.points, r.unknown], [[], []], 'punto fijo en ' + i);
    ({ d, w } = mk()); const f = addPoint(d, 30, 40); d.pts[f].fixed = true; addCon(d, { t: 'DIST', refs: [w[i].e, f], v: Math.hypot(d.pts[w[i].e].x - 30, 24) }); r = run(d); assert.deepEqual([r.points, r.unknown], [[], []], 'cota en ' + i);
  }
});
console.log(`\n${passed} pruebas pasaron`);
