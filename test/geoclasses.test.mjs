// Registro de clases de elementos (geo.js): cada coleccion declara sus atributos en un solo lugar.
import assert from 'node:assert/strict';
import { GEO_CLASSES, geoAttrNames, geoClassOf, propOf, geoVars } from '../src/geo.js';
import { newDoc } from '../src/model.js';
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok  ' + name); };
const doc = newDoc();
doc.pts.p1 = { x: 0, y: 0 }; doc.pts.p2 = { x: 3, y: 4 }; doc.pts.p3 = { x: 1, y: 1 };
doc.lines.l1 = { a: 'p1', b: 'p2' }; doc.circles.c1 = { c: 'p3', r: 2 };
ok('cada clase declara sus atributos y propOf los lee del registro', () => {
  assert.deepEqual(geoAttrNames('pts'), ['x', 'y']);
  assert.equal(geoClassOf(doc, 'l1'), 'lines');
  assert.equal(propOf(doc, 'l1', 'len').v, 5);
  assert.equal(propOf(doc, 'l1', 'ang').r, true);
  assert.equal(propOf(doc, 'c1', 'd').v, 4);
  assert.equal(propOf(doc, 'p2', 'x').v, 3);
});
ok('un nombre que no es atributo (ni uno heredado de Object) no existe', () => {
  for (const p of ['zz', 'constructor', 'toString', '__proto__']) assert.equal(propOf(doc, 'p1', p), null);
  assert.equal(propOf(doc, 'l1', 'x'), null);
  assert.equal(propOf(doc, 'nada', 'x'), null);
});
ok('geoVars sale del registro: un atributo por cada clase presente', () => {
  const v = geoVars(doc);
  assert.equal(v['l1.len'].v, 5); assert.equal(v['c1.r'].v, 2); assert.ok(!('l1.x' in v));
});
ok('todo atributo del registro tiene un nombre reservado en el evaluador (GEN_PROPS)', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/expr.js', import.meta.url), 'utf8');
  const m = /const GEN_PROPS = \[([^\]]*)\]/.exec(src), gen = new Set(m[1].split(',').map((s) => s.trim().replace(/'/g, '')));
  for (const c of Object.values(GEO_CLASSES)) for (const a of Object.keys(c.attrs)) assert.ok(gen.has(a), 'falta ' + a + ' en GEN_PROPS');
});
console.log('\n' + n + ' pruebas de clases de elementos');
