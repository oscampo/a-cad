// Dibujo generado desde métodos de clase, y estilo (tipo, grosor, color) de lo generado. Caso guía: un tornillo hexagonal ISO 4014/4017
// dibujado con las convenciones de ISO 6410 (roscas) e ISO 128 (líneas), en test/fixtures/Screw.class.txt.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newDoc, addPoint, addText } from '../src/model.js';
import { regenerate, parseStyle } from '../src/gen.js';
import { textVars } from '../src/params.js';
import { setDecimal } from '../src/locale.js';
import { libPayload, checkLibrary } from '../src/library.js';
setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (...ls) => { const d = newDoc(); d.decimal = '.'; ls.forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l.startsWith('%') || l.startsWith('$$') ? l : '$$' + l + '$$', {})); return d; };
const SCREW = fs.readFileSync(new URL('./fixtures/Screw.class.txt', import.meta.url), 'utf8').trimEnd();
const made = (d) => new Set(Object.values(d.gen.map));
const P = (d, n) => d.pts[d.gen.map[Object.keys(d.gen.map).find((k) => k.endsWith('/' + n))]];
const lineOf = (d, a, b) => d.lines[d.gen.map[Object.keys(d.gen.map).find((k) => k.endsWith('/' + a + '|' + b) || k.endsWith('/' + b + '|' + a))]]; // la llave de una linea guarda los extremos ordenados
const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

t('un método de clase dibuja: elementos reales, no solo valores', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 0; 0)', 'l:s.lateral("L"; 50; 0)');
  const r = regenerate(d);
  assert.deepEqual(r.errs, []); assert.deepEqual(r.notes, []);
  assert.equal(Object.keys(d.arcs).length, 3, 'tres arcos de chaflán en la cabeza');
  assert.equal(Object.keys(d.circles).length, 1, 'el círculo del chaflán en la vista de cabeza');
  assert.ok(Object.keys(d.lines).length > 20);
  assert.ok(Object.keys(d.pts).filter((id) => made(d).has(id)).length > 30);
});

t('valores del tornillo M8: tabla ISO, área de esfuerzo y longitud de rosca', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'k:s.k', 'ac:s.ac', 'd3:s.d3', 'As:s.As', 'b:s.b', 'u:Screw(8; 30; 1)', 'bu:u.b', 'c:Screw(8; 10)', 'bc:c.b');
  const s = textVars(d);
  assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
  assert.equal(s.vals.k.v, 5.3);
  assert.ok(near(s.vals.ac.v, 15.011, 0.01), 'ac = 2s/√3');
  assert.ok(near(s.vals.d3.v, 6.4664, 1e-3));
  assert.ok(near(s.vals.As.v, 36.6, 0.1), 'As de M8 en tablas: 36,6 mm²');
  assert.equal(s.vals.b.v, 22, 'rosca parcial (ISO 4014): 2d+6');
  assert.equal(s.vals.bu.v, 30, 'rosca total (ISO 4017): toda la longitud');
  assert.equal(s.vals.bc.v, 10, 'un tornillo corto: la rosca no pasa de su longitud');
});

t('vista frontal: cabeza con chaflán de 30° (ISO 4014), vástago, chaflán de punta, fin de rosca y eje', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 10; 20)');
  regenerate(d);
  const ac = 2 * 13 / Math.sqrt(3), cc = (ac - 13) / 2 / Math.sqrt(3);
  assert.ok(near(P(d, 'FHL').x, 10 - ac / 2) && P(d, 'FHL').y === 20, 'la cabeza mide ac de ancho (tres caras)');
  assert.ok(near(P(d, 'FTL').y, 25.3) && near(P(d, 'FTR').x - P(d, 'FTL').x, 13), 'la cara superior mide s y está a k');
  assert.ok(near(P(d, 'FHLt').y, 25.3 - cc), 'las aristas laterales bajan el chaflán');
  assert.ok(near(Math.atan2(P(d, 'FTL').y - P(d, 'FHLt').y, P(d, 'FTL').x - P(d, 'FHLt').x) * 180 / Math.PI, 30, 1e-6), 'el chaflán de la cabeza va a 30°');
  const d3 = 8 - 1.22687 * 1.25;
  assert.ok(near(P(d, 'FSLb').y, 20 - 30 + (8 - d3) / 2) && near(P(d, 'FPL').x, 10 - d3 / 2) && near(P(d, 'FPL').y, -10), 'chaflán de punta a 45° hasta el diámetro menor');
  const thread = lineOf(d, 'FEL', 'FER');
  assert.ok(thread && thread.w === 2, 'línea de fin de rosca: gruesa, sobre todo el diámetro');
  assert.ok(near(P(d, 'FEL').y, 20 - 30 + 22), 'a b de la punta');
  for (const [a, b] of [['FRL', 'FPL'], ['FRR', 'FPR']]) { const l = lineOf(d, a, b); assert.ok(l && l.w === 1 && l.ltype === 'continua', 'el diámetro menor: continua fina'); assert.ok(near(P(d, a).y, P(d, 'FEL').y), 'nace en la línea de fin de rosca'); }
  const ax = lineOf(d, 'FAT', 'FAB'); assert.ok(ax && ax.ltype === 'eje' && ax.w === 1, 'eje: fino, de trazo y punto');
  assert.ok(P(d, 'FAT').y > P(d, 'FTL').y && P(d, 'FAB').y < -10, 'el eje sobresale de la figura');
  const arcs = Object.values(d.arcs); assert.equal(arcs.length, 3);
});

t('rosca total (ISO 4017): sin línea de fin de rosca, y las finas llegan a la cabeza', () => {
  const d = mk(SCREW, 's:Screw(12; 40; 1)', 'f:s.frontal("F"; 0; 0)');
  regenerate(d);
  assert.equal(lineOf(d, 'FEL', 'FER'), undefined);
  assert.ok(near(P(d, 'FRL').y, 0), 'la fina nace en la cara de apoyo de la cabeza');
});

t('vistas de cabeza y de punta: hexágono con círculo tangente a las caras, arco fino de 3/4 y ejes', () => {
  const d = mk(SCREW, 's:Screw(8; 30)', 'l:s.lateral("L"; 50; 0)', 'p:s.punta("P"; 90; 0)');
  regenerate(d);
  const ac = 2 * 13 / Math.sqrt(3);
  assert.ok(near(Math.hypot(P(d, 'LV0').x - 50, P(d, 'LV0').y), ac / 2, 1e-9), 'radio del hexágono = ac/2');
  assert.ok(near(P(d, 'LV3').x, 50 - ac / 2, 1e-9), 'el vértice opuesto cierra el hexágono');
  const circs = Object.values(d.circles).sort((a, b) => b.r - a.r);
  assert.equal(circs.length, 2);
  assert.ok(near(circs[0].r, 6.5, 1e-9) && circs[0].w === 2, 'cabeza: círculo de diámetro s, tangente a las caras, visible (grueso)');
  assert.ok(near(circs[1].r, 4, 1e-9) && circs[1].w === 2, 'punta: diámetro mayor, grueso');
  const arc = Object.values(d.arcs)[0]; assert.equal(arc.w, 1, 'diámetro menor: fino');
  const c = d.pts[arc.c], a = d.pts[arc.a], b = d.pts[arc.b];
  assert.ok(near(Math.hypot(a.x - c.x, a.y - c.y), (8 - 1.22687 * 1.25) / 2, 1e-9), 'radio d3/2');
  assert.ok(near(Math.atan2(a.y - c.y, a.x - c.x), Math.PI / 2, 1e-9) && near(Math.atan2(b.y - c.y, b.x - c.x), 0, 1e-9), 'de 90° a 360° antihorario: 270°, abierto el cuadrante superior derecho');
  const ejes = Object.values(d.lines).filter((l) => l.ltype === 'eje'); assert.equal(ejes.length, 4, 'dos ejes por vista');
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
  assert.deepEqual(parseStyle(d, 'eje fino'), { ltype: 'eje', w: 1 });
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
  const xs = Object.entries(d.gen.map).filter(([k]) => /XHL$/.test(k)).map(([, id]) => d.pts[id].x).sort((a, b) => a - b);
  assert.equal(xs.length, 2);
  assert.ok(near(xs[1] - xs[0], 50));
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
  assert.equal(Object.keys(D.arcs).length, 3); assert.equal(Object.keys(D.circles).length, 1);
  assert.ok(Object.values(D.lines).some((x) => x.w === 1), 'las finas de la biblioteca');
  assert.equal(regenerate(D).changed, false);
});

t('rendimiento: 20 tornillos con tres vistas regeneran en menos de 1 s (Node)', () => {
  const d = mk(SCREW, 's:Screw(8; 30)');
  for (let i = 0; i < 20; i++) { addText(d, addPoint(d, 0, 0), `$$f${i}:s.frontal("F${i}"; ${i * 20}; 0)$$`); addText(d, addPoint(d, 0, 0), `$$l${i}:s.lateral("L${i}"; ${i * 20}; 40)$$`); addText(d, addPoint(d, 0, 0), `$$p${i}:s.punta("P${i}"; ${i * 20}; 80)$$`); }
  const t0 = performance.now(); const r = regenerate(d); const ms = performance.now() - t0;
  assert.deepEqual(r.errs, []);
  assert.equal(Object.keys(d.circles).length, 40);
  assert.ok(ms < 1000, `tardó ${ms.toFixed(0)} ms`);
  console.log(`   (${Object.keys(d.pts).length} puntos, ${Object.keys(d.lines).length} líneas, ${ms.toFixed(0)} ms)`);
});

console.log(`\n${passed} pruebas ok`);
