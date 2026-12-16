// traces(valor; "etiqueta"): devuelve el mismo valor y deja una fila en el rastro del calculo de los textos (panel «Rastro»).
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars } from '../src/params.js';
import { evalExpr, TRACE_MAX } from '../src/expr.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const run = (...ls) => { const d = newDoc(); d.decimal = '.'; ls.forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l.startsWith('%') ? l : '$$' + l + '$$', {})); return textVars(d); };

t('devuelve el mismo valor (se puede envolver cualquier expresion) y registra etiqueta y valor en orden', () => {
  const s = run('a:traces(2+3; "suma")', 'b:a*2', 'v:traces([1;2;3]; "vec")', 'k:traces("hola")');
  assert.equal(s.errs.size, 0); assert.equal(s.vals.a.v, 5); assert.equal(s.vals.b.v, 10);
  assert.deepEqual(s.traces.map((r) => [r.label, r.text, r.type]), [['suma', '5', 'number'], ['vec', '3×1 [1; 2; 3]', 'matrix'], ['', '"hola"', 'string']]);
});
t('dentro de una funcion con script: una fila por llamada, con los valores intermedios', () => {
  const s = run('%f(x):\n  y:x^2\n  traces(y; "y")\n  y+1', 'r:f(3)+f(4)');
  assert.equal(s.errs.size, 0); assert.equal(s.vals.r.v, 27);
  assert.deepEqual(s.traces.map((r) => r.text), ['9', '16']);
});
t('una instancia de una clase se muestra como su constructor', () => {
  const s = run('%class P(x; y):', 'o:traces(P(1; 2); "o")');
  assert.equal(s.errs.size, 0); assert.equal(s.traces[0].text, 'P(1; 2)');
});
t('tope de filas: guarda las primeras y cuenta las que sobran', () => {
  const s = run('%g(n):\n  s:0\n  for i in 1..n:\n    s:s+traces(i; "i")\n  s', 'r:g(600)');
  assert.equal(s.errs.size, 0); assert.equal(s.vals.r.v, 180300);
  assert.equal(s.traces.length, TRACE_MAX); assert.equal(s.traces.over, 100);
});
t('fuera del calculo de los textos solo devuelve el valor; la etiqueta tiene que ser una cadena', () => {
  assert.equal(evalExpr('traces(5; "x")+1').value, 6);
  const s = run('a:traces(1; 2)');
  assert.match(s.errs.get('a'), /la etiqueta debe ser una cadena/);
});
t('un dibujo sin traces tiene el rastro vacio', () => {
  assert.deepEqual(run('a:1', 'b:a+1').traces, []);
});
console.log(`\n${passed} pruebas de traces pasaron`);
