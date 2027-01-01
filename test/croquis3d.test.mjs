// Los croquis de un modelo 3D: leen las variables de la hoja, se resuelven en una copia y se editan aparte.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addCon, nextId } from '../src/model.js';
import { textVars, recompute, renameTextVar, renameDim, setDocDecimal, conExternas, pruneFormulas, settle } from '../src/params.js';
import { initSolver, solve } from '../src/solver.js';
import { agregaVentana3d, cuerpos3d, guarda3d, medidos3d } from '../src/modelo3d.js';
import { resuelveCroquis, agregaCroquis, poneCroquis, externasDe, curvasDe, planoDe, baseDe, distanciaDe } from '../src/croquis3d.js';
import { ejesDe, DE_FRENTE, proyecta } from '../src/vista3d.js';
import { PLANOS } from '../src/solido.js';
await initSolver();

const cerca = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} ≠ ${b}`);
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const hoja = () => { const d = newDoc(); agregaVentana3d(d, { x: 0, y: 0, w: 100, h: 80 }); return d; };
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
    const c = textVars(d).croquis.find((q) => q.id === id), [[p]] = curvasDe(c.doc, c.plano); assert.deepEqual(p, { superior: [1, 2, 20], frontal: [1, 20, 2], lateral: [20, 1, 2] }[b]);
    const R = ejesDe(DE_FRENTE[b]); for (let i = 0; i < 3; i++) { cerca(R[0][i], PLANOS[b].x[i], b); cerca(R[1][i], PLANOS[b].y[i], b); }
    const [u, v] = proyecta({ ...DE_FRENTE[b], r: 50, c: [0, 0, 0] }, 200, 100)(p); cerca(u, 101, b); cerca(v, 48, b);
  }
  assert.equal(new Set(modelo(d).steps.map((p) => p.id)).size, 5); assert.deepEqual(planoDe('frontal', '5').origin, ['0', '5', '0']);
  modelo(d).steps.at(-1).plane.origin[0] = "3'kg"; assert.match(textVars(d).croquis.at(-1).error, /longitud/);
}
{ // un worker recibe la pieza medida y no necesita resolver el croquis
  const d = hoja(); texto(d, -50, '$V:Cilindro.vol$'); guarda3d(cu(d).firma, { dim: 3, vol: 100, area: 5 });
  const w = { ...d, cuerpos3d: medidos3d(d, textVars(d).cuerpos) }; cerca(textVars(w).vals.V.v, 1e-7, 'volumen'); assert.ok(textVars({ ...d, cuerpos3d: {} }).esperandoFem.has('V'));
}
console.log('ok  croquis 3D');
