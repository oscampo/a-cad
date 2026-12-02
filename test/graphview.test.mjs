// Graficas: x generica propia, x como vector del dibujo, tiempo solo del reproductor, zoom y paneo de los ejes.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addText } from '../src/model.js';
import { addGraph, computeGraph, genericRange, genericX, GEN_X, axisRange, parseSeries, parseLineSpec, withSpec, splitSpec } from '../src/graphs.js';
import { panWin, panStep, PAN_RATE, zoomWin, zoomStep, zoomPos, zoomFromPos, winCenter, setWindow, clearWindow, saveHome, homeWin, forgetHome, resetAxis, ZOOM_R, ZOOM_RATE } from '../src/graphview.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, a + ' ~ ' + b);
const mk = (...texts) => { const d = newDoc(); d.angles = 'rad'; texts.forEach((s, i) => addText(d, addPoint(d, 0, -i), s, {})); return d; };
const run = (d, series, extra = {}) => { const g = { x: 0, y: -100, w: 50, h: 30, series, n: 5, ...extra }; return computeGraph(d, g, () => ({ ok: true })); };

t('una grafica nueva no tiene tiempo final propio', () => {
  const d = newDoc(); const id = addGraph(d, 0, 0, 40, 30, ['x vs x']);
  assert.equal('t1' in d.graphs[id], false);
  assert.equal(d.graphs[id].n, 100);
});

t('x generica: n valores entre los limites del eje x1 (por defecto GEN_X)', () => {
  assert.deepEqual(genericRange({}, 'x1'), GEN_X);
  assert.deepEqual(genericRange({ axes: { x1: { min: 0, max: 4 } } }), [0, 4]);
  assert.deepEqual(genericRange({ axes: { x1: { min: 2, max: null } } }), [2, 22]); // un solo limite: el ancho por defecto
  assert.deepEqual(genericRange({ axes: { x1: { min: 5, max: 1 } } }), GEN_X); // limites al reves: por defecto
  assert.deepEqual(genericX({}, 'x1', 5), [-10, -5, 0, 5, 10]);
  const lg = genericX({ axes: { x1: { min: 1, max: 100, scale: 'log' } } }, 'x1', 3);
  near(lg[1], 10); // geometrica en escala log
});

t('«y vs x» sin definir x: cada grafica usa su vector y se resamplea con sus limites', () => {
  const d = mk('$$f(x):x^2$$');
  let r = run(d, ['f(x) vs x']);
  assert.equal(r.error, null); assert.equal(r.generic, true);
  assert.deepEqual(r.series[0].pts, [[-10, 100], [-5, 25], [0, 0], [5, 25], [10, 100]]);
  r = run(d, ['f(x) vs x'], { axes: { x1: { min: 0, max: 2 } } });
  assert.deepEqual(r.series[0].pts.map((p) => p[0]), [0, 0.5, 1, 1.5, 2]);
  const a = run(d, ['x vs x'], { axes: { x1: { min: 0, max: 1 } } }), b = run(d, ['x vs x']); // dos graficas, dos ventanas independientes
  assert.equal(a.series[0].pts.at(-1)[0], 1); assert.equal(b.series[0].pts.at(-1)[0], 10);
});

t('x definida como rango o vector: se usan esos valores', () => {
  const d = mk('$$x:0..1;3$$\n$$f(x):2*x$$');
  const r = run(d, ['f(x) vs x', 'x^2 vs x']);
  assert.equal(r.error, null); assert.ok(!r.generic);
  assert.deepEqual(r.series[0].pts, [[0, 0], [0.5, 1], [1, 2]]);
  assert.deepEqual(r.series[1].pts.map((p) => p[1]), [0, 0.25, 1]);
});

t('una formula con if() que no admite vectores se evalua elemento por elemento', () => {
  const d = mk('$$x:0..2;3$$\n$$g(x):if(x>0.5, 1, 0)$$');
  const r = run(d, ['g(x) vs x']);
  assert.equal(r.error, null);
  assert.deepEqual(r.series[0].pts, [[0, 0], [1, 1], [2, 1]]);
});

t('series con elementos de un vector o de un almacen: x_(1,:), Y_1, Y_(2) (RungeKutta5.json)', () => {
  const d = mk('$$x:[1, 2, 3; 4, 5, 6]\nsteps:[0, 1, 2]\nY_1:x_(1,:)\nY_2:x_(2,:)$$');
  const pts = (series) => { const r = run(d, [series], { y: -300 }); assert.equal(r.error, null, series); return r.series[0].pts; };
  assert.deepEqual(pts('x_(1,:) vs steps'), [[0, 1], [1, 2], [2, 3]]);
  assert.deepEqual(pts('x_(2,:) vs steps'), [[0, 4], [1, 5], [2, 6]]);
  assert.deepEqual(pts('Y_1 vs steps'), [[0, 1], [1, 2], [2, 3]]); // Y_1 es la primera celda de Y: una fila guardada
  assert.deepEqual(pts('Y_(2) vs steps'), [[0, 4], [1, 5], [2, 6]]);
  assert.match(run(d, ['x_(1,:) vs nada'], { y: -300 }).error, /No reconozco «nada»/);
});

t('la x generica no se combina con t', () => {
  const r = run(mk(), ['t vs x']);
  assert.match(r.error, /x genérica no se combina con t/);
});

t('orden de lectura: la grafica ve lo que esta antes de ella (arriba, o a la izquierda en la misma fila)', () => {
  // como en Tutorial.json: V(x) y M(x) se definen arriba; abajo de la grafica, V, M y x se redefinen como vectores
  const d = newDoc(); d.angles = 'rad';
  addText(d, addPoint(d, 0, 0), '$$V(x):2*x\nM(x):x^2$$', {});
  addText(d, addPoint(d, 0, -200), '$$V:[1,1]\nM:[1,0]\nx:0..1;3$$', {});
  const g = { x: 0, y: -100, w: 50, h: 30, series: ['V(x) vs x', 'M(x) vs x'], n: 3, axes: { x1: { min: 0, max: 2 } } };
  const r = computeGraph(d, g, () => ({ ok: true }));
  assert.equal(r.error, null);
  assert.equal(r.generic, true); // la x de abajo no cuenta: x generica
  assert.deepEqual(r.series.map((s) => s.pts), [[[0, 0], [1, 2], [2, 4]], [[0, 0], [1, 1], [2, 4]]]);
  // la misma grafica debajo de todo ve los vectores: V(x) ya no es la funcion
  assert.ok(computeGraph(d, { ...g, y: -400 }, () => ({ ok: true })).error);
  // algo que solo se define mas abajo: el mensaje lo dice
  const e = mk('$$f(x):x^2$$');
  const up = computeGraph(e, { x: 0, y: 50, w: 50, h: 30, series: ['f(x) vs x'], n: 3 }, () => ({ ok: true }));
  assert.match(up.error, /«f» se define después de la gráfica/);
  // a la derecha en la misma fila tambien es despues; a la izquierda, antes
  const s = newDoc();
  addText(s, addPoint(s, 100, 0), '$$k:3$$', { anchor: 'tl' });
  const row = (x) => computeGraph(s, { x, y: -20, w: 40, h: 20, series: ['k*x vs x'], n: 2, axes: { x1: { min: 0, max: 1 } } }, () => ({ ok: true }));
  assert.deepEqual(row(150).series[0].pts, [[0, 0], [1, 3]]);
  assert.match(row(0).error, /se define después de la gráfica/);
});

t('t sigue siendo el tiempo del reproductor (doc.tEnd), no de la grafica', () => {
  const d = mk(); d.tEnd = 2;
  const r = run(d, ['t vs t'], { t1: 99, n: 3 }); // un t1 viejo en la grafica se ignora
  assert.deepEqual(r.series[0].pts, [[0, 0], [1, 1], [2, 2]]);
});

t('zoom y paneo: ventanas lineales y logaritmicas', () => {
  assert.deepEqual(panWin(0, 10, 0.5), [5, 15]);
  assert.deepEqual(panWin(0, 10, -0.1), [-1, 9]);
  const l = panWin(1, 100, 0.5, true); near(l[0], 10); near(l[1], 1000);
  assert.deepEqual(zoomWin(0, 10, 2), [2.5, 7.5]);
  assert.deepEqual(zoomWin(0, 10, 2, false, 0), [0, 5]); // alrededor de un extremo
  near(zoomPos(0, 20, [0, 20]), 0);
  near(zoomPos(0, 2, [0, 20]), 0.5); // 10 veces mas cerca: la mitad del recorrido (R = 100)
  assert.equal(zoomPos(0, 0.001, [0, 20]), 1); assert.equal(zoomPos(0, 1e6, [0, 20]), -1);
  const w = zoomFromPos(3, [0, 20], 0.5); near(w[1] - w[0], 2); near(winCenter(w[0], w[1]), 3);
  for (const s of [-1, -0.3, 0, 0.7, 1]) { const [a, b] = zoomFromPos(3, [0, 20], s); near(zoomPos(a, b, [0, 20]), s); }
  assert.equal(ZOOM_R, 100);
});

t('zoom elastico: con el mando desplazado la ventana cambia de forma continua y centrada', () => {
  assert.deepEqual(zoomStep(0, 10, 0, 1), [0, 10]); // mando en el centro: nada
  const [a, b] = zoomStep(0, 10, 1, 1); near(b - a, 10 * Math.exp(-ZOOM_RATE)); near((a + b) / 2, 5); // acerca, sin mover el centro
  const [c, d] = zoomStep(0, 10, -1, 1); near(d - c, 10 * Math.exp(ZOOM_RATE)); // aleja
  let w = [0, 10]; for (let i = 0; i < 10; i++) w = zoomStep(w[0], w[1], 0.5, 0.1); // 10 pasos de 0,1 s = un paso de 1 s
  const one = zoomStep(0, 10, 0.5, 1); near(w[1] - w[0], one[1] - one[0], 1e-9);
  const l = zoomStep(1, 1000, 1, 0.2, true); near(Math.sqrt(l[0] * l[1]), Math.sqrt(1000), 1e-6); // en log el centro es geometrico
});

t('paneo elastico: continuo, lento cerca del centro y hacia valores mayores con el mando a la derecha o arriba', () => {
  assert.deepEqual(panStep(0, 10, 0, 1), [0, 10]); // mando en el centro: nada
  const [a, b] = panStep(0, 10, 1, 1); near(a, 10 * PAN_RATE); near(b - a, 10); // a fondo: PAN_RATE anchos por segundo, sin cambiar el ancho
  const [c] = panStep(0, 10, -0.5, 1); near(c, -10 * PAN_RATE * 0.25); // a la mitad, hacia atras: un cuarto de la velocidad (cuadratico)
  let w = [0, 10]; for (let i = 0; i < 10; i++) w = panStep(w[0], w[1], 0.5, 0.1); // 10 pasos de 0,1 s = un paso de 1 s
  near(w[0], panStep(0, 10, 0.5, 1)[0], 1e-9);
  const l = panStep(1, 100, 1, 1 / PAN_RATE, true); near(l[0], 100); near(l[1], 10000); // en log se mueve en decadas
});

t('setWindow y clearWindow guardan y quitan los limites sin tocar el resto del eje', () => {
  const g = { axes: { x1: { name: 'tiempo', scale: 'log', major: 4, minor: 0 } } };
  setWindow(g, 'x1', 1, 100);
  assert.deepEqual(g.axes.x1, { name: 'tiempo', scale: 'log', major: 4, minor: 0, min: 1, max: 100 });
  setWindow(g, 'y1', -1, 1); assert.equal(g.axes.y1.scale, 'lin');
  clearWindow(g, 'x1'); assert.equal(g.axes.x1.min, null); assert.equal(g.axes.x1.name, 'tiempo');
  clearWindow(g, 'zz'); // un eje sin configuracion no falla
});

t('vista guardada: el boton la fija y el doble toque en un deslizador vuelve a ella', () => {
  const g = { axes: { x1: { name: 'x[m]', scale: 'lin', min: null, max: null } } };
  assert.equal(resetAxis(g, 'x1'), null); assert.equal(g.axes.x1.min, null); // sin vista guardada: limites automaticos
  assert.equal(saveHome(g, { x1: [0, 1], y1: [-0.6, 0.6] }), true);
  assert.deepEqual(g.home, { x1: [0, 1], y1: [-0.6, 0.6] });
  setWindow(g, 'x1', 0.15, 1.15); // paneo o zoom despues de guardar
  assert.deepEqual(resetAxis(g, 'x1'), [0, 1]);
  assert.deepEqual([g.axes.x1.min, g.axes.x1.max], [0, 1]); assert.equal(g.axes.x1.name, 'x[m]');
  assert.deepEqual(resetAxis(g, 'y1'), [-0.6, 0.6]); assert.deepEqual([g.axes.y1.min, g.axes.y1.max], [-0.6, 0.6]);
  saveHome(g, { x1: [2, 1], y1: [NaN, 1] }); assert.equal('home' in g, false); // ventanas invalidas no se guardan
  saveHome(g, { x1: [0, 1] }); assert.equal(homeWin(g, 'y1'), null); assert.deepEqual(homeWin(g, 'x1'), [0, 1]);
  forgetHome(g); assert.equal('home' in g, false);
  setWindow(g, 'x1', 3, 4); assert.equal(resetAxis(g, 'x1'), null); assert.equal(g.axes.x1.max, null);
});

t('enfoque automatico: se muestrea lo que se ve, la ventana sale de las medidas del problema, y = lo visible', () => {
  const d = newDoc();
  addText(d, addPoint(d, 0, 100), "$$L:900'mm$$", {});
  addText(d, addPoint(d, 0, 90), "$$a:300'mm$$", {});
  addText(d, addPoint(d, 0, 80), "$$f(x):if(x>a, L-x, 0)$$", {}); // lee a y L
  const xs = (r) => r.series[0].pts.map((p) => p[0]);
  // con limites en el eje (en lo que se ve, mm): «x'cm» recorre la ventana, no 10 veces mas
  let r = run(d, ["f(x'cm) vs x'cm"], { axes: { x1: { min: 0, max: 900 } } });
  assert.deepEqual([Math.min(...xs(r)), Math.max(...xs(r))].map(Math.round), [0, 900]);
  // sin limites y con unidades: la ventana sale de L y a (las longitudes que lee la relacion, tambien dentro de f); solo las que lee
  r = run(d, ["f(x'mm) vs x'mm"]);
  assert.deepEqual(r.genWin.map(Math.round), [0, 900]);
  assert.deepEqual([Math.min(...xs(r)), Math.max(...xs(r))].map(Math.round), [0, 900]);
  // sin unidades: como siempre, GEN_X
  r = run(d, ['sin(x) vs x']);
  assert.deepEqual([Math.min(...xs(r)), Math.max(...xs(r))], GEN_X);
  assert.equal(r.genWin, undefined);
  // y automatico: solo los puntos dentro de la ventana de x
  const series = [{ ax: 'x1', ay: 'y1', pts: [[0, 1], [5, 2], [50, 900]] }];
  assert.deepEqual(axisRange(series, 'y1', false), { lo: 1, hi: 900 });
  assert.deepEqual(axisRange(series, 'y1', false, { x1: { lo: 0, hi: 10 } }), { lo: 1, hi: 2 });
});

t('enfoque automatico sin unidades: el tramo donde la curva hace algo (una viga con los cortes escritos como numeros)', () => {
  const d = newDoc(); d.angles = 'rad';
  addText(d, addPoint(d, 0, 100), '$$fsn(x,a,n):if((x>a)*(n>=0)!=0, (x-a)^n, 0)$$', {});
  addText(d, addPoint(d, 0, 90), '$$V(x):0.5*fsn(x,0,0)-1*fsn(x,0.5,0)+0.5*fsn(x,1,0)$$', {});
  addText(d, addPoint(d, 0, 80), '$$M(x):0.5*fsn(x,0,1)-1*fsn(x,0.5,1)+0.5*fsn(x,1,1)$$', {});
  const win = (series) => { const r = run(d, series, { n: 50 }); const xs = r.series.flatMap((s) => s.pts.map((p) => p[0])); return [Math.min(...xs), Math.max(...xs)]; };
  const [a, b] = win(['V(x) vs x', 'M(x) vs x @y2']); // las dos series con la misma ventana: la viga, de 0 a 1
  assert.equal(a, 0); assert.ok(b > 1 && b < 1.02, String(b));
  const [s0, s1] = win(['if(x>3, 1, 0) vs x']); assert.equal(s0, 0); near(s1, 6, 0.01); // un escalon: abierto alrededor, con el 0
  const [q0, q1] = win(['fsn(x,2,2)/2-fsn(x,5,2)/2 vs x']); assert.ok(q0 > 1.9 && q0 < 2 && q1 > 5 && q1 < 5.1, `${q0} ${q1}`);
  for (const f of ['sin(x)/x', 'x^2', 'abs(x)', '2x+1']) assert.deepEqual(win([f + ' vs x']), GEN_X, f); // hace algo en todo el rango (o nada): como siempre
});

t('estilo de una relación (LineSpec de MATLAB): color, línea y símbolo; escribirlo desde el diálogo', () => {
  assert.deepEqual(parseSeries('σ vs N "rx"').style, { color: 'r', line: '', marker: 'x' });
  assert.deepEqual(parseSeries('y vs x "k--d" @y2'), { y: 'y', x: 'x', ax: 'x1', ay: 'y2', style: { color: 'k', line: '--', marker: 'd' } });
  assert.deepEqual(parseSeries('y vs x @y2 “#ff8800-.s”').style, { color: '#ff8800', line: '-.', marker: 's' }); // comillas del iPad, despues de los ejes
  assert.deepEqual(parseLineSpec('o'), { color: null, line: '', marker: 'o' }); // solo simbolo: nube de puntos
  assert.deepEqual(parseLineSpec('b'), { color: 'b', line: '-', marker: '' });
  assert.throws(() => parseLineSpec('rq'), /no es un color/); assert.throws(() => parseLineSpec('r--:'), /dos tipos de línea/);
  assert.equal(parseSeries('y vs x').style, undefined);
  assert.equal(withSpec('y vs x @y2', { color: 'r', line: '', marker: 'x' }), 'y vs x "rx" @y2');
  assert.equal(withSpec('y vs x "rx"', { color: null, line: '-', marker: '' }), 'y vs x'); // lo de siempre: sin comillas
  assert.equal(withSpec('y vs x', { color: 'g', line: '', marker: '' }), 'y vs x "go"'); // sin linea ni simbolo: circulos
  assert.deepEqual(splitSpec('σ vs N "rx" @y2'), { base: 'σ vs N @y2', spec: 'rx' });
  const d = newDoc(); addText(d, addPoint(d, 0, 0), '$$X:[1, 2, 3]\nY:[2, 4, 8]$$', {});
  const r = computeGraph(d, { x: 0, y: -100, w: 50, h: 30, series: ['Y vs X "r:o"', 'Y vs X'], n: 3 }, () => ({ ok: true }));
  assert.deepEqual([r.series[0].color, r.series[0].line, r.series[0].marker], ['#dc2626', ':', 'o']);
  assert.deepEqual([r.series[1].line, r.series[1].marker], ['-', '']);
});

t('x generica: una funcion del dibujo que lee vectores (tablas) se grafica punto por punto', () => {
  const d = mk('$$n:[1;2;3]$$', '$$k:[1;0;2]$$', '$$f(u):sum(n.*u.^k)$$');
  const r = run(d, ['f(x) vs x'], { axes: { x1: { min: 0, max: 2 } }, n: 3 });
  assert.equal(r.error, null);
  assert.deepEqual(r.series[0].pts.map((p) => p[1]), [2, 6, 16]); // f(0)=0+2+0, f(1)=1+2+3, f(2)=2+2+12
});

t('campo f(x,y): curvas de nivel sobre la ventana de los ejes, una serie oculta por nivel, marco y nombre en la cabecera', () => {
  const d = mk('$$h(a,b):a^2+b^2$$'); d.decimal = '.';
  const ax = { x1: { min: -2, max: 2 }, y1: { min: -2, max: 2 } };
  const r = run(d, ['h(x,y)'], { axes: ax, n: 100 });
  assert.equal(r.error, null); assert.equal(r.field, true); assert.equal(r.generic, true);
  const [head, ...lv] = r.series;
  assert.equal(head.label, 'h(x,y)'); assert.equal(head.pts.length, 5); assert.ok(!head.hide);
  assert.deepEqual(lv.map((s) => s.level), [1, 2, 3, 4, 5, 6, 7]); assert.ok(lv.every((s) => s.hide && s.tags.length === 1));
  for (const [x, y] of lv[0].pts) if (Number.isFinite(x)) near(Math.hypot(x, y), 1, 0.05); // el nivel 1 es el circulo de radio 1 (hay mas de una polilinea separada por NaN solo si se corta)
  const only = run(d, ['h(x,y)=[1,4] "r--"'], { axes: ax });
  assert.deepEqual(only.series.slice(1).map((s) => [s.level, s.color, s.line]), [[1, '#dc2626', '--'], [4, '#dc2626', '--']]);
  assert.deepEqual(run(d, ['h(x,y)=1..1..3'], { axes: ax }).series.slice(1).map((s) => s.level), [1, 2, 3]); // un rango como en las definiciones
  assert.match(run(d, ['h(x,y)=2*x'], { axes: ax }).error, /niveles/); // los niveles no ven x ni y
  assert.match(run(mk('$$x:3$$', '$$h(a,b):a+b$$'), ['h(x,y)']).error, /x e y sin definir/);
  assert.match(run(d, ['sin(x)']).error, /curvas de nivel/);
  assert.match(run(d, ['h(x,y)', 'x vs x'], { axes: ax }).error ?? '', /^$/); // se pueden combinar con una relacion normal
});

t('campo con un borde donde la funcion no existe (ln(0)): la curva llega cerca de ese borde, no se pierde la franja de celdas vecina', () => {
  const d = mk('$$h(a,b):ln(a)+b$$'); d.decimal = '.';
  const r = run(d, ['h(x,y)=0'], { axes: { x1: { min: 0, max: 4 }, y1: { min: -1, max: 3 } }, n: 100 });
  assert.equal(r.error, null);
  const xs = r.series[1].pts.map((p) => p[0]).filter(Number.isFinite); // la curva es y = -ln(x): llega a y = 3 en x = 0.05
  assert.ok(Math.min(...xs) < 0.15, 'la curva llega a x = ' + Math.min(...xs));
  for (const [x, y] of r.series[1].pts) if (Number.isFinite(x)) near(y, -Math.log(x), 0.05);
});

t('rangos y llamadas que dan un vector, como lados de una gráfica', () => {
  const d = mk();
  const pts = (s) => { const r = run(d, [s]); assert.equal(r.error, null, s); return r.series[0].pts; };
  assert.deepEqual(pts('(1..4,4).^2 vs (0..3,4)'), [[0, 1], [1, 4], [2, 9], [3, 16]]);
  assert.deepEqual(pts('(0..3,4)*2 vs (0..1..3)'), [[0, 0], [1, 2], [2, 4], [3, 6]]);
  const r = pts('randi(10; 6; 1) vs (1..6,6)'); // un vector de una llamada contra un rango
  assert.equal(r.length, 6); assert.deepEqual(r.map((q) => q[0]), [1, 2, 3, 4, 5, 6]);
  assert.ok(run(d, ['(1..4,4) vs (1..5,5)']).error); // distinto tamaño: sigue siendo un error
});

console.log(`\n${passed} pruebas de ventana de graficas pasaron`);
