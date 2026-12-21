// Linea de centro entre dos aristas que representan una superficie cilindrica (el eje de un agujero o de un vastago en vista lateral).
// Es una linea normal (tipo «eje», trazo fino) con una propiedad: axis = [lineaA, lineaB]. Sus extremos NO son incognitas del solver:
// se recalculan despues de cada cambio a partir de las dos aristas (updateCenterlines), asi la linea de centro las sigue al moverlas,
// girarlas o cambiar el diametro, sin restricciones nuevas. Se borra como cualquier linea; si se borra una de las aristas, queda
// como linea ordinaria.
import { addPoint, addLine } from './model.js';

export const CL_EXT = 3; // lo que sobresale de las aristas en cada extremo, en mm (en unidades del dibujo: clExt)
// mm a unidades del dibujo: con el sistema anglosajon 1 unidad es 1 in (doc.mmu = 25,4) y 3 sin convertir serian 3 in
const fromMm = (doc, v) => v / (doc?.mmu > 0 ? doc.mmu : 1);
export const clExt = (doc) => fromMm(doc, CL_EXT);
export const CL_MAX_DEG = 15; // mas de esto entre las dos aristas ya no es un cilindro (se permite poco: conos suaves)

const dirOf = (doc, l) => { const a = doc.pts[l.a], b = doc.pts[l.b]; const d = Math.hypot(b.x - a.x, b.y - a.y); return d < 1e-9 ? null : { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; };

// Eje entre dos lineas casi paralelas: { a, b, deg, c, u, s0, s1 } o null. El eje pasa a media distancia y cubre las dos aristas mas ext por cada
// lado (ext: un numero para los dos extremos o [e0, e1]). c = punto por el que pasa, u = su direccion unitaria, s0 y s1 = donde empiezan y acaban
// las aristas medidos desde c a lo largo de u (sin la extension).
export function axisBetween(doc, la, lb, ext = clExt(doc)) {
  const [e0, e1] = Array.isArray(ext) ? ext : [ext, ext];
  const A = doc.lines[la], B = doc.lines[lb];
  if (!A || !B) return null;
  const ua = dirOf(doc, A), ub = dirOf(doc, B);
  if (!ua || !ub) return null;
  const sg = ua.x * ub.x + ua.y * ub.y >= 0 ? 1 : -1; // aristas dibujadas en sentido contrario
  // direccion: la suma de los VECTORES de las aristas (no de sus unitarios): es la recta que une los puntos medios de las puntas de enfrente, la misma que
  // el solver ata a la linea de centro (centerlinePrims), asi una restriccion con ella se cumple tambien sobre el eje dibujado. Con aristas paralelas, igual que antes.
  const va = { x: doc.pts[A.b].x - doc.pts[A.a].x, y: doc.pts[A.b].y - doc.pts[A.a].y }, vb = { x: doc.pts[B.b].x - doc.pts[B.a].x, y: doc.pts[B.b].y - doc.pts[B.a].y };
  let ux = va.x + sg * vb.x, uy = va.y + sg * vb.y; const n = Math.hypot(ux, uy);
  if (n < 1e-9) return null;
  ux /= n; uy /= n;
  const deg = (Math.acos(Math.max(-1, Math.min(1, Math.abs(ua.x * ub.x + ua.y * ub.y)))) * 180) / Math.PI;
  const P = [doc.pts[A.a], doc.pts[A.b], doc.pts[B.a], doc.pts[B.b]];
  const cx = (P[0].x + P[1].x + P[2].x + P[3].x) / 4, cy = (P[0].y + P[1].y + P[2].y + P[3].y) / 4; // por el centro de las cuatro puntas: a media distancia
  const s = P.map((q) => (q.x - cx) * ux + (q.y - cy) * uy);
  const m0 = Math.min(...s), m1 = Math.max(...s), s0 = m0 - e0, s1 = m1 + e1;
  return { a: { x: cx + ux * s0, y: cy + uy * s0 }, b: { x: cx + ux * s1, y: cy + uy * s1 }, deg, c: { x: cx, y: cy }, u: { x: ux, y: uy }, s0: m0, s1: m1 };
}

// Crea la linea de centro entre dos aristas. Devuelve { ok, id } o { ok:false, msg }.
export function addCenterline(doc, la, lb, ext = clExt(doc)) {
  if (la === lb) return { ok: false, msg: 'Elige dos líneas distintas' };
  const ax = axisBetween(doc, la, lb, ext);
  if (!ax) return { ok: false, msg: 'Las líneas no tienen longitud' };
  if (ax.deg > CL_MAX_DEG) return { ok: false, msg: 'Las líneas no son paralelas: no representan un cilindro' };
  for (const o of Object.values(doc.lines)) if (o.axis && o.axis.includes(la) && o.axis.includes(lb)) return { ok: false, msg: 'Ya hay una línea de centro entre esas dos líneas' };
  const pa = addPoint(doc, ax.a.x, ax.a.y, true), pb = addPoint(doc, ax.b.x, ax.b.y, true);
  const id = addLine(doc, pa, pb, { ltype: 'eje', w: 1, axis: [la, lb], axe: [ext, ext], axp: [ax.a.x, ax.a.y, ax.b.x, ax.b.y] });
  return { ok: true, id };
}

const EPS = 1e-9, MIN_LEN = 0.2; // mm // la linea no puede quedar casi sin largo

// Recoloca los extremos de todas las lineas de centro segun sus aristas. Una linea de centro cuya arista ya no existe se suelta (queda ordinaria).
// Los extremos se pueden arrastrar para alargar o acortar el eje: si las aristas no cambiaron desde el ultimo calculo (axp) y un extremo se movio,
// el movimiento se guarda como la nueva extension de ese lado (axe) y el extremo vuelve al eje; si las aristas si cambiaron, se recalcula con las
// extensiones guardadas. Devuelve cuantas movio.
export function updateCenterlines(doc) {
  let n = 0;
  for (const l of Object.values(doc.lines)) {
    if (!l.axis) continue;
    const [la, lb] = l.axis;
    if (!doc.lines[la] || !doc.lines[lb]) { delete l.axis; delete l.axe; delete l.axp; delete l.axext; continue; }
    const a = doc.pts[l.a], b = doc.pts[l.b];
    let e = l.axe || [l.axext ?? clExt(doc), l.axext ?? clExt(doc)];
    let ax = axisBetween(doc, la, lb, e);
    if (!ax || !a || !b) continue;
    const p = l.axp;
    const same = p && Math.abs(p[0] - ax.a.x) < 1e-7 && Math.abs(p[1] - ax.a.y) < 1e-7 && Math.abs(p[2] - ax.b.x) < 1e-7 && Math.abs(p[3] - ax.b.y) < 1e-7;
    if (same && (Math.abs(a.x - p[0]) > EPS || Math.abs(a.y - p[1]) > EPS || Math.abs(b.x - p[2]) > EPS || Math.abs(b.y - p[3]) > EPS)) {
      const sa = (a.x - ax.c.x) * ax.u.x + (a.y - ax.c.y) * ax.u.y, sb = (b.x - ax.c.x) * ax.u.x + (b.y - ax.c.y) * ax.u.y;
      let e0 = ax.s0 - sa, e1 = sb - ax.s1;
      if (ax.s1 + e1 - (ax.s0 - e0) < fromMm(doc, MIN_LEN)) { e0 = e[0]; e1 = e[1]; } // arrastrados uno contra otro: se ignora
      e = [e0, e1]; ax = axisBetween(doc, la, lb, e);
      l.axe = e; delete l.axext;
    }
    l.axp = [ax.a.x, ax.a.y, ax.b.x, ax.b.y];
    if (a.x !== ax.a.x || a.y !== ax.a.y || b.x !== ax.b.x || b.y !== ax.b.y) { a.x = ax.a.x; a.y = ax.a.y; b.x = ax.b.x; b.y = ax.b.y; n++; }
  }
  return n;
}
