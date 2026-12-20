// Marcas de centro de circulos y arcos (src/centers.js): propiedad del elemento, sin geometria nueva.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addCircle, addArc, addLayer, clone } from '../src/model.js';
import { centerMarks, toggleCenterMarks, CM_EXT, CM_DIRS } from '../src/centers.js';
import { exportSVG, exportDXF } from '../src/export.js';
import { clipOf, pasteClip } from '../src/edit.js';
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
  assert.equal(CM_DIRS.length, 4);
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

t('toggleCenterMarks: si falta alguna la pone en todas; si todas la tienen, la quita; sin circulos devuelve null', () => {
  const { d, ci, ar } = mk();
  d.circles[ci].cm = true;
  assert.deepEqual(toggleCenterMarks(d, [ci, ar]), { n: 2, on: true });
  assert.ok(d.circles[ci].cm && d.arcs[ar].cm);
  assert.deepEqual(toggleCenterMarks(d, [ci, ar]), { n: 2, on: false });
  assert.ok(!('cm' in d.circles[ci]) && !('cm' in d.arcs[ar]), 'se quita la propiedad, no queda en false');
  assert.equal(toggleCenterMarks(d, ['p1']), null);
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

console.log(`${passed} pruebas`);
