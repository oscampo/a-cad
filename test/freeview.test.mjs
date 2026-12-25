// Interruptor «Puntos libres» (freeview.js): cuándo se recalcula, qué se marca y qué dice el botón
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCircle, addEllipse, addArc, addCon } from '../src/model.js';
import { circularArray, mirrorCopy } from '../src/edit.js';
import { initSolver, solve, finiteInactive, heldPoints, dofSteps } from '../src/solver.js';
import { freeContour, freeSummary, freeCategories, contourGdl, counts } from '../src/freedom.js';
import { freeSig, freeAuto, freeMarks, freeChip, gdlClash } from '../src/freeview.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const run = (d) => freeContour(d, { solve, finiteInactive, heldPoints });
const mk = () => { const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 40, 0), l = addLine(d, a, b, {}); d.pts[a].fixed = true; const h = addCon(d, { t: 'H', refs: [l] }), k = addCon(d, { t: 'DIST', refs: [a, b], v: 40 }); return { d, a, b, l, h, k }; };

t('la firma cambia con la geometría y las relaciones, no con la apariencia', () => {
  const { d, b, l, h, k } = mk(), s = freeSig(d);
  Object.assign(d.cons[k], { off: 5, lt: 0.3, th: 2, lbl: 'x', layer: 'y1' }); d.lines[l].color = '#f00'; d.lines[l].w = 3; d.showFree = true;
  assert.equal(freeSig(d), s);
  for (const f of [(e) => { e.pts[b].x += 1; }, (e) => { e.pts[b].fixed = true; }, (e) => { delete e.cons[h]; }, (e) => { e.cons[k].v = 41; }, (e) => { e.cons[k].ref = true; }, (e) => { e.lines[l].ltype = 'constructiva'; }]) {
    const e = structuredClone(d); f(e); assert.notEqual(freeSig(e), s, String(f));
  }
});
t('se calcula solo si el último cálculo fue rápido; sin medida, según el número de relaciones', () => {
  const { d } = mk();
  assert.ok(freeAuto(d, null)); assert.ok(freeAuto(d, 300)); assert.ok(!freeAuto(d, 301));
  for (let i = 0; i < 101; i++) d.cons['z' + i] = { t: 'H', refs: [] };
  assert.ok(!freeAuto(d, null)); assert.ok(freeAuto(d, 50), 'medido y rápido: solo');
});
t('marcas y texto: definido, con un punto libre, radio libre, sin fijar, viejo y sin resolver', () => {
  const { d, a, b, k } = mk(); let r = run(d), m = freeMarks(d, r, false);
  assert.equal(freeChip(r), 'Contorno definido'); assert.equal(m.free.size + m.gray.size, 0);
  delete d.cons[k]; r = run(d); m = freeMarks(d, r, false);
  assert.equal(freeChip(r), '1 de 2 puntos libres'); assert.deepEqual([...m.free], [b]);
  m = freeMarks(d, r, true); assert.equal(m.free.size, 0); assert.deepEqual([...m.gray].sort(), [a, b].sort(), 'viejo: todo el contorno en gris');
  assert.equal(freeChip(r, { stale: true }), 'Puntos libres: sin actualizar');
  assert.equal(freeMarks(d, { ok: false }, false).gray.size, 2); assert.match(freeChip({ ok: false }), /no resuelve/);
  const c = addPoint(d, 100, 0), ci = addCircle(d, c, 5, {}); d.pts[c].fixed = true; r = run(d);
  assert.equal(freeChip(r), '1 de 3 puntos libres · radios libres: 1'); assert.deepEqual(freeMarks(d, r, false).radii, [ci]);
});
t('sin nada fijo no dice «definido»', () => {
  const d = newDoc(), p = [[0, 0], [30, 0], [0, 20]].map(([x, y]) => addPoint(d, x, y)); p.forEach((q, i) => { addLine(d, q, p[(i + 1) % 3], {}); });
  addCon(d, { t: 'DIST', refs: [p[0], p[1]], v: 30 }); addCon(d, { t: 'DIST', refs: [p[0], p[2]], v: 20 }); addCon(d, { t: 'DIST', refs: [p[1], p[2]], v: Math.hypot(30, 20) });
  assert.equal(freeChip(run(d)), 'partes sin fijar: 1');
});
const G = (d) => { const b = JSON.stringify(d), v = contourGdl(d, { dofSteps }); assert.equal(JSON.stringify(d), b, 'no modifica el dibujo'); return v; };
t('grados de libertad: definido, sin cota, radio libre, y las constructivas no cuentan', () => {
  const { d, k } = mk(); assert.equal(G(d), 0); addLine(d, addPoint(d, 5, 5), addPoint(d, 9, 9), { ltype: 'constructiva' }); assert.equal(G(d), 0);
  delete d.cons[k]; assert.equal(G(d), 1); const c = addPoint(d, 100, 0); addCircle(d, c, 5, {}); assert.equal(G(d), 4); d.pts[c].fixed = true; assert.equal(G(d), 2);
  addCon(d, { t: 'V', refs: [Object.keys(d.lines)[0]] }); assert.equal(G(d), null, 'no resuelve');
});
// 6: el punto del semieje menor se desliza paralelo al mayor sin cambiar la forma (ellipseOf), y es un punto del contorno
t('elipse, arco de elipse y arco: 6, 8 y 5 libres', () => {
  const mkE = (arc) => { const d = newDoc(), c = addPoint(d, 3, 4), at = (t) => addPoint(d, 3 + 20 * Math.cos(t), 4 + 8 * Math.sin(t)); addEllipse(d, c, addPoint(d, 23, 4), addPoint(d, 3, 12), {}, ...(arc ? [at(0.4), at(1.9)] : [])); return d; };
  assert.equal(G(mkE(false)), 6); assert.equal(G(mkE(true)), 8);
  const d = newDoc(), c = addPoint(d, 0, 0); addArc(d, c, addPoint(d, 10, 0), addPoint(d, 0, 10), 10, {}); assert.equal(G(d), 5); d.pts[c].fixed = true; assert.equal(G(d), 3);
});
t('las copias ligadas no suman; las sueltas sí; y un eje móvil cuenta', () => {
  for (const [sim, link, eje, n] of [[0, 1, 0, 1], [1, 1, 0, 1], [0, 0, 0, 5], [1, 1, 1, 2]]) {
    const d = newDoc(), o = addPoint(d, 0, 0), q = addPoint(d, 0, 50), axis = addLine(d, o, q, { ltype: 'eje' }); d.pts[o].fixed = true; if (eje) addCon(d, { t: 'DIST', refs: [o, q], v: 50 }); else d.pts[q].fixed = true;
    const a = addPoint(d, 20, 5), b = addPoint(d, 30, 12), l = addLine(d, a, b, {}); // 3 cotas para 4 incógnitas: le falta 1
    for (const [x, y] of [[a, o], [a, q], [b, o]]) addCon(d, { t: 'DIST', refs: [x, y], v: Math.hypot(d.pts[x].x - d.pts[y].x, d.pts[x].y - d.pts[y].y) });
    const s = [{ k: 'ln', id: l }]; assert.ok((sim ? mirrorCopy(d, s, d.pts[o], d.pts[q], { axis }) : circularArray(d, s, { c: { x: 0, y: 0 }, cid: o, step: 1, n: 2, link: !!link })).ok);
    assert.equal(G(d), n, `sim ${sim} ligada ${link} eje móvil ${eje}`);
  }
});
t('engranaje y cremallera son una ecuación: el tren tiene 1, y 0 si algo lo traba', () => {
  const d = newDoc(), w = [0, 100, 200].map((x) => { const c = addPoint(d, x, 0), e = addPoint(d, x + 12, 16), l = addLine(d, c, e, {}); d.pts[c].fixed = true; addCon(d, { t: 'DIST', refs: [c, e], v: 20 }); return { e, l }; }), a = Math.atan2(16, 12);
  assert.equal(G(d), 3); const g = (i, j, r) => addCon(d, { t: 'GEAR', refs: [w[i].l, w[j].l], ratio: r, a0: [a, a], cur: [a, a] });
  g(0, 1, -2); assert.equal(G(d), 2); g(1, 2, -0.5); assert.equal(G(d), 1); const k = g(0, 2, 1); assert.equal(G(d), 1, 'un lazo compatible no resta de más'); d.cons[k].ratio = 3; assert.equal(G(d), 0, 'un lazo incompatible lo traba'); delete d.cons[k];
  const r1 = addPoint(d, 0, -30), r2 = addPoint(d, 90, -30), q = addPoint(d, 40, -30), t2 = addPoint(d, 40, -50); d.pts[r1].fixed = d.pts[r2].fixed = true; const riel = addLine(d, r1, r2, {}); addLine(d, q, t2, {}); addCon(d, { t: 'PONL', refs: [q, riel] }); addCon(d, { t: 'V', refs: [q, t2] }); addCon(d, { t: 'DIST', refs: [q, t2], v: 20 });
  assert.equal(G(d), 2); addCon(d, { t: 'RACK', refs: [w[0].l, q, riel], ratio: 20, a0: [a, 40], cur: [a, 40] }); assert.equal(G(d), 1); assert.ok(!gdlClash(run(d), 1), 'los puntos también ven el tren'); d.pts[q].fixed = true; assert.equal(G(d), 0); assert.ok(!gdlClash(run(d), 0));
});
t('el botón pone los grados primero y avisa si no concuerdan con los puntos', () => {
  const { d, k } = mk(); let r = run(d); assert.equal(freeChip(r, { gdl: 0 }), 'Contorno definido'); assert.equal(freeChip(r, { gdl: 2 }), '2 grados de libertad · revisar: no coinciden');
  delete d.cons[k]; r = run(d); assert.equal(freeChip(r, { gdl: G(d) }), '1 grado de libertad · 1 de 2 puntos libres'); assert.ok(gdlClash(r, 0)); assert.ok(!gdlClash(r, null));
  assert.equal(freeChip(r, { gdl: 1, stale: true }), '1 grado de libertad · Puntos libres: sin actualizar'); assert.equal(freeChip(r, { gdl: null }), '1 de 2 puntos libres');
  assert.match(freeSummary({ ...r, gdl: 1 }), /Grados de libertad del contorno: 1\.$/); assert.match(freeSummary({ ...r, gdl: 0, clash: true }), /no coinciden/);
});
t('puntos huérfanos: los que no son de nadie y no sujetan nada', () => {
  const orf = (d) => { const b = JSON.stringify(d), c = counts(d, { dofSteps }); assert.equal(JSON.stringify(d), b, 'no modifica el dibujo'); return c; }, ids = (d) => orf(d).orphans.map((o) => o.id).sort();
  const au = (d, x, y) => { const p = addPoint(d, x, y); d.pts[p].auto = true; return p; };
  const { d, a, b, l } = mk(); assert.deepEqual(orf(d), { gdl: 0, orphans: [] });
  const p = au(d, 60, 7), q = au(d, 80, 0), k = addCon(d, { t: 'DISTPL', refs: [p, l], v: 7 }); addCon(d, { t: 'MID', refs: [q, p, b] });
  assert.deepEqual(ids(d), [p, q].sort()); assert.equal(orf(d).gdl, 0);
  d.cons[k].ref = true; assert.ok(!ids(d).includes(p), 'una cota de referencia lo mide'); delete d.cons[k].ref;
  d.pts[p].auto = false; assert.ok(!ids(d).includes(p), 'uno puesto por el usuario no'); d.pts[p].auto = true;
  // un punto medio suelto que centra otra línea sí sujeta
  const e = structuredClone(d), c = au(e, 20, 0), u = addPoint(e, 10, 30), v = addPoint(e, 30, 30), m = addLine(e, u, v, {}); addCon(e, { t: 'H', refs: [m] }); addCon(e, { t: 'MID', refs: [c, a, b] }); addCon(e, { t: 'DIST', refs: [c, u], v: Math.hypot(10, 30) });
  assert.deepEqual(ids(e), [p, q].sort());
  const cat = freeCategories({ ...run(e), ...orf(e) }).find((x) => x.id === 'lost'); assert.equal(cat.items.length, 2);
  cat.fix.run(e); assert.ok(!e.pts[p] && !e.pts[q] && e.pts[c] && e.lines[m]); assert.deepEqual(ids(e), []);
  assert.equal(freeChip(run(d), { gdl: 0, orphans: 2 }), 'Contorno definido · 2 puntos huérfanos'); assert.match(freeSummary({ ...run(d), ...orf(d) }), /Puntos huérfanos: 2\./);
});
t('un punto auxiliar muy lejos no cambia los puntos libres, y el aviso no se calla', () => {
  const { d, b } = mk(), arc = addPoint(d, 40, 30), l2 = addLine(d, b, arc, {}); addCon(d, { t: 'V', refs: [l2] }); addCon(d, { t: 'DIST', refs: [b, arc], v: 30 });
  const q = addPoint(d, 1e6, 5); addCon(d, { t: 'DISTPL', refs: [q, l2], v: 1e6 - 40 }); const r = run(d); assert.deepEqual([r.points, r.unknown], [[], []]);
  const x = { ok: true, total: 4, points: [{ id: b }], radii: [], loose: [], unknown: [arc] }; assert.ok(gdlClash(x, 0)); assert.ok(!gdlClash({ ...x, points: [] }, 1), 'lo libre puede ser lo que no se comprobó');
});
console.log(`\n${passed} pruebas de puntos libres a la vista pasaron`);
