// La lectura de los textos se guarda por clave (tvars.js): una simulacion o una grafica con actuadores mueve el mecanismo en cada paso, y si ningun
// texto lee lo que se mueve, las variables de los textos (un odesolve, por ejemplo) no se recalculan. Aqui: que la clave solo ignore lo que ningun
// texto nombra, y que lo que un texto sí lee siga el movimiento.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addText } from '../src/model.js';
import { addLinear } from '../src/actuators.js';
import { slimDims } from '../src/tvars.js';
import { computeGraph } from '../src/graphs.js';
import { initSolver, solve } from '../src/solver.js';

let passed = 0;
const t = async (name, fn) => { await fn(); passed++; console.log('ok  ' + name); };
const ev = (...exprs) => exprs.map((expr, i) => ({ kind: 'def', tid: 't' + i, idx: 0, name: 'v' + i, expr, params: null }));

await t('slimDims: solo cuentan las medidas que un texto nombra', () => {
  const dv = { 'p3.x': 1, 'p4.x': 2, 'l5.len': 3, D1: 4, D2: 5 };
  assert.deepEqual(Object.keys(slimDims(ev('a*2', 'b+1'), dv)), []);
  assert.deepEqual(Object.keys(slimDims(ev('D1*2'), dv)), ['D1']);
  assert.deepEqual(Object.keys(slimDims(ev('x:5'), dv)), []);
});

await t('slimDims: lo que puede leer el dibujo sin nombrar la variable usa todas', () => {
  const dv = { 'p3.x': 1, D1: 4 };
  for (const e of ['p3', 'l5', 'eval("D1")', 'str2num("D1")', 'typeof(a)', 'solve(a)', 'point(1; 2)']) assert.deepEqual(slimDims(ev(e), dv), dv, e);
  assert.deepEqual(slimDims([{ kind: 'lib', tid: 't1', lib: { alias: 'UF' } }], dv), dv); // una biblioteca insertada
  assert.deepEqual(Object.keys(slimDims(ev('ini*2'), { 'ini.x': 1, D1: 2 })), ['ini.x']); // un elemento llamado «ini», nombrado solo
});

await initSolver();
const mk = (texts) => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 10, 0);
  d.pts[a].fixed = true;
  addLine(d, a, b, {});
  const act = addLinear(d, a, b, { expr: '2*t' });
  texts.forEach((s, i) => addText(d, addPoint(d, 0, -20 - 10 * i, true), '$$' + s.replace('<B>', b) + '$$'));
  d.tEnd = 4;
  return { d, b, act };
};
const graph = (d, series) => computeGraph(d, { x: 0, y: -100, w: 50, h: 30, series, n: 5 }, solve);

await t('un texto que lee una medida del mecanismo la sigue en cada paso de la simulación', () => {
  const { d } = mk(['w:<B>.x*2']);
  const r = graph(d, ['w vs t']);
  assert.equal(r.error, null);
  assert.deepEqual(r.series[0].pts.map(([x, y]) => [x, Math.round(y * 1000) / 1000]), [[0, 20], [1, 24], [2, 28], [3, 32], [4, 36]]);
});

await t('un texto que no lee el mecanismo da lo mismo en cada paso, y el actuador sigue su curso', () => {
  const { d } = mk(['k:3', 'q:k*7']);
  const r = graph(d, ['q vs t', 'ML1 vs t']);
  assert.equal(r.error, null);
  assert.deepEqual(r.series[0].pts.map((p) => p[1]), [21, 21, 21, 21, 21]);
  assert.deepEqual(r.series[1].pts.map(([x, y]) => [x, Math.round(y * 1000) / 1000]), [[0, 0], [1, 2], [2, 4], [3, 6], [4, 8]]);
});

console.log(`\n${passed} pruebas pasaron`);
