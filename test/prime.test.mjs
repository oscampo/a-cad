// f'(x), f''(x): la derivada de una funcion definida cuando f' no esta definida (numerica en expr.js, simbolica en symbolic.js).
import assert from 'node:assert/strict';
import { evalExpr } from '../src/expr.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { shownText } from '../src/text.js';
import { setDecimal } from '../src/locale.js';
import { setSymLoader, symLoadAll } from '../src/symbolic.js';
setSymLoader({ core: () => import('@cortex-js/compute-engine'), rules: () => import('@cortex-js/compute-engine/integration-rules') });
await symLoadAll();

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const clean = (s) => s.replace(/[-]/g, '');
const doc = (...texts) => {
  const d = newDoc(); d.decimal = '.';
  const out = texts.map((s, i) => d.texts[addText(d, addPoint(d, 0, -10 * i), '$$' + s + '$$', {})]);
  return { d, show: (i) => clean(shownText(d, out[i]).text) };
};

t("numerico: f'(2) y f''(2) son la derivada y la segunda derivada de f en 2", () => {
  const vars = { f: { fn: { params: ['x'], body: 'x^3' } } };
  const v = (s) => evalExpr(s, { vars }).value;
  assert.ok(Math.abs(v("f'(2)") - 12) < 1e-6);
  assert.ok(Math.abs(v("f''(2)") - 12) < 1e-6);
  assert.ok(Math.abs(v("f'(2)+f'(3)") - 39) < 1e-6);
  assert.ok(Math.abs(v("f'(1+1)") - 12) < 1e-6); // un argumento con expresion
});

t("una f' definida manda, antes o despues de usarla (la prima sigue siendo parte del nombre)", () => {
  const { show } = doc('f(x):x^3', "f'(2)=", "f'(x):100", "f'(2)=");
  assert.equal(show(1), "$$f'(2)=12$$"); // todavia no esta definida: la derivada
  assert.equal(show(3), "$$f'(2)=100$$"); // ya definida: la del usuario
  const b = doc("Se':210", "Se'*2=");
  assert.equal(b.show(1), "$$Se'*2=420$$"); // una variable con prima no cambia
});

t('errores: sin la funcion base, o con varios parametros (dice como escribirlo)', () => {
  const { show } = doc("q'(2)=", 'h(x,y):x*y^2', "h'(1,2)=");
  assert.equal(show(0), "$$q'(2)=⚠$$");
  assert.equal(show(2), "$$h'(1,2)=⚠$$");
  const vars = { h: { fn: { params: ['x', 'y'], body: 'x*y^2' } } };
  assert.throws(() => evalExpr("h'(1;2)", { vars }), /derivada de «h», que recibe 2 valores: escribe deriv\(h\(x; y\); x\)/);
});

t("simbolico: f'(x)== deriva, f''(x)== la segunda, y f'(2*x)== deriva primero y evalua despues", () => {
  const { show } = doc('f(x):x^3', "f'(x)==", "f''(x)==", "f'(2*x)==", "f'(x+1)==", "f'''(x)==");
  assert.ok(show(1).endsWith('=3*x^2$$'), show(1));
  assert.ok(show(2).endsWith('=6*x$$'), show(2));
  assert.ok(show(3).endsWith('=12*x^2$$'), show(3)); // no 2*f'(2x): es f' evaluada en 2x
  assert.ok(show(4).endsWith('=3*(x+1)^2$$'), show(4));
  assert.ok(show(5).endsWith('=6$$'), show(5));
  const g = doc('k(x):x^2', 'g(x):k(x)+3*x', "g'(x)==", "g'(0)=");
  assert.ok(g.show(2).endsWith('=2*x+3$$'), g.show(2)); // una funcion que llama a otra
  assert.equal(g.show(3), "$$g'(0)=3$$");
});

console.log(`\n${passed} pruebas de la prima como derivada pasaron`);
