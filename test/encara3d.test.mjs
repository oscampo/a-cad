// Croquis dibujados sobre una cara plana de una pieza: dónde quedan, hacia dónde miran y qué pasa cuando la pieza cambia. Con el núcleo de verdad.
import assert from 'node:assert/strict';
import { calcula } from './compara3d.mjs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars, renameTextVar, setDocDecimal } from '../src/params.js';
import { agregaVentana3d, agregaExtrusion, guarda3d, quitaPaso3d, dependen3d, plano3d, cara3d, caraTxt } from '../src/modelo3d.js';
import { agregaCroquis, planoEnCara, distanciaDe } from '../src/croquis3d.js';
import { ejesDe, deFrente, DE_FRENTE } from '../src/vista3d.js';
const cerca = (a, b, m, e = 1e-6) => a.forEach((q, i) => assert.ok(Math.abs(q - b[i]) < e, `${m}: ${a} ≠ ${b}`));
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const perfil = (c, Q) => { const ps = Q.map(([x, y]) => addPoint(c, x, y)), ls = ps.map((p, i) => { const id = nextId(c, 'l'); c.lines[id] = { a: p, b: ps[(i + 1) % ps.length] }; return id; }), h = nextId(c, 'h'); c.hatches[h] = { ids: ls, kind: 'solid' }; return { h, ls, ps }; };
const disco = (c, x, y, r) => { const ci = nextId(c, 'c'), h = nextId(c, 'h'); c.circles[ci] = { c: addPoint(c, x, y), r }; c.hatches[h] = { ids: [ci], kind: 'solid' }; return h; };
const doc3 = (d, id) => Object.values(d.models3d)[0].steps.find((p) => p.id === id).doc, mide = async (d, n) => { const c = textVars(d).cuerpos.get(n); assert.ok(c.receta, c.error); const { v } = (await calcula(c.receta)).tri; return { center: [0, 1, 2].map((i) => { let a = Infinity, b = -a; for (let k = i; k < v.length; k += 3) { a = Math.min(a, v[k]); b = Math.max(b, v[k]); } return (a + b) / 2; }) }; }; // el centro de su caja
function hoja(Q = [[0, 0], [40, 0], [40, 20], [0, 20]], base = 'frontal', dist = '0', alto = '10') {
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, base, dist), q = perfil(M.steps[0].doc, Q);
  agregaExtrusion(M, { body: 'Caja', sketch: s, region: q.h, to: alto }); return { d, M, c: M.steps[0].doc, ...q, caja: M.steps[1] };
}
const enCara = ({ d, M, caja }, id) => agregaCroquis(d, M, planoEnCara(d, M, caja, id, {}));
{ // en cada cara de la caja, en los tres planos y para los dos sentidos de dibujo y de extrusión: un tapón de 2 de alto sale hacia afuera y se apoya en la cara
  const Q = [[5, 3], [45, 3], [45, 23], [5, 23]];
  for (const base of ['frontal', 'superior', 'lateral']) for (const P of [Q, [...Q].reverse()]) for (const alto of ['10', '-10']) {
    const H = hoja(P, base, '7', alto), cuerpo = (await mide(H.d, 'Caja')).center;
    for (const el of ['base', 'top', ...H.ls]) {
      const s = enCara(H, `s2.${el}`), pl = plano3d(H.d, H.M, H.M.steps.find((p) => p.id === s), {}), { puntos } = cara3d(H.d, H.M, H.caja, `s2.${el}`, {});
      const en = [0, 1].map((k) => puntos.reduce((t, p) => t + [pl.x, pl.y][k].reduce((a, e, i) => a + e * (p[i] - pl.o[i]), 0), 0) / puntos.length); // el centro de la cara, en su croquis
      const h = disco(doc3(H.d, s), ...en, 1); agregaExtrusion(H.M, { body: 'Tapon', sketch: s, region: h, to: '2' });
      const c = (await mide(H.d, 'Tapon')).center, cara = [0, 1, 2].map((i) => puntos.reduce((a, p) => a + p[i], 0) / puntos.length), n = cara.map((q, i) => q - cuerpo[i]), L = Math.hypot(...n);
      cerca(c, cara.map((q, i) => q + n[i] / L), `${base} ${alto} ${el}`, 0.03); quitaPaso3d(H.M, s); assert.equal(H.M.steps.length, 2);
    }
  }
}
{ // el croquis va con la pieza: cambia la altura y cambia el plano, sin el núcleo. El origen es el del modelo
  const H = hoja(); texto(H.d, 90, '$D:10$'); H.caja.to = '2*D'; const v = () => textVars(H.d).ext3d.values().next().value, s = agregaCroquis(H.d, H.M, planoEnCara(H.d, H.M, H.caja, 's2.top', v())), q = H.M.steps.find((p) => p.id === s);
  cerca(plano3d(H.d, H.M, q, v()).o, [0, 0, 20], 'altura'); agregaExtrusion(H.M, { body: 'Tapon', sketch: s, region: disco(q.doc, 10, 10, 3), to: '5' });
  const punta = agregaCroquis(H.d,H.M,planoEnCara(H.d,H.M,H.M.steps[3],'s4.top',v()));
  agregaExtrusion(H.M,{body:'Punta',sketch:punta,region:disco(H.M.steps[4].doc,10,10,1),to:'2'});
  cerca((await mide(H.d,'Punta')).center,[10,10,26],'dos croquis encadenados',0.03);
  const antes = textVars(H.d).cuerpos.get('Tapon').firma; assert.ok(!renameTextVar(H.d, 'D', 'Alto').error); assert.equal(H.caja.to, '2*Alto'); assert.equal(textVars(H.d).cuerpos.get('Tapon').firma, antes);
  H.caja.to = '3*Alto'; cerca((await mide(H.d, 'Tapon')).center, [10, 10, 32.5], 'sube con la pieza', 0.03);
  cerca((await mide(H.d,'Punta')).center,[10,10,36],'los dos siguen el cambio',0.03);
  q.plane.offset = 'Alto/2'; assert.equal(distanciaDe(q.plane), 'Alto/2'); cerca((await mide(H.d, 'Tapon')).center, [10, 10, 37.5], 'separado', 0.03); assert.ok(!renameTextVar(H.d, 'Alto', 'Hc').error); assert.equal(q.plane.offset, 'Hc/2');
}
{ // una cara inclinada, hasta cruzar la horizontal: los ejes del croquis no dan un salto
  const H = hoja([[0, 0], [40, 0], [40, 20], [0, 30]]), s = enCara(H, `s2.${H.ls[2]}`), q = H.M.steps.find((p) => p.id === s); let x0 = null;
  for (let y = 10; y <= 50; y += 1) { H.c.pts[H.ps[2]].y = y; const p = plano3d(H.d, H.M, q, {}), n = ejesDe(deFrente(p)); cerca([p.x[0] * p.y[0] + p.x[1] * p.y[1] + p.x[2] * p.y[2], Math.hypot(...p.x), Math.hypot(...p.y)], [0, 1, 1], 'ejes'); cerca(n[0], p.x, 'de frente'); if (x0) assert.ok(Math.hypot(...p.x.map((v, i) => v - x0[i])) < 0.1, `salto en ${y}`); x0 = p.x; }
}
{ // lo que no sirve se dice: caras curvas, la línea que ya no está, un croquis que sale de sí mismo
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), M = d.models3d[d.windows3d[v].model], s = agregaCroquis(d, M, 'superior', '0'); agregaExtrusion(M, { body: 'Tubo', sketch: s, region: disco(M.steps[0].doc, 0, 0, 5), to: '10' });
  assert.throws(() => planoEnCara(d, M, M.steps[1], `s2.${Object.keys(M.steps[0].doc.circles)[0]}`, {}), /curva/); const t = agregaCroquis(d, M, planoEnCara(d, M, M.steps[1], 's2.top', {})); cerca(plano3d(d, M, M.steps[2], {}).o, [0, 10, 0], 'disco'); assert.equal(caraTxt(M, M.steps[2].plane), 'cara Ext1.top de Tubo');
  M.steps[1].sketch = t; M.steps[1].region = disco(M.steps[2].doc, 0, 0, 2); assert.match(textVars(d).cuerpos.get('Tubo').error, /sale de él mismo/);
  const H = hoja(), c = enCara(H, `s2.${H.ls[1]}`), q = H.M.steps.find((p) => p.id === c); agregaExtrusion(H.M, { body: 'Tapon', sketch: c, region: disco(q.doc, 0, 5, 1), to: '2' });
  q.plane.face = 's2.l99'; assert.match(textVars(H.d).cuerpos.get('Tapon').error, /ya no está/);
  // y borrar la pieza se lleva el croquis de su cara y lo que sale de él
  assert.deepEqual([...dependen3d(H.M, 's1')], ['s2', 's3', 's4']); quitaPaso3d(H.M, 's2'); assert.deepEqual(H.M.steps.map((p) => p.id), ['s1']);
}
{ // un hueco del perfil mira hacia adentro; y cambiar la coma decimal cambia la separación
  const H = hoja(), g = perfil(H.c, [[10, 5], [20, 5], [20, 15], [10, 15]]); H.c.hatches[H.h].ids.push(...g.ls);
  assert.ok(textVars(H.d).cuerpos.get('Caja').receta.pasos[0].perfil.huecos?.length); const f = cara3d(H.d, H.M, H.caja, `s2.${g.ls[0]}`, {}); cerca(f.n, [0, 1, 0], 'hueco');
  const s = enCara(H, 's2.top'), q = H.M.steps.find((p) => p.id === s); q.plane.offset = '1.5'; setDocDecimal(H.d, ','); assert.equal(q.plane.offset, '1,5');
}
cerca(ejesDe(deFrente({ x: [1, 0, 0], y: [0, 0, -1] })).flat(), ejesDe(DE_FRENTE.superior).flat(), 'superior');
console.log('ok  croquis en una cara');
