// Revolución con el núcleo de verdad: volúmenes exactos, ejes, ángulos, nombres, operaciones con otras piezas, croquis en sus caras y aristas de referencia.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { agregaVentana3d, agregaExtrusion, agregaRedondeo, cambiaOp3d, ejePropuesto, ejesDe3d, guarda3d, auto3d, numera3d, salida3d, cara3d, conAristas, formulasCuerpo } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara } from '../src/croquis3d.js';
import { giraPlano } from '../src/aristas3d.js';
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
  const id = agregaExtrusion(M, { body: 'Eje', sketch: s, region: q.h, axis: q.eje ?? 'y', to: '360', ...dat }); return { d, M, ...q, id, hace: M.steps.find((p) => p.id === id) };
}
const cuerpo = (H) => textVars(H.d).cuerpos.get('Eje'), mide = (H) => { const c = cuerpo(H); assert.ok(c.receta, c.error); const r = resuelve(OC, { ...c.receta, vista: false }); guarda3d(c.firma, r); numera3d(H.M, () => salida3d(H.d, c.firma)); assert.equal(r.sinOrigen, 0, 'todas las caras tienen origen'); return r; };
const sal = (H) => salida3d(H.d, cuerpo(H).firma), au = (H, id) => auto3d(H.M, 'Eje', id, sal(H)), ar = (r, id) => r.partes.caras[id]?.[0];
const en = (H, cara, haz, dat) => { const s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.hace, cara, {})), q = haz(H.M.steps.find((p) => p.id === s).doc); return { ...q, s, id: agregaExtrusion(H.M, { body: 'Eje', sketch: s, region: q.h, ...dat }) }; };
const falla = (H, re) => { const c = cuerpo(H); assert.ok(!c.receta && re.test(c.error), c.error ?? 'no avisó'); };

{ // un aro: volumen, áreas y nombres
  const H = hoja((c) => pol(c, caja(10, 0, 20, 30))), r = mide(H), [b, e, t, i] = H.ls.map((l) => `${H.id}.${l}`);
  cerca(r.vol, 9000 * pi, 'aro'); cerca(ar(r, b), 300 * pi, 'abajo'); cerca(ar(r, e), 1200 * pi, 'afuera'); cerca(ar(r, t), 300 * pi, 'arriba'); cerca(ar(r, i), 600 * pi, 'adentro');
  assert.equal(au(H, e), 'Rev1.C2'); assert.equal(ar(r, `${H.id}.top`), undefined); cerca(r.partes.aristas[`${H.id}.${H.ps[1]}`][0], 40 * pi, 'el aro de una esquina');
  const t2 = nextId(H.d, 't'); H.d.texts[t2] = { pt: addPoint(H.d, 0, -300), h: 5, text: '$q:Eje.Rev1.C2.area$' }; const v = textVars(H.d); assert.deepEqual([...v.errs], []); cerca(v.vals.q.v * 1e6, 1200 * pi, 'en la hoja');
}
{ // un lado sobre el eje: un cilindro macizo. Esa línea no barre nada y no gasta número
  const H = hoja((c) => pol(c, caja(0, 0, 10, 30))), r = mide(H); cerca(r.vol, 3000 * pi, 'cilindro'); assert.equal(Object.keys(r.partes.caras).length, 3); assert.equal(au(H, `${H.id}.${H.ls[2]}`), 'Rev1.C3'); assert.equal(H.hace.num.C[H.ls[3]], undefined);
  const E = hoja((c) => { const q = pol(c, [[0, 0], [10, 0], [0, 20]]); return { ...q, eje: q.ls[2] }; }), s = mide(E); cerca(s.vol, 2000 * pi / 3, 'un cono alrededor de su propio lado');
}
{ // una parte de la vuelta: base y top. Hacia dónde va, desde dónde y con qué unidad
  const Q = (c) => pol(c, caja(10, 0, 20, 30)), H = hoja(Q, { to: '90' }), r = mide(H); cerca(r.vol, 2250 * pi, 'un cuarto'); cerca(ar(r, `${H.id}.base`), 300, 'base'); cerca(ar(r, `${H.id}.top`), 300, 'top');
  const nb = cara3d(H.d, H.M, H.hace, `${H.id}.base`, {}).n, nt = cara3d(H.d, H.M, H.hace, `${H.id}.top`, {}).n; // gira de x hacia -z: la base mira a +z y la otra, a -x
  [[nb, [0, 0, 1]], [nt, [-1, 0, 0]]].forEach(([n, m]) => n.forEach((x, i) => cerca(x, m[i], 'normal')));
  for (const [from, to] of [['30', '120'], ['-45', '45'], ['90', '0'], ["0'deg", "pi/2'rad"], ['270', '360']]) cerca(mide(hoja(Q, { from, to })).vol, 2250 * pi, `${from} a ${to}`);
  cerca(mide(hoja(Q, { from: '90', to: '450' })).vol, 9000 * pi, 'una vuelta desde 90'); cerca(mide(hoja(Q, { to: '-360' })).vol, 9000 * pi, 'una vuelta al revés'); cerca(mide(hoja(Q, { to: '270' })).vol, 6750 * pi, 'tres cuartos');
}
{ // el eje: una constructiva inclinada, el del croquis, otro plano, una rosca y un hueco
  const H = hoja((c) => ({ ...disco(c, 30, 0, 5), eje: cons(c, [0, -20], [0, 20]) })), r = mide(H); cerca(r.vol, 2 * pi * pi * 30 * 25, 'rosca'); assert.equal(Object.keys(r.partes.caras).length, 1);
  cerca(mide(hoja((c) => ({ ...disco(c, 20, 0, 5), eje: cons(c, [0, 0], [30, 30]) }))).vol, 2 * pi * pi * 20 / Math.SQRT2 * 25, 'eje inclinado');
  for (const base of ['superior', 'lateral']) cerca(mide(hoja((c) => pol(c, caja(0, 5, 30, 8)), { axis: 'x', to: '180' }, base)).vol, pi * (64 - 25) * 30 / 2, base);
  const G = hoja((c) => { const q = pol(c, caja(10, 0, 30, 20)), ci = disco(c, 20, 10, 4); c.hatches[q.h].ids.push(ci.ci); return { ...q, ci: ci.ci }; }), g = mide(G); cerca(g.vol, pi * (900 - 100) * 20 - 2 * pi * 20 * 16 * pi, 'con un hueco'); cerca(ar(g, `${G.id}.${G.ci}`), 4 * pi * pi * 20 * 4, 'la pared del hueco');
}
{ // un contorno que se toca en un punto: dos aros de sección triangular
  const H = hoja((c) => { const P = [[10, 0], [20, 0], [15, 5], [20, 10], [10, 10], [15, 5]].map(([x, y]) => addPoint(c, x, y)), ls = P.map((p, i) => { const id = nextId(c, 'l'); c.lines[id] = { a: p, b: P[(i + 1) % 6] }; return id; }), h = nextId(c, 'h'); c.hatches[h] = { ids: ls, kind: 'solid' }; return { h, ls }; }), r = mide(H); cerca(r.vol, 2 * 2 * pi * 15 * 25, 'dos triángulos'); assert.equal(Object.keys(r.partes.caras).length, 6);
}
{ // sin relleno: una superficie. Sus bordes tienen nombre también en una vuelta parcial, y la línea del eje no estorba
  const H = hoja((c) => pol(c, [[10, 0], [10, 30]], false)), r = mide(H); assert.equal(r.dim, 2); cerca(r.area, 600 * pi, 'una pared');
  const C = hoja((c) => { const q = pol(c, [[0, 0], [30, 40]], false), e = nextId(c, 'l'); c.lines[e] = { a: addPoint(c, 0, 0), b: addPoint(c, 0, 50) }; return { ...q, eje: e }; }), s = mide(C); cerca(s.area, pi * 30 * 50, 'un cono, con una línea normal de eje');
  const P = hoja((c) => pol(c, [[10, 0], [10, 30]], false), { to: '90' }), p = mide(P); cerca(p.area, 150 * pi, 'un cuarto'); for (const e of ['base', 'top']) cerca(p.partes.aristas[[`${P.id}.${P.ls[0]}`, `${P.id}.${e}`].sort().join('|')][0], 30, `borde ${e}`);
}
{ // avisos
  const Q = (c) => pol(c, caja(10, 0, 20, 30)); falla(hoja(Q, { to: '0' }), /no puede ser cero/); falla(hoja(Q, { to: '400' }), /una vuelta como máximo/); falla(hoja(Q, { to: "3'mm" }), /debe ser un ángulo/);
  falla(hoja((c) => pol(c, caja(-5, 0, 20, 30))), /cruza el eje/); const H = hoja((c) => ({ ...pol(c, caja(10, 0, 20, 30)), eje: cons(c, [0, 0], [0, 9]) })); delete H.M.steps[0].doc.lines[H.eje]; falla(H, /eje ya no está/);
}
{ // el eje que se propone
  const c = newDoc(), q = pol(c, caja(10, 0, 20, 30)); assert.equal(ejePropuesto(c, q.h), 'y'); assert.equal(ejePropuesto(c, q.h, q.ls[1]), q.ls[1]); const k = cons(c, [0, 0], [0, 9]); assert.equal(ejePropuesto(c, q.h), k); assert.equal(ejesDe3d(c)[0], k);
  const a = newDoc(), b = pol(a, caja(-5, 2, 20, 30)); assert.equal(ejePropuesto(a, b.h), 'x', 'el vertical lo cruza'); const e = newDoc(), f = pol(e, caja(-5, -2, 20, 30)); assert.ok(f.ls.includes(ejePropuesto(e, f.h)), 'los dos lo cruzan: un lado');
}
{ // operaciones: una garganta que se resta, un resalte que se une, y croquis en sus caras planas
  const H = hoja((c) => pol(c, caja(0, 0, 20, 50))), g = agregaCroquis(H.d, H.M, 'frontal', '0'), q = pol(H.M.steps.at(-1).doc, caja(15, 20, 25, 30)), id = agregaExtrusion(H.M, { body: 'Eje', sketch: g, region: q.h, axis: 'y', to: '360', op: 'cut' });
  let r = mide(H); cerca(r.vol, 20000 * pi - 1750 * pi, 'garganta'); assert.equal(au(H, `${id}.${q.ls[3]}`), 'Rev2.C4'); cerca(ar(r, `${id}.${q.ls[3]}`), 300 * pi, 'su fondo');
  const arriba = `${H.id}.${H.ls[2]}`, n = cara3d(H.d, H.M, H.hace, arriba, {}).n; assert.deepEqual(n.map((x) => Math.round(x)), [0, 1, 0]); assert.deepEqual(cara3d(H.d, H.M, H.hace, `${H.id}.${H.ls[0]}`, {}).n.map((x) => Math.round(x) + 0), [0, -1, 0]);
  const t = en(H, arriba, (c) => disco(c, 0, 0, 8), { to: '10', op: 'join' }); r = mide(H); cerca(r.vol, 18250 * pi + 640 * pi, 'un muñón encima'); assert.equal(au(H, `${t.id}.top`), 'Ext1.top');
  const k = en(H, arriba, (c) => disco(c, 14, 0, 2), { to: '-5', op: 'cut' }); cerca(mide(H).vol, 18870 * pi, 'un agujero al lado'); const f = cara3d(H.d, H.M, H.M.steps.find((p) => p.id === id), `${id}.${q.ls[0]}`, {}).n; assert.equal(Math.round(f[1]), 1, 'el flanco de abajo de la garganta mira hacia arriba');
  assert.throws(() => cara3d(H.d, H.M, H.hace, `${H.id}.${H.ls[1]}`, {}), /curva/); assert.throws(() => cara3d(H.d, H.M, H.hace, `${H.id}.top`, {}), /ya no está/); assert.ok(k.id);
  const R = hoja((c) => pol(c, caja(0, 0, 20, 50))), red = agregaRedondeo(R.M, 'Eje', 'fillet', [`${R.id}.${R.ps[2]}`], '5'), s = mide(R), quita = 25 * (1 - pi / 4); // el volumen que quita: su área por el camino de su centro (Pappus)
cerca(ar(s, `${red}.e1`), 2 * pi * (15 * 5 * pi / 2 + 25), 'un redondeo en su borde', 1e-5); cerca(s.vol, 20000 * pi - 2 * pi * (20 - 5 * (10 - 3 * pi) / (12 - 3 * pi)) * quita, 'y su volumen');
}
{ // un croquis en la cara de una vuelta parcial
  const H = hoja((c) => pol(c, caja(10, 0, 30, 20)), { to: '90' }), v0 = mide(H).vol; en(H, `${H.id}.base`, (c) => disco(c, 20, 10, 3), { to: '5', op: 'join' }); const a = mide(H).vol; cerca(a - v0, 45 * pi, 'en la base');
  const c3 = cara3d(H.d, H.M, H.hace, `${H.id}.top`, {}); en(H, `${H.id}.top`, (c) => { const p = H.M.steps.at(-1).plane; assert.equal(p.face, `${H.id}.top`); return disco(c, 0, 10, 3); }, { to: '5' }); H.M.steps.at(-1).body = 'Otra'; assert.ok(c3.c);
}
{ // dividir con un giro: adentro y afuera. También con una superficie, a la izquierda y a la derecha de la línea
  const H = hoja((c) => pol(c, caja(0, 0, 20, 50))), s = agregaCroquis(H.d, H.M, 'frontal', '0'), q = pol(H.M.steps.at(-1).doc, caja(0, -5, 8, 60)), id = agregaExtrusion(H.M, { body: 'Eje', sketch: s, region: q.h, axis: 'y', to: '360', op: 'split' }), r = mide(H);
  cerca(r.partes.regiones[`${id}.R1`][0], 3200 * pi, 'adentro'); cerca(r.partes.regiones[`${id}.R2`][0], 16800 * pi, 'afuera'); assert.equal(auto3d(H.M, 'Eje', `${id}.R1`), 'Div1.R1');
  const p = H.M.steps.find((x) => x.id === id); p.to = '90'; const k = mide(H); cerca(k.partes.regiones[`${id}.R1`][0], 800 * pi, 'un sector'); p.from = '30'; p.to = '-60'; cerca(mide(H).partes.regiones[`${id}.R1`][0], 800 * pi, 'al revés');
  const I = hoja((c) => pol(c, caja(0, 0, 20, 50))), t = agregaCroquis(I.d, I.M, 'frontal', '0'), w = pol(I.M.steps.at(-1).doc, [[0, 10], [25, 30]], false), j = agregaExtrusion(I.M, { body: 'Eje', sketch: t, region: null, axis: 'y', to: '360', op: 'split' }), z = mide(I); cerca(z.partes.regiones[`${j}.R1`][0], pi * 400 * 40 - 2 / 3 * pi * 400 * 16, 'sobre el cono'); cerca(z.partes.regiones[`${j}.R1`][0] + z.partes.regiones[`${j}.R2`][0], 20000 * pi, 'suman'); assert.ok(w.ls);
}
{ // las aristas del giro en un croquis posterior: de lado, su contorno; de frente, sus aros
  const H = hoja((c) => pol(c, [[0, 0], [20, 0], [20, 30], [12, 30], [12, 50], [0, 50]])), v = (base) => { const s = agregaCroquis(H.d, H.M, base, '0'), P = H.M.steps.at(-1); return conAristas(H.d, H.M, P, {}, { todas: true }).d; };
  const f = v('frontal'), seg = (a, b) => Object.values(f.lines).some((l) => { const P = [l.a, l.b].map((i) => [f.pts[i].x, f.pts[i].y].map((x) => Math.round(x * 1e6) / 1e6 + 0).join()).sort().join(' '); return P === [a, b].map(String).sort().join(' '); });
  for (const [a, b] of [[[20, 0], [20, 30]], [[-20, 0], [-20, 30]], [[-20, 30], [20, 30]], [[12, 30], [12, 50]], [[-12, 50], [12, 50]]]) assert.ok(seg(a, b), `${a} a ${b}`); assert.equal(Object.keys(f.circles).length, 0);
  const t = v('superior'); assert.deepEqual(Object.values(t.circles).map((c) => c.r).sort((a, b) => a - b), [12, 20]); const de = Object.values(t.circles).find((c) => c.r === 20).de3d; assert.ok([1, 2].some((i) => de === `${H.id}.${H.ps[i]}`), de);
  const P = hoja((c) => pol(c, caja(10, 0, 20, 30)), { to: '90' }), s = agregaCroquis(P.d, P.M, 'superior', '0'), u = conAristas(P.d, P.M, P.M.steps.at(-1), {}, { todas: true }).d; assert.equal(Object.keys(u.arcs).length, 2); assert.ok(s);
  for (const a of Object.values(u.arcs)) { const q = (i) => [u.pts[i].x, u.pts[i].y], [x, y] = [q(a.a), q(a.b)]; cerca(x[0] * y[1] - x[1] * y[0], a.r * a.r, 'un cuarto, en contra del reloj'); }
}
{ // una fórmula en el ángulo cuenta como suya; y pasar de operación lo numera en la otra pieza
  const H = hoja((c) => pol(c, caja(10, 0, 20, 30)), { to: 'A' }); assert.ok(formulasCuerpo(H.M, H.hace).includes('A'));
  const g = giraPlano({ o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0] }, [[5, 0], [5, 1]], pi / 2); [[g.o, [5, 0, 5]], [g.x, [0, 0, -1]], [g.y, [0, 1, 0]]].forEach(([a, b]) => a.forEach((q, i) => cerca(q, b[i], 'plano girado')));
  const I = hoja((c) => pol(c, caja(0, 0, 20, 50))), s = agregaCroquis(I.d, I.M, 'frontal', '0'), q = pol(I.M.steps.at(-1).doc, caja(0, 40, 10, 60)), id = agregaExtrusion(I.M, { body: 'Otra', sketch: s, region: q.h, axis: 'y', to: '360' }), p = I.M.steps.find((x) => x.id === id); assert.equal(p.n, 1); cambiaOp3d(I.M, p, 'join', 'Eje'); assert.equal(p.n, 2); cerca(mide(I).vol, 21000 * pi, 'unidas');
}
console.log('giro3d ok');
