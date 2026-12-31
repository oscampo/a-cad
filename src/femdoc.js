// El puente entre el dibujo y fem.js: lee un modelo general (varias regiones, varias incógnitas, pasos) y arma los archivos para ONELAB.
import * as X from './expr.js';
import * as U from './units.js';
import { textDefs } from './tvars.js';
import { num, falla, ascii, verMapas, idDe } from './modelo.js';
import { depende, pierdeEcuacion } from './traza.js';
import { algun, hojas, usos, leeFem, proDe, conSentido, clave, giros } from './fem.js';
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
const aprox = (e, par) => (e.z ? 0 : e.k === '*' ? e.a.reduce((p, x) => p * aprox(x, par), 1) : e.k === '+' ? e.a.reduce((p, x) => p + aprox(x, par), 0) : e.k === '^' ? aprox(e.a, par) ** e.n : e.k === 'n' ? e.v : e.k === 's' && Number.isFinite(par.get(e.s)) ? par.get(e.s) : 1); // lo que no se sabe cuánto vale cuenta como 1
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
// Una matriz de rigidez como suma de filas: cada una es un movimiento al que se opone. Con la diagonal en 1, un resorte blando junto a uno duro no se pierde.
function filasDe(K) {
  const n = K.length, r = K.map((f, i) => (f[i] > 0 ? Math.sqrt(f[i]) : 0)), g = K.map((f, i) => f.map((x, j) => (r[i] && r[j] ? (x + K[j][i]) / 2 / r[i] / r[j] : 0))), l = [];
  for (let v = 0; v < n; v++) {
    let k = 0; for (let i = 1; i < n; i++) if (g[i][i] > g[k][k]) k = i;
    const d = g[k][k]; if (!(d > 1e-12)) break;
    const f = g[k].map((x) => x / d); l.push(f.map((x, i) => x * r[i])); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g[i][j] -= d * f[i] * f[j];
  }
  return l;
}
// Eliminación con pivote completo sobre las filas, y no sobre K = AᵀA, que eleva al cuadrado los números pequeños: dos apoyos muy juntos sí sujetan.
// Empieza por las columnas de «antes». Devuelve las filas que quedan, las columnas usadas y las que nada sujeta.
function reduce(filas, n, antes = 0, eps = 1e-8) {
  const A = filas.map((f) => { const m = Math.max(...f.map(Math.abs)); return m > 0 ? f.map((x) => x / m) : f; }), piv = []; let r = 0;
  for (const cols of [[...Array(antes).keys()], [...Array(n - antes).keys()].map((c) => c + antes)]) for (const libres = new Set(cols); libres.size && r < A.length;) {
    let p = -1, q = -1, m = eps; for (let i = r; i < A.length; i++) for (const c of libres) if (Math.abs(A[i][c]) > m) { m = Math.abs(A[i][c]); p = i; q = c; }
    if (p < 0) break;
    [A[r], A[p]] = [A[p], A[r]]; libres.delete(q); piv.push(q); const f = A[r];
    for (let i = r + 1; i < A.length; i++) { const k = A[i][q] / f[q]; if (k) for (let c = 0; c < n; c++) A[i][c] = c === q ? 0 : A[i][c] - k * f[c]; }
    r++;
  }
  return { A, piv, r };
}
// Lo mismo que mecanismo, con vigas: el elemento que calcula GetDP (desplazamiento de segundo grado, giro de primero), uno por tramo recto y varios por curva.
// Todo sale de la ecuación: a qué se opone cada tramo (estirarse, doblarse, cortarse, el suelo) y cada resorte, también entre dos giros.
const TROZOS_CURVA = 6; // region.js da cada curva en 24 pedazos: así el punto de en medio de cada trozo es uno de ellos
function marco(M, F, u, gs, par, falta) {
  const de = (l) => l.u.de ?? l.u, cs = u.comps.filter(Boolean), zs = [...new Set(gs.map((g) => g.z))], xy = (p) => { const [x, y] = F.co(p); return { x, y }; }, gdl = [], num = new Map(); // en metros, como la ecuación
  const Q = [...new Set(u.regs.flatMap((r) => M.regs.get(r).pts))].map((v) => xy(F.V[v])), H = Math.max(...Q.map((p) => Math.hypot(p.x - Q[0].x, p.y - Q[0].y))) || 1;
  // las incógnitas de cada nodo: las componentes de u y los giros, multiplicados por el tamaño para que todos sean longitudes
  const q0 = [...cs.map((c, k) => ({ x: u, k, e: 1 })), ...zs.map((z) => ({ x: z, k: 0, e: 1 / H }))], nq = q0.length;
  const cual = (l) => { const x = de(l); return x === u ? cs.findIndex((c) => !u.vec || c.i === l.i) : zs.includes(x) ? cs.length + zs.indexOf(x) : -1; };
  const pon = (q, v) => { const k = q + '|' + v; if (!num.has(k)) { num.set(k, gdl.length); gdl.push({ q, v }); } return num.get(k); };
  const en = (x) => new Set(x.regs.flatMap((r) => M.regs.get(r).curvas)), tiene = q0.map((q) => en(q.x)), ter = u.sis.ter.filter((t) => t.l && t.p.r && cual(t.w) >= 0 && cual(t.l) >= 0);
  const vigas = new Set(giros(M, u, (r) => r.curvas).map((g) => g.id)), filas = [], todas = [...en(u)], partes = todas.length > 60 ? 2 : TROZOS_CURVA;
  for (const c of todas) {
    const C = F.curvas[c], pol = C.pol, recta = C.tipo === 'Line', n = recta ? 1 : partes, nodo = (k) => (k === 0 ? C.a : k === n ? C.b : `${c}:${k}`);
    const aqui = ter.filter((x) => !x.p.glob && M.regs.get(x.p.r).curvas.includes(c)), viga = vigas.has(c), nb = viga ? cs.length : 0;
    for (let k = 0; k < n; k++) {
      const i0 = Math.round((k * (pol.length - 1)) / n), i1 = Math.round(((k + 1) * (pol.length - 1)) / n), a = xy(pol[i0]), b = xy(pol[i1]), L = Math.hypot(b.x - a.x, b.y - a.y), t = [(b.x - a.x) / L, (b.y - a.y) / L, 0], loc = [];
      for (const s of [0.1127, 0.5, 0.8873]) { // los puntos de Gauss; en una curva, el del medio, donde la cuerda y la tangente coinciden
        const p = recta ? { x: a.x + s * (b.x - a.x), y: a.y + s * (b.y - a.y) } : xy(pol[(i0 + i1) >> 1]), v = new Map([...par, ['X[]', p.x], ['Y[]', p.y], ['Z[]', 0], ['CompX[Tangent[]]', t[0]], ['CompY[Tangent[]]', t[1]], ['CompZ[Tangent[]]', 0]]);
        const G = Array.from({ length: 2 * nq }, () => Array(2 * nq).fill(0)), pos = (l) => cual(l) + (l.op === 'g' ? nq : 0), f = (l) => (l.op === 'g' ? t[l.j] ?? 0 : l.op === 'v' ? 1 : 0);
        for (const x of aqui) G[pos(x.w)][pos(x.l)] += aprox(x.c, v) * f(x.w) * f(x.l);
        for (const g of filasDe(G)) { // de valores y pendientes a los nodos: [segundo grado, nodo a, nodo b]
          const r = Array(nb + 2 * nq).fill(0);
          q0.forEach(({ e }, m) => { const val = g[m] * e, pen = (g[m + nq] * e) / L; r[nb + m] += val * (1 - s) - pen; r[nb + nq + m] += val * s + pen; if (m < nb) r[m] += 4 * s * (1 - s) * val + 4 * (1 - 2 * s) * pen; });
          loc.push(r);
        }
      }
      const { A, piv, r } = reduce(loc, nb + 2 * nq, nb), sueltos = [...Array(nb).keys()].filter((m) => !piv.includes(m));
      if (sueltos.length) {
        const eje = !u.vec ? 0 : loc.reduce((m, f) => Math.max(m, Math.abs(cs.reduce((q, x, y) => q + f[y] * t[x.i], 0)) / Math.hypot(...f.slice(0, nb), 1e-300)), 0);
        falla(u.vec && eje < 1e-6 ? `La viga entre ${F.nomV(C.a)} y ${F.nomV(C.b)} no se opone a estirarse: agrega a la ecuación un término como E_{a}*A*ε(${u.n})*ε(w).` : `La viga entre ${F.nomV(C.a)} y ${F.nomV(C.b)} no se opone a moverse de lado: revisa la dirección con que la ecuación mide la pendiente de «${u.n}».`);
      }
      for (const f of A.slice(nb, r)) filas.push(f.slice(nb).flatMap((x, m) => (x && tiene[m % nq].has(c) ? [[pon(m % nq, nodo(k + (m >= nq))), x]] : [])));
    }
  }
  q0.forEach((q, m) => { for (const c of tiene[m]) for (const v of [F.curvas[c].a, F.curvas[c].b]) pon(m, v); });
  // los resortes en puntos, con lo que comparten: k*(θ_{1}(B)-θ_{2}(B))*(ψ_{1}(B)-ψ_{2}(B)) no sujeta a ninguno de los dos
  const enP = (l) => { const v = M.regs.get(l.g)?.pts?.[0], i = v === undefined ? undefined : num.get(cual(l) + '|' + v); return i; };
  const res = ter.filter((x) => x.p.glob && x.w.op === 'v' && x.l.op === 'v').map((x) => ({ i: enP(x.w), j: enP(x.l), c: aprox(x.c, par) })).filter((x) => x.i !== undefined && x.j !== undefined), ids = [...new Set(res.flatMap((x) => [x.i, x.j]))];
  const R = ids.map(() => ids.map(() => 0)); for (const x of res) R[ids.indexOf(x.i)][ids.indexOf(x.j)] += x.c * q0[gdl[x.i].q].e * q0[gdl[x.j].q].e;
  for (const f of filasDe(R)) filas.push(f.map((x, m) => [ids[m], x]));
  const fijos = new Set(M.cond.filter((c) => c.tipo === 'fijo' && (c.u === u || zs.includes(c.u))).flatMap((c) => { const q = c.u === u ? cs.indexOf(c.c) : cs.length + zs.indexOf(c.u), r = M.regs.get(c.r); return [...r.pts.map((v) => q + '|' + v), ...(r.curvas ?? []).flatMap((x) => Array.from({ length: TROZOS_CURVA }, (_, k) => `${q}|${x}:${k}`))]; }));
  const lib = gdl.map((g, i) => i).filter((i) => !fijos.has(gdl[i].q + '|' + gdl[i].v)), col = new Map(lib.map((g, i) => [g, i]));
  const { A, piv } = reduce(filas.map((f) => { const r = Array(lib.length).fill(0); for (const [g, x] of f) if (col.has(g)) r[col.get(g)] += x; return r; }), lib.length);
  const libre = lib.findIndex((_, i) => !piv.includes(i)); if (libre < 0) return;
  // cómo se mueve: se nombra el nodo del dibujo que más lo hace
  const x = Array(lib.length).fill(0); x[libre] = 1; for (let r = piv.length - 1; r >= 0; r--) x[piv[r]] = -A[r].reduce((p, a, c) => p + (c === piv[r] ? 0 : a * x[c]), 0) / A[r][piv[r]];
  const nodos = lib.map((g, i) => ({ ...gdl[g], m: Math.abs(x[i]) })).filter((y) => typeof y.v === 'number' && y.m > 1e-6), mal = (nodos.some((y) => y.q < cs.length) ? nodos.filter((y) => y.q < cs.length) : nodos).reduce((p, y) => (y.m > p.m * 1.000001 ? y : p), { v: F.curvas[todas[0]].a, m: 0 });
  falla(`La estructura es un mecanismo: el nodo ${F.nomV(mal.v)} puede moverse o girar sin que nada se oponga. Falta un apoyo, fijar un giro o una barra.${falta ? ' ' + falta : ''}`);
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

// Las líneas de cada problema, para darles sentido: las incógnitas que se juntan en una ecuación, en un vínculo o en un coeficiente son un solo problema
function sentidoDe(M) {
  if (!M.sentido.size) return null;
  const de = (u) => u.de ?? u, raiz = new Map(M.campos.map((u) => [u, u])), cual = (u) => { while (raiz.get(u) !== u) u = raiz.get(u); return u; }, junta = (a, b) => raiz.set(cual(a), cual(b));
  const els = (rs) => [...new Set(rs)].map((r) => M.regs.get(r)).filter((r) => r?.dim === 1).flatMap((r) => r.els), zonas = new Map(M.campos.map((u) => [u, [...u.regs]]));
  for (const x of M.sis) for (const t of x.ter) { const w = de(t.w.u); if (t.l) junta(w, de(t.l.u)); hojas(t.c, (l) => junta(w, de(l.u))); if (t.p.r) zonas.get(w).push(t.p.r); }
  const g = new Map(); for (const u of M.campos) g.set(cual(u), [...(g.get(cual(u)) ?? []), ...zonas.get(u)]);
  return { grupos: [...g.values()].map(els), mas: els([...M.sentido]) };
}
export function exportFem({ doc, reglas, args, cur, esc, escTxt, nombre, avisos, lit0, K, datos, revisaCotas }) {
  const M = leeGeneral(doc, args, cur), aM = 1 / U.unitsPerM() / esc, regs = [...M.regs.values()], usa = (l, n) => l.some((x) => x === n);
  // --- la forma. Un punto con una carga o una condición tiene que ser un nodo; uno donde solo se mide, no
  const nodos = new Set([...M.cond.map((c) => c.r), ...M.sis.flatMap((x) => x.piezas.filter((p) => p.glob).map((p) => p.r)), ...M.campos.flatMap((u) => u.comps.flatMap((c) => [...(c?.glob ?? [])])), ...M.sis.flatMap((x) => x.piezas.map((p) => p.r))]);
  const barras = new Set(M.campos.filter((u) => u.vec && u.tipo === 'node').flatMap((u) => u.regs.map((r) => M.regs.get(r)).filter((r) => r.dim === 1).flatMap((r) => r.els)));
  const val = new Map([...M.par.values()].map((p) => [p.id, p.v]));
  const una = new Set([...barras].filter((el) => { const l = doc.lines[el]; if (!l) return true; const [a, b] = [doc.pts[l.a], doc.pts[l.b]], L = Math.hypot(b.x - a.x, b.y - a.y); return !M.campos.some((u) => u.vec && u.tipo === 'node' && deLado(u, u.sis.ter.filter((t) => t.p.r && !t.p.glob && M.regs.get(t.p.r).els?.includes(el)), [(b.x - a.x) / L, (b.y - a.y) / L], val)); }));
  // Una barra pegada a una placa con la misma incógnita: la placa sostiene de lado sus nodos, así que puede llevar varios elementos
  const placas = new Map([...una].map((el) => [el, new Set(M.campos.filter((u) => u.vec && u.tipo === 'node' && u.regs.some((r) => M.regs.get(r).dim === 1 && M.regs.get(r).els.includes(el)))
    .flatMap((u) => u.sis.ter.filter((t) => t.l && t.p.r && !t.p.glob && [t.l.u, t.w.u].every((x) => (x.de ?? x) === u)).map((t) => M.regs.get(t.p.r)).filter((r) => r.dim === 2).flatMap((r) => r.els)))]));
  const pares = [...new Map(M.cond.filter((c) => c.tipo === 'link').map((c) => [`${c.r}\n${c.r2}`, [c.r, c.r2]])).values()];
  const F = forma(doc, { reglas, regs: regs.map((r) => ({ n: r.n, dim: r.dim, els: r.els, aro: !!r.aro, clava: nodos.has(r.n) })), rectas: barras, una, placas, pares, sentido: sentidoDe(M), aM, nombre, K, origen: origenDe(doc, args[4], M.posicion || Object.values(lit0).some((s) => /\b(?:X|Y|XYZ)\[\]/.test(s))) });
  avisos.push(...F.avisos);
  // Un borde donde «u» no está declarada: traza.js dice qué se pierde ahí. Si u se declara también en la línea, como UnknownFun([Med; Der]; 1), su pendiente en ella es la de la línea.
  const ajena = (r) => (l) => { const u = l.u.de ?? l.u; return !u.regs.includes(r) && u.regs.some((q) => M.regs.get(q).dim > M.regs.get(r).dim); };
  const enBorde = new Map(), lugar = (r) => { if (!enBorde.has(r)) { const q = M.regs.get(r); enBorde.set(r, q.dim === 1 ? F.muestras(q.els) : [{ p: null, t: null }]); } return enBorde.get(r); };
  const pierde = (r, l) => { const u = l.u.de ?? l.u; falla(u.tipo === 'edge' ? `En «${r}», GetDP solo conoce la parte de «${u.n}» a lo largo de la línea, y la fórmula usa la que la atraviesa: el resultado saldría mal.` : `En «${r}» no se conoce la pendiente de «${u.n}» que atraviesa la línea: el resultado saldría mal. Para el flujo total usa reaction( ), o la ecuación sin ese término.`); };
  const porRegion = (r, l) => { const u = l.u.de ?? l.u; if (u.tipo === 'region' && ajena(r)(l)) falla(`«${u.n}» tiene un valor por región y no se conoce en «${r}», que es de otra dimensión. Usa una incógnita sin "region", con la condición ${u.n}(${u.regs[0]}) == const.`); };
  const deEc = new Set(M.sis.flatMap((x) => x.ter.map((t) => t.c)));
  for (const { r, e } of usos(M)) { hojas(e, (l) => porRegion(r, l)); let l0 = null; hojas(e, (l) => { if (ajena(r)(l) && (l.op !== 'v' || l.u.tipo === 'edge')) l0 ??= l; }); if (l0 && !deEc.has(e) && M.regs.get(r).dim < 2 && depende(e, lugar(r), ajena(r), val)) pierde(r, l0); }
  for (const x of M.sis) for (const r of new Set(x.ter.filter((t) => t.p.r && !t.p.glob && M.regs.get(t.p.r).dim < 2).map((t) => t.p.r))) {
    const ter = x.ter.filter((t) => t.p.r === r && !t.p.glob); for (const t of ter) { porRegion(r, t.w); if (t.l) porRegion(r, t.l); }
    const t = pierdeEcuacion(ter, lugar(r), ajena(r), val); if (t) { const l = []; if (t.l) l.push(t.l); hojas(t.c, (y) => l.push(y)); l.push(t.w); pierde(r, l.find((y) => ajena(r)(y) && (y.op !== 'v' || (y.u.de ?? y.u).tipo === 'edge')) ?? t.w); }
  }
  // Fuera de su región, GetDP toma una incógnita por 0 sin avisar. Un término de su propia ecuación en otra región la lleva hasta allá.
  for (const u of M.campos) u.donde = [...new Set([...u.regs, ...M.sis.flatMap((x) => x.ter.filter((t) => t.p.r && !t.p.glob && ((t.w.u.de ?? t.w.u) === u || t.l?.u === u)).map((t) => t.p.r))])];
  const pisa = (r, z) => M.regs.get(z).els.some((el) => F.datos.get(r).zonas.has(el)); // ¿está el punto r en esa región?
  const vive = (r, u) => {
    const q = M.regs.get(r); if (!q.dim) return u.donde.some((z) => pisa(r, z));
    const l = u.donde.map((x) => M.regs.get(x)), mismos = new Set(l.filter((x) => x.dim === q.dim).flatMap((x) => x.els)), zonas = l.filter((x) => x.dim > q.dim).flatMap((x) => x.els);
    return q.els.every((el) => mismos.has(el) || (zonas.length && F.dentro([el], zonas)));
  };
  const QUE = { valor: (n, r) => `«${n}» no se conoce en «${r}», que no es parte de su región: el resultado saldría mal.`, condicion: (n, r) => `«${n}» no se conoce en «${r}», que no es parte de su región: la condición no tendría efecto.`, carga: (n, r) => `«${n}» no se conoce en «${r}», que no es parte de su región: la carga no tendría efecto.` };
  const exige = (r, u, que) => { if (!vive(r, u)) falla(QUE[que](u.n, r)); };
  const lee = (r, e) => hojas(e, (l) => { if (l.g === undefined) exige(r, l.u.de ?? l.u, 'valor'); });
  for (const { r, e } of usos(M)) lee(r, e);
  for (const m of M.medidas) if (m.tipo === 'pt') { if (!m.l) lee(m.r, m.a); else if (!m.l.some((y) => pisa(m.r, y.r))) falla(`«${m.r}» no está en ninguna región donde vale ese resultado.`); }
  // Una condición o una carga puesta donde la incógnita no existe se pierde sin avisar
  for (const c of M.cond) for (const r of [c.r, c.r2]) if (r) exige(r, c.u.de ?? c.u, 'condicion');
  for (const x of M.sis) for (const t of x.ter) if (t.p.r && t.p.glob) { exige(t.p.r, t.w.u.de ?? t.w.u, 'carga'); const l = t.l ? [t.l] : []; hojas(t.c, (y) => l.push(y)); for (const y of l) exige(t.p.r, y.u.de ?? y.u, 'valor'); }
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
  const r = proDe(M, { nombre, K, lit, vistas, trozos: F.trozos, datos: () => ['@DATOS@'] });
  const sirve = (id) => new RegExp(`(?<![A-Za-z0-9_])${id}(?![A-Za-z0-9_])`).test(r.pro); for (const [k, p] of pone) if (!sirve(p.id)) pone.delete(k);
  const D = datos({ par: pone });
  const cab = ['DefineConstant[', ...D.en, '  R_ = {"Resolver", Name "GetDP/1ResolutionChoices", Visible 0},', `  P_ = {"${r.ver[0] ?? ''}", Name "GetDP/2PostOperationChoices", Visible 0},`, `  C_ = {"-solve Resolver${r.ver.length ? ' -pos ' + r.ver.join(' ') : ''}", Name "GetDP/9ComputeCommand", Visible 0}`, '];', `// ${K('Los mismos datos en el SI')}`, ...D.si, ...fijos.filter((p) => sirve(p.id)).map((p) => `${p.id} = ${num(p.v)};`)].join('\n');
  // Un resultado se lee como se pidió, por su nombre (S.vmax) o por su fórmula (S.u(B)), no por su lugar en la lista. ceros: las componentes que el .pro omite por ser cero.
  const resultados = M.res.map((r) => ({ nombre: r.n, clave: ES_NOMBRE.test(r.n) ? X.normName(r.n) : r.n.replace(/\s+/g, ''), mapa: r.mapa, unidad: r.un.n, ceros: r.l[0].e.v?.map((e) => !!e.z) ?? null,
    ...(r.mapa ? { campo: { lineal: r.l.some(x => M.regs.get(x.r)?.dim === 1), n: r.l[0].e.v?.length ?? 1, junto: r.geo && r.vec, factor: r.un.f, tipo: r.sis.tipo, ...(conSentido(r) ? { sentido: true } : {}), d: r.l.flatMap((x) => (x.e.s ? [x.e.s] : x.e.v)).find((e) => !e.z)?.d } } : {}) }));
  return { estimacion: F.estimacion, resultados, piezas: F.piezas, uniones: F.uniones, calculo: { tipo: M.raiz.tipo, dimension: Math.max(...regs.map(r => r.dim)), operaciones: r.ver, salidas: r.salidas },
    geo: F.geo, pro: r.pro.replace('@DATOS@', () => cab), avisos, ...(M.raiz.tipo === 'Modes' ? { mas: [['eigen.par', '0.0001\n0\n50\n']] } : {}) };
}
