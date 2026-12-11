// Vectores y matrices en las formulas: literales [1, 2; 3, 4], suma, producto, division por escalar, transpuesta, y su uso en los textos.
import assert from 'node:assert/strict';
import { evalExpr, exprRefs } from '../src/expr.js';
import { newDoc, addPoint, addLine, addCon } from '../src/model.js';
import { recompute, pruneFormulas, textVarErrors } from '../src/params.js';
import { textValue, plainText } from '../src/text.js';
import { layoutText } from '../src/mathlayout.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const M = (src, vars = null) => evalExpr(src, { allowMat: true, vars });
const mat = (src, vars) => M(src, vars).mat;
const num = (src, vars) => M(src, vars).value;
const fails = (src, re, vars) => assert.throws(() => M(src, vars), re, src);

t('literales: fila, columna y matriz; la coma separa dentro de [ ] y es decimal fuera', () => {
  assert.deepEqual(mat('[1, 2, 3]'), [[1, 2, 3]]);
  assert.deepEqual(mat('[1,2,3]'), [[1, 2, 3]]); // no es [1.2, 3]
  assert.deepEqual(mat('[1,2;3,4]'), [[1, 2], [3, 4]]);
  assert.deepEqual(mat('[1; 2; 3]'), [[1], [2], [3]]);
  assert.deepEqual(mat('[1.5, 2.25]'), [[1.5, 2.25]]);
  assert.deepEqual(mat('[1+1, 2*3; 4, 5]'), [[2, 6], [4, 5]]); // los elementos son expresiones
  assert.equal(num('2,5+1'), 3.5); // fuera de corchetes, la coma decimal de siempre
  assert.equal(num('max(2,5; 3)'), 3);
  fails('[1,2;3]', /mismo número de elementos/);
  fails('[]', /vacía/);
  fails('[1,2', /corchete/);
});

t('suma, resta y escalares', () => {
  assert.deepEqual(mat('[1,2,3]+[4,5,6]'), [[5, 7, 9]]);
  assert.deepEqual(mat('[5,5]-[1,2]'), [[4, 3]]);
  assert.deepEqual(mat('2*[1,2,3]'), [[2, 4, 6]]);
  assert.deepEqual(mat('[1,2,3]*2'), [[2, 4, 6]]);
  assert.deepEqual(mat('2[1,2]'), [[2, 4]]); // multiplicacion implicita
  assert.deepEqual(mat('[2,4,6]/2'), [[1, 2, 3]]);
  assert.deepEqual(mat('-[1,-2]'), [[-1, 2]]);
  assert.deepEqual(mat('[1,2]+[3,4]*2'), [[7, 10]]);
  assert.deepEqual(mat('([1,2]+[3,4])*2'), [[8, 12]]);
  assert.deepEqual(mat('[1,2,3]+10'), [[11, 12, 13]]); // un numero se suma a cada elemento
  assert.deepEqual(mat('10+[1,2;3,4]'), [[11, 12], [13, 14]]);
  assert.deepEqual(mat('[1,2,3]-1'), [[0, 1, 2]]);
  assert.deepEqual(mat('10-[1,2]'), [[9, 8]]); // y el numero menos cada elemento
  assert.deepEqual(mat('3*[1,2]+2'), [[5, 8]]);
});

t('producto matricial y producto punto', () => {
  assert.deepEqual(mat('[1,2;3,4]*[5;6]'), [[17], [39]]);
  assert.deepEqual(mat('[1,2;3,4]*[5,6;7,8]'), [[19, 22], [43, 50]]);
  assert.deepEqual(mat('[1;2]*[3,4]'), [[3, 4], [6, 8]]); // columna por fila: matriz 2x2
  assert.equal(num('[1,2,3]*[4,5,6]^T'), 32); // fila por columna: un numero
  assert.deepEqual(mat('[1,2;3,4]*[1,0;0,1]'), [[1, 2], [3, 4]]);
});

t('transpuesta: ^T', () => {
  assert.deepEqual(mat('[1,2,3]^T'), [[1], [2], [3]]);
  assert.deepEqual(mat('[1,2;3,4]^T'), [[1, 3], [2, 4]]);
  assert.deepEqual(mat('[1,2;3,4;5,6]^T'), [[1, 3, 5], [2, 4, 6]]);
  assert.deepEqual(mat('([1,2]+[3,4])^T'), [[4], [6]]);
  assert.equal(num('5^T'), 5); // un numero es su propia transpuesta
  assert.equal(num('2^3'), 8); // la potencia de siempre
  assert.equal(num('2^T', { T: { v: 3 } }), 8); // si existe una variable T, es el exponente
});

t('errores claros', () => {
  fails('[1,2]+[1,2,3]', /mismo tamaño/);
  fails('[1,2]*[3,4]', /v\*w\^T/);
  fails('[1,2;3,4]*[1,2,3]', /columnas de la primera \(2\)/);
  fails('[1,2]/[1,2]', /dividir entre/);
  fails('[1,2]/0', /División entre cero/);
  fails('[1,2]^2', /cuadradas/); // un vector no es cuadrado
  fails('2^[1,2]', /exponente/);
  fails('[1,2,3]<[3,4]', /mismo tamaño \(1×3 y 1×2\)/); // comparar vectores es elemento a elemento: tienen que ser del mismo tamaño
  assert.deepEqual(mat('[[1,2],[3,4]]'), [[1, 2, 3, 4]]); // por bloques, como en MATLAB: lado a lado (antes daba error)
  assert.throws(() => evalExpr('[1,2]'), /El resultado es un vector fila de 2, no un número/); // en una cota, por ejemplo
  assert.throws(() => evalExpr('[1,2;3,4]'), /una matriz de 2×2/);
  assert.throws(() => evalExpr('[1;2;3]'), /un vector columna de 3/);
});

t('variables: vector (vec) y matriz (mat)', () => {
  const vars = { x: { vec: [1, 2, 3] }, y: { vec: [4, 5, 6] }, A: { mat: [[1, 2], [3, 4]] }, a: { v: 2, r: false } };
  assert.deepEqual(mat('a*x', vars), [[2, 4, 6]]);
  assert.deepEqual(mat('x+y', vars), [[5, 7, 9]]);
  assert.equal(num('x*y^T', vars), 32);
  assert.deepEqual(mat('x^T', vars), [[1], [2], [3]]);
  assert.deepEqual(mat('A*A', vars), [[7, 10], [15, 22]]);
  assert.deepEqual(mat('A^T*[1;1]', vars), [[4], [6]]);
  assert.deepEqual(mat('A*a', vars), [[2, 4], [6, 8]]);
  assert.equal(num('x*x^T + 1', vars), 15);
});

t('textos: definiciones y salidas con vectores y matrices', () => {
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {} };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$x:1..3;3$\n$A:[1,2;3,4]$\n$y:2*x$\n$B:A*A$\n$d:x^T*y$\n$x+y=$ | $x^T=$ | $A=$ | $B=$ | $d=$ | $[1,2;3,4]*[1;1]=$ | $A^T=$' };
  const s = plainText(textValue(doc, doc.texts.t1));
  assert.match(s, /\$x\+y=\[3; 6; 9\]\$ \| \$x\^T=\[1, 2, 3\]\$ \| \$A=\[1, 2; 3, 4\]\$ \| \$B=\[7, 10; 15, 22\]\$ \| \$d=28\$ \| \$\[1,2;3,4\]\*\[1;1\]=\[3; 7\]\$ \| \$A\^T=\[1, 3; 2, 4\]\$$/);
  assert.match(s, /^\$x:=\[1; 2; 3\]\$\n\$A:=\[1, 2; 3, 4\]\$\n\$y:=2\*x\$\n\$B:=A\*A\$\n\$d:=x\^T\*y\$\n/); // un literal [..] o un rango muestra su valor; una formula (aunque sea de vectores), su fuente: el valor sale con «=» al final
});

t('textos: dentro de $...$ salen como matrices dibujadas, sin comas', () => {
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {} };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$A:[1,2;3,4]$\n$x:1..3;3$\n$$B:A*A=\nx^T=\n`A :=` A=$$' };
  const shown = textValue(doc, doc.texts.t1);
  const m = layoutText(shown, (s) => s.length * 0.5, '').prims;
  const txt = m.filter((p) => p.k === 't').map((p) => p.s);
  for (const n of ['7', '10', '15', '22']) assert.ok(txt.includes(n), n); // B = A*A
  assert.ok(!txt.includes(','), 'sin comas');
  assert.ok(m.some((p) => p.k === 'p'), 'corchetes grandes de matriz');
});

t('textos: una salida con corchetes anidados no se corta', () => {
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {} };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: 'ab $[1,2;3,4]*[1;1]=$ cd $1+1=$' };
  assert.equal(plainText(textValue(doc, doc.texts.t1)), 'ab $[1,2;3,4]*[1;1]=[3; 7]$ cd $1+1=2$');
  doc.texts.t2 = { pt: 'p', h: 1, font: '', text: '$[1,2]*[1,2]=$' }; // error: aparece ⚠
  assert.equal(plainText(textValue(doc, doc.texts.t2)), '$[1,2]*[1,2]=⚠$');
});

const close = (got, want, e = 1e-9) => { assert.equal(got.length, want.length); got.forEach((r, i) => r.forEach((x, k) => assert.ok(Math.abs(x - want[i][k]) <= e, `[${i}][${k}] ${x} != ${want[i][k]}`))); };

t('inversa: inv(A) y A^(-1); el sistema A*x = b', () => {
  const A = [[1, 1], [10, 1]], vars = { A: { mat: A }, b: { mat: [[-25], [250]] } };
  close(mat('inv(A)', vars), [[-1 / 9, 1 / 9], [10 / 9, -1 / 9]]);
  close(mat('A^(-1)', vars), [[-1 / 9, 1 / 9], [10 / 9, -1 / 9]]);
  close(mat('A*inv(A)', vars), [[1, 0], [0, 1]]);
  close(mat('A^(-1)*b', vars), [[275 / 9], [-500 / 9]]); // x = 30.556, y = -55.556
  close(mat('A*(A^(-1)*b)', vars), [[-25], [250]]); // verifica: A*x = b
  close(mat('inv([2,0;0,4])'), [[0.5, 0], [0, 0.25]]);
  close(mat('inv([0,1;1,0])'), [[0, 1], [1, 0]]); // pide intercambiar filas (pivote parcial)
  close(mat('inv([2,1,0;1,3,1;0,1,4])*[2,1,0;1,3,1;0,1,4]'), [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 1e-12);
  assert.equal(num('inv(4)'), 0.25);
  assert.equal(M('inv([5])').mat[0][0], 0.2); // 1x1: sigue siendo matriz
});

t('potencia entera de una matriz cuadrada', () => {
  const vars = { A: { mat: [[1, 1], [10, 1]] } };
  close(mat('A^2', vars), [[11, 2], [20, 11]]);
  close(mat('A^1', vars), [[1, 1], [10, 1]]);
  close(mat('A^0', vars), [[1, 0], [0, 1]]);
  close(mat('A^3', vars), mat('A*A*A', vars));
  close(mat('A^(-2)', vars), mat('inv(A)*inv(A)', vars), 1e-12);
  close(mat('[1,1;0,1]^10'), [[1, 10], [0, 1]]);
  assert.equal(num('2^3'), 8); assert.equal(num('(2)^(-1)'), 0.5); // los escalares, como siempre
});

t('inversa y potencia: errores claros', () => {
  fails('inv([1,2;2,4])', /singular/);
  fails('inv([0,0;0,0])', /singular/);
  fails('[1,2;2,4]^(-1)', /singular/);
  fails('inv([1,2,3])', /cuadradas.*1×3/);
  fails('[1,2;3,4;5,6]^2', /cuadradas/);
  fails('[1,2;3,4]^0.5', /entero/);
  fails('inv([1,2;3,4],[1,2;3,4])', /recibe un valor/);
  fails('inv(0)', /División entre cero/);
  assert.throws(() => evalExpr('inv'), /necesita paréntesis/);
});

t('elemento a elemento: .* ./ .^', () => {
  assert.deepEqual(mat('[1,2,3].*[4,5,6]'), [[4, 10, 18]]);
  assert.deepEqual(mat('[1,2,3]./[2,4,6]'), [[0.5, 0.5, 0.5]]);
  assert.deepEqual(mat('[1,2,3].^2'), [[1, 4, 9]]);
  assert.deepEqual(mat('2.^[1,2,3]'), [[2, 4, 8]]);
  assert.deepEqual(mat('[1,2].^[3,2]'), [[1, 4]]);
  assert.deepEqual(mat('2.*[1,2]'), [[2, 4]]);
  assert.deepEqual(mat('12./[1,2,3]'), [[12, 6, 4]]); // escalar ./ vector
  assert.deepEqual(mat('[1,2;3,4].*[1,0;0,1]'), [[1, 0], [0, 4]]);
  assert.deepEqual(mat('[1,2;3,4].^2'), [[1, 4], [9, 16]]); // no es A*A
  assert.deepEqual(mat('2*[1,2].^2'), [[2, 8]]); // .^ antes que *
  assert.deepEqual(mat('[1,2].*[3,4]+[1,1]'), [[4, 9]]);
  assert.equal(num('3.*4'), 12); assert.equal(num('8./2'), 4); assert.equal(num('2.^3'), 8); // con numeros, como * / ^
  assert.equal(num('2.5*2'), 5); // el punto decimal sigue siendo decimal
  assert.deepEqual(mat('[1.5,2.5].*2'), [[3, 5]]);
  fails('[1,2].*[1,2,3]', /mismo tamaño/);
  fails('[1,2]./[0,1]', /División entre cero/);
  fails('[1,2]./0', /División entre cero/);
  fails('[-1,2].^0.5', /número complejo/); // como en MATLAB da complejos ([1j, 1.414]); aqui (sin allowCplx) no se aceptan
  fails('[1,2]*[3,4]', /v\*w\^T/); // * sigue siendo el producto matricial
});

t('funciones elemento a elemento', () => {
  assert.deepEqual(mat('sqrt([1,4,9])'), [[1, 2, 3]]);
  assert.deepEqual(mat('√[4,9]'), [[2, 3]]);
  assert.deepEqual(mat('abs([-1,2;-3,4])'), [[1, 2], [3, 4]]);
  close(mat('sin([0,90,30])'), [[0, 1, 0.5]]); // en grados, como con un numero
  close(mat('cos([0,60])'), [[1, 0.5]], 1e-12);
  assert.deepEqual(mat('exp([0])'), [[1]]);
  assert.deepEqual(mat('floor([1.5,-1.5])'), [[1, -2]]);
  assert.deepEqual(mat('max([1,5,3]; 2)'), [[2, 5, 3]]); // un escalar se extiende
  assert.deepEqual(mat('max([1,5]; [3,2])'), [[3, 5]]);
  assert.deepEqual(mat('min([4,1,9]; 3)'), [[3, 1, 3]]);
  assert.deepEqual(mat('round([1.234,2.345]; 1)'), [[1.2, 2.3]]);
  assert.deepEqual(mat('mod([7,8,9]; 4)'), [[3, 0, 1]]);
  close(mat('atan2([1,1]; [1,-1])'), [[45, 135]]);
  assert.deepEqual(mat('clamp([0,5,10]; 2; 8)'), [[2, 5, 8]]);
  assert.deepEqual(mat('hypot([3,5]; [4,12])'), [[5, 13]]);
  fails('sqrt([-1,4])', /número complejo/); // como sqrt(-1) = 1j: un complejo, que aqui no se acepta
  fails('√[-1,4]', /número complejo/);
  fails('ln([0,1])', /no es un número/); // ln(0) = -inf
  fails('max([1,2]; [1,2,3])', /mismo tamaño/);
  fails('sin([1,2],[3,4])', /un solo valor/);
  assert.deepEqual(mat('si([1,0]; 1; 2)'), [[1, 2]]); // una condicion vector elige elemento a elemento
  assert.equal(num('sin(30)'), Math.sin(Math.PI / 6)); // los escalares no cambian
  assert.deepEqual(mat('si(1; [1,2]; [3,4])'), [[1, 2]]); // las ramas de si() si pueden ser vectores
});

t('inv y operaciones en los textos', () => {
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {} };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$A:[1,1; 10,1]$\n$b:[-25; 250]$\n$x:A^(-1)*b$\n$y:inv(A)$\n$z:sqrt([4,9]).*[2,3]$\n$x=$ | $y=$ | $A*x=$ | $z=$ | $x.^2=$' };
  const s = plainText(textValue(doc, doc.texts.t1));
  assert.match(s, /\$x=\[30\.556; -55\.556\]\$ \| \$y=\[-0\.111, 0\.111; 1\.111, -0\.111\]\$ \| \$A\*x=\[-25; 250\]\$ \| \$z=\[4, 9\]\$ \| \$x\.\^2=\[933\.642; 3086\.4\]\$$/);
  assert.equal(s.includes('⚠'), false);
  doc.texts.t2 = { pt: 'p', h: 1, font: '', text: '$q:inv([1,2;2,4])$\n$q=$' }; // singular: la definicion falla
  assert.match(plainText(textValue(doc, doc.texts.t2)), /⚠/);
});

t('det, sum y norm', () => {
  assert.equal(num('det([2,1;1,3])'), 5);
  assert.equal(num('det([1,2;2,4])'), 0);
  assert.equal(num('det([1,2,3;4,5,6;7,8,10])'), -3); // exacto con enteros
  assert.equal(num('det([2,1,3,4;0,3,1,2;0,0,4,5;0,0,0,5])'), 120); // triangular 4x4
  assert.equal(num('det([0,1,0,0;1,0,0,0;0,0,1,0;0,0,0,1])'), -1); // un intercambio de filas
  assert.equal(num('det([1,2,3,4;1,2,3,4;5,6,7,8;9,1,2,3])'), 0); // filas iguales
  assert.equal(num('det(5)'), 5);
  assert.equal(num('det([1,1;10,1]) * det(inv([1,1;10,1]))').toFixed(12), '1.000000000000');
  assert.equal(num('sum([1,2,3])'), 6);
  assert.equal(num('sum([1,2;3,4])'), 10); // todos los elementos
  assert.equal(num('sum([1,2,3].*[4,5,6])'), 32); // producto punto
  assert.equal(num('sum([1;2;3].^2)'), 14);
  assert.equal(num('sum(7)'), 7);
  assert.equal(num('norm([3,4])'), 5);
  assert.equal(num('norm([1,2;2,4])'), 5); // Frobenius
  assert.equal(num('norm([0,0])'), 0);
  assert.equal(num('norm(-3)'), 3);
  assert.equal(num('norm([3;4])'), 5);
  assert.ok(Number.isFinite(num('norm([10^200,10^200])'))); // sin desbordar
  fails('det([1,2,3])', /cuadradas.*1×3/);
  fails('det([1,2;3,4],2)', /recibe un valor/);
  fails('sum([1,2],[3,4])', /recibe un valor/);
  assert.throws(() => evalExpr('sum'), /necesita paréntesis/);
});

const IV = { v: { vec: [10, 20, 30] }, w: { mat: [[1], [2], [3]] }, A: { mat: [[1, 2], [3, 4]] }, i: { v: 2, r: false }, j: { v: 1, r: false } };

t('indices: v_2, v_i, A_(fila,columna), v_(i+1)', () => {
  assert.equal(num('v_2', IV), 20);
  assert.equal(num('v_1+v_3', IV), 40);
  assert.equal(num('w_3', IV), 3); // columna: el indice es la fila
  assert.equal(num('A_(2,1)', IV), 3);
  assert.equal(num('A_(1,2)*2', IV), 4);
  assert.equal(num('v_(1+1)', IV), 20);
  assert.equal(num('v_i', IV), 20); // un indice puede ser una variable
  assert.equal(num('v_(i+1)', IV), 30);
  assert.equal(num('A_(i,i)', IV), 4);
  assert.equal(num('A_(i-1, i)', IV), 2);
  assert.equal(num('A_(i,j)', IV), 3);
  assert.equal(num('v_(1,3)', IV), 30); // dos indices en un vector fila: fila 1, columna 3
  assert.equal(num('A_(2,2)^2', IV), 16);
  assert.equal(num('-v_1', IV), -10);
  assert.equal(num('2*v_2', IV), 40);
  assert.equal(num('3v_1', IV), 30); // multiplicacion implicita
  assert.equal(num('max(v_1, v_3)', IV), 30);
  assert.equal(num('sum(v) - v_1 - v_2 - v_3', IV), 0);
  assert.deepEqual(mat('A*[v_1; v_2]', IV), [[50], [110]]);
  assert.equal(num('A_(1,1) + det(A) + norm(w)', { ...IV, A: IV.A }).toFixed(6), (1 + -2 + Math.sqrt(14)).toFixed(6));
});

t('indices: un nombre que existe es esa variable; errores claros', () => {
  assert.equal(num('k_2', { k: { vec: [1, 2, 3] }, k_2: { v: 99, r: false } }), 99); // la variable k_2 gana
  assert.equal(num('k_(total)', { k: { vec: [1, 2, 3] }, 'k_(total)': { v: 7, r: false } }), 7); // variable con subindice de texto
  fails('v_4', /fuera de rango.*vector de 3.*elemento 4/, IV);
  fails('v_0', /fuera de rango/, IV);
  fails('A_5', /fuera de rango.*matriz de 2×2 \(4 elementos\).*elemento 5/, IV); // un solo indice en una matriz: por columnas (A_3 es A_(1,2))
  fails('A_(3,1)', /fuera de rango.*fila 3, columna 1/, IV);
  fails('A_(1,2,3)', /dos/, IV);
  fails('v_(1.5)', /entero/, IV);
  fails('v_(1,)', /Falta un índice/, IV);
  fails('u_2', /No reconozco «u_2»/, IV); // u no existe
  fails('i_1', /No reconozco «i_1»/, IV); // i es un numero: no se indexa
});

t('indices: dependencias (variables de texto y cotas leen elementos de otros vectores)', () => {
  const has = (n) => ['x', 'A', 'i', 'k_2'].includes(n);
  assert.deepEqual(exprRefs('2*x_2+A_(i,1)', has).sort(), ['A', 'i', 'x']);
  assert.deepEqual(exprRefs('k_2', has), ['k_2']); // una variable llamada asi no es un indice
  assert.deepEqual(exprRefs('x_2'), ['x_2']); // sin saber que existe, tal cual
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {} };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$x:[10, 20, 30]$\n$A:[1,2;3,4]$\n$y:2*x_2+A_(2,1)$\n$y=$ $x_3=$ $A_(1,2)=$ $sum(x)=$ $norm([3,4])=$ $det(A)=$' }; // en orden de lectura: x y A antes que y
  const s = plainText(textValue(doc, doc.texts.t1));
  assert.match(s, /\$y=43\$ \$x_3=30\$ \$A_\(1,2\)=2\$ \$sum\(x\)=60\$ \$norm\(\[3,4\]\)=5\$ \$det\(A\)=-2\$$/); assert.equal(s.includes('⚠'), false);
  // una cota lee un elemento de un vector de texto
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 20, 0);
  addLine(d, a, b, {});
  const k = addCon(d, { t: 'DIST', refs: [a, b], v: 5, name: 'D1', expr: 'x_2' });
  d.texts.t1 = { pt: a, h: 1, font: '', text: '$x:[10, 20, 30]$', ang: 0, anchor: 'bl', color: 'auto', readable: true };
  const r = recompute(d);
  assert.ok(r.ok, r.error);
  assert.equal(d.cons[k].v, 20);
  assert.ok(pruneFormulas(d).length === 0 && d.cons[k].expr === 'x_2'); // la formula sigue viva: x_2 depende de la variable x
});

t('por bloques, como en MATLAB: [V; M] apila, [V, M] pone lado a lado', () => {
  const vars = { V: { vec: [2, 1] }, M: { vec: [1, 3] }, F: { mat: [[5], [10]] }, A: { mat: [[1, 2], [3, 4]] }, c: { mat: [[7], [8]] } };
  assert.deepEqual(mat('[V; M]', vars), [[2, 1], [1, 3]]);
  assert.deepEqual(mat('[V, M]', vars), [[2, 1, 1, 3]]);
  assert.deepEqual(mat('[V; M]^(-1)*F', vars), [[1], [3]]); // el sistema 2x+y=5, x+3y=10
  assert.deepEqual(mat('inv([V; M])*F', vars), [[1], [3]]);
  assert.deepEqual(mat('[A, c]', vars), [[1, 2, 7], [3, 4, 8]]); // matriz ampliada
  assert.deepEqual(mat('[A; V]', vars), [[1, 2], [3, 4], [2, 1]]);
  assert.deepEqual(mat('[0, V; 9, M]', vars), [[0, 2, 1], [9, 1, 3]]); // numeros y bloques juntos
  fails('[V; 1, 2, 3]', /mismo número de columnas: la 1.ª tiene 2 y la 2.ª 3/, vars);
  fails('[A, V]', /mismo número de filas: en la fila 1 hay una matriz de 2×2 y un vector fila de 2/, vars);
  fails('[1, 2; 3]', /mismo número de elementos/); // sin bloques, el mensaje de siempre
  fails('[V; M]^(-1)*[5, 10]', /columnas/, vars); // F como fila: no se puede multiplicar
});

t('indices: un vector de indices (A_i con i:[8,9]) toma esos elementos, con la orientacion del vector; en una matriz, filas y columnas', () => {
  const V = { A: { mat: [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10]] }, B: { mat: [[1, 2, 3], [4, 5, 6]] }, i: { vec: [8, 9] }, ic: { mat: [[3], [1]] }, f: { vec: [1, 3] }, s: { strs: ['a', 'b', 'c'] } };
  assert.deepEqual(mat('A_i', V), [[8], [9]]); assert.deepEqual(mat('A_(i)', V), [[8], [9]]); assert.deepEqual(mat('A_(i-1)', V), [[7], [8]]);
  assert.deepEqual(mat('A_ic', V), [[3], [1]]); // el orden y las repeticiones son las del vector de indices
  assert.deepEqual(mat('B_(2,f)', V), [[4, 6]]); assert.deepEqual(mat('B_(ic,1)', { ...V, ic: { vec: [2, 1] } }), [[4], [1]]);
  assert.deepEqual(evalExpr('s_f', { allowMat: true, allowCplx: true, vars: V }).strs, ['a', 'c']);
  fails('A_(f+8)', /Índice fuera de rango: «A» tiene 10 elementos y pides el 11/, V);
  fails('B_(1,f+1)', /tiene 3 columnas y pides el 4/, V);
  fails('A_B', /es una matriz: usa un vector/, V); fails('A_(i/2)', /debe tener enteros/, V);
});

t('definicion por indices: «θ_i:expr» con i un vector asigna en esas posiciones de θ (columna con 0 en las demas); T_c y los escalares siguen siendo variables', () => {
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {}, decimal: '.' };
  const lines = ['i:3..1..4', 'A:[10;20;30;40]', 'T:5', 'c:[1,2]', 'T_c:7', 'θ_i:A_i.*2=', 'θ_3=', 'θ_4=', 'θ_1=', 'θ_i=', 'size(θ)=', 'T_c=', 'B_i:[1;2]', 'B_i:B_i+1', 'B_3=', 'B_4='];
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$$' + lines.join('\n') + '$$' };
  const s = plainText(textValue(doc, doc.texts.t1));
  assert.match(s, /θ_i:=A_i\.\*2=\[60; 80\]/); // la formula se ve, y su valor con «=»
  assert.match(s, /θ_3=60/); assert.match(s, /θ_4=80/); assert.match(s, /θ_1=0/); // un hueco vale 0 ("" solo con la opcion del dibujo)
  assert.match(s, /θ_i=\[60; 80\]/); assert.match(s, /size\(θ\)=\[4, 1\]/);
  assert.match(s, /T_c=7/); // T es un escalar: T_c es otra variable, no T(c)
  assert.match(s, /B_3=2/); assert.match(s, /B_4=3/); // sobre un vector que ya existe se asigna en esas posiciones (B_i:B_i+1 lee 1 y 2 y deja 2 y 3)
});

t('«vec_i:valor» con i un numero: define esa posicion; vec nace columna con 0 en las demas, o "" con la opcion del dibujo (doc.emptyCells)', () => {
  const mk = (opt, extra = []) => {
    const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {}, decimal: '.', ...opt };
    doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$$' + ['i:2', 'k:4', 'vec_i:10', 'vec_k:20', 'vec=', 'size(vec)=', ...extra].join('\n') + '$$' };
    return plainText(textValue(doc, doc.texts.t1));
  };
  assert.match(mk({}), /vec=\[0; 10; 0; 20\]\nsize\(vec\)=\[4, 1\]/);
  assert.match(mk({ emptyCells: 'str' }), /vec=\["“”"; 10; "“”"; 20\]/); // mismo texto, otra opcion: no sale el resultado guardado del anterior
  assert.match(mk({}), /vec=\[0; 10; 0; 20\]/);
  assert.match(mk({}, ['s_i:"a"', 's=']), /s=\[0; "“a”"\]/); // una cadena: los huecos tambien valen 0 por defecto
  assert.match(mk({}, ['vec_i:7', 'vec=']), /vec=\[0; 7; 0; 20\]/); // ya existe: se asigna dentro
  const V = { w: { v: NaN, r: false, loc: true, unset: true } };
  assert.deepEqual(evalExpr('seq(for(i, [2, 4], w_i:i), w)', { vars: V, allowMat: true }).mat, [[0], [2], [0], [4]]); // en un programa, lo mismo
});

const page = (lines) => {
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {}, decimal: '.' };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$$' + lines.join('\n') + '$$' };
  return plainText(textValue(doc, doc.texts.t1));
};

t('«B_(…):valor» en el dibujo es SIEMPRE una posicion: lo de adentro debe ser numeros o variables numericas con valor; si no, avisa y pide «B_{…}». «B_1:valor» es un nombre', () => {
  assert.match(page(['x:[1;2;3]', 'x_(2):9', 'x=']), /x=\[1; 9; 3\]/); // antes: una variable aparte llamada «x_(2)» y x sin cambiar
  assert.match(page(['B_(2):5', 'B=']), /B=\[0; 5\]/);
  assert.match(page(['A_(2,3):7', 'A=']), /A=\[0, 0, 0; 0, 0, 7\]/);
  assert.match(page(['B_1:5', 'B_1=', 'B=']), /B_1=5\nB=\[5\]/); // B_1:5 = B_(1):5: define el elemento 1 del vector B
  assert.match(page(['x_1:4', 'x_2:7', 'x=', 'x_(1)=', 'x_(2)=']), /x=\[4; 7\]\nx_\(1\)=4\nx_\(2\)=7/); // x_1 y x_(1): el mismo elemento
  assert.match(page(['x:5', 'x_1:4', 'x_1=', 'x=']), /x_1=4\nx=5/); // x ya es un escalar: x_1 es una variable aparte, no lo pisa
  assert.match(page(['f_1(a):a+1', 'f_1(2)=']), /f_1\(2\)=3/); // una funcion con ese nombre sigue siendo una funcion
  assert.match(page(['masa_(total):3', 'masa_(total)=', 'masa=']), /masa_\(total\):=3 ⚠\nmasa_\(total\)=⚠\nmasa=⚠/); // total no es una variable: antes un nombre; ahora un aviso (con paréntesis es la posición)
  const errOf = (src) => { const d = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: { t: { pt: 'p', h: 1, font: '', text: src } }, decimal: '.' }; return textVarErrors(d).map((e) => e.msg).join('|'); };
  assert.match(errOf('$$masa_(total):3$$'), /escribe masa_\{total\}/); // el aviso dice qué escribir
  // x_1:4 = x_(1):4 también dentro de un programa %: el bloque entrega el vector v, no variables v_1 y v_2
  const blk = { pts: { p: { x: 0, y: 0 }, q: { x: 0, y: -50 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, decimal: '.',
    texts: { b: { pt: 'p', h: 1, font: '', open: true, text: '%\nv_1:5\nv_2:6\nw:2*v_1' }, o: { pt: 'q', h: 1, font: '', text: '$$v=\nw=\nv_1=\nv_(2)=$$' } } };
  assert.match(plainText(textValue(blk, blk.texts.o)), /v=\[5; 6\]\nw=10\nv_1=5\nv_\(2\)=6/);
  assert.match(plainText(textValue(blk, blk.texts.b)), /▾ % v, w/); // el bloque entrega v y w (antes: v_1, v_2 y w)
  // deriv respecto de un elemento de un vector: x_1 = x_(1)
  const X = { x: { vec: [2, 1], r: false } };
  assert.ok(Math.abs(evalExpr('deriv(x_1^2*x_2^3; x_1)', { vars: X }).value - 4) < 1e-6);
  assert.ok(Math.abs(evalExpr('deriv(deriv(x_1^2*x_2^3; x_2); x_(1))', { vars: X }).value - 12) < 1e-6);
  assert.throws(() => evalExpr('deriv(x_1^2; x_3)', { vars: X }), /fuera del vector/);
  assert.match(page(['total:2', 'masa_(total):3', 'masa=']), /masa=\[0; 3\]/); // total es una variable numerica: posicion
  assert.match(page(['t:"x"', 'v_(t):1', 'v=']), /v_\(t\):=1 ⚠/); // t no es un numero: aviso (ya no un nombre)
  assert.match(page(['m:3', 'p:[1;2;3]', 'p_(m+1):9', 'p=']), /p=\[1; 2; 3; 9\]/); // SylvesterFormula: p_(m+1):1
  assert.match(page(['p:[1;2;3]', 'p_(z+1):9', 'p=']), /p_\(z\+1\):=9 ⚠\np=\[1; 2; 3\]/); // z no existe: aviso, y p no cambia
  assert.match(page(['r:2', 'c:3', 'M_(r,c):5', 'M=']), /M=\[0, 0, 0; 0, 0, 5\]/);
  assert.match(page(['m:2.5', 'p_(m):1']), /p_\(m\):=1 ⚠/); // numerica pero no entera: el error del indice, no un nombre
  assert.match(page(['k:5', 'k_(2):1', 'k_(2)=', 'k=']), /k_\(2\)=1\nk=5/); // k es un escalar: k_(2) es otra variable, no cambia k
});

t('almacén de objetos: un vector o una matriz en una posición (SylvesterFormula, como las matrices anidadas de SMath)', () => {
  const s = page(['A:[-1,2,7;5,2,9;6,3,-4]', 'm:cols(A)', 'B_(1):A-trace(A)*eye(m)', 'q_(1):trace(A)']);
  assert.ok(!s.includes('⚠'));
  const doc = { pts: { p: { x: 0, y: 0 }, b: { x: 0, y: -20 }, o: { x: 0, y: -60 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {}, decimal: '.' };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$$A:[-1,2,7;5,2,9;6,3,-4]\nm:cols(A)\nB_(1):A-trace(A)*eye(m)\nq_(1):trace(A)$$' };
  doc.texts.t2 = { pt: 'b', h: 1, font: '', open: true, text: '%\nfor n in 2..m:\n  C_n:A*B_(n-1)\n  q_n:trace(C_n)/n\n  B_n:C_n-q_n*eye(m)\n  p_n:-q_(n-1)' };
  doc.texts.t3 = { pt: 'o', h: 1, font: '', text: '$$q=\np=\nB_(3)=\nC_(2)=\nsize(B)=\nB=\nB*2=$$' };
  const o = plainText(textValue(doc, doc.texts.t3));
  assert.match(o, /q=\[-3; 85; 204\]\np=\[0; 3; -85\]/);
  assert.match(o, /B_\(3\)=\[\[0, 0, 0; 0, 0, 0; 0, 0, 0\]\]/); // Cayley-Hamilton: la ultima B es nula; una celda sola se muestra como celda, [[…]]
  assert.match(o, /C_\(2\)=\[\[50, 29, 4; 74, 47, 44; 3, 15, 73\]\]/); // C nace dentro del for (C_n con n contador) y sale del bloque
  assert.match(o, /size\(B\)=\[3, 1\]/);
  assert.match(o, /B=\[\[2, 2, 7; 5, 5, 9; 6, 3, -1\]; \[-35, 29, 4; 74, -38, 44; 3, 15, -12\]; \[0, 0, 0; 0, 0, 0; 0, 0, 0\]\]/); // matrices anidadas
  assert.match(o, /B\*2=⚠/); // el almacén entero no se opera
});

t('almacén de objetos: un vector de cadenas o una matriz con texto también cabe en una posición', () => {
  const o = page(['A:[1, 2; 3, 4]', 'C:["a","b","c"]', 'D_(1,1):A', 'D_(2,1):1', 'D_(2,2):C', 'D=', 'D_(2,2)=', 'size(D)=', 'numel(D_(2,2))=', 'M:[1,"x";2,"y"]', 'Z_(1,1):1', 'Z_(1,2):M', 'Z=']);
  assert.ok(!o.includes('⚠'), o);
  assert.match(o, /D=\[\[1, 2; 3, 4\], 0; 1, \[“a”, “b”, “c”\]\]|D=\[\[1, 2; 3, 4\], 0; 1, \["“a”", "“b”", "“c”"\]\]/);
  assert.match(o, /size\(D\)=\[2, 2\]/);
  assert.match(o, /numel\(D_\(2,2\)\)=3/); // la celda guarda los tres textos, enteros
  assert.match(o, /Z=\[1, \[1, "“x”"; 2, "“y”"\]\]|Z=\[1, \[1, “x”; 2, “y”\]\]/);
  assert.match(page(['C:["a","b","c"]', 'size(C)=', 'rows(C)=', 'cols(C)=', 'len(C)=', 'numel(C)=']), /size\(C\)=\[1, 3\]\nrows\(C\)=1\ncols\(C\)=3\nlen\(C\)=3\nnumel\(C\)=3/); // un vector de cadenas es una fila de n
});

t('un elemento de lo que guarda una posición: (D_(1,1))_(2,2), (D_(2,2))_(2)', () => {
  const L = ['A:[1, 2; 3, 4]', 'B:[1; 2; 3; 4; 5]', 'C:["a","b","c"]', 'D_(1,1):A', 'D_(1,2):B', 'D_(2,1):1', 'D_(2,2):C'];
  const o = page([...L, '(D_(1,1))_(2,2)=', '(D_(1,2))_(3)=', '(D_(2,2))_(2)=', '2*(D_(1,1))_(2,1)+1=', '(D_(1,1))_(1,:)=', 'a:(D_(1,1))_(2,2)', 'a=']);
  assert.match(o, /\(D_\(1,1\)\)_\(2,2\)=4\n\(D_\(1,2\)\)_\(3\)=3\n\(D_\(2,2\)\)_\(2\)="“b”"\n2\*\(D_\(1,1\)\)_\(2,1\)\+1=7\n\(D_\(1,1\)\)_\(1,:\)=\[1, 2\]/);
  assert.match(o, /a=4/);
  assert.match(page([...L, '(D_(1,1))_(3,3)=']), /⚠/); // fuera de la matriz guardada
  assert.throws(() => evalExpr('D_(1,1)_(2,2)', { allowMat: true, vars: { D: { cells: [[{ obj: { m: [[1, 2], [3, 4]] } }]], loc: true } } }), /encierra la posición entre paréntesis: \(D_\(1,1\)\)_\(…\)/); // sin paréntesis no vale, y el error dice cómo
});

t('vectores de cadenas con orientación: ["a","b"] es fila, ["a";"b"] y los que crecen con S_i son columna', () => {
  const o = page(['C:["a","b","c"]', 'S:["a";"b"]', 'size(C)=', 'size(S)=', 'rows(S)=', 'cols(S)=', 'S=', 'S_(2,1)=', 'size(S_(1..2))=', 'size(S+"x")=']);
  assert.match(o, /size\(C\)=\[1, 3\]\nsize\(S\)=\[2, 1\]\nrows\(S\)=2\ncols\(S\)=1\nS="\[“a”; “b”\]"\nS_\(2,1\)="“b”"\nsize\(S_\(1\.\.2\)\)=\[2, 1\]\nsize\(S\+"“x”"\)=\[2, 1\]/);
  const doc = { pts: { q: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {}, decimal: '.' };
  doc.texts.t = { pt: 'q', h: 1, font: '', open: true, text: '%\nfor i in 1..3:\n  G_i:"v"' };
  doc.texts.u = { pt: 'q', h: 1, font: '', text: '$$size(G)=\nH_(2,2):G\nsize(H)=$$' };
  assert.match(plainText(textValue(doc, doc.texts.u)), /size\(G\)=\[3, 1\]/); // lo que crece en un for nace columna, como los numéricos
});

t('«var_{id}» es siempre un nombre propio, distinto de «var_id» y «var_(id)»; «var_(i)» y «var_i» son el elemento i', () => {
  assert.match(page(['masa_{total}:3', 'masa_{total}=', '2*masa_{total}=']), /masa_\{total\}=3\n2\*masa_\{total\}=6/);
  assert.match(page(['σ_{max}:7', 'σ_{max}+1=']), /σ_\{max\}\+1=8/);
  assert.match(page(['x_{1}:4', 'x_{1}=', 'x_1=']), /x_\{1\}=4\nx_1=⚠/); // x_{1} no es x_1, aunque se dibujen igual
  assert.match(page(['x:[10;20;30]', 'x_{2}:7', 'x_{2}=', 'x_2=', 'x_(2)=']), /x_\{2\}=7\nx_2=20\nx_\(2\)=20/); // x_2 y x_(2) son el elemento; x_{2}, un nombre aparte
  assert.match(page(['i:3', 'x:[10;20;30]', 'x_i=', 'x_(i)=', 'x_{i}:5', 'x_{i}=']), /x_i=30\nx_\(i\)=30\nx_\{i\}:=5\nx_\{i\}=5/); // x_i = x_(i) = x_3; x_{i} es otro nombre, valga lo que valga i
  // con llaves nunca es una posición, aunque haya un vector con ese nombre y una variable llamada igual que el subíndice
  assert.match(page(['total:2', 'masa:[10;20;30]', 'masa_{total}:5', 'masa_{total}=', 'masa_(total)=']), /masa_\{total\}=5\nmasa_\(total\)=20/);
  assert.equal(evalExpr('masa_{total}+1', { vars: { 'masa_{total}': { v: 3, r: false } } }).value, 4);
  assert.throws(() => evalExpr('e^{2}'), /No reconozco «e\^\{2\}».*escribe e\^\(2\)/s); // «^{2}» es el superindice de texto de un nombre (como «_{2}»), no una potencia: ver supnames.test.mjs
  assert.throws(() => evalExpr('3+{2}'), /Carácter no válido «\{»/); // las demas llaves siguen reservadas
  // el dibujo es el de siempre: nombre en cursiva y subíndice recto
  const measure = (s) => s.length * 0.5;
  const lay = (src) => { const d = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: { t: { pt: 'p', h: 1, font: '', text: src } }, decimal: '.' }; return layoutText(textValue(d, d.texts.t), measure, '').prims.filter((q) => q.k === 't').map((q) => q.s + '@' + q.sz).join(' '); };
  assert.equal(lay('$$masa_{total}:3$$'), 'masa@1 total@0.7 :=@1 3@1'); // nombre en cursiva y subíndice recto, como lo era masa_(total)
});

t('comparar un vector o una matriz: elemento a elemento, 0 o 1 (find(v > 100) da las posiciones)', () => {
  const R = (src, vars = {}) => evalExpr(src, { vars, allowMat: true }).mat;
  const v = { v: { vec: [4, 120, 7, 300] } };
  assert.deepEqual(R('[1, 5, 9] > 4'), [[0, 1, 1]]);
  assert.deepEqual(R('[1,2]<[3,4]'), [[1, 1]]);
  assert.deepEqual(R('v >= 120', v), [[0, 1, 0, 1]]);
  assert.deepEqual(R('[1,2;3,4] >= [1,0;5,4]'), [[1, 1], [0, 1]]); // dos del mismo tamano
  assert.deepEqual(R('find(v > 100)', v), [[2, 4]]);
  assert.deepEqual(R('v_(find(v > 100))', v), [[120, 300]]); // los valores, no las posiciones
  assert.equal(evalExpr('find(v > 1000)', { vars: v, allowMat: true }).value, 0); // ninguno: 0
  assert.throws(() => R('[1+2j, 3] > 1'), /números complejos/);
  assert.throws(() => evalExpr('while([1,2]>0; 1)'), /condición de while es un número/); // la de while sigue siendo un numero
});

t('if() con una condicion vector o matriz: elemento a elemento; cada rama es un numero o del mismo tamano, y solo se calcula si algun elemento la elige', () => {
  assert.deepEqual(mat('if([1,5,3]>2; 10; 20)'), [[20, 10, 10]]);
  assert.deepEqual(mat('if([1;5;3]>2; [7;8;9]; 0)'), [[0], [8], [9]]); // columna, una rama vector
  assert.deepEqual(mat('if([1,2;3,4]>2; 1; 0)'), [[0, 0], [1, 1]]);
  assert.deepEqual(mat('if([1,5]>9; 1/0; 2)'), [[2, 2]]); // ningun elemento elige la primera rama: no se calcula
  assert.deepEqual(mat('if([1,5]>0; 4; 1/0)'), [[4, 4]]);
  fails('if([1,5]>2; 1/0; 2)', /cero/);
  const u = M("if([1,5]>2; 3'm; 200'mm)"); assert.deepEqual(u.mat, [[0.2, 3]]); assert.deepEqual(u.dim, [1, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(M("if([1,5]>2; 3'm; 0)").dim, [1, 0, 0, 0, 0, 0, 0]); // el 0 sin unidad vale con cualquiera
  fails("if([1,5]>2; 3'm; 2'kg)", /mismas unidades/);
  fails('if([1,5]>2; [1,2,3]; 0)', /tamaño de la condición \(1×2\), no de 1×3/);
  fails('if([1,5]>2; "a"; 0)', /cadena/);
  assert.equal(num('if(3>2; 1; 0)'), 1); // con un numero, igual que antes
  const doc = { pts: { p: { x: 0, y: 0 } }, lines: {}, circles: {}, arcs: {}, cons: {}, ellipses: {}, splines: {}, hatches: {}, traces: {}, texts: {} };
  doc.texts.t1 = { pt: 'p', h: 1, font: '', text: '$h_{1}:3000$\n$s(h):if(h>h_{1}; 0.3; 20)$\n$s([5000; 1000; 3000])=$ | $s(4000)=$' }; // una funcion propia con if recibe una columna
  assert.equal(plainText(textValue(doc, doc.texts.t1)).split('\n').pop(), '$s([5000; 1000; 3000])=[0.3; 20; 20]$ | $s(4000)=0.3$');
});

t('un solo indice en una matriz cuenta por columnas, como find: A_(18), A_(find(A > 3)), end', () => {
  const A = { mat: [[1, 2, 3], [4, 5, 6]] };
  const e = (x) => evalExpr(x, { vars: { A, B: { mat: [[1, 2], [3, 4]], mi: [[0, 0], [5, 0]] } }, allowMat: true, allowCplx: true });
  assert.equal(e('A_(3)').value, 2); assert.equal(e('A_(2)').value, 4); assert.equal(e('A_(end)').value, 6); assert.equal(e('A_(end-1)').value, 3);
  assert.deepEqual(e('A_(2..4)').mat, [[4, 2, 5]]); assert.deepEqual(e('A_(find(A > 2))').mat, [[4, 5, 3, 6]]);
  assert.equal(e('A_(find(A == 5))').value, 5); assert.equal(e('sum(A_(find(A > 2)))').value, 18);
  assert.equal(e('A_(2)').value, e('A_(2,1)').value); // el mismo elemento
  assert.equal(e('B_(2)').im, 5);
  assert.throws(() => e('A_(7)'), /fuera de rango.*2×3.*elemento 7/); assert.throws(() => e('A_(0)'), /fuera de rango/); assert.throws(() => e('A_(:)'), /«:» solo/);
  assert.equal(e('[1,2;3,4]_(3)').value, 2); // tambien sobre un valor calculado
  const C = evalExpr('([1,"a";3,"b"])_(find([1,"a";3,"b"]=="b"))', { vars: {}, allowMat: true, allowCplx: true });
  assert.equal(C.str, 'b'); // y sobre una matriz con texto: M_(find(M == "[Vie]")) devuelve ese mismo texto
});

console.log(`\n${passed} pruebas de vectores y matrices pasaron`);
