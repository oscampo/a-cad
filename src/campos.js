// Geometría de los campos en una gráfica (graphs.js): bandas de color, curvas de nivel y flechas sobre una malla de triángulos. Sin DOM.
// Malla: { n, xy: [x0, y0, x1, y1…], t: [a, b, c…] }; z: un valor por vértice, o NaN donde el campo no existe.
import { stitch } from './contour.js';

// La primera paleta conserva los colores de los dibujos sin estilo.
const paletas = {
  viridis: ['#440154', '#482475', '#414487', '#355f8d', '#2a788e', '#21918c', '#22a884', '#44bf70', '#7ad151', '#bddf26', '#fde725'],
  jet: ['#000080', '#0000ff', '#00bfff', '#00ff80', '#80ff00', '#ffff00', '#ff8000', '#ff0000', '#800000'],
  hot: ['#000000', '#ff0000', '#ffff00', '#ffffff'],
  coolwarm: ['#3b4cc0', '#8db0fe', '#ffffff', '#f4987a', '#b40426'],
  gray: ['#000000', '#ffffff']
};
export const PALETAS = Object.keys(paletas);
const rgb = Object.fromEntries(PALETAS.map(n => [n, paletas[n].map(h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)))]));
export function colorDe(f, nombre = 'viridis') {
  const p = rgb[nombre], n = p.length - 1;
  const t = Math.min(1, Math.max(0, f)) * n, i = Math.min(n - 1, Math.floor(t));
  return '#' + p[i].map((a, k) => Math.round(a + (p[i + 1][k] - a) * (t - i)).toString(16).padStart(2, '0')).join('');
}

// Los límites de una banda pueden ser irregulares. En la escala divergente
// importa el valor físico, no la posición de la banda en la lista.
export function escalaMapa(limites, nombre, lo, hi) {
  const L = limites.slice(), diverge = nombre === 'coolwarm';
  if (diverge && Math.min(lo, L[0]) <= 0 && Math.max(hi, L.at(-1)) >= 0) {
    // Dos límites iguales reservan el blanco para z = 0, incluso en zonas
    // planas. La siguiente capa empieza estrictamente por encima de cero.
    // Si el recorte manual excluye un signo, no darle el color opuesto.
    if (lo < 0 && L[0] >= 0) L.unshift(lo);
    if (hi > 0 && L.at(-1) <= 0) L.push(hi);
    if (!L.includes(0)) L.push(0);
    L.push(0);
    L.sort((a, b) => a - b);
  }
  const n = L.length - 1, rango = Math.max(Math.abs(L[0]), Math.abs(L[n])) || 1;
  const colores = L.slice(0, n).map((a, i) => {
    if (!diverge) return colorDe(n > 1 ? i / (n - 1) : 0.5, nombre);
    const v = (a + L[i + 1]) / 2;
    return colorDe(0.5 + 0.5 * v / rango, nombre);
  });
  return { L, colores };
}
// Límites de las bandas entre lo y hi: múltiplos de un paso redondo, unas 8 a 14 bandas. El primero queda en lo o debajo.
export function bandas(lo, hi, max = 14) {
  if (!(hi > lo)) { const e = Math.abs(lo) * 0.05 || 1; return [lo - e, lo + e]; }
  const p = 10 ** Math.floor(Math.log10((hi - lo) / max)), paso = p * [1, 2, 2.5, 5, 10].find((k) => (hi - lo) / (k * p) <= max - 1), a = Math.floor(lo / paso + 1e-9), b = Math.ceil(hi / paso - 1e-9);
  return Array.from({ length: b - a + 1 }, (_, i) => +((a + i) * paso).toPrecision(12));
}
export function rejilla(xs, ys) {
  const nx = xs.length, xy = [], t = [];
  for (const y of ys) for (const x of xs) xy.push(x, y);
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < nx; i++) { const a = j * nx + i; t.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx); }
  return { n: xy.length / 2, xy, t };
}
// El contorno de la parte de la malla donde z >= c, en lazos cerrados. Los lados que comparten dos triángulos se cancelan, así quedan pocos
// puntos y no se ven costuras. Las bandas se pintan una sobre otra: cada una cubre todo lo que está por encima de su límite.
export function zona(m, z, c, estricto = false) {
  const { xy, t, n } = m, cortes = new Map(), pts = [], lados = new Map();
  const corte = (a, b) => {
    const k = a < b ? a * n + b : b * n + a; let i = cortes.get(k);
    if (i === undefined) { cortes.set(k, i = n + pts.length); const f = (c - z[a]) / (z[b] - z[a]); pts.push([xy[2 * a] + f * (xy[2 * b] - xy[2 * a]), xy[2 * a + 1] + f * (xy[2 * b + 1] - xy[2 * a + 1])]); }
    return i;
  };
  const M = 4 * n + 1e4, lado = (a, b) => { if (a === b) return; const r = b * M + a; if (lados.get(r)) lados.set(r, lados.get(r) - 1); else { const k = a * M + b; lados.set(k, (lados.get(k) ?? 0) + 1); } };
  for (let i = 0; i < t.length; i += 3) {
    let T = [t[i], t[i + 1], t[i + 2]];
    if (T.some((v) => !Number.isFinite(z[v]))) continue;
    if ((xy[2 * T[1]] - xy[2 * T[0]]) * (xy[2 * T[2] + 1] - xy[2 * T[0] + 1]) < (xy[2 * T[1] + 1] - xy[2 * T[0] + 1]) * (xy[2 * T[2]] - xy[2 * T[0]])) T = [T[0], T[2], T[1]];
    const s = T.map((v) => estricto ? z[v] > c : z[v] >= c); if (!s.some(Boolean)) continue;
    const P = [];
    T.forEach((v, k) => { const w = T[(k + 1) % 3]; if (s[k]) P.push(v); if (s[k] !== s[(k + 1) % 3]) P.push(corte(v, w)); });
    P.forEach((p, k) => lado(p, P[(k + 1) % P.length]));
  }
  const sale = new Map(); let quedan = 0;
  for (const [k, q] of lados) for (let i = 0; i < q; i++) { const a = Math.floor(k / M); if (!sale.has(a)) sale.set(a, []); sale.get(a).push(k - a * M); quedan++; }
  const de = (v) => (v < n ? [xy[2 * v], xy[2 * v + 1]] : pts[v - n]), lazos = [];
  for (const [a0, l] of sale) while (l.length) { const L = [de(a0)]; let v = l.pop(); while (v !== a0 && quedan-- > 0) { L.push(de(v)); const s = sale.get(v); if (!s?.length) break; v = s.pop(); } if (L.length > 2) lazos.push(L); }
  return lazos;
}
export function nivel(m, z, c) { // la curva z = c, como polilíneas
  const { xy, t } = m, segs = [];
  for (let i = 0; i < t.length; i += 3) {
    const T = [t[i], t[i + 1], t[i + 2]]; if (T.some((v) => !Number.isFinite(z[v]))) continue;
    const P = [];
    T.forEach((a, k) => { const b = T[(k + 1) % 3]; if (z[a] > c === z[b] > c) return; const f = (c - z[a]) / (z[b] - z[a]); P.push([xy[2 * a] + f * (xy[2 * b] - xy[2 * a]), xy[2 * a + 1] + f * (xy[2 * b + 1] - xy[2 * a + 1]), Math.min(a, b) + '_' + Math.max(a, b)]); });
    if (P.length === 2) segs.push({ a: P[0], b: P[1] });
  }
  return stitch(segs);
}
// El borde de cada región: los lados que son de un solo triángulo. En una frontera entre regiones salen dos veces, y se dibuja uno.
export function borde(m, xy = m.xy) {
  const { t } = m, lados = new Map(), segs = [], ya = new Set();
  for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { const a = t[i + k], b = t[i + (k + 1) % 3], q = a < b ? a * m.n + b : b * m.n + a; lados.set(q, lados.has(q) ? 0 : 1); }
  const p = (v) => [xy[2 * v], xy[2 * v + 1], m.xy[2 * v] + ',' + m.xy[2 * v + 1]];
  for (const [q, s] of lados) { if (!s) continue; const a = p(Math.floor(q / m.n)), b = p(q % m.n), k = a[2] < b[2] ? a[2] + '|' + b[2] : b[2] + '|' + a[2]; if (!ya.has(k)) { ya.add(k); segs.push({ a, b }); } }
  return stitch(segs);
}
// Para cada punto de una rejilla, el triángulo donde cae y sus pesos: null fuera de la malla.
export function ubica(m, xs, ys) {
  const { xy, t } = m, out = Array(xs.length * ys.length).fill(null), dx = xs[1] - xs[0], dy = ys[1] - ys[0];
  for (let i = 0; i < t.length; i += 3) {
    const T = [t[i], t[i + 1], t[i + 2]], X = T.map((v) => xy[2 * v]), Y = T.map((v) => xy[2 * v + 1]), D = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (!D) continue;
    for (let j = Math.max(0, Math.ceil((Math.min(...Y) - ys[0]) / dy)); j < ys.length && ys[j] <= Math.max(...Y); j++) for (let k = Math.max(0, Math.ceil((Math.min(...X) - xs[0]) / dx)); k < xs.length && xs[k] <= Math.max(...X); k++) {
      const u = ((xs[k] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (ys[j] - Y[0])) / D, v = ((X[1] - X[0]) * (ys[j] - Y[0]) - (xs[k] - X[0]) * (Y[1] - Y[0])) / D;
      if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) out[j * xs.length + k] = { T, w: [1 - u - v, u, v] };
    }
  }
  return out;
}
