// Completado dentro de scripts: los nombres propios del script, las palabras del lenguaje y lo que existe en ese lugar de la pagina.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { scriptLocals, scriptSuggest, KEYWORDS } from '../src/scriptcomplete.js';
import { textReadPos } from '../src/tvars.js';
import { setDecimal } from '../src/locale.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
setDecimal('.');

const SRC = '%suma(n, k):\n  total:0\n  for i in 1..n:\n    total:total+i\n  m_(1,2):7\n  g(x; y): x+y\n  # nota:1\n  if total > k:\n    return total';
t('nombres propios: parametros, variables, contadores, funciones locales e indexadas', () => {
  const by = Object.fromEntries(scriptLocals(SRC).map((l) => [l.name, l.what]));
  assert.deepEqual(Object.keys(by).sort(), ['g', 'i', 'k', 'm', 'n', 'suma', 'total', 'x', 'y']);
  assert.equal(by.n, 'parámetro'); assert.equal(by.i, 'contador del for'); assert.equal(by.total, 'variable del script');
  assert.equal(by.g, 'función local'); assert.equal(by.m, 'variable del script'); assert.equal(by.suma, 'función del script');
  assert.deepEqual(scriptLocals(SRC).find((l) => l.name === 'g').params, ['x', 'y']);
  assert.equal(scriptLocals('%\nJC_{DN}(varargin):\n  Y:varargin_1').some((l) => l.name === 'JC_{DN}'), true); // llaves en el nombre
  assert.equal(scriptLocals('%\n  x::1+2').length, 0); // «::» es una formula, no una asignacion de este tipo
});

t('sugerencias: locales, palabras clave y lo del documento, en ese orden de peso', () => {
  const d = newDoc(); addText(d, addPoint(d, 0, 100), '$$Kglobal:5$$', { h: 5 });
  const id = addText(d, addPoint(d, 0, 50), SRC + '\n  to', { h: 5 });
  const text = SRC + '\n  to', pos = text.length;
  const at = textReadPos(d, id);
  const names = (q) => scriptSuggest(d, SRC + '\n  ' + q, SRC.length + 3 + q.length, at.top, at.left).items.map((i) => i.name);
  assert.equal(names('to')[0], 'total'); // una variable del script, antes que cualquier funcion de A-CAD
  assert.deepEqual(names('re').slice(0, 1), ['return']);
  assert.equal(names('Kg')[0], 'Kglobal'); // lo definido antes en la pagina
  assert.equal(names('el').includes('elif') && names('el').includes('else'), true);
  assert.equal(scriptSuggest(d, text, pos, at.top, at.left).items[0].kind, 'local');
});

t('sin sugerencias: en la firma, en comentarios y en cadenas', () => {
  const d = newDoc();
  assert.equal(scriptSuggest(d, '%suma(n', 7, 0, 0).items.length, 0);
  assert.equal(scriptSuggest(d, '%f(x):\n  # tot', 14, 0, 0).items.length, 0);
  assert.equal(scriptSuggest(d, '%f(x):\n  s:"tot', 15, 0, 0).items.length, 0);
});

t('lo definido en el mismo texto no cuenta como «definido antes»; lo de arriba si', () => {
  const d = newDoc();
  addText(d, addPoint(d, 0, 100), '$$arriba:1$$', { h: 5 });
  const id = addText(d, addPoint(d, 0, 50), '%f(x):\n  abajox:2\n  ar', { h: 5 });
  addText(d, addPoint(d, 0, 0), '$$debajo:3$$', { h: 5 });
  const at = textReadPos(d, id), tx = '%f(x):\n  abajox:2\n  ', n = (q) => scriptSuggest(d, tx + q, tx.length + q.length, at.top, at.left).items.map((i) => i.name);
  assert.equal(n('ar').includes('arriba'), true);
  assert.equal(n('deb').includes('debajo'), false);
});

t('palabras clave: las del lenguaje de scripts', () => {
  assert.deepEqual(KEYWORDS.map((k) => k[0]), ['for', 'while', 'if', 'elif', 'else', 'return', 'break', 'continue', 'in']);
});
console.log(passed + ' pruebas OK');
