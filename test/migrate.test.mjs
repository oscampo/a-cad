// Migración de subíndices al abrir un dibujo: «nombre_(texto)» -> «nombre_{texto}» (src/migrate.js). El paréntesis es la POSICIÓN; las llaves, el NOMBRE.
import assert from 'node:assert/strict';
import { migrateSubscripts, SUBS_VERSION } from '../src/migrate.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textValue, plainText } from '../src/text.js';
import { textVarErrors } from '../src/params.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = (...texts) => ({ cons: {}, texts: Object.fromEntries(texts.map((s, i) => ['t' + i, { text: s }])) });
const run = (...texts) => { const d = mk(...texts); const n = migrateSubscripts(d); return { n, d, out: Object.values(d.texts).map((x) => x.text) }; };

t('un nombre con texto entre paréntesis pasa a llevar llaves; una posición no', () => {
  assert.deepEqual(run('$$masa_(total):3\n2*masa_(total)=$$').out, ['$$masa_{total}:3\n2*masa_{total}=$$']);
  assert.deepEqual(run('$$σ_(max name):3$$').out, ['$$σ_{max name}:3$$']); // varias palabras
  assert.deepEqual(run('$$total:2\nmasa_(total):3$$').out, ['$$total:2\nmasa_(total):3$$']); // total es una variable: posición
  assert.deepEqual(run('%\nfor i in 1..3:\n  p_(i):i\n  w_(end):0').out, ['%\nfor i in 1..3:\n  p_(i):i\n  w_(end):0']); // contador y palabra reservada
  assert.deepEqual(run('$$B_(n+1):1\nA_(1,2):3\nv_(2):9$$').out, ['$$B_(n+1):1\nA_(1,2):3\nv_(2):9$$']); // expresiones y números: posiciones
  assert.deepEqual(run('$$g(k):x_(k)$$').out, ['$$g(k):x_(k)$$']); // parámetro de una función
  assert.deepEqual(run('$$h:seq(for(q; 1..3; s_(q):q); s)$$').out, ['$$h:seq(for(q; 1..3; s_(q):q); s)$$']); // el for en forma de función
});

t('el texto corrido, las bibliotecas y los nombres de biblioteca no se tocan; una función con nombre de texto sí', () => {
  assert.deepEqual(run('texto masa_(total) y $a_(i)$').out, ['texto masa_(total) y $a_(i)$']);
  assert.deepEqual(run('$$UF.C_(surf)(1)=$$').out, ['$$UF.C_(surf)(1)=$$']); // alias.nombre
  assert.deepEqual(run('$$f_(x)(a):a+1\nf_(x)(2)=$$').out, ['$$f_{x}(a):a+1\nf_{x}(2)=$$']);
  const d = mk('$$masa_(total):3$$'); d.texts.t0.lib = { on: true };
  assert.equal(migrateSubscripts(d), 0); assert.equal(d.texts.t0.text, '$$masa_(total):3$$'); // un bloque de biblioteca insertada
  const L = mk('$$masa_(total):3$$'); L.lib = { on: true };
  assert.equal(migrateSubscripts(L), 0); assert.equal(L.texts.t0.text, '$$masa_(total):3$$'); // un dibujo que es una biblioteca
});

t('corre una sola vez, y el dibujo migrado calcula igual que antes', () => {
  const r = run('$$masa_(total):3$$');
  assert.equal(r.d.subs, SUBS_VERSION); assert.equal(migrateSubscripts(r.d), 0);
  assert.equal(newDoc().subs, SUBS_VERSION); // un dibujo nuevo ya nace migrado
  const d = newDoc(); d.decimal = '.'; d.subs = 0;
  const id = addText(d, addPoint(d, 0, 0), '$$masa_(total):3\n2*masa_(total)=$$', {});
  assert.match(plainText(textValue(d, d.texts[id])), /⚠/); // sin migrar, la regla nueva avisa
  assert.ok(textVarErrors(d).length > 0);
  assert.equal(migrateSubscripts(d), 1);
  assert.equal(plainText(textValue(d, d.texts[id])), '$$masa_{total}:=3\n2*masa_{total}=6$$'); // migrado: lo mismo que daba antes
  assert.equal(textVarErrors(d).length, 0);
});

console.log(`\n${passed} pruebas de migración de subíndices`);
