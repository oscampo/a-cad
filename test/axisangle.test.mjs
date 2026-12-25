// Cota de ángulo con ejes, líneas de centro y brazos de marca de centro: las mismas reglas que con cualquier línea (dims.js, newAngle)
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCon, addCircle } from '../src/model.js';
import { addCenterline, updateCenterlines } from '../src/centerline.js';
import { syncMarkAxes, updateMarkAxes } from '../src/centers.js';
import { initSolver, solve, addConsSolved, absorbRedundantCons } from '../src/solver.js';
import { angSector, angTrue, newAngle } from '../src/dims.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const L = (d, x1, y1, x2, y2, o = {}) => addLine(d, addPoint(d, x1, y1), addPoint(d, x2, y2), o);
const H = (d, l) => { addCon(d, { t: 'H', refs: [l] }); return l; };
// Una recta horizontal de cada clase, centrada en el origen; con su dirección ya definida
const KINDS = {
  normal: (d) => H(d, L(d, -50, 0, 50, 0)),
  eje: (d) => H(d, L(d, -50, 0, 50, 0, { ltype: 'eje' })),
  centro: (d) => addCenterline(d, H(d, L(d, -50, 10, 50, 10)), H(d, L(d, -50, -10, 50, -10))).id,
  marca: (d) => { const c = addCircle(d, addPoint(d, 0, 0), 40, {}); d.circles[c].cm = true; syncMarkAxes(d); updateMarkAxes(d); return Object.keys(d.lines).find((l) => d.lines[l].mc?.[1] === 0); },
};
const R = Math.PI / 180, ray = (d, deg, r0 = 5, r1 = 60) => L(d, r0 * Math.cos(deg * R), r0 * Math.sin(deg * R), r1 * Math.cos(deg * R), r1 * Math.sin(deg * R));
const shown = (d, k) => angSector(d, k).val;
const put = (d, k, val) => { const e = structuredClone(d), r = addConsSolved(e, [{ ...k, cur: val, v: angTrue(e, { ...k, cur: val }, val) }]); updateCenterlines(e); updateMarkAxes(e); return { e, ok: r.ok, id: Object.keys(e.cons).find((c) => !d.cons[c]) }; };

for (const [name, mk] of Object.entries(KINDS)) t(`${name}: mismo ángulo, orden y límites que las demás líneas`, () => {
  for (const [deg, r0, r1, want] of [[30, 5, 60, 30], [30, 0, 60, 30], [30, 60, 5, 30], [150, 5, 60, 30], [-40, 5, 60, 40], [100, 5, 60, 80], [90, 5, 60, 90]]) {
    const d = newDoc(), b = mk(d), l = ray(d, deg, r0, r1);
    for (const refs of [[b, l], [l, b]]) {
      const k = newAngle(d, ...refs); assert.ok(Math.abs(shown(d, k) - want) < 1e-6, `${deg}° ${refs}: ${shown(d, k)}`);
      const p = put(d, k, want); assert.ok(p.ok); assert.ok(Math.hypot(p.e.pts[d.lines[l].b].x - d.pts[d.lines[l].b].x, p.e.pts[d.lines[l].b].y - d.pts[d.lines[l].b].y) < 1e-6, 'con el mismo valor nada se mueve');
      const q = put(d, k, want - 10); assert.ok(q.ok); assert.ok(Math.abs(angSector(q.e, { ...q.e.cons[q.id], ref: true }).val - (want - 10)) < 1e-6, 'se puede cambiar');
    }
  }
  // ya definido por otra cota: con el mismo valor queda de referencia; con otro, conflicto
  const d = newDoc(), b = mk(d), l = ray(d, 30), h = H(d, L(d, -30, 90, 30, 90)); addCon(d, { ...newAngle(d, h, l), cur: 30 }); assert.ok(solve(d, []).ok);
  const k = newAngle(d, b, l), p = put(d, k, 30); assert.ok(p.ok); assert.deepEqual(absorbRedundantCons(p.e, [p.id]).dims, [p.id]); assert.ok(!put(d, k, 35).ok);
});
t('si el cruce no está en el punto medio, se acota el sector que une los segmentos', () => {
  const d = newDoc(), a = L(d, 0, 0, 50, 0), b = L(d, 0, 0, -40, 30), c = L(d, 20, 0, 60, 0), e = L(d, 0, 0, 40, 30);
  assert.ok(Math.abs(shown(d, newAngle(d, a, b)) - 143.13010235) < 1e-6); assert.ok(Math.abs(shown(d, newAngle(d, c, e)) - 36.86989765) < 1e-6);
  const p = L(d, 0, 10, 50, 10), z = newAngle(d, a, p); assert.deepEqual([z.s1, z.s2], [1, 1], 'paralelas: no hay vértice');
});
console.log(`\n${passed} pruebas de ángulos con ejes pasaron`);
