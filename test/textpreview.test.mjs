// Vista previa de lo que se teclea (txPreview en main.js): textValue con t.preview dibuja lo mismo que el texto guardado, pero sin calcular nada.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textValue } from '../src/text.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const doc = newDoc();
const pid = addPoint(doc, 0, 0);
const saved = (text) => textValue(doc, doc.texts[addText(doc, pid, text, { h: 5 })]);
const prev = (text) => textValue(doc, { text, preview: true, h: 5 });
const plain = (s) => s.replace(/[-]/g, ''); // sin las marcas internas de cursiva

t('sin valores: «k:3*2=» no calcula el 6 que el texto guardado si muestra', () => {
  assert.ok(saved('$$k:3*2=$$').includes('6'));
  assert.ok(!prev('$$k:3*2=$$').includes('6'));
  assert.ok(prev('$$k:3*2=$$').includes('3*2'), 'lo escrito se ve');
});

t('«expr=» y «expr==» quedan con su igual vacio, sin ⚠', () => {
  for (const s of ['$$sin(pi/2)=$$', "$$F:2.5'kN==$$", '$$x:2*3=$$']) assert.ok(!prev(s).includes('⚠'), s);
});

t('una matriz en varias lineas se lee como matriz (igual que al guardar), no como lineas sueltas', () => {
  const src = '$$A:[1,2,3;\n    4,5,6]*[1;\n    2;\n    3]$$';
  assert.equal(plain(prev(src)), '$$A:=[1,2,3; 4,5,6]*[1; 2; 3]$$'); // una sola formula: «:=» y las filas unidas, sin saltos de linea
});

t('«A:[..]*[..]» guardado se dibuja como formula (no su resultado); «A:[..]» literal si muestra su valor', () => {
  const f = plain(saved('$$A:[1,2,3; 4,5,6]*[1; 2; 3]$$'));
  assert.ok(f.includes('*') || f.includes('·'), 'la formula se ve: ' + f);
  assert.ok(!f.includes('14'), 'sin el resultado: ' + f);
  assert.ok(plain(saved('$$A:[1,2,3; 4,5,6]$$')).includes('4'), 'el literal se dibuja');
  assert.ok(plain(saved('$$A:[1,2;3,4]*[1;2]=$$')).includes('5'), 'con = si trae el valor');
});

t('un script en vista previa sale abierto, con sus lineas como formula y sin errores', () => {
  const s = '%f(x):\n  y: x^2 +\n  return y';
  const o = plain(prev(s));
  assert.ok(o.includes('▾'), 'abierto: ' + o);
  assert.ok(o.includes('return'), o);
  assert.ok(!o.includes('⚠'), 'sin errores mientras se teclea: ' + o);
  assert.ok(!plain(textValue(doc, { text: s })).includes('▾'), 'guardado y cerrado no se abre solo');
});

t('una expresion incompleta se deja como esta escrita: «a/» y «sqrt(» no lanzan', () => {
  for (const s of ['$$a/$$', '$$sqrt($$', '$$(1+$$', '$a/']) assert.doesNotThrow(() => prev(s), s);
});

console.log(`\n${passed} pruebas de vista previa pasaron`);
