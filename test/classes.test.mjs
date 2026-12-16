// Clases de valor (%class): instancias inmutables con atributos, métodos %Clase.metodo(self; …), typeof y objetos dentro de objetos.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars } from '../src/params.js';
import { setDecimal } from '../src/locale.js';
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
console.log('\n' + passed + ' pruebas de clases de valor');
