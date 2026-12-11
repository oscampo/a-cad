// Tablas HTML (subconjunto) en los textos: lectura de <table>, cuadrícula con colspan/rowspan, <br> en una celda, fondos y bordes.
import assert from 'node:assert/strict';
import { parseHtmlTable, layoutText } from '../src/mathlayout.js';
import { hasMd } from '../src/markdown.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const M = (s) => s.length * 0.5;
const TXT = (L) => L.prims.filter((q) => q.k === 't').map((q) => q.s);
const FILLS = (L) => L.prims.filter((q) => q.k === 'p' && q.fill);

t('se lee una tabla: filas, celdas, colspan, rowspan, estilos y <br>', () => {
  const T = parseHtmlTable('<table border="2"><tr><th colspan="2" style="background:#007bff;color:#fff;text-align:right">A</th><td rowspan=2>x<br>y</td></tr><tr><td>1</td><td bgcolor="#e1e1e1">2</td></tr></table>');
  assert.equal(T.border, 2);
  assert.equal(T.rows.length, 2);
  const [a, x] = T.rows[0].cells;
  assert.deepEqual([a.th, a.cs, a.bg, a.col, a.al, a.b], [true, 2, '#007bff', '#fff', 'r', true]);
  assert.deepEqual([x.rs, x.text], [2, 'x<br>y']);
  assert.equal(T.rows[1].cells[1].bg, '#e1e1e1');
});

t('un color o un estilo que no se entiende se ignora (no hay etiquetas ni estilos arbitrarios)', () => {
  const T = parseHtmlTable('<table><tr><td style="background:url(x);color:expression(1)" bgcolor="no-es-color">a</td></tr></table>');
  const c = T.rows[0].cells[0];
  assert.deepEqual([c.bg, c.col], [null, null]);
});

t('hasMd reconoce una tabla HTML', () => {
  assert.equal(hasMd('<table><tr><td>a</td></tr></table>'), true);
  assert.equal(hasMd('texto <table> en medio'), false);
});

t('la cuadrícula: un colspan ancho reparte lo que falta, un <br> hace una celda de varias líneas', () => {
  const L = layoutText('<table>\n<tr><th colspan="2">TITULO MUY LARGO AQUI</th></tr>\n<tr><td>a</td><td>b<br>c<br>d</td></tr>\n</table>', M, '');
  assert.deepEqual(TXT(L).sort(), ['TITULO MUY LARGO AQUI', 'a', 'b', 'c', 'd'].sort());
  const dos = layoutText('<table><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table>', M, '');
  assert.ok(L.hh > dos.hh, 'tres líneas en una celda hacen la tabla más alta');
  assert.ok(L.w >= 21 * 0.5, 'el título ancho cabe');
});

t('los fondos son polígonos rellenos y van antes que el texto y los bordes', () => {
  const L = layoutText('<table><tr><td style="background:#96bab5">a</td><td>b</td></tr></table>', M, '');
  const f = FILLS(L);
  assert.equal(f.length, 1);
  assert.equal(f[0].col, '#96bab5');
  assert.ok(L.prims.indexOf(f[0]) < L.prims.findIndex((q) => q.k === 't'));
});

t('border="0" no dibuja rejilla; el texto de una celda puede llevar formato markdown', () => {
  const sin = layoutText('<table border="0"><tr><td>**a**</td></tr></table>', M, '');
  assert.equal(sin.prims.filter((q) => q.k === 'p').length, 0);
  assert.equal(sin.prims.find((q) => q.k === 't').bold, true);
});

console.log(`\n${passed} pruebas de tablas HTML pasaron`);
