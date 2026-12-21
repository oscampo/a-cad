// Unidad de longitud de la interfaz: mm, o pulgadas con el sistema anglosajon del documento.
import assert from 'node:assert/strict';
import { lenUnit, toUi, fromUi, pageLabel } from '../src/lenui.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const SI = {}, US = { units: 'US' };
t('SI: mm sin cambios', () => { assert.equal(lenUnit(SI).n, 'mm'); assert.equal(toUi(215.9, SI), 215.9); assert.equal(fromUi(215.9, SI), 215.9); });
t('anglosajon: pulgadas, y de vuelta a mm sin deriva', () => {
  assert.equal(lenUnit(US).n, 'in'); assert.equal(toUi(215.9, US), 8.5); assert.equal(toUi(279.4, US), 11);
  assert.equal(fromUi(8.5, US), 215.9); assert.equal(fromUi(11, US), 279.4); assert.equal(fromUi(1, US), 25.4);
});
t('etiquetas de las paginas en la unidad del documento', () => {
  assert.equal(pageLabel('Carta', 215.9, 279.4, SI), 'Carta (215,9 × 279,4 mm)');
  assert.equal(pageLabel('Carta', 215.9, 279.4, US), 'Carta (8,5 × 11 in)');
  assert.equal(pageLabel('A4', 210, 297, US), 'A4 (8,27 × 11,69 in)');
});
console.log(`${passed} pruebas`);
