// Las aristas de las piezas anteriores dentro de un croquis: líneas, círculos, arcos y puntos fijos del dibujo, que sirven para acotar y relacionar.
// Cada uno lleva en de3d de qué arista sale: «s2.l1@top» (la que deja la línea l1 en el extremo top del paso s2), «s2.p3» (la que barre el punto p3) o
// «s2.p3@top» (un vértice). El lugar no se decide en el croquis: se calcula de la receta de la pieza, sin el núcleo, cada vez que se resuelve.
// Mientras se edita están todas. Al guardar quedan solo las que se usan.
import { addPoint, nextId } from './model.js';
import { perfilesDe } from './solido.js';

const COL = ['lines', 'circles', 'arcs'], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const esArista = (doc, id) => !!(doc.pts?.[id] ?? doc.lines?.[id] ?? doc.circles?.[id] ?? doc.arcs?.[id])?.de3d;
export const aristasDe = (doc) => ['pts', ...COL].flatMap((c) => Object.entries(doc[c] ?? {}).filter(([, e]) => e.de3d).map(([id, e]) => [c, id, e]));
export const pasosDeAristas = (doc) => new Set(aristasDe(doc).map(([, , e]) => e.de3d.split('.')[0]));

// Un plano girado alrededor de un eje que está en él (dos puntos [u, v]), en radianes y según la mano derecha
export function giraPlano({ o, x, y }, [a, b], ang) {
  const en = ([u, v]) => o.map((q, i) => q + u * x[i] + v * y[i]), A = en(a), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = en(b).map((q, i) => (q - A[i]) / L), c = Math.cos(ang), s = Math.sin(ang);
  const gira = (v) => { const w = cruz(d, v), k = dot(d, v) * (1 - c); return v.map((q, i) => q * c + w[i] * s + d[i] * k); };
  return { o: gira(o.map((q, i) => q - A[i])).map((q, i) => q + A[i]), x: gira(x), y: gira(y) };
}
// recetas: los pasos en milímetros (modelo3d.js). { o, x, y }: el plano del croquis; k: milímetros por unidad. Devuelve puntos y curvas por su clave; z: lo lejos que están del plano o, en un croquis separado de su cara (hacia), de la cara
export function proyecta3d(recetas, { o, x, y }, k, hacia = 0) {
  const x0 = x, y0 = y, pts = new Map(), cur = new Map(), n = cruz(x, y);
  const pon = (q, p) => { const d = p.map((v, i) => v - o[i]); pts.set(q, { x: dot(d, x) / k, y: dot(d, y) / k, z: Math.abs(dot(d, n) + hacia) }); return q; };
  const une = (q, a, b) => cur.set(q, { t: 'lines', a, b, z: Math.max(pts.get(a).z, pts.get(b).z) });
  for (const r of recetas.flatMap((q) => perfilesDe(q.perfil).map((perfil) => ({ ...q, perfil })))) if (r.op === 'girar') giro(r); else {
    const { id, perfil, plano: pl, de, a } = r;
    const e = cruz(pl.x, pl.y), en = ([u, v], h) => pl.o.map((q, i) => q + u * pl.x[i] + v * pl.y[i] + h * e[i]), frente = Math.abs(dot(e, n)) > 1 - 1e-9, canto = Math.abs(dot(e, n)) < 1e-9;
    for (const l of [perfil, ...(perfil.huecos ?? [])]) {
      for (const [ext, h] of [['base', de], ['top', a]]) {
        if (l.circulo) {
          const [c, p, r] = l.circulo, q = `${id}.${c}@${ext}`, m = pon(`${q}:c`, en(p, h)), z = pts.get(m).z;
          if (frente) cur.set(q, { t: 'circles', c: m, r: r / k, z });
          else if (canto) { const s = cruz(e, n), M = en(p, h); une(q, pon(`${q}:i`, M.map((v, i) => v - r * s[i])), pon(`${q}:f`, M.map((v, i) => v + r * s[i]))); } // de canto, un aro es un segmento
          continue;
        }
        l.lineas.forEach(([c, p, f, medio], i) => {
          const q = `${id}.${c}@${ext}`, A = pon(`${id}.${l.puntas[i]}@${ext}`, en(p, h)), B = pon(`${id}.${l.puntas[i + 1] ?? l.puntas[0]}@${ext}`, en(f, h));
          if (!medio) { une(q, A, B); return; }
          const [[x1, y1], [x2, y2], [x3, y3]] = [p, medio, f], D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)), s1 = x1 * x1 + y1 * y1, s2 = x2 * x2 + y2 * y2, s3 = x3 * x3 + y3 * y3; if (Math.abs(D) < 1e-12) return;
          const C = [(s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / D, (s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / D], ccw = (D > 0) === (dot(e, n) > 0), m = pon(`${q}:c`, en(C, h)); // los arcos del dibujo van en contra del reloj
          if (!frente) return; // inclinado o de canto no se dibuja, pero su centro sirve
          cur.set(q, { t: 'arcs', c: m, a: ccw ? A : B, b: ccw ? B : A, r: Math.hypot(x1 - C[0], y1 - C[1]) / k, z: pts.get(m).z });
        });
      }
      for (const p of l.puntas ?? []) une(`${id}.${p}`, `${id}.${p}@base`, `${id}.${p}@top`);
    }
  }
  return { pts, cur };
  // Un giro: el aro que deja cada punta del perfil y, si no da la vuelta, el perfil en sus dos extremos. Visto de lado, un aro es un segmento, y las líneas
  // entre dos aros son su contorno: así se acota un eje torneado
  function giro({ id, perfil, plano: pl, eje, ang }) {
    const en = ([u, v]) => pl.o.map((q, i) => q + u * pl.x[i] + v * pl.y[i]), A = en(eje[0]), Lj = Math.hypot(eje[1][0] - eje[0][0], eje[1][1] - eje[0][1]), d = en(eje[1]).map((q, i) => (q - A[i]) / Lj), frente = Math.abs(dot(d, n)) > 1 - 1e-9, canto = Math.abs(dot(d, n)) < 1e-9, V = 2 * Math.PI, total = ang == null;
    for (const l of [perfil, ...(perfil.huecos ?? [])]) {
      if (!total) { const fin = giraPlano(pl, eje, ang); for (const [ext, q] of [['base', pl], ['top', fin]]) { const suyo = proyecta3d([{ id, perfil: { ...l, huecos: [] }, plano: q, de: 0, a: 0 }], { o, x, y }, k, hacia); for (const [c, p] of suyo.pts) if (c.includes('@base')) pts.set(c.replace('@base', `@${ext}`), p); for (const [c, v] of suyo.cur) if (c.endsWith('@base')) cur.set(c.replace('@base', `@${ext}`), { ...v, ...Object.fromEntries(['a', 'b', 'c'].filter((w) => v[w]).map((w) => [w, v[w].replace('@base', `@${ext}`)])) }); } }
      const ps = l.puntas ?? [], lin = l.lineas ?? [], lado = [];
      ps.forEach((p, i) => {
        if (!p) return; const P = en(lin[i]?.[1] ?? lin.at(-1)[2]), w = P.map((q, j) => q - A[j]), h = dot(w, d), M = A.map((q, j) => q + h * d[j]), u = P.map((q, j) => q - M[j]), r = Math.hypot(...u), q = `${id}.${p}`, m = pon(`${q}:c`, M); if (r < 1e-7) { lado[i] = [m, m]; return; }
        const t = cruz(d, u), en2 = (g) => M.map((c, j) => c + u[j] * Math.cos(g) + t[j] * Math.sin(g)), z = pts.get(m).z;
        if (frente) { if (total) cur.set(q, { t: 'circles', c: m, r: r / k, z }); else { const ccw = (ang > 0) === (dot(d, n) > 0); cur.set(q, { t: 'arcs', c: m, a: `${q}@${ccw ? 'base' : 'top'}`, b: `${q}@${ccw ? 'top' : 'base'}`, r: r / k, z }); } }
        else if (canto) { // los dos lados que se ven: donde el aro cruza el plano que pasa por el eje
          const s = cruz(d, n), g0 = Math.atan2(dot(s, t), dot(s, u)), hay = (g) => { const x = (((ang > 0 ? g : -g) % V) + V) % V; return total || x < Math.abs(ang) + 1e-9 || x > V - 1e-9; }, dos = [g0, g0 + Math.PI].map(hay), pt = [g0, g0 + Math.PI].map((g, j) => (dos[j] ? pon(`${q}:${'if'[j]}`, en2(g)) : null));
          lado[i] = pt; const cs = total ? pt : [...pt, `${q}@base`, `${q}@top`].filter(Boolean), x = (c) => { const v = pts.get(c), b = pts.get(m); return (v.x - b.x) * dot(s, x0) + (v.y - b.y) * dot(s, y0); }, o2 = cs.sort((a, b) => x(a) - x(b)); une(q, o2[0], o2.at(-1));
        }
      });
      if (canto) lin.forEach(([c, , , medio], i) => { const a = lado[i], b = lado[i + 1] ?? (ps.length === lin.length ? lado[0] : null); if (!medio && a && b && Math.hypot(...['x', 'y'].map((w) => pts.get(`${id}.${ps[i]}:c`)[w] - pts.get(`${id}.${ps[i + 1] ?? ps[0]}:c`)[w])) > 1e-7) for (const j of [0, 1]) if (a[j] && b[j]) une(`${id}.${c}@${'if'[j]}`, a[j], b[j]); });
    }
  }
}

// Pone las aristas del croquis en su lugar de hoy. Una que ya no está conserva el último y queda marcada (perdida). todas: agrega las que falten, sin repetir las
// que se ven en el mismo sitio (gana la más cercana al plano). Devuelve cuántas se perdieron
export function ponAristas(d, { pts, cur }, todas = false) {
  const por = new Map(Object.entries(d.pts).filter(([, p]) => p.de3d).map(([id, p]) => [p.de3d, id])), K = (p) => `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)}`;
  const punto = (q) => { let id = por.get(q); if (!id) { const p = pts.get(q); id = addPoint(d, p.x, p.y); Object.assign(d.pts[id], { fixed: true, de3d: q }); por.set(q, id); } return id; };
  const largo = (c) => (c.t === 'lines' ? Math.hypot(pts.get(c.a).x - pts.get(c.b).x, pts.get(c.a).y - pts.get(c.b).y) : c.r), da = (c) => Object.fromEntries(['a', 'b', 'c'].filter((q) => c[q]).map((q) => [q, punto(c[q])]).concat(c.r ? [['r', c.r]] : []));
  let malas = 0; const marca = (e, mal) => { if (mal) { e.perdida = true; malas++; } else delete e.perdida; };
  for (const p of Object.values(d.pts)) if (p.de3d) { const q = pts.get(p.de3d); marca(p, !q); if (q) { p.x = q.x; p.y = q.y; } }
  for (const col of COL) for (const e of Object.values(d[col] ?? {})) if (e.de3d) { const c = cur.get(e.de3d), ok = c?.t === col && largo(c) > 1e-6; marca(e, !ok); if (ok) Object.assign(e, da(c)); }
  if (!todas) return malas;
  const clave = (t, e, P) => (t === 'circles' ? `c${K(P(e.c))},${Math.round(e.r * 1e5)}` : [K(P(e.a)), K(P(e.b))].sort().join('|') + (t === 'arcs' ? `${K(P(e.c))}${K(P(e.a))}` : '')), hay = new Set(COL.flatMap((t) => Object.values(d[t] ?? {}).filter((e) => e.de3d).map((e) => clave(t, e, (i) => d.pts[i]))));
  for (const [q, c] of [...cur].sort((a, b) => a[1].z - b[1].z)) {
    if (largo(c) < 1e-6) continue;
    const s = clave(c.t, c, (i) => pts.get(i)); if (hay.has(s)) continue; hay.add(s);
    d[c.t][nextId(d, { lines: 'l', circles: 'c', arcs: 'a' }[c.t])] = { ...da(c), color: 'auto', w: 1, ltype: 'continua', ls: 1, de3d: q };
  }
  const sitios = new Set(Object.values(d.pts).map(K)); // un aro inclinado no se dibuja, pero su centro sí sirve
  for (const [q, p] of [...pts].sort((a, b) => a[1].z - b[1].z)) if (!sitios.has(K(p))) { sitios.add(K(p)); punto(q); }
  return malas;
}

const sinElla = (doc, fuera) => { const d = { ...doc }; for (const c of ['pts', ...COL]) d[c] = Object.fromEntries(Object.entries(doc[c] ?? {}).filter(([id, e]) => !e.de3d || !fuera(id, e))); return d; };
// Las que se usan: las que nombra algo del dibujo que no sea otra arista (una cota, una relación, una línea que empieza en ese punto, una fórmula)
export function aristasUsadas(doc) {
  const resto = new Set(JSON.stringify(sinElla(doc, () => true)).match(/[A-Za-z]+\d+/g) ?? []), usa = new Set();
  for (const [c, id, e] of aristasDe(doc)) if (resto.has(id)) { usa.add(id); if (c !== 'pts') for (const q of ['a', 'b', 'c']) if (e[q]) usa.add(e[q]); }
  return usa;
}
export function sinOciosas(doc) { const usa = aristasUsadas(doc); return sinElla(doc, (id) => !usa.has(id)); }

// Una operación no puede cambiar las aristas, y una copia es una línea normal. fotos: cómo son ({ colección: { id: elemento } }). Devuelve si hubo que reponer alguna
export const fotosDe = (doc) => { const f = { pts: {}, lines: {}, circles: {}, arcs: {} }; for (const [c, id, e] of aristasDe(doc)) f[c][id] = { ...e }; return f; };
export function cuidaAristas(doc, fotos) {
  let repuso = false; const igual = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-7 : a === b);
  for (const [c, col] of Object.entries(fotos)) for (const [id, f] of Object.entries(col)) { const e = doc[c][id]; if (!e || ['x', 'y', 'a', 'b', 'c', 'r', 'fixed', 'de3d'].some((q) => !igual(e[q], f[q]))) { doc[c][id] = { ...e, ...f }; repuso = true; } }
  for (const [c, id, e] of aristasDe(doc)) if (!fotos[c][id]) { delete e.de3d; delete e.perdida; if (c === 'pts') e.fixed = false; }
  return repuso;
}
