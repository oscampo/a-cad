// Curvas de nivel: marching squares sobre una rejilla, union en polilineas, niveles automaticos y el punto de la etiqueta.
import assert from 'node:assert/strict';
import { autoLevels, contourSegments, cellSegments, needsRefine, stitch, contourLines, labelSpot } from '../src/contour.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const grid = (f, lo, hi, n) => { const v = Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1)); return { xs: v, ys: v, Z: v.map((y) => v.map((x) => f(x, y))) }; };

t('niveles automaticos: marcas agradables dentro del rango, sin los extremos', () => {
  assert.deepEqual(autoLevels(0, 10, 5), [2, 4, 6, 8]);
  assert.deepEqual(autoLevels(-1, 1, 4), [-0.5, 0, 0.5]);
  assert.deepEqual(autoLevels(3, 3), []); assert.deepEqual(autoLevels(NaN, 1), []);
});

t('un circulo x^2+y^2=1: una sola polilinea cerrada cuyos puntos estan en el circulo', () => {
  const { xs, ys, Z } = grid((x, y) => x * x + y * y, -2, 2, 41);
  const [c] = contourLines(xs, ys, Z, [1]);
  assert.equal(c.lines.length, 1);
  const ln = c.lines[0];
  assert.deepEqual(ln[0], ln[ln.length - 1]); // cerrada
  for (const [x, y] of ln) assert.ok(Math.abs(Math.hypot(x, y) - 1) < 0.01, `${x},${y}`); // la interpolacion lineal cae muy cerca del circulo
  assert.ok(ln.length > 30);
});

t('una recta x+y=0.5: un segmento unido, sin cerrar, de borde a borde', () => {
  const { xs, ys, Z } = grid((x, y) => x + y, -1, 1, 11);
  const [c] = contourLines(xs, ys, Z, [0.5]);
  assert.equal(c.lines.length, 1);
  const ln = c.lines[0];
  assert.notDeepEqual(ln[0], ln[ln.length - 1]);
  for (const [x, y] of ln) near(x + y, 0.5);
  const xsOf = ln.map((p) => p[0]); near(Math.min(...xsOf), -0.5); near(Math.max(...xsOf), 1);
});

t('varios niveles: uno por nivel, y un nivel fuera del rango no dibuja nada', () => {
  const { xs, ys, Z } = grid((x, y) => x, 0, 1, 6);
  const r = contourLines(xs, ys, Z, [0.25, 0.5, 5]);
  assert.deepEqual(r.map((q) => q.lines.length), [1, 1, 0]);
});

t('un hueco (NaN) quita solo las celdas que toca', () => {
  const { xs, ys, Z } = grid((x, y) => x, 0, 1, 6);
  Z[2][2] = NaN;
  const full = contourSegments(xs, ys, grid((x, y) => x, 0, 1, 6).Z, 0.5).length, cut = contourSegments(xs, ys, Z, 0.5).length;
  assert.equal(full, 5); assert.ok(cut < full && cut >= 3, String(cut));
});

t('punto de silla (esquinas opuestas arriba): el centro decide como se unen y siempre da dos segmentos', () => {
  const xs = [0, 1], ys = [0, 1];
  const hi = [[1, 0], [0, 1]]; // z00 y z11 arriba del nivel 0.5; el centro vale 0.5 (empate: no pasa del nivel)
  assert.equal(contourSegments(xs, ys, hi, 0.5).length, 2);
  assert.equal(contourSegments(xs, ys, [[2, 0], [0, 2]], 0.5).length, 2);
  assert.equal(contourSegments(xs, ys, [[0.6, 0.4], [0.4, 0.6]], 0.5).length, 2);
});

t('stitch une segmentos por sus lados compartidos en una polilinea, en cualquier orden de entrada', () => {
  const a = [0, 0, 'k1'], b = [1, 0, 'k2'], c = [1, 1, 'k3'], d = [2, 1, 'k4'];
  const lines = stitch([{ a: c, b: d }, { a, b }, { a: b, b: c }]);
  assert.equal(lines.length, 1);
  const xs = lines[0].map((p) => p[0]);
  assert.ok(JSON.stringify(xs) === '[0,1,1,2]' || JSON.stringify(xs) === '[2,1,1,0]', JSON.stringify(xs));
});

t('el punto de la etiqueta: la mitad de la polilinea mas larga', () => {
  const s = labelSpot([[[0, 0], [1, 0]], [[0, 5], [10, 5]]]);
  assert.deepEqual(s, [5, 5]);
  assert.equal(labelSpot([]), null);
  const e = labelSpot([[[0, 0], [10, 0]]], 1, 1); assert.deepEqual(e, [5, 0]);
});

t('que celdas se afinan: las que cruza un nivel y las del borde de donde existe la funcion; no las de zona lisa ni las vacias', () => {
  assert.equal(needsRefine([0, 1, 2, 3], [1.5]), true);
  assert.equal(needsRefine([0, 1, 2, 3], [5]), false); assert.equal(needsRefine([0, 1, 2, 3], []), false);
  assert.equal(needsRefine([0, 1, NaN, 3], [5]), true); // mezcla de esquinas validas e invalidas
  assert.equal(needsRefine([NaN, NaN, NaN, NaN], [0]), false);
  assert.equal(needsRefine([1, 1, 1, 1], [1]), false); // plana sobre el nivel: ninguna esquina lo pasa
});

t('cellSegments en todas las celdas da lo mismo que contourSegments (mismas claves, asi las polilineas se unen igual)', () => {
  const { xs, ys, Z } = grid((x, y) => x * x + y * y, -2, 2, 21);
  const cells = []; for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) cells.push([i, j]);
  const full = contourSegments(xs, ys, Z, 1), part = cellSegments(cells, 1, (i, j) => Z[j][i], (i) => xs[i], (j) => ys[j], 1);
  assert.equal(part.length, full.length);
  assert.deepEqual(stitch(part).map((l) => l.length), stitch(full).map((l) => l.length));
  // con celdas de lado 2 (una rejilla fina con la mitad de los puntos evaluados) tambien se unen en una sola curva cerrada
  const big = []; for (let j = 0; j < 20; j += 2) for (let i = 0; i < 20; i += 2) big.push([i, j]);
  const coarse = stitch(cellSegments(big, 2, (i, j) => Z[j][i], (i) => xs[i], (j) => ys[j], 1));
  assert.equal(coarse.length, 1); assert.deepEqual(coarse[0][0], coarse[0].at(-1));
});

function near(a, b, e = 1e-9) { assert.ok(Math.abs(a - b) < e, a + ' ~ ' + b); }

console.log(`\n${passed} pruebas de curvas de nivel pasaron`);
