// Interruptor «Puntos libres» (freeview.js): cuándo se recalcula, qué se marca y qué dice el botón
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCircle, addCon } from '../src/model.js';
import { initSolver, solve, finiteInactive, heldPoints } from '../src/solver.js';
import { freeContour } from '../src/freedom.js';
import { freeSig, freeAuto, freeMarks, freeChip } from '../src/freeview.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const run = (d) => freeContour(d, { solve, finiteInactive, heldPoints });
const mk = () => { const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 40, 0), l = addLine(d, a, b, {}); d.pts[a].fixed = true; const h = addCon(d, { t: 'H', refs: [l] }), k = addCon(d, { t: 'DIST', refs: [a, b], v: 40 }); return { d, a, b, l, h, k }; };

t('la firma cambia con la geometría y las relaciones, no con la apariencia', () => {
  const { d, b, l, h, k } = mk(), s = freeSig(d);
  Object.assign(d.cons[k], { off: 5, lt: 0.3, th: 2, lbl: 'x', layer: 'y1' }); d.lines[l].color = '#f00'; d.lines[l].w = 3; d.showFree = true;
  assert.equal(freeSig(d), s);
  for (const f of [(e) => { e.pts[b].x += 1; }, (e) => { e.pts[b].fixed = true; }, (e) => { delete e.cons[h]; }, (e) => { e.cons[k].v = 41; }, (e) => { e.cons[k].ref = true; }, (e) => { e.lines[l].ltype = 'constructiva'; }]) {
    const e = structuredClone(d); f(e); assert.notEqual(freeSig(e), s, String(f));
  }
});
t('se calcula solo si el último cálculo fue rápido; sin medida, según el número de relaciones', () => {
  const { d } = mk();
  assert.ok(freeAuto(d, null)); assert.ok(freeAuto(d, 300)); assert.ok(!freeAuto(d, 301));
  for (let i = 0; i < 101; i++) d.cons['z' + i] = { t: 'H', refs: [] };
  assert.ok(!freeAuto(d, null)); assert.ok(freeAuto(d, 50), 'medido y rápido: solo');
});
t('marcas y texto: definido, con un punto libre, radio libre, sin fijar, viejo y sin resolver', () => {
  const { d, a, b, k } = mk(); let r = run(d), m = freeMarks(d, r, false);
  assert.equal(freeChip(r), 'Contorno definido'); assert.equal(m.free.size + m.gray.size, 0);
  delete d.cons[k]; r = run(d); m = freeMarks(d, r, false);
  assert.equal(freeChip(r), '1 de 2 puntos libres'); assert.deepEqual([...m.free], [b]);
  m = freeMarks(d, r, true); assert.equal(m.free.size, 0); assert.deepEqual([...m.gray].sort(), [a, b].sort(), 'viejo: todo el contorno en gris');
  assert.equal(freeChip(r, { stale: true }), 'Puntos libres: sin actualizar');
  assert.equal(freeMarks(d, { ok: false }, false).gray.size, 2); assert.match(freeChip({ ok: false }), /no resuelve/);
  const c = addPoint(d, 100, 0), ci = addCircle(d, c, 5, {}); d.pts[c].fixed = true; r = run(d);
  assert.equal(freeChip(r), '1 de 3 puntos libres · radios libres: 1'); assert.deepEqual(freeMarks(d, r, false).radii, [ci]);
});
t('sin nada fijo no dice «definido»', () => {
  const d = newDoc(), p = [[0, 0], [30, 0], [0, 20]].map(([x, y]) => addPoint(d, x, y)); p.forEach((q, i) => { addLine(d, q, p[(i + 1) % 3], {}); });
  addCon(d, { t: 'DIST', refs: [p[0], p[1]], v: 30 }); addCon(d, { t: 'DIST', refs: [p[0], p[2]], v: 20 }); addCon(d, { t: 'DIST', refs: [p[1], p[2]], v: Math.hypot(30, 20) });
  assert.equal(freeChip(run(d)), 'partes sin fijar: 1');
});
console.log(`\n${passed} pruebas de puntos libres a la vista pasaron`);
