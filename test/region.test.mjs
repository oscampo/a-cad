// Un dibujo con varias regiones y una ecuación cualquiera, hasta los archivos de ONELAB (region.js y femdoc.js). Los números se comprobaron con GetDP 3.2, 4.0.0 y 4.0.0-rc6.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newDoc, addPoint, addLine, addCircle, addText } from '../src/model.js';
import { textVars } from '../src/params.js';
import { exportOnelab } from '../src/onelab.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const id = (x) => (typeof x === 'string' ? x : x.id);
function hoja() {
  const d = newDoc(), P = {}; let y = -900;
  const pt = (x, z, n) => { const p = (P[`${x},${z}`] ??= addPoint(d, x, z)); if (n) d.pts[p].name = n; return p; };
  const ln = (a, b, n) => { const s = [pt(...a), pt(...b)], k = Object.keys(d.lines).find((i) => s.includes(d.lines[i].a) && s.includes(d.lines[i].b)) ?? id(addLine(d, ...s)); if (n) d.lines[k].name = n; return k; };
  const rect = (x0, y0, x1, y1, n = {}) => [ln([x0, y0], [x1, y0], n.ab), ln([x1, y0], [x1, y1], n.der), ln([x1, y1], [x0, y1], n.arr), ln([x0, y1], [x0, y0], n.izq)];
  const ha = (n, ids) => { d.hatches[`h${Object.keys(d.hatches).length + 1}`] = { ids, name: n }; };
  const tx = (s) => s.trim().split('\n').forEach((l) => addText(d, addPoint(d, 0, (y -= 10)), `$${l.trim()}$`, {}));
  return { d, pt, ln, rect, ha, tx, ci: (x, z, r, n) => { const c = id(addCircle(d, pt(x, z), r)); if (n) d.circles[c].name = n; return c; } };
}
const errs = (d) => [...textVars(d).errs.values()].join('; ');
const sale = (h) => { assert.equal(errs(h.d), ''); return exportOnelab(h.d, 'x'); };
const CAPAS = `k:RegionFun([Med; Sus]; [2; 5])
v:UnknownFun([Med; Sus]; 1'V)
w:TestFun(v)
Ec::int_([Med; Sus]) (k*grad(v)·grad(w)) == 0
c1::v(Izq) == 0
c2::v(Der) == 1'V
m:FEModel(Ec; [c1; c2]; [reaction(v; Der); v])`;
const curvas = (g) => (g.match(/^(Line|Circle|Ellipse|Spline)\(/gm) ?? []).length;

t('dos regiones comparten el borde, aunque esté dibujado dos veces', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq' })); h.ha('Sus', h.rect(10, 0, 20, 10, { der: 'Der' })); h.tx(CAPAS);
  const r = sale(h); assert.equal(curvas(r.geo), 7); assert.match(r.geo, /Physical Surface\("Med"/); assert.match(r.geo, /Physical Surface\("Sus"/); assert.match(r.pro, /Dof\{d v\}/);
  assert.deepEqual(r.avisos, []);
  const q = hoja(); q.ha('Med', q.rect(0, 0, 10, 10, { izq: 'Izq' })); q.ha('Sus', [q.ln([10, -5], [20, -5]), q.ln([20, -5], [20, 15], 'Der'), q.ln([20, 15], [10, 15]), q.ln([10, 15], [10, -5])]); q.tx(CAPAS);
  assert.equal(curvas(sale(q).geo), 9, 'el borde largo se parte donde llegan los vértices del vecino');
});
t('regiones encimadas o cruzadas: no exporta y dice qué hacer', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq' })); h.ha('Sus', h.rect(8, 2, 20, 8, { der: 'Der' })); h.tx(CAPAS); assert.throws(() => sale(h), /se cruzan/);
  const q = hoja(); q.ha('Med', q.rect(0, 0, 30, 30, { izq: 'Izq' })); q.ha('Sus', q.rect(8, 2, 20, 8, { der: 'Der' })); q.tx(CAPAS); assert.throws(() => sale(q), /como agujero/);
});
t('un hueco angosto entre regiones se avisa', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq' })); h.ha('Sus', h.rect(10.01, 0, 20, 10, { der: 'Der' })); h.tx(CAPAS); assert.match(sale(h).avisos.join(), /hueco muy angosto/);
});
const HILO = `ν:795774.7155'(A^2/N)
J:3'(A/m^2)
Inf:InfiniteShell(Aro; 4'cm; 6'cm)
a:UnknownFun([Hilo; Aire; Inf]; [0; 0; 1'Wb/m])
w:TestFun(a)
Ec::int_([Hilo; Aire; Inf]) (ν*curl(a)·curl(w)) == int_(Hilo) (J*w_z)
c1::a(Borde) == 0
m:FEModel(Ec; [c1]; [a_z]; 1/2)`;
const hilo = (r3) => { const h = hoja(), c = [10, 20, r3].map((r, i) => h.ci(50, 20, r, i === 2 ? 'Borde' : null)); h.ha('Hilo', [c[0]]); h.ha('Aire', [c[1], c[0]]); h.ha('Aro', [c[2], c[1]]); h.tx(HILO); return h; };
t('el aro del infinito lleva su centro, y sus radios se comparan con el dibujo', () => {
  assert.match(sale(hilo(30)).pro, /VolSphShell\{0\.04, 0\.06, 0\.1, 0\.04, 0\}/); assert.throws(() => sale(hilo(31)), /radio exterior/);
});
t('bordes periódicos: la malla se copia', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der', ab: 'Abajo', arr: 'Arriba' }));
  h.tx("v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nEc::int_(Med) (grad(v)·grad(w)) == 0\nc1::v(Izq) == 0\nc2::v(Der) == 1'V\nc3::v(Arriba) == v(Abajo)\nm:FEModel(Ec; [c1; c2; c3]; [v])");
  assert.match(sale(h).geo, /Periodic Curve \{.*\} = \{.*\} Translate \{0, 0\.01, 0\};/);
});
const una = (cola) => { const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der' })); h.pt(5, 5, 'Q'); h.tx(cola); return h; };
t('modos: una frecuencia por modo, y los datos de búsqueda en el .zip', () => {
  const r = sale(una("c:1'(m/s)\nu:UnknownFun(Med; 1'mm)\nw:TestFun(u)\nEc::int_(Med) (deriv(u; t; 2)*w+c^2*grad(u)·grad(w)) == 0\nc1::u(Izq) == 0\nm:FEModel(Modes(Ec; 3); [c1]; [u])"));
  assert.equal(r.pro.match(/Frecuencia del modo \d \[Hz\]/g).length, 3); assert.equal(r.mas[0][0], 'eigen.par');
});
t('avisos: sin valor fijo, condición suelta, sin resultados', () => {
  const a = sale(una("v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nEc::int_(Med) (grad(v)·grad(w)) == 0\nc1::v(Izq) == 0\nm:FEModel(Ec; []; [])")).avisos.join('\n');
  assert.match(a, /no tiene un valor fijo/); assert.match(a, /«c1»/); assert.match(a, /no pide resultados/);
});
const DOS = (paso) => `σ:2'(S/m)
k:4'(W/m*K^-1)
v:UnknownFun(Med; 1'V)
w:TestFun(v)
T:UnknownFun(Med; 1'K)
s:TestFun(T)
E_{1}::int_(Med) (σ*grad(v)·grad(w)) == 0
E_{2}::int_(Med) (k*grad(T)·grad(s)) == int_(Med) (σ*norm(grad(v))^2*s)
c1::v(Izq) == 0
c2::v(Der) == 1'V
c3::T(Izq) == 0
m:FEModel(${paso}; [c1; c2; c3]; [T(Q); T])`;
t('una lista de pasos se resuelve por turnos', () => {
  assert.match(sale(una(DOS('[Steady(E_{1}); Steady(E_{2})]'))).pro, /Solve\[S1\];\s+Generate\[S2\]; Solve\[S2\];/);
  assert.match(errs(una(DOS("[Steady(E_{1}); Transient(E_{2}; [0; 1's]; 1's)]")).d), /no van Transient/);
});
t('un valor en un punto toma el material de su región', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq' })); h.ha('Sus', h.rect(10, 0, 20, 10, { der: 'Der' })); h.pt(15, 5, 'Q'); h.tx(CAPAS.replace('m:FEModel', 'q::k*grad(v)\nm:FEModel').replace('; v])', '; q(Q)])'));
  assert.match(sale(h).pro, /In Med; Jacobian JV; \} Term \{ [^}]*(?:\{[^}]*\}[^}]*)*In Sus;/);
});
t('los ejemplos: la microcinta sale completa; la grúa y la placa siguen por su camino', () => {
  const doc = (n) => JSON.parse(readFileSync(new URL(`../ejemplos/${n}-onelab.acad`, import.meta.url), 'utf8')).doc, m = exportOnelab(doc('microcinta'), 'm');
  assert.deepEqual(m.avisos, []); assert.match(m.pro, /C \[pF\/m\]/);
  for (const n of ['grua', 'placa']) assert.ok(!exportOnelab(doc(n), n).pro.includes('Name Resolver'), n);
});
console.log(`${passed} pruebas de varias regiones`);
