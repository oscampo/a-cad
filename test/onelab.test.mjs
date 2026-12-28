// Exportar a ONELAB (onelab.js): el ejemplo de la grua sale completo; cada error de escritura se rechaza con un mensaje; el .zip se puede leer.
// Los numeros que da GetDP con estos archivos (1666.7 N y -1333.3 N) no se comprueban aqui: haria falta tener Gmsh y GetDP.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportOnelab, onelabBase, zipStore } from '../src/onelab.js';
import { addPoint, addLine, addArc } from '../src/model.js';
import { setLang } from '../src/i18n.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const base = readFileSync(new URL('../ejemplos/grua-onelab.acad', import.meta.url), 'utf8');
const load = () => JSON.parse(base).doc;
const md = (d) => Object.values(d.texts).find((x) => x.text.startsWith('## Modelo'));
const cam = (a, b) => (d) => { const x = md(d); assert.ok(x.text.includes(a), 'prueba mal escrita: ' + a); x.text = x.text.replace(a, b); };
const pt = (d, n) => Object.entries(d.pts).find(([, p]) => p.name === n);
const ln = (d, n) => Object.entries(d.lines).find(([, l]) => l.name === n);
const gid = (d) => Object.keys(d.grps)[0];
const sale = (f) => { const d = load(); f(d); return exportOnelab(d, 'x'); };

t('la grua: puntos en metros, datos en el SI, ecuacion, apoyos y resultados', () => {
  const d = load(), antes = JSON.stringify(d), r = exportOnelab(d, 'grua');
  assert.deepEqual(r.avisos, []);
  assert.equal(JSON.stringify(d), antes, 'exportar no cambia el dibujo');
  assert.equal((r.geo.match(/^Point\(/gm) || []).length, 3);
  assert.equal((r.geo.match(/^Line\(/gm) || []).length, 2);
  const esta = (x) => assert.ok(r.pro.includes(x), 'falta en el .pro: ' + x);
  esta('F_d = {1000, Name "Datos/03 F [N]"}'); // cada dato, en el panel de ONELAB
  esta('GeoElement Line; NumberOfPoints 4;'); // con 2, GetDP 3.6 integra mal x^2
  esta('SendToServer "Resultados/02 N, BA [N]"');
  esta('SendToServer "Comprobacion/1 ');
  esta('File "forma.pos"'); // el bloque de GetDP del dibujo pasa tal cual
  assert.ok(![...r.geo + r.pro].some((c) => c.charCodeAt(0) > 126), 'los dos archivos van en ASCII');
});

t('en ingles cambian los rotulos y los comentarios, no el codigo', () => {
  setLang('en', false);
  const en = exportOnelab(load(), 'grua');
  setLang('es', false);
  const es = exportOnelab(load(), 'grua');
  const pelado = (s) => s.replace(/\/\/.*$/gm, '').replace(/"[^"\n]*"/g, '""');
  assert.ok(en.pro.includes('SendToServer "Results/02 N, BA [N]"'));
  assert.equal(pelado(en.pro), pelado(es.pro));
  assert.equal(pelado(en.geo), pelado(es.geo));
});

const MAL = {
  'sin texto Modelo': [(d) => { md(d).text = 'nada'; }, /## Modelo/],
  'grupo que no existe': [cam('vector en $Barras$', 'vector en $Vigas$'), /Vigas/],
  'integral en otro grupo': [cam('int_(Barras)', 'int_(BA)'), /BA/],
  'integral sin parentesis': [cam('int_(Barras) (E_{al}*A_{b}*ε(u)*ε(w))', 'int_(Barras) E_{al}*A_{b}*ε(u)*ε(w)'), /./],
  'falta el area': [cam('E_{al}*A_{b}*ε(u)*ε(w)', 'E_{al}*ε(u)*ε(w)'), /unidades/],
  'dato sin definir': [cam('E_{al}*A_{b}*ε(u)*ε(w)', 'E_{al}*A_{z}*ε(u)*ε(w)'), /A_/],
  'E es de A-CAD': [cam('E_{al}*A_{b}*ε(u)*ε(w)', 'E*A_{b}*ε(u)*ε(w)'), /«E»/],
  'no lineal': [cam('ε(u)*ε(w)', 'ε(u)*ε(u)*ε(w)'), /lineal/],
  'sin prueba': [cam('ε(u)*ε(w)', 'ε(u)'), /prueba/],
  'operador que no conoce': [cam('ε(u)*ε(w)', 'grad(u)*ε(w)'), /grad/],
  'carga en otro punto': [cam('F*w(B)', 'F*w(A)'), /flecha/],
  'sin signo igual': [cam(' = F*w(B)', ''), /=/],
  'resultado en otra unidad': [cam('ε(u)$ en N;', 'ε(u)$ en MPa;'), /MPa/],
  'unidad inventada': [cam('en MPa', 'en Mpaa'), /Mpaa/],
  'un solo apoyo': [cam('en $A$ y $C$', 'en $A$'), /mecanismo/],
  'sin condiciones': [cam('**Condiciones:** $u = 0$ en $A$ y $C$\n', ''), /condiciones/],
  'un apoyo sin $ (antes se perdia sin avisar)': [cam('en $A$ y $C$', 'en $A$, $B$ y C'), /no entiendo/],
  'un apoyo sin cerrar el $': [cam('en $A$ y $C$', 'en $A$ y $C'), /no entiendo/],
  'una carga fuera del $': [cam('F*w(B)$', 'F*w(B)$ + F*w(A)'), /una sola ecuación/],
  'dos resultados sin punto y coma': [cam('$u(B)$ en mm', '$u(B)$ en mm, $u(A)$ en mm'), /no entiendo/],
  'condicion en otra magnitud': [cam('$u = 0$', "$u = 3'N$"), /condición/],
  'escala equivocada': [cam('1:10', '1:20'), /Escala/],
  'rotulo que no existe': [cam('**Resultados:**', '**Resultado final:**'), /resultado final/],
  'seccion de GetDP que no existe': [cam('GetDP en Quantity', 'GetDP en Cantidad'), /cantidad/i],
  'barra que no llega al nodo': [(d) => { const [, l] = ln(d, 'BA'), p = d.pts[l.a]; l.a = addPoint(d, p.x - 0.4, p.y + 0.3); }, /casi coinciden/],
  'nodo en medio de una barra': [(d) => { const p = pt(d, 'C')[1], l = addLine(d, addPoint(d, p.x + 60, p.y), addPoint(d, p.x + 60, p.y + 20)); d.lines[l].grp = gid(d); }, /en medio de la barra/],
  'barra repetida': [(d) => { const l = addLine(d, pt(d, 'C')[0], pt(d, 'B')[0]); d.lines[l].grp = gid(d); }, /dos veces/],
  'barra curva': [(d) => { const a = addArc(d, addPoint(d, 100, -100), pt(d, 'B')[0], pt(d, 'A')[0], 50); d.arcs[a].grp = gid(d); }, /recta/],
  'dato con error': [(d) => { const x = Object.values(d.texts).find((y) => y.text.includes("69'GPa")); x.text = x.text.replace("69'GPa", "69'GPaa"); }, /./],
};
t('lo que no se puede traducir se rechaza con un mensaje', () => {
  for (const [n, [f, re]] of Object.entries(MAL)) {
    let e = null;
    try { sale(f); } catch (x) { e = x; }
    assert.ok(e, n + ': debia rechazarse');
    assert.equal(e.constructor, Error, n + ': se cayo: ' + e.stack);
    assert.match(e.message, re, n);
  }
});

t('lo dudoso sale con aviso; eps en letras vale igual que ε', () => {
  assert.equal(sale(cam(' = F*w(B)', ' = 0')).avisos.length, 1);
  assert.equal(sale(cam('File "forma.pos"', 'File “forma.pos”')).avisos.length, 1);
  assert.equal(sale(cam('ε(u)*ε(w)', 'eps(u)*eps(w)')).avisos.length, 0);
  const orig = exportOnelab(load(), 'x').pro;
  for (const c of ['en $A$, $C$', 'en $A$ y en $C$', 'en $A$, y $C$', 'en $A$; $u = 0$ en $C$.']) assert.equal(sale(cam('en $A$ y $C$', c)).pro, orig, c);
});

t('nombre de los archivos: sin espacios ni acentos', () => {
  assert.equal(onelabBase('Grúa de pared (2)'), 'Grua-de-pared-2');
  assert.equal(onelabBase('¿?'), 'modelo');
  assert.equal(onelabBase(undefined), 'modelo');
});

t('el .zip: firmas, tamaños, CRC conocido y contenido', () => {
  const z = zipStore([['a.txt', '123456789'], ['b.txt', 'ñ']], new Date(2026, 11, 28, 10, 30, 0)), v = new DataView(z.buffer);
  assert.equal(v.getUint32(0, true), 0x04034b50);
  assert.equal(v.getUint32(14, true), 0xcbf43926); // el CRC-32 de «123456789» es un valor de referencia
  assert.equal(new TextDecoder().decode(z.subarray(35, 44)), '123456789');
  const fin = z.length - 22, dir = v.getUint32(fin + 16, true);
  assert.equal(v.getUint32(fin, true), 0x06054b50);
  assert.equal(v.getUint16(fin + 10, true), 2);
  assert.equal(v.getUint32(dir, true), 0x02014b50);
  assert.equal(dir + v.getUint32(fin + 12, true), fin);
  assert.equal(v.getUint32(v.getUint32(dir + 51 + 42, true), true), 0x04034b50, 'el segundo archivo empieza donde dice el indice');
});

console.log(`\n${passed} pruebas de ONELAB pasaron`);
