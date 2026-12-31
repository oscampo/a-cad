// Lo que GetDP no conoce de una incógnita en un borde. En una línea de una superficie solo da la derivada a lo largo de la línea: la que la
// atraviesa vale 0 sin avisar. De una incógnita "edge" pasa lo mismo con su valor, y su rotacional se pierde entero.
// Aquí no se mira cómo está escrita la fórmula, sino si su valor cambia al cambiar la parte perdida. Se evalúa con números al azar, siempre los mismos,
// en puntos de la línea y con su dirección: sirve para una recta inclinada, un arco, una matriz o una fórmula que depende de x e y.

const azar = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); const u = ((h ^ (h >>> 16)) >>> 0) / 4294967296; return (u < 0.5 ? -1 : 1) * (0.5 + u); };
const suave = (s, xs) => 1.5 + Math.sin(azar(s) + xs.reduce((q, x, i) => q + azar(s + i) * Math.asinh(x), 0)); // una función cualquiera de sus datos
const FUN = { Sin: Math.sin, Cos: Math.cos, Tan: Math.tan, Exp: Math.exp, Log: (x) => Math.log(Math.abs(x)), Sinh: Math.sinh, Cosh: Math.cosh, Tanh: Math.tanh, Fabs: Math.abs, Sign: Math.sign, invraiz: (x) => 1 / Math.sqrt(Math.abs(x)) };

// q: { val: parámetros, p: punto o null, t: dirección o null (en un punto se pierde todo), hoja(l), n: número de la muestra, tope: el mayor número visto }
function numero(e, q) {
  const v = e.k === 'n' ? e.v : e.k === 's' ? simbolo(e.s, q) : e.k === 'l' ? q.hoja(e)
    : e.k === '+' ? e.a.reduce((s, x) => s + numero(x, q), 0) : e.k === '*' ? e.a.reduce((s, x) => s * numero(x, q), 1)
      : e.k === '^' ? (Number.isInteger(e.n) ? numero(e.a, q) ** e.n : Math.abs(numero(e.a, q)) ** e.n) : e.k === 'q' ? numero(e.a, q) ** 2
        : e.k === 'f' ? (FUN[e.f] ? FUN[e.f](numero(e.a[0], q)) : suave(e.f + (e.tab ?? '') + q.n, e.a.map((x) => numero(x, q))))
          : e.k === '?' ? elige(e.a.map((x) => numero(x, q)), q) : azar(`${e.k}${e.id ?? e.r ?? ''}#${q.n}`);
  q.tope = Math.max(q.tope, Math.abs(v)); return v;
}
const elige = ([a, b, x, y], q) => { const f = suave('?' + q.n, [a, b]) / 3; return x * f + y * (1 - f); }; // las dos salidas cuentan, y también la condición
const simbolo = (s, q) => {
  const c = /^Comp([XYZ])\[Tangent\[\]\]$/.exec(s); if (c) return q.t?.['XYZ'.indexOf(c[1])] ?? 0;
  if (q.p && /^[XYZ]\[\]$/.test(s)) return q.p['XYZ'.indexOf(s[0])];
  return s === 'Pi' ? Math.PI : typeof q.val.get(s) === 'number' ? q.val.get(s) : azar(`${s}#${q.n}`);
};

const campo = (l) => l.u.de ?? l.u, nombre = (l) => `${campo(l).n}${l.u.w ? "'" : ''}.${l.dt}.${l.i ?? ''}`;
const deriva = (l) => l.op === 'g' || l.op === 'c';
// Un campo en una muestra: a·t + b·(lo que atraviesa). b vale 0 si es lo que GetDP calcula; con giro, b va también a lo largo, para saber cuánto pesa la fórmula.
const lector = (m, n, falta, nivel) => (l) => {
  const k = `${nombre(l)}#${n}`, edge = campo(l).tipo === 'edge';
  if (l.op !== 'g' && l.op !== 'c' && !(edge && l.op === 'v')) return azar(`${l.op}${l.g ?? ''}${k}`);
  const j = l.op === 'g' ? l.j : l.i, [x, giro] = nivel(l), z = [azar('b' + k), azar('c' + k)], a = azar('a' + k);
  if (l.op === 'c' || !m.t) return falta(l) ? x * azar(`r${j}${k}`) : azar(`r${j}${k}`);
  const [c, s] = m.t, normal = [-s * z[0], c * z[0], z[1]], largo = [c, s, 0];
  return largo[j] * (a + (falta(l) && giro ? x * z[0] : 0)) + (falta(l) && !giro ? x * normal[j] : 0);
};

// ¿Depende e de lo que falta? muestras: [{ p, t }]
export function depende(e, muestras, falta, val) {
  return muestras.some((m) => [1, 2, 3].some((n) => {
    const v = (x, giro) => { const q = { val, p: m.p, t: m.t, n, tope: 0, hoja: lector(m, n, falta, () => [x, giro]) }; return [numero(e, q), q.tope]; };
    const [a, tope] = v(0, false), [b, t2] = v(1, false), [c] = v(1, true); return Math.abs(b - a) > 1e-6 * Math.abs(c - a) + 1e-11 * Math.max(tope, t2);
  }));
}

// Los términos de una ecuación en una línea: [{ w, l, c }]. Devuelve el primero de un grupo que pierde algo, o null.
// Se juntan los de la misma pareja de campos: en grad(v)·grad(w) las partes cruzadas se cancelan entre sí. Una película así solo
// conduce a lo largo de su línea, y la parte que atraviesa a las dos no cuenta. Si es lo único que hay, sí.
export function pierdeEcuacion(ter, muestras, falta, val) {
  const g = new Map(); for (const t of ter) { const k = `${nombre(t.w)}|${t.l ? nombre(t.l) : ''}`; if (!g.has(k)) g.set(k, []); g.get(k).push(t); }
  for (const l of g.values()) for (const m of muestras) for (const n of [1, 2, 3]) {
    let tope = 0;
    const v = (xw, xl, xc, soloDos = false) => l.reduce((s, t) => {
      if (soloDos && !(t.l && (deriva(t.l) || campo(t.l).tipo === 'edge') && (deriva(t.w) || campo(t.w).tipo === 'edge'))) return s;
      const uno = (e, x) => { const q = { val, p: m.p, t: m.t, n, tope: 0, hoja: lector(m, n, falta, () => [x, false]) }, r = numero(e, q); return r; };
      const p = uno(t.c, xc) * uno(t.w, xw) * (t.l ? uno(t.l, xl) : 1); tope = Math.max(tope, Math.abs(p)); return s + p;
    }, 0);
    const o = v(0, 0, 0), w = v(1, 0, 0), u = v(0, 1, 0), c = v(0, 0, 1), c2 = v(1, 1, 1), dos = v(1, 1, 0), nada = (x) => Math.abs(x) <= 1e-6 * tope;
    if (!nada(w - o) || !nada(u - o) || !nada(c - o) || !nada(c2 - dos) || (!nada(dos - w - u + o) && nada(v(0, 0, 0, true)))) return l[0];
  }
  return null;
}
