// Curvas de nivel de una funcion de dos variables muestreada en una rejilla (marching squares con interpolacion lineal). Sin DOM.
// xs (n valores crecientes) e ys (m valores crecientes) son las coordenadas de la rejilla; Z[j][i] es el valor en (xs[i], ys[j]), o NaN si ahi
// la funcion no se pudo calcular (la celda que toca ese punto no dibuja nada).
import { niceTicks } from './graphs.js';

// Los niveles de una funcion con valores entre lo y hi: unas count marcas «agradables» que caen dentro (sin los extremos).
export function autoLevels(lo, hi, count = 8) {
  if (!(hi > lo) || !Number.isFinite(lo) || !Number.isFinite(hi)) return [];
  const e = (hi - lo) * 1e-9;
  return niceTicks(lo, hi, count).ticks.filter((v) => v > lo + e && v < hi - e);
}

// Los segmentos de una celda para el nivel c. z00 (abajo izquierda), z10 (abajo derecha), z11 (arriba derecha), z01 (arriba izquierda); (xa, ya) y (xb, yb) sus
// esquinas; ik, jk el indice de la celda para dar claves unicas a sus lados (las de dos celdas vecinas coinciden en el lado que comparten).
function marchCell(z00, z10, z11, z01, xa, xb, ya, yb, c, ik, jk, segs, step = 1) {
  const idx = (z00 > c ? 1 : 0) | (z10 > c ? 2 : 0) | (z11 > c ? 4 : 0) | (z01 > c ? 8 : 0);
  if (idx === 0 || idx === 15) return;
  // los cuatro lados: abajo (j), derecha (i+1), arriba (j+1), izquierda (i); su punto de cruce por interpolacion lineal
  const pt = {
    b: () => [xa + ((c - z00) / (z10 - z00)) * (xb - xa), ya, `h${ik},${jk}`],
    r: () => [xb, ya + ((c - z10) / (z11 - z10)) * (yb - ya), `v${ik + step},${jk}`],
    t: () => [xa + ((c - z01) / (z11 - z01)) * (xb - xa), yb, `h${ik},${jk + step}`],
    l: () => [xa, ya + ((c - z00) / (z01 - z00)) * (yb - ya), `v${ik},${jk}`],
  };
  const add = (p, q) => segs.push({ a: pt[p](), b: pt[q]() });
  switch (idx) {
    case 1: case 14: add('l', 'b'); break;
    case 2: case 13: add('b', 'r'); break;
    case 3: case 12: add('l', 'r'); break;
    case 4: case 11: add('r', 't'); break;
    case 6: case 9: add('b', 't'); break;
    case 7: case 8: add('l', 't'); break;
    default: { // 5 y 10: dos esquinas opuestas arriba del nivel; el centro decide como se unen
      const mid = (z00 + z10 + z11 + z01) / 4;
      if ((idx === 5) === (mid > c)) { add('l', 't'); add('b', 'r'); } else { add('l', 'b'); add('r', 't'); }
    }
  }
}

// Los segmentos del nivel c de toda la rejilla: cada uno { a: [x, y, clave], b: [x, y, clave] }; la clave identifica el lado de celda que cruza (para unirlos despues).
export function contourSegments(xs, ys, Z, c) {
  const segs = [], n = xs.length, m = ys.length;
  for (let j = 0; j + 1 < m; j++) {
    for (let i = 0; i + 1 < n; i++) {
      const z00 = Z[j][i], z10 = Z[j][i + 1], z11 = Z[j + 1][i + 1], z01 = Z[j + 1][i];
      if (!(Number.isFinite(z00) && Number.isFinite(z10) && Number.isFinite(z11) && Number.isFinite(z01))) continue;
      marchCell(z00, z10, z11, z01, xs[i], xs[i + 1], ys[j], ys[j + 1], c, i, j, segs);
    }
  }
  return segs;
}

// Los segmentos del nivel c solo en unas celdas, todas del mismo tamano: cells = [[i, j]...] con (i, j) la esquina de abajo a la izquierda en indices de una rejilla fina,
// step cuantos indices mide el lado de la celda; zAt(i, j) el valor (NaN si no existe), xAt(i) e yAt(j) las coordenadas. Es la base del refinamiento adaptativo.
export function cellSegments(cells, step, zAt, xAt, yAt, c) {
  const segs = [];
  for (const [i, j] of cells) {
    const z00 = zAt(i, j), z10 = zAt(i + step, j), z11 = zAt(i + step, j + step), z01 = zAt(i, j + step);
    if (!(Number.isFinite(z00) && Number.isFinite(z10) && Number.isFinite(z11) && Number.isFinite(z01))) continue;
    marchCell(z00, z10, z11, z01, xAt(i), xAt(i + step), yAt(j), yAt(j + step), c, i, j, segs, step);
  }
  return segs;
}

// ¿Hay que afinar esa celda? Si algun nivel la cruza, o si algunas de sus esquinas valen y otras no (el borde de donde existe la funcion).
export function needsRefine(z4, levels) {
  const fin = z4.filter(Number.isFinite);
  if (!fin.length) return false;
  if (fin.length < 4) return true;
  const lo = Math.min(...fin), hi = Math.max(...fin);
  return levels.some((lv) => lo <= lv && lv < hi);
}

// Une los segmentos que comparten un lado de celda en polilineas: [[x, y], ...] (una cerrada repite su primer punto).
export function stitch(segs) {
  const at = new Map(); // clave -> indices de los segmentos que la tienen
  segs.forEach((s, k) => { for (const q of [s.a, s.b]) (at.get(q[2]) || at.set(q[2], []).get(q[2])).push(k); });
  const used = new Array(segs.length).fill(false), lines = [];
  const other = (s, key) => (s.a[2] === key ? s.b : s.a);
  const next = (key, from) => (at.get(key) || []).find((k) => k !== from && !used[k]);
  for (let k0 = 0; k0 < segs.length; k0++) {
    if (used[k0]) continue;
    used[k0] = true;
    const line = [segs[k0].a, segs[k0].b];
    for (const dir of [1, 0]) { // se crece por el final y despues por el principio
      for (;;) {
        const tip = dir ? line[line.length - 1] : line[0], k = next(tip[2], -1);
        if (k === undefined) break;
        used[k] = true;
        const q = other(segs[k], tip[2]);
        if (dir) line.push(q); else line.unshift(q);
      }
    }
    lines.push(line.map((q) => [q[0], q[1]]));
  }
  return lines;
}

// Las curvas de cada nivel: [{ level, lines: [polilinea...] }].
export function contourLines(xs, ys, Z, levels) {
  return levels.map((level) => ({ level, lines: stitch(contourSegments(xs, ys, Z, level)) }));
}

// Donde poner la etiqueta de un nivel: el punto medio de su polilinea mas larga (en unidades de la grafica, por eso el factor de escala de cada eje).
export function labelSpot(lines, sx = 1, sy = 1) {
  let best = null, bl = 0;
  for (const ln of lines) {
    let len = 0;
    for (let i = 1; i < ln.length; i++) len += Math.hypot((ln[i][0] - ln[i - 1][0]) * sx, (ln[i][1] - ln[i - 1][1]) * sy);
    if (len > bl) { bl = len; best = ln; }
  }
  if (!best || best.length < 2) return null;
  let half = bl / 2;
  for (let i = 1; i < best.length; i++) {
    const d = Math.hypot((best[i][0] - best[i - 1][0]) * sx, (best[i][1] - best[i - 1][1]) * sy);
    if (half <= d) { const f = d > 0 ? half / d : 0; return [best[i - 1][0] + f * (best[i][0] - best[i - 1][0]), best[i - 1][1] + f * (best[i][1] - best[i - 1][1])]; }
    half -= d;
  }
  return best[best.length - 1].slice(0, 2);
}
