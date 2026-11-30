// Acomodo suave de bloques: alinear, apilar, distribuir, abrir espacio y pasar de pagina (sin restricciones: solo cuanto mover cada caja).
import assert from 'node:assert/strict';
import { readingOrder, alignBoxes, stackBoxes, distributeBoxes, distributeBoxesH, openSpaceBoxes, pageMoveBoxes } from '../src/textarrange.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const B = (id, x0, y1, w, h) => ({ id, x0, x1: x0 + w, y1, y0: y1 - h }); // por la esquina de arriba a la izquierda, ancho y alto
const apply = (boxes, mv) => boxes.map((b) => { const [dx, dy] = mv.get(b.id) || [0, 0]; return { ...b, x0: b.x0 + dx, x1: b.x1 + dx, y0: b.y0 + dy, y1: b.y1 + dy }; });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ~ ' + b);

t('orden de lectura: de arriba hacia abajo y, a la misma altura, de izquierda a derecha', () => {
  assert.deepEqual(readingOrder([B('c', 0, 5, 1, 1), B('b', 5, 10, 1, 1), B('a', 0, 10, 1, 1)]).map((b) => b.id), ['a', 'b', 'c']);
});

t('alinear: a la izquierda, a la derecha y al centro; solo en x; una sola caja no se mueve', () => {
  const bs = [B('a', 2, 10, 4, 1), B('b', 5, 5, 10, 1), B('c', 3, 0, 2, 1)];
  const L = apply(bs, alignBoxes(bs, 'left')); assert.ok(L.every((b) => b.x0 === 2)); assert.ok(L.every((b, i) => b.y1 === bs[i].y1));
  const R = apply(bs, alignBoxes(bs, 'right')); assert.ok(R.every((b) => b.x1 === 15));
  const C = apply(bs, alignBoxes(bs, 'center')); for (const b of C) near((b.x0 + b.x1) / 2, 8.5);
  assert.equal(alignBoxes([bs[0]], 'left').size, 0);
  assert.ok(!alignBoxes(bs, 'left').has('a')); // la que ya esta en su lugar no sale
});

t('alinear en vertical: arriba, abajo y al medio; solo en y', () => {
  const bs = [B('a', 0, 10, 4, 2), B('b', 5, 4, 3, 6)];
  const T = apply(bs, alignBoxes(bs, 'top')); assert.ok(T.every((b) => b.y1 === 10)); assert.ok(T.every((b, i) => b.x0 === bs[i].x0));
  const Bo = apply(bs, alignBoxes(bs, 'bottom')); assert.ok(Bo.every((b) => b.y0 === -2));
  const M = apply(bs, alignBoxes(bs, 'middle')); for (const b of M) near((b.y0 + b.y1) / 2, 4);
});

t('apilar: en orden de lectura, cada una a gap de la anterior; la primera queda; da igual el orden de la seleccion', () => {
  const bs = [B('c', 0, -40, 5, 3), B('a', 0, 10, 5, 2), B('b', 7, 0, 5, 4)];
  const S = apply(bs, stackBoxes(bs, 1));
  const by = Object.fromEntries(S.map((b) => [b.id, b]));
  near(by.a.y1, 10); near(by.b.y1, by.a.y0 - 1); near(by.c.y1, by.b.y0 - 1); near(by.b.x0, 7); // x no cambia
});

t('distribuir: la primera y la ultima quedan; las de en medio con el mismo espacio; con menos de tres, nada', () => {
  const bs = [B('a', 0, 100, 5, 10), B('b', 0, 85, 5, 20), B('c', 0, 30, 5, 10), B('d', 0, 10, 5, 10)];
  const D = Object.fromEntries(apply(bs, distributeBoxes(bs)).map((b) => [b.id, b]));
  near(D.a.y1, 100); near(D.d.y0, 0);
  const g1 = D.a.y0 - D.b.y1, g2 = D.b.y0 - D.c.y1, g3 = D.c.y0 - D.d.y1; near(g1, g2); near(g2, g3); near(g1, (100 - 50) / 3);
  assert.equal(distributeBoxes(bs.slice(0, 2)).size, 0);
});

t('distribuir en horizontal: la de mas a la izquierda y la de mas a la derecha quedan; las de en medio con el mismo espacio', () => {
  const bs = [B('c', 30, 5, 10, 2), B('a', 0, 9, 10, 2), B('d', 90, 0, 10, 2), B('b', 12, 3, 20, 2)];
  const D = Object.fromEntries(apply(bs, distributeBoxesH(bs)).map((b) => [b.id, b]));
  near(D.a.x0, 0); near(D.d.x1, 100);
  const g1 = D.b.x0 - D.a.x1, g2 = D.c.x0 - D.b.x1, g3 = D.d.x0 - D.c.x1; near(g1, g2); near(g2, g3); near(g1, (100 - 50) / 3);
  near(D.b.y1, 3); // solo en x
  assert.equal(distributeBoxesH(bs.slice(0, 2)).size, 0);
});

t('abrir espacio: baja la seleccion y lo que esta a su altura o debajo, no lo de arriba', () => {
  const sel = [B('s', 0, 50, 10, 5)], others = [B('arriba', 0, 80, 5, 5), B('al lado', 20, 50, 5, 5), B('abajo', 0, 20, 5, 5), B('cruza', 0, 52, 5, 10)];
  const mv = openSpaceBoxes(sel, others, 15);
  assert.deepEqual([...mv.keys()].sort(), ['abajo', 'al lado', 's']);
  assert.deepEqual(mv.get('s'), [0, -15]);
  assert.equal(openSpaceBoxes(sel, others, 0).size, 0);
});

t('pasar de pagina: una hoja mas abajo o mas arriba, en el mismo lugar dentro de la hoja', () => {
  const bs = [B('a', 3, 10, 1, 1)];
  assert.deepEqual(pageMoveBoxes(bs, 279.4, 1).get('a'), [0, -279.4]);
  assert.deepEqual(pageMoveBoxes(bs, 279.4, -1).get('a'), [0, 279.4]);
});

console.log(`\n${passed} pruebas del acomodo de bloques pasaron`);
