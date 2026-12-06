// Letras acentuadas (y ñ, ü) como parte de un nombre de variable: «área», «ángulo_1», «Año»
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars, textVarErrors, renameTextVar } from '../src/params.js';
import { evalExpr, setAngleMode, TEXT_NAME_RE } from '../src/expr.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (...lines) => { const d = newDoc(); d.angles = 'rad'; d.decimal = '.'; setAngleMode(d); for (const x of lines) addText(d, addPoint(d, 0, 0), '$$' + x + '$$', { h: 5 }); return d; };
const val = (d, n) => textVars(d).vals[n]?.v;

t('nombres con acento y ñ en evalExpr', () => {
  assert.equal(evalExpr('área*2', { vars: { 'área': { v: 3, r: false } } }).value, 6);
  assert.equal(evalExpr('Año+niño', { vars: { 'Año': { v: 1, r: false }, 'niño': { v: 2, r: false } } }).value, 3);
});

t('acento con subindice y superindice de texto', () => {
  assert.equal(evalExpr('ángulo_1', { vars: { 'ángulo_1': { v: 5, r: false } } }).value, 5);
  assert.ok(TEXT_NAME_RE.test('ángulo_{máx}'));
  assert.ok(TEXT_NAME_RE.test('σ^{2}'));
  assert.ok(TEXT_NAME_RE.test('óptimo^{máx}'));
});

t('definicion y lectura en un texto', () => {
  const d = mk('área:5', 'longitud:2', 'paso:área*longitud');
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(val(d, 'paso'), 10);
});

t('multiple asignacion con acentos', () => {
  const d = mk('[á,é]:[1,2]', 's:á+é');
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(val(d, 's'), 3);
});

t('renombrar a un nombre con acento', () => {
  const d = mk('L1:4', 'r:L1*2');
  const r = renameTextVar(d, 'L1', 'Ángulo');
  assert.ok(!r.error, r.error);
  assert.equal(val(d, 'r'), 8);
});

console.log(passed + ' ok');
