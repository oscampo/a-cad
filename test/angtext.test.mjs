// Cota angular como las lineales: el texto se desplaza a lo largo del arco (dentro o fuera de las lineas de extension) y con
// arco corto las flechas van fuera con un tramo horizontal para el texto.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCon } from '../src/model.js';
import { layoutDim, dragDim } from '../src/dims.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const view = { s: 1, ox: 0, oy: 0, h: 600 };
const D = Math.PI / 180;
const mk = (v, extra = {}) => {
  const d = newDoc();
  const o = addPoint(d, 0, 0), a = addPoint(d, 200, 0), b = addPoint(d, 200 * Math.cos(v * D), 200 * Math.sin(v * D));
  const l1 = addLine(d, o, a), l2 = addLine(d, o, b);
  const id = addCon(d, { t: 'ANG', refs: [l1, l2], v, cur: v, sg: 1, s1: 1, s2: 1, off: 80, ...extra });
  return { d, k: d.cons[id] };
};
const span = (L) => { const a = L.arcs[0]; return Math.abs(a.a1 - a.a0); };
// pantalla: y hacia abajo; el punto a `deg` grados (modelo) a radio r
const scr = (deg, r) => ({ x: r * Math.cos(deg * D), y: -r * Math.sin(deg * D) });

t('por omision: un arco entre las rectas, flechas hacia fuera y texto en el centro (como antes)', () => {
  const { d, k } = mk(60); const L = layoutDim(d, k, view);
  assert.equal(L.arcs.length, 1); assert.ok(Math.abs(span(L) - 60 * D) < 1e-9);
  const M = scr(30, 93); assert.ok(Math.hypot(L.label.x - M.x, L.label.y - M.y) < 1e-6); assert.equal(L.label.edge, undefined);
});
t('texto entre las extensiones: sigue a lt y el arco no cambia', () => {
  const { d, k } = mk(60, { lt: 0.2 }); const L = layoutDim(d, k, view);
  assert.ok(Math.abs(span(L) - 60 * D) < 1e-9);
  const M = scr(12, 93); assert.ok(Math.hypot(L.label.x - M.x, L.label.y - M.y) < 1e-6);
});
t('texto fuera de las extensiones: el arco se prolonga hasta el', () => {
  const { d, k } = mk(60, { lt: 1.5 }); const L = layoutDim(d, k, view);
  assert.ok(Math.abs(span(L) - 90 * D) < 1e-9, 'prolongado a 90 grados');
  const M = scr(90, 93); assert.ok(Math.hypot(L.label.x - M.x, L.label.y - M.y) < 1e-6);
  assert.equal(L.arrows.length, 2);
});
t('arco corto: flechas por fuera hacia dentro, arco prolongado y tramo horizontal con el texto', () => {
  const dir = (L, i, j) => (L.arrows[j].x - L.arrows[i].x) * L.arrows[i].dx + (L.arrows[j].y - L.arrows[i].y) * L.arrows[i].dy;
  const big = mk(60), B = layoutDim(big.d, big.k, view);
  assert.ok(dir(B, 0, 1) < 0 && dir(B, 1, 0) < 0, 'arco largo: flechas hacia fuera');
  const { d, k } = mk(6, { off: 60 }); const L = layoutDim(d, k, view);
  assert.ok(span(L) > 6 * D + 0.1, 'el arco sigue mas alla de las flechas');
  assert.ok(L.label.edge === 'l' || L.label.edge === 'r');
  assert.ok(L.lines.some((l) => l[1] === l[3]), 'tramo horizontal');
  assert.ok(dir(L, 0, 1) > 0 && dir(L, 1, 0) > 0, 'arco corto: flechas hacia dentro');
});
t('arco corto con nocodo: sin tramo horizontal', () => {
  const { d, k } = mk(6, { off: 60, nocodo: true }); const L = layoutDim(d, k, view);
  assert.equal(L.label.edge, undefined);
});
t('arrastrar dentro del angulo mueve el texto a lo largo del arco y su radio, sin cambiar de sector', () => {
  const { d, k } = mk(60); const s1 = k.s1, s2 = k.s2;
  const p = scr(15, 120); assert.ok(dragDim(d, k, view, p));
  assert.ok(Math.abs(k.lt - 0.25) < 1e-6); assert.ok(Math.abs(k.off - (120 - 13)) < 1e-6); assert.equal(k.s1, s1); assert.equal(k.s2, s2);
});
t('arrastrar un poco fuera de la recta deja el texto fuera de las extensiones, sin cambiar de sector', () => {
  const { d, k } = mk(60); const s1 = k.s1, s2 = k.s2;
  dragDim(d, k, view, scr(75, 120)); // 15 grados mas alla de la 2.a recta (margen 30)
  assert.ok(k.lt > 1 && k.lt <= 1.5); assert.equal(k.s1, s1); assert.equal(k.s2, s2);
  dragDim(d, k, view, scr(-20, 120));
  assert.ok(k.lt < 0); assert.equal(k.s1, s1);
});
t('arrastrar lejos, a otro sector, cambia el angulo acotado y el texto vuelve al centro', () => {
  const { d, k } = mk(60, { lt: 1.3 });
  dragDim(d, k, view, scr(150, 120));
  assert.equal(k.lt, undefined); assert.ok(k.s1 !== 1 || k.s2 !== 1);
});
t('la cabeza de cada flecha queda sobre el arco (base a la misma distancia del vertice que la punta), dentro o fuera y en los dos sentidos', () => {
  for (const [v, off, sg] of [[60, 80, 1], [6, 20, 1], [60, 20, -1], [6, 20, -1]]) {
    const { d, k } = mk(v, { off, sg, s1: 1, s2: 1 }); if (sg < 0) { k.s1 = -1; k.s2 = -1; }
    const L = layoutDim(d, k, view);
    for (const a of L.arrows) {
      const R = Math.hypot(a.x, a.y), bx = a.x - a.dx * 12, by = a.y - a.dy * 12, Rb = Math.hypot(bx, by);
      assert.ok(Math.abs(Rb - R) < 0.05 * R + 1e-9, `v=${v} off=${off} base a ${Rb} y punta a ${R}`);
    }
  }
});
console.log(`${passed} pruebas`);
