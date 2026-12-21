// Diagnóstico del dibujo (src/diag.js): qué encuentra y que cada reparación quite solo lo que dice.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCon, addCircle } from '../src/model.js';
import { diagnose, dupCons, orphanPoints, zeroLines, dirRedundant } from '../src/diag.js';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const cat = (r, id) => r.find((c) => c.id === id);

t('un dibujo limpio no da hallazgos', () => {
  const d = newDoc();
  const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0), c = addPoint(d, 10, 10);
  const l1 = addLine(d, a, b, {}), l2 = addLine(d, b, c, {});
  addCon(d, { t: 'PERP', refs: [l1, l2] }); addCon(d, { t: 'DIST', refs: [a, b], v: 10 });
  assert.deepEqual(diagnose(d), []);
});

t('restricciones y cotas repetidas: mismo tipo, referencias (en cualquier orden) y valor; las cotas no se quitan solas', () => {
  const d = newDoc();
  const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0), c = addPoint(d, 10, 10);
  const l1 = addLine(d, a, b, {}), l2 = addLine(d, b, c, {});
  addCon(d, { t: 'PERP', refs: [l1, l2] }); addCon(d, { t: 'PERP', refs: [l2, l1] });
  addCon(d, { t: 'DIST', refs: [a, b], v: 10 }); addCon(d, { t: 'DIST', refs: [b, a], v: 10 }); addCon(d, { t: 'DIST', refs: [a, c], v: 14.142 });
  assert.equal(dupCons(d).length, 2);
  const c1 = cat(diagnose(d), 'dupCons');
  assert.equal(c1.items.length, 2, 'una repetida de cada');
  const msg = c1.fix.run(d);
  assert.match(msg, /1 restricción/);
  assert.equal(Object.values(d.cons).filter((k) => k.t === 'PERP').length, 1, 'quitó la perpendicular repetida');
  assert.equal(Object.values(d.cons).filter((k) => k.t === 'DIST').length, 3, 'las cotas siguen todas');
});

t('un valor distinto no es repetida', () => {
  const d = newDoc(); const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0);
  addCon(d, { t: 'DIST', refs: [a, b], v: 10 }); addCon(d, { t: 'DIST', refs: [a, b], v: 11 });
  assert.equal(dupCons(d).length, 0);
});

t('aristas repetidas y puntos coincidentes: se encuentran y se reparan', () => {
  const d = newDoc();
  const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0), a2 = addPoint(d, 0, 0), b2 = addPoint(d, 10, 0);
  addLine(d, a, b, {}); addLine(d, a2, b2, {});
  const r = diagnose(d);
  assert.equal(cat(r, 'dupEdges').items.length, 1);
  assert.equal(cat(r, 'coincident').items.length, 2, 'dos pares de puntos');
  cat(r, 'dupEdges').fix.run(d);
  assert.equal(Object.keys(d.lines).length, 1);
  const r2 = diagnose(d);
  cat(r2, 'coincident')?.fix?.run(d);
  assert.equal(Object.keys(d.pts).length, 2, 'al fusionar quedan los dos extremos');
});

t('puntos huérfanos: se avisan todos pero solo se quitan los automáticos', () => {
  const d = newDoc();
  const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0); addLine(d, a, b, {});
  const mine = addPoint(d, 5, 5), auto = addPoint(d, 7, 7, false); d.pts[auto].auto = true;
  assert.deepEqual(orphanPoints(d).sort(), [mine, auto].sort());
  const c = cat(diagnose(d), 'orphans');
  assert.equal(c.items.length, 2);
  c.fix.run(d);
  assert.ok(d.pts[mine] && !d.pts[auto], 'el del usuario se queda');
});

t('un punto que es centro de un círculo, de un trazado o de una restricción no es huérfano', () => {
  const d = newDoc();
  const c = addPoint(d, 0, 0); addCircle(d, c, 5, {});
  const p = addPoint(d, 3, 3); d.traces[p] = { pts: [] };
  assert.deepEqual(orphanPoints(d), []);
});

t('líneas de longitud cero', () => {
  const d = newDoc(); const a = addPoint(d, 1, 1), b = addPoint(d, 1, 1), c = addPoint(d, 5, 5), e = addPoint(d, 9, 5);
  const z = addLine(d, a, b, {}); addLine(d, c, e, {});
  assert.deepEqual(zeroLines(d), [z]);
  cat(diagnose(d), 'zero').fix.run(d);
  assert.equal(Object.keys(d.lines).length, 1);
});

t('lo redundante que pasa el solver se lista con su etiqueta', () => {
  const d = newDoc(); const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0), c = addPoint(d, 10, 10);
  const l1 = addLine(d, a, b, {}), l2 = addLine(d, b, c, {});
  const k = addCon(d, { t: 'PERP', refs: [l1, l2] });
  const c1 = cat(diagnose(d, { removable: [k], dims: [] }), 'redundant');
  assert.equal(c1.items.length, 1); assert.deepEqual(c1.items[0].sel, [{ k: 'co', id: k }]);
});
t('cada hallazgo se repara por separado: fusionar un par no toca el otro', () => {
  const d = newDoc();
  const a = addPoint(d, 0, 0), a2 = addPoint(d, 0, 0), b = addPoint(d, 10, 0), b2 = addPoint(d, 10, 0), c = addPoint(d, 20, 0);
  addLine(d, a, b, {}); addLine(d, a2, c, {}); addLine(d, b2, c, {});
  const c1 = cat(diagnose(d), 'coincident');
  assert.equal(c1.items.length, 2);
  const n0 = Object.keys(d.pts).length;
  c1.items[0].fix.run(d);
  assert.equal(Object.keys(d.pts).length, n0 - 1, 'solo se fusionó un par');
  assert.equal(cat(diagnose(d), 'coincident').items.length, 1, 'el otro par sigue pendiente');
});

t('reparar por hallazgo: restricción repetida (no cotas), arista, punto y línea de longitud cero', () => {
  const d = newDoc();
  const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0), c = addPoint(d, 10, 10), e = addPoint(d, 3, 3), f = addPoint(d, 3, 3);
  const l1 = addLine(d, a, b, {}), l2 = addLine(d, b, c, {}), l3 = addLine(d, a, b, {}), lz = addLine(d, e, f, {});
  addCon(d, { t: 'PERP', refs: [l1, l2] }); addCon(d, { t: 'PERP', refs: [l1, l2] });
  addCon(d, { t: 'DIST', refs: [a, b], v: 10 }); addCon(d, { t: 'DIST', refs: [a, b], v: 10 });
  const r = diagnose(d);
  const dup = cat(r, 'dupCons').items;
  assert.equal(dup.length, 2);
  assert.ok(dup.some((i) => i.fix) && dup.some((i) => !i.fix), 'la cota repetida no ofrece reparar');
  dup.find((i) => i.fix).fix.run(d);
  assert.equal(Object.values(d.cons).filter((k) => k.t === 'PERP').length, 1);
  cat(r, 'dupEdges').items[0].fix.run(d);
  assert.equal(Object.keys(d.lines).length, 3, 'una arista menos');
  cat(r, 'zero').items[0].fix.run(d);
  assert.ok(!d.lines[lz], 'la línea de longitud cero se fue');
});
t('restricciones que no caben: la categoria lista las que se le pasan y no existe sin ellas', () => {
  const d = newDoc();
  const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0);
  const k = addCon(d, { t: 'DIST', refs: [a, b], v: 10 });
  assert.equal(cat(diagnose(d), 'clash'), undefined);
  const c = cat(diagnose(d, { removable: [], dims: [], clash: [k] }), 'clash');
  assert.equal(c.items.length, 1);
  assert.deepEqual(c.items[0].sel, [{ k: 'co', id: k }]);
  assert.equal(cat(diagnose(d, { removable: [], dims: [], clash: ['kNoExiste'] }), 'clash'), undefined, 'ignora ids que ya no existen');
});

t('direcciones sobrantes: lo que ya se deduce de PAR, COL, PERP, H y V se quita; lo independiente y las cotas se quedan', () => {
  const d = newDoc();
  const L = (x1, y1, x2, y2) => addLine(d, addPoint(d, x1, y1), addPoint(d, x2, y2), {});
  const a = L(0, 0, 10, 0), b = L(0, 5, 10, 5), c = L(0, 0, 0, 5), e = L(10, 0, 10, 5);
  const k1 = addCon(d, { t: 'PAR', refs: [a, b] }), k2 = addCon(d, { t: 'PERP', refs: [c, a] }), k3 = addCon(d, { t: 'PERP', refs: [c, b] }); // k3 se deduce
  const k4 = addCon(d, { t: 'PAR', refs: [c, e] }), k5 = addCon(d, { t: 'PERP', refs: [e, a] }), k6 = addCon(d, { t: 'PERP', refs: [e, b] }); // k5 y k6 se deducen
  const k7 = addCon(d, { t: 'H', refs: [a] }), k8 = addCon(d, { t: 'H', refs: [b] }), k9 = addCon(d, { t: 'V', refs: [c] }); // k8 y k9 se deducen
  const kd = addCon(d, { t: 'DIST', refs: [d.lines[a].a, d.lines[a].b], v: 10 });
  const r = dirRedundant(d);
  assert.deepEqual(r.drop.sort(), [k3, k5, k6, k8, k9].sort());
  assert.deepEqual(r.clash, []);
  assert.ok(!r.drop.includes(kd) && !r.drop.includes(k1) && !r.drop.includes(k2) && !r.drop.includes(k4) && !r.drop.includes(k7));
  const rep = diagnose(d), c1 = cat(rep, 'dirRedundant');
  assert.equal(c1.items.length, 5);
  c1.fix.run(d);
  assert.deepEqual(Object.keys(d.cons).sort(), [k1, k2, k4, k7, kd].sort());
  assert.deepEqual(dirRedundant(d).drop, [], 'ya no queda nada sobrante');
});

t('direcciones: de dos iguales se conserva la hecha a mano y se quita la de una operación; paralela y perpendicular a la vez es contradictoria', () => {
  const d = newDoc();
  const L = (x1, y1, x2, y2) => addLine(d, addPoint(d, x1, y1), addPoint(d, x2, y2), {});
  const a = L(0, 0, 10, 0), b = L(0, 5, 10, 5), c = L(0, 9, 10, 9);
  const kOp = addCon(d, { t: 'PAR', refs: [a, b] }), kHand = addCon(d, { t: 'PAR', refs: [b, a] });
  d.cons[kOp].op = 'o1'; // addCon quita la operación fuera de una: se pone a mano, como llega de un archivo
  assert.deepEqual(dirRedundant(d).drop, [kOp], 'la de la operación sobra aunque se creó antes');
  const kc = addCon(d, { t: 'PAR', refs: [a, c] }), kx = addCon(d, { t: 'PERP', refs: [b, c] });
  assert.deepEqual(dirRedundant(d).clash, [kx]);
  const rep = diagnose(d);
  assert.equal(cat(rep, 'dirClash').items.length, 1);
  assert.equal(cat(rep, 'dirClash').fix, null, 'un conflicto real no se repara solo');
  assert.ok(kHand && kc);
});
t('líneas en cero: el hallazgo nombra las restricciones que dependen de ellas', () => {
  const d = newDoc(); const a = addPoint(d, 1, 1), b = addPoint(d, 1, 1), c = addPoint(d, 5, 5), e = addPoint(d, 9, 5);
  const z = addLine(d, a, b, {}), l = addLine(d, c, e, {});
  const k = addCon(d, { t: 'PERP', refs: [z, l] });
  assert.equal(cat(diagnose(d), 'zero').items[0].text, `Línea ${z}: de ella dependen ${k}`);
});
console.log(`\n${passed} pruebas ok`);
