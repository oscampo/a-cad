// Varios modelos y soluciones con un índice: en un bloque «%» y en la hoja, S_(k).W, S.W y sus gráficas. Sin motor: los resultados se ponen a mano.
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { textVars } from '../src/params.js';
import { computeGraph } from '../src/graphs.js';
import { guardarFem } from '../src/femresult.js';
import { exprRefs } from '../src/expr.js';
import { textValue } from '../src/text.js';

const MOD = "FEModel(Steady(Ec); [c1; c2]; [u(B); σ(A); W]; 1/10)";
const st = { color: 'auto', w: 1, ltype: 'continua', ls: 1 };
function barra(...textos) {
  const d = Object.assign(M.newDoc(), { calc: 2, subs: 1, decimal: '.', dimText: true, dimH: 3.7, angles: 'rad', page: { w: 215.9, h: 400, m: 20, x0: 0, y0: 0 }, grps: {}, graphs: {} });
  const pt = (x, y, name) => { const p = M.addPoint(d, x, y); Object.assign(d.pts[p], { fixed: true, ...(name ? { name } : {}) }); return p; };
  const l = M.addLine(d, pt(50, 100, 'A'), pt(150, 100, 'B'), st); d.lines[l].name = 'Barra';
  const base = ["$E_{b}:200'GPa$ $A_{b}:100'mm^2$ $F:10'kN$ $Areas:[100, 200, 300]'mm^2$ $Fuerza:[10, 20]'kN$",
    "$u:UnknownFun(Barra; [1'mm; 1'mm])$ $w:TestFun(u)$",
    '$Ec::int_(Barra) (E_{b}*A_{b}*ε(u)*ε(w)) == F*w_x(B)$ $c1::u(A) == 0$ $c2::u_y(B) == 0$ $σ::E_{b}*ε(u)$ $W::int_(Barra) (E_{b}*A_{b}*ε(u)^2)$'];
  const ids = [...base, ...textos].map((t, i) => M.addText(d, pt(20, 80 - 12 * i), t, { h: 3, anchor: 'tl' }));
  d.t = ids.slice(base.length);
  return d;
}
// Resuelve todo lo pedido: la salida i de la solicitud n vale 10 n + i
function resuelve(d, valor = (n, i) => 10 * n + i) {
  let n = 0; const hechas = new Set();
  for (let v = 0; v < 5; v++) for (const [f, m] of textVars(d).solicitudes) { if (hechas.has(f)) continue; hechas.add(f); n++; guardarFem(d, m, m, Object.fromEntries(m.calculo.salidas.map((q, i) => [q.nm, valor(n, i, m)]))); }
  return textVars(d);
}
const uno = `%\nfor k in 1..3:\n  A_{b}: Areas_(k)\n  m_(k): ${MOD}\n  S_(k): femsolve(m_(k))`;
const err = (s) => [...s.blockErrs.values(), ...[...s.errs.values()].map(String)].join(' | ');
let n = 0; const t = (nombre, f) => { f(); n++; };

t('un bloque pide una solución por vuelta, y espera sin errores', () => {
  const d = barra(uno, '$a:S_(2).W$ $k:3$ $b:S_(k).σ(A)$ $c:S.W$ $h:S_2.W$ $g:S_(1).u(B)_(1)$', '%\nfor q in 1..3:\n  r_(q): S_(q).W/2');
  const s = textVars(d);
  assert.equal(s.solicitudes.size, 3); assert.equal(err(s), ''); assert.ok(s.esperandoFem.has('S') && s.esperandoFem.has('a') && s.esperandoFem.has('r'));
  assert.doesNotMatch(textValue(d, d.texts[d.t[1]]), /⚠/);
  const f = resuelve(d); assert.equal(err(f), '');
  const W = [1, 2, 3].map((k) => f.vals['S_' + k].gen.f.W.v);
  assert.equal(new Set(W).size, 3);
  assert.equal(f.vals.a.v, W[1]); assert.equal(f.vals.h.v, W[1]); assert.deepEqual(f.vals.c.mat, W.map((x) => [x])); assert.deepEqual(f.vals.r.mat, W.map((x) => [x / 2]));
  assert.equal(f.vals.b.v, f.vals.S_3.gen.f['σ(A)'].v); assert.equal(f.vals.g.v, f.vals.S_1.gen.f['u(B)'].mat[0][0]);
  assert.equal(+f.vals['A_{b}'].v.toPrecision(6), 0.0003, 'debajo del bloque queda el último valor');
});
t('dos índices dan una matriz: una fila por el primero', () => {
  const d = barra(`%\nfor i in 1..3:\n  A_{b}: Areas_(i)\n  for j in 1..2:\n    F: Fuerza_(j)\n    m_(i; j): ${MOD}\n    S_(i; j): femsolve(m_(i; j))`, '$c:S.W$ $a:S_(3; 1).W$');
  const f = resuelve(d); assert.equal(err(f), ''); assert.equal(f.solicitudes.size, 6);
  assert.deepEqual([f.vals.c.mat.length, f.vals.c.mat[0].length], [3, 2]); assert.equal(f.vals.a.v, f.vals.c.mat[2][0]);
  const g = resuelve(barra(`%\nfor i in 1..3:\n  A_{b}: Areas_(i)\n  for j in 1..2:\n    F: Fuerza_(j)\n    m_(i; j): ${MOD}\n    S_(i; j): femsolve(m_(i; j))`, '$a:S.u(B)$ $b:(S.u(B)_(3,1))_(1)$ $c:S.u(B)_(3,:)$ $h:S_(3; 1).u(B)_(1)$'));
  assert.equal(err(g), ''); assert.deepEqual([g.vals.a.cells.length, g.vals.a.cells[0].length, g.vals.c.cells[0].length], [3, 2, 2], 'un vector en cada posición');
  assert.deepEqual(g.vals.a.cells[2][0].obj.m, g.vals['S_{3,1}'].gen.f['u(B)'].mat); assert.equal(g.vals.b.v, g.vals.h.v);
  assert.match(err(resuelve(barra(uno.replace('1..3', '[1, 3]'), '$a:S.u(B)$'))), /«S.u\(B\)» no se puede reunir/, 'el motivo real, no «u todavía no tiene un valor»');
  assert.match(err(resuelve(barra(uno, '$a:S_(1; 2).W$'))), /«S» lleva un índice/);
});
t('en la hoja, S_1 y S_(1) son el mismo elemento', () => {
  const f = resuelve(barra(`$m_1:${MOD}$ $S_1:femsolve(m_1)$`, `$A_{b}:200'mm^2$ $m_(2):${MOD}$ $S_(2):femsolve(m_(2))$`, '$c:S.W$ $a:S_1.W$'));
  assert.equal(err(f), ''); assert.deepEqual(f.vals.c.mat, [[f.vals.a.v], [f.vals.S_2.gen.f.W.v]]);
  const g = resuelve(barra(`$S:7$ $m_1:${MOD}$ $S_1:femsolve(m_1)$ $a:S_1.W+0*S'J$`)); assert.equal(err(g), '', 'si S ya vale otra cosa, S_1 sigue siendo una variable suelta'); assert.equal(g.vals.S.v, 7);
});
t('if, y for sobre un vector con unidades', () => {
  const f = resuelve(barra(`%\nn: 0\nfor a in Areas:\n  n: n+1\n  if n == 2:\n    A_{b}: 50'mm^2\n  else:\n    A_{b}: a\n  m_(n): ${MOD}\n  S_(n): femsolve(m_(n))`));
  assert.equal(err(f), ''); assert.deepEqual([1, 2, 3].map((k) => +(f.models.get('m_' + k)['A_{b}'].v * 1e6).toFixed(6)), [100, 50, 300]);
});
t('un modelo que usa otra solución se rearma cuando esa llega', () => {
  const d = barra(`%\nm_(1): ${MOD}\nS_(1): femsolve(m_(1))\nA_{b}: S_(1).W/(1'J)*1'mm^2\nm_(2): ${MOD}\nS_(2): femsolve(m_(2))`);
  assert.equal(textVars(d).solicitudes.size, 1); let f = resuelve(d, () => 5); assert.equal(err(f), ''); assert.equal(f.solicitudes.size, 2);
  const a = [...f.solicitudes.keys()][1]; delete d.salidaFem; delete d.salidasFem; f = resuelve(d, () => 6); assert.notEqual([...f.solicitudes.keys()][1], a);
});
t('los errores dicen la línea, y no se encadenan', () => {
  const f = resuelve(barra(uno.replace('1..3', '1..4'), '$a:S_(1).W$'));
  assert.match(err(f), /^línea 3: .*Índice fuera de rango/); assert.equal(f.errs.size, 1); assert.ok(f.vals.a, 'lo que ya se resolvió se lee');
  assert.match(err(textVars(barra(uno.replace('1..3', '1..120').replace('Areas_(k)', "k'mm^2")))), /línea 5: el bloque pide más de 100 soluciones/);
  assert.match(err(textVars(barra(uno + '\nwhile 1<0:\n  z: 1'))), /línea 6: «while» no va en un bloque que arma modelos/);
  assert.match(err(resuelve(barra(uno, '$a:S_(4).W$'))), /No hay «S_\(4\)»/);
  assert.match(err(resuelve(barra(uno.replace('1..3', '[1, 3]'), '$a:S.W$'))), /«S.W» no se puede reunir/);
  assert.match(err(textVars(barra(`% f(n):\n  m: ${MOD}\n  return m`, '$a:f(1)$'))), /«FEModel» va solo a la derecha/);
});
t('un bloque sin modelos no cambia', () => {
  const f = textVars(barra('%\nfor k in 1..3:\n  A_{b}: Areas_(k)\nz: 2*k'));
  assert.equal(f.solicitudes.size, 0); assert.equal(err(f), '');
});
t('una gráfica elige el caso por su índice', () => {
  const d = barra(uno.replace('W]; 1/10', 'σ]; 1/10'), '$k:2$'), g = { x: 20, y: -100, w: 80, h: 60, series: ['Map(S_(k).σ)'] };
  assert.match(computeGraph(d, g).error, /Esperando el resultado de «S»/);
  resuelve(d); assert.match(computeGraph(d, g).error, /«S_2.σ»/, 'pide el mapa del caso 2');
  assert.match(computeGraph(d, { ...g, series: ['Map(S_(9).σ)'] }).error, /No hay «S_\(9\)»/);
  assert.deepEqual(exprRefs('norm(S_2.u)'), ['S_2.u']);
});
t('al cambiar lo que se pide, una fórmula ya leída da su motivo', () => {
  const T = [`$m:${MOD}$ $S:femsolve(m)$`, '$a:S.u(B)$'];
  assert.equal(err(resuelve(barra(...T))), '');
  const m = err(resuelve(barra(T[0].replace('u(B); ', ''), T[1]))); assert.match(m, /«S»|«u»/); assert.doesNotMatch(m, /Cannot read/);
});
console.log(`${n} pruebas de listas de soluciones pasaron`);
