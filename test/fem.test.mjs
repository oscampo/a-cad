// De la notación al .pro de GetDP (fem.js): los términos que salen de cada ecuación, y los errores. Los números se comprueban con tools/getdp/casos.mjs, que pide GetDP y Gmsh.
import assert from 'node:assert/strict';
import { hacer } from '../tools/getdp/lib.mjs';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const R = { Med: { id: 1, dim: 2 }, Otra: { id: 4, dim: 2 }, Izq: { id: 2, dim: 1, pts: ['a', 'd'] }, Der: { id: 3, dim: 1, pts: ['b', 'c'] }, Aba: { id: 5, dim: 1, pts: ['a', 'b'] }, A: { id: 6, dim: 0, xyz: [0, 0, 0] } };
const pro = (s, o) => hacer(s, R, o).pro, no = (s, re, o) => assert.throws(() => pro(s, o), re);
const calor = (ec, paso, cond = 'c1', antes = '') => `${antes}T:UnknownFun(Med; 1'K)\ns:TestFun(T)\nk:2'(W/m*K^-1)\nρ:3'(J/m^3*K^-1)\nq:5'(W/m^2)\nEc::${ec}\nc1::T(Izq) == 0\nm:FEModel(${paso}; [${cond}]; [T])`;
const BASE = 'int_(Med) (k*grad(T)·grad(s)) == int_(Der) (q*s)';
const tiene = (p, ...xs) => xs.forEach((x) => assert.ok(p.includes(x), `falta «${x}» en:\n${p.slice(p.indexOf('Formulation {'), p.indexOf('PostProcessing {'))}`));

t('una ecuación lineal: un término por operador, y la carga aparte', () => {
  const p = pro(calor(BASE, 'Steady(Ec)'));
  tiene(p, 'Integral { [ k * Dof{d T}, {d T} ]; In Med; Jacobian JV;', 'Integral { [ -q, {T} ]; In Der; Jacobian JS;', 'Generate[S1]; Solve[S1];');
  assert.ok(!p.includes('While['));
  no(calor(BASE, 'Ec'), /escribe Steady\(Ec\)/); no(calor(BASE, '[Ec]'), /cómo se resuelve/);
});
t('h*(T-T_a) se parte sola en incógnita y dato', () => {
  const p = pro(calor("int_(Med) (k*grad(T)·grad(s)) + int_(Der) (h*(T-T_{a})*s) == 0", 'Steady(Ec)', 'c1', "h:4'(W/m^2*K^-1)\nT_{a}:300'K\n"));
  tiene(p, '[ h * Dof{T}, {T} ]; In Der', '[ -h*T_a, {T} ]; In Der');
});
t('la misma ecuación con otro paso: tiempo y frecuencia', () => {
  const ec = 'int_(Med) (ρ*deriv(T; t)*s+k*grad(T)·grad(s)) == int_(Der) (q*s)';
  tiene(pro(calor(ec, "Transient(Ec; [0; 1'min]; 2's)")), 'DtDof [ rho * Dof{T}, {T} ]', 'TimeLoopTheta[0, 60, 2, 1]');
  tiene(pro(calor(ec, "Harmonic(Ec; 50'Hz)")), 'Type Complex; Frequency 50;');
  no(calor(ec, 'Steady(Ec)'), /usa Transient o Harmonic/);
});
t('un coeficiente que depende de la incógnita: Newton, y pide Iterate', () => {
  const s = (p) => calor('int_(Med) (k*(1+β*T)*grad(T)·grad(s)) == int_(Der) (q*s)', p, 'c1', "β:1/(1'K)\n");
  no(s('Steady(Ec)'), /no es lineal/);
  tiene(pro(s('Iterate(Steady(Ec); 1e-6; 30)')), '* Dof{T}, {d T} ]', '* Dof{d T}, {d T} ]', 'GetResidual[S1, $r1]', 'Veces que no convergio');
});
t('dos físicas: juntas en un sistema, o por turnos en dos', () => {
  const s = (p) => `v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nT:UnknownFun(Med; 1'K)\ns:TestFun(T)\nσ:2'(S/m)\nk:2'(W/m*K^-1)\nE1::int_(Med) (σ*grad(v)·grad(w)) == 0\nE2::int_(Med) (k*grad(T)·grad(s)) == int_(Med) (σ*norm(grad(v))^2*s)\nc1::v(Izq) == 0\nc2::v(Der) == 1'V\nc3::T(Izq) == 0\nm:FEModel(${p}; [c1; c2; c3]; [T])`;
  const n = (x) => (pro(x).match(/NameOfFormulation E\d; \}/g) ?? []).length;
  assert.equal(n(s('Iterate(Steady([E1; E2]); 1e-6; 30)')), 1); assert.equal(n(s('Iterate([Steady(E1); Steady(E2)]; 1e-6; 30)')), 2);
  no(s('Steady(E1)'), /Ninguna ecuación calcula «T»/);
});
t('un campo complejo se lee desde el sistema real en su marco', () => {
  const p = pro("v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nT:UnknownFun(Med; 1'K)\ns:TestFun(T)\nσ:2'(S/m)\nk:2'(W/m*K^-1)\nE1::int_(Med) (σ*grad(v)·grad(w)) == 0\nE2::int_(Med) (k*grad(T)·grad(s)) == int_(Med) (σ*norm(grad(v))^2/2*s)\nc1::v(Izq) == 0\nc2::v(Der) == 1'V\nc3::T(Izq) == 0\nm:FEModel(Iterate([Harmonic(E1; 50'Hz); Steady(E2)]; 1e-6; 9); [c1; c2; c3]; [T; norm(v)])");
  tiene(p, '<v>[SquNorm[CompX[{d v}]]]');
});
t('materiales por región, y reacción solo en la componente fija', () => {
  tiene(pro("k_{m}:RegionFun([Med; Otra]; [2; 3])\nT:UnknownFun([Med; Otra]; 1'K)\ns:TestFun(T)\nEc::int_([Med; Otra]) (k_{m}*grad(T)·grad(s)) == 0\nc1::T(Izq) == 0\nm:FEModel(Steady(Ec); [c1]; [-k_{m}*grad(T)])"), '[ 2 * Dof{d T}, {d T} ]; In Med', '[ 3 * Dof{d T}, {d T} ]; In Otra');
  const p = pro("u:UnknownFun(Med; [1'mm; 1'mm])\nw:TestFun(u)\nE:2'Pa\nEc::int_(Med) (E*ε(w)^T*ε(u)) == 0\nc1::u_x(Izq) == 0\nm:FEModel(Steady(Ec); [c1]; [reaction(u; Izq)])");
  tiene(p, 'GroupsOfNodesOf[Uno_u_x]'); assert.ok(!p.includes('Uno_u_y'), 'la otra componente queda libre');
});
t('un solo valor en un borde: hay que decirlo', () => {
  const s = (c) => `v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nσ:2'(S/m)\nI:1'(A/m)\nEc::int_(Med) (σ*grad(v)·grad(w)) == I*w(Der)\nc1::v(Izq) == 0\nc2::v(Der) == const\nm:FEModel(Steady(Ec); [${c}]; [v(Der)])`;
  no(s('c1'), /v\(Der\) == const/); tiene(pro(s('c1; c2')), 'GlobalTerm { [ -m_I, {v_en_Der} ]; In Der; }');
  no("v:UnknownFun(Med; 1'V)\nw:TestFun(v)\nσ:2'(S/m)\nEc::int_(Med) (σ*grad(v)·grad(w)) == 0\nc1::v(Izq) == const\nc2::v(Aba) == const\nm:FEModel(Steady(Ec); [c1; c2]; [v])", /se tocan/);
});
t('V×curl(a) no es V*curl(a)', () => {
  const p = pro("a:UnknownFun(Med; [0; 0; 1'Wb/m])\nw:TestFun(a)\nν:2'(A^2/N)\nσ:3'(S/m)\nV:[4; 0]'(m/s)\nEc::int_(Med) (ν*curl(a)·curl(w) - σ*(V×curl(a))·w) == 0\nc1::a(Izq) == 0\nm:FEModel(Steady(Ec); [c1]; [curl(a)])");
  tiene(p, '[ nu * Dof{d a_z}, {d a_z} ]', '* Dof{d a_z}, {a_z} ]');
});
t('unidades y nombres: cada error dice qué corregir', () => {
  no(calor('int_(Med) (k*grad(T)·grad(s)) == int_(Med) (q*s)', 'Steady(Ec)'), /Una suma mezcla/);
  no(calor('int_(Med) (k*grad(T)·grad(s)) == int_(Nada) (q*s)', 'Steady(Ec)'), /«Nada»/);
  no(calor('int_(Med) (k*grad(T)·grad(T)) == int_(Der) (q*s)', 'Steady(Ec)'), /no lleva la prueba/);
  no(calor('int_(Med) (ρ*deriv(T; t)*s) == int_(Der) (q*s)', "Transient(Ec; [0; 1's]; 1's)", 'c1', "t:2'mm\n"), /«t» es una variable del dibujo/);
});
console.log(`${passed} pruebas de fem.js`);
