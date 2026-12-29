// Calculo simbolico («expr==», src/symbolic.js) y la derivada numerica (deriv(...)=, src/expr.js). Cada resultado simbolico que se muestra
// ya fue comprobado con numeros por el propio modulo; aqui se comprueba ademas que la traduccion de ida y vuelta da lo esperado.
import assert from 'node:assert/strict';
import { evalExpr, setAngleMode } from '../src/expr.js';
import { symEval, setSymLoader, loadSym, symLoadAll, symReady, toAst } from '../src/symbolic.js';
import { textValue, plainText, calcNotation } from '../src/text.js';
import { calcPieces } from '../src/tvars.js';
import { setDecimal } from '../src/locale.js';

let passed = 0;
const t = async (name, fn) => { await fn(); passed++; console.log('ok  ' + name); };
const sym = (s, vars = {}) => symEval(s, { vars }).text;
const page = (...texts) => {
  const d = { pts: {}, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {} };
  texts.forEach((s, i) => { d.pts['p' + i] = { x: 0, y: -10 * i }; d.texts['t' + i] = { pt: 'p' + i, h: 1, font: '', text: '$$' + s + '$$' }; });
  return d;
};
const shown = (d) => Object.values(d.texts).map((x) => plainText(textValue(d, x))).join('\n');

await t('sin cargador (el trabajador de las graficas): «expr==» da el motivo, no se queda esperando', () => {
  assert.equal(symReady(), false);
  assert.throws(() => sym('x+x'), /no está disponible/);
});

setSymLoader({ core: () => import('@cortex-js/compute-engine'), rules: () => import('@cortex-js/compute-engine/integration-rules') });

await t('con cargador, antes de que llegue el motor: «cargando» (la salida muestra «…»)', async () => {
  let pend = null;
  try { sym('x*x+0'); } catch (e) { pend = e; }
  assert.ok(pend?.pending);
  assert.match(shown(page('(x^2-1)/(x-1)==')), /-=…/);
  await loadSym();
  assert.ok(symReady());
});

await t('lineas: «expr==» es una salida simbolica; «a==b=» sigue siendo una comparacion; «x:expr==» define y muestra', () => {
  assert.equal(calcPieces('x^2==')[0].sym, true);
  assert.equal(calcPieces('a==b=')[0].sym, undefined);
  assert.equal(calcPieces('a==b=')[0].k, 'out');
  const d = calcPieces('g(x):deriv(x^2; x)==')[0];
  assert.equal(d.k, 'def'); assert.equal(d.expr, 'deriv(x^2; x)'); assert.equal(d.symq, '==');
});

await t('derivadas, integrales, simplificar, expandir, factorizar y despejar (radianes)', async () => {
  setAngleMode({ angles: 'rad' });
  assert.equal(sym('deriv(x^2*y; x)'), '2*x*y');
  assert.equal(sym('deriv(x^3; x; 2)'), '6*x');
  assert.equal(sym('deriv(sin(x); x)'), 'cos(x)');
  assert.equal(sym('integral(x*e^x; x)'), 'x*e^x-e^x');
  assert.equal(sym('int(x^2)dx'), '1/3*x^3');
  assert.equal(sym('int_0^1(x^2)dx'), '1/3');
  assert.equal(sym('(x^2-1)/(x-1)'), 'x+1');
  assert.equal(sym('expand((x+1)^2)'), 'x^2+2*x+1');
  assert.equal(sym('factor(x^2-5*x+6)'), '(x-3)*(x-2)');
  assert.equal(sym('solve(x^2-5*x+6==0; x)'), 'x==3; x==2');
  assert.equal(sym('solve(x+y==10; x-y==2; x; y)'), 'x==6; y==4');
  assert.equal(sym('solve(sigma==M*c/I; I)'), 'I==M*c/σ'); // «sigma» es σ, como en el evaluador
  assert.equal(sym('deriv(log(x); x)'), '1/(x*ln(10))'); // en A-CAD log es en base 10
});

await t('despejar con otra letra: solve(x^2-y==0; x)== da ±sqrt(y) (tambien despues de otros calculos con x e y)', () => {
  sym('deriv(x^2*y; x)'); sym('deriv(sqrt(x^2+y^2); x)'); // los mismos simbolos usados antes no deben cambiar como se despeja
  assert.equal(sym('solve(x^2-y==0; x)'), 'x==sqrt(y); x==-sqrt(y)');
  assert.equal(sym('solve(a*x+b==c; x)'), 'x==(-b+c)/a');
  assert.equal(sym('solve(sin(x)==y; x)'), 'x==asin(y); x==-asin(y)+pi'); // el motor la da con condicion (|y| <= 1): se muestra el valor
  assert.equal(sym('solve(x^3==y; x)'), 'x==nthroot(y; 3)'); // las dos raices complejas no se muestran
  assert.equal(sym('solve(T==2*pi*sqrt(L/g); g)'), 'g==4*L*pi^2/T^2');
});

await t('variables con valor siguen como simbolos; funciones del documento se expanden', () => {
  const V = { a: { v: 2, r: false }, f: { fn: { params: ['x', 'y'], body: 'x^2*y+sin(y)' } } };
  assert.equal(sym('deriv(a*x^3; x)', V), '3*a*x^2');
  assert.equal(sym('deriv(f(x; y); y)', V), 'x^2+cos(y)');
});

await t('unidades: se conservan como simbolos (y el resultado se comprueba con ellas)', () => {
  const V = { L: { v: 3, r: false, d: [1, 0, 0, 0, 0, 0, 0] } };
  assert.equal(sym("deriv(3'kN*L^2; L)", V), "6*'kN*L");
});

await t('angulos en grados: la derivada de sin lleva pi/180 y asin da grados', () => {
  setAngleMode({ angles: 'deg' });
  assert.equal(sym('deriv(sin(x); x)'), '(pi/180)*cos(x)');
  assert.equal(sym('deriv(asin(x); x)'), '180/(pi*sqrt(-x^2+1))');
  setAngleMode({ angles: 'rad' });
});

await t('lo que no se puede: un ⚠ con el motivo, nunca un resultado sin comprobar', async () => {
  await symLoadAll();
  assert.throws(() => sym('integral(exp(-x^2); x)'), /función especial/);
  assert.throws(() => sym('2*integral(x; x)'), /va sola/);
  assert.throws(() => sym('max(x; 1)'), /necesita números/);
  assert.throws(() => sym('[x, y]^2'), /Solo las matrices cuadradas/);
  assert.throws(() => sym('nthroot([x, y]; 3)'), /sobre una matriz/);
  assert.throws(() => sym('[x, 1; 2]'), /mismo número de elementos/);
  assert.throws(() => sym('[x, y]+[x; y]'), /mismo tamaño/);
  assert.throws(() => sym('[x, deriv(e^(x^2); y; 51)]'), /elemento 2: deriv: el orden/); // el orden va de 0 a 50 (el 0 es la expresión misma)
  assert.throws(() => sym('solve(x+1; x)'), /primero las ecuaciones/);
});

await t('vectores y matrices: elemento por elemento (gradiente, hessiano, producto, funcion del documento que da una matriz)', () => {
  const V = { f: { fn: { params: ['x', 'y'], body: '(1-x)^2+100*(y-x^2)^2' } } };
  V.H = { fn: { params: ['x', 'y'], body: '[deriv(f(x;y); x; 2), deriv(deriv(f(x;y); x); y); deriv(deriv(f(x;y); y); x), deriv(f(x;y); y; 2)]' } };
  assert.equal(sym('[deriv(f(x;y); x), deriv(f(x;y); y)]', V), '[400*x^3-400*x*y+2*x-2, -200*x^2+200*y]');
  assert.equal(sym('H(x; y)', V), '[1200*x^2-400*y+2, -400*x; -400*x, 200]');
  assert.equal(sym('deriv([x^2, sin(x); x*y, e^x]; x)'), '[2*x, cos(x); y, e^x]');
  assert.equal(sym('[1, x; 0, 1]*[a; b]'), '[x*b+a; b]');
  assert.equal(sym('2*[x, y]+[x, -y]'), '[3*x, y]');
  assert.equal(sym('integral([x, x^2]; x)'), '[1/2*x^2, 1/3*x^3]');
  assert.equal(sym('H(x; y)_(1; 1)', V), '1200*x^2-400*y+2'); // un elemento
  assert.equal(sym('H(x; y)_(2; 1)*x', V), '-400*x^2');
  assert.equal(sym('[x, y^2]_(2)'), 'y^2');
  assert.equal(sym('deriv([x^2; x^3]; x)_(2)'), '3*x^2');
  assert.throws(() => sym('H(x; y)_(3; 1)', V), /2×2/);
  assert.throws(() => sym('H(x; y)_(1)', V), /fila y columna/);
  assert.throws(() => sym('(x+1)_(1)'), /vector o una matriz/);
  const d = page('f(x;y):(1-x)^2+100*(y-x^2)^2\nH(x;y):[deriv(f(x;y); x; 2), deriv(deriv(f(x;y); x); y); deriv(deriv(f(x;y); y); x), deriv(f(x;y); y; 2)]==\nH(1;1)=');
  const s = shown(d);
  assert.match(s, /-=\[1200\*x\^2-400\*y\+2, -400\*x; -400\*x, 200\]/);
  assert.match(s, /H\(1;1\)=\[802, -400; -400, 200\]/); // con la formula exacta: sin el error de las diferencias finitas
  const s2 = shown(page('f(x;y):(1-x)^2+100*(y-x^2)^2\nH(x;y):[deriv(f(x;y); x; 2), deriv(deriv(f(x;y); x); y); deriv(deriv(f(x;y); y); x), deriv(f(x;y); y; 2)]==\nH(x;y)_(1;1)=='));
  assert.match(s2, /H\(x;y\)_\(1;1\)-=1200\*x\^2-400\*y\+2\$\$/);
  // numerico: el elemento del resultado de una llamada o de una matriz escrita
  const W = { H: V.H, f: V.f, A: { mat: [[1, 2], [3, 4]], r: false } };
  const ev = (s) => evalExpr(s, { vars: W, allowMat: true });
  assert.ok(Math.abs(ev('H(1; 1)_(2; 1)').value + 400) < 1e-6);
  assert.deepEqual(ev('[1, 2; 3, 4]_(2; :)').mat, [[3, 4]]);
  assert.equal(ev('([1, 2; 3, 4]*2)_(2; 2)').value, 8);
  assert.equal(ev('A_(2; 1)').value, 3); // el indice de una variable no cambia
  assert.throws(() => ev('H(1; 1)_(3; 1)'), /fuera de rango/);
  assert.throws(() => ev('(2+3)_(1)'), /no lleva índice/);
  assert.match(shown(page('f(x;y):(1-x)^2+100*(y-x^2)^2\nH(x;y):[deriv(f(x;y); x; 2), 0; 0, deriv(f(x;y); y; 2)]==\nH(1;1)_(1;1)=')), /H\(1;1\)_\(1;1\)=802/); // un elemento de una funcion definida con «==» (su formula ya es la matriz exacta)
  setDecimal(','); // con coma decimal: elementos con «;» y filas con «|»
  try { assert.equal(sym('deriv([x^2; 0,5*x | x*y; 1]; x)'), '[2*x; 1/2 | y; 0]'); } finally { setDecimal(null); }
});

await t('una funcion cuya formula usa variables que no son sus parametros (f(x):x_1^2*x_2^3…, como en Hessian.json)', () => {
  const V = { f: { fn: { params: ['x'], body: 'x_1^2*x_2^3-5*x_1+x_2' } } };
  assert.equal(sym('deriv(f(x); x_1)', V), '2*x_1*x_2^3-5'); // antes: ⚠ (la comprobacion numerica derivaba 0)
  assert.equal(sym('[deriv(deriv(f(x); x_1); x_1), deriv(deriv(f(x); x_2); x_1); deriv(deriv(f(x); x_1); x_2), deriv(deriv(f(x); x_2); x_2)]', V), '[2*x_2^3, 6*x_1*x_2^2; 6*x_1*x_2^2, 6*x_2*x_1^2]');
  // numerico: la derivada pasa por la funcion (antes daba 0 sin avisar)
  const W = { ...V, x: { v: 0.37, r: false }, x_1: { v: 0.5, r: false }, x_2: { v: 0.7, r: false }, g: { fn: { params: ['t'], body: 't*x_1' } } };
  assert.ok(Math.abs(evalExpr('deriv(f(x); x_1)', { vars: W }).value - (2 * 0.5 * 0.7 ** 3 - 5)) < 1e-7);
  assert.ok(Math.abs(evalExpr('deriv(deriv(f(x); x_2); x_1)', { vars: W }).value - 6 * 0.5 * 0.49) < 1e-6);
  assert.ok(Math.abs(evalExpr('deriv(g(x_1); x_1)', { vars: W }).value - 1) < 1e-9); // t*x_1 con t = x_1: 2*x_1
});

await t('programas: seq, for, while e if con formulas (Hessian.json: «%Hesse(f)» con for y m_(j,k):deriv(deriv(f,x_k),x_j))', () => {
  const V = { n: { v: 2, r: false }, f: { fn: { params: ['x'], body: 'x_1^2*x_2^3-5*x_1+x_2' } },
    Hesse: { fn: { params: ['f'], body: 'seq(for(j; 1..n; for(k; 1..n; m_(j,k):deriv(deriv(f,x_k),x_j))); m)' } },
    grad: { fn: { params: ['f'], body: 'seq(for(k; 1..n; g_k:deriv(f,x_k)); g)' } },
    pw: { fn: { params: ['p'], body: 'seq(r:1; i:0; while(i<p; r:r*x; i:i+1); r)' } },
    sg: { fn: { params: ['a'], body: 'if(a>0; x^a; 1/x)' } } };
  assert.equal(sym('Hesse(f(x))', V), '[2*x_2^3, 6*x_1*x_2^2; 6*x_1*x_2^2, 6*x_2*x_1^2]');
  assert.equal(sym('Hesse(f(x))_(1; 2)', V), '6*x_1*x_2^2');
  assert.equal(sym('grad(f(x))', V), '[2*x_1*x_2^3-5; 3*x_2^2*x_1^2+1]'); // el gradiente nace columna
  assert.equal(sym('pw(3)', V), 'x^3');
  assert.equal(sym('sg(2)', V), 'x^2');
  assert.equal(sym('sg(-1)', V), '1/x');
  assert.equal(sym('seq(a:x^2; b:deriv(a; x); a*b)'), '2*x^3');
  assert.equal(sym('seq(for(k; 1..3; v_k:x^k); deriv(v; x))'), '[1; 2*x; 3*x^2]'); // v nace columna
  assert.equal(sym('factorial(4)'), '24');
  assert.throws(() => sym('seq(for(k; 1..m; v_k:x^k); v)'), /El final del rango se calcula con números/);
  assert.throws(() => sym('if(y>0; 1; 2)'), /La condición se calcula con números/);
  assert.throws(() => sym('seq(m_(1;1):[1, 2]; m)'), /una celda recibe un solo valor/);
  // en la hoja, tal como esta en el repositorio de dibujos (sin cambiarla)
  const d = page('f(x):x_1^2*x_2^3-5*x_1+x_2', 'n:2', 'Hesse(f(x))==');
  d.texts.t3 = { pt: 'p0', h: 1, font: '', text: '%Hesse(f):\n  for j in 1..n:\n    for k in 1..n:\n      m_(j,k):deriv(deriv(f,x_k),x_j)\n  m' };
  d.decimal = '.';
  setDecimal('.');
  try { assert.match(shown(d), /Hesse\(f\(x\)\)-=\[2\*x_2\^3, 6\*x_1\*x_2\^2; 6\*x_1\*x_2\^2, 6\*x_2\*x_1\^2\]/); } finally { setDecimal(null); }
});

await t('rows(f(x)) con x sin valor: el tamaño no necesita los valores (Newton para sistemas)', () => {
  const o = shown(page(['f(x):[ x_1^2-4; 2*x_1+4*x_2]', 'a:[1; 1]', 'n:rows(f(x))', 'n=', 'rows(f(x))=', 'size(f(x))=', 'cols(f(x))=', 'rows(f(a))=', 'rows(nada(x))=', 'rows(f(x))+1=', '2*cols(f(x))+rows(f(x))=', 'numel(f(x))=', 'rows(f(x))+y='].join('\n')));
  assert.match(o, /n=2\nrows\(f\(x\)\)=2\nsize\(f\(x\)\)=\[2, 1\]\ncols\(f\(x\)\)=1\nrows\(f\(a\)\)=2\nrows\(nada\(x\)\)=⚠\nrows\(f\(x\)\)\+1=3\n2\*cols\(f\(x\)\)\+rows\(f\(x\)\)=4\nnumel\(f\(x\)\)=2\nrows\(f\(x\)\)\+y=⚠/); // dentro de otra expresión también; y sin valor sigue fallando // una función que no existe sigue dando el error
});

await t('un elemento de un resultado con la posición de un contador: (f(x))_(j) en un for (Jacobiana para Newton)', () => {
  const V = { f: { fn: { params: ['x'], body: '[ x_1^2-4; 2*x_1+4*x_2]' } }, n: { v: 2, r: false } };
  assert.equal(sym('seq(for(j; 1..n; for(k; 1..n; m_(j,k):deriv((f(x))_(j),x_(k)))); m)', V), '[2*x_1, 0; 2, 4]');
  assert.throws(() => sym('(f(x))_(j)', V), /números enteros/); // fuera de un programa, la posición sigue siendo un número
  const d = page('f(x):[ x_1^2-4; 2*x_1+4*x_2]', 'n:rows(f(x))', 'x:[3;1]', 'm==', 'm=');
  d.texts.tb = { pt: 'p9', h: 1, font: '', open: true, text: '%\nfor j in 1..n:\n  for k in 1..n:\n    m_(j,k):deriv((f(x))_(j),x_(k))' };
  d.pts.p9 = { x: 0, y: -25 }; d.decimal = '.'; // el bloque va entre x y m==
  setDecimal('.');
  try { assert.match(shown(d), /m-=\[2\*x_1, 0; 2, 4\][\s\S]*m=\[6, 0; 2, 4\]/); } finally { setDecimal(null); }
});

await t('el factorial se escribe n!, no factorial(n)', () => {
  const V = { n: { v: 5, r: false } };
  assert.equal(sym('(1+z)/factorial(n)', V), '(z+1)/n!');
  assert.equal(sym('factorial(n+1)*z', V), 'z*(n+1)!');
  assert.equal(sym('factorial(5)*x', V), '120*x');
});

await t('derivadas anidadas en un for (LaguerrePolynomials con n:5): la comprobación no se vuelve exponencial', () => {
  const t0 = Date.now();
  const r = sym('seq(T_1:e^(-z)*z^5; for(k; 1..5; T_(k+1):deriv(T_(k); z)/k); T)');
  assert.match(r, /^\[z\^5\*e\^\(-z\); -z\^5\*e\^\(-z\)\+5\*z\^4\*e\^\(-z\)/);
  assert.match(r, /; -1\/120\*z\^5\*e\^\(-z\)\+5\/24\*z\^4/); // la ultima: la derivada 5 de z^5 e^(-z), dividida entre 5!
  assert.ok(Date.now() - t0 < 4000, 'tardo ' + (Date.now() - t0) + ' ms (antes, 6 s con 5 niveles y un minuto con el for de Laguerre)');
});

await t('LaguerrePolynomials.json: el orden dado por una variable (n:5) vale 5 también dentro de z^n; T_1:: + un bloque con T_(k+1); D(0)=', () => {
  const V = { L: { fn: { params: ['z', 'n'], body: 'e^z/(n!)*deriv(e^(-z)*z^n,z,n)' } }, n: { v: 3, r: false } };
  assert.equal(sym('L(z,n)', V), '(-z^3+9*z^2-18*z+6)/n!'); // antes: z^(n-3)… con n suelto, que en z=0 daba 0^(-1)
  const d = page('n:5', 'L(z,n):e^z/(n!)*deriv(e^(-z)*z^n,z,n)', 'T_1::L(z,n)', 'D(z):T', 'D(0)=');
  d.texts.t2b = { pt: 'p0', h: 1, font: '', open: true, text: '%\nfor k in 1..n:\n  T_(k+1):(deriv(T_(k),z))/k' };
  d.pts.p9 = { x: 0, y: -25 }; d.texts.t2b.pt = 'p9'; d.decimal = '.'; // el bloque va entre T_1:: y D(z)
  setDecimal('.');
  try { assert.match(shown(d), /D\(0\)=\[1; -5; 5; -1\.667; 0\.208; -0\.008\]/); } finally { setDecimal(null); } // los coeficientes de L_5: 1, -5, 5, -5/3, 5/24, -1/120
});

await t('condiciones con and, or, not y xor (y ∧ ∨ ¬ ⊕) en programas', () => {
  const V = { a: { v: 2, r: false }, b: { v: 0, r: false }, pick: { fn: { params: ['p', 'q'], body: 'if(p>0 and q>0; x^p; if(not (p>0) or q<0; 1/x; x))' } } };
  assert.equal(sym('pick(2; 3)', V), 'x^2');
  assert.equal(sym('pick(-1; 3)', V), '1/x');
  assert.equal(sym('pick(2; -1)', V), '1/x');
  assert.equal(sym('pick(2; 0)', V), 'x');
  assert.equal(sym('if(a>1 xor b==0; x^2; x)', V), 'x'); // verdadero xor verdadero
  assert.equal(sym('if(¬(a>1) ∨ b==0; x^2; x)', V), 'x^2');
  assert.equal(sym('if(not a>3; x; 0)', V), 'x'); // not va despues de la comparacion: not (a>3)
  assert.throws(() => sym('x and y'), /solo van en la condición/);
});

await t('asignacion simbolica «f::expr»: f es la formula; «f::expr==» la simplifica; con «=» se calcula con los valores de ese punto', () => {
  const d = page('', 'f::x_1^2*x_2^3-5*x_1+x_2\nn:2\ng::(x^2-1)/(x-1)==\nderiv(f; x_1)==\nH::[deriv(f; x_1), deriv(f; x_2)]\nH==\nHesse(f)==\nHm::Hesse(f)==\nx_1:2\nx_2:1\nf=\nderiv(f; x_1)=\nH=\nHm=\nf(1)=');
  d.texts.t0.text = '%Hesse(f):\n  for j in 1..n:\n    for k in 1..n:\n      m_(j,k):deriv(deriv(f,x_k),x_j)\n  m'; // el script, arriba
  d.pts.p1.y = -200; // un texto de 15 lineas crece hacia arriba desde su punto: debe quedar por debajo del script para leerse despues
  const s = shown(d);
  assert.match(s, /f:-=x_1\^2\*x_2\^3-5\*x_1\+x_2/); // se dibuja f :≡ …
  assert.match(s, /g:-=\(x\^2-1\)\/\(x-1\)-=x\+1/);
  assert.match(s, /\(d\)\/\(dx_1\)\\ f-=2\*x_1\*x_2\^3-5/);
  assert.match(s, /Hesse\(f\)-=\[2\*x_2\^3, 6\*x_1\*x_2\^2; 6\*x_1\*x_2\^2, 6\*x_2\*x_1\^2\]/);
  assert.match(s, /H-=\[2\*x_1\*x_2\^3-5, 3\*x_2\^2\*x_1\^2\+1\]/);
  assert.match(s, /\nf=-5\n/); // 4 - 10 + 1
  assert.match(s, /\(d\)\/\(dx_1\)\\ f=-1/); // 2*2*1 - 5
  assert.match(s, /H=\[-1, 13\]/); // [2*2*1-5, 3*1*4+1]
  assert.match(s, /Hm=\[2, 12; 12, 24\]/);
  assert.match(s, /f\(1\)=⚠/); // una formula no se llama con parentesis
  assert.equal(calcPieces('f::x^2')[0].formula, true);
  assert.equal(calcPieces('f::x^2==')[0].symq, '==');
  assert.equal(calcPieces('f:x^2')[0].formula, undefined);
});

await t('numerico con una formula como valor: «Hesse(f)=» se calcula de forma simbolica y despues con numeros; «::» dentro de un programa da el motivo', () => {
  const script = '%Hesse(f):\n  for j in 1..n:\n    for k in 1..n:\n      m_(j,k):deriv(deriv(f,x_k),x_j)\n  m';
  const d = page('', 'f::x_1^2*x_2^3-5*x_1+x_2\nn:2\nx_1:2\nx_2:1\nHesse(f)=\nHesse(f)_(2;2)=\n2*Hesse(f)=');
  d.texts.t0.text = script; d.pts.p1.y = -200;
  const s = shown(d);
  assert.match(s, /\nHesse\(f\)=\[2, 12; 12, 24\]/);
  assert.match(s, /Hesse\(f\)_\(2;2\)=24/);
  assert.match(s, /2\*Hesse\(f\)=\[4, 24; 24, 48\]/);
  d.texts.t0.text = script.replace('m_(j,k):', 'm_(j,k)::');
  assert.match(shown(d), /\nHesse\(f\)=⚠/);
  // una formula que es un programa (sin script): se ejecuta donde se usa, con «==» y con «=»; sus elementos con m_(i,j)
  const d2 = page('', 'f::x_1^2*x_2^3-5*x_1+x_2\nn:2\nfor(j;1..n;for(k;1..n;m_(j,k):deriv(deriv(f;x_k);x_j)))\nm==\nm::seq(for(j;1..n;for(k;1..n;m_(j,k):deriv(deriv(f;x_k);x_j)));m)\nm==\nm_(1;2)==\nx_1:2\nx_2:1\nm=\nm_(1;2)=');
  d2.pts.p1.y = -200;
  const s2 = shown(d2);
  assert.match(s2, /\)\)\nm-=m\n/); // la linea suelta no se calcula y su m es local: m sigue siendo un simbolo
  assert.match(s2, /\nm-=\[2\*x_2\^3, 6\*x_1\*x_2\^2; 6\*x_1\*x_2\^2, 6\*x_2\*x_1\^2\]/);
  assert.match(s2, /m_\(1;2\)-=6\*x_1\*x_2\^2/);
  assert.match(s2, /\nm=\[2, 12; 12, 24\]/);
  assert.match(s2, /m_\(1;2\)=12/);
  assert.throws(() => sym('seq(a::x^2; a)'), /se asigna con «:», no con «::»/);
  assert.throws(() => evalExpr('seq(a::2; a)'), /se asigna con «:», no con «::»/);
});

await t('funciones y operaciones de matrices con simbolos (cada resultado entero se compara ademas con el evaluador numerico)', () => {
  setDecimal('.');
  try {
    const cases = {
      '[a,b;c,d]^T': '[a, c; b, d]', 'transpose([a,b;c,d])': '[a, c; b, d]', '[a,b,c]+1': '[a+1, b+1, c+1]', '[a,b].*[c,d]': '[a*c, b*d]',
      '[a,b]./[c,d]': '[a/c, b/d]', '[a,b].^2': '[a^2, b^2]', 'sin([x,y])': '[sin(x), sin(y)]', '[a,b;c,d]^0': '[1, 0; 0, 1]',
      'trace([a,b;c,d])': 'a+d', 'diag([a,b])': '[a, 0; 0, b]', 'diag([a,b;c,d])': '[a; d]', 'eye(2)*a': '[a, 0; 0, a]',
      'linspace(0,1,3)*x': '[0, 1/2*x, x]', 'rows([a,b;c,d])': '2', 'size([a,b,c])': '[1, 3]', 'sum([a,b;c,d])': 'a+b+c+d',
      'prod([a,b,c])': 'a*b*c', 'mean([a,b])': '1/2*(a+b)', 'cumsum([a,b,c])': '[a, a+b, a+b+c]', 'cumprod([a;b;c])': '[a; a*b; a*b*c]',
      'dot([a,b,c],[x,y,z])': 'a*x+b*y+c*z', 'cross([a,b,c],[x,y,z])': '[b*z-c*y, c*x-a*z, a*y-b*x]', 'fliplr([a,b;c,d])': '[b, a; d, c]',
      'repmat([a,b],2,1)': '[a, b; a, b]', 'reshape([a,b,c,d,e,f],3,2)': '[a, d; b, e; c, f]', 'horzcat([a;b],[c;d])': '[a, c; b, d]',
      'kron([a,b],[1;x])': '[a, b; a*x, b*x]', '[[a;b],[c;d]]': '[a, c; b, d]', '[a,[b,c]]': '[a, b, c]',
      'polyval([1,0,-2],[x,y])': '[x^2-2, y^2-2]', 'conv([1,a],[1,b])': '[1, b+a, a*b]', 'polyder([a,b,c])': '[2*a, b]', 'polyint([a,b])': '[1/2*a, b, 0]',
      '[x,y]*[x;y]': 'x^2+y^2', 'deriv(sum([x^2,x*y]),x)': '2*x+y', 'max([1,5])': '5', 'det([1,2;3,4])': '-2',
    };
    for (const [e, want] of Object.entries(cases)) assert.equal(sym(e), want, e);
    assert.equal(sym('[a,b;c,d]^2'), '[a^2+c*b, a*b+b*d; a*c+c*d, d^2+c*b]');
    assert.throws(() => sym('max([a,b])'), /necesita números/);
    assert.throws(() => sym('reshape([a,b,c],2,2)'), /3 elementos/);
    assert.throws(() => sym('[a,b]+[a;b]'), /mismo tamaño/);
    assert.throws(() => sym('2^[a,b]'), /exponente no puede ser/);
  } finally { setDecimal(null); }
});

await t('algebra lineal con simbolos: det, inv y A^(-n), linsolve, norm, dist, variance, std, eig (hasta 2×2) y roots (hasta grado 2)', () => {
  setDecimal('.');
  try {
    assert.equal(sym('det([a,b;c,d])'), 'a*d-b*c');
    assert.equal(sym('det([a,0,0;0,b,0;0,0,c])'), 'a*b*c');
    assert.equal(sym('deriv(det([x,y;y,x]),x)'), '2*x');
    assert.match(sym('inv([a,b;c,d])'), /^\[d\/\(\w\*\w-\w\*\w\), -b\/\(.+\); -c\/\(.+\), a\/\(.+\)\]$/);
    assert.equal(sym('inv([a,b;c,d])*[a,b;c,d]'), '[1, 0; 0, 1]');
    assert.equal(sym('[a,0;0,b]^(-2)'), '[a^(-2), 0; 0, b^(-2)]');
    assert.equal(sym('inv([a])'), '[1/a]');
    assert.equal(sym('linsolve([2,1;1,3],[x;y])'), '[3/5*x-1/5*y; -1/5*x+2/5*y]');
    assert.equal(sym('norm([a,b])'), 'sqrt(a^2+b^2)');
    assert.equal(sym('norm([a,b;c,d])'), 'sqrt(a^2+b^2+c^2+d^2)'); // de una matriz, la de Frobenius (como el numerico)
    assert.equal(sym('dist([a,b],[c,d])'), 'sqrt((a-c)^2+(b-d)^2)');
    assert.equal(sym('std([a,b])'), 'sqrt(1/2*a^2+1/2*b^2-a*b)'); // muestral: entre n-1
    assert.equal(sym('eig([a,b;b,a])'), '[a-sqrt(b^2); a+sqrt(b^2)]');
    assert.equal(sym('roots([a,b])'), '-b/a');
    assert.equal(sym('roots([a,b,c])'), '[(-b+sqrt(b^2-4*a*c))/(2*a); (-b-sqrt(b^2-4*a*c))/(2*a)]');
    assert.equal(sym('roots([1,-3,2])'), '[2; 1]');
    assert.throws(() => sym('eig([a,b,c;d,e,f;g,h,i])'), /hasta 2×2/);
    assert.throws(() => sym('roots([1,a,b,c])'), /grado 1 o 2/);
    assert.throws(() => sym('det([a,b])'), /cuadradas tienen determinante/);
    assert.throws(() => sym('linsolve([a,b;c,d;e,f],[x;y;z])'), /cuadradas/);
  } finally { setDecimal(null); }
});

await t('bloque sin firma («%» solo): se ejecuta en su lugar y lo que asigna es del dibujo; si con numeros no se puede, queda como formula', () => {
  const mk = (...texts) => { const d = page(...texts.map(() => '')); texts.forEach((s, i) => { d.texts['t' + i].text = s; d.pts['p' + i].y = -100 * i; }); return d; };
  // el hessiano sin seq ni firma
  const d = mk('$$f::x_1^2*x_2^3-5*x_1+x_2\nn:2$$', '%\nfor j in 1..n:\n  for k in 1..n:\n    m_(j,k):deriv(deriv(f,x_k),x_j)', '$$m==\nm_(1;2)==\nx_1:2\nx_2:1\nm=$$');
  const s = shown(d);
  assert.match(s, /▸ m\n/); // colapsado: los nombres que crea
  assert.match(s, /m-=\[2\*x_2\^3, 6\*x_1\*x_2\^2; 6\*x_1\*x_2\^2, 6\*x_2\*x_1\^2\]/);
  assert.match(s, /m_\(1;2\)-=6\*x_1\*x_2\^2/);
  assert.match(s, /\nm=\[2, 12; 12, 24\]/);
  // numerico: variables, un vector por indices y una funcion; el contador no sale
  const s2 = shown(mk('%\n# sumas\ns:0\nfor i in 1..4:\n  v_i:i^2\n  s:s+i\ng(x): x+s', '$$s=\nv=\ng(1)=\ni=$$'));
  assert.match(s2, /▸ s, v, g/);
  assert.match(s2, /s=10\nv=\[1; 4; 9; 16\]\ng\(1\)=11\ni=⚠/);
  // errores: sin asignar nada, o un error de verdad (que tampoco se puede de forma simbolica)
  assert.match(shown(mk('%\nfor i in 1..3:\n  q', '$$1=$$')), /▸ bloque {2}⚠/);
  assert.match(shown(mk('%\na:b+', '$$a=$$')), /▸ a {2}⚠[\s\S]*a=⚠/);
  // expandido: «▾ % comentario» (o sus nombres)
  const d3 = mk('% # sumas\ns:1'); d3.texts.t0.open = true;
  assert.match(shown(d3), /▾ % sumas\ns:=1/);
});

await t('sin indicador decimal: un error de indice da su motivo, no «H recibe 2 valores» (la lectura de 1,1 como decimal)', () => {
  const V = { H: { fn: { params: ['x', 'y'], body: '[2*x, y; y, 2]' } } };
  assert.throws(() => evalExpr('H(1,1)_(3,1)', { vars: V }), /fuera de rango/);
  assert.throws(() => evalExpr('H(1)', { vars: V }), /recibe 2 valores/); // si el error es ese, sigue siendo ese
});

await t('en un texto: «≡» con el resultado; «g(x):deriv(f(x); x)==» deja la derivada como formula de g', () => {
  const d = page('f(x;y):x^2*y+sin(y)\ng(x;y):deriv(f(x;y); x)==\nx:3\ny:2\ng(x;y)=\nderiv(f(x;y); x)==');
  const s = shown(d);
  assert.match(s, /g\(x;y\):=\(d\)\/\(dx\)\\ f\(x;y\)-=2\*x\*y/);
  assert.match(s, /g\(x;y\)=12/);
  assert.match(s, /\(d\)\/\(dx\)\\ f\(x;y\)-=2\*x\*y/);
});

await t('dibujo: deriv -> d/dx, deriv de orden n -> d^n/dx^n, integral indefinida -> ∫ … dx', () => {
  assert.equal(calcNotation('deriv(x^2; x)'), '(d)/(dx)\\ (x^2)'); // «\ »: espacio fino
  assert.equal(calcNotation('deriv(f(x); x; 2)'), '(d^2)/(dx^2)\\ f(x)');
  assert.equal(calcNotation('integral(x*e^x; x)'), '\\int (x*e^x)\\ dx');
  assert.equal(calcNotation('k*grad(v)·grad(w)'), 'k*\\grad v·\\grad w'); // el gradiente, con ∇
  assert.equal(calcNotation('grad(T-T_{a})+grad(v_{a})^2'), '\\grad (T-T_{a})+(\\grad v_{a})^2');
  assert.equal(calcNotation('grad(3)', false), 'grad(3)'); // el dibujo define su propio «grad»
  assert.equal(calcNotation('int_0^1(x^2)dx'), '\\int_0^1(x^2)dx'); // escrito asi tambien se dibuja con ∫
  assert.equal(calcNotation('\\int_0^1(x^2)dx'), '\\int_0^1(x^2)dx'); // con «\» ya estaba
  assert.equal(calcNotation('integral(x; x; 0; 1)'), 'integral(x; x; 0; 1)'); // con limites no cambia
});

await t('deriv numerica («=»): en el valor de x, con unidades; sin valor, el motivo', () => {
  const V = { x: { v: 2, r: false }, y: { v: 3, r: false }, L: { v: 2, r: false, d: [1, 0, 0, 0, 0, 0, 0] } };
  const v = (s) => evalExpr(s, { vars: V });
  assert.ok(Math.abs(v('deriv(x^2*y; x)').value - 12) < 1e-9);
  assert.ok(Math.abs(v('deriv(x^3; x; 2)').value - 12) < 1e-7);
  assert.ok(Math.abs(v('deriv(exp(x); x; 3)').value - Math.exp(2)) < 1e-6);
  const r = v("deriv(3'kN*L^2; L)");
  assert.ok(Math.abs(r.value - 12000) < 1e-6);
  assert.deepEqual(r.dim, [2, 1, -2, 0, 0, 0, 0]); // kN·m
  assert.throws(() => v('deriv(z^2; z)'), /no tiene un valor numérico/);
  assert.throws(() => v('integral(x^2; x)'), /integral indefinida/);
});

await t('lector: nombres con subindice y primas, unidades, multiplicacion implicita', () => {
  assert.equal(toAst("2x").k, 'bin');
  assert.equal(toAst("C_(surf)'").v, "C_(surf)'");
  assert.equal(toAst("3'kN").b.k, 'unit');
});

await t('«\\det(A)» calcula como det(A) (simbólico y numérico) y se dibuja entre barras', () => {
  assert.equal(sym('\\det([a,b;c,d])'), sym('det([a,b;c,d])'));
  assert.equal(evalExpr('\\det([1,2;3,4])', {}).value, -2);
  const d = page('A:[1,2;3,4]', 'k:\\det(A)', 'k=');
  assert.match(shown(d), /\$\$k=-2\$\$/);
});

await t('RungeKutta5: t libre, el tamaño de una fórmula con símbolos y una ecuación con derivadas', () => {
  setDecimal('.');
  const d = page('A::[1,2,10,-sin(t)]', 'cols(A)=', 'size(A)=', 'B::[a,b;c,s]', 'rows(B)=');
  d.decimal = '.';
  assert.match(shown(d), /cols\(A\)=4/); assert.match(shown(d), /size\(A\)=\[1, 4\]/); assert.match(shown(d), /rows\(B\)=2/);
  const e = page('deriv(y(t),t,2)+2*deriv(y(t),t)+10*y(t)==sin(t)'); e.decimal = '.';
  assert.equal(shown(e), '$$(d^2)/(dt^2)\\ y(t)+2*(d)/(dt)\\ y(t)+10*y(t)==sin(t)$$'); // sin calcular, pero con la notación de la derivada
  const f = page('t:3', 'θ:2', 't*θ='); f.decimal = '.';
  assert.match(shown(f), /t\*θ=6/);
  setDecimal(null);
});

await t('RungeKutta5 (2): «)_1», índices con variables del dibujo y un bloque que sigue con lo que ya valían sus variables', () => {
  setDecimal('.');
  assert.equal(sym('([a,b,c]/2)_2'), sym('b/2')); // antes «_2» era un nombre que multiplicaba
  assert.equal(evalExpr('([4,6,8]/2)_3', { allowMat: true }).value, 4);
  const d = page('A::[1,2,10,-sin(t)]', 'n:cols(A)-2=', 'f==', 'B==', 'f_n==');
  d.decimal = '.';
  d.texts.b1 = { pt: 'p0', h: 1, font: '', open: true, text: '%\nfor i in 2..n:\n  f_(i-1):x_i\n  B_i:x_(n-i+2)' }; d.pts.q1 = { x: 0, y: -15 }; d.texts.b1.pt = 'q1';
  d.texts.b2 = { pt: 'q2', h: 1, font: '', open: true, text: '%\nB_(n+1):x_1\nB_(n+2):1\nf_(n):-(A/A_1)_4' }; d.pts.q2 = { x: 0, y: -18 };
  for (const [k, y] of [['t2', -25], ['t3', -27], ['t4', -29]]) d.pts['p' + k.slice(1)].y = y;
  const s = shown(d);
  assert.match(s, /f-=\[x_2; sin\(t\)\]/); // f_(n) del segundo bloque agrega a la f del primero
  assert.match(s, /B-=\[0; x_2; x_1; 1\]/); // B_2 del primer bloque se conserva (x_(n-i+2) con n-i+2 = 2 es x_2)
  assert.match(s, /f_n-=f_n\$/m); // f_(n) es un elemento: no crea la variable f_n (queda como símbolo)
  setDecimal(null);
});

await t('la caché de «==» ve que «f_2» depende de f, y que un programa depende del valor de n', () => {
  const F = (body) => ({ fn: { params: [], body }, formula: true });
  assert.throws(() => sym('f_2', { f: F('[a]') }), /1×1/);
  assert.equal(sym('f_2', { f: F('[a, b]') }), 'b'); // antes devolvía el error guardado con f = [a]
  const P = 'seq(for(i; 1..n; v_(i):x_i); v)';
  assert.equal(sym('v', { n: { v: 2, r: false }, v: F(P) }), '[x_1; x_2]');
  assert.equal(sym('v', { n: { v: 3, r: false }, v: F(P) }), '[x_1; x_2; x_3]'); // antes, el de n = 2
});

await t('for con paso «a..h..b» y «f(t,x):f» (f como función de una fórmula)', () => {
  setDecimal('.');
  assert.equal(evalExpr('seq(s:0; for(i; 0..0.25..1; s:s+i); s)').value, 2.5);
  assert.equal(evalExpr('seq(s:0; for(i; 10..-3..1; s:s+i); s)').value, 22); // 10+7+4+1
  assert.equal(evalExpr('seq(c:0; for(i; 1..2..0; c:c+1); c)').value, 0);
  assert.throws(() => evalExpr('for(i; 1..0..3; 1)'), /paso/);
  const d = page('A::[1,2,10,-sin(t)]', 'n:cols(A)-2=', 'f(t,x):f', 'f(0.5,[1;0])=');
  d.decimal = '.'; d.angles = 'rad';
  d.texts.b1 = { pt: 'q1', h: 1, font: '', open: true, text: '%\nfor i in 2..n:\n  f_(i-1):x_(i)\n  B_(i):x_(n-i+2)' }; d.pts.q1 = { x: 0, y: -15 };
  d.texts.b2 = { pt: 'q2', h: 1, font: '', open: true, text: '%\nB_(n+1):x_(1)\nB_(n+2):1\nf_(n):-(A*(B./A_(1)))' }; d.pts.q2 = { x: 0, y: -18 };
  d.pts.p2.y = -25; d.pts.p3.y = -27;
  assert.match(shown(d), /f\(0\.5,\[1;0\]\)=\[0; -9\.521\]/); // -10*1 + sin(0.5); B y f nacen columna (sin ^T)
  // con el ^T de antes (B fila): los dos motivos, el del intento con numeros (x_(1) no existe: ¿un simbolo o un nombre mal escrito?) y el
  // del calculo simbolico (las dimensiones); antes solo el primero
  d.texts.b2.text = '%\nB_(n+1):x_(1)\nB_(n+2):1\nf_(n):-(A*(B./A_(1))^T)';
  const s2 = shown(d);
  assert.match(s2, /«f»: No reconozco «x_\(1\)» \(no hay una variable con ese nombre\)\. Como fórmula tampoco se puede: Para multiplicar matrices, las columnas de la primera deben ser las filas de la segunda \(hay 1×4 y 1×4\)/);
  assert.equal(s2.match(/⚠ «f»/g).length, 1); // solo en el bloque que falla (el de abajo); el de arriba, que también asigna f, queda limpio
  d.texts.o1 = { pt: 'q3', h: 1, font: '', text: '$$f==\nzz==$$' }; d.pts.q3 = { x: 0, y: -21 };
  assert.match(shown(d), /f-=⚠\nzz-=zz/); // f falló más arriba: no es una letra libre
  delete d.texts.o1;
  d.pts.q2.y = -40; // el segundo bloque, bien abajo
  d.texts.o0 = { pt: 'q0', h: 1, font: '', text: '$$f==$$' }; d.pts.q0 = { x: 0, y: -20 }; // entre los dos bloques (y antes de f(t,x):f, en -25): f vale lo del primero (el error está más abajo)
  assert.match(plainText(textValue(d, d.texts.o0)), /f-=\[x_2\]/); // f_(i-1):x_(i) con i = 2: x_2
  delete d.texts.o0; d.pts.q2.y = -18;
  setDecimal(null);
});

await t('Runge-Kutta adaptativo: crear con un elemento, ^T con una T del dibujo y un bloque que modifica una variable previa', () => {
  setDecimal('.');
  const V = { x: { mat: [[1, 2], [3, 4]], r: false }, T: { v: 6, r: false } };
  assert.deepEqual(evalExpr('seq(v_(1,cols(x)):5; v)', { vars: V, allowMat: true }).mat, [[0, 5]]); // antes «No reconozco»
  assert.throws(() => evalExpr('seq(v_(1,2):v_(1,1)+3; v)', { vars: V, allowMat: true }), /antes de darle un valor/);
  assert.deepEqual(evalExpr('[1,2]^T', { vars: V, allowMat: true }).mat, [[1], [2]]); // antes [1,2]^6
  assert.equal(evalExpr('2^T', { vars: V }).value, 64);
  const d = page('x:[1;0]', 'x=', 's=');
  d.decimal = '.';
  d.texts.b = { pt: 'q', h: 1, font: '', open: true, text: '%\nx:horzcat(x,[2;3])\ns_(1,cols(x)):7' }; d.pts.q = { x: 0, y: -5 };
  d.pts.p1.y = -15; d.pts.p2.y = -17;
  const s = shown(d);
  assert.match(s, /x=\[1, 2; 0, 3\]/); assert.match(s, /s=\[0, 7\]/); // antes s tenía 3 elementos: el bloque se repetía con la x ya cambiada
  setDecimal(null);
});

await t('lectura de programas: subíndice con paréntesis dentro, «and» antes de un paréntesis, «\\and», y un nombre mal escrito en el rango', () => {
  setDecimal('.');
  assert.equal(sym('seq(x:[1,2]; steps_(1,cols(x)):7; steps)'), '[0, 7]'); // antes: un ciclo sin fin al leer «_(1,cols(x))» (se quedaba sin memoria)
  assert.throws(() => toAst('_(1)'), /«_» suelto/);
  assert.equal(sym('seq(a:1; b:5; if((a≤1) and (b≤2); 10; 20))'), '20'); // antes: «Sobra and»
  assert.equal(sym('seq(a:1; b:5; if((a≤1) \\or (b≤2); 10; 20))'), '10'); // «\or» como en el numérico
  const blk = '%\nfor i in (t_1+h)..(h)..(To+t_1+h):\n  s:s+i\n  if (s≥0) \\and (s≤100):\n    k_(1,cols([s])):i\n  else:\n    i:i-h';
  const d = page('t_1:0', 'h:0.5', 's:0');
  d.texts.b = { pt: 'qb', h: 1, font: '', open: true, text: blk }; d.pts.qb = { x: 0, y: -40 };
  assert.match(shown(d), /⚠ «s»: No reconozco «To»/); // el motivo, una sola vez (antes: «\» no se puede usar en cálculo simbólico)
  d.texts.b.text = blk.replace('To+', '2+');
  assert.doesNotMatch(shown(d), /⚠/);
  setDecimal(null);
});

await t('Jacobiano: x_(i) y x_i son lo mismo (i entero positivo) y x_{i} otro nombre; funciones que usan fórmulas-matriz o det se expanden', () => {
  setDecimal('.');
  const f = { fn: { params: [], body: '[-5*x_(1)+x_(2); 2*x_(2)^2]' }, formula: true }, n = { v: 2, r: false };
  const g = { fn: { params: [], body: '[-5*x_1+x_2; 2*x_2^2]' }, formula: true };
  assert.equal(sym('seq(for(j; 1..n; for(k; 1..n; m_(j,k):deriv(f_(j),x_(k)))); m)', { f, n }), '[-5, 1; 0, 4*x_2]'); // antes [0, 0; 0, 0]: x_(2) de la fórmula y x_2 del contador eran símbolos distintos
  assert.equal(sym('seq(for(j; 1..n; for(k; 1..n; m_(j,k):deriv(g_(j),x_k))); m)', { g, n }), '[-5, 1; 0, 4*x_2]'); // con nombres (Hessian.json)
  assert.equal(sym('seq(for(j; 1..n; for(k; 1..n; m_(j,k):deriv(g_(j),x_(k)))); m)', { g, n }), '[-5, 1; 0, 4*x_2]'); // x_(k) y x_k: el mismo símbolo
  assert.equal(sym('x_(1)-x_1'), '0'); // x_(i) = x_i con i un entero positivo
  assert.equal(sym('x_{1}-x_1'), 'x_{1}-x_1'); // x_{1} es otro nombre: no se cancela
  assert.equal(sym('deriv(f_(2),x_(2))', { f }), '4*x_2');
  const V = { m: { fn: { params: [], body: '[-5, 1; 0, 4*x_2]' }, formula: true } };
  V.Jacobi = { fn: { params: ['x'], body: 'm' } }; V.Jacobian = { fn: { params: ['x'], body: '\\det(Jacobi(x))' } };
  assert.equal(sym('Jacobi(x)', V), '[-5, 1; 0, 4*x_2]'); // antes: «Aquí no puede ir una matriz»
  assert.equal(sym('Jacobian(x)', V), '-20*x_2'); // antes: «det no se puede usar en cálculo simbólico»
  assert.equal(evalExpr('Jacobian([1;3])', { vars: V, allowMat: true }).value, -60);
  setDecimal(null);
});

await t('HermitePolynomials: orden de deriv como variable, e^a·e^b, «T_(1)::expr» como elemento de un vector de fórmulas', () => {
  setAngleMode({ angles: 'rad', decimal: '.' });
  const V = { n: { v: 5, r: false }, H: { fn: { params: ['z', 'n'], body: '(-1)^n*e^((z^2)/2)*deriv(e^(-(z^2)/2),z,n)' } } };
  assert.equal(sym('deriv(e^(-z^2/2); z; n)', V), '-z^5*e^(-1/2*z^2)+10*z^3*e^(-1/2*z^2)-15*z*e^(-1/2*z^2)'); // antes: «el orden es un entero de 1 a 9»
  assert.equal(sym('H(z,n)', V), '(-z^5+10*z^3-15*z)*(-1)^n'); // antes: los exponenciales sin juntar (y n como 4,15 en la comprobación)
  assert.equal(sym('e^(a)*e^(-a)*z'), 'z');
  assert.throws(() => evalExpr('e^{2}'), /No reconozco «e\^\{2\}».*escribe e\^\(2\)/s); // «^{2}» es el superindice de texto de un nombre (ver supnames.test.mjs), no una potencia
  assert.throws(() => evalExpr('3+{2}'), /Carácter no válido «\{»/); // las demas llaves quedan reservadas
  assert.equal(sym('σ^{2}+σ^{2}'), '2*σ^{2}'); // el simbolo con superindice de texto es un solo simbolo, no una potencia
  assert.equal(sym('x^(2)+x^2'), '2*x^2'); // y la potencia sigue siendo potencia
  // orden 0: la expresión misma. H(x,0) = 1 (antes: «el orden es un entero de 1 a 4»)
  assert.equal(evalExpr('H(0.7,0)', { vars: V }).value, 1); assert.equal(sym('H(z,0)', V), '1'); assert.equal(sym('deriv(sin(x); x; 0)'), 'sin(x)');
  assert.ok(Math.abs(evalExpr('H(0.7,2)', { vars: V }).value - (0.49 - 1)) < 1e-6); // x² − 1
  // orden > 4 con «=»: la derivada simbólica exacta evaluada en el punto (antes: «el orden es un entero de 1 a 4»)
  const he8 = (x) => x ** 8 - 28 * x ** 6 + 210 * x ** 4 - 420 * x ** 2 + 105;
  assert.ok(Math.abs(evalExpr('H(0.7,8)', { vars: V }).value - he8(0.7)) < 1e-9);
  assert.equal(sym('H(z,6)', V), 'z^6-15*z^4+45*z^2-15'); assert.equal(sym('deriv(sin(x); x; 20)'), 'sin(x)'); // con «==», hasta el orden 50
  assert.throws(() => evalExpr('deriv(x; x; 51)', { vars: { x: { v: 1, r: false } } }), /de 0 a 50/);
  const d = page('n:5', 'H(z,n):(-1)^n*e^((z^2)/2)*deriv(e^(-(z^2)/2),z,n)', 'T_(1)::H(z,n)');
  d.angles = 'rad'; d.decimal = '.';
  d.texts.b = { pt: 'qb', h: 1, font: '', open: true, text: '%\nfor k in 1..n:\n  T_(k+1):(deriv(T_(k),z))/k' }; d.pts.qb = { x: 0, y: -40 };
  d.texts.o = { pt: 'qo', h: 1, font: '', text: '$$D(z):T\nD(0)=\nT_(1)==$$' }; d.pts.qo = { x: 0, y: -60 };
  const s = shown(d);
  assert.match(s, /D\(0\)=\[0; 15; 0; -10; 0; 1\]/); // como SMath
  assert.match(s, /T_\(1\)-=\(-z\^5\+10\*z\^3-15\*z\)\*\(-1\)\^n/);
  setAngleMode({}); setDecimal(null);
});

await t('MaclaurinSeries: derivadas de orden 5 a 9, «n!», paréntesis de más y una función usada como vector', () => {
  setAngleMode({ angles: 'rad', decimal: '.' }); // como el dibujo (en grados, d⁵/dx⁵ sin(x) lleva (π/180)⁵)
  assert.equal(sym('deriv(sin(x); x; 5)'), 'cos(x)'); // antes: la comprobación con diferencias finitas (orden > 4) rechazaba el resultado
  assert.equal(sym('deriv(x^9; x; 9)'), '362880');
  assert.equal(sym('x^3/3!'), '1/6*x^3'); assert.equal(evalExpr('sum_(k=0)^3(1/k!)').value, 1 + 1 + 0.5 + 1 / 6);
  assert.equal(evalExpr('3!^2').value, 36); assert.equal(evalExpr('seq(n:4; n!=4)').value, 0); // «!=» sigue siendo «distinto de»
  const mk = (blk, more) => { const d = page('f(x):sin(x)', 'N:9'); d.angles = 'rad'; d.decimal = '.'; d.texts.b = { pt: 'qb', h: 1, font: '', open: true, text: blk }; d.pts.qb = { x: 0, y: -30 }; d.texts.o = { pt: 'qo', h: 1, font: '', text: '$$' + more + '$$' }; d.pts.qo = { x: 0, y: -60 }; return shown(d); };
  const ok = mk('%\nfor i in 1..N:\n  d_(i):deriv(f(x),x,i)', 'g(x):d\nfmc(x):f(0)+' + '\\' + 'sum_(n=1)^N((g(0)_(n)*x^n)/(n!))\nd==\nfmc(1)=\nfmc(2)=');
  assert.match(ok, /d-=\[cos\(x\); -sin\(x\); -cos\(x\); sin\(x\); cos\(x\); -sin\(x\); -cos\(x\); sin\(x\); cos\(x\)\]/);
  assert.match(ok, /fmc\(1\)=0\.841\nfmc\(2\)=0\.909/); // sin(1), sin(2)
  assert.match(mk('%\nfor i in 1..N:\n  d_(i):deriv(f(x),x,i))', 'd='), /⚠ línea 3: sobra «\)»/); // antes: «deriv: x no tiene un valor numérico…»
  assert.match(mk('%\nfor i in 1..N:\n  d_(i):deriv(f(x),x,i', 'd='), /⚠ línea 3: falta cerrar «\(»/);
  assert.match(mk('%\nfor i in 1..N:\n  f_(i):deriv(f(x),x,i)', 'f(1)='), /⚠ «f»: «f» es una función: «f_\(i\)» no es una posición de un vector/); // antes: reemplazaba f en silencio
  setAngleMode({}); setDecimal(null);
});

await t('una cadena es un símbolo opaco en «==»: «[a,"2";3,4]*["1";b]» da [a*"1"+"2"*b; 3*"1"+4*b]', () => {
  setDecimal('.');
  assert.equal(sym('[a,"2";3,4]*["1";b]'), '[a*"1"+"2"*b; 3*"1"+4*b]');
  assert.equal(sym('"1"+"1"'), '2*"1"'); // "1" no es el número 1
  assert.equal(sym('"a"-"a"'), '0');
  assert.equal(sym('[“1”;b]'), '["1"; b]'); // comillas tipográficas (teclado del iPad)
  assert.throws(() => sym('"abc'), /sin cerrar/);
  assert.equal(sym("[a'm,\"2\";3,4'kg]*[\"1\";b]"), "['m*a*\"1\"+\"2\"*b; 4*'kg*b+3*\"1\"]"); // con cadenas, las unidades se comprueban como símbolos: "2" podría llevar cualquier unidad
  assert.throws(() => sym("[a'm,2;3,4'kg]*[1;b]"), /elemento 1: No se puede sumar m y un número sin unidades/); // sin cadenas, el motivo real
  assert.match(shown(page('[a,"2";3,  4]*["1";b]==')), /-=\[a\*"“1”"\+"“2”"\*b; 3\*"“1”"\+4\*b\]/); // en el dibujo, como las cadenas de la entrada
  setDecimal(null);
});

await t('solve(…)== con dos vectores: acepta la misma forma que el numerico y responde en el formato de las incognitas', () => {
  setDecimal('.');
  try {
    const suelto = sym('solve(2*x+y-z==1; x-y+3*z==2; 3*x+2*y+z==7; x; y; z)');
    assert.equal(suelto, 'x==-1/11, y==31/11, z==18/11'); // incognitas sueltas: respuesta suelta, como siempre
    assert.equal(sym('solve([2*x+y-z==1; x-y+3*z==2; 3*x+2*y+z==7], [x; y; z])'), '[x==-1/11; y==31/11; z==18/11]'); // columna: respuesta en columna
    assert.equal(sym('solve([2*x+y−z==1; x−y+3*z==2; 3*x+2*y+z==7], [x; y; z])'), '[x==-1/11; y==31/11; z==18/11]'); // con el signo menos tipografico (−)
    assert.equal(sym('solve([x+y==10, x-y==2], [x, y])'), '[x==6, y==4]'); // fila: respuesta en fila
    assert.equal(sym('solve([x+y==10], x-y==2, [x; y])'), '[x==6; y==4]'); // mezcla: vector, ecuacion suelta, vector
    assert.equal(sym('solve(x+y==10; x-y==2; [x; y])'), '[x==6; y==4]'); // ecuaciones sueltas e incognitas en vector
    assert.equal(sym('solve([x^2-5*x+6==0], [x])'), '[x==3], [x==2]'); // una sola ecuacion: una solucion por vector
    assert.equal(sym('solve([x^2+y^2==25; y==x+1], [x; y])'), '[x==3; y==4], [x==-4; y==-3]'); // varias soluciones: un vector cada una
  } finally { setDecimal(null); }
});

await t('solve(…)== con vectores: el orden y el tipo de lo que hay en cada uno se siguen exigiendo', () => {
  for (const mal of ['solve([x+y==10; x], [x-y==2; y])', 'solve([x+y==10; x-y==2], [x; 2])', 'solve([x; y], [x+y==10; x-y==2])', 'solve([x+y==10; x-y==2])'])
    assert.throws(() => sym(mal), /primero las ecuaciones.*dos vectores/, mal);
});

await t('solve(…)== con vectores y coma decimal: elementos con «|» y los dos vectores con «;»', () => {
  setDecimal(',');
  try {
    assert.equal(sym('solve([x+y==10 | x-y==2]; [x | y])'), '[x==6 | y==4]');
    assert.equal(sym('solve([x^2+y^2==25 | y==x+1]; [x | y])'), '[x==3 | y==4]; [x==-4 | y==-3]');
    assert.equal(sym('solve(x+y==10; x-y==2; x; y)'), 'x==6; y==4'); // sueltas: igual que antes
  } finally { setDecimal(null); }
});

console.log(`\n${passed} pruebas de cálculo simbólico`);
