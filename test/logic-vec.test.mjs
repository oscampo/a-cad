// Los operadores logicos (not, and, or, xor, con o sin barra) sobre vectores y matrices: elemento a elemento, 0 o 1, como las comparaciones.
import assert from 'node:assert/strict';
import { evalExpr } from '../src/expr.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const BS = String.fromCharCode(92);
const m = (s) => evalExpr(s, { vars: {}, allowMat: true }).mat;
const v = (s) => evalExpr(s, { vars: {}, allowMat: true }).value;

t('xor, and y or entre dos vectores del mismo tamano: elemento a elemento', () => {
  assert.deepEqual(m('[1,1,0,1] xor [1,0,1,0]'), [[0, 1, 1, 1]]);
  assert.deepEqual(m('[1,1,0,1] ' + BS + 'xor [1,0,1,0]'), [[0, 1, 1, 1]]);
  assert.deepEqual(m('[1,1,0,1] and [1,0,1,0]'), [[1, 0, 0, 0]]);
  assert.deepEqual(m('[1,1,0,1] or [1,0,1,0]'), [[1, 1, 1, 1]]);
});

t('not sobre un vector; cualquier valor distinto de 0 cuenta como verdadero', () => {
  assert.deepEqual(m('not [1,0,2]'), [[0, 1, 0]]);
  assert.deepEqual(m('[1,0,2] and 1'), [[1, 0, 1]]);
});

t('un numero con un vector: el numero vale para todos los elementos; una matriz 2x2', () => {
  assert.deepEqual(m('0 or [1,0,2]'), [[1, 0, 1]]);
  assert.deepEqual(m('[1,2;0,3] and [0,1;1,1]'), [[0, 1], [0, 1]]);
});

t('el resultado de una comparacion se combina: (v > 1) and (v < 5)', () => {
  assert.deepEqual(m('([1,3,7] > 1) and ([1,3,7] < 5)'), [[0, 1, 0]]);
});

t('tamanos distintos dan un error claro; los escalares siguen como antes', () => {
  assert.throws(() => m('[1,1] xor [1,0,1]'), /mismo tamaño/);
  assert.equal(v('1 xor 0'), 1);
  assert.equal(v('1 and 0 or 1'), 1);
  assert.equal(v('not 0'), 1);
});

console.log(`\n${passed} pruebas de logica con vectores pasaron`);
