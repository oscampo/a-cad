// Alinear a la derecha las columnas de una matriz de varias lineas mientras se teclea: al completar un elemento («,» o «;») las comas quedan en la misma columna.
// «^» marca el cursor en los estados de prueba.
import assert from 'node:assert/strict';
import { matrixAlign, matrixClose, alignMatrices } from '../src/autopair.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const parse = (st) => { const k = st.indexOf('^'); return { v: st.replace('^', ''), k }; };
const show = (r) => r.v.slice(0, r.s) + '^' + r.v.slice(r.e);
// teclea ch en el estado st (con «^»): lo inserta y alinea, como hace el campo de texto
const ins = (st, ch, math = true, el = ',', rw = ';') => {
  const p = parse(st), v2 = p.v.slice(0, p.k) + ch + p.v.slice(p.k), r = matrixAlign(v2, p.k + 1, math, el, rw);
  return r ? show(r) : '=';
};

t('al completar un elemento las columnas se alinean a la derecha; el elemento del cursor no se rellena', () => {
  assert.equal(ins('A:[1,2,3;\n   12,123,1234;\n   12345^]', ','), 'A:[    1,  2,   3;\n      12,123,1234;\n   12345,^]');
  assert.equal(ins('A:[1,2,3;\n   12,123,1234;\n   12345,123456^]', ','), 'A:[    1,     2,   3;\n      12,   123,1234;\n   12345,123456,^]');
  assert.equal(ins('A:[1,2,3;\n   33^]', ','), 'A:[ 1,2,3;\n   33,^]'); // la columna 1 mide 2 por el «33»
});

t('con coma decimal: «;» entre columnas y «|» entre filas', () => {
  assert.equal(ins('A:[1;2|\n   33^]', ';', true, ';', '|'), 'A:[ 1;2|\n   33;^]');
});

t('las cadenas y los parentesis son un solo elemento (sus «,» y «;» no parten)', () => {
  assert.equal(ins('A:["a,b",f(1;2);\n   3^]', ','), 'A:["a,b",f(1;2);\n       3,^]');
});

t('no toca una matriz de una sola linea, lo que no es una matriz, un elemento con saltos de linea ni lo que esta fuera de una formula', () => {
  const al = (st, pos, el = ',', rw = ';', math = true) => matrixAlign(st, pos, math, el, rw);
  assert.equal(al('A:[1,2,3]', 6), null);
  assert.equal(al('f(1,2\n  3)', 5), null);
  assert.equal(al('A:[1,f(2,\n 3);\n   4,5]', 14), null); // un elemento con un salto de linea propio (adentro de f)
  assert.equal(al('A:[1,2;\n   3,4]', 8, ',', ';', false), null);
});

t('con la fila nueva vacia: el cursor sigue en ella y alinear dos veces da lo mismo', () => {
  const v = 'A:[1,2,3;\n   12,123,1234;\n   12345,123456,1234567;\n   ]';
  const r1 = matrixAlign(v, v.length - 1, true, ',', ';');
  assert.equal(r1.v, 'A:[    1,     2,      3;\n      12,   123,   1234;\n   12345,123456,1234567;\n   ]');
  const r2 = matrixAlign(r1.v, r1.s, true, ',', ';');
  assert.equal(r2.v, r1.v); assert.equal(r2.s, r1.s);
  assert.ok(r1.v.slice(0, r1.s).endsWith(';\n   '));
});

t('al cerrar con «]» se alinea con el ultimo elemento ya completo y el cursor pasa el cierre', () => {
  const v = 'A:[    1,     2,   3;\n      12,   123,1234;\n   12345,123456,1234567]';
  const r = matrixClose(v, v.length - 1, v.length - 1, true, ',', ';');
  assert.equal(r.v, 'A:[    1,     2,      3;\n      12,   123,   1234;\n   12345,123456,1234567]');
  assert.equal(r.s, r.v.length); assert.equal(r.e, r.v.length); // despues del «]»
  assert.equal(matrixClose('A:[1,2,3]', 8, 8, true, ',', ';'), null); // una sola linea: lo normal
  assert.equal(matrixClose('f(1,2)', 5, 5, true, ',', ';'), null);
});

t('con los «$$» delante las filas se recolocan (la primera linea empieza 2 caracteres mas a la derecha); ida y vuelta sin cambios', () => {
  const sin = 'A:[    1,     2,      3;\n      12,   123,   1234;\n   12345,123456,1234567]'; // lo que se edita en el campo (sin «$$»)
  const con = '$$A:[    1,     2,      3;\n        12,   123,   1234;\n     12345,123456,1234567]$$'; // guardado: las filas se sangran 5, no 3
  assert.equal(alignMatrices('$$' + sin + '$$', ',', ';', false), con);
  assert.equal(alignMatrices(con, ',', ';', true).slice(0, 2), '$$'); // «whole» sobre algo con $$ no es el uso: solo se comprueba que no falla
  assert.equal(alignMatrices(sin, ',', ';', true), sin); // idempotente
  assert.equal(alignMatrices(con, ',', ';', false), con);
  const unaLinea = '$$A:[1,2,3]$$';
  assert.equal(alignMatrices(unaLinea, ',', ';', false), unaLinea); // una linea: no se toca
  assert.equal(alignMatrices('hola [1,2;\n 3,4] y mas', ',', ';', false), 'hola [1,2;\n 3,4] y mas'); // fuera de una formula
});

t('varias matrices en un texto se alinean cada una; una dentro de un parentesis o de una cadena no', () => {
  const v = '$$A:[1,2;\n   33,4]$$\n$$B:[10,2;\n   3,4]$$';
  assert.equal(alignMatrices(v, ',', ';', false), '$$A:[ 1,2;\n     33,4]$$\n$$B:[10,2;\n      3,4]$$');
  assert.equal(alignMatrices('$$f([1,2;\n   33,4])$$', ',', ';', false), '$$f([1,2;\n   33,4])$$');
  assert.equal(alignMatrices('$$s:"[1,2;\n33,4]"$$', ',', ';', false), '$$s:"[1,2;\n33,4]"$$');
});

t('la matriz alineada se calcula y se dibuja igual que la compacta', () => {
  const d = newDoc();
  const txt = '$$A:[1,2,3;\n   12,123,1234;\n   12345,123456,1234567]$$\n$$B:[    1,     2,      3;\n      12,   123,   1234;\n   12345,123456,1234567]$$\n$$sum(A)-sum(B)=$$\n$$A_(3,3)=$$';
  const a = addText(d, addPoint(d, 0, 0), txt, {});
  assert.deepEqual(textVarErrors(d).map((e) => e.msg), []);
  const out = shownText(d, d.texts[a]).text.replace(/[-]/g, '');
  const lines = out.split('\n');
  assert.equal(lines[0].replace('A:=', ''), lines[1].replace('B:=', '')); // se dibujan igual
  assert.ok(out.includes('sum(A)-sum(B)=0'), out);
});

console.log(`${passed} pruebas de la alineacion de columnas de una matriz`);
