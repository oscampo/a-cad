// El solver (WASM de memoria fija) se aborta con un dibujo demasiado grande: no debe lanzar, debe avisar una vez y volver a servir.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initSolver, solve, onSolverAbort, solverMemory } from '../src/solver.js';
import { newDoc, addPoint, addLine, addCircle, addCon } from '../src/model.js';
import { linearArray, circularArray } from '../src/edit.js';
import { splitElement } from '../src/split.js';

await initSolver();
let passed = 0;
const t = async (name, fn) => { await fn(); passed++; console.log('ok  ' + name); };
const clone = (d) => JSON.parse(JSON.stringify(d));

function big() { // placa con matrices vinculadas de ~300 puntos (como la del banco, a mayor escala)
  const d = newDoc();
  const p = [addPoint(d, 0, 0), addPoint(d, 400, 0), addPoint(d, 400, 160), addPoint(d, 0, 160)]; d.pts[p[0]].fixed = true;
  const L = [0, 1, 2, 3].map((i) => addLine(d, p[i], p[(i + 1) % 4], {}));
  addCon(d, { t: 'H', refs: [L[0]] }); addCon(d, { t: 'V', refs: [L[1]] }); addCon(d, { t: 'H', refs: [L[2]] }); addCon(d, { t: 'V', refs: [L[3]] });
  addCon(d, { t: 'DIST', refs: [p[0], p[1]], v: 400 }); addCon(d, { t: 'DIST', refs: [p[1], p[2]], v: 160 });
  const c = addPoint(d, 20, 20), ci = addCircle(d, c, 4, {}); addCon(d, { t: 'RAD', refs: [ci], v: 4 });
  linearArray(d, [{ k: 'ci', id: ci }], [{ u: { x: 1, y: 0 }, s: 15, n: 24 }, { u: { x: 0, y: 1 }, s: 15, n: 8 }], { link: true, dims: true });
  const cen = addPoint(d, 200, 80); d.pts[cen].fixed = true; const c2 = addPoint(d, 230, 80), ci2 = addCircle(d, c2, 3, {}); addCon(d, { t: 'RAD', refs: [ci2], v: 3 });
  circularArray(d, [{ k: 'ci', id: ci2 }], { c: { x: 200, y: 80, id: cen }, step: (2 * Math.PI) / 72, n: 72, link: true, cid: cen });
  return d;
}
const small = () => { const d = newDoc(); const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0); d.pts[a].fixed = true; addCon(d, { t: 'DIST', refs: [a, b], v: 12 }); return d; };

await t('aborto por memoria: la resolucion falla con oom, no lanza, avisa una vez y el solver vuelve a servir', async () => {
  let avisos = 0; onSolverAbort(() => { avisos++; });
  const d = big();
  assert.ok(Object.keys(d.pts).length > 280, `tamaño (${Object.keys(d.pts).length} puntos)`);
  const r = solve(clone(d), []);
  assert.equal(r.ok, false); assert.equal(r.oom, true, 'marca oom');
  assert.equal(solve(clone(d), []).oom, true, 'mientras reinicia sigue devolviendo oom, sin lanzar');
  assert.equal(avisos, 1, 'un solo aviso');
  let ok = false;
  for (let i = 0; i < 100 && !ok; i++) { await new Promise((r) => setTimeout(r, 50)); ok = solve(small(), []).ok; }
  assert.ok(ok, 'tras reiniciarse, un dibujo chico resuelve');
});

await t('con la memoria ampliada, como en la app, ese mismo dibujo resuelve', async () => {
  await initSolver(new Uint8Array(readFileSync(new URL('../node_modules/@salusoft89/planegcs/dist/planegcs_dist/planegcs.wasm', import.meta.url))));
  assert.equal(solverMemory(), 128);
  const r = solve(big(), []); assert.equal(r.oom, undefined); assert.equal(r.ok, true);
});

console.log(`\n${passed} pruebas pasaron`);
