// odesolve([ecuaciones]; [condiciones iniciales]; [y(t); …]; a; b[; n[; parada]]): las ecuaciones escritas como en el papel (ver expr.js, lazyOdesolve).
import assert from 'node:assert/strict';
import { evalExpr } from '../src/expr.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';
import { tokenize as amTokens } from '../src/asciimath.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const rows = (src, vars = {}) => evalExpr(src, { vars, allowMat: true }).mat;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b}`);
const clean = (s) => s.replace(/[-]/g, '');
const V = { g: { v: 9.81, r: false }, k: { v: 2, r: false } };

t("una ecuacion: y'(t) == -k*y(t) da e^-kt; y sin corchetes si es una sola", () => {
  const r = rows("odesolve([y'(t) == -k*y(t)]; [y(0)==1]; [y(t)]; 0; 1; 10)", V);
  assert.equal(r.length, 11); assert.deepEqual(r[0], [0, 1]);
  near(r[10][1], Math.exp(-2), 1e-5);
  const s = rows("odesolve(y'(t) == -k*y(t); y(0)==1; y(t); 0; 1; 10)", V); // sin corchetes
  near(s[10][1], Math.exp(-2), 1e-5);
});

t('un sistema: caida libre con la altura y la velocidad; el orden de las columnas es el de las incognitas', () => {
  const r = rows("odesolve([v'(t) == -g; h'(t) == v(t)]; [h(0)==10; v(0)==0]; [h(t); v(t)]; 0; 1; 10)", V);
  near(r[10][1], 10 - 9.81 / 2, 1e-6); near(r[10][2], -9.81, 1e-6); // [t, h, v]
  const q = rows("odesolve([v'(t) == -g; h'(t) == v(t)]; [h(0)==10; v(0)==0]; [v(t); h(t)]; 0; 1; 10)", V);
  near(q[10][1], -9.81, 1e-6); near(q[10][2], 10 - 9.81 / 2, 1e-6); // [t, v, h]
});

t("deriv(v(t), t) vale como v'(t), y t puede aparecer suelta en las ecuaciones", () => {
  const r = rows('odesolve([deriv(y(t), t) == 2*t]; [y(0)==0]; [y(t)]; 0; 3; 3)');
  near(r[3][1], 9, 1e-6); // la integral de 2t de 0 a 3
  const b = rows("odesolve([deriv(y(t); t; 2) == -y(t)]; [y(0)==1; y'(0)==0]; [y(t)]; 0; pi; 4)");
  near(b[4][1], -1, 1e-4); // y'' = -y: cos(pi) = -1
});

t("orden mayor: x''(t) == -x(t) pasa a primer orden y da las columnas [t, x, x']", () => {
  const r = rows("odesolve([x''(t) == -x(t)]; [x(0)==1; x'(0)==0]; [x(t)]; 0; 2*pi; 4)");
  assert.equal(r[0].length, 3);
  near(r[4][1], 1, 1e-4); near(r[4][2], 0, 1e-4); near(r[2][1], -1, 1e-4);
});

t("ecuaciones acopladas (con las derivadas mezcladas) se despejan solas", () => {
  const r = rows("odesolve([y'(t) + z'(t) == 1; y'(t) - z'(t) == 0]; [y(0)==0; z(0)==0]; [y(t); z(t)]; 0; 2; 4)");
  near(r[4][1], 1, 1e-6); near(r[4][2], 1, 1e-6); // y' = z' = 1/2
});

t("condicion de parada con la incognita escrita h(t): termina donde se cumple", () => {
  const r = rows("odesolve([v'(t) == -g; h'(t) == v(t)]; [h(0)==0; v(0)==10]; [h(t); v(t)]; 0; 5; 50; h(t)<0)", V);
  assert.ok(r.length < 51);
  near(r[r.length - 1][0], 2 * 10 / 9.81, 1e-6);
});

t('errores claros: lo que falta, lo que sobra y lo que no se puede despejar', () => {
  const e = (src, re) => assert.throws(() => rows(src, V), re);
  e("odesolve([y'(t) == -y(t)]; [y(1)==1]; [y(t)]; 0; 1)", /condiciones iniciales son en 1 y el intervalo empieza en 0/);
  e("odesolve([v'(t) == -g; h'(t) == v(t)]; [h(0)==1]; [h(t); v(t)]; 0; 1)", /falta la condición inicial de v\(0\)/);
  e("odesolve([y'(t) == -y(t)]; [y(0)==1; y'(0)==2]; [y(t)]; 0; 1)", /sobra la condición inicial de y'/);
  e("odesolve([y'(t) == -y(t)]; [y(0)==1; y(0)==2]; [y(t)]; 0; 1)", /repetida/);
  e("odesolve([y'(t) == -y(t); z(t) == 1]; [y(0)==1]; [y(t); z(t)]; 0; 1)", /no aparece derivada/);
  e("odesolve([y'(t) == 1; y'(t) == 2]; [y(0)==0]; [y(t)]; 0; 1)", /ecuación\(es\)/);
  e("odesolve([y'(t) + z'(t) == 1; 2*y'(t) + 2*z'(t) == 2]; [y(0)==0; z(0)==0]; [y(t); z(t)]; 0; 1)", /no se pueden despejar/);
  e("odesolve([y'(t)^2 == 1]; [y(0)==0]; [y(t)]; 0; 1)", /lineales en las derivadas/);
  e("odesolve([y'(t) + 1]; [y(0)==0]; [y(t)]; 0; 1)", /lado == lado/);
  e("odesolve([k == 1]; [k(0)==0]; [k]; 0; 1)", /con su variable/);
  e("odesolve([y'(t) == 1]; [y(0)==0]; [y(t)]; 1; 0)", /a menor que b/);
});

t('en un dibujo: skydiver con odesolve da lo mismo que con ode, y la prima se dibuja como prima', () => {
  const D = '$$', d = newDoc(); d.decimal = '.'; d.angles = 'rad';
  const txt = (y, s) => d.texts[addText(d, addPoint(d, 0, y), s, {})];
  let y = 400;
  for (const s of ['M:[0,500,1000,1500,2000,3000,4000,5000,7000,10000,12000,15000,20000,25000,30000;1.225,1.167,1.112,1.058,1.007,0.909,0.819,0.736,0.590,0.413,0.311,0.194,0.088,0.041,0.019]', 'H:M_(1,:)^T', 'D:M_(2,:)^T', 'ρ(h):interp1(H,D,h,"spline")', 'g:9.81', 'm:100', 'h_{0}:30000', 'h_{1}:3000', 's(h):if(h>h_{1},0.3,20)', 'f:0.7', 't_{end}:500']) txt(y -= 10, D + s + D);
  const eq = txt(y -= 10, D + "S:odesolve([m*v'(t) == 1/2*f*s(h(t))*ρ(h(t))*v(t)^2 - m*g; v(t) == h'(t)]; [h(0)==h_{0}; v(0)==0]; [h(t); v(t)]; 0; t_{end}; 500; h(t)<=0)" + D);
  txt(y -= 10, D + 'S2:ode([v; (1/2*f*s(h)*ρ(h)*v^2 - m*g)/m]; t; [h; v]; [h_{0}; 0]; 0; t_{end}; 500; h<=0)' + D);
  const o = (s) => clean(shownText(d, txt(y -= 10, D + s + D)).text);
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(o('size(S)='), '$$size(S)=[402, 3]$$');
  assert.equal(o('S_(rows(S),:)='), '$$S_(rows(S),:)=[400.2, 3.636e-7, -10.699]$$');
  assert.equal(o('rows(S)==rows(S2)='), '$$rows(S)==rows(S2)=1$$'); // lo mismo que con ode: las mismas filas…
  assert.equal(o('S_(rows(S),3)==S2_(rows(S2),3)='), '$$S_(rows(S),3)==S2_(rows(S2),3)=1$$'); // …y la misma velocidad al aterrizar
  assert.ok(clean(shownText(d, eq).text).includes("m*v'(t) ==") && clean(shownText(d, eq).text).includes("h'(t)]")); // v'(t) y h'(t) como primas, no como unidades (t es tonelada)
});

t("al dibujar la formula, v'(t) es v con prima y (t), no v en toneladas; una unidad sigue siendo unidad", () => {
  const am = (src) => amTokens(src).map((x) => x.t + ':' + (x.v ?? '')).join(' ');
  assert.equal(am("m*v'(t)"), 'var:m op:⋅ var:v sym:′ open:( var:t close:)');
  assert.equal(am("h'(s)"), 'var:h sym:′ open:( var:s close:)');
  assert.equal(am("5'(t)"), 'num:5 str: t'); // despues de un numero: 5 toneladas
  assert.equal(am("L'(m)"), 'var:L str: m'); // otra unidad: L en metros
});

t('ecuaciones y condiciones con nombre (Ec1::…): se usan como si estuvieran escritas en la llamada, y se pueden mezclar', () => {
  const D = '$$', d = newDoc(); d.decimal = '.';
  const txt = (y, s) => d.texts[addText(d, addPoint(d, 0, y), D + s + D, {})];
  let y = 200;
  for (const s of ['g:9.81', 'k:2', "Ec1::deriv(v(t),t) == -g", "Ec2::v(t) == h'(t)", 'C1::h(0) == 10', 'C2::v(0) == 0', 'E3::v(t)+1']) txt(y -= 10, s);
  const o = (s) => clean(shownText(d, txt(y -= 10, s)).text);
  txt(y -= 10, 'S1:odesolve([Ec1; Ec2], [C1; C2], [h(t); v(t)], 0, 1, 10)');
  txt(y -= 10, "S2:odesolve([deriv(v(t),t) == -g; v(t) == h'(t)], [h(0) == 10; v(0) == 0], [h(t); v(t)], 0, 1, 10)");
  txt(y -= 10, "S3:odesolve([Ec1; v(t) == h'(t)], [C1; v(0) == 0], [h(t); v(t)], 0, 1, 10)");
  assert.equal(o('S1_(11,:)='), '$$S1_(11,:)=[1, 5.095, -9.81]$$');
  assert.equal(o('S1_(11,2)==S2_(11,2)='), '$$S1_(11,2)==S2_(11,2)=1$$');
  assert.equal(o('S3_(11,2)==S2_(11,2)='), '$$S3_(11,2)==S2_(11,2)=1$$'); // mezcla de nombres y ecuaciones escritas
  assert.deepEqual(textVarErrors(d), []);
  txt(y -= 10, 'S4:odesolve([Ec1; E3], [C1; C2], [h(t); v(t)], 0, 1)'); // una formula sin ==: no es una ecuacion
  assert.ok(textVarErrors(d).some((x) => /cada ecuación se escribe lado == lado: v\(t\)\+1/.test(x.msg)));
});

console.log(`\n${passed} pruebas de odesolve pasaron`);
