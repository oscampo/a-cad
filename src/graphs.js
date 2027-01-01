// Graficas: objetos del dibujo que muestran «variable1 vs variable2» (la 1.a en el eje vertical, la 2.a en el horizontal), una o
// varias relaciones por grafica. Sin DOM.
// doc.graphs[id] = { x, y (esquina inferior izquierda en el modelo), w, h, title, series: ['D1 vs t', ...], n (muestras), axes }
// El tiempo «t» lo define solo el reproductor de la simulacion (doc.tEnd); una grafica ya no tiene tiempo final propio.
// Variables: «t» (tiempo), el desplazamiento de cada actuador por su nombre («MR1», «ML2»), su velocidad («MR1.v»; «MR1.d» es su desplazamiento, igual que «MR1»), las cotas con nombre
// (D1, A1...), las variables de los textos y los vectores de rangos (x:0..1;5). Si una grafica usa variables que cambian con el tiempo,
// se simula el dibujo (en una copia) de t = 0 a doc.tEnd; si solo usa vectores, se grafican tal cual.
// La variable independiente «x»: si el dibujo ya define x (un rango o un vector) se grafican esos valores, uno por uno; si no, cada grafica
// usa su propio vector generico de n valores entre los limites de su eje x1 (por defecto GEN_X), asi acercar o mover la ventana la vuelve a muestrear.
import { varsOf, varsAt, rootCause, textVars } from './params.js';
import { medidos3d } from './modelo3d.js';
import { evalExpr, exprRefs, setAngleMode, angleRad, rngSet, rngMix, rngReset } from './expr.js';
import { actDisp, simBegin, simStep } from './actuators.js';
import { autoLevels, cellSegments, needsRefine, stitch, labelSpot } from './contour.js';
import { parseRange, rangeValues, splitArgs } from './tvars.js';
import { bandas, bandasLinea, diagrama, tiras, cortesLinea, muestrasLinea, tramos, escalaMapa, sinResiduo, PALETAS, rejilla, zona, nivel, borde, ubica } from './campos.js';
import { mallaDe, campoDe } from './femmapa.js';
import { nombreDe, casoDe } from './femlista.js';
import { autoUnit, sameDim } from './units.js';
import { methodsOf } from './complete.js';

export const GRAPH_COLORS = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2'];
export const GRAPH_COLORS_BP = ['#9fe0ff', '#ff9a8a', '#a7f3a0', '#e0b3ff', '#ffd166', '#7ee8e8']; // sobre el papel azul del modo Plano: las del mismo orden, claras (solo para las series sin color propio)
const DEG = 180 / Math.PI;
// Los valores de una variable vector, fila o columna (los rangos son columnas); null si no es un vector.
const flatVec = (x) => (x?.vec ? x.vec : x?.mat && x.mat.length > 1 && x.mat.every((r) => r.length === 1) ? x.mat.map((r) => r[0]) : null);

export function addGraph(doc, x, y, w, h, series = []) {
  doc.graphs ||= {};
  doc.n += 1;
  const id = 'g' + doc.n;
  doc.graphs[id] = { x, y, w, h, title: '', series, n: 100 };
  return id;
}
// «y vs x» -> { y, x, ax, ay }. Cada lado es una variable o una expresion con ellas («p1.x/p1.y», «ML1.d-p2.x»).
// Al final se puede elegir los ejes con «@»: «MR1.v vs t @y2», «p3.y vs t @x2 y2» (por defecto x1 e y1).
export const AXES = ['x1', 'x2', 'y1', 'y2'];
// Intervalo por defecto del vector generico de «x» (sin limites en el eje).
export const GEN_X = [-10, 10];
// Valores de «x» de una grafica: n valores entre los limites de su eje k (escala lineal, o geometrica si el eje es logaritmico y los limites son positivos).
export function genericRange(g, k = 'x1') {
  const c = { min: null, max: null, scale: 'lin', ...(g.axes?.[k] || {}) }, num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
  let lo = num(c.min), hi = num(c.max);
  const w = GEN_X[1] - GEN_X[0];
  if (lo === null && hi === null) [lo, hi] = GEN_X; else if (lo === null) lo = hi - w; else if (hi === null) hi = lo + w;
  if (!(hi > lo)) [lo, hi] = GEN_X;
  return [lo, hi];
}
export function genericX(g, k = 'x1', n = 100) {
  const [lo, hi] = genericRange(g, k), log = g.axes?.[k]?.scale === 'log' && lo > 0;
  return Array.from({ length: n }, (_, i) => { const f = n > 1 ? i / (n - 1) : 0; return log ? lo * (hi / lo) ** f : lo + (hi - lo) * f; });
}
// Estilo de una relacion, como el LineSpec de MATLAB, entre comillas al final: «σ vs N "rx"», «y vs x "k--d"», «Y vs X "o"» (solo simbolos:
// una nube de puntos). Color: r g b c m y k w o #rrggbb (k es el color del texto, negro o blanco segun el tema); linea: - -- : -.; simbolo:
// o + * . x s (cuadrado) d (rombo) ^ v > < (triangulos) p (estrella) h (hexagono). Con simbolo y sin linea no hay linea; sin nada, linea continua.
export const LINE_COLORS = { b: '#2563eb', r: '#dc2626', g: '#16a34a', c: '#0891b2', m: '#c026d3', y: '#ca8a04', k: 'fg', w: '#ffffff' };
export const LINES = ['-', '--', ':', '-.'];
export const MARKERS = ['o', '+', '*', '.', 'x', 's', 'd', '^', 'v', '>', '<', 'p', 'h'];
export function parseLineSpec(spec) {
  let t = String(spec ?? '').trim(), color = null, line = null, marker = null;
  const hx = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/.exec(t);
  if (hx) { color = hx[0]; t = t.replace(hx[0], ''); }
  while (t) {
    const two = t.slice(0, 2);
    if (two === '--' || two === '-.') { if (line) throw new Error(`«${spec}»: dos tipos de línea`); line = two; t = t.slice(2); continue; }
    const c = t[0]; t = t.slice(1);
    if (c === ' ') continue;
    if (c === '-' || c === ':') { if (line) throw new Error(`«${spec}»: dos tipos de línea`); line = c; }
    else if (c in LINE_COLORS) { if (color) throw new Error(`«${spec}»: dos colores`); color = c; }
    else if (MARKERS.includes(c)) { if (marker) throw new Error(`«${spec}»: dos símbolos`); marker = c; }
    else throw new Error(`«${spec}»: «${c}» no es un color (r g b c m y k w o #rrggbb), una línea (- -- : -.) ni un símbolo (o + * . x s d ^ v > < p h)`);
  }
  return { color, line: line || (marker ? '' : '-'), marker: marker || '' };
}
// El LineSpec de una relacion escrita: { base (la relacion sin el estilo), spec (el texto entre comillas o null) }; los ejes «@…» quedan en base
const SPEC_RE = /\s*["“]([^"“”]*)["”]\s*(?=@|$)/;
export function splitSpec(s) {
  const src = String(s ?? ''), m = SPEC_RE.exec(src);
  return m ? { base: (src.slice(0, m.index) + ' ' + src.slice(m.index + m[0].length)).replace(/\s+$/, '').replace(/\s{2,}@/, ' @'), spec: m[1] } : { base: src.replace(/\s+$/, ''), spec: null };
}
// Escribe el estilo { color, line, marker } en la relacion (antes de los ejes «@…»); sin nada que elegir, la relacion queda sin comillas
export function withSpec(s, st) {
  const { base } = splitSpec(s), mk = st.marker || (st.line === '' ? 'o' : ''); // sin linea ni simbolo no se veria nada: circulos (una nube de puntos)
  const txt = st.width ? (st.palette || 'viridis') + ' ' + st.width + 'px' : st.palette ?? ((st.color || '') + (st.line === '-' && !mk ? '' : st.line || '') + mk);
  if (!txt) return base;
  const am = /\s@\s*[A-Za-z0-9 ,]*$/.exec(base);
  return am ? base.slice(0, am.index) + ' "' + txt + '"' + base.slice(am.index) : base + ' "' + txt + '"';
}
export function parsePalette(spec) {
  const palette = spec.trim().toLowerCase() || 'viridis';
  if (!PALETAS.includes(palette)) throw new Error('Paletas de Map: viridis, jet, hot, coolwarm, gray');
  return palette;
}
export function parseMapStyle(spec) {
  const m = /^(.*)\s+(\d+)px$/i.exec(spec.trim());
  if (!m) return { palette: parsePalette(spec) };
  if (+m[2] < 1 || +m[2] > 40) throw Error('El grosor de Map debe estar entre 1 y 40 px.');
  return { palette: parsePalette(m[1]), width: +m[2] };
}
export function parseSeries(s) {
  const { base, spec } = splitSpec(s);
  const style = spec === null ? null : /^\s*Map\s*\(/.test(base) ? parseMapStyle(spec) : parseLineSpec(spec);
  let src = base, ax = 'x1', ay = 'y1';
  const am = /\s@\s*([A-Za-z0-9 ,]*)$/.exec(src);
  if (am) {
    for (const k of am[1].toLowerCase().split(/[\s,]+/).filter(Boolean)) {
      if (k === 'x1' || k === 'x2') ax = k; else if (k === 'y1' || k === 'y2') ay = k;
      else throw new Error('«' + k + '»: los ejes son x1, x2, y1 e y2');
    }
    src = src.slice(0, am.index);
  }
  const m = /^\s*(.+?)\s+vs\.?\s+(.+?)\s*$/i.exec(src);
  if (!m) { // sin «vs»: una funcion de x e y, f(x,y) o f(x,y)=niveles, se dibuja como curvas de nivel
    const [fx, lv] = splitLevels(src);
    const capa = /^(Map|Arrows|Diagram|MeshPlot)\s*\((.*)\)$/s.exec(fx);
    if (capa) { // Map(campo) o Map(campo; deformación): bandas de color. Arrows(vector): flechas
      const args = splitArgs(capa[2]), mapa = capa[1] === 'Map';
      if (capa[1] === 'MeshPlot') {
        if (lv || args.length !== 1 || !/^[^.\s]+\.mesh$/.test(args[0])) throw Error('Usa MeshPlot(S.mesh).');
        return { field: args[0], capa: 'MeshPlot', ax, ay, style };
      }
      if (capa[1] === 'Diagram') {
        if (lv || args.length > 2 || args.some(q => !q) || !args.length) throw Error('Usa Diagram(S.N) o Diagram(S.N; 100).');
        return { field: args[0], capa: 'Diagram', amplitud: args[1], ax, ay, ...(style ? { style } : {}) };
      }
      if (!args[0] || args.length > (mapa ? 2 : 1) || args.some((q) => !q)) throw new Error(mapa ? 'Map lleva lo que se colorea y, si quieres, la deformación: Map(S.vm; 50*S.u)' : 'Arrows lleva un vector: Arrows(S.E) o Arrows([-y; x])');
      if (!mapa && lv) throw new Error('Arrows no lleva niveles');
      return { field: args[0], capa: capa[1], mueve: args[1] ?? null, levels: lv || null, ax, ay, ...(style ? { style } : {}) };
    }
    let refs = [];
    try { refs = fx ? exprRefs(fx) : []; } catch (e) { /* lo dira el calculo */ }
    if ((refs.includes('x') && refs.includes('y')) || refs.some((r) => /^[^.]+\.[^.]/.test(r) && !/^M[RL]\d+\.[vd]$/.test(r))) return { field: fx, levels: lv || null, ax, ay, ...(style ? { style } : {}) };
    throw new Error('«' + String(s).trim() + '»: escribe «variable1 vs variable2», o una función de x e y para dibujar sus curvas de nivel («f(x,y)» o «f(x,y)=niveles»)');
  }
  return { y: m[1], x: m[2], ax, ay, ...(style ? { style } : {}) };
}
// «f(x,y)=-2» o «f(x,y)=[-2,0,2]»: la funcion y lo que sigue al «=» de afuera de parentesis y corchetes (no «==», «<=», «>=», «!=», «:=»); sin «=», los niveles son null.
function splitLevels(src) {
  let d = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
    else if (d === 0 && ch === '=' && !'=<>!~:'.includes(src[i - 1] || ' ') && src[i + 1] !== '=') return [src.slice(0, i).trim(), src.slice(i + 1).trim()];
  }
  return [src.trim(), null];
}
// Nombres de actuadores: «MR1», «ML2» (sin el simbolo de giro).
const actKey = (a) => a.kind + a.n;

// Los nombres que se pueden usar en una relacion, agrupados para el selector «Insertar…» de la ventana de la grafica:
// { time: ['t'], acts: ['MR1', 'MR1.d', …], vars: [...], vecs: [...], funcs: [...], libs: [{ alias, funcs: [...] }], objs: [{ name, vals: [{ attr, full, vec }], texts: [attr], send }] }.
// Un objeto es un nombre con varios atributos «nombre_{atributo}» (las instancias de una clase de PseudoClasses): sus atributos no se listan sueltos.
const OBJ_META = new Set(['name', 'class', 'project', 'attrs', 'lazy', 'bases']); // atributos internos de una instancia: no se grafican ni son metodos
export function graphVarGroups(doc) {
  const out = { time: ['t'], acts: [], vars: [], vecs: [], funcs: [], libs: [], objs: [], insts: [], fields: [] };
  for (const a of Object.values(doc.acts || {})) out.acts.push(actKey(a), actKey(a) + '.d', actKey(a) + '.v');
  const all = Object.entries(varsOf(doc)), attrs = new Map(), sub = /^(.+?)_\{(.+)\}$/, libs = new Map();
  for (const [n, x] of all) {
    const m = sub.exec(n);
    if (m) { if (!attrs.has(m[1])) attrs.set(m[1], []); attrs.get(m[1]).push([m[2], n, x]); }
  }
  const isObj = (b) => (attrs.get(b)?.length || 0) >= 2;
  for (const [n, x] of all) {
    if (sub.test(n)) continue;
    if (n.includes('.')) { // «PC.send»: una funcion de una biblioteca (p1.x, l1.len… no son variables: los entiende la grafica)
      if (x.fn) { const al = n.slice(0, n.indexOf('.')); if (!libs.has(al)) libs.set(al, []); libs.get(al).push(n.slice(n.indexOf('.') + 1)); }
      continue;
    }
    if (isObj(n) || n === 't' || x.unset || x.cells) continue; // la instancia misma («objeto») se elige en Objetos; t ya esta; sin valor o una tabla de texto (una clase) no se grafican
    if (x.fn) out.funcs.push(n); else if (x.vec || x.mat) out.vecs.push(n); else if (!x.str) out.vars.push(n);
  }
  for (const [b, list] of attrs) {
    if (!isObj(b)) { // un nombre con un solo atributo («x_{max}») es una variable normal
      for (const [, n, x] of list) { if (x.unset || x.cells) continue; if (x.vec || x.mat) out.vecs.push(n); else if (!x.str) out.vars.push(n); }
      continue;
    }
    const o = { name: b, vals: [], texts: [], send: null };
    for (const [at, full, x] of list) {
      if (OBJ_META.has(at)) continue;
      if (x.str !== undefined && !x.vec && !x.mat) o.texts.push(at); else o.vals.push({ attr: at, full, vec: !!(x.vec || x.mat) });
    }
    out.objs.push(o);
  }
  // Instancias de las clases nativas (%class) y listas de ellas: sus atributos con numeros o vectores se grafican (o0.p, L.x) y sus metodos se llaman con punto (o0.posY(x))
  const allVars = Object.fromEntries(all);
  for (const [n, x] of all) {
    const g = x.gen;
    if (g?.mesh) out.fields.push(`MeshPlot(${n}.mesh)`);
    if (g?.campos) for (const [k, c] of Object.entries(g.campos)) if (c.mapas?.campos[c.i]) for (const f of c.junto ? [`Map(norm(${n}.${k}))`, `Arrows(${n}.${k})`] : c.n > 1 ? Array.from({ length: c.n }, (_, j) => `Map(${n}.${k}_(${j + 1}))`) : [`Map(${n}.${k})`, ...(c.lineal ? [`Diagram(${n}.${k})`] : [])]) out.fields.push(f);
    if (n.includes('.') || (g?.k !== 'ob' && g?.k !== 'obl')) continue;
    const gi = g.k === 'obl' ? g.items[0]?.gen : g, o = { name: n, cls: gi?.cls || '', list: g.k === 'obl' ? g.items.length : 0, vals: [], texts: [], methods: gi ? methodsOf(allVars, gi) : [] };
    for (const k of Object.keys(gi?.f || {})) {
      const a = allVars[n + '.' + k];
      if (!a || a.unset || a.gen || a.cells) continue;
      if (a.str !== undefined || a.strs) o.texts.push(k); else o.vals.push({ attr: k, full: n + '.' + k, vec: !!(a.vec || a.mat) });
    }
    o.vals.sort((p, q) => p.attr.localeCompare(q.attr, undefined, { numeric: true })); o.texts.sort();
    out.insts.push(o);
  }
  const cmp = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
  for (const k of ['vars', 'vecs', 'funcs']) out[k].sort(cmp);
  const pub = new Map(); // las funciones publicas de cada biblioteca insertada (las demas son internas y no se ofrecen)
  for (const tx of Object.values(doc.texts || {})) if (tx.lib?.alias && Array.isArray(tx.lib.exports)) pub.set(tx.lib.alias, new Set(tx.lib.exports));
  for (const [alias, funcs] of libs) { const ok = pub.get(alias), list = ok ? funcs.filter((f) => ok.has(f)) : funcs; if (list.length) out.libs.push({ alias, funcs: list.sort(cmp) }); }
  out.libs.sort((a, b) => cmp(a.alias, b.alias));
  out.objs.sort((a, b) => cmp(a.name, b.name)); out.insts.sort((a, b) => cmp(a.name, b.name));
  for (const o of out.objs) { o.vals.sort((a, b) => cmp(a.attr, b.attr)); o.texts.sort(cmp); o.send = out.libs.find((l) => l.funcs.includes('send'))?.alias || null; }
  return out;
}

// Calcula los datos: { series: [{ label, pts: [[x, y]...], color, ax, ay, tx }], error, tEnd }. solveFn: el solver del dibujo.
const bareRe = /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][\wα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]*(\.[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]\w*)?$/;
function* graphGen(doc, g, solveFn) {
  setAngleMode(doc); // las variables de los textos se leen con la opcion del documento
  { let h = 7; for (const ch of JSON.stringify(g.series || [])) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; rngSet(rngMix(rngReset(), h)); } // rand en una relacion: la misma curva cada vez que se calcula
  // La grafica puede tener su propia opcion (g.angles: 'rad' | 'deg'; sin ella, la del documento): con ella evalua sin/cos/tan
  // de sus relaciones y en esa unidad dibuja un angulo
  const rad = g.angles === 'rad' ? true : g.angles === 'deg' ? false : angleRad();
  const deg = rad ? 1 : DEG;
  const out = { series: [], error: null };
  let specs;
  try { specs = g.series.map(parseSeries); } catch (e) { out.error = e.message; return out; }
  if (!specs.length) { out.error = 'La gráfica no tiene relaciones'; return out; }
  const fieldSpecs = specs.filter((sp) => sp.field !== undefined); // funciones de x e y: curvas de nivel (se calculan al final)
  specs = specs.filter((sp) => sp.field === undefined);
  const t1 = Number(doc.tEnd) > 0 ? Number(doc.tEnd) : 10, n = Math.min(2000, Math.max(2, Math.round(Number(g.n) || 100)));
  const clone = JSON.parse(JSON.stringify(doc));
  delete clone.graphs;
  const acts = {};
  for (const [id, a] of Object.entries(clone.acts || {})) acts[actKey(a)] = a;
  // la grafica se lee en su lugar de la pagina (su esquina superior izquierda), como una cota con formula: ve las variables definidas
  // ANTES en el orden de lectura. Una x que se define mas abajo no cuenta: la grafica usa su x generica.
  const at = () => varsAt(clone, g.y + g.h, g.x);
  const { vars: base, later } = at();
  const has0 = (nm) => nm in base;
  // Un lado con unidades se grafica en una unidad fija: la de la variable, la de una variable de la expresion con la misma magnitud o
  // la del SI con prefijo (segun el primer valor, o el mayor de un vector). units: lado -> { name, f }; la leyenda la muestra.
  const units = new Map(), udim = new Map(); // unidad con que se muestra cada lado, y su magnitud
  const unitOf = (side, dim, v) => {
    if (units.has(side)) return units.get(side);
    let u = null;
    if (dim) for (const nm of [side, ...exprRefs(side, has0)]) { const x = base[nm]; if (x?.pu && !x.dv && sameDim(x.d, dim)) { u = { name: x.pu, f: x.pf, o: x.po || 0 }; break; } }
    if (dim && !u) u = autoUnit(v, dim);
    units.set(side, u); if (dim) udim.set(side, dim);
    return u;
  };
  // Un lado que da un vector: su nombre («x») o una expresion con vectores («f(x)», «x.^2»), que se calcula una vez con todos sus elementos.
  const vecs = new Map();
  const vecOf = (side) => {
    if (vecs.has(side)) return vecs.get(side);
    let v = null, d;
    if (bareRe.test(side) && flatVec(base[side]) && !base[side].mi) { v = flatVec(base[side]); d = base[side].d; }
    else if (bareRe.test(side) && side in base ? base[side]?.mat : exprRefs(side, has0).some((nm) => base[nm]?.vec || base[nm]?.mat || base[nm]?.cells)) {
      const r = bareRe.test(side) && side in base ? { mat: base[side].mat, dim: base[side].d } : evalExpr(side, { vars: base, allowMat: true, radians: rad }), m = r.mat;
      d = r.dim;
      if (!m) throw new Error('«' + side + '»: no da un vector');
      if (m.length === 1) v = m[0]; else if (m.every((row) => row.length === 1)) v = m.map((row) => row[0]);
      else throw new Error('«' + side + '»: da una matriz, no un vector');
    } else if ((side.includes('..') || (side.includes('(') && /^[^\d]/.test(side))) && !exprRefs(side).some((nm) => isTime(nm) || !(nm in base))) { // un rango dentro de la expresion, (1..10,10) o (0..0.5..2), o una llamada que da un vector (randi(10; 10; 1), randn(…)) sin usar tiempo ni la x generica: se calcula una vez; si no da un vector, el lado se trata como siempre
      let r = null; try { r = evalExpr(side, { vars: base, allowMat: true, radians: rad }); } catch (e) { r = null; }
      const m = r?.mat;
      if (m) {
        d = r.dim;
        if (m.length === 1) v = m[0]; else if (m.every((row) => row.length === 1)) v = m.map((row) => row[0]);
        else throw new Error('«' + side + '»: da una matriz, no un vector');
      }
    }
    if (v && d) { const u = unitOf(side, d, Math.max(...v.map(Math.abs))); v = v.map((x) => (x - (u.o || 0)) / u.f); }
    vecs.set(side, v);
    return v;
  };
  const isVec = (side) => !!vecOf(side);
  const isTime = (nm) => nm === 't' || nm in acts || (/\.[vd]$/.test(nm) && nm.slice(0, -2) in acts);
  const known = (nm) => isTime(nm) || nm in base;
  // «x» sin definir: la grafica usa su propio vector generico; definida como vector (un rango), se evalua elemento por elemento si la formula no admite vectores.
  const xGen = !('x' in base) && !('x' in acts);
  const usesGen = (sp) => xGen && [sp.x, sp.y].some((s) => exprRefs(s).includes('x'));
  const elem = new Set();
  for (const sp of specs) {
    const gen = usesGen(sp);
    for (const side of [sp.x, sp.y]) {
      for (const r of exprRefs(side, known)) if (!known(r) && !(gen && r === 'x')) { if (base[r.split('.')[0]]?.gen?.campos?.[r.split('.').slice(1).join('.')]) { out.error = `«${r}» es un mapa: escribe Map(${r}) o Arrows(${r}), sin «vs»`; return out; } out.error = later.has(r) ? `«${r}» se define después de la gráfica (más abajo, o a su derecha en la misma fila): la gráfica ve solo lo que está antes en el orden de lectura` : 'No reconozco «' + r + '»'; return out; }
      try { vecOf(side); } catch (e) {
        if (side === sp.y && bareRe.test(sp.x) && flatVec(base[sp.x])) { elem.add(sp); vecs.set(side, null); } else { out.error = e.message; return out; }
      }
    }
    if (gen && [sp.x, sp.y].some((s) => exprRefs(s).some(isTime))) { out.error = `«${sp.y} vs ${sp.x}»: la x genérica no se combina con t ni con actuadores`; return out; }
  }
  const needSim = specs.some((sp) => !(isVec(sp.x) && isVec(sp.y)) && !usesGen(sp) && !elem.has(sp));
  if (specs.some(usesGen)) out.generic = true; // los limites del eje x1 definen los valores de x: cambiarlos vuelve a calcular
  const bufs = specs.map(() => []), errs = specs.map(() => null);
  // valor de una variable o expresion con el entorno env: un angulo suelto se muestra en grados
  const dimless = (d) => !d || d.every((q) => !q); // un angulo es un numero sin unidades: σ = 32·M/(π·d³) lleva la marca de π pero es una presion
  const value = (src, env) => {
    let v, d;
    if (bareRe.test(src) && src in env) { const x = env[src]; if (x.str !== undefined || x.strs) throw new Error(`«${src}» es una cadena: una gráfica dibuja números`); if (x.im) throw new Error(`«${src}» es un número complejo: grafica abs(${src}), angle(${src}), real(${src}) o imag(${src})`); if (x.r && dimless(x.d)) return x.v * deg; v = x.v; d = x.d; }
    else { const r = evalExpr(src, { vars: env, radians: rad }); if (r.rad && dimless(r.dim)) return r.value * deg; v = r.value; d = r.dim; }
    if (!(d && Number.isFinite(v))) return v;
    const u = unitOf(src, d, v);
    return (v - (u.o || 0)) / u.f;
  };
  if (needSim) {
    let sim = null;
    if (Object.keys(clone.acts || {}).length) sim = simBegin(clone);
    const dt = t1 / (n - 1), h = Math.max(dt / 20, 1e-5), cch = sim ? sim.cache : new Map();
    let lastT = 0;
    for (let i = 0; i < n; i++) {
      const t = i * dt;
      if (sim) { const r = simStep(clone, sim, t, solveFn); if (!r.ok) { out.error = `Se detuvo en t = ${Math.round(t * 1000) / 1000}: ${r.error}`; break; } }
      const env = { t: { v: t, r: false } };
      for (const [nm, x] of Object.entries(at().vars)) if (!x.vec && !x.mat && nm !== 't') env[nm] = x; // una t de los textos no tapa el tiempo de la simulacion
      try {
        for (const [k, a] of Object.entries(acts)) {
          const d = actDisp(clone, a, t, cch);
          env[k] = { v: d, r: false }; env[k + '.d'] = { v: d, r: false };
          env[k + '.v'] = { v: (actDisp(clone, a, t + h, cch) - actDisp(clone, a, Math.max(0, t - h), cch)) / (t + h - Math.max(0, t - h)), r: false };
        }
      } catch (e) { out.error = e.message; break; }
      specs.forEach((sp, j) => {
        try { const X = value(sp.x, env), Y = value(sp.y, env); if (Number.isFinite(X) && Number.isFinite(Y)) bufs[j].push([X, Y]); } catch (e) { errs[j] ||= e.message; }
      });
      lastT = t;
      yield (i + 1) / n; // punto de cesion: computeGraphAsync devuelve aqui el control al navegador
    }
    out.tEnd = lastT;
  }
  // Valores de la x generica de una serie. Se muestrea lo que se ve: si la x que se dibuja es una funcion lineal de x («x'cm», «2x»), los
  // valores se eligen para que la x DIBUJADA recorra la ventana del eje (con «x'cm» y la ventana de 0 a 900 mm, x va de 0 a 90, no de
  // 0 a 900). Sin limites en el eje y con una x con unidades, la ventana sale de las medidas del problema con esa misma magnitud (las
  // que lee la relacion, tambien dentro de sus funciones): con una viga de L = 900 mm y una carga en d, de 0 a 900 mm. Una x sin unidades
  // y sin limites sigue en GEN_X. out.genWin: la ventana elegida (la de partida de los controles de zoom).
  const limSet = (k) => { const c = g.axes?.[k] || {}, ok = (q) => q !== null && q !== '' && q !== undefined && Number.isFinite(Number(q)); return ok(c.min) || ok(c.max); };
  function autoWin(sp, env0) {
    let dimX;
    try { dimX = evalExpr(sp.x, { vars: { ...env0, x: { v: 1, r: false } }, radians: rad }).dim; } catch (e) { return null; }
    if (!dimX) return null;
    const vals = [], seen = new Set();
    const walk = (src) => {
      for (const nm of exprRefs(src, has0)) {
        if (seen.has(nm)) continue;
        seen.add(nm);
        const v = base[nm];
        if (!v) continue;
        if (v.fn) { walk(v.fn.body); for (const lf of Object.values(v.fn.lib || {})) walk(lf.fn.body); } else if (!v.vec && !v.mat && Number.isFinite(v.v) && sameDim(v.d, dimX)) vals.push(v.v);
      }
    };
    walk(sp.y);
    if (!vals.length) return null;
    const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), f = units.get(sp.x)?.f || 1;
    return hi > lo ? [lo / f, hi / f] : null;
  }
  // Sin medidas que den la ventana (una x sin unidades, o cortes escritos como numeros: «fsn(x, 0.5, 0)»): la ventana es el tramo donde la
  // curva HACE ALGO. Se evalua en una rejilla amplia (0 y ±0,001 … ±10 000, logaritmica) y se marcan los puntos donde se aparta de una recta
  // (saltos, quiebres, curvatura); fuera de ese tramo es constante o recta. Si hace algo en todo el rango (sin(x)/x, x^2) no hay tramo: null.
  // Devuelve la ventana en valores de x (la generica), o null.
  const PROBE = (() => { const xs = [0]; for (let k = -60; k <= 80; k++) { const v = 10 ** (k / 20); xs.push(v, -v); } return xs.sort((a, b) => a - b); })();
  function activeWin(sp, env0) {
    const samp = (xs) => { const P = []; for (const xv of xs) { try { const y = value(sp.y, { ...env0, x: { v: xv, r: false } }); if (Number.isFinite(y)) P.push([xv, y]); } catch (e) { /* fuera del dominio */ } } return P; };
    const active = (P, sc) => { // tramo donde la curva se aparta de una recta entre sus vecinos
      let lo = Infinity, hi = -Infinity;
      for (let i = 1; i + 1 < P.length; i++) {
        const [x0, y0] = P[i - 1], [x1, y1] = P[i], [x2, y2] = P[i + 1];
        if (Math.abs(y1 - (y0 + ((y2 - y0) * (x1 - x0)) / (x2 - x0))) > 1e-7 * sc) { lo = Math.min(lo, x0); hi = Math.max(hi, x2); }
      }
      return hi > lo ? [lo, hi] : null;
    };
    const P = samp(PROBE);
    if (P.length < 5) return null;
    const sc = Math.max(...P.map((q) => Math.abs(q[1])));
    if (!(sc > 0)) return null;
    const w = active(P, sc);
    if (!w || w[0] <= P[1][0] || w[1] >= P[P.length - 2][0]) return null; // recta en todo el rango, o hace algo hasta el borde
    // segunda pasada, con una rejilla lineal fina dentro del tramo: la logaritmica es gruesa cerca de los bordes (1 -> 1,26)
    const N = 400, Q = samp(Array.from({ length: N + 1 }, (_, i) => w[0] + ((w[1] - w[0]) * i) / N));
    const sc2 = Math.max(...Q.map((q) => Math.abs(q[1]))); // la escala del tramo (lejos la curva puede valer mucho mas)
    let [lo, hi] = (sc2 > 0 && active(Q, sc2)) || w;
    // un tramo muy angosto (un escalon en x = 3): se abre alrededor de su centro, con el 0 (de 0 a 6); uno angosto en el 0 no es ventana
    const c = (lo + hi) / 2;
    if (hi - lo < 0.25 * Math.max(Math.abs(lo), Math.abs(hi))) { lo = Math.min(0, c - Math.abs(c)); hi = Math.max(0, c + Math.abs(c)); }
    const e = (hi - lo) * 0.01;
    if (lo < 0 && -lo <= e) lo = 0; // un borde que casi toca el 0 empieza en 0
    if (hi > 0 && hi <= e) hi = 0;
    return hi - lo > 1e-9 ? [lo, hi] : null;
  }
  // la x dibujada como funcion lineal de x: { X0, k } (X = X0 + k·x), o null si no lo es
  function affineX(sp, env0) {
    let X0, X1, X2;
    try { const at = (xv) => value(sp.x, { ...env0, x: { v: xv, r: false } }); X1 = at(1); X0 = at(0); X2 = at(2); } catch (e) { return null; }
    const k = X1 - X0;
    return Number.isFinite(k) && Math.abs(k) > 1e-300 && Math.abs(X2 - X0 - 2 * k) <= 1e-9 * Math.max(1, Math.abs(X2)) ? { X0, k } : null;
  }
  // ventana automatica de un eje x: la union de las de sus series con x generica (en lo que se dibuja), para que todas usen la misma
  const axWin = {};
  function autoAxisWin(ax, env0) {
    if (ax in axWin) return axWin[ax];
    let lo = Infinity, hi = -Infinity;
    for (const q of specs) {
      if (q.ax !== ax || !usesGen(q)) continue;
      const m = affineX(q, env0);
      if (!m) continue;
      let w = autoWin(q, env0);
      if (!w) { const a = activeWin(q, env0); if (a) w = [m.X0 + m.k * a[0], m.X0 + m.k * a[1]].sort((p, r) => p - r); }
      if (w) { lo = Math.min(lo, w[0]); hi = Math.max(hi, w[1]); }
    }
    return (axWin[ax] = hi > lo ? [lo, hi] : null);
  }
  function genSamples(sp, env0) {
    const raw = () => genericX(g, sp.ax, n);
    const m = affineX(sp, env0);
    if (!m) return raw(); // x dibujada no lineal: como antes
    const { X0, k } = m;
    const win = limSet(sp.ax) ? genericRange(g, sp.ax) : autoAxisWin(sp.ax, env0);
    if (!win) return raw();
    out.genWin ||= win;
    const [lo, hi] = win, log = g.axes?.[sp.ax]?.scale === 'log' && lo > 0;
    return Array.from({ length: n }, (_, i) => { const f = n > 1 ? i / (n - 1) : 0, Xd = log ? lo * (hi / lo) ** f : lo + (hi - lo) * f; return (Xd - X0) / k; });
  }
  specs.forEach((sp, i) => {
    let pts = bufs[i];
    if (usesGen(sp) || elem.has(sp)) { // «y vs x» con x generica o con un vector del dibujo: se evalua para cada valor de x
      const gen = usesGen(sp), env0 = {};
      for (const [nm, v] of Object.entries(base)) if (nm !== sp.x || gen) env0[nm] = v; // los vectores tambien: una funcion del dibujo (phi, con sus tablas n, d, t…) los lee; solo la x dibujada se reemplaza por cada valor
      const list = gen ? genSamples(sp, env0) : flatVec(base[sp.x]);
      // la unidad de y se elige con un valor del medio (el primero suele ser 0, y con 0 quedaria la del SI sin prefijo: 5368 N·m en vez de 5,37 kN·m)
      if (list.length > 2) { const xm = list[list.length >> 1]; try { value(sp.y, { ...env0, [gen ? 'x' : sp.x]: gen ? { v: xm, r: false } : { v: xm, r: false, d: base[sp.x].d } }); } catch (e) { /* lo dira el calculo */ } }
      pts = [];
      for (const xi of list) {
        const env = { ...env0, [gen ? 'x' : sp.x]: gen ? { v: xi, r: false } : { v: xi, r: false, d: base[sp.x].d } };
        try { const X = value(sp.x, env), Y = value(sp.y, env); if (Number.isFinite(X) && Number.isFinite(Y)) pts.push([X, Y]); } catch (e) { errs[i] ||= e.message; }
      }
    } else if (isVec(sp.x) && isVec(sp.y)) {
      const X = vecOf(sp.x), Y = vecOf(sp.y);
      if (X.length !== Y.length) { out.error = '«' + sp.y + '» y «' + sp.x + '» tienen distinto número de elementos'; return; }
      pts = X.map((x, j) => [x, Y[j]]);
    } else if (isVec(sp.x) || isVec(sp.y)) { out.error = '«' + sp.y + ' vs ' + sp.x + '»: un vector solo se grafica contra otro vector del mismo tamaño'; return; }
    const un = (s) => (units.get(s) ? s + ' (' + units.get(s).name + ')' : s), label = un(sp.y) + ' vs ' + un(sp.x);
    if (!pts.length && errs[i] && !out.error) out.error = '«' + label + '»: ' + errs[i];
    const st = sp.style, col = st?.color ? (LINE_COLORS[st.color] || st.color) : GRAPH_COLORS[i % GRAPH_COLORS.length];
    out.series.push({ label, pts, color: col, ...(st?.color ? {} : { ci: i % GRAPH_COLORS.length }), line: st ? st.line : '-', marker: st ? st.marker : '', ax: sp.ax, ay: sp.ay, tx: sp.x === 't', sx: sp.x, sy: sp.y });
  });
  // Funciones de x e y («phi(x,y)», «phi(x,y)=-2»): curvas de nivel sobre una rejilla de la ventana de los ejes x e y (como la x generica: sin definir ni x ni y).
  // Cada nivel es una serie oculta de la leyenda con sus polilineas separadas por un punto vacio; una serie de cabecera dibuja el marco del dominio y da el nombre.
  // Un campo de femsolve (S.vm) dice dónde va la ventana: donde está la pieza. Las fórmulas de la misma gráfica usan esa ventana.
  const campoRef = (r) => {
    const m = /^([^.]+)\.(.+)$/.exec(r), C = m && base[m[1]]?.gen?.campos; if (!C) return null;
    const e = /^(.*)_[xyz]$/.exec(m[2]), k = [m[2], m[2].replace(/_\([^()]*\)$/, '')].find((q) => C[q]) ?? (e && C[e[1]]?.junto ? e[1] : null);
    return k ? { k: m[1] + '.' + k, c: C[k] } : null;
  };
  const refsDe = (sp) => [...exprRefs(sp.field), ...(sp.mueve ? exprRefs(sp.mueve) : [])], campos = new Map();
  // «(S.u_{k})_y», la componente como en la ecuación, es «S.u_{k}_y»
  const eje = (t) => t?.replace(/(?<![\p{L}\p{N}_}])\(\s*([^\s()+*/^;,[\]-]+)\s*\)_([xyz])(?![\p{L}\p{N}_])/gu, (q, r, e) => (campoRef(`${r}_${e}`) ? `${r}_${e}` : q));
  // «Map(S_(2; 3).M)»: el caso que dicen los índices, por su nombre
  const caso = (t) => t?.replace(/([\p{L}_][\p{L}\p{N}_]*?)_(?:\(([^()]+)\)|([\p{L}\p{N}]+))(?=\.)/gu, (q, b, a, c) => {
    if (base[b]?.pendienteFem) return b;
    if (!base[b]?.gen?.fem) return q;
    const ix = (a ?? c).split(/[;,]/).map((s) => evalExpr(s, { vars: base }).value); casoDe(b, base[b].gen, ix); return nombreDe(b, ix);
  });
  try { for (const sp of fieldSpecs) { sp.field = eje(caso(sp.field)); sp.mueve = eje(caso(sp.mueve)); } } catch (e) { out.error = e.message; return out; }
  let malla = null, origenMalla, red;
  try {
    for (const sp of fieldSpecs) for (const r of refsDe(sp)) {
      const s = base[r.split('.')[0]]; if (s?.pendienteFem) throw new Error(`Esperando el resultado de «${r.split('.')[0]}»…`);
      if (sp.capa === 'MeshPlot') {
        if (s?.gen?.sinRed) throw Error('Se omitió la malla para que el dibujo quepa en el guardado. Los resultados numéricos se conservan.');
        if (!s?.gen?.mesh) throw Error('Falta la malla de Gmsh. Vuelve a calcular con una malla de tamaño moderado.');
        if (red && red !== s.gen.mesh) throw Error('Dibuja cada malla en una gráfica separada.');
        red = s.gen.mesh;
        continue;
      }
      const q = campoRef(r); if (!q || campos.has(q.k)) continue;
      const { c, k } = q;
      if (c.tipo === 'Harmonic' || c.tipo === 'Modes') throw new Error(`«${k}»: los mapas de ${c.tipo} todavía no se dibujan aquí. Míralos con Exportar, ONELAB.`);
      if (c.mapas?.sinMapas) throw Error('Se omitieron los mapas para que el dibujo quepa en el guardado. Los resultados numéricos se conservan.');
      if (c.mapas?.grande) throw new Error(`«${k}»: la malla es demasiado fina para guardar sus mapas con el dibujo. Usa una más gruesa.`);
      if (!c.mapas?.campos[c.i]) throw new Error(`«${k}»: falta calcular su mapa.`);
      origenMalla ??= c.mapas.malla;
      if (origenMalla !== c.mapas.malla && ['xy', 't', 'lineas'].some(key => origenMalla[key] !== c.mapas.malla[key])) {
        throw Error('Los campos usan mallas distintas. Dibuja cada malla en una gráfica separada.');
      }
      malla ??= mallaDe(c.mapas); campos.set(k, { ...c, comps: campoDe(c.mapas, c.i) });
    }
  } catch (e) { out.error = e.message; return out; }
  if (red && origenMalla && [...campos.values()].some(c => c.mapas.red !== red)) {
    out.error = 'Dibuja cada malla en una gráfica separada.'; return out;
  }
  const redDibujo = red && mallaDe({ malla: red });
  const soloRed = !malla && redDibujo;
  malla ??= redDibujo;
  const auto = {};
  if (malla) for (const [k, j] of [['x1', 0], ['y1', 1]]) { let lo = Infinity, hi = -Infinity; for (let i = j; i < malla.xy.length; i += 2) { lo = Math.min(lo, malla.xy[i]); hi = Math.max(hi, malla.xy[i]); } const e = (hi - lo) * 0.05 || 1; auto[k] = [lo, hi + e]; } // sin margen abajo ni a la izquierda: la esquina del modelo es el cruce de los ejes
  const tam = malla && Math.max(auto.x1[1] - auto.x1[0], auto.y1[1] - auto.y1[0]) / 1.05;
  const margen = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    for (const [k, v] of [['x1', x], ['y1', y]]) {
      auto[k][0] = Math.min(auto[k][0], v - tam * 0.07);
      auto[k][1] = Math.max(auto[k][1], v + tam * 0.07);
    }
  };
  if (malla?.lineas.length) for (const i of malla.lineas) margen(malla.xy[2*i], malla.xy[2*i+1]);
  const ventana = (k) => {
    if (!auto[k]) return genericRange(g, k);
    const c = axisCfg(g, k), num = (v) => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null), lo = num(c.min) ?? auto[k][0], hi = num(c.max) ?? auto[k][1];
    return hi > lo ? [lo, hi] : auto[k];
  };
  const bordes = [];
  let barrasPintadas = false, deformada1D = false;
  const nivelesDe = (txt, u) => { // los números que siguen al «=»: no ven x ni y
    const envL = { ...base }, rg = parseRange(txt), pasa = (r) => (v) => (r.dim && u ? (v - (u.o || 0)) / u.f : v), ev = (q) => { const r = evalExpr(q, { vars: envL }); return pasa(r)(r.value); };
    let l; if (rg) l = rangeValues(rg, ev); else { const r = evalExpr(txt, { vars: envL, allowMat: true }); l = (r.mat ? r.mat.flat() : [r.value]).map(pasa(r)); }
    if (!l.length || !l.every(Number.isFinite)) throw new Error('los niveles deben ser números'); return l;
  };
  // Un valor por punto: donde = (i) => [x, y, (comp) => valor del campo ahí]. Con vec, vectores.
  const evalua = function* (src, n0, donde, vec = false) {
    const env = { ...base }, vals = []; let dim = null, err = null, esRad = false;
    const usa = [...new Set(exprRefs(src).map((r) => campoRef(r)?.k).filter(Boolean))].map((k) => [k, campos.get(k)]);
    for (let i = 0; i < n0; i++) {
      if (i % 400 === 399) yield 0.5;
      const p = donde(i); let v = null;
      if (p) {
        env.x = { v: p[0], r: false }; env.y = { v: p[1], r: false };
        const hay = usa.every(([k, c]) => {
          const w = c.comps.map((q) => p[2](q.v) * c.factor); if (!w.every(Number.isFinite)) return false;
          if (w.length === 1) env[k] = { v: w[0], d: c.d, r: false }; else { env[k] = { mat: w.map((q) => [q]), d: c.d, r: false }; if (c.junto) w.forEach((q, j) => { env[k + '_' + 'xyz'[j]] = { v: q, d: c.d, r: false }; }); }
          return true;
        });
        if (hay) try {
          const r = evalExpr(src, { vars: env, radians: rad, allowMat: true }), m = r.mat && (r.mat.length === 1 ? r.mat[0] : r.mat.map((q) => q[0]));
          if (vec && !(m && m.length >= 2 && (r.mat.length === 1 || r.mat[0].length === 1))) throw new Error('se necesita un vector, como [-y; x]');
          if (!vec && r.mat) throw new Error('es un vector: usa Arrows, norm( ) o una de sus componentes');
          dim = r.dim ?? dim; esRad = !vec && r.rad && dimless(r.dim); v = vec ? m.slice(0, 2) : esRad ? r.value * deg : r.value;
          if (![v].flat().every(Number.isFinite)) v = null;
        } catch (e) { err ??= e.message; }
      }
      vals.push(v);
    }
    if (!vals.some((v) => v !== null)) throw new Error(err ?? 'no se pudo calcular en ningún punto');
    return { vals, dim };
  };
  const unidad = (src, dim, tope) => {
    if (!dim || dimless(dim)) return null;
    const c = exprRefs(src).map((r) => campoRef(r)?.k).filter(Boolean).map((k) => campos.get(k)).find((q) => q.unidad && q.unidad !== 'SI' && sameDim(q.d, dim));
    return c ? { name: c.unidad, f: c.factor, o: 0 } : unitOf(src, dim, tope);
  };
  const enVert = (m, i) => [m.xy[2 * i], m.xy[2 * i + 1], (v) => v[i]], tope = (l) => l.reduce((q, v) => (Number.isFinite(v) ? Math.max(q, Math.abs(v)) : q), 0);
  // Map, Arrows y las curvas de nivel de un campo de femsolve
  const capaGen = function* (sp, name) {
    const fem = refsDe(sp).some((r) => campoRef(r)), directo = campos.get(sp.field), [x0, x1] = ventana('x1'), [y0, y1] = ventana('y1');
    const caja = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], serie = { ax: 'x1', ay: 'y1', line: '', marker: '', hide: true };
    if (sp.ax !== 'x1' || sp.ay !== 'y1') throw new Error('va en los ejes x1 e y1');
    if (sp.capa === 'Diagram' && (!fem || !malla.lineas.length)) throw Error('Diagram necesita un campo de elementos lineales.');
    if (sp.capa === 'Arrows') {
      const K = Math.min(60, Math.max(6, Math.round(24 * n / 100))), igual = !!malla || !!g.equal, q = Math.max(x1 - x0, y1 - y0) / K;
      const nx = Math.max(2, igual ? Math.round((x1 - x0) / q) : K), ny = Math.max(2, igual ? Math.round((y1 - y0) / q) : Math.round(K * g.h / g.w));
      const xs = Array.from({ length: nx }, (_, i) => x0 + (x1 - x0) * (i + 0.5) / nx), ys = Array.from({ length: ny }, (_, i) => y0 + (y1 - y0) * (i + 0.5) / ny), L = fem ? ubica(malla, xs, ys) : null;
      const puntos = [];
      for (let i = 0; i < nx * ny; i++) {
        const l = L?.[i];
        if (!L || l) puntos.push([xs[i % nx], ys[Math.floor(i / nx)], (v) => l.w.reduce((s, w, k) => s + w * v[l.T[k]], 0)]);
      }
      if (fem && malla.lineas.length) {
        for (const p of muestrasLinea(malla, q, x0, x1, y0, y1)) puntos.push(p);
      }
      const { vals, dim } = yield* evalua(sp.field, puntos.length, i => puntos[i], true), mag = vals.map((v) => (v ? Math.hypot(...v) : NaN)), orden = mag.filter((v) => v > 0).sort((a, b) => a - b);
      // junto a una esquina o una fuente el campo crece sin límite y dejaría a las demás flechas en nada: las mayores se dibujan todas del mismo largo
      const max = orden.at(-1) ?? 0, p95 = orden[Math.floor(0.95 * (orden.length - 1))] ?? 0, ref = max > 1.5 * p95 ? p95 : max, u = unidad(sp.field, dim, ref);
      const largo = +(ref / (u?.f ?? 1)).toPrecision(3) + (u ? ' ' + u.name : '');
      out.series.push({ ...serie, hide: false, label: ref < max ? `${sp.field}, la más larga: ${largo} o más` : `${sp.field}, la más larga: ${largo}`, pts: caja, color: sp.style?.color ? (LINE_COLORS[sp.style.color] || sp.style.color) : null,
        flechas: { l: vals.flatMap((v, i) => (v && mag[i] > 0 ? [[puntos[i][0], puntos[i][1], v[0] / mag[i], v[1] / mag[i], Math.min(1, mag[i] / ref)]] : [])), dx: fem ? q : (x1 - x0) / nx, dy: fem ? q : (y1 - y0) / ny } });
      out.generic = out.field = true; if (!malla) out.genWin = [x0, x1];
      return;
    }
    let m = malla, z, u, lo, hi;
    if (directo && directo.comps.length === 1) { [{ v: z, lo, hi }] = directo.comps; u = directo.unidad ? { name: directo.unidad, f: directo.factor } : null; } // el valor y los extremos tal como los dio GetDP
    else if (fem) { const { vals, dim } = yield* evalua(sp.field, m.n, (i) => enVert(m, i)); u = unidad(sp.field, dim, tope(vals)); z = vals.map((v) => (v === null ? NaN : (v - (u?.o ?? 0)) / (u?.f ?? 1))); }
    else {
      const env = { ...base }, local = (P) => P.map(([x, y]) => { env.x = { v: x, r: false }; env.y = { v: y, r: false }; try { const r = evalExpr(sp.field, { vars: env, radians: rad }); return { value: r.value, dim: r.dim, rad: r.rad }; } catch (e) { return { err: e.message }; } });
      let ms = 0; const pide = function* (P) { const r = yield { batch: P, local, field: sp.field }; ms += r.ms; return r.vals; };
      yield* pide(Array.from({ length: 6 }, (_, k) => [x0 + (x1 - x0) * (k + 0.5) / 6, y0 + (y1 - y0) * (k + 0.5) / 6]));
      const N = Math.min(140, Math.max(12, Math.round(Math.sqrt(1500 / Math.max(0.02, ms / 6)) * n / 100))), lin = (a, b) => Array.from({ length: N }, (_, i) => a + (b - a) * i / (N - 1));
      m = rejilla(lin(x0, x1), lin(y0, y1)); yield 0.05;
      const r = yield* pide(Array.from({ length: m.n }, (_, i) => [m.xy[2 * i], m.xy[2 * i + 1]])), bien = r.filter((q) => !q.err && Number.isFinite(q.value));
      if (!bien.length) throw new Error('no se pudo calcular en ningún punto' + (r[0]?.err ? ': ' + r[0].err : ''));
      const dim = bien.find((q) => q.dim)?.dim; u = unidad(sp.field, dim, tope(bien.map((q) => q.value)));
      z = r.map((q) => (q.err || !Number.isFinite(q.value) ? NaN : q.rad && dimless(q.dim) ? q.value * deg : (q.value - (u?.o ?? 0)) / (u?.f ?? 1)));
      out.generic = out.field = true; if (!malla) out.genWin = [x0, x1];
    }
    if (lo === undefined) { lo = Infinity; hi = -Infinity; for (const v of z) if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    if (sp.capa === 'Diagram') {
      let amplitud = tam * 0.15;
      if (sp.amplitud) {
        const r = evalExpr(sp.amplitud, { vars: base });
        if (!dimless(r.dim) && !sameDim(r.dim, [1, 0, 0, 0, 0, 0, 0])) throw Error('La amplitud debe ser una longitud.');
        amplitud = r.value * (dimless(r.dim) ? 1 : 1000);
        if (!Number.isFinite(amplitud) || amplitud === 0) throw Error('La amplitud debe ser distinta de cero.');
      }
      const { pts, tags } = diagrama({ ...m, sentido: exprRefs(sp.field).some((r) => campos.get(campoRef(r)?.k)?.sentido) }, z, amplitud);
      for (const [x, y] of pts) margen(x, y);
      for (const { x, y } of tags) margen(x, y);
      const st = sp.style;
      out.series.push({ ...serie, pts, tags, hide: false, label: name + (u ? ' (' + u.name + ')' : ''),
        line: st?.line ?? '-', marker: st?.marker || '', color: st?.color ? LINE_COLORS[st.color] || st.color : GRAPH_COLORS[0] });
      return;
    }
    if (fem && sp.capa) { const pico = Math.max(Math.abs(lo), Math.abs(hi)); z = sinResiduo(z, pico); [lo, hi] = sinResiduo([lo, hi], pico); } // un cero con residuo no toma el color de un signo
    let a = lo, b = hi;
    if (!fem) { const t = Array.from(z).filter(Number.isFinite).sort((p, q) => p - q), at = (f) => t[Math.round(f * (t.length - 1))], d = 3 * (at(0.75) - at(0.25)); if (d > 0) { a = Math.max(lo, at(0.25) - d); b = Math.min(hi, at(0.75) + d); } } // los atípicos junto a una singularidad no aplastan al resto
    let L; try { L = sp.levels ? nivelesDe(sp.levels, u).sort((p, q) => p - q) : sp.capa ? bandas(a, b) : autoLevels(a, b, 8); } catch (e) { throw new Error('niveles: ' + e.message); }
    if (sp.capa && L.length < 2) throw new Error('los niveles de Map son los límites entre colores: escribe al menos dos');
    yield 0.6;
    const num = (v) => String(+v.toPrecision(4));
    if (!sp.capa) { // curvas de nivel
      const col = sp.style?.color ? (LINE_COLORS[sp.style.color] || sp.style.color) : null;
      out.series.push({ ...serie, hide: false, label: name + (u ? ` (${u.name})` : ''), pts: caja, line: '', color: col || 'fg', soloNombre: true });
      const tono = (k) => col || (L.length > 1 ? `hsl(${Math.round(240 - 240 * k / (L.length - 1))}, 70%, 45%)` : GRAPH_COLORS[0]);
      L.forEach((v, k) => { const l = nivel(m, z, v); if (!l.length) return; const s = labelSpot(l, 1 / (x1 - x0), 1 / (y1 - y0)); out.series.push({ ...serie, label: name + ' = ' + num(v), pts: l.flatMap((q, i) => (i ? [[NaN, NaN], ...q] : q)), line: sp.style?.line || '-', color: tono(k), level: v, tags: s ? [{ x: s[0], y: s[1], text: num(v) }] : [] }); });
      if (fem && malla.lineas.length) { // en una línea, un nivel es un punto
        const barras = tiras({ ...m, sentido: exprRefs(sp.field).some((r) => campos.get(campoRef(r)?.k)?.sentido) }, z).flat();
        const C = L.map((v) => cortesLinea(m, z, v, barras));
        if (!m.t.length && !C.flat().length) throw new Error('ningún nivel cae dentro de las líneas: usa Map o Diagram');
        C.forEach((l, k) => { if (!l.length) return; const d = tam * 0.045, tags = l.map(([x, y, nx, ny]) => ({ x: x + nx * d, y: y + ny * d, text: num(L[k]) })); tags.forEach((q) => margen(q.x, q.y)); out.series.push({ ...serie, label: name + ' = ' + num(L[k]), pts: l.map(([x, y]) => [x, y]), marker: sp.style?.marker || 'o', color: tono(k), level: L[k], tags }); });
      }
      if (fem) bordes.push(null);
      return;
    }
    let xy = m.xy;
    if (sp.mueve) {
      const { vals, dim } = yield* evalua(sp.mueve, m.n, (i) => enVert(m, i), true); if (dim && !dimless(dim) && !sameDim(dim, [1, 0, 0, 0, 0, 0, 0])) throw new Error(`la deformación «${sp.mueve}» debe ser una longitud`);
      const f = dim && !dimless(dim) ? 1000 : 1; xy = Float64Array.from(m.xy); vals.forEach((v, i) => { if (v) { xy[2 * i] += v[0] * f; xy[2 * i + 1] += v[1] * f; } else z = Object.assign(Array.from(z), { [i]: NaN }); });
    }
    const m2 = { ...m, xy }, palette = sp.style?.palette, escala = escalaMapa(L, palette, lo, hi), bs = [];
    L = escala.L;
    for (const [k, color] of escala.colores.entries()) {
      const estricto = palette === 'coolwarm' && L[k] === 0 && L[k - 1] === 0;
      bs.push({ color, lazos: zona(m2, z, k ? L[k] : -Infinity, estricto) });
      yield 0.6 + 0.4 * k / escala.colores.length;
    }
    const trazos = bandasLinea(m2, z, L, escala.colores);
    if (trazos.length) {
      barrasPintadas = true;
      if (sp.mueve) {
        deformada1D = true;
        for (const { a, b } of trazos) { margen(...a); margen(...b); }
      }
    }
    const cero = palette === 'coolwarm' && lo <= 0 && hi >= 0 ? nivel(m2, z, 0) : null;
    const cruces = [];
    if (cero) for (const { a, b, x, y, dx, dy, len } of tramos(m2, z)) {
      if (z[a] === z[b] || z[a] * z[b] > 0) continue;
      const t = z[a] / (z[a] - z[b]);
      cruces.push([x + dx * t, y + dy * t, -dy / len, dx / len]);
    }
    out.series.push({ ...serie, label: name, pts: caja, color: 'fg', mapa: { bandas: bs, trazos, cruces, grosor: sp.style?.width ?? 6, L, lo, hi, cero, nombre: sp.field, unidad: u?.name ?? '' } });
    if (fem) bordes.push(sp.mueve ? xy : null);
    if (sp.mueve && fem) ['x1', 'y1'].forEach((ax, j) => { let p = Infinity, q = -Infinity; for (let i = j; i < xy.length; i += 2) { p = Math.min(p, xy[i]); q = Math.max(q, xy[i]); } const e = (q - p) * 0.05; auto[ax] = [Math.min(auto[ax][0], p), Math.max(auto[ax][1], q + e)]; }); // que la deformada quepa
  };
  for (const sp of fieldSpecs) {
    if (sp.capa === 'MeshPlot') {
      const { xy, t, lineas, n } = redDibujo, pts = [], vistos = new Set();
      const punto = i => [xy[2 * i], xy[2 * i + 1]];
      const lado = (a, b) => {
        const clave = Math.min(a, b) * n + Math.max(a, b);
        if (vistos.has(clave)) return;
        vistos.add(clave);
        pts.push(punto(a), punto(b), [NaN, NaN]);
      };
      for (let i = 0; i < t.length; i += 3) {
        lado(t[i], t[i + 1]); lado(t[i + 1], t[i + 2]); lado(t[i + 2], t[i]);
      }
      for (let i = 0; i < lineas.length; i += 2) lado(lineas[i], lineas[i + 1]);
      const st = sp.style;
      out.series.push({ pts, label: '', line: st?.line || '-', marker: st?.marker || (t.length ? '' : 'o'),
        color: LINE_COLORS[st?.color] || st?.color || 'fg', ax: 'x1', ay: 'y1', hide: true, fina: true });
      continue;
    }
    const name = sp.field + (sp.levels ? '=' + sp.levels : '');
    if (refsDe(sp).some((r) => r === 'x' || r === 'y') && (('x' in base) || ('y' in base) || ('x' in acts) || ('y' in acts))) { out.error = `«${name}»: un campo necesita x e y sin definir (aquí ${('x' in base) || ('x' in acts) ? 'x' : 'y'} ya existe)`; return out; }
    const bad = refsDe(sp).find((r) => !known(r) && r !== 'x' && r !== 'y' && !campoRef(r));
    if (bad) { out.error = later.has(bad) ? `«${bad}» se define después de la gráfica (más abajo, o a su derecha en la misma fila): la gráfica ve solo lo que está antes en el orden de lectura` : 'No reconozco «' + bad + '»'; return out; }
    if (refsDe(sp).some(isTime)) { out.error = `«${name}»: un campo no se combina con t ni con actuadores`; return out; }
    const conXY = ['x', 'y'].every((q) => exprRefs(sp.field).includes(q));
    if (sp.capa || refsDe(sp).some((r) => campoRef(r))) { try { yield* capaGen(sp, sp.field); } catch (e) { out.error = `«${sp.capa ? sp.capa + '(' + sp.field + ')' : name}»: ${e.message}`; return out; } continue; }
    if (!conXY) { out.error = `«${name}»: escribe «variable1 vs variable2», o una función de x e y`; return out; }
    const [x0, x1] = ventana(sp.ax), [y0, y1] = ventana(sp.ay);
    const env = {};
    for (const [nm, v] of Object.entries(base)) env[nm] = v;
    // Los puntos se piden por lotes: «yield { batch, local }» y quien recorre el generador devuelve { vals, ms } (los resultados crudos de evalExpr y el tiempo de calculo).
    // computeGraph los calcula aqui mismo (local); computeGraphAsync los reparte entre Web Workers (en paralelo, sin congelar la pagina) o, sin ellos, los calcula por tramos.
    // ms es tiempo de calculo efectivo (sin las pausas para dibujar): con el, la resolucion se adapta a lo que cuesta de verdad la funcion.
    let busy = 0, err = null;
    const raw1 = (x, y) => { env.x = { v: x, r: false }; env.y = { v: y, r: false }; try { const r = evalExpr(sp.field, { vars: env, radians: rad }); return { value: r.value, dim: r.dim, rad: r.rad }; } catch (e) { return { err: e.message }; } };
    const conv = (r) => { // como value(): un angulo suelto en la unidad de la grafica y una magnitud en su unidad
      if (!r || r.err) { if (r?.err) err ||= r.err; return NaN; }
      let v = r.value;
      if (!Number.isFinite(v)) return NaN;
      if (r.rad && dimless(r.dim)) return v * deg;
      if (!r.dim) return v;
      const u = unitOf(sp.field, r.dim, v);
      return (v - (u.o || 0)) / u.f;
    };
    // En el borde del dominio, un punto donde la funcion no da un numero (ln(0), 1/x en x = 0) se toma una millonesima del ancho hacia adentro: asi la franja de celdas pegada a
    // ese borde no se pierde y el refinamiento ubica la curva cerca de el.
    const ex = (x1 - x0) * 1e-6, ey = (y1 - y0) * 1e-6;
    const edge = ([x, y]) => x === x0 || x === x1 || y === y0 || y === y1;
    const inward = ([x, y]) => [x === x0 ? x0 + ex : x === x1 ? x1 - ex : x, y === y0 ? y0 + ey : y === y1 ? y1 - ey : y];
    const local = (P) => P.map(([x, y]) => raw1(x, y));
    const evalPts = function* (P) {
      if (!P.length) return [];
      const r1 = yield { batch: P, local, field: sp.field };
      busy += r1.ms;
      const zs = r1.vals.map(conv), redo = [];
      P.forEach((p, k) => { if (Number.isNaN(zs[k]) && edge(p)) redo.push(k); });
      if (redo.length) { const r2 = yield { batch: redo.map((k) => inward(P[k])), local, field: sp.field }; busy += r2.ms; redo.forEach((k, q) => { zs[k] = conv(r2.vals[q]); }); }
      return zs;
    };
    // La rejilla gruesa se adapta a lo que cuesta la funcion: ~1.5 s de calculo con 100 muestras y crece con ellas (300 da el triple de puntos por lado); el refinamiento va encima.
    const probe = Array.from({ length: 6 }, (_, k) => [x0 + ((x1 - x0) * (k + 0.5)) / 6, y0 + ((y1 - y0) * (k + 0.5)) / 6]);
    yield* evalPts(probe);
    const per = Math.max(0.02, busy / probe.length);
    const N = Math.min(120, Math.max(10, Math.round(Math.sqrt(1500 / per) * (n / 100))));
    const lin = (a, b) => Array.from({ length: N }, (_, i) => (i === N - 1 ? b : a + ((b - a) * i) / (N - 1))), xs = lin(x0, x1), ys = lin(y0, y1);
    const t0b = busy, grid = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid.push([xs[i], ys[j]]);
    yield 0.05;
    const flat = yield* evalPts(grid);
    const Z = Array.from({ length: N }, (_, j) => flat.slice(j * N, (j + 1) * N));
    yield 0.4;
    const perPt = Math.max(0.005, (busy - t0b) / (N * N)); // ms por punto, medido (con workers en paralelo, el efectivo)
    let zlo = Infinity, zhi = -Infinity;
    for (const z of flat) if (Number.isFinite(z)) { zlo = Math.min(zlo, z); zhi = Math.max(zhi, z); }
    if (!(zhi >= zlo)) { out.error = `«${name}»: no se pudo calcular en ningún punto` + (err ? ': ' + err : ''); return out; }
    let levels;
    if (sp.levels) {
      try {
        const envL = { ...base }; // los niveles no ven x ni y: son numeros fijos
        const rg = parseRange(sp.levels), ev = (q) => evalExpr(q, { vars: envL }).value; // «-4..0.5..0» o «-4..0;9» como en las definiciones
        if (rg) levels = rangeValues(rg, ev);
        else { const r = evalExpr(sp.levels, { vars: envL, allowMat: true }); levels = r.mat ? r.mat.flat() : [r.value]; }
        if (!levels.length || !levels.every(Number.isFinite)) throw new Error('los niveles deben ser números');
      } catch (e) { out.error = `«${name}»: niveles: ${e.message}`; return out; }
    } else { // niveles automaticos: el rango de los valores sin los atipicos (mas alla de 3 veces el rango entre cuartiles; cerca de una singularidad la funcion se desborda y aplastaria al resto)
      const all = flat.filter(Number.isFinite).sort((p, q) => p - q), at = (f) => all[Math.min(all.length - 1, Math.max(0, Math.round(f * (all.length - 1))))];
      const q1 = at(0.25), q3 = at(0.75), iqr = q3 - q1;
      levels = iqr > 0 ? autoLevels(Math.max(zlo, q1 - 3 * iqr), Math.min(zhi, q3 + 3 * iqr), 8) : autoLevels(zlo, zhi, 8);
    }
    // Refinamiento adaptativo (como Wolfram: rejilla gruesa y subdivision donde hace falta): cada pasada parte por la mitad, por lado, solo las celdas que aun cruzan algun nivel
    // o estan en el borde de donde existe la funcion (ln(0)…). Los puntos crecen como la longitud de las curvas, no como el area. Se afina mientras quepa en el tiempo de calculo
    // (~3 s con 100 muestras, en proporcion a ellas); una pasada se empieza solo si se estima que termina a tiempo, asi todas las celdas que quedan tienen el mismo tamano.
    const Lmax = 8, S0 = 1 << Lmax, TOP = (N - 1) * S0, BIG = TOP + 1, zmap = new Map();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) zmap.set(j * S0 * BIG + i * S0, Z[j][i]);
    const xAt = (gi) => (gi === TOP ? x1 : x0 + ((x1 - x0) * gi) / TOP), yAt = (gj) => (gj === TOP ? y1 : y0 + ((y1 - y0) * gj) / TOP); // el ultimo indice es exactamente el borde
    const zAt = (gi, gj) => zmap.get(gj * BIG + gi);
    let cells = [], step = S0;
    for (let j = 0; j + 1 < N; j++) for (let i = 0; i + 1 < N; i++) if (needsRefine([Z[j][i], Z[j][i + 1], Z[j + 1][i], Z[j + 1][i + 1]], levels)) cells.push([i * S0, j * S0]);
    const budget = busy + 3000 * (n / 100);
    for (let Lv = 1; Lv <= Lmax && cells.length; Lv++) {
      const half = step >> 1, need = new Map();
      for (const [i, j] of cells) for (const [a, b] of [[i + half, j], [i, j + half], [i + half, j + half], [i + step, j + half], [i + half, j + step]]) { const key = b * BIG + a; if (!zmap.has(key) && !need.has(key)) need.set(key, [a, b]); }
      if (busy + need.size * perPt > budget) break;
      const keys = [...need.keys()], vals = yield* evalPts(keys.map((key) => { const [a, b] = need.get(key); return [xAt(a), yAt(b)]; }));
      keys.forEach((key, q) => zmap.set(key, vals[q]));
      const next = [];
      for (const [i, j] of cells) for (const [ci, cj] of [[i, j], [i + half, j], [i, j + half], [i + half, j + half]]) if (needsRefine([zAt(ci, cj), zAt(ci + half, cj), zAt(ci, cj + half), zAt(ci + half, cj + half)], levels)) next.push([ci, cj]);
      cells = next; step = half;
      yield 0.4 + (0.6 * Lv) / Lmax;
    }
    const st = sp.style, fixed = st?.color ? (LINE_COLORS[st.color] || st.color) : null, L = levels.length;
    const fmt = (v) => String(+v.toPrecision(4));
    out.series.push({ label: name, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], color: fixed || 'fg', line: '-', marker: '', ax: sp.ax, ay: sp.ay, field: true });
    levels.forEach((lv, k) => {
      const lines = stitch(cellSegments(cells, step, zAt, xAt, yAt, lv));
      if (!lines.length) return;
      const pts = [];
      lines.forEach((ln, q) => { if (q) pts.push([NaN, NaN]); pts.push(...ln); });
      const spot = labelSpot(lines, 1 / (x1 - x0), 1 / (y1 - y0)); // la escala: un lado de la ventana vale 1 en los dos ejes
      out.series.push({ label: name + ' = ' + fmt(lv), pts, color: fixed || (L > 1 ? `hsl(${Math.round(240 - (240 * k) / (L - 1))}, 70%, 45%)` : GRAPH_COLORS[0]), line: st && st.line ? st.line : '-', marker: '', ax: sp.ax, ay: sp.ay, hide: true, level: lv, tags: spot ? [{ x: spot[0], y: spot[1], text: fmt(lv) }] : [] });
    });
    out.generic = true; out.field = true; out.genWin = [x0, x1];
  }
  if (fieldSpecs.length && (malla || fieldSpecs.some((sp) => sp.capa))) {
    const linea = (xy, line) => out.series.push({ label: '', pts: borde(malla, xy).flatMap((q, i) => (i ? [[NaN, NaN], ...q] : q)), line, marker: '', color: 'fg', ax: 'x1', ay: 'y1', hide: true, fina: true });
    if (malla) {
      if (!soloRed && malla.t.length) {
        const mov = bordes.filter(Boolean);
        linea(malla.xy, mov.length ? '--' : '-');
        mov.forEach(xy => linea(xy, '-'));
      }
      out.fem = true; out.auto = auto;
    }
    if (!soloRed && malla?.lineas.length && (!barrasPintadas || deformada1D)) {
      const pts = [];
      for (const { x, y, dx, dy } of tramos(malla)) pts.push([x, y], [x + dx, y + dy], [NaN, NaN]);
      out.series.push({ pts, line: deformada1D ? '--' : '-', marker: '', color: 'fg', ax: 'x1', ay: 'y1', hide: true, fina: true });
    }
    out.win = { x1: ventana('x1'), y1: ventana('y1') };
    const orden = s => s.mapa ? (s.mapa.trazos.length ? 1 : 0) : s.flechas ? 3 : 2;
    out.series.sort((a, b) => orden(a) - orden(b)); // el color, debajo de todo
  }
  out.equal = !!malla || !!g.equal;
  // Una unidad por eje: las series de un mismo eje con la misma magnitud se muestran en la unidad de la primera (S_s en MPa y σ:38.2'ksi
  // en el mismo eje y se dibujaban cada una en su unidad, una escala para dos unidades).
  for (const [axK, sideK, col] of [['ax', 'sx', 0], ['ay', 'sy', 1]]) {
    const first = new Map();
    for (const se of out.series) {
      const side = se[sideK], u = units.get(side), d = udim.get(side);
      if (!u || !d) continue;
      const f0 = first.get(se[axK]);
      if (!f0) { first.set(se[axK], { u, d }); continue; }
      if (!sameDim(f0.d, d) || f0.u.f === u.f) continue;
      const r = u.f / f0.u.f;
      se.pts = se.pts.map((q) => { const w = q.slice(); w[col] *= r; return w; });
      se[sideK === 'sx' ? 'ux' : 'uy'] = f0.u;
    }
  }
  for (const se of out.series) {
    const un = (side, u) => (u ? side + ' (' + u.name + ')' : units.get(side) ? side + ' (' + units.get(side).name + ')' : side);
    if (se.ux || se.uy) se.label = un(se.sy, se.uy) + ' vs ' + un(se.sx, se.ux);
    delete se.sx; delete se.sy; delete se.ux; delete se.uy;
  }
  return out;
}

const withCause = (doc, r) => { if (r?.error) r.error = rootCause(doc, r.error); return r; }; // el error de una gráfica que depende de una variable que falló nombra esa variable y su motivo
export function computeGraph(doc, g, solveFn) {
  const it = graphGen(doc, g, solveFn);
  let arg;
  for (;;) {
    const s = it.next(arg);
    arg = undefined;
    if (s.done) return withCause(doc, s.value);
    if (s.value?.batch) { const t0 = performance.now(), vals = s.value.local(s.value.batch); arg = { vals, ms: performance.now() - t0 }; } // un lote de puntos de un campo: aqui mismo
  }
}
// Un dibujo que lee datos guardados (rfile, importData) no se calcula en los workers: el almacen de datos lo pone main.js en la pagina y alla no existe.
const usesData = (doc) => Object.values(doc.texts || {}).some((t) => /(?:^|[^\w.])(?:rfile|importData)\s*\(/.test(t.text || ''));
// Mismo calculo, pero cede el hilo cada ~25 ms para que la pagina no quede congelada (en un iPad el solver puede tardar segundos).
// stale(): true si el resultado ya no sirve (devuelve null); busy(): true mientras algo mas usa el solver (p. ej. un arrastre), se espera;
// onStep(fraccion): progreso. La copia del dibujo se toma de forma sincrona al llamar, asi que editar despues no la afecta.
// pool (opcional, ver graphpool.js): Web Workers para los lotes de puntos de un campo f(x,y), en paralelo; si falla o no hay, se calculan aqui por tramos.
export function computeGraphAsync(doc, g, solveFn, { stale = () => false, busy = () => false, onStep = () => {}, pool = null } = {}) {
  return new Promise((resolve) => {
    const it = graphGen(doc, g, solveFn);
    let usePool = !!pool && !usesData(doc), snap = null, arg;
    const sessions = new Map();
    if (usePool) { try { snap = JSON.stringify(doc.windows3d ? { ...doc, cuerpos3d: medidos3d(doc, textVars(doc).cuerpos) } : doc); } catch (e) { usePool = false; } }
    const batch = async (req) => {
      if (usePool) {
        try {
          if (!sessions.has(req.field)) sessions.set(req.field, pool.session(snap, g, req.field));
          const ses = sessions.get(req.field);
          await ses.ready;
          const t0 = performance.now(), vals = await ses.run(req.batch);
          return { vals, ms: performance.now() - t0 }; // el tiempo real con los workers en paralelo: el costo efectivo por punto
        } catch (e) { usePool = false; } // sin workers (o fallaron): aqui mismo
      }
      const vals = [];
      let ms = 0, k = 0;
      while (k < req.batch.length) { // por tramos de ~25 ms, cediendo el hilo entre uno y otro; ms solo cuenta el calculo
        if (stale()) return null;
        const t0 = performance.now();
        while (k < req.batch.length && performance.now() - t0 < 25) { vals.push(req.local([req.batch[k]])[0]); k++; }
        ms += performance.now() - t0;
        await new Promise((r) => setTimeout(r, 0));
      }
      return { vals, ms };
    };
    const run = () => {
      try {
        const t0 = performance.now();
        for (;;) {
          if (stale()) return resolve(null);
          if (busy()) return void setTimeout(run, 100);
          const s = it.next(arg);
          arg = undefined;
          if (s.done) return resolve(withCause(doc, s.value));
          if (s.value?.batch) return void batch(s.value).then((r) => { if (!r) return resolve(null); arg = r; run(); }, (e) => resolve({ series: [], error: e.message }));
          onStep(s.value);
          if (performance.now() - t0 > 25) return void setTimeout(run, 0);
        }
      } catch (e) { resolve({ series: [], error: e.message }); }
    };
    run();
  });
}

// Configuracion de un eje (x1, x2, y1, y2): nombre libre, escala lineal o logaritmica, limites (vacios = automaticos) y divisiones.
export const axisCfg = (g, k) => ({ name: '', scale: 'lin', min: null, max: null, major: null, minor: 0, ...(g.axes?.[k] || {}) });
// Rango de los datos de las series que usan el eje k (en escala log solo cuentan los valores positivos).
// xwin ({ x1: { lo, hi }, x2: … }): para un eje y, solo cuentan los puntos que caen dentro de la ventana de su eje x (lo que se ve).
export function axisRange(series, k, log, xwin = null) {
  const isX = k[0] === 'x';
  let lo = Infinity, hi = -Infinity;
  for (const s of series) {
    if ((isX ? s.ax : s.ay) !== k) continue;
    const w = !isX && xwin?.[s.ax], e = w ? (w.hi - w.lo) * 1e-9 : 0;
    for (const p of s.pts) { const v = isX ? p[0] : p[1]; if (!Number.isFinite(v) || (log && !(v > 0)) || (w && !(p[0] >= w.lo - e && p[0] <= w.hi + e))) continue; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  }
  return Number.isFinite(lo) ? { lo, hi } : null;
}
// Marcas de un eje: { lo, hi, ticks (mayores), minors (menores), log, f(v) -> fraccion 0..1 del eje (NaN si no se puede ubicar) }.
export function axisLayout(cfg, lo, hi) {
  const log = cfg.scale === 'log', num = (v) => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
  const mn = num(cfg.min), mx = num(cfg.max), major = Math.round(num(cfg.major) || 0), minor = Math.round(num(cfg.minor) || 0);
  if (log) {
    let a = mn > 0 ? mn : lo > 0 ? 10 ** Math.floor(Math.log10(lo) + 1e-9) : 1;
    let b = mx > 0 ? mx : hi > 0 ? 10 ** Math.ceil(Math.log10(hi) - 1e-9) : 10;
    if (!(b > a)) b = a * 10;
    const ticks = [], minors = [], la = Math.log10(a), lb = Math.log10(b);
    for (let e = Math.ceil(la - 1e-9); 10 ** e <= b * (1 + 1e-9); e++) ticks.push(10 ** e);
    if (minor > 0) for (let e = Math.floor(la); 10 ** e <= b; e++) for (let k = 2; k < 10; k++) { const v = k * 10 ** e; if (v > a && v < b) minors.push(v); }
    return { lo: a, hi: b, ticks, minors, log, f: (v) => (v > 0 ? (Math.log10(v) - la) / (lb - la) : NaN) };
  }
  let a, b, ticks;
  if (mn === null && mx === null) {
    const nt = niceTicks(lo, hi, major || 5);
    a = nt.lo; b = nt.hi; ticks = nt.ticks;
  } else {
    a = mn !== null ? mn : lo; b = mx !== null ? mx : hi;
    if (!(b > a)) b = a + 1;
    if (major > 0) ticks = Array.from({ length: major + 1 }, (_, i) => a + ((b - a) * i) / major);
    else { const e = (b - a) * 1e-9; ticks = niceTicks(a, b, 5).ticks.filter((v) => v >= a - e && v <= b + e); }
  }
  const minors = [];
  if (minor >= 2) for (let i = 1; i < ticks.length; i++) for (let j = 1; j < minor; j++) minors.push(ticks[i - 1] + ((ticks[i] - ticks[i - 1]) * j) / minor);
  return { lo: a, hi: b, ticks, minors, log, f: (v) => (v - a) / (b - a) };
}

// Limites de los ejes con margen y marcas «agradables».
export function niceTicks(lo, hi, count = 5) {
  if (!(hi > lo)) { const c = Number.isFinite(lo) ? lo : 0; lo = c - 1; hi = c + 1; }
  const raw = (hi - lo) / count, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  const a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step, ticks = [];
  for (let v = a; v <= b + step * 1e-6; v += step) ticks.push(Math.abs(v) < step * 1e-9 ? 0 : Math.round(v / step * 1e6) / 1e6 * step);
  return { lo: a, hi: b, ticks, step };
}
export function dataBounds(series) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of series) for (const [x, y] of s.pts) { if (!Number.isFinite(x) || !Number.isFinite(y)) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return Number.isFinite(x0) ? { x0, x1, y0, y1 } : null;
}
