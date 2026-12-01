// Sumatorias, productorias e integrales: sum_(k=1)^8(k), \sum_(k=1)^8(k), prod_(k=1)^n(k), sumatoria(k; k; 1; 8), int_0^3 x^2 dx.
import assert from 'node:assert/strict';
import { evalExpr } from '../src/expr.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal(undefined);
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const BS = String.fromCharCode(92);
const vars = { n: { v: 4, r: false }, a: { v: 2, r: false }, x: { v: 2, r: false }, v: { vec: [10, 20, 30], r: false } };
const ev = (s) => evalExpr(s, { vars, allowMat: true, allowCplx: true });
const err = (s, re) => assert.throws(() => ev(s), re);

t('la notacion: suma y producto, con o sin «\\», limite entre parentesis o no', () => {
  assert.equal(ev('sum_(k=1)^8(k)').value, 36); assert.equal(ev(BS + 'sum_(k=1)^8(k)').value, 36);
  assert.equal(ev('sum_(k=1)^(8)(k^2)').value, 204); assert.equal(ev('prod_(k=1)^5(k)').value, 120); assert.equal(ev(BS + 'prod_(k=1)^4(k)').value, 24);
  assert.equal(ev('sum_(k=1)^n(k*x)').value, 20); assert.equal(ev('sum_(k = 2) ^ 4 (k)').value, 9);
});

t('se compone con el resto de la formula y con otras sumatorias', () => {
  assert.equal(ev('sum_(k=1)^8(k)+1').value, 37); assert.equal(ev('2*sum_(k=1)^4(k)').value, 20);
  assert.equal(ev('sum_(k=1)^3(sum_(m=1)^k(m))').value, 10); assert.equal(ev('sum_(k=1)^3(k)/prod_(k=1)^3(k)').value, 1);
});

t('la variable tambien indexa un vector; la forma de funcion es la misma', () => {
  assert.equal(ev('sum_(i=1)^3(v_i)').value, 60); assert.equal(ev('sumatoria(k; k; 1; 4)').value, 10); assert.equal(ev('productoria(k; k; 1; 4)').value, 24);
});

t('vacia: la suma vale 0 y el producto 1; con unidades: las del termino (el producto, elevadas)', () => {
  assert.equal(ev('sum_(k=5)^1(k)').value, 0); assert.equal(ev('prod_(k=5)^1(k)').value, 1);
  const s = ev("sum_(k=1)^3(k*2'm)"); assert.equal(s.value, 12); assert.deepEqual(s.dim, [1, 0, 0, 0, 0, 0, 0]);
  const p = ev("prod_(k=1)^3(2'm)"); assert.equal(p.value, 8); assert.deepEqual(p.dim, [3, 0, 0, 0, 0, 0, 0]);
});

t('errores claros: sin parentesis, sin limite, limites no enteros, terminos de unidades distintas', () => {
  err('sum_(k=1)^8 k', /El sumando va entre paréntesis/); err('sum_(k=1)(k)', /necesita el límite superior/);
  err('sum_(k=1)^2.5(k)', /límites son números enteros sin unidades/); err("sum_(k=1)^3(k*1'm + 1'kg)", /No se puede sumar/);
  err('sum_(k=1)^200000(k)', /hasta 100000 términos/);
  err('sum_(k=1)^2(if(k==1, [1,2], [1,2,3]))', /tamaño|elementos|cuadr|matri/); // matrices de tamaños distintos: el error de la suma
});

t('términos vectores o matrices: suma de matrices y producto de matrices en orden; «j» como índice', () => {
  assert.deepEqual(ev('sum_(k=1)^2([k, k])').mat, [[3, 3]]);
  assert.deepEqual(ev('sum_(k=1)^3(k*eye(2))').mat, [[6, 0], [0, 6]]);
  assert.deepEqual(ev('prod_(k=1)^3([1,1;0,1])').mat, [[1, 3], [0, 1]]);
  assert.deepEqual(ev('prod_(k=1)^2([1,k;0,1]*[1,0;k,1])').mat, ev('[1,1;0,1]*[1,0;1,1]*[1,2;0,1]*[1,0;2,1]').mat); // en el orden de k, no conmuta
  assert.deepEqual(ev('sum_(k=1)^2(if(k==1, 5, [1,2]))').mat, [[6, 7]]); // un número y luego un vector: como 5+[1,2]
  assert.equal(ev('sum_(j=1)^3(j)').value, 6); assert.equal(ev('prod_(j=1)^3(j)').value, 6); // antes: «j» es la unidad imaginaria, daba el mensaje de uso
  assert.equal(ev('sumatoria(j; j; 1; 4)').value, 10);
  // la fórmula de Sylvester (SylvesterFormula.json): φ(A) = Σ φ(λ_k)·Π_(j≠k) (A − λ_j·I)/(λ_k − λ_j); con φ(α) = α² da A²
  const V = { A: { mat: [[-1, 2, 7], [5, 2, 9], [6, 3, -4]], r: false }, φ: { fn: { params: ['α'], body: 'α^2' } } };
  V.λ = { mat: evalExpr('roots(flip([-204;-85;3;1]))', { allowMat: true }).mat, r: false };
  const S = evalExpr(BS + 'sum_(k=1)^(cols(A))(φ(λ_(k))*' + BS + 'prod_(j=1)^(cols(A))(if(k!=j,(A-λ_(j)*eye(cols(A)))/(λ_(k)-λ_(j)),1)))', { vars: V, allowMat: true });
  const A2 = evalExpr('A^2', { vars: V, allowMat: true }).mat;
  S.mat.forEach((r, i) => r.forEach((x, q) => assert.ok(Math.abs(x - A2[i][q]) < 1e-9, `${x} vs ${A2[i][q]}`)));
});

t('en un texto del dibujo: se calcula, se dibuja Σ y la variable puede definirse despues de usarse si falta (⚠) o antes', () => {
  const d = newDoc();
  const L = [BS + 'sum_(k=1)^8(k)=', 'x:3', 'sum_(k=1)^4(k*x)=', 'sum_(k=1)^q(k)=', 'q:5', 'sum_(k=1)^q(k)=', 'y:sum_(k=1)^4(k)', 'y='];
  const T = L.map((q, i) => d.texts[addText(d, addPoint(d, 0, -i * 40), '$$' + q + '$$', {})]);
  const show = (q) => shownText(d, q).text.replace(/[-]/g, '');
  assert.ok(show(T[0]).endsWith('=36$$')); assert.ok(show(T[2]).endsWith('=30$$')); assert.ok(show(T[3]).endsWith('⚠$$')); assert.ok(show(T[5]).endsWith('=15$$')); assert.ok(show(T[7]).endsWith('=10$$'));
  assert.deepEqual(textVarErrors(d).map((e) => e.msg), []);
});

t('integrales: int_0^3 x^2 dx, con \int, limites con parentesis, el diferencial cierra el integrando y dice la variable', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' != ' + b);
  near(ev('int_0^3(x^2)dx').value, 9); near(ev(BS + 'int_0^3(x^2)dx').value, 9); near(ev(BS + 'int_0^3 x^2 dx').value, 9); near(ev('int_0^3 t^2 dt').value, 9);
  near(ev('int_(0)^(n) x^2 dx').value, 64 / 3); near(ev('int_-1^1 x^2 dx').value, 2 / 3); near(ev('int_a^3 x dx').value, 2.5); near(ev('int_0^1 a*x dx').value, 1);
  near(ev('int_0^3 x^2 dx + 1').value, 10); near(ev('2*int_0^1 t dt').value, 1);
  const u = ev("int_(0'm)^(3'm) 2 dx"); near(u.value, 6); assert.deepEqual(u.dim, [1, 0, 0, 0, 0, 0, 0]);
});

t('integrales dobles y sumas de integrales; dentro de una sumatoria', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' != ' + b);
  near(ev('int_0^2 int_0^x y dy dx').value, 4 / 3); near(ev('int_0^1(int_0^2 (x*y) dy) dx').value, 1); near(ev('int_0^1 x dx + int_0^2 y dy').value, 2.5); near(ev('sum_(k=1)^3(int_0^k x dx)').value, 7);
});

t('errores de la integral: sin diferencial, sin limite superior', () => {
  err('int_0^3 x^2', /Falta el diferencial de la integral/); err('int_0^3 dx', /Falta el diferencial/); err('int_0^ x dx', /Falta el diferencial|límite superior/);
});

t('integrales en un texto del dibujo', () => {
  const d = newDoc();
  const L = [BS + 'int_0^3(x^2)dx=', 'c:2', 'int_0^3 c*x dx=', 'F:int_0^1 x dx', 'F=', 'g(x):x^2', 'int_0^2 g(x) dx=', 'int_0^3 x^2='];
  const T = L.map((q, i) => d.texts[addText(d, addPoint(d, 0, -i * 40), '$$' + q + '$$', {})]);
  const show = (q) => shownText(d, q).text.replace(/[-]/g, '');
  assert.ok(show(T[0]).endsWith('=9$$')); assert.ok(show(T[2]).endsWith('=9$$')); assert.ok(show(T[4]).endsWith('=0.5$$')); assert.ok(show(T[6]).endsWith('=2.667$$')); assert.ok(show(T[7]).endsWith('⚠$$'));
  assert.deepEqual(textVarErrors(d).map((e) => e.msg), []);
});

console.log(passed + ' pruebas de sumatorias y productorias');
