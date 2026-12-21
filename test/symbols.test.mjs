// Simbolos de taladro (⌀ ↧ ⌴ ⌵): vectores con las proporciones de ISO 7083:2021 tabla 6, en cotas, textos y lineas indicativas; sin glifos al exportar.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText, addLine, addCon } from '../src/model.js';
import { DIAM, DEPTH, CBORE, CSINK, splitSyms, hasSyms, symOps, symAdvance, SYMBOLS, FAMILIES, symById } from '../src/symbols.js';
import { backslashWord, backslashGreek, TO_GREEK } from '../src/greek.js';
import { symbolWords, GREEK, GREEK_UP, BS_LOGIC } from '../src/asciimath.js';
import { textFrame, framePrims } from '../src/text.js';
import { exportSVG, exportDXF } from '../src/export.js';
import { dimText, splitLabel, splitScale, lblToField, fieldToLbl } from '../src/dims.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const measure = (s) => 0.55 * s.length;
const box = (o) => { const xs = [], ys = []; for (const op of o.ops) for (const [x, y] of op.l) { xs.push(x); ys.push(y); } return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };

t('partir un texto en trozos y simbolos', () => {
  assert.deepEqual(splitSyms('M8 ⌵ 16'), [{ s: 'M8 ' }, { sym: 'csink' }, { s: ' 16' }]);
  assert.deepEqual(splitSyms('plano'), [{ s: 'plano' }]);
  assert.ok(hasSyms('⌀8') && hasSyms('a↧') && !hasSyms('abc'));
});

t('proporciones de ISO 7083 (por la altura H de las cifras) y el mismo trazo en los tres', () => {
  const H = 10, d = symOps(DEPTH, H), b = symOps(CBORE, H), s = symOps(CSINK, H);
  assert.equal(d.lw, b.lw); assert.equal(b.lw, s.lw);
  const bd = box(d), bb = box(b), bs = box(s);
  assert.ok(Math.abs(bb.w / bb.h - 1.4 / 0.68) < 0.01, 'abocardado: U de 1,4 H por 0,68 H');
  assert.ok(Math.abs(bs.w / bs.h - 2) < 0.01, 'avellanado: V de 90 grados (el doble de ancho que de alto)');
  assert.ok(bd.h > 0.6 * H && bd.h < 0.7 * H, 'profundidad: 0,66 H de alto');
  // la barra de la profundidad va ARRIBA (al inicio de la flecha) y la punta abajo
  const bar = d.ops[0].l, tip = d.ops[2].l[1];
  assert.ok(bar[0][1] > 0 && bar[0][1] === bar[1][1] && tip[1] < 0, 'barra corta arriba, punta abierta abajo');
  assert.ok(symAdvance(CBORE, H) > symOps(CBORE, H).w);
});

// Teclear caracter por caracter como lo hace attachGreek (ver greek.test.mjs)
const typeIn = (keys) => {
  let v = '', s = 0, last = null;
  for (const ch of keys) {
    const fresh = last === s; last = null;
    const w = backslashWord(v, s, s, ch, fresh);
    if (w) { v = w.v; s = w.s; continue; }
    const r = ch === '\n' ? null : backslashGreek(v, s, s, ch);
    if (r) { v = r.v; s = r.s; last = s; continue; }
    v = v.slice(0, s) + ch + v.slice(s); s++;
  }
  return v;
};

t('el registro: ids unicos, nombres solo letras sin repetir ni chocar con AsciiMath o las griegas, trazos dentro de la caja', () => {
  const ids = new Set(), names = new Set(), chs = new Set();
  const taken = new Set([...symbolWords(), ...BS_LOGIC, ...Object.keys(GREEK), ...Object.keys(GREEK_UP)]);
  for (const e of SYMBOLS) {
    assert.ok(/^[a-z]+$/.test(e.id) && !ids.has(e.id), 'id unico: ' + e.id); ids.add(e.id);
    assert.ok(e.names.length >= 1 && typeof e.name === 'string' && e.std && e.w > 0 && e.lwf > 0, 'campos de ' + e.id);
    for (const n of e.names) { assert.ok(/^[a-z]{2,}$/.test(n), 'nombre solo letras: ' + n); assert.ok(!names.has(n), 'nombre repetido: ' + n); names.add(n); assert.ok(!taken.has(n), `«\\${n}» choca con una palabra de AsciiMath o una griega`); }
    if (e.ch) { assert.equal([...e.ch].length, 1); assert.ok(!chs.has(e.ch)); chs.add(e.ch); }
    for (const o of e.ops) for (const [x, y] of o.l || []) assert.ok(Math.abs(x) <= e.w / 2 + 1e-9 && Math.abs(y) <= 0.55, `${e.id}: un trazo se sale de su caja`);
  }
  assert.ok(FAMILIES.length >= 1 && SYMBOLS.length >= 4);
  assert.equal(symById('cbore'), symById(CBORE), 'por id o por caracter');
});

t('«\\nombre» en el texto es el simbolo, igual que su caracter; «\\\\nombre» (escapada) y una palabra mas larga no lo son', () => {
  assert.deepEqual(splitSyms('M8 \\csink 16'), [{ s: 'M8 ' }, { sym: 'csink' }, { s: ' 16' }]);
  assert.deepEqual(splitSyms('\\counterbore20'), [{ sym: 'cbore' }, { s: '20' }], 'un digito termina la palabra');
  assert.deepEqual(splitSyms('\\counterboreX'), [{ s: '\\counterboreX' }], 'una letra la alarga: ya no es el nombre');
  assert.deepEqual(splitSyms('\\depth.'), [{ sym: 'depth' }, { s: '.' }]);
  assert.deepEqual(splitSyms('a\\\\cbore b'), [{ s: 'a\\\\cbore b' }], 'la barra escapada no convierte');
  assert.deepEqual(splitSyms('\\depths'), [{ s: '\\depths' }]);
  assert.ok(hasSyms('x \\diam 8') && !hasSyms('x \\diamond 8'));
});

t('el editor: «\\cbore», «\\csink», «\\depth» y «\\diam» se vuelven su caracter al terminar la palabra, tecleando letra por letra', () => {
  assert.equal(typeIn('M8 \\csink 16'), 'M8 ⌵ 16');
  assert.equal(typeIn('\\depth 12'), '↧ 12');
  assert.equal(typeIn('\\cbore\n'), '⌴\n'); // un salto de linea tambien termina la palabra
  assert.equal(typeIn('\\diam8'), '⌀8'); // un digito termina la palabra: la nota de siempre
  assert.equal(typeIn('\\diam 8'), '⌀ 8');
  assert.equal(typeIn('\\countersink.'), '⌵.');
  // no rompe a las vecinas: las griegas y los simbolos de AsciiMath de siempre
  assert.equal(typeIn('\\delta 1'), 'δ 1'); assert.equal(typeIn('\\d \\c'), 'δ χ'); assert.equal(typeIn('\\diamond x'), '\\diamond x');
  assert.equal(typeIn('\\angle ABC'), '\\angle ABC'); assert.equal(typeIn('\\apx'), 'αpx');
  assert.equal(typeIn('\\\\cbore '), '\\\\cbore ', 'escapada: no se convierte');
});

t('un texto con simbolos se dibuja con trazos (no con el glifo) y mide el ancho del simbolo', () => {
  const tx = { text: 'M8 ⌵ 16 ↧ 12 ⌴ 20\n⌀8', h: 3.5 };
  const f = textFrame(tx, measure, 'bl');
  assert.ok(f.math, 'va por el motor de formulas');
  const pr = framePrims(f, tx);
  assert.ok(pr.filter((p) => p.k === 'p').length >= 7, 'cada simbolo aporta sus trazos');
  assert.ok(pr.every((p) => p.k !== 't' || !/[\u2300\u21A7\u2334\u2335]/.test(p.s)), 'ningun glifo de simbolo queda como texto');
  const sol = textFrame({ text: 'M8  16', h: 3.5 }, measure, 'bl');
  assert.ok(f.w > sol.w, 'el ancho incluye los simbolos');
  const plain = textFrame({ text: 'sin simbolos', h: 3.5 }, measure, 'bl');
  assert.equal(plain.math, undefined, 'sin simbolos ni formulas, el camino de siempre');
});

t('exportar: SVG y DXF de un texto y de una linea indicativa con simbolos no llevan glifos', () => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 60, 0), l = addLine(d, a, b, {});
  addCon(d, { t: 'LEAD', refs: [b, l], lbl: '"M8 ⌵ 16 ↧ 12"', ox: -20, oy: -15, h: 3.5 });
  addText(d, addPoint(d, 5, -20), '⌴ 20 ⌀8', { h: 3.5 });
  const svg = exportSVG(d, 1);
  for (const g of [DIAM, DEPTH, CBORE, CSINK]) assert.equal(svg.includes(g), false, 'SVG sin glifo ' + g);
  assert.ok((svg.match(/<path/g) || []).length >= 6, 'los simbolos van como rutas');
  const dxf = exportDXF(d, 1);
  assert.equal(/[\u21A7\u2334\u2335]/.test(dxf), false, 'DXF sin glifos de profundidad, abocardado ni avellanado');
});

t('tolerancias geometricas: los 14 simbolos de ISO 1101 (tabla 1), cada uno con trazos y su nombre', () => {
  const all = FAMILIES.find((f) => f.id === 'gdt').syms, g = all.filter((e) => e.std === 'ISO 1101');
  assert.equal(g.length, 14);
  assert.deepEqual(all.filter((e) => e.std === 'ISO 2692').map((e) => e.id), ['mmc', 'lmc', 'proj'], 'los modificadores M, L y P');
  assert.equal(typeIn('\\mmc A'), '\u24C2 A');
  for (const e of all) { assert.ok(e.ops.length && e.name && e.std.startsWith('ISO'), e.id); assert.equal(symOps(e.id, 10).ops.length, e.ops.length); }
  assert.equal(splitSyms('\\flatness 0,05')[0].sym, 'flatness');
  assert.deepEqual(splitSyms('\\totalrunout'), [{ sym: 'totalrunout' }], 'la palabra mas larga gana a «runout»');
  assert.deepEqual(splitSyms('\\runout'), [{ sym: 'runout' }]);
  assert.equal(splitSyms('\\circularity')[0].sym, 'circularity', 'sin caracter: queda como \\nombre y el dibujo lo resuelve');
  assert.equal(symById('\u23E5').id, 'flatness');
  assert.equal(symById('\u25CB'), null, 'el circulo corriente no se roba como simbolo');
  assert.equal(typeIn('\\flatness 0,05'), '\u23E5 0,05');
  assert.equal(typeIn('\\circularity 0,05'), '\\circularity 0,05', 'sin caracter: se queda como esta');
});

t('en una cota: los simbolos van en la etiqueta libre y conviven con la escala [*k], la unidad y <>', () => {
  const src = "8'mm[*2][\"⌀<> ⌵ 16\"]", L = splitLabel(src), S = splitScale(L.body);
  assert.equal(L.lbl, '"⌀<> ⌵ 16"'); assert.equal(S.body, "8'mm"); assert.equal(S.src, '2');
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 16, 0);
  const id = addCon(d, { t: 'DIST', refs: [a, b], v: 16, scale: 2, du: 'mm', lbl: L.lbl });
  assert.equal(dimText(d, d.cons[id]), '⌀8 mm ⌵ 16', 'el <> lleva el valor con su unidad; los simbolos pasan tal cual');
  assert.equal(splitLabel('⌀8').lbl, undefined, 'sin etiqueta, un simbolo suelto en el valor no es etiqueta');
});

t('el campo «Texto de la cota»: va y viene de la etiqueta guardada sin comillas', () => {
  assert.equal(lblToField('"⌀<> ⌵ 16"'), '⌀<> ⌵ 16'); assert.equal(lblToField('$D/2$'), '$D/2$'); assert.equal(lblToField(undefined), '');
  assert.equal(fieldToLbl('⌀<> ⌵ 16'), '"⌀<> ⌵ 16"'); assert.equal(fieldToLbl('  '), null); assert.equal(fieldToLbl('$D/2$'), '$D/2$');
  assert.equal(fieldToLbl('di"ce'), '"di”ce"', 'una comilla dentro no rompe la etiqueta');
  for (const l of ['"⌀<> ⌵ 16"', '$D/2$']) assert.equal(fieldToLbl(lblToField(l)), l, 'ida y vuelta');
});

console.log(`${passed} pruebas ok`);
