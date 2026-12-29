// El puente entre el dibujo y fem.js: lee un modelo general (varias regiones, varias incógnitas, pasos) y arma los archivos para ONELAB.
// Las barras y la placa de un solo relleno, con su ecuación sola, siguen en onelab.js y placa.js: esClasico lo decide por lo que está escrito.
import * as X from './expr.js';
import * as U from './units.js';
import { splitArgs, wholeBracket } from './tvars.js';
import { num, falla, ascii, verMapas } from './modelo.js';
import { leeFem, proDe } from './fem.js';
import { parteDe, forma } from './region.js';
import { vecArrow } from './vectors.js';

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), dM = U.parseUnit('m').d;
export const PASOS = ['Steady', 'Harmonic', 'Transient', 'Modes', 'Iterate'], OBJ_GEN = ['RegionFun', 'InfiniteShell', 'Steady', 'Harmonic', 'Transient', 'Modes', 'Iterate'];
const nombres = (s) => String(s).match(/[\p{L}_][\p{L}\p{N}_]*(?:\{[^{}]*\})?/gu) ?? [];

// Los nombres a los que llega el modelo desde sus argumentos, pasando por fórmulas y objetos; y los textos que leyó
function alcance(args, cur) {
  const vis = new Set(), src = []; const baja = (s) => { src.push(String(s)); for (const m of nombres(s)) for (const n of [X.normName(m), X.normName(m).replace(/_\{?[xyz\d]\}?$/, '')]) { if (vis.has(n) || !own(cur, n)) continue; vis.add(n); if (cur[n].formula) baja(cur[n].fn.body); else if (cur[n].gen?.nat) (cur[n].gen.arg ?? []).forEach(baja); } };
  args.slice(0, 3).forEach((a) => a && baja(a)); return { vis, src };
}
export function esClasico(args, cur) {
  const a0 = args[0] ?? ''; if (wholeBracket(a0) || new RegExp(`^(?:${PASOS.join('|')})\\s*\\(`).test(a0)) return false;
  const { vis, src } = alcance(args, cur), obj = [...vis].map((n) => cur[n].gen).filter((g) => g?.nat);
  if (obj.some((g) => OBJ_GEN.includes(g.cls))) return false;
  const inc = obj.filter((g) => g.cls === 'UnknownFun'); if (inc.length > 1 || (inc.length && !inc[0].plano)) return false;
  return !src.some((s) => /(?:^|[^\p{L}\p{N}_])(?:grad|curl|deriv|norm|reaction|const)(?![\p{L}\p{N}_])|∇|×|\\times/u.test(s));
}

// una carga dibujada como flecha: la variable guarda su magnitud, y el modelo la usa como vector
function conFlechas(doc, cur) {
  const c2 = { ...cur }; for (const k of Object.values(doc.cons || {})) if (k.vec && k.name && own(cur, k.name) && typeof cur[k.name].v === 'number') { const f = vecArrow(doc, doc.lines[k.vec]), z = (x) => (Math.abs(x) < 1e-12 ? 0 : x); if (f) c2[k.name] = { ...cur[k.name], dir: [z(f.dir.x), z(f.dir.y)], vec: undefined, flecha: k.vec }; }
  return c2;
}
const region = (doc) => (n) => { const p = parteDe(doc, n); return p && { ...p, id: [0] }; };
export const leeGeneral = (doc, args, cur) => leeFem({ cur: conFlechas(doc, cur), args: args.slice(0, 3), region: region(doc), traslado: () => [0, 0, 0] });
// Al definir el modelo: lo lee y lo escribe sin la forma, para que el error salga ahí y no al exportar
export function revisaGeneral(doc, args, cur) {
  const M = leeGeneral(doc, args, cur); for (const r of M.regs.values()) { r.xyz = [0, 0, 0]; r.pts = []; if (r.aro) r.centro = [0, 0, 0]; } proDe(M, {}); return M;
}
export const revisaIncognita = (doc, n, gen, cur) => leeFem({ cur: { ...cur, [n]: { gen } }, args: [], region: region(doc), solo: n });

const valorDe = (e, par) => (e.z ? 0 : e.k === 'n' ? e.v : e.k === 's' ? par.get(e.s) ?? NaN : e.k === '*' ? e.a.reduce((p, x) => p * valorDe(x, par), 1) : e.k === '+' ? e.a.reduce((p, x) => p + valorDe(x, par), 0) : e.k === '^' ? valorDe(e.a, par) ** e.n : NaN);

export function exportFem({ doc, args, cur, esc, escTxt, nombre, avisos, lit0, K, datos, revisaCotas }) {
  const M = leeGeneral(doc, args, cur), aM = 1 / U.unitsPerM() / esc, regs = [...M.regs.values()], usa = (l, n) => l.some((x) => x === n);
  // --- la forma. Un punto con una carga o una condición tiene que ser un nodo; uno donde solo se mide, no
  const nodos = new Set([...M.cond.map((c) => c.r), ...M.sis.flatMap((x) => x.piezas.filter((p) => p.glob).map((p) => p.r)), ...M.campos.flatMap((u) => u.comps.flatMap((c) => [...(c?.glob ?? [])])), ...M.sis.flatMap((x) => x.piezas.map((p) => p.r))]);
  const barras = new Set(M.campos.filter((u) => u.vec && u.tipo === 'node').flatMap((u) => u.regs.map((r) => M.regs.get(r)).filter((r) => r.dim === 1).flatMap((r) => r.els)));
  const pares = [...new Map(M.cond.filter((c) => c.tipo === 'link').map((c) => [`${c.r}\n${c.r2}`, [c.r, c.r2]])).values()];
  const F = forma(doc, { regs: regs.map((r) => ({ n: r.n, dim: r.dim, els: r.els, aro: !!r.aro, clava: nodos.has(r.n) })), rectas: barras, pares, aM, nombre, K });
  avisos.push(...F.avisos);
  const par = new Map([...M.par.values()].map((p) => [p.id, p.v]));
  for (const r of regs) {
    Object.assign(r, F.datos.get(r.n));
    if (r.aro) { const pide = r.aro.map((e) => valorDe(e, par)); pide.forEach((v, i) => { if (Math.abs(v / r.radios[i] - 1) > 1e-4) falla(`«${r.n}» dice que el radio ${i ? 'exterior' : 'interior'} mide ${num(v)} m, y con la escala ${escTxt} en el dibujo mide ${num(r.radios[i])} m.`); }); r.aro = r.radios.map((v) => ({ k: 'n', v, d: dM })); }
  }
  for (const c of M.cond) if (c.tipo === 'link') c.t = F.traslado(c.r, c.r2);

  // --- lo que se dibujó frente a lo que se exporta
  revisaCotas(doc, escTxt, (k) => (k.t === 'DIST' && k.refs.length === 2 && k.refs.every((r) => doc.pts[r] && F.toca(doc.pts[r])) ? Math.hypot(...['x', 'y'].map((c) => doc.pts[k.refs[0]][c] - doc.pts[k.refs[1]][c])) * aM : k.t === 'RAD' && F.porEl.has(k.refs[0]) ? (doc.circles[k.refs[0]] ? 2 * doc.circles[k.refs[0]].r : doc.arcs[k.refs[0]].r) * aM : null));
  const { vis } = alcance(args, cur);
  for (const [lid, l] of Object.entries(doc.lines)) {
    if (!l.vec) continue; const n = doc.cons[l.vec.d]?.name, ex = [doc.pts[l.a], doc.pts[l.b]];
    if (!n || !vis.has(n)) { if (n && ex.some(F.toca)) avisos.push(`La carga ${n} está dibujada en el modelo, pero la ecuación no la usa.`); continue; }
    const id = M.par.get(n)?.id; if (!id) continue;
    for (const x of M.sis) for (const t of x.ter) { const r = t.p.glob && M.regs.get(t.p.r); if (r && r.dim === 0 && JSON.stringify(t.c, (k, v) => (k === 'u' ? undefined : v)).includes(`"s":"${id}"`) && !ex.some((p) => Math.hypot(p.x * aM - r.xyz[0], p.y * aM - r.xyz[1]) <= 1e-4 * F.tam * aM)) falla(`La ecuación aplica ${n} en ${r.n}, pero la flecha no toca ese punto.`); }
  }
  for (const u of M.campos) if (u.tipo === 'node' && u.sis.tipo !== 'Modes') for (const c of u.comps) {
    if (!c || M.cond.some((x) => x.u === u && x.c === c && x.tipo === 'fijo')) continue;
    const de = (l) => (l.u.de ?? l.u) === u && l.op === 'v' && (!u.vec || l.i === c.i); if (!u.sis.ter.some((t) => t.l && de(t.w) && de(t.l))) avisos.push(`«${u.n}${u.vec ? '_' + 'xyz'[c.i] : ''}» no tiene un valor fijo en ninguna parte: puede haber muchas soluciones, y GetDP dará una cualquiera o un error.`);
  }
  const inc = M.campos.map((u) => u.n), sueltas = Object.keys(cur).filter((n) => cur[n]?.formula && !vis.has(n) && /==/.test(cur[n].fn.body) && inc.some((u) => new RegExp(`(?:^|[^\\p{L}\\p{N}_])${u}(?:_[xyz])?\\s*\\([^()]*\\)\\s*==`, 'u').test(cur[n].fn.body)));
  if (sueltas.length) avisos.push(`El modelo no usa ${sueltas.map((n) => '«' + n + '»').join(', ')}: si es una condición, agrégala a la lista de FEModel.`);
  if (!M.res.length) avisos.push('El modelo no pide resultados: escribe qué quieres ver en el tercer dato de FEModel.');

  // --- los datos: los números y las componentes de los vectores van al panel de ONELAB; una matriz va con sus números
  const pone = new Map(), fijos = [];
  for (const [k, p] of M.par) { const s = p.src, m = s.mat ?? s.vec?.map((x) => [x]); if (m && m.length > 1 && m[0].length > 1) fijos.push(p); else pone.set(k, { id: p.id, n: p.n, de: k.split('·')[0], v: { ...s, v: p.v, d: p.d, pf: s.pf, pu: s.pu, po: s.po } }); }
  const vistas = (vs) => verMapas(vs.map((v) => (v.deforma ? { op: ['VectorType = 5', 'IntervalsType = 3', 'NbIso = 12'], deforma: num(0.05 * F.tam * aM) } : { op: v.vec ? ['VectorType = 4', 'GlyphLocation = 1'] : ['IntervalsType = 3', 'NbIso = 12'], })).map((v) => ({ ...v, op: [...v.op, ...(M.enTiempo || M.sis.some((x) => x.tipo !== 'Steady') ? ['ShowTime = 1'] : [])] })), lit0.operation, K('quita los mapas de la corrida anterior y ajusta los nuevos'), ['Mesh.SurfaceEdges = 0;']);
  const lit = Object.fromEntries(Object.entries(lit0).map(([k, s]) => [k, [`// ---- ${K('escrito en A-CAD, tal cual')}`, ...s.split('\n')]]));
  const r = proDe(M, { nombre, K, lit, vistas, datos: () => ['@DATOS@'] });
  const sirve = (id) => new RegExp(`(?<![A-Za-z0-9_])${id}(?![A-Za-z0-9_])`).test(r.pro); for (const [k, p] of pone) if (!sirve(p.id)) pone.delete(k);
  const D = datos({ par: pone, cargas: new Map() });
  const cab = ['DefineConstant[', ...D.en, '  R_ = {"Resolver", Name "GetDP/1ResolutionChoices", Visible 0},', `  P_ = {"${r.ver[0] ?? ''}", Name "GetDP/2PostOperationChoices", Visible 0},`, `  C_ = {"-solve Resolver${r.ver.length ? ' -pos ' + r.ver.join(' ') : ''}", Name "GetDP/9ComputeCommand", Visible 0}`, '];', `// ${K('Los mismos datos en el SI')}`, ...D.si, ...fijos.filter((p) => sirve(p.id)).map((p) => `${p.id} = ${num(p.v)};`)].join('\n');
  return { geo: F.geo, pro: r.pro.replace('@DATOS@', () => cab), avisos, ...(M.raiz.tipo === 'Modes' ? { mas: [['eigen.par', '0.0001\n0\n50\n']] } : {}) };
}
