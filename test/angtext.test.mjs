// Cota angular: texto fuera con llamada, en un corte del arco y flechas fuera de las extensiones.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCon } from '../src/model.js';
import { layoutDim, dragDim } from '../src/dims.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const view = { s: 1, ox: 0, oy: 0, h: 600 };
const mk = (v, extra = {}) => {
  const d = newDoc();
  const o = addPoint(d, 0, 0), a = addPoint(d, 200, 0), b = addPoint(d, 200 * Math.cos((v * Math.PI) / 180), 200 * Math.sin((v * Math.PI) / 180));
  const l1 = addLine(d, o, a), l2 = addLine(d, o, b);
  const id = addCon(d, { t: 'ANG', refs: [l1, l2], v, cur: v, sg: 1, s1: 1, s2: 1, off: 80, ...extra });
  return { d, k: d.cons[id] };
};
const arcLen = (L) => L.arcs.reduce((s, a) => s + Math.abs(a.a1 - a.a0), 0);
t('por omision: un arco, flechas hacia fuera, texto pegado al arco', () => {
  const { d, k } = mk(60); const L = layoutDim(d, k, view);
  assert.equal(L.arcs.length, 1); assert.equal(L.arrows.length, 2); assert.equal(L.label.edge, undefined);
});
t('texto en corte: dos arcos, mas cortos que el entero, y el texto al centro del corte', () => {
  const { d, k } = mk(60), whole = arcLen(layoutDim(d, k, view));
  k.tm = 'in'; const L = layoutDim(d, k, view);
  assert.equal(L.arcs.length, 2); assert.ok(arcLen(L) < whole);
  const M = { x: 80 * Math.cos(Math.PI / 6), y: -80 * Math.sin(Math.PI / 6) };
  assert.ok(Math.hypot(L.label.x - M.x, L.label.y - M.y) < 1e-6 + 40, 'el texto cae sobre el arco');
});
t('texto en corte que no cabe en un angulo chico pasa a llamada', () => {
  const { d, k } = mk(8, { tm: 'in', off: 60 }); const L = layoutDim(d, k, view);
  assert.equal(L.arcs.length, 1); assert.ok(L.label.edge === 'l' || L.label.edge === 'r');
});
t('llamada: linea del arco al texto y tramo horizontal; el arco queda entero', () => {
  const { d, k } = mk(60, { tm: 'lead', lx: -150, ly: 90 }); const L = layoutDim(d, k, view);
  assert.equal(L.arcs.length, 1); assert.equal(L.lines.filter((l) => l[1] === l[3]).length >= 1, true);
  assert.equal(L.label.edge, 'r'); // el texto queda a la izquierda del tramo
});
t('arrastrar con llamada mueve el texto libre y no cambia el sector', () => {
  const { d, k } = mk(60, { tm: 'lead' }); const s1 = k.s1, s2 = k.s2;
  assert.ok(dragDim(d, k, view, { x: -150, y: -90 }));
  assert.equal(k.s1, s1); assert.equal(k.s2, s2); assert.ok(Math.abs(k.lx + 150) < 1e-9 && Math.abs(k.ly - 90) < 1e-9);
});
t('flechas fuera: apuntan hacia dentro y el arco se prolonga mas alla de los extremos', () => {
  const { d, k } = mk(60), In = layoutDim(d, k, view);
  k.ar = 'out'; const L = layoutDim(d, k, view);
  assert.equal(L.arcs.length, 3); assert.ok(arcLen(L) > arcLen(In));
  assert.ok(Math.abs(L.arrows[0].dx + In.arrows[0].dx) < 1e-9 && Math.abs(L.arrows[1].dy + In.arrows[1].dy) < 1e-9);
});
t('flechas automaticas: fuera solo si el arco es corto', () => {
  const big = mk(90, { ar: 'auto' }), small = mk(5, { ar: 'auto', off: 40 });
  assert.equal(layoutDim(big.d, big.k, view).arcs.length, 1);
  assert.equal(layoutDim(small.d, small.k, view).arcs.length, 3);
});
console.log(`${passed} pruebas`);
