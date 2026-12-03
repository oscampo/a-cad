// ode(derivadas; t; [estados]; [iniciales]; a; b[; n[; parada]]): sistemas de ecuaciones diferenciales ordinarias, paso adaptativo (ver expr.js, odeSolve).
import assert from 'node:assert/strict';
import { evalExpr } from '../src/expr.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const rows = (src, vars = {}) => evalExpr(src, { vars, allowMat: true }).mat;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b}`);
const clean = (s) => s.replace(/[-]/g, '');

t('una ecuacion: y\' = -y da e^-t, con 11 filas [t, y] si n = 10', () => {
  const r = rows('ode(-y; t; y; 1; 0; 1; 10)');
  assert.equal(r.length, 11);
  assert.deepEqual(r[0], [0, 1]);
  near(r[10][0], 1, 1e-12); near(r[10][1], Math.exp(-1), 1e-5);
  near(r[5][1], Math.exp(-0.5), 1e-5); // la salida cae justo en los instantes pedidos, no se interpola
});

t('un sistema: el oscilador x\'\' = -x, estados [x; v], una vuelta entera', () => {
  const r = rows('ode([v; -x]; t; [x; v]; [1; 0]; 0; 2*pi; 40)');
  assert.equal(r.length, 41); assert.equal(r[0].length, 3);
  near(r[40][1], 1, 1e-4); near(r[40][2], 0, 1e-4); near(r[10][1], 0, 1e-4); // un cuarto de vuelta: x = 0
});

t('lleva las variables del lugar donde se escribe, y por defecto son 200 tramos', () => {
  const r = rows('ode(-k*y; t; y; 1; 0; 1)', { k: { v: 2, r: false } });
  assert.equal(r.length, 201); near(r[200][1], Math.exp(-2), 1e-5);
});

t('condicion de parada: termina donde se cumple (una pelota que sube y cae)', () => {
  const r = rows('ode([v; -9.81]; t; [h; v]; [0; 10]; 0; 5; 50; h<0)');
  assert.ok(r.length < 51);
  near(r[r.length - 1][0], 2 * 10 / 9.81, 1e-6); // vuelve a h = 0 a los 2v/g
  assert.equal(rows('ode(-y; t; y; 1; 0; 1; 10; y<2)').length, 1); // ya se cumple al empezar: solo la fila inicial
});

t('si la derivada falla en un punto de prueba el paso se achica; si no se puede seguir, avisa donde', () => {
  const tabla = { f: { fn: { params: ['x'], body: 'interp1([0, 1], [0, 1], x)' } } }; // solo definida de 0 a 1
  // y' = -f(y) desde 1: baja hasta 0 sin salirse (los pasos de prueba que pasan de 0 se achican)
  const r = rows('ode(-f(y); t; y; 1; 0; 0.5; 5)', tabla);
  assert.ok(r[r.length - 1][1] >= 0);
  assert.throws(() => rows('ode(f(y); t; y; 0.5; 0; 5; 5)', tabla), /ode: no se puede seguir desde t = [\d.]+: /); // y crece y sale de la tabla
});

t('errores: numero de estados, intervalo, nombres repetidos, unidades, tramos', () => {
  assert.throws(() => rows('ode(-y; t; [x; y]; 1; 0; 1)'), /hay 2 estados \(x, y\) y 1 valor iniciales/);
  assert.throws(() => rows('ode([y; 0]; t; y; 1; 0; 1)'), /hay 1 estado y las derivadas son 2/);
  assert.throws(() => rows('ode(-y; t; y; 1; 1; 0)'), /de a hasta b, con a menor que b/);
  assert.throws(() => rows('ode(-y; y; y; 1; 0; 1)'), /nombres distintos/);
  assert.throws(() => rows('ode(-y; t; y; 1; 0; 1; 0)'), /entero de 1 a 100000/);
  assert.throws(() => rows('ode(-y; t; y; 1; 0)'), /ode\(derivadas/);
});

t('en un dibujo: skydiver (tabla de densidad con spline, area que cambia con la altura) y su grafica', () => {
  const D = '$$', d = newDoc(); d.decimal = '.'; d.angles = 'rad';
  const txt = (y, s) => d.texts[addText(d, addPoint(d, 0, y), s, {})];
  let y = 400;
  for (const s of ['M:[0,500,1000,1500,2000,3000,4000,5000,7000,10000,12000,15000,20000,25000,30000;1.225,1.167,1.112,1.058,1.007,0.909,0.819,0.736,0.590,0.413,0.311,0.194,0.088,0.041,0.019]', 'H:M_(1,:)^T', 'D:M_(2,:)^T', 'ρ(h):interp1(H,D,h,"spline")', 'g:9.81', 'm:100', 'h_{0}:30000', 'h_{1}:3000', 's(h):if(h>h_{1},0.3,20)', 'f:0.7', 't_{end}:500']) txt(y -= 10, D + s + D);
  txt(y -= 10, D + 'S:ode([v; (1/2*f*s(h)*ρ(h)*v^2 - m*g)/m]; t; [h; v]; [h_{0}; 0]; 0; t_{end}; 500; h<=0)' + D);
  const o = (s) => clean(shownText(d, txt(y -= 10, D + s + D)).text);
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(o('S_(1,:)='), '$$S_(1,:)=[0, 30000, 0]$$');
  assert.equal(o('S_(rows(S),2)<1='), '$$S_(rows(S),2)<1=1$$'); // aterrizo: la ultima fila esta en el suelo
  assert.ok(Number(/=\[(\d+)/.exec(o('size(S)='))[1]) < 501); // y la integracion termino antes de los 500 s
});

console.log(`\n${passed} pruebas de ode pasaron`);
