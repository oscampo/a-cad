// Marcas de centro de circulos y arcos (ISO 128 / ASME Y14.2): una cruz de eje (trazo largo en el cruce) que sobresale del contorno.
// No es geometria: es una propiedad del circulo o del arco (cm: true), asi sigue al elemento al moverlo o cambiar el radio y no pesa en el solver.
import { isHidden, addPoint, addLine } from './model.js';

export const CM_EXT = 3; // lo que sobresale del contorno, en mm (en unidades del dibujo: cmExt)
export const cmExt = (doc) => CM_EXT / (doc?.mmu > 0 ? doc.mmu : 1); // con 1 unidad = 1 in (mmu 25,4), 3 sin convertir serian 3 in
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
      if (p) out.push({ id, cx: p.x, cy: p.y, len: o.r + cmExt(doc), ang: markAngle(doc, o), color: o.color, ls: o.ls });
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

// ---- Ejes de la marca: rectas reales para relacionarla con otros elementos --------------------------------------------------------------------
// Cada marca (cm) tiene dos lineas ordinarias con l.mc = [circulo, 0|1]: sus dos ejes (el 0, a lo largo del primer brazo; el 1, perpendicular). No se
// dibujan (la marca se dibuja a si misma, con el cruce en un trazo largo), pero se pueden elegir y entrar en restricciones (punto sobre el eje,
// paralela, perpendicular, una cota punto-eje...). El solver ata cada una al centro y a la orientacion de la marca (markAxisPrims en solver.js) y
// updateMarkAxes recoloca sus extremos despues de resolver. Las crea y las quita syncMarkAxes; al quitar la marca se van con ella (cleanup).
export const isMarkAxis = (l) => !!l && Array.isArray(l.mc);
export function markAxisOwner(doc, l) { const o = isMarkAxis(l) && (doc.circles?.[l.mc[0]] || doc.arcs?.[l.mc[0]]); return o && o.cm ? o : null; }
// Direccion (rad) del eje i de la marca del circulo o arco o.
export const markAxisAngle = (doc, o, i) => markAngle(doc, o) + (i * Math.PI) / 2;
// Los puntos de esas lineas: no se muestran ni se eligen (son del eje, no del dibujo).
export function markAxisPoints(doc) {
  const out = new Set();
  for (const l of Object.values(doc.lines)) if (isMarkAxis(l)) { out.add(l.a); out.add(l.b); }
  return out;
}
// Crea los ejes que falten. Los que sobran (marca quitada, circulo borrado) los quita cleanup. Devuelve cuantos creo.
export function syncMarkAxes(doc) {
  const have = new Set(Object.values(doc.lines).filter(isMarkAxis).map((l) => l.mc.join(':')));
  let n = 0;
  for (const key of ['circles', 'arcs']) {
    for (const [id, o] of Object.entries(doc[key] || {})) {
      if (!o.cm || !doc.pts[o.c]) continue;
      for (const i of [0, 1]) {
        if (have.has(id + ':' + i)) continue;
        const pa = addPoint(doc, doc.pts[o.c].x, doc.pts[o.c].y, true), pb = addPoint(doc, doc.pts[o.c].x, doc.pts[o.c].y, true);
        addLine(doc, pa, pb, { ltype: 'eje', w: 1, mc: [id, i], ...(o.layer ? { layer: o.layer } : {}) });
        n++;
      }
    }
  }
  return n;
}
// Recoloca los extremos de los ejes: del centro, un brazo de largo r + cmExt a cada lado, en la direccion de la marca. Devuelve cuantos movio.
export function updateMarkAxes(doc) {
  let n = 0;
  for (const l of Object.values(doc.lines)) {
    const o = markAxisOwner(doc, l), a = doc.pts[l.a], b = doc.pts[l.b], c = o && doc.pts[o.c];
    if (!o || !a || !b || !c) continue;
    const ang = markAxisAngle(doc, o, l.mc[1]), len = o.r + cmExt(doc), dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
    if (a.x !== c.x - dx || a.y !== c.y - dy || b.x !== c.x + dx || b.y !== c.y + dy) { a.x = c.x - dx; a.y = c.y - dy; b.x = c.x + dx; b.y = c.y + dy; n++; }
  }
  return n;
}
