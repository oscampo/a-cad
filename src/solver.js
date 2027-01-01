// Puente entre el documento y el solver de restricciones (planegcs, de FreeCAD, en WASM).
import { syncFollowers } from './offset.js';
import { init_planegcs_module, GcsWrapper } from '@salusoft89/planegcs';
import { residuals, BROKEN_TOL } from './residual.js';
import { DIM_TYPES, conRefs, addCon, cleanup, ellipseOf, ellipseParam, isPartial } from './model.js';
import { arcSweepOf, closestOnPolyline, inSweep } from './geom.js';
import { setRatioApply } from './params.js';
import { dimValue, angSector } from './dims.js';
import { withMemory, MEM_MB } from './wasmmem.js';
import { updateCenterlines } from './centerline.js';
import { updateMarkAxes, markAxisOwner, radialCenter } from './centers.js';
import { bsplineThrough, bsplineSamples, bsplinePoint, bsplineTangent, sampleParam, chordParams, validParams } from './bspline.js';

let g = null;

// Sesion de arrastre: mientras se arrastra no cambia la estructura del dibujo (que restricciones hay y que puntos son
// fijos), solo las posiciones. El analisis estructural (seguidores, arcos inmoviles, cuerpos de los engranajes, splines y
// elipses con relaciones) cuesta mas en JavaScript que la propia resolucion, asi que se hace una vez por arrastre y se
// reutiliza. Si cambia el dibujo (otro objeto, otro numero de restricciones o de ids) la sesion se descarta sola.
let session = null;
// scoped: solo se resuelve lo conectado a lo arrastrado (el que llama garantiza que no hay formulas que lean medidas: con ellas, una cota lejana puede cambiar de valor)
export function beginSession(doc, scoped = false) { session = { doc, n: doc.n, nc: Object.keys(doc.cons).length, memo: new Map(), scoped }; }
export function endSession() { session = null; }
const fixedSig = (doc) => { let s = ''; for (const id in doc.pts) if (doc.pts[id].fixed) s += id + ','; return s; };
// Al empezar cada resolucion: la sesion sigue valida si es el mismo dibujo con la misma estructura; los puntos fijos si pueden
// cambiar entre resoluciones (las formulas fijan entradas un momento), asi que se guardan como firma de la cache.
function touchSession(doc) {
  const ss = session;
  if (!ss) return;
  ss.ok = ss.doc === doc && ss.n === doc.n && ss.nc === Object.keys(doc.cons).length;
  if (ss.ok) ss.sig = fixedSig(doc);
}
function structural(doc, key, fn, useSig) {
  const ss = session;
  if (!ss || !ss.ok || ss.doc !== doc) return fn();
  const sig = useSig ? ss.sig : '', hit = ss.memo.get(key);
  if (hit && hit.sig === sig) return hit.v;
  const v = fn();
  ss.memo.set(key, { sig, v });
  return v;
}

let wasmSaved, dead = false, abortHook = null, memMB = 0;
export const solverMemory = () => memMB; // MB que se pudieron reservar (0: los del binario original)
// Crea el modulo con mas memoria que la que trae (wasmmem.js); si el dispositivo no puede reservarla, prueba con menos y al final con la original.
function loadModule(bytes) {
  return new Promise((resolve, reject) => {
    const instantiateWasm = (imports, done) => {
      (async () => {
        let err;
        for (const mb of [...MEM_MB, 0]) {
          const b = mb ? withMemory(bytes, mb) : bytes;
          if (!b) continue;
          let inst;
          try { inst = (await WebAssembly.instantiate(b, imports)).instance; } catch (e) { err = e; continue; }
          memMB = mb; done(inst); return;
        }
        throw err;
      })().catch(reject);
      return {};
    };
    init_planegcs_module({ instantiateWasm }).then(resolve, reject);
  });
}
// wasm: la direccion del binario o sus bytes; sin nada (pruebas en Node), el modulo tal como viene, con su memoria original.
export async function initSolver(wasm) {
  wasmSaved = wasm;
  let mod;
  if (!wasm) { mod = await init_planegcs_module(); memMB = 0; }
  else {
    let bytes = wasm;
    if (typeof wasm === 'string') { const r = await fetch(wasm); if (!r.ok) throw new Error(`${r.status} ${wasm}`); bytes = new Uint8Array(await r.arrayBuffer()); }
    mod = await loadModule(bytes);
  }
  g = new GcsWrapper(new mod.GcsSystem(), mod);
  dead = false;
}
// Aun asi la memoria del solver es fija: un dibujo muy grande la agota y el modulo aborta
// (Aborted(OOM)) y queda inutilizable. Antes cada resolucion siguiente lanzaba la excepcion; ahora el aborto se convierte en
// una resolucion fallida (oom: true), se avisa una vez con el gancho y el modulo se vuelve a crear en segundo plano.
export const onSolverAbort = (f) => { abortHook = f; };
const isAbort = (e) => (typeof WebAssembly !== 'undefined' && e instanceof WebAssembly.RuntimeError) || /Aborted|out of memory|OOM|memory access/i.test(String(e?.message || e));
const abortResult = () => ({ status: 99, conflicts: [], redundant: [], pts: {}, circles: {}, arcs: {}, ellipses: {}, params: {}, oom: true });
function solverDied(e) {
  if (dead) return abortResult();
  dead = true; g = null; // suelta el modulo agotado antes de reservar otro
  if (abortHook) { try { abortHook(String(e?.message || e)); } catch { /* el aviso no debe romper la resolucion */ } }
  initSolver(wasmSaved).catch(() => { /* sigue marcado como muerto: el aviso ya salio */ });
  return abortResult();
}

// 'l' linea, 'c' circulo, 'a' arco, 'p' punto
const kindOf = (doc, id) => (id in doc.lines ? 'l' : id in doc.circles ? 'c' : id in doc.arcs ? 'a' : 'p');

// Punto que las dos curvas de una tangencia ya tienen en comun: extremo compartido, extremo o punto apoyado sobre la otra, o dos puntos
// unidos por una coincidencia. Dos curvas tangentes solo se tocan en un punto, asi que ese es el de contacto. La tangencia comun (distancia
// entre centros = suma o diferencia de radios, distancia a la recta = radio) es singular ahi: su derivada ya la dan las reglas del arco, y al
// cambiar una cota el solver la da por conflicto. En ese punto basta con pedir que las dos curvas lleven la misma direccion (contactPrims).
// Devuelve el id del punto, o null.
function contactPoint(doc, k) {
  const idx = structural(doc, 'contact', () => {
    const on = new Map(), par = new Map(), put = (c, p) => (on.get(c) || on.set(c, new Set()).get(c)).add(p);
    const find = (p) => { while (par.has(p)) p = par.get(p); return p; };
    for (const [l, o] of Object.entries(doc.lines)) { put(l, o.a); put(l, o.b); }
    for (const [a, o] of Object.entries(doc.arcs)) { put(a, o.a); put(a, o.b); }
    for (const c of Object.values(doc.cons)) {
      if (c.ref || c.finite) continue;
      if (c.t === 'PONL' || c.t === 'PONC') put(c.refs[1], c.refs[0]);
      else if (c.t === 'COI') { const a = find(c.refs[0]), b = find(c.refs[1]); if (a !== b) par.set(a, b); }
    }
    return { on, find };
  });
  const A = idx.on.get(k.refs[0]), B = idx.on.get(k.refs[1]);
  if (!A || !B) return null;
  const roots = new Set([...B].map(idx.find)), hits = [];
  for (const p of A) if (roots.has(idx.find(p))) hits.push(p);
  return new Set(hits.map(idx.find)).size === 1 ? hits[0] : null; // con dos puntos comunes no se sabe cual es el contacto
}
function contactPrims(doc, id, k) {
  const q = k.finite ? null : contactPoint(doc, k);
  if (!q) return null;
  const [r0, r1] = k.refs, l = doc.lines[r0], c2 = (doc.arcs[r1] || doc.circles[r1]).c;
  if (l) return [{ id, type: 'perpendicular_pppp', l1p1_id: l.a === q ? l.b : l.a, l1p2_id: l.a === q ? q : l.b, l2p1_id: c2, l2p2_id: q }];
  const c1 = (doc.arcs[r0] || doc.circles[r0]).c;
  if (c1 === c2) return null;
  // angulo entre las tangentes en el contacto: 0 si es interior y 180 si es exterior, segun este el dibujo, para que no cambie de lado
  const Q = doc.pts[q], A = doc.pts[c1], B = doc.pts[c2];
  return [{ id, type: 'angle_via_point', crv1_id: r0, crv2_id: r1, p_id: q, angle: (Q.x - A.x) * (Q.x - B.x) + (Q.y - A.y) * (Q.y - B.y) >= 0 ? 0 : Math.PI }];
}

// Traduce una restriccion del documento a primitivas del solver.
function conPrims(doc, id, k) {
  if (k.ref) return []; // cota de referencia: solo mide, no restringe
  const r = k.refs;
  const base = { id };
  const kd = r.map((x) => kindOf(doc, x));
  if (k.t === 'TANLC' || k.t === 'TANCC') { const c = contactPrims(doc, id, k); if (c) return c; }
  switch (k.t) {
    case 'H': return r.length === 1 ? [{ ...base, type: 'horizontal_l', l_id: r[0] }] : [{ ...base, type: 'horizontal_pp', p1_id: r[0], p2_id: r[1] }];
    case 'V': return r.length === 1 ? [{ ...base, type: 'vertical_l', l_id: r[0] }] : [{ ...base, type: 'vertical_pp', p1_id: r[0], p2_id: r[1] }];
    // distribucion igualmente espaciada (DSH en x, DSV en y): refs ordenados por esa coordenada; la separacion entre cada par
    // seguido es la misma, y es una incognita (los extremos mandan: arrastra uno y los de en medio se reparten)
    case 'DSH': case 'DSV': {
      const prop = k.t === 'DSH' ? 'x' : 'y', name = `__ds${id}`, A = doc.pts[r[0]], B = doc.pts[r[r.length - 1]];
      if (r.length < 3 || !A || !B) return [];
      const out = [{ type: 'param', name, value: (B[prop] - A[prop]) / (r.length - 1), fixed: false }];
      for (let i = 1; i < r.length; i++) out.push({ id: `${id}_${i}`, type: 'difference', param1: { o_id: r[i - 1], prop }, param2: { o_id: r[i], prop }, difference: name });
      return out;
    }
    case 'PAR': return [{ ...base, type: 'parallel', l1_id: r[0], l2_id: r[1] }];
    case 'PERP': return [{ ...base, type: 'perpendicular_ll', l1_id: r[0], l2_id: r[1] }];
    case 'EQL': return [{ ...base, type: 'equal_length', l1_id: r[0], l2_id: r[1] }];
    case 'EQR': {
      // circulo/arco: se ordena para que el circulo vaya primero
      const [x, y] = kd[0] === 'a' && kd[1] === 'c' ? [r[1], r[0]] : [r[0], r[1]];
      const kk = (kd[0] === 'a' && kd[1] === 'c' ? 'ca' : kd.join(''));
      if (kk === 'cc') return [{ ...base, type: 'equal_radius_cc', c1_id: x, c2_id: y }];
      if (kk === 'ca') return [{ ...base, type: 'equal_radius_ca', c1_id: x, a2_id: y }];
      return [{ ...base, type: 'equal_radius_aa', a1_id: x, a2_id: y }];
    }
    case 'COI': return [{ ...base, type: 'p2p_coincident', p1_id: r[0], p2_id: r[1] }];
    case 'PONL': return [{ ...base, type: 'point_on_line_pl', p_id: r[0], l_id: r[1] }];
    case 'PONC': return kd[1] === 'a'
      ? [{ ...base, type: 'point_on_arc', p_id: r[0], a_id: r[1] }]
      : [{ ...base, type: 'point_on_circle', p_id: r[0], c_id: r[1] }];
    case 'COL': {
      // dos lineas colineales: los extremos de la 2.ª sobre la recta de la 1.ª
      const l1 = doc.lines[r[0]], l2 = doc.lines[r[1]];
      const out = [];
      [l2.a, l2.b].forEach((p, i) => {
        if (p !== l1.a && p !== l1.b) out.push({ id: i ? `${id}_b` : id, type: 'point_on_line_pl', p_id: p, l_id: r[0] });
      });
      return out;
    }
    case 'CONC': { // concentricos: los centros de los dos circulos/arcos coinciden
      const ctr = (x) => (doc.circles[x] || doc.arcs[x]).c;
      return ctr(r[0]) === ctr(r[1]) ? [] : [{ ...base, type: 'p2p_coincident', p1_id: ctr(r[0]), p2_id: ctr(r[1]) }];
    }
    case 'MID': return [{ ...base, type: 'p2p_symmetric_ppp', p1_id: r[0], p2_id: r[1], p_id: r[2] }];
    case 'TANEP': { // linea tangente a un arco en un punto que es extremo de los dos: la linea es perpendicular al radio que llega al punto.
      // Es lo que usa el redondeo. La tangencia comun (distancia del centro a la recta = radio) es singular cuando el punto de
      // contacto es extremo de la linea y del arco (el solver la daria por conflicto al cambiar el radio); esta no lo es.
      // Redondeo entre un arco y el arco del redondeo: el punto de contacto esta en la recta de los dos centros. Con un arco
      // eliptico, el angulo entre las curvas en el contacto (ver nativeEllipsePrims).
      const [lid, aid, q] = r, l = doc.lines[lid], a = doc.arcs[aid];
      if (!l) { const o = doc.arcs[lid]; return o ? [{ ...base, type: 'point_on_line_ppp', p_id: q, lp1_id: o.c, lp2_id: a.c }] : []; }
      return [{ ...base, type: 'perpendicular_pppp', l1p1_id: l.a === q ? l.b : l.a, l1p2_id: q, l2p1_id: a.c, l2p2_id: q }];
    }
    case 'TANLC': return kd[1] === 'a'
      ? [{ ...base, type: 'tangent_la', l_id: r[0], a_id: r[1] }]
      : [{ ...base, type: 'tangent_lc', l_id: r[0], c_id: r[1] }];
    case 'TANCC': {
      const kk = kd[0] === 'a' && kd[1] === 'c' ? 'ca' : kd.join('');
      const [x, y] = kd[0] === 'a' && kd[1] === 'c' ? [r[1], r[0]] : [r[0], r[1]];
      if (kk === 'cc') return [{ ...base, type: 'tangent_cc', c1_id: x, c2_id: y }];
      if (kk === 'ca') return [{ ...base, type: 'tangent_ca', c_id: x, a_id: y }];
      return [{ ...base, type: 'tangent_aa', a1_id: x, a2_id: y }];
    }
    case 'DIST': return [{ ...base, type: 'p2p_distance', p1_id: r[0], p2_id: r[1], distance: k.v }];
    // restricciones de matrices y espejo: acimut de un segmento entre puntos, angulo entre dos segmentos de
    // puntos, igualdad de dos distancias y simetria de dos puntos respecto de una linea
    case 'AZ': return [{ ...base, type: 'p2p_angle', p1_id: r[0], p2_id: r[1], angle: (k.v * Math.PI) / 180 }];
    case 'ANG4': return [{ ...base, type: 'l2l_angle_pppp', l1p1_id: r[0], l1p2_id: r[1], l2p1_id: r[2], l2p2_id: r[3], angle: (k.v * Math.PI) / 180 }];
    case 'EQD': {
      const name = `__eqd${id}`, A = doc.pts[r[0]], B = doc.pts[r[1]];
      return [{ type: 'param', name, value: Math.hypot(B.x - A.x, B.y - A.y), fixed: false },
        { id: `${id}_a`, type: 'p2p_distance', p1_id: r[0], p2_id: r[1], distance: name }, { id: `${id}_b`, type: 'p2p_distance', p1_id: r[2], p2_id: r[3], distance: name }];
    }
    case 'SYM': return [{ ...base, type: 'p2p_symmetric_ppl', p1_id: r[0], p2_id: r[1], l_id: r[2] }];
    case 'DISTPL': return [{ ...base, type: 'p2l_distance', p_id: r[0], l_id: r[1], distance: k.v }];
    case 'ANG': return [{ ...base, type: 'l2l_angle_ll', l1_id: r[0], l2_id: r[1], angle: (k.v * Math.PI) / 180 }];
    // distancia radial entre dos circulos o arcos concentricos (refs: el menor, el mayor): r2 - r1 = v
    case 'DRAD': return [{ ...base, type: 'difference', param1: { o_id: r[0], prop: 'radius' }, param2: { o_id: r[1], prop: 'radius' }, difference: k.v }];
    case 'RAD': return kd[0] === 'a'
      ? [{ ...base, type: 'arc_radius', a_id: r[0], radius: k.v }]
      : [{ ...base, type: 'circle_radius', c_id: r[0], radius: k.v }];
    default: return [];
  }
}

// ---------------------------------------------------------------- elipses
// Una elipse con relaciones (punto sobre ella, tangencias) o parcial (arco eliptico) entra al solver como elipse
// nativa de planegcs: centro, un foco auxiliar y el semieje menor. Los puntos del dibujo que la definen quedan
// atados a ella: el del eje mas largo es el vertice del eje mayor (esta sobre la elipse y el foco cae en la recta
// centro-vertice) y la distancia del centro al otro es el semieje menor (la perpendicularidad entre ambos ejes la
// da la restriccion oculta de 90 grados que lleva toda elipse). Cual es cual se decide con las posiciones
// actuales en cada resolucion.
//  - PONE (punto sobre elipse): point_on_ellipse.
//  - TANLE / TANCE / TANEE (recta, circulo/arco u otra elipse tangente): el punto de contacto T va sobre las dos
//    curvas y el angulo entre ambas en T es 0 o 180 grados (angle_via_point).
const ELL = new Set(['PONE', 'TANLE', 'TANCE', 'TANEE', 'TANEP']);
const ellRefs = (k) => (k.t === 'TANEE' ? [k.refs[0], k.refs[1]] : k.t === 'TANEP' ? [k.refs[0]] : [k.refs[1]]);
const nativeEllipses = (doc) => structural(doc, 'ell', () => nativeEllipsesRaw(doc));
function nativeEllipsesRaw(doc) {
  const out = new Set();
  for (const [id, e] of Object.entries(doc.ellipses || {})) if (isPartial(e)) out.add(id);
  for (const k of Object.values(doc.cons)) if (ELL.has(k.t) && !k.ref) for (const r of ellRefs(k)) if (doc.ellipses?.[r]) out.add(r);
  return out;
}
function nativeEllipsePrims(doc, pos, ids) {
  const out = [], P = (id) => pos?.pts?.[id] || doc.pts[id];
  const geo = {};
  for (const id of ids) {
    const e = doc.ellipses[id], C = P(e.c), A = P(e.a), B = P(e.b);
    const g = ellipseOf({ pts: { [e.c]: C, [e.a]: A, [e.b]: B } }, e);
    geo[id] = g;
    const aMajor = g.ra >= g.rb, rmaj = Math.max(g.ra, g.rb), rmin = Math.max(Math.min(g.ra, g.rb), 1e-9);
    // direccion del eje mayor y lado del punto del eje menor
    const side = (B.x - C.x) * -g.uy + (B.y - C.y) * g.ux >= 0 ? 1 : -1; // b a la izquierda (+) o derecha (-) de c->a
    const d = aMajor ? { x: g.ux, y: g.uy } : { x: -g.uy * side, y: g.ux * side };
    const f = Math.max(Math.sqrt(Math.max(rmaj * rmaj - rmin * rmin, 0)), 1e-6 * rmaj);
    const fid = `__ef:${id}`;
    out.push({ id: fid, type: 'point', x: C.x + d.x * f, y: C.y + d.y * f, fixed: false });
    if (isPartial(e)) {
      const ang = (Q) => Math.atan2(((Q.x - C.x) * -d.y + (Q.y - C.y) * d.x) / rmin, ((Q.x - C.x) * d.x + (Q.y - C.y) * d.y) / rmaj);
      const a0 = ang(P(e.p1));
      let sw = (((ang(P(e.p2)) - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (sw < 1e-9) sw = 2 * Math.PI;
      out.push({ id, type: 'arc_of_ellipse', c_id: e.c, focus1_id: fid, start_id: e.p1, end_id: e.p2, radmin: rmin, start_angle: a0, end_angle: a0 + sw });
      out.push({ id: `${id}_rules`, type: 'arc_of_ellipse_rules', a_id: id });
    } else out.push({ id, type: 'ellipse', c_id: e.c, focus1_id: fid, radmin: rmin });
    const M = aMajor ? e.a : e.b, Nid = aMajor ? e.b : e.a;
    out.push({ id: `__ex:${id}`, type: 'line', p1_id: e.c, p2_id: M });
    out.push({ id: `${id}_fx`, type: 'point_on_line_pl', p_id: fid, l_id: `__ex:${id}` });
    out.push({ id: `${id}_mv`, type: 'point_on_ellipse', p_id: M, e_id: id });
    out.push({ id: `${id}_rn`, type: 'p2p_distance', p1_id: e.c, p2_id: Nid, distance: { o_id: id, prop: 'radmin' } });
  }
  // tangente (sentido antihorario) de la elipse en el punto Q
  const etan = (id, Q) => { const g = geo[id], t = ellipseParam(g, Q), x = -g.ra * Math.sin(t), y = g.rb * Math.cos(t); return { x: x * g.ux - y * g.uy, y: x * g.uy + y * g.ux }; };
  for (const [id, k] of Object.entries(doc.cons)) {
    if (!ELL.has(k.t) || k.ref || !ellRefs(k).every((r) => ids.has(r))) continue;
    if (k.t === 'PONE') { out.push({ id, type: 'point_on_ellipse', p_id: k.refs[0], e_id: k.refs[1] }); continue; }
    if (k.t === 'TANEP') { // extremo comun de un arco eliptico y del arco de un redondeo: basta el angulo entre ambos en ese punto
      const [ee, aid, tq] = k.refs, Q = P(tq), C = P(doc.arcs[aid].c), te = etan(ee, Q);
      out.push({ id, type: 'angle_via_point', crv1_id: ee, crv2_id: aid, p_id: tq, angle: te.x * -(Q.y - C.y) + te.y * (Q.x - C.x) >= 0 ? 0 : Math.PI });
      continue;
    }
    const [o, eid, tp] = k.refs, T = P(tp), t1 = etan(eid, T);
    out.push({ id: `${id}_s`, type: 'point_on_ellipse', p_id: tp, e_id: eid });
    let dir;
    if (k.t === 'TANLE') {
      const l = doc.lines[o], A = P(l.a), B = P(l.b);
      dir = { x: B.x - A.x, y: B.y - A.y };
      out.push({ id: `${id}_p`, type: 'point_on_line_pl', p_id: tp, l_id: o });
    } else if (k.t === 'TANCE') {
      const arc = o in doc.arcs, C = P((arc ? doc.arcs : doc.circles)[o].c);
      dir = { x: -(T.y - C.y), y: T.x - C.x };
      out.push(arc ? { id: `${id}_p`, type: 'point_on_arc', p_id: tp, a_id: o } : { id: `${id}_p`, type: 'point_on_circle', p_id: tp, c_id: o });
    } else {
      dir = etan(o, T);
      out.push({ id: `${id}_p`, type: 'point_on_ellipse', p_id: tp, e_id: o });
    }
    out.push({ id, type: 'angle_via_point', crv1_id: eid, crv2_id: o, p_id: tp, angle: t1.x * dir.x + t1.y * dir.y >= 0 ? 0 : Math.PI });
  }
  return out;
}

// Al arrastrar el punto de un eje de una elipse nativa mas alla del otro eje, los ejes mayor y menor cambian de
// papel. El solver no puede cruzar ese punto por si solo (pasaria por un circulo, con el foco en el centro), asi que
// en ese caso la resolucion arranca con el punto arrastrado casi en su destino.
function ellipseFlipStart(doc, live) {
  const ids = nativeEllipses(doc);
  let pts = null;
  for (const id of ids) {
    const e = doc.ellipses[id], C = doc.pts[e.c];
    for (const t of live) {
      if (t.id !== e.a && t.id !== e.b) continue;
      const o = doc.pts[t.id === e.a ? e.b : e.a], d0 = Math.hypot(doc.pts[t.id].x - C.x, doc.pts[t.id].y - C.y);
      const d1 = Math.hypot(t.x - C.x, t.y - C.y), dn = Math.hypot(o.x - C.x, o.y - C.y);
      // casi en el destino (no justo encima: la atraccion al destino se indefine a distancia cero)
      const q = doc.pts[t.id], w = { x: q.x + 0.97 * (t.x - q.x), y: q.y + 0.97 * (t.y - q.y) };
      if ((d0 - dn) * (Math.hypot(w.x - C.x, w.y - C.y) - dn) < 0 && d1 !== dn) (pts ||= {})[t.id] = w;
    }
  }
  return pts ? { pts } : null;
}

// ---------------------------------------------------------------- splines
// Un spline con relaciones entra al solver como B-spline nativo de planegcs: sus polos son incognitas
// auxiliares, cada punto de dato queda sobre su nudo (alineacion interna) y, si es abierto, los extremos
// llevan la condicion de curvatura nula (punto medio). Con eso la curva queda determinada por los puntos
// de dato, igual que al dibujarla (bspline.js).
//  - PONS (punto sobre spline): point_on_bspline con el parametro libre.
//  - TANLS / TANCS (recta o circulo/arco tangente al spline): el punto de contacto T va sobre el spline
//    (parametro libre) y sobre la otra curva, y el angulo entre ambas en T es 0 o 180 grados
//    (angle_via_point_and_param).
const SPL = new Set(['PONS', 'TANLS', 'TANCS']);
const splCon = (doc, k) => SPL.has(k.t) && !k.ref && !!doc.splines?.[k.refs[1]];
const hasSplRaw = (doc) => Object.values(doc.cons).some((k) => splCon(doc, k));
const hasSpl = (doc) => structural(doc, 'spl', () => hasSplRaw(doc));
// punto que la relacion pone sobre el spline
const splPoint = (k) => (k.t === 'PONS' ? k.refs[0] : k.refs[2]);
const isClosed = (sp) => !!sp.closed && sp.pts.length >= 3;

// Parametros de los puntos de un spline durante una resolucion: los guardados o, si no hay, los de la
// longitud de cuerda con las posiciones actuales del documento (se guardan al aceptar la solucion).
function tsFor(doc, sid, memo) {
  if (memo[sid]) return memo[sid];
  const sp = doc.splines[sid], closed = isClosed(sp);
  memo[sid] = validParams(sp.ts, sp.pts.length, closed) ? sp.ts : chordParams(sp.pts.map((id) => doc.pts[id]), closed);
  return memo[sid];
}
const curveOf = (doc, sid, P, memo) => { const sp = doc.splines[sid]; return bsplineThrough(sp.pts.map(P), isClosed(sp), tsFor(doc, sid, memo)); };

// Parametro inicial de un punto sobre el spline: el guardado si sigue siendo valido; si no, el mas cercano.
function initialParam(bs, k, p, hint) {
  if (Number.isFinite(hint)) return hint;
  if (Number.isFinite(k.u)) { const e = bsplinePoint(bs, k.u); if (Math.hypot(e.x - p.x, e.y - p.y) < 1e-6) return k.u; }
  const f = closestOnPolyline(bsplineSamples(bs, 32), p);
  return f ? sampleParam(bs, 32, f.i, f.u) : bs.ts[0];
}

// Primitivas nativas de los splines con relaciones.
function nativeSplinePrims(doc, pos, memo, F) {
  const out = [], P = (id) => pos?.pts?.[id] || doc.pts[id];
  const used = new Set();
  for (const [cid, k] of Object.entries(doc.cons)) if (splCon(doc, k) && !(F?.scope && !F.scope.conIn(cid))) used.add(k.refs[1]);
  const curves = {};
  for (const sid of used) {
    const sp = doc.splines[sid], bs = curveOf(doc, sid, P, memo);
    if (!bs) continue;
    curves[sid] = bs;
    const n = sp.pts.length, M = bs.G.length, pole = (i) => `__bp:${sid}:${i}`;
    bs.G.forEach((q, i) => out.push({ id: pole(i), type: 'point', x: q.x, y: q.y, fixed: false }));
    out.push({ id: `__bs:${sid}`, type: 'bspline', pole_ids: bs.G.map((_, i) => pole(i)), weights: bs.G.map(() => 1), knots: bs.ts, mult: bs.closed ? bs.ts.map(() => 1) : [4, ...Array(n - 2).fill(1), 4], degree: 3, periodic: bs.closed });
    sp.pts.forEach((pid, i) => out.push({ id: `__ka:${sid}:${i}`, type: 'internal_alignment_knot_point', b_id: `__bs:${sid}`, p_id: pid, knotindex: i }));
    if (!bs.closed) {
      out.push({ id: `__ns:${sid}`, type: 'p2p_symmetric_ppp', p1_id: pole(0), p2_id: pole(2), p_id: pole(1) });
      out.push({ id: `__ne:${sid}`, type: 'p2p_symmetric_ppp', p1_id: pole(M - 3), p2_id: pole(M - 1), p_id: pole(M - 2) });
    }
  }
  for (const [id, k] of Object.entries(doc.cons)) {
    if (!splCon(doc, k) || !curves[k.refs[1]]) continue;
    const bs = curves[k.refs[1]], pid = splPoint(k), b_id = `__bs:${k.refs[1]}`, name = `__u:${id}`;
    const u = initialParam(bs, k, P(pid), pos?.u?.[id]);
    out.push({ type: 'param', name, value: u, fixed: false });
    out.push({ id: k.t === 'PONS' ? id : `${id}_s`, type: 'point_on_bspline', p_id: pid, b_id, pointparam: name });
    if (k.t === 'PONS') continue;
    // tangencia: T sobre la otra curva y angulo 0 o 180 entre las tangentes (el que este mas cerca ahora)
    const tg = bsplineTangent(bs, u), o = k.refs[0];
    let dir;
    if (k.t === 'TANLS') {
      const l = doc.lines[o], A = P(l.a), B = P(l.b);
      dir = { x: B.x - A.x, y: B.y - A.y };
      out.push({ id: `${id}_p`, type: 'point_on_line_pl', p_id: pid, l_id: o });
    } else {
      const arc = o in doc.arcs, C = P((arc ? doc.arcs : doc.circles)[o].c), T = P(pid);
      dir = { x: -(T.y - C.y), y: T.x - C.x }; // tangente antihoraria del circulo en T
      out.push(arc ? { id: `${id}_p`, type: 'point_on_arc', p_id: pid, a_id: o } : { id: `${id}_p`, type: 'point_on_circle', p_id: pid, c_id: o });
    }
    out.push({ id, type: 'angle_via_point_and_param', crv1_id: b_id, crv2_id: o, p_id: pid, cparam: name, angle: tg.x * dir.x + tg.y * dir.y >= 0 ? 0 : Math.PI });
  }
  return out;
}

// Lleva el parametro de cada punto sobre spline a su dominio. Devuelve los que el solver dejo fuera (habia
// extrapolado la curva): { id: parametro corregido }, para repetir la resolucion desde ahi.
function fixParams(doc, res, memo) {
  const redo = {};
  for (const [id, k] of Object.entries(doc.cons)) {
    const u = res.params[`__u:${id}`];
    if (!splCon(doc, k) || !Number.isFinite(u)) continue;
    const sp = doc.splines[k.refs[1]], ts = tsFor(doc, k.refs[1], memo);
    const t0 = ts[0], t1 = ts[ts.length - 1], T = t1 - t0;
    if (isClosed(sp)) {
      const w = t0 + ((((u - t0) % T) + T) % T);
      if (u < t0 || u >= t1 + (ts[1] - t0)) redo[id] = w; // fuera del tramo que el solver evalua bien
      res.params[`__u:${id}`] = w;
    } else if (u < t0 - 1e-9 || u > t1 + 1e-9) {
      redo[id] = Math.min(t1, Math.max(t0, u));
    }
  }
  return redo;
}

// Distancia maxima de un punto de contacto a su spline (para validar la convergencia).
function splineResidual(doc, res) {
  let worst = 0;
  const memo = res.ts || {};
  const P = (id) => res.pts[id] || doc.pts[id];
  for (const [id, k] of Object.entries(doc.cons)) {
    if (!splCon(doc, k)) continue;
    // el punto debe estar sobre la curva en el parametro que encontro el solver (dentro del dominio)
    const u = res.params?.[`__u:${id}`];
    if (!Number.isFinite(u)) continue; // no entro a esta resolucion (fuera del alcance del arrastre)
    const bs = curveOf(doc, k.refs[1], P, memo);
    if (!bs) continue;
    const e = bsplinePoint(bs, u), q = P(splPoint(k));
    worst = Math.max(worst, Math.hypot(e.x - q.x, e.y - q.y));
  }
  return worst;
}

// Una pasada del solver; con splines se repite si un punto de contacto se salio del dominio de la curva
// (el solver habia extrapolado) para resolver de nuevo desde el parametro corregido.
function solveLoop(doc, pos, extra, F) {
  const spl = hasSpl(doc);
  const memo = {};
  let cur = pos, res = null;
  for (let i = 0; i < (spl ? 4 : 1); i++) {
    const prims = build(doc, cur, [...(spl ? nativeSplinePrims(doc, cur, memo, F) : []), ...(extra || [])], F);
    const sent = F?.scope ? prunePrims(prims) : prims;
    res = runSolve(sent);
    res.sent = sent;
    res.ts = memo;
    if (!spl) break;
    const redo = fixParams(doc, res, memo);
    if (!Object.keys(redo).length) break;
    const u = {};
    for (const [name, v] of Object.entries(res.params)) if (name.startsWith('__u:')) u[name.slice(4)] = v;
    cur = { pts: res.pts, circles: res.circles, arcs: res.arcs, u: { ...u, ...redo } };
  }
  return res;
}

// ---------------------------------------------------------------- seguidores
// Una copia vinculada (matriz circular) o un reflejo (simetria) agrega 2 restricciones y 2 incognitas por punto. En un
// dibujo con cientos de puntos copiados eso agota la memoria del solver (WASM de memoria fija: ~220 puntos con 2
// restricciones cada uno). Un punto que SOLO existe para ser copia de otro no necesita ser incognita: queda fijo durante
// la resolucion y, una vez resuelto el resto, se calcula de su fuente. Resultado identico, sin cargar al solver.
//  - giro: EQD + ANG4 con refs [c, s, c, t]  ->  t es s girado v grados alrededor de c
//  - reflejo: SYM [s, t, recta]               ->  t es s reflejado en la recta
// t es seguidor solo si ninguna otra restriccion lo menciona ni menciona una curva que lo use como punto (si no, el
// solver necesita su posicion real mientras resuelve).
function findFollowers(doc) {
  const cons = Object.entries(doc.cons).filter(([, k]) => !k.ref);
  const defs = new Map(), byKey = new Map();
  for (const [id, k] of cons) {
    if (k.t === 'SYM' && kindOf(doc, k.refs[0]) === 'p' && kindOf(doc, k.refs[1]) === 'p' && kindOf(doc, k.refs[2]) === 'l') {
      if (!defs.has(k.refs[1])) defs.set(k.refs[1], { kind: 'sym', s: k.refs[0], l: k.refs[2], ids: [id] });
      else defs.get(k.refs[1]).bad = true;
    } else if ((k.t === 'EQD' || k.t === 'ANG4') && k.refs.length === 4 && k.refs[0] === k.refs[2]) {
      const key = k.refs.join('|'), e = byKey.get(key) || {};
      e[k.t] = [id, k]; byKey.set(key, e);
    }
  }
  for (const e of byKey.values()) {
    if (!e.EQD || !e.ANG4) continue;
    const [c, s, , t] = e.ANG4[1].refs;
    if (!defs.has(t)) defs.set(t, { kind: 'rot', c, s, v: e.ANG4[1].v, ids: [e.EQD[0], e.ANG4[0]] });
    else defs.get(t).bad = true;
  }
  if (!defs.size) return null;
  const defCons = new Set();
  for (const d of defs.values()) for (const i of d.ids) defCons.add(i);
  const mention = new Set(), blocked = new Set();
  const block = (r) => {
    if (r in doc.lines) { blocked.add(doc.lines[r].a); blocked.add(doc.lines[r].b); }
    else if (r in doc.circles) blocked.add(doc.circles[r].c);
    else if (r in doc.arcs) { const a = doc.arcs[r]; blocked.add(a.c); blocked.add(a.a); blocked.add(a.b); }
    else if (doc.splines?.[r]) for (const q of doc.splines[r].pts) blocked.add(q);
    else if (doc.ellipses?.[r]) { const e = doc.ellipses[r]; for (const q of [e.c, e.a, e.b, e.p1, e.p2]) if (q) blocked.add(q); }
  };
  for (const [id, k] of cons) {
    if (defCons.has(id)) continue;
    for (const r of k.refs) { mention.add(r); block(r); }
  }
  const cand = new Map();
  for (const [t, d] of defs) {
    const p = doc.pts[t];
    if (!d.bad && p && !p.fixed && !p.mark && !mention.has(t) && !blocked.has(t)) cand.set(t, d);
  }
  // Los arcos y las elipses tienen una regla propia (extremos sobre la curva) que no es una restriccion del dibujo: un seguidor entra al
  // solver como fijo, y una curva que lo une a un punto libre (el que la copia comparte con el original) lo dejaria anclado. Solo se
  // permite si es un arco copia fiel de otro y lo compartido no lo mueve la transformacion (el centro del giro, o un punto sobre el eje):
  // entonces la regla sobra y el arco se ignora (lo mismo un arco eliptico o una elipse: idleEll). En cualquier otro caso esos puntos vuelven a ser incognitas. Si la transformacion no
  // puede moverse (centro del giro o eje fijos) no hay nada que anclar y se deja como esta (los engranajes: cientos de puntos menos).
  const copyArcs = new Set(), copyElls = new Set();
  const movable = (d) => (d.kind === 'rot' ? !doc.pts[d.c]?.fixed : !(doc.pts[doc.lines[d.l].a]?.fixed && doc.pts[doc.lines[d.l].b]?.fixed));
  const fixedInPlace = (q, d) => (d.kind === 'rot' ? q === d.c : q === doc.lines[d.l].a || q === doc.lines[d.l].b || cons.some(([, k]) => k.t === 'PONL' && k.refs[0] === q && k.refs[1] === d.l));
  const sameMove = (x, y) => x.kind === y.kind && (x.kind === 'rot' ? x.c === y.c && x.v === y.v : x.l === y.l);
  const faithful = (id, P, isArc) => {
    const d = cand.get(P.find((q) => cand.has(q)));
    if (!P.every((q) => (cand.has(q) ? sameMove(cand.get(q), d) : fixedInPlace(q, d)))) return false;
    const src = (q) => (q && cand.has(q) ? cand.get(q).s : q); // el punto del original del que sale q
    const same = (x, y, u, v) => (x === u && y === v) || (x === v && y === u); // la simetria intercambia los extremos
    const o0 = (isArc ? doc.arcs : doc.ellipses)[id];
    return Object.entries(isArc ? doc.arcs : doc.ellipses).some(([other, o]) => other !== id && o.c === src(o0.c)
      && (isArc ? same(o.a, o.b, src(o0.a), src(o0.b)) : o.a === src(o0.a) && o.b === src(o0.b) && same(o.p1, o.p2, src(o0.p1), src(o0.p2))));
  };
  const curves = [...Object.entries(doc.arcs).map(([id, a]) => [id, [a.c, a.a, a.b], true]),
    ...Object.entries(doc.ellipses || {}).map(([id, e]) => [id, [e.c, e.a, e.b, e.p1, e.p2].filter(Boolean), false])];
  for (let changed = true; changed;) {
    changed = false; copyArcs.clear(); copyElls.clear();
    for (const [id, P, isArc] of curves) {
      if (!P.some((q) => cand.has(q) && movable(cand.get(q))) || P.every((q) => cand.has(q))) continue;
      if (faithful(id, P, isArc)) { (isArc ? copyArcs : copyElls).add(id); continue; }
      for (const q of P) if (cand.delete(q)) changed = true;
    }
  }
  // orden de calculo: una fuente que tambien es seguidora se resuelve antes; los ciclos vuelven a ser incognitas
  const order = [], done = new Set();
  const inputs = (d) => (d.kind === 'rot' ? [d.c, d.s] : [d.s, doc.lines[d.l].a, doc.lines[d.l].b]);
  for (let progress = true; progress;) {
    progress = false;
    for (const [t, d] of cand) {
      if (done.has(t) || !inputs(d).every((q) => !cand.has(q) || done.has(q))) continue;
      done.add(t); order.push([t, d]); progress = true;
    }
  }
  if (!order.length) return null;
  const skip = new Set();
  for (const [, d] of order) for (const i of d.ids) skip.add(i);
  return { order, skip, map: new Map(order), idleArcs: copyArcs, idleEll: copyElls };
}
// Arcos que el solver puede ignorar: ninguna restriccion los menciona y su centro y sus dos extremos no se pueden mover
// (fijos, marcas o seguidores). Su regla (extremos sobre la circunferencia) solo queda como restriccion redundante, y con
// decenas de arcos copia eso multiplicaba por 6 el costo de cada resolucion. El radio se calcula al terminar.
function prepare(doc) {
  const F0 = structural(doc, 'prep', () => prepareRaw(doc), true);
  return F0 ? { ...F0 } : F0; // copia: cada resolucion le agrega sus propias primitivas
}
function prepareRaw(doc) {
  const F = findFollowers(doc);
  const fixedOf = (i) => !!doc.pts[i]?.fixed || isMark(doc, i) || !!F?.map.has(i);
  const idle = new Set(F?.idleArcs), arcs = Object.entries(doc.arcs);
  if (arcs.length) {
    const mentioned = new Set();
    for (const k of Object.values(doc.cons)) if (!k.ref) for (const r of k.refs) mentioned.add(r);
    for (const [id, a] of arcs) if (!mentioned.has(id) && [a.c, a.a, a.b].every((q) => doc.pts[q] && fixedOf(q))) idle.add(id);
  }
  if (!idle.size) return F;
  if (F) { F.idleArcs = idle; return F; }
  return { order: [], skip: new Set(), map: new Map(), idleArcs: idle };
}

// Calcula las posiciones de los seguidores a partir de P (id -> punto) y las escribe en out (id -> {x, y}).
function applyFollowers(doc, F, P, out) {
  const get = (id) => out[id] || P(id);
  for (const [t, d] of F.order) {
    if (d.kind === 'rot') {
      const c = get(d.c), s = get(d.s), a = ((d.v || 0) * Math.PI) / 180, dx = s.x - c.x, dy = s.y - c.y;
      out[t] = { x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y + dx * Math.sin(a) + dy * Math.cos(a) };
    } else {
      const s = get(d.s), l = doc.lines[d.l], A = get(l.a), B = get(l.b), ux = B.x - A.x, uy = B.y - A.y, L2 = ux * ux + uy * uy || 1;
      const f = ((s.x - A.x) * ux + (s.y - A.y) * uy) / L2, fx = A.x + f * ux, fy = A.y + f * uy;
      out[t] = { x: 2 * fx - s.x, y: 2 * fy - s.y };
    }
  }
}
// La recta (o el centro) de una copia no se mueve al resolver
const stillBase = (doc, d) => (d.kind === 'rot' ? !!doc.pts[d.c]?.fixed : !!(doc.pts[doc.lines[d.l].a]?.fixed && doc.pts[doc.lines[d.l].b]?.fixed));
// Arrastrar una copia cuya recta o centro tambien se mueve (el flanco reflejado de un diente que gira): llevar el destino a la fuente con la recta de
// ANTES de moverse lo manda al lado contrario, y el dibujo se iba al reves. Esas copias, y las de las que dependen, vuelven a ser incognitas.
function release(doc, F, targets) {
  if (!F) return F;
  const out = new Set();
  const free = (id) => {
    const d = F.map.get(id);
    if (!d || out.has(id)) return;
    out.add(id);
    for (const q of d.kind === 'rot' ? [d.c, d.s] : [d.s, doc.lines[d.l].a, doc.lines[d.l].b]) free(q);
  };
  for (const t of targets) {
    let id = t.id;
    for (let i = 0; i < 50 && F.map.has(id) && stillBase(doc, F.map.get(id)); i++) id = F.map.get(id).s;
    free(id);
  }
  if (!out.size) return F;
  const back = new Set([...out].flatMap((id) => F.map.get(id).ids)), order = F.order.filter(([id]) => !out.has(id));
  return { ...F, order, map: new Map(order), skip: new Set([...F.skip].filter((i) => !back.has(i))) };
}
// Un punto que el usuario arrastra y es seguidor: se arrastra su fuente (lo mismo que hacian las restricciones). Solo con la recta o el centro quietos (release).
function retarget(doc, F, targets) {
  if (!F || !targets.some((t) => F.map.has(t.id))) return targets;
  return targets.map((t) => {
    for (let i = 0; i < 50 && F.map.has(t.id); i++) {
      const d = F.map.get(t.id);
      if (d.kind === 'rot') {
        const c = doc.pts[d.c], a = (-(d.v || 0) * Math.PI) / 180, dx = t.x - c.x, dy = t.y - c.y;
        t = { id: d.s, x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y + dx * Math.sin(a) + dy * Math.cos(a) };
      } else {
        const l = doc.lines[d.l], A = doc.pts[l.a], B = doc.pts[l.b], ux = B.x - A.x, uy = B.y - A.y, L2 = ux * ux + uy * uy || 1;
        const f = ((t.x - A.x) * ux + (t.y - A.y) * uy) / L2, fx = A.x + f * ux, fy = A.y + f * uy;
        t = { id: d.s, x: 2 * fx - t.x, y: 2 * fy - t.y };
      }
    }
    return t;
  });
}

// Una restriccion entre puntos que el solver no puede mover (fijos, marcas, seguidores, o los que se dejan fijos mientras
// se resuelve una formula) y que ya se cumple no informa nada: solo vuelve redundante al sistema, y planegcs, al detectar
// redundantes, resuelve dos veces cada vez y las diagnostica (un arrastre pasaba de ~80 ms a ~450 ms por una coincidencia
// entre un punto fijado y el centro). Si no se cumple se deja pasar: el conflicto debe seguir apareciendo.
function trivialFixed(doc, k, fixedOf) {
  const r = k.refs, P = (i) => doc.pts[i];
  if (!r.every((i) => P(i) && fixedOf(i))) return false;
  const near = (a, b) => Math.abs(a - b) <= 1e-7 * (1 + Math.abs(b));
  switch (k.t) {
    case 'COI': return r.length === 2 && near(P(r[0]).x, P(r[1]).x) && near(P(r[0]).y, P(r[1]).y);
    case 'H': return r.length === 2 && near(P(r[0]).y, P(r[1]).y);
    case 'V': return r.length === 2 && near(P(r[0]).x, P(r[1]).x);
    case 'DIST': return r.length === 2 && Number.isFinite(k.v) && near(Math.hypot(P(r[0]).x - P(r[1]).x, P(r[0]).y - P(r[1]).y), k.v);
    default: return false;
  }
}

// Puntos (y la curva misma, si tiene radio) de un elemento del dibujo.
function nodesOfRef(doc, r) {
  if (r in doc.pts) return [r];
  if (r in doc.lines) return [doc.lines[r].a, doc.lines[r].b];
  if (r in doc.circles) return [r, doc.circles[r].c];
  if (r in doc.arcs) { const a = doc.arcs[r]; return [r, a.c, a.a, a.b]; }
  if (doc.splines?.[r]) return doc.splines[r].pts;
  if (doc.ellipses?.[r]) { const e = doc.ellipses[r]; return [e.c, e.a, e.b, e.p1, e.p2].filter(Boolean); }
  return [];
}
// Ejes que calcula el programa: la linea de centro (l.axis) y los ejes de una marca de centro (l.mc). Por si solos son graficos: siguen a su geometria
// (updateCenterlines, updateMarkAxes) y no la condicionan. Entran al solver UNICAMENTE si algo los usa: una restriccion con el eje o con lo que comparte
// sus puntos, otra geometria apoyada en ellos, u otro eje que si entra y depende de el. Devuelve Map eje -> elementos de los que depende.
function usedAxes(doc) {
  const used = new Map(), axes = Object.entries(doc.lines).filter(([, l]) => l.axis || l.mc);
  if (!axes.length) return used;
  const own = new Set(axes.map(([id]) => id)), touched = new Set();
  for (const k of Object.values(doc.cons)) if (!k.ref) for (const r of k.refs) { touched.add(r); for (const q of nodesOfRef(doc, r)) touched.add(q); }
  for (const key of ['lines', 'circles', 'arcs', 'splines', 'ellipses']) for (const id of Object.keys(doc[key] || {})) if (!own.has(id)) for (const q of nodesOfRef(doc, id)) touched.add(q);
  const add = (id) => {
    const l = doc.lines[id];
    if (!l || used.has(id) || !doc.pts[l.a] || !doc.pts[l.b]) return;
    let deps;
    if (l.axis) { if (!l.axis.every((x) => doc.lines[x])) return; deps = l.axis; }
    else { const o = markAxisOwner(doc, l); if (!o) return; deps = doc.lines[o.cml] || doc.arcs[o.cml] ? [l.mc[0], o.cml] : [l.mc[0]]; }
    used.set(id, deps);
    deps.forEach((x) => { if (own.has(x)) add(x); });
  };
  for (const [id, l] of axes) if (touched.has(id) || touched.has(l.a) || touched.has(l.b)) add(id);
  return used;
}
// Linea de centro (l.axis = [aristaA, aristaB]): sus extremos los recoloca updateCenterlines despues de resolver, pero para que las restricciones
// con ella (un punto sobre el eje, vertical, paralela, una cota...) se resuelvan de verdad, el solver ata sus dos extremos a la recta que une los
// puntos medios de las dos aristas (cada punta con la de enfrente): para aristas paralelas es el eje exacto. Los puntos medios son auxiliares.
function centerlinePrims(doc, P, ids) {
  const out = [];
  for (const id of ids) {
    const l = doc.lines[id];
    if (!l.axis) continue;
    const A = doc.lines[l.axis[0]], B = doc.lines[l.axis[1]];
    const q = (i) => P(i), a0 = q(A.a), a1 = q(A.b), b0 = q(B.a), b1 = q(B.b);
    const same = (a1.x - a0.x) * (b1.x - b0.x) + (a1.y - a0.y) * (b1.y - b0.y) >= 0; // aristas dibujadas en el mismo sentido o en el contrario
    const [bf, bl] = same ? [B.a, B.b] : [B.b, B.a], [f, g] = same ? [b0, b1] : [b1, b0];
    const m1 = { x: (a0.x + f.x) / 2, y: (a0.y + f.y) / 2 }, m2 = { x: (a1.x + g.x) / 2, y: (a1.y + g.y) / 2 };
    if (Math.hypot(m2.x - m1.x, m2.y - m1.y) < 1e-9) continue;
    const i1 = `__cm1:${id}`, i2 = `__cm2:${id}`, il = `__cl:${id}`;
    out.push({ id: i1, type: 'point', x: m1.x, y: m1.y, fixed: false }, { id: i2, type: 'point', x: m2.x, y: m2.y, fixed: false });
    out.push({ id: `${i1}_m`, type: 'p2p_symmetric_ppp', p1_id: A.a, p2_id: bf, p_id: i1 }, { id: `${i2}_m`, type: 'p2p_symmetric_ppp', p1_id: A.b, p2_id: bl, p_id: i2 });
    out.push({ id: il, type: 'line', p1_id: i1, p2_id: i2 });
    out.push({ id: `${il}_a`, type: 'point_on_line_pl', p_id: l.a, l_id: il }, { id: `${il}_b`, type: 'point_on_line_pl', p_id: l.b, l_id: il });
  }
  return out;
}
// Ejes de las marcas de centro (l.mc, centers.js): el centro del circulo o arco esta sobre el eje y su direccion es la de la marca (paralela o perpendicular
// a la linea de referencia, o un angulo fijo). Sus extremos los recoloca updateMarkAxes despues de resolver.
function markAxisPrims(doc, ids) {
  const out = [];
  for (const id of ids) {
    const l = doc.lines[id], o = markAxisOwner(doc, l);
    if (l.axis || !o) continue;
    out.push({ id: `${id}_c`, type: 'point_on_line_pl', p_id: o.c, l_id: id });
    const i = l.mc[1], ref = o.cml && doc.lines[o.cml], rad = !ref && radialCenter(doc, o);
    if (ref) out.push(i === 0 ? { id: `${id}_d`, type: 'parallel', l1_id: id, l2_id: o.cml } : { id: `${id}_d`, type: 'perpendicular_ll', l1_id: id, l2_id: o.cml });
    else if (rad) out.push(i === 0 ? { id: `${id}_d`, type: 'point_on_line_pl', p_id: rad, l_id: id } : { id: `${id}_d`, type: 'perpendicular_pppp', l1p1_id: l.a, l1p2_id: l.b, l2p1_id: rad, l2p2_id: o.c }); // radial a un arco
    else out.push({ id: `${id}_d`, type: 'p2p_angle', p1_id: l.a, p2_id: l.b, angle: (((Number(o.cma) || 0) + i * 90) * Math.PI) / 180 });
  }
  return out;
}
function build(doc, pos, extra, F) {
  const out = [];
  const P = (id) => pos?.pts?.[id] || doc.pts[id];
  for (const [id, p] of Object.entries(doc.pts)) {
    const q = P(id);
    out.push({ id, type: 'point', x: q.x, y: q.y, fixed: !!p.fixed || isMark(doc, id) || !!F?.map.has(id) || (!!F?.scope && !F.scope.has(id)) }); // la marca de referencia no la mueve el solver; el seguidor se calcula despues; lo que no esta conectado al arrastre queda fijo
  }
  for (const [id, l] of Object.entries(doc.lines)) out.push({ id, type: 'line', p1_id: l.a, p2_id: l.b });
  const axes = [...usedAxes(doc)].filter(([id, deps]) => !F?.scope || [id, ...deps].some((x) => nodesOfRef(doc, x).some((q) => F.scope.has(q)))).map(([id]) => id); // con alcance, solo los del componente que se mueve
  out.push(...centerlinePrims(doc, P, axes));
  out.push(...markAxisPrims(doc, axes));
  for (const [id, c] of Object.entries(doc.circles)) {
    out.push({ id, type: 'circle', c_id: c.c, radius: pos?.circles?.[id] ?? c.r });
    if (c.de3d) out.push({ id: `${id}_r`, type: 'circle_radius', c_id: id, radius: c.r }); // el aro de otra pieza (aristas3d.js): su radio no se ajusta
  }
  for (const [id, a] of Object.entries(doc.arcs)) {
    if (F?.idleArcs.has(id)) continue;
    const { a0, sweep } = arcSweepOf(P(a.c), P(a.a), P(a.b));
    out.push({ id, type: 'arc', c_id: a.c, start_id: a.a, end_id: a.b, radius: pos?.arcs?.[id] ?? a.r, start_angle: a0, end_angle: a0 + sweep });
    out.push({ id: `${id}_rules`, type: 'arc_rules', a_id: id });
  }
  let ell = nativeEllipses(doc);
  if (F?.idleEll?.size) ell = new Set([...ell].filter((id) => !F.idleEll.has(id))); // copias fieles: sus puntos son seguidores
  if (ell.size) out.push(...nativeEllipsePrims(doc, pos, ell));
  const fixedOf = (i) => !!doc.pts[i]?.fixed || isMark(doc, i) || !!F?.map.has(i);
  for (const [id, k] of Object.entries(doc.cons)) if (!F?.skip.has(id) && !(F?.scope && !k.ref && !F.scope.conIn(id)) && !(!k.ref && trivialFixed(doc, k, fixedOf))) out.push(...conPrims(doc, id, k));
  if (F?.gearPrims) out.push(...F.gearPrims);
  if (F?.stopPrims) for (const s of F.stopPrims) if (!F.scope || F.scope.conIn(s.cid)) out.push(...s.prims);
  if (extra) out.push(...extra);
  return out;
}

// ---------------------------------------------------------------- relacion de engranaje (GEAR)
// { t: 'GEAR', refs: [lineaA, lineaB], ratio, a0: [aA0, aB0], cur: [aA, aB] }  =>  (aB - aB0) = ratio * (aA - aA0)
// Cada engranaje (o rueda, o polea) se representa por una linea rigida con su cuerpo; su angulo es la direccion a -> b. Los
// angulos se llevan sin limite (varias vueltas): cur guarda el ultimo, y cada resolucion toma el equivalente mas cercano.
// PlaneGCS no sirve para ligar los dos angulos como incognitas (su restriccion «proportional» ignora la razon cuando ambos
// parametros son libres), asi que se hace como una cota conductora: en cada resolucion un engranaje es el MAESTRO (el que se
// arrastra, o el primero) y su angulo se fija; el de los demas sale de la razon y tambien se fija. Con el angulo fijo el cuerpo
// gira rigido (sus puntos estan amarrados al centro). El valor del maestro arrastrado sale del raton: es el angulo del raton
// alrededor del centro, sin objetivo suave ni vueltas de formula.
const TWO_PI = 2 * Math.PI;
const wrapPi = (x) => x - TWO_PI * Math.round(x / TWO_PI);
const nearAng = (a, ref) => ref + wrapPi(a - ref);
const lineDir = (doc, lid) => { const l = doc.lines[lid], a = doc.pts[l.a], b = doc.pts[l.b]; return Math.atan2(b.y - a.y, b.x - a.x); };
const gearRelIds = (doc) => structural(doc, 'gearIds', () => Object.keys(doc.cons).filter((id) => relOk(doc, doc.cons[id])));
const gearRels = (doc) => gearRelIds(doc).map((id) => doc.cons[id]);
// RACK (rueda y cremallera, o rueda que rueda sin deslizar): { t: 'RACK', refs: [lineaDeLaRueda, puntoQ, lineaCremallera], ratio }
// El avance s de Q a lo largo de la cremallera (de su extremo a hacia b) cambia ratio veces lo que gira la linea de la rueda:
// ds = ratio * dtheta. En una rueda que rueda por el suelo, Q es su centro y ratio = -radio (avanza hacia +x girando en sentido horario).
const relOk = (doc, k) => {
  if ((k.t !== 'GEAR' && k.t !== 'RACK') || k.ref || !Number.isFinite(k.ratio) || k.ratio === 0) return false;
  if (k.t === 'GEAR') return k.refs.length === 2 && !!doc.lines[k.refs[0]] && !!doc.lines[k.refs[1]] && k.refs[0] !== k.refs[1];
  if (k.refs.length !== 3 || !doc.lines[k.refs[0]] || !doc.pts[k.refs[1]] || !doc.lines[k.refs[2]] || k.refs[0] === k.refs[2]) return false;
  const r = doc.lines[k.refs[2]], a = doc.pts[r.a], b = doc.pts[r.b];
  return Math.hypot(b.x - a.x, b.y - a.y) > 1e-9;
};

// Cuerpos: puntos que se mueven juntos (unidos por alguna restriccion o forma) sin pasar por puntos fijos.
const bodies = (doc) => structural(doc, 'bodies', () => bodiesRaw(doc), true);
function bodiesRaw(doc) {
  const par = new Map();
  const find = (x) => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  const movable = (id) => doc.pts[id] && !doc.pts[id].fixed && !isMark(doc, id);
  const join = (ids) => {
    let first = null;
    for (const id of ids) {
      if (!movable(id)) continue;
      if (!par.has(id)) par.set(id, id);
      if (first === null) first = id; else { const a = find(first), b = find(id); if (a !== b) par.set(a, b); }
    }
  };
  const ptsOf = (r) => {
    if (r in doc.pts) return [r];
    if (r in doc.lines) return [doc.lines[r].a, doc.lines[r].b];
    if (r in doc.circles) return [doc.circles[r].c];
    if (r in doc.arcs) { const a = doc.arcs[r]; return [a.c, a.a, a.b]; }
    if (doc.splines?.[r]) return doc.splines[r].pts;
    if (doc.ellipses?.[r]) { const e = doc.ellipses[r]; return [e.c, e.a, e.b, e.p1, e.p2].filter(Boolean); }
    return [];
  };
  for (const k of Object.values(doc.cons)) if (!k.ref && k.t !== 'GEAR' && k.t !== 'RACK') join(k.refs.flatMap(ptsOf));
  for (const l of Object.values(doc.lines)) join([l.a, l.b]);
  for (const a of Object.values(doc.arcs)) join([a.c, a.a, a.b]);
  for (const sp of Object.values(doc.splines || {})) join(sp.pts);
  return { of: (id) => (par.has(id) ? find(id) : null) };
}

// Plan de una resolucion: angulos fijos para las lineas de los engranajes y avances fijos para los puntos de las cremalleras, y los
// destinos del raton que ya no hacen falta. Los nodos son giros (una linea rigida con su rueda) y avances (un punto que se
// desplaza a lo largo de una cremallera); las relaciones ligan el CAMBIO de uno con el del otro.
function gearPlan(doc, targets) {
  const rels = gearRels(doc);
  if (!rels.length) return { targets, prims: [], items: [] };
  // Se propaga el CAMBIO desde la postura actual, no el angulo absoluto: un engranaje que esta en dos relaciones (un tren A-B,
  // B-C, C-D) tendria constantes a0 en vueltas distintas (-180 en una, 180 en otra) y el angulo compuesto saldria desfasado en
  // multiplos de 360 por la razon (la rueda D quedaba 180 grados fuera). Con el cambio no hay ramas que mezclar.
  const nodes = new Map(); // clave -> { kind: 'ang' | 'tr', id, rels: [], meas | pos, u }
  const node = (key, make) => { if (!nodes.has(key)) nodes.set(key, { ...make(), rels: [] }); return nodes.get(key); };
  const links = []; // { k, a, b }: cambio de b = ratio * cambio de a
  for (const k of rels) {
    const A = node('L:' + k.refs[0], () => ({ kind: 'ang', id: k.refs[0], meas: lineDir(doc, k.refs[0]) }));
    let B;
    if (k.t === 'GEAR') B = node('L:' + k.refs[1], () => ({ kind: 'ang', id: k.refs[1], meas: lineDir(doc, k.refs[1]) }));
    else {
      const r = doc.lines[k.refs[2]], a = doc.pts[r.a], b = doc.pts[r.b], len = Math.hypot(b.x - a.x, b.y - a.y), q = doc.pts[k.refs[1]];
      B = node('T:' + k.refs[1], () => ({ kind: 'tr', id: k.refs[1], pos: { x: q.x, y: q.y }, u: { x: (b.x - a.x) / len, y: (b.y - a.y) / len } }));
    }
    A.rels.push({ k, to: B, r: k.ratio }); B.rels.push({ k, to: A, r: 1 / k.ratio });
    links.push({ k, a: A, b: B });
  }
  const bod = targets.length ? bodies(doc) : null;
  const delta = new Map(), drop = new Set();
  const pivotOf = (lid) => structural(doc, 'pivot:' + lid, () => pivotRaw(lid), true);
  const pivotRaw = (lid) => { // extremo de la linea que es un punto fijo o esta ligado a uno por una coincidencia: el centro de giro
    // (una simple coincidencia de posiciones no cuenta: una rueda que rueda puede pasar por donde hay un punto fijo)
    const l = doc.lines[lid];
    for (const id of [l.a, l.b]) {
      if (doc.pts[id].fixed) return id;
      for (const k of Object.values(doc.cons)) if (k.t === 'COI' && !k.ref && k.refs.includes(id) && k.refs.some((x) => x !== id && doc.pts[x]?.fixed)) return id;
    }
    return null;
  };
  const seen = new Set();
  for (const n0 of nodes.values()) {
    if (seen.has(n0)) continue;
    // componente de nodos ligados por relaciones
    const comp = [], stack = [n0]; seen.add(n0);
    while (stack.length) { const x = stack.pop(); comp.push(x); for (const e of x.rels) if (!seen.has(e.to)) { seen.add(e.to); stack.push(e.to); } }
    // maestro: primero una rueda que gira alrededor de un centro fijo y cuyo cuerpo contiene un punto arrastrado (su angulo sale del
    // raton); si no, un punto de avance cuyo cuerpo contiene el punto arrastrado (avanza lo que el raton, a lo largo de la cremallera);
    // si no, el primero, sin cambio
    let master = comp[0], d0 = 0, bodyKey = null;
    outer: for (const pass of ['ang', 'tr']) {
      for (const t of targets) {
        const key = bod.of(t.id);
        if (key === null) continue;
        const p = doc.pts[t.id];
        for (const nd of comp) {
          if (nd.kind !== pass) continue;
          if (nd.kind === 'ang') {
            const l = doc.lines[nd.id];
            if (![l.a, l.b].some((id) => bod.of(id) === key)) continue;
            const cid = pivotOf(nd.id);
            if (cid === null) continue;
            const c = doc.pts[cid];
            if (Math.hypot(p.x - c.x, p.y - c.y) < 1e-9 || Math.hypot(t.x - c.x, t.y - c.y) < 1e-9) continue;
            const off = Math.atan2(p.y - c.y, p.x - c.x) - nd.meas; // posicion del punto respecto a la linea (rigido)
            master = nd; d0 = wrapPi(Math.atan2(t.y - c.y, t.x - c.x) - off - nd.meas); bodyKey = key;
          } else {
            if (bod.of(nd.id) !== key) continue;
            master = nd; d0 = (t.x - p.x) * nd.u.x + (t.y - p.y) * nd.u.y; bodyKey = key;
          }
          break outer;
        }
      }
    }
    // sin raton: si una linea del tren la manda una direccion (AZ: un actuador rotatorio en la simulacion, o una cota de direccion), esa
    // es la maestra y los demas giran con la razon; si no, el angulo fijo de las relaciones (el actual) chocaba con el del actuador
    if (bodyKey === null) {
      outerAz: for (const nd of comp) {
        if (nd.kind !== 'ang') continue;
        const l = doc.lines[nd.id];
        for (const k of Object.values(doc.cons)) {
          if (k.t !== 'AZ' || k.ref || !Number.isFinite(k.v)) continue;
          const az = k.refs[0] === l.a && k.refs[1] === l.b ? (k.v * Math.PI) / 180 : k.refs[0] === l.b && k.refs[1] === l.a ? (k.v * Math.PI) / 180 + Math.PI : null;
          if (az !== null) { master = nd; d0 = wrapPi(az - nd.meas); break outerAz; }
        }
      }
    }
    delta.set(master, d0);
    const queue = [master];
    while (queue.length) {
      const x = queue.shift();
      for (const e of x.rels) if (!delta.has(e.to)) { delta.set(e.to, e.r * delta.get(x)); queue.push(e.to); }
    }
    if (bodyKey !== null) for (const t of targets) if (bod.of(t.id) === bodyKey) drop.add(t.id);
  }
  const prims = [], items = []; // items: las mismas primitivas con los puntos que las anclan (para filtrar por alcance)
  for (const [nd, dv] of delta) {
    if (nd.kind === 'ang') { const l = doc.lines[nd.id], pr = { id: `__gr:${nd.id}`, type: 'p2p_angle', p1_id: l.a, p2_id: l.b, angle: wrapPi(nd.meas + dv) }; prims.push(pr); items.push({ pids: [l.a, l.b], prims: [pr] }); }
    else {
      const a = { id: `__rt:${nd.id}`, type: 'point', x: nd.pos.x + dv * nd.u.x, y: nd.pos.y + dv * nd.u.y, fixed: true }, b = { id: `__rc:${nd.id}`, type: 'p2p_coincident', p1_id: nd.id, p2_id: `__rt:${nd.id}` };
      prims.push(a, b); items.push({ pids: [nd.id], prims: [a, b] });
    }
  }
  return { targets: targets.filter((t) => !drop.has(t.id)), prims, items };
}
// Tras resolver: el angulo continuo de cada relacion sigue a la geometria.
function trackGears(doc) {
  for (const k of gearRels(doc)) if (k.t === 'GEAR') k.cur = k.refs.map((lid, i) => nearAng(lineDir(doc, lid), Array.isArray(k.cur) && Number.isFinite(k.cur[i]) ? k.cur[i] : lineDir(doc, lid)));
}
// Datos de una relacion nueva con la postura actual como punto de partida.
// Rueda y cremallera: lineaRueda es una linea rigida con la rueda, q el punto que avanza (el centro de una rueda que rueda, o un
// punto de la cremallera) y lineaCremallera la direccion del avance.
export function makeRack(doc, wheelLine, pointQ, rackLine, ratio) { return { t: 'RACK', refs: [wheelLine, pointQ, rackLine], ratio }; }
// El punto que avanza solo tiene sentido si es el centro de una rueda que rueda sobre la cremallera (a |ratio| = radio de ella) o un punto
// de la propia cremallera (a 0): un punto del borde no avanza a ritmo uniforme y el sistema queda imposible. Devuelve el punto valido (si el
// elegido es un extremo de la linea de la rueda y su otro extremo si lo es, se usa ese: era el centro) o el error con la distancia medida.
export function checkRack(doc, wheelLine, q, rackLine, ratio) {
  const rl = doc.lines[rackLine], a = doc.pts[rl.a], b = doc.pts[rl.b], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const dist = (id) => { const p = doc.pts[id]; return Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / len; };
  const tol = Math.max(1e-6, 1e-3 * Math.abs(ratio)), good = (id) => dist(id) < tol || Math.abs(dist(id) - Math.abs(ratio)) < tol;
  if (good(q)) return { ok: true, q };
  const wl = doc.lines[wheelLine], other = wl.a === q ? wl.b : wl.b === q ? wl.a : null;
  if (other && good(other)) return { ok: true, q: other, changed: true };
  return { ok: false, dist: dist(q) };
}
export function makeGear(doc, lineA, lineB, ratio) {
  const a = lineDir(doc, lineA), b = lineDir(doc, lineB);
  return { t: 'GEAR', refs: [lineA, lineB], ratio, a0: [a, b], cur: [a, b] };
}
// Cambia la razon de una relacion que ya existe (doble toque sobre su etiqueta G o Cr). Como al crearla, la postura de ese momento pasa a ser
// el punto de partida (si no, el dibujo saltaria a la postura que corresponde a la razon nueva). En una cremallera el punto que avanza tiene que
// seguir siendo valido con la razon nueva (checkRack). No toca k si falla: { ok: false, dist } o { ok: false, bad: true }.
export function retuneRel(doc, k, ratio) {
  if (!k || (k.t !== 'GEAR' && k.t !== 'RACK') || !Number.isFinite(ratio) || ratio === 0) return { ok: false, bad: true };
  if (k.t === 'GEAR') {
    if (!relOk(doc, { ...k, ratio })) return { ok: false, bad: true };
    const g = makeGear(doc, k.refs[0], k.refs[1], ratio);
    k.ratio = ratio; k.a0 = g.a0; k.cur = g.cur;
    return { ok: true };
  }
  if (!relOk(doc, { ...k, ratio })) return { ok: false, bad: true };
  const chk = checkRack(doc, k.refs[0], k.refs[1], k.refs[2], ratio);
  if (!chk.ok) return chk;
  k.ratio = ratio; k.refs[1] = chk.q;
  return { ok: true, q: chk.q, changed: !!chk.changed };
}
// Como se aplica una razon que viene de una formula (params.js la reevalua al cambiar las variables). En un engranaje, la postura de ese momento pasa a ser el
// punto de partida (retuneRel). En una cremallera solo cambia la razon: el punto que avanza se valida al terminar de resolver, cuando la geometria ya siguio a las variables.
setRatioApply((doc, k, val) => {
  if (k.t === 'GEAR') return retuneRel(doc, k, val);
  if (!Number.isFinite(val) || val === 0) return { ok: false, bad: true };
  k.ratio = val; return { ok: true };
});
// La razon como se escribe: «7/3» si es una fraccion sencilla (denominador hasta 100), si no el numero.
export function ratioText(x) {
  if (!Number.isFinite(x)) return String(x);
  for (let q = 1; q <= 100; q++) { const p = Math.round(x * q); if (p !== 0 && Math.abs(x - p / q) < 1e-9 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`; }
  return String(Math.round(x * 1e10) / 1e10);
}

// ---------------------------------------------------------------- relaciones finitas
// Una relacion con k.finite = true solo vale mientras su punto de contacto cae dentro de los limites graficos de los elementos (el
// segmento entre sus extremos, el barrido del arco). Fuera de ellos deja de existir: no se manda al solver y los elementos quedan
// libres. Para el solver las lineas y los circulos son infinitos, asi que sin esto una tangencia con un segmento que no se ve en
// contacto seguiria tirando de la geometria. Se decide con la postura actual antes de resolver y se repite si al resolver cambia.
export const FINITE_TYPES = ['PONL', 'PONC', 'TANLC', 'TANCC'];
const finiteIds = (doc) => structural(doc, 'finIds', () => Object.keys(doc.cons).filter((id) => doc.cons[id].finite && !doc.cons[id].ref && FINITE_TYPES.includes(doc.cons[id].t)));
// Estado de una relacion finita con la postura actual: { inside, gap, tol }.
//  inside: el punto de contacto cae dentro de los limites graficos (el segmento, el barrido del arco)
//  gap: separacion con signo entre los elementos (0 = se tocan); cambia de signo al atravesarse
//  tol: separacion maxima para considerar que se tocan (graficamente en contacto)
// Con k.stop («tope en bordes») devuelve ademas stop(id): las primitivas que sustituyen a la relacion cuando el contacto se sale por un
// borde, para que el elemento se detenga ahi (el punto en el extremo, el extremo del segmento o del arco sobre el otro elemento).
function finiteState(doc, k, eps = 1e-6) {
  const P = (id) => doc.pts[id];
  const near = (id, p) => { const a = doc.arcs[id], A = P(a.a), B = P(a.b); return Math.hypot(p.x - A.x, p.y - A.y) <= Math.hypot(p.x - B.x, p.y - B.y) ? a.a : a.b; }; // extremo del arco mas cercano a p
  const onElem = (cid, p, id) => [id in doc.arcs ? { id: `${cid}_stop`, type: 'point_on_arc', p_id: p, a_id: id } : { id: `${cid}_stop`, type: 'point_on_circle', p_id: p, c_id: id }];
  const coi = (cid, p, q) => [{ id: `${cid}_stop`, type: 'p2p_coincident', p1_id: p, p2_id: q }];
  const centerOf = (id) => P((doc.circles[id] || doc.arcs[id]).c);
  const radiusOf = (id) => (id in doc.circles ? doc.circles[id].r : Math.hypot(P(doc.arcs[id].a).x - P(doc.arcs[id].c).x, P(doc.arcs[id].a).y - P(doc.arcs[id].c).y));
  const onCurve = (id, p) => { // un circulo entero siempre; un arco, solo dentro de su barrido
    const a = doc.arcs[id];
    if (!a) return true;
    const sw = arcSweepOf(P(a.c), P(a.a), P(a.b));
    return inSweep(P(a.c), sw.a0, sw.sweep, p, eps);
  };
  switch (k.t) {
    case 'PONL': { // punto sobre segmento: esta sobre el cuando su distancia a la recta es ~0 y su pie cae entre los extremos
      const p = P(k.refs[0]), l = doc.lines[k.refs[1]], a = P(l.a), b = P(l.b), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L * L);
      return { inside: t >= -eps && t <= 1 + eps, gap: ((p.x - a.x) * dy - (p.y - a.y) * dx) / L, tol: 1e-3 * L, stop: (cid) => coi(cid, k.refs[0], t < 0 ? l.a : l.b) };
    }
    case 'PONC': {
      const p = P(k.refs[0]), c = centerOf(k.refs[1]), r = radiusOf(k.refs[1]);
      return { inside: onCurve(k.refs[1], p), gap: Math.hypot(p.x - c.x, p.y - c.y) - r, tol: 1e-3 * r, stop: (cid) => (k.refs[1] in doc.arcs ? coi(cid, k.refs[0], near(k.refs[1], p)) : []) };
    }
    case 'TANLC': {
      const [lid, cid] = k.refs, c = centerOf(cid), r = radiusOf(cid), l = doc.lines[lid], a = P(l.a), b = P(l.b), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      const t = ((c.x - a.x) * dx + (c.y - a.y) * dy) / (L * L); // pie de la perpendicular desde el centro: el punto de contacto
      const sd = Math.abs(((c.x - a.x) * dy - (c.y - a.y) * dx) / L);
      const q = { x: a.x + t * dx, y: a.y + t * dy };
      return {
        inside: t >= -eps && t <= 1 + eps && onCurve(cid, q), gap: sd - r, tol: 1e-3 * Math.max(r, 1e-9),
        // contacto fuera del segmento: el extremo del segmento se apoya en el circulo o arco; fuera del arco: su extremo se apoya en la linea
        stop: (sid) => (t < -eps || t > 1 + eps ? onElem(sid, t < 0 ? l.a : l.b, cid) : [{ id: `${sid}_stop`, type: 'point_on_line_pl', p_id: near(cid, q), l_id: lid }]),
      };
    }
    case 'TANCC': {
      const [c1, c2] = k.refs, C1 = centerOf(c1), C2 = centerOf(c2), d = Math.hypot(C2.x - C1.x, C2.y - C1.y);
      if (d < 1e-12) return { inside: true, gap: 0, tol: 1 };
      const r1 = radiusOf(c1), r2 = radiusOf(c2), u = { x: (C2.x - C1.x) / d, y: (C2.y - C1.y) / d };
      const external = Math.abs(d - (r1 + r2)) <= Math.abs(d - Math.abs(r1 - r2));
      const s1 = external || r1 >= r2 ? 1 : -1, s2 = external ? -1 : r1 >= r2 ? 1 : -1; // lado del contacto en cada circulo
      const x1 = { x: C1.x + s1 * u.x * r1, y: C1.y + s1 * u.y * r1 }, x2 = { x: C2.x + s2 * u.x * r2, y: C2.y + s2 * u.y * r2 };
      return {
        inside: onCurve(c1, x1) && onCurve(c2, x2),
        gap: external ? d - (r1 + r2) : d - Math.abs(r1 - r2), tol: 1e-3 * (r1 + r2) / 2,
        // contacto fuera de un arco: el extremo de ese arco se apoya en el otro elemento
        stop: (sid) => (!onCurve(c1, x1) ? onElem(sid, near(c1, x1), c2) : onElem(sid, near(c2, x2), c1)),
      };
    }
    default: return { inside: true, gap: 0, tol: 1 };
  }
}
// Puntos que intervienen en una relacion finita (los que pueden moverse y por tanto "recorrer" el contacto en un paso).
function finitePts(doc, k) {
  const ptsOf = (r) => (r in doc.pts ? [r] : r in doc.lines ? [doc.lines[r].a, doc.lines[r].b] : r in doc.circles ? [doc.circles[r].c] : r in doc.arcs ? [doc.arcs[r].c, doc.arcs[r].a, doc.arcs[r].b] : []);
  return k.refs.flatMap(ptsOf);
}
// Separaciones y posiciones actuales de las relaciones finitas (para detectar que se atravesaron o se rozaron entre dos posturas).
function finiteGaps(doc) {
  const m = new Map();
  for (const id of finiteIds(doc)) {
    try { const k = doc.cons[id], st = finiteState(doc, k, finEps(k)); m.set(id, { gap: st.gap, on: st.inside && Math.abs(st.gap) <= st.tol, pos: finitePts(doc, k).map((q) => ({ id: q, x: doc.pts[q].x, y: doc.pts[q].y })) }); } catch { /* geometria incompleta */ }
  }
  return m;
}
// Ids de las relaciones finitas que ahora mismo no valen. Una relacion finita vale solo si los elementos se TOCAN graficamente: su punto de
// contacto cae dentro de los limites y la separacion es ~0 (o se atravesaron desde la postura anterior prev: entonces se activa y
// la resolucion los devuelve al contacto). Un punto que simplemente "se proyecta" sobre el segmento no vale: sin esto, un punto lejos
// de una ranura la seguiria con toda la cruz, y con varias ranuras a la vez las relaciones chocan entre si.
// Con k.stop («tope en bordes»), una relacion que estaba valiendo al empezar el paso y cuyo contacto se sale por un borde no se suelta: queda
// engranada como tope (out.stops: primitivas que detienen el elemento en el borde) hasta el siguiente paso. sticky: topes ya engranados
// en esta misma resolucion; se conservan (al llegar al borde el contacto vuelve a caer «dentro» y se soltaria, oscilando).
function finiteOff(doc, prev, sticky) {
  const out = new Set();
  out.stops = [];
  for (const id of finiteIds(doc)) {
    try {
      if (noLimit && noLimit.has(id)) continue; // dragToStops: se resuelve como relacion infinita y se mide aparte si se salio
      const k = doc.cons[id], st = finiteState(doc, k, finEps(k)), pv = prev && prev.get(id);
      const kept = sticky && sticky.stops.find((s) => s.cid === id);
      if (kept) { out.add(id); out.stops.push(kept); continue; }
      const crossed = !!pv && pv.gap * st.gap < 0;
      // en un paso discreto un contacto puede pasarse de largo o rozarse por menos de lo que se movio el punto: la tolerancia suma la
      // mitad de lo que se movio lo que interviene (si el perno entra de lado por la boca de una ranura, a 5 grados de paso queda a ~0,07 de la linea)
      const moved = pv ? Math.max(0, ...pv.pos.map((q) => Math.hypot(doc.pts[q.id].x - q.x, doc.pts[q.id].y - q.y))) : 0;
      const touching = Math.abs(st.gap) <= st.tol + 0.5 * moved;
      if (!(st.inside && (touching || crossed))) {
        out.add(id);
        if (k.stop && !st.inside && pv && pv.on && touching && st.stop) { const prims = st.stop(id); if (prims.length) out.stops.push({ cid: id, prims }); }
      }
    } catch { /* geometria incompleta: se deja valer */ }
  }
  return out;
}
const finEps = (k) => (k.stop ? 1e-4 : 1e-6); // con tope se tolera un poco mas: el elemento detenido en el borde puede quedar a ~1e-5 de el
// Arrastre con «tope en bordes». Un tope engranado es una restriccion dura: si lo que empuja al elemento tambien lo es (una cota con
// formula que sigue al arrastre), el paso que se pasaria del borde no tiene solucion y se rechaza entero, y el elemento se queda donde lo
// dejo el paso anterior, un poco antes del borde. Aqui el paso se resuelve con las relaciones con tope que estan valiendo tratadas como
// infinitas (siempre tiene solucion) y se mira si el contacto se salio; si se salio se busca por biseccion la fraccion del paso que lo deja
// justo en el borde. run(targets) resuelve un paso (solve o settle). exact: probar antes el paso normal (sin formulas reactivas el tope
// engranado si tiene solucion y deja el elemento exactamente en el borde).
let noLimit = null;
// Cuando un arrastre no tiene solucion: que relaciones lo causan. En copias del dibujo, quita grupos de relaciones y mira si el mismo destino
// ya resuelve; va partiendo por mitades (unas pocas pruebas, no una por relacion). Devuelve las relaciones que, quitadas solas, lo destraban
// (basta quitar una). Si solo lo destraba quitar varias a la vez, las devuelve con la marca .joint = true. No toca doc ni la sesion de cache;
// se corta a los maxMs para no congelar un dibujo grande.
export function failCulprits(doc, targets, maxMs = 1500) {
  const out = [];
  if (!g) return out;
  // Una cota de referencia solo mide. Las relaciones de una copia que se calcula de su fuente tampoco traban, y quitarlas volveria incognitas cientos de puntos (agota la memoria).
  const saved = session, t0 = Date.now(), copy = prepare(doc)?.skip, all = Object.keys(doc.cons).filter((id) => !doc.cons[id].ref && !copy?.has(id));
  const ok = (ids) => {
    const d = JSON.parse(JSON.stringify(doc));
    for (const id of ids) delete d.cons[id];
    return solve(d, targets).ok;
  };
  const find = (ids, res) => {
    if (ids.length === 1) { res.singles.push(ids[0]); return; }
    if (Date.now() - t0 > maxMs) return;
    const m = ids.length >> 1, A = ids.slice(0, m), B = ids.slice(m), okA = ok(A), okB = ok(B);
    if (!okA && !okB) { res.joints.push(ids); return; } // hace falta quitar de ambas mitades
    if (okA) find(A, res);
    if (okB) find(B, res);
  };
  try {
    session = null;
    if (all.length && ok(all)) {
      const res = { singles: [], joints: [] };
      find(all, res);
      if (res.singles.length) out.push(...res.singles);
      else if (res.joints.length) { out.push(...res.joints[0]); out.joint = true; }
    }
  } finally { session = saved; }
  return out;
}
// Por que no se mueve lo que se arrastra, sirva o no el dibujo de mecanismo. Devuelve
//   null: puede moverse en otra direccion (un punto sobre una recta tirado de lado), o no se sabe
//   { pins }: puntos fijos que, sueltos (uno cada vez), lo dejan mover; vacio si no lo sujeta un punto fijo sino sus relaciones y cotas.
// El unico punto fijo de una pieza no se ofrece: soltarlo no le da movimiento, la deja suelta entera. Tampoco el centro de una rueda, si hay otro.
// rejected: el solver rechazo el arrastre (si no, resolvio y todo quedo donde estaba). No toca doc.
export function whyStuck(doc, targets, rejected = false, maxMs = 1000) {
  const tg = targets.filter((t) => doc.pts[t.id] && !doc.pts[t.id].fixed);
  if (!g || !tg.length) return null;
  const saved = session, t0 = Date.now(), skip = new Set(), centers = new Set(), fixed = (q) => !!doc.pts[q]?.fixed, late = () => Date.now() - t0 > maxMs;
  const want = (t) => Math.hypot(t.x - doc.pts[t.id].x, t.y - doc.pts[t.id].y);
  const moves = (d, to) => solve(d, to).ok && to.some((t) => want(t) > 0 && Math.hypot(d.pts[t.id].x - doc.pts[t.id].x, d.pts[t.id].y - doc.pts[t.id].y) > 0.05 * want(t));
  // el centro o el eje de una copia no se prueba: suelto, sus copias pasarian a ser incognitas y en un dibujo grande agotan la memoria
  for (const f of prepare(doc)?.map.values() || []) (f.kind === 'rot' ? [f.c] : [doc.lines[f.l].a, doc.lines[f.l].b]).forEach((q) => skip.add(q));
  const round = new Set(Object.values({ ...doc.circles, ...doc.arcs }).map((o) => o.c));
  for (const l of gearRels(doc).flatMap((k) => (k.t === 'GEAR' ? k.refs : [k.refs[0]]))) {
    // puntos fijos de cada extremo de la linea ligada: el mismo extremo o uno que coincide con el
    const ends = [doc.lines[l].a, doc.lines[l].b].map((e) => [e, ...Object.values(doc.cons).filter((k) => k.t === 'COI' && !k.ref && k.refs.includes(e)).flatMap((k) => k.refs)].filter(fixed)).filter((h) => h.length);
    for (const h of ends) if (ends.length === 1 || h.some((q) => round.has(q))) h.forEach((q) => centers.add(q)); // con los dos extremos fijos, el centro es el que lleva circulos; si no se sabe, se prueban los dos
  }
  // puntos fijos que tocan la pieza arrastrada (y las ligadas a ella por engranajes)
  const own = new Set(tg.map((t) => t.id)), near = new Set(), groups = [...Object.values(doc.cons).filter((k) => !k.ref).map((k) => k.refs.flatMap((r) => nodesOfRef(doc, r))), ...['lines', 'arcs', 'splines', 'ellipses'].flatMap((k) => Object.keys(doc[k] || {}).map((id) => nodesOfRef(doc, id)))];
  for (let grew = true; grew;) { grew = false; for (const ids of groups) if (ids.some((q) => own.has(q))) for (const q of ids) { if (fixed(q)) near.add(q); else if (!own.has(q)) { own.add(q); grew = true; } } }
  const ids = [...near].filter((q) => !skip.has(q)).sort((a, b) => centers.has(a) - centers.has(b)), pins = [];
  try {
    session = null;
    if (!rejected) for (const [c, s] of [[0, 1], [0, -1], [-1, 0]]) { // de lado y hacia atras
      if (moves(structuredClone(doc), tg.map((t) => { const p = doc.pts[t.id], x = t.x - p.x, y = t.y - p.y; return { id: t.id, x: p.x + c * x - s * y, y: p.y + s * x + c * y }; }))) return null;
      if (late()) return null;
    }
    if (near.size > 1) for (const id of ids) {
      if (late() || (pins.length && centers.has(id))) break;
      const d = structuredClone(doc); d.pts[id].fixed = false;
      if (moves(d, tg)) pins.push(id);
    }
  } finally { session = saved; }
  return { pins };
}
export function dragToStops(doc, targets, run, exact = true) {
  const ids = finiteIds(doc).filter((id) => { const k = doc.cons[id]; if (!k.stop) return false; try { const st = finiteState(doc, k, finEps(k)); return st.inside && Math.abs(st.gap) <= st.tol; } catch { return false; } });
  const live = targets.filter((t) => doc.pts[t.id]);
  if (!ids.length || !live.length || noLimit) return run(targets);
  const inside = () => ids.every((id) => { try { return finiteState(doc, doc.cons[id], finEps(doc.cons[id])).inside; } catch { return true; } });
  const restoreTo = (json) => { const o = JSON.parse(json); for (const k of Object.keys(doc)) delete doc[k]; Object.assign(doc, o); };
  const from = live.map((t) => ({ x: doc.pts[t.id].x, y: doc.pts[t.id].y }));
  const at = (f) => live.map((t, j) => ({ id: t.id, x: from[j].x + (t.x - from[j].x) * f, y: from[j].y + (t.y - from[j].y) * f }));
  let best = JSON.stringify(doc), r;
  const attempt = (tg) => { noLimit = new Set(ids); try { r = run(tg); } finally { noLimit = null; } if (r.ok && inside()) { best = JSON.stringify(doc); return true; } restoreTo(best); return false; };
  if (attempt(targets)) return r; // el paso entero cabe dentro de los limites
  if (exact) { const q = run(targets); if (q.ok) return q; restoreTo(best); }
  // precision: una decima de la tolerancia de contacto (1e-4 del largo del segmento o del radio), medida en lo que recorre lo arrastrado
  const span = Math.max(...live.map((t, j) => Math.hypot(t.x - from[j].x, t.y - from[j].y)));
  const tolAbs = 0.1 * Math.min(...ids.map((id) => { try { return finiteState(doc, doc.cons[id]).tol; } catch { return 1e-3; } }));
  if (!(span > tolAbs)) return { ok: false, conflicts: [], status: 0, stopped: true };
  let lo = 0, hi = 1, got = attempt(at(tolAbs / span)); // si ni el paso minimo cabe, ya esta en el borde
  if (got) lo = tolAbs / span;
  for (let i = 0; got && i < 24 && (hi - lo) * span > tolAbs; i++) {
    const f = (lo + hi) / 2;
    if (attempt(at(f))) lo = f; else hi = f;
  }
  return got ? { ok: true, conflicts: [], status: 0, stopped: true } : { ok: false, conflicts: [], status: 0, stopped: true };
}
export const heldPoints = (doc) => new Set([...(prepare(doc)?.map.keys() || []), ...Object.keys(doc.pts).filter((id) => doc.pts[id].fixed || isMark(doc, id))]); // los que el solver no mueve: fijos, marcas de referencia y seguidores (copias que se calculan de su fuente)
export const finiteInactive = (doc) => finiteOff(doc); // para dibujar atenuadas las que no valen
const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
// F con las relaciones apagadas omitidas
function withOff(F, off) {
  if (!off.size) return F;
  const G = F ? { ...F } : { order: [], skip: new Set(), map: new Map(), idleArcs: new Set() };
  G.skip = new Set([...G.skip, ...off]);
  if (off.stops?.length) G.stopPrims = off.stops;
  return G;
}

// ---------------------------------------------------------------- solo lo conectado al arrastre
// Al arrastrar, solo puede cambiar lo que esta conectado al punto arrastrado por restricciones o formas (sin pasar por puntos
// fijos). El resto del dibujo ya esta resuelto: si se manda al solver solo suma costo (medido: ~0,1 ms por relacion, aunque no
// tenga nada que ver con lo que se mueve). Se resuelve solo el componente conectado; lo demas queda fijo.
// Solo en sesion de arrastre con alcance (sin formulas que lean medidas) y sin elipses nativas.
const componentsOf = (doc) => structural(doc, 'comp', () => componentsRaw(doc), true);
function componentsRaw(doc) {
  const par = new Map();
  const find = (x) => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  const node = (id) => (id in doc.pts ? (doc.pts[id].fixed || isMark(doc, id) ? null : id) : id); // los fijos no conectan; las curvas si (su radio es una incognita)
  const nodesOf = (r) => nodesOfRef(doc, r);
  const join = (ids) => {
    let first = null;
    for (const raw of ids) {
      const id = node(raw);
      if (id === null || id === undefined) continue;
      if (!par.has(id)) par.set(id, id);
      if (first === null) first = id; else { const a = find(first), b = find(id); if (a !== b) par.set(a, b); }
    }
  };
  for (const k of Object.values(doc.cons)) if (!k.ref) join(k.refs.flatMap(nodesOf));
  for (const l of Object.values(doc.lines)) join([l.a, l.b]);
  for (const [id, a] of Object.entries(doc.arcs)) join([id, a.c, a.a, a.b]);
  for (const [id, c] of Object.entries(doc.circles)) join([id, c.c]);
  for (const [id, deps] of usedAxes(doc)) join([id, ...deps].flatMap(nodesOf)); // el eje se mueve con su geometria: sin esto quedaria fijo y la bloquearia
  for (const sp of Object.values(doc.splines || {})) join(sp.pts);
  for (const e of Object.values(doc.ellipses || {})) join([e.c, e.a, e.b, e.p1, e.p2].filter(Boolean));
  const conRoot = new Map();
  for (const [cid, k] of Object.entries(doc.cons)) {
    if (k.ref) continue;
    const r = k.refs.flatMap(nodesOf).map(node).find((x) => x !== null && x !== undefined && par.has(x));
    if (r !== undefined) conRoot.set(cid, find(r));
  }
  return { of: (id) => { const n = node(id); return n !== null && n !== undefined && par.has(n) ? find(n) : null; }, conRoot };
}
function scopeOf(doc, targets) {
  if (!liveSession(doc) || !session.scoped || !targets.length || nativeEllipses(doc).size) return null;
  const comp = componentsOf(doc), roots = new Set(), ids = new Set(targets.map((t) => t.id));
  for (const t of targets) { const r = comp.of(t.id); if (r !== null) roots.add(r); }
  return {
    has: (id) => ids.has(id) || (comp.of(id) !== null && roots.has(comp.of(id))),
    conIn: (cid) => roots.has(comp.conRoot.get(cid)),
  };
}
function liveSession(doc) { return !!session && session.ok && session.doc === doc; }

// ---------------------------------------------------------------- poda
// Al solver solo le llegan las primitivas que pueden influir en el resultado. Una linea, un circulo o un punto que
// ninguna restriccion toca no cambia nada (y los seguidores y los puntos fijos que nadie usa tampoco), pero cada
// primitiva cuesta al pasar por la frontera JS/WASM en cada resolucion, que en un dibujo grande es lo que mas pesa.
// Se conservan: las restricciones, lo que ellas mencionan (recursivamente), y los arcos con algun extremo movil (su regla
// mantiene a los extremos sobre la circunferencia).
const GEOM = new Set(['point', 'line', 'circle', 'arc']);
function refsOfPrim(p) {
  const out = [];
  for (const [k, v] of Object.entries(p)) {
    if (k === 'id') continue;
    if (k.endsWith('_id') && typeof v === 'string') out.push(v);
    else if (k.endsWith('_ids') && Array.isArray(v)) out.push(...v);
    else if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.o_id === 'string') out.push(v.o_id); // { o_id, prop }: distance, param1, param2...
  }
  return out;
}
function prunePrims(prims) {
  const geo = new Map(), roots = [];
  for (const p of prims) {
    if (p.type === 'param') continue;
    if (GEOM.has(p.type)) geo.set(p.id, p);
    else if (p.type === 'arc_rules') continue; // sigue a su arco
    else roots.push(p);
  }
  const point = (id) => geo.get(id);
  for (const p of geo.values()) { // arcos con algun extremo movil
    if (p.type !== 'arc') continue;
    if ([p.c_id, p.start_id, p.end_id].some((q) => point(q) && !point(q).fixed)) roots.push(p);
  }
  const need = new Set(), stack = [];
  const want = (id) => { if (!need.has(id)) { need.add(id); stack.push(id); } };
  for (const p of roots) { if (geo.has(p.id)) want(p.id); for (const r of refsOfPrim(p)) want(r); }
  while (stack.length) { const g = geo.get(stack.pop()); if (g) for (const r of refsOfPrim(g)) want(r); }
  const keep = (p) => p.type === 'param' || (p.type === 'arc_rules' ? need.has(p.a_id) : GEOM.has(p.type) ? need.has(p.id) : true);
  return prims.filter(keep);
}

// Tiempos acumulados (ms) de las tres partes de cada llamada al solver, para el medidor ?perf: pasar las primitivas a WASM,
// el calculo y leer el resultado.
export const perfStats = { push: 0, solve: 0, read: 0 };
function runSolve(prims) {
  if (dead) return abortResult();
  try { return runSolve0(prims); } catch (e) { if (isAbort(e)) return solverDied(e); throw e; }
}
function runSolve0(prims) {
  const t0 = performance.now();
  g.clear_data();
  const names = [];
  for (const p of prims) if (p.type === 'param') { g.push_sketch_param(p.name, p.value, !!p.fixed); names.push(p.name); }
  g.push_primitives_and_params(prims.filter((p) => p.type !== 'param'));
  const t1 = performance.now();
  const status = g.solve();
  g.apply_solution();
  const t2 = performance.now();
  const params = {};
  for (const n of names) params[n] = g.get_sketch_param_value(n);
  const conflicts = g.has_gcs_conflicting_constraints() ? g.get_gcs_conflicting_constraints() : [];
  const redundant = g.has_gcs_redundant_constraints() ? g.get_gcs_redundant_constraints() : [];
  const pts = {}, circles = {}, arcs = {}, ellipses = {}; // de las elipses, su semieje menor
  for (const p of g.sketch_index.get_primitives()) {
    if (p.type === 'point') pts[p.id] = { x: p.x, y: p.y };
    else if (p.type === 'circle') circles[p.id] = p.radius;
    else if (p.type === 'arc') arcs[p.id] = p.radius;
    else if (p.type === 'ellipse' || p.type === 'arc_of_ellipse') ellipses[p.id] = p.radmin;
  }
  const t3 = performance.now();
  perfStats.push += t1 - t0; perfStats.solve += t2 - t1; perfStats.read += t3 - t2;
  return { status, conflicts, redundant, pts, circles, arcs, ellipses, params, dof: g.gcs.dof() };
}

// Engranajes y cremalleras como ecuaciones, solo para contar libertades (al resolver, el giro lo impone gearPlan): cambio de B = razon * cambio de A.
function gearEquations(doc) {
  const out = [], done = new Set(), par = (name, value, fixed) => out.push({ type: 'param', name, value, fixed });
  const change = (key, value, prims) => { // parametro con lo que ha cambiado ese giro o avance; vale 0 en la postura actual
    if (!done.has(key)) { done.add(key); par('__gv' + key, value, false); par('__g0' + key, value, true); par('__gd' + key, 0, false); out.push(...prims('__gv' + key), { id: '__gc' + key, type: 'difference', param1: '__g0' + key, param2: '__gv' + key, difference: '__gd' + key }); }
    return '__gd' + key;
  };
  const turn = (l) => change(':' + l, lineDir(doc, l), (v) => [{ id: '__ga:' + l, type: 'p2p_angle', p1_id: doc.lines[l].a, p2_id: doc.lines[l].b, angle: v }]);
  gearRels(doc).forEach((k, i) => {
    let b;
    if (k.t === 'GEAR') b = turn(k.refs[1]);
    else { // avance de un punto: su distancia a una recta fija, perpendicular a la cremallera y lejos por detras
      const q = doc.pts[k.refs[1]], u = lineDir(doc, k.refs[2]), L = 1000, x = q.x - L * Math.cos(u), y = q.y - L * Math.sin(u), id = `:${k.refs[1]}|${k.refs[2]}`;
      b = change(id, L, (v) => [{ id: '__gp' + id, type: 'point', x, y, fixed: true }, { id: '__gq' + id, type: 'point', x: x - 100 * Math.sin(u), y: y + 100 * Math.cos(u), fixed: true },
        { id: '__gl' + id, type: 'line', p1_id: '__gp' + id, p2_id: '__gq' + id }, { id: '__gs' + id, type: 'p2l_distance', p_id: k.refs[1], l_id: '__gl' + id, distance: v }]);
    }
    // «proportional» de planegcs no usa la razon en su derivada, y al contar daria igual cual fuera: el punto (cambio de A, cambio de B) va sobre una recta con esa pendiente
    const a = turn(k.refs[0]), n = Math.hypot(1, k.ratio), x = 100 / n, y = (100 * k.ratio) / n, e = '__ge' + i;
    out.push({ id: e, type: 'point', x: 0, y: 0, fixed: false }, { id: e + 'p', type: 'point', x: -x, y: -y, fixed: true }, { id: e + 'q', type: 'point', x, y, fixed: true }, { id: e + 'l', type: 'line', p1_id: e + 'p', p2_id: e + 'q' },
      { id: e + 'o', type: 'point_on_line_pl', p_id: e, l_id: e + 'l' }, { id: e + 'x', type: 'equal', param1: { o_id: e, prop: 'x' }, param2: a }, { id: e + 'y', type: 'equal', param1: { o_id: e, prop: 'y' }, param2: b });
  });
  return out;
}
function dofOf(doc, any) { // any: el conteo vale aunque el solver no quede conforme (con el contorno sujeto en su sitio, el redondeo de una elipse le basta para quejarse)
  const F = withOff(prepare(doc), finiteOff(doc)) || { order: [], skip: new Set(), map: new Map(), idleArcs: new Set() };
  const r = solveLoop(doc, null, null, { ...F, gearPrims: gearEquations(doc) });
  return any ? (r.oom || !(r.dof >= 0) ? null : r.dof) : (r.status === 0 || r.status === 1) && !r.conflicts.length ? r.dof : null;
}
// Grados de libertad del contorno: cuantos movimientos independientes le quedan. Son los del dibujo entero menos los que quedan al sujetar el contorno
// (textos, ejes, constructivas...). contour: puntos del contorno; circles: sus circulos. Vale para la postura actual: en una posicion singular puede contar mal.
// null si no se pudo. Generador: cede entre las dos resoluciones, para no congelar la app.
export function* dofSteps(doc0, contour, circles) {
  if (!g) return null;
  const doc = structuredClone(doc0); // recien resuelto: el redondeo de unas coordenadas viejas puede pasar por una relacion mas
  if (!solveAll(doc, []).ok) return null;
  yield;
  const all = dofOf(doc);
  if (all === null) return null;
  yield;
  const F = prepare(doc), d = { ...doc, pts: { ...doc.pts }, cons: { ...doc.cons } }, pin = (id) => { if (d.pts[id] && !d.pts[id].fixed) d.pts[id] = { ...d.pts[id], fixed: true }; };
  const seen = new Map();
  for (let id of contour) {
    // de una copia se sujeta la fuente, y ademas dos copias por cada eje o centro que se pueda mover (moverlo tambien mueve el contorno)
    for (let i = 0; i < 50 && F?.map.has(id); i++) {
      const f = F.map.get(id), base = f.kind === 'rot' ? f.c : f.l, n = seen.get(base) || 0;
      if (n < 2 && !stillBase(doc, f)) { seen.set(base, n + 1); pin(id); }
      id = f.s;
    }
    pin(id);
  }
  for (const c of circles) d.cons['__r' + c] = { t: 'RAD', refs: [c], v: doc.circles[c].r };
  const rest = dofOf(d, true);
  return rest === null ? null : Math.max(0, all - rest);
}

// Marca de referencia: un punto con p.mark = id de una linea. El solver la trata como fija mientras resuelve; despues de cada
// resolucion se proyecta sobre su linea (que ya esta en su nueva posicion y orientacion). Asi la marca se desliza solo a lo
// largo de la linea, arrastrada por ella, y recuerda lo recorrido: la distancia de la marca a un punto de la linea acumula
// el camino, algo que ninguna cota que dependa solo de la posicion actual puede dar (rieles, ruedas, planimetros).
export const isMark = (doc, id) => { const p = doc.pts[id]; return !!(p && p.mark && doc.lines[p.mark] && doc.lines[p.mark].a !== id && doc.lines[p.mark].b !== id); };
export function projectMarks(doc) {
  for (const [id, p] of Object.entries(doc.pts)) {
    if (!isMark(doc, id)) continue;
    const l = doc.lines[p.mark], a = doc.pts[l.a], b = doc.pts[l.b];
    if (!a || !b) continue;
    const L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    if (L2 < 1e-18) continue;
    const s = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L2;
    p.x = a.x + s * (b.x - a.x); p.y = a.y + s * (b.y - a.y);
  }
}

// Referencia de una marca (mark0): su distancia con signo a lo largo de la linea, medida desde el extremo a. «Reiniciar» la
// devuelve ahi, sea cual sea la pose del mecanismo: asi la lectura vuelve a su valor de partida en cualquier lugar del dibujo.
function markDist(doc, id) {
  const p = doc.pts[id], l = doc.lines[p.mark], a = doc.pts[l.a], b = doc.pts[l.b], L = Math.hypot(b.x - a.x, b.y - a.y);
  return L < 1e-9 ? null : ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L;
}
export function setMarkRef(doc, id) {
  if (!isMark(doc, id)) return false;
  const d = markDist(doc, id);
  if (d === null) return false;
  doc.pts[id].mark0 = d;
  return true;
}
// Vuelve el punto una marca de la linea lid, con la posicion actual (proyectada sobre la linea) como referencia.
export function assignMark(doc, id, lid) {
  const p = doc.pts[id];
  p.mark = lid; p.fixed = false;
  projectMarks(doc);
  setMarkRef(doc, id);
}
export function ensureMarkRefs(doc) { // archivos hechos antes de que existiera la referencia: la de partida es donde estan al abrirlos
  for (const id of Object.keys(doc.pts)) if (isMark(doc, id) && doc.pts[id].mark0 === undefined) setMarkRef(doc, id);
}
// Devuelve las marcas (todas, o las de ids) a su referencia. Cuenta las que movio.
export function resetMarks(doc, ids) {
  let n = 0;
  for (const id of ids ?? Object.keys(doc.pts)) {
    if (!isMark(doc, id)) continue;
    const p = doc.pts[id];
    if (p.mark0 === undefined) { setMarkRef(doc, id); continue; }
    const l = doc.lines[p.mark], a = doc.pts[l.a], b = doc.pts[l.b], L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L < 1e-9) continue;
    p.x = a.x + ((b.x - a.x) / L) * p.mark0; p.y = a.y + ((b.y - a.y) / L) * p.mark0;
    n++;
  }
  return n;
}

// Colapso a longitud (o radio) cero: una linea que tenia longitud y la resolucion deja en nada pierde su direccion, y las restricciones
// que la leen (paralela, perpendicular, angulo, punto sobre ella…) quedan mal condicionadas sin avisar. Se rechaza la resolucion entera.
const COLLAPSE_EPS = 1e-4; // unidades del dibujo: por debajo es cero
let lastCollapse = null; // { ids, at } de la ultima resolucion rechazada por colapso
export const collapseRecent = (ms = 1500) => (lastCollapse && Date.now() - lastCollapse.at < ms ? lastCollapse.ids : null);
// ¿Alguna restriccion quiere que la linea mida cero (sus extremos coincidentes, o la distancia entre ellos 0)?
const wantsZero = (doc, a, b) => Object.values(doc.cons).some((k) => (k.t === 'COI' || (k.t === 'DIST' && !(Math.abs(k.v) > 0))) && k.refs.length === 2 && k.refs.includes(a) && k.refs.includes(b));
function collapsedOf(doc, res) {
  const out = [], P = (id) => res.pts[id] || doc.pts[id];
  for (const [id, l] of Object.entries(doc.lines)) {
    const a0 = doc.pts[l.a], b0 = doc.pts[l.b], a1 = P(l.a), b1 = P(l.b);
    if (!a0 || !b0 || !a1 || !b1) continue;
    const before = Math.hypot(b0.x - a0.x, b0.y - a0.y), after = Math.hypot(b1.x - a1.x, b1.y - a1.y);
    if (before > 10 * COLLAPSE_EPS && after < COLLAPSE_EPS && !wantsZero(doc, l.a, l.b)) out.push(id);
  }
  for (const [kind, set, rs] of [['circle', doc.circles, res.circles], ['arc', doc.arcs, res.arcs]]) {
    for (const [id, o] of Object.entries(set)) if (id in (rs || {}) && o.r > 10 * COLLAPSE_EPS && Math.abs(rs[id]) < COLLAPSE_EPS) out.push(id);
  }
  return out;
}
function commit(doc, res) {
  for (const [id, q] of Object.entries(res.pts)) {
    if (doc.pts[id] && !id.startsWith('__')) { doc.pts[id].x = q.x; doc.pts[id].y = q.y; }
  }
  for (const [id, r] of Object.entries(res.circles)) if (doc.circles[id]) doc.circles[id].r = r;
  for (const [id, r] of Object.entries(res.arcs)) if (doc.arcs[id]) doc.arcs[id].r = Math.abs(r);
  for (const [name, v] of Object.entries(res.params || {})) if (name.startsWith('__u:') && doc.cons[name.slice(4)]) doc.cons[name.slice(4)].u = v;
  for (const [sid, ts] of Object.entries(res.ts || {})) if (doc.splines[sid]) doc.splines[sid].ts = ts;
}

// Restricciones del documento que el solver reporta como redundantes: no agregan informacion (otras ya implican lo mismo)
// y, mientras existan, cada resolucion se hace dos veces y se diagnostica, lo que en un dibujo grande multiplica el
// costo. Solo cuenta una restriccion si TODAS sus primitivas salieron redundantes (si solo una parte lo es, quitarla
// quitaria algo que si restringe). No modifica doc. Devuelve los ids de doc.cons.
export function redundantCons(doc) {
  if (!g) return [];
  touchSession(doc);
  const F = withOff(prepare(doc), finiteOff(doc));
  const res = solveLoop(doc, null, null, F);
  const red = new Set(res.redundant || []);
  if (!red.size) return [];
  // las igualdades de radio que crea Dividir (chain) son estructurales: sin ellas los radios de los trozos quedan fijos. El solver
  // reparte la redundancia entre ellas y la cota de radio de esos trozos, asi que ninguna de las dos se ofrece quitar.
  const chained = new Set();
  for (const k of Object.values(doc.cons)) if (k.chain) for (const r of k.refs) chained.add(r);
  const out = [];
  for (const [id, k] of Object.entries(doc.cons)) {
    if (k.ref || k.chain) continue;
    if ((k.t === 'RAD' || k.t === 'EQR') && k.refs.some((r) => chained.has(r))) continue;
    const ids = conPrims(doc, id, k).map((q) => q.id);
    if (ids.length && ids.every((q) => red.has(q))) out.push(id);
  }
  // Una coincidencia puede ser ademas la que dice donde se tocan dos curvas tangentes (contactPoint): sin ella la tangencia ya no fija ese
  // punto y queda libre, aunque su propia ecuacion sobre. Esas solo se ofrecen si al quitarlas no aparece ningun grado de libertad.
  return out.filter((id) => {
    if (!CONTACT.has(doc.cons[id].t)) return true;
    const { [id]: gone, ...cons } = doc.cons, d = { ...doc, cons };
    const tan = Object.values(cons).filter((k) => (k.t === 'TANLC' || k.t === 'TANCC') && !k.ref && !k.finite);
    if (!tan.some((k) => contactPoint(doc, k) !== contactPoint(d, k))) return true;
    return solveLoop(d, null, null, withOff(prepare(d), finiteOff(d))).dof === res.dof;
  });
}
const CONTACT = new Set(['PONL', 'PONC', 'COI']);

// Lo que se acaba de agregar (ids de doc.cons) y el dibujo ya implicaba, porque el solver lo da por redundante: una cota pasa a ser
// de referencia (mide, no restringe) y una relacion se quita. Asi el dibujo no acumula redundantes, que obligan a resolver dos veces
// cada vez. Solo toca los ids dados. Devuelve { dims, rels } con lo que cambio.
export function absorbRedundantCons(doc, added) {
  const out = { dims: [], rels: [] };
  if (!added.length) return out;
  const red = new Set(redundantCons(doc));
  for (const id of added) {
    const k = doc.cons[id];
    if (!red.has(id) || !k || k.ref) continue;
    (DIM_TYPES.includes(k.t) && k.v !== undefined ? out.dims : out.rels).push(id);
  }
  for (const id of out.dims) { doc.cons[id].ref = true; delete doc.cons[id].expr; }
  for (const id of out.rels) delete doc.cons[id];
  if (out.rels.length) cleanup(doc);
  return out;
}

// ¿La restriccion ya se cumple con la geometria actual? Se prueba aislada: solo sus primitivas, libres, con la restriccion sola.
// Si ya se cumple el solver no mueve nada; si hay que mover un punto o un radio, no se cumplia. null si menciona algo que esta prueba no maneja.
function holds(doc, id) {
  const k = doc.cons[id];
  const sub = { ...doc, pts: {}, lines: {}, circles: {}, arcs: {}, cons: {}, texts: {}, hatches: {}, splines: {}, ellipses: {}, traces: {}, ops: {}, subs: doc.subs };
  const pt = (p) => { if (doc.pts[p]) sub.pts[p] = { ...doc.pts[p] }; };
  for (const r of k.refs) {
    if (doc.pts[r]) pt(r);
    else if (doc.lines[r]) { sub.lines[r] = doc.lines[r]; pt(doc.lines[r].a); pt(doc.lines[r].b); }
    else if (doc.circles[r]) { sub.circles[r] = { ...doc.circles[r] }; pt(doc.circles[r].c); }
    else if (doc.arcs[r]) { const a = doc.arcs[r]; sub.arcs[r] = { ...a }; pt(a.c); pt(a.a); pt(a.b); }
    else return null;
  }
  sub.cons[id] = { ...k };
  if (!solve(sub, []).ok) return false;
  const T = 1e-5;
  for (const [p, q] of Object.entries(sub.pts)) if (Math.hypot(q.x - doc.pts[p].x, q.y - doc.pts[p].y) > T) return false;
  for (const [c, o] of Object.entries(sub.circles)) if (Math.abs(o.r - doc.circles[c].r) > T) return false;
  for (const [c, o] of Object.entries(sub.arcs)) if (Math.abs(o.r - doc.arcs[c].r) > T) return false;
  return true;
}

// Restricciones que de verdad no caben con el resto, para un dibujo que no resuelve. El solver, al fallar, culpa a decenas de
// restricciones (el fallo contagia a las que dependen de las culpables), asi que su lista no sirve para señalar. Aqui: se quitan
// todas las señaladas, se resuelve el resto y se devuelven una a una: las que ya se cumplen con la geometria resultante se aceptan
// (no pueden contradecir nada: la geometria las satisface); las demas se prueban con una resolucion, y la que la rompe es culpable.
// No modifica doc. Devuelve { ids, pts, circles, arcs } (los ids culpables y la geometria que resulta sin ellos, que es la que sí resuelve:
// desde la guardada el solver a veces no converge), ids vacio si el dibujo resuelve, o null si no se pudo determinar.
export function contradictoryCons(doc) {
  if (!g) return dead ? null : { ids: [] };
  const work = JSON.parse(JSON.stringify(doc));
  const r0 = solve(work, []);
  if (r0.ok) return { ids: [] };
  const bad = new Set((r0.conflicts || []).map((c) => String(c).replace(/_b$/, '')));
  const all = Object.entries(work.cons).filter(([, k]) => !k.ref);
  // Primero solo las señaladas. A veces el solver culpa solo a las reglas internas de los arcos (a12_rules), que no son de nadie: entonces, o si
  // sin las señaladas tampoco resuelve, se prueban todas (las que ya se cumplen vuelven sin resolver, asi que quedan pocas por probar).
  const sets = [all.filter(([id, k]) => bad.has(id) || conPrims(work, id, k).some((q) => bad.has(q.id))), all].map((l) => l.map(([id]) => id));
  const saved = { ...work.cons };
  const cand = sets.find((ids) => {
    if (!ids.length) return false;
    for (const id of ids) delete work.cons[id];
    if (solve(work, []).ok) return true;
    for (const id of ids) work.cons[id] = saved[id];
    return false;
  });
  if (!cand) return null;
  const rest = [];
  for (const id of cand) { work.cons[id] = saved[id]; if (!holds(work, id)) { delete work.cons[id]; rest.push(id); } } // las que ya se cumplen vuelven sin resolver
  if (!solve(work, []).ok) return null;
  const isDim = (id) => DIM_TYPES.includes(saved[id].t);
  rest.sort((x, y) => isDim(x) - isDim(y)); // las cotas al final: ante una pareja que no cabe, se culpa a la cota (el valor que se puede cambiar)
  const out = [];
  for (const id of rest) {
    work.cons[id] = saved[id];
    if (!solve(work, []).ok) { delete work.cons[id]; out.push(id); }
  }
  if (!solve(work, []).ok) return null;
  const pick = (m, f) => Object.fromEntries(Object.entries(m || {}).map(([id, v]) => [id, f(v)]));
  return { ids: out, pts: pick(work.pts, (q) => [q.x, q.y]), circles: pick(work.circles, (c) => c.r), arcs: pick(work.arcs, (a) => a.r) };
}

// Copia de lo que una resolucion puede cambiar (lo que escribe commit y lo que siguen las marcas y los engranajes) para deshacer una pasada.
function takeSnap(doc) {
  const o = (m, f) => Object.fromEntries(Object.entries(m || {}).map(([id, v]) => [id, f(v)]));
  return { pts: o(doc.pts, (p) => [p.x, p.y]), circles: o(doc.circles, (c) => c.r), arcs: o(doc.arcs, (a) => a.r), splines: o(doc.splines, (s) => (s.ts ? s.ts.slice() : s.ts)), cons: o(doc.cons, (k) => ({ u: k.u, cur: Array.isArray(k.cur) ? k.cur.slice() : k.cur })) };
}
function restoreSnap(doc, s) {
  for (const [id, [x, y]] of Object.entries(s.pts)) if (doc.pts[id]) { doc.pts[id].x = x; doc.pts[id].y = y; }
  for (const [id, r] of Object.entries(s.circles)) if (doc.circles[id]) doc.circles[id].r = r;
  for (const [id, r] of Object.entries(s.arcs)) if (doc.arcs[id]) doc.arcs[id].r = r;
  for (const [id, ts] of Object.entries(s.splines)) if (doc.splines[id]) doc.splines[id].ts = ts;
  for (const [id, v] of Object.entries(s.cons)) if (doc.cons[id]) { const k = doc.cons[id]; if (v.u === undefined) delete k.u; else k.u = v.u; if (v.cur === undefined) delete k.cur; else k.cur = v.cur; }
}
// Resuelve el documento. targets (opcional): [{id,x,y}] puntos que el usuario arrastra;
// se atraen con una restriccion debil y luego se resuelve sin ella para que el
// resultado sea siempre factible. No modifica doc si falla.
let lastFail = null; // { at, status, conflicts, oom, collapse } de la ultima resolucion fallida, para el registro de fallos (faillog.js)
export const takeLastFail = (ms = 3000) => { const f = lastFail && Date.now() - lastFail.at < ms ? lastFail : null; lastFail = null; return f; };
export function solve(doc, targets = []) {
  const r = solveAll(doc, targets);
  if (!r.ok) lastFail = { at: Date.now(), status: r.status, conflicts: r.conflicts, oom: r.oom, collapse: r.collapse };
  return r;
}
function solveAll(doc, targets) {
  if (!g) return dead ? { ok: false, conflicts: [], status: 99, oom: true } : { ok: true, conflicts: [] };
  lastCollapse = null;
  syncFollowers(doc);
  touchSession(doc);
  const G = gearPlan(doc, targets); // con el punto que se arrastra, no con su fuente: el giro de la rueda es el del raton
  const F0 = release(doc, prepare(doc), G.targets);
  const tg0 = retarget(doc, F0, targets);
  G.targets = retarget(doc, F0, G.targets);
  const S = scopeOf(doc, tg0);
  const gap0 = finiteIds(doc).length ? finiteGaps(doc) : null; // separaciones al empezar: sirven para detectar que se atraveso un contacto en este paso
  const snap = gap0 ? takeSnap(doc) : null;
  let off = finiteOff(doc), r;
  for (let it = 0; it < 3; it++) { // si al resolver cambia que relaciones finitas valen, se resuelve de nuevo con el conjunto nuevo
    r = solveCore(doc, F0, G.targets, G, S, off, it > 0);
    if (!r.ok) { if (it > 0 && snap) restoreSnap(doc, snap); break; } // una repeticion que falla (p. ej. un tope que no cabe con las demas restricciones) deja el dibujo como estaba, no con la pasada anterior
    const off2 = finiteOff(doc, gap0, off);
    if (sameSet(off, off2)) break;
    off = off2;
  }
  return r;
}
// Ids de las primitivas que la solucion no cumple, aunque el solver haya respondido que resolvio (residual.js).
// more: las que no se mandaron por quedar fuera del alcance del arrastre, y que igual deben cumplirse (los giros de un tren con una rueda fija).
function brokenPrims(doc, res, more) {
  const sent = res.sent || [], has = new Set(sent.map((p) => p.id)), P = (id) => res.pts[id] || doc.pts[id];
  const splineDir = (id, u) => { const bs = curveOf(doc, id.slice(5), P, res.ts || {}), t = bs && Number.isFinite(u) ? bsplineTangent(bs, u) : null; return t ? Math.atan2(t.y, t.x) : null; };
  const all = more.length ? [...sent, ...more.filter((p) => !has.has(p.id))] : sent;
  // un giro impuesto (__gr, __rc) es exacto o esta trabado: con mas holgura, un engranaje trabado avanzaria de a poco en cada paso del arrastre
  return residuals(doc, all, res, splineDir, BROKEN_TOL / 10).filter((r) => !(r.e <= BROKEN_TOL) || r.p.id.startsWith('__gr:') || r.p.id.startsWith('__rc:')).map((r) => r.p.id);
}
function solveCore(doc, F0, targets, G, S, off, refine) {
  let F = F0 ? { ...F0 } : null;
  // en las repeticiones, un destino que el punto ya alcanzo no se usa: con el punto justo encima, la atraccion de distancia cero se indefine
  if (refine) targets = targets.filter((t) => !doc.pts[t.id] || Math.hypot(t.x - doc.pts[t.id].x, t.y - doc.pts[t.id].y) > 1e-7);
  if (off.size) F = withOff(F, off);
  if (S) { F ||= { order: [], skip: new Set(), map: new Map(), idleArcs: new Set() }; F.scope = S; }
  const gearPrims = G.items.filter((it) => !S || it.pids.some((id) => S.has(id))).flatMap((it) => it.prims);
  if (gearPrims.length) { F ||= { order: [], skip: new Set(), map: new Map(), idleArcs: new Set() }; F.gearPrims = gearPrims; }
  if (S) { // los arcos fuera del alcance (sus extremos quedan fijos) no hacen falta: solo sumarian reglas redundantes
    F.idleArcs = new Set(F.idleArcs);
    for (const [id, a] of Object.entries(doc.arcs)) if (!S.has(id) && ![a.c, a.a, a.b].some((q) => S.has(q))) F.idleArcs.add(id);
  }
  let pos = null;
  const live = targets.filter((t) => doc.pts[t.id] && !doc.pts[t.id].fixed && !isMark(doc, t.id));
  if (live.length) {
    const extra = [];
    live.forEach((t, i) => {
      extra.push({ id: `__t${i}`, type: 'point', x: t.x, y: t.y, fixed: true });
      extra.push({ id: `__d${i}`, type: 'p2p_distance', p1_id: t.id, p2_id: `__t${i}`, distance: 0, scale: 0.02 });
    });
    const r1 = solveLoop(doc, ellipseFlipStart(doc, live), extra, F);
    const u = {};
    for (const [name, v] of Object.entries(r1.params || {})) if (name.startsWith('__u:')) u[name.slice(4)] = v;
    pos = { pts: r1.pts, circles: r1.circles, arcs: r1.arcs, u };
  }
  const res = solveLoop(doc, pos, null, F);
  const broken = (res.status === 0 || res.status === 1) && !res.conflicts.length ? brokenPrims(doc, res, G.prims) : []; // antes de recolocar las copias: el solver las tuvo fijas donde estaban
  if (pos && F?.scope) { // con alcance se podan las primitivas sin restricciones: un punto libre (el ancla de un texto) solo esta en la 1.a pasada, la del destino
    for (const id of Object.keys(pos.pts)) if (!(id in res.pts)) res.pts[id] = pos.pts[id];
    for (const id of Object.keys(pos.circles || {})) if (!(id in res.circles)) res.circles[id] = pos.circles[id];
    for (const id of Object.keys(pos.arcs || {})) if (!(id in res.arcs)) res.arcs[id] = pos.arcs[id];
  }
  if (F) {
    applyFollowers(doc, F, (id) => doc.pts[id], res.pts);
    for (const id of F.idleArcs) { const a = doc.arcs[id], c = res.pts[a.c] || doc.pts[a.c], q = res.pts[a.a] || doc.pts[a.a]; res.arcs[id] = Math.hypot(q.x - c.x, q.y - c.y); }
  }
  const ok = (res.status === 0 || res.status === 1) && res.conflicts.length === 0 && (!hasSpl(doc) || splineResidual(doc, res) < 1e-3);
  if (ok && broken.length) return { ok: false, conflicts: broken.filter((id) => !id.startsWith('__')), status: res.status }; // se rechaza: el dibujo queda como estaba
  const bad = ok ? collapsedOf(doc, res) : [];
  if (bad.length) { lastCollapse = { ids: bad, at: Date.now() }; return { ok: false, conflicts: res.conflicts, status: res.status, collapse: bad }; } // se rechaza: el dibujo queda como estaba
  if (ok) { commit(doc, res); projectMarks(doc); updateCenterlines(doc); updateMarkAxes(doc); trackGears(doc); }
  return { ok, conflicts: res.conflicts, status: res.status, ...(res.oom ? { oom: true } : {}) };
}

// Como solve, pero si un salto grande del punto arrastrado hace perder el hilo al solver (puntos sobre circulos con
// otros enlaces), reintenta recorriendo el camino en tramos cortos: 4 y, si hace falta, 16. Si ninguno llega, doc queda
// como estaba. Sirve para arrastres rapidos de mecanismos con cotas que leen medidas.
export function solveSteps(doc, targets = []) {
  const r = solve(doc, targets);
  const live = targets.filter((t) => doc.pts[t.id] && !doc.pts[t.id].fixed && !isMark(doc, t.id));
  if (r.ok || !live.length) return r;
  const before = JSON.stringify(doc), from = live.map((t) => ({ x: doc.pts[t.id].x, y: doc.pts[t.id].y }));
  const restore = () => { const d = JSON.parse(before); for (const k of Object.keys(doc)) delete doc[k]; Object.assign(doc, d); };
  for (const n of [4, 16]) {
    let ok = true;
    for (let i = 1; i <= n && ok; i++) {
      const f = i / n;
      ok = solve(doc, live.map((t, j) => ({ id: t.id, x: from[j].x + (t.x - from[j].x) * f, y: from[j].y + (t.y - from[j].y) * f }))).ok;
    }
    if (ok) return { ok: true, conflicts: [], status: 0 };
    restore();
  }
  return r;
}

// Lo que mide ahora en el dibujo una cota conductora (en las unidades de k.v), o null si no se puede medir.
function measuredV(doc, k) {
  try {
    if (k.t === 'ANG') { const d = k.v - (angSector(doc, { ...k, ref: true }).A * 180) / Math.PI; return k.v - (d - 360 * Math.round(d / 360)); } // el equivalente mas cercano al valor pedido
    return ['DIST', 'DISTPL', 'RAD', 'DRAD'].includes(k.t) ? dimValue(doc, { ...k, ref: true }) : null;
  } catch { return null; }
}
// Resuelve con las cotas como estan y, si no se puede, las lleva por pasos desde lo que miden ahora hasta su valor: un salto grande de
// golpe hace que el solver pierda el hilo y culpe a restricciones que si caben. El ultimo paso usa los valores exactos, asi que un
// resultado ok cumple lo mismo que el directo. Si no llega, doc queda como estaba y se devuelve el fallo del intento directo.
// ms: tiempo tras el cual un tropiezo ya no se reintenta con pasos mas cortos (un valor imposible no debe congelar la app).
export function solveDims(doc, ms = 1500) {
  const r = solve(doc, []);
  if (r.ok || r.oom) return r;
  const mov = Object.entries(doc.cons).filter(([, k]) => !k.ref && k.v !== undefined).map(([id, k]) => ({ id, a: measuredV(doc, k), b: k.v }))
    .filter((m) => m.a !== null && Number.isFinite(m.a) && Math.abs(m.a - m.b) > 1e-6 * Math.max(1, Math.abs(m.b)));
  if (!mov.length) return r;
  const fallo = lastCollapse, before = JSON.stringify(doc), t0 = Date.now();
  let f = 0, h = 0.25;
  while (f < 1) {
    const g1 = Math.min(1, f + h);
    for (const m of mov) doc.cons[m.id].v = g1 === 1 ? m.b : m.a + (m.b - m.a) * g1;
    const q = solve(doc, []);
    if (q.ok) { f = g1; if (Date.now() - t0 > 4 * ms && f < 1) break; continue; }
    h /= 4;
    if (q.oom || h < 1e-3 || Date.now() - t0 > ms) break;
  }
  if (f >= 1) return { ok: true, conflicts: [], status: 0, steps: true };
  const d = JSON.parse(before); for (const k of Object.keys(doc)) delete doc[k]; Object.assign(doc, d);
  lastCollapse = fallo; // el aviso habla del intento directo
  return r;
}
// solveDims para settle, que resuelve varias veces: el tiempo de los pasos se reparte entre todas.
export function dimSolver(ms = 1500) {
  let left = ms;
  return (doc, targets = []) => {
    if (targets.length || left <= 0) return solve(doc, targets);
    const t = Date.now(), r = solveDims(doc, left);
    if (!r.ok) left -= Date.now() - t;
    return r;
  };
}

// Direccion (rad) que una restriccion nueva le pide a la linea id, o null.
function wantedDir(doc, k, id) {
  if (k.t === 'H' && k.refs.length === 1) return 0;
  if (k.t === 'V' && k.refs.length === 1) return Math.PI / 2;
  if (k.t !== 'PAR' && k.t !== 'PERP') return null;
  const o = doc.lines[k.refs[0] === id ? k.refs[1] : k.refs[0]]; if (!o) return null;
  return Math.atan2(doc.pts[o.b].y - doc.pts[o.a].y, doc.pts[o.b].x - doc.pts[o.a].x) + (k.t === 'PERP' ? Math.PI / 2 : 0);
}
// El solver no gira una linea para darle una direccion: acerca sus extremos por el camino corto, y si estaba perpendicular a lo pedido los junta
// (longitud cero, se rechaza) aunque pueda girar. Aqui se gira antes, sobre cada extremo o el centro y en los dos sentidos, y se resuelve desde
// ahi; queda la solucion que menos mueve el dibujo y menos cambia el largo. put(doc) agrega las restricciones. -> resultado, null si ningun giro
// sirve, o undefined si no habia nada que girar.
function solveTurning(doc, list, collapsed, put, ms = 1500) {
  const before = JSON.stringify(doc), base = JSON.parse(before), t0 = Date.now();
  const load = (s) => { const d = JSON.parse(s); for (const k of Object.keys(doc)) delete doc[k]; Object.assign(doc, d); };
  const jobs = [];
  for (const k of list) for (const id of k.refs) if (doc.lines[id] && collapsed.includes(id)) { const w = wantedDir(doc, k, id); if (w !== null) jobs.push([id, w]); }
  if (!jobs.length) return undefined;
  const span = (d, id) => { const l = d.lines[id], a = d.pts[l.a], b = d.pts[l.b]; return { a, b, x: b.x - a.x, y: b.y - a.y, len: Math.hypot(b.x - a.x, b.y - a.y) }; };
  let best = null;
  for (const [id, w] of jobs) {
    const s0 = span(base, id), now = Math.atan2(s0.y, s0.x), near = w - now - Math.PI * Math.round((w - now) / Math.PI); // el giro corto
    for (const turn of [near, near - Math.PI * (Math.sign(near) || 1)]) for (const f of [0, 1, 0.5]) { // y el del otro sentido; sobre a, b o el centro
      if (Date.now() - t0 > ms) break;
      load(before);
      const { a, b, x, y } = span(doc, id), cx = a.x + f * x, cy = a.y + f * y, c = Math.cos(turn), s = Math.sin(turn);
      if ((a.fixed && f !== 0) || (b.fixed && f !== 1)) continue; // un extremo fijo solo puede ser el centro del giro
      for (const q of [a, b]) { const dx = q.x - cx, dy = q.y - cy; q.x = cx + c * dx - s * dy; q.y = cy + s * dx + c * dy; }
      put(doc);
      const r = solve(doc, []); if (!r.ok) continue;
      let cost = Math.abs(span(doc, id).len - s0.len);
      for (const p of Object.keys(base.pts)) if (doc.pts[p]) cost += Math.hypot(doc.pts[p].x - base.pts[p].x, doc.pts[p].y - base.pts[p].y);
      if (!best || cost < best.cost - 1e-9) best = { cost, r, doc: JSON.stringify(doc) };
    }
  }
  load(best ? best.doc : before);
  return best ? best.r : null;
}

// Agrega restricciones y resuelve. Si falla y hay coincidencias entre puntos, reintenta acercando los puntos poco a
// poco y poniendo las restricciones al final: un salto grande de golpe puede hacer que el solver pierda el hilo (por
// ejemplo con arcos tangentes, que cambian de rama) aunque el caso tenga solucion. Si no hay solucion, doc queda
// como estaba antes de agregarlas.
// Las cotas nuevas tambien se llevan por pasos (solveDims); dimSteps = false lo evita (quien prueba muchas combinaciones).
export function addConsSolved(doc, list, steps = 16, dimSteps = true) {
  const before = JSON.stringify(doc);
  const restore = () => { const d = JSON.parse(before); for (const k of Object.keys(doc)) delete doc[k]; Object.assign(doc, d); };
  list.forEach((k) => addCon(doc, k));
  let r = dimSteps && !list.some((k) => k.t === 'COI') ? solveDims(doc) : solve(doc, []);
  if (!r.ok && r.collapse && !list.some((k) => k.t === 'COI')) {
    restore();
    const ids = [...r.collapse], q = solveTurning(doc, list, r.collapse, (d) => list.forEach((k) => addCon(d, structuredClone(k))));
    if (q) { lastFail = null; lastCollapse = null; return q; }
    if (q === null) ids.turn = true; // main.js: el aviso dice que no puede girar
    lastCollapse = { ids, at: Date.now() };
    lastFail = { at: Date.now(), status: r.status, conflicts: r.conflicts, collapse: r.collapse };
    return r;
  }
  if (r.ok || !list.some((k) => k.t === 'COI')) { if (!r.ok) restore(); return r; }
  restore();
  const goals = list.filter((k) => k.t === 'COI').map((k) => {
    const [a, b] = k.refs, mover = doc.pts[b].fixed ? a : b, other = mover === b ? a : b;
    return { id: mover, from: { x: doc.pts[mover].x, y: doc.pts[mover].y }, to: { x: doc.pts[other].x, y: doc.pts[other].y } };
  });
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    if (!solve(doc, goals.map((g) => ({ id: g.id, x: g.from.x + (g.to.x - g.from.x) * f, y: g.from.y + (g.to.y - g.from.y) * f }))).ok) { restore(); return { ok: false, conflicts: [] }; }
  }
  list.forEach((k) => addCon(doc, k));
  r = solve(doc, []);
  if (!r.ok) restore();
  return r;
}

// Tras mover los puntos de un spline con relaciones, sus parametros (fijos mientras se resuelve) pueden
// quedar desproporcionados respecto de las distancias reales y la curva ondula. Esto los recalcula con la
// longitud de cuerda actual y vuelve a resolver; si no converge, deja los anteriores. Devuelve true si cambio.
export function reparamSplines(doc) {
  const old = {}, oldU = {};
  for (const [sid, sp] of Object.entries(doc.splines || {})) {
    const closed = isClosed(sp);
    if (!validParams(sp.ts, sp.pts.length, closed)) continue;
    const ts = chordParams(sp.pts.map((id) => doc.pts[id]), closed);
    if (ts.every((v, i) => Math.abs(v - sp.ts[i]) < 1e-3)) continue;
    old[sid] = sp.ts; sp.ts = ts;
  }
  if (!Object.keys(old).length) return false;
  for (const [id, k] of Object.entries(doc.cons)) if (SPL.has(k.t) && old[k.refs[1]] && 'u' in k) { oldU[id] = k.u; delete k.u; }
  if (solve(doc, []).ok) return true;
  for (const [sid, ts] of Object.entries(old)) doc.splines[sid].ts = ts;
  for (const [id, u] of Object.entries(oldU)) doc.cons[id].u = u;
  return false;
}

export { conRefs };
