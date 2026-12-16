// Selector «Insertar…» de la ventana de la gráfica: graphVarGroups agrupa los nombres (los atributos de un objeto no se listan sueltos).
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { graphVarGroups } from '../src/graphs.js';
import { setDecimal } from '../src/locale.js';
import { setDataBackend } from '../src/datastore.js';
import { demoDoc } from '../tools/pseudoclasses/lib.mjs';

setDecimal('.'); setDataBackend(new Map());
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (...lines) => { const d = newDoc(); d.decimal = '.'; lines.forEach((l, i) => addText(d, addPoint(d, 0, 100 - i * 10), l.startsWith('%') ? l : '$$' + l + '$$', {})); return d; };

t('variables, vectores y funciones van en su grupo; un nombre con un solo atributo (x_{max}) es una variable normal', () => {
  const G = graphVarGroups(mk('k:2', 'v:[1;2;3]', 'x_{max}:5', '%f(a):\n  a*2', 'txt:"hola"'));
  assert.deepEqual(G.time, ['t']);
  assert.deepEqual(G.vars, ['k', 'x_{max}']); assert.deepEqual(G.vecs, ['v']); assert.deepEqual(G.funcs, ['f']);
  assert.equal(G.objs.length, 0); assert.ok(!G.vars.includes('txt'), 'un texto no se grafica');
});

t('varios atributos con el mismo nombre forman un objeto: los valores y los métodos (texto) van aparte y los datos internos no aparecen', () => {
  const G = graphVarGroups(mk('o_{p}:[1;2]', 'o_{m}:3', 'o_{name}:"o"', 'o_{attrs}:"p,m,"', 'o_{go}:"o_{m}+1"', 'o:"o"'));
  assert.equal(G.objs.length, 1); const o = G.objs[0];
  assert.equal(o.name, 'o'); assert.deepEqual(o.vals.map((a) => [a.attr, a.full, a.vec]), [['m', 'o_{m}', false], ['p', 'o_{p}', true]]);
  assert.deepEqual(o.texts, ['go']);
  assert.ok(![...G.vars, ...G.vecs, ...G.funcs].some((n) => n.includes('_{') || n === 'o'), 'ni los atributos ni la instancia aparecen sueltos');
});

t('el dibujo de demostración de PseudoClasses: unas pocas entradas, el objeto con sus métodos y las funciones de la biblioteca', () => {
  const G = graphVarGroups(demoDoc());
  const loose = G.time.length + G.acts.length + G.vars.length + G.vecs.length + G.funcs.length;
  assert.ok(loose < 40, 'entradas sueltas: ' + loose + ' (antes se listaban más de 300 nombres)');
  const o = G.objs.find((x) => x.name === 'objeto'); assert.ok(o, 'el objeto está');
  assert.ok(o.vals.some((a) => a.attr === 'p' && a.vec) && o.vals.some((a) => a.attr === 'masa'), 'valores del objeto');
  for (const m of ['posX', 'posY', 'velX', 'velY', 'update']) assert.ok(o.texts.includes(m), 'método ' + m);
  assert.equal(o.send, 'PC'); const pc = G.libs.find((l) => l.alias === 'PC'); assert.ok(pc && pc.funcs.includes('send') && pc.funcs.includes('inst'));
  assert.ok(!pc.funcs.includes('mkinst') && !pc.funcs.includes('raw') && !pc.funcs.includes('bindparams'), 'las funciones internas de la biblioteca no se ofrecen');
  assert.ok(G.funcs.includes('Objeto2D') && !G.vars.some((n) => ['Animal', 'Ball', 'Droid', 'Rect'].includes(n)), 'una clase (tabla de texto) no es una variable graficable');
  assert.ok(!G.vars.includes('t') && !G.vars.includes('dt'), 't ya está en Tiempo y las variables sin valor no se listan');
  assert.ok(G.objs.some((x) => x.name === 'f1') && G.objs.some((x) => x.name === 'rex'), 'otras instancias del demo');
});

t('instancias de clases nativas y listas: sus atributos numéricos y sus métodos (sin self) van en insts', () => {
  const G = graphVarGroups(mk('%class Pt(x; y):\n  Pt.gap(self; q):\n    self.x-q.x\n  Pt.s: self.x+self.y', 'a:Pt(1; 2)', 'L:list(a; Pt(3; 4))'));
  assert.deepEqual(G.insts.map((o) => [o.name, o.cls, o.list]), [['a', 'Pt', 0], ['L', 'Pt', 2]]);
  assert.deepEqual(G.insts[0].vals.map((a) => [a.full, a.vec]), [['a.s', false], ['a.x', false], ['a.y', false]]);
  assert.deepEqual(G.insts[1].vals.map((a) => [a.full, a.vec]), [['L.s', true], ['L.x', true], ['L.y', true]]);
  assert.deepEqual(G.insts[0].methods, [{ name: 'gap', cls: 'Pt', params: ['q'] }]);
  assert.ok(!G.vars.includes('a') && !G.vecs.includes('L'), 'la instancia no es una variable normal');
});

console.log(`\n${passed} pruebas del selector de variables de la gráfica`);
