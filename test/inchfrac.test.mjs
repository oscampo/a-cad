// Pulgadas: fracciones y numeros mixtos (5/8, 1_5/8) tecleados en cotas se muestran como se teclearon; «.875» sin cero inicial.
import assert from 'node:assert/strict';
import { evalExpr, setAngleMode } from '../src/expr.js';
import { dimText } from '../src/dims.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const v = (s, vars) => evalExpr(s, { vars }).value;
t('numero mixto: valor, precedencia y errores', () => {
  assert.equal(v('1_5/8'), 1.625); assert.equal(v('2*1_5/8'), 3.25); assert.equal(v('3_1/2+1'), 4.5);
  assert.equal(v('x_1', { x_1: { v: 7 } }), 7); // el subindice sigue siendo subindice
  assert.throws(() => v('1_5/0'), /denominador/);
});
t('etiqueta: fraccion, numero mixto y decimal sin cero inicial', () => {
  setAngleMode({ units: 'US', mmu: 25.4 });
  const doc = (x) => ({ pts: { a: { x: 0, y: 0 }, b: { x, y: 0 } }, lines: { l: { a: 'a', b: 'b' } }, circles: {}, arcs: {}, cons: {}, units: 'US', mmu: 25.4 });
  const txt = (x, extra) => dimText(doc(x), { t: 'LEN', refs: ['l'], v: x, ...extra });
  assert.equal(txt(0.625, { expr: '5/8' }), '5/8');
  assert.equal(txt(1.625, { expr: '1_5/8' }), '1_5/8');
  assert.equal(txt(0.625, { nz: true }), '.625');
  assert.equal(txt(0.625, {}), '0.625');
  assert.equal(txt(0.7, { expr: '5/8' }), '0.7'); // la formula ya no vale lo que mide: se dice el numero real
});
console.log(`inchfrac: ${passed} ok`);
