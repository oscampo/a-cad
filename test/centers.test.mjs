// Marcas de centro de circulos y arcos (src/centers.js): propiedad del elemento, sin geometria nueva.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addCircle, addArc, addLine, addLayer, clone } from '../src/model.js';
import { centerMarks, addCenterMarks, unlinkMark, markAngle, radialRef, cmArms, CM_EXT, cmDirs, syncMarkAxes, updateMarkAxes, isMarkAxis, markAxisPoints } from '../src/centers.js';
import { cleanup, addCon } from '../src/model.js';
import { initSolver, solve, beginSession, endSession } from '../src/solver.js';
import { exportSVG, exportDXF } from '../src/export.js';
import { clipOf, pasteClip } from '../src/edit.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = () => {
  const d = newDoc();
  const c = addPoint(d, 10, 5), o = addPoint(d, 40, 5), a = addPoint(d, 45, 5), b = addPoint(d, 40, 10);
  const ci = addCircle(d, c, 4, {}), ar = addArc(d, o, a, b, 5, {});
  return { d, ci, ar };
};

t('sin cm no hay marcas; con cm: el centro y cada brazo sobresale CM_EXT del contorno', () => {
  const { d, ci, ar } = mk();
  assert.deepEqual(centerMarks(d), []);
  d.circles[ci].cm = true; d.arcs[ar].cm = true;
  const m = centerMarks(d);
  assert.equal(m.length, 2);
  assert.deepEqual([m[0].cx, m[0].cy, m[0].len], [10, 5, 4 + CM_EXT]);
  assert.deepEqual([m[1].cx, m[1].cy, m[1].len], [40, 5, 5 + CM_EXT]);
  assert.equal(cmDirs(m[0]).length, 4);
  assert.deepEqual(cmDirs(m[0]).map((v) => v.map((x) => Math.round(x) + 0)), [[1, 0], [0, 1], [-1, 0], [0, -1]], 'sin orientacion: los ejes del dibujo');
});

t('sigue al circulo: si cambia el radio o el centro, la marca se recalcula sola', () => {
  const { d, ci } = mk();
  d.circles[ci].cm = true;
  d.circles[ci].r = 7; d.pts[d.circles[ci].c].x = 20;
  const [m] = centerMarks(d);
  assert.deepEqual([m.cx, m.len], [20, 7 + CM_EXT]);
});

t('una capa apagada oculta la marca con su circulo', () => {
  const { d, ci } = mk();
  d.circles[ci].cm = true;
  const y = addLayer(d, 'Capa'); d.circles[ci].layer = y;
  assert.equal(centerMarks(d).length, 1);
  d.layers[y].on = false;
  assert.equal(centerMarks(d).length, 0);
});

t('addCenterMarks: la pone donde falte, nunca la quita; sin circulos devuelve null', () => {
  const { d, ci, ar } = mk();
  d.circles[ci].cm = true;
  assert.deepEqual(addCenterMarks(d, [ci, ar]), { n: 1, linked: false });
  assert.deepEqual(addCenterMarks(d, [ci, ar]), { n: 0, linked: false });
  assert.ok(d.circles[ci].cm && d.arcs[ar].cm);
  assert.equal(addCenterMarks(d, ['p1']), null);
});

t('se guarda y se recupera con el archivo, y viaja con la copia', () => {
  const { d, ci } = mk();
  d.circles[ci].cm = true;
  assert.equal(JSON.parse(JSON.stringify(d)).circles[ci].cm, true);
  assert.equal(clone(d).circles[ci].cm, true);
  const before = Object.keys(d.circles).length;
  const clip = clipOf(d, [{ k: 'ci', id: ci }]);
  pasteClip(d, clip, { x: 100, y: 100 });
  assert.equal(Object.keys(d.circles).length, before + 1);
  assert.equal(Object.values(d.circles).filter((c) => c.cm).length, 2, 'la copia lleva la marca');
});

t('SVG: cuatro brazos de eje fino por marca; el DXF, cuatro lineas desde el centro', () => {
  const { d, ci } = mk();
  const base = (exportSVG(d).match(/<line /g) || []).length, baseDxf = (exportDXF(d).match(/\r\nLINE\r\n/g) || []).length;
  d.circles[ci].cm = true;
  const svg = exportSVG(d);
  assert.equal((svg.match(/<line /g) || []).length, base + 4);
  assert.ok(/<line [^>]*stroke-width="1"[^>]*stroke-dasharray=/.test(svg.split('\n').filter((l) => l.includes('<line ')).pop()), 'fino y con patron de eje');
  assert.equal((exportDXF(d).match(/\r\nLINE\r\n/g) || []).length, baseDxf + 4);
});

t('orientacion: angulo fijo cma (grados) o alineada con una linea (cml), que prevalece y la sigue al girar', () => {
  const { d, ci } = mk();
  const p = addPoint(d, 0, 0), q = addPoint(d, 10, 10), ln = addLine(d, p, q, {});
  d.circles[ci].cm = true; d.circles[ci].cma = 30;
  assert.ok(Math.abs(markAngle(d, d.circles[ci]) - Math.PI / 6) < 1e-12);
  assert.ok(Math.abs(cmDirs(centerMarks(d)[0])[0][1] - 0.5) < 1e-12, 'el primer brazo a 30 grados');
  assert.deepEqual(addCenterMarks(d, [ci], ln), { n: 1, linked: true });
  assert.ok(!('cma' in d.circles[ci]) && d.circles[ci].cml === ln);
  assert.ok(Math.abs(markAngle(d, d.circles[ci]) - Math.PI / 4) < 1e-12, 'alineada con la diagonal');
  d.pts[q].x = 0; d.pts[q].y = 10; // la linea gira: la marca la sigue
  assert.ok(Math.abs(markAngle(d, d.circles[ci]) - Math.PI / 2) < 1e-12);
  unlinkMark(d, d.circles[ci]);
  assert.ok(!('cml' in d.circles[ci]) && Math.abs(d.circles[ci].cma - 90) < 1e-9, 'soltar la deja con el angulo de ahora');
  d.circles[ci].cml = ln; delete d.lines[ln];
  assert.ok(Math.abs(markAngle(d, d.circles[ci]) - Math.PI / 2) < 1e-12, 'linea borrada: se ignora y queda el angulo');
});

t('copia: si la linea tambien se copia, la copia se alinea con la suya; si solo se copia el circulo, sigue con la original', () => {
  const { d, ci } = mk();
  const p = addPoint(d, 0, 0), q = addPoint(d, 10, 10), ln = addLine(d, p, q, {});
  d.circles[ci].cm = true; d.circles[ci].cml = ln;
  const nl = () => Object.keys(d.lines).length;
  pasteClip(d, clipOf(d, [{ k: 'ci', id: ci }]), { x: 100, y: 100 });
  const solo = Object.entries(d.circles).find(([id, c]) => id !== ci)[1];
  assert.equal(solo.cml, ln, 'solo el circulo: sigue con la linea original');
  const before = nl();
  pasteClip(d, clipOf(d, [{ k: 'ci', id: ci }, { k: 'ln', id: ln }]), { x: 200, y: 200 });
  assert.equal(nl(), before + 1);
  const newLn = Object.keys(d.lines).find((id) => id !== ln);
  const withLine = Object.values(d.circles).filter((c) => c.cml === newLn);
  assert.equal(withLine.length, 1, 'la copia con su linea apunta a la linea nueva');
});

const axesOf = (d, id) => Object.entries(d.lines).filter(([, l]) => isMarkAxis(l) && l.mc[0] === id).sort((a, b) => a[1].mc[1] - b[1].mc[1]);
const near = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) < e, `${m} ${a} vs ${b}`);

t('ejes de la marca: dos rectas por marca, sin duplicarse; al quitar la marca se van con sus restricciones', () => {
  const { d, ci } = mk();
  assert.equal(syncMarkAxes(d), 0, 'sin marca no hay ejes');
  d.circles[ci].cm = true;
  assert.equal(syncMarkAxes(d), 2); assert.equal(syncMarkAxes(d), 0, 'no se duplican');
  const [[i0, l0], [i1]] = axesOf(d, ci);
  assert.deepEqual([l0.mc, d.lines[i1].mc], [[ci, 0], [ci, 1]]);
  updateMarkAxes(d);
  const a = d.pts[l0.a], b = d.pts[l0.b];
  near(a.x, 10 - (4 + CM_EXT)); near(b.x, 10 + (4 + CM_EXT)); near(a.y, 5); near(b.y, 5);
  assert.equal(markAxisPoints(d).size, 4);
  const p = addPoint(d, 20, 30), k = addCon(d, { t: 'PONL', refs: [p, i0] });
  delete d.circles[ci].cm; cleanup(d);
  assert.equal(axesOf(d, ci).length, 0, 'los ejes se van con la marca'); assert.ok(!d.cons[k], 'y las restricciones que los usaban');
});

t('relaciones con el eje de la marca: un punto sobre el eje se cumple de verdad (circulo fijo y marca recta)', () => {
  const { d, ci } = mk();
  d.circles[ci].cm = true; d.pts[d.circles[ci].c].fixed = true; syncMarkAxes(d); updateMarkAxes(d);
  const [[i0], [i1]] = axesOf(d, ci), p = addPoint(d, 30, 17), q = addPoint(d, 31, 18);
  addCon(d, { t: 'PONL', refs: [p, i0] }); addCon(d, { t: 'PONL', refs: [q, i1] });
  assert.ok(solve(d, []).ok);
  near(d.pts[p].y, 5, 1e-6, 'sobre el eje horizontal'); near(d.pts[q].x, 10, 1e-6, 'sobre el eje vertical');
  assert.equal(d.pts[d.circles[ci].c].x, 10, 'el centro no se movio');
});

t('la marca ligada a una linea inclinada: sus ejes siguen a la linea y un punto sobre el eje se cumple', () => {
  const { d, ci } = mk();
  const a = addPoint(d, 0, 0), b = addPoint(d, 20, 10); d.pts[a].fixed = true; d.pts[b].fixed = true;
  const ref = addLine(d, a, b, {});
  addCenterMarks(d, [ci], ref); d.pts[d.circles[ci].c].fixed = true; syncMarkAxes(d); updateMarkAxes(d);
  const [[i0, l0], [i1, l1]] = axesOf(d, ci), ang = Math.atan2(10, 20);
  near(Math.atan2(d.pts[l0.b].y - d.pts[l0.a].y, d.pts[l0.b].x - d.pts[l0.a].x), ang, 1e-9, 'eje 0 paralelo a la linea');
  near(Math.atan2(d.pts[l1.b].y - d.pts[l1.a].y, d.pts[l1.b].x - d.pts[l1.a].x), ang + Math.PI / 2, 1e-9, 'eje 1 perpendicular');
  const p = addPoint(d, 30, 5); addCon(d, { t: 'PONL', refs: [p, i0] });
  assert.ok(solve(d, []).ok);
  const c = d.pts[d.circles[ci].c];
  near((d.pts[p].x - c.x) * Math.sin(ang) - (d.pts[p].y - c.y) * Math.cos(ang), 0, 1e-6, 'p sobre el eje inclinado');
  assert.ok(i1);
});

t('los ejes no se dibujan ni se exportan (la marca ya lo hace); copiar el circulo crea los de la copia sin duplicar', () => {
  const { d, ci } = mk();
  d.circles[ci].cm = true; syncMarkAxes(d); updateMarkAxes(d);
  assert.equal((exportSVG(d, 1).match(/<line/g) || []).length, 4, 'solo los cuatro brazos de la marca');
  assert.equal((exportDXF(d, 1).match(/^LINE$/gm) || []).length, 4);
  pasteClip(d, clipOf(d, [{ k: 'ci', id: ci }]), { x: 100, y: 100 });
  syncMarkAxes(d);
  const copy = Object.keys(d.circles).find((id) => id !== ci && d.circles[id].cm);
  assert.equal(axesOf(d, copy).length, 2, 'la copia tiene sus dos ejes'); assert.equal(axesOf(d, ci).length, 2, 'el original conserva los suyos');
  // si el eje va solo en lo copiado, no se copia como linea suelta
  const n0 = Object.keys(d.lines).length;
  pasteClip(d, clipOf(d, [{ k: 'ln', id: axesOf(d, ci)[0][0] }]), { x: 50, y: 50 });
  assert.equal(Object.keys(d.lines).length, n0, 'un eje solo no se copia');
});

t('la marca no bloquea: el centro se arrastra (en sesion con alcance, como en la app), sola o alineada con una linea', () => {
  for (const linked of [false, true]) {
    const { d, ci, ar } = mk();
    const ref = linked ? addLine(d, addPoint(d, 0, 0), addPoint(d, 20, 10), {}) : null;
    addCenterMarks(d, [ci, ar], ref); syncMarkAxes(d); updateMarkAxes(d);
    for (const o of [d.circles[ci], d.arcs[ar]]) {
      beginSession(d, true);
      const r = solve(d, [{ id: o.c, x: 60, y: 30 }]);
      endSession();
      assert.ok(r.ok);
      near(d.pts[o.c].x, 60, 1e-4, 'x'); near(d.pts[o.c].y, 30, 1e-4, 'y');
    }
  }
});

t('con un punto relacionado al eje, el centro sigue libre y la relacion se cumple al arrastrar', () => {
  const { d, ci } = mk();
  d.circles[ci].cm = true; syncMarkAxes(d); updateMarkAxes(d);
  const [[i0]] = axesOf(d, ci), p = addPoint(d, 30, 5), c = d.circles[ci].c;
  addCon(d, { t: 'PONL', refs: [p, i0] });
  beginSession(d, true);
  const r = solve(d, [{ id: c, x: 60, y: 30 }]);
  endSession();
  assert.ok(r.ok);
  near(d.pts[c].x, 60, 1e-4, 'x'); near(d.pts[c].y, 30, 1e-4, 'y'); near(d.pts[p].y, d.pts[c].y, 1e-6, 'p sigue sobre el eje');
});

t('en pulgadas (mmu 25,4) la marca sobresale 3 mm, no 3 in', () => {
  const d = newDoc(); d.mmu = 25.4; const c = addPoint(d, 0, 0), ci = addCircle(d, c, 0.5); d.circles[ci].cm = true;
  const [m] = centerMarks(d); assert.ok(Math.abs(m.len - (0.5 + 3 / 25.4)) < 1e-12, String(m.len));
});

console.log(`${passed} pruebas`);

// borrar a mano un eje (o una punta suya) quita la marca: no reaparece
{
  const M = await import('../src/model.js');
  const C = await import('../src/centers.js');
  for (const by of ['ln', 'pt']) {
    const d = M.newDoc();
    const c = M.addCircle(d, M.addPoint(d, 0, 0), 5);
    d.circles[c].cm = true;
    C.syncMarkAxes(d);
    const [id, l] = Object.entries(d.lines)[0];
    M.deleteItems(d, [{ k: by, id: by === 'ln' ? id : l.a }], { orphans: true });
    C.syncMarkAxes(d);
    assert.equal(Object.keys(d.lines).length, 0);
    assert.equal(d.circles[c].cm, undefined);
    assert.ok(d.circles[c]);
  }
  t('con un arco: radial a él, lo sigue al mover, y se suelta con el ángulo que tiene', () => {
  const d = newDoc(), q = addPoint(d, 0, 0, true), at = (g, r = 21) => addPoint(d, r * Math.cos((g * Math.PI) / 180), r * Math.sin((g * Math.PI) / 180));
  const ar = addArc(d, q, at(30), at(150), 21, {}), c1 = addCircle(d, at(45), 2.4, {}), c2 = addCircle(d, at(135), 2.4, {}), far = addCircle(d, addPoint(d, 50, 80), 3, {}), con = addCircle(d, q, 5, {});
  assert.equal(radialRef(d, [c1, c2, ar]), ar); assert.equal(radialRef(d, [ar, c1]), ar, 'en cualquier orden'); assert.equal(radialRef(d, [far, ar]), ar);
  assert.equal(radialRef(d, [c1, c2]), null); assert.equal(radialRef(d, [ar]), null); assert.equal(radialRef(d, [con, ar]), null, 'concéntrico: no hay dirección radial');
  const o = addPoint(d, 40, 0), a2 = addArc(d, o, addPoint(d, 45, 0), addPoint(d, 40, 5), 5, {});
  assert.equal(radialRef(d, [ar, a2]), a2, 'dos arcos: el último'); assert.equal(radialRef(d, [a2, ar]), ar); assert.equal(radialRef(d, [ar, c1, a2]), null); assert.equal(radialRef(d, [a2, c1, ar]), null);
  const g = (id) => (markAngle(d, d.circles[id]) * 180) / Math.PI, nr = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-4, `${m || ''} ${a} vs ${b}`);
  assert.deepEqual(addCenterMarks(d, [c1, c2], ar), { n: 2, linked: true }); nr(g(c1), 45); nr(g(c2), 135); assert.ok(!d.arcs[ar].cm);
  syncMarkAxes(d); updateMarkAxes(d);
  // el eje entra al solver: una recta paralela al brazo radial, y otra al tangente, giran con la marca
  const ax = (i) => Object.keys(d.lines).find((l) => d.lines[l].mc?.[0] === c1 && d.lines[l].mc[1] === i);
  const l0 = addLine(d, addPoint(d, 60, 0, true), addPoint(d, 70, 9)), l1 = addLine(d, addPoint(d, 60, 30, true), addPoint(d, 50, 41));
  addCon(d, { t: 'PAR', refs: [ax(0), l0] }); addCon(d, { t: 'PAR', refs: [ax(1), l1] });
  const T = 70 * Math.PI / 180, dir = (l) => ((Math.atan2(d.pts[d.lines[l].b].y - d.pts[d.lines[l].a].y, d.pts[d.lines[l].b].x - d.pts[d.lines[l].a].x) * 180) / Math.PI + 360) % 180;
  assert.ok(solve(d, [{ id: d.circles[c1].c, x: 21 * Math.cos(T), y: 21 * Math.sin(T) }]).ok); solve(d, []); updateMarkAxes(d);
  assert.ok(g(c1) > 60, 'se movió'); nr(dir(l0), g(c1), 'radial'); nr(dir(l1), (g(c1) + 90) % 180, 'tangente');
  const e = clone(d), was = g(c1); unlinkMark(d, d.circles[c1]); nr(g(c1), was, 'soltar'); assert.equal(d.circles[c1].cml, undefined);
  delete e.arcs[ar]; assert.equal(markAngle(e, e.circles[c2]), 0, 'sin el arco, vuelve a los ejes del dibujo');
});
t('radial a un arco: los brazos tangentes son arcos concéntricos, en pantalla, SVG y DXF; con una línea o un círculo grande, rectos', () => {
  const d = newDoc(), q = addPoint(d, 3, 4), at = (g) => addPoint(d, 3 + 21 * Math.cos((g * Math.PI) / 180), 4 + 21 * Math.sin((g * Math.PI) / 180));
  const ar = addArc(d, q, at(-60), at(150), 21, {}), ci = addCircle(d, at(0), 2.4, {});
  const n = (x, re) => (x.match(re) || []).length, base = [n(exportSVG(d), /<path /g), n(exportSVG(d), /<line /g), n(exportDXF(d), /\r\nARC\r\n/g), n(exportDXF(d), /\r\nLINE\r\n/g)];
  addCenterMarks(d, [ci], ar);
  const [m] = centerMarks(d), w = cmArms(m), P = d.pts[d.circles[ci].c];
  assert.deepEqual(w.map((x) => !!x.q), [false, true, false, true]); assert.ok(w[1].sweep > 0 && w[3].sweep < 0);
  for (const x of w) assert.ok(Math.abs(Math.hypot(x.x2 - P.x, x.y2 - P.y) - m.len) < 1e-9, 'todos sobresalen lo mismo');
  for (const x of [w[1], w[3]]) assert.ok(Math.abs(Math.hypot(x.x2 - 3, x.y2 - 4) - 21) < 1e-9, 'el extremo cae en el arco de referencia');
  const svg = exportSVG(d), dxf = exportDXF(d);
  assert.deepEqual([n(svg, /<path /g), n(svg, /<line /g), n(dxf, /\r\nARC\r\n/g), n(dxf, /\r\nLINE\r\n/g)], [base[0] + 2, base[1] + 2, base[2] + 2, base[3] + 2]);
  // DXF: el arco va de 50 a 51 en sentido antihorario; aquí el brazo horario cruza el 0 y no debe salir el complemento
  const arcs = dxf.split('\r\nARC\r\n').slice(1).map((x) => [50, 51].map((c) => Number(new RegExp(`\\r\\n\\s*${c}\\r\\n([^\\r]+)`).exec(x)[1]))).slice(-2);
  for (const [a, b] of arcs) assert.ok((((b - a) % 360) + 360) % 360 < 60, `${a} ${b}`);
  d.circles[ci].r = 19; assert.ok(cmArms(centerMarks(d)[0]).every((x) => !x.q), 'círculo grande: recto'); d.circles[ci].r = 2.4;
  const ln = addLine(d, addPoint(d, 0, 0), addPoint(d, 5, 5)); addCenterMarks(d, [ci], ln); assert.ok(cmArms(centerMarks(d)[0]).every((x) => !x.q), 'con una línea: recto');
});
console.log('ok  marca de centro: borrar un eje quita la marca');
}
