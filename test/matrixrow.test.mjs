// Fila nueva al teclear «;» (o «|» con coma decimal) dentro de «[...]»: salto de linea y sangria bajo el primer elemento; Retroceso lo deshace.
// «|» marca el cursor en los estados de prueba (en el texto real, «|» solo aparece con coma decimal: se escribe con la marca de fila «@»).
import assert from 'node:assert/strict';
import { matrixRowInsert, matrixRowDelete } from '../src/autopair.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const parse = (st) => { const k = st.indexOf('^'); return { v: st.replace('^', ''), s: k, e: k }; }; // «^»: el cursor
const show = (r) => r.v.slice(0, r.s) + '^' + r.v.slice(r.e);
const key = (st, ch, math = true, rowCh = ';') => { const p = parse(st), r = matrixRowInsert(p.v, p.s, p.e, ch, math, rowCh); return r ? show(r) : '='; };
const back = (st, math = true, rowCh = ';') => { const p = parse(st), r = matrixRowDelete(p.v, p.s, p.e, math, rowCh); return r ? show(r) : '='; };

t('la primera fila: el cursor queda debajo del primer elemento', () => {
  assert.equal(key('A:[1,2,3^]', ';'), 'A:[1,2,3;\n   ^]'); // «A:[» son 3 caracteres
  assert.equal(key('M:[1,2^]', ';'), 'M:[1,2;\n   ^]');
  assert.equal(key('[1,2^]', ';'), '[1,2;\n ^]');
  assert.equal(key('A:[ 1,2^]', ';'), 'A:[ 1,2;\n    ^]'); // con un espacio tras «[», bajo el «1»
});

t('las filas siguientes copian la sangria de la anterior; la matriz puede empezar en su propia linea', () => {
  assert.equal(key('A:[1,2,3;\n   4,5,6^]', ';'), 'A:[1,2,3;\n   4,5,6;\n   ^]');
  assert.equal(key('A:[\n  1,2^]', ';'), 'A:[\n  1,2;\n  ^]');
});

t('no actua dentro de una cadena, de un parentesis de la matriz, fuera de «[…]», con seleccion ni con otra tecla', () => {
  assert.equal(key('A:["a^"]', ';'), '='); // dentro de una cadena
  assert.equal(key('A:[f(1^)]', ';'), '='); // «;» separa los argumentos de f, no es una fila
  assert.equal(key('f(1^)', ';'), '='); // sin «[»
  assert.equal(key('A:[1,2^]', ','), '=');
  const p = parse('A:[1^,2]'); assert.equal(matrixRowInsert(p.v, 3, 5, ';', true, ';'), null); // con seleccion
  assert.equal(key('A:[1,2]^', ';'), '='); // ya cerrada
});

t('un «[» anidado en una funcion de la matriz y filas despues de un parentesis', () => {
  assert.equal(key('A:[f(1;2),3^]', ';'), 'A:[f(1;2),3;\n   ^]');
  assert.equal(key('B:[[1,2],3^]', ';'), 'B:[[1,2],3;\n   ^]'); // el cursor esta en la «[» de afuera (la de adentro ya se cerro)
  assert.equal(key('B:[[1,2^]]', ';'), 'B:[[1,2;\n    ^]]'); // dentro de la de adentro: su propia fila
});

t('con coma decimal la marca de fila es «|» y «;» no hace nada', () => {
  assert.equal(key('A:[1;2;3^]', '|', true, '|'), 'A:[1;2;3|\n   ^]');
  assert.equal(key('A:[1;2^]', ';', true, '|'), '=');
  assert.equal(key('A:[1;2^]', '|', true, ';'), '=');
});

t('solo dentro de una formula: fuera de «$…$» es texto normal', () => {
  assert.equal(key('$$A:[1,2^]$$', ';', false), '$$A:[1,2;\n     ^]$$'); // «$$A:[» son 5
  assert.equal(key('hola [1,2^]', ';', false), '=');
  assert.equal(key('$$a$$ y [1,2^]', ';', false), '=');
  assert.equal(key('$A:[1,2^]$', ';', false), '$A:[1,2;\n    ^]$');
});

t('Retroceso justo despues de la fila nueva quita el salto y la sangria; en otro caso, normal', () => {
  assert.equal(back('A:[1,2,3;\n   ^]'), 'A:[1,2,3;^]');
  assert.equal(back('A:[1,2,3;\n   4,5,6;\n   ^]'), 'A:[1,2,3;\n   4,5,6;^]');
  assert.equal(back('A:[1,2,3;\n   4^]'), '='); // hay algo escrito en la linea
  assert.equal(back('A:[1,2,3,\n   ^]'), '='); // la linea anterior no acaba en marca de fila
  assert.equal(back('A:[1,2,3;^]'), '=');
  assert.equal(back('A:(1;\n  ^)'), '='); // no es una matriz
});

t('el texto que sale se calcula y se dibuja como matriz (varias lineas dentro de $$…$$)', () => {
  const d = newDoc();
  const txt = '$$A:[1,2,3;\n     4,5,6]$$\n$$A_(2,3)=$$';
  const id = addText(d, addPoint(d, 0, 0), txt, {});
  assert.deepEqual(textVarErrors(d).map((e) => e.msg), []);
  const out = shownText(d, d.texts[id]).text.replace(/[-]/g, '');
  assert.ok(out.includes('$$A:=[1, 2, 3; 4, 5, 6]$$') && out.endsWith('=6$$'), out);
});

console.log(`${passed} pruebas de la fila nueva en una matriz`);
