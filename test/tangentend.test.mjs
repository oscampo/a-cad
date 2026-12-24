// Tangencia puesta con el boton entre curvas que ya comparten el punto de contacto: la comun es singular ahi y el solver rechazaba los cambios
// de tamaño que si caben (solver.js, contactPrims).
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCircle, addArc, addCon } from '../src/model.js';
import { initSolver, solve, dimSolver, addConsSolved, redundantCons, absorbRedundantCons, finiteInactive, heldPoints } from '../src/solver.js';
import { freeContour } from '../src/freedom.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const P = (d, i) => d.pts[i], dist = (d, a, b) => Math.hypot(P(d, a).x - P(d, b).x, P(d, a).y - P(d, b).y);
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} y ${b}`);

// Cadena de n arcos con extremos comunes, alternando el sentido (tangencias exteriores), con los centros sobre dos rectas
function cadena(n, make) {
  const d = newDoc(), arcs = [], cen = [], r = 10;
  let c = { x: 0, y: 0 }, a = Math.PI, prev = addPoint(d, -r, 0);
  for (let i = 0; i < n; i++) {
    const C = addPoint(d, c.x, c.y), b = i % 2 ? -Math.PI / 4 : Math.PI / 4, q = addPoint(d, c.x + r * Math.cos(b), c.y + r * Math.sin(b));
    arcs.push(i % 2 ? addArc(d, C, prev, q, r, {}) : addArc(d, C, q, prev, r, {})); cen.push(C); prev = q;
    c = { x: c.x + 2 * r * Math.cos(b), y: c.y + 2 * r * Math.sin(b) }; a = b;
  }
  P(d, cen[0]).fixed = true;
  const rad = arcs.map((x) => addCon(d, { t: 'RAD', refs: [x], v: r }));
  for (let i = 2; i < n; i++) addCon(d, { t: 'H', refs: [cen[i - 2], cen[i]] });
  const dv = addCon(d, { t: 'DIST', refs: [cen[0], cen[2]], v: dist(d, cen[0], cen[2]) });
  for (let i = 1; i < n; i++) make(d, arcs[i - 1], arcs[i]);
  return { d, arcs, cen, rad, dv, d0: d.cons[dv].v };
}
t('arcos encadenados por sus extremos: la tangencia se agrega, no se da por redundante y el tamaño cambia', () => {
  const { d, arcs, cen, rad, dv, d0 } = cadena(6, (doc, a, b) => { const r = addConsSolved(doc, [{ t: 'TANCC', refs: [a, b] }]); assert.ok(r.ok); });
  assert.deepEqual(redundantCons(d), []);
  for (const f of [3, 0.4, 1.7, 0.2, 5]) {
    for (const k of rad) d.cons[k].v = 10 * f;
    d.cons[dv].v = d0 * f;
    assert.ok(dimSolver()(d, []).ok, 'escala ' + f);
    for (let i = 1; i < arcs.length; i++) near(dist(d, cen[i - 1], cen[i]), 20 * f, 'tangentes por fuera');
  }
});
t('linea y arco con extremo comun: cambia el radio', () => {
  const d = newDoc(), c = addPoint(d, 0, 0), q = addPoint(d, 10, 0), e = addPoint(d, 0, 10), f = addPoint(d, 10, -20);
  const a = addArc(d, c, q, e, 10, {}), l = addLine(d, q, f, {}); P(d, c).fixed = true;
  const k = addCon(d, { t: 'RAD', refs: [a], v: 10 }); addCon(d, { t: 'V', refs: [l] });
  assert.ok(addConsSolved(d, [{ t: 'TANLC', refs: [l, a] }]).ok);
  for (const r of [25, 3, 60]) { d.cons[k].v = r; assert.ok(dimSolver()(d, []).ok); near(P(d, q).x, r, 'contacto'); near(P(d, f).x, r, 'linea'); }
});
t('el contacto puede ser un punto apoyado o unido por coincidencia, y el otro elemento un circulo', () => {
  for (const modo of ['apoyado', 'coincidente']) for (const ext of [true, false]) {
    const d = newDoc(), c = addPoint(d, 0, 0), ci = addCircle(d, c, 10, {}), r = ext ? 5 : 20, C = addPoint(d, ext ? 15 : -10, 0), q = addPoint(d, 10, 0), e = addPoint(d, P(d, C).x, r);
    const a = ext ? addArc(d, C, e, q, r, {}) : addArc(d, C, q, e, r, {}); P(d, c).fixed = true;
    const k = addCon(d, { t: 'RAD', refs: [ci], v: 10 }); addCon(d, { t: 'RAD', refs: [a], v: r }); addCon(d, { t: 'H', refs: [c, C] });
    if (modo === 'apoyado') addCon(d, { t: 'PONC', refs: [q, ci] });
    else { const m = addPoint(d, 10, 0); addCon(d, { t: 'PONC', refs: [m, ci] }); addCon(d, { t: 'COI', refs: [m, q] }); }
    assert.ok(addConsSolved(d, [{ t: 'TANCC', refs: [ci, a] }]).ok);
    for (const v of [15, 4]) { d.cons[k].v = v; assert.ok(dimSolver()(d, []).ok, modo); near(dist(d, c, C), ext ? v + r : r - v, `${modo}, ${ext ? 'exterior' : 'interior'}`); }
  }
});
t('sin punto comun, la tangencia de siempre', () => {
  const d = newDoc(), a = addCircle(d, addPoint(d, 0, 0), 10, {}), b = addCircle(d, addPoint(d, 17, 0), 5, {});
  addCon(d, { t: 'RAD', refs: [a], v: 10 }); addCon(d, { t: 'RAD', refs: [b], v: 5 }); addCon(d, { t: 'TANCC', refs: [a, b] });
  assert.ok(solve(d, []).ok); near(dist(d, d.circles[a].c, d.circles[b].c), 15, 'exterior');
});
// Los centros ya estan a la suma de los radios por otras relaciones: la ecuacion de la coincidencia sobra, pero es la que dice donde se tocan
const apoyado = (extra) => {
  const d = newDoc(), c = addPoint(d, 0, 0), a = addCircle(d, c, 32, {}), C = addPoint(d, 38, 0), q = addPoint(d, 32, 0), e = addPoint(d, 38, 6), b = addArc(d, C, e, q, 6, {});
  for (const p of [c, C]) P(d, p).fixed = true;
  addCon(d, { t: 'RAD', refs: [a], v: 32 }); addCon(d, { t: 'V', refs: [C, e] }); addCon(d, { t: 'RAD', refs: [b], v: 6 }); extra?.(d, q, a);
  const tan = addCon(d, { t: 'TANCC', refs: [b, a] });
  return { d, a, q, tan };
};
const libres = (d) => freeContour(d, { solve, finiteInactive, heldPoints }).points.map((p) => p.id);
t('la coincidencia que ubica el contacto no es redundante: sin ella el punto queda libre', () => {
  const { d, a, q } = apoyado(); assert.deepEqual(libres(d), [q]);
  const k = addCon(d, { t: 'PONC', refs: [q, a] });
  assert.ok(!redundantCons(d).includes(k)); assert.deepEqual(libres(d), []);
  absorbRedundantCons(d, [k]); assert.ok(d.cons[k], 'al agregarla no se descarta');
  const k2 = addCon(d, { t: 'PONC', refs: [q, a] }); // repetida: una de las dos si sobra, y al quitarla nada queda libre
  const r = redundantCons(d).filter((id) => id === k || id === k2); assert.equal(r.length, 1); delete d.cons[r[0]]; assert.deepEqual(libres(d), []);
});
t('si otra relacion ya sujeta el punto de contacto, la coincidencia si es redundante', () => {
  const { d, a, q } = apoyado((e, p) => { const h = addPoint(e, 32, -50); P(e, h).fixed = true; addCon(e, { t: 'V', refs: [h, p] }); addCon(e, { t: 'H', refs: [Object.keys(e.pts)[0], p] }); });
  const k = addCon(d, { t: 'PONC', refs: [q, a] }); assert.deepEqual(libres(d), []);
  const red = redundantCons(d); for (const id of red) { const e = structuredClone(d); delete e.cons[id]; assert.deepEqual(libres(e), [], id + ' ' + d.cons[id].t); }
  assert.ok(red.length > 0, k);
});
console.log(`\n${passed} pruebas pasaron`);
