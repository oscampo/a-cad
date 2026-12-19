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
const fx = (f) => fs.readFileSync(new URL('./fixtures/' + f, import.meta.url), 'utf8').trimEnd();
const SCREW = fx('Screw.class.txt'), SCREWUN = fx('ScrewUN.class.txt'), SCREWALLEN = fx('ScrewAllen.class.txt');
const NUT = fx('Nut.class.txt'), WASHER = fx('Washer.class.txt'), JOINT = fx('Joint.class.txt'), NUTUN = fx('NutUN.class.txt'), WASHERUN = fx('WasherUN.class.txt');
const DRAW = ['drawScrewFront.fn.txt', 'drawScrewShank.fn.txt', 'drawScrewHead.fn.txt', 'drawScrewTip.fn.txt', 'drawAllenFront.fn.txt', 'drawAllenTop.fn.txt', 'drawAllenTip.fn.txt', 'drawNutFront.fn.txt', 'drawNutTop.fn.txt', 'drawWasherFront.fn.txt', 'drawWasherTop.fn.txt', 'rotPoint.fn.txt'].map(fx); // el dibujo que comparten las dos clases, una función por texto
const BOLT = ['boltPropISO', 'boltPropSAE', 'boltMat', 'boltKb', 'boltKm', 'boltKmc', 'boltNf'].map((n) => fx(n + '.fn.txt')); // la unión atornillada (Shigley) que comparten las dos clases
DRAW.push(...BOLT);
const made = (d) => new Set(Object.values(d.gen.map));
const P = (d, n) => d.pts[d.gen.map[Object.keys(d.gen.map).find((k) => k.endsWith('/' + n))]];
const lineOf = (d, a, b) => d.lines[d.gen.map[Object.keys(d.gen.map).find((k) => k.endsWith('/' + a + '|' + b) || k.endsWith('/' + b + '|' + a))]]; // la llave de una linea guarda los extremos ordenados
const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

t('un método de clase dibuja: elementos reales, no solo valores', () => {
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 0; 0)', 'l:s.lateral("L"; 50; 0)');
  const r = regenerate(d);
  assert.deepEqual(r.errs, []); assert.deepEqual(r.notes, []);
  assert.equal(Object.keys(d.arcs).length, 3, 'tres arcos de chaflán en la cabeza');
  assert.equal(Object.keys(d.circles).length, 1, 'el círculo del chaflán en la vista de cabeza');
  assert.ok(Object.keys(d.lines).length > 20);
  assert.ok(Object.keys(d.pts).filter((id) => made(d).has(id)).length > 30);
});

t('valores del tornillo M8: tabla ISO, área de esfuerzo y longitud de rosca', () => {
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30)', 'k:s.k', 'ac:s.ac', 'd3:s.d3', 'As:s.As', 'b:s.b', 'u:Screw(8; 30; 1)', 'bu:u.b', 'c:Screw(8; 10)', 'bc:c.b');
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
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 10; 20)');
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
  const d = mk(...DRAW, SCREW, 's:Screw(12; 40; 1)', 'f:s.frontal("F"; 0; 0)');
  regenerate(d);
  assert.equal(lineOf(d, 'FEL', 'FER'), undefined);
  assert.ok(near(P(d, 'FRL').y, 0), 'la fina nace en la cara de apoyo de la cabeza');
});

t('vistas de cabeza y de punta: hexágono con círculo tangente a las caras, arco fino de 3/4 y ejes', () => {
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30)', 'l:s.lateral("L"; 50; 0)', 'p:s.punta("P"; 90; 0)');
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
  const s = textVars(mk(...DRAW, SCREW, 's:Screw(7; 30)'));
  const msg = [...s.errs.values()].join(' | ');
  assert.match(msg, /no hay M7 en la tabla/);
  assert.doesNotMatch(msg, /fuera de rango/);
});

t('varios tornillos en textos distintos con el mismo prefijo no se pisan', () => {
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30)', 'u:s.frontal("X"; 0; 0)', 'w:s.frontal("X"; 50; 0)');
  regenerate(d);
  const xs = Object.entries(d.gen.map).filter(([k]) => /XHL$/.test(k)).map(([, id]) => d.pts[id].x).sort((a, b) => a - b);
  assert.equal(xs.length, 2);
  assert.ok(near(xs[1] - xs[0], 50));
});

t('una clase de una biblioteca dibuja aunque ningún texto visible llame a point()', () => {
  const L = newDoc(); L.decimal = '.'; [...DRAW, SCREW].forEach((x, i) => addText(L, addPoint(L, 0, 280 - i * 10), x, {}));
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
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30)');
  for (let i = 0; i < 20; i++) { addText(d, addPoint(d, 0, 0), `$$f${i}:s.frontal("F${i}"; ${i * 20}; 0)$$`); addText(d, addPoint(d, 0, 0), `$$l${i}:s.lateral("L${i}"; ${i * 20}; 40)$$`); addText(d, addPoint(d, 0, 0), `$$p${i}:s.punta("P${i}"; ${i * 20}; 80)$$`); }
  const t0 = performance.now(); const r = regenerate(d); const ms = performance.now() - t0;
  assert.deepEqual(r.errs, []);
  assert.equal(Object.keys(d.circles).length, 40);
  assert.ok(ms < 1000, `tardó ${ms.toFixed(0)} ms`);
  console.log(`   (${Object.keys(d.pts).length} puntos, ${Object.keys(d.lines).length} líneas, ${ms.toFixed(0)} ms)`);
});

// ---- ScrewUN: rosca unificada (UNC/UNF), entradas en pulgadas, dibujo en mm, cabeza ASME B18.2.1 ----
const UN = (...ls) => mk(...DRAW, SCREW, SCREWUN, ...ls);
const IN = 25.4;

t('ScrewUN: hilos por pulgada y área de esfuerzo de los 9 tamaños, UNC y UNF, contra las tablas de ASME B1.1', () => {
  const ds = ['1/4', '5/16', '3/8', '7/16', '1/2', '5/8', '3/4', '7/8', '1'];
  const tpiC = [20, 18, 16, 14, 13, 11, 10, 9, 8], tpiF = [28, 24, 24, 20, 20, 18, 16, 14, 12];
  const asC = [0.0318, 0.0524, 0.0775, 0.1063, 0.1419, 0.2260, 0.3340, 0.4620, 0.6057], asF = [0.0364, 0.0580, 0.0878, 0.1187, 0.1599, 0.2560, 0.3730, 0.5090, 0.6630]; // in², de memoria con 3 o 4 cifras
  const d = UN(...ds.flatMap((x, i) => [`c${i}:ScrewUN(${x}; 2)`, `nc${i}:c${i}.n`, `ac${i}:c${i}.Asi`, `f${i}:ScrewUN(${x}; 2; 0; 1)`, `nf${i}:f${i}.n`, `af${i}:f${i}.Asi`]));
  const s = textVars(d); assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
  ds.forEach((_, i) => {
    assert.equal(s.vals['nc' + i].v, tpiC[i]); assert.equal(s.vals['nf' + i].v, tpiF[i]);
    assert.ok(near(s.vals['ac' + i].v, asC[i], 6e-4), `UNC ${ds[i]}: ${s.vals['ac' + i].v}`); assert.ok(near(s.vals['af' + i].v, asF[i], 6e-4), `UNF ${ds[i]}: ${s.vals['af' + i].v}`);
  });
});

t('ScrewUN 1/2-13: paso, cabeza ASME (3/4 de llave, 5/16 de altura), rosca ASME y valores en mm', () => {
  const s = textVars(UN('u:ScrewUN(1/2; 3/2)', 'P:u.P', 's:u.s', 'k:u.k', 'dm:u.dm', 'Lm:u.Lm', 'b:u.b', 'As:u.As', 'd3:u.d3', 'ac:u.ac', 'v:ScrewUN(1/2; 7)', 'bv:v.b', 't:ScrewUN(1/2; 3/2; 1)', 'bt:t.b', 'c:ScrewUN(1/2; 1/2)', 'bc:c.b'));
  assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
  assert.ok(near(s.vals.P.v, IN / 13) && near(s.vals.s.v, 0.75 * IN) && near(s.vals.k.v, 5 / 16 * IN));
  assert.ok(near(s.vals.dm.v, 12.7) && near(s.vals.Lm.v, 38.1));
  assert.ok(near(s.vals.b.v, 1.25 * IN), 'L <= 6 in: 2d + 1/4');
  assert.ok(near(s.vals.bv.v, 1.5 * IN), 'L > 6 in: 2d + 1/2');
  assert.ok(near(s.vals.bt.v, 1.5 * IN), 'rosca total: toda la longitud');
  assert.ok(near(s.vals.bc.v, 0.5 * IN), 'un tornillo corto: la rosca no pasa de su longitud');
  assert.ok(near(s.vals.As.v, 0.1419 * 645.16, 0.05), 'As en mm²');
  assert.ok(near(s.vals.d3.v, 12.7 - 1.22687 * IN / 13, 1e-9) && near(s.vals.ac.v, 2 * 0.75 * IN / Math.sqrt(3), 1e-9));
});

t('ScrewUN: el área ASME es menor que la métrica con las mismas medidas, y no se confunden', () => {
  const s = textVars(UN('u:ScrewUN(1/2; 2)', 'a:u.As', 'm:Screw(12; 50)', 'am:m.As'));
  assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
  assert.ok(s.vals.a.v < Math.PI / 4 * ((12.7 - 0.64952 * IN / 13 + 12.7 - 1.22687 * IN / 13) / 2) ** 2, 'la fórmula ISO daría más con 1/2-13');
  assert.ok(near(s.vals.am.v, 84.27, 0.05), 'Screw sigue dando M12 = 84,27 mm²');
});

t('ScrewUN (estilo ISO, estilo=0): la vista frontal sale en mm, con la cabeza ASME y la punta a L pulgadas', () => {
  const d = UN('u:ScrewUN(1/2; 3/2; 0; 0; 0)', 'f:u.frontal("F"; 10; 20)');
  assert.deepEqual(regenerate(d).errs, []);
  const s = 0.75 * IN, ac = 2 * s / Math.sqrt(3), k = 5 / 16 * IN;
  assert.ok(near(P(d, 'FHR').x - P(d, 'FHL').x, ac) && near(P(d, 'FTL').y, 20 + k) && near(P(d, 'FTR').x - P(d, 'FTL').x, s));
  assert.ok(near(P(d, 'FPL').y, 20 - 1.5 * IN) && near(P(d, 'FSR').x - P(d, 'FSL').x, 12.7), 'longitud de 1.5 in y diámetro de 1/2 in');
  assert.ok(near(P(d, 'FEL').y, 20 - 1.5 * IN + 1.25 * IN), 'fin de rosca a b de la punta');
  assert.equal(Object.keys(d.arcs).length, 3);
  const fino = lineOf(d, 'FRL', 'FPL'); assert.ok(fino && fino.w === 1, 'el diámetro menor sigue en fina');
});

t('ScrewUN: vistas de cabeza y de punta', () => {
  const d = UN('u:ScrewUN(3/8; 1; 0; 0; 0)', 'l:u.lateral("L"; 50; 0)', 'p:u.punta("P"; 90; 0)');
  assert.deepEqual(regenerate(d).errs, []);
  const circs = Object.values(d.circles).sort((a, b) => b.r - a.r);
  assert.ok(near(circs[0].r, 9 / 16 * IN / 2) && near(circs[1].r, 3 / 8 * IN / 2), 'círculos de s (9/16) y d (3/8)');
});

t('ScrewUN ASME Y14.6 simplificada (por defecto): menor en línea oculta fina que nace en la línea de fin de rosca', () => {
  const d = UN('u:ScrewUN(1/2; 3/2)', 'f:u.frontal("F"; 10; 20)');
  assert.deepEqual(regenerate(d).errs, []);
  const fin = lineOf(d, 'FEL', 'FER'); assert.ok(fin && fin.w === 2 && fin.ltype === 'continua', 'línea de fin de rosca: visible y gruesa, sobre todo el diámetro');
  assert.ok(near(P(d, 'FEL').y, 20 - 1.5 * IN + 1.25 * IN) && near(P(d, 'FER').x - P(d, 'FEL').x, 12.7), 'a b de la punta, de ancho d');
  for (const [a, b] of [['FRL', 'FPL'], ['FRR', 'FPR']]) { const l = lineOf(d, a, b); assert.ok(l && l.ltype === 'oculta' && l.w === 1, 'el diámetro menor: oculta fina'); }
  const yb = 20 - 1.5 * IN; assert.ok(near(P(d, 'FRL').y, yb + 1.25 * IN), 'las ocultas nacen a b de la punta');
  assert.ok(near(lineOf(d, 'FSL', 'FSLb').w, 2) && lineOf(d, 'FSL', 'FSLb').ltype === 'continua', 'el diámetro mayor sigue visible y grueso');
  assert.equal(Object.values(d.lines).filter((l) => l.ltype === 'continua' && l.w === 1).length, 0, 'ninguna continua fina: eso es ISO');
});

t('ScrewUN ASME simplificada en la vista de punta: círculo menor oculto completo, sin arco', () => {
  const d = UN('u:ScrewUN(1/2; 3/2)', 'p:u.punta("P"; 0; 0)');
  assert.deepEqual(regenerate(d).errs, []);
  assert.equal(Object.keys(d.arcs).length, 0);
  const oc = Object.values(d.circles).filter((c) => c.ltype === 'oculta');
  assert.equal(oc.length, 1); assert.ok(near(oc[0].r, (12.7 - 1.22687 * IN / 13) / 2, 1e-9) && oc[0].w === 1);
  assert.ok(Object.values(d.circles).some((c) => near(c.r, 6.35) && c.w === 2 && c.ltype === 'continua'), 'el mayor, grueso');
});

t('ScrewUN rosca total con ASME: las ocultas llegan a la cabeza', () => {
  const d = UN('u:ScrewUN(1/2; 3/2; 1)', 'f:u.frontal("F"; 0; 0)');
  regenerate(d); assert.ok(near(P(d, 'FRL').y, 0)); assert.equal(lineOf(d, 'FEL', 'FER'), undefined, 'con rosca total, sin línea de fin');
});

t('ScrewUN.designacion: nota de rosca diámetro-hilos serie-clase', () => {
  const s = textVars(UN('u:ScrewUN(1/2; 3/2)', 't:u.designacion("2A")', 'v:ScrewUN(7/8; 3; 0; 1)', 'tv:v.designacion("3A")', 'w:ScrewUN(1; 2)', 'tw:w.designacion("2A")'));
  assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
  assert.equal(s.vals.t.str, '1/2-13 UNC-2A'); assert.equal(s.vals.tv.str, '7/8-14 UNF-3A'); assert.equal(s.vals.tw.str, '1-8 UNC-2A');
});

t('Screw (métrico) sigue en ISO 6410 aunque ScrewUN use ASME por defecto', () => {
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30)', 'f:s.frontal("F"; 0; 0)', 'p:s.punta("P"; 50; 0)'); regenerate(d);
  assert.ok(lineOf(d, 'FEL', 'FER') && lineOf(d, 'FRL', 'FPL').ltype === 'continua' && Object.keys(d.arcs).length === 4);
});

t('ScrewUN: un tamaño fuera de la tabla (con número o decimal) avisa qué hay', () => {
  const msg = [...textVars(UN('u:ScrewUN(0.4; 1)')).errs.values()].join(' | ');
  assert.match(msg, /no hay 0\.4 in en la tabla \(1\/4, 5\/16/);
});

t('ScrewUN: viaja en la biblioteca con Screw y sus funciones de dibujo', () => {
  const L = newDoc(); L.decimal = '.';
  [...DRAW, SCREW, SCREWUN].forEach((x, i) => addText(L, addPoint(L, 0, 280 - i * 10), x, {}));
  L.lib = { on: true, name: 'Tornillos', alias: 'TN', version: 2, author: 'x', desc: 't', exports: ['Screw', 'ScrewUN'], decimal: '.', angles: 'deg' };
  assert.deepEqual(checkLibrary(L), []);
  const D = newDoc(); D.decimal = '.';
  const b = addText(D, addPoint(D, 0, 290), '▸ Tornillos', {}); D.texts[b].lib = libPayload(L);
  ['u:TN.ScrewUN(1/2; 3/2)', 'f:u.frontal("F"; 0; 0)', 'm:TN.Screw(8; 30)', 'g:m.frontal("G"; 60; 0)', 'a:u.As'].forEach((q, i) => addText(D, addPoint(D, 0, 270 - i * 10), '$$' + q + '$$', {}));
  const r = regenerate(D); assert.deepEqual(r.errs, []);
  assert.equal(Object.keys(D.arcs).length, 6, 'tres arcos de chaflán por tornillo');
  assert.equal(regenerate(D).changed, false);
});

// ---- Unión atornillada (Shigley, 10.ª ed., cap. 8). Los ejemplos del libro son la referencia: los resuelve en pulgadas y lbf. ----
const KPSI = 6.894757293168, LBF = 4.4482216152605, INCH = 25.4;
const MLBFIN = (v) => v * INCH / LBF / 1e6; // N/mm a Mlbf/in
const q = (setup, ...ex) => { const d = mk(...DRAW, SCREW, SCREWUN, SCREWALLEN, NUT, WASHER, JOINT, NUTUN, WASHERUN, ...setup, ...ex.map((x, i) => 'v' + i + ':' + x)); regenerate(d); const st = textVars(d); return { v: ex.map((_, i) => st.vals['v' + i]?.v), errs: [...st.errs.values()].join(' | ') }; };
const rel = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);

t('Shigley Tabla 8-11 (clases métricas): los valores, el rango de tamaños y el error fuera de él', () => {
  const P = (g, d, p) => q([], `boltPropISO("${g}"; ${d}; ${p})`).v[0];
  const T = { '4.6': [225, 400, 240, 0], '4.8': [310, 420, 340, 0], '5.8': [380, 520, 420, 0], '8.8': [600, 830, 660, 129], '9.8': [650, 900, 720, 140], '10.9': [830, 1040, 940, 162], '12.9': [970, 1220, 1100, 190] };
  const dm = { '4.6': 8, '4.8': 8, '5.8': 8, '8.8': 20, '9.8': 8, '10.9': 8, '12.9': 8 };
  for (const g of Object.keys(T)) for (let p = 1; p <= 4; p++) assert.equal(P(g, dm[g], p), T[g][p - 1], `${g} p=${p}`);
  const e = q([], 'boltPropISO("8.8"; 8; 1)').errs;
  assert.match(e, /clase 8\.8 solo de M16 a M36.*no para M8/, 'Shigley da 8.8 solo de M16 a M36: no se inventa para M8: ' + e);
  assert.match(q([], 'boltPropISO("9.8"; 20; 1)').errs, /M1\.6 a M16/);
  assert.match(q([], 'boltPropISO("7.7"; 8; 1)').errs, /no hay la clase 7\.7/);
  assert.match(q([], 'boltPropISO("10.9"; 8; 5)').errs, /p es 1/);
});

t('Shigley Tabla 8-9 y 8-17 (grados SAE): valores en MPa, grados 2 y 5 que cambian con el tamaño, y rangos', () => {
  const P = (g, d, p) => q([], `boltPropSAE(${g}; ${d}; ${p})`).v[0] / KPSI;
  const T = { 1: [33, 60, 36, 0], 4: [65, 115, 100, 0], 5.2: [85, 120, 92, 0], 7: [105, 133, 115, 20.6], 8: [120, 150, 130, 23.2], 8.2: [120, 150, 130, 0] };
  for (const g of Object.keys(T)) for (let p = 1; p <= 4; p++) assert.ok(near(P(g, 0.5, p), T[g][p - 1], 1e-9), `grado ${g} p=${p}`);
  assert.ok([1, 2, 3, 4].every((p, i) => near(P(5, 0.5, p), [85, 120, 92, 18.6][i], 1e-9)), 'grado 5 hasta 1 in');
  assert.ok([1, 2, 3, 4].every((p, i) => near(P(5, 1.125, p), [74, 105, 81, 16.3][i], 1e-9)), 'grado 5 desde 1 1/8 in');
  assert.ok([1, 2, 3].every((p, i) => near(P(2, 0.5, p), [55, 74, 57][i], 1e-9)) && [1, 2, 3].every((p, i) => near(P(2, 0.875, p), [33, 60, 36][i], 1e-9)), 'grado 2 cambia sobre 3/4 in');
  assert.ok(near(P(2, 0.75, 1), 55, 1e-9), 'el grado 2 llega a 3/4 in con 55 kpsi (inclusive)');
  assert.match(q([], 'boltPropSAE(8.2; 1.25; 1)').errs, /grado 8\.2 de 1\/4 a 1 in/);
  assert.match(q([], 'boltPropSAE(3; 0.5; 1)').errs, /no hay el grado 3/);
});

t('Shigley Ej. 8-2 (1/2-20 UNF, grip 1.345 in): kb 3.69, km 14.64 (cono) y 14.92 (Wileman) Mlbf/in', () => {
  const r = q(['u:ScrewUN(1/2; 1.5; 0; 1; 1; 5; 1.345)'], 'u.kb', 'u.kmc', 'u.km', 'u.As/645.16');
  assert.equal(r.errs, '');
  assert.ok(rel(MLBFIN(r.v[0]), 3.69, 0.005), 'kb ' + MLBFIN(r.v[0]));
  assert.ok(rel(MLBFIN(r.v[1]), 14.64, 0.005), 'km por cono ' + MLBFIN(r.v[1]));
  assert.ok(rel(MLBFIN(r.v[2]), 14.92, 0.005), 'km de Wileman ' + MLBFIN(r.v[2]));
  assert.ok(near(r.v[3], 0.1599, 1e-4), 'At de 1/2-20 UNF, 0.1599 in²');
});

t('Shigley Ej. 8-4 (5/8-11 grado 5, L 2.25, grip 1.5, hierro gris): kb 5.21, Fi 14.4 kip, y nL y n0 con N=6', () => {
  const r = q(['u:ScrewUN(5/8; 2.25; 0; 0; 1; 5; 1.5; "gray cast iron")'], 'u.kb', 'u.Fi', 'u.Fp', 'u.C', 'u.nL(6000*' + LBF + ')', 'u.n0(6000*' + LBF + ')');
  assert.equal(r.errs, '');
  assert.ok(rel(MLBFIN(r.v[0]), 5.21, 0.005), 'kb');
  assert.ok(rel(r.v[1] / LBF / 1000, 14.4, 0.002), 'Fi = 0.75 At Sp = 14.4 kip: ' + r.v[1] / LBF / 1000);
  assert.ok(rel(r.v[2], r.v[1] / 0.75, 1e-12), 'Fp = Fi / 0.75');
  // El libro usa Eci = 14 Mpsi y el cono (C = 0.368, nL 2.18, n0 3.80). Aquí E = 100 GPa (Tabla 8-8, 14.5 Mpsi) y
  // Wileman, por eso C da 0.363 y los factores salen ~1 % distintos.
  assert.ok(rel(r.v[3], 0.368, 0.02), 'C ' + r.v[3]);
  assert.ok(rel(r.v[4], 2.18, 0.02), 'nL ' + r.v[4]);
  assert.ok(rel(r.v[5], 3.80, 0.02), 'n0 ' + r.v[5]);
  assert.ok(rel(MLBFIN(q([], `boltKmc(0.625*${INCH}; 1.5*${INCH}; 14e3*${KPSI})`).v[0]), 8.95, 0.002), 'km del cono con E = 14 Mpsi, como el libro: 8.95');
});

t('Shigley Ej. 8-7 (5/8-11 grado 5, rosca total, grip 1): kb 6.78 y nf 2.44 (Goodman, C 0.280, P de 0 a 5 kip)', () => {
  const r = q(['u:ScrewUN(5/8; 1; 1; 0; 1; 5; 1)'], 'u.kb', 'u.Sut/' + KPSI, 'u.Se/' + KPSI, `boltNf(0.226; 120; 18.6; 14.4; 0.280; 5; 0)`);
  assert.ok(rel(MLBFIN(r.v[0]), 6.78, 0.005), 'kb = At E / l con la rosca total: ' + MLBFIN(r.v[0]));
  assert.ok(near(r.v[1], 120, 1e-9) && near(r.v[2], 18.6, 1e-9));
  assert.ok(rel(r.v[3], 2.44, 0.002), 'nf ' + r.v[3]);
  // nf de la clase = Goodman escrito aparte con sus propios valores
  const u = q(['u:ScrewUN(5/8; 1; 1; 0; 1; 5; 1)'], 'u.nf(20000; 0)', 'u.As', 'u.Sut', 'u.Se', 'u.Fi', 'u.C').v;
  const [nf, At, Sut, Se, Fi, C] = u, sa = C * 20000 / (2 * At), si = Fi / At, sm = sa + si;
  assert.ok(near(nf, Se * (Sut - si) / (Sut * sa + Se * (sm - si)), 1e-9), 'Goodman Ec. 8-38 con Pmin = 0');
});

t('Shigley Tabla 8-8 (materiales) y rigidez con el agarre dentro de la parte lisa', () => {
  const M = { steel: [207000, 0.78715, 0.62873], aluminum: [71000, 0.79670, 0.63816], copper: [119000, 0.79568, 0.63553], 'gray cast iron': [100000, 0.77871, 0.61616] };
  for (const m of Object.keys(M)) for (let k = 1; k <= 3; k++) assert.equal(q([], `boltMat("${m}"; ${k})`).v[0], M[m][k - 1], `${m} k=${k}`);
  assert.match(q([], 'boltMat("wood"; 1)').errs, /no hay el material/);
  // M12 L=60 tiene 30 mm de rosca y 30 lisos: con un agarre de 20 mm todo el agarre es liso, kb = Ad E / l
  const kb = q(['s:Screw(12; 60; 0; "10.9"; 20)'], 's.kb').v[0];
  assert.ok(near(kb, Math.PI * 144 / 4 * 207000 / 20, 1e-6), 'agarre en la parte lisa: ' + kb);
});

t('Screw métrico con clase: M12 10.9, par de apriete, factores de seguridad, y errores que dicen qué falta', () => {
  const r = q(['s:Screw(12; 60; 0; "10.9"; 40)'], 's.Sp', 's.Sut', 's.Sy', 's.Se', 's.As', 's.Fi', 's.Fp', 's.C', 's.kb', 's.km', 's.par(0.2)', 's.nL(10000)', 's.n0(10000)', 's.np(10000)', 's.nf(10000; 0)');
  assert.equal(r.errs, '');
  const [Sp, Sut, Sy, Se, As, Fi, Fp, C, kb, km, T, nL, n0, np] = r.v;
  assert.deepEqual([Sp, Sut, Sy, Se], [830, 1040, 940, 162]);
  assert.ok(near(Fp, As * 830, 1e-9) && near(Fi, 0.75 * Fp, 1e-9), 'Fi = 0.75 At Sp');
  assert.ok(near(C, kb / (kb + km), 1e-12) && C > 0 && C < 0.5);
  assert.ok(near(T, 0.2 * Fi * 12, 1e-9), 'T = K Fi d');
  assert.ok(near(nL, (Fp - Fi) / (C * 10000), 1e-9) && near(n0, Fi / (10000 * (1 - C)), 1e-9) && near(np, Fp / (C * 10000 + Fi), 1e-9));
  assert.equal(q(['s:Screw(12; 60; 0; "10.9"; 40; "steel"; 1)'], 's.Fi/s.Fp').v[0], 0.9, 'perm=1: Fi = 0.90 Fp');
  assert.match(q(['s:Screw(8; 30; 0; "8.8"; 40)'], 's.As').errs, /clase 8\.8 solo de M16 a M36/);
  const f = q(['s:Screw(8; 30; 0; "5.8"; 40)'], 's.Fi', 's.Se', 's.nf(1000; 0)');
  assert.ok(f.v[0] > 0 && f.v[1] === 0, 'la 5.8 tiene Sp pero Shigley no da su Se: Se = 0');
  assert.match(f.errs, /Shigley no reporta Se/);
});

t('Sin clase la clase no cambia nada: ceros en la unión, y el dibujo y los derivados de siempre', () => {
  const r = q(['s:Screw(8; 30)', 'u:ScrewUN(1/2; 1.5)'], 's.Sp', 's.Fi', 's.kb', 's.C', 's.As', 'u.Sp', 'u.C', 'u.As');
  assert.equal(r.errs, '');
  assert.deepEqual(r.v.slice(0, 4), [0, 0, 0, 0]); assert.deepEqual(r.v.slice(5, 7), [0, 0]);
  assert.ok(r.v[4] > 30 && r.v[7] > 80);
  const d = mk(...DRAW, SCREW, 's:Screw(8; 30; 0; "10.9"; 40)', 'f:s.frontal("F"; 0; 0)'); const g = regenerate(d);
  assert.deepEqual(g.errs, []); assert.ok(Object.keys(d.lines).length > 15, 'con clase también dibuja');
});

t('b de Screw sigue ISO 4014 / Shigley Tabla 8-7: 2d+6 hasta L=125, 2d+12 hasta 200, 2d+25 más allá', () => {
  const b = (L) => q([`s:Screw(12; ${L})`], 's.b').v[0];
  assert.equal(b(60), 30); assert.equal(b(125), 30); assert.equal(b(150), 36); assert.equal(b(200), 36); assert.equal(b(250), 49);
  assert.equal(q(['s:Screw(12; 20)'], 's.b').v[0], 20, 'nunca más que L');
});

// ---- Allen ISO 4762 ----
const AL = (...ls) => mk(...DRAW, SCREW, SCREWALLEN, ...ls);

t('ScrewAllen: tabla ISO 4762 (dk, kh, sa, ts) de M5 a M20, y el error fuera de ella', () => {
  const T = { 5: [8.5, 5, 4, 2.5], 6: [10, 6, 5, 3], 8: [13, 8, 6, 4], 10: [16, 10, 8, 5], 12: [18, 12, 10, 6], 16: [24, 16, 14, 8], 20: [30, 20, 17, 10] };
  for (const d of Object.keys(T)) {
    const r = q([`a:ScrewAllen(${d}; 40)`], 'a.dk', 'a.kh', 'a.sa', 'a.ts', 'a.ea', 'a.P');
    assert.equal(r.errs, ''); assert.deepEqual(r.v.slice(0, 4), T[d], 'M' + d);
    assert.ok(near(r.v[4], 2 * T[d][2] / Math.sqrt(3), 1e-9), 'ea = 2 sa/√3');
  }
  assert.match(q(['a:ScrewAllen(7; 40)'], 'a.dk').errs, /ScrewAllen: no hay M7/);
});

t('ScrewAllen: longitud de rosca de ISO 4762 (2d+12, 2d+18, 2d+31), distinta de la del hexagonal', () => {
  const b = (L, tot = 0) => q([`a:ScrewAllen(8; ${L}; ${tot})`], 'a.b').v[0];
  assert.equal(b(30), 28); assert.equal(b(125), 28); assert.equal(b(150), 34); assert.equal(b(250), 47);
  assert.equal(b(20), 20, 'nunca más que L'); assert.equal(b(60, 1), 60, 'rosca total');
  assert.equal(q(['s:Screw(8; 60)'], 's.b').v[0], 22, 'el hexagonal ISO 4014 usa 2d+6');
});

t('ScrewAllen vista frontal: cabeza cilíndrica, hueco en línea oculta con fondo cónico, vástago y eje', () => {
  const d = AL('a:ScrewAllen(8; 30)', 'f:a.frontal("F"; 10; 20)'); const r = regenerate(d);
  assert.deepEqual(r.errs, []);
  const ea = 2 * 6 / Math.sqrt(3);
  assert.ok(near(P(d, 'FHL').x, 10 - 6.5) && near(P(d, 'FHR').x, 10 + 6.5) && P(d, 'FHL').y === 20, 'cabeza de dk = 13');
  assert.ok(near(P(d, 'FTL').y, 28) && near(P(d, 'FTR').x, 16.5), 'altura k = d = 8');
  assert.ok(lineOf(d, 'FTL', 'FTR').w === 2 && lineOf(d, 'FHL', 'FTL').w === 2, 'contorno de la cabeza: grueso');
  assert.ok(near(P(d, 'FQL').x, 10 - ea / 2) && near(P(d, 'FQL').y, 28), 'el hueco, visto por las esquinas, desde la cara superior');
  assert.ok(near(P(d, 'FQLb').y, 28 - 4), 'a la profundidad ts = 4');
  assert.ok(near(P(d, 'FQA').y, 28 - 4 - 0.3 * ea) && near(P(d, 'FQA').x, 10), 'punta del cono de la broca');
  for (const [a, b] of [['FQL', 'FQLb'], ['FQR', 'FQRb'], ['FQLb', 'FQA'], ['FQRb', 'FQA']]) { const l = lineOf(d, a, b); assert.ok(l && l.ltype === 'oculta' && l.w === 1, `${a}|${b}: oculta fina`); }
  assert.ok(near(P(d, 'FSL').x, 6) && near(P(d, 'FPL').y, -10), 'el vástago de d = 8 y L = 30 (como el del hexagonal)');
  const ax = lineOf(d, 'FAT', 'FAB'); assert.ok(ax && ax.ltype === 'eje' && near(P(d, 'FAT').y, 31) && near(P(d, 'FAB').y, -13));
  assert.ok(lineOf(d, 'FEL', 'FER'), 'fin de rosca: L=30 con b=28');
  assert.ok(lineOf(d, 'FRL', 'FPL').ltype === 'continua' && lineOf(d, 'FRL', 'FPL').w === 1, 'diámetro menor: continua fina (ISO 6410)');
});

t('ScrewAllen vistas lateral y de punta: círculo de la cabeza y hueco hexagonal; la punta con la rosca', () => {
  const d = AL('a:ScrewAllen(8; 30)', 'l:a.lateral("L"; 50; 0)', 'p:a.punta("P"; 90; 0)'); const r = regenerate(d);
  assert.deepEqual(r.errs, []);
  const ea = 2 * 6 / Math.sqrt(3), radii = Object.values(d.circles).map((c) => c.r).sort((a, b) => a - b);
  assert.ok(radii.filter((v) => near(v, 6.5)).length === 2, 'círculo de la cabeza (dk/2) en las dos vistas');
  assert.ok(radii.some((v) => near(v, 4)), 'diámetro mayor de la rosca visto desde la punta');
  assert.ok(near(P(d, 'LV0').x, 50 + ea / 2) && near(P(d, 'LV3').x, 50 - ea / 2), 'hueco con las esquinas a izquierda y derecha');
  assert.ok(near(P(d, 'LV1').y, ea / 2 * Math.sin(Math.PI / 3)), 'vértice a 60°');
});

t('ScrewAllen con clase: la unión de Shigley con su propia longitud de rosca', () => {
  const r = q(['a:ScrewAllen(12; 60; 0; "10.9"; 40)', 's:Screw(12; 60; 0; "10.9"; 40)'], 'a.Sp', 'a.Fi', 'a.kb', 'boltKb(12; a.As; 60; a.b; 40; 207000)', 's.kb', 'a.nf(10000; 0)', 'a.par(0.2)', 'a.nL(10000)', 'a.b', 's.b');
  assert.equal(r.errs, '');
  assert.equal(r.v[0], 830); assert.ok(near(r.v[2], r.v[3], 1e-9), 'kb con b de ISO 4762');
  assert.ok(r.v[8] === 36 && r.v[9] === 30, 'b de Allen 36 y del hexagonal 30');
  assert.ok(r.v[2] < r.v[4], 'más rosca (de área menor) dentro del agarre: kb menor que el del hexagonal');
  assert.ok(r.v[5] > 0 && near(r.v[6], 0.2 * r.v[1] * 12, 1e-9));
  assert.match(q(['a:ScrewAllen(8; 30; 0; "8.8"; 20)'], 'a.As').errs, /clase 8\.8 solo de M16 a M36/);
});

// Cómo se muestran las instancias: una línea corta (str) y tablas de nombre y valor, no los 29 campos
const qv = (setup, ...ex) => { const d = mk(...DRAW, SCREW, SCREWUN, SCREWALLEN, NUT, WASHER, JOINT, NUTUN, WASHERUN, ...setup, ...ex.map((x, i) => 'v' + i + ':' + x)); regenerate(d); const st = textVars(d); return { v: ex.map((_, i) => st.vals['v' + i]), errs: [...st.errs.values()].join(' | ') }; };
const rows = (m) => m.cells.map((r) => [r[0].str, r[1].v]);

t('str: una línea corta por instancia, con la clase de resistencia si la hay', () => {
  const r = qv(['a:Screw(12; 60; 0; "10.9"; 40)', 'b:Screw(8; 30)', 'u:ScrewUN(1/2; 1.5; 0; 0; 1; 5; 1)', 'w:ScrewAllen(8; 30; 0; "10.9")'], 'a', 'b', 'u', 'w');
  assert.equal(r.errs, '');
  assert.equal(r.v[0].str, 'Screw M12x60 10.9'); assert.equal(r.v[1].str, 'Screw M8x30');
  assert.equal(r.v[2].str, 'ScrewUN 1/2-13 UNC-2A x 1.5 in SAE 5'); assert.equal(r.v[3].str, 'ScrewAllen M8x30 10.9');
  assert.ok(r.v.every((x) => x.str.length < 40), 'cabe en el ancho del papel');
});

t('tabla: geometría de nombre y valor, a lo más 8 filas (más las abrevia la app con «⋮»)', () => {
  const r = qv(['a:Screw(12; 60; 0; "10.9"; 40)', 'u:ScrewUN(1/2; 1.5)', 'w:ScrewAllen(8; 30)'], 'a.tabla()', 'u.tabla()', 'w.tabla()', 'a.As', 'u.As', 'w.dk');
  assert.equal(r.errs, '');
  assert.deepEqual(rows(r.v[0]).map((x) => x[0]), ['d (mm)', 'L (mm)', 'P (mm)', 'b (mm)', 's (mm)', 'k (mm)', 'As (mm2)']);
  assert.deepEqual(rows(r.v[0]).map((x) => x[1]).slice(0, 6), [12, 60, 1.75, 30, 18, 7.5]); assert.equal(rows(r.v[0])[6][1], r.v[3].v);
  assert.equal(rows(r.v[1])[0][0], 'd (in)'); assert.equal(rows(r.v[1])[2][1], 13, 'hilos por pulgada'); assert.equal(rows(r.v[1])[7][1], r.v[4].v);
  assert.equal(rows(r.v[2]).find((x) => x[0] === 'dk (mm)')[1], 13); assert.equal(rows(r.v[2])[3][1], 28, 'b de ISO 4762');
  for (const m of r.v.slice(0, 3)) assert.ok(m.cells.length <= 8 && m.cells.every((c) => c.length === 2));
});

t('tablaUnion: las propiedades de Shigley de la instancia, en la tabla y como atributos', () => {
  const r = qv(['a:Screw(12; 60; 0; "10.9"; 40)', 'u:ScrewUN(1/2; 1.5; 0; 0; 1; 5; 1)', 'w:ScrewAllen(12; 60; 0; "10.9"; 40)', 'n:Screw(8; 30)'], 'a.tablaUnion()', 'u.tablaUnion()', 'w.tablaUnion()', 'n.tablaUnion()', 'a.Fi', 'a.kb', 'a.C', 'u.Se', 'w.kb');
  assert.equal(r.errs, '');
  const A = rows(r.v[0]); assert.equal(A.length, 8);
  assert.deepEqual(A.map((x) => x[0]), ['Sp (MPa)', 'Sut (MPa)', 'Se (MPa)', 'Fp (N)', 'Fi (N)', 'kb (N/mm)', 'km (N/mm)', 'C']);
  assert.equal(A[0][1], 830); assert.equal(A[1][1], 1040); assert.equal(A[2][1], 162);
  assert.equal(A[4][1], r.v[4].v); assert.equal(A[5][1], r.v[5].v); assert.equal(A[7][1], r.v[6].v);
  assert.equal(rows(r.v[1])[2][1], r.v[7].v, 'ScrewUN: Se en MPa');
  assert.equal(rows(r.v[2])[5][1], r.v[8].v, 'ScrewAllen: kb con su rosca');
  assert.ok(rows(r.v[3]).every((x) => x[1] === 0), 'sin clase ni agarre: ceros, no error');
});

// Tuerca, arandela y la unión que las junta con el tornillo
t('Nut y Washer: medidas de la tabla (ISO 4032 e ISO 7089) y el error fuera de ella', () => {
  const r = q(['t:Nut(12)', 'w:Washer(12)', 't8:Nut(8)', 'w20:Washer(20)'], 't.m', 't.s', 't.dw', 't.d3', 't.ac', 'w.d1', 'w.d2', 'w.h', 't8.m', 'w20.d2');
  assert.equal(r.errs, '');
  assert.deepEqual(r.v.slice(0, 3), [10.8, 18, 16.7]); assert.ok(near(r.v[3], 12 - 1.0825 * 1.75, 1e-9)); assert.ok(near(r.v[4], 2 * 18 / Math.sqrt(3), 1e-9));
  assert.deepEqual(r.v.slice(5), [13, 24, 2.5, 6.8, 37]);
  assert.match(q(['t:Nut(14)'], 't.m').errs, /Nut: no hay M14/); assert.match(q(['w:Washer(7)'], 'w.h').errs, /Washer: no hay M7/);
});

t('Nut y Washer: la tabla completa de M5 a M20', () => {
  const D = [5, 6, 8, 10, 12, 16, 20];
  const NUTT = { m: [4.7, 5.2, 6.8, 8.4, 10.8, 14.8, 18], s: [8, 10, 13, 16, 18, 24, 30], dw: [7.5, 9.5, 11.7, 14.7, 16.7, 22.4, 28.2], P: [0.8, 1, 1.25, 1.5, 1.75, 2, 2.5], da: [5.75, 6.75, 8.75, 10.8, 13, 17.3, 21.6] };
  const WT = { d1: [5.3, 6.4, 8.4, 10.5, 13, 17, 21], d2: [10, 12, 16, 20, 24, 30, 37], h: [1, 1.6, 1.6, 2, 2.5, 3, 3] };
  const ex = [];
  for (const dd of D) { for (const k of Object.keys(NUTT)) ex.push(`Nut(${dd}).${k}`); for (const k of Object.keys(WT)) ex.push(`Washer(${dd}).${k}`); }
  const r = q([], ...ex); assert.equal(r.errs, '');
  let i = 0;
  D.forEach((dd, n) => { for (const k of Object.keys(NUTT)) assert.equal(r.v[i++], NUTT[k][n], `Nut M${dd} ${k}`); for (const k of Object.keys(WT)) assert.equal(r.v[i++], WT[k][n], `Washer M${dd} ${k}`); });
});

t('Nut y Washer: vistas con la geometría de la norma', () => {
  const d = mk(...DRAW, NUT, WASHER, 't:Nut(12)', 'w:Washer(12)', 'a:t.frontal("N"; 10; 20)', 'b:t.lateral("L"; 60; 0)', 'c:w.frontal("W"; 100; 20)', 'e2:w.lateral("H"; 140; 0)');
  const r = regenerate(d); assert.deepEqual(r.errs, []); assert.deepEqual(r.notes, []);
  const ac = 2 * 18 / Math.sqrt(3);
  assert.ok(near(P(d, 'NBR').x - P(d, 'NBL').x, ac) && near(P(d, 'NTL').y, 20 + 10.8), 'tuerca: ac de ancho y m de alto');
  assert.ok(near(P(d, 'NI0Rb').x - 10, 6) && near(P(d, 'NI1Rb').x - 10, (12 - 1.0825 * 1.75) / 2), 'rosca interior oculta: d y d3');
  assert.equal(lineOf(d, 'NI0Rb', 'NI0Rt').ltype, 'oculta'); assert.equal(Object.keys(d.circles).length, 4, 'círculo del chaflán y d3 en la tuerca; exterior y agujero en la arandela');
  assert.equal(Object.keys(d.arcs).length, 1, 'arco de 3/4 del diámetro mayor');
  assert.ok(near(P(d, 'WTR').x - P(d, 'WTL').x, 24) && near(P(d, 'WTL').y, 22.5) && near(P(d, 'WHRb').x - 100, 6.5), 'arandela: d2, h y agujero d1');
});

// Tuerca y arandela de pulgadas (ASME B18.2.2 y B18.21.1), hermanas de ScrewUN
const DIAM_IN = [1 / 4, 5 / 16, 3 / 8, 7 / 16, 1 / 2, 5 / 8, 3 / 4, 7 / 8, 1];
t('NutUN: ancho entre caras y altura nominales, y contra una segunda fuente (tabla de FreeCAD Fasteners, en mm)', () => {
  const F = [7 / 16, 1 / 2, 9 / 16, 11 / 16, 3 / 4, 15 / 16, 9 / 8, 21 / 16, 3 / 2], H = [7 / 32, 17 / 64, 21 / 64, 3 / 8, 7 / 16, 35 / 64, 41 / 64, 3 / 4, 55 / 64];
  const FC_M = [5.5626, 6.7437, 8.3439, 9.525, 11.1125, 13.8938, 16.2814, 19.05, 21.8186]; // la altura de la hex nut en esa tabla
  const FC_S = [10.9982, 12.5603, 14.1478, 17.3101, 18.8722, 23.622, 28.1051, 32.7787, 37.465]; // su ancho entre caras es el promedio del máximo y el mínimo
  const ex = []; for (const dd of ['1/4', '5/16', '3/8', '7/16', '1/2', '5/8', '3/4', '7/8', '1']) ex.push(`NutUN(${dd}).s`, `NutUN(${dd}).m`);
  const r = q([], ...ex); assert.equal(r.errs, '');
  DIAM_IN.forEach((_, n) => {
    assert.ok(near(r.v[2 * n], 25.4 * F[n], 1e-9), `s ${n}`); assert.ok(near(r.v[2 * n + 1], 25.4 * H[n], 1e-9), `m ${n}`);
    assert.ok(Math.abs(r.v[2 * n + 1] - FC_M[n]) < 0.02, `m contra FreeCAD ${n}`); // la altura coincide a 0.02 mm
    assert.ok(r.v[2 * n] >= FC_S[n] && r.v[2 * n] - FC_S[n] < 0.7, `s nominal (máximo) sobre el promedio de FreeCAD ${n}`);
  });
});

t('NutUN: hilos, paso y diámetro menor en UNC y UNF, designación, str, tabla y el error fuera de la tabla', () => {
  const nC = [20, 18, 16, 14, 13, 11, 10, 9, 8], nF = [28, 24, 24, 20, 20, 18, 16, 14, 12], D = ['1/4', '5/16', '3/8', '7/16', '1/2', '5/8', '3/4', '7/8', '1'];
  const ex = []; for (const dd of D) ex.push(`NutUN(${dd}).n`, `NutUN(${dd}; 1).n`, `NutUN(${dd}).d3`, `NutUN(${dd}; 1).P`);
  const r = q([], ...ex); assert.equal(r.errs, '');
  DIAM_IN.forEach((dd, k) => {
    assert.equal(r.v[4 * k], nC[k], `n UNC ${D[k]}`); assert.equal(r.v[4 * k + 1], nF[k], `n UNF ${D[k]}`);
    assert.ok(near(r.v[4 * k + 2], 25.4 * dd - 1.0825 * 25.4 / nC[k], 1e-9), `d3 ${D[k]}`); assert.ok(near(r.v[4 * k + 3], 25.4 / nF[k], 1e-9), `P UNF ${D[k]}`);
  });
  const v = qv(['a:NutUN(1/2)', 'b:NutUN(3/4; 1)', 'c:NutUN(1/2)'], 'a', 'b', 'c.designacion()', 'b.designacion()', 'a.tabla()', 'a.ac');
  assert.equal(v.errs, ''); assert.equal(v.v[0].str, 'NutUN 1/2-13 UNC'); assert.equal(v.v[1].str, 'NutUN 3/4-16 UNF');
  assert.equal(v.v[2].str, '1/2-13 UNC'); assert.equal(v.v[3].str, '3/4-16 UNF');
  assert.deepEqual(rows(v.v[4]).map((x) => x[0]), ['d (in)', 'n (hilos/in)', 'P (mm)', 's (mm)', 'm (mm)', 'ac (mm)', 'd3 (mm)']);
  assert.ok(near(v.v[5].v, 2 * 19.05 / Math.sqrt(3), 1e-9));
  assert.match(q(['t:NutUN(9/16)'], 't.m').errs, /NutUN: no hay 0\.563 in en la tabla/);
});

t('WasherUN: las tres series (estrecha, regular, ancha) contra la tabla de FreeCAD Fasteners (mm) y los errores', () => {
  const D = ['1/4', '5/16', '3/8', '7/16', '1/2', '5/8', '3/4', '7/8', '1'];
  const D1 = [7.1374, 8.7376, 10.3124, 11.9126, 13.4874, 16.6624, 20.6248, 23.8252, 26.9748];
  const D2 = [[12.7, 15.875, 18.6436, 22.225, 25.4, 31.75, 34.925, 37.3126, 44.45], [18.6436, 22.225, 25.4, 28.575, 31.75, 44.45, 50.8, 57.15, 63.5], [25.4, 28.575, 31.75, 37.3126, 44.45, 57.15, 63.5, 69.85, 76.2]];
  const HH = [[1.6002, 1.6002, 1.6002, 1.6002, 1.6002, 2.54, 2.54, 2.54, 2.54], [1.6002, 1.6002, 1.6002, 1.6002, 2.54, 2.54, 2.54, 4.064, 4.064], [1.6002, 1.6002, 2.54, 2.54, 2.54, 4.064, 4.064, 4.064, 4.064]];
  const ex = []; for (const dd of D) for (const sr of [0, 1, 2]) ex.push(`WasherUN(${dd}; ${sr}).d1`, `WasherUN(${dd}; ${sr}).d2`, `WasherUN(${dd}; ${sr}).h`);
  const r = q([], ...ex); assert.equal(r.errs, '');
  D.forEach((_, k) => [0, 1, 2].forEach((sr) => {
    const o = 9 * k + 3 * sr;
    assert.ok(near(r.v[o], D1[k], 1e-3), `d1 ${D[k]}`); assert.ok(near(r.v[o + 1], D2[sr][k], 1e-3), `d2 ${D[k]} serie ${sr}`); assert.ok(near(r.v[o + 2], HH[sr][k], 1e-3), `h ${D[k]} serie ${sr}`);
  }));
  const v = qv(['a:WasherUN(1/2)', 'b:WasherUN(3/8; 2)'], 'a', 'b', 'a.tabla()', 'WasherUN(1/4; 0)');
  assert.equal(v.errs, ''); assert.equal(v.v[0].str, 'WasherUN 0.5 in regular'); assert.equal(v.v[1].str, 'WasherUN 0.375 in ancha'); assert.equal(v.v[3].str, 'WasherUN 0.25 in estrecha');
  assert.deepEqual(rows(v.v[2]).map((x) => x[0]), ['d (in)', 'd1 (mm)', 'd2 (mm)', 'h (mm)']);
  assert.match(q(['w:WasherUN(9/16)'], 'w.h').errs, /WasherUN: no hay 0\.563 in en la tabla/); assert.match(q(['w:WasherUN(1/2; 3)'], 'w.h').errs, /serie es 0 \(estrecha\), 1 \(regular\) o 2 \(ancha\)/);
});

t('NutUN y WasherUN: vistas con las medidas en mm (las del dibujo)', () => {
  const d = mk(...DRAW, NUTUN, WASHERUN, 't:NutUN(1/2)', 'w:WasherUN(1/2)', 'a:t.frontal("N"; 10; 20)', 'b:t.lateral("L"; 60; 0)', 'c:w.frontal("W"; 100; 20)', 'e2:w.lateral("H"; 140; 0)');
  const r = regenerate(d); assert.deepEqual(r.errs, []); assert.deepEqual(r.notes, []);
  const ac = 2 * 19.05 / Math.sqrt(3), m = 25.4 * 7 / 16, d3 = 12.7 - 1.0825 * 25.4 / 13;
  assert.ok(near(P(d, 'NBR').x - P(d, 'NBL').x, ac) && near(P(d, 'NTL').y, 20 + m), 'tuerca: ac de ancho y m de alto');
  assert.ok(near(P(d, 'NI0Rb').x - 10, 6.35) && near(P(d, 'NI1Rb').x - 10, d3 / 2), 'rosca interior oculta: d y d3');
  assert.equal(lineOf(d, 'NI0Rb', 'NI0Rt').ltype, 'oculta'); assert.equal(Object.keys(d.circles).length, 4); assert.equal(Object.keys(d.arcs).length, 1);
  assert.ok(near(P(d, 'WTR').x - P(d, 'WTL').x, 31.75) && near(P(d, 'WTL').y, 20 + 2.54) && near(P(d, 'WHRb').x - 100, 13.4874 / 2), 'arandela regular 1/2: d2, h y agujero d1');
});

t('Joint: agarre, longitud normalizada y las propiedades del tornillo que arma', () => {
  const r = qv(['j1:Joint(12; "10.9"; 40)', 'j2:Joint(12; "10.9"; 40; 0)', 'j3:Joint(8; "10.9"; 25; 1)', 'sc:Screw(12; 60; 0; "10.9"; 45)'], 'j1.l', 'j1.Lmin', 'j1.L', 'j2.l', 'j2.Lmin', 'j2.L', 'j3.l', 'j3.L', 'j1.tor.kb', 'sc.kb', 'j1.nf(10000; 0)', 'sc.nf(10000; 0)', 'j1.nL(10000)', 'j1', 'j1.tabla()');
  assert.equal(r.errs, '');
  assert.deepEqual(r.v.slice(0, 3).map((x) => x.v), [45, 45 + 10.8 + 3.5, 60], 'M12, 40 mm de piezas y 2 arandelas de 2.5: agarre 45');
  assert.deepEqual(r.v.slice(3, 6).map((x) => x.v), [40, 40 + 10.8 + 3.5, 55], 'sin arandelas: 54.3 sube a 55');
  assert.ok(near(r.v[6].v, 25 + 1.6, 1e-9) && r.v[7].v === 40, 'M8 con una arandela: 26.6 más la tuerca de 6.8 y 2 pasos = 35.9 -> 40');
  assert.ok(near(r.v[8].v, r.v[9].v, 1e-9) && near(r.v[10].v, r.v[11].v, 1e-9), 'el tornillo de la unión es el Screw(12; 60) con ese agarre');
  assert.equal(r.v[12].v > 1, true); assert.equal(r.v[13].str, 'Joint M12x60 10.9 agarre 45');
  assert.deepEqual(rows(r.v[14]).map((x) => x[0]), ['l (mm)', 'Lmin (mm)', 'L (mm)', 'Fi (N)', 'kb (N/mm)', 'km (N/mm)', 'C']);
  assert.match(q(['jx:Joint(12; "10.9"; 190)'], 'jx.L').errs, /al menos 209\.3 mm y la serie llega a 200/);
  assert.match(q(['jx:Joint(12; "10.9"; 40; 3)'], 'jx.l').errs, /nw es 0, 1 o 2/);
});

t('Joint: la vista frontal apila tornillo, arandela, piezas, arandela y tuerca', () => {
  const d = mk(...DRAW, SCREW, NUT, WASHER, JOINT, 'jx:Joint(12; "10.9"; 40)', 'f:jx.frontal("J"; 0; 100)');
  const r = regenerate(d); assert.deepEqual(r.errs, []); assert.deepEqual(r.notes, []);
  assert.ok(near(P(d, 'JSHL').y, 100), 'la cabeza apoya en el origen');
  assert.ok(near(P(d, 'JABL').y, 97.5) && near(P(d, 'JATL').y, 100), 'arandela de 2.5 bajo la cabeza');
  assert.ok(near(P(d, 'JPL1').y, 97.5) && near(P(d, 'JPL2').y, 57.5), 'piezas de 40');
  assert.ok(near(P(d, 'JBTL').y, 57.5) && near(P(d, 'JBBL').y, 55), 'arandela bajo las piezas');
  assert.ok(near(P(d, 'JNBL').y, 55 - 10.8) && near(P(d, 'JNTL').y, 55), 'la tuerca cuelga de la arandela');
  const s0 = mk(...DRAW, SCREW, NUT, WASHER, JOINT, 'jx:Joint(12; "10.9"; 40; 0)', 'f:jx.frontal("J"; 0; 100)'); regenerate(s0);
  assert.ok(!Object.keys(s0.gen.map).some((k) => k.endsWith('/JABL') || k.endsWith('/JBBL')), 'sin arandelas, no se dibujan');
  assert.ok(near(P(s0, 'JPL1').y, 100) && near(P(s0, 'JNTL').y, 60), 'sin arandelas, las piezas parten de la cabeza');
});

// Giro del dibujo: ángulo opcional al final de frontal, lateral y punta (grados, antihorario alrededor del origen de la vista).
const ptNames = (d) => Object.keys(d.gen.map).map((k) => k.split('/').pop()).filter((k) => !k.includes('|') && P(d, k));
const rotDocs = (setup, call, ang, angles) => { const mkd = (a) => { const d = mk(...DRAW, SCREW, SCREWUN, SCREWALLEN, NUT, WASHER, NUTUN, WASHERUN, ...setup, 'f:' + call.replace('@', a === null ? '' : '; ' + a)); if (angles) d.angles = angles; regenerate(d); return d; }; return [mkd(null), mkd(ang)]; };
const CASES = [['s:Screw(8; 30)', 's', 'Screw', 1], ['u:ScrewUN(1/2; 3/2)', 'u', 'ScrewUN', 1], ['a:ScrewAllen(8; 30)', 'a', 'ScrewAllen', 1], ['n:Nut(12)', 'n', 'Nut', 0], ['w:Washer(12)', 'w', 'Washer', 0], ['n:NutUN(1/2)', 'n', 'NutUN', 0], ['w:WasherUN(1/2)', 'w', 'WasherUN', 0]];
for (const [setup, v, cls, tip] of CASES) for (const vista of tip ? ['frontal', 'lateral', 'punta'] : ['frontal', 'lateral']) {
  t(`giro de ${cls}.${vista}: cada punto gira alrededor del origen; arcos y círculos con él`, () => {
    for (const ang of [90, -90, 30, 180]) {
      const [d0, d1] = rotDocs([setup], `${v}.${vista}("F"; 10; 20@)`, ang);
      const names = ptNames(d0); assert.ok(names.length >= 5, 'hay puntos');
      const c = Math.cos(ang * Math.PI / 180), sn = Math.sin(ang * Math.PI / 180);
      for (const nm of names) {
        const a = P(d0, nm), b = P(d1, nm);
        assert.ok(near(b.x, 10 + (a.x - 10) * c - (a.y - 20) * sn) && near(b.y, 20 + (a.x - 10) * sn + (a.y - 20) * c), `${nm} a ${ang}°`);
      }
      assert.deepEqual(ptNames(d1).sort(), names.sort(), 'los mismos nombres');
      assert.equal(Object.keys(d1.lines).length, Object.keys(d0.lines).length); assert.equal(Object.keys(d1.arcs).length, Object.keys(d0.arcs).length); assert.equal(Object.keys(d1.circles).length, Object.keys(d0.circles).length);
      const ends = (d, o) => { const q = (id) => d.pts[id]; return Object.values(d.arcs).map((r) => [q(r.c), q(r.a), q(r.b)].map((p) => [p.x, p.y])); };
      const A0 = ends(d0), A1 = ends(d1); A0.forEach((arc, i) => arc.forEach((p, j) => assert.ok(near(A1[i][j][0], 10 + (p[0] - 10) * c - (p[1] - 20) * sn) && near(A1[i][j][1], 20 + (p[0] - 10) * sn + (p[1] - 20) * c), 'el arco gira con sus extremos (sigue de a a b en sentido antihorario)')));
    }
  });
}
t('giro de la vista frontal: 90 pone la cabeza a la izquierda y -90 a la derecha; 0 es el dibujo de siempre', () => {
  for (const [setup, v, top] of [['s:Screw(8; 30)', 's', 'FTL'], ['a:ScrewAllen(8; 30)', 'a', 'FTL']]) {
    const [d0, d90] = rotDocs([setup], `${v}.frontal("F"; 10; 20@)`, 90), [, dm90] = rotDocs([setup], `${v}.frontal("F"; 10; 20@)`, -90);
    const [, d0b] = rotDocs([setup], `${v}.frontal("F"; 10; 20@)`, 0);
    assert.ok(P(d0, top).y > 20 && P(d0, 'FPL').y < 20, 'sin ángulo: cabeza arriba, punta abajo');
    assert.ok(P(d90, top).x < 10 && P(d90, 'FPL').x > 10, '90: horizontal, cabeza a la izquierda');
    assert.ok(Math.abs(P(d90, 'FHL').x - 10) < 1e-9 && Math.abs(P(d90, 'FHR').x - 10) < 1e-9, 'la cara de apoyo queda vertical sobre el origen');
    assert.ok(P(dm90, top).x > 10 && P(dm90, 'FPL').x < 10, '-90: horizontal, cabeza a la derecha');
    for (const nm of ptNames(d0)) assert.ok(near(P(d0b, nm).x, P(d0, nm).x, 1e-12) && near(P(d0b, nm).y, P(d0, nm).y, 1e-12), 'con 0 no cambia nada');
  }
});
t('giro de tuercas y arandelas: 90 pone la cara superior a la izquierda y -90 a la derecha', () => {
  for (const [setup, v] of [['n:Nut(12)', 'n'], ['w:Washer(12)', 'w'], ['n:NutUN(1/2)', 'n'], ['w:WasherUN(1/2)', 'w']]) {
    const [d0, d90] = rotDocs([setup], `${v}.frontal("F"; 10; 20@)`, 90), [, dm] = rotDocs([setup], `${v}.frontal("F"; 10; 20@)`, -90);
    assert.ok(P(d0, 'FTL').y > 20 && P(d90, 'FTL').x < 10 && P(dm, 'FTL').x > 10 && near(P(d90, 'FBL').x, 10), setup);
  }
});
t('giro: igual en un documento en radianes, y con el origen en cualquier lugar', () => {
  const [, dd] = rotDocs(['s:Screw(8; 30)'], 's.frontal("F"; -7; 3@)', 90, 'deg'), [, dr] = rotDocs(['s:Screw(8; 30)'], 's.frontal("F"; -7; 3@)', 90, 'rad');
  for (const nm of ptNames(dd)) assert.ok(near(P(dd, nm).x, P(dr, nm).x, 1e-9) && near(P(dd, nm).y, P(dr, nm).y, 1e-9), nm);
  assert.ok(P(dd, 'FTL').x < -7, 'cabeza a la izquierda del origen');
});
t('giro: la unión (Joint) llama a frontal sin ángulo y no cambia', () => {
  const d = mk(...DRAW, SCREW, NUT, WASHER, JOINT, 'jx:Joint(12; "10.9"; 40)', 'f:jx.frontal("J"; 0; 100)'); regenerate(d);
  assert.ok(P(d, 'JSTL').y > 100 && P(d, 'JSPL').y < 100 && near(P(d, 'JSTL').x, -P(d, 'JSTR').x), 'tornillo vertical, cabeza arriba');
});

console.log(`\n${passed} pruebas ok`);
