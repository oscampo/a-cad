// Asignacion multiple en un texto: «[a, b, c]:[1, 2, 3]» da a cada nombre, en orden, su elemento (vector fila o columna).
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars } from '../src/params.js';
import { textValue } from '../src/text.js';
import { calcSrc, calcParse } from '../src/tvars.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const plain = (s) => s.replace(/[-]/g, '');
const mk = (...lines) => { const d = newDoc(); addText(d, addPoint(d, 0, 0), lines.map((l) => '$$' + l + '$$').join('\n'), { h: 5 }); return d; };
const vals = (...lines) => { const st = textVars(mk(...lines)); return { v: Object.fromEntries(Object.entries(st.vals).map(([k, x]) => [k, x.v])), errs: Object.fromEntries(st.errs) }; };
const shown = (...lines) => { const d = mk(...lines); return plain(textValue(d, Object.values(d.texts)[0])); };

t('cada nombre toma su valor, con un vector fila o columna', () => {
  assert.deepEqual(vals('[a,b,c]:[10,20,30]').v, { a: 10, b: 20, c: 30 });
  assert.deepEqual(vals('[a,b,c]:[10;20;30]').v, { a: 10, b: 20, c: 30 });
  assert.deepEqual(vals('[a;b]:[1,2]').v, { a: 1, b: 2 }); // la izquierda tambien con «;»
});

t('cualquier expresion que de un vector: linspace, operaciones, variables', () => {
  assert.deepEqual(vals('[a,b]:linspace(0;1;2)').v, { a: 0, b: 1 });
  assert.deepEqual(vals('v:[1,2,3]', '[x,y,z]:v*2').v, { v: undefined, x: 2, y: 4, z: 6 });
});

t('la expresion se calcula antes de asignar: [a, b]:[b, a] intercambia', () => {
  assert.deepEqual(vals('a:1', 'b:2', '[a,b]:[b,a]').v, { a: 2, b: 1 });
});

t('con unidad: cada variable queda en esa unidad', () => {
  const r = vals("[a,b]:[1,2]'mm", 'c:a+b').v;
  assert.ok(Math.abs(r.a - 0.001) < 1e-12 && Math.abs(r.c - 0.003) < 1e-12);
});

t('errores claros: cantidad distinta, un solo valor, una matriz', () => {
  assert.match(vals('[a,b,c]:[1,2]').errs.a, /debe dar 3 valores .* y da 2/);
  assert.match(vals('[x,y]:5').errs.x, /un solo valor/);
  assert.match(vals('[a,b]:[1,2;3,4]').errs.a, /matriz de 2×2/);
  assert.deepEqual(vals('[a,b,c]:[1,2]').v, {}); // ninguna queda a medias
});

t('se dibuja como se escribio; con «=» muestra ademas el vector; un literal ya muestra su valor', () => {
  assert.equal(shown('[a,b,c]:[10,20,30]'), '$$[a, b, c]:=[10, 20, 30]$$');
  assert.equal(shown('[a,b]:linspace(0;1;2)'), '$$[a, b]:=linspace(0;1;2)$$');
  assert.equal(shown('[a,b]:linspace(0;1;2)='), '$$[a, b]:=linspace(0;1;2)=[0, 1]$$');
  assert.equal(shown('[a,b]:[1,2]='), '$$[a, b]:=[1, 2]$$');
  assert.ok(shown('[a,b,c]:[1,2]').includes('⚠'));
});

t('la vista previa no calcula: lo escrito tal cual, sin valores ni ⚠', () => {
  const p = plain(textValue(newDoc(), { text: '$$[a,b]:linspace(0;1;2)=$$', preview: true, h: 5 }));
  assert.equal(p, '$$[a, b]:=linspace(0;1;2)$$');
});

t('el texto se reescribe tal cual (renombrar una cota no lo toca) y no confunde otras lineas', () => {
  const s = '$$[a, b]:[1, 2]$$';
  assert.equal(calcSrc(calcParse(s)), s);
  assert.deepEqual(vals('[1,2]:3').v, {}); // no son nombres: no es una asignacion multiple
});

// un script (%): bloque sin firma o con firma
const script = (...texts) => { const d = newDoc(); const p = addPoint(d, 0, 0); for (const x of texts) addText(d, p, x, { h: 5 }); const st = textVars(d); return { v: Object.fromEntries(Object.entries(st.vals).map(([k, x]) => [k, x.v ?? (x.fn ? 'fn' : undefined)])), errs: Object.fromEntries(st.errs) }; };

t('en un script: un bloque asigna, intercambia, y un error de cantidad falla todas', () => {
  assert.deepEqual(script('%\n  [a,b,c]:[10;20;30]').v, { a: 10, b: 20, c: 30 });
  assert.deepEqual(script('%\n  a:1\n  b:2\n  [a,b]:[b,a]').v, { a: 2, b: 1 });
  assert.deepEqual(script('%\n  [a,b]:linspace(0;1;2)\n  c:a+b').v, { a: 0, b: 1, c: 1 });
  const e = script('%\n  [a,b,c]:[1,2]');
  assert.match(e.errs.a, /debe dar 3 valores/); assert.deepEqual(e.v, {});
});

t('en un script con firma: las variables locales; y el script abierto lo dibuja como se escribio', () => {
  assert.equal(script('%f(n):\n  [p,q]:[n,n*2]\n  return p+q', '$$r:f(3)$$').v.r, 9);
  const d = newDoc(); const id = addText(d, addPoint(d, 0, 0), '%\n  [a,b]:[1,2]', { h: 5 }); d.texts[id].open = true;
  assert.ok(plain(textValue(d, d.texts[id])).includes('[a,b]:=[1,2]'));
});

t('el nombre puede llevar subindice con coma: [x_(1,2), y]:[5, 6]', () => {
  assert.deepEqual(vals('[y,z]:[5,6]').v, { y: 5, z: 6 });
  const r = script('%\n  [x_(1,2),y]:[5,6]'); assert.equal(r.v.y, 6);
});

t('texto y numeros mezclados: cada nombre toma su celda con su tipo (cadena, numero, unidad, complejo)', () => {
  const st = textVars(mk('[u1, u2]:[1, "s"]', '[p; q]:[["n"]; [7]]', '[k, l]:[2+3j, "s"]', '[a, b]:["n", 5\'mm]'));
  assert.equal(st.errs.size, 0, [...st.errs.values()].join('|'));
  assert.equal(st.vals.u1.v, 1); assert.equal(st.vals.u2.str, 's');
  assert.equal(st.vals.p.str, 'n'); assert.equal(st.vals.q.v, 7);
  assert.equal(st.vals.k.im, 3); assert.equal(st.vals.l.str, 's');
  assert.equal(st.vals.a.str, 'n'); assert.ok(Math.abs(st.vals.b.v - 0.005) < 1e-12 && st.vals.b.d, 'conserva la unidad (5 mm, guardado en m)');
  assert.equal(vals('[x, y]:[1, "s"]', 'z:x+1').v.z, 2, 'un numero de una asignacion mixta se usa en cuentas');
});

t('texto y numeros mezclados: errores claros (cantidad distinta, matriz de varias filas y columnas)', () => {
  assert.match([...textVars(mk('[w1, w2]:[1, 2, "s"]')).errs.values()][0], /debe dar 2 valores .* da 3/);
  assert.match([...textVars(mk('[x1, x2]:[1, "s"; 2, "t"]')).errs.values()][0], /matriz de 2×2/);
});

console.log(`\n${passed} pruebas de asignacion multiple pasaron`);
