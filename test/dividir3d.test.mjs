// Dividir una pieza en regiones y unir caras, con el núcleo de verdad: volúmenes, caras partidas, nombres, orden de las operaciones y qué pasa al borrar.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { agregaVentana3d, agregaExtrusion, agregaJunta, agregaRedondeo, aristaPara3d, recorta3d, previaRecorte3d, noRecorta3d, guarda3d, quitaPaso3d, dependen3d, plano3d, cara3d, auto3d, numera3d, etiqueta3d, salida3d, gemelas3d, cambiaOp3d, pasosDe } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara } from '../src/croquis3d.js';
import { resuelve, antesDe } from '../src/solido.js';
await initSolver?.();
const OC = await iniciar(), pi = Math.PI, cerca = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} ≠ ${b}`);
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
const mide = (H) => { const c = cuerpo(H), r = resuelve(OC, { ...c.receta, vista: false }); guarda3d(c.firma, r); numera3d(H.M, () => salida3d(H.d, c.firma)); return r; };
const au = (H, id) => auto3d(H.M, 'Caja', id, salida3d(H.d, cuerpo(H).firma));
const suma = (r) => Object.values(r.partes.regiones).reduce((s, q) => s + q[0], 0);

{ // una superficie que atraviesa: dos regiones, y el volumen y el área de afuera no cambian
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '-10' }), q = texto(H.d, -300, '$q:Caja.Div1.R1.vol$'), w = texto(H.d, -320, '$w:Caja.Div1.C2.area$'), r = mide(H), R = r.partes.regiones;
  cerca(r.vol, 8000, 'volumen'); cerca(r.area, 2800, 'la pared de adentro no cuenta'); cerca(R[`${a.id}.R1`][0], 160 * pi, 'adentro'); cerca(R[`${a.id}.R2`][0], 8000 - 160 * pi, 'afuera');
  cerca(r.partes.caras['s2.top'][0], 800 - 16 * pi, 'lo de afuera conserva su nombre'); cerca(r.partes.caras[`${a.id}.s2-top`][0], 16 * pi, 'lo de adentro'); cerca(r.partes.caras[`${a.id}.${a.ci}`][0], 80 * pi, 'la pared, una sola vez'); assert.equal(r.sinOrigen, 0);
  assert.deepEqual([`${a.id}.${a.ci}`, `${a.id}.s2-base`, `${a.id}.s2-top`, `${a.id}.R1`, 's2.top'].map((x) => au(H, x)), ['Div1.C1', 'Div1.C2', 'Div1.C3', 'Div1.R1', 'Ext1.top']);
  const t = textVars(H.d); assert.deepEqual([...t.errs], []); cerca(t.vals.q.v * 1e9, 160 * pi, 'en la hoja'); cerca(t.vals.w.v * 1e6, 16 * pi, 'la cara nueva en la hoja');
  assert.equal(etiqueta3d(H.M, H.caja, `${a.id}.R1`, 'region', salida3d(H.d, cuerpo(H).firma)), 'Región Div1.R1'); assert.equal(r.partes.gemelas, undefined, 'una pared las separa: no se pueden unir');
  quitaPaso3d(H.M, a.id); const s = mide(H); assert.equal(s.partes.regiones, undefined); cerca(s.partes.caras['s2.top'][0], 800, 'al borrar, vuelve a ser una');
}
{ // una superficie que no atraviesa: solo su huella, también hacia afuera
  for (const to of ['-5', '6']) { const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to }), r = mide(H); cerca(r.vol, 8000, to); assert.equal(r.partes.regiones, undefined); cerca(r.partes.caras[`${a.id}.s2-top`][0], 16 * pi, 'la huella'); cerca(r.partes.caras['s2.base'][0], 800, 'la otra cara no cambia'); assert.equal(au(H, `${a.id}.s2-top`), 'Div1.C2', 'el C1 es de la pared, que aparece si se alarga'); assert.equal(r.nCaras, 7); }
}
{ // una línea abierta, y una quebrada: R1 es la izquierda
  const H = hoja(), a = en(H, 's2.top', (c) => abierta(c, [10, -5], [10, 25]), { to: '-10' }), r = mide(H), v = (k) => r.partes.regiones[`${a.id}.${k}`][0]; assert.deepEqual([v('R1'), v('R2')].map(Math.round), [2000, 6000]); cerca(r.partes.caras[`${a.id}.s2-${H.ls[0]}`][0], 100, 'el lado, partido'); assert.equal(r.sinOrigen, 0);
  const I = hoja(), b = en(I, 's2.top', (c) => abierta(c, [10, 0], [15, 10], [10, 20]), { to: '-10' }), s = mide(I); assert.deepEqual(['R1', 'R2'].map((k) => Math.round(s.partes.regiones[`${b.id}.${k}`][0])), [2500, 5500]);
}
{ // una inclusión que no toca ninguna cara
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { from: '-3', to: '-7' }), r = mide(H); cerca(r.partes.regiones[`${a.id}.R1`][0], 64 * pi, 'inclusión'); cerca(suma(r), 8000, 'entre las dos, todo'); cerca(r.area, 2800, 'por fuera es igual'); assert.equal(r.nCaras, 9);
}
{ // lo que no se puede: se dice, y queda la pieza de antes
  const mal = (haz, to, re) => { const H = hoja(), a = en(H, 's2.top', haz, { to }); assert.throws(() => mide(H), (e) => re.test(e.message) && e.paso?.replace('+', '') === a.id); assert.ok(antesDe(OC, cuerpo(H).receta, `${a.id}+`)); };
  mal((c) => abierta(c, [10, -5], [10, 8]), '-10', /termina dentro/); mal((c) => aro(c, 200, 10, 4), '-10', /no divide nada/);
}
{ // dos divisiones: una región puede tener varias partes, y el volumen de cada una las suma
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '-10' }), b = en(H, 's2.top', (c) => abierta(c, [20, -5], [20, 25]), { to: '-10' }), R = mide(H).partes.regiones;
  cerca(R[`${a.id}.R1`][0], 160 * pi, 'el círculo'); assert.equal(R[`${a.id}.R1`][1], 2); cerca(R[`${b.id}.R1`][0], 4000, 'la mitad'); cerca(R[`${b.id}.R2`][0], 4000, 'la otra');
}
{ // unir material después no borra la división: se hace al final, sobre la pieza completa
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '-10' }); en(H, 's2.base', (c) => caja(c, -40, 0, 40, 20), { to: '5', op: 'join' });
  const r = mide(H); cerca(r.vol, 12000, 'volumen'); assert.equal(r.partes.regiones, undefined, 'ya no atraviesa: queda la huella'); cerca(r.partes.caras[`${a.id}.s2-top`][0], 16 * pi, 'huella'); paso(H, a.id).to = '-20'; cerca(mide(H).partes.regiones[`${a.id}.R1`][0], 240 * pi, 'otra vez dos');
}
const trozosDe = (H, parts = [], pid = null) => { const M0 = H.M, q = previaRecorte3d(M0, ['Caja'], parts, pid), id = Object.values(H.d.windows3d)[0].model; H.d.models3d = { ...H.d.models3d, [id]: q.modelo }; try { const c = textVars(H.d).cuerpos.get(q.body); assert.ok(c.receta, c.error); const m = new Map(); for (const g of resuelve(OC, c.receta).tri.grupos) if (g[3]) m.set(g[3].slice(0, 4).join(' '), g[3]); return [...m.values()]; } finally { H.d.models3d = { ...H.d.models3d, [id]: M0 }; } };
const de5 = (z) => z.slice(0, 5);
{ // quitar regiones de un sólido. Si queda una, es una pieza como cualquiera: se redondea la arista del corte, se le une material y se vuelve a dividir
  const H = hoja(); assert.match(noRecorta3d(H.M, 'Caja'), /una sola región/); const a = en(H, 's2.top', (c) => abierta(c, [10, -5], [10, 25]), { to: '0', through: true }); assert.equal(noRecorta3d(H.M, 'Caja'), null);
  const t = trozosDe(H), L = `${a.id}.R1`; assert.deepEqual(t.map((z) => z[0]).sort(), [`${a.id}.R1`, `${a.id}.R2`]); const r1 = t.find((z) => z[0] === L), { id } = recorta3d(H.M, ['Caja'], { parts: [de5(r1)], sola: true }), pared = `${a.id}.${a.ls[0]}`;
  let r = mide(H); cerca(r.vol, 6000, 'queda R2'); assert.equal(r.nCaras, 6); assert.equal(r.partes.regiones, undefined); cerca(r.partes.caras[pared][0], 200, 'la pared es una cara'); assert.match(noRecorta3d(H.M, 'Caja'), /una sola región/);
  assert.ok(trozosDe(H, paso(H, id).parts, id).find((z) => z[0] === L)[6], 'al editar, sigue elegida');
  const ar = Object.keys(r.partes.aristas).find((x) => x.includes(pared) && x.includes('s2.top')), ids = aristaPara3d(H.M, 'Caja', ar); agregaRedondeo(H.M, 'Caja', 'fillet', ids, '2'); cerca(mide(H).vol, 6000 - 20 * (4 - pi), 'redondeo en la arista del corte');
  en(H, 's2.base', (c) => caja(c, -40, 0, 40, 20), { to: '5', op: 'join' }); cerca(mide(H).vol, 6000 - 20 * (4 - pi) + 4000, 'unir después no repone lo que se quitó');
  const b = en(H, 's2.top', (c) => abierta(c, [30, -5], [30, 25]), { to: '0', through: true }); assert.equal(Object.keys(mide(H).partes.regiones).length, 2); assert.equal(trozosDe(H).length, 2, 'otra división, otras regiones');
  assert.ok([...dependen3d(H.M, a.id)].includes(id)); assert.ok(b);
}
{ // dos divisiones: cuatro regiones. Se quita una y quedan tres; conservar una da lo mismo que quitar las demás; sin una división, avisa
  const H = hoja(), a = en(H, 's2.top', (c) => abierta(c, [10, -5], [10, 25]), { to: '0', through: true }), b = en(H, 's2.top', (c) => abierta(c, [-5, 5], [45, 5]), { to: '0', through: true }), t = trozosDe(H); assert.equal(t.length, 4);
  const vol = (parts, x = {}) => { const { id } = recorta3d(H.M, ['Caja'], { parts: parts.map(de5), ...x }), r = mide(H); quitaPaso3d(H.M, id); return r; };
  const vs = t.map((z) => vol([z], { keep: true, sola: true }).vol); cerca(vs.reduce((x, y) => x + y, 0), 8000, 'entre las cuatro, todo'); assert.deepEqual(vs.map(Math.round).sort((x, y) => x - y), [500, 1500, 1500, 4500]);
  t.forEach((z, i) => { const r = vol([z]); cerca(r.vol, 8000 - vs[i], 'las otras tres'); assert.equal(r.sinOrigen, 0); });
  const dos = vol(t.slice(0, 2)); cerca(dos.vol, 8000 - vs[0] - vs[1], 'dos'); const { id } = recorta3d(H.M, ['Caja'], { parts: [de5(t[0])] }); paso(H, b.id).region = null; mide(H);
  quitaPaso3d(H.M, b.id); assert.ok(!paso(H, id), 'sin su división, el recorte se va'); assert.ok(a); cerca(mide(H).vol, 8000, 'y la pieza queda entera');
}
{ // regiones que no se distinguen por la división: por sus caras o por dónde están
  const H = hoja(); en(H, 's2.top', (c) => { const x = caja(c, 10, -5, 5, 30), y = caja(c, 25, -5, 5, 30); return { h: [x.h, y.h], ls: [...x.ls, ...y.ls] }; }, { to: '0', through: true }); const t = trozosDe(H); assert.equal(t.length, 5); assert.deepEqual(t.map((z) => z[4]).sort(), [2, 2, 3, 3, 3]);
  const medio = t.find((z) => z[4] === 3 && Math.abs(z[1][0] - 0.5) < 0.01); assert.ok(medio, JSON.stringify(t)); recorta3d(H.M, ['Caja'], { parts: [de5(medio)] }); cerca(mide(H).vol, 6000, 'sin la de en medio');
}
{ // unir caras: deshace una división que solo tocaba la cara, y los dos nombres sirven
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 4), { to: '3' }), p = `${a.id}.s2-top`; mide(H); const s = salida3d(H.d, cuerpo(H).firma); assert.deepEqual(gemelas3d(s, 's2.top'), [p]); assert.deepEqual(gemelas3d(s, 's2.base'), []);
  const j = agregaJunta(H.M, 'Caja', ['s2.top', p]), r = mide(H); assert.equal(r.nCaras, 6); cerca(r.partes.caras['s2.top'][0], 800, 'entera'); cerca(r.partes.caras[p][0], 800, 'con el otro nombre'); assert.equal(au(H, p), 'Div1.C2');
  assert.deepEqual([...dependen3d(H.M, a.id)], [j]); quitaPaso3d(H.M, a.id); assert.ok(!paso(H, j), 'sin la división no hay nada que unir'); mide(H);
}
{ // un lado dibujado en dos tramos: dos caras, que se unen si se pide
  const H = hoja(), c = H.M.steps[0].doc, l = c.lines[H.ls[0]], m = addPoint(c, 15, 0), n = nextId(c, 'l'); c.lines[n] = { a: m, b: l.b }; l.b = m; c.hatches[H.h].ids.splice(1, 0, n);
  let r = mide(H); assert.equal(r.nCaras, 7); assert.deepEqual(r.partes.gemelas, [[`s2.${H.ls[0]}`, `s2.${n}`].sort()]);
  agregaJunta(H.M, 'Caja', [`s2.${H.ls[0]}`, `s2.${n}`]); r = mide(H); assert.equal(r.nCaras, 6); cerca(r.partes.caras[`s2.${n}`][0], 400, 'todo el lado'); assert.equal(r.partes.gemelas, undefined);
}
{ // caras que no están en la misma superficie, o no se tocan
  for (const f of ['s2.base', null]) { const H = hoja(); agregaJunta(H.M, 'Caja', ['s2.top', f ?? `s2.${H.ls[0]}`]); assert.throws(() => mide(H), /no se pueden unir/); }
}
{ // dibujar sobre la parte que separó una división: su plano es el de la cara entera. Una división de esa parte, y al borrar la primera se va la segunda
  const H = hoja(), a = en(H, 's2.top', (c) => aro(c, 20, 10, 6), { to: '-10' }); mide(H); const pl = planoEnCara(H.d, H.M, H.caja, `${a.id}.s2-top`, {}), s = agregaCroquis(H.d, H.M, pl), p = plano3d(H.d, H.M, paso(H, s), {}); cerca(p.o[2], 10, 'altura');
  const q = aro(paso(H, s).doc, 20, 10, 2), b = agregaExtrusion(H.M, { body: 'Caja', sketch: s, region: null, op: 'split', to: '-10' }), r = mide(H); assert.ok(r.partes.caras[`${b}.${a.id}-s2-top`], Object.keys(r.partes.caras).join()); cerca(r.partes.regiones[`${b}.R1`][0], 40 * pi, 'la de adentro'); assert.ok(q);
  cerca(cara3d(H.d, H.M, H.caja, `${b}.${a.id}-s2-top`, {}).c[2], 10, 'el plano de la parte de una parte'); assert.ok(dependen3d(H.M, a.id).has(b)); quitaPaso3d(H.M, a.id); assert.equal(pasosDe(H.M, 'Caja').length, 1);
}
{ // de dividir a restar: otro tipo de operación, otro número
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-10' }); mide(H); assert.equal(au(H, `${a.id}.${a.ci}`), 'Div1.C1'); cambiaOp3d(H.M, paso(H, a.id), 'cut', 'Caja'); cerca(mide(H).vol, 8000 - 160 * pi, 'agujero'); assert.equal(au(H, `${a.id}.${a.ci}`), 'Ext2.C1');
}
console.log('dividir3d: ok');
