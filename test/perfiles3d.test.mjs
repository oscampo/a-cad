// Una operación con varios perfiles y «Crear sólido» desde líneas, con el núcleo de verdad: volúmenes y áreas exactos, nombres, y qué pasa al editar el croquis.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { agregaVentana3d, agregaExtrusion, agregaRedondeo, cadenas3d, cadenaDe3d, sinSolido3d, nombreCuerpo, esVolumen, guarda3d, auto3d, numera3d, salida3d, cara3d, conAristas, formulasCuerpo } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara, poneCroquis } from '../src/croquis3d.js';
import { resuelve } from '../src/solido.js';
await initSolver?.();
const OC = await iniciar(), pi = Math.PI, cerca = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e * Math.max(1, Math.abs(b)), `${m}: ${a} ≠ ${b}`);
const pol = (c, Q, llena = true) => { const ps = Q.map(([x, y]) => addPoint(c, x, y)), n = llena ? Q.length : Q.length - 1, ls = Array.from({ length: n }, (_, i) => { const id = nextId(c, 'l'); c.lines[id] = { a: ps[i], b: ps[(i + 1) % Q.length] }; return id; }); let h = null; if (llena) { h = nextId(c, 'h'); c.hatches[h] = { ids: ls, kind: 'solid' }; } return { h, ls, ps }; };
const disco = (c, x, y, r) => { const ci = nextId(c, 'c'), h = nextId(c, 'h'); c.circles[ci] = { c: addPoint(c, x, y), r }; c.hatches[h] = { ids: [ci], kind: 'solid' }; return { h, ci }; };
const cons = (c, a, b) => { const id = nextId(c, 'l'); c.lines[id] = { a: addPoint(c, ...a), b: addPoint(c, ...b), ltype: 'constructiva' }; return id; };
const caja = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Un croquis girado. haz(c): dibuja y devuelve { h, … }
function hoja(haz, dat = {}, base = 'frontal') {
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, base, '0'), q = haz(M.steps[0].doc);
  const id = agregaExtrusion(M, { body: 'Eje', sketch: s, region: q.h, to: '10', ...dat }); return { d, M, ...q, id, hace: M.steps.find((p) => p.id === id) };
}
const cuerpo = (H) => textVars(H.d).cuerpos.get('Eje'), mide = (H) => { const c = cuerpo(H); assert.ok(c.receta, c.error); const r = resuelve(OC, { ...c.receta, vista: false }); guarda3d(c.firma, r); numera3d(H.M, () => salida3d(H.d, c.firma)); assert.equal(r.sinOrigen, 0, 'todas las caras tienen origen'); return r; };
const sal = (H) => salida3d(H.d, cuerpo(H).firma), au = (H, id) => auto3d(H.M, 'Eje', id, sal(H)), ar = (r, id) => r.partes.caras[id]?.[0];
const en = (H, cara, haz, dat) => { const s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.hace, cara, {})), q = haz(H.M.steps.find((p) => p.id === s).doc); return { ...q, s, id: agregaExtrusion(H.M, { body: 'Eje', sketch: s, region: q.h, ...dat }) }; };
const falla = (H, re) => { const c = cuerpo(H); assert.ok(!c.receta && re.test(c.error), c.error ?? 'no avisó'); };

const lin = (c, Q) => pol(c, Q, false), L = (lines, solid = false) => ({ lines, solid });
{ // varios rellenos: separados, pegados por un lado (queda uno solo, sin pared), encimados, y tocándose en un punto
  const dos = (A, B) => { const H = hoja((c) => { const a = pol(c, A), b = pol(c, B); return { h: [a.h, b.h], a, b }; }); return [H, mide(H)]; };
  let [H, r] = dos(caja(0, 0, 10, 10), caja(20, 0, 30, 10)); cerca(r.vol, 2000, 'separados'); assert.equal(Object.keys(r.partes.caras).length, 10); assert.equal(r.partes.caras[`${H.id}.top`][1], 2); cerca(ar(r, `${H.id}.top`), 200, 'las dos tapas'); assert.equal(au(H, `${H.id}.${H.b.ls[0]}`), 'Ext1.C5');
  [H, r] = dos(caja(0, 0, 10, 10), caja(10, 0, 30, 10)); cerca(r.vol, 3000, 'pegados'); cerca(r.area, 1400, 'sin pared en medio'); cerca(ar(r, `${H.id}.top`), 300, 'una tapa'); assert.equal(r.partes.caras[`${H.id}.top`][1], 1);
  [H, r] = dos(caja(0, 0, 20, 20), caja(10, 10, 30, 30)); cerca(r.vol, 7000, 'encimados');
  [H, r] = dos(caja(0, 0, 10, 10), caja(10, 10, 20, 20)); cerca(r.vol, 2000, 'en un punto');
  H = hoja((c) => { const a = pol(c, caja(0, 0, 10, 10)), b = disco(c, 30, 5, 5); return { h: [a.h, b.h] }; }); cerca(mide(H).vol, 1000 + 250 * pi, 'con un disco');
}
{ // dos agujeros en una sola operación, y unir dos pernos a la vez
  const H = hoja((c) => pol(c, caja(0, 0, 60, 30))); mide(H); const q = en(H, `${H.id}.top`, (c) => ({ h: [disco(c, 15, 15, 5).h, disco(c, 45, 15, 5).h] }), { op: 'cut', to: '-10' }); cerca(mide(H).vol, 18000 - 500 * pi, 'dos agujeros');
  en(H, `${H.id}.top`, (c) => ({ h: [pol(c, caja(1, 1, 3, 3)).h, pol(c, caja(50, 1, 52, 3)).h] }), { op: 'join', to: '4' }); const r = mide(H); cerca(r.vol, 18000 - 500 * pi + 32, 'dos pernos'); assert.equal(r.partes.caras[`${q.id}.top`], undefined);
  const c1 = Object.keys(r.partes.aristas).find((x) => x.startsWith(`${H.id}.${H.ls[0]}|`) || x.endsWith(`|${H.id}.${H.ls[0]}`)); agregaRedondeo(H.M, 'Eje', 'fillet', [c1], '0.5'); assert.ok(mide(H).vol < r.vol, 'se redondea');
}
{ // crear sólido con un contorno sin relleno: lo mismo que con relleno. Sin eso, las paredes
  const H = hoja((c) => { const q = lin(c, [...caja(0, 0, 20, 10), [0, 0]]); return { ...q, h: L(q.ls, true) }; }), r = mide(H); cerca(r.vol, 2000, 'sólido'); cerca(ar(r, `${H.id}.top`), 200, 'con tapa'); assert.ok(esVolumen(H.hace.region)); assert.equal(nombreCuerpo(H.M.steps[0].doc, H.hace.region), 'Pieza');
  H.hace.region = L(H.ls); const s = mide(H); assert.equal(s.dim, 2); cerca(s.area, 600, 'paredes'); assert.equal(nombreCuerpo(H.M.steps[0].doc, H.hace.region), 'Superficie');
}
{ // un contorno dentro de otro es un hueco, y dentro del hueco, macizo otra vez
  const H = hoja((c) => { const a = lin(c, [...caja(0, 0, 40, 40), [0, 0]]), b = lin(c, [...caja(5, 5, 35, 35), [5, 5]]), ci = nextId(c, 'c'); c.circles[ci] = { c: addPoint(c, 20, 20), r: 5 }; return { h: L([...a.ls, ...b.ls, ci], true) }; }); cerca(mide(H).vol, 10 * (1600 - 900 + 25 * pi), 'anidados');
}
{ // varias cadenas abiertas: una superficie cada una. Una suelta con punto triple avisa
  const H = hoja((c) => { const a = lin(c, [[0, 0], [20, 0], [20, 20]]), b = lin(c, [[40, 0], [40, 30]]); return { h: L([...a.ls, ...b.ls]), a, b }; }), r = mide(H); cerca(r.area, 700, 'dos superficies'); assert.equal(Object.keys(r.partes.caras).length, 3);
  const c = H.M.steps[0].doc; assert.deepEqual(cadenas3d(c, H.h.lines).map((l) => l.length), [2, 1]); assert.deepEqual(cadenaDe3d(c, H.a.ls[0]).sort(), [...H.a.ls].sort()); assert.match(sinSolido3d(c, H.a.ls), /cerrado/);
  H.hace.region = L([H.a.ls[1]]); cerca(mide(H).area, 200, 'solo una línea de la cadena'); H.hace.region = L(H.a.ls, true); falla(H, /cada contorno debe estar cerrado/);
  H.hace.region = L([H.b.ls[0], 'l99']); falla(H, /ya no está en el croquis/); H.hace.region = []; falla(H, /al menos un relleno/);
}
{ // un giro: con las puntas en el eje, la línea abierta cierra un sólido, con la vuelta entera o con una parte
  const Q = (c) => { const q = lin(c, [[0, 0], [20, 0], [20, 30], [0, 30]]); return { ...q, h: L(q.ls, true) }; }, H = hoja(Q, { axis: 'y', to: '360' }); cerca(mide(H).vol, 12000 * pi, 'cilindro'); H.hace.to = '90'; const r = mide(H); cerca(r.vol, 3000 * pi, 'un cuarto'); cerca(ar(r, `${H.id}.top`), 600, 'su tapa');
  const s = sal(H); assert.ok(Object.keys(s.caras).every((x) => !x.includes('cierre'))); H.hace.region = L(H.ls); H.hace.to = '360'; const u = mide(H); assert.equal(u.dim, 2); cerca(u.area, 2000 * pi, 'solo la cáscara');
  const v = hoja((c) => { const q = lin(c, [[10, 0], [20, 0], [20, 20]]); return { ...q, h: L(q.ls, true) }; }, { axis: 'y', to: '360' }); falla(v, /cerrado/); // un vaso no se cierra solo
  const W = hoja((c) => ({ h: [pol(c, caja(10, 0, 15, 5)).h, pol(c, caja(20, 0, 25, 5)).h] }), { axis: 'y', to: '360' }); cerca(mide(W).vol, pi * 5 * (125 + 225), 'dos aros');
  const X = hoja((c) => { const q = pol(c, caja(0, 0, 10, 30)); return { ...q, h: L(q.ls, true), eje: q.ls[3] }; }, { axis: 'y', to: '360' }); X.hace.axis = X.ls[3]; cerca(mide(X).vol, 3000 * pi, 'el eje es una línea del contorno');
}
{ // dividir con dos perfiles
  const H = hoja((c) => pol(c, caja(0, 0, 60, 30))); mide(H); const q = en(H, `${H.id}.top`, (c) => ({ h: [disco(c, 15, 15, 5).h, disco(c, 45, 15, 5).h] }), { op: 'split', to: '-10' }), r = mide(H); cerca(r.vol, 18000, 'no cambia'); cerca(r.partes.regiones[`${q.id}.R1`][0], 500 * pi, 'las dos de adentro');
}
{ // referencias de otro croquis: las de los dos perfiles
  const H = hoja((c) => ({ h: [pol(c, caja(0, 0, 10, 10)).h, disco(c, 30, 5, 5).h] })); mide(H); const s = agregaCroquis(H.d, H.M, 'frontal', '0'), { d } = conAristas(H.d, H.M, H.M.steps.find((p) => p.id === s), {}, { todas: true }); assert.equal(Object.values(d.lines).filter((l) => l.de3d).length, 4); assert.ok(Object.values(d.circles).some((l) => l.de3d));
}
{ // al editar el croquis: partir una línea, alargar la cadena, rehacer un relleno
  const H = hoja((c) => { const q = lin(c, [[0, 0], [20, 0], [20, 20]]); return { ...q, h: L(q.ls) }; }), edita = (f) => { const c = structuredClone(H.M.steps[0].doc); f(c); poneCroquis(H.M, H.M.steps[0].id, c); return mide(H).area; }; cerca(mide(H).area, 400, 'antes');
  cerca(edita((c) => { const m = addPoint(c, 10, 0), l = nextId(c, 'l'); c.lines[l] = { a: m, b: H.ps[1] }; c.lines[H.ls[0]].b = m; }), 400, 'partida'); assert.equal(H.hace.region.lines.length, 3);
  cerca(edita((c) => { const l = nextId(c, 'l'); c.lines[l] = { a: H.ps[2], b: addPoint(c, 0, 20) }; }), 600, 'alargada');
  cerca(edita((c) => lin(c, [[50, 0], [50, 9]])), 600, 'otra cadena no entra sola');
  const P = hoja((c) => { const q = lin(c, [[0, 0], [20, 0], [20, 20]]); return { ...q, h: L([q.ls[0]]) }; }); const c = structuredClone(P.M.steps[0].doc), m = addPoint(c, 10, 0), l = nextId(c, 'l'); c.lines[l] = { a: m, b: P.ps[1] }; c.lines[P.ls[0]].b = m; poneCroquis(P.M, P.M.steps[0].id, c); cerca(mide(P).area, 200, 'una sola, partida');
  const R = hoja((c) => { const a = pol(c, caja(0, 0, 10, 10)), b = pol(c, caja(20, 0, 30, 10)); return { h: [a.h, b.h], a }; }), e = structuredClone(R.M.steps[0].doc), viejo = e.hatches[R.h[0]]; delete e.hatches[R.h[0]]; e.hatches.h77 = viejo; poneCroquis(R.M, R.M.steps[0].id, e); assert.deepEqual(R.hace.region, ['h77', R.h[1]]); cerca(mide(R).vol, 2000, 'relleno rehecho');
}
console.log('ok  varios perfiles y «Crear sólido»');
