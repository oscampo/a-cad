// eval(texto; 1) deja como variables del dibujo lo que el texto asigna, y num2str(x; "exacto") es de ida y vuelta con str2num.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars } from '../src/params.js';
import { evalExpr } from '../src/expr.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (...lines) => { const d = newDoc(); lines.forEach((l, i) => addText(d, addPoint(d, 0, 100 - i * 10), l.startsWith('%') ? l : '$$' + l + '$$', { h: 5 })); return d; };
const st = (...lines) => textVars(mk(...lines));
const err = (s, n) => [...s.errs].find(([k]) => k === n)?.[1];
const ev = (e, vars = {}) => evalExpr(e, { vars, allowMat: true, allowCplx: true });

t('num2str(x; "exacto") vuelve a dar el mismo valor con str2num (decimales, radianes, matriz, cadena, unidad, complejo)', () => {
  assert.equal(ev('num2str(1/3; "exacto")').str, '0.333333333333333');
  assert.ok(Math.abs(ev('sin(str2num(num2str(π/4; "exacto")))').value - Math.SQRT1_2) < 1e-12, 'conserva los radianes');
  assert.equal(ev('num2str("ab""c"; "exacto")').str, '"ab""c"');
  assert.equal(ev('str2num(num2str("ab""c"; "exacto"))').str, 'ab"c');
  assert.equal(ev('num2str([1.123456789012, 2; 3, 4]; "exacto")').str, '[1.123456789012, 2; 3, 4]');
  assert.equal(ev("num2str(5'mm; \"exacto\")").str, "5'mm");
  assert.ok(Math.abs(ev("str2num(num2str(5'mm; \"exacto\"))").value - 0.005) < 1e-15);
  assert.equal(ev('num2str(2+3j; "exact")').str, '2+3j');
  assert.equal(ev('num2str(1/3; 4)').str, '0.3333', 'con n decimales sigue igual');
  assert.throws(() => ev('num2str(7; "otro")'), /exacto/);
});

t('eval(texto; 1): las variables que asigna quedan en el dibujo; sin el 1, son locales', () => {
  const s = st('w:eval("test_{b}:10;test_{h}:2;test_{area}:test_{b}*test_{h}"; 1)', 'y:eval("q:5"; 0)', 'z:eval("p:6")');
  assert.equal(s.errs.size, 0, [...s.errs.values()].join('|'));
  assert.equal(s.vals['test_{b}'].v, 10); assert.equal(s.vals['test_{h}'].v, 2); assert.equal(s.vals['test_{area}'].v, 20);
  assert.ok(!('q' in s.vals) && !('p' in s.vals));
});

t('eval(texto; 1): cadenas, vectores y variables ya existentes; las usa lo que viene despues', () => {
  const s = st('k:3', 'z:eval("k:9;nm:""x"";v:[1,2,3];k"; 1)', 'r:k+v_(2)');
  assert.equal(s.errs.size, 0, [...s.errs.values()].join('|'));
  assert.equal(s.vals.k.v, 9, 'una variable que existia toma el valor nuevo');
  assert.equal(s.vals.nm.str, 'x');
  assert.deepEqual(s.vals.v.vec, [1, 2, 3]);
  assert.equal(s.vals.r.v, 11);
});

t('eval(texto; 1): solo en definiciones (no en una salida con =); los nombres invalidos dan error', () => {
  const s = st('eval("e1:7"; 1)=', 'a:eval("pi:1"; 1)', 'self:eval("self:1"; 1)');
  assert.ok(!('e1' in s.vals));
  assert.match(err(s, 'a'), /pi/); assert.match(err(s, 'self'), /misma variable/);
  assert.throws(() => ev('eval("a:1"; "x")'), /segundo valor/);
});

t('eval(texto; 1): al redefinir la definicion que la llamo, sus variables se borran', () => {
  const s = st('test:eval("test_{b}:1"; 1)', 'test_{b}=', 'test:5', 'u:test_{b}');
  assert.ok(err(s, 'u'), 'tras redefinir test, test_{b} ya no existe');
  assert.equal(s.vals.test.v, 5);
});

t('una clase al estilo de SMath: test:inst(MyClass; "test") define test_{name}, test_{b}, test_{area}…', () => {
  const inst = '%inst(c; n):\n  code:""\n  for i in 1..rows(c):\n    k:c_(i;1)\n    v:c_(i;2)\n    if k=="name":\n      v:n\n    if typeof(v)=="string":\n      v:strrep(v; "self"; n)\n    code:strcat(code; if(i>1; ";"; ""); n; "_{"; k; "}:"; num2str(v; "exacto"))\n  eval(code; 1)\n  n';
  const s = st(inst, '%evaluate(m):\n  str2num(m)',
    'MyClass:[["name",""];["b",0];["h",0];["area","self_{b}*self_{h}"]]',
    'test:inst(MyClass; "test")', 'test_{b}:10', 'test_{h}:2', 'a:evaluate(test_{area})', 'BB8:inst(MyClass; "BB8")', 'BB8_{b}:3', 'BB8_{h}:4', 'c:evaluate(BB8_{area})');
  assert.equal(s.errs.size, 0, [...s.errs.values()].join('|'));
  assert.equal(s.vals['test_{name}'].str, 'test'); assert.equal(s.vals.a.v, 20); assert.equal(s.vals.c.v, 12);
  assert.equal(s.vals['test_{area}'].str, 'test_{b}*test_{h}');
});

console.log(`\n${passed} pruebas de eval(texto; 1) y num2str exacto pasaron`);
