// El núcleo 3D de verdad: volúmenes, áreas y, sobre todo, que una cara con nombre siga siendo la misma al cambiar las medidas.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { resuelve, PLANOS } from '../src/solido.js';
const OC = await iniciar();
const cerca = (a, b, m, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${m}: ${a} y no ${b}`);
const caja = (w, h, x = 0, y = 0) => ({ relleno: true, lineas: [['ab', [x, y], [x + w, y]], ['de', [x + w, y], [x + w, y + h]], ['ar', [x + w, y + h], [x, y + h]], ['iz', [x, y + h], [x, y]]] });
const circ = (r, c = [0, 0], relleno = true) => ({ relleno, circulo: ['c', c, r] });
const pi = Math.PI, r = (pasos, caras, ver) => resuelve(OC, { pasos, caras, ver, vista: false });

{ // relleno: volumen; sin relleno: superficie
  const s = r([{ id: 's1', op: 'extruir', perfil: circ(20), a: 80 }], { L: 's1.c', B: 's1.base', T: 's1.top' });
  cerca(s.vol, pi * 400 * 80, 'cilindro'); cerca(s.area, 2 * pi * 400 + pi * 40 * 80, 'su área'); cerca(s.caras.L.area, pi * 40 * 80, 'lateral'); cerca(s.caras.T.area, pi * 400, 'tapa'); assert.equal(s.sinOrigen, 0);
  const h = r([{ id: 's1', op: 'extruir', perfil: circ(20, [0, 0], false), a: 80 }]);
  assert.equal(h.nCaras, 1); cerca(h.area, pi * 40 * 80, 'superficie');
}
{ // los planos y el rango
  for (const p of Object.values(PLANOS)) cerca(r([{ id: 's1', op: 'extruir', perfil: caja(10, 20), plano: p, de: 5, a: 12 }]).vol, 1400, 'rango');
  cerca(r([{ id: 's1', op: 'extruir', perfil: caja(10, 20), de: 5, a: -2 }]).vol, 1400, 'hacia el otro lado'); // siempre positivo
}
// media cámara de Ussing
export const camara = (Da) => ({ pasos: [
  { id: 's1', op: 'girar', perfil: { relleno: true, lineas: [['tejido', [0, 0], [0, Da / 2]], ['anillo', [0, Da / 2], [1.5, Da / 2]], ['escalon', [1.5, Da / 2], [1.5, 4]], ['tubo', [1.5, 4], [38.6, 4]], ['fondo', [38.6, 4], [38.6, 0]], ['eje', [38.6, 0], [0, 0]]] }, eje: [[0, 0], [1, 0]] },
  { id: 's2', op: 'extruir', perfil: circ(2.1, [7, 0]), a: -12.5 }, { id: 's3', op: 'unir', a: 's1', b: 's2' },
  { id: 'v', op: 'extruir', perfil: circ(0.5, [10, 0]), de: 1.4, a: 7 }, { id: 'i', op: 'extruir', perfil: circ(0.5, [17, 0]), de: 1.4, a: 7 },
  { id: 's4', op: 'restar', a: 's3', b: ['v', 'i'] }], caras: { Tejido: 's1.tejido', Tubo: 's1.tubo', PinV: 'v.c', PuntaV: 'v.base', Escalon: 's1.escalon' } });
{
  const s = r(camara(7).pasos, camara(7).caras);
  cerca(s.vol, 2038.25, 'volumen de la cámara', 5e-6); assert.equal(s.sinOrigen, 0);
  for (const Da of [6, 6.5, 7, 7.9, 8, 8.1, 9]) { // en 8 el escalón desaparece y los números de las caras se corren
    const c = r(camara(Da).pasos, camara(Da).caras);
    cerca(c.caras.Tejido.area, pi * Da * Da / 4, 'tejido con ' + Da); assert.equal(c.caras.Tejido.partes, 1); cerca(c.caras.PuntaV.area, pi / 4, 'punta con ' + Da);
    assert.equal(c.caras.Escalon.partes, Da === 8 ? 0 : 1); assert.equal(c.sinOrigen, 0);
  }
}
{ // dos tapas al mismo nivel: la que tiene nombre no crece
  const u = r([{ id: 'a', op: 'extruir', perfil: caja(20, 20), a: 10 }, { id: 'b', op: 'extruir', perfil: caja(20, 20, 15), a: 10 }, { id: 'u', op: 'unir', a: 'a', b: 'b' }], { A: 'a.top', B: 'b.top', Tapada: 'a.de' });
  cerca(u.vol, 7000, 'unión'); cerca(u.caras.A.area, 400, 'tapa de A'); cerca(u.caras.B.area, 400, 'tapa de B'); assert.equal(u.caras.Tapada.partes, 0);
}
{ // una ranura parte la cara en dos; después, un agujero en una mitad
  const pasos = [{ id: 'a', op: 'extruir', perfil: caja(40, 20), a: 10 }, { id: 'r', op: 'extruir', perfil: caja(4, 30, 18, -5), de: 5, a: 15 }, { id: 'x', op: 'restar', a: 'a', b: 'r' }, { id: 'h', op: 'extruir', perfil: circ(2, [9, 10]), de: -1, a: 20 }, { id: 'y', op: 'restar', a: 'x', b: 'h' }, { id: 'z', op: 'unir', a: 'y', b: 'q' }];
  const q = { id: 'q', op: 'extruir', perfil: caja(5, 5, 30, 5), de: 10, a: 14 };
  const c = r([...pasos.slice(0, 5), q, pasos[5]], { T: 'a.top' });
  assert.equal(c.caras.T.partes, 2); cerca(c.caras.T.area, 40 * 20 - 80 - 4 * pi - 25, 'la cara partida'); // y con un bloque encima
  cerca(r(pasos.slice(0, 5), {}, 'a').vol, 8000, 'el cuerpo de antes sigue ahí');
}
{ // los errores dicen el paso, y el núcleo queda sano
  assert.throws(() => r([{ id: 's1', op: 'extruir', perfil: circ(1), a: 0 }]), (e) => e.paso === 's1' && /altura/.test(e.message));
  assert.throws(() => r([{ id: 's1', op: 'extruir', perfil: { relleno: true, lineas: [['l', [0, 0], [1, 0]]] }, a: 3 }]), (e) => e.paso === 's1');
  assert.throws(() => r([{ id: 's1', op: 'unir', a: 'no', b: 'si' }]), /no existe/);
}
{ // la vista sabe qué triángulos son de cada cara
  const { tri } = resuelve(OC, camara(7)), largo = tri.grupos.reduce((n, [, c]) => n + c, 0);
  assert.equal(largo, tri.t.length); assert.equal(tri.v.length, tri.n.length); assert.ok(tri.grupos.every(([, c, de]) => c > 0 && de.length));
  const [i0, c] = tri.grupos.find((x) => x[2].includes('s1.tejido')); for (let i = i0; i < i0 + c; i++) assert.ok(Math.abs(tri.v[tri.t[i] * 3]) < 1e-6); // el disco está en x = 0
}
{ // las caras y las aristas, con su nombre y su medida. La costura de un cilindro no cuenta
  const ve = (pasos) => resuelve(OC, { pasos }), ids = (o) => Object.keys(o).sort(), con = (perfil, puntas) => ({ ...perfil, puntas });
  const cubo = [{ id: 's', op: 'extruir', perfil: con(caja(40, 20), ['p1', 'p2', 'p3', 'p4']), a: 10 }], c = ve(cubo), A = c.partes.aristas;
  assert.deepEqual(ids(c.partes.caras), ['s.ab', 's.ar', 's.base', 's.de', 's.iz', 's.top']); assert.equal(ids(A).length, 12);
  cerca(A['s.p2'][0], 10, 'arista de un punto'); assert.deepEqual(A['s.p2'][2], ['s.ab', 's.de']); cerca(A['s.ab|s.base'][0], 40, 'arista de la base'); assert.ok(Object.values(A).every((x) => x[1] === 1));
  const l = c.tri.lineas, [i0, n] = l.grupos.find((x) => x[2] === 's.p2'); assert.equal(l.grupos.length, 12); assert.deepEqual([...l.v.slice(3 * i0, 3 * (i0 + n))], [40, 0, 0, 40, 0, 10]);
  const cil = ve([{ id: 's', op: 'extruir', perfil: circ(20), a: 80 }]); assert.deepEqual(ids(cil.partes.aristas), ['s.base|s.c', 's.c|s.top']); cerca(cil.partes.aristas['s.c|s.top'][0], 40 * pi, 'aro'); assert.equal(cil.tri.lineas.grupos.length, 2);
  const sup = ve([{ id: 's', op: 'extruir', perfil: circ(20, [0, 0], false), a: 80 }]); assert.deepEqual(ids(sup.partes.aristas), ['s.base|s.c', 's.c|s.top']); // una superficie las llama igual
  const abierta = ve([{ id: 's', op: 'extruir', perfil: { lineas: [['l', [0, 0], [9, 0]]], puntas: ['p1', 'p2'] }, a: 5 }]).partes; assert.deepEqual(ids(abierta.aristas), ['s.base|s.l', 's.l|s.top', 's.p1', 's.p2']);
  // un arco y su cuerda se tocan dos veces: cada arista vertical tiene su punto
  const d = ve([{ id: 's', op: 'extruir', perfil: { relleno: true, lineas: [['l', [-5, 0], [5, 0]], ['a', [5, 0], [-5, 0], [0, 5]]], puntas: ['p1', 'p2'] }, a: 5 }]).partes.aristas; assert.equal(d['s.p1'][1], 1); assert.equal(d['s.p2'][1], 1);
  // una ranura parte aristas y caras: el nombre cubre los trozos, y las que no toca siguen igual
  const r2 = ve([...cubo, { id: 'r', op: 'extruir', perfil: caja(4, 30, 18, -5), de: 5, a: 15 }, { id: 'x', op: 'restar', a: 's', b: 'r' }]).partes;
  assert.deepEqual(r2.aristas['s.ab|s.top'].slice(0, 2), [36, 2]); assert.deepEqual(r2.aristas['s.p2'].slice(0, 2), [10, 1]); assert.deepEqual(r2.caras['s.top'], [720, 2]);
  const corto = ve([...cubo, { id: 'r', op: 'extruir', perfil: caja(9, 9, 35, -4), de: 6, a: 15 }, { id: 'x', op: 'restar', a: 's', b: 'r' }]).partes; cerca(corto.aristas['s.p2'][0], 6, 'una arista recortada conserva su nombre');
}
{ // todo objeto del núcleo se suelta: los que quedan vivos no se ven en unas pocas piezas, pero en 30 s de cambios sumaron 20 MB
  const vivos = [], { create } = Object;
  Object.create = (p, d) => { const x = d === undefined ? create(p) : create(p, d); if (d && !Object.hasOwn(d, 'constructor') && typeof p?.isDeleted === 'function') vivos.push([x, Error().stack.split('\n').find((l) => /solido\.js/.test(l))?.trim()]); return x; };
  const cil = (id, c, a) => ({ id, op: 'extruir', perfil: c, a });
  try {
    resuelve(OC, camara(7)); resuelve(OC, { pasos: [{ id: 'g', op: 'girar', perfil: caja(9, 4), eje: [[0, 0], [1, 0]], ang: 1 }, cil('t', { ...circ(20), huecos: [{ circulo: ['h', [0, 0], 9] }] }, 5), { id: 'c', op: 'cortar', a: 'g', b: 't' }] });
    assert.throws(() => r([cil('a', circ(5), 10), cil('b', circ(9), 10), { id: 'x', op: 'restar', a: 'a', b: 'b' }]), /nada/);
  } finally { Object.create = create; }
  assert.ok(vivos.length > 300, 'se están contando'); assert.deepEqual([...new Set(vivos.filter(([x]) => !x.isDeleted()).map(([, de]) => de))], []);
}
{ // rehacer muchas veces no acumula memoria
  for (let i = 0; i < 40; i++) resuelve(OC, camara(6 + i / 20)); const m = OC.wasmMemory.buffer.byteLength; for (let i = 0; i < 160; i++) resuelve(OC, camara(6 + i / 80)); assert.equal(OC.wasmMemory.buffer.byteLength, m);
}
console.log('ok  sólidos y caras con nombre');
