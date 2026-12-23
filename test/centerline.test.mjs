// Linea de centro entre dos aristas de un cilindro (src/centerline.js).
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCon } from '../src/model.js';
import { addCenterline, axisBetween, updateCenterlines, CL_EXT } from '../src/centerline.js';
import { initSolver, solve, beginSession, endSession } from '../src/solver.js';
import { linearArray } from '../src/edit.js';

await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const near = (a, b, e = 1e-9, m = '') => assert.ok(Math.abs(a - b) < e, `${m} ${a} vs ${b}`);
const pair = () => { // dos aristas verticales de un cilindro de diametro 10 y 20 de largo
  const d = newDoc();
  const a1 = addPoint(d, 0, 0), a2 = addPoint(d, 0, 20), b1 = addPoint(d, 10, 0), b2 = addPoint(d, 10, 20);
  const la = addLine(d, a1, a2, {}), lb = addLine(d, b1, b2, {});
  return { d, a1, a2, b1, b2, la, lb };
};

t('el eje pasa a media distancia y sobresale CL_EXT de cada extremo', () => {
  const { d, la, lb } = pair();
  const r = addCenterline(d, la, lb);
  assert.ok(r.ok);
  const l = d.lines[r.id], a = d.pts[l.a], b = d.pts[l.b];
  assert.equal(l.ltype, 'eje'); assert.deepEqual(l.axis, [la, lb]);
  near(a.x, 5); near(b.x, 5);
  near(Math.min(a.y, b.y), -CL_EXT); near(Math.max(a.y, b.y), 20 + CL_EXT);
});

t('aristas dibujadas en sentido contrario dan el mismo eje', () => {
  const { d, a1, a2, b1, b2, la } = pair();
  const lb2 = addLine(d, b2, b1, {}); // al reves
  const ax = axisBetween(d, la, lb2);
  near(ax.a.x, 5); near(ax.b.x, 5); near(Math.abs(ax.b.y - ax.a.y), 20 + 2 * CL_EXT);
});

t('sigue a las aristas: al moverlas, girarlas o cambiar el diametro se recalcula', () => {
  const { d, b1, b2, la, lb } = pair();
  const r = addCenterline(d, la, lb); const l = d.lines[r.id];
  d.pts[b1].x = 14; d.pts[b2].x = 14; // el cilindro engorda
  assert.equal(updateCenterlines(d), 1);
  near(d.pts[l.a].x, 7); near(d.pts[l.b].x, 7);
  assert.equal(updateCenterlines(d), 0, 'sin cambios no mueve nada');
});

t('con el solver: al mover una arista con restricciones el eje la sigue', () => {
  const { d, a1, a2, b1, b2, la, lb } = pair();
  d.pts[a1].fixed = true;
  addCon(d, { t: 'V', refs: [la] }); addCon(d, { t: 'V', refs: [lb] }); const kd = addCon(d, { t: 'DIST', refs: [a1, b1], v: 10 }); addCon(d, { t: 'DIST', refs: [a1, a2], v: 20 });
  const r = addCenterline(d, la, lb);
  d.cons[kd].v = 16; // el cilindro engorda
  assert.ok(solve(d, []).ok);
  near(d.pts[d.lines[r.id].a].x, 8, 1e-6);
});

t('no es un cilindro: aristas que no son casi paralelas se rechazan; tampoco se duplica', () => {
  const d = newDoc();
  const la = addLine(d, addPoint(d, 0, 0), addPoint(d, 0, 20), {}), lb = addLine(d, addPoint(d, 10, 0), addPoint(d, 20, 20), {});
  const r = addCenterline(d, la, lb);
  assert.equal(r.ok, false); assert.match(r.msg, /paralelas/);
  const { d: e, la: x, lb: y } = pair();
  assert.ok(addCenterline(e, x, y).ok);
  assert.equal(addCenterline(e, x, y).ok, false, 'ya existe');
  assert.equal(addCenterline(e, x, x).ok, false, 'dos lineas distintas');
});

t('si se borra una arista, la linea de centro queda como linea ordinaria', () => {
  const { d, la, lb } = pair();
  const r = addCenterline(d, la, lb);
  delete d.lines[lb];
  updateCenterlines(d);
  assert.equal(d.lines[r.id].axis, undefined);
  assert.ok(d.lines[r.id]);
});

t('copiar las aristas y su eje: la copia sigue a las copias; si no se copian las dos aristas, queda ordinaria', () => {
  const { d, la, lb } = pair();
  const r = addCenterline(d, la, lb);
  const res = linearArray(d, [{ k: 'ln', id: la }, { k: 'ln', id: lb }, { k: 'ln', id: r.id }], [{ u: { x: 1, y: 0 }, s: 30, n: 1 }]);
  assert.ok(res.ok);
  const nuevas = Object.entries(d.lines).filter(([id, l]) => l.axis && id !== r.id);
  assert.equal(nuevas.length, 1);
  const [, cp] = nuevas[0];
  assert.ok(!cp.axis.includes(la) && !cp.axis.includes(lb), 'apunta a las copias, no a las originales');
  updateCenterlines(d);
  near(d.pts[cp.a].x, 35);
  const e = pair(); const re = addCenterline(e.d, e.la, e.lb);
  linearArray(e.d, [{ k: 'ln', id: e.la }, { k: 'ln', id: re.id }], [{ u: { x: 1, y: 0 }, s: 30, n: 1 }]);
  const sueltas = Object.entries(e.d.lines).filter(([id]) => id !== re.id && id !== e.la && id !== e.lb && e.d.lines[id].ltype === 'eje');
  assert.equal(sueltas.length, 1); assert.equal(sueltas[0][1].axis, undefined, 'solo una arista copiada: ordinaria');
});

t('se puede alargar y acortar arrastrando un extremo: el cambio se recuerda y sobrevive a cambios de las aristas', () => {
  const { d, b1, b2, la, lb } = pair();
  const r = addCenterline(d, la, lb), l = d.lines[r.id], a = d.pts[l.a], b = d.pts[l.b];
  a.y = -10; a.x = 9; // el usuario arrastra el extremo de abajo: mas largo (y se sale del eje)
  updateCenterlines(d);
  near(a.y, -10, 1e-9, 'alargado'); near(a.x, 5, 1e-9, 'vuelve al eje'); near(b.y, 20 + CL_EXT, 1e-9, 'el otro extremo no cambia');
  b.y = 18; // el de arriba se acorta, por dentro del cilindro
  updateCenterlines(d);
  near(b.y, 18, 1e-9, 'acortado');
  d.pts[b1].x = 14; d.pts[b2].x = 14; // el cilindro engorda: las extensiones guardadas se mantienen
  updateCenterlines(d);
  near(a.y, -10, 1e-9); near(b.y, 18, 1e-9); near(a.x, 7); near(b.x, 7);
  d.pts[d.lines[lb].b].y = 30; // la arista crece 10 hacia arriba: el extremo superior la acompana (extension -2 respecto de ella)
  updateCenterlines(d);
  near(b.y, 28, 1e-9, 'sigue el extremo de la arista con su extension');
});

t('arrastrar el eje de lado lo devuelve a su sitio; dejarlo casi sin largo se ignora', () => {
  const { d, la, lb } = pair();
  const r = addCenterline(d, la, lb), l = d.lines[r.id], a = d.pts[l.a], b = d.pts[l.b];
  a.x += 4; b.x += 4;
  updateCenterlines(d);
  near(a.x, 5); near(b.x, 5); near(a.y, -CL_EXT); near(b.y, 20 + CL_EXT);
  b.y = a.y + 0.05; // casi sin largo
  updateCenterlines(d);
  near(b.y, 20 + CL_EXT, 1e-9, 'se ignora');
});

t('restricciones con la linea de centro se cumplen de verdad: punto sobre ella, vertical y cota punto-recta', () => {
  const axisX = (d, id) => { const l = d.lines[id]; return (d.pts[l.a].x + d.pts[l.b].x) / 2; };
  { // punto sobre el eje: el punto y el eje coinciden despues de resolver (antes el eje volvia a su sitio y el punto quedaba fuera)
    const { d, la, lb } = pair(), r = addCenterline(d, la, lb), p = addPoint(d, 8, 10);
    addCon(d, { t: 'PONL', refs: [p, r.id] });
    assert.ok(solve(d, []).ok);
    near(d.pts[p].x, axisX(d, r.id), 1e-6, 'punto sobre el eje');
    near(d.pts[d.lines[r.id].a].x, d.pts[d.lines[r.id].b].x, 1e-6, 'sigue siendo vertical');
  }
  { // con las aristas fijas (lo normal: un agujero ya acotado) el punto sale al eje, al que antes no llegaba
    const { d, a1, a2, b1, b2, la, lb } = pair(), r = addCenterline(d, la, lb), p = addPoint(d, 8, 10);
    for (const q of [a1, a2, b1, b2]) d.pts[q].fixed = true;
    addCon(d, { t: 'PONL', refs: [p, r.id] });
    assert.ok(solve(d, []).ok);
    near(d.pts[p].x, 5, 1e-6, 'el punto va al eje'); near(d.pts[p].y, 10, 1e-6);
    near(axisX(d, r.id), 5, 1e-9, 'el eje no se mueve');
  }
  { // vertical: el eje dibujado queda vertical (las aristas se acomodan)
    const d = newDoc(), k = Math.tan(0.2);
    const a1 = addPoint(d, 0, 0), a2 = addPoint(d, 20 * k, 20), b1 = addPoint(d, 10, 0), b2 = addPoint(d, 10 + 20 * k, 20);
    const la = addLine(d, a1, a2, {}), lb = addLine(d, b1, b2, {}), r = addCenterline(d, la, lb);
    addCon(d, { t: 'V', refs: [r.id] });
    assert.ok(solve(d, []).ok);
    near(d.pts[d.lines[r.id].a].x, d.pts[d.lines[r.id].b].x, 1e-5, 'el eje dibujado es vertical');
  }
  { // cota punto-recta a la linea de centro
    const { d, la, lb } = pair(), r = addCenterline(d, la, lb), p = addPoint(d, 9, 10);
    addCon(d, { t: 'DISTPL', refs: [p, r.id], v: 4, ref: false });
    assert.ok(solve(d, []).ok);
    near(Math.abs(d.pts[p].x - axisX(d, r.id)), 4, 1e-6, 'a 4 del eje');
  }
});

const dragTo = (d, id, x, y) => { beginSession(d, true); const r = solve(d, [{ id, x, y }]); endSession(); assert.ok(r.ok); }; // como la app: sesion con alcance
t('la linea de centro no bloquea sus aristas al arrastrar, y las sigue', () => {
  const { d, b1, b2, la, lb } = pair(), r = addCenterline(d, la, lb), l = d.lines[r.id];
  addCon(d, { t: 'V', refs: [lb] });
  dragTo(d, b1, 16, 0);
  near(d.pts[b1].x, 16, 1e-4); near(d.pts[b2].x, 16, 1e-4); near(d.pts[l.a].x, 8, 1e-4, 'el eje sigue'); near(d.pts[l.b].x, 8, 1e-4);
});

t('arrastrar un extremo del eje solo cambia su largo: no mueve las aristas', () => {
  const { d, a1, b1, la, lb } = pair(), r = addCenterline(d, la, lb), l = d.lines[r.id];
  const top = d.pts[l.a].y > d.pts[l.b].y ? l.a : l.b;
  dragTo(d, top, 9, 35);
  near(d.pts[top].y, 35, 1e-4, 'alargado'); near(d.pts[top].x, 5, 1e-6, 'sobre el eje'); near(d.pts[a1].x, 0); near(d.pts[b1].x, 10);
});

t('con algo apoyado en el eje, las aristas siguen libres y la relacion se cumple al arrastrar', () => {
  const mid = (d, id) => (d.pts[d.lines[id].a].x + d.pts[d.lines[id].b].x) / 2;
  { // un punto sobre el eje
    const { d, b1, la, lb } = pair(), r = addCenterline(d, la, lb), p = addPoint(d, 5, 10);
    addCon(d, { t: 'V', refs: [la] }); addCon(d, { t: 'V', refs: [lb] }); addCon(d, { t: 'PONL', refs: [p, r.id] });
    dragTo(d, b1, 16, 0);
    near(d.pts[b1].x, 16, 1e-4); near(d.pts[p].x, mid(d, r.id), 1e-6, 'p sobre el eje');
  }
  { // una linea vertical que sale del extremo del eje: la restriccion no nombra al eje
    const { d, b1, la, lb } = pair(), r = addCenterline(d, la, lb), e = d.lines[r.id].a, q = addPoint(d, 5, -30), v = addLine(d, e, q, {});
    addCon(d, { t: 'V', refs: [la] }); addCon(d, { t: 'V', refs: [lb] }); addCon(d, { t: 'V', refs: [v] });
    dragTo(d, b1, 16, 0);
    near(d.pts[b1].x, 16, 1e-4); near(d.pts[e].x, mid(d, r.id), 1e-6); near(d.pts[q].x, d.pts[e].x, 1e-6, 'sigue vertical');
  }
});

t('en pulgadas (mmu 25,4) la linea de centro sobresale 3 mm, no 3 in', () => {
  const d = newDoc(); d.mmu = 25.4;
  const line = (x) => addLine(d, addPoint(d, x, 0), addPoint(d, x, 2));
  const r = addCenterline(d, line(0), line(1)); assert.ok(r.ok);
  const a = d.pts[d.lines[r.id].a], b = d.pts[d.lines[r.id].b];
  assert.ok(Math.abs(Math.abs(b.y - a.y) - (2 + 6 / 25.4)) < 1e-9, String(Math.abs(b.y - a.y)));
});

console.log(`\n${passed} pruebas pasaron`);
