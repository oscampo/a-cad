// Los croquis de un modelo 3D: leen las variables de la hoja, se resuelven en una copia y se editan aparte.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addCon, nextId } from '../src/model.js';
import { textVars, recompute, renameTextVar, renameDim, setDocDecimal, conExternas, pruneFormulas, settle } from '../src/params.js';
import { initSolver, solve } from '../src/solver.js';
import { cuerpos3d, guarda3d, medidos3d , agregaVentana3d, agregaExtrusion, nombreCuerpo, quitaPaso3d } from '../src/modelo3d.js';
import { ventanaCilindro } from './ayuda3d.mjs';
import { resuelveCroquis, agregaCroquis, poneCroquis, externasDe, curvasDe, planoDe, baseDe, distanciaDe } from '../src/croquis3d.js';
import { ejesDe, DE_FRENTE, proyecta } from '../src/vista3d.js';
import { PLANOS } from '../src/solido.js';
await initSolver();

const cerca = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} ≠ ${b}`);
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const hoja = () => { const d = newDoc(); ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 }); return d; };
const modelo = (d) => Object.values(d.models3d)[0], croquis = (d) => modelo(d).steps[0].doc, diam = (d) => Object.values(croquis(d).cons)[0];
const cu = (d) => textVars(d).cuerpos.get('Cilindro'), radio = (d) => cu(d).receta.pasos[0].perfil.circulo[2];

{ // una cota de la hoja, usada como altura, cambia la pieza
  const d = hoja(), k = addCon(d, { t: 'DIST', refs: [addPoint(d, 0, -100), addPoint(d, 80, -100)], v: 80, name: 'Largo' });
  cuerpos3d(modelo(d))[0].to = 'Largo'; assert.equal(cu(d).receta.pasos[0].a, 80); d.cons[k].v = 50; assert.equal(cu(d).receta.pasos[0].a, 50);
}
for (const [f, r] of [['D1', 30], ['P.x', 30], ['R', 30]]) { // una cota o un punto de la hoja que solo nombra el croquis, también a través de un texto suyo
  const d = hoja(), a = addPoint(d, 0, -100), b = addPoint(d, 40, -100); d.pts[b].name = 'P'; const k = addCon(d, { t: 'DIST', refs: [a, b], v: 40, name: 'D1' });
  if (f === 'R') texto(croquis(d), 90, '$R:D1$'); diam(d).expr = f; cerca(radio(d), 20, f); d.cons[k].v = 60; d.pts[b].x = 60; cerca(radio(d), r, f);
}
{ // la cota del croquis lee una variable de la hoja, con su unidad; el dibujo guardado no cambia
  const d = hoja(), D = texto(d, 200, "$D:3'cm$"); diam(d).expr = '2*D'; const antes = JSON.stringify(croquis(d));
  cerca(radio(d), 30, 'radio'); d.texts[D].text = "$D:10'mm$"; cerca(radio(d), 10, 'radio'); assert.equal(JSON.stringify(croquis(d)), antes);
  assert.ok(!renameTextVar(d, 'D', 'Ancho').error); assert.equal(diam(d).expr, '2*Ancho'); cerca(radio(d), 10, 'radio');
  diam(d).expr = '1.5*Ancho'; setDocDecimal(d, ','); assert.equal(diam(d).expr, '1,5*Ancho'); assert.equal(croquis(d).decimal, ','); cerca(radio(d), 7.5, 'radio');
  d.texts[D].pt = addPoint(d, 0, -90); assert.match(cu(d).error, /Ancho/); // debajo de la ventana todavía no existe
}
{ // un nombre propio del croquis tapa al de la hoja, también al renombrar
  const d = hoja(), h = texto(d, 200, '$H:7$'), c = croquis(d); addCon(c, { t: 'DIST', refs: [addPoint(c, 0, 50), addPoint(c, 12, 50)], v: 12, name: 'H' }); diam(d).expr = '2*H';
  renameTextVar(d, 'H', 'Alto'); assert.equal(diam(d).expr, '2*H'); assert.ok(d.texts[h]);
}
{ // una cota de la hoja que lee la pieza no puede darle una medida, aunque sea a través del croquis
  const d = hoja(); diam(d).expr = 'D9'; addCon(d, { t: 'DIST', refs: [addPoint(d, 0, -100), addPoint(d, 80, -100)], v: 80, name: 'D9', expr: "80+Cilindro.vol/1'mm^3/5000" });
  assert.match(recompute(d).error, /D9 no puede usarse en su propia fórmula/);
  diam(d).expr = 'D9x'; assert.match(cu(d).error, /D9x/);
}
{ // medidas imposibles: el motivo se ve y la hoja sigue
  const d = hoja(); texto(d, 200, '$D:-4$'); diam(d).expr = 'D'; assert.match(cu(d).error, /mayor que cero/);
}
{ // dentro del croquis: la fórmula con una variable de la hoja no se pierde, y lo de la hoja que es geometría no se ve
  const d = hoja(); texto(d, 200, '$D:25$'); const ext = externasDe(textVars(d).ext3d.get(Object.keys(d.models3d)[0])), c = structuredClone(croquis(d)), k = Object.values(c.cons)[0];
  assert.ok('D' in ext && !Object.keys(ext).some((n) => /^p\d+\./.test(n)));
  k.expr = '2*D'; conExternas(ext, () => { assert.deepEqual(pruneFormulas(c), []); assert.ok(settle(c, solve, []).ok); }); cerca(Object.values(c.circles)[0].r, 25, 'radio');
  assert.equal(pruneFormulas(structuredClone(c)).length, 1); // sin la hoja, no existe
  // al aceptar con otro relleno, la pieza usa el nuevo
  c.hatches = { h77: { ids: Object.keys(c.circles), kind: 'solid' } }; poneCroquis(modelo(d), 's1', c); cerca(radio(d), 25, 'radio'); assert.equal(cuerpos3d(modelo(d))[0].region, 'h77');
}
{ // planos: nombre, distancia con fórmula, curvas en el espacio y la cámara que los mira de frente
  const d = hoja(); texto(d, 200, "$z0:2'cm$");
  for (const b of ['superior', 'frontal', 'lateral']) {
    const id = agregaCroquis(d, modelo(d), b, 'z0'), s = modelo(d).steps.find((p) => p.id === id); assert.equal(baseDe(s.plane), b); assert.equal(distanciaDe(s.plane), 'z0');
    s.doc.lines.l9 = { a: addPoint(s.doc, 1, 2), b: addPoint(s.doc, 3, 4) };
    const c = textVars(d).croquis.find((q) => q.id === id), [[p]] = curvasDe(c.doc, c.plano); assert.deepEqual(p, { superior: [1, 20, -2], frontal: [1, 2, 20], lateral: [20, 2, -1] }[b]);
    const R = ejesDe(DE_FRENTE[b]); for (let i = 0; i < 3; i++) { cerca(R[0][i], PLANOS[b].x[i], b); cerca(R[1][i], PLANOS[b].y[i], b); }
    const [u, v] = proyecta({ ...DE_FRENTE[b], r: 50, c: [0, 0, 0] }, 200, 100)(p); cerca(u, 101, b); cerca(v, 48, b);
  }
  assert.equal(new Set(modelo(d).steps.map((p) => p.id)).size, 5); assert.deepEqual(planoDe('frontal', '5').origin, ['0', '0', '5']);
  for (const [b, n] of [['frontal', 2], ['superior', 1], ['lateral', 0]]) { const { x, y } = PLANOS[b], z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; assert.deepEqual(z.map(Math.abs), [0, 1, 2].map((i) => +(i === n)), b); assert.equal(z[n], 1); } // crece hacia el eje positivo
  modelo(d).steps.at(-1).plane.origin[0] = "3'kg"; assert.match(textVars(d).croquis.at(-1).error, /longitud/);
}
{ // un worker recibe la pieza medida y no necesita resolver el croquis
  const d = hoja(); texto(d, -50, '$V:Cilindro.vol$'); guarda3d(cu(d).firma, { dim: 3, vol: 100, area: 5 });
  const w = { ...d, cuerpos3d: medidos3d(d, textVars(d).cuerpos) }; cerca(textVars(w).vals.V.v, 1e-7, 'volumen'); assert.ok(textVars({ ...d, cuerpos3d: {} }).esperandoFem.has('V'));
}
{ // extruir: con relleno da un sólido y sin él, una superficie; el nombre que se propone; quitar el croquis quita su pieza
  const d = newDoc(), v = agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }), m = modelo(d); assert.deepEqual(m.steps, []); assert.equal(textVars(d).cuerpos?.size ?? 0, 0); assert.ok(v in d.windows3d);
  const s = agregaCroquis(d, m, 'frontal', '0'), c = m.steps[0].doc, P = [[10, 0], [10, 10], [0, 10], [0, 0]].map(([x, y]) => addPoint(c, x, y));
  const lee = (n) => { const q = textVars(d).cuerpos.get(n); return q.error ?? q.receta.pasos[0].perfil; };
  c.lines = { l1: { a: P[1], b: P[2] }, l2: { a: P[1], b: P[0] }, l3: { a: P[2], b: P[3] }, l9: { a: P[3], b: P[1], ltype: 'constructiva' } }; // abierta, y la primera línea está en la mitad
  const e = agregaExtrusion(m, { body: nombreCuerpo(c, null, (n) => n === 'Superficie'), sketch: s, to: '5' }); assert.equal(m.steps[1].body, 'Superficie2');
  const q = lee('Superficie2'); assert.ok(!q.relleno); assert.deepEqual(q.lineas.map((l) => l[0]), ['l2', 'l1', 'l3']); for (let i = 1; i < 3; i++) assert.deepEqual(q.lineas[i][1], q.lineas[i - 1][2]);
  c.lines.l4 = { a: P[3], b: P[0] }; assert.equal(lee('Superficie2').lineas.length, 4); // cerrada, pero sin relleno: sigue siendo superficie
  delete c.lines.l1; delete c.lines.l4; assert.match(lee('Superficie2'), /una sola cadena/); delete c.lines.l3; assert.equal(lee('Superficie2').lineas.length, 1); delete c.lines.l2; assert.match(lee('Superficie2'), /no tiene líneas/);
  c.circles.c1 = { c: P[0], r: 4 }; assert.ok(lee('Superficie2').circulo); c.circles.c2 = { c: P[0], r: 2 }; assert.match(lee('Superficie2'), /una sola cadena/);
  c.hatches.h1 = { ids: ['c1', 'c2'], kind: 'solid' }; assert.equal(nombreCuerpo(c, 'h1'), 'Cilindro'); quitaPaso3d(m, e); assert.equal(m.steps.length, 1);
  agregaExtrusion(m, { body: 'Tubo', sketch: s, region: 'h1', to: '5' }); assert.equal(lee('Tubo').huecos.length, 1); quitaPaso3d(m, s); assert.equal(m.steps.length, 0);
}
{ // una unidad propia de la hoja también mide el croquis, aunque su fórmula no cambie
  const d = hoja(), u = texto(d, 200, "$1'paso:10'mm$"); diam(d).expr = "4'paso"; cerca(radio(d), 20, 'paso 10'); d.texts[u].text = "$1'paso:20'mm$"; cerca(radio(d), 40, 'paso 20'); d.texts[u].text = "$1'paso:10'mm$"; cerca(radio(d), 20, 'paso 10 otra vez');
}
{ // una pieza nunca toma el relleno de otra: sigue a uno nuevo solo si no hay duda
  const d = hoja(), m = modelo(d), c0 = croquis(d), [h1] = Object.keys(c0.hatches), [c1] = Object.keys(c0.circles); c0.circles.c90 = { c: addPoint(c0, 60, 0), r: 5 }; c0.hatches.h90 = { ids: ['c90'], kind: 'solid' };
  agregaExtrusion(m, { body: 'Pasador', sketch: 's1', region: 'h90', to: '80' }); const r = () => cuerpos3d(m).map((p) => p.region), pon = (f) => { const c = structuredClone(croquis(d)); f(c); poneCroquis(m, 's1', c); };
  pon((c) => { delete c.hatches[h1]; }); assert.deepEqual(r(), [h1, 'h90']); assert.match(cu(d).error, /ya no está/); assert.ok(textVars(d).cuerpos.get('Pasador').receta); // quedó sola la del pasador
  pon((c) => { c.hatches.h91 = { ids: [c1], kind: 'solid' }; }); assert.deepEqual(r(), ['h91', 'h90']); cerca(radio(d), 20, 'otra vez'); // se repone después
  pon((c) => { c.hatches = { h92: { ids: ['c90'], kind: 'solid' }, h93: { ids: [c1], kind: 'solid' } }; }); assert.deepEqual(r(), ['h93', 'h92']); // los dos a la vez: cada uno por su contorno
  pon((c) => { c.circles.c94 = { c: addPoint(c, 0, 90), r: 3 }; c.circles.c95 = { c: addPoint(c, 0, 99), r: 4 }; c.hatches = { h94: { ids: ['c94'] }, h95: { ids: ['c95'] } }; }); assert.deepEqual(r(), ['h93', 'h92']); // dos nuevos sin relación: hay que elegir
}
console.log('ok  croquis 3D');
