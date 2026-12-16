// Clases de valor (%class): instancias inmutables con atributos, métodos %Clase.metodo(self; …), typeof y objetos dentro de objetos.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars } from '../src/params.js';
import { setDecimal } from '../src/locale.js';
import { addGraph, computeGraph } from '../src/graphs.js';
import { scriptStmt, shownSig } from '../src/tvars.js';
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
console.log('\n' + passed + ' pruebas de clases de valor');
