// Pulgadas: una fraccion o un entero con fraccion tecleado en una cota («5/8», «1+5/8») se dibuja como AsciiMath (entero y fraccion apilada);
// «.875» tecleado sin cero inicial se muestra «.875»; en SVG/DXF va como texto plano.
import assert from 'node:assert/strict';
import { evalExpr, setAngleMode } from '../src/expr.js';
import { dimTextBoth } from '../src/dims.js';
import { layoutText } from '../src/mathlayout.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { addCon } from '../src/model.js';
import { exportSVG } from '../src/export.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
t('«1+5/8» se evalua (sin sintaxis propia) y «1_5/8» ya no existe', () => {
  assert.equal(evalExpr('1+5/8').value, 1.625); assert.equal(evalExpr('2*(1+5/8)').value, 3.25);
  assert.throws(() => evalExpr('1_5/8'));
});
const doc = (x) => ({ pts: { a: { x: 0, y: 0 }, b: { x, y: 0 } }, lines: { l: { a: 'a', b: 'b' } }, circles: {}, arcs: {}, cons: {}, units: 'US', mmu: 25.4 });
const both = (x, extra) => { setAngleMode({ units: 'US', mmu: 25.4 }); return dimTextBoth(doc(x), { t: 'LEN', refs: ['l'], v: x, ...extra }); };
t('etiqueta: fraccion y entero con fraccion en AsciiMath, con texto plano para exportar', () => {
  assert.deepEqual(both(0.625, { expr: '5/8' }), { text: '$5/8$', plain: '5/8' });
  assert.deepEqual(both(1.625, { expr: '1+5/8' }), { text: '$1 5/8$', plain: '1 5/8' });
  assert.deepEqual(both(1.625, { expr: "1 + 5/8'in", du: 'in' }), { text: '$1 5/8" in"$', plain: '1 5/8 in' });
});
t('etiqueta: decimal sin cero inicial, decimal normal y formula que ya no vale lo que mide', () => {
  assert.equal(both(0.625, { nz: true }).text, '.625'); assert.equal(both(0.625, {}).text, '0.625');
  assert.equal(both(0.7, { expr: '5/8' }).text, '0.7');
  assert.equal(both(0.625, { expr: '5/8', ref: true }).text, '0.625'); // cota de referencia: sin fraccion (va en cursiva)
});
t('el motor de texto dibuja «1 5/8» con el entero y la fraccion apilada', () => {
  const d = newDoc(), p = addPoint(d, 0, 0), id = addText(d, p, both(1.625, { expr: '1+5/8' }).text);
  const L = layoutText(shownText(d, d.texts[id]).text, (s) => s.length * 0.5, '');
  assert.equal(L.prims.filter((q) => q.k === 'p').length, 1); // la barra de la fraccion
  assert.deepEqual(L.prims.filter((q) => q.k === 't').map((q) => q.s), ['1', '5', '8']);
});
t('SVG: la fraccion sale como texto plano «1 5/8», sin «$» ni comillas', () => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 1.625, 0); d.units = 'US'; d.mmu = 25.4; setAngleMode(d);
  addCon(d, { t: 'DIST', refs: [a, b], v: 1.625, expr: '1+5/8' });
  const svg = exportSVG(d, 1);
  assert.ok(svg.includes('>1 5/8<'), svg.match(/<text[^>]*>[^<]*</g)?.join('|')); assert.equal(svg.includes('$'), false);
});
t('etiqueta propia con <>: la fraccion sigue apilada, con su simbolo y su texto', () => {
  assert.deepEqual(both(1.875, { expr: '1+7/8', lbl: '"⌀<>"' }), { text: '$"⌀"1 7/8$', plain: '⌀1 7/8' });
  assert.deepEqual(both(0.625, { expr: '5/8', lbl: '"4x ⌀<> PASANTE"' }), { text: '$"4x ⌀"5/8" PASANTE"$', plain: '4x ⌀5/8 PASANTE' });
  assert.deepEqual(both(1.875, { expr: '1.875', lbl: '"⌀<>"' }), { text: '⌀1.875' }); // sin fraccion tecleada, como antes
});
console.log(`inchfrac: ${passed} ok`);
