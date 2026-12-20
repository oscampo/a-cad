// Simbolos de taladro (⌀ ↧ ⌴ ⌵): vectores con las proporciones de ISO 7083:2021 tabla 6, en cotas, textos y lineas indicativas; sin glifos al exportar.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText, addLine, addCon } from '../src/model.js';
import { DIAM, DEPTH, CBORE, CSINK, splitSyms, hasSyms, symOps, symAdvance } from '../src/symbols.js';
import { textFrame, framePrims } from '../src/text.js';
import { exportSVG, exportDXF } from '../src/export.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const measure = (s) => 0.55 * s.length;
const box = (o) => { const xs = [], ys = []; for (const op of o.ops) for (const [x, y] of op.l) { xs.push(x); ys.push(y); } return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };

t('partir un texto en trozos y simbolos', () => {
  assert.deepEqual(splitSyms('M8 ⌵ 16'), [{ s: 'M8 ' }, { sym: CSINK }, { s: ' 16' }]);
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

console.log(`${passed} pruebas ok`);
