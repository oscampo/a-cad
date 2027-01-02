// Relleno 3D con el núcleo de verdad: contornos planos y alabeados que pasan por varios croquis, superficies entre contornos y superficies que cierran un sólido.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars, sigueNombres3d, cambiaMedidas3d, renameTextVar } from '../src/params.js';
import { initSolver } from '../src/solver.js';
import { bordes3d, agregaVentana3d, agregaExtrusion, agregaJunta, recorta3d, previaRecorte3d, ultimo3d, previaBordes3d, dependen3d, noRecorta3d, agregaSuperficie, agregaRedondeo, esMacizo3d, guarda3d, numera3d, auto3d, salida3d, croquis3d, quitaPaso3d, cierraSolido3d, noCierra3d, sueltos3d, formulasCuerpo } from '../src/modelo3d.js';
import { agregaCroquis, bucleDe, curvasDe, poneCroquis, puntosDe } from '../src/croquis3d.js';
import { casiTocan, resuelve, puentes, malla } from '../src/solido.js';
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
const rompe2 = (H, n, re) => assert.throws(() => resuelve(OC, cuerpo(H, n).receta), re);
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
// Los trozos que se pueden elegir, como los ve el panel: [cara, u, v, bordes, cuántos, si sobresale, si ya estaba elegido]
const trozos = (H, bodies, pid = null, parts = []) => { const q = previaRecorte3d(H.M, bodies, parts, pid), d = { ...H.d, models3d: { [Object.keys(H.d.models3d)[0]]: q.modelo } }, c = textVars(d).cuerpos.get(q.body); assert.ok(c.receta, c.error); return resuelve(OC, c.receta).tri.grupos.map((g) => g[3]); };
const recorta = (H, bodies, ts, keep = false) => recorta3d(H.M, bodies, { keep, parts: ts.map((t) => t.slice(0, 5)) });
{ // seis cuadrados que se cruzan: se quita lo que sobresale, queda un cubo, y sigue a las medidas
  const B = ['S', 'S2', 'S3', 'S4', 'S5', 'S6'], cubo = () => { const H = nueva(); [['superior', '0'], ['superior', 'L'], ['frontal', '0'], ['frontal', 'L'], ['lateral', '0'], ['lateral', 'L']].forEach(([b, d], i) => agregaSuperficie(H.M, { body: B[i], items: [traza(H, b, d, [[-15, -15], [35, -15], [35, 35], [-15, 35]], true).todo] })); H.d.texts.t1 = { pt: addPoint(H.d, 0, 300), h: 5, text: '$L:10$' }; return H; };
  const H = cubo(), L = (x) => { H.d.texts.t1.text = `$L:${x}$`; }, ts = trozos(H, B), fuera = ts.filter((t) => t[5]); assert.equal(ts.length, 54); assert.equal(fuera.length, 48);
  const r = recorta(H, B, fuera); assert.equal(r.body, 'S'); let s = mide(H); assert.equal(s.dim, 2); cerca(s.area, 600, 'cubo abierto'); assert.equal(Object.keys(s.partes.aristas).length, 12);
  cierraSolido3d(H.M, ['S']); for (const x of [10, 14, 3]) { L(x); cerca(mide(H).vol, x ** 3, `cubo de ${x}`); } assert.match(noRecorta3d(H.M, 'S'), /es un sólido/);
  L(10); s = mide(H); const f = agregaRedondeo(H.M, 'S', 'fillet', [Object.keys(s.partes.aristas)[0]], '1'); cerca(mide(H).vol, 1000 - 10 * (1 - Math.PI / 4), 'redondeo'); quitaPaso3d(H.M, f);
  const p = H.M.steps.find((q) => q.id === r.id), otra = trozos(H, ['S'], r.id, p.parts); assert.equal(otra.length, 54); assert.equal(otra.filter((t) => t[6]).length, 48); // al editarlo, los que ya estaban
  L(40); rompe(H, /trozos de este recorte cambiaron/); L(10); quitaPaso3d(H.M, H.M.steps.filter((q) => q.type === 'surface').at(-1).id); assert.ok(p.parts.length < 48); // los de la superficie borrada se van con ella
  const K = cubo(); recorta(K, B, trozos(K, B).filter((t) => !t[5]), true); cerca(mide(K).area, 600, 'conservar');
}
{ // una superficie alabeada que se dividió con una línea de borde a borde. Las divisiones de una superficie van en su lugar: al agregar otra después, no la parten
  const hace = () => { const H = nueva(), a = traza(H, 'superior', '0', [[0, 0], [40, 0]]), b = traza(H, 'superior', '20', [[0, 30], [40, 10]]); rell(H, [a.todo, b.todo]); return H; }, corta = (H, P) => { const c = traza(H, 'superior', '-5', P); return agregaExtrusion(H.M, { body: 'S', sketch: c.s, region: { lines: c.ls }, from: '0', to: '60', op: 'split' }); };
  const areas = [0, 1].map((i) => { const H = hace(); corta(H, [[10, -5], [20, 55]]); const ts = trozos(H, ['S']); assert.equal(ts.length, 2); recorta(H, ['S'], [ts[i]]); const s = mide(H); assert.equal(Object.keys(s.partes.aristas).length, 4); return s.area; }); cerca(areas[0] + areas[1], mide(hace()).area, 'los dos trozos', 1e-6);
  const H = hace(); corta(H, [[10, -5], [20, 10]]); rompe(H, /de borde a borde/);
  const J = hace(); corta(J, [[10, -5], [20, 55]]); const t = traza(J, 'superior', '90', [[0, 0], [40, 0], [40, 30]], true); rell(J, [t.todo], { op: 'join' }); assert.equal(mide(J).nCaras, 3);
  const X = traza(J, 'superior', '100', [[0, 0], [40, 0], [40, 30]], true); rell(J, [X.todo], { body: 'X' }); const c = traza(J, 'superior', '-5', [[20, -5], [20, 55]]); agregaExtrusion(J.M, { body: 'X', sketch: c.s, region: { lines: c.ls }, from: '0', to: '200', op: 'split' }); const aX = mide(J, 'X').nCaras, aS = mide(J).nCaras; recorta3d(J.M, ['S', 'X'], { keep: true, parts: [], vista: true }); assert.ok(mide(J).nCaras >= aX + aS, 'las dos pueden traer divisiones');
}
{ // tres y cuatro bordes curvos: la superficie pasa por ellos, no se infla ni se dobla, y da igual por cuál se empiece
  const arco = (T, c, a, b) => { const [C, A, B] = [c, a, b].map(([x, y]) => addPoint(T.c, x, y)), id = nextId(T.c, 'a'); T.c.arcs[id] = { c: C, a: A, b: B, r: Math.hypot(a[0] - c[0], a[1] - c[1]) }; return { s: T.s, lines: [id] }; };
  // dos arcos en planos perpendiculares y la recta que los une. De frente, los arcos llegan a la recta con ángulo cero, y el relleno del núcleo fallaba o salía 70 veces más grande
  const H = nueva(), a = arco(traza(H, 'frontal', '0', []), [70, 0], [70, 70], [0, 0]), T = traza(H, 'lateral', '70', []), z = croquis3d(H.d, H.M, H.M.steps.at(-1), {}).plano.x?.[2] ?? 1, b = arco(T, [0, 140], ...(z > 0 ? [[0, 70], [70, 140]] : [[-70, 140], [0, 70]]));
  const id = rell(H, [a, b]), r = mide(H); assert.equal(r.nCaras, 1); assert.equal(Object.keys(r.partes.aristas).length, 3); assert.ok(r.area > 3700 && r.area < 4100, `tres lados: ${r.area}`); H.M.steps.find((p) => p.id === id).items = [b, a]; cerca(mide(H).area, r.area, 'otro orden', 1e-5);
  assert.equal(puentes(bordes3d(H.d, H.M, [a], {})).length, 1, 'un arco solo no está cerrado'); assert.equal(puentes(bordes3d(H.d, H.M, [a, b], {})).length, 1);
  // un octavo de esfera con sus tres cuartos de círculo planos cierra un sólido
  const R = 30, O = nueva(), P = { frontal: traza(O, 'frontal', '0', []), lateral: traza(O, 'lateral', '0', []), superior: traza(O, 'superior', '0', []) }, its = Object.entries(P).map(([n, T]) => { const pl = croquis3d(O.d, O.M, O.M.steps.find((p) => p.id === T.s), {}).plano; return [n, T, pl]; });
  const lleva = ([, T, pl], p) => { const x = pl.x, y = pl.y; return [p[0] * x[0] + p[1] * x[1] + p[2] * x[2], p[0] * y[0] + p[1] * y[1] + p[2] * y[2]]; }, ejes = { frontal: [[R, 0, 0], [0, R, 0]], lateral: [[0, R, 0], [0, 0, R]], superior: [[0, 0, R], [R, 0, 0]] };
  const arcos = its.map((q) => { const [u, v] = ejes[q[0]].map((p) => lleva(q, p)), giro = u[0] * v[1] - u[1] * v[0] > 0; return arco(q[1], [0, 0], ...(giro ? [u, v] : [v, u])); });
  rell(O, arcos, { body: 'Oct', cerrado: true }); arcos.forEach((q, i) => { const [, T] = its[i], c = addPoint(T.c, 0, 0), A = T.c.arcs[q.lines[0]], l = [A.b, A.a].map((p) => { const id = nextId(T.c, 'l'); T.c.lines[id] = { a: p, b: c }; return id; }); rell(O, [{ s: T.s, lines: [...q.lines, ...l] }], { body: `T${i}`, cerrado: true }); });
  const e = mide(O, 'Oct').area; assert.ok(Math.abs(e / (Math.PI / 2 * R * R) - 1) < 0.05, `octavo de esfera: ${e}`); const S = cierraSolido3d(O.M, ['Oct', 'T0', 'T1', 'T2']), m = mide(O, S.body); assert.equal(m.dim, 3); assert.ok(Math.abs(m.vol / (Math.PI / 6 * R ** 3) - 1) < 0.08, `volumen ${m.vol}`);
  // la malla: un cuarto de cilindro entre dos rectas y dos arcos sale exacto
  const q = (y, s) => (t) => { const w = (s ? 1 - t : t) * Math.PI / 2; return [50 * Math.cos(w), y, 50 * Math.sin(w)]; }, M = malla([q(0), (t) => [0, 90 * t, 50], q(90, true), (t) => [50, 90 - 90 * t, 0]]); assert.ok(!M.pliegue && M.g.flat().every(([x, , z]) => Math.abs(Math.hypot(x, z) - 50) < 1e-9));
}
{ // entre contornos, todo en un plano: una sola cara, aunque un lado sea un arco. Sus bordes conservan el nombre cuando un lado desaparece
  const hace = (h) => { const H = nueva(), a = traza(H, 'frontal', '0', [[0, h], [0, -60], [80, -60], [80, 0]]), b = traza(H, 'frontal', '0', []), ps = [[80, 80], [0, 80], [80, 0]].map(([x, y]) => addPoint(b.c, x, y)), id = nextId(b.c, 'a'); b.c.arcs[id] = { c: ps[0], a: ps[1], b: ps[2], r: 80 }; return [H, a.todo, { s: b.s, lines: [id] }]; };
  const A = 80 * 140 - Math.PI / 4 * 6400, largos = (r) => Object.fromEntries(Object.entries(r.partes.aristas).map(([k, v]) => [k.split('.')[1], Math.round(v[0] ?? v)]));
  const [H, a, b] = hace(80), id = rell(H, [a, b], { entre: true }), r = mide(H); assert.equal(r.nCaras, 1); cerca(r.area, A, 'plana'); assert.equal(Object.keys(r.partes.aristas).length, 4);
  const [J, c, e] = hace(70); rell(J, [c, e], { entre: true }); const q = mide(J); assert.equal(q.nCaras, 1); const l = largos(r), m = largos(q); assert.equal(Object.keys(m).length, 5); for (const k of Object.keys(l)) assert.ok(m[k] === l[k] || (l[k] === 140 && m[k] === 130), `${k}: ${l[k]} y ${m[k]}`); void id;
  // un archivo de antes, con una sola cadena abierta guardada como cerrada: se sigue viendo
  const [V, w] = hace(80); rell(V, [w], { cerrado: true }); assert.equal(mide(V).nCaras, 1);
  // dos puntas a 0,1: avisa
  assert.equal(casiTocan(bordes3d(H.d, H.M, [a, b], {}), true).length, 0); const [K, u, v] = hace(79.9); assert.equal(casiTocan(bordes3d(K.d, K.M, [u, v], {}), true).length, 1); assert.equal(casiTocan(bordes3d(J.d, J.M, [c, e], {}), true).length, 0);
}
{ // un relleno con aristas de piezas: las que dejó un corte no están en ningún croquis. Con él cierran seis superficies, tres de ellas recortadas, y todo sigue a las medidas
  const H = nueva(), W = {}, alto = (k) => { H.d.texts.t1 = { pt: 'pt1', h: 5, text: `$H:${k}$` }; }; H.d.pts.pt1 = { x: 0, y: 300 }; alto(12);
  for (const [n, P] of Object.entries({ A: [[0, 0], [30, 0]], B: [[30, 0], [30, 20]], C: [[30, 20], [0, 20]], D: [[0, 20], [0, 0]] })) { const q = traza(H, 'frontal', '0', P); W[n] = { ...q, id: agregaExtrusion(H.M, { body: n, sketch: q.s, region: { lines: q.ls }, to: 'H' }) }; }
  const corte = (n) => { const q = traza(H, 'superior', '0', [[-6, -4], [36, -11]]); W[n].div = agregaExtrusion(H.M, { body: n, sketch: q.s, region: { lines: q.ls }, to: '0', op: 'split', through: true }); const v = previaRecorte3d(H.M, [n], []), M0 = H.M, k = Object.keys(H.d.models3d)[0]; H.d.models3d[k] = v.modelo; const g = resuelve(OC, cuerpo(H, n).receta).tri; H.d.models3d[k] = M0;
    const alta = g.grupos.reduce((m, q) => { let z = -1; for (let i = q[0]; i < q[0] + q[1]; i++) z = Math.max(z, g.v[3 * g.t[i] + 2]); return z > m.z ? { z, t: q[3] } : m; }, { z: -1 }).t; W[n].trim = recorta3d(H.M, [n], { parts: [alta.slice(0, 5)] }).id; }; for (const n of ['A', 'B', 'C', 'D']) corte(n);
  const piso = traza(H, 'frontal', '0', [[0, 0], [30, 0], [30, 20], [0, 20]], true); rell(H, [piso.todo], { body: 'E', cerrado: true });
  const borde = (n) => { const as = mide(H, n).partes.aristas, e = Object.keys(as).find((x) => x.includes('|') && x.includes(`${W[n].div}.`)); assert.ok(e, Object.keys(as).join(' ')); return { e, h: ultimo3d(H.M, n, e) }; }, items = ['A', 'B', 'C', 'D'].map(borde), F = rell(H, items, { body: 'F', cerrado: true });
  cerca(mide(H, 'F').area, 20 * Math.hypot(30, 5), 'la tapa inclinada'); assert.ok([...dependen3d(H.M, W.A.id)].includes(F)); assert.deepEqual([...new Set(formulasCuerpo(H.M, H.M.steps.find((p) => p.id === F)))].includes('H'), true, 'depende de lo que mide su vecina');
  const copia = JSON.stringify(H.M), { body, id } = cierraSolido3d(H.M, ['A', 'B', 'C', 'D', 'E', 'F']), r = mide(H, body); cerca(r.vol, 4500, 'sólido'); assert.equal(r.nCaras, 6); alto(15); cerca(mide(H, body).vol, 4500, 'más alto antes del corte');
  // un recorte de una de ellas se sigue pudiendo editar: se ve solo esa superficie
  const v = previaRecorte3d(H.M, [], H.M.steps.find((p) => p.id === W.C.trim).parts, W.C.trim), k = Object.keys(H.d.models3d)[0], M0 = H.M; H.d.models3d[k] = v.modelo; const z = resuelve(OC, cuerpo(H, body).receta).tri.grupos.map((q) => q[3]); assert.equal(z.length, 2); assert.equal(z.filter((t) => t[6]).length, 1); H.d.models3d[k] = M0;
  { const q = previaBordes3d(H.M, F), T = { d: { ...H.d, models3d: { [k]: q } }, M: q }, as = mide(T, body).partes.aristas; for (const { e, h } of items) { assert.ok(e in as, 'sin el relleno, su borde se ve'); assert.equal(ultimo3d(q, body, e), h); } }
  quitaPaso3d(H.M, id); assert.equal(mide(H, body).dim, 2); assert.ok(H.M.steps.every((p) => !p.antes)); cierraSolido3d(H.M, [body]); cerca(mide(H, body).vol, 4500, 'otra vez sólido'); 
  { // dos rellenos, cada uno con una arista del otro
    const C = JSON.parse(copia), p = C.steps.find((x) => x.id === F), G = agregaSuperficie(C, { body: 'G', items: [{ e: 's1.b1', h: F }] }), g = C.steps.find((x) => x.id === G); p.items = [...p.items, { e: `${G}.b1`, h: G }]; g.items = [{ e: `${F}.b1`, h: F }]; const c = cuerpo({ d: { ...H.d, models3d: { [k]: C } } }, 'G'); assert.match(c.error, /dependen una de la otra/);
  }
  { // la arista ya no es la misma: avisa, no adivina
    const C = JSON.parse(copia), p = C.steps.find((x) => x.id === F); p.items[0].e = p.items[0].e.replace(/l\d+/g, 'l99'); rompe2({ d: { ...H.d, models3d: { [k]: C } } }, 'F', /ya no está en su pieza/);
  }
  // sin el recorte de una, su arista cambia y el relleno avisa. Sin la pieza, el relleno se va
  H.d.models3d[k] = JSON.parse(copia); const Q = { d: H.d, M: H.d.models3d[k] }; quitaPaso3d(Q.M, W.A.div); assert.ok(!Q.M.steps.some((p) => p.id === F), 'sin el corte, el relleno se va');
}
{ // los trozos de una superficie alabeada se vuelven a unir. Dos alabeadas distintas no, aunque se toquen
  const H = nueva(), A = traza(H, 'superior', '0', [[0, 0], [40, 0]]), B = traza(H, 'superior', '20', [[0, 30], [40, 10]]); rell(H, [A.todo, B.todo]); const sola = mide(H).area, c = traza(H, 'superior', '0', [[15, -5], [15, 55]]), d = agregaExtrusion(H.M, { body: 'S', sketch: c.s, region: { lines: c.ls }, to: '0', op: 'split', through: true });
  let r = mide(H); assert.equal(r.nCaras, 2); assert.equal(r.partes.gemelas?.length, 1, 'se ofrecen'); agregaJunta(H.M, 'S', r.partes.gemelas[0]); r = mide(H); assert.equal(r.nCaras, 1); cerca(r.area, sola, 'entera otra vez'); assert.ok(Object.entries(r.partes.caras).some(([k, q]) => !k.includes('-') && !q[2]), 'con el nombre de la más antigua'); assert.ok(d);
  const C = traza(H, 'superior', '40', [[0, 0], [40, 35]]); rell(H, [B.todo, C.todo], { op: 'join' }); r = mide(H); assert.equal(r.nCaras, 2); assert.equal(r.partes.gemelas, undefined, 'dos alabeadas distintas');
}
{ // dividir sin distancias: atraviesa la pieza hacia los dos lados, esté donde esté el croquis, y la sigue si crece
  const H = nueva(), a = traza(H, 'superior', '0', [[0, 0], [40, 0], [40, 30], [0, 30]], true); H.d.texts.t1 = { pt: addPoint(H.d, 0, 300), h: 5, text: '$H:10$' }; agregaExtrusion(H.M, { body: 'S', sketch: a.s, region: { lines: a.ls, solid: true }, to: 'H' });
  const c = traza(H, 'superior', '5', [[10, -5], [10, 35]]), id = agregaExtrusion(H.M, { body: 'S', sketch: c.s, region: { lines: c.ls }, to: '0', op: 'split', through: true }), v = () => Object.values(mide(H).partes.regiones).map((r) => r[0]).sort((x, y) => x - y);
  assert.deepEqual(v().map(Math.round), [3000, 9000]); H.d.texts.t1.text = '$H:900$'; assert.deepEqual(v().map(Math.round), [270000, 810000]); assert.ok(id);
  const K = nueva(), q = traza(K, 'superior', '80', [[0, 0], [40, 0], [40, 30], [0, 30]], true), w = traza(K, 'superior', '0', [[10, -5], [10, 35]]); rell(K, [q.todo]); agregaExtrusion(K.M, { body: 'S', sketch: w.s, region: { lines: w.ls }, to: '0', op: 'split', through: true }); assert.equal(mide(K).nCaras, 2);
}
{ // al partir una línea en el croquis, el relleno la sigue
  const H = nueva(), a = traza(H, 'frontal', '0', [[0, 0], [40, 0], [40, 30], [0, 30]], true); rell(H, [a.todo], { cerrado: true }); const c = structuredClone(a.c), m = addPoint(c, 20, 0), n = nextId(c, 'l'); c.lines[n] = { a: m, b: c.lines[a.ls[0]].b }; c.lines[a.ls[0]].b = m; poneCroquis(H.M, a.s, c);
  assert.ok(H.M.steps.at(-1).items[0].lines.includes(n)); cerca(mide(H).area, 1200, 'partida');
}
{ // las rectas que se muestran punteadas
  const P = (...p) => ({ punto: p }), L = (a, b) => ({ lineas: [[a, b]] }); assert.equal(puentes([P(0, 0, 0), P(1, 0, 0), P(0, 1, 0)]).length, 3); assert.equal(puentes([L([0, 0, 0], [1, 0, 0]), L([0, 0, 1], [1, 0, 1])]).length, 2); assert.equal(puentes([L([0, 0, 0], [1, 0, 0]), L([1, 0, 0], [0, 1, 0]), L([0, 1, 0], [0, 0, 0])]).length, 0); assert.equal(puentes([P(0, 0, 0)]).length, 0);
}
console.log('relleno3d: ok');
