// Registro de simbolos de dibujo tecnico (agujeros, tolerancias, soldadura...), sin dependencias. Se dibujan como vectores, sin depender de la fuente.
// Una entrada (en src/symbols/<familia>.js):
//   id      identificador estable (nunca cambia: lo usan las pruebas y los consumidores)
//   names   nombres con barra: «\cbore» (solo letras, en minuscula). Los de una entrada con ch se convierten al teclear, como las letras griegas
//   ch      caracter Unicode (opcional). Sin el, el simbolo queda como «\nombre» en el texto y el dibujo lo resuelve al pintar
//   name    nombre en español (el catalogo de i18n lo traduce); std: la norma de la que sale
//   w       ancho por la altura H de las cifras; lwf: grosor del trazo por H
//   ops     trazos en unidades de H, centrados en el simbolo, y hacia ARRIBA: {l:[[x,y],...]} polilinea, {c:[x,y,r]} circulo
// Los consumidores (etiquetas de cota, textos, lineas indicativas, SVG, DXF, la barra de botones, el editor) solo usan la API de abajo.
import { HOLE } from './symbols/hole.js';
import { GDT } from './symbols/gdt.js';

export const FAMILIES = [{ id: 'hole', name: 'Agujeros', syms: HOLE }, { id: 'gdt', name: 'Tolerancias geométricas', syms: GDT }];
export const SYMBOLS = FAMILIES.flatMap((f) => f.syms.map((s) => ({ ...s, family: f.id })));
const BY_ID = new Map(SYMBOLS.map((s) => [s.id, s]));
const BY_CH = new Map(SYMBOLS.filter((s) => s.ch).map((s) => [s.ch, s]));
const BY_NAME = new Map(SYMBOLS.flatMap((s) => s.names.map((n) => [n, s])));
const NAMES = [...BY_NAME.keys()].sort((a, b) => b.length - a.length); // la mas larga primero
export const symById = (id) => BY_ID.get(id) || BY_CH.get(id) || null; // por id o por caracter
export const symNames = () => NAMES;
export const symNamesWithChar = () => new Map(SYMBOLS.filter((s) => s.ch).flatMap((s) => s.names.map((n) => [n, s.ch])));
export const symNamesWithoutChar = () => SYMBOLS.filter((s) => !s.ch).flatMap((s) => s.names);

// Constantes de siempre (el caracter de cada simbolo de agujero)
export const DIAM = BY_ID.get('diam').ch, DEPTH = BY_ID.get('depth').ch, CBORE = BY_ID.get('cbore').ch, CSINK = BY_ID.get('csink').ch;
export const SYMS = [...BY_CH.keys()].join('');

// «\nombre» al comienzo de s (en i): { sym, len } o null. La palabra termina donde no hay letra; «\\nombre» (barra escapada) no cuenta.
const wordAt = (s, i) => {
  if (s[i] !== '\\' || s[i - 1] === '\\') return null;
  for (const n of NAMES) if (s.startsWith(n, i + 1) && !/[A-Za-z]/.test(s[i + 1 + n.length] || '')) return { sym: BY_NAME.get(n).id, len: n.length + 1 };
  return null;
};
// Parte un texto en trozos de texto y simbolos: [{s:'M8 '},{sym:'csink'},{s:' 16'}] (sym es el id). Sin simbolos: un solo trozo.
export function splitSyms(text) {
  const s = String(text), out = []; let from = 0;
  const flush = (to) => { if (to > from) out.push({ s: s.slice(from, to) }); };
  for (let i = 0; i < s.length; i++) {
    const c = BY_CH.get(s[i]);
    if (c) { flush(i); out.push({ sym: c.id }); from = i + 1; continue; }
    if (s[i] === '\\') { const w = wordAt(s, i); if (w) { flush(i); out.push({ sym: w.sym }); i += w.len - 1; from = i + 1; } }
  }
  flush(s.length);
  return out;
}
export const hasSyms = (text) => { const s = String(text); for (let i = 0; i < s.length; i++) if (BY_CH.has(s[i]) || (s[i] === '\\' && wordAt(s, i))) return true; return false; };

// Trazos del simbolo por la altura H de las cifras, relativos a su centro (x a la derecha, y hacia ARRIBA).
// -> { w, lw (con un minimo de 0,8 px: para pantalla), lwf (por H, sin minimo: para el motor de texto), ops }
export function symOps(sym, H) {
  const e = symById(sym);
  if (!e) return null;
  const k = (v) => v * H;
  return { w: k(e.w), lw: Math.max(0.8, e.lwf * H), lwf: e.lwf, ops: e.ops.map((o) => (o.c ? { c: o.c.map(k) } : { l: o.l.map(([x, y]) => [k(x), k(y)]) })) };
}
// Avance horizontal del simbolo en el texto (por la altura H de las cifras): su ancho mas un respiro a cada lado
export const symAdvance = (sym, H) => symOps(sym, H).w + 0.16 * H;
// Geometria historica del diametro (por la altura H)
export const diamGeom = (H) => ({ H, w: 0.9 * H, r: 0.45 * H, dx: 0.21 * H, lw: Math.max(0.8, 0.12 * H), gap: 0.16 * H });
