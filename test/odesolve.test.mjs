// odesolve([ecuaciones]; [condiciones iniciales]; [y(t); …]; a; b[; n[; parada]]): las ecuaciones escritas como en el papel (ver expr.js, lazyOdesolve).
import assert from 'node:assert/strict';
import { evalExpr } from '../src/expr.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { textVarErrors, textVars } from '../src/params.js';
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

t("orden mayor: x''(t) == -x(t) pasa a primer orden; sin la lista da [t, x, x'], con la lista solo [t, x]", () => {
  const r = rows("odesolve([x''(t) == -x(t)]; [x(0)==1; x'(0)==0]; 0; 2*pi; 4)"); // sin la lista: todos los estados, en el orden en que aparecen
  assert.equal(r[0].length, 3);
  near(r[4][1], 1, 1e-4); near(r[4][2], 0, 1e-4); near(r[2][1], -1, 1e-4);
  const c = rows("odesolve([x''(t) == -x(t)]; [x(0)==1; x'(0)==0]; [x(t)]; 0; 2*pi; 4)"); // con la lista: solo lo que se pidio
  assert.equal(c[0].length, 2);
  for (let i = 0; i <= 4; i++) { near(c[i][0], r[i][0], 1e-12); near(c[i][1], r[i][1], 1e-12); } // es la misma solucion, sin la columna de x'
});

t("la lista de incógnitas admite derivadas: [r(t); θ(t); r'(t); θ'(t)] da esas 5 columnas, en ese orden", () => {
  const d = newDoc(); d.decimal = '.';
  let y = 100; const T = (q) => addText(d, addPoint(d, 0, (y -= 10)), q, {});
  T('$$L_0:1$$'); T('$$θ_0:150*π/180$$'); T('$$m:0.1$$'); T('$$k:20$$'); T('$$t_{end}:2$$'); T('$$g:9.81$$'); T('$$r_0:0.1$$');
  T("$$ec1::r''(t)==r(t)*θ'(t)^2−(k/m)*(r(t) − L_0) − g*sin(θ(t))$$");
  T("$$ec2::θ''(t)== −2*(r'(t))/(r(t))*θ'(t)-g/(r(t))*cos(θ(t))$$");
  const IC = "[r(0)==r_0;r'(0)==0;θ(0)==θ_0;θ'(0)==0]";
  T(`$$A:odesolve([ec1;ec2],${IC},0,t_{end},4)$$`);
  T(`$$B:odesolve([ec1;ec2],${IC},[r(t);θ(t);r'(t);θ'(t)],0,t_{end},4)$$`);
  T(`$$C:odesolve([ec1;ec2],${IC},[θ'(t);r(t)],0,t_{end},4)$$`);
  assert.deepEqual(textVarErrors(d), []);
  const v = textVars(d).vals;
  assert.equal(v.B.mat[0].length, 5); assert.equal(v.C.mat[0].length, 3);
  for (let i = 0; i < 5; i++) { // A = [t, r, r', θ, θ']; B = [t, r, θ, r', θ']; C = [t, θ', r]
    near(v.B.mat[i][1], v.A.mat[i][1], 1e-12); near(v.B.mat[i][2], v.A.mat[i][3], 1e-12);
    near(v.B.mat[i][3], v.A.mat[i][2], 1e-12); near(v.B.mat[i][4], v.A.mat[i][4], 1e-12);
    near(v.C.mat[i][1], v.A.mat[i][4], 1e-12); near(v.C.mat[i][2], v.A.mat[i][1], 1e-12);
  }
});

t("la lista de incógnitas: pedir una derivada que el sistema no lleva, o omitir una función, da un aviso que lo dice", () => {
  assert.throws(() => rows("odesolve([x''(t) == -x(t)]; [x(0)==1; x'(0)==0]; [x''(t)]; 0; 1)"), /no se puede pedir/);
  assert.throws(() => rows("odesolve([x'(t) == -x(t)]; [x(0)==1]; [x'(t)]; 0; 1)"), /no se puede pedir/);
});

t("las columnas de la salida: sin la lista, todos los estados en el orden en que aparecen [t, r, r', θ, θ']; con la lista, solo esas incógnitas y en el orden dado", () => {
  const d = newDoc(); d.decimal = '.';
  let y = 100; const T = (q) => addText(d, addPoint(d, 0, (y -= 10)), q, {});
  T('$$L_0:1$$'); T('$$θ_0:150*π/180$$'); T('$$m:0.1$$'); T('$$k:20$$'); T('$$t_{end}:2$$'); T('$$g:9.81$$'); T('$$r_0:0.1$$');
  T("$$ec1::r''(t)==r(t)*θ'(t)^2−(k/m)*(r(t) − L_0) − g*sin(θ(t))$$");
  T("$$ec2::θ''(t)== −2*(r'(t))/(r(t))*θ'(t)-g/(r(t))*cos(θ(t))$$");
  const IC = "[r(0)==r_0;r'(0)==0;θ(0)==θ_0;θ'(0)==0]";
  const a = T(`$$A:odesolve([ec1;ec2],${IC},0,t_{end})$$`), b = T(`$$B:odesolve([ec1;ec2],${IC},[r(t);θ(t)],0,t_{end})$$`), c = T(`$$C:odesolve([ec1;ec2],${IC},[θ(t);r(t)],0,t_{end})$$`);
  const out = ['A', 'B', 'C'].map((n) => T(`$$${n}_(1,1)=$$`)), cols = ['A', 'B', 'C'].map((n) => d.texts[T(`$$numel(${n})/numel(${n}_1)=$$`)]);
  assert.deepEqual(textVarErrors(d), []);
  assert.ok(a && b && c && out && cols);
  const v = textVars(d).vals;
  assert.equal(v.A.mat[0].length, 5); assert.equal(v.B.mat[0].length, 3); assert.equal(v.C.mat[0].length, 3);
  const n = v.A.mat.length;
  assert.equal(v.B.mat.length, n); assert.equal(v.C.mat.length, n);
  for (let i = 0; i < n; i += 25) { // la misma solucion: B = [t, r, θ] = columnas 0, 1 y 3 de A; C = [t, θ, r]
    near(v.B.mat[i][1], v.A.mat[i][1], 1e-12); near(v.B.mat[i][2], v.A.mat[i][3], 1e-12);
    near(v.C.mat[i][1], v.A.mat[i][3], 1e-12); near(v.C.mat[i][2], v.A.mat[i][1], 1e-12);
  }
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
  // una prima pegada a un nombre y seguida de «(…)» sin letras es una derivada: r'(0), x''(t), θ'(0.5); antes «r'(0)» se dibujaba «r 0» (el «(0)» se leia como una unidad)
  assert.equal(am("r'(0)==0"), 'var:r sym:′ open:( num:0 close:) op:= num:0', 'r′(0) = 0');
  assert.equal(am("x''(t)"), 'var:x sym:′ sym:′ open:( var:t close:)');
  assert.equal(am("θ'(0.5)"), 'var:θ sym:′ open:( num:0.5 close:)');
  assert.equal(am("3'(m/s)"), 'num:3 str: m/s'); // una unidad con letras sigue siendo unidad
  assert.equal(am("x'm(t)"), 'var:x str: m open:( var:t close:)'); // x'm(t): x en metros por la variable t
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

t("las incógnitas son opcionales: se deducen de las ecuaciones (y de las fórmulas que se nombran), igual que con la lista", () => {
  const con = rows("odesolve([v'(t) == -g; h'(t) == v(t)]; [h(0)==10; v(0)==0]; [h(t); v(t)]; 0; 1; 10)", V);
  const sin = rows("odesolve([v'(t) == -g; h'(t) == v(t)]; [h(0)==10; v(0)==0]; 0; 1; 10)", V); // el orden de las columnas: el de aparicion (v, h)
  near(sin[10][1], con[10][2], 1e-9); near(sin[10][2], con[10][1], 1e-9);
  const un = rows("odesolve(y'(t) == -k*y(t); y(0)==1; 0; 1; 10)", V); // una sola, sin corchetes y con n tramos
  near(un[10][1], Math.exp(-2), 1e-5);
  assert.throws(() => rows("odesolve([a == 1]; [b(0) == 1]; 0; 1)", V), /no encontré las funciones desconocidas|No reconozco/);
});

t("una sola notación: x''(t), deriv(x(t), t, 2) y deriv(deriv(x(t), t), t) son la misma segunda derivada", () => {
  const forma = (eq) => rows(`odesolve([${eq}]; [x(0)==1; x'(0)==0]; 0; 3.14159265; 100)`);
  const a = forma("x''(t) == -x(t)"), b = forma('deriv(x(t), t, 2) == -x(t)'), c = forma('deriv(deriv(x(t), t), t) == -x(t)'), d = forma("deriv(x'(t), t) == -x(t)");
  near(a[100][1], -1, 1e-4, "x''(π) = cos π");
  for (const r of [b, c, d]) { near(r[100][1], a[100][1], 1e-9); near(r[50][2], a[50][2], 1e-9); } // misma solucion, columna por columna
  const t3 = rows("odesolve([x'''(t) == -x(t)]; [x(0)==1; x'(0)==0; x''(0)==0]; 0; 1; 20)"), t3b = rows("odesolve([deriv(deriv(deriv(x(t), t), t), t) == -x(t)]; [x(0)==1; x'(0)==0; x''(0)==0]; 0; 1; 20)");
  near(t3b[20][1], t3[20][1], 1e-9); // tres niveles
  // fuera de odesolve, para una funcion definida: f''(2) y deriv(deriv(f(x); x); x) en x = 2
  const F = { f: { fn: { params: ['x'], body: 'x^3' } }, x: { v: 2, r: false } };
  near(evalExpr("f''(2)", { vars: F }).value, 12, 1e-3); near(evalExpr('deriv(f(x); x; 2)', { vars: F }).value, 12, 1e-3);
});

t("la prima despues del parentesis es una unidad: x(t)'m es x(t) en metros; no es una derivada, y el aviso dice como se escribe", () => {
  const F = { x: { fn: { params: ['t'], body: 't*3' } }, t: { v: 2, r: false } };
  near(evalExpr("x(t)'m", { vars: F }).value, 6, 1e-12); // x(2) = 6 m
  assert.equal(evalExpr("x(t)'m", { vars: F }).dim?.[0], 1); // con su dimension: longitud
  assert.throws(() => rows("odesolve([x(t)'' == -x(t)]; [x(0)==1; x'(0)==0]; 0; 1)"), /La derivada se escribe con la prima antes del paréntesis: x''\(t\)/);
  assert.throws(() => evalExpr("x(t)'^2", { vars: F }), /La derivada se escribe con la prima antes del paréntesis: x'\(t\)/);
  assert.throws(() => evalExpr('3\'', {}), (e) => /va una unidad/.test(e.message) && !/derivada/.test(e.message)); // sin una llamada antes, el aviso de siempre
  // las tres lecturas de la prima: antes del parentesis, la derivada; seguida de una letra, una unidad; despues del parentesis, una unidad
  const X = { x: { fn: { params: ['t'], body: 't^2' } }, t: { v: 3, r: false } };
  near(evalExpr("x'(t)", { vars: X }).value, 6, 1e-9); // x'(t): la primera derivada de x respecto de t (x = t², en t = 3)
  const m = evalExpr("x'm(t)", { vars: { x: { v: 2, r: false }, t: { v: 3, r: false } } }); // x'm(t): x en metros, multiplicado por la variable t
  near(m.value, 6, 1e-12); assert.equal(m.dim[0], 1);
  const v = evalExpr("x'(t)'m/'s", { vars: X }); // x'(t)'m/'s: la derivada, en m/s
  near(v.value, 6, 1e-9); assert.deepEqual(v.dim.slice(0, 3), [1, 0, -1]);
});

t("un péndulo con resorte escrito con la prima antes del paréntesis (fórmulas ec1::, ec2::), con y sin la lista de incógnitas", () => {
  const d = newDoc(); d.decimal = '.';
  let y = 100; const T = (q) => addText(d, addPoint(d, 0, (y -= 10)), q, {});
  T('$$L_0:1$$'); T('$$θ_0:150*π/180$$'); T('$$m:0.1$$'); T('$$k:20$$'); T('$$t_{end}:5$$'); T('$$g:9.81$$'); T('$$r_0:0.1$$');
  T("$$ec1::r''(t)==r(t)*θ'(t)^2−(k/m)*(r(t) − L_0) − g*sin(θ(t))$$");
  T("$$ec2::θ''(t)== −2*(r'(t))/(r(t))*θ'(t)-g/(r(t))*cos(θ(t))$$");
  const R = T("$$R:odesolve([ec1;ec2],[r(0)==r_0;r'(0)==0;θ(0)==θ_0;θ'(0)==0],0,t_{end})$$"), S = T("$$S:odesolve([ec1;ec2],[r(0)==r_0;r'(0)==0;θ(0)==θ_0;θ'(0)==0],[r(t);θ(t)],0,t_{end})$$");
  assert.deepEqual(textVarErrors(d), []);
  assert.ok(R && S);
});

console.log(`\n${passed} pruebas de odesolve pasaron`);
