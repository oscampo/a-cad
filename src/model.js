// Documento: puntos, lineas, arcos, circulos, restricciones, rellenos y tipos de linea.
import { arcSweepOf, TAU, splineSamples } from './geom.js';

export const BUILTIN_LTYPES = {
  continua: { label: 'Continua', pattern: [] },
  oculta: { label: 'Oculta', pattern: [4, -2] },
  eje: { label: 'Eje (centro)', pattern: [14, -2.5, 2.5, -2.5] },
  fantasma: { label: 'Fantasma (phantom)', pattern: [14, -2.5, 2.5, -2.5, 2.5, -2.5] },
  discontinua: { label: 'Discontinua', pattern: [8, -4] },
  punteada: { label: 'Punteada', pattern: [0, -3] },
  trazopunto: { label: 'Traza y punto', pattern: [10, -2.5, 0, -2.5] },
  // constructiva: punto (como el de "traza y punto"), hueco, trazo continuo, hueco, punto; se dibuja aparte, no es un patron repetido
  constructiva: { label: 'Constructiva', pattern: [] },
};

export const PALETTE = [
  ['auto', 'Auto'], ['#dc2626', 'Rojo'], ['#ea580c', 'Naranja'], ['#ca8a04', 'Amarillo'],
  ['#16a34a', 'Verde'], ['#0891b2', 'Cian'], ['#2563eb', 'Azul'], ['#7c3aed', 'Violeta'],
  ['#db2777', 'Magenta'], ['#6b7280', 'Gris'],
];

export function newDoc() {
  return { calc: 2, subs: 1, decimal: '.', n: 0, pts: {}, lines: {}, circles: {}, arcs: {}, ellipses: {}, texts: {}, splines: {}, traces: {}, cons: {}, hatches: {}, ltypes: {}, cn: {}, layers: {}, curLayer: null };
}

export function nextId(doc, prefix) {
  doc.n += 1;
  return prefix + doc.n;
}

export function allLtypes(doc) {
  return { ...BUILTIN_LTYPES, ...Object.fromEntries(Object.entries(doc.ltypes || {}).map(([k, v]) => [k, { label: v.label || k, pattern: v.pattern, custom: true }])) };
}

// ---- capas: doc.layers = { id: { name, on } }, doc.curLayer = capa actual (null = ninguna). Cada elemento lleva
// layer (id) si pertenece a una capa; sin esa propiedad es de la capa "ninguna". Una capa apagada oculta sus elementos.
const stamp = (doc) => (doc.curLayer && doc.layers?.[doc.curLayer] ? { layer: doc.curLayer } : {});
export const layerStamp = stamp; // { layer } de la capa actual, o nada: para lo que se crea fuera de este modulo (los actuadores)
export const isHidden = (doc, o) => !!(o && o.layer && doc.layers?.[o.layer] && !doc.layers[o.layer].on);
// Una capa bloqueada se ve, pero lo suyo no se puede elegir (ni tocando ni con cuadro) ni editar a mano: sirve de fondo o de referencia.
export const isLocked = (doc, o) => !!(o && o.layer && doc.layers?.[o.layer]?.locked);
export const shownEntries = (doc, key) => Object.entries(doc[key] || {}).filter(([, o]) => !isHidden(doc, o));
export const shownValues = (doc, key) => shownEntries(doc, key).map(([, o]) => o);
const LAYERED = ['pts', 'lines', 'circles', 'arcs', 'ellipses', 'splines', 'texts', 'hatches', 'images', 'cons', 'acts']; // de las relaciones, solo las cotas y las lineas indicativas llevan capa; los actuadores tambien (apagada la capa no se dibujan, pero siguen moviendo)
export function addLayer(doc, name) {
  doc.layers ||= {};
  const id = nextId(doc, 'y');
  doc.layers[id] = { name, on: true };
  doc.curLayer = id; // al crearla queda como capa actual
  return id;
}
export function layerCount(doc, id) {
  let n = 0;
  for (const key of LAYERED) for (const o of Object.values(doc[key] || {})) if (o.layer === id) n++;
  return n;
}
// Borra la capa; sus elementos pasan a "ninguna". Devuelve cuantos elementos tenia.
export function deleteLayer(doc, id) {
  if (!doc.layers?.[id]) return 0;
  let n = 0;
  for (const key of LAYERED) for (const o of Object.values(doc[key] || {})) if (o.layer === id) { delete o.layer; n++; }
  delete doc.layers[id];
  if (doc.curLayer === id) doc.curLayer = null;
  return n;
}

// ---- grupos de contorno: doc.ctrs = { id: { name? } }; cada elemento de trazo miembro lleva ctr (id), como layer en las capas. Es una declaracion del
// usuario: que los miembros formen una cadena conectada se MIDE aparte (tree.js, contours): un grupo puede estar abierto. Disolver quita el atributo (los
// elementos siguen donde estaban); un elemento esta en un solo grupo, y un grupo con menos de 2 miembros se disuelve solo (cleanup).
export const CTR_COLLS = { lines: 'ln', arcs: 'ar', ellipses: 'el', splines: 'sp' };
const CTR_OF = { ln: 'lines', ar: 'arcs', el: 'ellipses', sp: 'splines' };
// ¿Puede ser miembro? lo mismo que contours() toma como trazo: lineas (no vectores), arcos, arcos elipticos y splines abiertas, no constructivos.
export function ctrEligible(doc, { k, id }) {
  const o = doc[CTR_OF[k]]?.[id];
  if (!o || o.ltype === 'constructiva') return false;
  if (k === 'ln') return !o.vec;
  if (k === 'el') return !!(o.p1 && o.p2);
  if (k === 'sp') return !o.closed && o.pts.length > 1;
  return k === 'ar';
}
export function ctrMembers(doc, id) {
  const out = [];
  for (const [coll, k] of Object.entries(CTR_COLLS)) for (const [eid, o] of Object.entries(doc[coll] || {})) if (o.ctr === id) out.push({ k, id: eid });
  return out;
}
// Agrupa los elementos que pueden serlo y no estan ya en un grupo. Devuelve { id, skipped: [{k,id,why}] }; id es null si quedan menos de 2.
export function addCtr(doc, items, name) {
  const ok = [], skipped = [], seen = new Set();
  for (const it of items) {
    const key = it.k + it.id; if (seen.has(key)) continue; seen.add(key);
    const o = doc[CTR_OF[it.k]]?.[it.id];
    if (!ctrEligible(doc, it)) skipped.push({ ...it, why: 'tipo' });
    else if (o.ctr && doc.ctrs?.[o.ctr]) skipped.push({ ...it, why: 'grupo', ctr: o.ctr });
    else ok.push(it);
  }
  if (ok.length < 2) return { id: null, skipped };
  doc.ctrs ||= {};
  const id = nextId(doc, 'k');
  const parents = new Set(ok.map((it) => grpOf(doc, it.k, it.id) ?? ''));
  doc.ctrs[id] = { ...(name ? { name } : {}), ...(parents.size === 1 && [...parents][0] ? { grp: [...parents][0] } : {}) }; // el contorno queda en el grupo de sus miembros (si era uno solo)
  for (const it of ok) { const o = doc[CTR_OF[it.k]][it.id]; o.ctr = id; delete o.grp; } // un elemento de un contorno tiene por padre al contorno
  return { id, skipped };
}
// Disuelve el grupo: sus miembros quedan sin grupo y siguen en el dibujo. Devuelve cuantos eran.
export function dissolveCtr(doc, id) {
  if (!doc.ctrs?.[id]) return 0;
  const m = ctrMembers(doc, id), up = doc.ctrs[id].grp;
  for (const it of m) { const o = doc[CTR_OF[it.k]][it.id]; delete o.ctr; if (up && doc.grps?.[up]) o.grp = up; } // los miembros vuelven al grupo del contorno
  delete doc.ctrs[id];
  if (!Object.keys(doc.ctrs).length) delete doc.ctrs;
  return m.length;
}
// Borra el grupo y todos sus miembros. Devuelve cuantos elementos borro.
export function deleteCtrAndMembers(doc, id) {
  if (!doc.ctrs?.[id]) return 0;
  const m = ctrMembers(doc, id);
  delete doc.ctrs[id];
  if (!Object.keys(doc.ctrs).length) delete doc.ctrs;
  deleteItems(doc, m);
  return m.length;
}
export const ctrName = (doc, id) => doc.ctrs?.[id]?.name || id;

// ---- grupos: doc.grps = { gN: { name?, grp? } }, una JERARQUIA. Cada cosa tiene un solo padre: un elemento, un contorno o un grupo lleva grp (el id de su
// grupo); un grupo que lleva grp esta dentro de otro. Un grupo puede tener de todo (elementos, textos, cotas, rellenos, puntos sueltos, contornos y otros
// grupos); a diferencia de un contorno, no pide que esten conectados. Un punto que usa un elemento sigue a su elemento (solo los sueltos son miembros), y un
// elemento de un contorno entra al grupo con su contorno entero. Disolver sube a los hijos al padre del grupo; un grupo vacio desaparece solo (cleanup).
export const GRP_COLL = { ln: 'lines', ci: 'circles', ar: 'arcs', el: 'ellipses', sp: 'splines', tx: 'texts', ha: 'hatches', pt: 'pts', co: 'cons', ct: 'ctrs', gp: 'grps' };
const GRP_ORDER = ['gp', 'ct', 'ln', 'ar', 'el', 'sp', 'ci', 'tx', 'ha', 'co', 'pt'];
const grpHolder = (doc, k, id) => doc[GRP_COLL[k]]?.[id];
// El grupo de algo (undefined si esta en la raiz o su grupo ya no existe).
export const grpOf = (doc, k, id) => { const g = grpHolder(doc, k, id)?.grp; return g && doc.grps?.[g] ? g : undefined; };
// Los hijos directos de un grupo, en un orden fijo (grupos, contornos, y los elementos por tipo).
export function grpMembers(doc, gid) {
  const out = [];
  for (const k of GRP_ORDER) for (const [id, o] of Object.entries(doc[GRP_COLL[k]] || {})) if (o.grp === gid && !(k === 'gp' && id === gid)) out.push({ k, id });
  return out;
}
// Todo lo que contiene, a cualquier profundidad, como elementos seleccionables: los grupos se abren y un contorno da sus miembros.
export function grpLeaves(doc, gid, seen = new Set()) {
  if (seen.has(gid)) return [];
  seen.add(gid);
  const out = [];
  for (const m of grpMembers(doc, gid)) {
    if (m.k === 'gp') out.push(...grpLeaves(doc, m.id, seen));
    else if (m.k === 'ct') out.push(...ctrMembers(doc, m.id));
    else out.push(m);
  }
  return out;
}
// Los grupos que contiene a cualquier profundidad (sin contarse a si mismo).
export function grpDescendants(doc, gid) {
  const out = [], seen = new Set([gid]), todo = [gid];
  while (todo.length) for (const m of grpMembers(doc, todo.pop())) if (m.k === 'gp' && !seen.has(m.id)) { seen.add(m.id); out.push(m.id); todo.push(m.id); }
  return out;
}
export const grpName = (doc, id) => doc.grps?.[id]?.name || id;
// Que de lo dado puede agruparse: { ok: [{k,id}], skipped: [{k,id,why}] }. Un elemento de un contorno se sustituye por su contorno si se da entero; un punto con dueño
// sigue a su elemento; de las relaciones solo entran las cotas y las lineas indicativas.
export function grpPlan(doc, items) {
  const ok = [], skipped = [], seen = new Set();
  const given = new Set(items.map((i) => i.k + i.id));
  let used = null;
  const push = (it) => { const key = it.k + it.id; if (!seen.has(key)) { seen.add(key); ok.push(it); } };
  for (const it of items) {
    const o = grpHolder(doc, it.k, it.id);
    if (!o || !GRP_COLL[it.k]) { skipped.push({ ...it, why: 'tipo' }); continue; }
    if (CTR_COLLS_K.has(it.k) && o.ctr && doc.ctrs?.[o.ctr]) {
      const whole = ctrMembers(doc, o.ctr).every((m) => given.has(m.k + m.id));
      if (whole) push({ k: 'ct', id: o.ctr }); else skipped.push({ ...it, why: 'contorno', ctr: o.ctr });
      continue;
    }
    if (it.k === 'co' && !(o.v !== undefined || o.t === 'LEAD')) { skipped.push({ ...it, why: 'tipo' }); continue; }
    if (it.k === 'pt') { used ||= pointsUsed(doc); if (used.has(it.id)) { skipped.push({ ...it, why: 'owned' }); continue; } }
    push(it);
  }
  return { ok, skipped };
}
const CTR_COLLS_K = new Set(Object.values(CTR_COLLS));
// Destino de la propiedad grp al añadir un objeto desde el lienzo.
// Un contorno se incorpora entero y ningún objeto cambia de grupo a escondidas.
export function grpAddition(doc, gid, item) {
  if (!doc.grps?.[gid] || item.k === 'gp') return { why: 'tipo' };
  const { ok, skipped } = grpPlan(doc, [item]);
  const it = skipped[0]?.ctr ? { k: 'ct', id: skipped[0].ctr } : ok[0];
  if (!it) return { why: skipped[0]?.why };
  const parent = grpOf(doc, it.k, it.id);
  if (parent) return { why: parent === gid || grpDescendants(doc, gid).includes(parent) ? 'inside' : 'other' };
  return { holder: grpHolder(doc, it.k, it.id), contour: it.k === 'ct' };
}
// Agrupa lo dado en un grupo nuevo. Si todo estaba en el mismo grupo (o en la raiz), el grupo nuevo queda ahi; si venia de sitios distintos, en la raiz.
// Devuelve { id, skipped }; id es null si quedan menos de 2.
export function addGrp(doc, items, name) {
  const { ok, skipped } = grpPlan(doc, items);
  if (ok.length < 2) return { id: null, skipped };
  const parents = new Set(ok.map((it) => grpOf(doc, it.k, it.id) ?? ''));
  const parent = parents.size === 1 ? [...parents][0] : '';
  doc.grps ||= {};
  const id = nextId(doc, 'g');
  doc.grps[id] = { ...(name ? { name } : {}), ...(parent ? { grp: parent } : {}) };
  for (const it of ok) grpHolder(doc, it.k, it.id).grp = id;
  return { id, skipped };
}
// Disuelve el grupo: sus hijos suben al grupo de arriba (o a la raiz) y siguen en el dibujo. Devuelve cuantos eran.
export function dissolveGrp(doc, id) {
  if (!doc.grps?.[id]) return 0;
  const up = doc.grps[id].grp, m = grpMembers(doc, id);
  for (const it of m) { const o = grpHolder(doc, it.k, it.id); if (up && doc.grps[up]) o.grp = up; else delete o.grp; }
  delete doc.grps[id];
  if (!Object.keys(doc.grps).length) delete doc.grps;
  return m.length;
}
// Borra el grupo, los que contiene y todo lo que tienen. Devuelve cuantos elementos borro.
export function deleteGrpAndMembers(doc, id) {
  if (!doc.grps?.[id]) return 0;
  const leaves = grpLeaves(doc, id);
  for (const g of [id, ...grpDescendants(doc, id)]) delete doc.grps[g];
  if (!Object.keys(doc.grps).length) delete doc.grps;
  deleteItems(doc, leaves);
  return leaves.length;
}
// cleanup: un grp que apunta a un grupo que ya no existe sobra, y un grupo sin nada desaparece (repetido: uno vacio puede dejar vacio al de arriba).
function cleanGrps(doc) {
  if (!doc.grps) return false;
  let changed = false;
  for (const coll of Object.values(GRP_COLL)) for (const o of Object.values(doc[coll] || {})) if (o.grp !== undefined && !doc.grps[o.grp]) { delete o.grp; changed = true; }
  for (let again = true; again;) {
    again = false;
    for (const id of Object.keys(doc.grps)) if (!grpMembers(doc, id).length) { delete doc.grps[id]; again = true; changed = true; }
  }
  if (!Object.keys(doc.grps).length) delete doc.grps;
  return changed;
}
// Puntos "malos" segun una prueba sobre su elemento: los de una capa que la cumple y los que solo usan elementos que la cumplen.
function pointsWhere(doc, bad) {
  const out = new Set(), used = {};
  const mark = (ids, o) => { const h = bad(o); for (const p of ids) { if (!p) continue; const u = (used[p] ||= { vis: false }); if (!h) u.vis = true; } };
  for (const l of Object.values(doc.lines)) mark([l.a, l.b], l);
  for (const c of Object.values(doc.circles)) mark([c.c], c);
  for (const a of Object.values(doc.arcs)) mark([a.c, a.a, a.b], a);
  for (const e of Object.values(doc.ellipses || {})) mark([e.c, e.a, e.b, e.p1, e.p2], e);
  for (const sp of Object.values(doc.splines || {})) mark(sp.pts, sp);
  for (const t of Object.values(doc.texts || {})) mark([t.pt], t);
  for (const [id, p] of Object.entries(doc.pts)) if (bad(p) || (used[id] && !used[id].vis)) out.add(id);
  return out;
}
// Puntos que no se ven por capas apagadas: los de una capa apagada y los que solo usan elementos ocultos.
export function layerHiddenPoints(doc) {
  if (!Object.values(doc.layers || {}).some((l) => !l.on)) return new Set();
  return pointsWhere(doc, (o) => isHidden(doc, o));
}
// Puntos que no se pueden elegir por capas bloqueadas (los de una capa bloqueada y los que solo usan elementos bloqueados).
export function layerLockedPoints(doc) {
  if (!Object.values(doc.layers || {}).some((l) => l.locked)) return new Set();
  return pointsWhere(doc, (o) => isLocked(doc, o));
}
// Una restriccion o cota se oculta si alguno de sus elementos o puntos esta oculto.
export function consHidden(doc, k, hp) {
  if (isHidden(doc, k)) return true; // una cota (o linea indicativa) en una capa apagada: no se dibuja ni se exporta, pero sigue midiendo o mandando
  for (const r of k.refs || []) {
    if (typeof r !== 'string') continue;
    if (hp.has(r)) return true;
    for (const c of ['lines', 'circles', 'arcs', 'ellipses', 'splines', 'texts']) {
      const o = doc[c]?.[r];
      if (o) { if (isHidden(doc, o)) return true; break; }
    }
  }
  return false;
}
// Copia del documento sin lo oculto por capas (para exportar y encuadrar). Sin capas apagadas devuelve el mismo doc.
export function visibleDoc(doc) {
  if (!Object.values(doc.layers || {}).some((l) => !l.on)) return doc;
  const hp = layerHiddenPoints(doc), out = { ...doc };
  for (const key of ['lines', 'circles', 'arcs', 'ellipses', 'splines', 'texts']) out[key] = Object.fromEntries(shownEntries(doc, key));
  out.pts = Object.fromEntries(Object.entries(doc.pts).filter(([id]) => !hp.has(id)));
  if (doc.images) out.images = Object.fromEntries(shownEntries(doc, 'images')); // una imagen en una capa apagada no se exporta
  out.cons = Object.fromEntries(Object.entries(doc.cons).filter(([, k]) => !consHidden(doc, k, hp)));
  out.hatches = Object.fromEntries(shownEntries(doc, 'hatches').filter(([, h]) => h.ids.every((i) => i in out.lines || i in out.circles || i in out.arcs || i in out.splines || i in (out.ellipses || {}))));
  return out;
}

export function addPoint(doc, x, y, auto = false) {
  const id = nextId(doc, 'p');
  doc.pts[id] = { x, y, fixed: false, auto };
  return id;
}

export function addLine(doc, a, b, style) {
  const id = nextId(doc, 'l');
  doc.lines[id] = { a, b, ...stamp(doc), ...style };
  return id;
}

export function addCircle(doc, c, r, style) {
  const id = nextId(doc, 'c');
  doc.circles[id] = { c, r, ...stamp(doc), ...style };
  return id;
}

// Arco antihorario de centro c desde el punto a hasta el punto b (r = radio inicial).
export function addArc(doc, c, a, b, r, style) {
  const id = nextId(doc, 'a');
  doc.arcs[id] = { c, a, b, r, ...stamp(doc), ...style };
  return id;
}

export function arcOf(doc, arc) {
  return arcSweepOf(doc.pts[arc.c], doc.pts[arc.a], doc.pts[arc.b]);
}

// Elipse: centro c, extremo a del primer eje y un punto b que define el 2.o eje (su distancia al primer eje
// es el semieje menor). Al crearla se agrega una restriccion oculta de 90 grados entre c-a y c-b, asi b queda
// en el extremo del 2.o eje.
// Elipse parcial (arco eliptico): ademas lleva p1 y p2, los puntos donde empieza y termina (antihorario de p1 a p2).
export function addEllipse(doc, c, a, b, style, p1 = null, p2 = null) {
  doc.ellipses ||= {};
  const id = nextId(doc, 'e');
  doc.ellipses[id] = { c, a, b, ...stamp(doc), ...style, ...(p1 && p2 ? { p1, p2 } : {}) };
  return id;
}
export const isPartial = (e) => !!(e.p1 && e.p2);
export function ellipseOf(doc, e) {
  const C = doc.pts[e.c], A = doc.pts[e.a], B = doc.pts[e.b];
  const ra = Math.hypot(A.x - C.x, A.y - C.y) || 1e-9, ux = (A.x - C.x) / ra, uy = (A.y - C.y) / ra;
  return { cx: C.x, cy: C.y, ra, rb: Math.abs((B.x - C.x) * uy - (B.y - C.y) * ux), ux, uy };
}
// Punto de la elipse g en el parametro t (0 = extremo del primer eje, antihorario) y parametro de un punto.
export function ellipsePoint(g, t) {
  const x = g.ra * Math.cos(t), y = g.rb * Math.sin(t);
  return { x: g.cx + x * g.ux - y * g.uy, y: g.cy + x * g.uy + y * g.ux };
}
export function ellipseParam(g, P) {
  const dx = P.x - g.cx, dy = P.y - g.cy;
  return Math.atan2((-dx * g.uy + dy * g.ux) / (g.rb || 1e-9), (dx * g.ux + dy * g.uy) / g.ra);
}
// Tramo que ocupa: { t0, sweep } (elipse completa: 0 y 2pi).
export function ellipseRange(doc, e, g = ellipseOf(doc, e)) {
  if (!isPartial(e) || !doc.pts[e.p1] || !doc.pts[e.p2]) return { t0: 0, sweep: TAU };
  const t0 = ellipseParam(g, doc.pts[e.p1]), t1 = ellipseParam(g, doc.pts[e.p2]);
  let sweep = (((t1 - t0) % TAU) + TAU) % TAU;
  if (sweep < 1e-9) sweep = TAU;
  return { t0, sweep };
}
// Poligonal de la elipse (n tramos por vuelta). Completa: cerrada (el ultimo punto repite el primero);
// parcial: de p1 a p2.
export function ellipsePolyline(doc, e, n = 96) {
  const g = ellipseOf(doc, e), out = [], { t0, sweep } = ellipseRange(doc, e, g);
  const m = sweep >= TAU - 1e-9 ? n : Math.max(4, Math.ceil((n * sweep) / TAU));
  for (let i = 0; i <= m; i++) out.push(ellipsePoint(g, t0 + (sweep * i) / m));
  return out;
}

// Spline que pasa por una lista de puntos reales del dibujo (se mueve con ellos).
export function addSpline(doc, ptIds, style, closed = false) {
  const id = nextId(doc, 's');
  doc.splines[id] = { pts: [...ptIds], closed, ...stamp(doc), ...style };
  return id;
}

// Poligonal muestreada del spline (coordenadas del modelo).
// sp.ts (parametros de los puntos) solo existe en los splines con relaciones: asi la curva que se dibuja es
// exactamente la que resolvio el solver. Sin relaciones se recalculan con la longitud de cuerda.
const polyCache = new Map();
export function splinePolyline(doc, sp, per = 16) {
  const P = sp.pts.map((p) => doc.pts[p]);
  let key = `${per}|${sp.closed ? 1 : 0}|${sp.ts ? sp.ts.join(',') : ''}`;
  for (const q of P) key += `|${q.x},${q.y}`;
  let hit = polyCache.get(key);
  if (!hit) {
    hit = splineSamples(P, sp.closed, per, sp.ts);
    if (polyCache.size > 300) polyCache.clear();
    polyCache.set(key, hit);
  }
  return hit;
}

// Texto con punto de insercion (un punto real del documento, asi admite restricciones).
// anchor: 'tl','tc','tr','ml','mc','mr','bl','bc','br' (vertical + horizontal); ang en grados.
export function addText(doc, pt, text, opts = {}) {
  const id = nextId(doc, 't');
  doc.texts[id] = { ...stamp(doc), pt, text, h: opts.h ?? 4, ang: opts.ang ?? 0, anchor: opts.anchor ?? 'bl', color: opts.color ?? 'auto', readable: opts.readable ?? true, ...(opts.font ? { font: opts.font } : {}) };
  if (opts.layer) doc.texts[id].layer = opts.layer;
  return id;
}

// Numeracion de restricciones: cada tipo cuenta aparte (V1, V2, ⟂1, ∥1...). Las que involucran varios
// elementos comparten un solo numero. "Punto sobre" y "coincidente" son la misma familia (●). Las ocultas
// y las cotas no se numeran. El numero no se reutiliza al borrar.
export const CON_GROUP = { H: 'H', V: 'V', PAR: 'PAR', PERP: 'PERP', EQL: 'EQ', EQR: 'EQ', EQD: 'EQ', COI: 'COI', PONL: 'COI', PONC: 'COI', PONS: 'COI', PONE: 'COI', COL: 'COL', MID: 'MID', CONC: 'CONC', TANLC: 'TAN', TANEP: 'TAN', TANCC: 'TAN', TANLS: 'TAN', TANCS: 'TAN', TANLE: 'TAN', TANCE: 'TAN', TANEE: 'TAN', GEAR: 'GEAR', RACK: 'RACK', DSH: 'DSH', DSV: 'DSV' };
export const CON_GLYPH = { H: 'H', V: 'V', DSH: '↔', DSV: '↕', PAR: '∥', PERP: '⟂', EQ: '=', COI: '●', COL: 'Col', MID: 'M', CONC: '◎', TAN: 'T', GEAR: 'G', RACK: 'Cr' };
export const conTag = (k) => (CON_GROUP[k.t] ? CON_GLYPH[CON_GROUP[k.t]] + (k.n ?? '') : '');
// Cotas con nombre: D (distancia), A (angulo), R (radio de arco), O (diametro de circulo), numeradas por letra
// y sin reutilizar numeros. El nombre se puede cambiar; las formulas de otras cotas lo usan como variable.
export const DIM_TYPES = ['DIST', 'DISTPL', 'ANG', 'RAD', 'DRAD'];
export const DIM_KIND = { D: 'Distancia', A: 'Ángulo', R: 'Radio', O: 'Diámetro' };
export const isNamedDim = (k) => DIM_TYPES.includes(k.t) && k.v !== undefined && (!k.hidden || !!k.vec); // la magnitud de un vector es oculta pero con nombre
export const dimLetter = (doc, k) => (k.t === 'ANG' ? 'A' : k.t === 'RAD' ? (k.refs[0] in doc.circles ? 'O' : 'R') : 'D');
const nameTaken = (doc, name) => Object.values(doc.cons).some((k) => k.name === name);
function giveName(doc, con) {
  doc.cnd ||= {};
  const L = dimLetter(doc, con);
  do { doc.cnd[L] = (doc.cnd[L] || 0) + 1; } while (nameTaken(doc, L + doc.cnd[L]));
  con.name = L + doc.cnd[L];
}
// Operaciones que crean varias relaciones de una vez (matrices, espejo, redondeo, chaflan, poligono, dividir):
// cada relacion creada dentro de withOp guarda op: id, y doc.ops[id] = { t, n } dice de que operacion salio
// («Matriz circular 2»). Asi el arbol agrupa las automaticas por su origen. Una operacion dentro de otra
// pertenece a la de fuera (un redondeo que llama a otro). Si no creo ninguna relacion, no queda registrada.
let curOp = null;
export function withOp(doc, t, fn) {
  if (curOp) return fn();
  doc.ops ||= {}; doc.opn ||= {};
  const id = nextId(doc, 'o');
  curOp = { doc, id, used: false };
  doc.ops[id] = { t, n: (doc.opn[t] = (doc.opn[t] || 0) + 1) };
  try { return fn(); } finally {
    if (!curOp.used) { delete doc.ops[id]; doc.opn[t] -= 1; }
    curOp = null;
  }
}

export function addCon(doc, con) {
  const id = nextId(doc, 'k');
  // dentro de una operacion, la relacion es suya; fuera, una copia pegada no hereda la operacion del original
  if (curOp && curOp.doc === doc) { con.op = curOp.id; curOp.used = true; } else delete con.op;
  delete con.n;
  if (isNamedDim(con)) { if (!con.name || nameTaken(doc, con.name)) giveName(doc, con); } else delete con.name;
  const g = CON_GROUP[con.t];
  if (g && !con.hidden) { doc.cn ||= {}; con.n = doc.cn[g] = (doc.cn[g] || 0) + 1; }
  if (!con.hidden && (DIM_TYPES.includes(con.t) || con.t === 'LEAD') && !con.layer) Object.assign(con, stamp(doc)); // la capa actual, como cualquier elemento
  doc.cons[id] = con;
  return id;
}
// Nombres para cotas sin nombre o repetidas (dibujos viejos, copias): por orden de creacion.
export function nameDims(doc) {
  const ids = Object.keys(doc.cons).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))), seen = new Set();
  doc.cnd ||= {};
  for (const id of ids) { // los contadores nunca quedan por debajo de un nombre ya usado
    const m = /^([DARO])(\d+)$/.exec(doc.cons[id].name || '');
    if (m) doc.cnd[m[1]] = Math.max(doc.cnd[m[1]] || 0, Number(m[2]));
  }
  for (const id of ids) {
    const k = doc.cons[id];
    if (!isNamedDim(k)) { if (k.name) delete k.name; continue; }
    if (!k.name || seen.has(k.name)) { delete k.name; giveName(doc, k); }
    seen.add(k.name);
  }
}
// Dibujos guardados antes de la numeracion: se numeran en el orden en que se crearon.
export function ensureNumbers(doc) {
  nameDims(doc);
  doc.cn ||= {};
  const ids = Object.keys(doc.cons).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  for (const g of new Set(Object.values(CON_GROUP))) {
    for (const id of ids) {
      const k = doc.cons[id];
      if (CON_GROUP[k.t] !== g || k.hidden || k.n !== undefined) continue;
      k.n = doc.cn[g] = (doc.cn[g] || 0) + 1;
    }
  }
}

// Identificadores de geometria que una restriccion referencia (para borrado).
export function conRefs(con) {
  return con.refs || [];
}

export function pointsUsed(doc) {
  const used = new Set();
  for (const l of Object.values(doc.lines)) { used.add(l.a); used.add(l.b); }
  for (const c of Object.values(doc.circles)) used.add(c.c);
  for (const a of Object.values(doc.arcs)) { used.add(a.c); used.add(a.a); used.add(a.b); }
  for (const e of Object.values(doc.ellipses || {})) { used.add(e.c); used.add(e.a); used.add(e.b); if (e.p1) used.add(e.p1); if (e.p2) used.add(e.p2); }
  for (const t of Object.values(doc.texts || {})) used.add(t.pt);
  for (const sp of Object.values(doc.splines || {})) for (const p of sp.pts) used.add(p);
  for (const a of Object.values(doc.acts || {})) for (const p of a.kind === 'MR' ? [a.c] : [a.p1, a.p2]) used.add(p); // actuadores
  for (const k of Object.values(doc.cons)) for (const r of conRefs(k)) used.add(r);
  return used;
}

// Elimina lo que quedo huerfano: restricciones con referencias muertas, rellenos sin
// contorno y puntos automaticos sin uso.
export function cleanup(doc) {
  const exists = (id) => id in doc.pts || id in doc.lines || id in doc.circles || id in doc.arcs || id in (doc.splines || {}) || id in (doc.ellipses || {});
  let changed = true;
  while (changed) {
    changed = false;
    for (const [id, k] of Object.entries(doc.cons)) {
      if (!conRefs(k).every(exists) || (k.vec && !(k.vec in doc.lines)) || (k.shape && !(k.shape in (doc.splines || {})))) { delete doc.cons[id]; changed = true; } // k.vec: magnitud de un vector que ya no existe
    }
    for (const [id, l] of Object.entries(doc.lines)) if (Array.isArray(l.mc) && !((doc.circles[l.mc[0]] || doc.arcs?.[l.mc[0]])?.cm)) { delete doc.lines[id]; changed = true; } // eje de una marca de centro que ya no existe (centers.js)
    for (const [id, a] of Object.entries(doc.acts || {})) { // un actuador cuya linea o puntos ya no existen
      const ok = a.kind === 'MR' ? doc.lines[a.line] && (a.c === doc.lines[a.line].a || a.c === doc.lines[a.line].b) : doc.pts[a.p1] && doc.pts[a.p2];
      if (!ok) { delete doc.acts[id]; changed = true; }
    }
    for (const s of Object.values(doc.sims || {})) { // un controlador de simulacion pierde los actuadores que ya no existen (el vacio se conserva)
      const keep = (s.acts || []).filter((id) => doc.acts?.[id]);
      if (keep.length !== (s.acts || []).length) { s.acts = keep; changed = true; }
    }
    for (const [id, sp] of Object.entries(doc.splines || {})) {
      const keep = sp.pts.filter((p) => p in doc.pts);
      if (keep.length !== sp.pts.length) { sp.pts = keep; changed = true; }
      if (sp.pts.length < 2) { delete doc.splines[id]; changed = true; }
    }
    for (const [id, e] of Object.entries(doc.ellipses || {})) if (!(e.c in doc.pts && e.a in doc.pts && e.b in doc.pts) || (isPartial(e) && !(e.p1 in doc.pts && e.p2 in doc.pts))) { delete doc.ellipses[id]; changed = true; }
    // un spline sin relaciones no conserva parametros fijos
    for (const [id, sp] of Object.entries(doc.splines || {})) {
      if (sp.ts && !Object.values(doc.cons).some((k) => (k.t === 'PONS' || k.t === 'TANLS' || k.t === 'TANCS') && k.refs[1] === id)) delete sp.ts;
    }
    for (const id of Object.keys(doc.traces || {})) if (!(id in doc.pts)) { delete doc.traces[id]; changed = true; }
    for (const [id, p] of Object.entries(doc.pts)) if (p.mark && !(p.mark in doc.lines)) { delete p.mark; delete p.mark0; changed = true; } // marca de referencia cuya linea ya no existe
    for (const [id, t] of Object.entries(doc.texts || {})) {
      if (!(t.pt in doc.pts) || (t.vecOf && !(t.vecOf in doc.lines))) { delete doc.texts[id]; changed = true; }
      else if (t.ref && !(t.ref in doc.lines)) delete t.ref; // la linea de referencia ya no existe: queda con su desfase
    }
    for (const [id, h] of Object.entries(doc.hatches)) {
      h.ids = h.ids.filter((e) => e in doc.lines || e in doc.circles || e in doc.arcs || e in (doc.splines || {}) || e in (doc.ellipses || {}));
      if (!h.ids.length) { delete doc.hatches[id]; changed = true; }
    }
    // grupos de contorno: un ctr sin grupo declarado sobra; un grupo con menos de 2 miembros se disuelve
    const ctrN = {};
    for (const coll of Object.keys(CTR_COLLS)) for (const o of Object.values(doc[coll] || {})) {
      if (!o.ctr) continue;
      if (!doc.ctrs?.[o.ctr]) { delete o.ctr; changed = true; } else ctrN[o.ctr] = (ctrN[o.ctr] || 0) + 1;
    }
    for (const id of Object.keys(doc.ctrs || {})) if ((ctrN[id] || 0) < 2) { dissolveCtr(doc, id); changed = true; }
    if (cleanGrps(doc)) changed = true;
    const used = pointsUsed(doc);
    for (const [id, p] of Object.entries(doc.pts)) {
      if (p.auto && !used.has(id)) { delete doc.pts[id]; changed = true; }
    }
  }
}

// Los puntos que definen un elemento (para quitarlos con el si nadie mas los usa).
const ownPoints = (doc, k, id) => {
  const o = k === 'ln' ? doc.lines[id] : k === 'ci' ? doc.circles[id] : k === 'ar' ? doc.arcs[id] : k === 'el' ? doc.ellipses?.[id] : k === 'sp' ? doc.splines?.[id] : null;
  if (!o) return [];
  return k === 'ln' ? [o.a, o.b] : k === 'ci' ? [o.c] : k === 'ar' ? [o.c, o.a, o.b] : k === 'el' ? [o.c, o.a, o.b, o.p1, o.p2] : o.pts;
};
// opts.orphans: al borrar lineas, circulos, arcos, elipses o splines, sus puntos que ya no usa nada (ni otro elemento, ni un texto, ni una relacion o cota)
// se van con ellos, sean automaticos o no, y lo que genera un script se respeta. Asi borrar no depende de si «Puntos» esta visible: con «Puntos» encendido un
// cuadro de seleccion toma tambien los puntos, con «Puntos» apagado no, y los puntos quedaban sueltos.
export function deleteItems(doc, items, opts = {}) {
  const cand = opts.orphans ? [...new Set(items.flatMap(({ k, id }) => ownPoints(doc, k, id)).filter(Boolean))] : [];
  // Borrado a mano de un eje de marca de centro (o de una punta suya): se quita la marca entera; si no, syncMarkAxes la vuelve a crear.
  let marks = 0;
  if (opts.orphans) for (const { k, id } of items) {
    const ls = k === 'ln' ? [doc.lines[id]] : k === 'pt' ? Object.values(doc.lines).filter((l) => l.a === id || l.b === id) : [];
    for (const l of ls) {
      const o = Array.isArray(l?.mc) && (doc.circles[l.mc[0]] || doc.arcs?.[l.mc[0]]);
      if (o && o.cm) { delete o.cm; delete o.cml; delete o.cma; marks++; }
    }
  }
  deleteItemsRaw(doc, items);
  if (marks) cleanup(doc); // tambien el otro eje
  if (!cand.length) return;
  const used = pointsUsed(doc), gen = new Set(Object.values(doc.gen?.map || {}));
  let any = false;
  for (const id of cand) if (doc.pts[id] && !used.has(id) && !gen.has(id)) { delete doc.pts[id]; any = true; }
  if (any) cleanup(doc);
}
function deleteItemsRaw(doc, items) {
  for (const { k, id } of items) {
    if (k === 'pt') {
      for (const [lid, l] of Object.entries(doc.lines)) if (l.a === id || l.b === id) delete doc.lines[lid];
      for (const [cid, c] of Object.entries(doc.circles)) if (c.c === id) delete doc.circles[cid];
      for (const [aid, a] of Object.entries(doc.arcs)) if (a.c === id || a.a === id || a.b === id) delete doc.arcs[aid];
      for (const [eid, e] of Object.entries(doc.ellipses || {})) if (e.c === id || e.a === id || e.b === id || e.p1 === id || e.p2 === id) delete doc.ellipses[eid];
      delete doc.pts[id];
    } else if (k === 'ln') delete doc.lines[id];
    else if (k === 'ci') delete doc.circles[id];
    else if (k === 'ar') delete doc.arcs[id];
    else if (k === 'tx') delete doc.texts[id];
    else if (k === 'sp') delete doc.splines[id];
    else if (k === 'el') delete doc.ellipses[id];
    else if (k === 'ha') delete doc.hatches[id];
    else if (k === 'co') delete doc.cons[id];
  }
  // sin su cota visible, las distancias de una equidistante sobran: las curvas quedan libres
  for (const [id, k] of Object.entries(doc.cons)) if (k.of && !doc.cons[k.of]) delete doc.cons[id];
  cleanup(doc);
}

export const clone = (o) => JSON.parse(JSON.stringify(o));

// Puntos del arco muestreados de a a b (antihorario), n segmentos por vuelta completa = 90.
export function arcSamples(doc, arc) {
  const c = doc.pts[arc.c];
  const { a0, sweep } = arcOf(doc, arc);
  const n = Math.max(6, Math.ceil((sweep / TAU) * 90));
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + (sweep * i) / n;
    out.push({ x: c.x + arc.r * Math.cos(t), y: c.y + arc.r * Math.sin(t) });
  }
  return out;
}

// Contornos de un relleno: lista de poligonos {pts:[{x,y}]} (lineas y arcos encadenados
// por puntos compartidos; los arcos se muestrean) y circulos {c,r}. ed: los elementos de cada lazo, en orden
// (fwd: recorrido de a a b); open: el lazo no cierra.
export function hatchLoops(doc, h) {
  const loops = [];
  const spl = doc.splines || {};
  const ell = doc.ellipses || {};
  const edges = h.ids.filter((i) => i in doc.lines || i in doc.arcs || (i in spl && !spl[i].closed) || (i in ell && isPartial(ell[i]) && ell[i].p1 in doc.pts && ell[i].p2 in doc.pts));
  const ends = (id) => (id in doc.lines ? [doc.lines[id].a, doc.lines[id].b] : id in spl ? [spl[id].pts[0], spl[id].pts[spl[id].pts.length - 1]] : id in ell ? [ell[id].p1, ell[id].p2] : [doc.arcs[id].a, doc.arcs[id].b]);
  const used = new Set();
  const byPoint = new Map();
  // dos extremos son el mismo nodo si comparten punto o coinciden en el plano (dibujos con puntos duplicados en una esquina)
  const K = (p) => { const q = doc.pts[p]; return q ? `${Math.round(q.x * 1e4)},${Math.round(q.y * 1e4)}` : p; };
  for (const id of edges) for (const p of ends(id)) {
    const k = K(p);
    if (!byPoint.has(k)) byPoint.set(k, []);
    byPoint.get(k).push(id);
  }
  // puntos al recorrer la arista id saliendo de 'from' (sin repetir 'from', con el extremo lejano)
  const walk = (id, from) => {
    const [ea, eb] = ends(id);
    const fwd = K(from) === K(ea);
    if (id in doc.lines) return [fwd ? eb : ea];
    const smp = id in spl ? splinePolyline(doc, spl[id], 12) : id in ell ? ellipsePolyline(doc, ell[id], 96) : arcSamples(doc, doc.arcs[id]);
    return fwd ? smp.slice(1) : smp.slice(0, -1).reverse();
  };
  const pt = (x) => (typeof x === 'string' ? doc.pts[x] && { x: doc.pts[x].x, y: doc.pts[x].y } : x);
  // dos aristas iguales (mismos extremos y misma forma, p. ej. una elipse dibujada dos veces) cuentan una vez:
  // si no, la segunda se recorre de vuelta y deja el lazo sin cerrar
  const seen = new Set();
  for (const id of edges) {
    const [ea, eb] = ends(id), w = walk(id, ea), m = w[Math.floor(w.length / 2)], mp = typeof m === 'string' ? doc.pts[m] : m;
    const sig = [K(ea), K(eb)].sort().join('|') + '|' + (mp ? `${Math.round(mp.x * 1e3)},${Math.round(mp.y * 1e3)}` : '');
    if (seen.has(sig)) used.add(id); else seen.add(sig);
  }
  for (const start of edges) {
    if (used.has(start)) continue;
    used.add(start);
    const [sa] = ends(start);
    const seq = [sa, ...walk(start, sa)], ed = [{ id: start, fwd: true }];
    let cur = ends(start)[1];
    for (;;) {
      if (K(cur) === K(sa)) break; // el lazo ya se cerro
      const next = (byPoint.get(K(cur)) || []).find((i) => !used.has(i));
      if (!next) break;
      used.add(next);
      const w = walk(next, cur);
      seq.push(...w);
      const e = ends(next);
      ed.push({ id: next, fwd: K(e[0]) === K(cur) });
      cur = K(e[0]) === K(cur) ? e[1] : e[0];
    }
    const pts = seq.map(pt).filter(Boolean);
    if (pts.length >= 3) loops.push({ pts, ed, open: K(cur) !== K(sa) });
  }
  for (const id of h.ids) if (id in spl && spl[id].closed) loops.push({ pts: splinePolyline(doc, spl[id], 12).slice(0, -1), ed: [{ id, fwd: true }] });
  for (const id of h.ids) if (id in ell && !isPartial(ell[id])) loops.push({ pts: ellipsePolyline(doc, ell[id], 96).slice(0, -1), ed: [{ id, fwd: true }] });
  for (const id of h.ids) if (id in doc.circles) {
    const c = doc.circles[id];
    const p = doc.pts[c.c];
    if (p) loops.push({ c: { x: p.x, y: p.y }, r: c.r, ed: [{ id, fwd: true }] });
  }
  return loops;
}
