// El puente entre el dibujo y fem.js: lee un modelo general (varias regiones, varias incógnitas, pasos) y arma los archivos para ONELAB.
import * as X from './expr.js';
import * as U from './units.js';
import { textDefs } from './tvars.js';
import { num, falla, ascii, verMapas, idDe } from './modelo.js';
import { leeFem, proDe, clave, giros } from './fem.js';
import { parteDe, forma } from './region.js';
import { vecArrow } from './vectors.js';

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), dM = U.parseUnit('m').d;
export const PASOS = ['Steady', 'Harmonic', 'Transient', 'Modes', 'Iterate'], OBJ_GEN = ['RegionFun', 'InfiniteShell', 'Steady', 'Harmonic', 'Transient', 'Modes', 'Iterate'];
const ES_NOMBRE = /^[\p{L}_][\p{L}\p{N}_]*(?:\{[^{}]*\})?$/u;
const nombres = (s) => String(s).match(/[\p{L}_][\p{L}\p{N}_]*(?:\{[^{}]*\})?/gu) ?? [];

// Los nombres a los que llega el modelo desde sus argumentos, pasando por fórmulas y objetos; y los textos que leyó
function alcance(args, cur) {
  const vis = new Set(), src = []; const baja = (s) => { src.push(String(s)); for (const m of nombres(s)) for (const n of [X.normName(m), X.normName(m).replace(/_\{?[xyz\d]\}?$/, '')]) { if (vis.has(n) || !own(cur, n)) continue; vis.add(n); if (cur[n].formula) baja(cur[n].fn.body); else if (cur[n].gen?.nat) (cur[n].gen.arg ?? []).forEach(baja); } };
  args.slice(0, 3).forEach((a) => a && baja(a)); return { vis, src };
}

// una carga dibujada como flecha: la variable guarda su magnitud, y el modelo la usa como vector
function conFlechas(doc, cur) {
  const c2 = { ...cur }; for (const k of Object.values(doc.cons || {})) if (k.vec && k.name && own(cur, k.name) && typeof cur[k.name].v === 'number') { const f = vecArrow(doc, doc.lines[k.vec]), z = (x) => (Math.abs(x) < 1e-12 ? 0 : x); if (f) c2[k.name] = { ...cur[k.name], dir: [z(f.dir.x), z(f.dir.y)], vec: undefined, flecha: k.vec }; }
  return c2;
}
const region = (doc) => (n) => { const p = parteDe(doc, n); return p && { ...p, id: [0] }; };
export const leeGeneral = (doc, args, cur) => leeFem({ cur: conFlechas(doc, cur), args: args.slice(0, 3), region: region(doc), traslado: () => [0, 0, 0] });
// Desde dónde mide el modelo: el punto que dice el quinto dato de FEModel, o null: la esquina inferior izquierda (region.js).
// Si una fórmula usa x o y hay que decirlo: un tubo de revolución medido desde su esquina, y no desde su eje, da un resultado falso.
function origenDe(doc, nombre, posicion) {
  if (nombre) return doc.pts[idDe(doc, nombre)] ?? falla(`«${nombre}», el origen del modelo, no es un punto con nombre del dibujo.`);
  return posicion ? falla('El modelo usa x o y: di desde dónde se miden. Ponle nombre a un punto del dibujo, por ejemplo O, y escríbelo al final, después de la escala: FEModel(…; …; …; 1; O).') : null;
}
// Al definir el modelo: lo lee y lo escribe sin la forma, para que el error salga ahí y no al exportar
export function revisaGeneral(doc, args, cur) {
  const M = leeGeneral(doc, args, cur); origenDe(doc, args[4], M.posicion); for (const r of M.regs.values()) { r.xyz = [0, 0, 0]; r.pts = []; if (r.aro) r.centro = [0, 0, 0]; } proDe(M, {}); return M;
}
export const revisaIncognita = (doc, n, gen, cur) => leeFem({ cur: { ...cur, [n]: { gen } }, args: [], region: region(doc), solo: n });

const valorDe = (e, par) => (e.z ? 0 : e.k === 'n' ? e.v : e.k === 's' ? par.get(e.s) ?? NaN : e.k === '*' ? e.a.reduce((p, x) => p * valorDe(x, par), 1) : e.k === '+' ? e.a.reduce((p, x) => p + valorDe(x, par), 0) : e.k === '^' ? valorDe(e.a, par) ** e.n : NaN);

// ¿La ecuación se opone a que una recta se mueva de lado? ter: los términos que valen en ella; [tx, ty]: su dirección.
// Una armadura solo resiste estirarse. Un cable tenso, una viga o un suelo elástico también resisten de lado, y ahí hacen falta puntos intermedios.
const aprox = (e, par) => (e.z ? 0 : e.k === '*' ? e.a.reduce((p, x) => p * aprox(x, par), 1) : e.k === '+' ? e.a.reduce((p, x) => p + aprox(x, par), 0) : e.k === '^' ? aprox(e.a, par) ** e.n : e.k === 'n' ? e.v : (e.k === 's' && par.get(e.s)) || 1); // una propiedad que cambia con x cuenta como 1
function deLado(u, ter, [tx, ty], par) {
  const v = new Map([...par, ['CompX[Tangent[]]', tx], ['CompY[Tangent[]]', ty], ['CompZ[Tangent[]]', 0]]), K = [[0, 0], [0, 0]], t = [tx, ty];
  for (const x of ter) {
    if (!x.l || (x.l.u.de ?? x.l.u) !== u || (x.w.u.de ?? x.w.u) !== u || x.w.i > 1 || x.l.i > 1) continue;
    const de = (l) => (l.op === 'v' ? 1 : l.op === 'g' ? t[l.j] ?? 0 : 0); if (x.w.op === x.l.op) K[x.w.i][x.l.i] += aprox(x.c, v) * de(x.w) * de(x.l);
  }
  const s = Math.abs(K[0][0]) + Math.abs(K[1][1]); return s > 0 && Math.abs(K[0][0] * K[1][1] - K[0][1] * K[1][0]) > 1e-10 * s * s;
}

// ---- ¿Está bien sujeto? Un movimiento que la ecuación no nota (deslizarse o girar entero) tiene que impedirlo una condición; si no, el sistema no tiene una sola solución.
// Se prueba en la propia ecuación, así que no supone que sea la de un sólido: resortes, masa o un suelo elástico también sujetan.
function sujeto(M, F, par, falta) {
  const muestra = new Map([...par, ['X[]', 0.37], ['Y[]', 0.71], ['Z[]', 0], ['$Time', 0.6], ['CompX[Tangent[]]', 0.6], ['CompY[Tangent[]]', 0.8], ['CompZ[Tangent[]]', 0]]);
  for (const u of M.campos) {
    const gs = giros(M, u);
    if (gs.length && u.regs.every((r) => M.regs.get(r).dim === 1) && u.sis.tipo !== 'Modes' && ![u, ...gs.map((g) => g.z)].some((x) => x.comps.some((c) => c?.rigido.size) || M.cond.some((c) => c.u === x && c.tipo === 'link'))) { marco(M, F, u, gs, par, falta); continue; }
    if (!u.vec || u.tipo !== 'node' || u.sis.tipo === 'Modes' || M.cond.some((c) => c.u === u && c.tipo === 'link')) continue;
    const ter = u.sis.ter.filter((t) => t.l && t.l.u === u), regs = u.regs.map((r) => M.regs.get(r)), fijas = M.cond.filter((c) => c.u === u && c.tipo === 'fijo');
    const fijo = [0, 1].map((i) => (u.comps[i] ? new Set(fijas.filter((c) => c.c.i === i).flatMap((c) => M.regs.get(c.r).pts)) : new Set(regs.flatMap((r) => r.pts))));
    if (regs.every((r) => r.dim === 1) && !ter.some((t) => t.l.op === 'v') && !u.comps.some((c) => c?.rigido.size)) { mecanismo(tramosDe(M, F, u, ter, par), [...new Set(regs.flatMap((r) => r.pts))], F, fijo, falta); continue; }
    const vale = (l, m) => (l.op === 'v' ? [l.i === 0, l.i === 1, l.i === 0 ? -0.71 : l.i === 1 ? 0.37 : 0][m] * 1 : l.op === 'g' && m === 2 ? (l.i === 0 && l.j === 1 ? -1 : l.i === 1 && l.j === 0 ? 1 : 0) : 0);
    const nota = (m) => { const g = new Map(); for (const t of ter) { const k = `${clave(t.w)}|${t.p.r}|${t.p.glob}`, v = vale(t.l, m); if (!v) continue; const x = valorDe(t.c, muestra) * v, s = g.get(k) ?? [0, 0]; g.set(k, [s[0] + x, s[1] + Math.abs(x)]); } return [...g.values()].some(([s, a]) => !(Math.abs(s) <= 1e-9 * a)); };
    const libres = [0, 1, 2].filter((m) => !nota(m)); if (!libres.length) continue;
    const grupos = []; for (const r of regs) for (const t of r.trozos ?? []) { const s = new Set(t), ns = new Set([r.n]); for (let i = grupos.length - 1; i >= 0; i--) if ([...grupos[i].s].some((v) => s.has(v))) { grupos[i].s.forEach((v) => s.add(v)); grupos[i].ns.forEach((n) => ns.add(n)); grupos.splice(i, 1); } grupos.push({ s, ns }); }
    for (const { s, ns } of grupos) {
      const O = F.V[[...s][0]], fila = (i, p) => (i ? [0, 1, (p.x - O.x) / F.tam] : [1, 0, -(p.y - O.y) / F.tam]), filas = fijo.flatMap((l, i) => [...l].filter((v) => s.has(v)).map((v) => fila(i, F.V[v])));
      for (const c of u.comps) if (c && c.i < 2) for (const r of c.rigido) { const p = M.regs.get(r).pts.filter((v) => s.has(v)); p.slice(1).forEach((v) => { const a = fila(c.i, F.V[p[0]]), b = fila(c.i, F.V[v]); filas.push(a.map((x, k) => x - b[k])); }); }
      const base = []; for (const f of filas) { let v = libres.map((m) => f[m]); for (const b of base) { const k = v.reduce((q, x, i) => q + x * b[i], 0); v = v.map((x, i) => x - k * b[i]); } const n = Math.hypot(...v); if (n > 1e-6) base.push(v.map((x) => x / n)); }
      if (base.length === libres.length) continue;
      const nulo = (m) => !filas.some((f) => Math.abs(f[m]) > 1e-9), mal = libres.includes(0) && nulo(0) ? 'se desliza en x' : libres.includes(1) && nulo(1) ? 'se desliza en y' : 'gira';
      falla(`Con esos apoyos «${[...ns].join(', ')}» todavía puede moverse sin deformarse (${mal}): falta un apoyo.${falta ? ' ' + falta : ''}`);
    }
  }
}
// Los tramos de una estructura, y si cada uno resiste también de lado (un cable tenso)
function tramosDe(M, F, u, ter, par) {
  const todos = u.sis.ter.filter((t) => t.p.r && !t.p.glob).map((t) => ({ ...t, en: new Set((M.regs.get(t.p.r).trozos ?? []).map((x) => x.join())) }));
  return [...new Map(ter.flatMap((t) => M.regs.get(t.p.r).trozos).map((t) => [t.join(), t])).values()].map((t) => {
    const a = F.V[t[0]], b = F.V[t[1]], L = Math.hypot(b.x - a.x, b.y - a.y);
    return { t, lado: deLado(u, todos.filter((x) => x.en.has(t.join())), [(b.x - a.x) / L, (b.y - a.y) / L], par) };
  });
}
// Una matriz de rigidez como suma de filas: cada una es un movimiento al que se opone
function filasDe(G, ref) {
  const g = G.map((f) => [...f]), l = [], n = g.length;
  for (let v = 0; v < n; v++) {
    let k = 0; for (let i = 1; i < n; i++) if (g[i][i] > g[k][k]) k = i;
    const d = g[k][k]; if (!(d > 1e-9 * ref)) break;
    const f = g[k].map((x) => x / d); l.push(f); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g[i][j] -= d * f[i] * f[j];
  }
  return l;
}
// Lo mismo que mecanismo, con vigas: cada nodo se mueve y además gira. Todo sale de la ecuación: a qué se opone cada tramo (estirarse, doblarse, cortarse), los resortes y el suelo.
function marco(M, F, u, gs, par, falta) {
  const de = (l) => l.u.de ?? l.u, cs = u.comps.filter(Boolean), pos = new Map(cs.map((c, k) => [u.vec ? c.i : 0, k])), zs = [...new Set(gs.map((g) => g.z))], H = F.tam, gdl = [], num = new Map();
  const pon = (x, k, v) => { const q = `${zs.indexOf(x)}|${k}|${v}`; if (!num.has(q)) { num.set(q, gdl.length); gdl.push({ x, k, v }); } return num.get(q); };
  const ptos = (x) => [...new Set(x.regs.flatMap((r) => M.regs.get(r).pts))]; for (const v of ptos(u)) cs.forEach((c, k) => pon(u, k, v)); for (const z of zs) for (const v of ptos(z)) pon(z, 0, v);
  const n = gdl.length, K = Array.from({ length: n }, () => new Float64Array(n)), fila = (l) => { const m = Math.hypot(...l.map((x) => x[1])); if (m > 0) for (const [r, x] of l) for (const [c, y] of l) K[r][c] += x * y / m / m; };
  const ter = u.sis.ter.filter((t) => t.l && t.p.r), cero = () => cs.map(() => cs.map(() => 0)), es = (l, x, op) => de(l) === x && l.op === op, kDe = (l) => pos.get(u.vec ? l.i : 0);
  const tramos = new Map(u.regs.flatMap((r) => M.regs.get(r).trozos).map((t) => [t.join(), t]));
  for (const [id, [i, j]] of tramos) {
    const a = F.V[i], b = F.V[j], L = Math.hypot(b.x - a.x, b.y - a.y), t = [(b.x - a.x) / L, (b.y - a.y) / L, 0], v = new Map([...par, ['CompX[Tangent[]]', t[0]], ['CompY[Tangent[]]', t[1]], ['CompZ[Tangent[]]', 0]]);
    const aqui = ter.filter((x) => !x.p.glob && M.regs.get(x.p.r).trozos?.some((q) => q.join() === id)), G = cero(), W = cero();
    for (const x of aqui) if (es(x.w, u, 'g') && es(x.l, u, 'g')) G[kDe(x.w)][kDe(x.l)] += aprox(x.c, v) * t[x.w.j] * t[x.l.j]; else if (es(x.w, u, 'v') && es(x.l, u, 'v')) W[kDe(x.w)][kDe(x.l)] += aprox(x.c, v);
    const ref = Math.max(...G.map((f, k) => f[k])), viga = gs.find((g) => M.regs.get(g.r).trozos.some((q) => q.join() === id)), suelo = filasDe(W, Math.max(...W.map((f, k) => f[k])));
    if (viga && filasDe(G, ref).length < cs.length && suelo.length < cs.length) falla(u.vec && !(Math.abs(cs.reduce((p, c, k) => p + cs.reduce((q, d, m) => q + G[k][m] * t[c.i] * t[d.i], 0), 0)) > 1e-9 * ref) ? `La viga entre ${F.nomV(i)} y ${F.nomV(j)} no se opone a estirarse: agrega a la ecuación un término como E_{a}*A*ε(${u.n})*ε(w).` : `La viga entre ${F.nomV(i)} y ${F.nomV(j)} no se opone a moverse de lado: revisa la dirección con que la ecuación mide la pendiente de «${u.n}».`);
    const D = (f, k) => f.flatMap((x, m) => [[pon(u, m, i), -x * k], [pon(u, m, j), x * k]]);
    for (const z of zs) {
      let kz = 0, bz = 0; const c = cs.map(() => 0);
      for (const x of aqui) if (es(x.w, z, 'v') && es(x.l, z, 'v')) kz += aprox(x.c, v); else if (es(x.w, z, 'g') && es(x.l, z, 'g')) bz += aprox(x.c, v) * t[x.w.j] * t[x.l.j]; else if (es(x.w, z, 'v') && es(x.l, u, 'g')) c[kDe(x.l)] += aprox(x.c, v) * t[x.l.j];
      if (kz > 0) { fila([...D(c.map((x) => x / kz), 1), [pon(z, 0, i), L / H / 2], [pon(z, 0, j), L / H / 2]]); c.forEach((x, k) => c.forEach((y, m) => { G[k][m] -= x * y / kz; })); }
      if (bz > 0) fila([[pon(z, 0, i), -1], [pon(z, 0, j), 1]]);
    }
    for (const f of filasDe(G, ref)) fila(D(f, 1));
    for (const f of suelo) for (const q of [i, j]) fila(f.map((x, m) => [pon(u, m, q), x]));
  }
  // resortes en un punto: k*u_y(B)*w_y(B), k*θ(A)*ψ(A)
  const sueltos = ter.filter((x) => x.p.glob && x.w.op === 'v' && x.l.op === 'v' && de(x.w) === de(x.l) && (de(x.w) === u || zs.includes(de(x.w)))).map((x) => ({ x, c: aprox(x.c, par) }));
  for (const { x, c } of sueltos) { const q = de(x.w), k = (l) => (q === u ? kDe(l) : 0), [p, r] = [x.w, x.l].map((l) => M.regs.get(l.g)?.pts?.[0]), max = Math.max(...sueltos.filter((y) => de(y.x.w) === q).map((y) => Math.abs(y.c))); if (p !== undefined && r !== undefined && max > 0) K[pon(q, k(x.w), p)][pon(q, k(x.l), r)] += c / max; }
  const fijos = new Set(M.cond.filter((c) => c.tipo === 'fijo' && (c.u === u || zs.includes(c.u))).flatMap((c) => M.regs.get(c.r).pts.map((v) => `${zs.indexOf(c.u)}|${c.u === u ? cs.indexOf(c.c) : 0}|${v}`)));
  const lib = gdl.map((g, i) => i).filter((i) => !fijos.has(`${zs.indexOf(gdl[i].x)}|${gdl[i].k}|${gdl[i].v}`)), mal = suelto(lib.map((r) => lib.map((c) => K[r][c])));
  if (mal >= 0) falla(`La estructura es un mecanismo: el nodo ${F.nomV(gdl[lib[mal]].v)} puede moverse o girar sin que nada se oponga. Falta un apoyo, fijar un giro o una barra.${falta ? ' ' + falta : ''}`);
}
// ¿Se mueve algún nodo sin que ningún tramo se oponga? Con todas las rigideces iguales a 1, la de los nodos libres tiene que ser invertible.
function mecanismo(tramos, nodos, F, fijo, falta) {
  const n = 2 * nodos.length, K = Array.from({ length: n }, () => new Float64Array(n));
  for (const { t: [i, j], lado } of tramos) {
    const a = F.V[i], b = F.V[j], L = Math.hypot(b.x - a.x, b.y - a.y), c = (b.x - a.x) / L, s = (b.y - a.y) / L, p = 2 * nodos.indexOf(i), q = 2 * nodos.indexOf(j);
    for (const g of [[[p, -c], [p + 1, -s], [q, c], [q + 1, s]], ...(lado ? [[[p, s], [p + 1, -c], [q, -s], [q + 1, c]]] : [])]) for (const [r, x] of g) for (const [k, y] of g) K[r][k] += x * y;
  }
  const lib = [...Array(n).keys()].filter((i) => !fijo[i & 1].has(nodos[i >> 1])), mal = suelto(lib.map((r) => lib.map((c) => K[r][c])));
  if (mal >= 0) falla(`La estructura es un mecanismo: el nodo ${F.nomV(nodos[lib[mal] >> 1])} puede moverse sin que ninguna barra se estire. Falta una barra o un apoyo.${falta ? ' ' + falta : ''}`);
}
// La primera incógnita que la matriz deja libre, o -1
function suelto(S) {
  for (let i = 0; i < S.length; i++) {
    let p = i; for (let r = i; r < S.length; r++) if (Math.abs(S[r][i]) > Math.abs(S[p][i])) p = r;
    if (Math.abs(S[p][i]) < 1e-9) return i;
    [S[i], S[p]] = [S[p], S[i]];
    for (let r = i + 1; r < S.length; r++) { const f = S[r][i] / S[i][i]; if (f) for (let c = i; c < S.length; c++) S[r][c] -= f * S[i][c]; }
  }
  return -1;
}

export function exportFem({ doc, reglas, args, cur, esc, escTxt, nombre, avisos, lit0, K, datos, revisaCotas }) {
  const M = leeGeneral(doc, args, cur), aM = 1 / U.unitsPerM() / esc, regs = [...M.regs.values()], usa = (l, n) => l.some((x) => x === n);
  // --- la forma. Un punto con una carga o una condición tiene que ser un nodo; uno donde solo se mide, no
  const nodos = new Set([...M.cond.map((c) => c.r), ...M.sis.flatMap((x) => x.piezas.filter((p) => p.glob).map((p) => p.r)), ...M.campos.flatMap((u) => u.comps.flatMap((c) => [...(c?.glob ?? [])])), ...M.sis.flatMap((x) => x.piezas.map((p) => p.r))]);
  const barras = new Set(M.campos.filter((u) => u.vec && u.tipo === 'node').flatMap((u) => u.regs.map((r) => M.regs.get(r)).filter((r) => r.dim === 1).flatMap((r) => r.els)));
  const val = new Map([...M.par.values()].map((p) => [p.id, p.v]));
  const una = new Set([...barras].filter((el) => { const l = doc.lines[el]; if (!l) return true; const [a, b] = [doc.pts[l.a], doc.pts[l.b]], L = Math.hypot(b.x - a.x, b.y - a.y); return !M.campos.some((u) => u.vec && u.tipo === 'node' && deLado(u, u.sis.ter.filter((t) => t.p.r && !t.p.glob && M.regs.get(t.p.r).els?.includes(el)), [(b.x - a.x) / L, (b.y - a.y) / L], val)); }));
  const pares = [...new Map(M.cond.filter((c) => c.tipo === 'link').map((c) => [`${c.r}\n${c.r2}`, [c.r, c.r2]])).values()];
  const F = forma(doc, { reglas, regs: regs.map((r) => ({ n: r.n, dim: r.dim, els: r.els, aro: !!r.aro, clava: nodos.has(r.n) })), rectas: barras, una, pares, aM, nombre, K, origen: origenDe(doc, args[4], M.posicion || Object.values(lit0).some((s) => /\b(?:X|Y|XYZ)\[\]/.test(s))) });
  avisos.push(...F.avisos);
  const par = new Map([...M.par.values()].map((p) => [p.id, p.v]));
  for (const r of regs) {
    Object.assign(r, F.datos.get(r.n));
    if (r.aro) { const pide = r.aro.map((e) => valorDe(e, par)); pide.forEach((v, i) => { if (Math.abs(v / r.radios[i] - 1) > 1e-4) falla(`«${r.n}» dice que el radio ${i ? 'exterior' : 'interior'} mide ${num(v)} m, y con la escala ${escTxt} en el dibujo mide ${num(r.radios[i])} m.`); }); r.aro = r.radios.map((v) => ({ k: 'n', v, d: dM })); }
  }
  for (const c of M.cond) if (c.tipo === 'link') c.t = F.traslado(c.r, c.r2);

  // --- lo que se dibujó frente a lo que se exporta
  revisaCotas(doc, escTxt, (k) => (k.t === 'DIST' && k.refs.length === 2 && k.refs.every((r) => doc.pts[r] && F.toca(doc.pts[r])) ? Math.hypot(...['x', 'y'].map((c) => doc.pts[k.refs[0]][c] - doc.pts[k.refs[1]][c])) * aM : k.t === 'RAD' && F.porEl.has(k.refs[0]) ? (doc.circles[k.refs[0]] ? 2 * doc.circles[k.refs[0]].r : doc.arcs[k.refs[0]].r) * aM : null));
  const { vis } = alcance(args, cur), { vis: enEc } = alcance(args.slice(0, 2), cur);
  for (const [lid, l] of Object.entries(doc.lines)) {
    if (!l.vec) continue; const n = doc.cons[l.vec.d]?.name, ex = [doc.pts[l.a], doc.pts[l.b]];
    if (!n || !enEc.has(n)) { if (n && ex.some(F.toca)) avisos.push(`La carga ${n} está dibujada en el modelo, pero la ecuación no la usa.`); continue; }
    const id = M.par.get(n)?.id; if (!id) continue;
    for (const x of M.sis) for (const t of x.ter) { const r = t.p.glob && M.regs.get(t.p.r); if (r && r.dim === 0 && JSON.stringify(t.c, (k, v) => (k === 'u' ? undefined : v)).includes(`"s":"${id}"`) && !ex.some((p) => { const [x, y] = F.co(p); return Math.hypot(x - r.xyz[0], y - r.xyz[1]) <= 1e-4 * F.tam * aM; })) falla(`La ecuación aplica ${n} en ${r.n}, pero la flecha no toca ese punto.`); }
  }
  for (const u of M.campos) if (u.tipo === 'node' && u.sis.tipo !== 'Modes') for (const c of u.comps) {
    if (!c || M.cond.some((x) => x.u === u && x.c === c && x.tipo === 'fijo')) continue;
    const de = (l) => (l.u.de ?? l.u) === u && l.op === 'v' && (!u.vec || l.i === c.i); if (!u.sis.ter.some((t) => t.l && de(t.w) && de(t.l))) avisos.push(`«${u.n}${u.vec ? '_' + 'xyz'[c.i] : ''}» no tiene un valor fijo en ninguna parte: puede haber muchas soluciones, y GetDP dará una cualquiera o un error.`);
  }
  const inc = M.campos.map((u) => u.n.replace(/[{}^]/g, '\\$&')), sueltas = Object.keys(cur).filter((n) => cur[n]?.formula && !vis.has(n) && /=/.test(cur[n].fn.body) && inc.some((u) => new RegExp(`(?:^|[^\\p{L}\\p{N}_])(?:${u}(?:_[xyz])?|\\(\\s*${u}\\s*\\)_(?:[xyz]|\\(\\s*\\d\\s*\\)))\\s*\\([^()]*\\)\\s*=|=\\s*(?:${u}(?:_[xyz])?|\\(\\s*${u}\\s*\\)_(?:[xyz]|\\(\\s*\\d\\s*\\)))\\s*\\([^()]*\\)\\s*$`, 'u').test(cur[n].fn.body)));
  const falta = sueltas.length ? `El modelo no usa ${sueltas.map((n) => '«' + n + '»').join(', ')}: si es una condición, agrégala a la lista de FEModel.` : '';
  // dos condiciones en el mismo sitio: la segunda se perdería sin aviso; en una esquina común, GetDP toma una de las dos
  const fijasTodas = M.cond.filter((c) => c.tipo === 'fijo'); fijasTodas.forEach((c, k) => fijasTodas.slice(0, k).forEach((o) => {
    if (o.u !== c.u || o.c !== c.c) return; const [a, b] = [M.regs.get(c.r), M.regs.get(o.r)], q = `${c.u.n}${c.u.vec && c.c.i !== null ? '_' + 'xyz'[c.c.i] : ''}`;
    if (c.r === o.r || a.id.some((x) => b.id.includes(x))) falla(`Hay dos condiciones para «${q}» en «${c.r}».`);
    const [x, y] = [c, o].map((z) => [z.v].flat().map((e) => valorDe(e, par))), p = a.pts.find((v) => b.pts.includes(v)); if (p !== undefined && x.some((v, i) => Math.abs(v - y[i]) > 1e-12 * Math.max(Math.abs(v), Math.abs(y[i])))) avisos.push(`«${o.r}» y «${c.r}» se tocan en ${F.nomV(p)} y piden valores distintos de «${q}»: ahí GetDP toma uno de los dos.`);
  }));
  // una parte donde la incógnita vive pero la ecuación no dice nada: sus valores quedarían en el aire
  for (const u of M.campos) if (u.tipo !== 'region') { const con = new Set(u.sis.ter.filter((t) => t.l && (t.l.u.de ?? t.l.u) === u && t.p.r).flatMap((t) => M.regs.get(t.p.r).id)); for (const r of u.regs) if (M.regs.get(r).id.some((x) => !con.has(x))) falla(`La ecuación no dice nada de «${u.n}» en una parte de «${r}»: falta una integral ahí, o esa parte sobra en UnknownFun.`); }
  sujeto(M, F, par, falta);
  if (falta) avisos.push(falta);
  const solidos = M.campos.filter((u) => u.vec && u.tipo === 'node' && U.sameDim(u.d, dM) && u.regs.some((r) => M.regs.get(r).dim === 2)), en2 = [...new Set(solidos.flatMap((u) => u.regs))];
  const puntual = [...new Set(M.sis.flatMap((x) => x.ter.filter((t) => !t.l && t.p.glob && M.regs.get(t.p.r).dim === 0 && solidos.includes(t.w.u.de ?? t.w.u)).map((t) => t.p.r)))];
  if (puntual.length) avisos.push(`Hay una carga aplicada en un solo punto (${puntual.join(', ')}): ahí el esfuerzo crece sin límite al afinar la malla. Lejos de ese punto los resultados sí valen.`);
  const esq = en2.length && M.res.some((r) => !r.deforma) ? F.entrantes(en2) : [];
  if (esq.length) avisos.push(`En cada esquina que entra en el material (${esq.slice(0, 4).join(' | ')}${esq.length > 4 ? '…' : ''}) el esfuerzo crece sin límite al afinar la malla: redondéala con un arco, o no leas el máximo ahí.`);
  if (!M.res.length) avisos.push('El modelo no pide resultados: escribe qué quieres ver en el tercer dato de FEModel.');

  // --- los datos: los números y las componentes de los vectores van al panel de ONELAB; una matriz va con sus números
  const pone = new Map(), fijos = [];
  for (const [k, p] of M.par) { const s = p.src, m = s.mat ?? s.vec?.map((x) => [x]); if (m && m.length > 1 && m[0].length > 1) fijos.push(p); else pone.set(k, { id: p.id, n: p.n, de: k.split('·')[0], v: { ...s, v: p.v, d: p.d, pf: s.pf, pu: s.pu, po: s.po } }); }
  const defs = new Map(textDefs(doc).map((e) => [X.normName(e.name), e.expr])), hechas = [...new Set(fijos.map((p) => p.n.replace(/_\d+$/, '')))].filter((n) => X.exprRefs(defs.get(X.normName(n)) ?? '').some((r) => own(cur, r)));
  if (hechas.length) avisos.push(`${hechas.map((n) => '«' + n + '»').join(', ')} se exporta con sus números: para cambiar en el panel de ONELAB los datos de los que sale, defínela con dos veces «:».`);
  const vistas = (vs) => verMapas(vs.map((v) => (v.deforma ? { op: ['VectorType = 5', 'IntervalsType = 3', 'NbIso = 12'], deforma: num(0.05 * F.tam * aM) } : { op: v.vec ? ['VectorType = 4', 'GlyphLocation = 1'] : ['IntervalsType = 3', 'NbIso = 12'], })).map((v) => ({ ...v, op: [...v.op, ...(M.enTiempo || M.sis.some((x) => x.tipo !== 'Steady') ? ['ShowTime = 1'] : [])] })), lit0.operation, K('quita los mapas de la corrida anterior y ajusta los nuevos'), ['Mesh.SurfaceEdges = 0;']);
  const lit = Object.fromEntries(Object.entries(lit0).map(([k, s]) => [k, [`// ---- ${K('escrito en A-CAD, tal cual')}`, ...s.split('\n')]]));
  const r = proDe(M, { nombre, K, lit, vistas, datos: () => ['@DATOS@'] });
  const sirve = (id) => new RegExp(`(?<![A-Za-z0-9_])${id}(?![A-Za-z0-9_])`).test(r.pro); for (const [k, p] of pone) if (!sirve(p.id)) pone.delete(k);
  const D = datos({ par: pone });
  const cab = ['DefineConstant[', ...D.en, '  R_ = {"Resolver", Name "GetDP/1ResolutionChoices", Visible 0},', `  P_ = {"${r.ver[0] ?? ''}", Name "GetDP/2PostOperationChoices", Visible 0},`, `  C_ = {"-solve Resolver${r.ver.length ? ' -pos ' + r.ver.join(' ') : ''}", Name "GetDP/9ComputeCommand", Visible 0}`, '];', `// ${K('Los mismos datos en el SI')}`, ...D.si, ...fijos.filter((p) => sirve(p.id)).map((p) => `${p.id} = ${num(p.v)};`)].join('\n');
  // Un resultado se lee como se pidió, por su nombre (S.vmax) o por su fórmula (S.u(B)), no por su lugar en la lista. ceros: las componentes que el .pro omite por ser cero.
  const resultados = M.res.map((r) => ({ nombre: r.n, clave: ES_NOMBRE.test(r.n) ? X.normName(r.n) : r.n.replace(/\s+/g, ''), mapa: r.mapa, unidad: r.un.n, ceros: r.l[0].e.v?.map((e) => !!e.z) ?? null,
    ...(r.mapa ? { campo: { lineal: r.l.some(x => M.regs.get(x.r)?.dim === 1), n: r.l[0].e.v?.length ?? 1, junto: r.geo && r.vec, factor: r.un.f, tipo: r.sis.tipo, d: r.l.flatMap((x) => (x.e.s ? [x.e.s] : x.e.v)).find((e) => !e.z)?.d } } : {}) }));
  return { estimacion: F.estimacion, resultados, piezas: F.piezas, uniones: F.uniones, calculo: { tipo: M.raiz.tipo, dimension: Math.max(...regs.map(r => r.dim)), operaciones: r.ver, salidas: r.salidas },
    geo: F.geo, pro: r.pro.replace('@DATOS@', () => cab), avisos, ...(M.raiz.tipo === 'Modes' ? { mas: [['eigen.par', '0.0001\n0\n50\n']] } : {}) };
}
