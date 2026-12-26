// Cota de radio de un arco con la llamada «por el centro» (lp < 0): flecha en el arco, linea por el centro con su marca «+», hombro y texto.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addArc, addCon } from '../src/model.js';
import { layoutDim, dragDim } from '../src/dims.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const view = { s: 5, ox: 0, oy: 0 };
// arco de 16 con centro en el origen, del angulo 180° al 270° (cuadrante inferior izquierdo)
const mk = () => { const d = newDoc(); const c = addPoint(d, 0, 0), a = addPoint(d, -16, 0), b = addPoint(d, 0, -16), arc = addArc(d, c, a, b, 16), k = addCon(d, { t: 'RAD', refs: [arc], v: 16, ref: true }); return { d, k }; };
const near = (a, b) => Math.abs(a - b) < 1e-6;

t('arrastrar dentro del circulo hacia el lado sin arco: la flecha queda en el arco y la llamada pasa por el centro (lp < 0)', () => {
  const { d, k } = mk();
  assert.ok(dragDim(d, d.cons[k], view, { x: 30 * Math.SQRT1_2, y: -30 * Math.SQRT1_2 }));
  assert.ok(d.cons[k].lp < 0 && near(d.cons[k].lp, -6), 'lp = -(distancia)/escala');
  assert.ok(near(d.cons[k].ang, (5 * Math.PI) / 4), 'el angulo es el del arco, no el del cursor');
  const L = layoutDim(d, d.cons[k], view), A = L.arrows[0], P = [A.x, A.y];
  assert.ok(near(Math.hypot(...P), 80), 'la flecha toca el arco (radio 16 * 5)');
  assert.ok(A.dx < 0 && A.dy > 0, 'apunta del centro hacia el arco');
  const [main, shoulder, h, v] = L.lines;
  assert.ok(main[2] > 0 && main[3] < 0, 'la llamada pasa el centro y termina del otro lado');
  assert.ok(near(shoulder[1], main[3]) && shoulder[2] > main[2], 'hombro horizontal hacia el lado de la llamada');
  assert.ok(near(h[1], 0) && near(v[0], 0), 'marca + en el centro');
  assert.equal(L.label.edge, 'l'); assert.equal(L.arcs.length, 0, 'el arco no se prolonga: la flecha ya esta en el');
});
t('arrastrar hacia el lado del arco no cambia (lp positivo); lejos del arco, tambien fuera del circulo, pasa por el centro sin arco punteado', () => {
  const { d, k } = mk();
  assert.ok(dragDim(d, d.cons[k], view, { x: -30 * Math.SQRT1_2, y: 30 * Math.SQRT1_2 })); assert.ok(d.cons[k].lp > 0);
  assert.ok(dragDim(d, d.cons[k], view, { x: 120, y: -120 }));
  assert.ok(near(d.cons[k].lp, -Math.hypot(24, 24)) && near(d.cons[k].ang, (5 * Math.PI) / 4)); assert.equal(layoutDim(d, d.cons[k], view).arcs.length, 0);
});
const at = (deg, r) => ({ x: r * 5 * Math.cos((deg * Math.PI) / 180), y: -r * 5 * Math.sin((deg * Math.PI) / 180) }); // r en unidades
t('cerca del arco (30 grados o menos) la flecha sigue del lado del texto y el arco se prolonga', () => {
  const { d, k } = mk();
  for (const deg of [155, 295]) { delete d.cons[k].lp; dragDim(d, d.cons[k], view, at(deg, 30)); assert.ok(d.cons[k].lp > 0, deg + ''); assert.equal(layoutDim(d, d.cons[k], view).arcs.length, 1); }
  dragDim(d, d.cons[k], view, at(140, 30)); assert.ok(d.cons[k].lp > 0, 'a 40 grados, pero el lado opuesto (320) queda mas lejos (50)');
});
t('una cota guardada con el texto lejos del arco se dibuja por el centro, con el texto en su sitio', () => {
  const { d, k } = mk(); Object.assign(d.cons[k], { ang: (60 * Math.PI) / 180, lp: 30 });
  const L = layoutDim(d, d.cons[k], view), A = L.arrows[0], E = L.lines[0], T = at(60, 30), F = at(240, 16);
  assert.equal(L.arcs.length, 0); assert.ok(near(A.x, F.x) && near(A.y, F.y)); assert.ok(near(E[2], T.x) && near(E[3], T.y));
});
t('al alargar una llamada que pasa por el centro no salta: el texto sigue al dedo y la flecha gira sin brincos', () => {
  const { d, k } = mk(); dragDim(d, d.cons[k], view, at(45, 6));
  for (let r = 6; r < 60; r += 2) { dragDim(d, d.cons[k], view, at(45, r)); assert.ok(near(d.cons[k].lp, -r)); }
  for (let g = 45; g < 105; g++) { dragDim(d, d.cons[k], view, at(g, 40)); const L = layoutDim(d, d.cons[k], view), T = at(g, 40); assert.ok(d.cons[k].lp < 0, g + ''); assert.ok(near(L.lines[0][2], T.x) && near(L.lines[0][3], T.y)); }
});
t('un circulo con lp < 0 se refleja como antes (sin marca ni hombro)', () => {
  const d = newDoc(); const c = addPoint(d, 0, 0), a = addPoint(d, 10, 0), ci = (d.circles.c1 = { c, a, r: 10 }, 'c1');
  const k = addCon(d, { t: 'RAD', refs: [ci], v: 10, ref: true }); d.cons[k].ang = 0.5; d.cons[k].lp = -3;
  const L = layoutDim(d, d.cons[k], view); assert.equal(L.lines.length, 1);
});
t('la marca + va en el centro del arco con el texto dentro, fuera o por el centro; no se duplica con la marca de centro', () => {
  const { d, k } = mk(), arc = d.cons[k].refs[0];
  const plus = () => layoutDim(d, d.cons[k], view).lines.filter((l) => near(l[0], -l[2]) && near(l[1], -l[3])).length;
  for (const lp of [undefined, 8, 24, -6]) { if (lp === undefined) delete d.cons[k].lp; else d.cons[k].lp = lp; assert.equal(plus(), 2, 'lp ' + lp); }
  d.arcs[arc].cm = true; assert.equal(plus(), 0);
});
t('un tamaño de letra que no es de pantalla (0,125 guardado como px) no deja la cota diminuta', () => {
  const { d, k } = mk();
  for (const [fs, px] of [[0.125, 12], [4.233, 12], [6, 6], [20, 20], [undefined, 12]]) { d.cons[k].fs = fs; assert.equal(layoutDim(d, d.cons[k], view).label.px, px); }
});
console.log(`\n${passed} pruebas de radio pasaron`);
