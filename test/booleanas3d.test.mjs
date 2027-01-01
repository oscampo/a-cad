// Operaciones entre extrusiones de una pieza: unir, restar e intersecar. Con el núcleo de verdad: medidas, caras que siguen llamándose igual, croquis en
// las caras que deja un corte, y qué pasa al borrar, renombrar o cambiar la operación.
import { caja as rectangulo } from './piezas3d.mjs';
import assert from 'node:assert/strict';
import { calcula, compruebaRechazo, OC } from './compara3d.mjs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars, renameTextVar, sigueNombres3d } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { agregaVentana3d, agregaExtrusion, guarda3d, quitaPaso3d, dependen3d, plano3d, cuerpos3d, pasosDe, cambiaOp3d, partes3d, etiqueta3d, caraTxt, receta3d, formulasCuerpo, firma3d, conAristas, salida3d, caras3d, otras3d, auto3d, numera3d, malRotulo3d } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara } from '../src/croquis3d.js';
import { aristasDe } from '../src/aristas3d.js';
import { resuelve, antesDe } from '../src/solido.js';
await initSolver?.();
const pi = Math.PI, cerca = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} ≠ ${b}`);
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const poli = (c, Q) => { const ps = Q.map(([x, y]) => addPoint(c, x, y)), ls = ps.map((p, i) => { const id = nextId(c, 'l'); c.lines[id] = { a: p, b: ps[(i + 1) % ps.length] }; return id; }), h = nextId(c, 'h'); c.hatches[h] = { ids: ls, kind: 'solid' }; return { h, ls, ps }; };
const caja = (c, x, y, w, h) => poli(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const disco = (c, x, y, r) => { const ci = nextId(c, 'c'), h = nextId(c, 'h'); c.circles[ci] = { c: addPoint(c, x, y), r }; c.hatches[h] = { ids: [ci], kind: 'solid' }; return { h, ci }; };
const mide = async (H, n = 'Caja') => { const c = textVars(H.d).cuerpos.get(n); assert.ok(c.receta, c.error); return (await calcula(c.receta)); };
// una placa de 40 × 20 × 10
function hoja() { const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, 'frontal', '0'), q = caja(M.steps[0].doc, 0, 0, 40, 20); agregaExtrusion(M, { body: 'Caja', sketch: s, region: q.h, to: '10' }); return { d, M, ...q, caja: M.steps[1] }; }
const paso = (H, id) => H.M.steps.find((p) => p.id === id);
const en = (H, cara, haz, dat, body = 'Caja') => { const s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.caja, cara, {})), q = haz(paso(H, s).doc); const id = agregaExtrusion(H.M, { body, sketch: s, region: q.h, ...dat }); return { ...q, s, id }; };

{ // un agujero: la cara con el agujero se sigue llamando igual, y la pared nueva es del paso que corta
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-10', op: 'cut' }), r = (await mide(H)), c = r.partes.caras;
  cerca(r.vol, 8000 - 160 * pi, 'volumen'); cerca(c['s2.top'][0], 800 - 16 * pi, 'la cara de arriba'); cerca(c['s2.base'][0], 800 - 16 * pi, 'la de abajo'); cerca(c[`${a.id}.${a.ci}`][0], 80 * pi, 'la pared'); assert.equal(r.sinOrigen, 0);
  assert.deepEqual(Object.keys(c).filter((k) => k.startsWith(a.id)), [`${a.id}.${a.ci}`]); cerca(r.partes.aristas[[`s2.top`, `${a.id}.${a.ci}`].sort().join('|')][0], 8 * pi, 'el aro');
  assert.deepEqual(cuerpos3d(H.M).map((p) => p.body), ['Caja']); assert.equal(pasosDe(H.M, 'Caja').length, 2); assert.equal([...textVars(H.d).cuerpos.keys()].join(), 'Caja');
}
{ // una ranura que parte la cara en dos, y un corte que se la lleva
  const H = hoja(); en(H, 's2.top', (c) => caja(c, 18, -5, 4, 30), { to: '-5', op: 'cut' }); let r = (await mide(H)); cerca(r.vol, 7600, 'ranura'); assert.deepEqual(r.partes.caras['s2.top'].map(Math.round), [720, 2]);
  en(H, 's2.top', (c) => caja(c, -5, -5, 50, 30), { to: '-2', op: 'cut' }); r = (await mide(H)); cerca(r.vol, 7600 - 2 * 720, 'rebaje'); assert.ok(!r.partes.caras['s2.top'], 'ya no está'); assert.equal(r.sinOrigen, 0);
}
{ // unir sobre la cara e intersecar
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '6', op: 'join' }); let r = (await mide(H)); cerca(r.vol, 8000 + 96 * pi, 'unión'); cerca(r.partes.caras[`${a.id}.top`][0], 16 * pi, 'tapa nueva'); cerca(r.partes.caras['s2.top'][0], 800 - 16 * pi, 'la de la placa');
  const I = hoja(); en(I, 's2.top', (c) => disco(c, 0, 0, 10), { from: '5', to: '-5', op: 'common' }); cerca((await mide(I)).vol, 25 * pi * 5, 'común');
}
{ // hacia el lado equivocado: no pasa por un resultado
  const mal = async (dat, haz, re) => { const H = hoja(); en(H, 's2.top', haz, dat); await compruebaRechazo(receta3d(H.d,H.M,'Caja',{}),re); };
  await mal({ to: '5', op: 'cut' }, (c) => disco(c, 20, 10, 4), /no le quita nada/); await mal({ from: '2', to: '5', op: 'join' }, (c) => disco(c, 20, 10, 4), /no toca/); await mal({ to: '5', op: 'common' }, (c) => disco(c, 20, 10, 4), /no deja nada/);
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-5', op: 'cut' }); paso(H, a.id).op = 'draft'; assert.match(textVars(H.d).cuerpos.get('Caja').error, /versión más nueva/);
}
{ // un croquis en el fondo de un vaciado mira hacia afuera del material, también en sus paredes: lo que se une ahí queda apoyado, no metido
  const H = hoja(), a = en(H, 's2.top', (c) => caja(c, 10, 5, 20, 10), { to: '-6', op: 'cut' }); cerca((await mide(H)).vol, 8000 - 1200, 'vaciado');
  const t = en(H, `${a.id}.top`, (c) => disco(c, 20, 10, 2), { to: '3', op: 'join' }), p = plano3d(H.d, H.M, paso(H, t.s), {}); assert.equal(paso(H, t.s).plane.on, a.id); cerca(p.o[2], 4, 'altura del fondo'); cerca(p.x[0] * p.y[1] - p.x[1] * p.y[0], 1, 'mira hacia arriba');
  cerca((await mide(H)).vol, 6800 + 12 * pi, 'apoyado en el fondo'); assert.equal(caraTxt(H.M, paso(H, t.s).plane), 'cara Ext2.top de Caja');
  const q = a.ls[1], s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.caja, `${a.id}.${q}`, {})), w = plano3d(H.d, H.M, paso(H, s), {}), n = w.x[1] * w.y[2] - w.x[2] * w.y[1]; cerca(w.o[0], 30, 'la pared'); cerca(n, -1, 'hacia adentro del hueco');
}
{ // nombres: los extremos de una operación no se llaman solos, y las medidas llegan a la hoja
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-P', op: 'cut' }); H.caja.names = { [`${a.id}.top`]: 'Fondo' }; paso(H, a.s).doc.circles[a.ci].name = 'Pared'; texto(H.d, 300, '$P:6$'); const t = texto(H.d, -300, '$q:Caja.Fondo.area+Caja.Pared.area+Caja.top.area$');
  const c = textVars(H.d).cuerpos.get('Caja'); guarda3d(c.firma, (await calcula(c.receta))); const q = textVars(H.d); assert.deepEqual([...q.errs], []); cerca(q.vals.q.v * 1e6, 800 + 48 * pi, 'suma de caras', 1e-5);
  assert.deepEqual(partes3d(H.M, H.caja).map((p) => p.nombre).sort(), ['Fondo', 'Pared', 'base', 'top']); assert.ok(partes3d(H.M, H.caja).every((p) => !p.mal)); assert.ok(formulasCuerpo(H.M, H.caja).includes('-P'));
  assert.equal(etiqueta3d(H.M, { ...H.caja, names: {} }, `${a.id}.top`, 'cara'), 'Cara Ext2.top');
  renameTextVar(H.d, 'P', 'Hondo'); assert.equal(paso(H, a.id).to, '-Hondo'); assert.ok(H.d.texts[t]);
  quitaPaso3d(H.M, a.id); assert.equal(H.caja.names, undefined, 'el nombre de una cara que no volverá'); assert.equal(pasosDe(H.M, 'Caja').length, 1); cerca((await mide(H)).vol, 8000, 'sin el corte');
}
{ // borrar la pieza se lleva sus operaciones, aunque su croquis esté en otro plano; el croquis queda
  const H = hoja(), s = agregaCroquis(H.d, H.M, 'frontal', '0'), q = disco(paso(H, s).doc, 20, 10, 4), id = agregaExtrusion(H.M, { body: 'Caja', sketch: s, region: q.h, to: '10', op: 'cut' }); cerca((await mide(H)).vol, 8000 - 160 * pi, 'desde el plano');
  assert.ok(dependen3d(H.M, 's2').has(id)); assert.ok(!dependen3d(H.M, 's2').has(s)); quitaPaso3d(H.M, 's2'); assert.deepEqual(H.M.steps.map((p) => p.type), ['sketch', 'sketch']);
}
{ // cambiar la operación: una pieza aparte pasa a unirse, con los nombres de sus caras, y vuelve a separarse
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '6' }, 'Perno'), p = paso(H, a.id); p.names = { [`${a.id}.top`]: 'Punta' }; assert.equal(cuerpos3d(H.M).length, 2);
  cambiaOp3d(H.M, p, 'join', 'Caja'); assert.equal(p.names, undefined); assert.deepEqual(H.caja.names, { [`${a.id}.top`]: 'Punta' }); cerca((await mide(H)).vol, 8000 + 96 * pi, 'unida'); assert.equal(cuerpos3d(H.M).length, 1);
  cambiaOp3d(H.M, p, 'new', 'Perno'); assert.equal(H.caja.names, undefined); assert.deepEqual(p.names, { [`${a.id}.top`]: 'Punta' }); cerca((await mide(H)).vol, 8000, 'otra vez sola'); cerca((await mide(H, 'Perno')).vol, 96 * pi, 'y el perno');
}
{ // las aristas de un corte también sirven de referencia en un croquis posterior; en el que lo hace, no
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-5', op: 'cut' }), s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.caja, 's2.top', {})), ve = (i) => aristasDe(conAristas(H.d, H.M, paso(H, i), {}, { todas: true }).d).map(([, , e]) => e.de3d);
  assert.ok(ve(s).some((k) => k.startsWith(`${a.id}.${a.ci}@`))); assert.ok(!ve(a.s).some((k) => k.startsWith(a.id)));
}
{ // una torre de diez pisos, cada croquis en la cara del anterior y con sus aristas: el tiempo no se multiplica con cada piso
  const H = hoja(); let cara = 's2.top'; for (let i = 0; i < 10; i++) { const a = en(H, cara, (c) => disco(c, 20, 10, 9 - i * 0.5), { to: '2', op: 'join' }); cara = `${a.id}.top`; const s = paso(H, a.s); s.doc = conAristas(H.d, H.M, s, {}, { todas: true }).d; }
  const t = performance.now(), r = receta3d(H.d, H.M, 'Caja', {}); const ms = performance.now() - t; assert.equal(r.pasos.length, 21); assert.ok(ms < 1500, `${ms} ms`); let v = 8000; for (let i = 0; i < 10; i++) v += 2 * pi * (9 - i * 0.5) ** 2; cerca((await calcula(r)).vol, v, 'torre', 1e-4);
  console.log(`   torre de 10 pisos: receta en ${ms.toFixed(0)} ms`);
}
{ // las caras que una operación deja al mismo nivel son una sola, y responde a los dos nombres. El número de la más antigua es el que se ve
  const H = hoja(), a = en(H, 's2.top', (c) => caja(c, 0, 0, 10, 20), { to: '-10', op: 'cut' }), b = en(H, 's2.top', (c) => caja(c, -5, 0, 15, 20), { to: '-10', op: 'join' }); let r = (await mide(H)), c = r.partes.caras;
  cerca(r.vol, 9000, 'placa más larga'); assert.equal(r.nCaras, 6); assert.equal(Object.values(r.partes.aristas).reduce((s, x) => s + x[1], 0), 12); assert.deepEqual(c['s2.top'], [900, 1]); assert.deepEqual(c[`${b.id}.base`], [900, 1, 's2.top']); assert.ok(a.id);
  H.caja.names = { [`${b.id}.base`]: 'Apoyo', 's2.top': 'Arriba' }; texto(H.d, -300, '$q:Caja.Apoyo.area+Caja.Arriba.area$'); const k = textVars(H.d).cuerpos.get('Caja'); guarda3d(k.firma, (await calcula(k.receta))); cerca(textVars(H.d).vals.q.v * 1e6, 1800, 'los dos nombres');
  const s = salida3d(H.d, k.firma), cs = caras3d(H.M, H.caja, s); assert.equal(cs.length, 6, 'en el árbol, una vez'); assert.ok(cs.every((x) => x.aristas.length === 4)); delete H.caja.names['s2.top']; H.caja.names[`${b.id}.${b.ls[0]}`] = 'x'; assert.ok(otras3d(s, 's2.top').includes(`${b.id}.base`));
}
{ // La zona común pertenece a las dos placas. Ambos nombres miden toda la tapa.
  const placa = (id,x) => ({id,op:'extruir',a:10,perfil:rectangulo(20,20,x)});
  for (const x of [15,-15,0]) {
    const pasos = [placa('a',0),placa('b',x),{id:'u',op:'unir',a:'a',b:['b'],junta:true}];
    const r = await calcula({pasos,ver:'u'}), ancho = 20+Math.abs(x);
    assert.equal(r.nCaras,6);
    assert.equal(r.tri.grupos.length,6);
    assert.equal(r.tri.lineas.grupos.length,12);
    for (const [cara,alto] of [['top',20],['base',20],['ab',10],['ar',10]]) {
      assert.deepEqual(r.partes.caras['a.'+cara],[ancho*alto,1]);
      assert.deepEqual(r.partes.caras['b.'+cara],[ancho*alto,1,'a.'+cara]);
    }
  }
}
{ // lo que ya estaba separado dentro de una pieza sigue separado: un lado que se dibujó en dos tramos son dos caras, también después de unir algo
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, 'frontal', '0'), q = poli(M.steps[0].doc, [[0, 0], [15, 0], [40, 0], [40, 20], [0, 20]]); agregaExtrusion(M, { body: 'Caja', sketch: s, region: q.h, to: '10' });
  const H = { d, M, caja: M.steps[1] }, b = en(H, `s2.${q.ls[2]}`, (c) => caja(c, -10, 0, 10, 20), { to: '5', op: 'join' }), r = (await mide(H)), c = r.partes.caras; cerca(r.vol, 9000, 'volumen'); assert.equal(r.nCaras, 7); cerca(c[`s2.${q.ls[0]}`][0], 150, 'el primer tramo'); cerca(c[`s2.${q.ls[1]}`][0], 300, 'el segundo, con lo unido'); assert.ok(b.id);
}
{ // un cilindro sobre otro igual es uno solo; un tapón en su agujero deja la pieza como estaba
  const C = (id, r, de, a) => ({ id, op: 'extruir', de, a, perfil: { relleno: true, circulo: ['c', [0, 0], r] } }), r = await calcula({ pasos: [C('a', 5, 0, 10), C('b', 5, 10, 15), { id: 'b+', op: 'unir', a: 'a', b: ['b'], junta: true }] });
  assert.equal(r.nCaras, 3); cerca(r.partes.caras['a.c'][0], 150 * pi, 'pared'); assert.equal(Object.keys(r.partes.aristas).length, 2); assert.equal(r.tri.grupos.length, 3); assert.equal(r.tri.lineas.grupos.length, 2);
  const H = hoja(); en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-10', op: 'cut' }); en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-10', op: 'join' }); const t = (await mide(H)); cerca(t.vol, 8000, 'tapado'); assert.equal(t.nCaras, 6); assert.equal(Object.keys(t.partes.aristas).length, 12);
}
{ // una operación que falla deja ver la pieza de antes; si falla el primer paso no hay nada que mostrar
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-5', op: 'cut' }), n = pasosDe(H.M, 'Caja').length; en(H, 's2.top', (c) => disco(c, 5, 5, 2), { to: '5', op: 'cut' }); const R = textVars(H.d).cuerpos.get('Caja').receta; let e; try { resuelve(OC, R); } catch (x) { e = x; }
  assert.match(e.paso, /\+$/); assert.equal(n, 2); const t = antesDe(OC, R, e.paso); assert.ok(t.grupos.some(([, , de]) => de[0] === `${a.id}.${a.ci}`)); assert.equal(antesDe(OC, R, 's2'), null);
}
{ // los nombres automáticos: cada operación y cada cara tienen el suyo, la hoja los lee, y borrar algo no corre los demás ni deja que otro tome su número
  const H = hoja(), a = en(H, 's2.top', (c) => disco(c, 20, 10, 4), { to: '-10', op: 'cut' }), b = en(H, 's2.top', (c) => caja(c, 0, 0, 5, 5), { to: '3', op: 'join' });
  const au = (id, s) => auto3d(H.M, 'Caja', id, s); assert.deepEqual([`s2.${H.ls[2]}`, 's2.base', `${a.id}.${a.ci}`, `${b.id}.top`].map((x) => au(x)), ['Ext1.C3', 'Ext1.base', 'Ext2.C1', 'Ext3.top']);
  const q = texto(H.d, -300, '$q:Caja.Ext2.C1.area+Caja.Ext3.top.area$'), lee = async () => { const k = textVars(H.d).cuerpos.get('Caja'); guarda3d(k.firma, (await calcula(k.receta))); return [textVars(H.d), salida3d(H.d, k.firma)]; };
  let [t, s] = await lee(); cerca(t.vals.q.v * 1e6, 80 * pi + 25, 'por su nombre'); assert.ok(!Object.keys(t.vals).some((k) => k.startsWith('Caja.Ext1')), 'solo entran las que se piden'); assert.ok(numera3d(H.M, () => s)); assert.ok(!numera3d(H.M, () => s), 'la segunda vez no cambia nada');
  const aro = Object.keys(s.aristas).find((k) => k.includes(`${a.id}.${a.ci}`)), n = au(aro, s); assert.match(n, /^Ext2\.A\d$/, 'la arista es de la última operación que la toca'); H.d.texts[q].text = `$q:Caja.${n}.L$`; [t] = await lee(); cerca(t.vals.q.v * 1e3, 8 * pi, 'el aro');
  sigueNombres3d(H.d, Object.keys(H.d.models3d)[0], () => { paso(H, a.id).rotulo = 'Agujero'; }); assert.equal(H.d.texts[q].text, `$q:Caja.${n.replace('Ext2', 'Agujero')}.L$`); [t] = await lee(); cerca(t.vals.q.v * 1e3, 8 * pi, 'con el nombre nuevo');
  assert.match(malRotulo3d(H.M, paso(H, b.id), 'Ext1'), /automático/); assert.match(malRotulo3d(H.M, paso(H, b.id), 'Agujero'), /Otra parte/); assert.match(malRotulo3d(H.M, paso(H, b.id), 'vol'), /medida/); assert.equal(malRotulo3d(H.M, paso(H, b.id), 'Ext3'), null);
  quitaPaso3d(H.M, b.id); const c = en(H, 's2.top', (x) => disco(x, 5, 5, 1), { to: '1', op: 'join' }); assert.equal(au(`${c.id}.top`), 'Ext4.top', 'el 3 no se vuelve a usar');
  const cro = paso(H, H.caja.sketch).doc, l = H.ls[0]; cro.hatches[H.h].ids = cro.hatches[H.h].ids.filter((x) => x !== l); delete cro.lines[l]; numera3d(H.M); assert.equal(au(`s2.${H.ls[2]}`), 'Ext1.C3', 'los demás no se corren');
}
{ // una cara que ya no está: la fórmula lo dice
  const H = hoja(); en(H, 's2.top', (c) => caja(c, 30, -5, 20, 30), { to: '-10', op: 'cut' }); texto(H.d, -300, '$q:Caja.Ext1.C2.area$'); const k = textVars(H.d).cuerpos.get('Caja'); guarda3d(k.firma, (await calcula(k.receta))); assert.match([...textVars(H.d).errs][0][1], /ya no está en la pieza/);
}
{ // la firma de una pieza sin operaciones es la de antes: los dibujos guardados no se vuelven a calcular
  const H = hoja(), r = receta3d(H.d, H.M, 'Caja', {}); assert.deepEqual(r.pasos.map((p) => [p.id, p.op]), [['s2', 'extruir']]); assert.equal(r.ver, 's2'); assert.ok(firma3d(JSON.stringify(r)));
}
console.log('ok  unir, restar e intersecar');
