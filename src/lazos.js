// Un contorno que se toca a sí mismo en un punto, como un arco tangente al lado de enfrente, es varios lazos que comparten ese punto. Aquí se separa: el núcleo solo
// acepta contornos simples. Sin DOM y sin núcleo (se prueba en Node).
// Un perfil es { lineas: [[nombre, a, b, medio?], …], puntas?, … } (solido.js). Las medidas van en milímetros.
const TOL = 1e-6, VUELTA = 2 * Math.PI, d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

// El arco que pasa por a, m y b: centro, radio, ángulo inicial y giro con su signo. null: es una recta
function arco([, a, b, m]) {
  if (!m) return null; const A = m[0] - a[0], B = m[1] - a[1], C = b[0] - a[0], D = b[1] - a[1], k = 2 * (A * D - B * C); if (Math.abs(k) < 1e-12) return null;
  const c = [a[0] + (D * (A * A + B * B) - B * (C * C + D * D)) / k, a[1] + (A * (C * C + D * D) - C * (A * A + B * B)) / k], an = (p) => Math.atan2(p[1] - c[1], p[0] - c[0]), pos = (t) => ((t % VUELTA) + VUELTA) % VUELTA, a0 = an(a), w = pos(an(b) - a0);
  return { c, r: d2(a, c), a0, giro: pos(an(m) - a0) <= w ? w : w - VUELTA };
}
// Dónde está un punto a lo largo de un tramo, de 0 a 1, o null si no está en él
function lugar(t, g, p) {
  const [, a, b] = t; if (d2(a, p) <= TOL) return 0; if (d2(b, p) <= TOL) return 1;
  if (!g) { const L = d2(a, b), s = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L); return s > 0 && s < 1 && Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L <= TOL ? s : null; }
  if (Math.abs(d2(p, g.c) - g.r) > TOL) return null; const u = Math.atan2(p[1] - g.c[1], p[0] - g.c[0]) - g.a0, s = ((((g.giro > 0 ? u : -u) % VUELTA) + VUELTA) % VUELTA) / Math.abs(g.giro); return s < 1 ? s : null;
}
// Los puntos donde dos tramos pueden ser tangentes
function tangencias(t, g, u, h) {
  if (!g && !h) return []; if (!g) return tangencias(u, h, t, g);
  const hacia = (p) => { const k = d2(p, g.c); return k > TOL ? [g.c[0] + ((p[0] - g.c[0]) * g.r) / k, g.c[1] + ((p[1] - g.c[1]) * g.r) / k] : null; };
  if (!h) { const [, a, b] = u, L = d2(a, b), s = ((g.c[0] - a[0]) * (b[0] - a[0]) + (g.c[1] - a[1]) * (b[1] - a[1])) / (L * L), p = [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])]; return [p]; }
  const p = hacia(h.c), q = p && [2 * g.c[0] - p[0], 2 * g.c[1] - p[1]]; return p ? [p, q] : [];
}
export const pinta = (l) => l.flatMap((t) => { const g = arco(t); return g ? Array.from({ length: 90 }, (_, i) => [g.c[0] + g.r * Math.cos(g.a0 + (g.giro * i) / 90), g.c[1] + g.r * Math.sin(g.a0 + (g.giro * i) / 90)]) : [t[1]]; });
export const dentro = (l, [u, v]) => { let s = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > v !== l[j][1] > v && u < ((l[j][0] - l[i][0]) * (v - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) s = !s; return s; };

// Los perfiles simples de uno que se toca, o null si no se toca o está abierto. Un tramo que pasa por encima de otro, o un lazo dentro de otro que lo toca, no sirve: el
// núcleo no siempre lo nota y daba un volumen creíble y equivocado
export function lazosDe(perfil) {
  const ts = perfil.lineas?.filter(([, a, b]) => d2(a, b) > TOL); if (!ts || ts.length < 3 || d2(ts[0][1], ts.at(-1)[2]) > TOL * 10) return null;
  const gs = ts.map(arco), n = ts.length, cortes = ts.map(() => []); let hay = false;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (const p of [ts[i][1], ts[i][2], ts[j][1], ts[j][2], ...tangencias(ts[i], gs[i], ts[j], gs[j])]) {
    const s = lugar(ts[i], gs[i], p), t = lugar(ts[j], gs[j], p); if (s === null || t === null) continue;
    if ((j === i + 1 && s === 1 && t === 0) || (i === 0 && j === n - 1 && s === 0 && t === 1)) continue; // la esquina entre dos tramos seguidos
    hay = true; if (s > 0 && s < 1) cortes[i].push([s, p]); if (t > 0 && t < 1) cortes[j].push([t, p]);
  }
  if (!hay) return null;
  const mal = () => { if (perfil.relleno) throw Error('El contorno del relleno se cruza o se toca a sí mismo.'); return null; };
  const trozos = ts.flatMap((t, i) => {
    const [id, a, b, m] = t, g = gs[i], cs = cortes[i].sort((u, v) => u[0] - v[0]).filter(([, p], k, l) => !k || d2(p, l[k - 1][1]) > TOL), ps = [[0, a], ...cs, [1, b]], punta = perfil.puntas?.[perfil.lineas.indexOf(t)];
    return ps.slice(1).map(([s, q], k) => { const [s0, p] = ps[k], w = g && g.a0 + (g.giro * (s0 + s)) / 2; return { t: !m ? [id, p, q] : [id, p, q, cs.length && g ? [g.c[0] + g.r * Math.cos(w), g.c[1] + g.r * Math.sin(w)] : m], punta: k ? undefined : punta }; });
  });
  const lazos = [], pila = []; // al volver a un punto por el que ya se pasó, se cierra un lazo
  for (const x of trozos) { pila.push(x); const k = pila.findIndex((y) => d2(y.t[1], x.t[2]) <= TOL * 10); if (k >= 0) lazos.push(pila.splice(k)); }
  if (pila.length || lazos.length < 2) return mal();
  const dib = lazos.map((l) => pinta(l.map((x) => x.t))), medio = ({ t }) => { const [, a, b, m] = t; return m ?? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const superficie = (l) => Math.abs(l.reduce((s, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return s + (x - l[0][0]) * (v - l[0][1]) - (u - l[0][0]) * (y - l[0][1]); }, 0)) / 2, largo = (l) => l.reduce((s, q, i) => s + d2(q, l[(i + 1) % l.length]), 0);
  if (dib.some((l) => superficie(l) <= TOL * largo(l)) || lazos.some((l, i) => dib.some((q, j) => i !== j && dentro(q, medio(l[0]))))) return mal();
  const casa = (h) => dib.findIndex((q) => dentro(q, h.circulo ? h.circulo[1] : h.lineas[0][1])), { puntas, huecos = [], ...resto } = perfil;
  return lazos.map((l, i) => { const suyos = huecos.filter((h) => casa(h) === i || (casa(h) < 0 && !i)); return { ...resto, lineas: l.map((x) => x.t), ...(puntas ? { puntas: l.map((x) => x.punta) } : {}), ...(suyos.length ? { huecos: suyos } : {}) }; });
}
