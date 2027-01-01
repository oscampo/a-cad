// La cola del núcleo 3D: solo cuenta lo último que se pidió, y lo vencido llega marcado.
import assert from 'node:assert/strict';
import { nucleo3d } from '../src/nucleo3d.js';

const ws = [], llegados = [];
const n = nucleo3d({ crear: () => { const w = { recibe: [], postMessage(m) { this.recibe.push(m); }, terminate() { this.muerto = true; } }; ws.push(w); return w; }, llega: (m, r) => llegados.push([m, r]) });
const rec = (a) => ({ pasos: [{ id: 's1', a }] });
const responde = (w, extra = {}) => { const m = w.recibe.at(-1); w.onmessage({ data: { id: m.id, res: m.receta.pasos[0].a, ...extra } }); };

for (let a = 1; a <= 50; a++) n.pide('m', rec(a));
assert.equal(ws[0].recibe.length, 1); assert.ok(n.espera('m'));
responde(ws[0]); // la primera ya venció
assert.equal(llegados[0][1].vigente, false);
assert.equal(ws[0].recibe.length, 2); assert.equal(ws[0].recibe[1].receta.pasos[0].a, 50); // y sigue la última, no la 2
responde(ws[0]);
assert.deepEqual([llegados[1][1].res, llegados[1][1].vigente, n.espera('m')], [50, true, false]);
assert.equal(ws.length, 1); assert.equal(n.cuenta.saltadas, 48);
n.pide('m', rec(50)); assert.ok(!n.espera('m')); // nada cambió: no se repite

// volver a la medida que se está calculando no la calcula dos veces
n.pide('m', rec(7)); n.pide('m', rec(8)); n.pide('m', rec(7)); assert.equal(ws[0].recibe.length, 3);
responde(ws[0]); assert.deepEqual([llegados.at(-1)[1].res, llegados.at(-1)[1].vigente, n.espera('m')], [7, true, false]);

// dos modelos se turnan
n.pide('a', rec(1)); n.pide('b', rec(2)); n.pide('a', rec(3)); responde(ws[0]); assert.equal(ws[0].recibe.at(-1).receta.pasos[0].a, 2); responde(ws[0]); assert.equal(ws[0].recibe.at(-1).receta.pasos[0].a, 3); responde(ws[0]);
assert.ok(llegados.slice(-2).every(([, r]) => r.vigente));

// un modelo borrado no recibe nada
let c = llegados.length; n.pide('a', rec(9)); n.olvida('a'); responde(ws[0]); assert.equal(llegados.length, c);

// un error de la pieza conserva el worker; si el núcleo se cae, la siguiente pieza empieza con uno nuevo y el viejo ya no cuenta
n.pide('m', rec(10)); responde(ws[0], { error: 'La altura…', paso: 's1' }); assert.equal(llegados.at(-1)[1].paso, 's1'); assert.ok(!ws[0].muerto);
n.pide('m', rec(11)); n.pide('m', rec(12)); ws[0].onerror({ message: 'memoria' }); assert.ok(ws[0].muerto); assert.equal(ws.length, 2);
c = llegados.length; ws[0].onmessage({ data: { id: ws[1].recibe[0].id, res: 0 } }); assert.equal(llegados.length, c);
responde(ws[1]); assert.deepEqual([llegados.at(-1)[1].res, llegados.at(-1)[1].vigente], [12, true]);

// la misma pieza después de una caída se puede pedir otra vez, pero no sin fin; un error de la pieza no se repite
let w = () => ws.at(-1), k = ws.length;
n.pide('g', rec(1)); responde(w(), { error: 'sin red', grave: true }); assert.equal(llegados.at(-1)[1].grave, true);
n.pide('g', rec(1)); assert.equal(ws.length, k + 1); assert.ok(n.espera('g')); n.pide('g', rec(1)); assert.equal(w().recibe.length, 1);
responde(w(), { error: 'sin red', grave: true }); n.pide('g', rec(1)); responde(w(), { error: 'sin red', grave: true });
k = ws.length; n.pide('g', rec(1)); assert.equal(ws.length, k); // van tres: espera
n.reintenta('g', rec(1)); assert.equal(ws.length, k + 1); responde(w()); assert.equal(llegados.at(-1)[1].res, 1);
c = w().recibe.length; n.pide('g', rec(1)); assert.equal(w().recibe.length, c);
n.pide('g', rec(2)); responde(w(), { error: 'La altura…', paso: 's1' }); c = w().recibe.length; n.pide('g', rec(2)); assert.equal(w().recibe.length, c);
n.pide('g', rec(3)); responde(w(), { error: 'x', grave: true }); n.pide('g', rec(4)); responde(w()); assert.equal(llegados.at(-1)[1].res, 4); // otra medida siempre se intenta

n.pide('m', rec(13)); n.cierra(); assert.ok(w().muerto);
// después de una pieza pesada el núcleo se cierra si nadie lo usa; con una liviana sigue abierto, y una nueva solicitud detiene la cuenta
{
  const vs = [], hechos = [], q = nucleo3d({ ocio: 30, crear: () => { const v = { recibe: [], postMessage(m) { this.recibe.push(m); }, terminate() { this.muerto = true; } }; vs.push(v); return v; }, llega: (m, x) => hechos.push(x) });
  const da = (mem) => { const v = vs.at(-1); v.onmessage({ data: { id: v.recibe.at(-1).id, res: { mem: mem * 2 ** 20 } } }); }, pausa = (t) => new Promise((si) => { setTimeout(si, t); });
  q.pide('m', rec(1)); da(100); await pausa(60); assert.ok(!vs[0].muerto);
  q.pide('m', rec(2)); da(207); q.pide('m', rec(3)); await pausa(60); assert.ok(!vs[0].muerto); assert.equal(q.libera(), false); // está calculando
  da(207); await pausa(60); assert.ok(vs[0].muerto);
  q.pide('m', rec(3)); assert.equal(vs.length, 1); // lo entregado sigue vigente: no se vuelve a abrir
  q.pide('m', rec(4)); assert.equal(vs.length, 2); da(100); assert.ok(hechos.at(-1).vigente); assert.equal(q.libera(), true); assert.ok(vs[1].muerto);
  q.pide('m', rec(5)); da(100); vs[2].onerror({ message: 'x' }); assert.ok(vs[2].muerto); // se cae estando quieto: nadie recibe un error
  assert.equal(hechos.length, 5);
}
// sigue pesado aunque lo siguiente falle o sea liviano, y una pieza que falla también puede ser la que lo llenó
{
  const vs = [], q = nucleo3d({ ocio: 20, crear: () => { const v = { recibe: [], postMessage(m) { this.recibe.push(m); }, terminate() { this.muerto = true; } }; vs.push(v); return v; }, llega() {} });
  const da = (x) => { const v = vs.at(-1); v.onmessage({ data: { id: v.recibe.at(-1).id, ...x } }); }, MB = 2 ** 20, pausa = () => new Promise((si) => { setTimeout(si, 50); });
  q.pide('m', rec(1)); da({ res: { mem: 207 * MB } }); q.pide('m', rec(0)); da({ error: 'altura cero', paso: 's1' }); await pausa(); assert.ok(vs[0].muerto);
  q.pide('m', rec(2)); da({ error: 'vacía', paso: 's1', mem: 207 * MB }); await pausa(); assert.ok(vs[1].muerto);
  q.pide('m', rec(3)); da({ error: 'vacía', paso: 's1', mem: 100 * MB }); await pausa(); assert.ok(!vs[2].muerto); // el nuevo empieza liviano
}
// si no se puede crear el worker o enviarle la pieza, llega el error y la cola sigue
{
  let mal = true, w; const L = [], q = nucleo3d({ crear() { if (mal) throw Error('SecurityError'); return w = { recibe: [], postMessage(m) { if (m.receta.malo) throw Error('DataCloneError'); this.recibe.push(m); }, terminate() { this.muerto = true; } }; }, llega: (m, x) => L.push([m, x]) });
  q.pide('a', rec(1)); q.pide('b', rec(1)); assert.equal(L.length, 0); await new Promise((si) => { setTimeout(si); });
  assert.deepEqual(L.map(([m, x]) => [m, x.error, x.grave, x.vigente]), [['a', 'SecurityError', true, true], ['b', 'SecurityError', true, true]]);
  assert.ok(!q.espera('a') && !q.espera('b')); assert.equal(q.cuenta.cargas, 0);
  mal = false; q.reintenta('a', rec(1)); assert.equal(w.recibe.length, 1); responde(w); assert.ok(L.at(-1)[1].vigente && !L.at(-1)[1].error);
  q.pide('a', { ...rec(2), malo: true }); await 0; assert.equal(L.at(-1)[1].error, 'DataCloneError'); assert.equal(L.at(-1)[1].grave, false); assert.ok(!w.muerto);
  q.pide('a', rec(3)); assert.equal(w.recibe.length, 2); responde(w);
  mal = true; q.cierra(); q.pide('a', rec(4)); q.cierra(); const k = L.length; await 0; assert.equal(L.length, k); // cerrada antes del aviso: no llega nada
}
console.log('ok  cola del núcleo 3D');
