// Linea de centro entre dos aristas que representan una superficie cilindrica (el eje de un agujero o de un vastago en vista lateral).
// Es una linea normal (tipo «eje», trazo fino) con una propiedad: axis = [lineaA, lineaB]. Sus extremos NO son incognitas del solver:
// se recalculan despues de cada cambio a partir de las dos aristas (updateCenterlines), asi la linea de centro las sigue al moverlas,
// girarlas o cambiar el diametro, sin restricciones nuevas. Se borra como cualquier linea; si se borra una de las aristas, queda
// como linea ordinaria.
import { addPoint, addLine } from './model.js';

export const CL_EXT = 3; // lo que sobresale de las aristas en cada extremo, en unidades del dibujo (mm)
export const CL_MAX_DEG = 15; // mas de esto entre las dos aristas ya no es un cilindro (se permite poco: conos suaves)

const dirOf = (doc, l) => { const a = doc.pts[l.a], b = doc.pts[l.b]; const d = Math.hypot(b.x - a.x, b.y - a.y); return d < 1e-9 ? null : { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; };

// Eje entre dos lineas casi paralelas: { a:{x,y}, b:{x,y}, deg } o null. El eje pasa a media distancia y cubre las dos aristas mas ext por cada lado.
export function axisBetween(doc, la, lb, ext = CL_EXT) {
  const A = doc.lines[la], B = doc.lines[lb];
  if (!A || !B) return null;
  const ua = dirOf(doc, A), ub = dirOf(doc, B);
  if (!ua || !ub) return null;
  const sg = ua.x * ub.x + ua.y * ub.y >= 0 ? 1 : -1; // aristas dibujadas en sentido contrario
  let ux = ua.x + sg * ub.x, uy = ua.y + sg * ub.y; const n = Math.hypot(ux, uy);
  if (n < 1e-9) return null;
  ux /= n; uy /= n;
  const deg = (Math.acos(Math.max(-1, Math.min(1, Math.abs(ua.x * ub.x + ua.y * ub.y)))) * 180) / Math.PI;
  const P = [doc.pts[A.a], doc.pts[A.b], doc.pts[B.a], doc.pts[B.b]];
  const cx = (P[0].x + P[1].x + P[2].x + P[3].x) / 4, cy = (P[0].y + P[1].y + P[2].y + P[3].y) / 4; // por el centro de las cuatro puntas: a media distancia
  const s = P.map((q) => (q.x - cx) * ux + (q.y - cy) * uy);
  const s0 = Math.min(...s) - ext, s1 = Math.max(...s) + ext;
  return { a: { x: cx + ux * s0, y: cy + uy * s0 }, b: { x: cx + ux * s1, y: cy + uy * s1 }, deg };
}

// Crea la linea de centro entre dos aristas. Devuelve { ok, id } o { ok:false, msg }.
export function addCenterline(doc, la, lb, ext = CL_EXT) {
  if (la === lb) return { ok: false, msg: 'Elige dos líneas distintas' };
  const ax = axisBetween(doc, la, lb, ext);
  if (!ax) return { ok: false, msg: 'Las líneas no tienen longitud' };
  if (ax.deg > CL_MAX_DEG) return { ok: false, msg: 'Las líneas no son paralelas: no representan un cilindro' };
  for (const o of Object.values(doc.lines)) if (o.axis && o.axis.includes(la) && o.axis.includes(lb)) return { ok: false, msg: 'Ya hay una línea de centro entre esas dos líneas' };
  const pa = addPoint(doc, ax.a.x, ax.a.y, true), pb = addPoint(doc, ax.b.x, ax.b.y, true);
  const id = addLine(doc, pa, pb, { ltype: 'eje', w: 1, axis: [la, lb], ...(ext !== CL_EXT ? { axext: ext } : {}) });
  return { ok: true, id };
}

// Recoloca los extremos de todas las lineas de centro segun sus aristas. Una linea de centro cuya arista ya no existe se suelta (queda ordinaria).
// Devuelve cuantas movio.
export function updateCenterlines(doc) {
  let n = 0;
  for (const l of Object.values(doc.lines)) {
    if (!l.axis) continue;
    const [la, lb] = l.axis;
    if (!doc.lines[la] || !doc.lines[lb]) { delete l.axis; delete l.axext; continue; }
    const ax = axisBetween(doc, la, lb, l.axext ?? CL_EXT);
    const a = doc.pts[l.a], b = doc.pts[l.b];
    if (!ax || !a || !b) continue;
    if (a.x !== ax.a.x || a.y !== ax.a.y || b.x !== ax.b.x || b.y !== ax.b.y) { a.x = ax.a.x; a.y = ax.a.y; b.x = ax.b.x; b.y = ax.b.y; n++; }
  }
  return n;
}
