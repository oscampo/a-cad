// Scripts «%f(x):» con el programa por sangria (ver script.js) y la edicion como codigo (ver codeedit.js).
import assert from 'node:assert/strict';
import { parseScript } from '../src/script.js';
import { codeKey } from '../src/codeedit.js';
import { evalExpr } from '../src/expr.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText, textValue } from '../src/text.js';
import { plainText } from '../src/tvars.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const call = (src, args) => {
  const r = parseScript(src);
  assert.equal(r.err, undefined, r.err);
  return evalExpr(`${r.name}(${args})`, { vars: { [r.name]: { fn: { params: r.params, body: r.body, lib: r.lib } } } }).value;
};
const clean = (s) => s.replace(/[\uE000-\uF8FF]/g, '');

t('traduccion: for, while, if/elif/else, varios pasos por vuelta, funciones locales, comentarios y la forma de una linea', () => {
  assert.equal(parseScript('%suma2(n):\n  s:0\n  for i in 1..n:\n    s:s+i^2\n  s').body, 'seq(s:0; for(i; 1..n; s:s+i^2); s)');
  assert.equal(call('%suma2(n):\n  s:0\n  for i in 1..n:\n    s:s+i^2\n  s', 10), 385);
  const signo = '%signo(x):\n  if x>0:\n    1\n  elif x<0:\n    -1\n  else:\n    0';
  assert.deepEqual([call(signo, -3), call(signo, 0), call(signo, 5)], [-1, 0, 1]);
  assert.ok(Math.abs(call('%raiz(a):\n  # Newton\n  x:a\n  while abs(x^2-a)>1e-12:\n    x:x-(x^2-a)/(2x)  # un paso\n  x', 2) - Math.SQRT2) < 1e-9);
  assert.equal(call('%fib(n):\n  a:0\n  b:1\n  for i in 1..n:\n    c:a+b\n    a:b\n    b:c\n  a', 10), 55);
  assert.equal(call('%h(n):\n  g(k): k^2+1\n  t:0\n  for i in 1..n:\n    t:t+g(i)\n  t', 3), 17); // funcion local
  assert.equal(call('%f(x): x^2+1', 3), 10);
  assert.equal(call('%f(x):\n\tx*2', 4), 8); // un tabulador cuenta como sangria
  assert.equal(call('%g(x):\n  v:x-1\n  if(v == 0, 7, v)', 1), 7);
  assert.equal(call('%C_(surf)(x):\n  k:2\n  k*x', 4), 8); // nombre con subindice de varias letras
  assert.equal(call('%foo_{SubName}(a, b):\n  s_{loc}:a*b\n  s_{loc}+1', '2, 3'), 7); // nombre con subindice entre llaves (en la firma y en una local)
  assert.equal(parseScript('%foo_{Sub Name}( a ):\n  a').sig, 'foo_{Sub Name}(a)');
  assert.equal(parseScript('%k_{max}:\n  7').name, 'k_{max}'); // una variable
  assert.equal(call('%h(n):\n  g_{a}(k): k^2\n  g_{a}(n)+1', 3), 10); // funcion local con llaves
  assert.equal(parseScript('%k_(a):\n  5').params, null); // la funcion if(…) con el parentesis pegado es una expresion, no un bloque
});

t('errores de sintaxis con su numero de linea', () => {
  const e = (s) => parseScript(s).err;
  assert.match(e('%f(x):\n  s:0\n    s+1'), /^línea 3: sangría de más/);
  assert.match(e('%f(x):\ns:0'), /^línea 2: esta línea queda fuera del programa/);
  assert.match(e('%f(x):\n  for i 1..3:\n    i'), /^línea 2: «for» lleva la forma «for i in 1\.\.n:»/);
  assert.match(e('%f(x):\n  if x>0:\n  1'), /^línea 2: falta el cuerpo de if/);
  assert.match(e('%f(x):\n  else:\n    1'), /^línea 2: «elif» y «else» van después de un «if»/);
  assert.match(e('%f(x):\n  s:'), /^línea 2: a «s» le falta el valor/);
  assert.match(e('%f(x):\n  for i in 1..3:\n    g(k): k\n  1'), /^línea 3: las funciones locales van en el nivel principal/);
  assert.match(e('%f(x):'), /^línea 2: falta el programa/);
  assert.match(e('%f(x)'), /^línea 1: un script empieza con su firma/);
  assert.match(e('%f(x):\n  max(k): k\n  max(x)'), /^línea 2: «max» es una función o constante/); // los nombres de la app estan reservados
});

t('en el dibujo: es una definicion en el orden de lectura; colapsado muestra la firma, expandido el codigo; el error se ve', () => {
  const d = newDoc();
  const D = '$$';
  const sc = d.texts[addText(d, addPoint(d, 0, 100), '%suma2(n):\n  s:0\n  for i in 1..n:\n    s:s+i^2\n  s', {})];
  const out = d.texts[addText(d, addPoint(d, 0, 50), D + 'suma2(10)=' + D, {})];
  const vs = d.texts[addText(d, addPoint(d, 0, 40), '%total:\n  g(k): k^2\n  t:0\n  for i in 1..3:\n    t:t+g(i)\n  t', {})];
  const out2 = d.texts[addText(d, addPoint(d, 0, 0), D + 'total*2=' + D, {})];
  const above = d.texts[addText(d, addPoint(d, 0, 200), D + 'suma2(2)=' + D, {})]; // antes del script: todavia no existe
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(clean(shownText(d, out).text), '$$suma2(10)=385$$');
  assert.equal(clean(shownText(d, out2).text), '$$total*2=28$$'); // una variable calculada con un script, con funcion local
  assert.equal(clean(shownText(d, above).text), '$$suma2(2)=⚠$$');
  assert.equal(shownText(d, sc).text, '```\n▸ suma2(n)\n```');
  assert.equal(shownText(d, vs).text, '```\n▸ total\n```');
  sc.open = true;
  assert.equal(plainText(shownText(d, sc).text), '```\n▾ suma2(n):\n  s:=0\n  for i in 1..n:\n    s:=s+i^2\n  s\n```'); // las expresiones van como formula (marcas MC0/MC1)
  assert.ok(shownText(d, sc).text.includes('\uE010s:=s+i^2\uE011'));
  const br = d.texts[addText(d, addPoint(d, 0, -10), '%foo_{SubName}(a, b):\n  a*b+1', {})];
  const blk = d.texts[addText(d, addPoint(d, 0, -12), '%\n  masa_{tot}:5\n  f_{q}(x): x*masa_{tot}', {})];
  const out3 = d.texts[addText(d, addPoint(d, 0, -14), D + 'foo_{SubName}(2,3)+f_{q}(2)+masa_{tot}=' + D, {})];
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(shownText(d, br).text, '```\n▸ foo_{SubName}(a, b)\n```');
  assert.equal(shownText(d, blk).text, '```\n▸ masa_{tot}, f_{q}\n```');
  assert.equal(clean(shownText(d, out3).text), '$$foo_{SubName}(2,3)+f_{q}(2)+masa_{tot}=22$$');
  const bad = d.texts[addText(d, addPoint(d, 0, -20), '%mal(x):\n  for i 1..3:\n    i', {})];
  assert.equal(shownText(d, bad).text, '```\n▸ mal(x)  ⚠\n```');
  assert.ok(textVarErrors(d).some((x) => /script «mal»: línea 2/.test(x.msg)));
  bad.open = true;
  assert.match(shownText(d, bad).text, /\n⚠ línea 2: «for» lleva la forma/);
  // las funciones locales no se ven afuera
  const g = d.texts[addText(d, addPoint(d, 0, -60), D + 'g(2)=' + D, {})];
  assert.equal(clean(shownText(d, g).text), '$$g(2)=⚠$$');
});

t('funcion como argumento y alcance del script: las locales ven los parametros y variables del script, y el nombre suelto de una funcion se pasa a otra', () => {
  const D = '$$', d = newDoc();
  const txt = (y, s) => d.texts[addText(d, addPoint(d, 0, y), s, {})];
  txt(100, D + 'H(s):10/((s+2)*(s+10))' + D);
  txt(90, D + 'a:100' + D); // una variable del dibujo con el nombre del parametro: dentro del script manda el parametro
  txt(80, '%f(a):\n  g(w): w+a\n  n:10\n  h(w): g(w)*n\n  n:20\n  h(1)');
  txt(70, '%resp(G):\n  mf(w): abs(G(w*j))\n  pf(w): angle(G(w*j))\n  [mf(1); pf(1)]');
  txt(60, '%dos(f,x):\n  f(x)+f(x+1)');
  const sg = parseScript('%bode(G(s), n):\n  G(n)'); // la firma puede declarar la funcion con su variable: el parametro es G
  assert.equal(sg.err, undefined); assert.deepEqual(sg.params, ['G', 'n']); assert.equal(sg.sig, 'bode(G(s), n)');
  txt(55, '%bd(G(s)):\n  G(2)');
  const o = (y, s) => clean(shownText(d, txt(y, D + s + D)).text);
  assert.deepEqual(textVarErrors(d), []);
  assert.equal(o(50, 'f(5)='), '$$f(5)=120$$'); // g ve a=5 (no la a del dibujo), h ve el n de cuando se llama (20), g ve a desde h
  assert.equal(o(40, 'resp(H)='), '$$resp(H)=[0.445; -32.276]$$');
  assert.equal(o(30, 'dos(H; 1)='), '$$dos(H; 1)=0.511$$'); // H(1)+H(2)
  assert.equal(o(20, 'dos(H; 1)-H(1)-H(2)='), '$$dos(H; 1)-H(1)-H(2)=≈0$$');
  assert.equal(o(12, 'bd(H(s))='), '$$bd(H(s))=0.208$$'); // con «G(s)» en la firma, el argumento es una expresion de s: bd(H(s))
  assert.equal(o(11, 'bd(s^2+1)='), '$$bd(s^2+1)=5$$'); // cualquier expresion de s (s no es una variable del dibujo)
  assert.equal(o(9, 'bd(H)='), '$$bd(H)=⚠$$'); // el nombre suelto de la funcion no vale aqui: «H es una función: … escríbela con su variable»
  txt(8, D + 's:100' + D); // una s del dibujo no se mete: dentro del script manda la de la firma
  assert.equal(o(7, 'bd(s+1)='), '$$bd(s+1)=3$$');
  txt(6, '%via(G(s), k):\n  bd(G(s))*k'); // la expresion llega a otro script con su firma
  assert.equal(o(5, 'via(s^2; 10)='), '$$via(s^2; 10)=40$$');
  assert.equal(o(10, 'mf(1)='), '$$mf(1)=⚠$$'); // las locales siguen sin verse afuera
  assert.equal(o(0, 'H='), '$$H=⚠$$'); // el nombre suelto de una funcion solo se pasa como argumento de una funcion propia
});

t('edicion como codigo: Enter conserva la sangria (y suma tras «:»), Tab sangra, Shift+Tab quita sangria', () => {
  const v = '%f(x):';
  let r = codeKey('Enter', false, v, v.length, v.length);
  assert.equal(r.v, '%f(x):\n  '); assert.equal(r.s, r.v.length);
  r = codeKey('Enter', false, '  s:0', 5, 5); assert.equal(r.v, '  s:0\n  ');
  r = codeKey('Enter', false, '  for i in 1..n:', 16, 16); assert.equal(r.v, '  for i in 1..n:\n    ');
  r = codeKey('Tab', false, 'ab', 1, 1); assert.equal(r.v, 'a  b'); assert.equal(r.s, 3);
  r = codeKey('Tab', false, 'a\nb\nc', 0, 3); assert.equal(r.v, '  a\n  b\nc'); // varias lineas
  r = codeKey('Tab', true, '    a\n  b', 0, 9); assert.equal(r.v, '  a\nb');
  assert.equal(codeKey('a', false, 'x', 1, 1), null);
});

t('un bloque «%» que solo define funciones (con el cuerpo debajo): las funciones son lo que crea, y sus variables locales no pasan al dibujo', () => {
  const r = parseScript('%\nf(x):\n  y:x+1\n  y*2\ng(x):f(x)+1\nh(n):\n  for k in 1..n:\n    y:k\n  y');
  assert.equal(r.err, undefined, r.err);
  assert.deepEqual(r.names, ['f', 'g', 'h']); // ni y ni k: son locales de f y h
  const d = newDoc(); addText(d, addPoint(d, 0, 0), '%\nf(x):\n  y:x+1\n  y*2\ng(x):f(x)+1', { h: 5 });
  const E = (x) => evalExpr(x, { vars: { f: { fn: parseScript('%\nf(x):\n  y:x+1\n  y*2\ng(x):f(x)+1').lib.f.fn }, g: { fn: parseScript('%\nf(x):\n  y:x+1\n  y*2\ng(x):f(x)+1').lib.g.fn } } }).value;
  assert.equal(E('f(3)'), 8); assert.equal(E('g(3)'), 9);
  assert.match(parseScript('%\n  # nada').err, /falta el programa/);
});

t('bloque colapsado: «% # Descripcion» muestra la descripcion; «%» solo (con # debajo) lista sus nombres; la firma queda como estaba', () => {
  const show = (txt, open) => { const d = newDoc(); const id = addText(d, addPoint(d, 0, 0), txt, { h: 5 }); if (open) d.texts[id].open = true; return clean(textValue(d, d.texts[id])); };
  assert.equal(parseScript('% # Calendario juliano\nf(x):\n  x+1').desc, 'Calendario juliano');
  assert.equal(parseScript('%\n# Nota\nf(x):\n  x+1').desc, undefined);
  assert.equal(parseScript('%  #  \nf(x):\n  x+1').desc, undefined); // sin texto: no es una descripcion
  assert.equal(show('% # Calendario juliano\nf(x):\n  x+1\ng:2'), '```\n▸ Calendario juliano\n```');
  assert.equal(show('%\n# Nota\nf(x):\n  x+1\ng:2'), '```\n▸ g, f\n```');
  assert.equal(show('%suma(n):\n  n+1'), '```\n▸ suma(n)\n```');
  assert.match(show('% # Calendario juliano\nf(x):\n  x+1', true), /^```\n▾ % Calendario juliano\nf\(x\):/); // abierto: el codigo entero
});

console.log(`\n${passed} pruebas de scripts pasaron`);

// Parentesis que sobran, faltan o no cierran: error con su linea (antes el programa fallaba al llamarlo, solo con ⚠)
assert.match(parseScript('%f(x):\n  y:x+1)\n  y').err, /^línea 2: sobra «\)»/);
assert.match(parseScript('%f(x):\n  y:(x+1\n  y').err, /^línea 2: falta cerrar «\(»/);
assert.match(parseScript('%f(x):\n  y:[1 2)\n  y').err, /^línea 2: «\)» no cierra el «\[» de la línea 2/);
assert.match(parseScript('% class D:\n  D.a(self):\n    "hi")').err, /^línea 3: sobra «\)»/);
assert.ok(!parseScript('%f(x):\n  s:"a)(b"  # )\n  [s; x]').err, 'cadenas y comentarios no cuentan');
console.log('script: parentesis ok');
