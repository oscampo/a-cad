// Unidad de longitud de la interfaz: mm, o pulgadas con el sistema anglosajon del documento.
import assert from 'node:assert/strict';
import { lenUnit, toUi, fromUi, mmToUi, mmToUnits, mmuOf, pageLabel } from '../src/lenui.js';
import { setAngleMode, parseValue } from '../src/expr.js';
import { dimUnit } from '../src/dims.js';
import { dimEval } from '../src/params.js';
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
const IN = { units: 'US', mmu: 25.4 }; // unidad del dibujo = 1 in
t('con mmu 25,4 los numeros del dibujo ya son pulgadas: 8,5 se muestra 8,5 y 1 unidad son 25,4 mm', () => {
  assert.equal(mmuOf(IN), 25.4); assert.equal(mmuOf(SI), 1);
  assert.equal(toUi(8.5, IN), 8.5); assert.equal(fromUi(8.5, IN), 8.5); assert.equal(mmToUi(215.9, IN), 8.5); assert.equal(mmToUnits(215.9, IN), 8.5);
  assert.equal(toUi(215.9, US), 8.5); assert.equal(mmToUnits(215.9, SI), 215.9); // un archivo viejo en anglosajon (mmu 1) sigue en mm y se muestra en pulgadas
});
t('las unidades de las cotas pasan a la unidad del dibujo: «1 in» mide 1 con mmu 25,4 y 25,4 con mmu 1', () => {
  setAngleMode({}); assert.equal(parseValue("1'in"), 25.4); assert.equal(dimEval("2'cm", {}).v, 20); assert.equal(dimUnit('in').g, 25.4);
  setAngleMode(IN); assert.equal(parseValue("1'in"), 1); assert.equal(dimEval("2'cm", {}).v, 0.787401574803); assert.equal(dimUnit('in').g, 1); assert.equal(dimUnit('mm').g, 1 / 25.4);
  setAngleMode({}); assert.equal(dimUnit('in').g, 25.4); // el cache de dimUnit no se queda con el factor de antes
});
console.log(`${passed} pruebas`);
