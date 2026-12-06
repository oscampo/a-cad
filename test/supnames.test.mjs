// Superindices en los nombres, como los subindices: «x^{1}» (llaves = texto) es una variable con superindice, distinta de la potencia «x^(1)» y «x^1».
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars, textVarErrors, renameTextVar } from '../src/params.js';
import { textValue } from '../src/text.js';
import { evalExpr, setAngleMode, normName, TEXT_NAME_RE } from '../src/expr.js';
import { parse } from '../src/asciimath.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const plain = (s) => s.replace(/[-]/g, '');
const mk = (...lines) => { const d = newDoc(); d.angles = 'rad'; d.decimal = '.'; setAngleMode(d); for (const x of lines) addText(d, addPoint(d, 0, 0), '$$' + x + '$$', { h: 5 }); return d; };
const val = (d, n) => textVars(d).vals[n]?.v;
const V = { x: { v: 3, r: false } };

t('^(1) y ^1 son la potencia; ^{1} es un nombre con superindice de texto', () => {
  assert.equal(evalExpr('x^(2)', { vars: V }).value, 9);
  assert.equal(evalExpr('x^2', { vars: V }).value, 9);
  assert.equal(evalExpr('x^{2}', { vars: { ...V, 'x^{2}': { v: 5, r: false } } }).value, 5); // otra variable
  assert.throws(() => evalExpr('x^{2}', { vars: V }), /con llaves es el nombre de una variable con superíndice.*x\^\(2\)/s);
});

t('se definen y se leen: x^{1}, σ^{2}, T_{a}^{max}, x_1^{2}; y no chocan con x', () => {
  const d = mk('x:2', 'x^{1}:5', 'σ^{2}:4', 'T_{a}^{max}:7', 'x_1^{2}:3', 'r:x*x^{1}+σ^{2}+T_{a}^{max}+x_1^{2}');
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(val(d, 'x'), 2); assert.equal(val(d, 'x^{1}'), 5);
  assert.equal(val(d, 'r'), 2 * 5 + 4 + 7 + 3);
});

t('la potencia sigue igual al lado: x^1 y x^(2) valen lo de x', () => {
  const d = mk('x:3', 'a:x^1', 'b:x^(2)', 'c:x^{1}');
  assert.equal(val(d, 'a'), 3); assert.equal(val(d, 'b'), 9);
  assert.ok(textVars(d).errs.get('c'), 'x^{1} sin definir da error con explicacion');
  assert.match(textVars(d).errs.get('c'), /Para elevar a una potencia escribe x\^\(1\)/);
});

t('el nombre se normaliza (espacios dentro de las llaves) y las reglas de forma', () => {
  assert.equal(normName('x^{ 1 }'), 'x^{1}');
  for (const ok of ['x^{1}', 'σ^{2}', 'T_{a}^{max}', 'x_1^{2}', "x'^{2}"]) assert.ok(TEXT_NAME_RE.test(ok), ok);
  for (const bad of ['x^{}', 'x^1', 'x^(1)', '^{1}', 'x^{1}{2}']) assert.ok(!TEXT_NAME_RE.test(bad), bad);
});

t('se dibuja como superindice, el nombre en cursiva y el texto recto', () => {
  const d = mk('σ^{2}:4', 'T_{a}^{max}:7', 'σ^{2}+T_{a}^{max}=');
  assert.deepEqual(Object.values(d.texts).map((x) => plain(textValue(d, x))), ['$$σ^{2}:=4$$', '$$T_{a}^{max}:=7$$', '$$σ^{2}+T_{a}^{max}=11$$']);
  const ss = (s) => { const r = JSON.stringify(parse(s)); return { sub: r.includes('"sub":{"t":"txt"'), sup: r.includes('"sup":{"t":"txt"') }; };
  assert.deepEqual(ss('T_{a}^{max}'), { sub: true, sup: true }); // el nombre entre las marcas NM0/NM1: subindice y superindice como texto
  assert.deepEqual(ss('σ^{2}'), { sub: false, sup: true });
});

t('renombrar una variable con superindice', () => {
  const d = mk('x^{1}:5', 'y:x^{1}*2');
  assert.equal(renameTextVar(d, 'x^{1}', 'z^{2}').error, undefined);
  assert.deepEqual(Object.values(d.texts).map((x) => x.text), ['$$z^{2}:5$$', '$$y:z^{2}*2$$']);
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(val(d, 'y'), 10);
});

t('en un script: x^{1}:5 asigna y se lee', () => {
  const d = newDoc(); d.angles = 'rad'; d.decimal = '.'; setAngleMode(d);
  addText(d, addPoint(d, 0, 0), '%\n  s^{2}:3\n  r:s^{2}*4', { h: 5 });
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(val(d, 'r'), 12);
});

console.log(`\n${passed} pruebas de superindices en nombres pasaron`);
