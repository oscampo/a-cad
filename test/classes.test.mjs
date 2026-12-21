// Clases de valor (%class): instancias inmutables con atributos, métodos %Clase.metodo(self; …), typeof y objetos dentro de objetos.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars, textProblems } from '../src/params.js';
import { setDecimal } from '../src/locale.js';
import { addGraph, computeGraph } from '../src/graphs.js';
import { scriptStmt, shownSig } from '../src/tvars.js';
import { checkLibrary, libPayload, libDefs, defaultExports } from '../src/library.js';
setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const run = (...ls) => { const d = newDoc(); d.decimal = '.'; ls.forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l.startsWith('%') ? l : '$$' + l + '$$', {})); return textVars(d); };
const v = (s, n) => s.vals[n]?.v, NOERR = (s) => assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
const C = '%class Pelota(p; v):\n  Pelota.update(self; dt):\n    Pelota(self.p+self.v*dt; self.v)';

t('una clase crea instancias con atributos y typeof da su nombre', () => {
  const s = run(C, 'o0:Pelota(2; 3)', 'a:o0.p+o0.v', 't:typeof(o0)', 'k:isa(o0; "Pelota")'); NOERR(s);
  assert.equal(v(s, 'a'), 5); assert.equal(s.vals.t.str, 'Pelota'); assert.equal(v(s, 'k'), 1);
});
t('un método devuelve una instancia nueva: la original no cambia', () => {
  const s = run(C, 'o0:Pelota(2; 3)', 'o1:Pelota.update(o0; 0.5)', 'a:o1.p', 'b:o0.p'); NOERR(s);
  assert.equal(v(s, 'a'), 3.5); assert.equal(v(s, 'b'), 2);
});
t('encadenar pasos: o0 → o1 → o2', () => {
  const s = run(C, 'o0:Pelota(0; 1)', 'o1:Pelota.update(o0; 1)', 'o2:Pelota.update(o1; 1)', 'x:o2.p'); NOERR(s);
  assert.equal(v(s, 'x'), 2);
});
t('dentro de una función: variables locales con atributos y un for', () => {
  const s = run(C, '%sim(n):\n  o:Pelota(0; 2)\n  for i in 1..n:\n    o:Pelota.update(o; 0.5)\n  o.p', 'r:sim(4)'); NOERR(s);
  assert.equal(v(s, 'r'), 4);
});
t('un método puede devolver un número', () => {
  const s = run('%class Pelota(p; v):\n  Pelota.energia(self; m):\n    m*self.v^2/2', 'o:Pelota(1; 4)', 'en:Pelota.energia(o; 2)'); NOERR(s);
  assert.equal(v(s, 'en'), 16);
});
t('atributos matriciales y una instancia dentro de otra', () => {
  const s = run('%class Q(m; k):', '%class W(q):', 'q:Q([1;2;3]; 5)', 'w:W(q)', 'a:w.q.k', 'b:sum(q.m)', 'c:sum(w.q.m)'); NOERR(s);
  assert.equal(v(s, 'a'), 5); assert.equal(v(s, 'b'), 6); assert.equal(v(s, 'c'), 6);
});
t('errores claros: atributo inexistente, número de atributos y cuerpo en %class', () => {
  let s = run(C, 'o:Pelota(1; 2)', 'z:o.zz'); assert.match(s.errs.get('z'), /es Pelota y no tiene «zz» \(atributos: p, v\)/);
  s = run(C, 'o:Pelota(1)'); assert.match(s.errs.get('o'), /Pelota/);
  s = run('%class Pelota(p):\n  p*2'); assert.ok([...s.errs.values()].some((m) => /solo van sus métodos/.test(m)));
});
t('reasignar la variable a otra clase borra los atributos de la anterior', () => {
  const s = run(C, '%class Caja(w):', '%f(z):\n  o:Pelota(1; 2)\n  o:Caja(7)\n  o.w', 'r:f(0)'); NOERR(s);
  assert.equal(v(s, 'r'), 7);
});
t('«% class» (con espacio después de %) y espacios extra también declaran la clase', () => {
  for (const h of ['% class Pelota(p; v):', '%   class   Pelota (p; v) :']) {
    const r = run(h + '\n  Pelota.update(self; dt):\n    Pelota(self.p+self.v*dt; self.v)', 'o0:Pelota(2; 3)', 'o1:Pelota.update(o0; 0.5)', 'a:o1.p'); NOERR(r);
    assert.equal(v(r, 'a'), 3.5);
  }
});
t('la firma colapsada separa los argumentos según el separador decimal: «,» con punto, «;» con coma', () => {
  const src = '% class Pelota(p, v):\n  Pelota.update(self, dt):\n    Pelota(self.p+self.v*dt, self.v)';
  try {
    setDecimal('.'); assert.equal(shownSig(scriptStmt(src)), 'class Pelota(p, v)'); assert.equal(shownSig(scriptStmt('%f(a, b):\n  a+b')), 'f(a, b)');
    setDecimal(','); assert.equal(shownSig(scriptStmt(src)), 'class Pelota(p; v)'); assert.equal(shownSig(scriptStmt('%f(a; b):\n  a+b')), 'f(a; b)'); assert.equal(shownSig(scriptStmt('%\n  a:1\n  b:2')), 'a, b'); // la lista de variables de un bloque no es una firma
  } finally { setDecimal('.'); }
});
t('un atributo del resultado de una llamada: Pelota.update(o0; x).p, también encadenado', () => {
  const r = run(C, '%class W(q):', 'o0:Pelota(2; 3)', 'a:Pelota.update(o0; 0.5).p+1', 'w:W(o0)', 'b:W(o0).q.v', 'c:Pelota.update(o0; 1).zz'); 
  assert.equal(v(r, 'a'), 4.5); assert.equal(v(r, 'b'), 3);
  assert.match(r.errs.get('c'), /«Pelota» no tiene «zz» \(atributos: p, v\)/);
  assert.equal(r.errs.size, 1);
  const q = run('a:(1+2).p'); assert.match(q.errs.get('a'), /no es una instancia de una clase/);
});
t('gráficas: «Pelota.update(o0; x).p vs x» traza el atributo; la instancia sola da un error que nombra los atributos', () => {
  const d = newDoc(); d.decimal = '.'; [C, 'o0:Pelota(2; 3)'].forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l.startsWith('%') ? l : '$$' + l + '$$', {}));
  const g = (ser) => { const id = addGraph(d, 0, 0, 40, 20, [ser]); d.graphs[id].axes = { x1: { min: 0, max: 4 } }; return computeGraph(d, d.graphs[id], () => ({})); };
  let r = g('Pelota.update(o0; x).p vs x'); assert.equal(r.error, null, String(r.error));
  const pts = r.series[0].pts; assert.ok(pts.length > 10); assert.ok(Math.abs(pts[0][1] - 2) < 1e-9); assert.ok(Math.abs(pts[pts.length - 1][1] - (2 + 3 * 4)) < 1e-9);
  r = g('Pelota.update(o0; x) vs x'); assert.match(String(r.error), /instancia de Pelota.*atributos \(p, v\)/);
});
t('igualdad estructural: la misma clase y cada atributo igual (no el texto redondeado de pantalla)', () => {
  const r = run('%class A(m; k):', '%class B(m; k):', 'a:A([1;2;3]; 5)', 'b:A([1;2;3.0000001]; 5)', 'c:A([1;2;3]; 5)', 'd:B([1;2;3]; 5)', 'e1:a==b', 'e2:a==c', 'e3:a!=b', 'e4:a==d', 'e5:A(1;1)==A(1;1)'); NOERR(r);
  assert.deepEqual(['e1', 'e2', 'e3', 'e4', 'e5'].map((n) => v(r, n)), [0, 1, 1, 0, 1]);
});
t('withattr: una copia con atributos cambiados; el atributo debe existir', () => {
  const r = run('%class R(b; h):', 'r:R(2; 3)', 'r2:withattr(r; "b"; 10)', 'a:r.b', 'b:r2.b', 'c:r2.h', 't:typeof(r2)', 'x:withattr(r; "zz"; 1)');
  assert.deepEqual([v(r, 'a'), v(r, 'b'), v(r, 'c'), r.vals.t.str], [2, 10, 3, 'R']);
  assert.match(r.errs.get('x'), /«R» no tiene «zz» \(atributos: b, h\)/);
});
t('atributos con valor por defecto y errores de cantidad', () => {
  let r = run('%class P(p; v=0; g=9.81):', 'a:P(1)', 'b:P(1; 2)', 'c:P(1; 2; 3)', 'x:a.v', 'y:a.g', 'z:c.g', 'w:b.v'); NOERR(r);
  assert.deepEqual(['x', 'y', 'z', 'w'].map((n) => v(r, n)), [0, 9.81, 3, 2]);
  r = run('%class P(p; v=0):', 'a:P()', 'b:P(1; 2; 3)'); assert.match(r.errs.get('a'), /P necesita al menos 1 atributo\(s\) \(recibió 0\)/); assert.match(r.errs.get('b'), /recibe como máximo 2/);
  r = run('%class P(v=0; p):'); assert.ok([...r.errs.values()].some((m) => /van después de los obligatorios/.test(m)));
});
t('atributos derivados: se calculan al crear y withattr los recalcula', () => {
  const r = run('%class Rect(b; h=1):\n  Rect.area:\n    self.b*self.h\n  Rect.per: 2*(self.b+self.h)', 'r:Rect(2; 3)', 'a:r.area', 'p:r.per', 'r2:withattr(r; "b"; 10)', 'a2:r2.area', 'a0:r.area', 'r3:Rect(4)', 'a3:r3.area'); NOERR(r);
  assert.deepEqual(['a', 'p', 'a2', 'a0', 'a3'].map((n) => v(r, n)), [6, 10, 30, 6, 4]);
});
t('o.metodo(args): llamada con punto, encadenada, dentro de un for y con nombres largos', () => {
  const C2 = '%class Pelota(p; v):\n  Pelota.update(self; dt):\n    Pelota(self.p+self.v*dt; self.v)\n  Pelota.avanza(self; n; dt):\n    o:self\n    for i in 1..n:\n      o:o.update(dt)\n    o';
  let r = run(C2, 'o0:Pelota(2; 3)', 'o1:o0.update(0.5)', 'a:o1.p', 'b:o0.update(0.5).update(0.5).p', 'c:Pelota.update(o0; 1).update(1).p', 'd:o0.avanza(4; 0.5).p', 'q:o0.nada(1)', 'n:(1+2).update(1)'); 
  assert.deepEqual(['a', 'b', 'c', 'd'].map((n) => v(r, n)), [3.5, 5, 8, 8]);
  assert.match(r.errs.get('q'), /«Pelota» no tiene el método «nada»/); assert.match(r.errs.get('n'), /no es una instancia/);
  r = run(C2, 'miObjetoLargo:Pelota(1; 2)', 'a:miObjetoLargo.update(1).p', 'b:miObjetoLargo.p'); NOERR(r);
  assert.deepEqual([v(r, 'a'), v(r, 'b')], [3, 1]);
});
const AN = '%class Animal(name; sound):\n  Animal.speak(self):\n    strcat(self.name; " says "; self.sound)\n  Animal.legs:\n    4';
const DG = '%class Dog(name; sound) extends Animal:\n  Dog.speak(self):\n    strcat(Animal.speak(self); "!")\n  Dog.fetch(self):\n    strcat(self.name; " fetches")';
const PP = '%class Pup(name; sound) extends Dog:\n  Pup.speak(self):\n    strcat(Dog.speak(self); "?")';
t('herencia: despacho por la clase real, métodos y derivados heredados, isa y withattr', () => {
  const r = run(AN, DG, PP, 'a:Animal("cat"; "meow")', 'd:Dog("rex"; "woof")', 'p:Pup("p"; "yip")', 's1:a.speak()', 's2:d.speak()', 's3:p.speak()', 'f:p.fetch()', 'l:p.legs', 't:typeof(p)',
    'i1:isa(p; "Animal")', 'i2:isa(p; "Dog")', 'i3:isa(d; "Pup")', 'i4:isa(a; "Dog")', 'w:withattr(p; "name"; "q")', 'ws:w.speak()', 'wl:w.legs', 'wt:typeof(w)'); NOERR(r);
  const S = (n) => r.vals[n].str;
  assert.deepEqual(['s1', 's2', 's3', 'f', 't', 'ws', 'wt'].map(S), ['cat says meow', 'rex says woof!', 'p says yip!?', 'p fetches', 'Pup', 'q says yip!?', 'Pup']);
  assert.deepEqual(['l', 'i1', 'i2', 'i3', 'i4', 'wl'].map((n) => v(r, n)), [4, 1, 1, 0, 0, 4]);
});
t('herencia: un método que no existe en ninguna clase de la cadena da error', () => {
  const r = run(AN, DG, 'd:Dog("rex"; "woof")', 'x:d.vuela()'); assert.match(r.errs.get('x'), /«Dog» no tiene el método «vuela»/);
});
const FR = '%class Fraction(num; den):\n  Fraction.add(self; o):\n    Fraction(self.num*o.den+o.num*self.den; self.den*o.den)\n  Fraction.radd(k; self):\n    Fraction(k*self.den+self.num; self.den)\n  Fraction.mul(self; o):\n    Fraction(self.num*o.num; self.den*o.den)\n  Fraction.neg(self):\n    Fraction(-self.num; self.den)\n  Fraction.sub(self; o):\n    self+(-o)\n  Fraction.pow(self; k):\n    Fraction(self.num^k; self.den^k)\n  Fraction.str(self):\n    strcat(num2str(self.num); "/"; num2str(self.den))';
t('operadores (+ - * ^ y el signo menos, también con un número a la izquierda) y texto propio str', () => {
  const r = run(FR, 'f1:Fraction(1; 2)', 'f2:Fraction(1; 3)', 's:f1+f2', 'm:f1*f2', 'd:f1-f2', 'n:-f1', 'q:2+f1', 'x:f1^2', 'y:f1+f2+f1'); NOERR(r);
  assert.deepEqual(['s', 'm', 'd', 'n', 'q', 'x', 'y'].map((n) => r.vals[n].str), ['5/6', '1/6', '1/6', '-1/2', '5/2', '1/4', '16/12']);
});
t('operador no definido: error que nombra la clase y el método', () => {
  const r = run('%class P(a):', 'p:P(1)', 'q:p+p', 'z:-p', 'w:p*2');
  assert.match(r.errs.get('q'), /«P» no define el operador «\+» \(método P\.add\)/); assert.match(r.errs.get('z'), /no define el signo menos/); assert.match(r.errs.get('w'), /P\.mul/);
});
t('str heredado: la hija muestra el texto del método str de la madre', () => {
  const r = run('%class A(x):\n  A.str(self):\n    strcat("A<"; num2str(self.x); ">")', '%class B(x) extends A:', 'b:B(3)'); NOERR(r);
  assert.equal(r.vals.b.str, 'A<3>');
});
t('append: atributo nuevo (falla si ya existe), withattr lo conserva, también en clases sin atributos', () => {
  const R = '%class Rect(b; h):\n  Rect.area:\n    self.b*self.h';
  const r = run(R, 'r:Rect(2; 3)', 'r2:append(r; "color"; "gris")', 'a:r2.color', 'b:r2.area', 'r3:withattr(r2; "b"; 10)', 'c:r3.color', 'd:r3.area', 'q:append(r2; "color"; "x")', 'eq1:r2==r', 'eq2:r2==append(r; "color"; "gris")');
  assert.equal(r.vals.a.str, 'gris'); assert.equal(r.vals.c.str, 'gris');
  assert.deepEqual(['b', 'd', 'eq1', 'eq2'].map((n) => v(r, n)), [6, 30, 0, 1]);
  assert.match(r.errs.get('q'), /withattr/);
  const r2 = run('% class Caja:\n  Caja.describe(self):\n    "una caja"', 'c:Caja()', 'd:append(c; "w"; 3)', 'a:d.w', 'm:c.describe()', 't:typeof(c)');
  assert.equal(v(r2, 'a'), 3); assert.equal(r2.vals.m.str, 'una caja'); assert.equal(r2.vals.t.str, 'Caja');
});
t('un nombre de clase como Vec3 o V3 (letras y cifras, parecido al de un elemento) llama a sus métodos y atributos derivados', () => {
  const r = run('%class V3(x; y=0):\n  V3.mm:\n    self.x+self.y\n  V3.dob(self):\n    V3(self.x*2; self.y*2)', '%class Vec3(x; y; z) extends V3:\n  Vec3.mm:\n    self.x+self.y+self.z', 'a:V3(1; 2)', 'b:Vec3(1; 2; 3)', 'c:a.dob().mm', 'd:b.mm', 'g:b.dob().mm'); NOERR(r);
  assert.deepEqual(['c', 'd', 'g'].map((n) => v(r, n)), [6, 6, 6]);
});
const libDoc = (lines, name, alias, exports) => { const d = newDoc(); d.decimal = '.'; lines.forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l, {})); d.lib = { on: true, name, alias, version: 1, author: 'x', desc: 't', exports, decimal: '.', angles: 'deg' }; return d; };
t('clases en una biblioteca: se revisa, se inserta con alias y la instancia lleva el nombre completo de su clase (métodos, derivados, herencia, isa, forma larga)', () => {
  const L = libDoc(['%class Vec(x; y):\n  Vec.modulo:\n    sqrt(self.x^2+self.y^2)\n  Vec.add(self; o):\n    Vec(self.x+o.x; self.y+o.y)', '%class Vec3(x; y; z) extends Vec:\n  Vec3.modulo:\n    sqrt(self.x^2+self.y^2+self.z^2)', '%dob(a):\n  a.add(a)'], 'Vectores', 'UV', ['Vec', 'Vec3', 'dob']);
  assert.deepEqual(checkLibrary(L), []); assert.deepEqual(defaultExports(libDefs(L).defs), ['Vec', 'Vec3', 'dob']);
  const D = newDoc(); D.decimal = '.';
  const bid = addText(D, addPoint(D, 0, 290), '▸ Vectores', {}); D.texts[bid].lib = libPayload(L);
  ['a:UV.Vec(3; 4)', 'l:a.modulo', 'b:a.add(a)', 'bx:b.x', 'c:UV.Vec3(1; 2; 2)', 'cl:c.modulo', 'cb:c.add(c)', 'd:UV.dob(a)', 'dx:d.y', 'tt:typeof(a)', 'ia:isa(c; "UV.Vec")', 'ib:isa(a; "UV.Vec3")', 'sl:UV.Vec.modulo(a)', 'w:withattr(c; "z"; 0).modulo'].forEach((l, i) => addText(D, addPoint(D, 0, 280 - i * 10), '$$' + l + '$$', {}));
  const r = textVars(D);
  NOERR(r);
  assert.deepEqual(['l', 'bx', 'cl', 'dx', 'ia', 'ib', 'sl', 'w'].map((n) => v(r, n)), [5, 6, 3, 8, 1, 0, 5, Math.sqrt(5)]);
  assert.equal(r.vals.tt.str, 'UV.Vec'); assert.equal(r.vals.cb.gen.cls, 'UV.Vec'); assert.equal(r.vals.cb.gen.f.x.v, 2);
});
const PT = '%class Pt(x; y; n):\n  Pt.modulo(self):\n    sqrt(self.x^2+self.y^2)\n  Pt.shift(self; d):\n    Pt(self.x+d; self.y; self.n)';
t('listas de instancias: list, push, numel, L_(i), L_(end), atributos y métodos vectorizados, ==, typeof', () => {
  const r = run(PT, 'a:Pt(3; 4; "a")', 'b:Pt(6; 8; "b")', 'L:list(a; b)', 'n:numel(L)', 'x:L_(2).x', 'm1:L_(1).modulo()', 'xs:L.x', 'ns:L.n', 'ms:L.modulo()', 'L2:L.shift(1)', 'xs2:L2.x', 'tt:typeof(L)',
    'L3:push(L; Pt(0; 0; "c"))', 'n3:numel(L3)', 'last:L3_(end).n', 'eq:L==L', 'eq2:L==L3', 'n0:numel(list())', 'bad:push(a; b)'); 
  assert.deepEqual(['n', 'x', 'm1', 'n3', 'eq', 'eq2', 'n0'].map((q) => v(r, q)), [2, 6, 5, 3, 1, 0, 0]);
  assert.deepEqual(r.vals.xs.mat, [[3], [6]]); assert.deepEqual(r.vals.ms.mat, [[5], [10]]); assert.deepEqual(r.vals.xs2.mat, [[4], [7]]);
  assert.deepEqual(r.vals.ns.strs, ['a', 'b']); assert.equal(r.vals.tt.str, 'list'); assert.equal(r.vals.last.str, 'c');
  assert.match(r.errs.get('bad'), /push: el primer valor debe ser una lista/);
});
t('listas: una función arma la lista con push y L_(i):o, el resultado se grafica con L.y vs L.x', () => {
  const M = '%mk(n):\n  L:list()\n  q:Pt(0; 1; "q")\n  for i in 1..n:\n    L:push(L; q)\n    q:Pt(q.x+1; q.y*2; "q")\n  L_(1):Pt(100; 100; "z")\n  L';
  const d = newDoc(); d.decimal = '.';
  [PT, M, '$$L:mk(5)$$', '$$xs:L.x$$', '$$bad:L_(9)$$'].forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l.startsWith('%') ? l : l, {}));
  const r = textVars(d); assert.deepEqual(r.vals.xs.mat, [[100], [1], [2], [3], [4]]); assert.match(r.errs.get('bad'), /la lista «L» tiene 5/);
  const gid = addGraph(d, 0, 0, 30, 20, ['L.y vs L.x']), g = computeGraph(d, d.graphs[gid], () => ({}));
  assert.equal(g.error, null); assert.deepEqual(g.series[0].pts, [[100, 100], [1, 2], [2, 4], [3, 8], [4, 16]]);
});
t('listas: una lista solo guarda instancias', () => {
  const r = run(PT, 'L:list(1; 2)', 'M:list(list())'); assert.match(r.errs.get('L'), /una lista guarda instancias/); assert.match(r.errs.get('M'), /una lista guarda instancias/);
});
t('instancias y listas se guardan como texto: num2str(o; "exacto") y str2num las reconstruyen (atributos agregados, anidadas, vectores, listas)', () => {
  const B = '%class Bola(m; p; nom):\n  Bola.d:\n    self.m*3', PA = '%class Par(a; b):';
  for (const dec of ['.', ',']) {
    setDecimal(dec);
    const D = (x) => (dec === ',' ? x.replace(/(\d)\.(\d)/g, '$1,$2') : x);
    const d = newDoc(); d.decimal = dec;
    [B, PA, D('$$o:append(Bola(0.1+0.2; [1.5; 2]; "x.y"); "z"; 7)$$'), '$$t:num2str(o; "exacto")$$', '$$o2:str2num(t)$$', '$$eq:o2==o$$', '$$dd:o2.d$$', '$$zz:o2.z$$',
      '$$pr:Par(o; Bola(1; [0; 0]; "q"))$$', '$$pr2:str2num(num2str(pr; "exacto"))$$', '$$eq2:pr2==pr$$', '$$L:list(o; o2)$$', '$$L2:str2num(num2str(L; "exacto"))$$', '$$eq3:L2==L$$', '$$n:numel(L2)$$'].forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l, {}));
    const r = textVars(d); NOERR(r);
    assert.deepEqual(['eq', 'eq2', 'eq3', 'zz', 'n'].map((q) => v(r, q)), [1, 1, 1, 7, 2]); assert.equal(r.vals.o2.gen.f.nom.str, 'x.y');
  }
  setDecimal('.');
});
t('reasignar una variable con una instancia de otra clase borra los atributos de la anterior (también dentro de una función)', () => {
  const A = '%class Aa(d; e1):\n  Aa.q:\n    self.d*2', B = '%class Bb(w):\n  Bb.z:\n    self.w+1';
  const stale = run(A, B, '%f(x):\n  o:Bb(x)\n  o:Aa(x; 1)\n  o.w', 'r:f(3)');
  assert.equal(stale.vals.r, undefined, 'o.w es de Bb: tras o:Aa(x; 1) no queda su valor viejo (3)'); assert.ok(stale.errs.has('r'));
  const ok = run(A, B, '%g(x):\n  o:Aa(x; 1)\n  o:Bb(x)\n  o.z', 'r:g(3)'); NOERR(ok); assert.equal(v(ok, 'r'), 4);
  const ok2 = run(A, B, '%h(x):\n  o:Aa(x; 1)\n  q:o.q\n  o:Aa(x+1; 1)\n  q+o.q', 'r:h(3)'); NOERR(ok2); assert.equal(v(ok2, 'r'), 14);
});
console.log('\n' + passed + ' pruebas de clases de valor');

// Un parámetro con el mismo nombre que una variable del dibujo que es una instancia: dentro de la función vale lo que se le pasó, y los atributos
// de la instancia del dibujo no se cuelan (antes «g(m)» leía «o.p» de la «o» del dibujo)
t('un parámetro que se llama como una instancia del dibujo: no se cuelan sus atributos', () => {
  const s = run('%class A(p; q):', '%class B(z):', 'o:A(1; 2)', 'm:B(7)', '%g(o):\n  o.z', '%h(o):\n  o.p', 'r1:g(m)', 'r2:h(o)', 'r3:h(m)', 'r4:o.q');
  assert.equal(v(s, 'r1'), 7); assert.equal(v(s, 'r2'), 1); assert.equal(v(s, 'r4'), 2);
  assert.match(s.errs.get('r3') || '', /B y no tiene «p»/);
});

// Quitar un atributo a una clase con instancias ya creadas: el motivo que se dice es el de la instancia (aridad del constructor),
// no el de una lectura posterior de la misma variable («R2D2:append(R2D2; …)» → «se define más abajo»)
{
  const d = newDoc(), mk = (s) => addText(d, addPoint(d, 0, 0), s);
  const c = mk('% class Droid(name):\n  Droid.hi(self):\n    "Hi " + self.name\n');
  mk('$$R2D2:Droid("R2D2")$$'); mk('$$R2D2:append(R2D2;"fab";"Cybot")$$');
  const id = c.id ?? c;
  d.texts[id].text = '% class Droid:\n  Droid.hi(self):\n    "Hi"\n';
  const why = textVars(d).errs.get('R2D2');
  assert.match(why, /Droid recibe como máximo 0 atributo/);
  assert.ok(!/se define más abajo/.test(why), 'no debe esconder la causa real');
  console.log('clases: causa real del error conservada');
}

// textProblems: el motivo de cada ⚠ de un texto, para la barra de estado
{
  const d = newDoc(), mk = (s) => { const r = addText(d, addPoint(d, 0, 0), s); return r.id ?? r; };
  const c = mk('% class Droid:\n  Droid.hi(self):\n    "Hi"\n'), a = mk('$$R2D2:Droid("R2D2")$$'), b = mk('$$R2D2.hi()=$$'), ok = mk('$$x:3$$');
  assert.deepEqual(textProblems(d, c), []);
  assert.deepEqual(textProblems(d, ok), []);
  assert.match(textProblems(d, a)[0], /Droid recibe como máximo 0 atributo/);
  assert.match(textProblems(d, b)[0], /^R2D2\.hi\(\): «R2D2» no se pudo calcular \(.*Droid recibe/);
  const CAB = '%class A(p; v):\n  A.id(self):\n    self', CBB = '%class B(q; w):\n  B.id(self):\n    self';
t('leer un atributo de otra clase o de algo que no es una instancia da un mensaje claro, también en una función', () => {
  const err = (...ls) => [...run(CAB, CBB, ...ls).errs.values()].join(' | ');
  assert.match(err('a:A(1; 2)', '%f(o):\n  o.q', 'r:f(a)'), /En «f»: «o» es A y no tiene «q» \(atributos: p, v\)/);
  assert.match(err('%f(o):\n  o.q', 'r:f(3)'), /En «f»: «o» no es una instancia de una clase, no tiene «q»/);
  assert.match(err('a:A(B(1;2); 2)', 'r:a.p.z'), /«a\.p» es B y no tiene «z» \(atributos: q, w\)/);
  assert.match(err('a:A(B(1;2); 2)', '%f(o):\n  o.p.z', 'r:f(a)'), /En «f»: «o\.p» es B y no tiene «z»/);
  assert.match(err('a:A(1; 2)', '%f(n):\n  L:list(a)\n  push(L; B(1;2))\n  L_(2).p', 'r:f(1)'), /«L_\(2\)» no admite «\.p» aquí: guarda el elemento en una variable \(o:L_\(2\)\) y lee o\.p/);
  assert.equal(err('a:A(B(1;2); 2)', '%f(o):\n  o.p.q+o.v', 'r:f(a)'), ''); // lo valido sigue igual
});
console.log('textProblems ok');
}
