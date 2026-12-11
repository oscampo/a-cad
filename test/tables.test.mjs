// Tablas del dibujo (doc.tables, src/tables.js): datos, cabecera, columnas y pie opcionales, sub-tablas y errores.
import assert from 'node:assert/strict';
import { evalAt, buildTable, layoutTable, contrastOn, zoneStyle, frameStyle } from '../src/tables.js';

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
t('estilo por zona: alineacion, negrita, color, decimales y segundo fondo', () => {
  const T = buildTable({ src: '[1.23456,2]', header: '[3,4]', zones: { body: { dec: 2, al: 'r', fg: '#ff0000', bg: '#eeeeee' }, header: { bg: '#003366', b: false } } }, ev).T;
  const [h, b] = T.rows;
  assert.equal(h.cells[0].bg, '#003366'); assert.ok(!h.cells[0].b);
  assert.equal(b.cells[0].text, '1.23'); assert.equal(b.cells[0].al, 'r'); assert.equal(b.cells[0].col, '#ff0000'); assert.equal(b.cells[0].bg, '#eeeeee');
  assert.equal(zoneStyle({ align: 'l', hdrBg: '' }, 'header').bg, undefined); // dibujos de la fase 0
  assert.equal(zoneStyle({ bandBg: '#ddd' }, 'body').bg2, '#ddd');
  assert.equal(frameStyle({ border: 2 }).border, 2);
});
t('titulo y nota con %T %S %R %C, y limite de filas y columnas', () => {
  const T = buildTable({ src: '[1,2,3;4,5,6;7,8,9]', caption: 'Datos %T (%S)', note: '%R filas, %C columnas', maxR: 2, maxC: 2 }, ev).T;
  const txt = T.rows.map((r) => r.cells.map((c) => c.text).join('|'));
  assert.equal(txt[0], 'Datos [1,2,3;4,5,6;7,8,9] (3×3)');
  assert.ok(txt.some((x) => x.startsWith('… 3×3')));
  assert.equal(txt.at(-1), '3 filas, 3 columnas');
  assert.equal(T.rows.length, 1 + 2 + 1 + 1);
});
t('marco: separadores, margenes y sin borde', () => {
  const m = (frame) => layoutTable({ src: '[1,2;3,4]', frame }, ev, meas);
  const lines = (r) => r.prims.filter((p) => p.k === 'p' && !p.fill).length;
  assert.ok(lines(m({ inner: 'hv' })) > lines(m({ inner: 'h' })) && lines(m({ inner: 'h' })) > lines(m({ inner: '' })));
  assert.equal(lines(m({ inner: '', border: 0 })), 0);
  assert.ok(m({ padx: 1 }).w > m({ padx: 0.2 }).w && m({ pady: 0.5 }).hh > m({ pady: 0.05 }).hh);
});
console.log(`\n${passed} pruebas de tablas del dibujo pasaron`);
