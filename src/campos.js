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
const claveLado = (a, b) => a < b ? a + '|' + b : b + '|' + a;
function ladosBorde(m, xy) {
  const { t, n = m.xy.length / 2 } = m, lados = new Map(), segs = [], ya = new Set();
  for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { const a = t[i + k], b = t[i + (k + 1) % 3], q = a < b ? a * n + b : b * n + a; lados.set(q, lados.has(q) ? 0 : 1); }
  const p = (v) => [xy[2 * v], xy[2 * v + 1], m.xy[2 * v] + ',' + m.xy[2 * v + 1]];
  for (const [q, s] of lados) { if (!s) continue; const a = p(Math.floor(q / n)), b = p(q % n), k = claveLado(a[2], b[2]); if (!ya.has(k)) { ya.add(k); segs.push({ a, b }); } }
  return segs;
}
export function borde(m, xy = m.xy) {
  return stitch(ladosBorde(m, xy));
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

// Las líneas no se triangulan. Cada tramo conserva el sentido del elemento
// y sus dos valores locales, sin coser los extremos de barras adyacentes.
export function* tramos({ lineas, xy, entidades }, z) {
  for (let i = 0; i < lineas?.length; i += 2) {
    const a = lineas[i], b = lineas[i + 1];
    if (z && !(Number.isFinite(z[a]) && Number.isFinite(z[b]))) continue;
    const x = xy[2 * a], y = xy[2 * a + 1], dx = xy[2 * b] - x, dy = xy[2 * b + 1] - y;
    const len = Math.hypot(dx, dy);
    if (len > 0) yield { a, b, x, y, dx, dy, len, pieza: entidades?.[i / 2] };
  }
}

export function bandasLinea(m, z, L, colores) {
  const trazos = [];
  for (const { a, b, x, y, dx, dy } of tramos(m, z)) {
    const dz = z[b] - z[a], puntos = [0, 1];
    if (dz) for (let j = 1; j < L.length - 1; j++) {
      const f = (L[j] - z[a]) / dz;
      if (f > 0 && f < 1) puntos.push(f);
    }
    puntos.sort((u, v) => u - v);
    for (let j = 1; j < puntos.length; j++) {
      const u = puntos[j - 1], v = puntos[j];
      if (u === v) continue;
      const valor = z[a] + dz * (u + v) / 2;
      let k = 0;
      while (k + 1 < colores.length && (valor > L[k + 1] || (valor === L[k + 1] && L[k] !== L[k + 1]))) k++;
      trazos.push({ color: colores[k], a: [x + dx * u, y + dy * u], b: [x + dx * v, y + dy * v] });
    }
  }
  return trazos;
}

const claveNodo = (m, i) => m.xy[2 * i] + ',' + m.xy[2 * i + 1];
const cerrada = (m, l) => claveNodo(m, l[0].a) === claveNodo(m, l.at(-1).b);

// Un cierre puede ser una armadura. Solo orientamos hacia afuera los
// anillos suaves y los polígonos que coinciden con un borde de superficie.
export function tiras(m, z) {
  const T = Array.from(tramos(m, z)), nudos = new Map(), out = [];
  T.forEach((t, i) => {
    for (const fin of [false, true]) {
      const k = claveNodo(m, fin ? t.b : t.a);
      if (!nudos.has(k)) nudos.set(k, []);
      nudos.get(k).push([i, fin]);
    }
  });
  const vueltas = new Set(), vuelta = t => ({ a: t.b, b: t.a, x: m.xy[2*t.b], y: m.xy[2*t.b+1], dx: -t.dx, dy: -t.dy, len: t.len, pieza: t.pieza });
  const guarda = (l, invertir, aro = false) => {
    if (!m.sentido) return out.push(invertir ? l.map(vuelta).reverse() : l);
    // El signo de este campo se midió en el sentido de la malla: seguirlo, y partir la tira donde cambie.
    const partes = [];
    for (const t of l) { const r = vueltas.has(t); if (partes.at(-1)?.r !== r) partes.push({ r, l: [] }); partes.at(-1).l.push(t); }
    if (aro && partes.length > 1 && partes[0].r === partes.at(-1).r) partes[0].l.unshift(...partes.pop().l); // en un recorrido cerrado, el comienzo no es un borde
    for (const q of partes) out.push(q.r ? q.l.map(vuelta).reverse() : q.l);
  };
  const abierta = l => {
    const dx = m.xy[2*l.at(-1).b] - l[0].x, dy = m.xy[2*l.at(-1).b+1] - l[0].y;
    guarda(l, Math.abs(dx) > 1e-6 * Math.hypot(dx, dy) ? dx < 0 : dy < 0);
  };
  const suave = (p, q) => p.dx * q.dx + p.dy * q.dy >= 0.866 * p.len * q.len;
  // Dos piezas pueden tocarse en más de un punto. La tangencia es local.
  const union = (a, b, nodo) => Math.min(a, b) + '/' + Math.max(a, b) + '/' + nodo;
  const tangentes = new Set(m.uniones?.map(([a, b, x, y]) => union(a, b, x + ',' + y)));
  function continua(p, q) {
    if (p.pieza == null || q.pieza == null) return suave(p, q); // mapas antiguos
    return p.pieza === q.pieza || tangentes.has(union(p.pieza, q.pieza, claveNodo(m, q.a)));
  }
  let bordes;
  function esBorde(l) {
    if (!m.t?.length) return false;
    // Los nodos 1D y 2D tienen índices distintos aun cuando coinciden.
    bordes ??= new Set(ladosBorde(m, m.xy).map(({ a, b }) => claveLado(a[2], b[2])));
    return l.every(t => bordes.has(claveLado(claveNodo(m, t.a), claveNodo(m, t.b))));
  }
  const usado = new Set();
  function recorre(i, fin) {
    const l = [];
    while (!usado.has(i)) {
      usado.add(i);
      const t = fin ? vuelta(T[i]) : T[i];
      if (fin) vueltas.add(t);
      l.push(t);
      const vecinos = nudos.get(claveNodo(m, t.b));
      if (vecinos.length !== 2) break;
      [i, fin] = vecinos[0][0] === i ? vecinos[1] : vecinos[0];
    }
    if (!l.length) return;
    const ciclo = cerrada(m, l);
    const esquina = ciclo ? l.findIndex((t, j) => !continua(l.at(j - 1), t)) : -1;
    if (ciclo && l.length > 2 && (esquina < 0 || esBorde(l))) {
      // En sentido horario la normal izquierda apunta hacia afuera.
      const { x, y } = l[0];
      const area2 = l.reduce((s, t) => s + (t.x - x) * t.dy - (t.y - y) * t.dx, 0);
      guarda(l, area2 > 0, true);
      return;
    }
    // Empezar en una esquina para no partir una barra mallada en dos.
    const cadena = esquina > 0 ? l.slice(esquina).concat(l.slice(0, esquina)) : l;
    let inicio = 0;
    for (let j = 1; j < cadena.length; j++) {
      const p = cadena[j - 1], q = cadena[j];
      if (continua(p, q)) continue;
      abierta(cadena.slice(inicio, j));
      inicio = j;
    }
    abierta(cadena.slice(inicio));
  }
  // Desde extremos y bifurcaciones primero. Solo quedan anillos aislados.
  for (const vecinos of nudos.values()) if (vecinos.length !== 2) {
    for (const [i, fin] of vecinos) if (!usado.has(i)) recorre(i, fin);
  }
  for (let i = 0; i < T.length; i++) if (!usado.has(i)) recorre(i, false);
  return out;
}

// El residuo de un cálculo no debe generar altura, extremos, signos ni color. Crece con la malla: 4e-12 del pico con 500 elementos por línea.
// Solo afecta a la gráfica y no depende de las unidades.
export const sinResiduo = (z, pico) => (pico ? z.map((v) => (Math.abs(v) <= pico * 1e-9 ? 0 : v)) : z);

// La amplitud elegida (mm) corresponde al mayor valor absoluto de la serie. Cada parte con un solo signo lleva su + o su -.
export function diagrama(m, z, amplitud) {
  const T = tiras(m, z), barras = T.flat();
  if (!barras.length) throw Error('Diagram necesita un campo de elementos lineales.');
  let min, max;
  for (const t of barras) for (const i of [t.a, t.b]) {
    if (!min || z[i] < z[min.i]) min = { t, i };
    if (!max || z[i] > z[max.i]) max = { t, i };
  }
  const pico = Math.max(Math.abs(z[min.i]), Math.abs(z[max.i]));
  z = sinResiduo(z, pico);
  const mayor = pico || 1, escala = amplitud / mayor;
  const en = (t, f, h) => [t.x + t.dx * f - t.dy / t.len * h, t.y + t.dy * f + t.dx / t.len * h], punta = (t, i) => en(t, i === t.b ? 1 : 0, escala * z[i]);
  const pts = [], tags = [];
  // Una raya entre un tramo y el siguiente. El pico de una curva parte un tramo en dos: ahí no va otra, para que no se amontonen.
  for (const l of T) for (let i = 0; i < l.length; i++) {
    const t = l[i], antes = i ? l[i - 1].len : 0; let largo = t.len, u = t;
    if (pts.length) pts.push([NaN, NaN]);
    pts.push([t.x, t.y], punta(t, t.a), punta(t, t.b));
    for (let v; (v = l[i + 1]) && z[v.a] === z[u.b] && Math.hypot(v.x - u.x - u.dx, v.y - u.y - u.dy) <= 1e-6 * u.len && u.dx * v.dx + u.dy * v.dy > (1 - 1e-6) * u.len * v.len && largo + v.len <= 1.001 * Math.max(antes, l[i + 2]?.len ?? 0); i++) { largo += v.len; pts.push(punta(v, v.b)); u = v; }
    pts.push([u.x + u.dx, u.y + u.dy]);
  }
  for (const { t, i } of z[min.i] === z[max.i] ? [min] : [min, max]) {
    // Para un valor constante, colocar la etiqueta lejos de las uniones.
    const [x, y] = z[t.a] === z[t.b] ? en(t, 0.5, escala * z[i]) : punta(t, i);
    tags.push({ x, y, text: String(+z[i].toPrecision(5)) });
  }
  for (const l of T) {
    const rotula = parte => {
      let s = parte.reduce((q, [t, u, v]) => q + t.len * (v - u), 0) / 4, k = 0; // a un cuarto de su largo: en la mitad puede ir el número
      while (k < parte.length - 1 && s > parte[k][0].len * (parte[k][2] - parte[k][1])) { s -= parte[k][0].len * (parte[k][2] - parte[k][1]); k++; }
      const [t, u] = parte[k], f = u + s / t.len, v = z[t.a] + (z[t.b] - z[t.a]) * f, h = Math.abs(v) / mayor; // si es muy bajo, el signo va encima y no dentro
      const [x, y] = en(t, f, Math.sign(v) * amplitud * (h > 0.4 ? h / 2 : h + 0.2)); tags.push({ x, y, text: v > 0 ? '+' : '−' });
    };
    const partes = [];
    const pon = (t, u, v, signo) => {
      if (partes.at(-1)?.signo !== signo) partes.push({ signo, tramos: [] });
      partes.at(-1).tramos.push([t, u, v]);
    };
    for (const t of l) {
      const a = z[t.a], b = z[t.b];
      if (a * b < 0) { const c = a / (a - b); pon(t, 0, c, Math.sign(a)); pon(t, c, 1, Math.sign(b)); } else pon(t, 0, 1, Math.sign(a + b));
    }
    // El punto inicial de un anillo puede caer en mitad de una zona.
    if (cerrada(m, l) && partes.length > 1 && partes[0].signo === partes.at(-1).signo) {
      partes[0].tramos = partes.pop().tramos.concat(partes[0].tramos);
    }
    for (const parte of partes) if (parte.signo) rotula(parte.tramos);
  }
  return { pts, tags };
}

// Los puntos de las líneas donde z vale c, con el lado hacia donde va su letrero. En un tramo que vale c entero no hay un punto que marcar.
export function cortesLinea(m, z, c, barras = tiras(m, z).flat()) {
  const puntos = new Map();
  for (const { x, y, dx, dy, len, a, b } of barras) {
    if (z[a] === z[b]) continue;
    const f = (c - z[a]) / (z[b] - z[a]);
    if (f < 0 || f > 1) continue;
    // En un extremo usar las coordenadas originales. Una tolerancia basada
    // en el largo del tramo fusionaría cortes distintos de líneas cercanas.
    const px = f === 1 ? m.xy[2*b] : x + dx * f, py = f === 1 ? m.xy[2*b+1] : y + dy * f;
    const key = px + ',' + py, nx = -dy / len, ny = dx / len, previo = puntos.get(key);
    // Preferir el rótulo más alto en una unión, sin depender del orden.
    if (!previo || ny > previo[3] || (ny === previo[3] && nx < previo[2])) puntos.set(key, [px, py, nx, ny]);
  }
  return [...puntos.values()];
}

// Muestras equiespaciadas en cada segmento. Limitar la densidad en mallas
// finas, sin perder una dirección diferente que pase por el mismo lugar.
export function muestrasLinea(m, paso, x0, x1, y0, y1) {
  const puntos = [], usados = new Set();
  for (const { a, b, x, y, dx, dy, len } of tramos(m)) {
    let ini = 0, fin = 1;
    for (const [p, d, lo, hi] of [[x, dx, x0, x1], [y, dy, y0, y1]]) {
      if (!d) { if (p < lo || p > hi) fin = -1; continue; }
      const u = (lo - p) / d, v = (hi - p) / d;
      ini = Math.max(ini, Math.min(u, v)); fin = Math.min(fin, Math.max(u, v));
    }
    if (fin <= ini) continue;
    const n = Math.max(1, Math.round((fin - ini) * len / paso));
    for (let i = 0; i < n; i++) {
      const f = ini + (fin - ini) * (i + 0.5) / n, px = x + dx * f, py = y + dy * f;
      const key = [Math.round(px / paso), Math.round(py / paso), Math.round(8 * Math.atan2(dy, dx))].join();
      if (usados.has(key)) continue;
      usados.add(key);
      puntos.push([px, py, (v) => v[a] * (1 - f) + v[b] * f]);
    }
  }
  return puntos;
}
