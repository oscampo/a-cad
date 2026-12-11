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
t('reglas con la sintaxis de la app: v_(i,j) es la celda actual, i y j su posicion', () => {
  const T = buildTable({ src: '[1,20;30,4]', rules: [{ when: 'v_(i,j)>10', bg: '#ff0000' }, { when: 'i==2 and j==2', b: true, fg: '#00ff00' }] }, ev).T;
  const c = (r, k) => T.rows[r].cells[k];
  assert.equal(c(0, 1).bg, '#ff0000'); assert.equal(c(1, 0).bg, '#ff0000'); assert.ok(!c(0, 0).bg);
  assert.equal(c(1, 1).b, true); assert.equal(c(1, 1).col, '#00ff00');
  assert.equal(c(0, 1).col, '#ffffff'); // texto legible sobre el rojo
  assert.ok(T.rows.every((r) => r.cells.every((x) => x._c === undefined)));
});
t('excepciones por celda mandan sobre las reglas; una regla con error avisa', () => {
  const T = buildTable({ src: '[1,2]', rules: [{ when: 'v_(i,j)>0', bg: '#111111' }], cells: [{ r: 1, c: 2, bg: '#ffff00', al: 'r' }] }, ev).T;
  assert.equal(T.rows[0].cells[0].bg, '#111111'); assert.equal(T.rows[0].cells[1].bg, '#ffff00'); assert.equal(T.rows[0].cells[1].al, 'r');
  assert.match(buildTable({ src: '[1,2]', rules: [{ when: 'nada(v_(i,j))', bg: '#111111' }] }, ev).err, /Regla 1/);
  assert.match(buildTable({ src: '[1,2]', rules: [{ when: 'v_(i,j)>val', bg: '#111111' }] }, ev).err, /Regla 1.*val/);
  const S = buildTable({ src: '["a","bb"]', rules: [{ when: 'strcmp(v_(i,j); "bb")', b: true }] }, ev).T;
  assert.ok(!S.rows[0].cells[0].b && S.rows[0].cells[1].b);
});
t('sub-tablas: (v_(i,j))_(m,n) con (i,j) la celda de la tabla y (m,n) la de su sub-tabla', () => {
  const nested = () => ({ cells: [[{ obj: { m: [[1, 2], [3, 4]] } }, { v: 9, r: false }]] });
  const e = (src, extra) => (src === 'zz' ? nested() : ev(src, extra));
  const T = buildTable({ src: 'zz', rules: [{ when: '(v_(i,j))_(m,n)==3', bg: '#ff0000' }, { when: 'v_(i,j)==9', bg: '#00ff00' }] }, e).T;
  const sub = T.rows[0].cells[0].sub;
  assert.equal(sub.rows[1].cells[0].bg, '#ff0000'); assert.ok(!sub.rows[0].cells[0].bg);
  assert.equal(T.rows[0].cells[1].bg, '#00ff00'); // en una celda sin sub-tabla, m y n no existen: la regla no aplica y no es un error
  assert.ok(!JSON.stringify(T).includes('_c'));
  const U = buildTable({ src: 'zz', rules: [{ when: 'j==1 and m==2 and n==1', bg: '#0000ff' }] }, e).T;
  assert.equal(U.rows[0].cells[0].sub.rows[1].cells[0].bg, '#0000ff'); assert.ok(!U.rows[0].cells[0].sub.rows[0].cells[0].bg);
});
t('una regla numerica no falla con celdas de texto: simplemente no aplica', () => {
  const T = buildTable({ src: '["a",15]', rules: [{ when: 'v_(i,j)==15', bg: '#ff0000' }] }, ev).T;
  assert.ok(!T.rows[0].cells[0].bg && T.rows[0].cells[1].bg === '#ff0000');
});
t('tamaño de letra: por zona, por regla y por celda (multiplo del de la tabla)', () => {
  const base = layoutTable({ src: '[1,2]' }, ev, meas), big = layoutTable({ src: '[1,2]', zones: { body: { k: 2 } } }, ev, meas);
  assert.ok(big.w > base.w * 1.3 && big.hh > base.hh * 1.3); // el margen no crece con la letra
  assert.deepEqual(big.prims.filter((p) => p.k === 't').map((p) => p.sz), [2, 2]);
  const H = layoutTable({ src: '[1,2]', header: '[3,4]', zones: { header: { k: 1.5 } } }, ev, meas);
  assert.deepEqual(H.prims.filter((p) => p.k === 't').map((p) => p.sz), [1.5, 1.5, 1, 1]);
  const R = layoutTable({ src: '[1,20]', rules: [{ when: 'v_(i,j)>10', k: 3 }], cells: [{ r: 1, c: 1, k: 0.5 }] }, ev, meas);
  assert.deepEqual(R.prims.filter((p) => p.k === 't').map((p) => p.sz), [0.5, 3]);
});
t('fuente por zona: la celda y la sub-tabla la llevan, y cambia el ancho', () => {
  const T = buildTable({ src: '[1,2]', header: '[3,4]', zones: { body: { font: 'mono' } } }, ev).T;
  assert.equal(T.rows[1].cells[0].font, 'mono'); assert.ok(!T.rows[0].cells[0].font);
  const S = buildTable({ src: 'zz', zones: { body: { font: 'serif' } } }, () => ({ cells: [[{ obj: { m: [[1, 2]] } }]] })).T;
  assert.equal(S.rows[0].cells[0].sub.rows[0].cells[0].font, 'serif');
  const m = (f) => layoutTable({ src: '["abc"]', font: f }, ev, (s, font) => s.length * (font === 'mono' ? 1 : 0.5));
  assert.ok(m('mono').w > m('').w);
  assert.ok(m('').prims.every((p) => p.k !== 't' || p.font === ''));
  const Z = layoutTable({ src: '["abc"]', zones: { body: { font: 'mono' } } }, ev, meas);
  assert.ok(Z.prims.some((p) => p.k === 't' && p.font === 'mono'));
});
t('las coordenadas de las reglas (i, j, m, n…) no pisan las variables del dibujo que usan sus funciones', () => {
  const d = { n: 1, pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: { t1: { pt: 'p', h: 1, font: '', text: '$$m:["a","b","c"]\nnom(k):m_k$$' } } };
  const e2 = evalAt(d, -100, 100);
  assert.equal(e2('nom(2)').str, 'b');
  const nested = () => ({ cells: [[{ obj: { m: [[1, 2], [3, 4]] } }]] });
  const e = (src, extra) => (src === 'zz' ? nested() : e2(src, extra));
  // dentro de una sub-tabla la coordenada «m» existe; la funcion nom() lee el vector del dibujo «m»: con la coordenada pisandolo daria «No reconozco m_k»
  const T = buildTable({ src: 'zz', rules: [{ when: 'strcmp(nom(2); "b") and (v_(i,j))_(m,n)==3', bg: '#ff0000' }] }, e);
  assert.ok(!T.err, T.err);
  assert.equal(T.T.rows[0].cells[0].sub.rows[1].cells[0].bg, '#ff0000'); assert.ok(!T.T.rows[0].cells[0].sub.rows[0].cells[0].bg);
});

t('un indice escrito con numeros fija la celda de la regla: (v_(2,2))_(m,n) solo pinta dentro de la sub-tabla (2,2)', () => {
  const nested = () => ({ cells: [[{ obj: { m: [[1, 2], [3, 4]] } }, { obj: { m: [[1, 2], [3, 4]] } }], [{ v: 7, r: false }, { v: 9, r: false }]] });
  const run = (when) => {
    const T = buildTable({ src: 'zz', rules: [{ when, bg: '#ff0000' }] }, (src, extra) => (src === 'zz' ? nested() : ev(src, extra))).T, hit = [];
    T.rows.forEach((row, i) => row.cells.forEach((c, k) => { if (c.sub) c.sub.rows.forEach((r2, a) => r2.cells.forEach((c2, b) => { if (c2.bg) hit.push(`${i + 1}${k + 1}:${a + 1}${b + 1}`); })); else if (c.bg) hit.push(`${i + 1}${k + 1}`); }));
    return hit;
  };
  assert.deepEqual(run('(v_(1,2))_(m,n)==3'), ['12:21']); // solo la sub-tabla (1,2), no tambien la (1,1)
  assert.deepEqual(run('(v_(1,2))_(2,1)==3'), ['12:21']); // todo con numeros: esa celda
  assert.deepEqual(run('(v_(m,n))_(m,n)==3'.replace('(v_(m,n))', '(v_(i,j))')), ['11:21', '12:21']); // con i y j libres: en todas
  assert.deepEqual(run('v_(2,1)==7'), ['21']); // un valor suelto: solo esa celda, no toda la tabla
  assert.deepEqual(run('i==1 and j==1 and (v_(i,j))_(m,n)==3'), ['11:21']);
});

console.log(`\n${passed} pruebas de tablas del dibujo pasaron`);
