// Propiedades de los elementos con la notacion «.»: p12.x es la coordenada x del punto p12. Sin DOM.
// Se leen en cualquier formula (cotas, textos p12.x=, variables, actuadores, graficas) y siempre valen lo que tiene el dibujo ahora.
//   punto:   x, y
//   linea:   len (o L: longitud), ang (angulo de a hacia b, en radianes: vale como un angulo)
//   circulo: r, d (diametro), x, y (centro)
//   arco:    r, x, y (centro)
//   contorno (un grupo, k1): L o len (perimetro: suma de sus elementos), area (solo si forma UNA cadena cerrada) y n (cuantos elementos tiene)
//   spline:  n (cuantos puntos tiene)
//   elipse:  x, y (centro), ra, rb (semiejes 1 y 2), ang (angulo del eje 1, en radianes) y, el arco eliptico, sweep (lo que barra de p1 a p2: angulo parametrico)
import { ctrMembers, grpLeaves, arcOf, ellipsePolyline, splinePolyline, ellipseOf, ellipseRange, isPartial } from './model.js';
import { elementValue } from './topo.js';
import { ctrState } from './tree.js';
import { normName } from './expr.js';
import { isValidElName, setNames, nameToId, NAMED } from './names.js';
const NAME = /^([A-Za-z]+\d+)\.([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]\w*)$/;
const num = (v) => ({ v, r: false });
const ang = (v) => ({ v, r: true });

// Los puntos de un elemento de un grupo de contorno, de su inicio a su fin (las lineas y los arcos con exactitud suficiente; arcos a medio grado).
function ctrPoly(doc, it) {
  if (it.k === 'ln') { const l = doc.lines[it.id]; return l && doc.pts[l.a] && doc.pts[l.b] ? [doc.pts[l.a], doc.pts[l.b]] : []; }
  if (it.k === 'ar') {
    const a = doc.arcs[it.id], C = a && doc.pts[a.c]; if (!C || !doc.pts[a.a] || !doc.pts[a.b]) return [];
    const { a0, sweep } = arcOf(doc, a), n = Math.max(4, Math.ceil(Math.abs(sweep) / (Math.PI / 360))), out = [];
    for (let i = 0; i <= n; i++) { const t = a0 + (sweep * i) / n; out.push({ x: C.x + a.r * Math.cos(t), y: C.y + a.r * Math.sin(t) }); }
    return out;
  }
  if (it.k === 'el') { const e = doc.ellipses[it.id]; return e ? ellipsePolyline(doc, e, 360) : []; }
  if (it.k === 'sp') { const sp = doc.splines[it.id]; return sp ? splinePolyline(doc, sp, 32) : []; }
  return [];
}
const plen = (P) => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); return s; };
// Perimetro y area de un grupo de contorno. El perimetro suma sus elementos (lineas y arcos exactos; elipses y splines por muestreo); el area, solo si los miembros
// forman UNA cadena cerrada: se encadenan en el orden en que se recorren y se aplica la formula del area de un poligono (con un contorno que se cruza a si mismo
// da el area neta, no la suma de las regiones).
function ctrProp(doc, id, prop) {
  if (prop !== 'L' && prop !== 'len' && prop !== 'area') return null;
  const m = ctrMembers(doc, id);
  if (m.length < 2) return null;
  if (prop !== 'area') {
    let L = 0;
    for (const it of m) {
      if (it.k === 'ar') { const a = doc.arcs[it.id], C = a && doc.pts[a.c]; if (C && doc.pts[a.a] && doc.pts[a.b]) L += a.r * arcOf(doc, a).sweep; }
      else L += plen(ctrPoly(doc, it));
    }
    return num(L);
  }
  const c = ctrState(doc, id).comp;
  if (!c || !c.closed) return null;
  let poly = [];
  for (const it of c.items) {
    let P = ctrPoly(doc, it); if (P.length < 2) return null;
    if (poly.length) {
      const end = poly[poly.length - 1], d0 = Math.hypot(P[0].x - end.x, P[0].y - end.y), d1 = Math.hypot(P[P.length - 1].x - end.x, P[P.length - 1].y - end.y);
      if (d1 < d0) P = [...P].reverse();
      P = P.slice(1);
    }
    poly = poly.concat(P);
  }
  let A = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; A += p.x * q.y - q.x * p.y; }
  return num(Math.abs(A) / 2);
}

// Registro de clases de elementos: cada coleccion del dibujo es una «clase» con sus atributos. Un atributo es { get(doc, id) -> {v, r} | null, rad?: true si vale un angulo }.
// Es el unico lugar donde se declara que atributos tiene cada clase: propOf, geoVars, isGeoName, el autocompletado y las pruebas leen de aqui. Los atributos que no se
// guardan (len, area, ra, sweep…) se derivan del dibujo y los cambia el solver, no una asignacion.
const GEO_NUM = (f) => ({ get: (doc, id) => { const v = f(doc, id); return v === null || v === undefined ? null : num(v); } });
const GEO_ANG = (f) => ({ get: (doc, id) => { const v = f(doc, id); return v === null || v === undefined ? null : ang(v); }, rad: true });
const ends = (doc, id) => { const l = doc.lines[id], A = l && doc.pts[l.a], B = l && doc.pts[l.b]; return A && B ? [A, B] : null; };
const ctr = (doc, id) => { const o = doc.circles[id] || doc.arcs[id]; return o && doc.pts[o.c] ? [o, doc.pts[o.c]] : null; };
const elg = (doc, id) => { const el = doc.ellipses[id]; return el && doc.pts[el.c] && doc.pts[el.a] && doc.pts[el.b] ? [el, ellipseOf(doc, el)] : null; };
const grpAttr = (pr) => GEO_NUM((doc, id) => { const v = elementValue(doc, id); return v && Number.isFinite(v[pr]) ? v[pr] : null; });
const lineLen = GEO_NUM((doc, id) => { const e = ends(doc, id); return e ? Math.hypot(e[1].x - e[0].x, e[1].y - e[0].y) : null; });
export const GEO_CLASSES = {
  pts: { label: 'punto', attrs: { x: GEO_NUM((doc, id) => doc.pts[id]?.x), y: GEO_NUM((doc, id) => doc.pts[id]?.y) } },
  lines: { label: 'linea', attrs: { len: lineLen, L: lineLen, ang: GEO_ANG((doc, id) => { const e = ends(doc, id); return e ? Math.atan2(e[1].y - e[0].y, e[1].x - e[0].x) : null; }) } },
  circles: { label: 'circulo', attrs: { r: GEO_NUM((doc, id) => ctr(doc, id)?.[0].r), d: GEO_NUM((doc, id) => { const c = ctr(doc, id); return c ? 2 * c[0].r : null; }), x: GEO_NUM((doc, id) => ctr(doc, id)?.[1].x), y: GEO_NUM((doc, id) => ctr(doc, id)?.[1].y) } },
  arcs: { label: 'arco', attrs: { r: GEO_NUM((doc, id) => ctr(doc, id)?.[0].r), x: GEO_NUM((doc, id) => ctr(doc, id)?.[1].x), y: GEO_NUM((doc, id) => ctr(doc, id)?.[1].y) } },
  ctrs: { label: 'contorno', attrs: { L: GEO_NUM((doc, id) => ctrProp(doc, id, 'L')?.v), len: GEO_NUM((doc, id) => ctrProp(doc, id, 'len')?.v), area: GEO_NUM((doc, id) => ctrProp(doc, id, 'area')?.v), n: GEO_NUM((doc, id) => ctrMembers(doc, id).length) } },
  splines: { label: 'spline', attrs: { n: GEO_NUM((doc, id) => doc.splines[id].pts.length) } },
  ellipses: { label: 'elipse', attrs: {
    x: GEO_NUM((doc, id) => elg(doc, id)?.[1].cx), y: GEO_NUM((doc, id) => elg(doc, id)?.[1].cy), ra: GEO_NUM((doc, id) => elg(doc, id)?.[1].ra), rb: GEO_NUM((doc, id) => elg(doc, id)?.[1].rb),
    ang: GEO_ANG((doc, id) => { const g = elg(doc, id)?.[1]; return g ? Math.atan2(g.uy, g.ux) : null; }),
    sweep: GEO_ANG((doc, id) => { const e = elg(doc, id); return e && isPartial(e[0]) && doc.pts[e[0].p1] && doc.pts[e[0].p2] ? ellipseRange(doc, e[0], e[1]).sweep : null; }),
  } },
  grps: { label: 'grupo', attrs: Object.fromEntries(['n', 'xmin', 'xmax', 'ymin', 'ymax', 'w', 'h'].map((p) => [p, grpAttr(p)])) },
};
// La coleccion de un id (el orden es el de siempre: un id solo esta en una, pero ctrs/splines/ellipses/grps se miran antes).
const collOf = (doc, id) => { for (const k of ['ctrs', 'splines', 'ellipses', 'grps', 'pts', 'lines']) if (doc[k]?.[id]) return k; return doc.circles?.[id] ? 'circles' : doc.arcs?.[id] ? 'arcs' : null; };
export const geoClassOf = (doc, id) => collOf(doc, id);
export const geoAttrNames = (coll) => Object.keys(GEO_CLASSES[coll]?.attrs || {});
export function propOf(doc, id, prop) {
  const k = collOf(doc, id), at = k && Object.prototype.hasOwnProperty.call(GEO_CLASSES[k].attrs, prop) ? GEO_CLASSES[k].attrs[prop] : null;
  return at ? at.get(doc, id) : null;
}
const PROPS = Object.fromEntries(Object.entries(GEO_CLASSES).map(([k, c]) => [k, Object.keys(c.attrs)]));

// Los nombres que el usuario puso a puntos, lineas, circulos, arcos, grupos y contornos (name): nombre normalizado -> id. Solo los que pueden usarse como nombre (ver names.js) y no chocan
// con una cota (la cota gana, como una variable de texto: un dibujo anterior no cambia). Un nombre repetido no llama a ninguno.
export function elementNames(doc) {
  const m = new Map(), dup = new Set(), cons = new Set(Object.values(doc.cons).map((k) => k.name).filter(Boolean));
  const add = (raw, id) => { if (!isValidElName(raw)) return; const n = normName(raw); if (cons.has(n)) return; if (m.has(n)) dup.add(n); else m.set(n, id); };
  for (const [coll] of NAMED) for (const [id, o] of Object.entries(doc[coll] || {})) if (o.name) add(o.name, id);
  for (const n of dup) m.delete(n); // dos elementos con el mismo nombre (una copia de un grupo lo hereda): ninguno se llama por el, en vez de elegir uno al azar
  return m;
}
// «nombre.prop» de un elemento llamado por su nombre -> [id, prop]; «p12.x» -> [p12, x]
function splitGeo(name) {
  const s = String(name), m = NAME.exec(s);
  if (m) return [m[1], m[2]];
  const i = s.lastIndexOf('.');
  if (i < 1) return null;
  const id = nameToId(normName(s.slice(0, i))), pr = s.slice(i + 1);
  return id && /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]\w*$/.test(pr) ? [id, pr] : null;
}
// Todas las propiedades: { 'p12.x': { v, r }, ... }; con nombre de usuario tambien «ini.x» (lo mismo que p12.x)
export function geoVars(doc) {
  const out = {}, names = elementNames(doc);
  setNames(names); // lo leen el evaluador (expr.js) y checkElName; cada vez que se arman las variables del dibujo
  for (const [key, props] of Object.entries(PROPS)) for (const id of Object.keys(doc[key] || {})) for (const pr of props) { const x = propOf(doc, id, pr); if (x) out[id + '.' + pr] = x; }
  for (const [n, id] of names) for (const props of Object.values(PROPS)) for (const pr of props) { const x = out[id + '.' + pr]; if (x) out[n + '.' + pr] = x; }
  return out;
}
// ¿«p12.x» (o «ini.x») es una propiedad que existe en el dibujo?
export function isGeoName(doc, name) {
  const m = splitGeo(name);
  return !!m && !!propOf(doc, m[0], m[1]);
}
// Puntos que fijan la propiedad (para tratarlos como entradas de una formula).
export function geoPoints(doc, name) {
  const m = splitGeo(name);
  if (!m) return [];
  const id = m[0];
  if (doc.pts[id]) return [id];
  if (doc.ctrs?.[id]) { // un contorno depende de los puntos de todos sus elementos
    const out = new Set();
    for (const it of ctrMembers(doc, id)) {
      const o = doc[{ ln: 'lines', ar: 'arcs', el: 'ellipses', sp: 'splines' }[it.k]][it.id];
      for (const p of it.k === 'sp' ? o.pts : [o.a, o.b, o.c, o.p1, o.p2]) if (p) out.add(p);
    }
    return [...out];
  }
  if (doc.grps?.[id]) { // un grupo depende de los puntos de todo lo que contiene
    const out = new Set();
    for (const it of grpLeaves(doc, id)) {
      if (it.k === 'pt') out.add(it.id);
      else if (it.k === 'tx') { const t = doc.texts?.[it.id]; if (t?.pt) out.add(t.pt); }
      else { const o = doc[{ ln: 'lines', ar: 'arcs', el: 'ellipses', sp: 'splines', ci: 'circles' }[it.k]]?.[it.id]; if (o) for (const p of it.k === 'sp' ? o.pts : [o.a, o.b, o.c, o.p1, o.p2]) if (p) out.add(p); }
    }
    return [...out];
  }
  if (doc.ellipses?.[id]) { const e = doc.ellipses[id]; return [e.c, e.a, e.b, e.p1, e.p2].filter(Boolean); }
  if (doc.lines[id]) return [doc.lines[id].a, doc.lines[id].b];
  const o = doc.circles[id] || doc.arcs[id];
  return o ? [o.c] : [];
}
