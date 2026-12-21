// Marco de tolerancia \frame{celda | celda | ...} en el motor de texto (mathlayout.js): cajas en linea, sin glifos, tambien en SVG y DXF.
import assert from 'node:assert/strict';
import { frameSpans, frameCells, hasFrame, layoutText } from '../src/mathlayout.js';
import { newDoc, addPoint, addLine, addCon, addText } from '../src/model.js';
import { exportSVG, exportDXF } from '../src/export.js';
import { tolBuild, tolParse } from '../src/tolframe.js';
import { layoutDim } from '../src/dims.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const measure = (s) => s.length * 0.5;
const rects = (m) => m.prims.filter((p) => p.k === 'p' && p.pts.length === 5 && p.pts[0][0] === p.pts[4][0] && p.pts[0][1] === p.pts[4][1]);

t('frameSpans: encuentra los marcos, empareja llaves de adentro y deja sin cierre como texto', () => {
  assert.deepEqual(frameSpans('a \\frame{x | y} b').map((f) => f.src), ['x | y']);
  assert.deepEqual(frameSpans('\\frame{A}\\frame{B}').map((f) => f.src), ['A', 'B']);
  assert.deepEqual(frameSpans('\\frame{a {b} c}').map((f) => f.src), ['a {b} c']);
  assert.deepEqual(frameSpans('\\frame{sin cierre'), []);
  assert.deepEqual(frameSpans('\\\\frame{no}'), [], 'barra escapada');
  assert.equal(hasFrame('x \\frame{A}'), true); assert.equal(hasFrame('frame'), false);
});

t('frameCells: celdas por barras de primer nivel, recortadas', () => {
  assert.deepEqual(frameCells(' \\position | ⌀0,1 \\mmc | A '), ['\\position', '⌀0,1 \\mmc', 'A']);
  assert.deepEqual(frameCells('25'), ['25'], 'una celda sola');
  assert.deepEqual(frameCells('a {x|y} | b'), ['a {x|y}', 'b'], 'la barra dentro de llaves no parte');
});

t('un marco es una caja en linea: un cuadro, un separador por celda de mas y el texto fuera intacto', () => {
  const m = layoutText('Pos \\frame{\\position | ⌀0,1 | A} fin', measure, '');
  assert.equal(rects(m).length, 1);
  const seps = m.prims.filter((p) => p.k === 'p' && p.pts.length === 2 && p.pts[0][0] === p.pts[1][0] && Math.abs(p.pts[1][1] - p.pts[0][1] - 1.44) < 1e-9);
  assert.equal(seps.length, 2, 'tres celdas, dos separadores');
  const txt = m.prims.filter((p) => p.k === 't').map((p) => p.s).join('');
  assert.ok(txt.includes('Pos ') && txt.includes('fin') && txt.includes('0,1') && txt.includes('A'));
  assert.ok(!txt.includes('\\'), 'sin barras en lo dibujado');
});

t('el alto del marco es 2H y crece la linea; sin marco la linea conserva su altura', () => {
  const con = layoutText('\\frame{A}', measure, ''), sin = layoutText('A', measure, '');
  assert.ok(con.hh > sin.hh);
  const r = rects(con)[0], ys = r.pts.map((p) => p[1]);
  assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 1.44) < 1e-9, 'H = 0,72 em, alto 2H');
});

t('una celda con simbolos de modificador se dibuja con trazos (circulo + letra)', () => {
  const a = layoutText('\\frame{A}', measure, ''), b = layoutText('\\frame{A \\mmc}', measure, '');
  assert.ok(b.prims.length > a.prims.length + 1);
  assert.ok(b.w > a.w);
});

t('marco sin cerrar queda como texto', () => {
  const m = layoutText('Sin cierre \\frame{\\flatness | 0,1', measure, '');
  assert.ok(m.prims.filter((p) => p.k === 't').map((p) => p.s).join('').includes('\\frame{'));
});

t('SVG y DXF: el marco sale como lineas, sin glifos de simbolos', () => {
  const d = newDoc();
  addText(d, addPoint(d, 0, 0), 'Pos \\frame{\\position | ⌀0,1 \\mmc | A}', { h: 6 });
  const svg = exportSVG(d, 1), dxf = exportDXF(d, 1);
  assert.ok(/<polyline|<path/.test(svg));
  assert.equal(/[\u2316\u24C2\u2300]/.test(svg), false, 'SVG sin glifos');
  assert.equal(/[\u2316\u24C2\u2300]/.test(dxf), false, 'DXF sin glifos');
  assert.ok((dxf.match(/LWPOLYLINE|POLYLINE|LINE/g) || []).length >= 4, 'el marco como lineas en el DXF');
});

t('cota con marco en su etiqueta: SVG y DXF lo llevan como lineas, no como texto con barras', () => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 20, 0);
  addCon(d, { t: 'DIST', refs: [a, b], v: 20, lbl: '"<> \\frame{\\flatness | 0,05}"' });
  const svg = exportSVG(d, 1), dxf = exportDXF(d, 1);
  assert.equal(svg.includes('\\frame'), false, 'SVG sin el codigo del marco');
  assert.equal(dxf.includes('\\frame'), false, 'DXF sin el codigo del marco');
  assert.ok((svg.match(/<path /g) || []).length >= 3, 'cuadro, separador y simbolo como rutas');
  assert.ok(svg.includes('0,05'));
});

t('dialogo Tolerancia: tolBuild y tolParse son inversas, y lo que arma lo dibuja el motor de texto', () => {
  const ms = [
    { kind: 'char', sym: 'position', dia: true, val: '0,1', mod: 'mmc', datums: [{ t: 'A', mod: '' }, { t: 'B', mod: 'lmc' }] },
    { kind: 'char', sym: 'flatness', dia: false, val: '0,05', mod: '', datums: [] },
    { kind: 'datum', t: 'A' }, { kind: 'exact', val: '25' },
  ];
  for (const m of ms) { const s = tolBuild(m); assert.ok(s.startsWith('\\frame{')); assert.deepEqual(tolParse(tolBuild(m, true)), m); assert.equal(rects(layoutText(s, measure, '')).length >= 1, true); }
  assert.equal(tolBuild(ms[0]), '\\frame{\\position | ⌀0,1 \\mmc | A | B \\lmc}');
  assert.equal(tolBuild({ kind: 'char', sym: 'flatness', val: '' }), null, 'sin valor no hay marco');
  assert.equal(tolBuild({ kind: 'exact', val: 'a|b' }), null, 'una barra partiria la celda');
  assert.equal(tolParse('\\flatness | 0,1 | A \\proj'), null, 'un datum no lleva el modificador de proyectada');
  assert.deepEqual(tolParse('\\position | ⌀0,1 Ⓜ | A'), { kind: 'char', sym: 'position', dia: true, val: '0,1', mod: 'mmc', datums: [{ t: 'A', mod: '' }] }, 'tambien con los caracteres');
});

t('datum: la linea indicativa con triangulo lleva la base sobre el elemento y la punta hacia la etiqueta', () => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 100, 0), p = addPoint(d, 50, 0), l = addLine(d, a, b);
  const view = { s: 1, ox: 0, oy: 0 }; // px: x a la derecha, y hacia abajo (y del dibujo = -y de pantalla)
  const mk = (end) => { const id = addCon(d, { t: 'LEAD', refs: [p, l], lbl: '\\frame{A}', ox: 20, oy: 30, ...(end ? { end } : {}) }); return layoutDim(d, d.cons[id], view); };
  const flecha = mk(null), vacio = mk('tri'), lleno = mk('trif');
  assert.equal(flecha.arrows.length, 1);
  assert.equal(vacio.arrows.length, 0); assert.equal(vacio.lines.length, 4, 'tres lados y la linea');
  assert.equal(lleno.arrows.length, 1); assert.equal(lleno.lines.length, 1, 'solo la linea: el triangulo es relleno');
  const T = { x: 50, y: 0 }, ar = lleno.arrows[0];
  assert.ok(Math.abs(ar.dx) < 1e-9 && ar.dy < -0.99, 'la punta apunta hacia arriba, hacia la etiqueta (normal de la recta)');
  assert.ok(Math.abs(ar.x - T.x) < 1e-9 && Math.abs(ar.y - (T.y + ar.dy * ar.len)) < 1e-9, 'la base queda en el punto del elemento');
  const base = vacio.lines.filter((x) => Math.abs(x[1]) < 1e-9 && Math.abs(x[3]) < 1e-9);
  assert.equal(base.length, 1, 'la base del triangulo vacio esta sobre la recta');
  const svg = exportSVG(d, 1);
  assert.ok(svg.includes('<polygon'), 'el triangulo relleno sale en el SVG');
});

console.log(`\n${passed} pruebas OK`);
