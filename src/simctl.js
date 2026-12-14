// Controlador de simulacion: un bloque con su lugar en el dibujo que guarda QUE actuadores mueve (no la geometria: el solver propaga el movimiento
// al resto) y sus propios tiempo final y nombre. Asi un archivo puede tener varios mecanismos y cada uno se reproduce por separado.
// doc.sims = { id: { x, y, name, acts: [ids de actuadores], tEnd } }. Sin controladores, la barra de simulacion mueve todos los actuadores (el
// controlador implicito, como antes). Sin DOM.
import { nextId } from './model.js';

export const SIM_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
export const simList = (doc) => Object.entries(doc.sims || {});
export const simNameTaken = (doc, name, except) => simList(doc).some(([id, s]) => id !== except && s.name === name);

// Un nombre libre: sim1, sim2...
export function freeSimName(doc) {
  for (let i = 1; ; i++) if (!simNameTaken(doc, 'sim' + i)) return 'sim' + i;
}
export function addSim(doc, x, y, o = {}) {
  doc.sims ||= {};
  const id = nextId(doc, 'sc');
  doc.sims[id] = { x, y, name: o.name || freeSimName(doc), acts: [...(o.acts || [])], tEnd: o.tEnd > 0 ? o.tEnd : Number(doc.tEnd) > 0 ? Number(doc.tEnd) : 10 };
  return id;
}
// Los actuadores de un controlador que todavia existen.
export const simActs = (doc, s) => (s.acts || []).filter((id) => doc.acts?.[id]);

// Valida lo que escribe el usuario; devuelve el mensaje de error o null.
export function simError(doc, id, o) {
  const name = String(o.name ?? '').trim();
  if (!SIM_NAME_RE.test(name)) return 'El nombre del controlador: letras, números y _, sin empezar por número (p. ej. reloj)';
  if (simNameTaken(doc, name, id)) return `Ya hay un controlador llamado «${name}»`;
  if (!(Number(o.tEnd) > 0)) return 'El tiempo final debe ser un número mayor que 0';
  if (!(o.acts || []).some((a) => doc.acts?.[a])) return 'Elige al menos un actuador';
  return null;
}

// Los actuadores que quedan dentro de una seleccion ([{k, id}] como la de main.js): un MR si su linea esta elegida (o sus dos extremos), un ML si
// estan sus dos puntos. Una linea elegida aporta sus dos extremos. Sirve para llenar la lista al crear un controlador.
export function actsInSelection(doc, sel) {
  const pts = new Set(), lines = new Set();
  for (const it of sel || []) {
    if (it.k === 'pt') pts.add(it.id);
    else if (it.k === 'ln' && doc.lines?.[it.id]) { lines.add(it.id); pts.add(doc.lines[it.id].a); pts.add(doc.lines[it.id].b); }
  }
  const out = [];
  for (const [id, a] of Object.entries(doc.acts || {})) {
    if (a.kind === 'MR') { const l = doc.lines?.[a.line]; if (l && (lines.has(a.line) || (pts.has(l.a) && pts.has(l.b)))) out.push(id); }
    else if (pts.has(a.p1) && pts.has(a.p2)) out.push(id);
  }
  return out;
}

// Quita de los controladores los actuadores que ya no existen (un controlador sin actuadores se conserva: se ve vacio y se puede rehacer).
export function pruneSims(doc) {
  let changed = false;
  for (const s of Object.values(doc.sims || {})) {
    const keep = simActs(doc, s);
    if (keep.length !== (s.acts || []).length) { s.acts = keep; changed = true; }
  }
  return changed;
}
