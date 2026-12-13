// Edicion de scripts en un campo de texto: Enter con sangria, Tab, y los niveles de las guias de indentacion.
import assert from 'node:assert/strict';
import { codeKey, guideLevels, INDENT } from '../src/codeedit.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

t('Enter: misma sangria, y 2 espacios mas tras «:»', () => {
  assert.deepEqual(codeKey('Enter', false, '  x:1', 5, 5), { v: '  x:1\n  ', s: 8, e: 8 });
  assert.deepEqual(codeKey('Enter', false, 'for i in 1..n:', 14, 14), { v: 'for i in 1..n:\n' + INDENT, s: 17, e: 17 });
});

t('Tab y Shift+Tab: una linea y varias', () => {
  assert.equal(codeKey('Tab', false, 'x', 1, 1).v, 'x' + INDENT);
  assert.equal(codeKey('Tab', false, 'a\nb', 0, 3).v, '  a\n  b');
  assert.equal(codeKey('Tab', true, '  a\n  b', 0, 7).v, 'a\nb');
});

t('guias: un nivel por cada 2 espacios; las lineas en blanco heredan el menor de sus vecinas', () => {
  assert.deepEqual(guideLevels('f(x):\n  a\n    b\n\n  c\nz'), [0, 1, 2, 1, 1, 0]);
  assert.deepEqual(guideLevels('  a\n\n\n      b'), [1, 1, 1, 3]);
  assert.deepEqual(guideLevels('a\n\n'), [0, 0, 0]); // en blanco al final: ninguna
  assert.deepEqual(guideLevels('\n  a'), [0, 1]); // en blanco al principio: ninguna
  assert.deepEqual(guideLevels('   x'), [1]); // sangria impar: solo cuentan los pares completos
});
console.log(passed + ' pruebas OK');
