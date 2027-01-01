// El modelo 3D en la hoja: la receta que va al núcleo, el orden de lectura y un volumen que llega después.
import assert from 'node:assert/strict';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { addCon } from '../src/model.js';
import { recompute, pruneFormulas, usesTextVars, textVars, renameTextVar, setDocDecimal } from '../src/params.js';
import { textValue, plainText } from '../src/text.js';
import { quitaVentana3d, receta3d, guarda3d, falla3d, conSalida3d, cuerpos3d, firma3d } from '../src/modelo3d.js';
import { ventanaCilindro } from './ayuda3d.mjs';
import { firmaDe } from '../src/nucleo3d.js';

const pi = Math.PI, cerca = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${m}: ${a} ≠ ${b}`);
const texto = (d, y, s) => { const id = nextId(d, 't'); d.texts[id] = { pt: addPoint(d, 0, y), h: 5, text: s }; return id; };
const ve = (d, id) => plainText(textValue(d, d.texts[id]));
const altura = (d, to) => { cuerpos3d(Object.values(d.models3d)[0])[0].to = to; };
const firma = (d) => textVars(d).cuerpos.get('Cilindro').firma;

// la receta: un círculo de 20 mm de radio y 80 mm de alto, en milímetros aunque el dibujo esté en pulgadas
for (const [mmu, R, A] of [[undefined, 20, 80], [25.4, 19.05, 76.2], [1000, 20, 80]]) {
  const d = newDoc(); if (mmu) d.mmu = mmu;
  ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 });
  const [m] = Object.values(d.models3d), r = receta3d(d, m, 'Cilindro', {});
  cerca(r.pasos[0].perfil.circulo[2], R, 'radio'); cerca(r.pasos[0].a, A, 'altura'); assert.equal(r.ver, 's2'); assert.ok(r.pasos[0].perfil.relleno);
}
{ // el volumen se lee debajo de la ventana, nunca encima; mientras no llega, «…» y no es un error
  const d = newDoc(), antes = texto(d, 200, '$a:Cilindro.vol$'), H = texto(d, 190, "$H:80'mm$");
  ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 }); altura(d, 'H');
  const masa = texto(d, -20, "$ρ:1'g/cm^3$ $M:ρ*Cilindro.vol=$"), sale = texto(d, -40, '$Cilindro.vol=$'), otra = texto(d, -60, '$Cilindro.area=$');
  let st = textVars(d);
  assert.ok(st.esperandoFem.has('M') && !st.errs.has('M') && !st.errs.has('Cilindro')); assert.match(ve(d, sale), /…/); assert.match(ve(d, masa), /…/);
  assert.match(st.errs.get('a'), /Cilindro/);
  const f80 = firma(d); guarda3d(f80, { dim: 3, vol: pi * 400 * 80, area: pi * 40 * 100 });
  st = textVars(d); cerca(st.vals['Cilindro.vol'].v, pi * 400 * 80 * 1e-9, 'volumen'); cerca(st.vals.M.v, pi * 400 * 80 * 1e-6, 'masa');
  assert.match(ve(d, sale), /100531/); assert.match(ve(d, otra), /12566/); assert.match(st.errs.get('a'), /más abajo/);
  // cambia la altura: lo anterior no sirve, y al volver no hace falta calcular
  d.texts[H].text = "$H:8'cm$"; assert.equal(firma(d), f80); // la misma medida, en otra unidad
  d.texts[H].text = "$H:60'mm$"; assert.notEqual(firma(d), f80); assert.match(ve(d, sale), /…/);
  d.texts[H].text = "$H:80'mm$"; assert.match(ve(d, sale), /100531/);
  // mover la ventana sin pasar por encima de H no cambia nada; encima de H, la altura no existe todavía
  const [v] = Object.values(d.windows3d); v.x = 30; v.camera = { g: 1 }; assert.equal(firma(d), f80);
  v.y = 300; assert.match(textVars(d).cuerpos.get('Cilindro').error, /H/); assert.match(ve(d, sale), /⚠/); v.y = 0;
  // un fallo del núcleo es un error con su motivo, y se puede quitar
  altura(d, '2*H'); falla3d(firma(d), 'El núcleo no pudo con este paso.'); assert.match(textVars(d).errs.get('Cilindro'), /no pudo/); assert.match(ve(d, sale), /⚠/);
  falla3d(firma(d), null); assert.match(ve(d, sale), /…/);
  // renombrar la variable y cambiar el separador decimal llegan a los pasos
  assert.ok(!renameTextVar(d, 'H', 'Alto').error); assert.equal(cuerpos3d(Object.values(d.models3d)[0])[0].to, '2*Alto');
  altura(d, '1.5*Alto'); setDocDecimal(d, ','); assert.equal(cuerpos3d(Object.values(d.models3d)[0])[0].to, '1,5*Alto'); assert.ok(textVars(d).cuerpos.get('Cilindro').receta);
}
{ // errores de las medidas y de los nombres
  const d = newDoc(); ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 });
  for (const [to, mal] of [['0', /cero/], ["3'kg", /longitud/], ['[1, 2]', /número/], ['zz', /zz/]]) { altura(d, to); assert.match(textVars(d).cuerpos.get('Cilindro').error, mal, to); }
  altura(d, '80');
  const n = ventanaCilindro(d, { x: 200, y: 0, w: 100, h: 80 }, (q) => textVars(d).names.has(q)), [, m2] = Object.values(d.models3d);
  assert.equal(cuerpos3d(m2)[0].body, 'Cilindro2'); cuerpos3d(m2)[0].body = 'Cilindro'; assert.match(textVars(d).errs.get('Cilindro'), /otro cuerpo/);
  quitaVentana3d(d, n); assert.equal(Object.keys(d.models3d).length, 1); quitaVentana3d(d, Object.keys(d.windows3d)[0]); assert.ok(!('models3d' in d) && !('windows3d' in d));
}
{ // renombrar la pieza llega a los textos que leen sus propiedades
  const d = newDoc(); ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 }); const t = texto(d, -40, '$Cilindro.vol=$ $q:2*Cilindro.area+Cilindro.vol$');
  assert.ok(!renameTextVar(d, 'Cilindro', 'Eje').error); assert.equal(d.texts[t].text, '$Eje.vol=$ $q:2*Eje.area+Eje.vol$');
}
{ // una cota que lee el volumen: la fórmula sobrevive a abrir el dibujo sin la pieza hecha, y toma el valor cuando llega
  const d = newDoc(); ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 }); altura(d, '81');
  const k = addCon(d, { t: 'DIST', refs: [addPoint(d, 0, -100), addPoint(d, 80, -100)], v: 80, name: 'D1', expr: "80+Cilindro.vol/1'mm^3/5000" });
  pruneFormulas(d); assert.ok(d.cons[k].expr); assert.ok(usesTextVars(d)); recompute(d); assert.equal(d.cons[k].v, 80);
  guarda3d(firma(d), { dim: 3, vol: 100000, area: 5 }); assert.ok(recompute(d).ok); cerca(d.cons[k].v, 100, 'cota');
  // la altura sale de otra cota: editarla no se bloquea mientras la pieza se calcula
  const k2 = addCon(d, { t: 'DIST', refs: [addPoint(d, 0, -150), addPoint(d, 40, -150)], v: 41, name: 'D2' }); altura(d, '2*D2');
  assert.ok(recompute(d).ok); cerca(d.cons[k].v, 100, 'cota en espera'); guarda3d(firma(d), { dim: 3, vol: 200000, area: 5 }); assert.ok(recompute(d).ok); cerca(d.cons[k].v, 120, 'cota en cadena');
  altura(d, 'D1'); assert.match(recompute(d).error, /D1 no puede usarse en su propia fórmula/); assert.ok(d.cons[k2]);
}
{ // una superficie no tiene volumen; el archivo guarda solo los números de lo que hay, y no cree un número imposible
  const d = newDoc(); ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 }); altura(d, '33'); const f = firma(d), sale = texto(d, -40, '$Cilindro.vol=$'), ar = texto(d, -60, '$Cilindro.area=$');
  const g = { ...d, salida3d: { [f]: { dim: 2, area: 500 } } }; assert.match(ve(g, sale), /⚠/); assert.match(ve(g, ar), /500/);
  assert.match(ve({ ...d, salida3d: { [f]: { dim: 3, vol: -5, area: 500 } } }, sale), /…/);
  assert.equal(conSalida3d(d, [f]), d); guarda3d(f, { dim: 3, vol: 7, area: 8, tri: 1 });
  assert.deepEqual(conSalida3d({ ...d, salida3d: { viejo: 1 } }, [f]).salida3d, { [f]: { dim: 3, vol: 7, area: 8 } }); assert.ok(!('salida3d' in conSalida3d({ ...d, salida3d: { viejo: 1 } }, [])));
  const otra = JSON.parse(JSON.stringify(conSalida3d(d, [f]))); assert.match(ve(otra, sale), /7/); // abierto en otro equipo
  assert.equal(f, firma3d(firmaDe(textVars(d).cuerpos.get('Cilindro').receta)));
}
// al cambiar una cota, la pieza cambia aunque nadie más en la hoja nombre lo que lee: por la cota, por un punto, y en los dos lados y el plano
for (const [f, antes, luego] of [['2*D1', 80, 120], ['P.x', 40, 60]]) for (const en of ['to', 'from', 'origen']) {
  const d = newDoc(), a = addPoint(d, 0, -100), b = addPoint(d, 40, -100); d.pts[b].name = 'P';
  const k = addCon(d, { t: 'DIST', refs: [a, b], v: 40, name: 'D1' }); ventanaCilindro(d, { x: 0, y: 0, w: 100, h: 80 });
  const m = Object.values(d.models3d)[0], p = cuerpos3d(m)[0]; if (en === 'origen') m.steps[0].plane.origin[2] = f; else p[en] = f; if (en === 'from') p.to = '500';
  const lee = () => { const x = textVars(d).cuerpos.get('Cilindro').receta.pasos[0]; return en === 'to' ? x.a : en === 'from' ? x.de : x.plano.o[2]; }, f0 = firma(d);
  cerca(lee(), antes, f + ' ' + en); d.cons[k].v = 60; d.pts[b].x = 60; cerca(lee(), luego, f + ' ' + en); assert.notEqual(firma(d), f0);
}
console.log('ok  modelo 3D en la hoja');
