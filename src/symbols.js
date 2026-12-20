// Simbolos de taladro y de diametro (\u2300 \u21A7 \u2334 \u2335): se dibujan como vectores, sin depender de la fuente. Modulo sin dependencias.
export const DIAM = '\u2300'; // simbolo de diametro (U+2300)
// El simbolo \u2300 se dibuja como vector y no con el glifo de la fuente: cada fuente lo trae de otra altura (o lo pide a otra fuente), y la norma
// (ISO 129-1, UNE 1-039) lo quiere de la altura de las cifras de la cota. H = altura de las cifras; el trazo oblicuo ocupa exactamente H
// (de la linea base a la altura de las cifras) y el circulo es un poco menor, de modo que el trazo lo atraviesa y sobresale.
export const diamGeom = (H) => ({ H, w: 0.9 * H, r: 0.45 * H, dx: 0.21 * H, lw: Math.max(0.8, 0.12 * H), gap: 0.16 * H });
export const DEPTH = '\u21A7'; // profundidad (flecha hacia abajo con barra corta al inicio)
export const CBORE = '\u2334'; // abocardado (U cuadrada abierta arriba)
export const CSINK = '\u2335'; // avellanado (V de 90 grados)
export const SYMS = DIAM + DEPTH + CBORE + CSINK;
const SYM_RE = new RegExp('([' + SYMS + '])');
// Parte un texto en trozos de texto y simbolos de taladro: [{s:'M8 '},{sym:'\u2335'},{s:' 16'}]. Sin simbolos: un solo trozo.
export const splitSyms = (text) => String(text).split(SYM_RE).filter((t) => t !== '').map((t) => (t.length === 1 && SYMS.includes(t) ? { sym: t } : { s: t }));
export const hasSyms = (text) => new RegExp('[' + SYMS + ']').test(String(text));
// Trazos del simbolo por la altura H de las cifras, relativos a su centro (x a la derecha, y hacia ARRIBA).
// Ops: {l:[[x,y],...]} polilinea, {c:[x,y,r]} circulo. Se dibujan como vectores (los glifos de estos simbolos casi no existen en las fuentes).
export function symOps(sym, H) {
  const k = (v) => v * H, lw = Math.max(0.8, 0.12 * H);
  if (sym === DIAM) { const G = diamGeom(H); return { w: G.w, lw: G.lw, ops: [{ c: [0, 0, G.r] }, { l: [[-G.dx, -H / 2], [G.dx, H / 2]] }] }; }
  // Proporciones medidas de ISO 7083:2021, tabla 6, simbolos 48 a 50 (de ISO 129-1), por la altura H de la caja de la cuadricula; los tres con el mismo trazo (0,1 H)
  const lw2 = Math.max(0.8, 0.1 * H);
  if (sym === DEPTH) return { w: k(0.71), lw: lw2, ops: [{ l: [[k(-0.355), k(0.32)], [k(0.355), k(0.32)]] }, { l: [[0, k(0.32)], [0, k(-0.34)]] }, { l: [[k(-0.25), k(0.045)], [0, k(-0.34)], [k(0.25), k(0.045)]] }] }; // barra corta al inicio de la flecha (arriba) y punta abierta abajo
  if (sym === CBORE) return { w: k(1.4), lw: lw2, ops: [{ l: [[k(-0.7), k(0.34)], [k(-0.7), k(-0.34)], [k(0.7), k(-0.34)], [k(0.7), k(0.34)]] }] }; // U de 1,4 H por 0,68 H
  if (sym === CSINK) return { w: k(1.3), lw: lw2, ops: [{ l: [[k(-0.65), k(0.325)], [0, k(-0.325)], [k(0.65), k(0.325)]] }] }; // V de 90 grados: 1,3 H por 0,65 H
  return null;
}
// Avance horizontal del simbolo en el texto (por la altura H de las cifras): su ancho mas un respiro a cada lado
export const symAdvance = (sym, H) => symOps(sym, H).w + 0.16 * H;
