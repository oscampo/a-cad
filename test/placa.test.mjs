// Exportar una placa a ONELAB (placa.js): el ejemplo sale completo; los bordes curvos salen exactos; cada error se rechaza con un mensaje.
// Los numeros que da GetDP con estos archivos (316 MPa junto al agujero) no se comprueban aqui: haria falta tener Gmsh y GetDP.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportOnelab } from '../src/onelab.js';
import { isModelo } from '../src/modelo.js';
import { newDoc, addPoint, addLine, addCircle, addEllipse, addSpline, addText, hatchLoops } from '../src/model.js';
import { textVars, renameElement, checkElName } from '../src/params.js';
import { clipOf, pasteClip } from '../src/edit.js';
import { setLang } from '../src/i18n.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const base = readFileSync(new URL('../ejemplos/placa-onelab.acad', import.meta.url), 'utf8');
const load = () => JSON.parse(base).doc;
const cam = (a, b) => (d) => { let n = 0; for (const x of Object.values(d.texts)) if (x.text.includes(a)) { x.text = x.text.replace(a, () => b); n++; } assert.ok(n, 'prueba mal escrita: ' + a); };
const sale = (f = () => {}) => { const d = load(); f(d); return exportOnelab(d, 'x'); };
const hid = (d) => Object.keys(d.hatches).find((k) => d.hatches[k].name === 'Placa');
const ln = (d, n) => Object.values(d.lines).find((l) => l.name === n);
const pto = (d, n) => Object.values(d.pts).find((p) => p.name === n);
const cuenta = (s, re) => (s.match(re) ?? []).length;

t('el ejemplo: bordes en metros, datos en el SI, ecuacion, apoyos y resultados', () => {
  const d = load(), antes = JSON.stringify(d), r = exportOnelab(d, 'placa');
  assert.deepEqual(r.avisos, []);
  assert.equal(JSON.stringify(d), antes, 'exportar no cambia el dibujo');
  assert.equal(cuenta(r.geo, /^Line\(/gm), 4); assert.equal(cuenta(r.geo, /^Circle\(/gm), 4, 'el agujero, en cuatro arcos exactos');
  assert.match(r.geo, /Physical Surface\([^)]*1\)/);
  const xs = [...r.geo.matchAll(/^Point\(\d+\) = \{([^,]+), ([^,]+),/gm)].map((m) => [Number(m[1]), Number(m[2])]), an = (i) => Math.max(...xs.map((p) => p[i])) - Math.min(...xs.map((p) => p[i]));
  assert.ok(Math.abs(an(0) - 0.2) < 1e-9 && Math.abs(an(1) - 0.1) < 1e-9, 'la escala 1:2 devuelve el tamaño real: ' + [an(0), an(1)]);
  const esta = (x) => assert.ok(r.pro.includes(x), 'falta en el .pro: ' + x);
  esta('Name "Datos/'); esta('BF_Node_2E'); // segundo grado
  esta('StoreMaxInRegister'); esta('StoreMaxXinRegister'); // el maximo y su lugar
  esta('sigma_1(T) [MPa]"'); esta('max(vm), x [mm]"'); esta('SendToServer "Comprobacion/1 ');
  assert.ok(![...r.geo + r.pro].some((c) => c.charCodeAt(0) > 126), 'los dos archivos van en ASCII');
});

t('los mapas se ajustan en el ultimo archivo que lee Gmsh: uno visible, y la malla no lo tapa', () => {
  const { pro } = sale(), ecos = [...pro.matchAll(/Echo\[/g)];
  assert.equal(ecos.length, 1); assert.ok(pro.indexOf('Echo[') > pro.lastIndexOf('Print['), 'despues de todos los Print');
  assert.equal(cuenta(pro, /\.Visible = 1;/g), 1); assert.match(pro, /View\[0\][^"]*Visible = 1;/); assert.equal(cuenta(pro, /\.Visible = 0;/g), 4);
  assert.match(pro, /If\(View\[4\]\.Max > 0\)/, 'la deformada no divide por cero'); assert.match(pro, /Mesh\.SurfaceEdges = 0;/);
});

t('el rotulo de un resultado: sin su unidad propia, y completo si la unidad es de un dato de adentro', () => {
  const r = (x) => sale(cam('σ(T)', x)).pro;
  assert.match(r("σ_1(T)'kPa"), /\/01 sigma_1\(T\) \[kPa\]"/); assert.match(r("max(σ_1(T); 5'MPa)"), /\/01 max\(sigma_1\(T\); 5'MPa\) \[MPa\]"/);
});

t('en ingles cambian los rotulos y los comentarios, no el codigo; la coma decimal no cambia nada', () => {
  const es = sale(); setLang('en', false); const en = sale(); setLang('es', false);
  const pelado = (s) => s.replace(/\/\/.*$/gm, '').replace(/"[^"\n]*"/g, '""');
  assert.ok(en.pro.includes('SendToServer "Results/01 sigma_1(T) [MPa]"'));
  assert.equal(pelado(en.pro), pelado(es.pro)); assert.equal(pelado(en.geo), pelado(es.geo));
  const coma = sale((d) => { d.decimal = ','; for (const [a, b] of [['0.33', '0,33'], ['[1, ν, 0; ν, 1, 0; 0, 0, (1-ν)/2]', '[1; ν; 0 | ν; 1; 0 | 0; 0; (1-ν)/2]'], ["[100; 0]'MPa", "[100 | 0]'MPa"]]) cam(a, b)(d); });
  assert.equal(pelado(coma.pro), pelado(es.pro)); assert.equal(coma.geo, es.geo);
});

// Una placa con un agujero hecho con otra curva
function conAgujero(haz) {
  const d = load(), h = d.hatches[hid(d)], ci = h.ids.find((k) => d.circles[k]), c = d.pts[d.circles[ci].c];
  h.ids = [...h.ids.filter((k) => k !== ci), haz(d, (x, y) => addPoint(d, c.x + x, c.y + y))];
  return exportOnelab(d, 'x');
}
t('una elipse sale como Ellipse y un spline como Bezier, no como una curva por puntos', () => {
  const e = conAgujero((d, P) => addEllipse(d, P(0, 0), P(8, 0), P(0, 4), {}));
  assert.ok(cuenta(e.geo, /^Ellipse\(/gm) >= 4); assert.doesNotMatch(e.geo, /^Spline\(|^BSpline\(/m);
  const s = conAgujero((d, P) => addSpline(d, [P(6, 0), P(0, 5), P(-6, 0), P(0, -5)], {}, true));
  assert.ok(cuenta(s.geo, /^Bezier\(/gm) >= 4); assert.doesNotMatch(s.geo, /^Spline\(|^BSpline\(/m);
});

// Lo mal escrito: [cambio, formula que lleva el ⚠, motivo]
const ESCRITO = {
  'relleno que no existe': [cam('UnknownFun(Placa', 'UnknownFun(Placas'), 'u', /Placas/],
  'falta el espesor a un lado': [cam('p^T*w*t', 'p^T*w'), 'Ec', /le falta el espesor/],
  'sin transpuesta': [cam('ε(w)^T*D', 'ε(w)*D'), 'Ec', /va transpuesto/],
  'D de 2×2': [cam('[1, ν, 0; ν, 1, 0; 0, 0, (1-ν)/2]', '[1, ν; ν, 1]'), 'Ec', /vector de 3 por una matriz de 2×2/],
  'carga de tres componentes': [cam("[100; 0]'MPa", "[100; 0; 0]'MPa"), 'Ec', /3 componentes por uno de 2/],
  'sin D': [cam('*D*ε(u)*t', '*ε(u)*t'), 'Ec', /unidades/],
  'el producto de tensores': [cam('ε(w)^T*D*ε(u)*t', 'σ:ε(w)*t'), 'Ec', /se escribe con vectores/],
  'borde que no existe': [cam('int_(Der)', 'int_(Dere)'), 'Ec', /Dere/],
  'integral en un punto': [cam('int_(Der)', 'int_(A)'), 'Ec', /no es un borde/],
  'componente con letra': [cam('σ_1^2-', 'σ_x^2-'), 'vm', /se escribe con un número/],
  'componente que no hay': [cam('σ_1^2-', 'σ_4^2-'), 'vm', /elemento 4/],
  'maximo de un vector': [cam('max(vm)', 'max(σ)'), 'm', /pide un número/],
  'maximo de un dato': [cam('max(vm)', 'max(t)'), 'm', /no cambia de un punto a otro/],
  'valor en un punto dentro de la ecuacion': [cam('p^T*w*t', 'σ_1(T)*w_x*t'), 'Ec', /va en los resultados/],
  'raiz de la incognita en la ecuacion': [cam('p^T*w*t', 'sqrt(u_x)*w_x*t'), 'Ec', /no es lineal/],
  'punto que no existe': [cam('σ(T)', 'σ(Z)'), 'm', /«Z» no es un punto/],
  'apoyo en nada': [cam('u_x(Izq)', 'u_x(Izqu)'), 'c1', /ni un borde/],
  'unidad de otra cosa': [cam("D*ε(u)'MPa", "D*ε(u)'N"), 'σ', /da Pa, no N/],
  'un solo «:»': [cam('σ::D', 'σ:D'), 'σ', /dos veces «:»/],
};
t('lo mal escrito se marca al escribir, en la formula que lo causa', () => {
  for (const [n, [f, donde, re]] of Object.entries(ESCRITO)) {
    const d = load(); f(d);
    const st = textVars(d); assert.match(st.errs.get(donde) ?? '(sin error en ' + donde + ')', re, n);
    assert.ok(!isModelo(st.vals.m), n + ': el modelo no vale');
    assert.throws(() => exportOnelab(d, 'x'), (x) => x.constructor === Error && re.test(x.message), n);
  }
});

const mueve = (n, dx, dy) => (d) => { const p = pto(d, n); p.x += dx; p.y += dy; };
const suma = (f) => (d) => { const o = d.pts[d.circles[d.hatches[hid(d)].ids.find((k) => d.circles[k])].c]; d.hatches[hid(d)].ids.push(...f(d, (x, y) => addPoint(d, o.x + x, o.y + y))); };
const MAL = {
  'falta un apoyo': [cam('[c1; c2]', '[c1]'), /se desliza en y.*no usa «c2»/],
  'puede girar': [cam('u_x(Izq)', 'u_x(A)'), /gira/],
  'dos veces el mismo': [cam('u_y(A) == 0', 'u_x(Izq) == 0'), /dos apoyos/],
  'una esquina con dos valores': [cam('u_y(A) == 0', "u_x(A) == 1'mm"), /valores distintos/],
  'punto fuera de la placa': [mueve('T', 0, 60), /queda fuera/],
  'punto en el agujero': [mueve('T', 0, -2), /queda fuera/],
  'borde de otro lado': [(d) => { const o = ln(d, 'Der'); o.name = undefined; const p = d.pts[o.a]; d.lines[addLine(d, addPoint(d, p.x + 20, p.y), addPoint(d, p.x + 20, p.y + 9))].name = 'Der'; }, /no es parte del borde/],
  'borde abierto': [(d) => { const l = ln(d, 'Der'), p = d.pts[l.b]; l.b = addPoint(d, p.x, p.y - Math.sign(p.y - d.pts[l.a].y) * 3); }, /no cierra/],
  'agujero que se sale': [(d) => { d.circles[d.hatches[hid(d)].ids.find((k) => d.circles[k])].r = 27; }, /se cruzan|se tocan/],
  'dos piezas': [suma((d, P) => [addCircle(d, P(120, 0), 8)]), /dos piezas/],
  'una pieza dentro del agujero': [suma((d, P) => [addCircle(d, P(0, 0), 2)]), /dentro de un agujero/],
  'escala equivocada': [cam('; 1/2)', '; 1/4)'), /escala/],
};
t('lo que no cuadra con la forma se rechaza al exportar, con un mensaje', () => {
  for (const [n, [f, re]] of Object.entries(MAL)) {
    let e = null; try { sale(f); } catch (x) { e = x; }
    assert.ok(e, n + ': debia rechazarse'); assert.equal(e.constructor, Error, n + ': se cayo: ' + e.stack); assert.match(e.message, re, n);
  }
});

t('lo dudoso sale con aviso: una esquina que entra en el material', () => {
  const r = sale(suma((d, P) => { const q = [[-40, -5], [-30, -5], [-30, 5], [-40, 5]].map(([x, y]) => P(x, y)); return q.map((a, i) => addLine(d, a, q[(i + 1) % 4])); }));
  assert.equal(r.avisos.length, 1); assert.match(r.avisos[0], /esquina que entra en el material/);
});

t('un relleno tiene nombre: se renombra con sus formulas, no se repite y la copia no lo hereda', () => {
  const d = load(), orig = exportOnelab(d, 'x'); renameElement(d, hid(d), 'Chapa');
  assert.ok(Object.values(d.texts).some((x) => x.text.includes('UnknownFun(Chapa'))); assert.ok(Object.values(d.texts).some((x) => x.text.includes('int_(Chapa)')));
  assert.equal(exportOnelab(d, 'x').geo.replace(/\/\/.*|"[^"]*"/g, ''), orig.geo.replace(/\/\/.*|"[^"]*"/g, ''));
  const e = load(); assert.match(checkElName(e, 'Placa'), /Ya hay un relleno/); assert.equal(checkElName(e, 'Placa', hid(e)), null);
  const antes = new Set(Object.keys(e.hatches)), r = pasteClip(e, clipOf(e, e.hatches[hid(e)].ids.map((id) => ({ k: e.circles[id] ? 'ci' : 'ln', id })).concat([{ k: 'ha', id: hid(e) }])), { x: 400, y: 400 });
  assert.equal(r.ok, true); const n = Object.entries(e.hatches).filter(([k]) => !antes.has(k)); assert.ok(n.length === 1 && n[0][1].name === undefined, 'la copia sin nombre');
});

t('hatchLoops dice que elementos forman cada lazo y si alguno queda abierto', () => {
  const d = load(), L = hatchLoops(d, d.hatches[hid(d)]);
  assert.equal(L.length, 2); assert.deepEqual(L.map((l) => l.ed.length).sort(), [1, 4]); assert.ok(L.every((l) => !l.open));
  const e = newDoc(), p = [[0, 0], [10, 0], [10, 10]].map(([x, y]) => addPoint(e, x, y));
  assert.ok(hatchLoops(e, { ids: [addLine(e, p[0], p[1]), addLine(e, p[1], p[2])] }).every((l) => l.open), 'dos lineas no cierran');
});

t('las barras siguen igual: un grupo de lineas no se lee como placa', () => {
  const d = JSON.parse(readFileSync(new URL('../ejemplos/grua-onelab.acad', import.meta.url), 'utf8')).doc, r = exportOnelab(d, 'g');
  assert.match(r.pro, /Name Barras; Type FemEquation/); assert.doesNotMatch(r.pro, /BF_Node_2E|Triangle/);
});

console.log(`\n${passed} pruebas de placas pasaron`);
