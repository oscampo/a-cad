// Lo que GetDP no conoce de una incógnita en un borde. En una línea de una superficie solo da la derivada a lo largo de la línea: la que la
// atraviesa vale 0 sin avisar. De una incógnita "edge" pasa lo mismo con su valor, y su rotacional se pierde entero.
// Aquí no se mira cómo está escrita la fórmula, sino si su valor cambia al cambiar la parte perdida. Se evalúa con números al azar, siempre los mismos,
// en varios puntos de la línea y con su dirección: sirve para una recta inclinada, un arco, una matriz o una fórmula que depende de x e y.

const azar = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); const u = ((h ^ (h >>> 16)) >>> 0) / 4294967296; return (u < 0.5 ? -1 : 1) * (0.5 + u); };
// Solo estas se calculan de verdad: cos(30°) y sin(30°) son una dirección. Las demás pueden valer 0 justo donde se mira (un exponencial angosto, abs(y)+y) y esconder lo que multiplican:
// cuentan como una función cualquiera de su dato, la misma si el dato es el mismo.
const FUN = { Sin: Math.sin, Cos: Math.cos, Tan: Math.tan, invraiz: (x) => 1 / Math.sqrt(Math.abs(x)) };

// Cada número va con su error de redondeo: [valor, error]. Así, multiplicar la fórmula por 1e-12 no cambia lo que se decide.
const EPS = 2.3e-16, mas = ([a, e], [b, f]) => [a + b, e + f + EPS * Math.abs(a + b)], por = ([a, e], [b, f]) => [a * b, Math.abs(a) * f + Math.abs(b) * e + e * f + EPS * Math.abs(a * b)];
const aplica = (f, [x, e]) => { const y = f(x); return [y, Math.abs(f(x + e) - f(x - e)) + 4 * EPS * Math.abs(y)]; };
const suave = (s, xs) => { let a = [azar(s), 0]; xs.forEach((x, i) => { a = mas(a, por([azar(s + i), 0], aplica(Math.asinh, x))); }); return aplica((x) => 1.5 + Math.sin(x), a); }; // una función cualquiera de sus datos

// q: { val: parámetros, p: punto o null, t: dirección o null (en un punto se pierde todo), hoja(l), n: número de la muestra, libre: las funciones, como si no se conocieran }
function numero(e, q) {
  if (e.k === 'n') return [e.v, 0]; if (e.k === 's') return [simbolo(e.s, q), 0]; if (e.k === 'l') return q.hoja(e);
  if (e.k === '+') return e.a.map((x) => numero(x, q)).reduce(mas); if (e.k === '*') return e.a.map((x) => numero(x, q)).reduce(por);
  if (e.k === '^') return aplica(Number.isInteger(e.n) ? (x) => x ** e.n : (x) => Math.abs(x) ** e.n, numero(e.a, q));
  if (e.k === 'q') { const x = numero(e.a, q); return por(x, x); }
  if (e.k === 'f') { const x = e.a.map((y) => numero(y, q)); return FUN[e.f] && !q.libre ? aplica(FUN[e.f], x[0]) : suave(e.f + (e.tab ?? '') + q.n, x); }
  if (e.k === '?') { const [a, b, x, y] = e.a.map((z) => numero(z, q)), f = por(suave('?' + q.n, [a, b]), [1 / 3, 0]); return mas(por(x, f), por(y, mas([1, 0], [-f[0], f[1]]))); } // las dos salidas cuentan, y también la condición
  return [azar(`${e.k}${e.id ?? e.r ?? ''}#${q.n}`), 0];
}
const simbolo = (s, q) => {
  const c = /^Comp([XYZ])\[Tangent\[\]\]$/.exec(s); if (c) return q.t?.['XYZ'.indexOf(c[1])] ?? 0;
  if (q.p && /^[XYZ]\[\]$/.test(s)) return q.p['XYZ'.indexOf(s[0])];
  return s === 'Pi' ? Math.PI : typeof q.val.get(s) === 'number' ? q.val.get(s) : azar(`${s}#${q.n}`);
};

// El nombre de un campo en una muestra. El valor de una incógnita "edge" es un solo vector: sus componentes salen de la misma parte a lo largo y la misma que atraviesa.
const campo = (l) => l.u.de ?? l.u, arista = (l) => campo(l).tipo === 'edge', nombre = (l) => `${campo(l).n}${l.u.w ? "'" : ''}.${l.dt}.${arista(l) ? '' : l.i ?? ''}.${l.op}`;
const deriva = (l) => l.op === 'g' || l.op === 'c' || (arista(l) && l.op === 'v');
// Un campo: a·t + b·(lo que atraviesa). b vale 0 si es lo que GetDP calcula; con giro, b va también a lo largo, para saber cuánto pesa la fórmula.
const lector = (m, n, falta, x, giro) => (l) => {
  const k = `${nombre(l)}#${n}`; if (!deriva(l)) return [azar(`${l.g ?? ''}${l.i ?? ''}${k}`), 0];
  const j = l.op === 'g' ? l.j : l.i, z = [azar('b' + k), azar('c' + k)], a = azar('a' + k);
  if (l.op === 'c' || !m.t) return [falta(l) ? x * azar(`r${j}${k}`) : azar(`r${j}${k}`), 0];
  const [c, s] = m.t, normal = [-s * z[0], c * z[0], z[1]], largo = [c, s, 0], v = largo[j] * (a + (falta(l) && giro ? x * z[0] : 0)) + (falta(l) && !giro ? x * normal[j] : 0);
  return [v, 4 * EPS * (Math.abs(largo[j] * a) + Math.abs(normal[j]) + Math.abs(largo[j] * z[0]))];
};
const VECES = [1, 2, 3], TOL = 1e-6; // TOL: una línea dibujada con esa desviación cuenta como derecha

// ¿Depende e de lo que falta? muestras: [{ p, t }]. Si no se ve nada en ningún punto, se decide sin mirar qué función es.
export function depende(e, muestras, falta, val) {
  for (const libre of [false, true]) {
    let visto = false;
    for (const m of muestras) for (const n of VECES) {
      const v = (x, giro) => numero(e, { val, p: m.p, t: m.t, n, libre, hoja: lector(m, n, falta, x, giro) }), a = v(0, false), b = v(1, false), c = v(1, true), err = 8 * (a[1] + b[1]);
      if (![a, b, c].flat().every(Number.isFinite)) continue;
      const cruza = Math.abs(b[0] - a[0]), largo = Math.abs(c[0] - a[0]); if (cruza > TOL * largo + err) return true; if (largo > 8 * (a[1] + c[1])) visto = true;
    }
    if (visto) return false;
  }
  return false;
}

// Los términos de una ecuación en una línea: [{ w, l, c }]. Devuelve el primero de un grupo que pierde algo, o null.
// Se juntan los de la misma pareja de campos: en grad(v)·grad(w) las partes cruzadas se cancelan entre sí. Una película así solo
// conduce a lo largo de su línea, y la parte que atraviesa a las dos no cuenta. Si es lo único que hay, sí.
export function pierdeEcuacion(ter, muestras, falta, val) {
  const g = new Map(); for (const t of ter) { const k = `${nombre(t.w)}|${t.l ? nombre(t.l) : ''}`; if (!g.has(k)) g.set(k, []); g.get(k).push(t); }
  for (const l of g.values()) if (pierdeGrupo(l, muestras, falta, val)) return l[0];
  return null;
}
function pierdeGrupo(l, muestras, falta, val) {
  const dos = l[0].l && deriva(l[0].l) && deriva(l[0].w);
  for (const libre of [false, true]) {
    let visto = false, junta = false, propia = false;
    for (const m of muestras) for (const n of VECES) {
      let tope = 0, err = 0;
      const v = (xw, xl, xc) => l.reduce((s, t) => {
        const uno = (e, x) => numero(e, { val, p: m.p, t: m.t, n, libre, hoja: lector(m, n, falta, x, false) }), p = [uno(t.w, xw), ...(t.l ? [uno(t.l, xl)] : [])].reduce(por, uno(t.c, xc));
        tope = Math.max(tope, Math.abs(p[0])); err = Math.max(err, p[1]); return s + p[0];
      }, 0);
      const o = v(0, 0, 0), w = v(1, 0, 0), u = v(0, 1, 0), c = v(0, 0, 1), c2 = v(1, 1, 1), wu = v(1, 1, 0); if (![o, w, u, c, c2, wu, err].every(Number.isFinite)) continue;
      const algo = (x) => Math.abs(x) > TOL * tope + 8 * l.length * err; if (tope > 0) visto = true;
      if (algo(w - o) || algo(u - o) || algo(c - o) || algo(c2 - wu)) return true;
      junta ||= algo(wu - w - u + o); propia ||= !!dos && algo(o);
    }
    if (junta && !propia) return true;
    if (visto) return false;
  }
  return false;
}
