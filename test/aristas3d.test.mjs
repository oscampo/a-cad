// Las aristas de una pieza como líneas fijas de otro croquis: acotar y relacionar con ellas, y que el croquis siga a la pieza.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addCon, addLine, addCircle, nextId, deleteItems } from '../src/model.js';
import { textVars } from '../src/params.js';
import { initSolver, solve } from '../src/solver.js';
import { agregaVentana3d, agregaExtrusion, conAristas, plano3d, quitaPaso3d, formulas3d, bordeDe } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara, resuelveCroquis } from '../src/croquis3d.js';
import { aristasDe, aristasUsadas, sinOciosas, fotosDe, cuidaAristas, esArista } from '../src/aristas3d.js';
await initSolver();
const cerca = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-5, `${m}: ${a} ≠ ${b}`), est = { color: 'auto', w: 1, ltype: 'continua' };
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const rect = (c, Q) => { const ps = Q.map(([x, y]) => addPoint(c, x, y)), ls = ps.map((p, i) => addLine(c, p, ps[(i + 1) % ps.length], est)), h = nextId(c, 'h'); c.hatches[h] = { ids: ls, kind: 'solid' }; return { h, ls, ps }; };
function hoja(Q = [[0, 0], [40, 0], [40, 20], [0, 20]]) {
  const d = newDoc(); texto(d, 99, '$H:10$'); const v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, 'frontal', '0'), q = rect(M.steps[0].doc, Q);
  agregaExtrusion(M, { body: 'Caja', sketch: s, region: q.h, to: 'H' }); const vars = () => textVars(d).ext3d.values().next().value;
  return { d, M, c: M.steps[0].doc, ...q, caja: M.steps[1], vars };
}
const encima = (H, plano = planoEnCara(H.d, H.M, H.caja, 's2.top', H.vars())) => { const id = agregaCroquis(H.d, H.M, plano, '0'), s = H.M.steps.find((p) => p.id === id); s.doc = conAristas(H.d, H.M, s, H.vars(), { todas: true }).d; return s; };
const resuelve = (H, s) => resuelveCroquis(H.d, conAristas(H.d, H.M, s, H.vars()).d, H.vars()), de = (c, k) => aristasDe(c).find(([, , e]) => e.de3d === k)?.[1];
{ // una cara de una caja da sus cuatro lados, sin repetir los del fondo, y nada más
  const H = hoja(), s = encima(H), as = aristasDe(s.doc); assert.equal(as.filter(([c]) => c === 'lines').length, 4); assert.equal(as.filter(([c]) => c === 'pts').length, 4); assert.ok(as.every(([, , e]) => e.de3d.endsWith('@top')));
  const n = Object.keys(s.doc.pts).length; assert.equal(Object.keys(conAristas(H.d, H.M, s, H.vars(), { todas: true }).d.pts).length, n); // otra vez: nada nuevo
  assert.equal(aristasDe(sinOciosas(s.doc)).length, 0); assert.equal(Object.keys(sinOciosas(s.doc).pts).length, 1); // sin usar no se guarda ninguna
}
{ // un círculo acotado a dos lados sigue a la pieza, y la pieza no se mueve
  const H = hoja(), s = encima(H), d = s.doc, l1 = de(d, `s2.${H.ls[1]}@top`), l2 = de(d, `s2.${H.ls[2]}@top`), o = addPoint(d, 30, 12), ci = addCircle(d, o, 3, est);
  addCon(d, { t: 'DISTPL', refs: [o, l1], v: 8 }); addCon(d, { t: 'DISTPL', refs: [o, l2], v: 5 }); addCon(d, { t: 'RAD', refs: [ci], v: 3 });
  s.doc = sinOciosas(d); assert.deepEqual(aristasDe(s.doc).map(([c]) => c).sort(), ['lines', 'lines', 'pts', 'pts', 'pts']);
  let r = resuelve(H, s); cerca(r.pts[o].x, 32, 'x'); cerca(r.pts[o].y, 15, 'y');
  H.c.pts[H.ps[1]].x = H.c.pts[H.ps[2]].x = 60; H.c.pts[H.ps[2]].y = H.c.pts[H.ps[3]].y = 35; r = resuelve(H, s); cerca(r.pts[o].x, 52, 'sigue x'); cerca(r.pts[o].y, 30, 'sigue y'); assert.equal(H.c.pts[H.ps[1]].x, 60);
  const antes = JSON.stringify(s.doc); resuelve(H, s); assert.equal(JSON.stringify(s.doc), antes); // leerlo no lo cambia
  // y la pieza que sale de él también la sigue
  const h = nextId(s.doc, 'h'); s.doc.hatches[h] = { ids: [ci], kind: 'solid' }; agregaExtrusion(H.M, { body: 'Tapon', sketch: s.id, region: h, to: '5' });
  const p = textVars(H.d).cuerpos.get('Tapon').receta.pasos[0].perfil.circulo; cerca(p[1][0], 52, 'pieza'); cerca(p[1][1], 30, 'pieza');
  assert.ok(formulas3d(H.M, H.M.steps.at(-1)).includes('H')); // depende de lo que mide la pieza de abajo
  // borrar la línea de la que sale la arista: se queda donde estaba y se avisa
  const L = H.ls[1]; H.c.hatches[H.h].ids = []; H.c.lines = {}; const q = rect(H.c, [[0, 0], [90, 0], [90, 9], [0, 9]]); H.c.hatches[H.h].ids = q.ls; const m = conAristas(H.d, H.M, s, H.vars()); assert.ok(m.malas > 0 && m.d.lines[l1].perdida, L); cerca(m.d.pts[m.d.lines[l1].a].x, 40, 'último lugar guardado');
}
{ // perpendicular, tangente e igual: lo que se mueve es lo nuevo
  const H = hoja([[0, 0], [40, 0], [40, 20], [0, 30]]), s = encima(H), d = s.doc, L = de(d, `s2.${H.ls[2]}@top`), a = addPoint(d, 10, 5), b = addPoint(d, 13, 15), m = addLine(d, a, b, est); addCon(d, { t: 'PERP', refs: [L, m] });
  const o = addPoint(d, 25, 12), ci = addCircle(d, o, 4, est); addCon(d, { t: 'TANLC', refs: [L, ci] }); addCon(d, { t: 'RAD', refs: [ci], v: 4 });
  const r = resuelve(H, s), u = (l) => { const A = r.pts[r.lines[l].a], B = r.pts[r.lines[l].b]; return [B.x - A.x, B.y - A.y, A]; }, [x1, y1, A] = u(L), [x2, y2] = u(m); cerca((x1 * x2 + y1 * y2) / Math.hypot(x1, y1), 0, 'perpendicular'); cerca(Math.abs((r.pts[o].x - A.x) * y1 - (r.pts[o].y - A.y) * x1) / Math.hypot(x1, y1), 4, 'tangente');
}
{ // un aro: de frente es un círculo cuyo radio no cede; de canto, un segmento; y su centro sirve siempre
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s0 = agregaCroquis(d, M, 'superior', '0'), c = M.steps[0].doc, cc = addCircle(c, addPoint(c, 5, 0), 20, est), h = nextId(c, 'h'); c.hatches[h] = { ids: [cc], kind: 'solid' }; agregaExtrusion(M, { body: 'Tubo', sketch: s0, region: h, to: '10' });
  const H = { d, M, caja: M.steps[1], vars: () => ({}) }, s = encima(H), e = s.doc, R = de(e, `s2.${cc}@top`); assert.equal(e.circles[R].r, 20);
  for (const r0 of [8, 30]) { const q = structuredClone(e), n = addCircle(q, addPoint(q, 3, 2), r0, est); addCon(q, { t: 'CONC', refs: [n, R] }); addCon(q, { t: 'EQR', refs: [n, R] }); assert.ok(solve(q, []).ok); cerca(q.circles[R].r, 20, 'el aro manda'); cerca(q.circles[n].r, 20, 'el nuevo se ajusta'); cerca(q.pts[q.circles[n].c].x, 5, 'concéntrico'); }
  const f = encima(H, 'frontal').doc, t = aristasDe(f).filter(([k]) => k === 'lines').map(([, , l]) => [f.pts[l.a], f.pts[l.b]].map((p) => `${p.x + 0},${p.y + 0}`).sort().join(' ')); assert.deepEqual(t.sort(), ['-15,0 25,0', '-15,10 25,10']);
}
{ // un arco, en los dos sentidos de dibujo: en contra del reloj, con su centro
  for (const vuelta of [1, -1]) {
    const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s0 = agregaCroquis(d, M, 'frontal', '0'), c = M.steps[0].doc, O = addPoint(c, 0, 0), a = addPoint(c, 10, 0), b = addPoint(c, -10, 0), ar = nextId(c, 'a'); c.arcs[ar] = { c: O, a, b, r: 10, ...est };
    const l = addLine(c, a, b, est), h = nextId(c, 'h'); c.hatches[h] = { ids: vuelta > 0 ? [ar, l] : [l, ar], kind: 'solid' }; agregaExtrusion(M, { body: 'Media', sketch: s0, region: h, to: '5' });
    // A 45° se conserva el centro, aunque el arco se proyectaría como elipse.
    const k = Math.SQRT1_2, sid = agregaCroquis(d, M, 'frontal', '0'), t = M.steps.find(p => p.id === sid);
    t.plane.y = [0, k, k];
    const e = conAristas(d, M, t, {}, { todas: true }).d;
    const centro = e.pts[de(e, `s2.${ar}@top:c`)];
    assert.ok(centro?.fixed);
    assert.equal(Object.keys(e.arcs).length, 0);
    cerca(centro.y, 5 * k, 'centro inclinado');
    quitaPaso3d(M, t.id);
    for (const cara of ['top', 'base']) { const s = encima({ d, M, caja: M.steps[1], vars: () => ({}) }, planoEnCara(d, M, M.steps[1], `s2.${cara}`, {})), e = s.doc, A = e.arcs[de(e, `s2.${ar}@${cara}`)], a0 = Math.atan2(e.pts[A.a].y - e.pts[A.c].y, e.pts[A.a].x - e.pts[A.c].x), a1 = Math.atan2(e.pts[A.b].y - e.pts[A.c].y, e.pts[A.b].x - e.pts[A.c].x); cerca(A.r, 10, 'radio'); const med = a0 + (((a1 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / 2; cerca(Math.sin(med), 1, `arco por arriba, ${cara}`); quitaPaso3d(M, s.id); }
  }
}
{ // el centro de un arco y el de un círculo sirven desde cualquier plano, también inclinado o de canto, donde la curva no se dibuja
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s0 = agregaCroquis(d, M, 'frontal', '0'), c = M.steps[0].doc, O = addPoint(c, 7, 3), a = addPoint(c, 17, 3), b = addPoint(c, -3, 3), ar = nextId(c, 'a'); c.arcs[ar] = { c: O, a, b, r: 10, ...est };
  const l = addLine(c, a, b, est), h = nextId(c, 'h'); c.hatches[h] = { ids: [ar, l], kind: 'solid' }; agregaExtrusion(M, { body: 'Media', sketch: s0, region: h, to: '5' });
  const ci = addCircle(c, addPoint(c, 40, 6), 4, est), h2 = nextId(c, 'h'); c.hatches[h2] = { ids: [ci], kind: 'solid' }; agregaExtrusion(M, { body: 'Eje', sketch: s0, region: h2, to: '5' });
  const H = { d, M, caja: M.steps[1], vars: () => ({}) }, pl = (y) => ({ origin: ['0', '0', '0'], x: [1, 0, 0], y });
  for (const [y, base, top] of [[[0, 0.6, 0.8], [1.8, 5.8], [3.6, 7.6]], [[0, 0, 1], [0, 5], [0, 5]]]) {
    const e = encima(H, pl(y)).doc; assert.equal(Object.keys(e.arcs).length, 0);
    for (const [q, x, ys] of [[`s2.${ar}`, 7, base], [`s3.${ci}`, 40, top]]) ['base', 'top'].forEach((ext, i) => { const P = e.pts[de(e, `${q}@${ext}:c`)]; assert.ok(P, `${q}@${ext} ${y}`); cerca(P.x, x, 'centro x'); cerca(P.y, ys[i], 'centro y'); });
    quitaPaso3d(M, M.steps.at(-1).id);
  }
  // acotado al centro y con el plano inclinado después: no se pierde
  const s = encima(H, 'frontal'), e = s.doc, C = de(e, `s2.${ar}@base:c`) ?? de(e, `s2.${ar}@top:c`), P = addPoint(e, 20, 20); addCon(e, { t: 'DISTH', refs: [C, P], v: 5 }); s.doc = sinOciosas(e); s.plane = pl([0, 0.6, 0.8]); const r = conAristas(d, M, s, {}); assert.equal(r.malas, 0); assert.ok(r.d.pts[C] && !r.d.pts[C].perdida);
}
{ // nadie las cambia: borrar, mover o soltar se repone; una copia es una línea normal
  const H = hoja(), d = encima(H).doc, f = fotosDe(d), L = de(d, `s2.${H.ls[0]}@top`), P = d.lines[L].a; assert.ok(esArista(d, L)); assert.equal(cuidaAristas(d, f), false);
  deleteItems(d, [{ k: 'ln', id: L }], { orphans: true }); d.pts[P].x += 5; assert.ok(cuidaAristas(d, f)); assert.equal(d.pts[P].x, f.pts[P].x); assert.ok(d.lines[L]); d.pts[P].fixed = false; assert.ok(cuidaAristas(d, f) && d.pts[P].fixed);
  const c = nextId(d, 'l'); d.lines[c] = { ...d.lines[L] }; assert.equal(cuidaAristas(d, f), false); assert.ok(!d.lines[c].de3d); assert.ok(aristasUsadas(d).has(P)); // la copia empieza en ese punto
}
{ // Al editar se pasa una copia del paso. No debe ver piezas posteriores.
  const H = hoja();
  agregaCroquis(H.d, H.M, 'frontal', '0');
  const anterior = H.M.steps.pop();
  H.M.steps.unshift(anterior);
  agregaCroquis(H.d, H.M, 'frontal', '0');
  const referencias = s => aristasDe(conAristas(H.d, H.M, { ...s }, H.vars(), { todas: true }).d);
  assert.equal(referencias(anterior).length, 0);
  assert.ok(referencias(H.M.steps.at(-1)).length);
}
{ // sin vueltas: una pieza no puede salir de un croquis que usa sus aristas
  const H = hoja(), s = encima(H), d = s.doc, L = de(d, `s2.${H.ls[0]}@top`), ci = addCircle(d, addPoint(d, 5, 5), 2, est); addCon(d, { t: 'TANLC', refs: [L, ci] }); s.plane = { origin: ['0', '0', '0'], x: [1, 0, 0], y: [0, 1, 0] };
  const h = nextId(d, 'h'); d.hatches[h] = { ids: [ci], kind: 'solid' }; H.caja.sketch = s.id; H.caja.region = h; assert.match(textVars(H.d).cuerpos.get('Caja').error, /sale de él mismo/);
}
{ // cuáles están en la cara y cuáles detrás: en una rampa, también con el croquis separado de la cara
  const H = hoja([[0, 0], [90, 0], [90, 20], [20, 80], [0, 80]]), L = H.ls[2]; for (const sep of ['0', '7', '-3']) {
    const s = encima(H, { ...planoEnCara(H.d, H.M, H.caja, `s2.${L}`, H.vars()), offset: sep }), r = conAristas(H.d, H.M, s, H.vars(), { todas: true }), q = [...r.cerca].map((id) => (r.d.lines[id] ?? r.d.pts[id]).de3d).sort();
    assert.deepEqual(q, [`s2.${L}@base`, `s2.${L}@top`, `s2.${H.ps[2]}`, `s2.${H.ps[2]}@base`, `s2.${H.ps[2]}@top`, `s2.${H.ps[3]}`, `s2.${H.ps[3]}@base`, `s2.${H.ps[3]}@top`].sort(), sep); assert.ok(aristasDe(r.d).length > q.length); quitaPaso3d(H.M, s.id);
  }
  assert.equal(bordeDe('s4.base|s4.c3'), 'Borde en base'); assert.equal(bordeDe('s4.c3|s4.top'), 'Borde en top'); assert.equal(bordeDe('s4.p3'), null);
}
{ // borrar la pieza no borra un croquis que solo usa sus aristas
  const H = hoja(), s = encima(H, 'frontal'), L = de(s.doc, `s2.${H.ls[0]}@base`), ci = addCircle(s.doc, addPoint(s.doc, 5, 5), 2, est); addCon(s.doc, { t: 'TANLC', refs: [L, ci] }); s.doc = sinOciosas(s.doc);
  quitaPaso3d(H.M, 's2'); assert.ok(H.M.steps.includes(s)); const r = conAristas(H.d, H.M, s, {}); assert.ok(r.malas > 0); assert.ok(resuelveCroquis(H.d, r.d, {})); assert.ok(plano3d(H.d, H.M, s, {}));
}
console.log('ok  aristas de otra pieza en un croquis');
