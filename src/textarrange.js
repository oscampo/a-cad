// Acomodo «suave» de bloques (textos, y en «abrir espacio» tambien graficas e imagenes): mueve una vez lo seleccionado, sin crear restricciones ni
// relaciones entre ellos (a diferencia de Alinear y Distribuir, que imponen restricciones). Sin DOM: recibe cajas y devuelve cuanto mover cada una.
// Una caja es { id, x0, x1, y0, y1 } en coordenadas del modelo (y hacia arriba: y1 es el borde de arriba). El resultado es Map(id -> [dx, dy]);
// lo que no se mueve no sale.

// Orden de lectura: de arriba hacia abajo y, a la misma altura, de izquierda a derecha.
export const readingOrder = (boxes) => boxes.slice().sort((a, b) => b.y1 - a.y1 || a.x0 - b.x0);

const put = (out, id, dx, dy) => { if (Math.abs(dx) > 1e-9 || Math.abs(dy) > 1e-9) out.set(id, [dx, dy]); return out; };

// Alinear en x: a la izquierda (al borde izquierdo de la caja mas a la izquierda), a la derecha (al de la mas a la derecha) o al centro (al centro
// del conjunto); solo se mueven en x. Alinear en y: arriba (al borde de arriba de la mas alta), abajo (al de abajo de la mas baja) o al medio
// (a la mitad del conjunto, en altura); solo se mueven en y.
export function alignBoxes(boxes, mode) {
  const out = new Map();
  if (boxes.length < 2) return out;
  if (mode === 'top' || mode === 'bottom' || mode === 'middle') {
    const T = Math.max(...boxes.map((b) => b.y1)), B = Math.min(...boxes.map((b) => b.y0)), M = (T + B) / 2;
    for (const b of boxes) put(out, b.id, 0, mode === 'top' ? T - b.y1 : mode === 'bottom' ? B - b.y0 : M - (b.y0 + b.y1) / 2);
    return out;
  }
  const L = Math.min(...boxes.map((b) => b.x0)), R = Math.max(...boxes.map((b) => b.x1)), C = (L + R) / 2;
  for (const b of boxes) put(out, b.id, mode === 'left' ? L - b.x0 : mode === 'right' ? R - b.x1 : C - (b.x0 + b.x1) / 2, 0);
  return out;
}

// Apilar: en orden de lectura, cada caja queda justo debajo de la anterior con una separacion gap (el borde de arriba de una a gap del de abajo
// de la anterior). La primera no se mueve; solo se mueven en y.
export function stackBoxes(boxes, gap) {
  const out = new Map(), bs = readingOrder(boxes);
  let bottom = null;
  for (const b of bs) {
    if (bottom === null) { bottom = b.y0; continue; }
    const dy = bottom - gap - b.y1;
    put(out, b.id, 0, dy);
    bottom = b.y0 + dy;
  }
  return out;
}

// Distribuir en vertical: la primera y la ultima (en orden de lectura) no se mueven; las de en medio quedan con el mismo espacio entre una y otra.
// Si no caben (las cajas suman mas que el alto disponible), el espacio sale negativo: se superponen por igual. Hacen falta tres o mas.
export function distributeBoxes(boxes) {
  const out = new Map(), bs = readingOrder(boxes);
  if (bs.length < 3) return out;
  const first = bs[0], last = bs[bs.length - 1], hs = bs.reduce((s, b) => s + (b.y1 - b.y0), 0);
  const gap = (first.y1 - last.y0 - hs) / (bs.length - 1);
  let bottom = first.y0;
  for (const b of bs.slice(1, -1)) { const dy = bottom - gap - b.y1; put(out, b.id, 0, dy); bottom = b.y0 + dy; }
  return out;
}

// Distribuir en horizontal: lo mismo de izquierda a derecha (por el borde izquierdo); la de mas a la izquierda y la de mas a la derecha no se mueven.
export function distributeBoxesH(boxes) {
  const out = new Map(), bs = boxes.slice().sort((a, b) => a.x0 - b.x0 || b.y1 - a.y1);
  if (bs.length < 3) return out;
  const first = bs[0], last = bs[bs.length - 1], ws = bs.reduce((s, b) => s + (b.x1 - b.x0), 0);
  const gap = (last.x1 - first.x0 - ws) / (bs.length - 1);
  let right = first.x1;
  for (const b of bs.slice(1, -1)) { const dx = right + gap - b.x0; put(out, b.id, dx, 0); right = b.x1 + dx; }
  return out;
}

// Abrir espacio: baja d la seleccion y todo lo que esta a su altura o mas abajo (lo que empieza por debajo del borde de arriba de la seleccion),
// asi queda un hueco de d encima de ella para escribir. others: las demas cajas que se pueden mover (textos, graficas, imagenes).
export function openSpaceBoxes(selected, others, d) {
  const out = new Map();
  if (!selected.length || !(d > 0)) return out;
  const top = Math.max(...selected.map((b) => b.y1)), e = 1e-9 * (1 + Math.abs(top));
  for (const b of [...selected, ...others.filter((o) => o.y1 <= top + e)]) put(out, b.id, 0, -d);
  return out;
}

// Pasar a la pagina siguiente (dir = 1) o a la anterior (dir = -1): el mismo lugar dentro de la hoja, una hoja mas abajo o mas arriba.
export function pageMoveBoxes(boxes, pageHeight, dir) {
  const out = new Map();
  for (const b of boxes) put(out, b.id, 0, -dir * pageHeight);
  return out;
}
