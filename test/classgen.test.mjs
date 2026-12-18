// Dibujo generado desde métodos de clase, y estilo (tipo, grosor, color) de lo generado. Caso guía: un tornillo hexagonal ISO 4017.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { regenerate, parseStyle } from '../src/gen.js';
import { textVars } from '../src/params.js';
import { setDecimal } from '../src/locale.js';
import { libPayload, checkLibrary } from '../src/library.js';
setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (...ls) => { const d = newDoc(); d.decimal = '.'; ls.forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l.startsWith('%') || l.startsWith('$$') ? l : '$$' + l + '$$', {})); return d; };
const gen = (d, re) => Object.entries(d.gen.map).filter(([k]) => re.test(k)).map(([, id]) => id);

const SCREW = `%class Screw(d; L):
  Screw.i:
    j:find([5; 6; 8; 10; 12; 16; 20] == self.d)
    if j==0:
      error(strcat("Screw: no hay M"; num2str(self.d); " en la tabla"))
    j
  Screw.P:
    [0.8; 1; 1.25; 1.5; 1.75; 2; 2.5]_(self.i)
  Screw.s:
    [8; 10; 13; 16; 18; 24; 30]_(self.i)
  Screw.k:
    [3.5; 4; 5.3; 6.4; 7.5; 10; 12.5]_(self.i)
  Screw.ac:
    2*self.s/sqrt(3)
  Screw.d2:
    self.d-0.64952*self.P
  Screw.d3:
    self.d-1.22687*self.P
  Screw.b:
    2*self.d+6
  Screw.As:
    pi/4*((self.d2+self.d3)/2)^2
  Screw.frontal(self; n; x; y):
    point(n+"H1"; x-self.ac/2; y)
    point(n+"H3"; x+self.ac/2; y+self.k)
    point(n+"T1"; x-self.d3/2; y-self.L+self.b)
    point(n+"T2"; x-self.d3/2; y-self.L)
    line(n+"H1"; n+"H3")
    line(n+"T1"; n+"T2"; "continua fino #dc2626")
    1
  Screw.lateral(self; n; x; y):
    R:self.ac/2
    for i in 0..5:
      point(n+"V"+num2str(i); x+R*cos(i*pi/3); y+R*sin(i*pi/3))
    for i in 0..5:
      line(n+"V"+num2str(i); n+"V"+num2str(mod(i+1; 6)))
    point(n+"C"; x; y)
    circle(n+"C"; 0.95*self.s/2; "continua fino")
    circle(n+"C"; self.d/2; "oculta")
    1`;

t('un método de clase dibuja: elementos reales, no solo valores', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 0; 0)', 'l:s.lateral("L"; 50; 0)');
  const r = regenerate(d);
  assert.deepEqual(r.errs, []);
  assert.equal(Object.keys(d.lines).length, 2 + 6, 'frontal 2 líneas, lateral 6');
  assert.equal(Object.keys(d.circles).length, 2);
  const made = new Set(Object.values(d.gen.map));
  assert.equal(Object.keys(d.pts).filter((id) => made.has(id)).length, 4 + 7, 'frontal 4 puntos, lateral 6 vértices y el centro');
});

t('valores del tornillo M8: tabla ISO y área de esfuerzo', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'k:s.k', 'ac:s.ac', 'd3:s.d3', 'As:s.As', 'b:s.b');
  const s = textVars(d);
  assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
  assert.equal(s.vals.k.v, 5.3);
  assert.ok(Math.abs(s.vals.ac.v - 15.011) < 0.01, 'ac = 2s/√3');
  assert.ok(Math.abs(s.vals.d3.v - 6.4664) < 1e-3);
  assert.ok(Math.abs(s.vals.As.v - 36.6) < 0.1, 'As de M8 en tablas: 36,6 mm²');
  assert.equal(s.vals.b.v, 22);
});

t('geometría: la cabeza hexagonal cierra y el eje de la rosca sale de d3', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 10; 20)', 'l:s.lateral("L"; 50; 0)');
  regenerate(d);
  const P = (n) => d.pts[d.gen.map[Object.keys(d.gen.map).find((k) => k.endsWith('/' + n))]];
  assert.ok(Math.abs(P('FH1').x - (10 - 15.011 / 2)) < 0.01 && P('FH1').y === 20);
  assert.ok(Math.abs(P('FH3').y - 25.3) < 1e-9, 'altura de cabeza k = 5,3');
  assert.ok(Math.abs(P('FT1').y - (20 - 30 + 22)) < 1e-9, 'la rosca empieza b antes de la punta');
  assert.ok(Math.abs(Math.hypot(P('LV0').x - 50, P('LV0').y) - 15.011 / 2) < 0.01, 'radio del hexágono = ac/2');
  assert.ok(Math.abs(P('LV3').x - (50 - 15.011 / 2)) < 0.01, 'el vértice opuesto cierra el hexágono');
});

t('estilo: grosor y color desde el script, y la rosca sale fina', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 0; 0)', 'l:s.lateral("L"; 50; 0)');
  regenerate(d);
  const thread = d.lines[d.gen.map[Object.keys(d.gen.map).find((k) => /FT1\|FT2$/.test(k))]];
  assert.equal(thread.w, 1); assert.equal(thread.color, '#dc2626'); assert.equal(thread.ltype, 'continua');
  const head = d.lines[d.gen.map[Object.keys(d.gen.map).find((k) => /FH1\|FH3$/.test(k))]];
  assert.equal(head.w, 2); assert.equal(head.color, 'auto'); // sin estilo: igual que antes
  const hidden = Object.values(d.circles).filter((c) => c.ltype === 'oculta'), fine = Object.values(d.circles).filter((c) => c.w === 1);
  assert.equal(hidden.length, 1); assert.equal(fine.length, 1);
});

t('estilo: una segunda pasada no cambia nada, y un cambio del script sí se aplica', () => {
  const d = mk('$$a:point("A"; 0; 0)$$\n$$b:point("B"; 5; 0)$$\n$$l:line("A"; "B"; "grueso")$$');
  regenerate(d);
  const id = Object.values(d.gen.map).find((x) => d.lines[x]);
  assert.equal(d.lines[id].w, 3.5);
  assert.equal(regenerate(d).changed, false);
  const tid = Object.keys(d.texts).find((k) => /grueso/.test(d.texts[k].text));
  d.texts[tid].text = d.texts[tid].text.replace('"grueso"', '"fino #2563eb"');
  assert.equal(regenerate(d).changed, true);
  assert.equal(d.lines[id].w, 1); assert.equal(d.lines[id].color, '#2563eb');
});

t('estilo: parseStyle acepta tipo solo, combinaciones y rechaza lo desconocido', () => {
  const d = newDoc();
  assert.deepEqual(parseStyle(d, undefined), {});
  assert.deepEqual(parseStyle(d, 'eje'), { ltype: 'eje' });
  assert.deepEqual(parseStyle(d, 'oculta, grueso'), { ltype: 'oculta', w: 3.5 });
  assert.deepEqual(parseStyle(d, '#DC2626 fina'), { color: '#dc2626', w: 1 });
  assert.equal(parseStyle(d, 'fino rojo'), null);
  assert.equal(parseStyle(d, 'zigzag'), null);
  assert.equal(parseStyle(d, ''), null);
  assert.deepEqual(parseStyle({ ...d, ltypes: { 'mi tipo': { pattern: [3, -1] } } }, 'mi tipo'), { ltype: 'mi tipo' }, 'un tipo propio con espacios se toma entero');
});

t('estilo: uno desconocido se avisa y no dibuja ese elemento', () => {
  const d = mk('$$a:point("A"; 0; 0)$$\n$$b:point("B"; 5; 0)$$\n$$l:line("A"; "B"; "zigzag")$$');
  const r = regenerate(d);
  assert.ok(r.notes.some((m) => /zigzag/.test(m)) || r.errs.some((m) => /zigzag/.test(m)));
  assert.equal(Object.keys(d.lines).length, 0);
});

t('tamaño fuera de la tabla: el error dice qué falta, no «índice fuera de rango»', () => {
  const s = textVars(mk(SCREW, 's:Screw(7; 30)'));
  const msg = [...s.errs.values()].join(' | ');
  assert.match(msg, /no hay M7 en la tabla/);
  assert.doesNotMatch(msg, /fuera de rango/);
});

t('varios tornillos en textos distintos con el mismo prefijo no se pisan', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'u:s.frontal("X"; 0; 0)', 'w:s.frontal("X"; 50; 0)');
  regenerate(d);
  const xs = gen(d, /XH1$/).map((id) => d.pts[id].x).sort((a, b) => a - b);
  assert.equal(xs.length, 2);
  assert.ok(Math.abs(xs[1] - xs[0] - 50) < 1e-9);
});

t('una clase de una biblioteca dibuja aunque ningún texto visible llame a point()', () => {
  const L = newDoc(); L.decimal = '.'; addText(L, addPoint(L, 0, 280), SCREW, {});
  L.lib = { on: true, name: 'Tornillos', alias: 'TN', version: 1, author: 'x', desc: 't', exports: ['Screw'], decimal: '.', angles: 'deg' };
  assert.deepEqual(checkLibrary(L), []);
  const D = newDoc(); D.decimal = '.';
  const b = addText(D, addPoint(D, 0, 290), '▸ Tornillos', {}); D.texts[b].lib = libPayload(L);
  ['s:TN.Screw(8; 30)', 'f:s.frontal("F"; 0; 0)', 'l:s.lateral("L"; 50; 0)'].forEach((q, i) => addText(D, addPoint(D, 0, 270 - i * 10), '$$' + q + '$$', {}));
  const r = regenerate(D);
  assert.deepEqual(r.errs, []);
  assert.equal(Object.keys(D.lines).length, 2 + 6); assert.equal(Object.keys(D.circles).length, 2);
  const ln = Object.values(D.lines).find((x) => x.w === 1 && x.color === '#dc2626'); assert.ok(ln, 'la rosca fina y roja de la biblioteca');
  assert.equal(regenerate(D).changed, false);
});

t('rendimiento: 20 tornillos con dos vistas regeneran en menos de 1 s (Node)', () => {
  const d = mk(SCREW, 's:Screw(8; 30)');
  for (let i = 0; i < 20; i++) { addText(d, addPoint(d, 0, 0), `$$f${i}:s.frontal("F${i}"; ${i * 20}; 0)$$`); addText(d, addPoint(d, 0, 0), `$$l${i}:s.lateral("L${i}"; ${i * 20}; 40)$$`); }
  const t0 = performance.now(); const r = regenerate(d); const ms = performance.now() - t0;
  assert.deepEqual(r.errs, []);
  assert.equal(Object.keys(d.circles).length, 40);
  assert.ok(ms < 1000, `tardó ${ms.toFixed(0)} ms`);
});

console.log(`\n${passed} pruebas ok`);
