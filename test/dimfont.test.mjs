// La fuente propia de una cota de medida (k.font): llega al diseño de la etiqueta y a la exportación SVG.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addCon } from '../src/model.js';
import { layoutDim } from '../src/dims.js';
import { exportSVG } from '../src/export.js';
import { fontCss } from '../src/text.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (dimText) => { const d = newDoc(); if (dimText) { d.dimText = true; d.dimH = 3; } const a = addPoint(d, 0, 0), b = addPoint(d, 40, 0); const k = addCon(d, { t: 'DIST', refs: [a, b], v: 40, off: 10 }); return { d, k }; };

for (const dimText of [false, true]) {
  t(`la etiqueta lleva la fuente de la cota (con la letra de los textos ${dimText ? 'activada' : 'apagada'})`, () => {
    const { d, k } = mk(dimText);
    const view = { s: 5, ox: 0, oy: 0 };
    assert.equal(layoutDim(d, d.cons[k], view).label.font, undefined);
    d.cons[k].font = 'serif';
    assert.equal(layoutDim(d, d.cons[k], view).label.font, 'serif');
    const ff = fontCss('serif').replace(/"/g, "'");
    assert.notEqual(ff, 'sans-serif');
    const before = exportSVG({ ...d, cons: { ...d.cons, [k]: { ...d.cons[k], font: undefined } } });
    assert.ok(!before.includes(`font-family="${ff}"`), 'sin fuente propia no sale con la serif');
    assert.ok(exportSVG(d).includes(`font-family="${ff}"`), 'con fuente propia la etiqueta sale con ella');
  });
}
console.log(`${passed} pruebas de la fuente de las cotas`);
