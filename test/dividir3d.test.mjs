// Dividir una pieza en regiones y unir caras, con el núcleo de verdad: volúmenes, caras partidas, nombres, orden de las operaciones y qué pasa al borrar.
import assert from 'node:assert/strict';
import { calcula, compruebaRechazo, OC } from './compara3d.mjs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { agregaVentana3d, agregaExtrusion, agregaJunta, guarda3d, quitaPaso3d, dependen3d, plano3d, cara3d, auto3d, numera3d, etiqueta3d, salida3d, gemelas3d, cambiaOp3d, pasosDe } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara } from '../src/croquis3d.js';
import { resuelve, antesDe } from '../src/solido.js';
await initSolver?.();
const pi = Math.PI, cerca = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} ≠ ${b}`);
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const linea = (c, Q, cerrada) => { const ps = Q.map(([x, y]) => addPoint(c, x, y)); return ps.slice(cerrada ? 0 : 1).map((p, i) => { const id = nextId(c, 'l'); c.lines[id] = cerrada ? { a: p, b: ps[(i + 1) % ps.length] } : { a: ps[i], b: p }; return id; }); };
const caja = (c, x, y, w, h) => { const ls = linea(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true), q = nextId(c, 'h'); c.hatches[q] = { ids: ls, kind: 'solid' }; return { h: q, ls }; };
const aro = (c, x, y, r) => { const ci = nextId(c, 'c'); c.circles[ci] = { c: addPoint(c, x, y), r }; return { h: null, ci }; };
const disco = (c, x, y, r) => { const { ci } = aro(c, x, y, r), h = nextId(c, 'h'); c.hatches[h] = { ids: [ci], kind: 'solid' }; return { h, ci }; };
const abierta = (c, ...Q) => ({ h: null, ls: linea(c, Q) });
function hoja() { const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, 'frontal', '0'), q = caja(M.steps[0].doc, 0, 0, 40, 20); agregaExtrusion(M, { body: 'Caja', sketch: s, region: q.h, to: '10' }); return { d, M, ...q, caja: M.steps[1] }; }
const paso = (H, id) => H.M.steps.find((p) => p.id === id);
const en = (H, cara, haz, dat) => { const s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.caja, cara, {})), q = haz(paso(H, s).doc); return { ...q, s, id: agregaExtrusion(H.M, { body: 'Caja', sketch: s, region: q.h, op: 'split', ...dat }) }; };
const cuerpo = (H) => { const c = textVars(H.d).cuerpos.get('Caja'); assert.ok(c.receta, c.error); return c; };
const mide = async (H, opciones) => { const c = cuerpo(H), r = await calcula(c.receta, opciones); guarda3d(c.firma, r); numera3d(H.M, () => salida3d(H.d, c.firma)); return r; };
const au = (H, id) => auto3d(H.M, 'Caja', id, salida3d(H.d, cuerpo(H).firma));
const suma = (r) => Object.values(r.partes.regiones).reduce((s, q) => s + q[0], 0);

{ // una superficie que atraviesa: dos regiones, y el volumen y el área de afuera no cambian
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '-10' }), q = texto(H.d, -300, '$q:Caja.Div1.R1.vol$'), w = texto(H.d, -320, '$w:Caja.Div1.C2.area$'), r = (await mide(H)), R = r.partes.regiones;
  cerca(r.vol, 8000, 'volumen'); cerca(r.area, 2800, 'la pared de adentro no cuenta'); cerca(R[`${a.id}.R1`][0], 160 * pi, 'adentro'); cerca(R[`${a.id}.R2`][0], 8000 - 160 * pi, 'afuera');
  cerca(r.partes.caras['s2.top'][0], 800 - 16 * pi, 'lo de afuera conserva su nombre'); cerca(r.partes.caras[`${a.id}.s2-top`][0], 16 * pi, 'lo de adentro'); cerca(r.partes.caras[`${a.id}.${a.ci}`][0], 80 * pi, 'la pared, una sola vez'); assert.equal(r.sinOrigen, 0);
  assert.deepEqual([`${a.id}.${a.ci}`, `${a.id}.s2-base`, `${a.id}.s2-top`, `${a.id}.R1`, 's2.top'].map((x) => au(H, x)), ['Div1.C1', 'Div1.C2', 'Div1.C3', 'Div1.R1', 'Ext1.top']);
  const t = textVars(H.d); assert.deepEqual([...t.errs], []); cerca(t.vals.q.v * 1e9, 160 * pi, 'en la hoja'); cerca(t.vals.w.v * 1e6, 16 * pi, 'la cara nueva en la hoja');
  assert.equal(etiqueta3d(H.M, H.caja, `${a.id}.R1`, 'region', salida3d(H.d, cuerpo(H).firma)), 'Región Div1.R1'); assert.equal(r.partes.gemelas, undefined, 'una pared las separa: no se pueden unir');
  quitaPaso3d(H.M, a.id); const s = (await mide(H)); assert.equal(s.partes.regiones, undefined); cerca(s.partes.caras['s2.top'][0], 800, 'al borrar, vuelve a ser una');
}
{ // una superficie que no atraviesa: solo su huella, también hacia afuera
  for (const to of ['-5', '6']) { const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to }), r = (await mide(H)); cerca(r.vol, 8000, to); assert.equal(r.partes.regiones, undefined); cerca(r.partes.caras[`${a.id}.s2-top`][0], 16 * pi, 'la huella'); cerca(r.partes.caras['s2.base'][0], 800, 'la otra cara no cambia'); assert.equal(au(H, `${a.id}.s2-top`), 'Div1.C2', 'el C1 es de la pared, que aparece si se alarga'); assert.equal(r.nCaras, 7); }
}
{ // una línea abierta, y una quebrada: R1 es la izquierda
  const H = hoja(), a = en(H, 's2.top', (c) => abierta(c, [10, -5], [10, 25]), { to: '-10' }), r = (await mide(H)), v = (k) => r.partes.regiones[`${a.id}.${k}`][0]; assert.deepEqual([v('R1'), v('R2')].map(Math.round), [2000, 6000]); cerca(r.partes.caras[`${a.id}.s2-${H.ls[0]}`][0], 100, 'el lado, partido'); assert.equal(r.sinOrigen, 0);
  const I = hoja(), b = en(I, 's2.top', (c) => abierta(c, [10, 0], [15, 10], [10, 20]), { to: '-10' }), s = (await mide(I)); assert.deepEqual(['R1', 'R2'].map((k) => Math.round(s.partes.regiones[`${b.id}.${k}`][0])), [2500, 5500]);
}
{ // una inclusión que no toca ninguna cara
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { from: '-3', to: '-7' }), r = (await mide(H)); cerca(r.partes.regiones[`${a.id}.R1`][0], 64 * pi, 'inclusión'); cerca(suma(r), 8000, 'entre las dos, todo'); cerca(r.area, 2800, 'por fuera es igual'); assert.equal(r.nCaras, 9);
}
{ // lo que no se puede: se dice, y queda la pieza de antes
  const mal = async (haz, to, re) => { const H = hoja(), a = en(H, 's2.top', haz, { to }); await compruebaRechazo(cuerpo(H).receta,re); assert.ok(antesDe(OC, cuerpo(H).receta, `${a.id}+`)); };
  await mal((c) => abierta(c, [10, -5], [10, 8]), '-10', /termina dentro/); await mal((c) => aro(c, 200, 10, 4), '-10', /no divide nada/);
}
{ // dos divisiones: una región puede tener varias partes, y el volumen de cada una las suma
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '-10' }), b = en(H, 's2.top', (c) => abierta(c, [20, -5], [20, 25]), { to: '-10' }), R = (await mide(H, { costura: `${a.id}.${a.ci}` })).partes.regiones;
  cerca(R[`${a.id}.R1`][0], 160 * pi, 'el círculo'); assert.equal(R[`${a.id}.R1`][1], 2); cerca(R[`${b.id}.R1`][0], 4000, 'la mitad'); cerca(R[`${b.id}.R2`][0], 4000, 'la otra');
}
{ // unir material después no borra la división: se hace al final, sobre la pieza completa
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '-10' }); en(H, 's2.base', (c) => caja(c, -40, 0, 40, 20), { to: '5', op: 'join' });
  const r = (await mide(H)); cerca(r.vol, 12000, 'volumen'); assert.equal(r.partes.regiones, undefined, 'ya no atraviesa: queda la huella'); cerca(r.partes.caras[`${a.id}.s2-top`][0], 16 * pi, 'huella'); paso(H, a.id).to = '-20'; cerca((await mide(H)).partes.regiones[`${a.id}.R1`][0], 240 * pi, 'otra vez dos');
}
{ // unir caras: deshace una división que solo tocaba la cara, y los dos nombres sirven
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '3' }), p = `${a.id}.s2-top`; (await mide(H)); const s = salida3d(H.d, cuerpo(H).firma); assert.deepEqual(gemelas3d(s, 's2.top'), [p]); assert.deepEqual(gemelas3d(s, 's2.base'), []);
  const j = agregaJunta(H.M, 'Caja', ['s2.top', p]), r = (await mide(H)); assert.equal(r.nCaras, 6); cerca(r.partes.caras['s2.top'][0], 800, 'entera'); cerca(r.partes.caras[p][0], 800, 'con el otro nombre'); assert.equal(au(H, p), 'Div1.C2');
  assert.deepEqual([...dependen3d(H.M, a.id)], [j]); quitaPaso3d(H.M, a.id); assert.ok(!paso(H, j), 'sin la división no hay nada que unir'); (await mide(H));
}
{ // un lado dibujado en dos tramos: dos caras, que se unen si se pide
  const H = hoja(), c = H.M.steps[0].doc, l = c.lines[H.ls[0]], m = addPoint(c, 15, 0), n = nextId(c, 'l'); c.lines[n] = { a: m, b: l.b }; l.b = m; c.hatches[H.h].ids.splice(1, 0, n);
  let r = (await mide(H)); assert.equal(r.nCaras, 7); assert.deepEqual(r.partes.gemelas, [[`s2.${H.ls[0]}`, `s2.${n}`].sort()]);
  agregaJunta(H.M, 'Caja', [`s2.${H.ls[0]}`, `s2.${n}`]); r = (await mide(H)); assert.equal(r.nCaras, 6); cerca(r.partes.caras[`s2.${n}`][0], 400, 'todo el lado'); assert.equal(r.partes.gemelas, undefined);
}
{ // caras que no están en la misma superficie, o no se tocan
  for (const f of ['s2.base', null]) { const H = hoja(); agregaJunta(H.M, 'Caja', ['s2.top', f ?? `s2.${H.ls[0]}`]); await compruebaRechazo(cuerpo(H).receta,/no se pueden unir/); }
}
{ // dibujar sobre la parte que separó una división: su plano es el de la cara entera. Una división de esa parte, y al borrar la primera se va la segunda
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 6), { to: '-10' }); (await mide(H)); const pl = planoEnCara(H.d, H.M, H.caja, `${a.id}.s2-top`, {}), s = agregaCroquis(H.d, H.M, pl), p = plano3d(H.d, H.M, paso(H, s), {}); cerca(p.o[2], 10, 'altura');
  const q = aro(paso(H, s).doc, 20, 10, 2), b = agregaExtrusion(H.M, { body: 'Caja', sketch: s, region: null, op: 'split', to: '-10' }), r = (await mide(H)); assert.ok(r.partes.caras[`${b}.${a.id}-s2-top`], Object.keys(r.partes.caras).join()); cerca(r.partes.regiones[`${b}.R1`][0], 40 * pi, 'la de adentro'); assert.ok(q);
  cerca(cara3d(H.d, H.M, H.caja, `${b}.${a.id}-s2-top`, {}).c[2], 10, 'el plano de la parte de una parte'); assert.ok(dependen3d(H.M, a.id).has(b)); quitaPaso3d(H.M, a.id); assert.equal(pasosDe(H.M, 'Caja').length, 1);
}
{ // de dividir a restar: otro tipo de operación, otro número
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-10' }); (await mide(H)); assert.equal(au(H, `${a.id}.${a.ci}`), 'Div1.C1'); cambiaOp3d(H.M, paso(H, a.id), 'cut', 'Caja'); cerca((await mide(H)).vol, 8000 - 160 * pi, 'agujero'); assert.equal(au(H, `${a.id}.${a.ci}`), 'Ext2.C1');
}
console.log('dividir3d: ok');
