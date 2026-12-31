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
n.pide('m', rec(13)); n.cierra(); assert.ok(ws[1].muerto);
console.log('ok  cola del núcleo 3D');
