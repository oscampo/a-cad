// Controlador de simulacion: alcance por actuadores, nombres, seleccion y simend("nombre").
import assert from 'node:assert/strict';
import { initSolver, solve } from '../src/solver.js';
import { newDoc, addPoint, addLine, cleanup } from '../src/model.js';
import { addRotary, simBegin, simStep, simEnd } from '../src/actuators.js';
import { addSim, simError, simActs, actsInSelection, freeSimName, SIM_NAME_RE } from '../src/simctl.js';
import { evalExpr } from '../src/expr.js';
import { setSimEnding } from '../src/datastore.js';

await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const ang = (d, c, e) => (Math.atan2(d.pts[e].y - d.pts[c].y, d.pts[e].x - d.pts[c].x) * 180) / Math.PI;
function hand(d, cx, cy, len) { const c = addPoint(d, cx, cy), e = addPoint(d, cx, cy + len); d.pts[c].fixed = true; return { c, e, l: addLine(d, c, e) }; }
const twoClocks = () => {
  const d = newDoc(), A = hand(d, 0, 0, 40), B = hand(d, 100, 0, 40);
  const mA = addRotary(d, A.l, A.c, { cw: true, mode: 'vel', expr: '6' }), mB = addRotary(d, B.l, B.c, { cw: true, mode: 'vel', expr: '12' });
  return { d, A, B, mA, mB };
};

t('addSim: nombre libre, tiempo final del dibujo y actuadores', () => {
  const { d, mA } = twoClocks(); d.tEnd = 60;
  const id = addSim(d, 5, 6, { acts: [mA] });
  assert.deepEqual([d.sims[id].name, d.sims[id].tEnd, d.sims[id].acts, d.sims[id].x, d.sims[id].y], ['sim1', 60, [mA], 5, 6]);
  assert.equal(freeSimName(d), 'sim2');
  assert.equal(d.sims[addSim(d, 0, 0, { acts: [mA], tEnd: 3 })].tEnd, 3);
});

t('simBegin con ids: solo se mueven esos actuadores, los otros mecanismos quedan quietos', () => {
  const { d, A, B, mA, mB } = twoClocks();
  let sim = simBegin(d, [mA]); assert.ok(simStep(d, sim, 10, solve).ok);
  assert.ok(Math.abs(ang(d, A.c, A.e) - 30) < 1e-6 && Math.abs(ang(d, B.c, B.e) - 90) < 1e-6);
  simEnd(d, sim);
  assert.ok(Math.abs(ang(d, A.c, A.e) - 90) < 1e-6, 'al terminar el dibujo vuelve a como estaba');
  sim = simBegin(d, [mB]); assert.ok(simStep(d, sim, 10, solve).ok);
  assert.ok(Math.abs(ang(d, B.c, B.e) + 30) < 1e-6 && Math.abs(ang(d, A.c, A.e) - 90) < 1e-6);
  simEnd(d, sim);
  sim = simBegin(d); assert.ok(simStep(d, sim, 10, solve).ok); // sin ids: todos, como antes
  assert.ok(Math.abs(ang(d, A.c, A.e) - 30) < 1e-6 && Math.abs(ang(d, B.c, B.e) + 30) < 1e-6);
});

t('actsInSelection: un MR por su linea (o sus dos extremos), un ML por sus dos puntos', () => {
  const { d, A, B, mA, mB } = twoClocks();
  assert.deepEqual(actsInSelection(d, [{ k: 'ln', id: A.l }]), [mA]);
  assert.deepEqual(actsInSelection(d, [{ k: 'pt', id: A.c }, { k: 'pt', id: A.e }]), [mA]);
  assert.deepEqual(actsInSelection(d, [{ k: 'pt', id: A.c }]), []);
  assert.deepEqual(actsInSelection(d, [{ k: 'ln', id: A.l }, { k: 'ln', id: B.l }]).sort(), [mA, mB].sort());
  assert.deepEqual(actsInSelection(d, []), []);
});

t('simError: nombre valido y unico, tiempo positivo, al menos un actuador', () => {
  const { d, mA } = twoClocks(); const id = addSim(d, 0, 0, { acts: [mA], name: 'reloj' });
  assert.equal(simError(d, id, { name: 'reloj', tEnd: 60, acts: [mA] }), null);
  assert.match(simError(d, id, { name: '1x', tEnd: 60, acts: [mA] }), /nombre/);
  assert.match(simError(d, id, { name: 'a b', tEnd: 60, acts: [mA] }), /nombre/);
  const id2 = addSim(d, 0, 0, { acts: [mA], name: 'otro' });
  assert.match(simError(d, id2, { name: 'reloj', tEnd: 60, acts: [mA] }), /Ya hay/);
  assert.match(simError(d, id, { name: 'reloj', tEnd: 0, acts: [mA] }), /tiempo final/);
  assert.match(simError(d, id, { name: 'reloj', tEnd: 5, acts: [] }), /al menos un actuador/);
  assert.ok(SIM_NAME_RE.test('reloj_1'));
});

t('cleanup: un controlador pierde los actuadores borrados y se conserva', () => {
  const { d, mA, mB } = twoClocks(); const id = addSim(d, 0, 0, { acts: [mA, mB] });
  delete d.acts[mB]; cleanup(d);
  assert.deepEqual(simActs(d, d.sims[id]), [mA]); assert.deepEqual(d.sims[id].acts, [mA]);
  delete d.acts[mA]; cleanup(d);
  assert.deepEqual(d.sims[id].acts, []); assert.ok(d.sims[id]);
});

t('simend("nombre"): solo el controlador que termino; simend() cualquiera', () => {
  const E = (s) => evalExpr(s).value;
  assert.deepEqual([E('simend()'), E('simend("a")')], [0, 0]);
  setSimEnding(true, 'a');
  assert.deepEqual([E('simend()'), E('simend("a")'), E('simend("b")')], [1, 1, 0]);
  setSimEnding(false);
  assert.deepEqual([E('simend()'), E('simend("a")')], [0, 0]);
  assert.throws(() => E('simend(1)'), /entre comillas/);
});

console.log(`${passed} pruebas OK`);
