// Conversor SMath -> A-CAD (tools/sm2acad.mjs): fórmulas en RPN, programas, nombres, textos y el informe de lo que no traduce.
import assert from 'node:assert/strict';
import { convertSm, convertExpr } from '../tools/sm2acad.mjs';
import { textVars } from '../src/params.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// RPN en texto: «x» operando · «'abc» cadena · «+/2» operador (n argumentos) · «el:3» función con n argumentos · «(» paréntesis
function rpn(src) {
  return src.trim().split(/\s+/).map((k) => {
    if (k === '(') return '<e type="bracket">(</e>';
    if (k.startsWith("'")) return k.length === 1 ? '<e type="operand" style="string" />' : `<e type="operand" style="string">${esc(k.slice(1))}</e>`;
    if (k[0] === '@') return `<e type="operand" style="unit">${esc(k.slice(1))}</e>`; // «@day»: operando de estilo unit
    let m = k.match(/^(.+)\/([12])$/);
    if (m && /^[^A-Za-z0-9α-ω]+$/.test(m[1])) return `<e type="operator" args="${m[2]}">${esc(m[1])}</e>`;
    m = k.match(/^(.+):(\d+)$/);
    if (m) return `<e type="function" args="${m[2]}">${esc(m[1])}</e>`;
    return `<e type="operand">${esc(k)}</e>`;
  }).join('');
}
const math = (src, top = 0, left = 0) => `<region left="${left}" top="${top}" width="10" height="10"><math><input>${rpn(src)}</input></math></region>`;
const sm = (...regions) => `<?xml version="1.0"?><worksheet xmlns="http://smath.info/schemas/worksheet/1.0"><regions type="content">${regions.join('')}</regions></worksheet>`;
// Región table de SMath: body = zonas internas (body, header…), regs = hermanos de <regions> (description), inp = RPN de los datos
const tb = (body, regs = '', inp = '<e type="operand">2024</e><e type="function" args="1">calendar</e>', attrs = '') => `<region left="100" top="200" width="10" height="10"><table id="1" frameBorderSize="2,2,2,2" frameBorderColor="Black,Black,Black,Black"${attrs}><regions header="False" lstub="False" units="False,Top" rstub="False" footer="False" footnote="False" caption="False,Bottom">${body}</regions>${regs}${inp ? `<input>${inp}</input>` : ''}</table></region>`;
const texts = (xml, o) => { const { file, report } = convertSm(xml, o); return { tx: Object.values(file.doc.texts).map((x) => x.text), file, report }; };
const one = (src) => texts(sm(math(src))).tx[0];

const fdef = (body) => `x f:1 ${body} :/2`; // f(x): cuerpo

t('findrows(M; f; c): las filas de M con f en la columna c (0 si no hay); comparado con 0 es «¿hay alguna?»', () => {
  assert.equal(one('M 4 2 findrows:3'), '$$if(sum(M_(:,2) == 4) == 0; 0; M_(find(M_(:,2) == 4),:))=$$');
  assert.equal(one('x 1 3 5 3 1 mat:5 i 1 findrows:3 0 !=/2 :/2'), '$$x:sum(([1; 3; 5])_(:,1) == j) != 0$$');
  const e = convertExpr('findrows(M,"IPE 100",1)').text;
  assert.equal(e, 'if(sum(strcmp(M_(:,1); "IPE 100")) == 0; 0; M_(find(strcmp(M_(:,1); "IPE 100")),:))');
});

t('sum(expr; k; desde; hasta) es la sumatoria de A-CAD; con Clear(k) de inicio se toma 1 y se avisa', () => {
  assert.equal(one('m 1 k el:3 k 1 M 1 -/2 sum:4'), '$$sumatoria(m_(1,k); k; 1; M - 1)=$$');
  assert.equal(one('m 1 k el:3 k k Clear:1 M 1 -/2 sum:4'), '$$sumatoria(m_(1,k); k; 1; M - 1)=$$');
  const w = convertExpr('sum(m_(1,k), k, Clear(k), M - 1)');
  assert.ok(!w.text || /sumatoria\(/.test(w.text));
  assert.equal(convertExpr('sum(v)').text, 'sum(v)'); // sin indice no cambia
});

t('cadenas: los escapes \\0020\\ y \\002E\\ de SMath son un espacio y un punto', () => {
  assert.equal(convertExpr('x:"IPE\\0020\\100\\002E\\5"').text, 'x:"IPE 100.5"');
});

t('una expresión suelta de SMath (modo línea de comandos)', () => {
  assert.equal(convertExpr('el(M,i,j)').text, 'M_(i,j)');
  assert.equal(convertExpr('x:=submatrix(M,2,3,1,4)').text, 'x:M_(2..3,1..4)');
  assert.equal(convertExpr("'NOW:line(JC.D(JC.DN(1601,1,1)+time(0)/'day+'UTC/24),1,1)").text, "NOW:seq(JC_{D}(JC_{DN}(1601; 1; 1) + time(0)/'day + 'UTC/24))");
  assert.equal(convertExpr('a.b.c+2^3^2*-x').text, 'a_{b.c} + 2^3^2*(-x)');
  assert.equal(convertExpr('3+2*i').text, '3 + 2*i');
  assert.equal(convertExpr('3+2*i', { imag: true }).text, '3 + 2*j');
  assert.equal(convertExpr('for(k,range(1,3),line(s:s+k,1,1))').text, '%\n  for k in 1..3:\n    s:s + k');
  assert.throws(() => convertExpr('a+('), /incompleta/);
});

t('unidades: un operando de estilo unit es una unidad (en A-CAD con apóstrofo); si el documento lo asigna es una variable', () => {
  assert.equal(one('x 0 time:1 @day / :/2'.replace('/ ', '//2 ')), "$$x:time(0)/'day$$");
  const r = texts(sm(math('@NOW 5 :/2'), math('y @NOW 1 el:2 :/2', 40)));
  assert.deepEqual(r.tx, ['$$NOW:5$$', '$$y:NOW_(1)$$']);
});

t('precedencia y paréntesis: se añaden solo donde hacen falta', () => {
  assert.equal(one('x a b +/2 c */2 :/2'), '$$x:(a + b)*c$$');
  assert.equal(one('x a b c */2 +/2 :/2'), '$$x:a + b*c$$');
  assert.equal(one('x a b c -/2 -/2 :/2'), '$$x:a - (b - c)$$');
  assert.equal(one('x a b ^/2 c ^/2 :/2'), '$$x:(a^b)^c$$');
  assert.equal(one('x a b c ^/2 ^/2 :/2'), '$$x:a^b^c$$');
  assert.equal(one('x 10 5 -/1 ^/2 :/2'), '$$x:10^(-5)$$');
  assert.equal(one('x a -/1 b ^/2 :/2'), '$$x:(-a)^b$$');
  assert.equal(one('c a b </2 :/2'), '$$c:a < b$$');
  assert.equal(one('c a 1 ≤/2 b 2 ≥/2 |/2 :/2'), '$$c:a <= 1 or b >= 2$$');
  assert.equal(one('c a b &/2 :/2'), '$$c:a and b$$');
});

t('matrices, índices y rangos', () => {
  assert.equal(one('M 1 2 3 4 2 2 mat:6 :/2'), '$$M:[1, 2; 3, 4]$$');
  assert.equal(one('x M 2 1 el:3 :/2'), '$$x:M_(2,1)$$');
  assert.equal(one('x v 3 el:2 :/2'), '$$x:v_(3)$$');
  assert.equal(one('r 1 4 range:2 :/2'), '$$r:1..4$$');
  assert.equal(one('r 5 1 range:2 :/2'), '$$r:5..-1..1$$'); // SMath baja solo; A-CAD pide el signo
  assert.equal(one('r 0.1 0.9 0.2 range:3 :/2'), '$$r:0.1..0.2..0.9$$'); // range(a; b; paso) -> a..paso..b
  assert.equal(one('r 360 360 -/1 315 range:3 :/2'), '$$r:360..-315..-360$$');
  assert.equal(one('s M 2 4 1 1 submatrix:5 :/2'), '$$s:M_(2..4,1..1)$$'); // submatrix -> índices
});

t('nombres: unidad imaginaria, puntos, # y reservados', () => {
  assert.equal(one('z 1 i +/2 :/2'), '$$z:1 + j$$'); // i sin definir = unidad imaginaria de SMath
  const r = texts(sm(math('t.ini 0 :/2'), math('p# 1 :/2'), math('j 2 :/2'), math('k i j +/2 :/2')));
  assert.deepEqual(r.tx, ['$$t_{ini}:0$$', '$$pN:1$$', '$$jj:2$$', '$$k:j + jj$$']); // j es la unidad en A-CAD: la variable pasa a jj
  assert.equal(r.report.renames['t.ini'], 't_{ini}');
  assert.equal(texts(sm(math('a.b.c 1 :/2'))).tx[0], '$$a_{b.c}:1$$'); // sin llaves anidadas
});

t('funciones: horzcat, vertcat, strcat y lo que falta se informa', () => {
  assert.equal(one('x a b augment:2 :/2'), '$$x:horzcat(a; b)$$');
  assert.equal(one('x a b stack:2 :/2'), '$$x:vertcat(a; b)$$');
  assert.equal(one("x 'a 'b concat:2 :/2"), '$$x:strcat("a"; "b")$$');
  assert.ok('numden' in texts(sm(math('q x numden:1 :/2'))).report.unknown, 'numden no existe en A-CAD y se informa');
  const g = texts(sm(math('x 3 Gamma:1 :/2')));
  assert.equal(g.tx[0], '$$x:gamma(3)$$');
  assert.deepEqual(g.report.unknown, {}, 'gamma ya existe en A-CAD');
  assert.equal(one('x v length:1 :/2'), '$$x:numel(v)$$');
});

t('programas: line/for/while/if pasan a un script con sangría', () => {
  // f(x): line(s:0; for(k; range(1; x); s:s+k); s; 3; 1)
  const f = fdef('s 0 :/2 k 1 x range:2 s s k +/2 :/2 for:3 s 3 1 line:5');
  assert.deepEqual(one(f).split('\n'), ['% f(x):', '  s:0', '  for k in 1..x:', '    s:s + k', '  s']);
  const w = fdef('a 0 :/2 a 3 </2 a a 1 +/2 :/2 while:2 a 3 1 line:5');
  assert.deepEqual(one(w).split('\n'), ['% f(x):', '  a:0', '  while a < 3:', '    a:a + 1', '  a']);
});

t('if de 3 y de varios argumentos, y cases (valor primero)', () => {
  // if(c1; v1; c2; v2; sino) en una fórmula: if anidados
  assert.equal(one(fdef('x 0 </2 1 x 5 </2 2 3 if:5')), '$$f(x):if(x < 0; 1; if(x < 5; 2; 3))$$');
  // cases(v1; c1; v2; c2; sino): el valor va antes de su condición
  assert.equal(one(fdef('1 x 0 </2 2 x 5 </2 3 cases:5')), '$$f(x):if(x < 0; 1; if(x < 5; 2; 3))$$');
  // como última sentencia de un script: if / elif / else con return
  const s = fdef('a 1 :/2 x 0 </2 1 x 5 </2 2 3 if:5 2 1 line:4');
  assert.deepEqual(one(s).split('\n'), ['% f(x):', '  a:1', '  if x < 0:', '    return 1', '  elif x < 5:', '    return 2', '  else:', '    return 3']);
});

t('«≡»: asignación solo en la raíz; dentro de una condición es igualdad y no define una función', () => {
  assert.equal(one('x 5 ≡/2'), '$$x:5$$');
  const r = texts(sm(math(fdef('x 2 mod:2 0 ≡/2 1 0 if:3'))));
  assert.equal(r.tx[0], '$$f(x):if(mod(x; 2) == 0; 1; 0)$$');
  assert.ok(!('mod' in r.report.renames), 'mod no se renombra: no es una definición');
});

t('asignar a un elemento o un for suelto en la raíz es un bloque %', () => {
  assert.deepEqual(one('v 2 el:2 5 :/2').split('\n'), ['%', '  v_(2):5']);
  assert.deepEqual(one('i 1 3 range:2 s s i +/2 :/2 for:3').split('\n'), ['%', '  for i in 1..3:', '    s:s + i']);
});

t('sys: como sentencia cada elemento es una línea del bloque; como valor se informa; solo para una gráfica se omite', () => {
  // sys(a:1; b:a*2; 2; 1) en la raíz -> bloque %
  const blk = one('a 1 :/2 b a 2 */2 :/2 2 1 sys:4');
  assert.deepEqual(blk.split('\n'), ['%', '  a:1', '  b:a*2']);
  // como valor: matriz heterogénea en columna (sin la cola «N; 1») y aviso
  const v = texts(sm(math('x a b 2 1 sys:4 :/2'), math('y x 1 el:2 :/2')));
  assert.equal(v.tx[0], '$$x:[a; b]$$');
  assert.ok('sys→matriz heterogénea' in v.report.mapped);
  // una lista que solo alimenta una gráfica se omite
  const plot = '<region left="0" top="90"><plot><input><e type="operand">x</e></input></plot></region>';
  const g = texts(sm(math('x M 1 1 sys:3 :/2'), plot));
  assert.deepEqual(g.tx, []);
  assert.ok(g.report.skipped.some((q) => q.includes('lista sys «x» omitida')));
  // y sus elementos pasan a series de la gráfica (y vs x: columna 2 contra columna 1)
  assert.deepEqual(Object.values(g.file.doc.graphs)[0].series, ['M_(:,2) vs M_(:,1)']);
});

t('textos, secciones y controles', () => {
  const xml = sm(
    '<region top="0"><area collapsed="true"><title lang="eng"><p>Datos</p></title></area>' + math('a 1 :/2', 20) + '<region top="60"><area terminator="true" /></region></region>',
    '<region left="10" top="90"><text lang="eng"><p>línea 1\nlínea 2</p></text></region>',
    '<region left="10" top="120"><radiobuttonlist input="~L" selected="2"><ul><li>"a"</li><li>"b"</li></ul><input><e type="operand">Idioma</e></input></radiobuttonlist></region>',
    '<region left="10" top="150"><plot><input><e type="operand">a</e></input></plot></region>',
  );
  const r = texts(xml);
  assert.deepEqual(r.tx, ['## Datos', '$$a:1$$', 'línea 1\nlínea 2', '$$Idioma:2$$']);
  assert.deepEqual(Object.values(r.file.doc.graphs).map((g) => g.series), [['a_(:,2) vs a_(:,1)']], 'la gráfica pasa a A-CAD');
});

t('el archivo resultante es un dibujo de A-CAD válido y sin errores para fórmulas sencillas', () => {
  const { file } = convertSm(sm(math('a 3 :/2', 0), math('b a 2 */2 :/2', 30), math('x f:1 x x */2 :/2', 60)));
  assert.equal(file.app, 'a-cad');
  const d = file.doc;
  assert.equal(Object.keys(d.texts).length, 3);
  for (const x of Object.values(d.texts)) assert.ok(d.pts[x.pt], 'cada texto tiene su punto de inserción');
  const st = textVars(d);
  assert.equal(st.errs.size, 0, [...st.errs.values()].join('; '));
  assert.equal(st.vals.b.v, 6);
});

t('la región table pasa a una tabla del dibujo: datos, estilo, título', () => {
  const body = '<body rows="1" cols="1" align="Left" borderSize="0,0" borderColor="Black,Black" bgColor="#96BAB5,White" color="Black,Black" style="Rows" font="Fira Code, 12pt"><tr><td>x</td></tr></body>';
  const desc = '<description active="true" position="Top"><content><p>nota (*)</p></content></description>';
  const { file, report } = convertSm(sm(tb(body, desc)));
  const T = Object.values(file.doc.tables)[0];
  assert.equal(T.src, 'calendar(2024)');
  assert.equal(T.zones.body.al, 'l'); assert.equal(T.zones.body.bg, '#96bab5'); assert.equal(T.zones.body.bg2, '#ffffff');
  assert.equal(T.frame.border, 2); assert.equal(T.frame.inb, 0);
  assert.equal(T.caption, 'nota (*)');
  assert.ok(Math.abs(T.sz - 12 * 25.4 / 72) < 1e-9);
  assert.equal(T.x, 100 * 25.4 / 96 + 20);
  assert.equal(report.mapped['tabla'], 1);
  assert.ok(!report.skipped.some((q) => /tabla/.test(q)));
});
t('zonas activadas con expresion, caption abajo y tabla fija de escalares', () => {
  const body = '<body rows="1" cols="2" align="Center" borderSize="1,1" borderColor="Black,Black" bgColor="White,White" color="Black,Black" style="Uniform" font="Arial, 10pt"><tr><td>1</td><td>"a"</td></tr></body><header input="mat(1,2,1,2)" align="Center" bgColor="#00FF00,White" color="Black,Black" />';
  const regs = '';
  const xml = sm(tb(body, regs, '', '').replace('header="False"', 'header="True"').replace('caption="False,Bottom"', 'caption="True,Bottom"').replace('</regions>', '<caption text="Tabla %T" /></regions>'));
  const T = Object.values(convertSm(xml).file.doc.tables)[0];
  assert.equal(T.src, '[1, "a"]');
  assert.equal(T.header, '[1, 2]'); assert.equal(T.zones.header.bg, '#00ff00');
  assert.equal(T.note, 'Tabla 1'); assert.ok(!T.caption);
  assert.equal(T.frame.inner, 'hv');
});
t('cadena de SMath con comillas internas sin escapar: se lee entera y sale con comillas dobladas', () => {
  const r = convertExpr('mat("init:","eval(Objeto2D.name:"self")",1,2)');
  assert.equal(r.text, '["init:", "eval(Objeto2D.name:""self"")"]');
  assert.equal(convertExpr('mat("init:","eval(Objeto2D.name:""self"")",1,2)').text, r.text);
  assert.throws(() => convertExpr('f("abc'), /cerrar la cadena/);
});
console.log(`\n${passed} pruebas de sm2acad`);
