// Marcas de centro de circulos y arcos (ISO 128 / ASME Y14.2): una cruz de eje (trazo largo en el cruce) que sobresale del contorno.
// No es geometria: es una propiedad del circulo o del arco (cm: true), asi sigue al elemento al moverlo o cambiar el radio y no pesa en el solver.
import { isHidden } from './model.js';

export const CM_EXT = 3; // lo que sobresale del contorno, en unidades del dibujo (mm)
export const CM_W = 1; // grosor fino

// Orientacion: cml = una linea (la marca se alinea con ella y la sigue si gira) o, si no, cma = angulo fijo en grados (0 = ejes del dibujo).
// Una linea que ya no existe se ignora y queda el angulo.
export function markAngle(doc, o) {
  const l = o.cml && doc.lines?.[o.cml];
  if (l) { const a = doc.pts[l.a], b = doc.pts[l.b]; if (a && b && (a.x !== b.x || a.y !== b.y)) return Math.atan2(b.y - a.y, b.x - a.x); }
  return ((Number(o.cma) || 0) * Math.PI) / 180;
}

// Las cruces del documento: { cx, cy, len, ang, color, ls, id } con len = distancia del centro al extremo de cada brazo y ang = orientacion (rad) del
// primer brazo. Cada brazo se dibuja DESDE el centro hacia fuera, de modo que el cruce siempre cae en un trazo largo y no en un hueco del patron.
export function centerMarks(doc) {
  const out = [];
  for (const key of ['circles', 'arcs']) {
    for (const [id, o] of Object.entries(doc[key] || {})) {
      if (!o.cm || isHidden(doc, o)) continue;
      const p = doc.pts[o.c];
      if (p) out.push({ id, cx: p.x, cy: p.y, len: o.r + CM_EXT, ang: markAngle(doc, o), color: o.color, ls: o.ls });
    }
  }
  return out;
}
// Los cuatro brazos de una marca como vectores unitarios (antihorario desde su orientacion).
export const cmDirs = (m) => [0, 1, 2, 3].map((i) => [Math.cos(m.ang + (i * Math.PI) / 2), Math.sin(m.ang + (i * Math.PI) / 2)]);

// Pone o quita la marca a la vez: si algun elemento de ids no la tiene, todos la reciben; si todos la tienen, se quita a todos (con su orientacion).
// Con lineId (una linea del dibujo) no alterna: todos reciben la marca alineada con esa linea.
// Devuelve { n, on, linked } (cuantos cambiaron, si quedaron con marca y si quedaron alineados), o null si no hay circulos ni arcos entre ids.
export function toggleCenterMarks(doc, ids, lineId = null) {
  const objs = ids.map((id) => doc.circles[id] || doc.arcs?.[id]).filter(Boolean);
  if (!objs.length) return null;
  if (lineId && doc.lines?.[lineId]) { for (const o of objs) { o.cm = true; o.cml = lineId; delete o.cma; } return { n: objs.length, on: true, linked: true }; }
  const on = objs.some((o) => !o.cm);
  for (const o of objs) { if (on) o.cm = true; else { delete o.cm; delete o.cml; delete o.cma; } }
  return { n: objs.length, on, linked: false };
}

// Suelta la alineacion con la linea: la marca se queda con el angulo que tiene ahora (grados, 0 a 360).
export function unlinkMark(doc, o) {
  const a = markAngle(doc, o);
  delete o.cml;
  o.cma = Math.round((((a * 180) / Math.PI) % 360 + 360) % 360 * 1e6) / 1e6;
  if (!o.cma) delete o.cma;
}
