// v3: la lectura guardada de las formulas (caché de tokens). Una formula se lee una vez y se reutiliza mientras lo que consulto no cambie: si
// cambia (un nombre pasa de vector a numero, una funcion deja de serlo, otro indicador decimal), se vuelve a leer. Y con la caché o sin ella,
// los resultados son identicos.
import assert from 'node:assert/strict';
import { evalExpr, setTokCache, tokCacheStats } from '../src/expr.js';
import { setDecimal } from '../src/locale.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { setAngleMode } from '../src/expr.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const E = (src, vars) => evalExpr(src, { vars, allowMat: true, allowCplx: true });
setDecimal('.');

t('la misma formula en otro contexto se vuelve a leer: A_i es un indice si A es un vector, y una variable si existe A_i', () => {
  setTokCache(true);
  assert.equal(E('A_i', { A: { vec: [10, 20, 30] }, i: { v: 2, r: false } }).value, 20);
  assert.equal(E('A_i', { A_i: { v: 7, r: false } }).value, 7);
  assert.equal(E('A_i', { A: { vec: [10, 20, 30] }, i: { v: 3, r: false } }).value, 30); // otra vez el indice (y con otro valor de i)
});

t('una funcion deja de serlo: f(2) es una llamada o un producto', () => {
  assert.equal(E('f(2)', { f: { fn: { params: ['a'], body: 'a*10' } } }).value, 20);
  assert.equal(E('f(2)', { f: { v: 3, r: false } }).value, 6);
});

t('otro indicador decimal: «1,5» es un decimal o dos argumentos', () => {
  setDecimal(','); assert.equal(E('1,5+0').value, 1.5);
  setDecimal('.'); assert.equal(E('max(1,5)').value, 5);
});

t('una variable que deja de existir: la lectura guardada no la da por buena', () => {
  assert.equal(E('q+1', { q: { v: 1, r: false } }).value, 2);
  assert.throws(() => E('q+1', {}), /No reconozco «q»/);
});

t('equivalencia: una funcion con sumatorias sobre tablas indexadas da exactamente lo mismo con la caché y sin ella', () => {
  const d = newDoc(); d.decimal = '.'; d.angles = 'rad';
  const col = (f) => '[' + Array.from({ length: 20 }, (_, i) => f(i + 1)).join(';') + ']';
  const lines = ['n:' + col((i) => ((i * 37) % 11) / 10 - 0.5), 'dd:' + col((i) => 1 + (i % 5)), 'f(a,b):\\sum_(i=1)^10(n_i*a^(dd_i)*b)+\\sum_(i=11)^20(n_i*a^(dd_i)*e^(-b))'];
  const pts = [[0.5, 1], [1.2, 0.3], [2, 2], [0.1, 1.7]];
  lines.push(...pts.map(([a, b]) => `f(${a};${b})=`));
  addText(d, addPoint(d, 0, 0), '$$' + lines.join('\n') + '$$', {});
  setAngleMode(d);
  let k = 0; // cada corrida con una definicion distinta al final: el motor recuerda el ultimo calculo de un dibujo identico y no volveria a calcular
  const run = (on) => { setTokCache(on); const c = JSON.parse(JSON.stringify(d)); addText(c, addPoint(c, 0, -100), '$$zz:' + ++k + '$$', {}); return shownText(c, c.texts[Object.keys(d.texts)[0]]).text; };
  const off = run(false), on1 = run(true), h0 = tokCacheStats.hits, on2 = run(true);
  assert.equal(on1, off); assert.equal(on2, off);
  assert.ok(tokCacheStats.hits > h0, 'la segunda vez se reutilizan lecturas');
  assert.ok(!/⚠/.test(off), off);
});

setTokCache(true);
console.log(`\n${passed} pruebas de la caché de lectura pasaron`);
