// Marcas de centro de circulos y arcos (ISO 128 / ASME Y14.2): una cruz de eje (trazo largo en el cruce) que sobresale del contorno.
// No es geometria: es una propiedad del circulo o del arco (cm: true), asi sigue al elemento al moverlo o cambiar el radio y no pesa en el solver.
import { isHidden } from './model.js';

export const CM_EXT = 3; // lo que sobresale del contorno, en unidades del dibujo (mm)
export const CM_W = 1; // grosor fino

// Las cruces del documento: { cx, cy, len, color, ls, id } con len = distancia del centro al extremo de cada brazo. Cada brazo se dibuja
// DESDE el centro hacia fuera, de modo que el cruce siempre cae en un trazo largo y no en un hueco del patron.
export function centerMarks(doc) {
  const out = [];
  for (const key of ['circles', 'arcs']) {
    for (const [id, o] of Object.entries(doc[key] || {})) {
      if (!o.cm || isHidden(doc, o)) continue;
      const p = doc.pts[o.c];
      if (p) out.push({ id, cx: p.x, cy: p.y, len: o.r + CM_EXT, color: o.color, ls: o.ls });
    }
  }
  return out;
}
export const CM_DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Pone o quita la marca a la vez: si algun elemento de ids no la tiene, todos la reciben; si todos la tienen, se quita a todos.
// Devuelve { n, on } (cuantos cambiaron y si quedaron con marca), o null si no hay circulos ni arcos entre ids.
export function toggleCenterMarks(doc, ids) {
  const objs = ids.map((id) => doc.circles[id] || doc.arcs?.[id]).filter(Boolean);
  if (!objs.length) return null;
  const on = objs.some((o) => !o.cm);
  for (const o of objs) { if (on) o.cm = true; else delete o.cm; }
  return { n: objs.length, on };
}
