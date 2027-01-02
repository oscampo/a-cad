// Redondeos y chaflanes con el núcleo de verdad: volúmenes exactos, nombres de caras y aristas, orden entre las operaciones y qué pasa al borrar.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars, setDocDecimal } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { agregaVentana3d, agregaExtrusion, agregaJunta, agregaRedondeo, ponAristas3d, aristaPara3d, aristaCorta, avisoCon3d, cambiaOp3d, guarda3d, quitaPaso3d, dependen3d, plano3d, auto3d, numera3d, salida3d, partes3d } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara } from '../src/croquis3d.js';
import { resuelve, antesDe } from '../src/solido.js';
await initSolver?.();
const OC = await iniciar(), pi = Math.PI, cerca = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} ≠ ${b}`);
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const pol = (c, Q) => { const ps = Q.map(([x, y]) => addPoint(c, x, y)), ls = ps.map((p, i) => { const id = nextId(c, 'l'); c.lines[id] = { a: p, b: ps[(i + 1) % ps.length] }; return id; }), h = nextId(c, 'h'); c.hatches[h] = { ids: ls, kind: 'solid' }; return { h, ls, ps }; };
const disco = (c, x, y, r) => { const ci = nextId(c, 'c'), h = nextId(c, 'h'); c.circles[ci] = { c: addPoint(c, x, y), r }; c.hatches[h] = { ids: [ci], kind: 'solid' }; return { h, ci }; };
// una caja de 40 × 20 × 10. Un redondeo de radio r quita (1 - π/4) r² por cada unidad de largo, y un chaflán, r²/2
const Q = 1 - pi / 4, CAJA = [[0, 0], [40, 0], [40, 20], [0, 20]];
function hoja(P = CAJA, to = '10') { const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, 'frontal', '0'), q = pol(M.steps[0].doc, P); agregaExtrusion(M, { body: 'Caja', sketch: s, region: q.h, to }); return { d, M, ...q, caja: M.steps[1] }; }
const paso = (H, id) => H.M.steps.find((p) => p.id === id), cuerpo = (H) => { const c = textVars(H.d).cuerpos.get('Caja'); assert.ok(c.receta, c.error); return c; };
const mide = (H) => { const c = cuerpo(H), r = resuelve(OC, { ...c.receta, vista: false }); guarda3d(c.firma, r); numera3d(H.M, () => salida3d(H.d, c.firma)); assert.equal(r.sinOrigen, 0, 'todas las caras tienen origen'); return r; };
const sal = (H) => salida3d(H.d, cuerpo(H).firma), au = (H, id) => auto3d(H.M, 'Caja', id, sal(H)), L = (H, i, e = 'top') => `s2.${H.ls[i]}|s2.${e}`, red = (H, ids, r = '2', op = 'fillet') => agregaRedondeo(H.M, 'Caja', op, [ids].flat(), r);
const en = (H, cara, haz, dat) => { const s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.caja, cara, {})), q = haz(paso(H, s).doc); return { ...q, s, id: agregaExtrusion(H.M, { body: 'Caja', sketch: s, region: q.h, ...dat }) }; };

{ // una arista: el volumen exacto, la cara nueva con su nombre, y en la hoja
  const H = hoja(), id = red(H, L(H, 0)), q = texto(H.d, -300, '$q:Caja.Red1.C1.area$'), v = texto(H.d, -310, '$v:Caja.vol$'), r = mide(H);
  cerca(r.vol, 8000 - Q * 4 * 40, 'redondeo'); cerca(r.partes.caras[`${id}.e1`][0], pi * 40, 'su cara'); assert.equal(au(H, `${id}.e1`), 'Red1.C1'); assert.equal(au(H, `s2.top|${id}.e1`), 'Red1.A4'); const t = textVars(H.d); assert.deepEqual([...t.errs], []); cerca(t.vals.q.v * 1e6, pi * 40, 'en la hoja');
  const C = hoja(), c = red(C, L(C, 0), '2', 'chamfer'), s = mide(C); cerca(s.vol, 8000 - 2 * 40, 'chaflán'); cerca(s.partes.caras[`${c}.e1`][0], Math.sqrt(8) * 40, 'su cara'); assert.equal(au(C, `${c}.e1`), 'Cha1.C1');
}
{ // las aristas de un punto conservan su nombre aunque queden más cortas
  const H = hoja(), a = mide(H), p = `s2.${H.ps[0]}`; cerca(a.partes.aristas[p][0], 10, 'antes'); const n = au(H, p); red(H, L(H, 0)); const r = mide(H); cerca(r.partes.aristas[p][0], 8, 'más corta'); assert.equal(au(H, p), n); cerca(r.partes.aristas[`s2.${H.ps[2]}`][0], 10, 'la de lejos');
  const I = hoja(), q = `s2.${I.ps[0]}`; red(I, q); const s = mide(I); cerca(s.vol, 8000 - Q * 4 * 10, 'vertical'); assert.equal(s.partes.aristas[q], undefined);
}
{ // tres aristas en una esquina: el pedazo de esfera también tiene nombre. Y las cuatro de arriba
  const H = hoja(), id = red(H, [L(H, 0), L(H, 3), `s2.${H.ps[0]}`]), r = mide(H); cerca(r.vol, 8000 - Q * 4 * (38 + 18 + 8) - (8 - 4 * pi / 3), 'esquina', 1e-4); assert.ok(r.partes.caras[`${id}.e1_e2_e3`]); assert.equal(au(H, `${id}.e1_e2_e3`), 'Red1.C4'); cerca(r.partes.caras[`${id}.e1_e2_e3`][0], 2 * pi, 'un octavo de esfera', 1e-4);
  const I = hoja(), k = red(I, [0, 1, 2, 3].map((i) => L(I, i)), '1'), s = mide(I); assert.equal(Object.keys(s.partes.caras).filter((x) => x.startsWith(k)).length, 4); // en inglete, sin cara propia en la esquina
}
{ // por las aristas tangentes sigue de largo, y todo es de la que se eligió
  const H = hoja(), a = red(H, `s2.${H.ps[0]}`, '5'); mide(H); const id = red(H, aristaPara3d(H.M, 'Caja', L(H, 0)), '1'), r = mide(H); assert.deepEqual(Object.keys(r.partes.caras).filter((x) => x.startsWith(id)), [`${id}.e1`]); assert.equal(r.partes.caras[`${id}.e1`][1], 3, 'dos lados y la curva entre ellos'); assert.equal(au(H, `${id}.e1`), 'Red2.C1'); assert.ok(a !== id);
}
{ // esquina interior: agrega material. Un agujero: su borde
  const H = hoja([[0, 0], [40, 0], [40, 10], [10, 10], [10, 30], [0, 30]]); red(H, `s2.${H.ps[3]}`, '4'); cerca(mide(H).vol, (400 + 200 + Q * 16) * 10, 'rincón');
  const I = hoja(), a = en(I, 's2.top', (c) => disco(c, 20, 10, 4), { op: 'cut', to: '-10' }); mide(I); red(I, `s2.top|${a.id}.${a.ci}`, '1', 'chamfer'); cerca(mide(I).vol, 8000 - 160 * pi - pi * (16 + 20 + 25) / 3 + 16 * pi, 'avellanado', 1e-5);
}
{ // justo en el límite, donde una cara desaparece y el redondeo del núcleo falla: se hace exacto, sin caras de más
  const caso = (m, ids, r, vol, caras, op, P) => { const H = hoja(P); mide(H); const id = red(H, ids(H), r, op), s = mide(H); cerca(s.vol, vol, m, 1e-6); assert.equal(Object.keys(s.partes.caras).length, caras, m); assert.ok(s.partes.caras[`${id}.e1`], m); return s; }, v = (i) => (H) => `s2.${H.ps[i]}`;
  assert.equal(caso('el radio es el espesor', (H) => L(H, 0), '10', 8000 - Q * 100 * 40, 6).partes.caras['s2.l6'], undefined);
  caso('un chaflán también', (H) => L(H, 0), '10', 8000 - 50 * 40, 6, 'chamfer');
  caso('punta redonda completa', (H) => [v(1)(H), v(2)(H)], '10', 8000 - 2 * Q * 1000, 7);
  caso('dos que se encuentran en medio', (H) => [L(H, 0), L(H, 0, 'base')], '5', 8000 - 2 * Q * 25 * 40, 7);
  caso('un rincón se llena', v(3), '10', (400 + 100 + Q * 100) * 10, 8, 'fillet', [[0, 0], [40, 0], [40, 10], [10, 10], [10, 20], [0, 20]]);
  { const H = hoja(), id = red(H, L(H, 0), '10.01'); assert.throws(() => mideSin(H), /no cabe/); paso(H, id).r = '10'; cerca(mide(H).vol, 8000 - Q * 4000, 'vuelve a caber'); } // ni un poco más
  { const H = hoja([[0, 0], [60, 0], [60, 60], [0, 60]]); red(H, [0, 1, 2, 3].map((i) => v(i)(H)), '15'); mide(H); red(H, aristaPara3d(H.M, 'Caja', L(H, 0)), '10'); const s = mide(H); // una placa de puntas redondas, con todo su borde
    cerca(s.vol, (3600 - 4 * Q * 225) * 10 - Q * 100 * 120 - 2 * pi * (15 * Q * 100 - 1000 * (5 / 6 - pi / 4)), 'placa'); assert.ok(s.partes.caras['s4.e1']); }
  const d = newDoc(), w = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[w].model], s = agregaCroquis(d, M, 'frontal', '0'), q = disco(M.steps[0].doc, 0, 0, 10), H = { d, M }; agregaExtrusion(M, { body: 'Caja', sketch: s, region: q.h, to: '15' }); red(H, `s2.${q.ci}|s2.top`, '10'); cerca(mide(H).vol, 500 * pi + 2000 * pi / 3, 'una cúpula');
}
{ // no cabe: avisa, dice qué paso es y queda la pieza de antes
  const H = hoja(), id = red(H, L(H, 0), '30'); let e; try { resuelve(OC, cuerpo(H).receta); } catch (x) { e = x; } assert.match(e.message, /no cabe/); assert.equal(e.paso, id); assert.ok(antesDe(OC, cuerpo(H).receta, id).t.length); paso(H, id).r = '2'; assert.ok(mide(H).vol < 8000, 'el núcleo sigue sirviendo');
  for (const [r, m] of [['0', /mayor que cero/], ['-1', /mayor que cero/], ["3'deg", null]]) if (m) { paso(H, id).r = r; assert.match(textVars(H.d).cuerpos.get('Caja').error, m); }
}
{ // falta la arista: dice cuál, con su nombre
  const H = hoja(); mide(H); const f = L(H, 0), n = au(H, f), a = en(H, 's2.top', (c) => pol(c, [[-5, -5], [45, -5], [45, 5], [-5, 5]]), { op: 'cut', to: '-10' }); red(H, f); let e; try { mideSin(H); } catch (x) { e = x; } assert.match(e.message, /La arista «.*» ya no está/); assert.match(avisoCon3d(H.M, 'Caja', e.message), new RegExp(`La arista «${n.replace('.', '\\.')} \\(Ext1\\.C1–Ext1\\.top\\)» ya no está`)); assert.ok(a);
}
function mideSin(H) { return resuelve(OC, { ...cuerpo(H).receta, vista: false }); }
{ // va en su lugar: lo que se agrega después no se redondea, y una división va después y parte su cara
  const H = hoja(), id = red(H, L(H, 0)), a = en(H, 's2.top', (c) => pol(c, [[10, -5], [30, -5], [30, 25], [10, 25]]), { op: 'split', to: '-10' }), r = mide(H); cerca(r.vol, 8000 - Q * 160, 'dividida'); cerca(r.partes.regiones[`${a.id}.R1`][0], 4000 - Q * 80, 'la región'); cerca(r.partes.caras[`${a.id}.${id}-e1`][0], pi * 20, 'la parte de adentro');
  // después de dividir, se toca la mitad de una arista y se redondea entera; la de la pared, no
  const B = `s2.${H.ls[2]}`, toca = Object.keys(r.partes.aristas).filter((x) => x.includes(`${a.id}.s2-${H.ls[2]}`) && x.includes(`${a.id}.s2-top`)); assert.equal(toca.length, 1); assert.deepEqual(aristaPara3d(H.M, 'Caja', toca[0]), [`${B}|s2.top`]); red(H, aristaPara3d(H.M, 'Caja', toca[0])); cerca(mide(H).vol, 8000 - 2 * Q * 160, 'los dos lados');
  for (const x of Object.keys(r.partes.aristas).filter((q) => q.split('|').some((f) => f.startsWith(`${a.id}.${a.ls[1]}`)))) assert.throws(() => aristaPara3d(H.M, 'Caja', x), /división/);
  assert.throws(() => aristaPara3d(H.M, 'Caja', `s2.top|${id}.e1`, id), /posterior/);
}
{ // dos caras unidas al final: la arista que se toca son las dos de antes
  const H = hoja([[0, 0], [15, 0], [40, 0], [40, 20], [0, 20]]); mide(H); agregaJunta(H.M, 'Caja', [`s2.${H.ls[0]}`, `s2.${H.ls[1]}`]); const r = mide(H), una = Object.entries(r.partes.aristas).find(([x, q]) => x === L(H, 0) && Math.abs(q[0] - 40) < 1e-6); assert.ok(una); const ids = aristaPara3d(H.M, 'Caja', una[0]); assert.deepEqual(ids, [L(H, 0), L(H, 1)]); red(H, ids); cerca(mide(H).vol, 8000 - Q * 160, 'toda la arista');
}
{ // cambiar las aristas no corre los números, y borrar lo de abajo quita solo lo suyo
  const H = hoja(), id = red(H, [L(H, 0), L(H, 1), L(H, 2)]); mide(H); ponAristas3d(paso(H, id), [L(H, 1), L(H, 3)]); assert.deepEqual(paso(H, id).edges, { e2: L(H, 1), e4: L(H, 3) }); mide(H); assert.deepEqual([au(H, `${id}.e2`).slice(5), au(H, `${id}.e4`).slice(5)], ['C2', 'C5'].map((x) => x === 'C5' ? au(H, `${id}.e4`).slice(5) : x)); assert.ok(!['C1', 'C2', 'C3'].includes(au(H, `${id}.e4`).slice(5)));
  const a = en(H, 's2.top', (c) => pol(c, [[10, 5], [30, 5], [30, 15], [10, 15]]), { op: 'join', to: '5' }); mide(H); const top = `${a.id}.${a.ls[0]}|${a.id}.top`, k = red(H, top, '1'), j = red(H, [top, L(H, 2, 'base')], '0.5'); assert.ok(dependen3d(H.M, a.id).has(k)); assert.ok(!dependen3d(H.M, a.id).has(j)); quitaPaso3d(H.M, a.id); assert.ok(!paso(H, k)); assert.deepEqual(Object.values(paso(H, j).edges), [L(H, 2, 'base')]); mide(H);
}
{ // pasar de redondeo a chaflán, un nombre para su cara, y una variable en la medida
  const H = hoja(), id = red(H, L(H, 0), 'R'); texto(H.d, 300, '$R:2$'); H.caja.names = { [`${id}.e1`]: 'Curva' }; const w = texto(H.d, -300, '$w:Caja.Curva.area$'); cerca(mide(H).vol, 8000 - Q * 160, 'R'); cerca(textVars(H.d).vals.w.v * 1e6, pi * 40, 'con nombre'); assert.equal(partes3d(H.M, H.caja).find((p) => p.nombre === 'Curva').k, 'cara'); assert.ok(w);
  cambiaOp3d(H.M, paso(H, id), 'chamfer', 'Caja'); cerca(mide(H).vol, 8000 - 80, 'chaflán'); assert.equal(au(H, `${id}.e1`), 'Cha1.C1'); paso(H, id).r = '1.5'; setDocDecimal(H.d, ',', true); assert.equal(typeof paso(H, id).r, 'string');
}
{ // un croquis posterior ve la arista original, y el plano de la cara redondeada sigue
  const H = hoja(); red(H, L(H, 0)); mide(H); const s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.caja, 's2.top', {})); assert.deepEqual(plano3d(H.d, H.M, paso(H, s), {}).o, [0, 0, 10]); assert.equal(aristaCorta(H.M, 'Caja', L(H, 0)).includes('Ext1.C1–Ext1.top'), true);
}
console.log('redondeos3d: ok');
