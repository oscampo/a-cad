import { evalExpr } from '../src/expr.js';
import { memberNames } from '../src/complete.js';
import { graphVarGroups } from '../src/graphs.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { motorFem, LAZO } from '../src/femmotor.js';
import { pausaFem } from '../src/femresult.js';
import { textValue } from '../src/text.js';
import { dataChanged } from '../src/datastore.js';
import { textVars } from '../src/params.js';
import { exportOnelab } from '../src/onelab.js';
import { guardarFem, firmaFem, leerFem } from '../src/femresult.js';
import { VERSION_MAPAS } from '../src/femmapa.js';

const ejemplo = nombre => JSON.parse(readFileSync(new URL('../ejemplos/' + nombre + '.acad', import.meta.url))).doc;
const preparar = doc => exportOnelab(doc, 'modelo', { resolver: true });
const d = ejemplo('placa-fem');
assert.equal(textVars(d).vals.S.pendienteFem, true);
assert.equal(textVars(d).esperaFem.size, 4);
assert.equal(textVars(d).errs.size, 0, 'esperar un resultado no es un error');
assert.ok(exportOnelab(d).pro, 'se puede exportar sin haber calculado');
const enviado = preparar(d), c = enviado.calculo;
assert.equal(c.dimension, 2);
assert.deepEqual(c.salidas.map(s => s.nm), ['r3_1', 'r3_2', 'r3_3', 'r4', 'r4x', 'r4y']);
const firma = firmaFem(enviado);
const guardar = valores => guardarFem(d, enviado, preparar(d), valores);
assert.throws(() => guardar({}), /inválido/);
const valores = { r3_1: 317.21, r3_2: 1.89, r3_3: 1.22, r4: 316.49, r4x: 216, r4y: -169.3 };
guardar(valores);
const st = textVars(d);
const evaluar = expr => evalExpr(expr, { vars: st.vals, allowMat: true, allowCplx: true });
assert.equal(evaluar('typeof(S)').str, 'FEMResult');
assert.equal(evaluar('isa(S;"FEMResult")').value, 1);
assert.equal(evaluar('S==1').value, 1);
assert.equal(evaluar('S+1').value, 2);
assert.deepEqual(evaluar('S.results').strs, ['σ', 'vm', 'σ_{T}', 'vm_{max}', 'u']);
assert.deepEqual(evaluar('fieldnames(S)').strs.sort(), ['error', 'results', 'vm_{max}', 'vm_{max}_x', 'vm_{max}_y', 'σ_{T}']);
assert.deepEqual(evaluar('fieldnames(m)').strs, Object.keys(st.vals.m.gen.f));
assert.deepEqual(evaluar('S.σ_{T}').mat, [[317210000], [1890000], [1220000]]);
assert.equal(evaluar('S.σ_{T}_(2)').value, 1890000);
assert.equal(evaluar('S.vm_{max}_x').value, 0.216);
assert.throws(() => evaluar('S.vm'), /«S.vm» es un mapa/);
assert.equal(st.vals['S.σ_{T}'].pu, 'MPa');
assert.ok(memberNames(st.vals, 'S').some(x => x.name === 'σ_{T}' && x.kind === 'attr'));
assert.ok(graphVarGroups(d).insts.find(x => x.name === 'S').vals.some(x => x.full === 'S.σ_{T}' && x.vec));
const nulo = structuredClone(enviado);
nulo.resultados[2].ceros.push(true);
assert.deepEqual(leerFem(nulo, d.salidaFem).gen.f['σ_{T}'].mat[3], [0]);
assert.equal(st.errs.size, 0);
assert.equal(st.vals.S.v, 1);
assert.equal(st.vals.Tension.v, 317210000);
assert.equal(st.vals['S.vm_{max}'].pu, 'MPa');
assert.equal(st.vals.Kt.v, 3.1721);
assert.equal(st.vals.VMmax.v, 316490000);
// Cambiar la presentación, incluso la posición de la propia fórmula, no cambia los cálculos.
d.pts.p92.x += 5;
d.texts.t93.color = '#112233';
assert.equal(firmaFem(preparar(d)), firma);
assert.equal(textVars(d).vals.Kt.v, 3.1721);
dataChanged(); // actualizar otro archivo de datos no cambia este modelo
assert.equal(textVars(d).vals.Kt.v, 3.1721);
d.texts.t93.text += '\n$Factor:2*Kt=$';
assert.equal(textVars(d).vals.Factor.v, 6.3442);
const reabierto = JSON.parse(JSON.stringify(d));
assert.equal(textVars(reabierto).vals.Kt.v, 3.1721);
assert.equal(textVars(reabierto).vals['S.vm_{max}'].pu, 'MPa');
reabierto.circles.c15.r *= 1.1;
assert.equal(textVars(reabierto).vals.Kt, undefined);
const incompleto = structuredClone(d);
delete incompleto.salidaFem.valores.r4;
assert.equal(textVars(incompleto).vals.S.pendienteFem, true);
assert.equal(firmaFem(preparar(incompleto)), firma);
const material = structuredClone(d);
const t = Object.values(material.texts).find(t => t.text.includes("70'GPa"));
t.text = t.text.replace("70'GPa", "75'GPa");
assert.equal(textVars(material).vals.Kt, undefined);
const datos = Object.values(d.texts).find(t => t.text.includes('$i:1$'));
datos.text = datos.text.replace('$i:1$', '$i:2$');
assert.equal(textVars(d).vals.Kt, undefined);
assert.throws(() => guardar(valores), /cambió/);
assert.match(preparar(d).pro, /p_1_d = \{75000000,/);
datos.text = datos.text.replace('$i:2$', '$i:indefinido$');
assert.throws(() => preparar(d), /indefinido/);
const grua = preparar(ejemplo('grua-onelab')).calculo;
assert.equal(grua.dimension, 1);
assert.equal(grua.salidas.find(s => s.nm === 'r5').unidad, 'N');
const micro = preparar(ejemplo('microcinta-onelab')).calculo;
assert.equal(micro.salidas[0].factor, 1e-12);
console.log('ok  femsolve: unidades, fórmulas, rango, invalidación, errores y metadatos de tres modelos');

// El cálculo se inicia tanto con «=» como sin él. Simular respuestas tardías,
// cancelación y errores sin depender de la descarga del binario WASM.
let doc = ejemplo('placa-fem');
const workers = [];
const motor = motorFem({
  documento: () => doc, ocupado: () => false, actualizar() {}, avisar() {},
  crear() {
    const w = { terminate() { this.stop = true; }, postMessage(datos) { this.datos = datos; } };
    workers.push(w);
    return w;
  }
});
const salida = doc.texts.t93;
salida.text = salida.text.replace('S:femsolve(m)=', 'S:femsolve(m)') + '\n$ok:S+1=$';
motor.revisar();
motor.revisar();
assert.equal(workers.length, 1);
const carga = Object.values(doc.texts).find(t => t.text.includes('$i:1$'));
carga.text = carga.text.replace('$i:1$', '$i:2$');
motor.revisar();
assert.ok(workers[0].stop);
assert.equal(workers.length, 2);
workers[0].onmessage({ data: { valores } });
assert.equal(doc.salidaFem, undefined);
workers[1].onmessage({ data: { error: 'Fallo de prueba' } });
assert.equal(textVars(doc).vals.S.v, 0);
assert.equal(textVars(doc).vals['S.error'].str, 'Fallo de prueba');
motor.revisar();
assert.equal(workers.length, 2);
carga.text = carga.text.replace('$i:2$', '$i:1$');
motor.revisar();
workers[2].onmessage({ data: { valores, metricas: { nodes: 1695, elements: 3220, time: 1.5 } } });
const v = textVars(doc).vals;
assert.equal(v.ok.v, 2);
assert.equal(v['S.nodes'].v, 1695);
assert.equal(v['S.elements'].v, 3220);
assert.equal(v['S.time'].v, 1.5);
assert.equal(v['S.time'].pu, 's');
doc = structuredClone(doc);
doc.pts.p92.x += 2;
motor.revisar();
assert.equal(workers.length, 3);
doc = ejemplo('grua-onelab');
motor.revisar();
assert.equal(workers.length, 3);
console.log('ok  femsolve automático: reutilización, respuesta obsoleta, fallo y reintento al cambiar el modelo');

// El orden de la lista no cambia lo que se lee, y un resultado pedido con una fórmula se lee con ella.
{
  const a = ejemplo('placa-fem'), m = Object.values(a.texts).find((t) => t.text.includes('FEModel('));
  m.text = m.text.replace('[σ; vm; σ_{T}; vm_{max}; u]', '[vm_{max}; σ_{T}; σ(A)]');
  const p = preparar(a); assert.deepEqual(p.calculo.salidas.map((s) => s.nm), ['r1', 'r1x', 'r1y', 'r2_1', 'r2_2', 'r2_3', 'r3_1', 'r3_2', 'r3_3']);
  guardarFem(a, p, preparar(a), { r1: 316.49, r1x: 216, r1y: -169.3, r2_1: 317.21, r2_2: 1.89, r2_3: 1.22, r3_1: 1, r3_2: 1, r3_3: 1 });
  const v = textVars(a).vals; assert.equal(v.Kt.v, 3.1721); assert.equal(v.VMmax.v, 316490000); assert.ok(!Object.keys(v.S.gen.f).some((k) => /^r\d/.test(k)));
  const q = (e) => evalExpr(e, { vars: v, allowMat: true }); assert.equal(q('S.σ(A)_(2)*2').value, 2e6); assert.equal(q('S.σ( A )').mat.length, 3);
  // un resultado con el nombre de un atributo propio
  const b = ejemplo('placa-fem'), n = Object.values(b.texts).find((t) => t.text.includes('FEModel(')); n.text = n.text.replaceAll('vm_{max}', 'time');
  assert.match(textVars(b).errs.get('S'), /«time» se llama como un atributo/);
}
// Al arrastrar vale lo último leído; al soltar se compara otra vez.
{
  const a = ejemplo('placa-fem'); guardarFem(a, preparar(a), preparar(a), valores); assert.equal(textVars(a).vals.Kt.v, 3.1721);
  let arrastra = true; pausaFem(() => arrastra);
  a.circles.c15.r *= 1.1; assert.equal(textVars(a).vals.Kt.v, 3.1721);
  arrastra = false; assert.equal(textVars(a).vals.Kt, undefined); pausaFem(() => false);
}
// «$S.vm_{max}=$» mientras se espera: «…», no ⚠
{ const a = ejemplo('placa-fem'), t = a.texts.t93; t.text += '\n$2*S.vm_{max}=$'; const s = textValue(a, t); assert.match(s, /…/); assert.ok(!s.includes('⚠'), s); }
// Una cota de la pieza que usa el resultado: se deshace, se dice y no vuelve a calcular.
{
  let a = ejemplo('placa-fem'), avisos = [], n = 0; const ws = [];
  const mot = motorFem({ documento: () => a, ocupado: () => false, actualizar() {}, avisar: (m) => avisos.push(m), crear() { const w = { terminate() {}, postMessage() {} }; ws.push(w); return w; },
    acomodar() { const antes = a.circles.c15.r; n++; a.circles.c15.r = antes * 1.05; return () => { a = structuredClone(a); a.circles.c15.r = antes; }; } });
  mot.revisar(); ws[0].onmessage({ data: { valores } });
  assert.equal(n, 1); assert.deepEqual(avisos, [LAZO]); assert.equal(textVars(a).vals['S.error'].str, LAZO); assert.equal(a.salidaFem, undefined);
  mot.revisar(); assert.equal(ws.length, 1);
}
console.log('ok  femsolve: nombres, lugar del máximo, pausa al arrastrar y cota que depende de su propio resultado');

// Cualquier paso, no solo Steady: Harmonic da complejos, Modes las frecuencias, Iterate las vueltas.
{
  const cambia = (paso, extra = '') => { const a = ejemplo('placa-fem'), t = Object.values(a.texts).find((x) => x.text.includes('FEModel(')); for (const x of Object.values(a.texts)) x.text = x.text.replace("$t:5'mm$", "$h:5'mm$").replaceAll('*t)', '*h)'); if (extra) t.text = t.text.replace(...extra); /* t es el tiempo */ t.text = t.text.replace('Steady(Ec)', paso); return a; };
  const lee = (a, da) => { assert.deepEqual([...textVars(a).errs.values()], []); const p = preparar(a); guardarFem(a, p, preparar(a), Object.fromEntries(p.calculo.salidas.map((s, i) => [s.nm, da(s, i)]))); return [textVars(a).vals, p]; };
  const masa = ['== int_(Der)', "+int_(Placa) (2700'(kg/m^3)*h*deriv(u; t; 2)·w) == int_(Der)"];
  let [v, p] = lee(cambia("Harmonic(Ec; 50'Hz)", masa), (s) => (s.cx ? [3, 4] : 5));
  assert.equal(p.calculo.tipo, 'Harmonic'); assert.ok(p.calculo.salidas.some((s) => s.cx));
  const z = v.S.gen.f['σ_{T}']; assert.deepEqual(z.mat[0], [3e6]); assert.deepEqual(z.mi[0], [4e6]);
  [v, p] = lee(cambia('Iterate(Steady(Ec); 1e-6; 20)'), (s) => (s.prop === 'fallas' ? 0 : 7));
  assert.equal(v.S.gen.f.iterations.v, 7);
  [v, p] = lee(cambia("Transient(Ec; [0; 1's]; 0.1's)", masa), () => 9); assert.equal(v['S.vm_{max}'].v, 9e6);
  const m = cambia('Modes(Ec; 3)', ["== int_(Der) (p^T*w*h)", "+int_(Placa) (2700'(kg/m^3)*h*deriv(u; t; 2)·w) == 0"]);
  m.texts.t93.text = '$S:femsolve(m)$';
  [v, p] = lee(m, (s, i) => 100 * (i + 1)); assert.deepEqual(v.S.gen.f.freq.mat, [[100], [200], [300]]); assert.equal(v.S.gen.f.freq.pu, 'Hz'); assert.ok(p.mas.some(([n]) => n === 'eigen.par'));
}
console.log('ok  femsolve: Harmonic, Transient, Modes e Iterate');

// El residuo de GetDP delata un sistema sin apoyos, sin confundirlo con una iteración que ya converge.
{
  const { vigilaResiduo } = await import('../src/femworker.js');
  const v = (...l) => { const x = vigilaResiduo(); for (const [k, r] of l) x.mira(`Info    :   ${k} KSP Residual norm ${r}`); return x.malo(); };
  assert.equal(v([0, '1.178e+04'], [1, '3.06e-09']), false);
  assert.equal(v([0, '1.178e+04'], [1, '1.45e+05']), true);
  assert.equal(v([0, '1.178e+04'], [1, 'nan']), true);
  assert.equal(v([0, '1e+04'], [1, '1e-09'], [0, '1e-08'], [1, '1e-09']), false); // última vuelta de Iterate
  assert.equal(v([0, '0'], [1, '0']), false); // sin carga
}
console.log('ok  femsolve: sistema sin solución única');

// Tras abrir un .acad de la versión 2, solo los mapas lineales se regeneran.
for (const nombre of ['grua-1d', 'placa-fem']) {
  const a = ejemplo(nombre), datos = preparar(a), ws = [];
  const valores = Object.fromEntries(datos.calculo.salidas.map(s => [s.nm, 1]));
  guardarFem(a, datos, datos, valores, {}, { version: 2, campos: {} });
  const abierto = JSON.parse(JSON.stringify(a));
  const mot = motorFem({ documento: () => abierto, ocupado: () => false, actualizar() {}, avisar: assert.fail,
    crear() { const w = { terminate() {}, postMessage() {} }; ws.push(w); return w; } });
  mot.revisar();
  assert.equal(ws.length, nombre === 'grua-1d' ? 1 : 0);
  if (ws.length) {
    ws[0].onmessage({ data: { valores, mapas: { version: VERSION_MAPAS, campos: {} } } });
    mot.revisar();
    assert.equal(ws.length, 1, 'el mapa actualizado se reutiliza');
  }
}

// Un aviso del motor se muestra, y la solución se guarda igual.
{
  const a = ejemplo('placa-fem'), avisos = []; let w, valores;
  motorFem({ documento: () => a, ocupado: () => false, actualizar() {}, avisar: (m) => avisos.push(m), crear: () => (w = { terminate() {}, postMessage(p) { valores = Object.fromEntries(p.calculo.salidas.map((x) => [x.nm, 1])); } }) }).revisar();
  w.onmessage({ data: { valores, aviso: 'usa más elementos' } });
  assert.deepEqual(avisos, ['usa más elementos']); assert.equal(textVars(a).vals.S.v, 1);
}

// Dos firmas, tres llamadas. El segundo worker solo nace al terminar el primero.
{
  let a = ejemplo('placa-fem');
  const texto = a.texts.t93.text;
  const otra = '$m2:FEModel(Steady(Ec); [c1; c2]; [vm_{max}]; 1/2)$\n$S2:femsolve(m2)=$';
  a.texts.t93.text += '\n' + otra + '\n$S3:femsolve(m)=$';
  const ws = [];
  const mot = motorFem({ documento: () => a, ocupado: () => false, actualizar() {}, avisar() {},
    crear() {
      assert.ok(ws.every(w => w.stop));
      const w = { terminate() { this.stop = true; }, postMessage(p) { this.modelo = p.calculo.modelo; } };
      ws.push(w); return w;
    } });
  mot.revisar(); mot.revisar();
  assert.equal(ws.length, 1);
  ws[0].onmessage({ data: { valores } });
  await new Promise(r => setTimeout(r, 220));
  assert.deepEqual(ws.map(w => w.modelo), ['m', 'm2']);
  ws[1].onmessage({ data: { valores: { r1: 123, r1x: 1, r1y: 2 } } });
  a = JSON.parse(JSON.stringify(a));
  mot.revisar();
  assert.equal(ws.length, 2);
  assert.equal(textVars(a).vals['S2.vm_{max}'].v, 123e6);
  assert.equal(textVars(a).vals['S3.vm_{max}'].v, textVars(a).vals['S.vm_{max}'].v);
  a.texts.t93.text = texto;
  mot.revisar();
  assert.equal(a.salidasFem, undefined);
  assert.ok(a.salidaFem);
  assert.equal(ws.length, 2);
  a.texts.t93.text = '';
  mot.revisar();
  assert.equal(a.salidaFem, undefined);
  a.texts.t93.text = texto + '\n' + otra;
  mot.revisar();
  ws[2].onmessage({ data: { error: 'Fallo de un caso' } });
  mot.revisar();
  assert.equal(ws[3].modelo, 'm2');
  ws[3].onmessage({ data: { valores: { r1: 123, r1x: 1, r1y: 2 } } });
  mot.revisar();
  assert.equal(textVars(a).vals.S.v, 0);
  assert.equal(textVars(a).vals.S2.v, 1);
}

// La geometría generada distingue las mallas, sin invalidar la solución anterior.
{
  const a = ejemplo('placa-fem'), p = preparar(a);
  a.texts.t93.text += "\n$M1:Mesh([Placa; T]; [5'mm; 0.2'mm])$\n$S2:femsolve(m; M1)=$\n$S3:femsolve(m; M1)=$";
  const st = textVars(a);
  assert.equal(st.errs.size, 0);
  assert.equal(st.solicitudes.size, 2);
  const [normal, fina] = st.solicitudes.values();
  assert.equal(firmaFem(normal), firmaFem(p));
  assert.notEqual(firmaFem(normal), firmaFem(fina));
  assert.match(fina.geo, /MeshSize .*0\.005/);
  assert.match(fina.geo, /0\.0002.*Sqrt/);
  assert.equal(fina.pro, normal.pro);
}
function conMesh(nombre, regla) {
  const a = ejemplo(nombre), t = Object.values(a.texts).find(t => t.text.includes('S:femsolve(m)'));
  t.text = t.text.replace('$S:femsolve(m)', '$M1:Mesh(' + regla + ')$\n$S:femsolve(m; M1)');
  return a;
}
for (const [regla, re] of [['Barras; 5', /longitud positiva/], ['Barras; Divisions(1.5)', /entero positivo/],
  ["Barras; Divisions(5'mm)", /entero positivo/], ['BA; Divisions(2)', /sueltos de lado/], ["Barras; 2'mm", /sueltos de lado/]]) {
  const st = textVars(conMesh('grua-1d', regla));
  assert.equal(st.solicitudes.size, 0);
  assert.match([...st.errs.values()].join(), re);
}
{
  const a = conMesh('placa-fem', "Placa; 0.1'mm");
  let aviso, creado = false;
  motorFem({ documento: () => a, ocupado: () => false, actualizar() {}, avisar() {},
    confirmar(n, estimado) { aviso = estimado && n; return false; }, crear() { creado = true; } }).revisar();
  assert.ok(aviso > 30000);
  assert.equal(creado, false);
  assert.match(textVars(a).vals['S.error'].str, /cancelado/);
}

// Una línea con incógnita escalar admite divisiones. El segundo control se
// activa si Gmsh produce más elementos de los que se estimaron.
{
  const { newDoc, addPoint, addLine, addText } = await import('../src/model.js');
  const a = newDoc(), inicio = addPoint(a, 0, 0), fin = addPoint(a, 1000, 0);
  a.pts[inicio].name = 'Inicio'; a.pts[fin].name = 'Fin';
  addLine(a, inicio, fin, { name: 'Tramo' });
  addText(a, addPoint(a, 0, -10), ["R_a:1000'N", "P:1'N", "u:UnknownFun(Tramo; 1'mm)", 'w:TestFun(u)',
    'Ec::int_(Tramo) (R_a*grad(u)·grad(w)) == P*w(Fin)', 'c1::u(Inicio)==0',
    'm:FEModel(Steady(Ec); [c1]; [u(Fin)])', 'n1:20', 'M1:Mesh(Tramo; Divisions(n1))', 'S:femsolve(m; M1)=']
    .map(q => '$' + q + '$').join('\n'), {});
  const st = textVars(a);
  assert.equal(st.errs.size, 0, [...st.errs.values()].join());
  const [p] = st.solicitudes.values();
  assert.match(p.geo, /Transfinite Curve \{1\} = 21;/);
  const mensajes = [], w = { postMessage(q) { mensajes.push(q); }, terminate() {} };
  motorFem({ documento: () => a, ocupado: () => false, actualizar() {}, avisar() {}, crear: () => w,
    confirmar(n, estimado) { return n === 31000 && !estimado; } }).revisar();
  w.onmessage({ data: { elementos: 31000 } });
  assert.deepEqual(mensajes[1], { continuar: true });
  w.onmessage({ data: { valores: { r1: 1 } } });
  assert.equal(textVars(a).vals.S.v, 1);
}

// Un error transitorio impide identificar la firma, pero no equivale a borrar la solicitud.
{
  const a = ejemplo('grua-1d'), p = preparar(a);
  const v = Object.fromEntries(p.calculo.salidas.map(s => [s.nm, 1]));
  guardarFem(a, p, p, v, {}, { version: VERSION_MAPAS, campos: {} });
  const t = Object.values(a.texts).find(x => x.text.includes('m:FEModel(')), original = t.text;
  const mot = motorFem({ documento: () => a, ocupado: () => false, actualizar() {}, avisar: assert.fail, crear: assert.fail });
  t.text = original.replace('m:FEModel(', 'm:FEModell(');
  mot.revisar();
  assert.equal(a.salidaFem?.firma, firmaFem(p));
  const copia = { ...a };
  const { depurarFem } = await import('../src/femresult.js');
  depurarFem(copia, textVars(a));
  assert.equal(copia.salidaFem?.firma, firmaFem(p));
  t.text = original;
  mot.revisar();
  assert.equal(textVars(a).vals.S.v, 1);
}

// Conteos de referencia medidos con Gmsh. Afinar un borde no afina toda la superficie.
{
  const micro = ejemplo('microcinta-onelab');
  micro.texts.t37.text += "\n$M1:Mesh([Aire; Sustrato; Linea]; [0.4'mm; 0.24'mm; 0.01'mm])$\n$S:femsolve(m; M1)=$";
  for (const [a, real] of [[micro, 21165], [ejemplo('placa-fem'), 3220], [conMesh('placa-fem', "Der; 1'mm"), 12916]]) {
    const [p] = textVars(a).solicitudes.values();
    assert.ok(p.estimacion > real / 2 && p.estimacion < Math.min(30000, real * 2), String(p.estimacion));
  }
  const a = conMesh('placa-fem', "Placa; 0.01'mm");
  let avisos = 0, visible, creado = 0;
  const w = { postMessage() {}, terminate() {} };
  const motor = motorFem({ documento: () => a, ocupado: () => false, actualizar() {}, avisar() {},
    mostrarReintento(v) { visible = v; }, confirmar() { return ++avisos > 1; }, crear() { creado++; return w; } });
  motor.revisar(); motor.revisar();
  assert.equal(avisos, 1);
  assert.equal(visible, true);
  motor.reintentar();
  assert.equal(creado, 1);
  assert.equal(visible, false);
  w.onmessage({ data: { valores } });
  assert.equal(textVars(a).vals.S.v, 1);
}
{
  const { ajustarGraficosFem, guardarConCuota, salidasFem } = await import('../src/femresult.js');
  const caso = n => ({ firma: String(n), valores: { r1: n }, mapas: { version: VERSION_MAPAS, campos: {}, malla: { xy: 'x'.repeat(400) }, red: { xy: 'y'.repeat(300) } } });
  const a = { salidaFem: caso(2), salidasFem: [caso(1)] }, b = { ...a };
  ajustarGraficosFem(b, 1300);
  assert.ok(b.salidaFem.mapas.red);
  assert.equal(b.salidasFem[0].mapas.sinRed, true);
  assert.ok(b.salidasFem[0].mapas.malla);
  ajustarGraficosFem(b, 650);
  assert.ok(b.salidaFem.mapas.malla);
  assert.equal(b.salidasFem[0].mapas.sinMapas, true);
  assert.equal(b.salidaFem.mapas.sinRed, true);
  const copias = [];
  guardarConCuota(a, JSON.stringify(a), s => {
    copias.push(salidasFem(JSON.parse(s)));
    if (s.length > 500) throw new DOMException('lleno', 'QuotaExceededError');
  });
  assert.equal(copias.length, 3);
  assert.ok(copias[1].every(s => s.mapas.sinRed && s.mapas.malla));
  assert.ok(copias[2].every(s => s.mapas.sinMapas && s.mapas.version === VERSION_MAPAS));
  for (const c of copias) assert.deepEqual(c.map(s => s.valores.r1), [2, 1]);
  assert.ok(salidasFem(a).every(s => s.mapas.red), 'el autoguardado no toca el original');
}

// Recuperar los gráficos omitidos es voluntario. La firma sigue siendo válida para los números.
{
  const a = ejemplo('placa-fem');
  a.texts.t93.text += "\n$M1:Mesh(Placa; 2'mm)$\n$S2:femsolve(m; M1)=$\n$M2:Mesh(Placa; 3'mm)$\n$S3:femsolve(m; M2)=$";
  const [p, q, completo] = textVars(a).solicitudes.values();
  const mapas = { version: VERSION_MAPAS, campos: {}, red: { n: 3 } };
  for (const [d, m] of [[p, { sinRed: true }], [q, { sinMapas: true }], [completo, mapas]])
    guardarFem(a, d, d, valores, {}, { version: VERSION_MAPAS, campos: {}, ...m });
  const doc = JSON.parse(JSON.stringify(a)), ws = [];
  let visible;
  const motor = motorFem({ documento: () => doc, ocupado: () => false, actualizar() {}, avisar() {},
    mostrarReintento(v) { visible = v; }, crear() {
      const w = { postMessage(d) { this.geo = d.geo; }, terminate() { this.stop = true; } };
      ws.push(w); return w;
    } });
  motor.revisar();
  assert.equal(visible, true);
  assert.equal(ws.length, 0);
  motor.reintentar(); motor.reintentar();
  assert.equal(visible, false);
  assert.equal(ws.length, 1);
  assert.equal(ws[0].geo, p.geo);
  assert.equal(textVars(doc).vals.S.v, 1);
  ws[0].onmessage({ data: { valores, mapas } });
  motor.revisar();
  assert.ok(ws[0].stop);
  assert.equal(ws[1].geo, q.geo);
  ws[1].onmessage({ data: { error: 'Fallo temporal' } });
  motor.revisar();
  assert.equal(visible, true);
  assert.equal(ws.length, 2);
  assert.equal(textVars(doc).vals.S2.v, 1);
  motor.reintentar();
  assert.equal(ws[2].geo, q.geo);
  ws[2].onmessage({ data: { valores, mapas } });
  motor.revisar();
  assert.equal(visible, false);
  assert.equal(ws.length, 3);
  assert.equal(textVars(doc).vals.S2.gen.mesh.n, 3);
}

// Los nombres con subíndice entre llaves valen también para la incógnita y la solución.
{
  const { exprRefs } = await import('../src/expr.js');
  assert.deepEqual(exprRefs('S_{f}.vm+norm(S_{2}.u_{g})'), ['S_{f}.vm', 'S_{2}.u_{g}']);
  const a = ejemplo('grua-1d');
  for (const t of Object.values(a.texts)) t.text = t.text.replace(/\$[^$]*\$/g, q => q.replace(/(?<![\p{L}\p{N}_.])u(?![\p{L}\p{N}])/gu, 'u_{g}').replace(/(?<=S\.)u(?![\p{L}\p{N}])/gu, 'u_{g}'));
  a.texts.otra = { ...Object.values(a.texts)[0], text: '$otra::q_{h}+1 == 0$' }; // una ecuación ajena al modelo
  const p = preparar(a);
  assert.ok(p.calculo.salidas.length);
  assert.ok(Object.values(a.texts).some(t => t.text.includes('u_{g}:UnknownFun')));
}

// La componente de un nombre con llaves: «(u_{g})_y», en la ecuación, en una condición y en un resultado.
{
  const con = (cambia, extra = '') => {
    const a = ejemplo('placa-fem');
    for (const t of Object.values(a.texts)) t.text = t.text.replace(/\$[^$]*\$/g, cambia);
    a.texts.otra = { ...Object.values(a.texts)[0], text: extra };
    return a;
  };
  const llaves = (x, y) => q => q.replace('u_x(Izq)', x).replace('u_y(A)', y).replace(/(?<![\p{L}\p{N}_{.(])u(?![\p{L}\p{N}_}])|(?<=[ε(]\()u(?=\))|(?<=TestFun\()u/gu, 'u_{p}');
  const pro = a => { const { solicitudes, errs } = textVars(a), m = [...solicitudes.values()][0]; assert.ok(m, [...errs.values()].map(e => e.message ?? e).join()); return m.pro; };
  const bien = pro(con(llaves('(u_{p})_x(Izq)', '(u_{p})_y(A)')));
  assert.equal(pro(con(llaves('(u_{p})_(1)(Izq)', '(u_{p})_(2)(A)'))), bien);
  assert.equal(pro(con(llaves('(u_{p})_x(Izq)', '(u_{p})_y(A)'), '$y:2$')), bien); // una variable y de la hoja no cambia la componente
  assert.equal(pro(con(q => q.replace('u_x(Izq)', '(u)_x(Izq)').replace('u_y(A)', '(u)_y(A)'))), pro(con(q => q)));
  assert.equal(pro(con(q => q.replace('p^T*w*t', '((p)_(1)*(w)_x+(p)_(2)*(w)_y)*t'))), pro(con(q => q.replace('p^T*w*t', '((p)_(1)*w_x+(p)_(2)*w_y)*t'))));
  const error = a => [...textVars(a).errs.values()].map(e => e.message ?? e).join();
  assert.match(error(con(llaves('u_{p}_x(Izq)', '(u_{p})_y(A)'))), /se escribe con paréntesis: \(u_\{p\}\)_x/);
  assert.match(error(con(llaves('(u_{p})_z(Izq)', '(u_{p})_y(A)'))), /no tiene componente z/);
}

// Los ejemplos de vigas se leen sin errores y piden sus cálculos; «S1.v_{B}» espera su resultado igual que «S.v_{B}»
{
  for (const [nombre, n] of [['portico', 1], ['viga-y-tirante', 2], ['convergencia-viga', 5]]) {
    const s = textVars(ejemplo(nombre));
    assert.deepEqual([...s.errs], [], nombre); assert.equal(s.solicitudes.size, n, nombre);
  }
  const { exprRefs } = await import('../src/expr.js');
  assert.deepEqual(exprRefs('2*S1.v_{B}+S2.Δθ-p1.x'), ['S1.v_{B}', 'S2.Δθ', 'p1.x']);
}
console.log('ok  femsolve: ejemplos de vigas y resultados de «S1»');
