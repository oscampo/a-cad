// Relleno 3D con el núcleo de verdad: contornos planos y alabeados que pasan por varios croquis, superficies entre contornos y superficies que cierran un sólido.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars, sigueNombres3d, cambiaMedidas3d, renameTextVar } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { agregaVentana3d, agregaSuperficie, agregaRedondeo, esMacizo3d, guarda3d, numera3d, auto3d, salida3d, croquis3d, quitaPaso3d, cierraSolido3d, noCierra3d, sueltos3d, formulasCuerpo } from '../src/modelo3d.js';
import { agregaCroquis, bucleDe, curvasDe, poneCroquis, puntosDe } from '../src/croquis3d.js';
import { resuelve, puentes } from '../src/solido.js';
await initSolver?.();
const OC = await iniciar(), cerca = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e * Math.max(1, Math.abs(b)), `${m}: ${a} ≠ ${b}`);
const nueva = () => { const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }); return { d, M: d.models3d[d.windows3d[v].model] }; };
// Un croquis en un plano, con una cadena de líneas: { s, ls, ps }
function traza(H, base, dist, Q, cierra = false) {
  const s = agregaCroquis(H.d, H.M, base, dist), c = H.M.steps.at(-1).doc, ps = Q.map(([x, y]) => addPoint(c, x, y)), ls = ps.slice(0, cierra ? undefined : -1).map((a, i) => { const id = nextId(c, 'l'); c.lines[id] = { a, b: ps[(i + 1) % ps.length] }; return id; });
  return { s, c, ls, ps, todo: { s, lines: ls }, p: (i) => ({ s, p: ps[i] }) };
}
const cuerpo = (H, n = 'S') => textVars(H.d).cuerpos.get(n), mide = (H, n = 'S') => { const c = cuerpo(H, n); assert.ok(c.receta, c.error); const r = resuelve(OC, { ...c.receta, vista: false }); guarda3d(c.firma, r); numera3d(H.M, () => salida3d(H.d, c.firma)); assert.equal(r.sinOrigen, 0); return r; };
const falla = (H, re) => { const c = cuerpo(H); assert.ok(!c.receta && re.test(c.error), c.error ?? 'no avisó'); }, rompe = (H, re) => assert.throws(() => resuelve(OC, cuerpo(H).receta), re);
const bordes = (H) => H.M.steps.filter((p) => p.type === 'sketch').map((s) => { const c = croquis3d(H.d, H.M, s, {}); return { id: s.id, lineas: curvasDe(c.doc, c.plano, true), puntos: puntosDe(c.doc, c.plano) }; });
const rell = (H, items, mas = {}) => agregaSuperficie(H.M, { body: 'S', items, ...mas });
// El área de la reglada entre dos rectas
const reglada = (a, b, c, d, n = 400) => { const f = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t); let s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = (i + 0.5) / n, v = (j + 0.5) / n, U = f(b.map((x, k) => x - a[k]), d.map((x, k) => x - c[k]), v), V = f(a, b, u).map((x, k) => f(c, d, u)[k] - x); s += Math.hypot(U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]); } return s / n / n; };

{ // un bucle que pasa por cuatro croquis: lo encuentra desde cualquiera de sus líneas, y la superficie es la reglada exacta
  const H = nueva(), a = traza(H, 'frontal', '0', [[0, 0], [40, 0]]), b = traza(H, 'frontal', '30', [[0, 0], [40, 20]]), c = traza(H, 'lateral', '0', [[0, 0], [30, 0]]), e = traza(H, 'lateral', '40', [[0, 0], [30, 20]]);
  const z = bordes(H).find((q) => q.id === c.s).lineas[0][1].at(-1)[2], B = bordes(H); assert.ok(Math.abs(Math.abs(z) - 30) < 1e-9);
  if (z < 0) for (const q of [c, e]) for (const p of q.ps) q.c.pts[p].x *= -1;
  for (const q of [a, b, c, e]) { const r = bucleDe(bordes(H), q.s, q.ls[0]); assert.ok(r.cerrado, 'cerrado'); assert.equal(r.items.length, 4); } assert.equal(B.length, 4);
  const id = rell(H, bucleDe(bordes(H), a.s, a.ls[0]).items, { cerrado: true }), r = mide(H), A = reglada([0, 0, 0], [40, 0, 0], [0, 0, 30], [40, 20, 30]); assert.equal(r.dim, 2); cerca(r.area, A, 'reglada', 1e-5);
  assert.equal(auto3d(H.M, 'S', `${id}.t1`, salida3d(H.d, cuerpo(H).firma)), 'Sup1.C1'); assert.equal(Object.keys(r.partes.aristas).length, 4); assert.deepEqual(sueltos3d(H.M), []);
  // en otro orden es el mismo contorno, y con las cuatro esquinas también
  H.M.steps.at(-1).items = [a, b, e, c].map((q) => q.todo); cerca(mide(H).area, A, 'en otro orden', 1e-5);
  H.M.steps.at(-1).items = [a.p(0), a.p(1), b.p(1), b.p(0)]; delete H.M.steps.at(-1).cerrado; cerca(mide(H).area, A, 'por sus esquinas', 1e-5);
  H.M.steps.at(-1).items = [a.todo, b.todo]; cerca(mide(H).area, A, 'dos lados', 1e-5);
  // si el contorno cerrado se abre, avisa en vez de taparlo
  H.M.steps.at(-1).items = [a, e, b, c].map((q) => q.todo); H.M.steps.at(-1).cerrado = true; b.c.pts[b.ps[1]].y = 25; falla(H, /se abrió/);
  // las medidas de sus croquis cuentan como suyas, y sin uno de ellos no hay superficie
  quitaPaso3d(H.M, b.s); assert.equal(H.M.steps.some((p) => p.type === 'surface'), false);
}
{ // un contorno plano, y lo que no se puede rellenar
  const H = nueva(), a = traza(H, 'frontal', '0', [[0, 0], [40, 0], [40, 30], [0, 30]], true); assert.deepEqual(bucleDe(bordes(H), a.s, a.ls[2]), { items: [{ s: a.s, lines: [a.ls[2], a.ls[3], a.ls[0], a.ls[1]] }], cerrado: true });
  rell(H, [a.todo]); cerca(mide(H).area, 1200, 'plano'); const p = H.M.steps.at(-1);
  for (const [items, re] of [[[], /Elige/], [[a.p(0), a.p(2)], /tres lados/], [[a.todo, a.p(0)], /ya está cerrado/], [[{ s: a.s, lines: [a.ls[0]] }], /tres lados/], [[{ s: a.s, p: 'p999' }], /ya no está/], [[{ s: a.s, lines: ['l999'] }], /ya no está/], [[{ s: a.s, lines: [a.ls[0], a.ls[2]] }], /una sola cadena/]]) { p.items = items; falla(H, re); }
  p.items = [a.p(0), a.p(2), a.p(1), a.p(3)]; rompe(H, /se cruzan/); p.items = [a.p(0), a.p(1), a.p(2)]; cerca(mide(H).area, 600, 'triángulo');
}
{ // un punto donde se encuentran tres líneas no dice por dónde seguir
  const H = nueva(), a = traza(H, 'frontal', '0', [[0, 0], [40, 0], [40, 30], [0, 30]], true), b = traza(H, 'lateral', '0', [[0, 0], [10, 0]]), r = bucleDe(bordes(H), a.s, a.ls[1]); assert.ok(b && !r.cerrado); assert.equal(r.items.flatMap((q) => q.lines).length, 4);
}
{ // entre contornos: una tolva, abierta y sólida, con una fórmula. Un punto en la punta da una pirámide
  const H = nueva(), q = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]]; H.d.texts.t1 = { pt: addPoint(H.d, 0, 300), h: 5, text: '$H:30$' };
  const a = traza(H, 'superior', '0', q(10), true), b = traza(H, 'superior', 'H', q(20), true), c = traza(H, 'superior', '60', [[0, 0], [1, 0]]), id = rell(H, [a.todo, b.todo], { entre: true }), p = H.M.steps.at(-1);
  cerca(mide(H).area, 4 * 30 * Math.sqrt(1000), 'tolva abierta'); assert.equal(esMacizo3d(H.M, 'S'), false); p.solid = true; assert.ok(esMacizo3d(H.M, 'S')); const r = mide(H); cerca(r.vol, 28000, 'tolva'); cerca(r.partes.caras[`${id}.base`][0], 400, 'base'); cerca(r.partes.caras[`${id}.top`][0], 1600, 'top');
  assert.ok(formulasCuerpo(H.M, p).includes('H')); H.d.texts.t1.text = '$H:60$'; c.c.pts[c.ps[0]].x = 0; cerca(mide(H).vol, 56000, 'con otra altura'); H.d.texts.t1.text = '$H:30$';
  const t = nextId(H.d, 't'); H.d.texts[t] = { pt: addPoint(H.d, 0, -300), h: 5, text: '$q:S.Sup1.top.area$' }; const v = textVars(H.d); mide(H); assert.deepEqual([...v.errs], []);
  const f = agregaRedondeo(H.M, 'S', 'chamfer', [`${id}.base|${id}.t1`], '1'); assert.ok(mide(H).vol < 28000, 'chaflán'); quitaPaso3d(H.M, f);
  p.items = [a.todo, c.p(0)]; cerca(mide(H).vol, 400 * 60 / 3, 'pirámide'); p.items = [c.p(0), a.todo]; cerca(mide(H).vol, 8000, 'al revés');
  p.items = [a.todo]; falla(H, /dos contornos/); p.items = [a.todo, c.todo]; falla(H, /uno abierto/); p.items = [a.todo, c.p(0), b.todo]; falla(H, /primero o el último/); delete p.entre; p.items = [a.todo, b.todo]; falla(H, /ya está cerrado/);
}
{ // seis rellenos, la tapa alabeada, cierran una caja. Antes de cerrar, avisa cuántos bordes faltan
  const H = nueva(), Q = [[0, 0], [10, 0], [10, 10], [0, 10]], a = traza(H, 'superior', '0', Q, true), b = traza(H, 'superior', '10', Q, true), c = traza(H, 'superior', '14', Q, true), arriba = (i) => (i === 2 ? c : b).p(i);
  rell(H, [a.todo]); const une = (items, mas) => rell(H, items, { op: 'join', ...mas }); for (const i of [0, 1, 2, 3]) une([a.p(i), a.p((i + 1) % 4), arriba((i + 1) % 4), arriba(i)]); assert.equal(mide(H).dim, 2);
  const antes = structuredClone(H.M.steps); cierraSolido3d(H.M, ['S']); rompe(H, /quedan 4 bordes abiertos/); H.M.steps = antes;
  une([0, 1, 2, 3].map(arriba)); assert.equal(mide(H).dim, 2); cierraSolido3d(H.M, ['S']); const r = mide(H); assert.equal(r.dim, 3); cerca(r.vol, 1100, 'caja de tapa alabeada', 1e-5); assert.equal(Object.keys(r.partes.caras).length, 6); assert.ok(esMacizo3d(H.M, 'S'));
  const ar = Object.keys(r.partes.aristas).find((k) => Math.abs(r.partes.aristas[k][0] - 10) < 1e-6); agregaRedondeo(H.M, 'S', 'fillet', [ar], '1'); assert.ok(mide(H).vol < 1100, 'un redondeo en lo que se cerró');
}
{ // un tetraedro: cuatro superficies aparte pasan a ser un sólido. Las fórmulas siguen a sus caras
  const H = nueva(), a = traza(H, 'superior', '0', [[0, 0], [30, 0], [0, 20]], true), b = traza(H, 'superior', '40', [[0, 0], [1, 0]]), C = [0, 1, 2], f = (items, body, op = 'new', mas = {}) => agregaSuperficie(H.M, { body, op, items, ...mas });
  f([a.todo], 'S'); f([a.p(0), a.p(1), b.p(0)], 'S2'); const u = f([a.p(1), a.p(2), b.p(0)], 'S3'); f([a.p(2), a.p(0), b.p(0)], 'S3', 'join'); H.M.steps.find((p) => p.id === u).names = { [`${u}.t1`]: 'Frente' };
  const t = nextId(H.d, 't'); H.d.texts[t] = { pt: addPoint(H.d, 0, -300), h: 5, text: '$q:S2.area$ $r:S3.Frente.area$' }; for (const n of ['S', 'S2']) mide(H, n); const A2 = salida3d(H.d, cuerpo(H, 'S2').firma).area;
  assert.equal(noCierra3d(H.M, 'S2'), null); mide(H, 'S3'); cambiaMedidas3d(H.d, [['S2.area', 'S2.Sup1.C1.area']]); let r; sigueNombres3d(H.d, 'm3d1' in H.d.models3d ? 'm3d1' : Object.keys(H.d.models3d)[0], () => { r = cierraSolido3d(H.M, ['S3', 'S', 'S2']); });
  assert.equal(r.body, 'S'); assert.match(H.d.texts[t].text, /S\.Sup2\.C1\.area/); assert.match(H.d.texts[t].text, /S\.Frente\.area/); renameTextVar(H.d, 'S', 'T'); for (const p of H.M.steps) if (p.body) p.body = 'T';
  const s = mide(H, 'T'); assert.equal(s.dim, 3); cerca(s.vol, 300 * 40 / 3, 'tetraedro'); assert.equal(Object.keys(s.partes.caras).length, 4); const v = textVars(H.d); assert.deepEqual([...v.errs], []); cerca(v.vals.q.v * 1e6, A2, 'la misma área'); assert.ok(esMacizo3d(H.M, 'T') && /sólido/.test(noCierra3d(H.M, 'T')));
  const x = agregaRedondeo(H.M, 'T', 'chamfer', [Object.keys(s.partes.aristas)[0]], '1'); assert.ok(mide(H, 'T').vol < 4000); quitaPaso3d(H.M, x); b.c.pts[b.ps[0]].x = 5; cerca(mide(H, 'T').vol, 4000, 'sigue al croquis'); assert.ok(C);
  quitaPaso3d(H.M, r.id); assert.equal(mide(H, 'T').dim, 2); H.M.steps.at(-1).items.pop(); H.M.steps.at(-1).items.push(a.p(1)); cierraSolido3d(H.M, ['T']); assert.throws(() => resuelve(OC, cuerpo(H, 'T').receta), /abiertos/);
}
{ // al partir una línea en el croquis, el relleno la sigue
  const H = nueva(), a = traza(H, 'frontal', '0', [[0, 0], [40, 0], [40, 30], [0, 30]], true); rell(H, [a.todo], { cerrado: true }); const c = structuredClone(a.c), m = addPoint(c, 20, 0), n = nextId(c, 'l'); c.lines[n] = { a: m, b: c.lines[a.ls[0]].b }; c.lines[a.ls[0]].b = m; poneCroquis(H.M, a.s, c);
  assert.ok(H.M.steps.at(-1).items[0].lines.includes(n)); cerca(mide(H).area, 1200, 'partida');
}
{ // las rectas que se muestran punteadas
  const P = (...p) => ({ punto: p }), L = (a, b) => ({ lineas: [[a, b]] }); assert.equal(puentes([P(0, 0, 0), P(1, 0, 0), P(0, 1, 0)]).length, 3); assert.equal(puentes([L([0, 0, 0], [1, 0, 0]), L([0, 0, 1], [1, 0, 1])]).length, 2); assert.equal(puentes([L([0, 0, 0], [1, 0, 0]), L([1, 0, 0], [0, 1, 0]), L([0, 1, 0], [0, 0, 0])]).length, 0); assert.equal(puentes([P(0, 0, 0)]).length, 0);
}
console.log('relleno3d: ok');
