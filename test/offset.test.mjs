// Equidistante de lineas, arcos, circulos y contornos: queda atada al original con una sola cota visible.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addArc, addCircle, addEllipse, addCon, deleteItems, clone } from '../src/model.js';
import { initSolver, solve } from '../src/solver.js';
import { offsetElements, splitPair } from '../src/offset.js';
import { convertExpr } from '../src/expr.js';
import { convertCalcText } from '../src/tvars.js';
import { requireDecimal } from '../src/params.js';
import { mirrorCopy, trimAt } from '../src/edit.js';
import { splitElement } from '../src/split.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const lineD = (d, p, l) => { const A = d.pts[l.a], B = d.pts[l.b], Q = d.pts[p]; return Math.abs((B.x - A.x) * (Q.y - A.y) - (B.y - A.y) * (Q.x - A.x)) / Math.hypot(B.x - A.x, B.y - A.y); };
const master = (d) => Object.entries(d.cons).filter(([, k]) => (k.t === 'DRAD' || k.t === 'DISTPL') && !k.hidden);
const exact = (d, items, made, v) => made.forEach((m, i) => {
  const s = items[i];
  if (m.k === 'ln') for (const p of [d.lines[m.id].a, d.lines[m.id].b]) assert.ok(Math.abs(lineD(d, p, d.lines[s.id]) - v) < 1e-6, `línea ${i}: ${lineD(d, p, d.lines[s.id])}`);
  else { const c = m.k === 'ar' ? 'arcs' : 'circles'; assert.ok(Math.abs(Math.abs(d[c][m.id].r - d[c][s.id].r) - v) < 1e-6, `arco ${i}`); }
});
const rect = (d) => { const q = [[0, 0], [60, 0], [60, 40], [0, 40]].map(([x, y]) => addPoint(d, x, y)); return q.map((a, i) => ({ k: 'ln', id: addLine(d, a, q[(i + 1) % 4]) })); };
const slot = (d) => {
  const p = (x, y) => addPoint(d, x, y), a = p(0, 0), b = p(40, 0), c = p(40, 20), e = p(0, 20);
  const l1 = addLine(d, a, b), r1 = addArc(d, p(40, 10), b, c, 10), l2 = addLine(d, c, e), r2 = addArc(d, p(0, 10), e, a, 10);
  for (const [l, r, q] of [[l1, r1, b], [l2, r1, c], [l2, r2, e], [l1, r2, a]]) addCon(d, { t: 'TANEP', refs: [l, r, q] });
  return [{ k: 'ln', id: l1 }, { k: 'ar', id: r1 }, { k: 'ln', id: l2 }, { k: 'ar', id: r2 }];
};
for (const [name, mk, pid] of [['línea', (d) => [{ k: 'ln', id: addLine(d, addPoint(d, 0, 0), addPoint(d, 50, 10)) }], (d) => d.lines], ['círculo', (d) => [{ k: 'ci', id: addCircle(d, addPoint(d, 0, 0), 20) }], null],
  ['arco', (d) => [{ k: 'ar', id: addArc(d, addPoint(d, 0, 0), addPoint(d, 20, 0), addPoint(d, 0, 20), 20) }], null], ['rectángulo', rect, null], ['ranura', slot, null]]) {
  t(`${name}: una cota visible gobierna la distancia, a ambos lados`, () => {
    for (const D of [4, -4]) {
      const d = newDoc(), items = mk(d), r = offsetElements(d, items, D);
      assert.ok(r.ok, r.msg); assert.equal(r.loose, false); assert.equal(solve(d, []).ok, true);
      assert.equal(master(d).length, 1); exact(d, items, r.made, 4);
      master(d)[0][1].v = 7; assert.equal(solve(d, []).ok, true); exact(d, items, r.made, 7);
      const first = Object.keys(d.pts)[0];
      for (let i = 0; i < 5; i++) assert.equal(solve(d, [{ id: first, x: d.pts[first].x + 0.6, y: d.pts[first].y - 0.4 }]).ok, true);
      exact(d, items, r.made, 7);
    }
  });
}
t('hacia afuera es positivo en un contorno cerrado', () => {
  const d = newDoc(), r = offsetElements(d, rect(d), 5); assert.ok(r.ok);
  const xs = r.made.flatMap((m) => [d.pts[d.lines[m.id].a].x]); assert.equal(Math.min(...xs).toFixed(6), '-5.000000'); assert.equal(Math.max(...xs).toFixed(6), '65.000000');
});
t('distancia imposible: no se crea nada', () => {
  const d = newDoc(), items = rect(d), before = JSON.stringify(d.lines), r = offsetElements(d, items, -25);
  assert.equal(r.ok, false); assert.equal(JSON.stringify(d.lines), before);
  const c = newDoc(); assert.equal(offsetElements(c, [{ k: 'ci', id: addCircle(c, addPoint(c, 0, 0), 3) }], -3).ok, false);
});
t('borrar la cota visible suelta las curvas', () => {
  const d = newDoc(), r = offsetElements(d, rect(d), 5); assert.ok(r.ok);
  deleteItems(d, [{ k: 'co', id: master(d)[0][0] }], { orphans: true });
  assert.equal(Object.values(d.cons).filter((k) => k.of).length, 0); assert.equal(solve(d, []).ok, true);
});
t('una copia de original y equidistante sigue a su propia cota', () => {
  const d = newDoc(), items = rect(d), r = offsetElements(d, items, 5), n = Object.keys(d.cons).length;
  assert.ok(mirrorCopy(d, [...items, ...r.made], { x: 100, y: 0 }, { x: 100, y: 1 }).ok);
  const fresh = Object.entries(d.cons).slice(n), ids = new Set(fresh.map(([i]) => i));
  const followers = fresh.filter(([, k]) => k.of); assert.ok(followers.length); for (const [, k] of followers) assert.ok(ids.has(k.of), 'sigue a la cota copiada');
});
t('elipse y arco elíptico dan un spline a la distancia pedida', () => {
  for (const partial of [false, true]) {
    const d = newDoc(), c = addPoint(d, 0, 0), a = addPoint(d, 30, 0), b = addPoint(d, 0, 15);
    const el = addEllipse(d, c, a, b, {}, ...(partial ? [addPoint(d, 30, 0), addPoint(d, 0, 15)] : []));
    const r = offsetElements(d, [{ k: 'el', id: el }], 5); assert.ok(r.ok, r.msg); assert.equal(r.made[0].k, 'sp');
    const pts = d.splines[r.made[0].id].pts.map((i) => d.pts[i]);
    assert.ok(Math.abs(Math.max(...pts.map((p) => p.x)) - 35) < 0.05 && Math.abs(Math.max(...pts.map((p) => p.y)) - 20) < 0.05, 'hacia afuera');
  }
});
// dividir o recortar un tramo (de la copia o del original) conserva la distancia al cambiar la cota
for (const act of ['dividir', 'recortar inicio', 'recortar final', 'recortar medio']) for (const side of ['copia', 'original']) {
  t(`${act} un tramo (${side}) conserva la equidistancia`, () => {
    for (let i = 0; i < 4; i++) {
      const d = newDoc(), items = rect(d), made = offsetElements(d, items, 5).made;
      const mine = new Set((side === 'copia' ? made : items).map((x) => x.id)), other = new Set((side === 'copia' ? items : made).map((x) => x.id));
      const id = (side === 'copia' ? made : items)[i].id, l = d.lines[id], A = { ...d.pts[l.a] }, B = { ...d.pts[l.b] };
      const at = (f) => ({ x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f }), L = Math.hypot(B.x - A.x, B.y - A.y), n = { x: (A.y - B.y) / L, y: (B.x - A.x) / L }, cutters = [];
      const cutter = (f) => { const m = at(f); cutters.push(addLine(d, addPoint(d, m.x + n.x * 2, m.y + n.y * 2), addPoint(d, m.x - n.x * 2, m.y - n.y * 2))); };
      if (act === 'dividir') assert.ok(splitElement(d, id, [addPoint(d, at(0.5).x, at(0.5).y, true)]).ok);
      else {
        for (const f of act === 'recortar medio' ? [0.3, 0.7] : [0.5]) cutter(f);
        assert.ok(trimAt(d, 'ln', id, at(act === 'recortar inicio' ? 0.25 : act === 'recortar final' ? 0.75 : 0.5)).ok);
      }
      for (const x of Object.keys(d.lines)) if (!mine.has(x) && !other.has(x) && !cutters.includes(x)) mine.add(x);
      master(d)[0][1].v = 9; assert.equal(solve(d, []).ok, true);
      const originals = [...(side === 'copia' ? other : mine)].map((x) => d.lines[x]).filter(Boolean), copies = [...(side === 'copia' ? mine : other)].map((x) => d.lines[x]).filter(Boolean);
      for (const c of copies) assert.ok(originals.some((o) => Math.abs(lineD(d, c.a, o) - 9) < 1e-6 && Math.abs(lineD(d, c.b, o) - 9) < 1e-6), `tramo ${i}: un trozo de la copia no quedó a 9`);
    }
  });
}
t('recortar el original en una unión tangente avisa', () => {
  const d = newDoc(), items = slot(d); offsetElements(d, items, 5);
  const l = d.lines[items[0].id], mx = (d.pts[l.a].x + d.pts[l.b].x) / 2;
  addLine(d, addPoint(d, mx, -2), addPoint(d, mx, 2));
  const r = trimAt(d, 'ln', items[0].id, { x: mx + 10, y: 0 }); assert.ok(r.ok); assert.equal(r.eqBroken, true);
});
t('par de valores: separa el separador de argumentos del dibujo', () => {
  assert.deepEqual(splitPair('3,-2', '.'), ['3', '-2']); assert.equal(splitPair('3;-2', '.'), null);
  assert.deepEqual(splitPair('2,5;-1', ','), ['2,5', '-1']); assert.equal(splitPair('2,5', ','), null); assert.equal(splitPair('3,-2', ','), null);
  assert.equal(splitPair('max(3,-2)', '.'), null);
});
t('dos distancias: una copia a cada lado, cada una con su cota; si una no cabe no se crea nada', () => {
  const d = newDoc(), items = rect(d), r = offsetElements(d, items, [5, -3]);
  assert.ok(r.ok, r.msg); assert.equal(r.made.length, 8); assert.equal(solve(d, []).ok, true);
  assert.deepEqual(master(d).map(([, k]) => k.v).sort(), [3, 5]);
  master(d).find(([, k]) => k.v === 3)[1].v = 7; assert.equal(solve(d, []).ok, true);
  exact(d, items, r.made.slice(0, 4), 5); exact(d, items, r.made.slice(4), 7);
  const e = newDoc(), its = rect(e), before = JSON.stringify(e.lines);
  assert.equal(offsetElements(e, its, [5, -25]).ok, false); assert.equal(JSON.stringify(e.lines), before);
  const c = newDoc(), ci = addCircle(c, addPoint(c, 0, 0), 10); assert.equal(offsetElements(c, [{ k: 'ci', id: ci }], [2, -2]).made.length, 2);
});
t('un dibujo sin indicador decimal pasa a punto sin cambiar lo que calculaban sus fórmulas', () => {
  const cv = (s) => convertExpr(s, null, '.');
  assert.equal(cv('0,5*2'), '0.5*2'); assert.equal(cv('max(1,5; 2)'), 'max(1.5, 2)'); assert.equal(cv('max(a, 0,5)'), 'max(a, 0.5)');
  assert.equal(cv('f("L",g9,0,0)'), 'f("L",g9, 0, 0)'); assert.equal(cv('f(0.7,0,0)'), 'f(0.7, 0, 0)');
  assert.equal(convertCalcText('$$f(x):\n  if x>1,5:\n    y:x\n  while y<9,5:\n    y:y+0,5\n  for i in 1..3:\n    y:y+i\n  return y*0,5$$', null, '.'), '$$f(x):\n  if x>1.5:\n    y:x\n  while y<9.5:\n    y:y+0.5\n  for i in 1..3:\n    y:y+i\n  return y*0.5$$');
  const d = newDoc(); assert.equal(d.decimal, '.'); delete d.decimal; requireDecimal(d); assert.equal(d.decimal, '.');
});
console.log(`offset: ${passed} ok`);
