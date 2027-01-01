// Caras y aristas de una pieza en la hoja: de dónde sale su nombre, sus medidas en las fórmulas y qué pasa al cambiarles el nombre. Con el núcleo de verdad.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { textVars, sigueNombres3d, renameElement, renameTextVar } from '../src/params.js';
import { textValue, plainText } from '../src/text.js';
import { agregaVentana3d, agregaExtrusion, guarda3d, conSalida3d, medidos3d, partes3d, caras3d, fuente3d, salida3d } from '../src/modelo3d.js';
import { agregaCroquis } from '../src/croquis3d.js';
import { resuelve } from '../src/solido.js';
const OC = await iniciar();
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; }, ve = (d, id) => plainText(textValue(d, d.texts[id]));
const mide = (d) => { const c = textVars(d).cuerpos.get('Pieza'); assert.ok(c.receta, c.error); guarda3d(c.firma, resuelve(OC, c.receta)); return c; };
// un rectángulo de 40 × 20 y 10 de alto. juntos: las esquinas son un solo punto; si no, dos puntos en el mismo lugar
function hoja({ juntos = true, relleno = true } = {}) {
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), m = d.windows3d[v].model, M = d.models3d[m], s = agregaCroquis(d, M, 'frontal', '0'), c = M.steps[0].doc, Q = [[0, 0], [40, 0], [40, 20], [0, 20]];
  const ps = Q.map(([x, y]) => addPoint(c, x, y)), ls = Q.map((_, i) => { const id = nextId(c, 'l'), [x, y] = Q[(i + 1) % 4]; c.lines[id] = { a: ps[i], b: juntos ? ps[(i + 1) % 4] : addPoint(c, x, y) }; return id; });
  const h = nextId(c, 'h'); c.hatches[h] = { ids: ls, kind: 'solid' }; agregaExtrusion(M, { body: 'Pieza', sketch: s, region: relleno ? h : null, to: '10' });
  return { d, m, M, c, ps, ls, paso: M.steps[1] };
}
{ // los nombres salen del croquis, y los extremos son base y top
  const { d, c, ps, ls, M, paso } = hoja(); c.lines[ls[0]].name = 'Tejido'; c.pts[ps[1]].name = 'Filo';
  const a = texto(d, -20, '$Pieza.Tejido.area=$'), t = texto(d, -40, '$Pieza.top.area=$'), L = texto(d, -60, '$Pieza.Filo.L=$'), q = texto(d, -80, '$F:2*Pieza.Tejido.area$ $F=$'), no = texto(d, -100, '$Pieza.Otra.area=$'), v = texto(d, -120, '$Pieza.vol=$');
  assert.match(ve(d, a), /…/); assert.ok(textVars(d).esperandoFem.has('F') && !textVars(d).errs.has('F'));
  mide(d); assert.match(ve(d, a), /400/); assert.match(ve(d, t), /800/); assert.match(ve(d, L), /10/); assert.match(ve(d, q), /800/); assert.match(ve(d, no), /⚠/); assert.match(ve(d, v), /8000/);
  const cs = caras3d(M, paso, salida3d(d, textVars(d).cuerpos.get('Pieza').firma)); assert.equal(cs.length, 6); assert.ok(cs.every((x) => x.aristas.length === 4));
  const te = cs.find((x) => x.nombre === 'Tejido'); assert.equal(te.aristas.find((x) => x.nombre === 'Filo').con, `s2.${ls[1]}`); assert.equal(fuente3d(M, paso, te.id).id, ls[0]); assert.equal(fuente3d(M, paso, 's2.top'), null);
  // un worker de gráficas recibe las medidas; y el archivo las guarda
  const w = { ...d, cuerpos3d: medidos3d(d, textVars(d).cuerpos) }; assert.ok(Math.abs(textVars(w).vals['Pieza.Tejido.area'].v - 4e-4) < 1e-12);
  const g = conSalida3d(d, [textVars(d).cuerpos.get('Pieza').firma]); assert.ok(JSON.stringify(g.salida3d).length < 1200); assert.ok(!('names' in paso));
  // renombrar la pieza arrastra a sus caras
  assert.ok(!renameTextVar(d, 'Pieza', 'Caja').error); assert.equal(d.texts[a].text, '$Caja.Tejido.area=$'); assert.equal(d.texts[q].text, '$F:2*Caja.Tejido.area$ $F=$');
}
{ // cambiar un nombre: las fórmulas lo siguen, en la hoja y en los programas; quitarlo avisa
  const { d, m, c, ls, paso } = hoja(); c.lines[ls[0]].name = 'A'; c.lines[ls[1]].name = 'B';
  const t = texto(d, -20, '$Pieza.A.area=$ $Pieza.B.area=$ $Pieza.top.area+Pieza.area=$'), p = texto(d, -40, '%r:f(x)\nr:x*Pieza.A.area');
  assert.deepEqual(sigueNombres3d(d, m, () => { c.lines[ls[0]].name = 'B'; c.lines[ls[1]].name = 'A'; paso.names = { 's2.top': 'Tapa' }; }), []); // se intercambian
  assert.equal(d.texts[t].text, '$Pieza.B.area=$ $Pieza.A.area=$ $Pieza.Tapa.area+Pieza.area=$'); assert.match(d.texts[p].text, /Pieza\.B\.area/);
  sigueNombres3d(d, m, () => { delete paso.names; }); assert.match(d.texts[t].text, /Pieza\.top\.area/);
  assert.deepEqual(sigueNombres3d(d, m, () => renameElement(c, ls[0], '')), ['Pieza.B']); assert.match(ve(d, t), /⚠/);
}
{ // una arista entre dos caras lleva su nombre en el paso
  const { d, ls, paso } = hoja(); paso.names = { [`s2.${ls[0]}|s2.top`]: 'Borde' }; const t = texto(d, -20, '$Pieza.Borde.L=$'); mide(d); assert.match(ve(d, t), /40/);
}
{ // nombres que no sirven: repetidos, o los de la pieza. No dan un número de otra cosa
  const { d, c, ls, M, paso } = hoja(); c.lines[ls[0]].name = 'base'; c.lines[ls[1]].name = 'area'; const t = texto(d, -20, '$Pieza.base.area=$'), a = texto(d, -40, '$Pieza.area=$'); mide(d);
  assert.match(ve(d, t), /⚠/); assert.match(ve(d, a), /2800/); assert.equal(partes3d(M, paso).filter((x) => x.mal).length, 3);
}
{ // dos puntos en el mismo lugar son una sola arista, y manda el que tiene nombre
  const { d, c, ls } = hoja({ juntos: false }); const q = c.lines[ls[0]].b; c.pts[q].name = 'Filo'; const t = texto(d, -20, '$Pieza.Filo.L=$'); mide(d); assert.match(ve(d, t), /10/);
  assert.equal(Object.keys(salida3d(d, textVars(d).cuerpos.get('Pieza').firma).aristas).length, 12);
}
{ // una superficie no tiene base ni top
  const { d, c, ls, paso } = hoja({ relleno: false }); c.lines[ls[0]].name = 'Lado'; const t = texto(d, -20, '$Pieza.Lado.area=$'), b = texto(d, -40, '$Pieza.top.area=$'); mide(d); assert.match(ve(d, t), /400/); assert.match(ve(d, b), /⚠/); assert.equal(paso.region, null);
}
{ // otra variable de la misma fórmula también se renombra: «Pieza.Tejido.area» no la vuelve ilegible
  const { d, c, ls } = hoja(); c.lines[ls[0]].name = 'Tejido'; const D = texto(d, 190, "$D:3$"), t = texto(d, -20, '$q:2*D+Pieza.Tejido.area/Pieza.area$'); assert.ok(!renameTextVar(d, 'D', 'Diam').error); assert.equal(d.texts[t].text, '$q:2*Diam+Pieza.Tejido.area/Pieza.area$'); assert.equal(d.texts[D].text, '$Diam:3$');
}
console.log('ok  caras y aristas en la hoja');
