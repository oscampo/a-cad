// «Renombrar variable» (params.renameTextVar): el nombre de una variable de texto cambia en todo el dibujo de una vez, sin pasar por un estado a medias.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { renameTextVar, textVarErrors, textVars } from '../src/params.js';
import { setAngleMode } from '../src/expr.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (...texts) => { const d = newDoc(); d.angles = 'rad'; d.decimal = '.'; setAngleMode(d); for (const x of texts) addText(d, addPoint(d, 0, 0), x, { h: 5 }); return d; };
const txt = (d) => Object.values(d.texts).map((x) => x.text);
const eq = (d, ...want) => assert.deepEqual(txt(d), want);

t('una variable: su definicion y sus usos cambian, y no quedan errores', () => {
  const d = mk('$$l1:2$$', '$$x:l1*3$$', '$$l1*2=$$', '$$l10:7$$');
  const r = renameTextVar(d, 'l1', 'L1');
  assert.equal(r.error, undefined);
  eq(d, '$$L1:2$$', '$$x:L1*3$$', '$$L1*2=$$', '$$l10:7$$'); // l10 es otro nombre
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(textVars(d).vals.x.v, 6);
});

t('el pendulo doble: S (el odesolve) da lo mismo con las longitudes renombradas', () => {
  const eqs = "odesolve([(m1+m2)*l1*a''(t) + m2*l2*b''(t)*cos(a(t)-b(t)) + m2*l2*b'(t)^2*sin(a(t)-b(t)) + (m1+m2)*g*sin(a(t)) == 0; m2*l2*b''(t) + m2*l1*a''(t)*cos(a(t)-b(t)) - m2*l1*a'(t)^2*sin(a(t)-b(t)) + m2*g*sin(b(t)) == 0]; [a(0)==2; b(0)==1; a'(0)==0; b'(0)==0]; [a(t); b(t)]; 0; 1; 20)";
  const d = mk('$$l1:1$$', '$$m1:0.1$$', '$$l2:0.2$$', '$$m2:0.05$$', '$$g:9.81$$', '$$S:' + eqs + '$$');
  const before = textVars(d).vals.S.mat.map((r) => [...r]);
  assert.equal(renameTextVar(d, 'l1', 'L1').error, undefined);
  assert.equal(renameTextVar(d, 'l2', 'L2').error, undefined);
  assert.ok(txt(d)[5].includes('*L1*') && txt(d)[5].includes('*L2*') && !/\bl[12]\b/.test(txt(d)[5]));
  assert.deepEqual(textVarErrors(d), []);
  assert.deepEqual(textVars(d).vals.S.mat, before);
});

t('errores sin tocar nada: nombre ya usado, reservado, mal formado, de un elemento, o una variable que no existe', () => {
  const d = mk('$$l1:2$$', '$$k:3$$');
  const snap = JSON.stringify(d.texts);
  for (const [to, re] of [['k', /Ya existe/], ['sin', /función o constante/], ['2x', /empieza con una letra/], ['', /nombre nuevo/]]) assert.match(renameTextVar(d, 'l1', to).error, re, to);
  assert.match(renameTextVar(d, 'zz', 'q').error, /no es una variable/);
  assert.equal(JSON.stringify(d.texts), snap);
});

t('el nombre nuevo puede llevar subindice: L_{1}, L_{tot}, L_1', () => {
  for (const to of ['L_{1}', 'L_{tot}', 'L_1', 'L_{1,2}']) {
    const d = mk('$$L1:2$$', '$$y:L1*3=$$');
    assert.equal(renameTextVar(d, 'L1', to).error, undefined, to);
    eq(d, `$$${to}:2$$`, `$$y:${to}*3=$$`);
    assert.deepEqual(textVarErrors(d), [], to);
    assert.equal(textVars(d).vals.y.v, 6, to);
  }
  assert.match(renameTextVar(mk('$$L1:2$$'), 'L1', 'a b').error, /subíndice opcional/);
  assert.match(renameTextVar(mk('$$L:[1,2,3]$$', '$$L1:2$$'), 'L1', 'L_1').error, /se leería como su elemento/); // L_1 seria el elemento 1 del vector L
});

t('el parametro de una funcion no es la variable: «g(l1):l1*2» queda igual', () => {
  const d = mk('$$l1:5$$', '$$g(l1):l1*2$$', '$$y:g(l1)=$$');
  assert.equal(renameTextVar(d, 'l1', 'L1').error, undefined);
  eq(d, '$$L1:5$$', '$$g(l1):l1*2$$', '$$y:g(L1)=$$');
  assert.deepEqual(textVarErrors(d), []);
});

t('vectores: v_(2) y v_i siguen a v; y lo que hay dentro de un indice', () => {
  const d = mk('$$v:[1,2,3]$$', '$$w:v_(2)$$', '$$k:2$$', '$$z:v_(k)$$');
  assert.equal(renameTextVar(d, 'v', 'u').error, undefined);
  eq(d, '$$u:[1,2,3]$$', '$$w:u_(2)$$', '$$k:2$$', '$$z:u_(k)$$');
  assert.equal(renameTextVar(d, 'k', 'q').error, undefined);
  assert.equal(txt(d)[3], '$$z:u_(q)$$');
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(textVars(d).vals.z.v, 2);
});

t('asignacion multiple: cada nombre de la lista cambia', () => {
  const d = mk('$$[a,b]:[1,2]$$', '$$c:a+b$$');
  assert.equal(renameTextVar(d, 'a', 'p').error, undefined);
  eq(d, '$$[p,b]:[1,2]$$', '$$c:p+b$$');
  assert.deepEqual(textVarErrors(d), []);
});

t('scripts: un bloque cambia; el parametro o lo local de una funcion no', () => {
  const d = mk('$$l1:4$$', '%\n  v:l1*2', '%f(l1):\n  return l1+1', '%h(x):\n  t:x\n  return t*l1');
  const r = renameTextVar(d, 'l1', 'L1');
  assert.equal(r.error, undefined);
  assert.equal(r.scripts, 2); assert.equal(r.skipped, 1);
  eq(d, '$$L1:4$$', '%\n  v:L1*2', '%f(l1):\n  return l1+1', '%h(x):\n  t:x\n  return t*L1');
  assert.deepEqual(textVarErrors(d), []);
});

t('formulas de cotas, actuadores y graficas que la leian', () => {
  const d = mk('$$l1:4$$');
  d.cons = { k1: { t: 'DIST', refs: ['p1', 'p2'], v: 4, name: 'D1', expr: 'l1*2', scaleExpr: 'l1' } };
  d.acts = { m1: { kind: 'MR', expr: 'l1*t' } };
  d.graphs = { g1: { series: ['l1 vs t', 'q vs t'] } };
  const r = renameTextVar(d, 'l1', 'L1');
  assert.equal(r.error, undefined);
  assert.equal(d.cons.k1.expr, 'L1*2'); assert.equal(d.cons.k1.scaleExpr, 'L1'); assert.equal(d.acts.m1.expr, 'L1*t');
  assert.deepEqual(d.graphs.g1.series, ['L1 vs t', 'q vs t']);
});

console.log(`\n${passed} pruebas de renombrar variable pasaron`);
