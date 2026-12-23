// Cotas que el solver rechazaba aunque cabian: por el salto (solveDims las lleva por pasos) y por los ejes automaticos de los que nada depende.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCircle, addArc, addCon } from '../src/model.js';
import { syncMarkAxes, updateMarkAxes } from '../src/centers.js';
import { initSolver, solve, solveDims, dimSolver, addConsSolved, contradictoryCons } from '../src/solver.js';
import { settle } from '../src/params.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
// Placa de esquinas redondeadas con 1 a 3 agujeros acotados desde las esquinas; con s impar, todos los circulos y arcos llevan marca de centro.
function placa(s) {
  let q = (s * 7919) % 2147483647; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const d = newDoc(), w = 40 + 60 * R(), h = 30 + 40 * R(), r = 3 + 5 * R();
  const p = [[r, 0], [w - r, 0], [w, r], [w, h - r], [w - r, h], [r, h], [0, h - r], [0, r]].map(([x, y]) => addPoint(d, x, y));
  const L = [0, 2, 4, 6].map((i) => addLine(d, p[i], p[i + 1], {}));
  const cs = [[w - r, r], [w - r, h - r], [r, h - r], [r, r]].map(([x, y]) => addPoint(d, x, y));
  const ar = [[1, 2], [3, 4], [5, 6], [7, 0]].map(([a, b], i) => addArc(d, cs[i], p[a], p[b], r, {}));
  [[1, 0], [2, 1], [3, 1], [4, 2], [5, 2], [6, 3], [7, 3], [0, 0]].forEach(([pt, l], j) => addCon(d, { t: 'TANEP', refs: [L[l], ar[j >> 1], p[pt]] }));
  L.forEach((l, i) => addCon(d, { t: i % 2 ? 'V' : 'H', refs: [l] }));
  ar.slice(1).forEach((x) => addCon(d, { t: 'EQR', refs: [ar[0], x] })); d.pts[cs[3]].fixed = true;
  addCon(d, { t: 'RAD', refs: [ar[0]], v: r });
  const ancho = addCon(d, { t: 'DIST', refs: [cs[3], cs[0]], v: w - 2 * r }); addCon(d, { t: 'DIST', refs: [cs[0], cs[1]], v: h - 2 * r });
  for (let i = 0; i < 1 + (s % 3); i++) {
    const c = addPoint(d, w * (0.25 + 0.5 * R()), h * (0.3 + 0.4 * R())), ci = addCircle(d, c, 2 + 2 * R(), {}), k = cs[i % 4];
    addCon(d, { t: 'RAD', refs: [ci], v: d.circles[ci].r });
    addCon(d, { t: 'DIST', refs: [k, c], v: Math.hypot(d.pts[k].x - d.pts[c].x, d.pts[k].y - d.pts[c].y) });
    if (s % 2) d.circles[ci].cm = true;
  }
  if (s % 2) { ar.forEach((x) => { d.arcs[x].cm = true; }); syncMarkAxes(d); updateMarkAxes(d); }
  return { d, ancho, cs };
}
const largo = (d, a, b) => Math.hypot(d.pts[a].x - d.pts[b].x, d.pts[a].y - d.pts[b].y);

t('un salto grande que falla de golpe entra por pasos, con el valor exacto y todo cumplido', () => {
  const { d, ancho, cs } = placa(4), v = d.cons[ancho].v * 0.2; d.cons[ancho].v = v;
  assert.equal(solve(structuredClone(d), []).ok, false, 'de golpe no resuelve (si algun dia lo hace, hay que buscar otro caso)');
  const e = structuredClone(d);
  assert.equal(solveDims(d).ok, true); assert.equal(d.cons[ancho].v, v); assert.ok(Math.abs(largo(d, cs[3], cs[0]) - v) < 1e-6);
  assert.equal(solve(d, []).ok, true);
  assert.equal(settle(e, dimSolver(), []).ok, true, 'tambien por settle, como al editar la cota');
});
t('un valor imposible se rechaza y el dibujo queda identico, con el fallo del intento directo', () => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 10, 0), c = addPoint(d, 5, 5); d.pts[a].fixed = true;
  addCon(d, { t: 'DIST', refs: [a, b], v: 10 }); addCon(d, { t: 'DIST', refs: [b, c], v: Math.hypot(5, 5) });
  const k = addCon(d, { t: 'DIST', refs: [a, c], v: Math.hypot(5, 5) }); d.cons[k].v = 100;
  const bak = JSON.stringify(d), r = solveDims(d);
  assert.equal(r.ok, false); assert.equal(JSON.stringify(d), bak);
});
t('una cota nueva que contradice a otra se sigue rechazando', () => {
  const { d, ancho, cs } = placa(4), n = Object.keys(d.cons).length;
  const r = addConsSolved(d, [{ t: 'DIST', refs: [cs[3], cs[0]], v: d.cons[ancho].v * 2 }]);
  assert.equal(r.ok, false); assert.equal(Object.keys(d.cons).length, n);
});
t('un angulo tambien va por pasos, por el camino corto', () => {
  const d = newDoc(), o = addPoint(d, 0, 0), a = addPoint(d, 10, 0), b = addPoint(d, 10, 1); d.pts[o].fixed = d.pts[a].fixed = true;
  const k = addCon(d, { t: 'ANG', refs: [addLine(d, o, a, {}), addLine(d, o, b, {})], v: 170 }); addCon(d, { t: 'DIST', refs: [o, b], v: 10 });
  assert.equal(solveDims(d).ok, true); assert.equal(d.cons[k].v, 170);
  assert.ok(Math.abs((Math.atan2(d.pts[b].y, d.pts[b].x) * 180) / Math.PI - 170) < 1e-6);
});
t('las marcas de centro de las que nada depende no impiden cambiar una cota, y quedan en su sitio', () => {
  const { d, ancho } = placa(7); d.cons[ancho].v *= 2.5;
  assert.equal(solve(d, []).ok, true);
  assert.equal(updateMarkAxes(d), 0, 'los ejes ya siguen a sus circulos');
});
t('un eje con una restriccion si se manda al solver: el circulo la obedece', () => {
  const d = newDoc(), c = addPoint(d, 10, 5), ci = addCircle(d, c, 4, {}), q = addPoint(d, 30, 8); d.pts[q].fixed = true; d.circles[ci].cm = true; syncMarkAxes(d); updateMarkAxes(d);
  const eje = Object.keys(d.lines).find((l) => d.lines[l].mc[1] === 0); addCon(d, { t: 'PONL', refs: [q, eje] });
  assert.equal(solve(d, []).ok, true); assert.ok(Math.abs(d.pts[c].y - 8) < 1e-6);
});
t('contradictoryCons: si las señaladas no bastan se prueban todas; nunca devuelve reglas internas de un arco', () => {
  const { d, ancho } = placa(4); const otra = addCon(d, { t: 'DIST', refs: [...d.cons[ancho].refs], v: d.cons[ancho].v + 7 });
  const r = contradictoryCons(d);
  assert.ok(r && r.ids.length, 'encuentra culpable'); assert.ok(r.ids.every((id) => d.cons[id]), 'son restricciones del dibujo');
  const e = structuredClone(d); for (const id of r.ids) delete e.cons[id]; for (const [id, [x, y]] of Object.entries(r.pts)) Object.assign(e.pts[id], { x, y });
  assert.equal(solve(e, []).ok, true); assert.ok(d.cons[otra]);
});
console.log(`dimsteps: ${passed} ok`);
