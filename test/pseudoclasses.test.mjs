// Biblioteca PseudoClasses (PC): clases, instancias, herencia, métodos, estado con wfile/rfile y registro. Se prueba insertada en un dibujo.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textVars } from '../src/params.js';
import { addGraph, computeGraph } from '../src/graphs.js';
import { libPayload, checkLibrary } from '../src/library.js';
import { setDecimal } from '../src/locale.js';
import { setDataBackend, takeDataWrites, clearDataWrites, dataChanged } from '../src/datastore.js';
import { libDoc, demoDoc, EXPORTS, SCRIPTS } from '../tools/pseudoclasses/lib.mjs';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const L = libDoc(), P = libPayload(L);
let store = new Map();
const fresh = () => { store = new Map(); setDataBackend(store); clearDataWrites(); };
const mk = (...lines) => {
  const d = newDoc(); d.decimal = '.';
  const id = addText(d, addPoint(d, 0, 300), '▸ PC', { anchor: 'tl' }); d.texts[id].lib = P;
  lines.forEach((l, i) => addText(d, addPoint(d, 0, 280 - i * 10), l.startsWith('%') ? l : '$$' + l + '$$', {}));
  return d;
};
const run = (...lines) => { fresh(); const d = mk(...lines); return textVars(d); };
// un cambio confirmado: se calcula y lo que wfile anotó se graba (como main.js: flushData)
const confirm = (d) => { clearDataWrites(); dataChanged(); const s = textVars(d); for (const [n, x] of takeDataWrites()) store.set(n, x); dataChanged(); return s; };
const err = (s, n) => [...s.errs].find(([k]) => k === n)?.[1];
const str = (s, n) => s.vals[n]?.str, num = (s, n) => s.vals[n]?.v, mat = (s, n) => s.vals[n]?.mat;
const NOERR = (s) => assert.equal(s.errs.size, 0, [...s.errs.values()].join(' | '));
const Rect = 'Rect:[["name","self"];["class","Rect"];["b",2];["h",3];["area","~self_{b}*self_{h}"];["fixed","=self_{b}*self_{h}"]]';

t('la biblioteca pasa la revisión y publica sus funciones (lo demás viaja como dependencia)', () => {
  assert.deepEqual(checkLibrary(L), []);
  assert.deepEqual(EXPORTS.filter((n) => !SCRIPTS[n]), []);
  assert.deepEqual(P.defs.map((d) => d.name).filter((n) => !EXPORTS.includes(n)).sort(), ['chk', 'chkc', 'dump', 'extcls', 'fname', 'islazy', 'mkinst', 'onestep', 'raw', 'regname', 'rd', 'rowof', 'spre', 'stail', 'tailn', 'tstep', 'bindparams', 'wr'].sort());
});

t('inst: crea las variables n_{atributo}, «self» pasa a ser el nombre, «=» calcula vectores y «~» queda como texto; valida el nombre', () => {
  const s = run('Droid:[["name","self"];["PowerOn",0];["msg","Hi! I\'m self"];["p","=[0;10]"]]', 'R2D2:PC.inst(Droid; "R2D2")');
  NOERR(s);
  assert.equal(str(s, 'R2D2'), 'R2D2'); assert.equal(str(s, 'R2D2_{msg}'), "Hi! I'm R2D2"); assert.deepEqual(mat(s, 'R2D2_{p}'), [[0], [10]]);
  assert.equal(str(s, 'R2D2_{attrs}'), 'name,PowerOn,msg,p,');
  assert.match(err(run('c:PC.inst([["a",1]]; 5)'), 'c'), /va entre comillas/);
  assert.match(err(run('c:PC.inst([["a",1]]; "BB_8")'), 'c'), /no puede llevar «_»/);
  assert.match(err(run('c:PC.inst([["a",1]]; "")'), 'c'), /vacío/);
  assert.match(err(run('zz:PC.inst("x"; "a")'), 'zz'), /la clase es una matriz/);
  assert.match(err(run('zz:PC.extend("x"; [["a",1]])'), 'zz'), /la clase es una matriz/);
});

t('get, has, set, addattr: errores claros; un atributo «~» se calcula al leerlo y «=» se queda con el valor de cuando se creó', () => {
  const s = run(Rect, 'r:PC.inst(Rect; "r")', 'a0:PC.get("r"; "area")', 'f0:PC.get("r"; "fixed")', 'x:PC.set("r"; "b"; 10)', 'a1:PC.get("r"; "area")', 'f1:PC.get("r"; "fixed")',
    'y:PC.addattr("r"; "color"; "gris")', 'co:PC.get("r"; "color")', 'at:PC.attrs("r")', 'h1:PC.has("r"; "color")', 'h2:PC.has("r"; "col")');
  NOERR(s);
  assert.equal(num(s, 'a0'), 6); assert.equal(num(s, 'a1'), 30, 'el derivado se actualiza');
  assert.equal(num(s, 'f0'), 6); assert.equal(num(s, 'f1'), 6, 'lo calculado con «=» no se actualiza');
  assert.equal(str(s, 'co'), 'gris'); assert.equal(str(s, 'at'), 'name,class,b,h,area,fixed,color,');
  assert.equal(num(s, 'h1'), 1); assert.equal(num(s, 'h2'), 0, 'has no confunde col con color');
  assert.match(err(run(Rect, 'r:PC.inst(Rect; "r")', 'q:PC.get("r"; "zz")'), 'q'), /«r» no tiene el atributo «zz»/);
  assert.match(err(run(Rect, 'r:PC.inst(Rect; "r")', 'q:PC.set("r"; "zz"; 1)'), 'q'), /usa PC.addattr/);
  assert.match(err(run(Rect, 'r:PC.inst(Rect; "r")', 'q:PC.set("r"; "area"; 1)'), 'q'), /derivado/);
});

t('send y call: argumentos arg, arg2, arg3; un método con instrucciones deja sus asignaciones en el dibujo', () => {
  const s = run('K:[["name","self"];["n",0];["add","self_{n}:self_{n}+arg+arg2*10+arg3*100"];["expr","arg+arg2"]]', 'k:PC.inst(K; "k")', 'r:PC.send("k"; "add"; 1; 2; 3)', 'p:k_{n}', 'ec:PC.call(k_{expr}; 4; 5)');
  NOERR(s);
  assert.equal(num(s, 'r'), 321); assert.equal(num(s, 'p'), 321); assert.equal(num(s, 'ec'), 9);
  assert.match(err(run('K:[["name","self"]]', 'k:PC.inst(K; "k")', 'q:PC.send("k"; "nada")'), 'q'), /no tiene el método «nada»/);
});

t('herencia en tres niveles: el método del padre se llama como Clase_método; instof, bases e implements', () => {
  const s = run('Animal:[["name","self"];["class","Animal"];["sound","generic"];["speak","strcat(self_{name}; "" says ""; self_{sound})"];["init","self_{tag}:strcat(""#""; self_{name})"]]',
    'Dog:PC.extend(Animal; [["class","Dog"];["sound","woof"];["speak","strcat(str2num(self_{Animal_speak}); ""!"")"]])',
    'Pup:PC.extend(Dog; [["class","Pup"];["sound","yip"];["speak","strcat(str2num(self_{Dog_speak}); ""?"")"]])',
    'a:PC.inst(Animal; "a")', 'p:PC.inst(Pup; "p")', 'r1:PC.send("a"; "speak")', 'r2:PC.send("p"; "speak")',
    'i1:PC.instof("p"; "Animal")', 'i2:PC.instof("p"; "Dog")', 'i3:PC.instof("a"; "Dog")', 'i4:PC.implements("p"; "speak,sound")', 'i5:PC.implements("p"; "speak,volar")', 'tg:p_{tag}');
  NOERR(s);
  assert.equal(str(s, 'r1'), 'a says generic'); assert.equal(str(s, 'r2'), 'p says yip!?');
  assert.deepEqual(['i1', 'i2', 'i3', 'i4', 'i5'].map((k) => num(s, k)), [1, 1, 0, 1, 0]);
  assert.equal(str(s, 'p_{bases}'), ',Animal,Dog,'); assert.equal(str(s, 'tg'), '#p', 'init corre al crear, con los atributos ya puestos');
});

t('copy, with y equal: copian también vectores y derivados, y reescriben las referencias a la instancia original', () => {
  const s = run('Ob:[["name","self"];["class","Ob"];["p","=[1;2]"];["k",3];["dbl","~self_{k}*2"];["m","self_{k}+1"]]', 'o:PC.inst(Ob; "o")', 'c:PC.copy("o"; "c")', 'w:PC.with("o"; "w"; "k"; 10)',
    'e1:PC.equal("o"; "c")', 'e2:PC.equal("o"; "w")', 'dw:PC.get("w"; "dbl")', 'dc:PC.get("c"; "dbl")', 'pw:w_{p}', 'mw:w_{m}', 'ko:o_{k}');
  NOERR(s);
  assert.equal(num(s, 'e1'), 1); assert.equal(num(s, 'e2'), 0); assert.equal(num(s, 'dw'), 20); assert.equal(num(s, 'dc'), 6);
  assert.deepEqual(mat(s, 'pw'), [[1], [2]]); assert.equal(str(s, 'mw'), 'w_{k}+1'); assert.equal(num(s, 'ko'), 3, 'with no cambia el original');
  assert.match(err(run('Ob:[["name","self"];["k",1]]', 'o:PC.inst(Ob; "o")', 'w:PC.with("o"; "w"; "zz"; 1)'), 'w'), /no tiene el atributo «zz»/);
});

t('colecciones: values, sumof, where y map sobre una lista de nombres', () => {
  const s = run(Rect, 'a:PC.inst(Rect; "a")', 'b:PC.with("a"; "b"; "h"; 5)', 'c:PC.with("a"; "c"; "h"; 3)', 'v:PC.values("a,b,c"; "h")', 'sm:PC.sumof("a,b,c"; "h")', 'wh:PC.where("a,b,c"; "h"; 3)',
    'mp:PC.map("a,b,c"; "fixed")', 'em:PC.sumof(""; "h")');
  assert.deepEqual(mat(s, 'v'), [[3], [5], [3]]); assert.equal(num(s, 'sm'), 11); assert.equal(str(s, 'wh'), 'a,c,');
  assert.equal(num(s, 'em'), 0, 'sumof sin instancias da 0');
  assert.match(err(run('v:PC.values(""; "h")'), 'v'), /lista de instancias está vacía/);
});

t('run: la trayectoria con rebote coincide con una simulación independiente y la instancia no cambia; final + eval(…; 1) la deja en el estado final', () => {
  const cls = 'Ball:[["name","self"];["class","Ball"];["p","=[0;10]"];["v","=[1;2]"];["cr","=[0.9;-0.9]"];["update","self_{v}:self_{v}+[0;-9.81]*arg;self_{p}:self_{v}*arg+self_{p};if(self_{p}_(2)<=0; seq(self_{p}:[self_{p}_(1);0]; self_{v}:self_{v}.*self_{cr}); 0)"]]';
  const s = run(cls, 'o:PC.inst(Ball; "o")', 'H:PC.run("o"; "update"; 0.01; 300; "p,v"; "p")', 'p0:o_{p}', 'c:eval(PC.final("o"; "update"; 0.01; 300; "p,v"); 1)', 'p1:o_{p}', 'v1:o_{v}');
  NOERR(s);
  let p = [0, 10], v = [1, 2], rebotes = 0; const H = mat(s, 'H'); let maxd = 0;
  for (let i = 1; i <= 300; i++) { v = [v[0], v[1] - 9.81 * 0.01]; p = [p[0] + v[0] * 0.01, p[1] + v[1] * 0.01]; if (p[1] <= 0) { p[1] = 0; v = [v[0] * 0.9, v[1] * -0.9]; rebotes++; } maxd = Math.max(maxd, Math.abs(H[i - 1][1] - p[0]), Math.abs(H[i - 1][2] - p[1])); }
  assert.equal(H.length, 300); assert.ok(maxd < 1e-9, 'diferencia ' + maxd); assert.ok(rebotes >= 1, 'hay al menos un rebote');
  assert.deepEqual(mat(s, 'p0'), [[0], [10]]);
  assert.ok(Math.abs(mat(s, 'p1')[0][0] - p[0]) < 1e-9 && Math.abs(mat(s, 'p1')[1][0] - p[1]) < 1e-9); assert.ok(Math.abs(mat(s, 'v1')[0][0] - v[0]) < 1e-9);
});

const BALL = 'Ball:[["name","self"];["class","Ball"];["project","t1"];["p","=[0;10]"];["v","=[1;2]"];["update","self_{v}:self_{v}+[0;-9.81]*arg;self_{p}:self_{v}*arg+self_{p}"]]';
t('step: un paso por cada cambio confirmado, con el estado guardado; reset vuelve a los valores de la clase; sin «project» da un error claro', () => {
  fresh(); const d = mk(BALL, 'o:PC.inst(Ball; "o")', 'c:eval(PC.step("o"; "update"; 0.1; "p,v"); 1)', 'pp:o_{p}', 'sv:PC.state("o")');
  let p = [0, 10], v = [1, 2];
  assert.equal(str(textVars(d), 'sv'), '', 'sin cambios confirmados no hay estado guardado');
  for (let k = 1; k <= 4; k++) {
    const s = confirm(d); NOERR(s);
    v = [v[0], v[1] - 0.981]; p = [p[0] + v[0] * 0.1, p[1] + v[1] * 0.1];
    assert.ok(Math.abs(mat(s, 'pp')[1][0] - p[1]) < 1e-9 && Math.abs(mat(s, 'pp')[0][0] - p[0]) < 1e-9, 'paso ' + k);
  }
  assert.ok([...store.keys()].includes('PC_t1_o.txt'), 'el archivo lleva el proyecto');
  // reset es una línea temporal: se pone, se confirma un cambio y se quita (si se deja junto a step, los dos escriben el mismo archivo en cada paso)
  const dr = mk(BALL, 'o:PC.inst(Ball; "o")', 'r:PC.reset("o")'); confirm(dr);
  assert.equal(store.get('PC_t1_o.txt'), '""', 'reset deja el estado vacío');
  const d2 = mk(BALL, 'o:PC.inst(Ball; "o")', 'c:eval(PC.step("o"; "update"; 0.1; "p,v"); 1)', 'pp:o_{p}');
  const s2 = confirm(d2); assert.ok(Math.abs(mat(s2, 'pp')[0][0] - 0.1) < 1e-9, 'tras reset, el primer paso parte de la clase');
  assert.match(err(run('B:[["name","self"];["p","=[0;1]"];["update","self_{p}:self_{p}"]]', 'o:PC.inst(B; "o")', 'c:eval(PC.step("o"; "update"; 1; "p"); 1)'), 'c'), /necesita la fila «project»/);
});

t('save y load: la instancia guardada se restaura (también con otro nombre) y sin nada guardado load la deja como está', () => {
  fresh(); const d = mk('Q:[["name","self"];["class","Q"];["project","t2"];["n",1];["v","=[1;2]"];["t","hola"];["m","self_{n}+1"];["dd","~self_{n}*2"]]', 'o:PC.inst(Q; "o")', 'sv:PC.save("o")', 'x:PC.set("o"; "n"; 9)', 'lo:eval(PC.load("o"); 1)', 'n1:o_{n}', 'v1:o_{v}');
  const s0 = confirm(d); NOERR(s0);
  assert.equal(num(s0, 'n1'), 9, 'antes del primer guardado, load deja la instancia como está');
  assert.ok([...store.keys()].includes('PC_t2_o_obj.txt'));
  const s = confirm(d); NOERR(s);
  assert.equal(num(s, 'n1'), 1, 'load restaura el valor guardado (el que dejó el paso anterior)'); assert.deepEqual(mat(s, 'v1'), [[1], [2]]);
  const s2 = run('Q:[["name","self"];["class","Q"];["project","t3"];["n",1]]', 'o:PC.inst(Q; "o")', 'lo:eval(PC.load("o"); 1)', 'n1:o_{n}');
  NOERR(s2); assert.equal(num(s2, 'n1'), 1);
  fresh(); const d3 = mk('Q:[["name","self"];["class","Q"];["project","t4"];["n",1];["m","self_{n}+1"]]', 'o:PC.inst(Q; "o")', 'sv:PC.save("o")');
  confirm(d3);
  const d4 = mk('Q:[["name","self"];["class","Q"];["project","t4"];["n",1];["m","self_{n}+1"]]', 'o:PC.inst(Q; "o")', 'z:PC.inst(Q; "z")', 'lo:eval(PC.load("o"; "z"); 1)', 'zm:z_{m}');
  const s4 = confirm(d4); NOERR(s4); assert.equal(str(s4, 'zm'), 'z_{n}+1', 'con otro nombre, las referencias del texto pasan al nuevo');
});

t('registro: inst anota cada instancia de la clase (sin repetir en cada paso); count, members y forget', () => {
  fresh(); const d = mk('Ro:[["name","self"];["class","Ro"];["project","t5"]]', 'a:PC.inst(Ro; "a")', 'b:PC.inst(Ro; "b")', 'n:PC.count("t5"; "Ro")', 'm:PC.members("t5"; "Ro")');
  const s1 = confirm(d); NOERR(s1);
  assert.equal(num(s1, 'n'), 0, 'el registro se lee de lo guardado: el primer paso aún no ve nada');
  confirm(d); confirm(d); const s = confirm(d); NOERR(s);
  // dos instancias nuevas en el mismo paso se pisan al escribir el mismo archivo: entran de una en una, en pasos consecutivos
  assert.equal(num(s, 'n'), 2); assert.deepEqual(str(s, 'm').split(',').filter(Boolean).sort(), ['a', 'b']); assert.equal(str(confirm(d), 'm'), str(s, 'm'), 'estable: no repite nombres');
  fresh(); const d2 = mk('Ro:[["name","self"];["class","Ro"];["project","t5"]]', 'a:PC.inst(Ro; "a")', 'b:PC.inst(Ro; "b")'); confirm(d2); confirm(d2); confirm(d2);
  store.set('PC_t5_Ro_reg.txt', '",a,b,"');
  const d3 = mk('Ro:[["name","self"];["class","Ro"];["project","t5"]]', 'f:PC.forget("t5"; "Ro"; "a")', 'm:PC.members("t5"; "Ro")', 'n:PC.count("t5"; "Ro")'); confirm(d3); const s3 = confirm(d3);
  assert.equal(str(s3, 'm'), ',b,', 'forget quita a «a»'); assert.equal(num(s3, 'n'), 1);
  assert.match(err(run('Ro:[["name","self"];["project","t5"]]', 'a:PC.inst(Ro; "a")'), 'a'), /también la fila «class»/);
});

t('métodos con parámetros «nombre(a; b)», PC.iter y PC.lerp: la trayectoria con rebote se calcula una vez, coincide con una simulación independiente y sirve en una gráfica', () => {
  const O2D = '%Objeto2D(masa; p0; v0; cr):\n  [["name","self"];["class","Objeto2D"];["masa",masa];["fneta","=[0;-9.81*self_{masa}]"];["p",strcat("=";num2str(p0;"exacto"))];["v",strcat("=";num2str(v0;"exacto"))];["cr",strcat("=";num2str(cr;"exacto"))];["update(dt)","a:self_{fneta}/self_{masa};self_{v}:a*dt+self_{v};self_{p}:self_{v}*dt+self_{p};if(self_{p}_(2)<=0; seq(self_{p}:[self_{p}_(1);0]; self_{v}:self_{v}.*self_{cr}); 0)"];["traj","=PC.iter(self_{update}; 0.01; 300; ""self_{p},self_{v}""; ""self_{fneta},self_{masa},self_{cr}""; self_{p}; self_{v}; self_{fneta}; self_{masa}; self_{cr})"];["posX(t)","PC.lerp(self_{traj}; t; 2)"];["posY(t)","PC.lerp(self_{traj}; t; 3)"];["velY(t)","PC.lerp(self_{traj}; t; 5)"];["pos(t)","[PC.lerp(self_{traj}; t; 2); PC.lerp(self_{traj}; t; 3)]"]]';
  const OBJ = [O2D, 'objeto:PC.inst(Objeto2D(1; [0;10]; [1;2]; [0.9;-0.9]); "objeto")'];
  const s = run(...OBJ, 'a:PC.send("objeto"; "pos"; 1.5)', 'b:PC.send("objeto"; "posY"; 1.5)', 'c:PC.send("objeto"; "velY"; 1.5)', 'e0:PC.send("objeto"; "pos"; 0)', 'e1:PC.send("objeto"; "posY"; 99)', 'e2:PC.send("objeto"; "posY"; -5)', 'ai:PC.send("objeto"; "posX"; 0.505)', 'tr:rows(objeto_{traj})');
  NOERR(s);
  let p = [0, 10], v = [1, 2]; const P = [p], V = [v];
  for (let i = 1; i <= 300; i++) { v = [v[0], v[1] - 9.81 * 0.01]; p = [p[0] + v[0] * 0.01, p[1] + v[1] * 0.01]; if (p[1] <= 0) { p[1] = 0; v = [v[0] * 0.9, v[1] * -0.9]; } P.push(p); V.push(v); }
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  assert.equal(num(s, 'tr'), 301);
  assert.ok(near(mat(s, 'a')[0][0], P[150][0]) && near(mat(s, 'a')[1][0], P[150][1]), 'pos en un instante de la malla');
  assert.ok(near(num(s, 'b'), P[150][1]) && near(num(s, 'c'), V[150][1]), 'posY y velY');
  assert.deepEqual(mat(s, 'e0'), [[0], [10]], 't=0 es el estado inicial');
  assert.ok(near(num(s, 'e1'), P[300][1]) && near(num(s, 'e2'), 10), 'fuera del intervalo se toma el extremo');
  assert.ok(near(num(s, 'ai'), (P[50][0] + P[51][0]) / 2), 'entre dos pasos interpola linealmente');
  assert.match(err(run(...OBJ, 'a:PC.send("objeto"; "posY"; 0.5)', 'tv:t'), 'tv'), /«t» se usa antes de darle un valor/, 'el parámetro t de un método con una expresión no queda como variable del dibujo');
  // otra dinámica, definida por el usuario: parámetros, una expresión que usa otro objeto y un método con instrucciones
  const Pt = 'Pt:[["name","self"];["class","Pt"];["p","=[0;0]"];["v","=[1;0]"];["dist(o)","norm(self_{p}-PC.get(o; ""p""))"];["move(dt; k)","self_{p}:self_{p}+self_{v}*dt*k"]]';
  const s2 = run(Pt, 'a:PC.inst(Pt; "a")', 'b:PC.with("a"; "b"; "p"; [3;4])', 'd:PC.send("a"; "dist"; "b")', 'm:PC.send("a"; "move"; 2; 5)', 'pa:a_{p}');
  NOERR(s2); assert.equal(num(s2, 'd'), 5); assert.deepEqual(mat(s2, 'pa'), [[10], [0]]);
  // errores claros
  assert.match(err(run('Bp:[["name","self"];["f(a; b; c; d)","a"]]', 'o:PC.inst(Bp; "o")'), 'o'), /más de 3 parámetros/);
  assert.match(err(run('Bq:[["name","self"];["f(a)",3]]', 'o:PC.inst(Bq; "o")'), 'o'), /su definición va en un texto/);
  assert.match(err(run(...OBJ, 'z:PC.send("objeto"; "nada"; 1)'), 'z'), /no tiene el método «nada»/);
  // en una gráfica: la curva posY(x) contra posX(x)
  fresh(); const d = mk(...OBJ); const gid = addGraph(d, 0, 0, 40, 20, ['PC.send("objeto"; "posY"; x) vs PC.send("objeto"; "posX"; x)']); d.graphs[gid].axes = { x1: { min: 0, max: 3 } };
  const r = computeGraph(d, d.graphs[gid], () => ({}));
  assert.equal(r.error, null, String(r.error)); const pts = r.series[0].pts;
  assert.equal(pts.length, 100); assert.deepEqual(pts[0], [0, 10]); assert.ok(near(pts[99][1], P[300][1]) && near(pts[99][0], P[300][0]));
  assert.ok(Math.min(...pts.map((q) => q[1])) < 0.2, 'la curva llega al suelo (rebote)');
});

t('demo: posX, posY, velX y velY son fórmulas (la función Rebote del dibujo) y coinciden con la solución exacta en cualquier t, sin límite de tiempo; sirven en una gráfica', () => {
  fresh(); const D = demoDoc(); const ys = Object.values(D.pts).map((q) => q.y); let y0 = Math.min(...ys) - 13;
  const ts = [0, 0.4, 1.5, 2.5, 2.9, 4, 5.5, 8];
  ts.forEach((tt, i) => { for (const m of ['posX', 'posY', 'velX', 'velY']) addText(D, addPoint(D, 20, y0 -= 13), `$$r${m}${i}:PC.send("objeto"; "${m}"; ${tt})$$`, {}); });
  const s = textVars(D); NOERR(s);
  const ref = (T) => { let [x, y] = [0, 10], [vx, vy] = [1, 2], r = T; const g = 9.81; for (let k = 0; k < 200; k++) { const tf = (vy + Math.sqrt(vy * vy + 2 * g * y)) / g; if (r <= tf) return [x + vx * r, y + vy * r - g * r * r / 2, vx, vy - g * r]; x += vx * tf; vy = -0.9 * (vy - g * tf); y = 0; vx *= 0.9; r -= tf; if (vy < 1e-6) return [x, 0, 0, 0]; } };
  ts.forEach((tt, i) => { const R = ref(tt); ['posX', 'posY', 'velX', 'velY'].forEach((m, j) => assert.ok(Math.abs(num(s, `r${m}${i}`) - R[j]) < 1e-9, `${m}(${tt}) = ${num(s, `r${m}${i}`)} y no ${R[j]}`)); });
  assert.ok(Math.abs(num(s, 'rposY0') - 10) < 1e-12, 'a t=0 está en el origen');
  assert.ok(num(s, 'rposY3') > 0.5 && num(s, 'rposY4') > 0.1, 'después del primer rebote la partícula vuelve a subir (no se queda en el suelo)');
  // contra PC.run (otro método: Euler con rebote, dt 0.01), lejos de los instantes de rebote: la diferencia es la del paso de tiempo
  const H = mat(s, 'H'); let cmp = 0;
  for (const [i, tt] of ts.entries()) { if (tt > 3 || tt === 0 || Math.abs(tt - 1.646) < 0.15) continue; const row = H[Math.round(tt / 0.01) - 1]; cmp++; assert.ok(Math.abs(num(s, `rposX${i}`) - row[1]) < 0.15 && Math.abs(num(s, `rposY${i}`) - row[2]) < 0.15, `t=${tt}: fórmula (${num(s, `rposX${i}`)}, ${num(s, `rposY${i}`)}) y PC.run (${row[1]}, ${row[2]})`); }
  assert.ok(cmp >= 3, 'se compararon al menos 3 instantes con PC.run');
  const gid = addGraph(D, 24, y0 - 40, 43, 27, ['PC.send("objeto"; "posY"; x) vs PC.send("objeto"; "posX"; x)']); D.graphs[gid].axes = { x1: { min: 0, max: 6 } };
  const r = computeGraph(D, D.graphs[gid], () => ({})); assert.equal(r.error, null, String(r.error));
  const pts = r.series[0].pts; assert.equal(pts.length, 100); assert.deepEqual(pts[0], [0, 10]); assert.ok(Math.min(...pts.map((q) => q[1])) < 0.5, 'llega al suelo (o casi, con 100 muestras)'); assert.ok(pts.every((q) => q[1] > -1e-9), 'nunca por debajo del suelo'); assert.ok(pts.some((q, i) => i > 0 && i < 99 && q[1] > 5 && q[0] > 1.7), 'la curva sube de nuevo después del primer rebote');
});

t('el dibujo de demostración calcula sin errores (con todos sus ejemplos)', () => {
  fresh(); const d = demoDoc(); confirm(d); const s = confirm(d);
  assert.equal([...s.errs].length, 0, [...s.errs].map(String).join(' | '));
});
console.log(`\n${passed} pruebas de PseudoClasses`);
