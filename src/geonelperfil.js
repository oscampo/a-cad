// Geonel interpreta dos curvas cerradas como dos posibles cuerpos. En una receta
// de A-CAD solo el primer lazo contiene material y los demás deben ser huecos.
import { TAU, arcThrough3, arcSweepOf, circleCircle, closestOnSeg, dist, inSweep, lineCircle, lineLine } from './geom.js';

export const EPS = 1e-7;
const punto = ([x, y]) => ({ x, y });
const cerca = (a, b) => dist(a, b) < EPS;
const enArco = (e, p) => inSweep(e.c, e.a0, e.sweep, p, EPS / e.r);
export const sobre = (e, p) => e.c ? Math.abs(dist(e.c, p) - e.r) < EPS && enArco(e, p)
  : cerca(p, closestOnSeg(p, e.a, e.b));

function bordes(perfil) {
  if (perfil.circulo) {
    const [nombre, centro, r] = perfil.circulo, c = punto(centro), a = { x: c.x + r, y: c.y };
    if (!(r > EPS)) throw Error('Radio inválido.');
    return [{ nombre, c, r, a, b: a, a0: 0, sweep: TAU, circulo: true }];
  }
  return perfil.lineas.flatMap(([nombre, A, B, M]) => {
    const a = punto(A), b = punto(B);
    if (cerca(a, b)) return [];
    if (!M) return [{ nombre, a, b }];
    const arco = arcThrough3(a, punto(M), b);
    if (!arco) throw Error('Arco degenerado.');
    const { c, r, startIsA } = arco;
    return [{ nombre, a, b, c, r, startIsA, ...arcSweepOf(c, startIsA ? a : b, startIsA ? b : a) }];
  });
}

function cruces(a, b) {
  const xs = a.c && b.c ? circleCircle(a.c, a.r, b.c, b.r)
    : a.c ? lineCircle(b.a, b.b, a.c, a.r)
    : b.c ? lineCircle(a.a, a.b, b.c, b.r) : [lineLine(a.a, a.b, b.a, b.b)];
  // Incluir los extremos para segmentos colineales y arcos coincidentes.
  return [...xs, a.a, a.b, b.a, b.b].filter(p => p && sobre(a, p) && sobre(b, p));
}

// Semirrecta horizontal. En un vértice solo se cuenta el extremo inferior.
// En los arcos el signo de la derivada en y viene dado por cos(t).
function dentro(lazo, p) {
  let n = 0;
  for (const e of lazo) {
    const { a, b, c, r } = e;
    if (sobre(e, p)) return true;
    if (!c) {
      if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (p.y - a.y) * (b.x - a.x) / (b.y - a.y)) n++;
    } else {
      const d = r * r - (p.y - c.y) ** 2;
      if (d <= 0) continue;
      for (const s of [-1, 1]) {
        const q = { x: c.x + s * Math.sqrt(d), y: p.y };
        if (q.x <= p.x || !enArco(e, q)) continue;
        if (!e.circulo && cerca(q, (s > 0) === e.startIsA ? b : a)) continue;
        n++;
      }
    }
  }
  return n % 2 === 1;
}

export const material = (lazos, p) => dentro(lazos[0], p) && !lazos.slice(1).some(h => dentro(h, p));

// Área orientada por Green y longitud exacta, incluidos los segmentos circulares.
function medidas(lazo) {
  let area = 0, largo = 0;
  for (const { a, b, c, r, sweep, startIsA, circulo } of lazo) {
    area += (a.x * b.y - a.y * b.x) / 2;
    if (c) area += (circulo || startIsA ? 1 : -1) * r * r * (sweep - Math.sin(sweep)) / 2;
    largo += c ? r * sweep : dist(a, b);
  }
  return { area: Math.abs(area), largo };
}

export function perfilValidado(perfil) {
  const lazos = [perfil, ...(perfil.huecos ?? [])].map(bordes);
  let area = 0, largo = 0;
  for (const [k, l] of lazos.entries()) {
    if (!l.length) throw Error('Perfil vacío.');
    const cerrado = cerca(l[0].a, l.at(-1).b);
    if (perfil.relleno && !cerrado) throw Error('El relleno necesita un contorno cerrado.');
    l.forEach((e, i) => {
      if (i && !cerca(l[i - 1].b, e.a)) throw Error('Las líneas del perfil no forman una cadena.');
      for (let j = 0; j < i; j++) {
        const tol = Math.max(EPS, 4 * Math.sqrt(Number.EPSILON) * (e.r ?? l[j].r ?? 0));
        const vecinos = p => (j === i - 1 && dist(p,e.a) < tol) || (cerrado && !j && i === l.length - 1 && dist(p,e.b) < tol);
        if (cruces(e, l[j]).some(p => !vecinos(p))) throw Error('El contorno se cruza o se toca a sí mismo.');
      }
    });
    for (let j = 0; j < k; j++) {
      const otro = lazos[j];
      if (l.some(a => otro.some(b => cruces(a, b).length)) || dentro(otro, l[0].a) !== (j === 0) || dentro(l, otro[0].a))
        throw Error('Los huecos deben quedar dentro del relleno, sin tocarse.');
    }
    const m = medidas(l);
    if (perfil.relleno && !(m.area > 0)) throw Error('El contorno se cruza o no tiene área.');
    area += k ? -m.area : m.area;
    largo += m.largo;
  }
  return { lazos, area, largo };
}
