// Puntos libres a la vista (interruptor «Puntos libres» de Vista, doc.showFree): qué se marca, cuándo se recalcula solo y qué dice el botón de la
// barra de estado. El cálculo está en freedom.js. Sin DOM. Lo prueba test/freeview.test.mjs.
import { contourPoints } from './freedom.js';

export const FREE_MS = 300;    // el cálculo va por trozos (freeSteps); si el más largo del último tardó más, no se repite solo: congelaría la app en cada cambio
export const FREE_CONS = 100;  // sin una medida todavía (al abrir un dibujo), hasta cuántas relaciones se calcula solo
export const freeAuto = (doc, ms) => (ms == null ? Object.keys(doc.cons).length <= FREE_CONS : ms <= FREE_MS);

// Firma de lo que decide qué está libre: geometría y relaciones, sin lo que solo es apariencia (colores, capas, textos, dónde está puesta una cota).
// Con la misma firma el resultado sigue valiendo. Lo que no se conozca entra en la firma: como mucho se recalcula de más.
const LOOK = new Set(['color', 'w', 'ls', 'layer', 'name', 'lbl', 'off', 'lt', 'lp', 'th', 'fs', 'font', 'n', 'hidden', 'op', 'expr', 'txOnly', 'splOnly']);
export function freeSig(doc) {
  const keep = (k, v) => (LOOK.has(k) ? undefined : v);
  return ['pts', 'lines', 'arcs', 'circles', 'ellipses', 'splines', 'cons'].map((c) => JSON.stringify(Object.entries(doc[c] || {}), keep)).join('|');
}

// Qué marcar con el resultado r: { free, gray: conjuntos de puntos, radii: círculos de radio libre }. Con el dato viejo todo el contorno va en gris:
// un punto sin marca siempre quiere decir que está sujeto.
export function freeMarks(doc, r, stale) {
  if (stale || !r?.ok) return { free: new Set(), gray: new Set(contourPoints(doc).keys()), radii: [] };
  return { free: new Set(r.points.map((p) => p.id)), gray: new Set(r.unknown), radii: r.radii };
}

// Los dos cálculos se contradicen: nada libre y grados de libertad, o al revés. Pasa en posturas singulares (tangencias o alineaciones exactas).
export const gdlClash = (r, gdl) => {
  if (!r?.ok || !r.total || gdl == null) return false;
  const free = r.points.length + r.radii.length + r.loose.length > 0;
  return gdl > 0 ? !free && !r.unknown.length : free; // con puntos sin comprobar, lo libre puede estar entre ellos
};
const gdlText = (n) => (n === 1 ? '1 grado de libertad' : `${n} grados de libertad`);

// gdl: grados de libertad del contorno (null: no se sabe). Van primero: dicen cuánto falta por controlar; los puntos, dónde.
// orphans: cuántos puntos huérfanos hay; van al final y se dicen siempre, porque no dependen de los puntos libres.
export function freeChip(r, { orphans = 0, ...o } = {}) {
  return chip(r, o) + (orphans ? ' · ' + (orphans === 1 ? '1 punto huérfano' : `${orphans} puntos huérfanos`) : '');
}
function chip(r, { stale = false, busy = false, gdl = null }) {
  const g = gdl == null ? '' : gdlText(gdl) + ' · ';
  if (busy) return g + 'Buscando puntos libres…';
  if (stale) return g + 'Puntos libres: sin actualizar';
  if (!r) return g + 'Puntos libres';
  if (!r.ok) return 'Puntos libres: el dibujo no resuelve';
  if (!r.total) return 'No hay contorno que comprobar';
  const out = [];
  if (r.points.length) out.push(`${r.points.length} de ${r.total} puntos libres`);
  if (r.radii.length) out.push(`radios libres: ${r.radii.length}`);
  if (r.loose.length) out.push(`partes sin fijar: ${r.loose.length}`);
  if (r.unknown.length) out.push(`sin comprobar: ${r.unknown.length}`);
  if (gdlClash(r, gdl)) out.push('revisar: no coinciden');
  if (!out.length) return 'Contorno definido';
  return g + out.join(' · ');
}
