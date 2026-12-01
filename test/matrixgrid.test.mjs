// La parte pura del editor de matrices: leer el literal como rejilla, editarla, pegar de una hoja de calculo y volver a escribir el literal alineado.
import assert from 'node:assert/strict';
import { matrixLiterals, matrixAtPos, parseMatrix, emptyCells, cellProblem, gridProblem, insertRow, deleteRow, insertCol, deleteCol, pasteInto, writeMatrix, isMatrixOnly } from '../src/matrixgrid.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

t('los literales «[...]» de un texto: en formulas, no en cadenas, tambien dentro de una funcion', () => {
  const v = '$$A:[1,2;3,4]$$ y [9] fuera $$B:det([1,2;3,4])+s:"[7]"$$';
  const ls = matrixLiterals(v, false);
  assert.deepEqual(ls.map((m) => v.slice(m.open, m.close + 1)), ['[1,2;3,4]', '[1,2;3,4]']); // el de fuera de $$ y el de la cadena no cuentan
  assert.deepEqual(matrixLiterals('A:[1,2;3,4]', true).map((m) => [m.open, m.close]), [[2, 10]]);
  assert.deepEqual(matrixLiterals('A:[1,2', true), []); // sin cerrar
});

t('el literal mas interno que contiene la posicion', () => {
  const v = 'A:[[1,2],[3,4]]';
  assert.deepEqual(matrixAtPos(v, 5, true), { open: 3, close: 7 }); // sobre el 1: la [1,2]
  assert.deepEqual(matrixAtPos(v, 2, true), { open: 2, close: 14 }); // sobre su propio «[»: la de afuera
  assert.deepEqual(matrixAtPos(v, 8, true), { open: 3, close: 7 }); // justo despues de un «]» cuenta como de esa matriz (un toque en su borde)
  assert.equal(matrixAtPos(v, 0, true), null);
});

t('leer la rejilla: elementos recortados, cadenas y parentesis enteros, filas desiguales, fila final vacia', () => {
  const g = (v) => parseMatrix(v, matrixLiterals(v, true)[0]);
  assert.deepEqual(g('A:[1,2,3;\n   4,5,6]').rows, [['1', '2', '3'], ['4', '5', '6']]);
  assert.deepEqual(g('A:[ 1 , "a,b" ; f(1;2) , 3 ]').rows, [['1', '"a,b"'], ['f(1;2)', '3']]);
  assert.deepEqual(g('A:[1,2;3,4;]').rows, [['1', '2'], ['3', '4']]);
  const r = g('A:[1,2,3;4]'); assert.deepEqual(r.rows, [['1', '2', '3'], ['4', '', '']]); assert.equal(r.ragged, true);
  assert.equal(g("A:[1,2;3,4]'mm").rows.length, 2); // la unidad de despues no se toca
  assert.equal(emptyCells(g('A:[1,2,3;4]').rows), 2);
});

t('un elemento no puede llevar las marcas de columna o fila de afuera, ni parentesis o comillas sin cerrar', () => {
  assert.equal(cellProblem('12'), null); assert.equal(cellProblem('sin(π/4)'), null); assert.equal(cellProblem('"a,b"'), null); assert.equal(cellProblem('f(1;2)'), null); assert.equal(cellProblem('  '), null);
  assert.match(cellProblem('1,5'), /«,»/); assert.match(cellProblem('1;2'), /«;»/); assert.match(cellProblem('f(1'), /sin cerrar/); assert.match(cellProblem('1)'), /no abrió/); assert.match(cellProblem('"abc'), /comilla/);
  assert.match(cellProblem('1;5', ';', '|'), /«;»/); assert.equal(cellProblem('1,5', ';', '|'), null); // con coma decimal
  assert.deepEqual(gridProblem([['1', '2'], ['3', '1,5']]), { r: 1, c: 1, msg: cellProblem('1,5') }); assert.equal(gridProblem([['1']]), null);
});

t('insertar y quitar filas y columnas (rejilla nueva; no queda sin filas ni columnas)', () => {
  const g = [['1', '2'], ['3', '4']];
  assert.deepEqual(insertRow(g, 1), [['1', '2'], ['', ''], ['3', '4']]); assert.deepEqual(insertRow(g, 2), [['1', '2'], ['3', '4'], ['', '']]);
  assert.deepEqual(insertCol(g, 1), [['1', '', '2'], ['3', '', '4']]);
  assert.deepEqual(deleteRow(g, 0), [['3', '4']]); assert.deepEqual(deleteCol(g, 1), [['1'], ['3']]);
  assert.deepEqual(deleteRow([['7']], 0), [['']]); assert.deepEqual(deleteCol([['7', '8']].map((r) => r.slice(0, 1)), 0), [['']]);
  assert.deepEqual(g, [['1', '2'], ['3', '4']]); // el original no cambia
});

t('pegar una tabla de una hoja: desde la celda, crece, la coma decimal de la hoja pasa a punto; una sola celda: lo normal', () => {
  const g = [['1', '2', '3'], ['4', '5', '6']];
  assert.deepEqual(pasteInto(g, 1, 1, 'a\tb\nc\td\n'), [['1', '2', '3'], ['4', 'a', 'b'], ['', 'c', 'd']]);
  assert.deepEqual(pasteInto([['0']], 0, 0, '1,5\t2,25\r\n3\t4'), [['1.5', '2.25'], ['3', '4']]);
  assert.deepEqual(pasteInto([['0']], 0, 0, '1.5\t2', ','), [['1,5', '2']]); // el dibujo usa coma decimal
  assert.equal(pasteInto(g, 0, 0, '42'), null);
  assert.deepEqual(pasteInto([['0']], 0, 0, '"a,b"\tx'), [['"a,b"', 'x']]); // un texto con coma se conserva (lo valida cellProblem)
});

t('escribir el literal: una fila por linea, alineado a la derecha; una sola fila en una linea; con y sin «$$»', () => {
  const src = 'A:[1,2,3;4,5,6]';
  const m = matrixLiterals(src, true)[0];
  const w = writeMatrix(src, m, [['1', '2', '3'], ['12', '123', '1234'], ['12345', '123456', '1234567']], ',', ';', true);
  assert.equal(w.src, 'A:[    1,     2,      3;\n      12,   123,   1234;\n   12345,123456,1234567]');
  assert.equal(w.src.slice(w.m.open, w.m.close + 1), w.src.slice(2));
  const w1 = writeMatrix(src, m, [['7', '8']], ',', ';', true); assert.equal(w1.src, 'A:[7,8]');
  const wc = writeMatrix(src, m, [['1'], ['2'], ['3']], ',', ';', true); assert.equal(wc.src, 'A:[1;\n   2;\n   3]');
  const sd = '$$A:[1,2;3,4]$$', md = matrixLiterals(sd, false)[0];
  const wd = writeMatrix(sd, md, [['1', '22'], ['333', '4']], ',', ';', false); assert.equal(wd.src, '$$A:[  1,22;\n     333, 4]$$'); // con $$ las filas se sangran 5
  const wp = writeMatrix('B:det([1,2;3,4])+1', matrixLiterals('B:det([1,2;3,4])+1', true)[0], [['1', '2'], ['30', '4']], ',', ';', true);
  assert.equal(wp.src, 'B:det([ 1,2;\n       30,4])+1'); // las filas se sangran 7: «B:det([» son 7 caracteres // dentro de una funcion tambien se alinea
});

t('una celda vacia: se escribe 0 por defecto, o "" con la opcion del dibujo; "" se lee como celda vacia y la matriz se calcula (con celdas)', () => {
  const src = 'A:[1,"";3,4]', m = matrixLiterals(src, true)[0];
  const g = parseMatrix(src, m).rows; assert.deepEqual(g, [['1', ''], ['3', '4']]);
  assert.equal(writeMatrix(src, m, [['1', ''], ['', '4']], ',', ';', true).src, 'A:[1,0;\n   0,4]'); // por defecto, 0
  const w = writeMatrix(src, m, [['1', ''], ['', '4']], ',', ';', true, '""');
  assert.equal(w.src, 'A:[ 1,"";\n   "", 4]'); // alineado a la derecha: «""» mide 2 assert.deepEqual(parseMatrix(w.src, w.m).rows, [['1', ''], ['', '4']]); // ida y vuelta
  const w1 = writeMatrix('B:[1]', matrixLiterals('B:[1]', true)[0], [['1', '', '3']], ',', ';', true, '""'); assert.equal(w1.src, 'B:[1,"",3]');
  const d = newDoc(), id = addText(d, addPoint(d, 0, 0), '$$' + w.src + '$$\n$$size(A)=$$\n$$A_(1,2)=$$', {});
  assert.deepEqual(textVarErrors(d).map((e) => e.msg), []);
  const out = shownText(d, d.texts[id]).text.replace(/[-]/g, '').split('\n');
  assert.ok(out[1].includes('size(A)=[2, 2]') && out[2].startsWith('$$A_(1,2)=') && out[2].includes('“”'), out.join(' | ')); // una cadena vacia
});

t('comillas tipograficas del teclado del iPad: cuentan como comillas (una suelta avisa en su celda), una cadena con «,» es un elemento y al pegar pasan a rectas', () => {
  assert.equal(cellProblem('“u”'), null); assert.equal(cellProblem('"u"'), null); assert.equal(cellProblem('“a,b”'), null);
  assert.match(cellProblem('“u'), /comilla sin cerrar/); assert.match(cellProblem('u”'), /comilla sin cerrar/);
  assert.deepEqual(gridProblem([['1', '“u']]), { r: 0, c: 1, msg: cellProblem('“u') });
  const src = 'A:[“a,b”,1;2,3]'; assert.deepEqual(parseMatrix(src, matrixLiterals(src, true)[0]).rows, [['“a,b”', '1'], ['2', '3']]);
  assert.deepEqual(pasteInto([['0']], 0, 0, '“u”\t2\n3\t4'), [['"u"', '2'], ['3', '4']]);
  // el motor lo confirma: una «“» suelta rompe la definicion
  const d = newDoc(); addText(d, addPoint(d, 0, 0), '$$A:[“u,1]$$', {}); assert.ok(textVarErrors(d).some((e) => /cerrar una cadena/.test(e.msg)));
});

t('«solo la matriz»: un nombre y «:» antes y, despues, nada o una unidad; si trae mas, no', () => {
  const only = (s) => isMatrixOnly(s, matrixLiterals(s, true)[0]);
  for (const s of ['A:[1,2;3,4]', '[1,2]', "A:[1,2]'mm", "v_(1):[1;2]'(N·m)", 'α:[1,2]', '  A : [1] ']) assert.equal(only(s), true, s);
  for (const s of ['A:[1,2] + 1', 'B:2*[1,2]', 'A:[1,2]; y', 'x:A:[1]', 'A=[1,2]', 'A:[1,2]\nB:[3]', 'det([1,2;3,4])']) assert.equal(only(s), false, s);
});

t('ida y vuelta: leer y volver a escribir no cambia la matriz (la misma rejilla, calculada igual)', () => {
  const orig = '$$A:[1,2,3;\n   12,123,1234;\n   12345,123456,1234567]$$\n$$s:sum(A)=$$';
  const m = matrixLiterals(orig, false)[0];
  const rows = parseMatrix(orig, m).rows;
  const w = writeMatrix(orig, m, rows, ',', ';', false);
  assert.deepEqual(parseMatrix(w.src, w.m).rows, rows);
  const d1 = newDoc(), d2 = newDoc();
  const a = addText(d1, addPoint(d1, 0, 0), orig, {}), b = addText(d2, addPoint(d2, 0, 0), w.src, {});
  assert.deepEqual(textVarErrors(d1).map((e) => e.msg), []); assert.deepEqual(textVarErrors(d2).map((e) => e.msg), []);
  const out = (d, id) => shownText(d, d.texts[id]).text.replace(/[-]/g, '').split('\n').at(-1);
  assert.equal(out(d1, a), out(d2, b));
});

console.log(`${passed} pruebas del editor de matrices (parte pura)`);
