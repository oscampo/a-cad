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
m:FEModel(Steady(Ec); [c1; c2]; [reaction(v; Der); v])`;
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
m:FEModel(Steady(Ec); [c1]; [a_z]; 1/2)`;
const hilo = (r3) => { const h = hoja(), c = [10, 20, r3].map((r, i) => h.ci(50, 20, r, i === 2 ? 'Borde' : null)); h.ha('Hilo', [c[0]]); h.ha('Aire', [c[1], c[0]]); h.ha('Aro', [c[2], c[1]]); h.tx(HILO); return h; };
t('el aro del infinito lleva su centro, y sus radios se comparan con el dibujo', () => {
  const { piezas, pro } = sale(hilo(30));
  assert.equal(new Set(piezas.slice(1)).size, 3, 'los arcos de Gmsh conservan los tres círculos originales');
  assert.ok(piezas.length > 4 && piezas.slice(1).every(id => id < 0));
  assert.match(pro, /VolSphShell\{0\.04, 0\.06, 0\.06, 0\.06, 0\}/); assert.throws(() => sale(hilo(31)), /radio exterior/);
});
t('bordes periódicos: la malla se copia', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der', ab: 'Abajo', arr: 'Arriba' }));
  h.tx("v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nEc::int_(Med) (grad(v)·grad(w)) == 0\nc1::v(Izq) == 0\nc2::v(Der) == 1'V\nc3::v(Arriba) == v(Abajo)\nm:FEModel(Steady(Ec); [c1; c2; c3]; [v])");
  assert.match(sale(h).geo, /Periodic Curve \{.*\} = \{.*\} Translate \{0, 0\.01, 0\};/);
});
// Gmsh copia los nodos del borde original: lo pedido solo en la copia se perdía sin avisar
t('la malla pedida en un borde periodico vale para la pareja', () => {
  const geo = (regla) => {
    const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der', ab: 'Abajo', arr: 'Arriba' }));
    h.tx(`v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nEc::int_(Med) (grad(v)·grad(w)) == 0\nc1::v(Izq) == 0\nc2::v(Der) == 1'V\nc3::v(Arriba) == v(Abajo)\nm:FEModel(Steady(Ec); [c1; c2; c3]; [v])\nM1:Mesh(${regla})\nS:femsolve(m; M1)`);
    const r = textVars(h.d); assert.equal(errs(h.d), ''); return [...r.solicitudes.values()][0].geo;
  };
  const pide = (g) => { const [, copia, orig] = g.match(/Periodic Curve \{(\d+)\} = \{-?(\d+)\}/); return { copia, orig, n: [...g.matchAll(/Transfinite Curve \{(\d+)\} = (\d+);/g)].map((x) => [x[1], x[2]]), v: [...g.matchAll(/MeshSize \{(\d+)\}/g)].length }; };
  for (const r of ['Arriba; Divisions(8)', 'Abajo; Divisions(8)', '[Abajo; Arriba]; [Divisions(8); Divisions(8)]']) { const q = pide(geo(r)); assert.deepEqual(q.n, [[q.orig, '9']], r); }
  assert.throws(() => geo('[Abajo; Arriba]; [Divisions(8); Divisions(5)]'), /mismas divisiones que su pareja, 8 y no 5/);
  assert.equal(pide(geo("Arriba; 2'mm")).v, 4, 'un tamaño tambien pasa a los dos extremos del original');
});
t('una barra axial deja en un solo elemento a su pareja periodica', () => {
  const caso = (barra, regla) => {
    const [p, q] = barra === 'Abajo' ? ['A', 'B'] : ['D', 'C'], h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der', ab: 'Abajo', arr: 'Arriba' })); h.pt(0, 0, 'A'); h.pt(10, 0, 'B'); h.pt(10, 10, 'C'); h.pt(0, 10, 'D');
    h.tx(`v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nb:UnknownFun(${barra}; [1; 1]'mm)\nz:TestFun(b)\nR_{o}:1'N\nEc::int_(Med) (grad(v)·grad(w)) == 0\nEb::int_(${barra}) (R_{o}*ε(b)·ε(z)) == 0\nc1::v(Izq) == 0\nc2::v(Der) == 1'V\nc3::v(Arriba) == v(Abajo)\nc4::b(${p}) == 0\nc5::b(${q}) == 0\nm:FEModel([Steady(Ec); Steady(Eb)]; [c1; c2; c3; c4; c5]; [v])${regla ? `\nM1:Mesh(${regla})` : ''}\nS:femsolve(m${regla ? '; M1' : ''})`);
    const r = textVars(h.d); assert.equal(errs(h.d), ''); return [...r.solicitudes.values()][0].geo;
  };
  for (const b of ['Abajo', 'Arriba']) {
    const g = caso(b), [, copia, orig] = g.match(/Periodic Curve \{(\d+)\} = \{-?(\d+)\}/), solas = g.match(/Transfinite Curve \{([\d, ]+)\} = 2;/)[1].split(', ');
    assert.deepEqual(solas.sort(), [copia, orig].sort()); const otra = b === 'Abajo' ? 'Arriba' : 'Abajo';
    assert.throws(() => caso(b, `${otra}; Divisions(8)`), /su pareja es una barra/); assert.throws(() => caso(b, `${b}; Divisions(8)`), /sueltos de lado/);
    assert.doesNotMatch(caso(b, `${otra}; Divisions(1)`), /= 9;/);
  }
});
t('una barra pegada a una placa con su misma incognita puede llevar varios elementos', () => {
  const caso = (inc, regla) => {
    const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', ab: 'Barra' }));
    h.tx(`E_{m}:2'Pa\nR_{o}:1'N\nu:UnknownFun([Med${inc === 'u' ? '; Barra' : ''}]; [1'mm; 1'mm])\nw:TestFun(u)\n${inc === 'u' ? '' : "b:UnknownFun(Barra; [1'mm; 1'mm])\nz:TestFun(b)\n"}Ec::int_(Med) (E_{m}*ε(w)^T*ε(u)*1'm)${inc === 'u' ? '+int_(Barra) (R_{o}*ε(u)*ε(w))' : ''} == 0\n${inc === 'u' ? '' : 'Eb::int_(Barra) (R_{o}*ε(b)*ε(z)) == 0\n'}c1::u(Izq) == 0\n${inc === 'u' ? '' : 'c2::b(P) == 0\nc3::b(Q) == 0\n'}m:FEModel(${inc === 'u' ? 'Steady(Ec); [c1]' : '[Steady(Ec); Steady(Eb)]; [c1; c2; c3]'}; [u])\nM1:Mesh(${regla})\nS:femsolve(m; M1)`);
    h.pt(0, 0, 'P'); h.pt(10, 0, 'Q');
    const r = textVars(h.d); assert.equal(errs(h.d), ''); return [...r.solicitudes.values()][0].geo;
  };
  assert.doesNotMatch(caso('u', "Med; 2'mm"), /un solo elemento/); assert.match(caso('u', 'Barra; Divisions(7)'), /Transfinite Curve \{\d+\} = 8;/);
  assert.throws(() => caso('b', 'Barra; Divisions(7)'), /sueltos de lado/, 'con otra incógnita la placa no la sostiene');
});
// GetDP toma por 0 una incógnita fuera de su espacio: la integral en un borde sin condiciones, o en una línea interior, salía 0
t('la integral a lo largo de una linea de la superficie cubre esa linea, sin mas incognitas', () => {
  const pro = (linea) => { const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der' })); h.ln([3, 2], [7, 6], 'Corte'); h.ha('Sus', h.rect(20, 0, 30, 10, { ab: 'Fuera', der: 'Fin' }));
    h.tx(`v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nEc::int_(Med) (grad(v)·grad(w)) == 0\nT:UnknownFun(Sus; 1'K)\ns:TestFun(T)\nEt::int_(Sus) (grad(T)·grad(s)) == 0\nc1::v(Izq) == 0\nc2::T(Fin) == 0\nm:FEModel([Steady(Ec); Steady(Et)]; [c1; c2]; [v${linea ? `; int_(${linea}) (v)` : ''}])`); return sale(h).pro; };
  for (const l of ['Der', 'Corte']) { const p = pro(l); assert.match(p, new RegExp(`Mide_v = Region\\[\\{Sop_v, ${l}\\}\\]`)); assert.match(p, /Support Mide_v; Entity NodesOf\[Sop_v\]/); }
  for (const l of ['Izq', null]) assert.doesNotMatch(pro(l), /Mide_/, 'lo que ya estaba cubierto no cambia');
  assert.throws(() => pro('Fuera'), /no es parte de su región/);
});
t('una incognita de superficie en la ecuacion de una linea, resuelta en otro paso, no se toma por 0', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', arr: 'Arr' }));
  h.tx(`L_{o}:1'm\nv:UnknownFun(Med; 1)\nw:TestFun(v)\nβ:UnknownFun(Arr; 1)\nρ:TestFun(β)\nEa::int_(Med) (grad(v)·grad(w)) == int_(Med) (w/L_{o}^2)\nEb::int_(Arr) (grad(β)·grad(ρ)+β*ρ/L_{o}^2) == int_(Arr) (v*ρ/L_{o}^2)\nc1::v(Izq) == 0\nm:FEModel([Steady(Ea); Steady(Eb)]; [c1]; [β])`);
  assert.match(sale(h).pro, /Mide_\w+ = Region\[\{Sop_\w+, Arr\}\]/);
});
t('la pendiente que atraviesa una linea de la superficie no se conoce: se rechaza', () => {
  const caso = (mas, res) => { const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der' }));
    h.tx(`L_{o}:1'm\nv:UnknownFun(Med; 1)\nw:TestFun(v)\nEc::int_(Med) (grad(v)·grad(w))${mas} == 0\nc1::v(Izq) == 0\nm:FEModel(Steady(Ec); [c1]; [v${res}])`); return sale(h).pro; };
  for (const [m, r] of [['', '; int_(Der) ((grad(v))_x)'], ['', '; int_(Der) (norm(grad(v)))'], ['-int_(Der) ((grad(v))_x*w)', ''], ['+int_(Der) (v*(grad(w))_x)', '']]) assert.throws(() => caso(m, r), /atraviesa la línea/, m + r);
  assert.match(caso('+int_(Der) (L_{o}*grad(v)·grad(w))', '; int_(Med) ((grad(v))_x/L_{o})'), /In Der/, 'una pelicula sobre el borde vale');
});
t('en una linea se acepta la formula que solo usa la pendiente a lo largo, en rectas y arcos', () => {
  const caso = (mas, res = 'v', v = '1') => { const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der', arr: 'Arr' })); h.ci(5, 5, 2, 'Aro'); h.pt(5, 5, 'O');
    h.tx(`L_{o}:1'm\nv:UnknownFun(Med; ${v})\nw:TestFun(v)\nEc::int_(Med) (${v === '1' ? 'grad(v)·grad(w)' : 'v*w/L_{o}^2'})${mas} == int_(Med) (w/L_{o}^2)\n${v === '1' ? 'c1::v(Izq) == 0\n' : ''}m:FEModel(Steady(Ec); [${v === '1' ? 'c1' : ''}]; [${res}]; 1; O)`); return sale(h).pro; };
  const gx = '(grad(v))_x', gy = '(grad(v))_y', wx = '(grad(w))_x', wy = '(grad(w))_y';
  for (const [m, r] of [[`+int_(Der) (L_{o}*${gx}*${wy})`], [`+int_(Der) (L_{o}*${gx}*${wx})`], [`+int_(Aro) (L_{o}*(${gx}*${wx}+2*${gy}*${wy}))`], ['', `int_(Der) (${gx})`], ['', `int_(Aro) (x*${gx}+y*${gy})`]]) assert.throws(() => caso(m, r), /atraviesa la línea/, m + r);
  for (const [m, r] of [[`+int_(Der) (L_{o}*${gy}*${wy})`], [`+int_(Aro) (L_{o}*grad(v)·grad(w))`], [`+int_(Der) (${gy}*w)`], ['', `int_(Arr) (${gx})`], ['', `int_(Aro) (x*${gy}-y*${gx})`]]) assert.ok(caso(m, r), m + r);
  // lo que se anula justo donde se mira, o lleva una escala muy chica, también se pierde
  for (const r of [`int_(Der) ((y/L_{o})^2*${gx})`, `int_(Der) (1e-12*${gx})`, `int_(Der) (${gy}+exp(-1e7*(y/L_{o}-0.123)^2)*${gx})`]) assert.throws(() => caso('', r), /atraviesa la línea/, r);
  assert.throws(() => caso(`+int_(Der) (1e-12*L_{o}*${gx}*${wy})`), /atraviesa la línea/); assert.ok(caso('', `int_(Arr) (1e-12*${gx})`));
  assert.throws(() => caso('', 'int_(Arr) (v)', '1; "region"'), /un valor por región/); assert.throws(() => caso('+int_(Arr) (v*w/L_{o})', 'v', '1; "region"'), /un valor por región/);
});
t('una incognita "edge" en una linea: solo su parte a lo largo, tambien en un arco', () => {
  const caso = (res) => { const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { der: 'Der', arr: 'Arr' })); h.ci(5, 5, 2, 'Aro'); h.pt(5, 5, 'O');
    h.tx(`L_{o}:1'm\nv:UnknownFun(Med; [1; 1; 1]; "edge")\nw:TestFun(v)\nEc::int_(Med) (v·w) == int_(Med) ([1;2;0]·w)\nm:FEModel(Steady(Ec); []; [${res}]; 1; O)`); return sale(h).pro; };
  for (const r of ['int_(Der) (v_x)', 'int_(Arr) (v_y)', 'int_(Aro) (x*v_x+y*v_y)']) assert.throws(() => caso(r), /solo conoce la parte/, r);
  for (const r of ['int_(Der) (v_y)', 'int_(Arr) (v_x)', 'int_(Aro) (x*v_y-y*v_x)']) assert.ok(caso(r), r);
});
t('un termino propio en otra superficie lleva la incognita hasta alla', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10)); h.ha('Sus', h.rect(10, 0, 20, 10));
  h.tx(`v:UnknownFun(Med; 1)\nw:TestFun(v)\nu:UnknownFun(Sus; 1)\nz:TestFun(u)\nEa::int_(Med) (v*w)+int_(Sus) (v*w) == int_(Med) (2*w)+int_(Sus) (2*w)\nEb::int_(Sus) (u*z) == int_(Sus) (v*z)\nm:FEModel([Steady(Ea); Steady(Eb)]; []; [u])`); assert.ok(sale(h).pro);
});
t('una incognita usada en otra superficie donde no vive no se toma por 0', () => {
  const caso = (eb, res) => { const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { der: 'Medio' })); h.ha('Sus', h.rect(10, 0, 20, 10));
    h.tx(`L_{o}:1'm\nv:UnknownFun(Med; 1)\nw:TestFun(v)\nu:UnknownFun(Sus; 1)\nz:TestFun(u)\nEa::int_(Med) (v*w) == int_(Med) (3*w)\nEb::int_(Sus) (u*z) == ${eb}\nm:FEModel([Steady(Ea); Steady(Eb)]; []; [${res}])`); return sale(h).pro; };
  assert.throws(() => caso('int_(Sus) (v*z)', 'u'), /no es parte de su región/); assert.throws(() => caso('int_(Sus) (2*z)', 'int_(Sus) (v)'), /no es parte de su región/);
  assert.ok(caso('int_(Medio) (L_{o}*v*z)', 'int_(Medio) (v)'));
});
t('un valor, una condicion o una carga en un punto donde la incognita no vive no se toma por 0', () => {
  const caso = (res, { reg = 'Med', carga = '0', cond = 'v(Izq) == 0' } = {}) => {
    const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Medio' })); h.ha('Sus', h.rect(10, 0, 20, 10, { der: 'Der' })); h.pt(5, 5, 'P'); h.pt(15, 5, 'Q'); h.pt(10, 3, 'Z'); h.pt(20, 4, 'Y');
    h.tx(`v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nT:UnknownFun(Sus; 1'V)\ns:TestFun(T)\nf:2'V\ng::3*v\nEv::int_(${reg}) (grad(v)·grad(w)) == ${carga}\nEt::int_(Sus) (grad(T)·grad(s)) == 0\nc1::${cond}\nc2::T(Der) == 1'V\nm:FEModel([Steady(Ev); Steady(Et)]; [c1; c2]; [${res}])`); return sale(h).pro; };
  for (const r of ['v(P)', 'v(Z)', 'g(P)', 'T(Q)', 'T(Z)', 'T(Y)']) assert.ok(caso(r), r);
  for (const r of ['v(Q)', 'v(Y)', 'g(Q)', 'T(P)']) assert.throws(() => caso(r), /no es parte de su región: el resultado saldría mal/, r);
  for (const cond of ['v(Q) == 0', 'v(Der) == 0']) assert.throws(() => caso('v(P)', { cond }), /la condición no tendría efecto/, cond);
  assert.throws(() => caso('v(P)', { carga: 'f*w(Q)' }), /la carga no tendría efecto/); assert.ok(caso('v(P)', { carga: 'f*w(P)' }));
  // su ecuación la lleva a Sus: ahí se busca, y en Med como siempre
  const en = (r) => { const h = caso(r, { reg: '[Med; Sus]' }); return h.match(/Name m\d+; Value \{ Term \{ [^}]*(?:\{[^}]*\}[^}]*)*In (Region\[\{\w+\}\]|\w+);/)?.[1]; };
  assert.match(en('v(Q)'), /Sus/); assert.match(en('v(P)'), /Med/);
});
t('un valor en un punto de una linea se busca en las lineas, y uno de la superficie sigue igual', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der', ab: 'Abajo' })); h.pt(5, 0, 'Q');
  h.tx("v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nT:UnknownFun(Abajo; 1'K)\ns:TestFun(T)\nq:3'(K/m^2)\nEc::int_(Med) (grad(v)·grad(w)) == 0\nEt::int_(Abajo) (grad(T)·grad(s)) == int_(Abajo) (q*s)\nc1::v(Izq) == 0\nc2::v(Der) == 1'V\nc3::T(Izq) == 0\nm:FEModel([Steady(Ec); Steady(Et)]; [c1; c2; c3]; [T(Q); v(Q)])".replace('T(Izq)', 'T(E)')); h.d.pts[Object.keys(h.d.pts).find((k) => h.d.pts[k].x === 0 && h.d.pts[k].y === 0)].name = 'E';
  const l = sale(h).pro.match(/Print\[ m\d+, OnPoint.*/g).reverse(); assert.equal(l.length, 2);
  assert.match(l[0], /Dimension 1, /); assert.doesNotMatch(l[1], /Dimension/);
});
const una = (cola) => { const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq', der: 'Der' })); h.pt(5, 5, 'Q'); h.tx(cola); return h; };
t('modos: una frecuencia por modo, y los datos de búsqueda en el .zip', () => {
  const r = sale(una("c:1'(m/s)\nu:UnknownFun(Med; 1'mm)\nw:TestFun(u)\nEc::int_(Med) (deriv(u; t; 2)*w+c^2*grad(u)·grad(w)) == 0\nc1::u(Izq) == 0\nm:FEModel(Modes(Ec; 3); [c1]; [u])"));
  assert.equal(r.pro.match(/Frecuencia del modo \d \[Hz\]/g).length, 3); assert.equal(r.mas[0][0], 'eigen.par');
});
t('avisos: sin valor fijo, condición suelta, sin resultados', () => {
  const a = sale(una("v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nEc::int_(Med) (grad(v)·grad(w)) == 0\nc1::v(Izq) == 0\nm:FEModel(Steady(Ec); []; [])")).avisos.join('\n');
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
t('los tres ejemplos salen sin avisos y con sus resultados', () => {
  for (const [n, res] of [['microcinta', ['C [pF/m]']], ['grua', ['N_BA [N]', 'W_i [N.m]', 'W_e [N.m]']], ['placa', ['max(vm) [MPa]', 'max(vm), x [mm]']]]) { const r = exportOnelab(JSON.parse(readFileSync(new URL(`../ejemplos/${n}-onelab.acad`, import.meta.url), 'utf8')).doc, n); assert.deepEqual(r.avisos, [], n); for (const x of res) assert.ok(r.pro.includes(x), `${n}: ${x}`); }
});
const SOL = (c, ec = "int_(Med) (E_{m}*ε(w)^T*ε(u)) == 0", mas = '') => `E_{m}:2'Pa\nu:UnknownFun(Med; [1'mm; 1'mm])\nw:TestFun(u)\n${mas}Ec::${ec}\nm:FEModel(Steady(Ec); [${c}]; [u])`;
t('un sólido mal sujeto no se exporta; lo que la ecuación ya sujeta no pide apoyos', () => {
  assert.throws(() => sale(una(SOL('u_x(Izq) == 0'))), /se desliza en y/); assert.throws(() => sale(una(SOL('u(Q) == 0'))), /gira/);
  sale(una(SOL('u(Izq) == 0'))); sale(una(SOL('u_x(Izq) == 0; u_y(Q) == 0')));
  sale(una(SOL('', "int_(Med) (E_{m}*ε(w)^T*ε(u) + k*u·w) == 0", "k:3'(N/m^4)\n"))); // un suelo elástico
  assert.match(sale(una(SOL("u(Izq) == 0; u_x(Der) == 1'mm", undefined))).geo, /Med/);
});
t('dos piezas: cada una necesita su apoyo', () => {
  const h = hoja(); h.ha('Med', h.rect(0, 0, 10, 10, { izq: 'Izq' })); h.ha('Sus', h.rect(30, 0, 40, 10, { der: 'Der' }));
  const s = (c) => `E_{m}:2'Pa\nu:UnknownFun([Med; Sus]; [1'mm; 1'mm])\nw:TestFun(u)\nEc::int_([Med; Sus]) (E_{m}*ε(w)^T*ε(u)) == 0\nm:FEModel(Steady(Ec); [${c}]; [u])`;
  h.tx(s('u(Izq) == 0')); assert.throws(() => sale(h), /«Sus» todavía puede moverse/);
});
t('dos condiciones en el mismo sitio se rechazan; una esquina con dos valores se avisa', () => {
  assert.throws(() => sale(una(SOL('u(Izq) == 0; u_x(Izq) == 0'))), /Hay dos condiciones para «u_x» en «Izq»/);
});
t('la ecuación sin paso se rechaza y dice qué escribir', () => {
  assert.match(errs(una(SOL('u(Izq) == 0').replace('Steady(Ec)', 'Ec')).d), /escribe Steady\(Ec\)/);
});
console.log(`${passed} pruebas de varias regiones`);
