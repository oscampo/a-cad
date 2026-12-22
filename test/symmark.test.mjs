// Marca de simetria: agrupa por eje las restricciones ocultas de la herramienta Simetria.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addArc, addCon } from '../src/model.js';
import { symGroups, symGroupOf, symExpand } from '../src/symmark.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = () => {
  const d = newDoc(), P = (x, y) => addPoint(d, x, y);
  const axis = addLine(d, P(0, -10), P(0, 10));
  const c = P(-10, 0), a = P(-5, 0), b = P(-10, 5), C = P(10, 0), A = P(5, 0), B = P(10, 5);
  const arc = addArc(d, c, a, b, 5), mir = addArc(d, C, A, B, 5);
  const sym = [[c, C], [a, A], [b, B]].map(([p, q]) => addCon(d, { t: 'SYM', refs: [p, q, axis], hidden: true }));
  const eqr = addCon(d, { t: 'EQR', refs: [arc, mir], hidden: true });
  const free = addArc(d, P(30, 0), P(35, 0), P(30, 5), 5);
  const other = addCon(d, { t: 'EQR', refs: [arc, free], hidden: true });
  return { d, axis, arc, mir, sym, eqr, other };
};
t('un grupo por eje, con las SYM, su igual radio y los elementos reflejados', () => {
  const { d, axis, arc, mir, sym, eqr } = mk(), [g, ...rest] = symGroups(d);
  assert.equal(rest.length, 0); assert.equal(g.axis, axis); assert.deepEqual(g.sym, sym); assert.deepEqual(g.eqr, [eqr]);
  assert.deepEqual(g.items.map((i) => i.id).sort(), [arc, mir].sort());
});
t('quitar la marca quita toda la simetria y nada mas', () => {
  const { d, sym, eqr, other } = mk();
  assert.deepEqual(symExpand(d, [sym[1]]).sort(), [...sym, eqr].sort());
  assert.deepEqual(symExpand(d, [other]), [other]); assert.equal(symGroupOf(d, other), null);
});
console.log(`symmark: ${passed} ok`);
