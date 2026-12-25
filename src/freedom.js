// Puntos libres del contorno: lo que puede moverse sin romper ninguna relación ni cota, y por tanto se deforma al cambiar una variable. Se mueve un
// poco cada punto de una copia y se resuelve: lo que está determinado vuelve a su sitio; lo libre se queda en otro. Son unas pocas resoluciones para
// todo el dibujo, en vez de una o dos por punto. Es una prueba local: que nada esté libre no asegura que otro valor de una cota tenga solución.
// Sin DOM: el solver entra por parámetro (solve, finiteInactive, heldPoints). Lo prueba test/freedom.test.mjs.
import { deleteItems, pointsUsed } from './model.js';

const AUX = new Set(['eje', 'constructiva']);
const isAux = (o) => !!(o.mc || o.cl || AUX.has(o.ltype));

// Elementos del contorno que usan cada punto: Map(punto -> [{ k, id }]). Fuera quedan ejes, líneas constructivas, marcas de centro y textos.
export function contourPoints(doc) {
  const out = new Map(), put = (p, k, id) => { if (doc.pts[p]) (out.get(p) || out.set(p, []).get(p)).push({ k, id }); };
  for (const [id, o] of Object.entries(doc.lines)) if (!isAux(o)) for (const p of [o.a, o.b]) put(p, 'ln', id);
  for (const [id, o] of Object.entries(doc.arcs)) if (!isAux(o)) for (const p of [o.c, o.a, o.b]) put(p, 'ar', id);
  for (const [id, o] of Object.entries(doc.circles)) if (!isAux(o)) put(o.c, 'ci', id);
  for (const [id, o] of Object.entries(doc.ellipses || {})) if (!isAux(o)) for (const p of [o.c, o.a, o.b, o.p1, o.p2]) if (p) put(p, 'el', id);
  for (const [id, o] of Object.entries(doc.splines || {})) if (!isAux(o)) for (const p of o.pts) put(p, 'sp', id);
  return out;
}

// Grupos de puntos unidos por elementos o relaciones: cada uno se mueve por su cuenta
function groups(doc) {
  const par = new Map(), find = (p) => { while (par.has(p)) p = par.get(p); return p; };
  const join = (ps) => { const l = ps.filter((p) => doc.pts[p]); for (const p of l.slice(1)) { const a = find(l[0]), b = find(p); if (a !== b) par.set(b, a); } };
  const of = (r) => {
    const o = doc.lines[r] || doc.arcs[r] || doc.circles[r] || doc.ellipses?.[r];
    return doc.pts[r] ? [r] : o ? [o.a, o.b, o.c, o.p1, o.p2].filter(Boolean) : doc.splines?.[r] ? doc.splines[r].pts : [];
  };
  for (const c of ['lines', 'arcs', 'circles', 'ellipses', 'splines']) for (const id of Object.keys(doc[c] || {})) join(of(id));
  for (const k of Object.values(doc.cons)) if (!k.ref) join(k.refs.flatMap(of));
  const m = new Map();
  for (const p of Object.keys(doc.pts)) { const r = find(p); (m.get(r) || m.set(r, []).get(r)).push(p); }
  return [...m.values()];
}

// Arcos que cierran un círculo que otros ya dan (las dos mitades de uno dividido: mismo centro y los extremos ya unidos por arcos de ese centro). Sus
// reglas repiten las de los demás y, empezando fuera de sitio, el solver las da por conflicto. En la copia se quitan y sus relaciones pasan a otro de ellos.
function dropClosingArcs(d) {
  const par = new Map(), first = new Map(), swap = new Map(), find = (p) => { while (par.has(p)) p = par.get(p); return p; };
  for (const [id, o] of Object.entries(d.arcs)) {
    const a = find(o.c + ' ' + o.a), b = find(o.c + ' ' + o.b), f = first.get(a) || first.get(b) || id;
    if (a === b) { if (f !== id) { swap.set(id, f); delete d.arcs[id]; } continue; }
    par.set(a, b); first.set(b, f);
  }
  if (swap.size) for (const [id, k] of Object.entries(d.cons)) {
    if (!k.refs.some((x) => swap.has(x))) continue;
    k.refs = k.refs.map((x) => swap.get(x) || x);
    if (new Set(k.refs).size < k.refs.length) delete d.cons[id]; // relacionaba dos trozos del mismo círculo
  }
}

const PUSH = 1e-3, TOL = 5e-8; // empujón y tolerancia, relativos al tamaño del grupo. Lo determinado vuelve con error de ~1e-14; un punto que solo cede en
// segundo orden (el centro de un arco cuya cota llega a un punto apoyado en lo alto, sin tangencia) se aparta ~PUSH²: por eso la tolerancia es tan chica.
const STRONG = PUSH / 3, BATCH = 12, MAX_CONFIRM = 80; // empujón mínimo para dar por sujeto un punto; tanda y tope de resoluciones al confirmar
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Trenes de engranajes y cremalleras: [{ lines, pts }], las rectas y los puntos que cada tren liga
function trains(doc) {
  const out = [];
  for (const k of Object.values(doc.cons)) {
    if ((k.t !== 'GEAR' && k.t !== 'RACK') || k.ref) continue;
    let tr = { ids: new Set([k.refs[0], k.refs[1]]) };
    for (let i = out.length - 1; i >= 0; i--) if ([...tr.ids].some((x) => out[i].ids.has(x))) { tr = { ids: new Set([...out[i].ids, ...tr.ids]) }; out.splice(i, 1); }
    out.push(tr);
  }
  return out.map(({ ids }) => ({ lines: [...ids].filter((x) => doc.lines[x]), pts: [...ids].flatMap((x) => (doc.lines[x] ? [doc.lines[x].a, doc.lines[x].b] : doc.pts[x] ? [x] : [])) }));
}

// Movimiento de cuerpo rígido (giro th y traslación) que explica más puntos de ids, de A a B; null si ninguno explica al menos la mitad (y tres), o si
// mueve un punto fijo. Un grupo sin nada fijo se mueve entero: eso no lo deforma y se cuenta aparte.
function rigid(ids, fixed, A, B, tol, R) {
  if (ids.length < 3) return null;
  let best = null;
  const at = (m, p) => { const x = A[p].x - m.o.x, y = A[p].y - m.o.y; return { x: m.q.x + m.c * x - m.s * y, y: m.q.y + m.s * x + m.c * y }; };
  const off = (m, p) => { const e = at(m, p); return Math.hypot(e.x - B[p].x, e.y - B[p].y); };
  for (let i = 0; i < 60; i++) {
    const p = ids[Math.floor(R() * ids.length)], q = ids[Math.floor(R() * ids.length)];
    const ux = A[q].x - A[p].x, uy = A[q].y - A[p].y, vx = B[q].x - B[p].x, vy = B[q].y - B[p].y, L = Math.hypot(ux, uy);
    if (L < 1e3 * tol || Math.abs(Math.hypot(vx, vy) - L) > tol) continue;
    const th = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy), m = { o: A[p], q: B[p], c: Math.cos(th), s: Math.sin(th) };
    if (fixed.some((f) => off(m, f) > tol)) continue;
    const n = ids.filter((x) => off(m, x) <= tol).length;
    if (!best || n > best.n) best = { n, at: (x) => at(m, x), moved: ids.some((x) => { const e = at(m, x); return Math.hypot(e.x - A[x].x, e.y - A[x].y) > tol; }) };
  }
  return best && best.moved && best.n >= 3 && best.n * 2 >= ids.length ? best : null;
}

// Grados de libertad del contorno (solver.js, dofSteps): número, o null si no se pudo contar. Por trozos, o de una vez.
export function* gdlSteps(doc, { dofSteps }) {
  return yield* dofSteps(doc, [...contourPoints(doc).keys()], Object.keys(doc.circles).filter((id) => !isAux(doc.circles[id])));
}
export function contourGdl(doc, tools) { const it = gdlSteps(doc, tools); for (;;) { const s = it.next(); if (s.done) return s.value; } }

// Puntos huérfanos: automáticos, sin elemento, texto ni nada que los use, y que con sus relaciones y cotas no sujetan nada: al quitarlos, lo demás conserva
// sus grados de libertad. Suelen quedar al borrar una línea. Un punto suelto que sí sujeta (un punto medio que centra algo) no lo es, ni el que lleva una
// cota de referencia o una que usa alguna fórmula: ahí se lee un valor. -> [{ id, cons }], o null si no se sabe.
const MAX_COUNTS = 40; // tope de conteos (una o dos resoluciones cada uno); de los puntos que queden sin contar no se dice nada
export function* orphanSteps(doc, { dofSteps }) {
  const owned = pointsUsed({ ...doc, cons: {} }), consOf = new Map();
  for (const [id, k] of Object.entries(doc.cons)) for (const r of new Set(k.refs || [])) if (doc.pts[r]) (consOf.get(r) || consOf.set(r, []).get(r)).push(id);
  const { pts, cons, ...others } = doc;
  let ids = Object.keys(pts).filter((id) => pts[id].auto && !owned.has(id) && !pts[id].name && !(consOf.get(id) || []).some((c) => cons[c].ref));
  if (!ids.length) return [];
  const text = JSON.stringify(others), words = new Set((text + JSON.stringify(Object.values(cons).map(({ name, ...k }) => k))).match(/[\p{L}_][\p{L}\p{N}_]*/gu)); // toda cota tiene nombre (d1): cuenta si algo lo menciona
  ids = ids.filter((id) => !(consOf.get(id) || []).some((c) => cons[c].name && (words.has(cons[c].name) || !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(cons[c].name))));
  ids = ids.filter((id) => !text.includes(`"${id}"`)); // lo usa otra cosa: un rastro, un script, una vista
  const out = ids.filter((id) => !consOf.has(id)), left = new Set(ids.filter((id) => consOf.has(id))), clusters = [];
  while (left.size) { // los unidos por una relación se quitan juntos
    const c = [left.values().next().value]; left.delete(c[0]);
    for (const p of c) for (const k of consOf.get(p)) for (const r of cons[k].refs) if (left.delete(r)) c.push(r);
    clusters.push(c);
  }
  if (clusters.length) {
    const drop = (d, ps) => {
      const e = { ...d, pts: { ...d.pts }, cons: { ...d.cons } };
      for (const p of ps) { delete e.pts[p]; for (const k of consOf.get(p)) delete e.cons[k]; }
      return e;
    };
    // los ejes de centro los calcula la app: una cota puesta a uno no lo sujeta
    const real = pointsUsed({ ...doc, cons: {}, lines: Object.fromEntries(Object.entries(doc.lines).filter(([, l]) => !l.mc && !l.axis)) });
    // __o: un punto libre de más en los dos conteos (se cancela); sin ninguna incógnita el solver no da número
    const count = (d) => dofSteps({ ...d, pts: { ...d.pts, __o: { x: 0, y: 0 } } }, Object.keys(pts).filter((p) => real.has(p)), Object.keys(doc.circles));
    const all = yield* count(doc);
    if (all === null) return null;
    let d = doc, n = 0;
    for (const queue = [clusters]; queue.length && n < MAX_COUNTS; n++) { // todos a la vez; si algo se suelta (o no se pudo contar), por mitades
      const part = queue.shift(), e = drop(d, part.flat());
      if ((yield* count(e)) === all) { d = e; out.push(...part.flat()); } else if (part.length > 1) queue.push(part.slice(0, part.length >> 1), part.slice(part.length >> 1));
    }
  }
  return out.map((id) => ({ id, cons: consOf.get(id) || [] }));
}
// Los dos conteos de la barra de estado: { gdl, orphans }. Cede { gdl } en cuanto lo tiene: los huérfanos pueden tardar más
export function* countSteps(doc, tools) { const gdl = yield* gdlSteps(doc, tools); yield { gdl }; return { gdl, orphans: yield* orphanSteps(doc, tools) }; }
export function counts(doc, tools) { const it = countSteps(doc, tools); for (;;) { const s = it.next(); if (s.done) return s.value; } }

// -> { ok: false } si el dibujo no resuelve, o { ok, total, points: [{ id, dir: 'x' | 'y' | 'xy', of }], radii: [círculos], loose: [grupos sin fijar], unknown, aux }
//    total: puntos del contorno; unknown: los de grupos que no se pudieron probar; aux: puntos libres que no son del contorno (ejes, constructivas, marcas, textos)
export function freeContour(doc, tools, trials = 3) {
  const it = freeSteps(doc, tools, trials);
  for (;;) { const s = it.next(); if (s.done) return s.value; }
}
// Lo mismo por trozos: cede tras cada resolución, para no congelar la app. Trabaja sobre una copia hecha al empezar.
export function* freeSteps(doc, { solve, finiteInactive, heldPoints }, trials = 3) {
  const contour = contourPoints(doc);
  const work = structuredClone(doc), off = finiteInactive ? finiteInactive(work) : new Set();
  for (const id of Object.keys(work.cons)) { // «solo dentro de los límites»: vale lo que vale ahora; al mover los puntos no se suelta ni se engancha
    if (off.has(id)) delete work.cons[id]; else if (work.cons[id].finite) { delete work.cons[id].finite; delete work.cons[id].stop; }
  }
  if (!solve(work, []).ok) return { ok: false };
  yield;
  dropClosingArcs(work);
  const A = structuredClone(work.pts), rA = Object.fromEntries(Object.entries(work.circles).map(([id, c]) => [id, c.r]));
  const gs = groups(work), moves = new Map(), radii = [], loose = [];
  const size = gs.map((all) => { // el del contorno: un auxiliar muy lejos (un punto huérfano que se deslizó) daba empujones enormes y lo sujeto saltaba a otra solución
    const cs = all.filter((p) => contour.has(p)), g = cs.length > 1 ? cs : all;
    const xs = g.map((p) => A[p].x), ys = g.map((p) => A[p].y);
    return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || Math.max(1, ...Object.entries(work.circles).filter(([, c]) => g.includes(c.c)).map(([, c]) => c.r));
  });
  const held = heldPoints(work); // empujar una copia (se calcula de su fuente) sería contradecirla
  const sizeOf = new Map(gs.flatMap((g, i) => g.map((p) => [p, size[i]])));
  const hit = (m, k) => m.set(k, (m.get(k) || 0) + 1), newSeen = () => ({ moves: new Map(), radii: new Map(), loose: new Map() });
  // El solver a veces da por buena una resolución que dejó alguna relación a ~1e-5: ese resto parecería un punto libre. Resolver otra vez la termina.
  const settled = function* (d, targets) {
    const ok = solve(d, targets).ok; yield;
    if (ok && Object.keys(d.pts).some((p) => Math.hypot(d.pts[p].x - A[p].x, d.pts[p].y - A[p].y) > TOL * sizeOf.get(p))) { solve(d, []); yield; } // si esta falla, d queda con la primera
    return ok;
  };
  // El engranaje no es una ecuación del solver: sin arrastre deja cada rueda en el ángulo que tenga, y empujarlas por separado las hacía parecer libres
  // aunque el tren estuviera trabado. Aquí se gira cada tren arrastrándolo, como el usuario: si gira, los empujones parten de esa postura; si no, queda quieto.
  let base = work;
  // Con el tren trabado el solver puede responder que resolvió y dejar una relación rota. La postura vale si, sin el engranaje, resolver no la mueve.
  // Y además cada relación tiene que haber cumplido su razón (con una rueda fija, la otra puede girar sola).
  const dirOf = (d, l) => Math.atan2(d.pts[work.lines[l].b].y - d.pts[work.lines[l].a].y, d.pts[work.lines[l].b].x - d.pts[work.lines[l].a].x);
  const ratioOk = (d, th) => Object.values(work.cons).every((k) => {
    if ((k.t !== 'GEAR' && k.t !== 'RACK') || k.ref) return true;
    const turn = (l) => Math.atan2(Math.sin(dirOf(d, l) - dirOf(base, l)), Math.cos(dirOf(d, l) - dirOf(base, l)));
    if (k.t === 'GEAR') return Math.abs(turn(k.refs[1]) - k.ratio * turn(k.refs[0])) < 1e-2 * th * Math.max(1, Math.abs(k.ratio));
    const u = dirOf(base, k.refs[2]), q = d.pts[k.refs[1]], q0 = base.pts[k.refs[1]];
    return Math.abs((q.x - q0.x) * Math.cos(u) + (q.y - q0.y) * Math.sin(u) - k.ratio * turn(k.refs[0])) < 1e-2 * th * Math.abs(k.ratio);
  });
  const valid = function* (d) {
    const e = structuredClone(d);
    for (const [id, k] of Object.entries(e.cons)) if (k.t === 'GEAR' || k.t === 'RACK') delete e.cons[id];
    const ok = solve(e, []).ok; yield;
    return ok && Object.keys(d.pts).every((p) => Math.hypot(d.pts[p].x - e.pts[p].x, d.pts[p].y - e.pts[p].y) <= 20 * TOL * sizeOf.get(p));
  };
  const geared = new Set();
  for (const tr of trains(work)) {
    for (const p of tr.pts) geared.add(p);
    const ends = tr.lines.flatMap((l) => [[work.lines[l].a, work.lines[l].b], [work.lines[l].b, work.lines[l].a]]).filter(([p]) => !A[p].fixed && !held.has(p)).slice(0, 4);
    turn: for (const th of [2 * PUSH, PUSH / 5]) for (const [p, o] of ends) {
      const d = structuredClone(base), P = d.pts[p], C = d.pts[o], x = P.x - C.x, y = P.y - C.y;
      const ok = yield* settled(d, [{ id: p, x: C.x + x * Math.cos(th) - y * Math.sin(th), y: C.y + x * Math.sin(th) + y * Math.cos(th) }]);
      if (ok && Math.hypot(d.pts[p].x - base.pts[p].x, d.pts[p].y - base.pts[p].y) > th * Math.hypot(x, y) / 10 && ratioOk(d, th) && (yield* valid(d))) { base = d; break turn; }
    }
  }
  // Copia con los puntos de push (y los radios de sus círculos) empujados en direcciones al azar; f: tamaño relativo del empujón
  const pushed = (push, f, R) => {
    const d = structuredClone(base);
    for (const [id, p] of Object.entries(d.pts)) if (!held.has(id) && push.has(id) && !geared.has(id)) { const s = f * sizeOf.get(id), a = 2 * Math.PI * R(), m = s * (0.5 + 0.5 * R()); p.x += m * Math.cos(a); p.y += m * Math.sin(a); }
    for (const c of Object.values(d.circles)) if (push.has(c.c)) c.r *= 1 + f * (0.5 + 0.5 * R());
    return d;
  };
  // Anota en seen lo que no volvió a su sitio en los grupos idx
  const look = (d, idx, R, seen) => {
    const inIdx = new Set(idx.flatMap((i) => gs[i]));
    for (const i of idx) {
      const g = gs[i], tol = TOL * size[i], ids = g.filter((p) => contour.has(p)), m = rigid(ids, g.filter((p) => A[p].fixed), A, d.pts, tol, R);
      if (m) hit(seen.loose, i);
      for (const p of g) {
        const e = m ? m.at(p) : A[p], dx = d.pts[p].x - e.x, dy = d.pts[p].y - e.y;
        if (Math.hypot(dx, dy) <= tol) continue;
        const o = seen.moves.get(p) || { x: false, y: false, n: 0 }; o.n++;
        if (Math.abs(dx) > tol) o.x = true;
        if (Math.abs(dy) > tol) o.y = true;
        seen.moves.set(p, o);
      }
    }
    for (const [id, c] of Object.entries(d.circles)) if (!isAux(c) && inIdx.has(c.c) && Math.abs(c.r - rA[id]) > TOL * rA[id]) hit(seen.radii, id);
  };
  // Empuja los grupos idx a la vez y anota lo que no vuelve. false si ningún empujón se pudo resolver.
  const looseIn = new Set(), addLoose = (i) => { if (!looseIn.has(i)) { looseIn.add(i); loose.push(gs[i].filter((p) => contour.has(p))); } };
  const weak = []; // grupos que solo se pudieron resolver con empujones chicos: ahí «volvió a su sitio» no prueba nada (confirm)
  const probe = function* (idx) {
    const push = new Set(idx.flatMap((i) => gs[i]));
    let done = 0, strong = 0;
    const seen = newSeen();
    for (let t = 0, f = PUSH; t < trials * 3 && done < trials; t++) {
      if (!done && t >= trials * 2) break;
      const R = rng(1000 + 7919 * t), d = pushed(push, f, R), ok = yield* settled(d, []);
      if (!ok) { f /= 3; continue; } // un empujón menor
      done++;
      if (f >= STRONG) strong++;
      look(d, idx, R, seen);
    }
    if (!done) return false;
    const twice = (n) => n >= Math.min(2, done); // lo que solo pasa en un intento es un salto de rama, no una libertad
    for (const [p, o] of seen.moves) if (twice(o.n)) moves.set(p, o);
    for (const [id, n] of seen.radii) if (twice(n)) radii.push(id);
    for (const [i, n] of seen.loose) if (twice(n)) addLoose(i);
    if (strong < Math.min(2, trials)) weak.push(...idx);
    return true;
  };
  // Un empujón chico no distingue lo sujeto de lo que cede muy poco, y uno grande a todo el grupo no converge en un dibujo difícil. Aquí se empujan
  // con fuerza solo los puntos que parecen sujetos (también los auxiliares: una constructiva puede mover el contorno): por tandas, y la que no se resuelve se parte en dos. Devuelve los que ni así se pudieron probar.
  let budget = MAX_CONFIRM;
  const confirm = function* (i) {
    const todo = gs[i].filter((p) => !A[p].fixed && !held.has(p) && !moves.has(p)), left = [], queue = [];
    for (let k = 0; k < todo.length; k += BATCH) queue.push(todo.slice(k, k + BATCH));
    let seed = 0;
    while (queue.length) {
      const ps = queue.shift().filter((p) => !moves.has(p));
      if (!ps.length) continue;
      if (budget <= 0) { left.push(...ps); continue; }
      const seen = newSeen(), push = new Set(ps);
      let done = 0;
      const once = () => [...seen.moves].filter(([p, o]) => o.n === 1 && !moves.has(p) && contour.has(p)).map(([p]) => p); // se movió una sola vez: ¿libre o un salto?
      for (let t = 0, f = PUSH; t < 5 && (done < 2 || (done < 4 && once().length)); t++) {
        const R = rng(5000 + 7919 * ++seed), d = pushed(push, f, R), ok = yield* settled(d, []); budget--;
        if (!ok) { if (ps.length > 1 || t > 1) break; f = STRONG; continue; }
        done++; look(d, [i], R, seen);
        if (done === 1 && !seen.moves.size && !seen.radii.size && (!seen.loose.size || looseIn.has(i))) { done = 2; break; } // todo volvió: esta tanda está sujeta
      }
      if (done < 2) { if (ps.length > 1) queue.push(ps.slice(0, ps.length >> 1), ps.slice(ps.length >> 1)); else left.push(...ps); continue; }
      left.push(...once()); // sigue en duda
      for (const [p, o] of seen.moves) if (o.n > 1 && !moves.has(p)) moves.set(p, o);
      for (const [id, n] of seen.radii) if (n > 1 && !radii.includes(id)) radii.push(id);
      if (seen.loose.get(i) > 1) addLoose(i);
    }
    return [...new Set(left)].filter((p) => contour.has(p) && !moves.has(p));
  };
  const all = gs.map((g, i) => i), unknown = [];
  if (!(yield* probe(all))) for (const i of all) if (gs[i].some((p) => contour.has(p)) && !(yield* probe([i]))) weak.push(i);
  for (const i of weak) unknown.push(...(yield* confirm(i)));
  const points = [...moves].filter(([p]) => contour.has(p)).map(([id, o]) => ({ id, dir: o.x && o.y ? 'xy' : o.x ? 'x' : 'y', of: contour.get(id) }));
  return { ok: true, total: contour.size, points, radii, loose, unknown, aux: moves.size - points.length };
}

const NAME = { ln: 'línea', ar: 'arco', ci: 'círculo', el: 'elipse', sp: 'spline' };
const DIR = { x: ': solo en horizontal', y: ': solo en vertical', xy: '' };
// El resultado como categorías del Diagnóstico (misma forma que diagnose): { id, title, note, items: [{ text, sel }], fix: null }
export function freeCategories(r) {
  const out = [];
  const add = (id, title, note, items, fix = null) => { if (items.length) out.push({ id, title, note, items, fix }); };
  const lost = (r.orphans || []).filter((o) => o.cons.length); // los que no tienen relaciones ya salen en «Puntos que nadie usa»
  const quit = (ids) => ({ run: (d) => { const n = ids.filter((id) => d.pts[id]); deleteItems(d, n.map((id) => ({ k: 'pt', id }))); return `${n.length} punto(s) quitado(s)`; } });
  add('lost', 'Puntos huérfanos',
    'No son de ningún elemento y no sujetan nada: suelen quedar al borrar una línea que tenía relaciones o cotas. Pueden deslizarse muy lejos. Al quitarlos se van también sus relaciones y cotas.',
    lost.map((o) => ({ text: `Punto ${o.id} (${o.cons.join(', ')})`, sel: [{ k: 'pt', id: o.id }], fix: { label: 'Quitar', ...quit([o.id]) } })),
    { label: 'Quitar todos', ...quit(lost.map((o) => o.id)) });
  add('free', 'Puntos libres del contorno',
    'Ninguna relación ni cota los sujeta del todo: el dibujo puede deformarse ahí al arrastrar o al cambiar una variable. En un mecanismo es normal. Para sujetarlos faltan relaciones (tangencia, coincidencia…) o cotas.',
    [...r.points.map((p) => ({ text: `Punto ${p.id} (${p.of.slice(0, 3).map((o) => `${NAME[o.k]} ${o.id}`).join(', ')})${DIR[p.dir]}`, sel: [{ k: 'pt', id: p.id }] })),
      ...r.radii.map((id) => ({ text: `Radio del círculo ${id}`, sel: [{ k: 'ci', id }] }))]);
  add('loose', 'Partes sin fijar',
    'Conservan su forma, pero pueden trasladarse o girar enteras porque nada las sujeta al plano. No las deforma: basta con fijar un punto y dar una dirección.',
    r.loose.map((g) => ({ text: `Parte con ${g.length} puntos (${g.slice(0, 4).join(', ')}${g.length > 4 ? '…' : ''})`, sel: g.map((id) => ({ k: 'pt', id })) })));
  add('unknown', 'Puntos sin comprobar',
    'El solver no logró recolocar esta parte tras moverla un poco (pasa con algunas elipses), así que no se sabe si está libre.',
    r.unknown.length ? [{ text: `${r.unknown.length} puntos`, sel: r.unknown.map((id) => ({ k: 'pt', id })) }] : []);
  return out;
}
// r.gdl (opcional): grados de libertad del contorno; r.clash: no concuerdan con los puntos (freeview.js, gdlClash)
export function freeSummary(r) {
  const n = r.orphans?.length, s = freeText(r) + (!r.ok ? '' : n ? ` Puntos huérfanos: ${n}.` : r.orphans === null ? ' No se pudo comprobar si hay puntos huérfanos.' : '');
  if (!r.ok || !r.total || r.gdl == null) return s;
  return s + ` Grados de libertad del contorno: ${r.gdl}.` + (r.clash ? ' Los dos cálculos no coinciden: puede ser una postura especial (una tangencia o alineación exacta). Mueve un poco el dibujo y repite.' : '');
}
function freeText(r) {
  if (!r.ok) return 'No se pudo comprobar: el dibujo no resuelve. Corrige primero los conflictos.';
  const n = r.points.length, rest = r.aux ? ` Además hay ${r.aux} puntos auxiliares libres (textos, ejes, marcas de centro, constructivas), que no cuentan.` : '';
  if (!r.total) return 'No hay contorno que comprobar.';
  if (n || r.radii.length) return `Contorno: ${n} de ${r.total} puntos libres${r.radii.length ? ` y ${r.radii.length} radios libres` : ''}.${rest}`;
  if (r.unknown.length) return `Contorno: sin puntos libres en lo que se pudo comprobar; ${r.unknown.length} de ${r.total} quedaron sin comprobar.${rest}`;
  return `Contorno definido: ninguno de sus ${r.total} puntos está libre.${rest} Esto no asegura que otro valor de una variable tenga solución.`;
}
