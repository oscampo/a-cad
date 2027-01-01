// Un contorno que se toca a sí mismo en un punto: se separa en lazos, cada uno es un cuerpo del mismo paso y las caras siguen llamándose por su línea.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { lazosDe } from '../src/lazos.js';
import { resuelve } from '../src/solido.js';
const OC = await iniciar(), pi = Math.PI, cerca = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} ≠ ${b}`);
const plano = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0] }, L = (...P) => P.map((p, i) => [`l${i + 1}`, p, P[(i + 1) % P.length]]);
const ext = (id, perfil, de, a) => ({ id, op: 'extruir', de, a, plano, perfil }), ver = (...pasos) => resuelve(OC, { pasos, ver: pasos.at(-1).id, vista: false }), opera = (op, a, b) => ({ id: `${b}+`, op, a, ...(op === 'dividir' ? { b } : { b: [b], junta: true }) });
const pared = ext('a', { relleno: true, lineas: L([-50, 0], [50, 0], [50, 120], [-50, 120]) }, 0, 20), quita = (5000 - 1250 * pi) * 20;
// las dos esquinas de una punta redonda: el arco, de radio r, es tangente al lado de arriba en (0, 120)
const esquinas = (r = 50, y = 120) => ({ relleno: true, puntas: ['p1', 'p2', 'p3', 'p4'], lineas: [['l1', [-50, 70], [-50, y]], ['l2', [-50, y], [50, y]], ['l3', [50, y], [50, 70]], ['a1', [50, 70], [-50, 70], [0, 70 + r]]] });

{ // dos lazos, y cada tramo conserva el nombre de su línea
  const q = lazosDe(esquinas()); assert.equal(q.length, 2); assert.deepEqual(q.map((l) => l.lineas.map(([n]) => n).sort().join()).sort(), ['a1,l1,l2', 'a1,l2,l3']); assert.deepEqual(q.flatMap((l) => l.puntas).filter(Boolean).sort(), ['p1', 'p2', 'p3', 'p4']);
  assert.ok(lazosDe(esquinas(49.99999999999993)), 'al radio le falta el último decimal'); assert.equal(lazosDe(esquinas(45)), null, 'no llega a tocar'); assert.equal(lazosDe(esquinas(55)), null, 'se cruza: lo dice el núcleo');
  assert.equal(lazosDe(pared.perfil), null); assert.equal(lazosDe({ relleno: true, circulo: ['c', [0, 0], 5] }), null); assert.equal(lazosDe({ relleno: false, lineas: [['l1', [0, 0], [10, 0]], ['l2', [10, 0], [10, 10]], ['l3', [10, 10], [5, 0]]] }), null, 'abierto');
}
{ // restar: el volumen exacto, la punta es una sola cara y la de arriba desaparece
  const r = ver(pared, ext('b', esquinas(), 0, 20), opera('restar', 'a', 'b')); cerca(r.vol, 240000 - quita, 'volumen', 1e-5); assert.equal(r.sinOrigen, 0); assert.deepEqual(r.partes.caras['b.a1'].map((x) => +x.toFixed(4)), [+(50 * pi * 20).toFixed(4), 1]); assert.equal(r.partes.caras['a.l3'], undefined); assert.equal(r.nCaras, 6);
  const s = ver(pared, ext('b', esquinas(49.99999999999993), 0, 20), opera('restar', 'a', 'b')); cerca(s.vol, 240000 - quita, 'con el radio del dibujo', 1e-5);
}
{ // como pieza nueva, hacia el otro lado, dividiendo, intersecando y uniendo
  const n = ver(ext('b', esquinas(), 0, -20)); cerca(n.vol, quita, 'pieza nueva', 1e-5); assert.equal(n.partes.caras['b.top'][1], 2); assert.equal(n.sinOrigen, 0);
  const d = ver(pared, ext('b', esquinas(), 0, 20), opera('dividir', 'a', 'b')); cerca(d.partes.regiones['b.R1'][0], quita, 'adentro', 1e-5); assert.equal(d.partes.regiones['b.R1'][1], 2); cerca(d.partes.regiones['b.R2'][0], 240000 - quita, 'afuera', 1e-5);
  const e = ver(pared, ext('b', { ...esquinas(), relleno: false }, 0, 20), opera('dividir', 'a', 'b')); cerca(e.partes.regiones['b.R1'][0], quita, 'solo las líneas', 1e-5);
  cerca(ver(pared, ext('b', esquinas(), 0, 20), opera('cortar', 'a', 'b')).vol, quita, 'lo común', 1e-5); cerca(ver(pared, ext('b', esquinas(), 0, 30), opera('unir', 'a', 'b')).vol, 240000 + quita / 2, 'unir', 1e-5);
}
{ // una esquina que toca un lado y dos esquinas en el mismo punto
  const t = { relleno: true, lineas: L([0, 0], [10, 0], [10, 10], [5, 0], [0, 10]) }, q = lazosDe(t); assert.equal(q.length, 2); cerca(ver(ext('b', t, 0, 2)).vol, 100, 'dos triángulos');
  const m = { relleno: true, lineas: L([0, 0], [5, 5], [10, 0], [10, 10], [5, 5], [0, 10]) }; cerca(ver(ext('b', m, 0, 2)).vol, 100, 'moño');
}
{ // un hueco va con su lazo
  const t = { ...esquinas(), huecos: [{ circulo: ['c', [-46, 116], 2] }] }; cerca(ver(ext('b', t, 0, 20)).vol, quita - 80 * pi, 'con hueco', 1e-5);
}
{ // lo que se cruza de verdad sigue sin pasar
  assert.throws(() => ver(ext('b', esquinas(55), 0, 20)), /cruza/); assert.throws(() => ver(ext('b', { relleno: true, lineas: L([0, 0], [10, 10], [10, 0], [0, 10]) }, 0, 2)), /cruza/);
}
console.log('lazos3d: ok');
