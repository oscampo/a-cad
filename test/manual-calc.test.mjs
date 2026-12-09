// «Ejecución manual» (t.manual) como interruptor de la ejecución automática de cualquier texto: un cálculo, una definición, una ecuación con nombre,
// una función o un script. Apagado, el texto no define ni calcula nada; con ▶ (runGen) se ejecuta, como siempre.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVarErrors, textVars } from '../src/params.js';
import { shownText } from '../src/text.js';
import { runGen } from '../src/gen.js';
import { computeGraph } from '../src/graphs.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = () => { const d = newDoc(); d.decimal = '.'; d.angles = 'rad'; let y = 100; const T = (q, o = {}) => { const id = addText(d, addPoint(d, 0, (y -= 10)), q, {}); Object.assign(d.texts[id], o); return id; }; return { d, T }; };
const val = (d, n) => textVars(d).vals[n]?.v;
const shown = (d, id) => shownText(d, d.texts[id]).text.replace(/[\u0000-\u001f\ue000-\uf8ff]/g, '').replace(/\$/g, ''); // sin los marcadores internos del dibujo

t('una definición en manual no define: la otra versión del mismo nombre es la que manda', () => {
  const { d, T } = mk();
  const a = T('$$x:5$$'); T('$$x:7$$', { manual: true }); T('$$y:x*2$$');
  assert.equal(val(d, 'x'), 5); assert.equal(val(d, 'y'), 10);
  delete d.texts[Object.keys(d.texts)[1]].manual; d.texts[a].manual = true; // se cambia el interruptor: ahora manda la otra
  assert.equal(val(d, 'x'), 7); assert.equal(val(d, 'y'), 14);
});

t('sin ninguna versión activa, lo que la usa avisa que no existe', () => {
  const { d, T } = mk();
  T('$$x:5$$', { manual: true }); T('$$y:x*2$$');
  assert.equal(val(d, 'x'), undefined);
  assert.match(textVarErrors(d).map((e) => e.msg).join('|'), /No reconozco «x»/);
});

t('funciones, ecuaciones con nombre y salidas: apagadas se ven como están escritas, sin valor', () => {
  const { d, T } = mk();
  const f = T('$$f(u):u*2$$', { manual: true }), g = T('$$f(3)=$$'), h = T('$$x:4$$'), s = T('$$x=$$', { manual: true });
  assert.equal(shown(d, f), 'f(u):=u*2');
  assert.match(shown(d, g), /⚠/); // f(3) ya no tiene con qué calcularse
  assert.equal(shown(d, s), 'x=');  // una salida apagada no muestra su valor
  assert.equal(val(d, 'x'), 4); assert.ok(h);
});

t('un script en manual no define sus funciones', () => {
  const { d, T } = mk();
  T('%function r = dob(a)\n  r = a*2;\nend', { manual: true }); T('$$z:dob(3)$$');
  assert.equal(val(d, 'z'), undefined);
  assert.ok(textVarErrors(d).length > 0);
});

t('dos «ec1::…» con un interruptor cada una: manda la que no está en manual', () => {
  const { d, T } = mk();
  T('$$k:2$$'); const a = T('$$ec1::k*3$$', { manual: true }), b = T('$$ec1::k*5$$'); T('$$r:ec1$$');
  assert.equal(val(d, 'r'), 10);
  delete d.texts[b].manual; d.texts[b].manual = true; delete d.texts[a].manual;
  assert.equal(val(d, 'r'), 6);
});

t('▶ (runGen) ejecuta el texto aunque esté en manual, y el resto sigue como estaba', () => {
  const { d, T } = mk();
  T('$$a:3$$'); const id = T('$$p:point("P"; a; a)$$', { manual: true });
  const r = runGen(d, id);
  assert.equal(r.ok, true); assert.deepEqual(r.errs, []);
  assert.equal(Object.keys(d.pts).length, 3); // los dos puntos de los textos y el punto «P» que dibujó
  assert.equal(val(d, 'p'), undefined); // fuera de la ejecucion manual, el texto sigue apagado
});

t('▶ sobre un texto de solo cálculo lo ejecuta (queda t.ran) y avisa que quedó ejecutado', () => {
  const { d, T } = mk();
  const id = T('$$x:5$$', { manual: true });
  const r = runGen(d, id);
  assert.equal(r.ok, true); assert.match(r.notes.join(' '), /ejecutado/); assert.equal(d.texts[id].ran, true);
});

t('una gráfica que depende de una variable que falló nombra la causa, no un «No reconozco»', () => {
  const { d, T } = mk();
  T('$$R:ln(0-1)+sqrt(0-1)*0+(1/0)$$'); T('$$f(t):R_(:,1)+t$$');
  d.graphs = { g1: { id: 'g1', series: ['f(x) vs x'], x: 0, y: 0, w: 100, h: 60 } };
  const why = textVarErrors(d).map((e) => e.msg).join('|');
  const r = computeGraph(d, d.graphs.g1, null);
  assert.ok(why, 'R debe fallar o el caso no prueba nada');
  assert.doesNotMatch(r.error || '', /No reconozco/);
  assert.match(r.error || '', /«R» no se pudo calcular/);
});

t('▶ sobre un texto manual de solo cálculo lo deja ejecutado: sus resultados valen en el archivo y el otro con el mismo nombre deja de valer', () => {
  const { d, T } = mk();
  const a = T('$$x:5$$', { manual: true }), b = T('$$x:7$$', { manual: true }); T('$$y:x*2$$');
  assert.equal(val(d, 'x'), undefined);
  let r = runGen(d, a);
  assert.ok(r.ok && r.ran); assert.equal(val(d, 'x'), 5); assert.equal(val(d, 'y'), 10);
  assert.match(shown(d, a), /5/);
  r = runGen(d, b); assert.ok(r.ok);
  assert.equal(val(d, 'x'), 7); assert.equal(val(d, 'y'), 14); assert.ok(!d.texts[a].ran);
  delete d.texts[b].manual; delete d.texts[b].ran; d.texts[a].manual = true; // el interruptor manda sobre lo ejecutado
  assert.equal(val(d, 'x'), 7);
});

console.log(passed + ' pruebas de ejecución manual pasaron');
