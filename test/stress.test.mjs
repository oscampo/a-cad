// Banco de pruebas con dibujos sinteticos: las operaciones que copian y reparten (Dividir, matrices vinculadas, espejo,
// copiar y pegar) no deben crear restricciones redundantes ni conflictos, y el solver debe resolver en un tiempo razonable.
// Nacio de un dibujo real de 222 puntos que no resolvia (136 conflictos, 6,6 s): ninguna prueba chica lo habia visto venir.
import assert from 'node:assert/strict';
import { initSolver, solve, redundantCons } from '../src/solver.js';
import { newDoc, addPoint, addLine, addCircle, addCon } from '../src/model.js';
import { linearArray, mirrorCopy, circularArray, clipOf, pasteClip } from '../src/edit.js';
import { splitElement } from '../src/split.js';

await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const clone = (d) => JSON.parse(JSON.stringify(d));

// Placa rectangular sin restricciones de mas: 6 restricciones para 6 grados de libertad.
function plate(d, w = 120, h = 60) {
  const p = [addPoint(d, 0, 0), addPoint(d, w, 0), addPoint(d, w, h), addPoint(d, 0, h)];
  d.pts[p[0]].fixed = true;
  const L = [0, 1, 2, 3].map((i) => addLine(d, p[i], p[(i + 1) % 4], {}));
  addCon(d, { t: 'H', refs: [L[0]] }); addCon(d, { t: 'V', refs: [L[1]] }); addCon(d, { t: 'H', refs: [L[2]] }); addCon(d, { t: 'V', refs: [L[3]] });
  addCon(d, { t: 'DIST', refs: [p[0], p[1]], v: w }); addCon(d, { t: 'DIST', refs: [p[1], p[2]], v: h });
  return { p, L };
}
function hole(d, x, y, r = 4) { const c = addPoint(d, x, y), ci = addCircle(d, c, r, {}); addCon(d, { t: 'RAD', refs: [ci], v: r }); return { c, ci }; }
function splitSides(d, L, n, gap) {
  for (const l of [L[0], L[2]]) {
    const a = d.pts[d.lines[l].a];
    splitElement(d, l, Array.from({ length: n - 1 }, (_, i) => addPoint(d, a.x + (i + 1) * gap, a.y)));
  }
}
// Resuelve y comprueba que todo cuadra. Devuelve los milisegundos.
function check(name, d, maxMs = 3000) {
  const t0 = performance.now(), r = solve(clone(d), []), ms = performance.now() - t0;
  assert.ok(r.ok, `${name}: resuelve (estado ${r.status}, ${r.conflicts.length} conflictos)`);
  assert.deepEqual(redundantCons(clone(d)), [], `${name}: sin restricciones redundantes`);
  assert.ok(ms < maxMs, `${name}: resuelve en menos de ${maxMs} ms (${ms.toFixed(0)})`);
  return ms;
}

t('banco: placa base y Dividir en 5 trozos por lado no dejan redundantes', () => {
  const a = newDoc(); plate(a); check('placa', a);
  const d = newDoc(); const { L } = plate(d); splitSides(d, L, 5, 24); check('dividir', d);
});

t('banco: matriz lineal vinculada 5x3 y matriz circular de 12', () => {
  const d = newDoc(); plate(d);
  const h = hole(d, 20, 20); addCon(d, { t: 'DIST', refs: [Object.keys(d.pts)[0], h.c], v: 28.28 });
  linearArray(d, [{ k: 'ci', id: h.ci }], [{ u: { x: 1, y: 0 }, s: 20, n: 4 }, { u: { x: 0, y: 1 }, s: 15, n: 2 }], { link: true, dims: true });
  check('matriz lineal', d);
  const e = newDoc(); plate(e);
  const cen = addPoint(e, 60, 30); e.pts[cen].fixed = true;
  const h2 = hole(e, 80, 30);
  circularArray(e, [{ k: 'ci', id: h2.ci }], { c: { x: 60, y: 30, id: cen }, step: Math.PI / 6, n: 12, link: true, cid: cen, dims: true });
  check('matriz circular', e);
});

t('banco: espejo vinculado y copiar y pegar', () => {
  const d = newDoc(); const { L } = plate(d); const h = hole(d, 20, 20);
  const ax = addLine(d, addPoint(d, 130, -10), addPoint(d, 130, 70), {});
  d.pts[d.lines[ax].a].fixed = true; d.pts[d.lines[ax].b].fixed = true;
  mirrorCopy(d, [...L.map((id) => ({ k: 'ln', id })), { k: 'ci', id: h.ci }], d.pts[d.lines[ax].a], d.pts[d.lines[ax].b], { axis: ax });
  check('espejo', d);
  const e = newDoc(); const P = plate(e); const h2 = hole(e, 20, 20);
  const clip = clipOf(e, [...P.L.map((id) => ({ k: 'ln', id })), { k: 'ci', id: h2.ci }]);
  for (let i = 1; i <= 5; i++) pasteClip(e, clip, { x: 60 + i * 150, y: 30 });
  check('copiar y pegar', e);
});

t('banco: dibujo combinado de ~100 puntos (dividir + matriz lineal + matriz circular): resuelve, sin redundantes y el arrastre responde', () => {
  const d = newDoc(); const { L } = plate(d, 400, 160); splitSides(d, L, 10, 40);
  const h = hole(d, 20, 20); addCon(d, { t: 'DIST', refs: [Object.keys(d.pts)[0], h.c], v: 28.28 });
  linearArray(d, [{ k: 'ci', id: h.ci }], [{ u: { x: 1, y: 0 }, s: 15, n: 10 }, { u: { x: 0, y: 1 }, s: 15, n: 4 }], { link: true, dims: true });
  const cen = addPoint(d, 200, 80); d.pts[cen].fixed = true;
  const h2 = hole(d, 230, 80, 3);
  circularArray(d, [{ k: 'ci', id: h2.ci }], { c: { x: 200, y: 80, id: cen }, step: (2 * Math.PI) / 24, n: 24, link: true, cid: cen });
  const n = Object.keys(d.pts).length;
  assert.ok(n > 90, `tamaño de la prueba (${n} puntos)`);
  check('combinado', d, 2000);
  const tgt = Object.keys(d.pts).find((id) => !d.pts[id].fixed && Object.values(d.circles).some((c) => c.c === id));
  const t0 = performance.now(), r = solve(clone(d), [{ id: tgt, x: d.pts[tgt].x + 3, y: d.pts[tgt].y + 2 }]), ms = performance.now() - t0;
  assert.ok(r.ok, 'el arrastre de un agujero resuelve');
  assert.ok(ms < 1500, `el arrastre responde en menos de 1,5 s (${ms.toFixed(0)} ms)`);
});

console.log(`\n${passed} pruebas pasaron`);
