// Mapas y flechas en una gráfica: fórmulas de x e y, y campos de femsolve.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { diagrama, cortesLinea, bandas, zona, rejilla, nivel, borde, ubica, escalaMapa, colorDe } from '../src/campos.js';
import { leePos, leeTabla, conPicos, empacaMapas, mallaDe, campoDe } from '../src/femmapa.js';
import { computeGraph, withSpec, parseSeries, graphVarGroups } from '../src/graphs.js';
import { exportOnelab } from '../src/onelab.js';
import { guardarFem } from '../src/femresult.js';
import { textVars } from '../src/params.js';
import { evalExpr } from '../src/expr.js';
import { forma } from '../src/region.js';
import { newDoc, addPoint, addLine, addArc } from '../src/model.js';

const area = (l) => l.reduce((s, [x, y], i) => { const [a, b] = l[(i + 1) % l.length]; return s + (x * b - a * y) / 2; }, 0);
const areas = (ls) => ls.reduce((s, l) => s + area(l), 0);
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));

// --- geometría
{
  const m = rejilla(lin(0, 4, 5), lin(0, 2, 3)), z = Array.from({ length: m.n }, (_, i) => m.xy[2 * i]); // z = x
  const todo = zona(m, z, -Infinity);
  assert.equal(todo.length, 1, 'los lados interiores se cancelan: un solo lazo');
  assert.ok(Math.abs(areas(todo) - 8) < 1e-12);
  assert.ok(Math.abs(areas(zona(m, z, 1.5)) - 5) < 1e-12, 'lo que pasa de x = 1.5');
  assert.deepEqual(zona(m, z, 9), []);
  assert.ok(nivel(m, z, 1.5).flat().every(([x]) => Math.abs(x - 1.5) < 1e-12));
  assert.equal(borde(m).length, 1);
  z[7] = NaN; // un vértice interior sin valor: hueco de los seis triángulos que lo tocan
  assert.ok(Math.abs(areas(zona(m, z, -Infinity)) - 5) < 1e-12);
  const u = ubica(m, [0.25, 3.5, 9], [0.5, 1.5]);
  assert.equal(u[2], null, 'fuera de la malla');
  assert.ok(Math.abs(u[1].w.reduce((s, w, k) => s + w * m.xy[2 * u[1].T[k]], 0) - 3.5) < 1e-12);
  const pico = rejilla(lin(-1, 1, 41), lin(-1, 1, 41)), r = Array.from({ length: pico.n }, (_, i) => pico.xy[2 * i] ** 2 + pico.xy[2 * i + 1] ** 2);
  assert.ok(Math.abs(areas(zona(pico, r, 0.25)) - (4 - Math.PI / 4)) < 0.01, 'un agujero redondo, con su lazo al revés');
}
assert.deepEqual(bandas(4.5, 316.5), lin(0, 325, 14));
assert.deepEqual(bandas(0, 1), [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
assert.equal(bandas(3, 3).length, 2, 'un campo constante no se queda sin banda');
for (const [a, b] of [[-3, 7], [1e-9, 5e-9], [99, 101], [-1e6, 2.3e7]]) { const L = bandas(a, b); assert.ok(L[0] <= a && L.at(-1) >= b * (1 - 1e-9) && L.length > 4 && L.length <= 16, `${a}..${b}: ${L}`); }
assert.equal(colorDe(0), '#440154'); assert.equal(colorDe(1), '#fde725'); assert.equal(colorDe(NaN > 1 ? 1 : 5), '#fde725');

// --- cómo se escribe
for (const palette of ['jet', 'hot', 'coolwarm', 'gray', 'viridis']) {
  const base = 'Map(S.vm; 50*S.u)=0..10..50 @x2 y2', expr = withSpec(base, { palette });
  assert.equal(expr, 'Map(S.vm; 50*S.u)=0..10..50 "' + palette + '" @x2 y2');
  assert.equal(parseSeries(expr).style.palette, palette);
  assert.equal(withSpec(expr, { palette: '' }), base);
}
assert.throws(() => parseSeries('Map(x) "rainbow"'), /Paletas/);
assert.throws(() => parseSeries('x vs t "jet"'));
assert.equal(colorDe(0, 'hot'), '#000000');
assert.equal(colorDe(1, 'hot'), '#ffffff');
assert.equal(colorDe(0.5, 'gray'), '#808080');
assert.equal(colorDe(0.5, 'coolwarm'), '#ffffff');
for (const L of [[-2, 1, 8], [-6, -1], [1, 3], [-1, 0, 4], [0, 5], [-5, 0]]) {
  const e = escalaMapa(L, 'coolwarm', L[0], L.at(-1));
  e.colores.forEach((c, k) => {
    const signo = Math.sign(e.L[k] + e.L[k + 1]);
    assert.equal(Math.sign(parseInt(c.slice(1, 3), 16) - parseInt(c.slice(5), 16)), signo);
    assert.equal(c === '#ffffff', signo === 0);
  });
}

assert.deepEqual(parseSeries('Map(S.vm; 50*S.u)=0..20..300'), { field: 'S.vm', capa: 'Map', mueve: '50*S.u', levels: '0..20..300', ax: 'x1', ay: 'y1' });
assert.equal(parseSeries('Arrows(S.E_{c}) "r"').style.color, 'r');
assert.equal(parseSeries('S.v=[1,2]').field, 'S.v');
assert.throws(() => parseSeries('Arrows([-y; x]; 2)'), /un vector/);
assert.throws(() => parseSeries('Map()'), /Map lleva/);
assert.throws(() => parseSeries('MR1.v'), /variable1 vs variable2/);

// --- con fórmulas, sin femsolve
const grafica = (doc, series, mas = {}) => computeGraph(doc, { x: 0, y: -9000, w: 200, h: 100, n: 100, series, ...mas });
const mapaDe = (D) => D.series.find((s) => s.mapa)?.mapa;
{
  const doc = newDoc(), D = grafica(doc, ['Arrows([-y; x])', 'Map(x^2+y^2)']);
  assert.equal(D.error, null); assert.ok(D.series[0].mapa, 'el color va debajo aunque se escriba después');
  const m = mapaDe(D); assert.equal(m.hi, 200); assert.ok(m.lo >= 0 && m.lo < 0.1); assert.equal(D.equal, false);
  assert.ok(grafica(doc, ['Map(x)'], { equal: true }).equal);
  const frio = mapaDe(grafica(doc, ['Map(x-2) "coolwarm"']));
  assert.ok(frio.cero.flat().every(([x]) => Math.abs(x - 2) < 1e-8));
  const blanco = frio.bandas.findIndex(b => b.color === '#ffffff');
  assert.equal(frio.L[blanco], 0);
  assert.equal(frio.L[blanco + 1], 0);
  const plano = mapaDe(grafica(doc, ['Map(0*x) "coolwarm"']));
  assert.equal(plano.bandas.filter(b => b.lazos.length).at(-1).color, '#ffffff');
  const f = D.series.find((s) => s.flechas).flechas.l;
  assert.ok(f.every(([x, y, a, b, r]) => Math.abs(a * x + b * y) < 1e-9 && r <= 1 && r > 0), 'cada flecha es perpendicular al radio');
  assert.ok(D.field && D.generic, 'al mover la ventana se vuelve a calcular');
  assert.deepEqual(mapaDe(grafica(doc, ['Map(x)=[5, -5, 0]'])).L, [-5, 0, 5]);
  assert.match(grafica(doc, ['Map([x; y])']).error, /vector|matriz/);
  assert.match(grafica(doc, ['Arrows(x)']).error, /se necesita un vector/);
  assert.match(grafica(doc, ['Map(q*x)']).error, /No reconozco «q»/);
  assert.match(grafica(doc, ['Map(x)=3']).error, /al menos dos/);
  assert.equal(grafica(doc, ['Map(ln(x))']).error, null, 'donde no existe queda en blanco');
  const D1 = grafica(doc, ['Map(x; [2*x; 0])']), xs = mapaDe(D1).bandas[0].lazos.flat().map((p) => p[0]);
  assert.ok(Math.abs(Math.max(...xs) - 30) < 1e-9 && Math.abs(Math.min(...xs) + 30) < 1e-9, 'la deformación mueve los puntos');
  assert.ok(grafica(doc, ['x*y']).series.length > 3, 'las curvas de nivel de una fórmula siguen igual');
  assert.match(grafica(doc, ['p1.x']).error, /p1/);
}

// --- con un resultado de GetDP. Un .pos de dos regiones que comparten un borde: x sube hasta 10 a un lado y arranca en 50 al otro
const pos = (nc, v) => `$MeshFormat\n4.2 0 4\n$EndMeshFormat\n$Nodes\n1 6 1 6\n2 1 0 6\n1\n2\n3\n4\n5\n6\n0.1 0 0\n0.2 0 0\n0.3 0 0\n0.1 0.1 0\n0.2 0.1 0\n0.3 0.1 0\n$EndNodes\n$Elements\n2 4 1 4\n2 1 2 2\n1 1 2 5\n2 1 5 4\n2 2 2 2\n3 2 3 6\n4 2 6 5\n$EndElements\n`
  + [0, 1].map((t) => `$ElementNodeData\n1\n"x"\n1\n${t}\n4\n${t}\n${nc}\n4\n0\n1 4 1 4\n2 3 4\n1\n2\n3\n4\n${v(t).flat(2).join(' ')}\n$EndElementNodeData\n`).join('');
const V = [[0, 9, 9], [11, 11, 0], [50, 60, 60], [50, 60, 50]];
{
  const p = leePos(pos(1, (t) => (t ? V : V.map((e) => e.map(() => 7)))));
  assert.equal(p.elems.length, 4); assert.deepEqual(p.elems[1].v, [[11], [11], [0]], 'vale el último instante');
  const M = empacaMapas([{ i: 1, n: 1, partes: [pos(1, () => V)] }]), m = mallaDe(M), [c] = campoDe(M, 1);
  assert.equal(m.n, 8, 'en la frontera entre dos materiales hay un vértice de cada lado');
  assert.deepEqual([c.lo, c.hi], [0, 60], 'los extremos son los de GetDP, sin promediar');
  const en = (x, y) => [...c.v].filter((_, i) => Math.abs(m.xy[2 * i] - x) < 1e-3 && Math.abs(m.xy[2 * i + 1] - y) < 1e-3).map((q) => Math.round(q * 100) / 100).sort((a, b) => a - b);
  assert.deepEqual(en(200, 100), [10, 50], 'se promedia dentro de cada material, no entre los dos');
  assert.deepEqual(empacaMapas([]), { campos: {} });
}
{
  const a = JSON.parse(readFileSync(new URL('../ejemplos/placa-fem.acad', import.meta.url))).doc, m = exportOnelab(a, 'modelo', { resolver: true });
  assert.match(grafica(a, ['Map(S.vm)']).error, /Esperando el resultado de «S»/);
  const c = m.resultados.map((r) => r.campo && [r.clave, r.campo.n, r.campo.junto]);
  assert.deepEqual(c, [['σ', 3, false], ['vm', 1, false], undefined, undefined, ['u', 2, true]]);
  const uno = pos(1, () => V), u = pos(3, () => V.map((e) => e.map((v) => [v / 100, 0, 0])));
  const mapas = empacaMapas([{ i: 0, n: 3, partes: [uno, uno, uno] }, { i: 1, n: 1, partes: [uno] }, { i: 4, n: 2, partes: [u] }]);
  guardarFem(a, m, m, { r3_1: 317.21, r3_2: 1.89, r3_3: 1.22, r4: 316.49, r4x: 216, r4y: -169.3 }, undefined, mapas);
  const D = grafica(a, ['Map(S.vm)', 'Arrows(S.u)', 'S.vm=[5, 55]']);
  assert.equal(D.error, null); assert.equal(D.equal, true); assert.equal(mapaDe(D).unidad, 'MPa'); assert.equal(mapaDe(D).hi, 60);
  assert.deepEqual(D.win.x1.map(Math.round), [100, 310], 'sin margen a la izquierda: la esquina de la pieza es el cruce de los ejes');
  assert.ok(D.series.find((s) => s.flechas).label.includes('mm'));
  assert.equal(D.series.filter((s) => s.level !== undefined).length, 2);
  assert.equal(mapaDe(grafica(a, ['Map(S.vm; 50*S.u) "jet"'])).bandas[0].color, colorDe(0, 'jet'));
  assert.equal(grafica(a, ['Map(S.σ_(1)) "coolwarm"']).error, null);
  const def = grafica(a, ['Map(S.vm; 50*S.u)']);
  assert.ok(Math.abs(Math.max(...mapaDe(def).bandas[0].lazos.flat().map((p) => p[0])) - 330) < 0.05 /* el .pos de prueba va de 100 a 300 mm */, 'S.u en mm, por 50');
  assert.deepEqual(def.series.filter((s) => s.fina).map((s) => s.line), ['--', '-']);
  assert.ok(Math.abs(mapaDe(grafica(a, ['Map(norm(S.u))'])).hi - 0.6) < 0.05);
  assert.equal(mapaDe(grafica(a, ['Map(S.u_x)'])).unidad, 'mm');
  assert.equal(mapaDe(grafica(a, ["Map(S.vm/100'MPa)"])).unidad, '');
  assert.equal(grafica(a, ['Map(S.vm)', 'Map(x)']).error, null, 'una fórmula al lado, en la misma ventana');
  assert.match(grafica(a, ['Map(S.σ)']).error, /es un vector/);
  assert.match(grafica(a, ['Map(S.vm; S.vm)']).error, /vector/);
  assert.match(grafica(a, ['Map(S.vm; [S.vm; S.vm])']).error, /longitud/);
  assert.match(grafica(a, ['S.vm vs t']).error, /es un mapa/);
  const vars = textVars(a).vals;
  assert.throws(() => evalExpr('S.vm', { vars }), /es un mapa.*Map\(S\.vm\).*max\(vm\)/);
  assert.throws(() => evalExpr('S.u', { vars }), /Arrows\(S\.u\)/);
  assert.deepEqual(graphVarGroups(a).fields, ['Map(S.σ_(1))', 'Map(S.σ_(2))', 'Map(S.σ_(3))', 'Map(S.vm)', 'Map(norm(S.u))', 'Arrows(S.u)']);
  const b = JSON.parse(JSON.stringify(a)); assert.equal(grafica(b, ['Map(S.vm)']).error, null, 'se guarda con el dibujo');
  b.salidaFem.mapas = { campos: {}, grande: true }; textVars(b);
  assert.match(grafica(b, ['Map(S.vm)']).error, /demasiado fina/);
}
console.log('ok  campos: bandas, flechas y curvas de nivel, con fórmulas y con resultados de GetDP');

// Dos elementos de una misma región comparten el nodo 2, con valores distintos.
const barras = (nc, a, b) => `$Nodes
1 3 1 3
1 1 0 3
1 2 3
0 0 0
1 0 0
1 1 0
$EndNodes
$Elements
1 2 4 5
1 1 1 2
4 1 2
5 2 3
$EndElements
$ElementNodeData
1
"campo"
1
0
4
0
${nc}
2
0
1 2 4 5
1 2 2
4 5
${a.join(' ')}
${b.join(' ')}
$EndElementNodeData
`;
{
  const axial = barras(1, [-4, -4], [6, 6]), variable = barras(1, [-2, 2], [0, 0]);
  const u = barras(3, [0, 0, 0, 1, 0, 0], [1, 0, 0, 1, 2, 0]);
  const partes = [u, axial, variable].map((s, i) => ({ i, n: i ? 1 : 2, partes: [s] }));
  const mapas = empacaMapas(partes);
  assert.deepEqual([...campoDe(mapas, 1)[0].v], [-4, -4, 6, 6]);
  assert.deepEqual([...mallaDe(mapas).lineas], [0, 1, 2, 3]);
  const a = JSON.parse(readFileSync(new URL('../ejemplos/grua-onelab.acad', import.meta.url))).doc;
  a.texts.t55.text = a.texts.t55.text.replace(/\[u, N, σ, .*?\]/, '[u, N, σ]') + '\n$S:femsolve(m)=$';
  const m = exportOnelab(a, 'modelo', { resolver: true });
  assert.equal(m.calculo.salidas.length, 0);
  assert.equal(textVars(a).vals.S.pendienteFem, true);
  guardarFem(a, m, m, {}, undefined, mapas);
  const d = JSON.parse(JSON.stringify(a));
  assert.ok(graphVarGroups(d).fields.includes('Diagram(S.N)'));
  const map = s => mapaDe(grafica(d, [s]));
  const N = map('Map(S.N) "coolwarm 9px"');
  assert.equal(N.grosor, 9);
  assert.equal(N.trazos.length, 2);
  assert.notEqual(N.trazos[0].color, N.trazos[1].color);
  assert.deepEqual(N.trazos[0].b, N.trazos[1].a);
  assert.throws(() => parseSeries('Map(S.N) "hot 0px"'), /grosor/);
  assert.equal(withSpec('Map(S.N)', { palette: 'gray', width: 8 }), 'Map(S.N) "gray 8px"');
  const mov = grafica(d, ['Map(S.N; 100*S.u)', 'Arrows(S.u)']);
  assert.deepEqual(mapaDe(mov).trazos[1].b, [1100, 1200]);
  assert.ok(mov.series.some(s => s.line === '--'));
  const flechas = mov.series.find(s => s.flechas).flechas.l;
  assert.ok(flechas.length > 2 && flechas.every(([x, y]) => x === 1000 || y === 0));
  { // una barra descargada sale blanca aunque el cálculo le deje un residuo, y un esfuerzo de un solo signo no gana una banda del otro
    const g = JSON.parse(JSON.stringify(a)), pinta = (v) => { guardarFem(g, m, m, {}, undefined, empacaMapas([{ i: 0, n: 2, partes: [u] }, { i: 1, n: 1, partes: [v] }, { i: 2, n: 1, partes: [variable] }])); return mapaDe(grafica(g, ['Map(S.N) "coolwarm"'])); };
    for (const e of [-3e-14, 3e-14, -8e-11]) assert.equal(pinta(barras(1, [-20, -20], [e, e])).trazos.at(-1).color, '#ffffff');
    assert.notEqual(pinta(barras(1, [-20, -20], [-0.01, -0.01])).trazos.at(-1).color, '#ffffff', 'una fuerza pequeña, pero real, conserva su color');
    const uno = pinta(barras(1, [20, 20], [-3e-14, -3e-14])); assert.equal(uno.lo, 0); assert.ok(uno.L.every((x) => x >= 0));
  }
  const sig = map('Map(S.σ)=[-2,0,2] "coolwarm"');
  assert.deepEqual(sig.trazos[0].b, [500, 0]);
  assert.equal(sig.cruces[0][0], 500);
  assert.equal(sig.trazos.at(-1).color, '#ffffff');
  const di = grafica(d, ['Diagram(S.N; 120) "r"']).series.find(s => s.tags);
  assert.deepEqual(di.pts[1], [0, -80]);
  assert.equal(di.tags[0].x, 500);
  assert.deepEqual(di.pts[6], [880, 0]);
  assert.deepEqual(di.tags.map(t => t.text), ['-4', '6', '−', '+']);
  assert.deepEqual([di.tags[2].x, di.tags[2].y], [250, -80 / 2], 'el signo, a un cuarto de la barra y a la mitad de su altura');
  const niv = grafica(d, ['S.σ=[-1, 1]']); assert.equal(niv.error, null); assert.deepEqual(niv.series.filter((s) => s.level !== undefined).map((s) => [s.level, s.pts, s.marker]), [[-1, [[250, 0]], 'o'], [1, [[750, 0]], 'o']], 'en una línea, un nivel es un punto');
  assert.match(grafica(d, ['S.N']).error, /ningún nivel cae dentro de las líneas/, 'una fuerza constante en cada barra no cruza ninguno');
  assert.match(grafica(d, ['Diagram(S.u)']).error, /vector/);
  assert.match(grafica(d, ['Diagram(S.N; 0)']).error, /amplitud/);
  assert.match(grafica(d, ["Diagram(S.N; 1's)"]).error, /longitud/);
  const mixto = empacaMapas([...partes, { i: 3, n: 1, partes: [pos(1, () => V)] }]);
  assert.equal(mallaDe(mixto).t.length, 12);
  assert.equal(mallaDe(mixto).lineas.length, 4);
  assert.ok(Number.isNaN(campoDe(mixto, 3)[0].v[0]));
}
// El lado de un diagrama no depende de hacia dónde se dibujó la línea
{
  const linea = (P, z, pares) => ({ m: { xy: P.flat(), lineas: pares }, z }), pts = (P, z, pares, a = 10) => { const { m } = linea(P, z, pares); return diagrama(m, z, a).pts.filter((p) => Number.isFinite(p[0])); };
  const lados = (P, z, pares) => pts(P, z, pares).filter((_, i) => i % 4 === 1 || i % 4 === 2).map((p) => p.map((v) => Math.round(v * 10) / 10)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  assert.deepEqual(lados([[0, 0], [100, 0]], [5, 5], [0, 1]), [[0, 10], [100, 10]], 'positivo hacia arriba');
  assert.deepEqual(lados([[0, 0], [100, 0]], [5, 5], [1, 0]), [[0, 10], [100, 10]], 'aunque se dibuje al revés');
  assert.deepEqual(lados([[0, 0], [0, 100]], [5, 5], [1, 0]), [[-10, 0], [-10, 100]], 'en una vertical, a la izquierda');
  const n = 48, C = Array.from({ length: n }, (_, i) => [100 * Math.cos(2 * Math.PI * i / n), 100 * Math.sin(2 * Math.PI * i / n)]), uno = C.map(() => 1);
  for (const orden of [(i) => [i, (i + 1) % n], (i) => [(i + 1) % n, i], (i) => (i % 2 ? [i, (i + 1) % n] : [(i + 1) % n, i])]) { // un aro: siempre hacia afuera
    const p = pts(C, uno, C.flatMap((_, i) => orden(i))).filter((_, i) => i % 4 === 1 || i % 4 === 2); assert.equal(p.length, 2 * n); assert.ok(p.every(([x, y]) => Math.hypot(x, y) > 105), 'aro');
  }
  for (const inicio of [0, 12, 24]) {
    const lineas = C.flatMap((_, i) => [(inicio + i) % n, (inicio + i + 1) % n]);
    for (const orden of [lineas, lineas.slice().reverse()]) {
      const { tags } = diagrama({ xy: C.flat(), lineas: orden }, C.map(([x]) => x - 1), 10);
      assert.deepEqual(tags.slice(2).map(t => t.text).sort(), ['+', '−'], 'un signo por zona aunque atraviese el inicio del aro');
    }
  }
  { // el borde de un relleno con cada lado en su sentido: el signo cambia donde cambia el sentido, y no donde empieza el recorrido
    const xy = [0, 0, 100, 0, 100, 100, 0, 100], lados = [[0, 1], [1, 2], [3, 2], [0, 3]], t = [0, 1, 2, 0, 2, 3];
    for (const orden of [[0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2], [3, 2, 1, 0]]) {
      const { tags } = diagrama({ xy, lineas: orden.flatMap((i) => lados[i]), t, n: 4, sentido: true }, [1, 1, 1, 1], 8);
      assert.equal(tags.filter((q) => /^[+−]$/.test(q.text)).length, 2, orden.join());
    }
  }
  const xy = [0, 0, 100, 0, 100, 0, 50, 80, 50, 80, 0, 0];
  for (const lineas of [[0, 1, 2, 3], [0, 1, 2, 3, 4, 5], [5, 4, 1, 0, 2, 3]]) {
    const traccion = diagrama({ xy, lineas }, [5, 5, 8, 8, 3, 3], 8);
    assert.equal(traccion.tags.filter(t => t.text === '+').length, lineas.length / 2);
    assert.ok(traccion.tags.some(t => t.text === '+' && t.x === 25 && t.y === 2.5));
    const compresion = diagrama({ xy, lineas }, [-5, -5, 8, 8, 3, 3], 8);
    assert.ok(compresion.pts.some(([x, y]) => x === 0 && y === -5), 'la compresión sigue debajo al cerrar la armadura');
  }
  // Dos barras casi alineadas siguen siendo piezas distintas. El mapa
  // guardado conserva el tag geométrico aunque los nodos estén duplicados.
  const posLineas = (nodos, elementos) => {
    const n = nodos.length, m = elementos.length, ids = Array.from({ length: m }, (_, i) => i + 1);
    return [
      '$Nodes', '1 ' + n + ' 1 ' + n, '1 1 0 ' + n, nodos.map((_, i) => i + 1).join(' '),
      ...nodos.map(([x, y]) => [x, y, 0].join(' ')), '$EndNodes',
      '$Elements', [m, m, 1, m].join(' '),
      ...elementos.map(([tag, a, b], i) => `1 ${tag} 1 1\n${i + 1} ${a} ${b}`), '$EndElements',
      '$ElementNodeData', 1, '"campo"', 1, 0, 4, 0, 1, m, 0, '1 ' + m + ' 1 ' + m, '1 2 ' + m, ids.join(' '),
      ...elementos.map(([, , , z]) => z + ' ' + z), '$EndElementNodeData'
    ].join('\n');
  };
  const esbelta = posLineas([[0, 0], [0.02, 0.1], [0, 0.2]], [[9, 1, 2, 5], [70000, 2, 3, 8], [11, 3, 1, 3]]);
  const guardado = JSON.parse(JSON.stringify(empacaMapas([{ i: 0, n: 1, partes: [esbelta, esbelta] }])));
  const triangulo = mallaDe(guardado), valores = campoDe(guardado, 0)[0].v;
  assert.deepEqual([...triangulo.entidades], [9, 70000, 11]);
  const signosDe = (m, v) => diagrama(m, v, 8).tags.filter(t => t.text === '+');
  const conjunto = diagrama(triangulo, valores, 8);
  assert.equal(signosDe(triangulo, valores).length, 3);
  for (let i = 0; i < 3; i++) {
    const sola = { ...triangulo, lineas: triangulo.lineas.slice(2*i, 2*i+2), entidades: [triangulo.entidades[i]] };
    assert.deepEqual(conjunto.pts.slice(5 * i, 5 * i + 4), diagrama(sola, valores, valores[2 * i]).pts, 'el lado de cada barra es el mismo que a solas');
  }
  delete guardado.malla.entidades;
  assert.equal(signosDe(mallaDe(guardado), valores).length, 2, 'un mapa anterior conserva el criterio angular');
  // Un arco de malla gruesa puede doblar más de 30° en un nodo interior.
  const medioArco = posLineas([[0, 0], [1, 1], [2, 0]], [[1, 1, 2, 5], [2, 2, 3, 5]]);
  const arco = empacaMapas([{ i: 0, n: 1, partes: [medioArco] }], [0, -1, -1]);
  assert.equal(signosDe(mallaDe(arco), campoDe(arco, 0)[0].v).length, 1, 'dos curvas de Gmsh de un mismo arco');
  const partida = { xy: [...xy, 50, 0], lineas: [6, 1, 2, 3, 4, 5, 0, 6] };
  assert.equal(diagrama(partida, [5, 5, 8, 8, 3, 3, 5], 8).tags.filter(t => t.text === '+').length, 3, 'una barra subdividida conserva un solo signo');
  const nodos = [], cargas = [], vertices = [[0, 0], [100, 0], [50, 83.13]];
  vertices.forEach(([x, y], i) => {
    const [u, v] = vertices[(i + 1) % 3];
    for (let j = 0; j < 100; j++) for (const k of [j, j + 1]) {
      nodos.push(x + (u - x) * k / 100, y + (v - y) * k / 100);
      cargas.push([5, 8, 3][i]);
    }
  });
  const fina = { xy: Float32Array.from(nodos), lineas: cargas.map((_, i) => i) };
  assert.equal(diagrama(fina, cargas, 8).tags.filter(t => t.text === '+').length, 3, 'tres barras con 100 elementos cada una en Float32');
  for (const orden of [[0, 1, 3, 2], [3, 2, 0, 1]]) {
    assert.ok(lados([[0, 0], [100, 0], [0, 0], [100, 0]], [1, 1, 1, 1], orden).every(([, y]) => y === 10), 'barras superpuestas');
  }
  // Un medio aro cerrado con su diámetro: el arco es una pieza, no una por elemento, y queda del mismo lado que cuando está abierto
  const medio = Array.from({ length: 25 }, (_, i) => [Math.round(1e5 * Math.cos(Math.PI * (i / 24 - 0.5))) / 1e3, Math.round(1e5 * Math.sin(Math.PI * (i / 24 - 0.5))) / 1e3]), pares = Array.from({ length: 24 }, (_, i) => [i, i + 1]);
  for (const orden of [pares, pares.slice().reverse(), pares.map(([a, b], i) => (i % 2 ? [b, a] : [a, b]))]) {
    const solo = diagrama({ xy: medio.flat(), lineas: orden.flat() }, medio.map(() => 5), 10), con = diagrama({ xy: medio.flat(), lineas: [...orden.flat(), 24, 0] }, medio.map(() => 5), 10);
    assert.equal(solo.tags.filter((t) => t.text === '+').length, 1); assert.equal(con.tags.filter((t) => t.text === '+').length, 2, 'un signo en el arco y otro en el diámetro');
    const puntos = (d) => new Set(d.pts.filter((p) => Number.isFinite(p[0])).map((p) => p.map((v) => v.toFixed(3)).join())), P = puntos(con); assert.ok([...puntos(solo)].every((p) => P.has(p)), 'cerrar la figura no voltea el arco');
  }
  const cuadrado = [[0, 0], [100, 0], [100, 0], [100, 100], [100, 100], [0, 100], [0, 100], [0, 0]];
  for (const orden of [[0, 1, 2, 3, 4, 5, 6, 7], [5, 4, 0, 1, 7, 6, 3, 2]]) {
    const marco = { xy: cuadrado.flat(), lineas: orden };
    assert.equal(diagrama(marco, Array(8).fill(1), 10).tags.filter(t => t.text === '+').length, 4);
    const ajena = { ...marco, xy: [...marco.xy, 200, 0, 300, 0, 200, 100], t: [8, 9, 10] };
    assert.equal(diagrama(ajena, Array(8).fill(1), 10).tags.filter(t => t.text === '+').length, 4);
    const placa = { ...marco, xy: [...marco.xy, 0, 0, 100, 0, 100, 100, 0, 100], t: [8, 9, 10, 8, 10, 11] };
    const puntas = signo => diagrama(placa, Array(8).fill(signo), 10).pts.filter((_, i) => i % 5 === 1 || i % 5 === 2);
    const fuera = puntas(1);
    assert.equal(fuera.length, 8);
    assert.ok(fuera.every(([x, y]) => x < 0 || x > 100 || y < 0 || y > 100), 'positivo hacia afuera en las cuatro aristas');
    const dentro = puntas(-1);
    assert.ok(dentro.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100), 'negativo hacia adentro');
  }
  assert.deepEqual(lados([[0, 100], [0, 0], [100, 0]], [1, 1, 1], [0, 1, 1, 2]),
    [[-10, 0], [-10, 100], [0, 10], [100, 10]], 'una esquina abierta conserva las convenciones de cada barra');
  for (const lineas of [[0, 1, 2, 3], [2, 3, 0, 1]]) {
    const m = { xy: [0, 0, 1000, 0, 499, 0.0005, 501, 0.0005], lineas };
    const cortes = cortesLinea(m, [-1, 1, -1, 1], 0);
    assert.deepEqual(cortes.map(p => p.slice(0, 2)).sort((a, b) => a[1] - b[1]), [[500, 0], [500, 0.0005]], 'barras cercanas con dos cortes distintos');
  }
  const signos = diagrama({ xy: [0, 0, 100, 0], lineas: [0, 1] }, [-3, 1], 10).tags.slice(2); assert.deepEqual(signos.map((t) => t.text), ['−', '+']); assert.ok(signos[0].x < 75 && signos[0].y < 0 && signos[1].x > 75 && signos[1].y > 0, 'cada parte con su signo');
  assert.deepEqual(diagrama({ xy: [0, 0, 100, 0], lineas: [0, 1] }, [0, 0], 10).tags.map((t) => t.text), ['0']);
  assert.deepEqual(cortesLinea({ xy: [0, 0, 100, 0, 100, 0, 200, 0], lineas: [0, 1, 2, 3] }, [0, 10, 10, 20], 10).map((p) => p.slice(0, 2)), [[100, 0]], 'un nivel justo en un nodo se marca una vez');
}
// Las tangentes se obtienen del dibujo antes de elegir el paso de malla.
{
  const d = newDoc(), p = (x, y) => addPoint(d, x, y);
  const a = p(0, 0), b = p(40, 0), c = p(40, 20), e = p(0, 20), o = p(40, 10), medio = p(50, 10);
  const base = addLine(d, a, b), derecha = addArc(d, o, b, c, 10);
  const ojal = [base, derecha, addLine(d, c, e), addArc(d, p(0, 10), e, a, 10)];
  const cuartos = [addArc(d, o, b, medio, 10), addArc(d, o, medio, c, 10)];
  const inclinada = addLine(d, p(0, 40 * Math.tan(25 * Math.PI / 180)), b);
  const prepara = els => forma(d, { regs: [{ n: 'Perfil', dim: 1, els }], aM: 0.001, nombre: 'perfil', K: s => s, origen: { x: 0, y: 0 } });
  const anillo = prepara(ojal), mitad = prepara(cuartos), lisa = prepara([base, derecha]), quiebre = prepara([inclinada, derecha]);
  assert.equal(anillo.uniones.length, 4);
  assert.equal(quiebre.uniones.length, 0);
  for (const n of [4, 12, 24]) {
    const semi = (x, s) => Array.from({ length: n + 1 }, (_, j) =>
      [x + s * 10 * Math.sin(j * Math.PI / n), 10 - s * 10 * Math.cos(j * Math.PI / n)].map(v => +v.toFixed(9)));
    const der = semi(40, 1), izq = semi(0, -1), recta = [[0, 0], [40, 0]];
    function dibuja(f, ...partes) {
      const xy = [], lineas = [], entidades = [];
      partes.forEach(([tag, pts]) => {
        for (let j = 1; j < pts.length; j++) {
          lineas.push(xy.length / 2, xy.length / 2 + 1);
          xy.push(...pts[j - 1], ...pts[j]);
          entidades.push(f.piezas[tag]);
        }
      });
      const { pts, tags } = diagrama({ xy, lineas, entidades, uniones: f.uniones }, Array(xy.length / 2).fill(1), 2);
      return { signos: tags.filter(t => t.text === '+').length, puntas: pts.filter((_, i) => i % 5 === 1 || i % 5 === 2) };
    }
    const aro = dibuja(anillo, [1, recta], [2, der], [4, [[40, 20], [0, 20]]], [5, izq]);
    assert.equal(aro.signos, 1);
    assert.ok(aro.puntas.every(([x, y]) => Math.hypot(Math.max(0, -x, x - 40), y - 10) > 10), 'ojal hacia afuera');
    const arco = dibuja(mitad, [1, der.slice(0, n / 2 + 1)], [2, der.slice(n / 2)]);
    assert.equal(arco.signos, 1);
    assert.ok(arco.puntas.every(([x, y]) => Math.hypot(x - 40, y - 10) < 10), 'sin salto entre cuartos');
    assert.equal(dibuja(lisa, [1, recta], [2, der]).signos, 1);
    assert.equal(dibuja(quiebre, [1, [[0, d.pts[d.lines[inclinada].a].y], [40, 0]]], [2, der]).signos, 2);
  }
}
// Residuos numéricos de una barra descargada, sin modificar el campo FEM.
{
  const m = { xy: [0, 0, 1, 0, 0, 1, 1, 1], lineas: [0, 1, 2, 3] };
  for (const factor of [1, 0.001, 1e-18]) {
    const z = Float64Array.from([1666.67, 1666.67, -1.4e-13, 1.4e-13], v => v * factor);
    const original = z.slice(), { tags, pts } = diagrama(m, z, 12);
    assert.deepEqual(z, original);
    assert.equal(tags[0].text, '0');
    assert.deepEqual(tags.slice(2).map(t => t.text), ['+']);
    assert.deepEqual(pts.slice(6, 8), [[0, 1], [1, 1]]);
  }
  const signos = z => diagrama(m, z, 12).tags.slice(2).map(t => t.text);
  assert.deepEqual(signos([-10, -10, 4e-11, 4e-11]), ['−'], 'el residuo medido con 500 elementos por línea');
  assert.deepEqual(signos([-10, -10, 2e-8, 2e-8]), ['−', '+']);
  assert.deepEqual(signos([1e-15, 1e-15, -1e-15, -1e-15]), ['+', '−']);
}
console.log('ok  líneas: saltos, interpolación, deformada, flechas, diagramas y malla mixta');

// Dos triángulos con etiquetas no consecutivas. La diagonal se dibuja una vez.
{
  const { redGmsh } = await import('../src/femmapa.js');
  const red = redGmsh(['$Nodes', '4', '10 0 0 0', '20 1 0 0', '30 1 1 0', '40 0 1 0',
    '$Elements', '3', '1 15 2 1 1 10', '2 2 2 2 1 10 20 30', '3 2 2 2 1 10 30 40'], 0, 6);
  const a = JSON.parse(readFileSync(new URL('../ejemplos/placa-fem.acad', import.meta.url))).doc;
  const m = exportOnelab(a, 'modelo', { resolver: true });
  const mapas = empacaMapas([{ i: 1, n: 1, partes: [pos(1, () => V)] }]);
  guardarFem(a, m, m, { r3_1: 317, r3_2: 1, r3_3: 1, r4: 316, r4x: 216, r4y: -169 }, undefined, { ...mapas, red });
  const b = JSON.parse(JSON.stringify(a)), g = grafica(b, ['MeshPlot(S.mesh)']);
  assert.ok(graphVarGroups(b).fields.includes('MeshPlot(S.mesh)'));
  assert.equal(g.error, null);
  assert.equal(g.series[0].pts.length, 15);
  assert.deepEqual(g.series[0].pts[1], [1000, 0]);
  assert.equal(grafica(b, ['Map(S.vm)', 'MeshPlot(S.mesh)']).error, null);
  assert.throws(() => parseSeries('MeshPlot(S.vm)'), /MeshPlot/);
  const { ajustarGraficosFem } = await import('../src/femresult.js');
  ajustarGraficosFem(b, 0, true);
  assert.match(grafica(b, ['MeshPlot(S.mesh)']).error, /omitió la malla/);
  assert.equal(grafica(b, ['Map(S.vm)']).error, null);
  ajustarGraficosFem(b, 0);
  assert.match(grafica(b, ['Map(S.vm)']).error, /omitieron los mapas/);
  assert.equal(textVars(b).vals.S.v, 1);
}

// líneas subdivididas: la tabla dice el elemento, y la malla de qué curva es. Un campo con sentido se dibuja por el lado que marca la malla, no por el de costumbre
{
  const fila = (x, y, u, v) => `1 7  ${x} 0 0  ${y} 0 0  0 0 0   ${u}  ${v}  `, curva = new Map([['7', '1']]);
  const de = (filas) => mallaDe(empacaMapas([{ i: 0, n: 1, partes: [leeTabla(filas.join('\n') + '\n', curva)] }], [0, 1], []));
  const T = leeTabla(fila(0, 0.5, 0, 3) + '\n' + fila(0.5, 1, 3, 0) + '\n', curva);
  assert.equal(T.nc, 1); assert.equal(T.elems.length, 2); assert.equal(T.elems[1].reg, '1/1'); assert.deepEqual(T.elems[0].v, [[0], [3]]);
  const alto = (m, sentido) => diagrama({ ...m, sentido }, Float64Array.from({ length: m.n }, () => 1), 100).pts.map((p) => p[1]).filter(Number.isFinite), va = de([fila(0, 0.5, 1, 1), fila(0.5, 1, 1, 1)]), viene = de([fila(1, 0.5, 1, 1), fila(0.5, 0, 1, 1)]);
  assert.equal(va.entidades.length, 2);
  for (const m of [va, viene]) assert.ok(Math.max(...alto(m, false)) > 99, 'sin sentido, lo positivo va arriba');
  assert.ok(Math.max(...alto(va, true)) > 99); assert.ok(Math.min(...alto(viene, true)) < -99, 'con sentido, a la izquierda de la malla');
}

// El pico de una curva cae entre dos muestras: el dibujo tiene que llegar hasta él, y una esquina no puede inventar uno
{
  const linea = (n, f, k = 8, el0 = 0, x0 = 0) => Array.from({ length: n * k }, (_, i) => { const a = x0 + i / (n * k), b = x0 + (i + 1) / (n * k); return `1 ${el0 + Math.floor(i / k)}  ${a} 0 0  ${b} 0 0  0 0 0   ${[].concat(f(a - x0)).join(' ')}  ${[].concat(f(b - x0)).join(' ')}  `; }).join('\n');
  const curva = new Map(Array.from({ length: 5000 }, (_, i) => [String(i), '1'])), lee = (s) => leeTabla(s, curva);
  const hi = (T, c = 0) => T.elems.reduce((m, e) => Math.max(m, e.v[0][c], e.v[1][c]), -Infinity), lo = (T, c = 0) => T.elems.reduce((m, e) => Math.min(m, e.v[0][c], e.v[1][c]), Infinity);
  const seguida = (T) => T.elems.every((e, k) => !k || (e.xy[0][0] === T.elems[k - 1].xy[1][0]));
  const cubica = (x) => x - x ** 3, pico = 2 / 3 / Math.sqrt(3);
  for (const n of [1, 2, 3]) { const T = lee(linea(n, cubica)), [R] = conPicos([T]); assert.ok(Math.abs(hi(R) - pico) < 1e-9 && hi(T) < pico - 1e-6, `${n} elementos`); assert.ok(seguida(R)); }
  assert.ok(Math.abs(lo(conPicos([lee(linea(1, (x) => -cubica(x)))])[0]) + pico) < 1e-9, 'y un mínimo');
  { // el punto agregado no pone otra raya en el diagrama
    const M = empacaMapas([{ i: 0, n: 1, partes: conPicos([lee(linea(1, cubica))]) }], [0, 1], []), m = mallaDe(M), [z] = campoDe(M, 0), d = diagrama(m, z.v, 100);
    assert.equal(m.lineas.length, 18); assert.equal(d.pts.filter((p) => Number.isNaN(p[0])).length, 7); assert.ok(Math.abs(Math.max(...d.pts.map((p) => p[1]).filter(Number.isFinite)) - 100) < 1e-6); assert.ok(d.tags.some((t) => t.text === String(+pico.toPrecision(5))));
  }
  // junto a una punta, y dos curvas con picos en lugares distintos: los mismos puntos en las dos
  assert.ok(Math.abs(hi(conPicos([lee(linea(1, (x) => -((x - 0.03) ** 2)))])[0])) < 1e-9);
  { const [A, B] = conPicos([lee(linea(1, cubica)), lee(linea(1, (x) => [-((x - 0.2) ** 2), 3 * x]))]); assert.deepEqual(A.elems.map((e) => e.xy), B.elems.map((e) => e.xy)); assert.equal(A.elems.length, 10); assert.ok(Math.abs(hi(B)) < 1e-9); assert.ok(B.elems.every((e) => Math.abs(e.v[0][1] - 3 * e.xy[0][0]) < 1e-9), 'y la recta sigue recta'); }
  // esquinas y saltos: nada que la fórmula no dé
  for (const c of [0.3, 0.44, 0.5, 0.61, 0.97]) for (const [f, a, b] of [[(x) => Math.abs(x - c), 0, Math.max(c, 1 - c)], [(x) => -Math.abs(x - c), -Math.max(c, 1 - c), 0], [(x) => Math.abs(x * x - c * c), 0, Math.max(c * c, 1 - c * c)], [(x) => (x < c ? 0 : 1), 0, 1], [(x) => Math.min(x, c), 0, c]]) { const [R] = conPicos([lee(linea(1, f))]); assert.ok(lo(R) >= a - 1e-9 && hi(R) <= b + 1e-9, `${f} con ${c}: ${lo(R)} a ${hi(R)}`); }
  assert.equal(conPicos([lee(linea(1, (x) => 5 + 1e-12 * Math.sin(40 * x)))])[0].elems.length, 8, 'el redondeo no es un pico');
  // una malla de miles, con una línea de un solo elemento al lado
  const f = (x) => cubica(x), s = linea(1, f) + '\n' + linea(3000, f, 8, 1, 5), [G, H] = conPicos([lee(s), lee(s.replace(/ {3}(\S+) {2}(\S+) {2}$/gm, (z, u, v) => `   ${-u}  ${-v}  `))]);
  assert.ok(G.elems.length < 3600, String(G.elems.length)); assert.deepEqual(G.elems.map((e) => e.xy), H.elems.map((e) => e.xy));
  const gruesa = G.elems.filter((e) => e.el === '0'); assert.ok(gruesa.length >= 8); assert.ok(Math.abs(hi({ elems: gruesa }) - pico) < 1e-9); assert.ok(seguida({ elems: gruesa })); assert.ok(seguida({ elems: G.elems.filter((e) => e.el !== '0') }));
  for (const e of G.elems) if (e.el !== '0') assert.ok(Math.abs((e.v[0][0] + e.v[1][0]) / 2 - f((e.xy[0][0] + e.xy[1][0]) / 2 - 5)) < 3e-5 * pico, 'quitar puntos no cambia la curva');
}
