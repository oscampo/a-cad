// Tablas del dibujo (doc.tables, src/tables.js): datos, cabecera, columnas y pie opcionales, sub-tablas y errores.
import assert from 'node:assert/strict';
import { evalAt, buildTable, layoutTable, contrastOn } from '../src/tables.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const doc = { n: 1, pts: {}, lines: {}, circles: {}, cons: {}, texts: {} };
const ev = evalAt(doc, 0, 0);
const meas = (s) => s.length * 0.55;
const texts = (r) => r.prims.filter((p) => p.k === 't').map((p) => p.s);

t('una matriz sola: sin cabecera ni columnas', () => {
  const r = layoutTable({ src: '[1,2;3,4]' }, ev, meas);
  assert.deepEqual(texts(r), ['1', '2', '3', '4']);
});
t('cabecera, columna izquierda y pie son entradas aparte y opcionales', () => {
  const a = layoutTable({ src: '[1,2;3,4]', header: '[5,6]' }, ev, meas);
  assert.deepEqual(texts(a), ['5', '6', '1', '2', '3', '4']);
  const b = layoutTable({ src: '[1,2;3,4]', stubL: '[7;8]' }, ev, meas);
  assert.deepEqual(texts(b), ['7', '1', '2', '8', '3', '4']);
  const c = layoutTable({ src: '[1,2;3,4]', footer: '[9,9]' }, ev, meas);
  assert.deepEqual(texts(c), ['1', '2', '3', '4', '9', '9']);
});
t('el tamaño sale del contenido', () => {
  const a = layoutTable({ src: '[1,2]' }, ev, meas), b = layoutTable({ src: '[1,2;3,4]' }, ev, meas), c = layoutTable({ src: '[1,2;3,4]', header: '[5,6]' }, ev, meas);
  assert.ok(b.hh > a.hh && c.hh > b.hh && a.w > 0);
});
t('cadenas, unidades y numeros mezclados', () => {
  const r = layoutTable({ src: '["a",1]' }, ev, meas);
  assert.deepEqual(texts(r), ['a', '1']);
  assert.deepEqual(texts(layoutTable({ src: "5'm" }, ev, meas)), ['5 m']);
});
t('errores: sin datos, nombre desconocido, cabecera mas ancha, columna mas larga', () => {
  assert.match(layoutTable({ src: '' }, ev, meas).err, /expresión de los datos/);
  assert.match(layoutTable({ src: 'nada(2)' }, ev, meas).err, /No reconozco/);
  assert.match(layoutTable({ src: '[1,2]', header: '[1,2,3]' }, ev, meas).err, /más columnas/);
  assert.match(layoutTable({ src: '[1,2]', stubL: '[1;2]' }, ev, meas).err, /más filas/);
});
t('una matriz dentro de una celda se dibuja como sub-tabla con el estilo de su celda', () => {
  const g = buildTable({ src: 'zz', bg: '#ff0000' }, () => ({ cells: [[{ obj: { m: [[1, 2], [3, 4]] } }, { v: 5, r: false }]] })).T;
  const cell = g.rows[0].cells[0];
  assert.ok(cell.sub && cell.sub.rows.length === 2 && cell.sub.rows[0].cells.length === 2);
  assert.equal(cell.sub.border, g.border); // hereda el borde
  const r = layoutTable({ src: 'zz' }, () => ({ cells: [[{ obj: { m: [[1, 2], [3, 4]] } }, { v: 5, r: false }]] }), meas);
  assert.deepEqual(texts(r).sort(), ['1', '2', '3', '4', '5']);
});
t('colores de fondo con texto legible', () => {
  assert.equal(contrastOn('#000000'), '#ffffff');
  assert.equal(contrastOn('#ffffff'), '#000000');
  assert.equal(contrastOn('rojo'), null);
  const r = layoutTable({ src: '[1,2]', header: '[3,4]', hdrBg: '#003366' }, ev, meas);
  assert.ok(r.prims.some((p) => p.k === 'p' && p.fill && p.col === '#003366'));
  assert.ok(r.prims.some((p) => p.k === 't' && p.s === '3' && p.col === '#ffffff'));
});
t('filas alternas', () => {
  const r = layoutTable({ src: '[1;2;3]', bandBg: '#eeeeee' }, ev, meas);
  assert.equal(r.prims.filter((p) => p.k === 'p' && p.fill && p.col === '#eeeeee').length, 1);
});
console.log(`\n${passed} pruebas de tablas del dibujo pasaron`);
