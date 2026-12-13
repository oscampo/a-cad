// Buscar y reemplazar en el texto de un script: sin regex, con «palabra completa» a la manera de los nombres de A-CAD.
import assert from 'node:assert/strict';
import { findAll, stepMatch, replaceAll, lineCol } from '../src/findtext.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

t('buscar: tal cual, sin distinguir mayusculas por defecto; los simbolos de regex no lo son', () => {
  assert.deepEqual(findAll('Total total TOTAL', 'total').map((m) => m.start), [0, 6, 12]);
  assert.deepEqual(findAll('Total total TOTAL', 'total', { matchCase: true }).map((m) => m.start), [6]);
  assert.equal(findAll('a.b a*b (x)', '.').length, 1); // el punto es un punto
  assert.equal(findAll('a.b a*b (x)', '(x)').length, 1);
  assert.deepEqual(findAll('abc', ''), []);
  assert.deepEqual(findAll('a\nb', 'a\nb'), []); // una linea de busqueda: sin saltos
  assert.deepEqual(findAll('aaaa', 'aa').map((m) => m.start), [0, 2]); // no se solapan
});

t('palabra completa: «x» no esta en «max», «x_1» ni «JC_{DN}»; si en «x+1», «(x)» y «f(x)»', () => {
  const w = (txt, q) => findAll(txt, q, { word: true }).length;
  assert.equal(w('max x_1 JC_{DN} x+1 (x) f(x)', 'x'), 3);
  assert.equal(w('JC_{DN}(2026) y JC_{DN}', 'JC_{DN}'), 2); // el nombre entero, con sus llaves, si
  assert.equal(w('JC_{DN}', 'DN'), 0); // «DN» es parte del nombre
  assert.equal(w('ε εx xε', 'ε'), 1); // letras griegas: «\b» de JavaScript no las entiende, esto si
  assert.equal(w("T' T'' T", 'T'), 1); // las primas son parte del nombre
  assert.equal(w('año añ', 'añ'), 1);
});

t('siguiente y anterior dan la vuelta', () => {
  const m = findAll('a b a b a', 'a');
  assert.equal(stepMatch(m, 0, 1), 0); assert.equal(stepMatch(m, 1, 1), 1); assert.equal(stepMatch(m, 9, 1), 0);
  assert.equal(stepMatch(m, 5, -1), 1); assert.equal(stepMatch(m, 4, -1), 0); assert.equal(stepMatch(m, 0, -1), 2);
  assert.equal(stepMatch([], 0, 1), -1);
});

t('reemplazar todo: cuenta y respeta lo que no coincide', () => {
  assert.deepEqual(replaceAll('i+mix+i', 'i', 'k', { word: true }), { text: 'k+mix+k', count: 2 });
  assert.deepEqual(replaceAll('i+mix+i', 'i', 'k'), { text: 'k+mkx+k', count: 3 });
  assert.deepEqual(replaceAll('abc', 'z', 'y'), { text: 'abc', count: 0 });
});

t('linea y columna', () => {
  assert.deepEqual(lineCol('ab\ncde\nf', 5), { line: 1, col: 2 });
  assert.deepEqual(lineCol('ab', 0), { line: 0, col: 0 });
});
console.log(passed + ' pruebas OK');
