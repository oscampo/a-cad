// La razon de un engranaje (o cremallera) puede ser una formula con variables del dibujo (-L/r): se reevalua cuando cambian y la relacion la sigue.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addCon, addText } from '../src/model.js';
import { initSolver, solve, makeGear, makeRack } from '../src/solver.js';
import { settle, renameTextVar } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
// dos engranes fijos en (0,0) y (40,0); cada uno con una linea radial rigida (cota de largo oculta)
const mk = (rexpr) => {
  const d = newDoc(); d.decimal = '.';
  const tx = {}; ['r:3', 'L:2'].forEach((s, i) => { tx[s[0]] = addText(d, addPoint(d, 0, 200 - i * 10), '$$' + s + '$$', {}); });
  const gear = (cx, r, a) => { const c = addPoint(d, cx, 0, false); d.pts[c].fixed = true; const m = addPoint(d, cx + r * Math.cos(a), r * Math.sin(a), false); addCon(d, { t: 'DIST', refs: [c, m], v: r, hidden: true }); return { c, m, l: addLine(d, c, m) }; };
  const A = gear(0, 10, 0), B = gear(40, 10, Math.PI / 2);
  const k = addCon(d, { ...makeGear(d, A.l, B.l, -2 / 3), ...(rexpr ? { rexpr } : {}) });
  return { d, A, B, k, tx };
};
const dirOf = (d, g) => Math.atan2(d.pts[g.m].y - d.pts[g.c].y, d.pts[g.m].x - d.pts[g.c].x);
import { addLine } from '../src/model.js';

t('con formula: al cambiar la variable la razon se recalcula y la postura de ese momento es el punto de partida (sin salto)', () => {
  const { d, A, B, k, tx } = mk('-L/r');
  assert.ok(settle(d, solve, []).ok); near(d.cons[k].ratio, -2 / 3);
  const b0 = dirOf(d, B);
  d.texts[tx.r].text = '$$r:4$$';
  const r = settle(d, solve, []); assert.ok(r.ok, r.error);
  near(d.cons[k].ratio, -0.5);
  near(dirOf(d, B), b0, 1e-6); // el engrane no salta
  near(d.cons[k].a0[1], dirOf(d, B), 1e-6);
  void A;
});
t('sin formula la razon no cambia aunque cambien las variables', () => {
  const { d, k, tx } = mk(null);
  d.texts[tx.r].text = '$$r:4$$';
  assert.ok(settle(d, solve, []).ok); near(d.cons[k].ratio, -2 / 3);
});
t('una formula que falla da un error claro y no deja nada a medias', () => {
  const { d, k } = mk('-L/q');
  const r = settle(d, solve, []); assert.equal(r.ok, false);
  assert.match(r.error, /Razón de la relación «-L\/q»/); near(d.cons[k].ratio, -2 / 3);
  const z = mk('L-2'); const rz = settle(z.d, solve, []); assert.equal(rz.ok, false); assert.match(rz.error, /distinto de 0/);
});
t('renombrar la variable renombra la formula de la razon', () => {
  const { d, k, tx } = mk('-L/r');
  renameTextVar(d, 'r', 'R1'); void tx;
  assert.equal(d.cons[k].rexpr, '-L/R1');
});
t('cremallera con formula: cambia la razon (el punto que avanza se valida al resolver)', () => {
  const d = newDoc(); d.decimal = '.';
  const tr = addText(d, addPoint(d, 0, 200), '$$R:5$$', {});
  const c = addPoint(d, 0, 5, false), m = addPoint(d, 5, 5, false), g0 = addPoint(d, -20, 0, false), g1 = addPoint(d, 40, 0, false);
  const wl = addLine(d, c, m), rl = addLine(d, g0, g1);
  const k = addCon(d, { ...makeRack(d, wl, c, rl, -5), rexpr: '-R' });
  d.texts[tr].text = '$$R:6$$';
  const r = settle(d, solve, []); assert.ok(r.ok || r.error, 'resuelve o explica'); near(d.cons[k].ratio, -6);
});
console.log(`\n${passed} pruebas de razón con fórmula pasaron`);
