// Exportar a ONELAB (onelab.js): el ejemplo de la grua sale completo; cada error de escritura se rechaza con un mensaje; el .zip se puede leer.
// Los numeros que da GetDP con estos archivos (N_BA = 1666.7 N, N_CB = -1333.3 N, los dos trabajos 0.913 J) no se comprueban aqui: haria falta tener Gmsh y GetDP.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportOnelab, onelabBase, zipStore } from '../src/onelab.js';
import { isModelo } from '../src/modelo.js';
import { newDoc, addPoint, addLine, addArc, addCircle, addText } from '../src/model.js';
import { textVars, renameElement, renameTextVar } from '../src/params.js';
import { builtinInfo } from '../src/complete.js';
import { setLang } from '../src/i18n.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
// un bloque de GetDP escrito a mano, como lo pondría el usuario
const CODIGO = `
**GetDP Quantity:**
\`\`\`
{ Name forma; Value { Term { [ 1000*Vector[{u_x}, {u_y}, 0] ]; In Barras; Jacobian JS; } } }
\`\`\`
**GetDP Operation:**
\`\`\`
Print[ forma, OnElementsOf Barras, File "forma.pos", Name "Forma" ];
\`\`\``;
const conCodigo = (f = () => {}) => (d) => { md(d).text += CODIGO; f(d); };
const base = readFileSync(new URL('../ejemplos/grua-onelab.acad', import.meta.url), 'utf8');
const load = () => JSON.parse(base).doc;
const md = (d) => Object.values(d.texts).find((x) => x.text.includes('m:FEModel('));
const cam = (a, b) => (d) => { const x = md(d); assert.ok(x.text.includes(a), 'prueba mal escrita: ' + a); x.text = x.text.replace(a, () => b); };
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
  esta('GeoElement Line; NumberOfPoints 10;'); // con 2, GetDP 3.6 integra mal x^2
  esta(' N_BA [N]"'); esta(' u(B), y [mm]"'); esta(' W_i [N.m]"');
  assert.ok(!r.pro.includes('Comprobacion/'), 'solo sale lo que pide el dibujo');
  assert.ok(sale(conCodigo()).pro.includes('File "forma.pos"'), 'el bloque de GetDP del dibujo pasa tal cual');
  assert.ok(![...r.geo + r.pro].some((c) => c.charCodeAt(0) > 126), 'los dos archivos van en ASCII');
});

t('los mapas: el primero queda visible, o el del bloque de GetDP si lo hay', () => {
const con = sale(conCodigo()).pro, sin = sale(() => {}).pro, vis = (s) => [...s.matchAll(/View\[(\d+)\]\.Visible = (\d);/g)].map((m) => m[2]).join('');
  assert.equal(vis(con), '000', 'los propios se ocultan: se ve el del dibujo'); assert.equal(vis(sin), '100');
  for (const s of [con, sin]) assert.ok(s.indexOf('File "vistas.geo"') > s.lastIndexOf('Print['), 'despues de todos los mapas: Gmsh oculta los anteriores cada vez que llega uno');
});

t('en ingles cambian los rotulos y los comentarios, no el codigo', () => {
  setLang('en', false);
  const en = exportOnelab(load(), 'grua');
  setLang('es', false);
  const es = exportOnelab(load(), 'grua');
  const pelado = (s) => s.replace(/\/\/.*$/gm, '').replace(/"[^"\n]*"/g, '""');
  assert.ok(en.pro.includes('SendToServer "Results/03 N_BA [N]"'));
  assert.equal(pelado(en.pro), pelado(es.pro));
  assert.equal(pelado(en.geo), pelado(es.geo));
});

// Lo mal escrito: [cambio, formula que lleva el ⚠, motivo]. Sale al escribir, sin exportar, y tampoco se exporta.
const ESCRITO = {
  'la ecuacion sin su paso': [cam('Steady(Ec)', 'Ec'), 'm', /escribe Steady\(Ec\)/],
  'grupo que no existe': [cam('UnknownFun(Barras', 'UnknownFun(Vigas'), 'u', /Vigas/],
  'incognita sin unidad': [cam("(Barras; [1'mm; 1'mm])", '(Barras)'), 'u', /la región y la unidad/],
  'unidad sin el 1': [cam("1'mm", "'mm"), 'u', /1 adelante/],
  'incognita que no es una longitud': [cam("1'mm", "1'K"), 'u', /misma unidad/],
  'incognita con una sola componente': [cam("[1'mm; 1'mm]", "1'cm"), 'Ec', /ε.*vector/],
  'incognita con tres componentes': [cam("[1'mm; 1'mm]", "[1'mm; 1'mm; 1'mm]"), 'Ec', /u_z/],
  'componentes en unidades distintas': [cam("[1'mm; 1'mm]", "[1'mm; 1'cm]"), 'u', /misma unidad/],
  'el nombre de antes': [cam('UnknownFun(', 'Unknown('), 'u', /«Unknown» ahora se llama «UnknownFun»/],
  'la prueba de otra cosa': [cam('TestFun(u)', 'TestFun(F)'), 'w', /no es una incógnita/],
  'falta la prueba': [cam('$w:TestFun(u)$', ''), 'Ec', /«w»/],
  'integral sin parentesis': [cam('(E_{al}*A_{b}*ε(u)*ε(w))', 'E_{al}*A_{b}*ε(u)*ε(w)'), 'Ec', /No puedo leer/],
  'falta el area': [cam('E_{al}*A_{b}*ε(u)*ε(w)', 'E_{al}*ε(u)*ε(w)'), 'Ec', /unidades/],
  'dato sin definir': [cam('E_{al}*A_{b}*ε(u)*ε(w)', 'E_{al}*A_{z}*ε(u)*ε(w)'), 'Ec', /A_/],
  'E es de A-CAD': [cam('E_{al}*A_{b}*ε(u)*ε(w)', 'E*A_{b}*ε(u)*ε(w)'), 'Ec', /«E»/],
  'no lineal': [cam('ε(u)*ε(w)', 'ε(u)*ε(u)*ε(w)'), 'm', /lineal/],
  'un termino sin prueba': [cam('ε(u)*ε(w)', 'ε(u)'), 'Ec', /prueba/],
  'operador que no conoce': [cam('ε(u)*ε(w)', 'grad(u)*ε(w)'), 'Ec', /grad/],
  'sin signo igual': [cam(' == F*w(B)', ''), 'Ec', /==/],
  'apoyo en un punto que no existe': [cam('u(C) == 0', 'u(D) == 0'), 'c2', /«D»/],
  'apoyo sin punto': [cam('u(C) == 0', 'u == 0'), 'c2', /Una condición se escribe/],
  'apoyo sobre la prueba': [cam('u(C) == 0', 'w(C) == 0'), 'c2', /Una condición se escribe/],
  'apoyo en otra magnitud': [cam('u(C) == 0', "u(C) == 3'N"), 'c2', /condición/],
  'apoyo sin igualdad': [cam('u(C) == 0', 'u(C)'), 'c2', /un signo «==»/],
  'apoyo con un solo «:»': [cam('$c2::', '$c2:'), 'c2', /dos veces/],
  'dos apoyos en un renglon': [cam('$c1::u(A) == 0$ y $c2::u(C) == 0$', '$c1::u(A) == 0; c2::u(C) == 0$'), 'c1', /renglón/],
  'resultado en otra unidad': [cam("'MPa", "'N"), 'σ', /no N/],
  'unidad inventada': [cam("'MPa", "'Mpaa"), 'σ', /Mpaa/],
  'apoyo que no esta definido': [cam('[c1; c2]', '[c1; c3]'), 'm', /c3/],
  'escala con dos puntos': [cam('1/10', '1:10'), 'm', /1\/10/],
  'otras mayusculas': [cam('UnknownFun(', 'Unknownfun('), 'u', /«Unknownfun» se escribe «UnknownFun»/],
  'otras mayusculas en el modelo': [cam('m:FEModel(', 'm:FEmodel('), 'm', /«FEmodel» se escribe «FEModel»/],
  'falta un parentesis': [cam('1/10)', '1/10'), 'm', /paréntesis/],
};
t('lo mal escrito se marca al escribir, en la formula que lo causa', () => {
  for (const [n, [f, donde, re]] of Object.entries(ESCRITO)) {
    const d = load(); f(d);
    const st = textVars(d); assert.match(st.errs.get(donde) ?? '(sin error en ' + donde + ')', re, n);
    const e = st.byName.get(donde).at(-1); assert.ok(st.bad.has(e.tid + ':' + e.idx), n + ': falta el ⚠');
    assert.ok(!isModelo(st.vals.m), n + ': el modelo no vale');
    assert.throws(() => exportOnelab(d, 'x'), (x) => x.constructor === Error && re.test(x.message) && !/corrígelo primero|hay que corregir/.test(x.message), n);
  }
});

t('UnknownFun, TestFun y FEModel son instancias: tipo, atributos y nombres', () => {
  const d = load(); md(d).text += '\n$t:typeof(m)$\n$k:m.scale$\n$q:u.unit$'; const s = textVars(d);
  assert.equal(s.errs.size, 0, [...s.errs.values()].join('; '));
  assert.equal(s.vals.t.str, 'FEModel'); assert.equal(s.vals.k.v, 0.1); assert.deepEqual(s.vals.q.mat, [[0.001], [0.001]]);
  const e = newDoc(); [['%class FEModel(a; b):', 100], ['$m:FEModel(3; 4)$', 90], ['$z:m.a+m.b$', 80]].forEach(([x, y]) => addText(e, addPoint(e, 0, y), x, {}));
  assert.equal(textVars(e).vals.z.v, 7, 'una clase del usuario con ese nombre manda');
  const v = newDoc(); [['$TestFun:5$', 100], ['$z:TestFun(3)$', 90]].forEach(([x, y]) => addText(v, addPoint(v, 0, y), x, {}));
  assert.equal(textVars(v).vals.z.v, 15, 'tambien una variable: «k(3)» multiplica');
  for (const n of ['UnknownFun', 'TestFun', 'FEModel']) assert.match(builtinInfo().get(n).sig, new RegExp('^' + n + '\\(.+\\)$'), 'el autocompletado los conoce');
});

t('cambiar un nombre en el dibujo corrige el modelo', () => {
  const d = load(), orig = exportOnelab(d, 'x');
  renameElement(d, gid(d), 'Vigas'); renameElement(d, pt(d, 'C')[0], 'K'); renameTextVar(d, 'u', 'v');
  assert.match(md(d).text, /UnknownFun\(Vigas/); assert.match(md(d).text, /int_\(Vigas\)/); assert.match(md(d).text, /v\(K\) == 0/);
  assert.equal(exportOnelab(d, 'x').geo.replace(/\/\/.*|"[^"]*"/g, ''), orig.geo.replace(/\/\/.*|"[^"]*"/g, ''));
});

// El origen del modelo: su esquina inferior izquierda, o el punto que dice el quinto dato de FEModel
const tubo = (X, Y, fin, ec = '*x', mas = '') => {
  const d = newDoc(), p = (x, y) => addPoint(d, X + x, Y + y, true), O = p(0, 0), v = [p(10, 0), p(20, 0), p(20, 10), p(10, 10)], l = v.map((a, i) => addLine(d, a, v[(i + 1) % 4]));
  d.pts[O].name = 'O'; d.lines[l[3]].name = 'Dentro'; d.lines[l[1]].name = 'Fuera'; d.hatches.h99 = { ids: l, kind: 'lines', angle: 45, spacing: 8, name: 'Tubo' };
  addText(d, p(0, -50), `$k:200'W/(m*K)$ $T:UnknownFun(Tubo; 1'K)$ $w:TestFun(T)$\n$Ec::int_(Tubo) (k*grad(T)·grad(w)${ec}) == 0$\n$c1::T(Dentro) == 100'K$ y $c2::T(Fuera) == 0'K$\n$m:FEModel(Steady(Ec); [c1; c2]; [T; max(T)]; 1/2${fin})$${mas}`, {}); return d;
};
const puntos = (geo) => [...geo.matchAll(/^Point\(\d+\) = \{([^,]+), ([^,]+)/gm)].map((m) => [Number(m[1]), Number(m[2])]);
t('el origen: la esquina del modelo o un punto, y no la hoja', () => {
  const g = (...a) => exportOnelab(tubo(...a), 'x').geo;
  assert.deepEqual(puntos(g(137.3, -412.9, '', '')), [[0, 0], [0.02, 0], [0.02, 0.02], [0, 0.02]], 'la esquina, a escala 1/2');
  assert.equal(g(137.3, -412.9, '', ''), g(0, 0, '', ''), 'mover la pieza en la hoja no cambia el modelo');
  assert.deepEqual(puntos(g(137.3, -412.9, '; O')), [[0.02, 0], [0.04, 0], [0.04, 0.02], [0.02, 0.02]], 'con x, desde el eje');
  assert.throws(() => g(0, 0, ''), /usa x o y: di desde dónde se miden/); assert.throws(() => g(0, 0, '', '*(1+y/(1\'m))'), /usa x o y/);
  assert.throws(() => g(0, 0, '; Z9', ''), /«Z9», el origen del modelo/);
  assert.throws(() => g(0, 0, '', '', '\nGetDP Function:\n```\nr[] = X[];\n```'), /usa x o y/, 'también en un bloque de GetDP');
  const d = tubo(5, 5, '; O'); renameElement(d, pt(d, 'O')[0], 'Eje'); assert.deepEqual(puntos(exportOnelab(d, 'x').geo)[0], [0.02, 0], 'al cambiarle el nombre al punto, el modelo lo sigue');
  // un disco: la esquina es la de su cuadro, exacta aunque la curva no tenga un punto ahí
  const c = tubo(300, 200, '', ''), k = addCircle(c, addPoint(c, 333.3, 222.2, true), 7); c.hatches.h99.ids = [k]; c.circles[k].name = 'Borde'; for (const l of Object.values(c.lines)) delete l.name;
  for (const x of Object.values(c.texts)) x.text = x.text.replace('T(Dentro)', 'T(Borde)').replace(/ y \$c2.*/, '').replace('[c1; c2]', '[c1]');
  const q = puntos(exportOnelab(c, 'x').geo); assert.ok(q.length > 2 && Math.abs(Math.min(...q.map((x) => x[0]))) < 1e-12 && Math.abs(Math.max(...q.map((x) => x[1])) - 0.028) < 1e-9, JSON.stringify(q));
});

const MAL = {
  'ecuacion en una parte de las barras': [cam('int_(Barras) (E_', 'int_(BA) (E_'), /no dice nada de «u» en una parte de «Barras»/],
  'sin apoyos': [cam('[c1; c2]', '[]'), /mecanismo/],
  'sin modelo': [(d) => { md(d).text = 'nada'; }, /Falta el modelo/],
  'el texto «## Modelo» de antes': [(d) => { md(d).text = '## Modelo\n**Escala:** 1:10'; }, /ya no se usa/],
  'dos modelos': [(d) => { md(d).text += '\n$k:FEModel(Steady(Ec); [c1; c2])$'; }, /más de un modelo/],
  'carga en otro punto': [cam('F*w(B)', 'F*w(A)'), /flecha/],
  'un solo apoyo': [cam('[c1; c2]', '[c1]'), /mecanismo.*no usa «c2»/],
  'el mismo apoyo dos veces': [cam('[c1; c2]', '[c1; c2; c1]'), /dos condiciones/],
  'escala equivocada': [cam('1/10', '1/20'), /escala/],
  'sin escala': [cam('; 1/10', ''), /escala/],
  'seccion de GetDP que no existe': [conCodigo(cam('GetDP Quantity', 'GetDP Cantidad')), /cantidad/i],
  'GetDP con la preposicion de antes': [conCodigo(cam('GetDP Quantity', 'GetDP en Quantity')), /«GetDP Quantity:», sin «en»/],
  'GetDP sin su bloque de codigo': [conCodigo(cam('**GetDP Quantity:**\n```', '**GetDP Quantity:**\n')), /bloque de código/],
  'barra que no llega al nodo': [(d) => { const [, l] = ln(d, 'BA'), p = d.pts[l.a]; l.a = addPoint(d, p.x - 0.4, p.y + 0.3); }, /casi coinciden/],
  'nodo en medio de una barra': [(d) => { const p = pt(d, 'C')[1], l = addLine(d, addPoint(d, p.x + 60, p.y), addPoint(d, p.x + 60, p.y + 20)); d.lines[l].grp = gid(d); }, /mecanismo/],
  'barra repetida': [(d) => { const l = addLine(d, pt(d, 'C')[0], pt(d, 'B')[0]); d.lines[l].grp = gid(d); }, /dos veces/],
  'barra curva': [(d) => { const a = addArc(d, addPoint(d, 100, -100), pt(d, 'B')[0], pt(d, 'A')[0], 50); d.arcs[a].grp = gid(d); }, /recta/],
  'dato con error': [(d) => { const x = Object.values(d.texts).find((y) => y.text.includes("69'GPa")); x.text = x.text.replace("69'GPa", "69'GPaa"); }, /./],
};
t('lo que no cuadra con la forma se rechaza al exportar, con un mensaje', () => {
  for (const [n, [f, re]] of Object.entries(MAL)) {
    let e = null;
    try { sale(f); } catch (x) { e = x; }
    assert.ok(e, n + ': debia rechazarse');
    assert.equal(e.constructor, Error, n + ': se cayo: ' + e.stack);
    assert.match(e.message, re, n);
  }
});

t('lo dudoso sale con aviso', () => {
  assert.match(sale(cam(' == F*w(B)', ' == 0')).avisos.join(), /F está dibujada/);
  assert.match(sale(conCodigo(cam('File "forma.pos"', 'File “forma.pos”'))).avisos.join(), /comillas/);
  assert.match(sale(cam('$m:FEModel', '$c3::u_y(B) == 0$\n$m:FEModel')).avisos.join(), /no usa «c3»/, 'un apoyo definido que no esta en la lista no se pierde en silencio');
  assert.match(sale((d) => { md(d).text = md(d).text.replace(/\[u, N.*?\]/, '[]'); }).avisos.join(), /resultados/);
  assert.deepEqual(sale(cam('Equilibrio:', 'GetDP resuelve\nEquilibrio:')).avisos, [], '«GetDP resuelve» en una frase no es un renglon de codigo');
});

t('varias formas de escribir lo mismo dan el mismo .pro', () => {
  const pro = (f) => sale(f).pro.replace(/\/\/.*$/gm, ''), orig = pro(() => {});
  const IGUAL = [['ε(u)*ε(w)', 'eps(u)*eps(w)'], ["(Barras; [1'mm; 1'mm])", "(Barras, [1'mm, 1'mm])"], ["[1'mm; 1'mm]", "[1; 1]'mm"], ['u(C) == 0', '0 == u(C)'], ['u(C) == 0', "u(C) == 0'mm"], ['u(C) == 0', 'u(C) = 0'], ['[c1; c2]', '[u(A) == 0; u(C) == 0]'], ['== F*w(B)', '= F*w(B)'], ['u(B), ', "u(B)'mm, "], ['1/10)', '0.1)'], ];
  for (const [a, b] of IGUAL) assert.equal(pro(cam(a, b)), orig, b);
  for (const b of ['GetDP Quantity:', '**GetDP quantity**']) assert.equal(pro(conCodigo(cam('**GetDP Quantity:**', b))), pro(conCodigo()), b);
  for (const v of ["[1'mm; 1'mm]", "[1'mm | 1'mm]", "[1; 1]'mm", "[1 | 1]'mm"]) assert.equal(pro((d) => { d.decimal = ','; md(d).text = md(d).text.replace(/\[u, N.*?\]/, (x) => x.replaceAll(',', ';')); cam("[1'mm; 1'mm]", v)(d); }), orig, 'con coma decimal: ' + v);
  assert.ok(sale(cam('u(B), ', "u_y(B)'m, ")).pro.includes('u_y(B) [m]'));
  assert.ok(sale(cam('E_{al}*ε(u)\'MPa', "N/A_{b}'MPa")).pro.includes('Name "sigma [MPa]"'), 'una formula puede usar otra');
  assert.match(sale((d) => { md(d).text += "\n$A_{b}:7'cm^2$"; }).pro, /A_b_d = \{1,/, 'vale el dato que habia donde se definio el modelo');
  assert.match(sale(cam('u(C) == 0', 'u_x(C) == 0')  /* rodillo */ && ((d) => { cam('$c2::u(C) == 0$', "$c2::u_x(C) == 0$ y $c3::u_y(C) == -2'mm$")(d); cam('[c1; c2]', '[c1; c2; c3]')(d); })).pro, /Region m_C; Value -0\.002;/);
});

t('un entero grande lleva punto: GetDP lo desbordaria sin avisar', () => {
  const pro = (e) => sale((d) => { const x = Object.values(d.texts).find((y) => y.text.includes("69'GPa")); x.text = x.text.replace("69'GPa", e); }).pro;
  assert.match(pro("69000000000'Pa"), /E_al_d = \{69000000000\., /);
  assert.match(pro("0.069'TPa"), /E_al = E_al_d\*1000000000000\.;/);
  assert.match(sale(cam("σ::E_{al}*ε(u)'MPa", "σ::(69000000000'Pa)*ε(u)")).pro, /69000000000\./);
  for (const e of ["69'GPa", "69000000000'Pa", "0.069'TPa"]) assert.doesNotMatch(pro(e).replace(/"[^"]*"/g, ''), /(?<![\d.])\d{10,}(?![\d.])/);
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

// con un solo elemento, un cable con los dos extremos fijos no tiene ningun punto que pueda bajar: la flecha salia 0 sin aviso (exacta: qL^2/8T)
t('una linea que resiste de lado lleva varios elementos; una barra, uno solo; una viga con giro lleva el segundo grado solo en el desplazamiento', () => {
  const linea = (ec, mas = [], conds = ['c1::u(A) == 0', 'c2::u(B) == 0'], al = 0) => {
    const d = newDoc(), p = (x, y, n) => { const q = addPoint(d, x, y, true); d.pts[q].name = n; return q; }, l = addLine(d, p(0, 0, 'A'), p(1000 * Math.cos(al), 1000 * Math.sin(al), 'B')); d.lines[l].name = 'Cable';
    addText(d, addPoint(d, 0, -900, true), ["T_{0}:1000'N", "K_{a}:1e6'N", "q:100'N/m", "F_{b}:10'N", "u:UnknownFun(Cable; [1'mm; 1'mm])", 'w:TestFun(u)', ...mas, `Ec::${ec}`, ...conds, `m:FEModel(Steady(Ec); [${conds.map((c) => c.split('::')[0]).join('; ')}]; [u]; 1)`].map((x) => `$${x}$`).join('\n'), {});
    return exportOnelab(d);
  };
  const ax = 'K_{a}*ε(u)*ε(w)', ten = 'T_{0}*(grad(u_x)·grad(w_x)+grad(u_y)·grad(w_y))';
  for (const al of [0, 0.5, Math.PI / 2]) {
    assert.doesNotMatch(linea(`int_(Cable) (${ax}+${ten}+q*w_y) == 0`, [], undefined, al).geo, /Transfinite/, 'cable a ' + al);
    assert.match(linea(`int_(Cable) (${ax}) == F_{b}*w_x(B)`, [], undefined, al).geo, /Transfinite Curve \{1\} = 2;/, 'barra a ' + al);
  }
  assert.doesNotMatch(linea(`int_(Cable) (${ax}+${ten}) == -F_{b}*w_y(B)`, [], ['c1::u(A) == 0']).geo, /Transfinite/); // tenso y suelto en B: no es un mecanismo
  assert.throws(() => linea(`int_(Cable) (${ax}) == -F_{b}*w_y(B)`, [], ['c1::u(A) == 0']), /mecanismo/);
  const viga = ["D_{f}:57'N*m^2", "G_{s}:2e6'N", 'θ:UnknownFun(Cable; 1)', 'ψ:TestFun(θ)'], ev = `int_(Cable) (${ax}+D_{f}*grad(θ)·grad(ψ)+G_{s}*(grad(u_y)·[1;0]-θ)*(grad(w_y)·[1;0]-ψ)) == -F_{b}*w_y(B)`;
  // con los dos en primer grado, una viga esbelta salia decenas de veces mas rigida, sin ningun error
  const segundo = (p) => [...p.matchAll(/Name (H_\w+); Type Form0;\s*BasisFunction \{(.*)\}/g)].filter((x) => x[2].includes('BF_Node_2E')).map((x) => x[1]).join(), e2 = ['c1::u(A) == 0', 'c2::θ(A) == 0'];
  const bien = linea(ev, viga, e2);
  assert.equal(segundo(bien.pro), 'H_u_x,H_u_y'); assert.doesNotMatch(bien.geo, /Transfinite/);
  assert.equal(segundo(linea(`int_(Cable) (${ax}) == F_{b}*w_x(B)`).pro), '', 'una barra sigue en primer grado');
  const esc = ["v:UnknownFun(Cable; 1'mm)", 'η:TestFun(v)', ...viga], ee = 'int_(Cable) (D_{f}*grad(θ)·grad(ψ)+G_{s}*(grad(v)·[1;0]-θ)*(grad(η)·[1;0]-ψ)) == -F_{b}*η(B)';
  const solo = (conds) => { const d = newDoc(), p = (x, n) => { const q = addPoint(d, x, 0, true); d.pts[q].name = n; return q; }, l = addLine(d, p(0, 'A'), p(1000, 'B')); d.lines[l].name = 'Cable'; addText(d, addPoint(d, 0, -900, true), [...viga.slice(0, 2), "F_{b}:10'N", ...esc.filter((x) => !viga.slice(0, 2).includes(x)), `Ec::${ee}`, ...conds, `m:FEModel(Steady(Ec); [${conds.map((c) => c.split('::')[0]).join('; ')}]; [v]; 1)`].map((x) => `$${x}$`).join('\n'), {}); return exportOnelab(d); };
  assert.equal(segundo(solo(['c1::v(A) == 0', 'c2::θ(A) == 0']).pro), 'H_v', 'tambien con el desplazamiento escalar');
  assert.throws(() => solo(['c1::v(A) == 0']), /mecanismo.*girar/);
  // el giro cuenta: con un solo apoyo y libre de girar, se mueve; un resorte de giro o un segundo apoyo lo sujetan
  assert.throws(() => linea(ev, viga, ['c1::u(A) == 0']), /mecanismo.*girar/);
  assert.doesNotThrow(() => linea(ev, viga, ['c1::u(A) == 0', 'c2::u_y(B) == 0']));
  assert.doesNotThrow(() => linea(ev.replace(' ==', "+k_{t}*θ(A)*ψ(A) =="), [...viga, "k_{t}:50'N*m"], ['c1::u(A) == 0']));
  assert.throws(() => linea(ev.replace(' ==', "+k_{s}*u_y(A)*w_y(A) =="), [...viga, "k_{s}:50'N/m"], ['c1::u_x(A) == 0']), /mecanismo/, 'el resorte en A no impide girar sobre A');
  assert.throws(() => linea(ev, viga, e2, Math.PI / 2), /no se opone a moverse de lado/, 'la pendiente medida en la direccion equivocada');
});

// casos de la revision del PR 162: salian mal sin aviso, o se rechazaba una estructura buena
t('las vigas se reconocen igual al repartir la ecuacion, girar el dibujo o juntar dos apoyos, y un resorte entre dos giros no sujeta', () => {
  const D = (z, p) => `D_{f}*grad(${z})·grad(${p})`, G = (z, p, s = (q) => `grad(${q})·[1;0]`) => `G_{s}*(${s('v')}-${z})*(${s('η')}-${p})`;
  const cab = ["D_{f}:1000'N*m^2", "G_{s}:1e6'N", "P:10'N", "k_{r}:100'N*m", "k_{s}:1000'N/m", "L_{o}:1'm", "v:UnknownFun(Viga; 1'mm)", 'η:TestFun(v)'], uno = ['θ:UnknownFun(Viga; 1)', 'ψ:TestFun(θ)'], dos = ['θ_{1}:UnknownFun(Uno; 1)', 'ψ_{1}:TestFun(θ_{1})', 'θ_{2}:UnknownFun(Dos; 1)', 'ψ_{2}:TestFun(θ_{2})'];
  const sale = (d, mas, ec, conds, o = '') => { addText(d, addPoint(d, 0, -9e6, true), [...cab, ...mas, `Ec::${ec}`, ...conds.map((c, i) => `c${i + 1}::${c} == 0`), `m:FEModel(Steady(Ec); [${conds.map((c, i) => 'c' + (i + 1)).join('; ')}]; [v]; 1${o})`].map((x) => `$${x}$`).join('\n'), {}); return exportOnelab(d).pro; };
  const recta = (...a) => { const d = newDoc(), n = 'ABCDEFG'; d.grps = { g: { name: 'Viga' } }; const P = a[0].map((x, i) => { const q = addPoint(d, x, 0, true); d.pts[q].name = n[i]; return q; }); P.slice(1).forEach((q, i) => { const l = addLine(d, P[i], q); d.lines[l].name = ['Uno', 'Dos'][i]; d.lines[l].grp = 'g'; }); return sale(d, ...a.slice(1)); };
  const junta = `int_(Viga) (${D('θ', 'ψ')}+${G('θ', 'ψ')})`, partida = `int_(Viga) (${D('θ', 'ψ')}+G_{s}*((grad(v)·[1;0])*(grad(η)·[1;0])+θ*ψ-θ*(grad(η)·[1;0])))+int_(Uno) (-G_{s}*(grad(v)·[1;0])*ψ)`;
  for (const e of [junta, partida]) assert.match(recta([0, 1000], uno, `${e} == P*η(B)`, ['v(A)', 'θ(A)']), /Name H_v; Type Form0;\s*BasisFunction .*BF_Node_2E/);
  const art = `int_(Uno) (${D('θ_{1}', 'ψ_{1}')}+${G('θ_{1}', 'ψ_{1}')})+int_(Dos) (${D('θ_{2}', 'ψ_{2}')}+${G('θ_{2}', 'ψ_{2}')})+k_{r}*(θ_{1}(B)-θ_{2}(B))*(ψ_{1}(B)-ψ_{2}(B)) == P*(η(C)-2*η(B))`;
  assert.throws(() => recta([0, 500, 1000], dos, art, ['v(A)']), /mecanismo: el nodo C/);
  recta([0, 500, 1000], dos, art, ['v(A)', 'θ_{1}(A)']);
  recta([0, 0.01, 1000], uno, `${junta} == P*η(C)`, ['v(A)', 'v(B)']); // dos apoyos muy juntos si sujetan
  // una palanca de 1 m en A: gira con la viga alrededor de B solo si la viga mide 1 m, sea cual sea la unidad del dibujo
  const palanca = `${junta}+k_{s}*(v(A)+L_{o}*θ(A))*(η(A)+L_{o}*ψ(A)) == P*η(A)`;
  assert.throws(() => recta([0, 1000], uno, palanca, ['v(B)']), /mecanismo/); recta([0, 900], uno, palanca, ['v(B)']);
  assert.throws(() => recta([0, 1000], uno, `int_(Viga) (${G('θ', 'ψ')}) == P*η(B)`, ['v(A)', 'θ(A)']), /mecanismo/, 'sin el termino de doblarse');
  const arco = (g0, g1, conds) => { const d = newDoc(), q = (g, n, r = 1000) => { const p = addPoint(d, r * Math.cos(g * Math.PI / 180), r * Math.sin(g * Math.PI / 180), true); d.pts[p].name = n; return p; }, e = addArc(d, q(0, 'O', 0), q(g0, 'A'), q(g1, 'B'), 1000); d.arcs[e].name = 'Viga'; return sale(d, uno, `int_(Viga) (${D('θ', 'ψ')}+${G('θ', 'ψ', (f) => `grad(${f})·([-y;x]/L_{o})`)}) == P*η(B)`, conds, '; O'); };
  for (const [a, b] of [[0, 90], [90, 180], [180, 270], [-90, 0], [30, 75], [0, 180], [0, 270]]) { arco(a, b, ['v(A)', 'θ(A)']); assert.throws(() => arco(a, b, ['v(A)']), /mecanismo/, `arco ${a} a ${b}`); }
});

t('el momento de una viga: κ y γ no dependen de como se dibujo la linea, y su valor lleva la correccion por equilibrio', () => {
  const hace = (A, B, reves, { K = 'κ(θ)*κ(ψ)', G = 'γ(u;θ)*γ(w;ψ)', paso = 'Steady(Ec)', mas = [], masa = '', M = 'D_{f}*κ(θ)', origen = '', cond = 'θ(A)', rigido = false, pide = 'M; a; b' } = {}) => {
    const d = newDoc(), p = (q, n) => { const i = addPoint(d, ...q, true); d.pts[i].name = n; return i; }, a = p(A, 'A'), b = p(B, 'B'), l = reves ? addLine(d, b, a) : addLine(d, a, b); d.lines[l].name = 'Viga';
    addText(d, addPoint(d, 0, -9000, true), ["D_{f}:57'N*m^2", "G_{s}:2e6'N", "E_{x}:7e6'N", "r_{o}:0.3'kg/m", ...mas, "u:UnknownFun(Viga; [1'mm; 1'mm])", 'w:TestFun(u)', 'θ:UnknownFun(Viga; 1)', 'ψ:TestFun(θ)', `Ec::int_(Viga) (E_{x}*ε(u)*ε(w)+D_{f}*${K}+G_{s}*${G}${masa}) == ${masa ? '0' : "[0;-10]'N*w(B)"}`, 'c1::u(A) == 0', `c2::${rigido ? 'θ(Viga) == const' : cond + ' == 0'}`, `M::${M}'(N*m)`, 'a::max(M)', 'b::M(A)', 'c::u(B)', `m:FEModel(${paso}; [c1; c2]; [${masa ? 'u' : pide}]; 1${origen})`].map((x) => `$${x}$`).join('\n'), { h: 3 });
    return exportOnelab(d);
  };
  const sentido = (x) => { const P = [...x.geo.matchAll(/^Point\(\d+\) = \{([^,]*), ([^,]*),/gm)].map((q) => [+q[1], +q[2]]), [i, j] = x.geo.match(/^Line\(1\) = \{(.*?)\}/m)[1].split(', ').map((n) => P[n - 1]); const k = /^Physical Curve.*\{-1\};/m.test(x.geo) ? -1 : 1; return [k * (j[0] - i[0]) + 0, k * (j[1] - i[1]) + 0]; };
  for (const [A, B] of [[[0, 0], [1000, 0]], [[0, 0], [600, 800]], [[0, 1000], [0, 0]], [[900, 0], [0, 300]]]) {
    const s = sentido(hace(A, B, false)); assert.deepEqual(sentido(hace(A, B, true)), s); assert.ok(s[0] > 1e-9 || (Math.abs(s[0]) < 1e-9 && s[1] > 0), s.join());
  }
  const p = hace([0, 0], [1000, 0]).pro;
  assert.match(p, /Name m\d+; Value .*zz_flujo\[/); assert.match(p, /Solve\[S1\];[\s\S]*Generate\[S_zz\]; Solve\[S_zz\]/, 'el equilibrio se calcula despues, sin tocar la solucion');
  for (const f of [/Print\[ m\d+, OnElementsOf .*Depth 4/, /Print\[ r1, OnElementsOf .*Depth 4, File "r1\.pos"/, /Print\[ r1, OnElementsOf .*Depth 4, .*"r1_linea\.txt"/]) assert.match(p, f, 'el mayor, el mapa y la tabla de la app miran los mismos puntos');
  assert.match(hace([0, 0], [1000, 0], false, { K: "(1+x/(1'm))*κ(θ)*κ(ψ)", origen: '; A' }).pro, /zz_flujo/, 'seccion variable');
  assert.match(hace([0, 0], [1000, 0], false, { K: 'grad(θ)·grad(ψ)', M: 'D_{f}*grad(θ)·[1;0]' }).pro, /zz_flujo/, 'tambien si la ecuacion se escribe con grad');
  assert.doesNotMatch(hace([0, 0], [1000, 0], false, { paso: 'Modes(Ec; 2)', masa: '+r_{o}*deriv(u; t; 2)·w' }).pro, /zz_/);
  assert.doesNotMatch(hace([0, 0], [1000, 0], false, { cond: 'θ(Viga)' }).pro, /zz_/, 'un giro impuesto en toda la linea es una carga que la ecuacion no nombra');
  { const p = hace([0, 0], [1000, 0], false, { rigido: true }).pro; assert.match(p, /GroupOfNodesOf|GroupsOfNodesOf/); assert.doesNotMatch(p, /zz_/, 'un giro uniforme pero desconocido, tambien'); }
  assert.match(p, /GeoElement Line; NumberOfPoints 10;/);
  { // pedir un resultado no cambia ni la ecuación, ni los puntos de integración, ni la geometría
    const con = hace([0, 0], [-1000, 0]), sin = hace([0, 0], [-1000, 0], false, { pide: 'c' }), quita = (g) => g.split('\n').filter((l) => !l.startsWith('Physical Curve')).join('\n');
    assert.match(con.pro, /zz_/); assert.doesNotMatch(sin.pro, /zz_/); assert.match(sin.pro, /GeoElement Line; NumberOfPoints 10;/); assert.equal(quita(con.geo), quita(sin.geo));
  }
  assert.match(p, /_falta; Value \{ Integral .*Integration Iv;/, 'el residuo se mira con otros puntos'); assert.match(p, /_pico, [^;]*Depth 5,/); assert.match(p, /> 0 \? 1 : 0\)/, 'sin flujo pero con carga perdida, avisa');
  assert.match(hace([0, 0], [-1000, 0], false, { pide: 'u' }).pro, /Depth 4/, 'los mapas y extremos miran dentro del elemento aunque no se pida M');
  { // una línea aparte con muchos elementos no cambia cómo se mira la viga: los extremos, igual; el mapa, nunca sin el medio
    const viga = (n, mayor = 'max(T)') => { const d = newDoc(), q = (x, y, m) => { const i = addPoint(d, x, y, true); d.pts[i].name = m; return i; }; for (const [m, y, a, b] of [['Viga', 0, 'A', 'B'], ['Otra', 500, 'C', 'D']]) d.lines[addLine(d, q(0, y, a), q(1000, y, b))].name = m;
      addText(d, addPoint(d, 0, -9000, true), ["D_{f}:57'N*m^2", "G_{s}:2e6'N", "q_{o}:3'N/m", "u:UnknownFun(Viga; 1'mm)", 'w:TestFun(u)', 'θ:UnknownFun(Viga; 1)', 'ψ:TestFun(θ)', 'T:UnknownFun(Otra; 1)', 'τ:TestFun(T)', 'Ec::int_(Viga) (D_{f}*κ(θ)*κ(ψ)+G_{s}*γ(u;θ)*γ(w;ψ)) == int_(Viga) (q_{o}*w)', 'Et::int_(Otra) (grad(T)·grad(τ)) == 0', 'c1::u(A) == 0', 'c2::u(B) == 0', 'c3::T(C) == 0', 'c4::T(D) == 1', 'M::D_{f}*κ(θ)', 'a::max(M)', `b::${mayor}`, 'm:FEModel(Steady([Ec; Et]); [c1; c2; c3; c4]; [a; b; M; T])', `Ma:Mesh([Viga; Otra]; [Divisions(1); Divisions(${n})])`, 'S:femsolve(m; Ma)'].map((x) => `$${x}$`).join('\n'), { h: 3 });
      return [...textVars(d).solicitudes.values()][0].pro.match(/Print\[ (?:m|r)\d+, OnElementsOf.*/g); };
    const pocos = viga(9), muchos = viga(3000), de = (l, k) => l.filter((x) => x.startsWith(`Print[ m`)).map((x) => /Depth \d/.exec(x)?.[0])[k];
    assert.deepEqual([de(pocos, 0), de(muchos, 0)], ['Depth 4', 'Depth 4']); assert.deepEqual([de(pocos, 1), de(muchos, 1)], [undefined, undefined], 'una recta entre dos nodos no lo necesita');
    assert.ok(muchos.some((x) => /^Print\[ r.*Depth 4/.test(x)), 'los mapas miran igual en una malla grande');
    assert.match(viga(9, 'max(T*(1-T))').find((x) => /^Print\[ m2,/.test(x)) ?? '', /Depth 4/, 'el mayor de b*(1-b) cae adentro, aunque b sea una recta');
  }
  for (const r of ['min(abs(M))', 'min(M^2)', 'max(min(M; -M))']) assert.match(hace([0, 0], [1000, 0], false, { pide: r }).pro, /zz_cruce\d+_1_1\[\] = /, `${r}: el lugar donde el momento cambia de signo se busca aparte`);
  assert.match(p, /zz_flujo\[\] = [\s\S]*zz_busca(\d+)_1\[\] = [\s\S]*CompX\[\$zz_en\1\]/, 'el mayor y su lugar se buscan dentro de cada tramo, con la formula');
  assert.match(p, /zz_pendiente\[\] = \(Fabs/, 'una rigidez que se anula'); assert.match(p, /zz_P8\[\]/, 'la carga, hasta el grado 7'); assert.match(p, /StoreMaxInRegister \d+ \];[\s\S]*Comprobacion\/Lo que falta de la carga/, 'y lo que falte se mide');
  assert.throws(() => hace([0, 0], [1000, 0], false, { mas: ["γ:3'N"] }), /«γ» ya tiene un valor/);
  assert.throws(() => hace([0, 0], [1000, 0], false, { G: 'γ(u)*γ(w)' }), /γ\(u; θ\)/);
});

// el primero en pedir κ elegía el sentido de una línea compartida: cambiar el orden de los resultados cambiaba su signo
t('el sentido de una linea sale de la forma, no de que resultado se pide primero', () => {
  const geo = (res, ramas = 0) => {
    const d = newDoc(), q = (x, y, n) => { const p = addPoint(d, x, y, true); d.pts[p].name = n; return p; }, O = q(0, 0, 'O'), P = [q(1000, 0, 'A'), q(0, 1000, 'B'), q(-1000, 0, 'C'), q(0, -1000, 'D')]; d.grps = { g: { name: 'Aro' } };
    P.forEach((a, i) => { const e = addArc(d, O, a, P[(i + 1) % 4], 1000); d.arcs[e].grp = 'g'; d.arcs[e].name = ['Uno', 'Dos', 'Tres', 'Cuatro'][i]; });
    if (ramas) { d.grps.h = { name: 'Ramas' }; for (const [a, b] of [[P[0], q(2000, 0, 'E')], [P[2], q(-2000, 0, 'F')]]) { const l = addLine(d, ...(ramas === 1 ? [a, b] : [b, a])); d.lines[l].grp = 'h'; } }
    addText(d, addPoint(d, 0, -9000, true), [...(ramas ? ['α:UnknownFun(Ramas; 1)', 'ρ:TestFun(α)', 'Eb::int_(Ramas) (grad(α)·grad(ρ)) == 0', 'c5::α(E) == 0', 'c6::α(F) == 0'] : []), "L_{o}:1'm", 'θ:UnknownFun(Aro; 1)', 'ψ:TestFun(θ)', 'β:UnknownFun(Tres; 1)', 'η:TestFun(β)', 'Ec::int_(Aro) (grad(θ)·grad(ψ))+int_(Tres) (grad(β)·grad(η)) == 0', 'c1::θ(C) == 0', 'c2::θ(D) == 1', 'c3::β(C) == 0', 'c4::β(D) == 1', 'K::L_{o}*κ(θ)', 'Q::L_{o}*κ(β)', `m:FEModel(${ramas ? '[Steady(Ec); Steady(Eb)]' : 'Steady(Ec)'}; [c1; c2; c3; c4${ramas ? '; c5; c6' : ''}]; [${res}]; 1; O)`].map((x) => `$${x}$`).join('\n'), { h: 3 });
    const g = exportOnelab(d).geo, p = Object.fromEntries([...g.matchAll(/^Point\((\d+)\) = \{([^,]+, [^,]+),/gm)].map((x) => [x[1], x[2]]));
    const gira = new Set([...g.matchAll(/^Physical Curve.*\{(.*)\};/gm)].flatMap((x) => x[1].split(', ').filter((y) => y < 0).map((y) => String(-y))));
    return [...g.matchAll(/^Circle\((\d+)\) = \{(\d+),.* (\d+)\}/gm)].map((x) => (gira.has(x[1]) ? `${p[x[3]]} a ${p[x[2]]}` : `${p[x[2]]} a ${p[x[3]]}`)).sort();
  };
  assert.deepEqual(geo('K; Q'), geo('Q; K')); assert.deepEqual(geo('K; Q'), geo('Q')); assert.ok(geo('K').length >= 4);
  for (const r of [1, 2]) assert.deepEqual(geo('K', r), geo('K'), 'dos ramas de otro problema no parten el aro');
});

// una malla con todos los nodos en una vertical es para GetDP un problema en x: S.T(B) daba 0 sin avisar
t('un modelo de una sola linea vertical lleva un punto auxiliar; los demas no', () => {
  const geo = (x, y) => { const d = newDoc(), p = (a, b, n) => { const q = addPoint(d, a, b, true); d.pts[q].name = n; return q; }, l = addLine(d, p(300, 0, 'A'), p(300 + x, y, 'B')); d.lines[l].name = 'Varilla'; addText(d, addPoint(d, 0, -900, true), ["T:UnknownFun(Varilla; 1'K)", 'w:TestFun(T)', "k:200'(W/(m*K))", "g:1e5'W/m^3", 'Ec::int_(Varilla) (k*grad(T)·grad(w)) == int_(Varilla) (g*w)', 'c1::T(A) == 0', 'm:FEModel(Steady(Ec); [c1]; [T(B)]; 1)'].map((z) => `$${z}$`).join('\n'), {}); return exportOnelab(d).geo; };
  assert.match(geo(0, 1000), /Point\(3\) = \{0\.001, 0, 0, 1\};[\s\S]*Physical Point\(9999\) = \{3\};/);
  for (const [x, y] of [[1000, 0], [600, 800]]) assert.doesNotMatch(geo(x, y), /9999/);
});

t('la ecuacion suma cargas en puntos distintos, y un factor comun se reparte', () => {
  const pro = (f) => { const d = newDoc(), p = (x, y, n) => { const q = addPoint(d, x, y, true); d.pts[q].name = n; return q; }, l = addLine(d, p(0, 0, 'A'), p(1000, 0, 'B')); d.lines[l].name = 'Varilla'; addText(d, addPoint(d, 0, -900, true), ["u:UnknownFun(Varilla; 1'mm)", 'w:TestFun(u)', "K_{a}:1e6'N", "F_{1}:10'N", "F_{2}:20'N", "k_{s}:5'N/m", `Ec::int_(Varilla) (K_{a}*grad(u)·grad(w))+k_{s}*u(A)*w(A) == ${f}`, 'c1::u(A) == 0', 'm:FEModel(Steady(Ec); [c1]; [u]; 1)'].map((z) => `$${z}$`).join('\n'), {}); return exportOnelab(d).pro; };
  assert.doesNotThrow(() => pro('F_{1}*w(B)+F_{2}*w(A)')); assert.doesNotThrow(() => pro('2*(F_{1}*w(B)-F_{2}*w(A))')); assert.doesNotThrow(() => pro('F_{1}*w(B)+int_(Varilla) (F_{2}/1\'m*w)'));
});

// GetDP suma un valor en un punto una vez por cada aparición de la parte en el soporte: repetida, S.u(B) y max(N) salían al doble que el mapa
t('la ecuacion partida en integrales no repite partes en el soporte, y un termino escrito dos veces sigue contando dos veces', () => {
  const pro = (ec) => { const d = JSON.parse(readFileSync(new URL('../ejemplos/grua-1d.acad', import.meta.url), 'utf8')).doc, x = md(d); assert.ok(/\$Ec::[^$]*\$/.test(x.text)); x.text = x.text.replace(/\$Ec::[^$]*\$/, () => `$Ec::${ec} == F*w(B)$`); return exportOnelab(d).pro; };
  const I = (r) => `int_(${r}) (E_{al}*A_{b}*ε(u)*ε(w))`;
  const soporte = (p) => { const de = (n) => p.match(new RegExp(`^\\s*${n} = Region\\[\\{(.*?)\\}\\];`, 'm'))[1].split(', ').flatMap((x) => (/^\d+$/.test(x) ? [x] : de(x))); return de('Sop_u_x'); };
  const junta = pro(I('Barras')), dos = pro(`${I('CB')}+${I('BA')}`), mas = pro(`${I('Barras')}+${I('CB')}`), l = soporte(junta);
  assert.equal(new Set(l).size, l.length);
  for (const p of [dos, mas]) { const s = soporte(p); assert.equal(new Set(s).size, s.length, s.join()); assert.deepEqual([...s].sort(), [...l].sort()); }
  assert.match(junta, /Sop_u_x = Region\[\{Barras, /, 'sin partes repetidas el archivo no cambia, y los resultados guardados siguen valiendo');
  assert.ok(/In Barras;/.test(mas.split('Equation {')[1]) && /In CB;/.test(mas.split('Equation {')[1]), 'los dos terminos siguen en la ecuacion');
});

console.log(`\n${passed} pruebas de ONELAB pasaron`);
