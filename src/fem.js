// De la notación de A-CAD al .pro de GetDP, para cualquier ecuación en forma débil. Sin DOM y sin mirar el dibujo: la forma llega como regiones con nombre.
//   v:UnknownFun([Aire; Sustrato]; 1'V)   w:TestFun(v)   Ec::int_(Aire) (ε_{m}*grad(v)·grad(w)) == Q*w(Linea)   c1::v(Tierra) == 0   m:FEModel(Steady(Ec); [c1]; [v; reaction(v; Tierra)])
// La ecuación se guarda como una expresión y se deriva respecto de la prueba y de cada incógnita: así salen los términos «[c*Dof{u}, {w}]» de GetDP, y si el coeficiente
// depende de la incógnita, los de Newton. No hay una receta por física.
import * as U from './units.js';
import { normName } from './expr.js';
import { toAst } from './symbolic.js';
import { splitArgs, wholeBracket } from './tvars.js';
import { PASOS } from './femdoc.js';
import { num, falla, ascii, dimTxt, unidad, conPunto, RESERVA, EPS, KAPPA, GAMMA, G } from './modelo.js';

const dM = U.parseUnit('m').d, dS = U.parseUnit('s').d, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), C3 = ['X', 'Y', 'Z'], c3 = ['x', 'y', 'z'];
const cortar = (s) => (!s ? [] : wholeBracket(s) ? splitArgs(s.slice(1, -1), true) : [s]).map((x) => x.trim()).filter(Boolean);
// «Nombre(a; b)» si la llamada ocupa todo el texto
function llamada(s) {
  const m = /^\s*([A-Za-z]+)\s*\(/.exec(s); if (!m) return null;
  let d = 1, i = m[0].length; for (; i < s.length && d; i++) { if (s[i] === '(') d++; else if (s[i] === ')') d--; }
  return d || s.slice(i).trim() ? null : { f: m[1], a: splitArgs(s.slice(m[0].length, i - 1)).map((x) => x.trim()) };
}

// ---- 1. Expresiones. n: número; s: algo ya escrito en GetDP; l: un campo (o su derivada); + * ^; q: |a|^2; f: función; ?: elección; I: integral en una región; M: valor medido en un resultado
// Cada una lleva d (su magnitud). El cero (z) vale con cualquier magnitud.
const N = (v, d) => ({ k: 'n', v, d, z: v === 0 }), CERO = N(0), UNO = N(1), S = (s, d, mas) => ({ k: 's', s, d, ...mas });
export const clave = (e) => e._c ?? (e._c = e.k === 'n' ? num(e.v) : e.k === 's' ? e.s : e.k === 'l' ? `<${e.u.n}.${e.op}${e.i ?? ''}${e.j ?? ''}.${e.dt}.${e.g ?? ''}>` : e.k === '^' ? `(${clave(e.a)})^${e.n}` : e.k === 'I' ? `I_${e.r}(${clave(e.a)})` : e.k === 'M' ? `M${e.id}` : e.k === 'f' ? `${e.f}(${e.a.map(clave).join()}|${e.tab ?? ''})` : e.k === 'q' ? `q(${clave(e.a)})` : `(${e.a.map(clave).join(e.k)})`);
const suma = (...xs) => {
  const l = xs.flatMap((x) => (x.k === '+' ? x.a : [x])).filter((x) => !x.z); if (!l.length) return CERO;
  for (const x of l) if (!U.sameDim(x.d, l[0].d)) falla(`Una suma mezcla ${dimTxt(l[0].d)} con ${dimTxt(x.d)}. Revisa las unidades.`);
  const m = new Map(); for (const x of l) { const [c, r, dn] = x.k === 'n' ? [x.v, null] : x.k === '*' && x.a[0].k === 'n' ? [x.a[0].v, x.a.length === 2 ? x.a[1] : { ...x, a: x.a.slice(1), _c: undefined }, x.a[0].d] : [1, x], q = r ? clave(r) : ''; const p = m.get(q); if (p) p.c += c; else m.set(q, { c, r, dn }); }
  const a = [...m.values()].filter((p) => Math.abs(p.c) > 1e-300).map((p) => (p.r ? por(N(p.c, p.dn), p.r) : N(p.c, l[0].d)));
  return !a.length ? CERO : a.length === 1 ? a[0] : { k: '+', a, d: l[0].d };
};
const por = (...xs) => {
  const l = xs.flatMap((x) => (x.k === '*' ? x.a : [x])); if (l.some((x) => x.z)) return CERO;
  let c = 1, d, dn; const r = []; for (const x of l) { d = U.mulDim(d, x.d); if (x.k === 'n') { c *= x.v; dn = U.mulDim(dn, x.d); } else r.push(x); }
  if (!r.length) return N(c, d); const a = c === 1 && U.sameDim(dn, undefined) ? r : [N(c, dn), ...r]; // el número guarda su magnitud: al derivar, cada factor cuenta
  return a.length === 1 ? { ...a[0], d } : { k: '*', a, d };
};
const men = (x) => por(N(-1), x);
const pot = (a, n) => (n === 0 ? UNO : n === 1 ? a : a.z ? (n > 0 ? CERO : falla('Una división por cero.')) : a.k === 'n' ? N(a.v ** n, U.powDim(a.d, n)) : a.k === '^' && Number.isInteger(n) ? pot(a.a, a.n * n) : a.k === '^' && a.n === 0.5 && n === 2 ? a.a : a.k === '*' && (Number.isInteger(n)) ? por(...a.a.map((x) => pot(x, n))) : { k: '^', a, n, d: U.powDim(a.d, n) });
const fun = (f, a, d, mas) => ({ k: 'f', f, a, d, ...mas });
export const hojas = (e, f) => { if (e.k === 'l') f(e); else if (Array.isArray(e.a)) e.a.forEach((x) => hojas(x, f)); else if (e.a) hojas(e.a, f); };
export const algun = (e, p) => { let r = false; hojas(e, (l) => { r ||= p(l); }); return r; };
const todas = (e) => (e.s ? [e.s] : e.v ?? e.m.flat());
// dónde se usa el valor de cada expresión: resultados (integral, máximo, punto, mapa) y coeficientes de las ecuaciones
export const usos = (M) => {
  const o = [], pon = (r, e) => { if (r && e && !e.z) o.push({ r, e }); };
  for (const m of M.medidas) { if (m.tipo === 'int') pon(m.r, m.a); for (const y of m.l ?? []) for (const e of todas(y.e.k ? { s: y.e } : y.e)) pon(y.r, e); }
  for (const r of M.res) for (const y of r.l) for (const e of todas(y.e)) pon(y.r, e);
  for (const x of M.sis) for (const t of x.ter) if (t.p.r && !t.p.glob) pon(t.p.r, t.c);
  return o;
};
const complejo = (e) => (e.k === 's' ? !!e.cx : Array.isArray(e.a) ? e.a.some(complejo) : e.a ? complejo(e.a) : false);
const mod2 = (e) => (e.k === '*' ? por(...e.a.map(mod2)) : e.k === 'n' ? pot(e, 2) : e.z ? CERO : { k: 'q', a: e, d: U.powDim(e.d, 2) });
const RAIZ = (a) => (a.k === 'q' ? raizQ(a) : a.k === '*' && a.a.every((x) => x.k === 'q' || (x.k === 'n' && x.v >= 0)) ? por(...a.a.map((x) => (x.k === 'n' ? N(Math.sqrt(x.v)) : raizQ(x)))) : pot(a, 0.5)), raizQ = (a) => ({ k: '^', a, n: 0.5, d: U.powDim(a.d, 0.5) });
// derivada de e respecto de una hoja (por su clave)
function der(e, c) {
  if (e.k === 'l' || e.k === 's') return clave(e) === c ? UNO : CERO;
  if (e.k === '+') return suma(...e.a.map((x) => der(x, c)));
  if (e.k === '*') return suma(...e.a.map((x, i) => por(der(x, c), ...e.a.filter((_, j) => j !== i))));
  if (e.k === 'q') return por(N(2), e.a, der(e.a, c));
  if (e.k === '^') { const x = der(e.a, c); return x.z ? CERO : e.n === 0.5 ? por(N(0.5), fun('invraiz', [e.a], U.powDim(e.a.d, -0.5)), x) : por(N(e.n), pot(e.a, e.n - 1), x); }
  if (e.k === '?') { const p = der(e.a[2], c), q = der(e.a[3], c); if (p.z && q.z) return CERO; return { k: '?', a: [e.a[0], e.a[1], p, q], op: e.op, d: p.z ? q.d : p.d }; }
  if (e.k === 'f') {
    const x = der(e.a[0], c); if (x.z) return CERO;
    const g = { Exp: () => e, Log: () => pot(e.a[0], -1), Sin: () => fun('Cos', e.a), Cos: () => men(fun('Sin', e.a)), Tanh: () => suma(UNO, men(pot(e, 2))), Sinh: () => fun('Cosh', e.a), Cosh: () => fun('Sinh', e.a), Fabs: () => fun('Sign', e.a), Sign: () => CERO, InterpolationLinear: () => fun('dInterpolationLinear', e.a, U.mulDim(e.d, e.a[0].d, -1), { tab: e.tab }) }[e.f];
    return g ? por(g(), x) : falla(`Todavía no sé derivar «${e.f}».`);
  }
  return CERO;
}
// la misma expresión con algunas hojas en cero
const sin = (e, p) => (e.k === 'l' ? (p(e) ? CERO : e) : e.k === '+' ? suma(...e.a.map((x) => sin(x, p))) : e.k === '*' ? por(...e.a.map((x) => sin(x, p))) : e.k === 'q' ? mod2(sin(e.a, p)) : e.k === '^' ? pot(sin(e.a, p), e.n) : e.k === 'f' ? { ...e, _c: undefined, a: e.a.map((x) => sin(x, p)) } : e.k === '?' ? { ...e, _c: undefined, a: [e.a[0], e.a[1], ...e.a.slice(2).map((x) => sin(x, p))] } : e);

// ---- 2. La lectura
// cur: las variables ({ v, d, vec, mat } en el SI, { formula, fn }, o un objeto { gen: { nat, cls, arg } }). esp: 2 o 3 dimensiones.
// region(nombre) -> { id, dim, pts? } o null; id: los números de Physical. pts: los puntos de la región, para saber si dos se tocan. traslado(a, b): el vector que lleva de b hasta a.
export function leeFem({ cur, args, esp = 2, region, traslado, solo }) {
  const usados = new Map(), hechos = new Map();
  const id = (n) => { if (hechos.has(n)) return hechos.get(n); let s = n.replace(/[α-ωΑ-Ω]/g, (c) => G[c] ?? 'x').normalize('NFD').replace(/[^A-Za-z0-9_]/g, ''); if (/^\d|^$/.test(s) || RESERVA.test(s) || /^(?:H|C|G|S|E|P|I|JV|JS|JL|Ig|Uno|Todo)_?$/.test(s)) s = 'm_' + s; while (usados.has(s)) s += '_'; usados.set(s, n); hechos.set(n, s); return s; };
  const con = (at, f) => { try { return f(); } catch (e) { if (at && !e.at) e.at = at; throw e; } };
  const objeto = (n) => (own(cur, n) && cur[n].gen?.nat ? cur[n].gen : null);
  const regs = new Map(), par = new Map(), campos = new Map(), medidas = [];
  const reg = (n0) => { // una región por su nombre; un InfiniteShell es la suya con otra medida
    const n = normName(n0); if (regs.has(n)) return regs.get(n);
    const o = objeto(n); let r;
    if (o?.cls === 'InfiniteShell') {
      const a = o.arg; if (a.length < 3) falla('InfiniteShell lleva el aro, su radio interior y el exterior, por ejemplo Inf:InfiniteShell(Aro; 5\'cm; 10\'cm)');
      const [r1, r2] = a.slice(1, 3).map((s) => { const e = esc(ev(ast(s), {}), 'El radio'); if (!U.sameDim(e.d, dM)) falla('El radio de InfiniteShell es una longitud.'); return e; });
      r = { ...reg(a[0]), aro: [r1, r2] };
    } else r = region(n) ?? region(n0) ?? falla(`No hay ninguna parte del dibujo que se llame «${n0}».`);
    r = { ...r, n, g: id(n) }; regs.set(n, r); return r;
  };
  const lista = (s) => cortar(s).map((x) => reg(x).n);
  // una incógnita: u: { n, regs, comps: [{ i, name }], un, dim, tipo }
  const campo = (n) => {
    if (campos.has(n)) return campos.get(n);
    const a = objeto(n).arg; if (a.length < 2 || a.length > 3) falla(`UnknownFun lleva la región y la unidad, por ejemplo ${n}:UnknownFun(Pieza; 1'K)`);
    const f = /^(\[.*\])\s*'\s*(.+)$/.exec(a[1]), c = f && wholeBracket(f[1]) ? f[1] : wholeBracket(a[1]) ? a[1] : null, xs = c ? cortar(c) : [a[1]];
    const us = xs.map((x) => { if (/^0$/.test(x)) return null; const m = /^1\s*(?:'\s*(.+))?$/.exec(x) ?? falla(`La unidad de la incógnita se escribe con un 1 adelante, por ejemplo 1'V, y dice «${x}».`), u = f ? f[2] : m[1]; return u ? unidad(u) : { n: '', f: 1, d: undefined }; });
    const vivas = us.filter(Boolean); if (!vivas.length || vivas.some((x) => !U.sameDim(x.d, vivas[0].d) || x.f !== vivas[0].f)) falla(`Las componentes de «${n}» van en la misma unidad.`);
    if (c && (us.length < 2 || us.length > 3)) falla(`«${n}» tiene ${us.length} componentes, y un vector tiene 2 o 3.`);
    const tipo = a[2] ? /^["“](edge|region)["”]$/.exec(a[2])?.[1] ?? falla(`El tercer dato de UnknownFun es "edge" o "region", y dice ${a[2]}.`) : 'node';
    if (tipo === 'edge' && us.length !== 3) falla(`Una incógnita "edge" es un vector de tres componentes: [1; 1; 1]'V/m.`);
    const u = { n, regs: lista(a[0]), vec: c ? us.length : 0, tipo, un: vivas[0], d: vivas[0].d, bordes: new Set() };
    u.comps = (tipo === 'edge' ? [{ i: null, s: id(n) }] : us.map((x, i) => (x ? { i, s: id(c ? `${n}_${c3[i]}` : n) } : null))).map((x) => x && { ...x, glob: new Set(), rigido: new Set() }); // glob: dónde tiene un solo valor
    campos.set(n, u); return u;
  };
  const quien = (n) => { const o = objeto(n); if (o?.cls === 'UnknownFun') return { u: campo(n), w: false }; if (o?.cls !== 'TestFun') return null; const m = normName(o.arg[0]); if (objeto(m)?.cls !== 'UnknownFun') falla(`«${o.arg[0]}» no es una incógnita.`); return { u: campo(m), w: true, nw: n }; };
  const hoja = (q, op, i, mas) => { const u = q.w ? (q.u.prueba ??= { ...q.u, n: q.u.n + '\'', de: q.u, w: true, nw: q.nw }) : q.u; return { k: 'l', u, op, i, dt: 0, d: op === 'v' ? u.d : U.mulDim(u.d, dM, -1), ...mas }; };
  const valor = (q, mas) => { const u = q.u; if (!u.vec) return { s: hoja(q, 'v', 0, mas) }; return { v: [0, 1, 2].slice(0, u.vec).map((i) => (u.tipo === 'edge' || u.comps[i] ? hoja(q, 'v', i, mas) : CERO)), geo: true }; };
  const dato = (n0) => {
    const n = normName(n0), v = own(cur, n) ? cur[n] : null; if (!v) falla(`No reconozco «${n0}».`);
    const uno = (x, k, i) => { const q = i === undefined ? n : `${n}·${i}`; if (!par.has(q)) par.set(q, { id: id(i === undefined ? n : `${n}_${i}·`), v: x, d: v.d, n: i === undefined ? n0 : `${n0}_${i}`, src: v }); return S(par.get(q).id, v.d); };
    const m = v.mat ?? v.vec?.map((x) => [x]);
    if (v.dir) { const m = uno(v.v); return { v: v.dir.map((x) => por(N(x), m)), geo: true }; } // una carga dibujada como flecha: magnitud por dirección
    if (v.fn) falla(`«${n0}» es una función con argumentos, y aquí va un número o una fórmula.`);
    if (m) { const f = m.map((r, i) => r.map((x, j) => (x ? uno(x, 0, m.length > 1 && r.length > 1 ? `${i + 1}${j + 1}` : i + j + 1) : CERO))); return f.length > 1 && f[0].length > 1 ? { m: f } : { v: f.flat(), f: 2, geo: f.flat().length !== 1, crudo: v }; }
    if (typeof v.v !== 'number' || !Number.isFinite(v.v)) falla(`«${n0}» no es un número.`);
    return { s: uno(v.v) };
  };
  const forma = (e) => (e.s ? 'un número' : e.v ? `un vector de ${e.v.length}` : `una matriz de ${e.m.length}×${e.m[0].length}`);
  const esc = (e, q) => e.s ?? falla(`${q} es un número, y aquí hay ${forma(e)}.`);
  const cada = (e, f) => (e.s ? { s: f(e.s) } : e.v ? { ...e, v: e.v.map(f) } : { m: e.m.map((r) => r.map(f)) });
  const igualar = (a, b) => { const n = Math.max(a.v.length, b.v.length), p = (e) => (e.v.length === n ? e.v : e.geo && e.f !== 2 || e.f === 2 ? [...e.v, ...Array(n - e.v.length).fill(CERO)] : null), x = p(a), y = p(b); return a.v.length === b.v.length || (a.geo && b.geo && n <= 3) ? [x, y] : null; }; // un vector del plano y uno del espacio
  const mas = (a, b, s = 1) => {
    if (a.v && b.v) { const l = igualar(a, b) ?? falla(`Una suma mezcla ${forma(a)} con ${forma(b)}.`); return { v: l[0].map((x, i) => suma(x, s < 0 ? men(l[1][i]) : l[1][i])), geo: a.geo && b.geo, f: a.f === 2 ? b.f : a.f }; }
    if (a.s?.z && !b.s) return s < 0 ? cada(b, men) : b; if (b.s?.z) return a;
    if (forma(a) !== forma(b)) falla(`Una suma mezcla ${forma(a)} con ${forma(b)}.`);
    if (a.s) return { s: suma(a.s, s < 0 ? men(b.s) : b.s) };
    return { m: a.m.map((r, i) => r.map((x, j) => suma(x, s < 0 ? men(b.m[i][j]) : b.m[i][j]))) };
  };
  const punto = (x, y) => (x.length === y.length ? suma(...x.map((p, i) => por(p, y[i]))) : falla(`No se puede multiplicar un vector de ${x.length} componentes por uno de ${y.length}.`));
  const cruz = (a, b) => { if (!a.v || !b.v) falla('El producto «×» es entre dos vectores.'); const [p, q] = [a, b].map((e) => [...e.v, CERO, CERO].slice(0, 3)), r = (i, j) => suma(por(p[i], q[j]), men(por(p[j], q[i]))); return { v: [r(1, 2), r(2, 0), r(0, 1)], geo: true }; };
  const prod = (a, b) => {
    if (a.x) return cruz(a.x, b);
    if (b.x) return { x: prod(a, b.x) };
    if (a.s) return cada(b, (x) => por(a.s, x));
    if (b.s) return cada(a, (x) => por(x, b.s));
    if (a.v && b.v) { const l = igualar(a, b); return { s: l ? punto(...l) : punto(a.v, b.v) }; }
    const n = a.v ? a.v.length : a.m[0].length, k = b.v ? b.v.length : b.m.length; if (n !== k) falla(`No se puede multiplicar ${forma(a)} por ${forma(b)}.`);
    if (b.v) return { v: a.m.map((r) => punto(r, b.v)), geo: !!b.geo && a.m.length === k };
    const col = b.m[0].map((_, j) => b.m.map((r) => r[j]));
    return a.v ? { v: col.map((c) => punto(a.v, c)), geo: !!a.geo && col.length === n } : { m: a.m.map((r) => col.map((c) => punto(r, c))) };
  };
  // la derivada de una expresión por regla de la cadena: h(hoja) dice cuánto vale la de cada campo
  const cadena = (e, h, extra = []) => { const l = new Map(); hojas(e, (x) => l.set(clave(x), x)); return suma(...[...l].map(([c, x]) => por(der(e, c), h(x))), ...extra.map(([c, v]) => por(der(e, c), v))); };
  const nd = (ctx) => (ctx.r ? Math.min(esp, 3) : esp);
  const dx = (e, j) => cadena(e, (x) => (x.op !== 'v' ? falla('Una segunda derivada no va en la forma débil: intégrala por partes.') : x.g !== undefined || x.u.tipo === 'region' ? CERO : x.u.tipo === 'edge' ? falla('De una incógnita "edge" solo se puede pedir curl( ).') : { ...x, _c: undefined, op: 'g', j, d: U.mulDim(x.d, dM, -1)}), [[`${C3[j]}[]`, UNO]]);
  const grad = (e, ctx) => ({ v: [0, 1, 2].slice(0, nd(ctx)).map((j) => { const r = dx(e, j); return r.z ? r : { ...r, d: U.mulDim(e.d, dM, -1) }; }), geo: true });
  const arista = (v) => { const x = []; v.forEach((e) => hojas(e, (l) => { if ((l.u.de ?? l.u).tipo === 'edge') x.push(l); })); return x; };
  const curl = (e) => {
    if (!e.v) falla('curl( ) se aplica a un vector.');
    const a = [...e.v, CERO, CERO].slice(0, 3), ar = arista(a);
    if (ar.length) { if (!a.every((x, i) => x.k === 'l' && x.op === 'v' && x.i === i)) falla('En 3D, curl( ) se aplica a la incógnita sola, como curl(a).'); return { v: a.map((x) => ({ ...x, _c: undefined, op: 'c', d: U.mulDim(x.d, dM, -1) })), geo: true }; }
    const g = (i, j) => (j < esp ? dx(a[i], j) : CERO); return { v: [suma(g(2, 1), men(g(1, 2))), suma(g(0, 2), men(g(2, 0))), suma(g(1, 0), men(g(0, 1)))], geo: true };
  };
  const eps = (e, ctx) => { // deformación: barra (número), plano [εx; εy; γxy], espacio [εx; εy; εz; γyz; γxz; γxy]
    if (!e.v) falla('ε( ) se aplica a un vector, como el desplazamiento.');
    const g = (i, j) => dx(e.v[i] ?? CERO, j);
    if (ctx.r && reg(ctx.r).dim === 1) { const t = [0, 1, 2].slice(0, esp).map((i) => S(`Comp${C3[i]}[Tangent[]]`)); return { s: suma(...t.flatMap((a, i) => t.map((b, j) => por(a, b, g(i, j))))) }; }
    return { v: esp === 2 ? [g(0, 0), g(1, 1), suma(g(0, 1), g(1, 0))] : [g(0, 0), g(1, 1), g(2, 2), suma(g(1, 2), g(2, 1)), suma(g(0, 2), g(2, 0)), suma(g(0, 1), g(1, 0))] };
  };
  // Una viga: κ(θ) = dθ/ds, y γ(u; θ) = (pendiente de u) - θ. El avance s va en el sentido de la línea en la malla: region.js lo elige por la forma, no por cómo se dibujó, y Diagram usa el mismo.
  const sentido = new Set(), enLinea = (f, e, ctx) => {
    if (!ctx.r || reg(ctx.r).dim !== 1) falla(`${f}( ) es de una viga: solo se usa dentro de una integral o de un mapa de sus líneas.`);
    sentido.add(ctx.r); return [0, 1, 2].slice(0, esp).map((i) => S(`Comp${C3[i]}[Tangent[]]`));
  };
  const kappa = (e, ctx) => { const t = enLinea('κ', e, ctx); return { s: suma(...t.map((a, j) => por(a, dx(e, j)))) }; };
  const gama = (u, z, ctx) => {
    const t = enLinea('γ', z, ctx), s = (e) => suma(...t.map((a, j) => por(a, dx(e, j))));
    if (u.v && u.v.length !== 2 && !u.v.slice(2).every((x) => x.z)) falla('γ( ) es de una viga en el plano: el desplazamiento lleva dos componentes.');
    return { s: suma(u.v ? suma(por(t[0], s(u.v[1] ?? CERO)), men(por(t[1], s(u.v[0])))) : s(esc(u, 'El desplazamiento')), men(z)) };
  };
  const dt = (e) => cadena(e, (x) => ({ ...x, _c: undefined, dt: x.dt + 1, d: U.mulDim(x.d, dS, -1) }), [['$Time', UNO]]);
  let posicion = false; // ¿alguna fórmula mide desde el origen? (femdoc.js lo pide entonces)
  const libre = (n) => { if (own(cur, n)) falla(`«${n}» es una variable del dibujo y también ${n === 't' ? 'el tiempo' : 'la posición'} en un modelo: cámbiale el nombre a la variable.`); };
  const nReg = (a) => (a.k === 'name' ? a.v : falla('Aquí va el nombre de una parte del dibujo.'));
  const global = (q, n, i = null) => { // i: la componente, o todas
    const r = reg(n); if (q.u.tipo === 'edge') falla(`«${q.u.n}» es "edge": no tiene un solo valor en «${n}».`); if (q.u.tipo === 'region') { if (!q.u.regs.includes(r.n)) falla(`«${q.u.n}» no vive en «${n}».`); } else q.u.comps.forEach((c) => { if (c && (i === null || c.i === i)) { c.glob.add(r.n); if (r.dim) (c.pide ??= new Set()).add(r.n); } }); return valor(q, { g: r.n }); };
  const dentro = [], uns = []; // uns: las unidades que piden las fórmulas usadas en un resultado
  const formula = (n, ctx) => { if (dentro.includes(n)) falla(`«${n}» se define con ella misma.`); if (/[^<>=!]==?[^=]/.test(cur[n].fn.body.replace(/\([^()]*\)/g, ''))) falla(`«${n}» es una ecuación, y aquí va una expresión.`); dentro.push(n); try { const { e, un } = conUnidad(cur[n].fn.body, ctx); if (un) uns.push(un); return e; } finally { dentro.pop(); } };
  const nombre = (raw, ctx) => {
    const n = normName(raw), q = quien(n); if (q) return valor(q);
    if (n === 'cruz_') return { cruz: true };
    if (/^zzuni\d+$/.test(n)) { const u = unis[Number(n.slice(5)) - 1]; return { s: N(u.f, u.d) }; }
    if (n === 'π' || n === 'pi') return { s: S('Pi') };
    if ((n === 'i' || n === 'j') && !own(cur, n)) return { s: S('Complex[0,1]', undefined, { cx: true, im: true }) };
    const o = objeto(n);
    if (o?.cls === 'RegionFun') { // cada región pone su valor: no hace falta una función de GetDP
      const [rs, vs] = o.arg.map(cortar); if (rs.length !== vs.length) falla(`«${raw}» tiene ${rs.length} regiones y ${vs.length} valores.`);
      if (!ctx.r) falla(`«${raw}» cambia de una región a otra: solo se usa dentro de una integral o de un mapa.`);
      const i = rs.findIndex((x) => reg(x).n === ctx.r); if (i < 0) falla(`«${raw}» no tiene un valor en «${ctx.r}».`, ctx); return ev(ast(vs[i]), ctx);
    }
    if (o) falla(`«${raw}» es ${o.cls}, y aquí va una expresión.`);
    if (own(cur, n) && cur[n].formula) return formula(n, ctx);
    const c = own(cur, n) ? null : /^(.+?)_(?:([xyz])|\{(\d)\}|\((\d)\)|(\d))$/.exec(n);
    if (c && own(cur, c[1]) && (quien(c[1]) || cur[c[1]].formula || cur[c[1]].vec)) { const e = nombre(c[1], ctx); if (c[2] && e.v && !e.geo && e.v.length > 1) falla(`«${raw}» se escribe con un número: ${c[1]}_1 va en x, ${c[1]}_2 en y y ${c[1]}_3 es la cortante.`); const i = c[2] ? c3.indexOf(c[2]) : Number(c[3] ?? c[4] ?? c[5]) - 1; return e.v?.[i] ? { s: e.v[i] } : falla(`«${raw}» pide una componente de «${c[1]}», que es ${forma(e)}.`); }
    if (!own(cur, n) && c3.includes(n)) { posicion = true; return c3.indexOf(n) < esp ? { s: S(`${C3[c3.indexOf(n)]}[]`, dM) } : { s: CERO }; }
    if (!own(cur, n) && n === 't') { ctx.t?.(); return { s: S('$Time', dS) }; }
    return dato(raw);
  };
  const medir = (tipo, a, r, l) => { const q = `${tipo}|${r}|${(l ?? [{ e: a }]).map((x) => clave(x.e)).join('|')}`; let m = medidas.find((x) => x.q === q); if (!m) medidas.push(m = { q, tipo, a, r, l, id: medidas.length + 1 }); return { k: 'M', id: m.id, d: tipo === 'int' ? U.mulDim(a.d, U.powDim(dM, reg(r.split('+')[0]).dim)) : a.d, m }; };
  const F1 = { sin: 'Sin', cos: 'Cos', tan: 'Tan', exp: 'Exp', ln: 'Log', sinh: 'Sinh', cosh: 'Cosh', tanh: 'Tanh' };
  const ev = (a, ctx) => {
    if (a.k === 'num') return { s: N(Number(String(a.v).replace(',', '.'))) };
    if (a.k === 'unit') { const q = unidad(a.v); return { s: N(q.f, q.d) }; }
    if (a.k === 'name') return nombre(a.v, ctx);
    if (a.k === 'neg') return cada(ev(a.a, ctx), men);
    if (a.k === 'tr') { const x = ev(a.a, ctx); return x.m ? { m: x.m[0].map((_, j) => x.m.map((r) => r[j])) } : x; }
    if (a.k === 'mat') { const m = a.rows.map((r) => r.map((c) => esc(ev(c, ctx), 'Cada elemento de una matriz'))); return m.length > 1 && m[0].length > 1 ? { m } : { v: m.flat(), geo: true, f: 2 }; }
    if (a.k === 'idx') { const x = ev(a.a, ctx), eje = a.at[0]?.k === 'name' ? /^zzeje([xyz])$/.exec(a.at[0].v)?.[1] : null, i = eje ? c3.indexOf(eje) + 1 : a.at[0], j = a.at[1];
      if (eje && x.v && !x.geo && x.v.length > 1) falla('Aquí la componente se escribe con un número: (…)_(1) va en x, (…)_(2) en y y (…)_(3) es la cortante.');
      const s = x.v && !j ? x.v[i - 1] : x.m && j ? x.m[i - 1]?.[j - 1] : null; return s ? { s } : falla(`No existe el elemento ${eje ?? a.at.join('; ')} de ${forma(x)}.`); }
    if (a.k === 'bin') {
      const x = ev(a.a, ctx), y = ev(a.b, ctx);
      if (y.cruz) return { x };
      if (a.op === '*') return prod(x, y);
      if (a.op === '+') return mas(x, y);
      if (a.op === '-') return mas(x, y, -1);
      if (a.op === '/') return prod(x, { s: pot(esc(y, 'El divisor'), -1) });
      if (a.op === '^') { const n = y.s?.k === 'n' ? y.s.v : falla('El exponente es un número.'); if (x.v && n === 2) return { s: suma(...x.v.map((e) => mod2(e))) }; const b = esc(x, 'La base'); return { s: n === 0.5 ? RAIZ(b) : pot(b, n) }; }
    }
    if (a.k !== 'call') falla('Hay una parte de la fórmula que no sé traducir.');
    const m = /^(?:int|\\int)_[({](.+)[)}]$/.exec(a.f), A = a.args, f = normName(a.f);
    if (m) {
      if (ctx.r) falla('Hay una integral dentro de otra.');
      const rs = lista(m[1].trim());
      if (ctx.res) return { s: suma(...rs.map((r) => medir('int', esc(ev(A[0], { ...ctx, r }), 'Lo que se integra'), r))) };
      return { s: suma(...rs.map((r) => { const e = esc(ev(A[0], { ...ctx, r }), 'Lo que va dentro de la integral'); return e.z ? CERO : { k: 'I', r, a: e, d: U.mulDim(e.d, U.powDim(dM, reg(r).dim)) }; })) };
    }
    if (EPS.has(a.f)) return eps(ev(A[0], ctx), ctx);
    if ((KAPPA.has(a.f) || GAMMA.has(a.f)) && own(cur, a.f)) falla(`«${a.f}» ya tiene un valor en el dibujo: para usar ${a.f}( ) de una viga, dale otro nombre a ese valor.`);
    if (KAPPA.has(a.f)) { if (A.length !== 1) falla('κ( ) lleva el giro de la viga: κ(θ).'); return kappa(esc(ev(A[0], ctx), 'Lo que recibe κ( )'), ctx); }
    if (GAMMA.has(a.f)) { if (A.length !== 2) falla('γ( ) lleva el desplazamiento y el giro de la viga: γ(u; θ).'); return gama(ev(A[0], ctx), esc(ev(A[1], ctx), 'El giro'), ctx); }
    if (a.f === 'grad') return grad(esc(ev(A[0], ctx), 'Lo que recibe grad( )'), ctx);
    if (a.f === 'curl') return curl(ev(A[0], ctx));
    if (a.f === 'deriv') { if (A[1]?.v !== 't') falla('En un modelo, deriv( ) es respecto del tiempo: deriv(T; t).'); libre('t'); const n = A[2] ? Number(A[2].v) : 1; let e = ev(A[0], ctx); for (let i = 0; i < n; i++) e = cada(e, dt); return e; }
    if (f === 'norm') { const e = ev(A[0], ctx); return { s: RAIZ(e.s ? mod2(e.s) : suma(...e.v.map(mod2))) }; }
    if (f === 'abs') { const e = esc(ev(A[0], ctx), 'Lo que recibe abs( )'); return { s: complejo(e) ? RAIZ(mod2(e)) : fun('Fabs', [e], e.d) }; }
    if (f === 'sqrt') return { s: RAIZ(esc(ev(A[0], ctx), 'Lo que recibe sqrt( )')) };
    if (f === 'dot') return prod(ev(A[0], ctx), ev(A[1], ctx));
    if (f === 'cross') return cruz(ev(A[0], ctx), ev(A[1], ctx));
    if (f === 'if') { const c = A[0]; if (c?.k !== 'cmp') falla('La condición de if( ) es una comparación, como x > a.'); const [p, q, x, y] = [c.a, c.b, A[1], A[2]].map((z) => esc(ev(z, ctx), 'Cada parte de if( )')); suma(p, men(q)); suma(x, y); return { s: { k: '?', op: c.op, a: [p, q, x, y], d: x.z ? y.d : x.d } }; }
    if (f === 'interp1') {
      const [p, q] = A.slice(0, 2).map((z) => { const n = z.k === 'name' && normName(z.v), v = n && own(cur, n) ? cur[n] : null, l = v?.vec ?? v?.mat?.flat(); return l ? { l, d: v.d } : falla('interp1( ) en un modelo recibe dos variables con las columnas de la tabla.'); });
      if (p.l.length !== q.l.length) falla('Las dos columnas de interp1( ) no tienen la misma cantidad de datos.');
      const x = esc(ev(A[2], ctx), 'Lo que se busca en la tabla'); if (!U.sameDim(x.d, p.d)) falla(`La tabla va en ${dimTxt(p.d)}, y se busca con ${dimTxt(x.d)}.`);
      return { s: fun('InterpolationLinear', [x], q.d, { tab: p.l.flatMap((v, i) => [num(v), num(q.l[i])]).join(', ') }) };
    }
    if (f === 'reaction') { if (!ctx.res) falla('reaction( ) es un resultado: no va en la ecuación.'); const q = A[0]?.k === 'name' && quien(normName(A[0].v)); if (!q || q.w) falla('reaction( ) lleva una incógnita y dónde: reaction(v; Tierra).'); const n = reg(nReg(A[1])).n, fija = q.u.comps.map((c) => !!c && cond.some((y) => y.u === q.u && y.c === c && y.r === n && y.tipo === 'fijo')); if (!fija.some(Boolean)) falla(`reaction(${q.u.n}; ${n}) pide lo que entra por una condición, y «${q.u.n}» no está fija ahí.`);
      let g = null; fija.forEach((si, i) => { if (si) { g = global(q, n, q.u.comps[i].i); q.u.comps[i].reac = true; } }); return cada(g, (x) => (x.z || !fija[q.u.vec ? x.i : 0] ? CERO : medir('reac', { ...x, _c: undefined, op: 'r', d: U.mulDim(q.u.dEc, x.d, -1) }, x.g))); }
    if ((f === 'max' || f === 'min') && A.length > 1) return { s: A.map((z) => esc(ev(z, ctx), `Cada parte de ${f}( )`)).reduce((p, q) => { suma(p, q); return { k: '?', op: f === 'max' ? '>' : '<', a: [p, q, p, q], d: p.z ? q.d : p.d }; }) }; // el mayor de varios números, no de un mapa
    if (f === 'max' || f === 'min') { if (!ctx.res) falla(`«${f}( )» es un resultado: no va en la ecuación.`); return { s: ctx.max(f, A[0]) }; }
    if (own(F1, f)) { const e = esc(ev(A[0], ctx), `Lo que recibe ${f}( )`); if (e.d) falla(`${f}( ) recibe un número sin unidades, y aquí hay ${dimTxt(e.d)}.`); if (complejo(e)) { if (f !== 'exp') falla(`${f}( ) no acepta un número complejo.`); const r = e.k === '*' ? por(...e.a.filter((x) => !x.im)) : e.im ? UNO : falla('exp( ) de un complejo se escribe exp(1i*φ).'); if (complejo(r)) falla('exp( ) de un complejo se escribe exp(1i*φ).'); return { s: suma(fun('Cos', [r]), por(S('Complex[0,1]', undefined, { cx: true, im: true }), fun('Sin', [r]))) }; } return { s: fun(F1[f], [e]) }; }
    const q = quien(f), cc = /^(.+)_([xyz])$/.exec(f), qc = !q && cc && quien(cc[1]);
    if (q || qc) {
      if (A.length !== 1) falla(`«${a.f}( )» lleva el nombre de una parte del dibujo, como ${a.f}(A).`);
      const ci = qc ? c3.indexOf(cc[2]) : null, g = (ctx.res ? ctx.en : global)(q ?? qc, nReg(A[0]), ci); return qc ? { s: g.v?.[c3.indexOf(cc[2])] ?? falla(`«${cc[1]}» no tiene componente ${cc[2]}.`) } : g;
    }
    const base = own(cur, f) ? f : /^(.+?)_(?:[xyz\d]|\{\d\}|\(\d\))$/.exec(f)?.[1], esF = base && own(cur, base) && cur[base].formula && A.length === 1; // σ(T), o su componente σ_1(T)
    if (esF && !ctx.res) falla(`«${a.f}( )» es un valor ya calculado: va en los resultados, no en la ecuación.`);
    if (esF) return ctx.enP(a.f, (r) => nombre(a.f, { ...ctx, r }), nReg(A[0]));
    return falla(`Todavía no sé traducir «${a.f}( )».`);
  };
  // la unidad va con su número («x/2'm» es x/(2 m)); una compuesta, «'(W/(m*K))», entra como un dato
  const unis = [], uni = (t) => { const u = unidad(t); unis.push(u); return `zzuni${unis.length}`; }, U1 = "'\\s*(\\((?:[^()]|\\([^()]*\\))*\\)|[A-Za-zµμΩ°%]+(?:\\^-?\\d+)?)", NU = new RegExp(`(\\d(?:[\\d.,]*\\d)?(?:[eE]-?\\d+)?)${U1}`, 'g'), XU = new RegExp(`([)\\]}\\p{L}\\p{N}_])${U1}`, 'gu'), sinP = (t) => t.replace(/^\((.*)\)$/s, '$1');
  // «(u_{k})_y» es la componente y, de un nombre o de cualquier vector, como «(grad(T))_x»; seguida de un lugar, «(u_{k})_y(B)», su valor ahí
  const lugares = [], ejes = (s) => s.replace(/(?<![\p{L}\p{N}_}])\(\s*([\p{L}][\p{L}\p{N}_{}']*)\s*\)_(?:([xyz])|\(\s*([1-3])\s*\))(?=\s*\()/gu, (t, n, e, i) => {
    const q = quien(normName(n)); if (!q && !(own(cur, normName(n)) && cur[normName(n)].formula)) return t;
    lugares.push(normName(n) + '_' + (e ?? (q ? c3[i - 1] : i))); return `zzlugar${lugares.length}`;
  }).replace(/\)_([xyz])(?![\p{L}\p{N}_])/gu, ')_(zzeje$1)');
  const conLugar = (a) => { if (Array.isArray(a)) a.forEach(conLugar); else if (a && typeof a === 'object') { const m = a.k === 'call' && /^zzlugar(\d+)$/.exec(a.f); if (m) a.f = lugares[m[1] - 1]; Object.values(a).forEach(conLugar); } return a; };
  const ast = (s) => { if (/[^:]:[^:]/.test(String(s))) falla(`«${String(s).trim()}» lleva «:»: el producto de esfuerzo y deformación se escribe con vectores, σ·ε(w).`); try { return conLugar(toAst(ejes(String(s)).replace(NU, (_, n, t) => `(${n}*${uni(sinP(t))})`).replace(XU, (_, n, t) => `${n}*${uni(sinP(t))}`).replace(/\\cdot\b/g, '*').replace(/\\times\b/g, '×').replace(/×/g, '*cruz_*').replace(/∇(?=\s*\()/g, 'grad').replace(/∇\s*([\p{L}][\p{L}\p{N}_{}]*)/gu, 'grad($1)').replace(/\\([A-Za-z]+)/g, '$1'))); } catch (e) { const m = /([\p{L}][\p{L}\p{N}_]*\{[^{}]*\})_([xyz])(?![\p{L}\p{N}_])/u.exec(s); return falla(m ? `La componente de un nombre con llaves se escribe con paréntesis: (${m[1]})_${m[2]}.` : `No puedo leer «${String(s).trim()}»: ${e.message}`); } };
  const conUnidad = (src, ctx) => { // «q::-k*grad(T)'W/m^2»: la unidad en que se pide el resultado
    const m = /^([\s\S]*[)\]}])\s*'\s*([^\s'()=]+|\([^'()=]+\))\s*$/.exec(src), e = m && ev(ast(m[1]), ctx);
    if (!m || !todas(e).some((x) => algun(x, () => true) || x.k === 'M' || (Array.isArray(x.a) && x.a.some((y) => y.k === 'M')))) return { e: ev(ast(src), ctx), un: null };
    const un = unidad(m[2].replace(/^\((.*)\)$/, '$1')), z = todas(e).find((x) => !x.z); if (z && !U.sameDim(z.d, un.d)) falla(`«${m[1].trim()}» da ${dimTxt(z.d)}, no ${un.n}.`);
    return { e, un };
  };
  const fuente = (s) => { const n = normName(s), nom = /^[\p{L}_][\p{L}\p{N}_{}]*$/u.test(s); if (nom && own(cur, n) && cur[n].formula && cur[n].fn.body.includes('::')) { const e = new Error('Hay dos fórmulas en el mismo renglón: deja una por renglón.'); e.at = n; throw e; } return /^[\p{L}_][\p{L}\p{N}_{}]*$/u.test(s) && own(cur, n) && cur[n].formula ? { n: s, at: n, src: cur[n].fn.body } : { n: s, at: null, src: s, nom }; };
  const partir = (src, que) => { const l = src.split(/(?<![<>=!])==?(?!=)/); return l.length === 2 ? l : falla(`${que} lleva un signo «==».`); };

  if (solo) return campo(solo);

  // --- los pasos
  const sis = [];
  const ecs = (s, tipo, otros) => {
    const x = { tipo, ...otros, eq: cortar(s).map(fuente), t: false }; sis.push(x); x.i = sis.length;
    x.piezas = x.eq.flatMap((q) => con(q.at, () => {
      const ctx = { t: () => { x.t = true; } }, [l, r] = partir(q.src, 'La ecuación').map((z) => (z.trim() === '0' ? { s: CERO } : ev(ast(z), ctx))), e = esc(mas(l, r, -1), 'La ecuación'); return trozos(e, q);
    }));
    return x;
  };
  // «-(F1*w(B) + F2*w(C))»: cada lugar y cada integral va en su término, así que ahí el producto se reparte en la suma
  const lugaresDe = (e, l = new Set()) => { if (e.k === 'I') l.add('I' + e.r); else if (e.k === 'l') { if (e.u.w) l.add(e.g); } else [].concat(e.a ?? []).forEach((x) => x && typeof x === 'object' && lugaresDe(x, l)); return l; };
  const reparte = (t) => { const i = t.k === '*' ? t.a.findIndex((x) => x.k === '+' && lugaresDe(x).size > 1) : -1; return i < 0 ? [t] : t.a[i].a.flatMap((x) => { const p = por(...t.a.filter((_, j) => j !== i), x); return p.k === '+' ? p.a.flatMap(reparte) : reparte(p); }); };
  const trozos = (e, q) => (e.k === '+' ? e.a : [e]).flatMap(reparte).map((t) => {
    const f = t.k === '*' ? t.a : [t], i = f.filter((x) => x.k === 'I'); if (i.length > 1) falla('La ecuación multiplica dos integrales.');
    const o = f.filter((x) => x.k !== 'I'), c = o.length ? por(...o) : UNO, x = i.length ? por(c, i[0].a) : c; let r = i[0]?.r ?? null;
    if (algun(c, (l) => l.w || l.u.w) && i.length) falla('La prueba va dentro de la integral.');
    if (!r) hojas(x, (l) => { if (l.g === undefined) falla(`Un término no dice dónde va: usa int_(…) o una parte del dibujo, como ${l.u.nw ?? l.u.n}(A).`); if (r && r !== l.g) falla(`Un término mezcla «${r}» con «${l.g}».`); r = l.g; });
    if (i.length) hojas(x, (l) => { if (l.g !== undefined) falla(`Dentro de una integral no va un valor de «${l.g}».`); });
    if (!algun(x, (l) => l.u.w)) falla('Un término de la ecuación no lleva la prueba.');
    return { r, glob: !i.length, e: x, q };
  });
  const cant = (s, d, que) => { const e = esc(ev(ast(s), {}), que); if (!e.z && !U.sameDim(e.d, d)) falla(`${que} va en ${dimTxt(d)}, y da ${dimTxt(e.d)}.`); return e; };
  const paso = (s0) => {
    const n = normName(s0), o = objeto(n), c = o && PASOS.includes(o.cls) ? { f: o.cls, a: o.arg } : llamada(s0);
    if (!c || !PASOS.includes(c.f)) falla(`El primer dato de FEModel dice cómo se resuelve la ecuación: escribe Steady(${s0.length > 40 ? 'Ec' : s0}), o Harmonic, Transient, Modes o Iterate.`);
    const [a, b, d] = c.a, h = a ? hijos(a) : falla(`${c.f} lleva la ecuación.`);
    if (c.f === 'Steady') return h ? falla('Steady lleva ecuaciones.') : { tipo: 'Steady', sis: ecs(a, 'Steady') };
    if (c.f === 'Harmonic') return h ? falla('Harmonic lleva ecuaciones.') : { tipo: 'Harmonic', sis: ecs(a, 'Harmonic', { frec: cant(b ?? falla("Harmonic lleva la ecuación y la frecuencia: Harmonic(Ec; 50'Hz)."), U.powDim(dS, -1), 'La frecuencia') }) };
    if (c.f === 'Modes') return h ? falla('Modes lleva ecuaciones.') : { tipo: 'Modes', n: Number(b) >= 1 && Number.isInteger(Number(b)) ? Number(b) : falla('Modes lleva la ecuación y cuántos modos: Modes(Ec; 6).'), sis: ecs(a, 'Modes') };
    if (c.f === 'Iterate') { const tol = Number(b ?? '1e-6'), max = Number(d ?? '30'); if (!(tol > 0 && tol < 1) || !(Number.isInteger(max) && max > 0)) falla('Iterate lleva el paso, la tolerancia y el máximo de vueltas: Iterate(Steady(Ec); 1e-6; 30).'); return { tipo: 'Iterate', tol, max, h: h ?? falla('Iterate lleva pasos, como Iterate(Steady(Ec); 1e-6; 30).') }; }
    const iv = cortar(b ?? ''); if (iv.length !== 2 || !d) falla("Transient lleva la ecuación, el intervalo y el paso: Transient(Ec; [0; 1'h]; 1'min).");
    return { tipo: 'Transient', t0: cant(iv[0], dS, 'El tiempo'), t1: cant(iv[1], dS, 'El tiempo'), dt: cant(d, dS, 'El tiempo'), h: h ?? [{ tipo: 'Steady', sis: ecs(a, 'Steady') }] };
  };
  const hijos = (s) => { const l = cortar(s).map((x) => { const m = objeto(normName(x)); return (m && PASOS.includes(m.cls)) || PASOS.includes(llamada(x)?.f); }); return l.length && l.every(Boolean) ? cortar(s).map(paso) : l.some(Boolean) ? falla('Una lista lleva solo ecuaciones o solo pasos.') : null; };
  const turnos = wholeBracket(args[0] ?? '') ? hijos(args[0]) : null; // [Steady(E1); Steady(E2)]: uno después del otro
  if (turnos?.some((x) => x.tipo === 'Transient' || x.tipo === 'Modes')) falla('En una lista de pasos no van Transient ni Modes: escribe todas las ecuaciones dentro, como Transient([E1; E2]; …).');
  const raiz = turnos ? { tipo: 'Turnos', h: turnos } : paso(args[0] ?? falla('FEModel lleva primero el paso, por ejemplo Steady(Ec).'));
  const hay = (p, t) => p.tipo === t || (p.h ?? []).some((x) => hay(x, t));
  const enTiempo = hay(raiz, 'Transient');

  // --- cada sistema: qué resuelve, y sus términos
  for (const x of sis) {
    x.inc = new Set(); for (const p of x.piezas) hojas(p.e, (l) => { if (l.u.w) x.inc.add(l.u.de); });
    for (const u of x.inc) { if (u.sis && u.sis !== x) falla(`Dos pasos calculan «${u.n}».`); u.sis = x; u.cx = x.tipo === 'Harmonic'; }
  }
  const calculadas = () => { for (const u of campos.values()) if (!u.sis) falla(`Ninguna ecuación calcula «${u.n}»: falta una con su prueba.`); }; calculadas();
  for (const x of sis) {
    const mia = (l) => !l.u.w && x.inc.has(l.u); let orden = 0; x.nolin = false; x.ter = [];
    const g = new Map(); // las piezas de la misma región se juntan antes de derivar
    for (const p of x.piezas) { const k = `${p.r}|${p.glob}|${x.eq.indexOf(p.q)}`; if (g.has(k)) { const q = g.get(k); q.e = suma(q.e, p.e); } else g.set(k, { ...p }); }
    for (const p of g.values()) con(p.q.at, () => {
      hojas(p.e, (l) => { if (l.u.w && l.dt) falla('La derivada en el tiempo va en la incógnita, no en la prueba.'); if (!l.u.w && l.dt) { if (x.tipo === 'Steady' && !enTiempo) falla('La ecuación tiene una derivada en el tiempo: usa Transient o Harmonic.'); if (mia(l)) orden = Math.max(orden, l.dt); } });
      const W = new Map(), quedan = sin(p.e, (l) => l.u.w); if (!quedan.z) falla('Un término de la ecuación no lleva la prueba.');
      hojas(p.e, (l) => { if (l.u.w) W.set(clave(l), l); });
      for (const w of W.values()) {
        const R = der(p.e, clave(w)); if (algun(R, (l) => l.u.w)) falla('La prueba aparece dos veces en un término.');
        const D = new Map(); hojas(R, (l) => { if (mia(l)) D.set(clave(l), l); }); let resto = R.k === '+' ? R.a : [R]; const fue = [];
        for (const t of resto) { // cada sumando por separado, para que lo lineal quede escrito como lineal
          const hs = [...D.values()].filter((l) => algun(t, (y) => clave(y) === clave(l))), ds = hs.map((l) => [l, der(t, clave(l))]);
          const curva = ds.some(([l, c]) => algun(c, mia)), quieto = sin(t, (l) => mia(l) && l.dt > 0);
          if (curva && x.tipo !== 'Steady') falla(`La ecuación no es lineal en «${hs[0].u.n}»: ${x.tipo} solo resuelve ecuaciones lineales.`);
          if (curva) x.nolin = true;
          for (const [l, c] of ds) { const cc = l.dt ? c : der(quieto, clave(l)); if (l.dt && algun(c, (y) => mia(y) && y.dt)) falla('Un término tiene un producto de derivadas en el tiempo.'); if (!cc.z) x.ter.push({ p, w, l, c: cc }); }
          fue.push(curva ? suma(quieto, ...ds.filter(([l]) => !l.dt).map(([l]) => men(por(der(quieto, clave(l)), l)))) : sin(quieto, mia));
        }
        const f = suma(...fue); if (!f.z) x.ter.push({ p, w, l: null, c: f });
      }
    });
    x.orden = orden; for (const p of x.piezas) hojas(p.e, (l) => { if (l.u.w) l.u.de.dEc = p.glob ? p.e.d : U.mulDim(p.e.d, U.powDim(dM, reg(p.r).dim)); });
    if (x.tipo === 'Modes' && x.ter.some((t) => !t.l)) falla('En Modes la ecuación no lleva cargas.');
    if (!x.ter.some((t) => t.l)) falla('La ecuación no tiene la incógnita.');
    for (const u of x.inc) if (u.vec && u.tipo === 'node') for (const c of u.comps) if (c && !x.ter.some((t) => t.l && (t.w.u.de ?? t.w.u) === u && t.w.i === c.i)) con(x.eq[0].at, () => falla(`La ecuación no dice nada de «${u.n}_${c3[c.i]}»: si esa componente no se usa, escribe 0 en su lugar en UnknownFun.`));
  }
  const enIter = (p, d = false) => { if (p.sis) p.sis.iter = d; (p.h ?? []).forEach((q) => enIter(q, d || p.tipo === 'Iterate')); }; enIter(raiz);
  for (const x of sis) if (x.nolin && !x.iter) falla('La ecuación no es lineal: un coeficiente depende de la incógnita. Repite el paso con Iterate(Steady(Ec); 1e-6; 30).');

  // --- las condiciones
  const cond = [];
  const campoDe = (a) => { const k = a.k === 'call' ? normName(a.f) : ''; return !!k && (own(cur, k) ? !!quien(k) : !!quien(k.replace(/_[xyz]$/, ''))); };
  for (const s of cortar(args[1] ?? '')) { const f = fuente(s); con(f.at, () => {
    if (f.nom) falla(own(cur, normName(s)) ? `«${s}» no es una fórmula. Se define con dos veces «:», por ejemplo c1::v(Borde) == 0` : `No reconozco «${s}».`);
    let [a, b] = partir(f.src, 'Una condición').map((z) => z.trim()); if (b !== 'const' && !campoDe(ast(a)) && campoDe(ast(b))) [a, b] = [b, a]; // «0 == u(C)»
    const izq = ast(a), k = izq.k === 'call' ? normName(izq.f) : '', q = k && quien(k), cc = !q && /^(.+)_([xyz])$/.exec(k), qc = q || (cc && quien(cc[1]));
    if (!qc || qc.w || izq.args.length > 2) falla(`Una condición se escribe v(Borde) == 0, y dice «${f.src.trim()}».`);
    const u = qc.u, r = reg(nReg(izq.args[0])), cs = u.comps.filter((c) => c && (!cc || c.i === c3.indexOf(cc[2]))); if (!cs.length) falla(`«${cc[1]}» no tiene componente ${cc[2]}.`);
    if (!u.regs.includes(r.n)) u.bordes.add(r.n);
    if (b === 'const') { if (u.tipo !== 'node') falla(`«${u.n}» no admite «== const».`); cs.forEach((c) => { c.glob.add(r.n); c.rigido.add(r.n); }); return; }
    const der1 = ast(b);
    if (der1.k === 'call' && quien(normName(der1.f))?.u === u) { const r2 = reg(nReg(der1.args[0])); u.bordes.add(r2.n); if (!traslado) falla('La periodicidad necesita la forma del dibujo.'); for (const c of cs) cond.push({ u, c, r: r.n, tipo: 'link', r2: r2.n, t: traslado(r.n, r2.n) }); return; }
    const ini = izq.args[1]; if (ini && ini.v !== '0') falla(`Un valor inicial se escribe ${izq.f}(${izq.args[0].v}; 0) == …`);
    const v = b === '0' ? { s: CERO } : ev(ast(b), {}), vec = v.v ?? null; if (!v.s && !vec) falla('El valor de una condición es un número o un vector.');
    for (const x of todas(v)) { if (algun(x, () => true)) falla('El valor de una condición no puede depender de una incógnita.'); if (!x.z && !U.sameDim(x.d, u.d)) falla(`«${u.n}» se mide en ${dimTxt(u.d)}, y la condición da ${dimTxt(x.d)}.`); }
    for (const c of cs) { const x = vec ? (u.tipo === 'edge' ? vec : vec[c.i] ?? CERO) : v.s; cond.push({ u, c, r: r.n, tipo: ini ? 'ini' : 'fijo', v: x, cambia: [x].flat().some((y) => /[XYZ]\[\]/.test(clave(y))), tiempo: [x].flat().some((y) => /\$Time/.test(clave(y))) }); }
  }); }

  calculadas();
  // «w(Borde)» solo tiene sentido si ahí hay un solo valor: si no se dice, el borde quedaría rígido sin avisar
  for (const u of campos.values()) for (const c of u.comps) for (const r of c?.pide ?? []) if (!c.rigido.has(r) && !cond.some((y) => y.c === c && y.r === r && y.tipo === 'fijo')) falla(`Una carga en todo «${r}» pide que «${u.n}» tenga ahí un solo valor: agrega la condición ${u.n}(${r}) == const, o repártela con int_(${r}).`);

  // --- los resultados
  const res = []; let extra = 0;
  const donde = (e) => { let r = null; hojas(e, (l) => { if (l.g === undefined) r = r ? r.filter((x) => (l.u.de ?? l.u).regs.includes(x)) : [...(l.u.de ?? l.u).regs]; }); return r ?? []; };
  const mapa = (lee) => { // un mapa vale en las regiones donde existen sus campos y sus materiales
    const us = new Set(), r0 = [...new Set([...campos.values()].flatMap((u) => u.regs))], l = []; let malo = null;
    for (const r of r0) { try { const x = lee(r), hs = todas(x.e); if (hs.every((e) => { let ok = true; hojas(e, (h) => { if (h.g === undefined && !h.u.regs.includes(r)) ok = false; }); return ok; })) l.push({ r, ...x }); } catch (e) { malo ??= e; } }
    if (l.length && l.every((x) => todas(x.e).every((e) => !algun(e, () => true) && !/[XYZ]\[\]/.test(clave(e))))) falla('Lo que recibe max( ) o min( ) no cambia de un punto a otro: calcúlalo en A-CAD.');
    if (!l.length) throw malo ?? new Error('Ese resultado no vale en ninguna región.'); return l;
  };
  for (const s of cortar(args[2] ?? '')) { const f = fuente(s); con(f.at, () => {
    uns.length = 0; if (/[^<>=!]==?[^=]/.test(f.src)) falla(`«${f.n}» es una ecuación, y un resultado es una expresión.`);
    const ctx = (r) => ({ res: true, r,
      en: (q, n, i = null) => { const p = reg(n), cs = q.u.comps.filter((c) => c && (i === null || c.i === i)), solo = q.u.tipo === 'region' || cs.every((c) => c.glob.has(p.n)); if (solo) return cada(valor(q, { g: p.n }), (x) => (x.z || (i !== null && x.i !== i) ? CERO : medir('glob', x, p.n))); if (p.dim) falla(`«${q.u.n}» cambia a lo largo de «${n}»: pide su valor en un punto, o ponle la condición «== const».`); return cada(valor(q), (x) => (x.z || (i !== null && x.i !== i) ? CERO : medir('pt', x, p.n))); },
      enP: (n0, lee, n) => { // la región donde cae el punto pone sus materiales
        const p = reg(n); if (p.dim) falla(`«${n0}(${n})» se pide en un punto.`); const l = mapa((q) => ({ e: lee(q) })), e = l[0].e;
        if (l.every((x) => todas(x.e).every((y, i) => clave(y) === clave(todas(e)[i])))) return cada(e, (x) => (x.z ? x : medir('pt', x, p.n)));
        let i = 0; return cada(e, (x) => { const v = l.map((y) => ({ r: y.r, e: todas(y.e)[i] })); i++; if (v.every((y) => y.e.z)) return x; const m = medir('pt', v[0].e, p.n, v); return m; });
      },
      max: (t, a) => { const l = mapa((q) => ({ e: ev(a, { ...ctx(q), r: q }) })); return medirMapa(t, l); } });
    const medirMapa = (t, l) => { const e = l.map((x) => esc(x.e, `Lo que recibe ${t}( )`)), m = { q: `${t}${++extra}`, tipo: t, l: l.map((x, i) => ({ r: x.r, e: e[i] })), id: medidas.length + 1 }; medidas.push(m); return { k: 'M', id: m.id, d: e[0].d, m }; };
    let l = null, un; try { const x = conUnidad(f.src, ctx(null)); un = x.un; if (todas(x.e).every((e) => !algun(e, () => true) && !/[XYZ]\[\]/.test(clave(e)))) l = [{ r: null, e: x.e }]; } catch (e) { if (!/dentro de una integral o de un mapa/.test(e.message)) throw e; }
    if (!l) { l = mapa((r) => { const x = conUnidad(f.src, ctx(r)); un = x.un; return { e: x.e }; }); }
    else if (todas(l[0].e).every((e) => !/M\d/.test(clave(e)))) falla(`El resultado «${f.n}» no depende de una incógnita: calcúlalo en A-CAD.`);
    const e0 = l[0].e, z = l.flatMap((x) => todas(x.e)).find((x) => !x.z), d = z?.d; if (e0.m) falla(`El resultado «${f.n}» es una matriz: pide sus elementos.`);
    const u = f.at ? null : quien(normName(f.n)), au = U.autoUnit(1, d), mismo = [...campos.values()].find((c) => U.sameDim(c.d, d));
    res.push({ n: f.at ? f.n : f.n.replace(/'(?:\([^()]*\)|[^'();,\]])*$/, '').trim(), l, mapa: l[0].r !== null, vec: !!e0.v, geo: !!e0.geo, un: un ?? uns.find((y) => U.sameDim(y.d, d)) ?? (mismo ? mismo.un : au ? { n: au.name, f: au.f ?? 1 } : { n: d ? 'SI' : '', f: 1 }), deforma: !!u && u.u.tipo === 'node' && U.sameDim(d, dM) && !!e0.v });
  }); }
  calculadas();
  return { esp, regs, reg, campos: [...campos.values()], par, sis, raiz, cond, res, medidas, id, enTiempo, posicion, sentido };
}

// Las líneas donde «u» necesita un grado más que otra incógnita: donde la ecuación junta la pendiente de «u» con el valor de «z», en los dos sentidos.
// Es el caso de una viga, γ = grad(v) - θ: con los dos en primer grado, una viga esbelta sale decenas de veces más rígida, sin ningún error.
// Se mira pedazo por pedazo (los de «partes»): la misma viga puede tener una integral en su grupo y otra en su línea.
export function giros(M, u, partes = (r) => r.id) {
  const de = (l) => l.u.de ?? l.u, l = []; if (u.tipo !== 'node') return l;
  const ter = u.sis.ter.filter((t) => t.l && t.p.r && !t.p.glob && M.regs.get(t.p.r).dim === 1).map((t) => ({ ...t, en: new Set(partes(M.regs.get(t.p.r))) }));
  const hay = (id, w, ow, z, oz) => ter.some((t) => t.en.has(id) && de(t.w) === w && t.w.op === ow && de(t.l) === z && t.l.op === oz);
  for (const id of new Set(ter.flatMap((t) => [...t.en]))) for (const z of M.campos) if (z !== u && z.tipo === 'node' && !z.vec && hay(id, u, 'g', z, 'v') && hay(id, z, 'v', u, 'g')) l.push({ id, z });
  return l;
}

// La misma expresión con algunas hojas o símbolos cambiados por otra cosa: f(x) devuelve qué poner, o nada
const cambia = (e, f) => { const n = e.k === 'l' || e.k === 's' ? f(e) : null; return n ?? (e.k === '+' ? suma(...e.a.map((x) => cambia(x, f))) : e.k === '*' ? por(...e.a.map((x) => cambia(x, f))) : e.k === '^' ? pot(cambia(e.a, f), e.n) : e.k === 'q' ? mod2(cambia(e.a, f)) : Array.isArray(e.a) ? { ...e, _c: undefined, a: e.a.map((x) => cambia(x, f)) } : e); };
// La pendiente de una incógnita de primer grado en una línea es un solo número por elemento, y su flujo F = D z' (el momento de una viga, el calor de una aleta) sale en escalones.
// La ecuación de cada elemento ya lo dice mejor. De «∫ F w' + S w = 0» sale F' = S, y sus dos fuerzas en los nudos son el flujo en cada extremo, el mismo que da reaction( ):
//   F(a) = ∫ F w_b' - S w_a ds. No depende de cómo cambien D o la carga dentro del elemento. Hacia adentro se suma la integral de S, con S hasta el grado 7; lo que quede por fuera se mide, y si pesa se avisa.
// Esas integrales se calculan en un sistema aparte, que se resuelve después y no toca la solución. Solo donde se sabe que vale; donde no, el valor queda como lo da GetDP:
const MEDIO = 'zz_medio', AVANCE = `(-ElementVol[]*(Tangent[]*{d ${MEDIO}}))`; // el avance t de -1 a 1 en el elemento: p = (1-t²)/4, dp/ds = -t/L
const AUREA = '0.6180339887498949';
const LEG = ['1', '$1', '(3*$1^2-1)/2', '(5*$1^3-3*$1)/2', '(35*$1^4-30*$1^2+3)/8', '(63*$1^5-70*$1^3+15*$1)/8', '(231*$1^6-315*$1^4+105*$1^2-5)/16', '(429*$1^7-693*$1^5+315*$1^3-35*$1)/16', '(6435*$1^8-12012*$1^6+6930*$1^4-1260*$1^2+35)/128'], GRADOS = [0, 1, 2, 3, 4, 5, 6, 7]; // los polinomios de Legendre
function equilibra(M, z, id) {
  const x = z.sis, de = (l) => l.u.de ?? l.u, en = (r) => M.regs.get(r).dim === 1 && [].concat(M.regs.get(r).id).includes(id);
  if (x.tipo !== 'Steady' || x.iter || x.nolin || M.enTiempo || z.vec || z.tipo !== 'node' || !z.regs.every((r) => M.regs.get(r).dim === 1) || giros(M, z).length) return null; // una incógnita de primer grado, en líneas, en un sistema lineal sin tiempo
  // Una condición a lo largo de la línea es otra carga, repartida, que la ecuación no nombra: un valor fijo, un vínculo con otra línea (en las dos) o «== const».
  if (M.cond.some((c) => c.u === z && (en(c.r) || (c.r2 && en(c.r2)))) || z.comps.some((c) => c && [...c.rigido].some(en))) return null;
  const ter = x.ter.filter((t) => t.p.r && !t.p.glob && en(t.p.r) && de(t.w) === z), fl = ter.filter((t) => t.w.op === 'g');
  if (!fl.length || fl.some((t) => !t.l || de(t.l) !== z || t.l.op !== 'g' || t.l.dt)) return null; // todo el flujo es D z'
  const D = suma(...fl.map((t) => por(t.c, S(`Comp${C3[t.w.j]}[Tangent[]]`), S(`Comp${C3[t.l.j]}[Tangent[]]`)))), fuente = ter.some((t) => t.w.op === 'v');
  return fuente || algun(D, () => true) || /\b[XYZ]{1,3}\[\]/.test(clave(D)) ? { D, ter } : null; // sin carga y con D constante ya es exacto
}

// ¿El valor cambia de signo si la línea se recorre al revés? Entonces Diagram tiene que recorrerla como la malla
const alReves = (e) => clave(cambia(e, (l) => (l.k === 's' && /^Comp[XYZ]\[Tangent\[\]\]$/.test(l.s) ? men(l) : null))) !== clave(e);
export const conSentido = (r) => r.l.some((x) => (x.e.s ? [x.e.s] : x.e.v).some(alReves));

// ---- 3. La escritura: las diez secciones de un .pro
export function proDe(M, { nombre = 'modelo', K = ascii, datos = null, lit = {}, vistas: alFinal = null, trozos = 0 } = {}) {
  const { reg, campos, sis, cond, res, medidas, esp } = M, o = [], gl = (u, c, r) => `${c.s}_en_${reg(r).g}`;
  // una expresión escrita para un sistema real o complejo. arranque: las incógnitas que valen cero en la primera vuelta de Newton: GetDP empieza con los valores de borde puestos
  // y lo demás en cero, y desde ese salto no siempre converge. Con un valor inicial dado no hace falta.
  let arranque = null, ya = false; const conIni = cond.some((c) => c.tipo === 'ini');
  const comp = (l) => { const u = l.u.de ?? l.u; return u.tipo === 'edge' ? { s: u.comps[0].s, u } : { s: u.comps.find((c) => c && c.i === (u.vec ? l.i : 0)).s, u }; };
  const pr = (e, cx, dentroQ = false) => {
    const P = (x) => { const s = pr(x, cx, dentroQ); return /^[\w$.]+(\[[^\[\]]*\])?$/.test(s) || (/^\(.*\)$/.test(s) && !/\).*\(/.test(s)) ? s : `(${s})`; };
    if (e.z) return '0';
    if (e.k === 'n') return num(e.v);
    if (e.k === 's') return e.s;
    if (e.k === 'M') return `$m${e.id}`;
    if (e.k === '+') return e.a.map((x) => pr(x, cx, dentroQ)).join(' + ').replace(/\+ -/g, '- ');
    if (e.k === '*') { const [a, ...r] = e.a, n = a.k === 'n' && a.v === -1; return (n ? '-' : '') + (n || (a.k === 'n' && a.v === 1) ? r : e.a).map((x) => (x.k === '^' && x.n === -1 ? `(1/${P(x.a)})` : x.k === 'n' && x.v < 0 && x !== a ? `(${num(x.v)})` : x.k === '+' || x.k === '?' ? `(${pr(x, cx, dentroQ)})` : pr(x, cx, dentroQ))).join('*'); }
    if (e.k === '^') { const a = P(e.a); return e.n === 0.5 ? `Sqrt[${pr(e.a, cx, dentroQ)}]` : e.n === -1 ? `(1/${a})` : Number.isInteger(e.n) && Math.abs(e.n) < 5 ? (e.n > 0 ? `(${Array(e.n).fill(a).join('*')})` : `(1/(${Array(-e.n).fill(a).join('*')}))`) : `(${a}^(${num(e.n)}))`; }
    if (e.k === 'f' && e.f === 'invraiz') { const a = pr(e.a[0], cx, dentroQ); return `((${a}) > 0 ? 1/Sqrt[${a}] : 0)`; }
    if (e.k === 'f') return `${e.f}[${e.a.map((x) => pr(x, cx, dentroQ)).join(', ')}]${e.tab ? `{List[{${e.tab}}]}` : ''}`;
    if (e.k === '?') { const [a, b, x, y] = e.a.map((z) => pr(z, cx, dentroQ)); return `((${a}) ${e.op} (${b}) ? ${x} : ${y})`; }
    if (e.k === 'q') { // |a|^2: de un campo complejo leído desde un sistema real, en su propio marco
      let c = null, re = false; hojas(e.a, (l) => { if ((l.u.de ?? l.u).cx) c ??= comp(l).s; else re = true; });
      if (cx || (!c && complejo(e.a))) return `SquNorm[${pr(e.a, cx)}]`;
      if (!c) { const a = P(e.a); return `(${a}*${a})`; }
      if (re) falla('Un resultado mezcla dentro de norm( ) un campo complejo y uno real.');
      return `<${c}>[SquNorm[${pr(e.a, true, true)}]]`;
    }
    const { s, u } = comp(e);
    if (u.cx && !cx) falla(`«${u.n}» es complejo (sale de Harmonic) y aquí se necesita un número real: usa norm(${u.n}).`);
    if (e.dt > 1) falla('Un resultado no puede llevar la segunda derivada en el tiempo.');
    const g = e.op === 'g' || e.op === 'c', b = e.op === 'r' ? `{${s}_r}` : e.g !== undefined ? `{${gl(u, { s }, e.g)}}` : g ? `{d ${s}}` : `{${s}}`, d = e.dt ? `Dt[${b}]` : b, v = e.op === 'g' ? `Comp${C3[e.j]}[${d}]` : u.tipo === 'edge' ? `Comp${C3[e.i]}[${d}]` : d;
    return cx && !u.cx ? `<${s}>[${v}]` : arranque?.has(u) ? `($ya*${v})` : v;
  };
  const sec = (n, l) => { if (l.length) o.push(`${n} {`, ...l.map((x) => '  ' + x), '}'); };
  const vec = (xs, cx) => `Vector[${xs.map((x) => pr(x, cx)).join(', ')}]`;

  // los datos y las regiones
  o.push(`// ${nombre}: ${K('hecho con A-CAD')}.`, ...(datos ? datos(M.par) : [...M.par.values()].map((p) => `${p.id} = ${num(p.v)};`)));
  for (const c of cond) if (c.tipo === 'link') M.reg(c.r2);
  const Rs = [...M.regs.values()], todosId = [...new Set(Rs.flatMap((r) => r.id))], un = (l) => (l.length === 1 ? reg(l[0]).g : `Region[{${l.map((x) => reg(x).g).join(', ')}}]`);
  const gr = Rs.map((r) => `${r.g} = Region[{${[].concat(r.id).join(', ')}}];`);
  // si una parte está repetida (un grupo y uno de sus miembros), van los números sin repetir: GetDP suma los valores en un punto una vez por cada aparición
  for (const u of campos) { u.sop = [...new Set([...u.regs, ...u.bordes, ...u.comps.flatMap((c) => [...(c?.glob ?? [])])])]; for (const x of sis) for (const t of x.ter) if (t.p.r && (t.w.u.de === u || t.l?.u === u)) u.sop.push(t.p.r); u.sop = [...new Set(u.sop)]; u.id = u.comps.find(Boolean).s; const ids = u.sop.flatMap((r) => reg(r).id), solos = [...new Set(ids)]; gr.push(`Sop_${u.id} = Region[{${(solos.length < ids.length ? solos : u.sop.map((r) => reg(r).g)).join(', ')}}];`); }
  // Una incógnita de superficie usada en una línea suya, en un resultado o en la ecuación de otro paso: su espacio tiene que cubrir esa línea, o GetDP la toma por 0 sin avisar. Las incógnitas siguen siendo las de Sop_: medir no cambia la solución.
  const lugares = usos(M);
  for (const u of campos) { const l = new Set(lugares.filter(({ r, e }) => !u.sop.includes(r) && u.regs.some((q) => reg(q).dim > reg(r).dim) && algun(e, (x) => (x.u.de ?? x.u) === u)).map(({ r }) => r)); u.mide = l; if (l.size) gr.push(`Mide_${u.id} = Region[{Sop_${u.id}, ${[...l].map((r) => reg(r).g).join(', ')}}];`); }
  // valores únicos: dos partes que se tocan no pueden tener cada una el suyo
  for (const u of campos) for (const c of u.comps.filter(Boolean)) { const g = [...c.glob]; g.forEach((a, i) => g.slice(0, i).forEach((b) => { if (u.tipo === 'node' && reg(a).pts?.some((p) => reg(b).pts?.includes(p))) falla(`«${a}» y «${b}» se tocan: «${u.n}» no puede tener un valor propio en cada una. Únelas en una sola.`); })); if (g.length && u.tipo === 'node') gr.push(`Uno_${c.s} = Region[{${g.map((r) => reg(r).g).join(', ')}}];`); }
  for (const u of campos) if (u.regs.every((r) => reg(r).dim === 1)) { const l = [...new Set(giros(M, u).map((x) => x.id))]; if (l.length) gr.push(`Dos_${u.id} = Region[{${l.join(', ')}}];`); }
  sec('Group', [...gr, ...(lit.group ?? [])]);

  // las condiciones
  const ft = [], C = [], Pr = [];
  const casos = (u, c, glob) => cond.filter((x) => x.u === u && x.c === c && (c.glob.has(x.r) === glob)).map((x) => {
    const R = `Region ${reg(x.r).g};`;
    if (x.tipo === 'link') return `{ ${R} Type Link; RegionRef ${reg(x.r2).g}; Coefficient 1; Function Vector[X[] - (${num(x.t[0])}), Y[] - (${num(x.t[1])}), Z[] - (${num(x.t[2] ?? 0)})]; }`;
    const T = x.tipo === 'ini' ? 'Type Init; ' : '', v = Array.isArray(x.v) ? null : x.v, cplx = [x.v].flat().some(complejo);
    if (v?.z || (Array.isArray(x.v) && x.v.every((y) => y.z))) return `{ ${R} ${T}Value 0; }`;
    if (u.tipo === 'edge') { const n = `Proy_${c.s}_${Pr.length + 1}`; if (x.tiempo) falla(`La condición de «${u.n}» no puede cambiar con el tiempo todavía.`); Pr.push({ n, u, c, r: x.r, v: vec(x.v, false) }); return `{ ${R} Type AssignFromResolution; NameOfResolution ${n}; }`; }
    if (glob && x.cambia) falla(`«${u.n}» tiene un solo valor en «${x.r}», y la condición cambia de un punto a otro. reaction( ) solo se puede pedir donde la condición es una constante.`);
    if (x.tiempo || cplx) { if (x.cambia) falla('Una condición no puede cambiar a la vez con la posición y con el tiempo todavía.'); if (T) falla('Un valor inicial no depende del tiempo.'); if (cplx && !u.cx) falla('Una condición con un número complejo va con Harmonic.'); const f = `ft_${ft.length + 1}`; ft.push(`${f}[] = ${pr(v, false)};`); return `{ ${R} Value 1; TimeFunction ${f}[]; }`; }
    return `{ ${R} ${T}Value ${pr(v, false)}; }`;
  });
  const FS = [];
  for (const u of campos) for (const c of u.comps.filter(Boolean)) {
    const g = c.glob.size > 0, a = casos(u, c, false), b = casos(u, c, true), S0 = `${u.mide.size ? 'Mide' : 'Sop'}_${u.id}`, En = u.mide.size ? `Sop_${u.id}` : 'All', fijos = cond.filter((x) => x.u === u && x.c === c && x.tipo !== 'ini' && !c.glob.has(x.r));
    if (cond.some((x) => x.u === u && x.c === c && x.tipo === 'ini' && c.glob.has(x.r))) falla(`El valor inicial de «${u.n}» se da en toda su región, no donde tiene un solo valor.`);
    if (a.length) C.push(`{ Name C_${c.s}; Case { ${a.join(' ')} } }`); if (b.length) C.push(`{ Name Cg_${c.s}; Case { ${b.join(' ')} } }`);
    const usa = (x, t, n) => `{ NameOfCoef ${x}; EntityType ${t}; NameOfConstraint ${n}; }`;
    if (u.tipo === 'region') { for (const r of u.regs) if ([].concat(reg(r).id).length > 1) falla(`«${r}» tiene varias piezas, y «${u.n}» tendría un valor en cada una: sepáralas o únelas.`); FS.push(`{ Name H_${c.s}; Type Scalar; BasisFunction { { Name sr; NameOfCoef ur; Function BF_Region; Support ${S0}; Entity ${S0}; } } GlobalQuantity { { Name V; Type AliasOf; NameOfCoef ur; } { Name Q; Type AssociatedWith; NameOfCoef ur; } }${a.length + b.length ? ` Constraint { ${a.length ? usa('V', 'Region', `C_${c.s}`) : ''}${b.length ? usa('V', 'Region', `Cg_${c.s}`) : ''} }` : ''} }`); continue; }
    if (u.tipo === 'edge') { FS.push(`{ Name H_${c.s}; Type Form1; BasisFunction { { Name se; NameOfCoef ue; Function BF_Edge; Support ${S0}; Entity EdgesOf[${En}]; } }${a.length ? ` Constraint { ${usa('ue', 'EdgesOf', `C_${c.s}`)} }` : ''} }`); continue; }
    const plana = u.regs.every((r) => reg(r).dim === 1), vigas = plana ? [...new Set(giros(M, u).map((x) => x.id))] : [], uno = plana && !vigas.length, S2 = vigas.length ? `Dos_${u.id}` : S0, no = g ? `, Not Uno_${c.s}` : '', lk = fijos.filter((x) => x.tipo === 'link'); // barras: un elemento recto, sin segundo grado; en una viga con giro, solo el desplazamiento
    if (!uno && fijos.length) C.push(`{ Name C2_${c.s}; Case { ${fijos.filter((x) => x.tipo !== 'link').map((x) => `{ Region ${reg(x.r).g}; Value 0; }`).join(' ')}${lk.length ? ' ' + casos(u, c, false).filter((x) => x.includes('Type Link')).join(' ') : ''} } }`);
    FS.push(`{ Name H_${c.s}; Type Form0;`, `  BasisFunction { { Name sn; NameOfCoef un; Function BF_Node; Support ${S0}; Entity NodesOf[${En}${no}]; }${uno ? '' : ` { Name s2; NameOfCoef u2; Function BF_Node_2E; Support ${S2}; Entity EdgesOf[${En}${no}]; }`}${g ? ` { Name sg; NameOfCoef ug; Function BF_GroupOfNodes; Support ${S0}; Entity GroupsOfNodesOf[Uno_${c.s}]; }` : ''} }`,
      ...(g ? ['  GlobalQuantity { { Name V; Type AliasOf; NameOfCoef ug; } { Name Q; Type AssociatedWith; NameOfCoef ug; } }'] : []),
      ...(a.length || b.length ? [`  Constraint { ${a.length ? usa('un', 'NodesOf', `C_${c.s}`) : ''}${!uno && fijos.length ? usa('u2', 'EdgesOf', `C2_${c.s}`) : ''}${b.length ? usa('V', 'GroupsOfNodesOf', `Cg_${c.s}`) : ''} }`] : []), '}');
  }

  // la medida de cada región, y los puntos de integración
  const JC = [...Rs.filter((r) => r.aro).map((r) => `{ Region ${r.g}; Jacobian VolSphShell{${[...r.aro.map((x) => pr(x, false)), ...(r.centro ?? []).map(num)].join(', ')}}; }`), `{ Region All; Jacobian Vol; }`], J = (r) => { const d = esp - reg(r).dim; return d === 0 ? 'JV' : d === 1 ? 'JS' : 'JL'; };
  const cab = (r) => `In ${reg(r).g}; Jacobian ${J(r)}; Integration Ig;`;

  // las ecuaciones
  const eqs = [], R1 = [], R2 = [], sistemas = [], rec = new Map(), ajusta = (z, id) => (lit.equation?.length || lit.constraint?.length ? null : equilibra(M, z, id)), ajuste = (z) => `zz_${z.comps[0].s}`;
  // unas expresiones en una región, por pedazos si el ajuste de sus pendientes no es el mismo en todos: [[dónde, expresiones]]
  const porPartes = (es, r, x) => {
    const pend = (l) => l.k === 'l' && l.op === 'g' && l.g === undefined && !l.dt, zs = new Set(), G = new Map(); for (const e of es) hojas(e, (l) => { if (pend(l)) zs.add(l.u.de ?? l.u); });
    if (zs.size && reg(r).dim === 1) for (const id of [].concat(reg(r).id)) {
      const f = new Map([...zs].map((z) => [z, ajusta(z, id)]).filter(([, y]) => y));
      for (const [z, q] of f) { if (!rec.has(z)) rec.set(z, new Map()); rec.get(z).set(id, q); }
      const pendiente = (z, D) => S(`zz_pendiente[zz_flujo[${['a', ...GRADOS].map((k) => `{${ajuste(z)}_${k}}`).join(', ')}, ${AVANCE}], ${pr(D, false)}, {${ajuste(z)}_d}, Tangent[]*{d ${z.comps[0].s}}]`, U.mulDim(z.d, dM, -1));
      const n = !f.size ? es : es.map((e) => cambia(e, (l) => { const z = pend(l) && (l.u.de ?? l.u), q = z && f.get(z); return q ? por(S(`Comp${C3[l.j]}[Tangent[]]`), pendiente(z, q.D)) : null; })), k = n.map(clave).join('|');
      if (!G.has(k)) G.set(k, { n, ids: [] }); G.get(k).ids.push(id);
    }
    return G.size ? [...G.values()].map(({ n, ids }) => [G.size === 1 ? reg(r).g : `Region[{${ids.join(', ')}}]`, n]) : [[reg(r).g, es]];
  };
  // en qué sistema se piden los resultados: el último que calcula algo de lo que usan; si queda un campo complejo fuera de norm( ), el complejo
  const partesR = (r) => r.l.flatMap((x) => (x.e.s ? [x.e.s] : x.e.v)), usa = (es) => { const l = []; const baja = (e, q) => { if (e.k === 'l') l.push([e.u.de ?? e.u, q]); else if (e.k === 'M') (e.m.l ? e.m.l.map((x) => x.e) : [e.m.a]).forEach((x) => baja(x, q)); else [].concat(e.a ?? []).forEach((x) => baja(x, q || e.k === 'q')); }; es.forEach((e) => baja(e, false)); return l; };
  for (const r of res) { const l = usa(partesR(r)), c = l.find(([u, q]) => u.cx && !q); r.sis = c ? c[0].sis : l.map(([u]) => u.sis).sort((a, b) => b.i - a.i)[0]; r.usa = new Set(l.map(([u]) => u)); }
  for (const x of sis) {
    const cx = x.tipo === 'Harmonic', q = new Set([...x.inc]), l = [];
    for (const p of x.piezas) hojas(p.e, (h) => q.add(h.u.de ?? h.u)); for (const r of res) if (r.sis === x) r.usa.forEach((u) => q.add(u));
    const B = new Map(); // los términos que comparten operadores forman un vector o un tensor
    for (const t of x.ter) { const k = [t.p.r, t.p.glob, t.w.op, comp(t.w).s, t.l && [t.l.op, comp(t.l).s, t.l.dt, t.l.g ?? '']].join('|'); if (!B.has(k)) B.set(k, { t, l: [] }); B.get(k).l.push(t); }
    const eje = (h) => (h.op === 'g' ? h.j : (h.u.de ?? h.u).tipo === 'edge' ? h.i : null), Q = (h) => { const c = comp(h); return h.g !== undefined ? `{${gl(c.u, c, h.g)}}` : h.op === 'v' ? `{${c.s}}` : `{d ${c.s}}`; };
    if (x.nolin && !conIni) { arranque = x.inc; ya = true; }
    for (const { t, l: ts } of B.values()) {
      const de = (i, j) => suma(...ts.filter((y) => (i === null || eje(y.w) === i) && (j === null || (y.l && eje(y.l) === j))).map((y) => y.c)), ew = eje(t.w) !== null, el = t.l && eje(t.l) !== null; let c;
      if (ew && el) { const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => de(i, j))), n = t.w.op === 'g' && t.l.op === 'g' && esp === 2 ? 2 : 3, k = clave(m[0][0]), ig = m.every((f, i) => f.every((z, j) => (i === j ? i >= n || clave(z) === k : z.z))); c = ig ? pr(m[0][0], cx) : `Tensor[${m.flat().map((z) => pr(z, cx)).join(', ')}]`; } else if (ew) c = vec([0, 1, 2].map((i) => de(i, null)), cx); else if (el) c = vec([0, 1, 2].map((j) => de(null, j)), cx); else c = pr(de(null, null), cx);
      if (!/^[^+\s]*$/.test(c) && !/^(?:Tensor|Vector)\[/.test(c)) c = `(${c})`;
      const op = t.l ? ['', 'DtDof ', 'DtDtDof '][t.l.dt] ?? falla('Solo hay primera y segunda derivada en el tiempo.') : '', cuerpo = `${op}[ ${c}${t.l ? ` * Dof${Q(t.l)}` : ''}, ${Q(t.w)} ]`;
      l.push(t.p.glob ? `GlobalTerm { ${cuerpo}; In ${reg(t.p.r).g}; }` : `Integral { ${cuerpo}; ${cab(t.p.r)} }`);
    }
    for (const u of x.inc) for (const c of u.comps) if (c?.reac) for (const m of medidas.filter((m) => m.tipo === 'reac' && comp(m.a).s === c.s)) l.push(`GlobalTerm { [ -Dof{${c.s}_r}, {${gl(u, c, m.r)}} ]; In ${reg(m.r).g}; }`);
    x.q = q; arranque = null;
    eqs.push(`{ Name E${x.i}; Type FemEquation;`, `  Quantity { ${[...q].flatMap((u) => u.comps.filter(Boolean).flatMap((c) => [`{ Name ${c.s}; Type Local; NameOfSpace H_${c.s}; }`, ...[...new Set([...c.glob, ...(u.tipo === 'region' ? u.regs : [])])].map((r) => `{ Name ${gl(u, c, r)}; Type Global; NameOfSpace H_${c.s}[V]; }`), ...(c.reac ? [`{ Name ${c.s}_r; Type Global; NameOfSpace H_${c.s}[Q]; }`] : [])])).join(' ')} }`, '  Equation {', ...l.map((y) => '    ' + y), ...(x.i === 1 ? lit.equation ?? [] : []), '  }', '}');
    sistemas.push(`{ Name S${x.i}; NameOfFormulation E${x.i};${cx ? ` Type Complex; Frequency ${pr(x.frec, false)};` : ''} }`);
  }
  for (const p of Pr) { const q = `{${p.c.s}}`; eqs.push(`{ Name E_${p.n}; Type FemEquation; Quantity { { Name ${p.c.s}; Type Local; NameOfSpace H_${p.c.s}; } } Equation { Integral { [ Dof${q}, ${q} ]; ${cab(p.r)} } Integral { [ -${p.v}, ${q} ]; ${cab(p.r)} } } }`); R2.push(`{ Name ${p.n}; Hidden 1; System { { Name SP; NameOfFormulation E_${p.n}; ${p.u.cx ? 'Type Complex; ' : ''}DestinationSystem S${p.u.sis.i}; } } Operation { Generate[SP]; Solve[SP]; TransferSolution[SP]; } }`); }

  // cómo se resuelve
  const hojasP = (p) => (p.sis ? [p.sis] : p.h.flatMap(hojasP)), uno = (x) => `Generate[S${x.i}]; Solve[S${x.i}];`; let itera = false;
  const pasoP = (p, sg) => {
    if (p.tipo === 'Steady' || p.tipo === 'Harmonic') return [sg + uno(p.sis)];
    if (p.tipo === 'Turnos') return p.h.flatMap((x) => pasoP(x, sg));
    if (p.tipo === 'Modes') return [`${sg}GenerateSeparate[S${p.sis.i}]; EigenSolve[S${p.sis.i}, ${p.n}, 0, 0]; SaveSolutions[S${p.sis.i}];`];
    if (p.tipo === 'Iterate') {
      itera = true; const l = hojasP(p), m = l.map((x) => x.i), mide = m.map((i) => `Generate[S${i}]; GetResidual[S${i}, $r${i}]; Evaluate[ $tope${i} = ($r${i} > $tope${i} ? $r${i} : $tope${i}) ];`).join(' '), sigue = m.map((i) => `$r${i} > ${num(p.tol)}*$tope${i}`).join(' || ');
      return [`${sg}Evaluate[ $vueltas = 0 ]; ${mide}`, `${sg}While[ (${sigue} || $vueltas < ${l.length > 1 ? 2 : 1}) && $vueltas < ${p.max} ] {`, `${sg}  ${l.length === 1 ? `Solve[S${m[0]}];` : l.map(uno).join(' ')} ${ya ? 'Evaluate[ $ya = 1 ]; ' : ''}${mide} Evaluate[ $vueltas = $vueltas + 1 ];`, `${sg}}`, `${sg}Test[ ${sigue} ] { Evaluate[ $fallas = $fallas + 1 ]; Print[ "${K('No convergió')}" ]; }`];
    }
    if (p.h.some((x) => x.tipo === 'Transient' || x.tipo === 'Modes')) falla('Transient no lleva dentro otro Transient ni Modes.');
    const l = hojasP(p), seg = l.some((x) => x.orden > 1), t = [p.t0, p.t1, p.dt].map((x) => pr(x, false)).join(', '); if (!l.some((x) => x.orden)) falla('Transient pide una ecuación con deriv( ; t).');
    if (seg && l.some((x) => x.orden === 1 && x.orden !== 2) && l.length > 1) falla('Un Transient no mezcla todavía ecuaciones de primer y de segundo orden.');
    return [`${sg}${seg ? 'TimeLoopNewmark' : 'TimeLoopTheta'}[${t}, ${seg ? '0.25, 0.5' : '1'}] {`, ...p.h.flatMap((x) => pasoP(x, sg + '  ')), `${sg}  ${l.map((x) => `SaveSolution[S${x.i}];`).join(' ')}`, `${sg}}`];
  };
  const ops = pasoP(M.raiz, '    '), hayT = M.raiz.tipo === 'Transient', hayM = M.raiz.tipo === 'Modes'; if (hayM && M.raiz.sis.orden !== 2) falla('Modes pide la segunda derivada en el tiempo: deriv(u; t; 2).');
  const ini = sis.map((x) => `InitSolution[S${x.i}];`).join(' ');
  R1.push('{ Name Resolver;', `  System { ${sistemas.join(' ')} }`, '  Operation {', ...(itera ? [`    Evaluate[ ${['$fallas = 0', ...(ya ? ['$ya = 0'] : []), ...sis.map((x) => `$tope${x.i} = 0`)].join(', ')} ];`] : []), ...(itera || hayT ? [`    ${ini}${hayT && sis.some((x) => x.orden > 1) ? ' ' + ini : ''}`] : []), ...(hayT ? [`    ${sis.map((x) => `SaveSolution[S${x.i}];`).join(' ')}`] : []), ...ops, ...(hayT || hayM ? [] : [`    ${sis.map((x) => `SaveSolution[S${x.i}];`).join(' ')}`]), '  }', '}');

  // los resultados
  const PP = new Map(sis.map((x) => [x, { q: [], op: [] }])), vistas = [], archivos = [], salidas = []; let nr = 0; const hechas = new Set();
  // un valor en un punto: GetDP lo busca en los elementos de mayor dimensión. Si vive en una línea y el modelo tiene además superficies, no lo encuentra y da 0 sin avisar
  const dimMax = Math.max(...Rs.map((r) => r.dim)), enDim = (l) => { const d = Math.max(...l.map((r) => reg(r).dim)); return d > 0 && d < dimMax ? `Dimension ${d}, ` : ''; };
  // Dónde se mira cada línea sale de la fórmula y de su ecuación, no de los resultados ni de otras líneas: pedir uno, o agregar un problema aparte, no cambia los demás. Por eso también se integra siempre con los mismos puntos.
  // interior: las incógnitas de línea que no son una recta entre dos nodos, por el flujo o por el segundo grado.
  const interior = new Set(campos.filter((z) => z.tipo === 'node' && z.regs.every((r) => reg(r).dim === 1) && (z.regs.some((r) => [].concat(reg(r).id).some((id) => ajusta(z, id))) || giros(M, z).length))), fijos = new Set([...M.par.values()].map((p) => p.id));
  // el grado de una fórmula dentro de un elemento: 0 o 1 si sus extremos están en los nodos, 2 si pueden estar adentro, como en b*(1-b)
  const grado = (e) => { const a = [].concat(e.a ?? []).map((x) => (typeof x === 'object' ? grado(x) : 0)), m = Math.max(0, ...a); return e.k === 'l' ? (e.g !== undefined || e.op === 'r' ? 0 : interior.has(e.u.de ?? e.u) ? 2 : (e.u.de ?? e.u).tipo !== 'node' || (e.u.de ?? e.u).regs.some((r) => reg(r).dim > 1) ? 2 : e.op === 'v' ? 1 : 0)
    : e.k === 's' ? (/^[XYZ]\[\]$/.test(e.s) ? 1 : fijos.has(e.s) || /^(Pi|\$Time|Comp[XYZ]\[Tangent\[\]\])$/.test(e.s) ? 0 : 2) : e.k === '+' ? m : e.k === '*' ? a.reduce((x, y) => x + y, 0) : e.k === 'n' || e.k === 'M' || e.k === 'I' ? 0 : m ? 2 : 0; };
  const adentro = (l) => l.every((y) => reg(y.r).dim === 1) && l.some((y) => todas(y.e.k ? { s: y.e } : y.e).some((e) => grado(e) > 1));
  // El mayor o el menor dentro de un elemento. GetDP lo recorre en 8 tramos, y evalúa un extremo de cada tramo y después el otro. En el segundo ya se sabe cómo va cada dato en el tramo:
  // una recta, o una parábola si la incógnita es de segundo grado (sus dos valores y sus dos pendientes la dan exacta). Con eso la fórmula se calcula en cualquier lugar del tramo, sea cual sea.
  // Se mira en cuatro partes iguales del tramo, y donde una parte queda mejor que sus vecinas, o mejora al entrar por un extremo, se busca por la sección áurea.
  // Un pico agudo sale de un cambio de signo: abs(M) o M^2 donde M se anula, o el mayor de dos fórmulas donde se cruzan. Ese lugar se busca aparte, partiendo por la mitad. $zz_n dice cuál de los dos extremos toca, $zz_p y $zz_c son los datos en ellos.
  const curvos = new Set(campos.filter((z) => z.tipo === 'node' && (z.regs.some((r) => reg(r).dim > 1) || giros(M, z).length)).flatMap((z) => z.comps.filter(Boolean).map((c) => c.s))), finos = []; let guardas = 0;
  const afina = (k, j, e, cx, menor) => {
    const datos = [], dato = (t) => { let i = datos.indexOf(t); if (i < 0) i = datos.push(t) - 1; return i; }, recta = (i) => `$zz_p${i}+$1*($zz_c${i}-$zz_p${i})`, n = `${k}_${j}`, def = (a, b) => finos.push([a, `${b};`].join(' = ')); dato('XYZ[]');
    const lee = (t) => { const i = dato(t), m = /^(Dt\[)?\{(\w+)\}(\]?)$/.exec(t); if (!m || !curvos.has(m[2])) return `(${recta(i)})`; const q = dato(`${m[1] ?? ''}{d ${m[2]}}${m[3]}`); return `(${recta(i)}-$1*(1-$1)/2*(($zz_c${q}-$zz_p${q})*$zz_d))`; };
    const lleva = (s) => s.split(AVANCE).map((x) => x.replace(/Dt\[\{(?:d )?\w+\}\]|(?<!List\[)\{(?:d )?[A-Za-z]\w*\}|\b(?:XYZ|[XYZ])\[\]/g, lee)).join(s.includes(AVANCE) ? lee(AVANCE) : '');
    const signos = new Set(), baja = (x) => { if (x.k === 'q' || (x.k === '^' && x.n % 2 === 0)) signos.add(pr(x.a, cx)); if (x.k === 'f' && x.f === 'Fabs') signos.add(pr(x.a[0], cx)); if (x.k === '?') signos.add(`${pr(x.a[0], cx)} - (${pr(x.a[1], cx)})`); [].concat(x.a ?? []).forEach((y) => typeof y === 'object' && baja(y)); }; if (!cx) baja(e);
    const s = pr(e, cx), f = lleva(s), raices = [...signos].map(lleva).filter((x) => x.includes('$zz_c'));
    for (; guardas < datos.length; guardas++) { if (!guardas) finos.push(`// ${K('max y min dentro de un elemento: en cada tramo se buscan con la fórmula, entre los datos de sus dos extremos')}`, 'zz_nada[] = 0;'); def(`zz_guarda${guardas}[]`, `($zz_n > 0 ? zz_nada[$zz_c${guardas} = $1] : zz_nada[$zz_p${guardas} = $1, $zz_c${guardas} = $1])`); }
    def(`zz_f${n}[]`, `${menor ? '' : '-'}(${f})`);
    def(`zz_mira${n}[]`, `($zz_hay${k} < 1 || $2 < $zz_m${k} ? zz_nada[$zz_hay${k} = 1, $zz_m${k} = $2, $zz_en${k} = ${recta(0)}] : 0)`);
    def(`zz_paso${n}[]`, `($zz_fr <= $zz_fs ? zz_nada[$zz_b = $zz_s, $zz_s = $zz_r, $zz_fs = $zz_fr, $zz_r = $zz_b-${AUREA}*($zz_b-$zz_a), $zz_fr = zz_f${n}[$zz_r]] : zz_nada[$zz_a = $zz_r, $zz_r = $zz_s, $zz_fr = $zz_fs, $zz_s = $zz_a+${AUREA}*($zz_b-$zz_a), $zz_fs = zz_f${n}[$zz_s]])`);
    def(`zz_busca${n}[]`, `zz_nada[$zz_a = $1, $zz_b = $2, $zz_r = $2-${AUREA}*($2-$1), $zz_s = $1+${AUREA}*($2-$1), $zz_fr = zz_f${n}[$zz_r], $zz_fs = zz_f${n}[$zz_s]] + ${Array(36).fill(`zz_paso${n}[]`).join('+')} + zz_mira${n}[$zz_r, $zz_fr]`);
    raices.forEach((g, i) => { const m = `${n}_${i + 1}`; def(`zz_g${m}[]`, g);
      def(`zz_medio${m}[]`, `zz_nada[$zz_r = ($zz_a+$zz_b)/2, $zz_gr = Sign[zz_g${m}[$zz_r]]] + ($zz_gr*$zz_ga > 0 ? zz_nada[$zz_a = $zz_r] : zz_nada[$zz_b = $zz_r])`);
      def(`zz_cruce${m}[]`, `zz_nada[$zz_ga = Sign[zz_g${m}[$1]]] + ($zz_ga*Sign[zz_g${m}[$2]] < 0 ? zz_nada[$zz_a = $1, $zz_b = $2] + ${Array(40).fill(`zz_medio${m}[]`).join('+')} + zz_mira${n}[$zz_b, zz_f${n}[$zz_b]] : 0)`); });
    const v = [0, 1, 2, 3, 4], en = (i, a, b) => `($zz_v${i} < $zz_v${i - 1}-$zz_t && $zz_v${i} <= $zz_v${i + 1}+$zz_t ? zz_busca${n}[${a}, ${b}] : 0)`;
    def(`zz_dentro${n}[]`, [`zz_nada[${v.map((i) => `$zz_v${i} = zz_f${n}[${i / 4}]`).join(', ')}, $zz_t = 1e-13*(${v.map((i) => `Fabs[$zz_v${i}]`).join('+')})]`, ...[1, 2, 3].map((i) => `zz_mira${n}[${i / 4}, $zz_v${i}]`), ...[1, 2, 3].map((i) => en(i, (i - 1) / 4, (i + 1) / 4)),
      `($zz_v0 <= $zz_v1+$zz_t && zz_f${n}[1e-4] < $zz_v0-$zz_t ? zz_busca${n}[0, 0.25] : 0)`, `($zz_v4 <= $zz_v3+$zz_t && zz_f${n}[1-1e-4] < $zz_v4-$zz_t ? zz_busca${n}[0.75, 1] : 0)`, ...raices.flatMap((g, i) => [0, 1, 2, 3].map((q) => `zz_cruce${n}_${i + 1}[${q / 4}, ${(q + 1) / 4}]`))].join(' + '));
    def(`zz_ve${n}[]`, `zz_nada[$zz_d = $zz_c0-$zz_p0, $zz_n = 1-$zz_n, $zz_u = zz_f${n}[1]] + zz_mira${n}[1, $zz_u] + ($zz_n > 0 ? 0 : zz_dentro${n}[]) ${menor ? '+' : '-'} $zz_u`);
    return `${datos.map((t, i) => `zz_guarda${i}[${t}]`).join(' + ')} + zz_ve${n}[]`;
  };
  // Los extremos y el aviso miran siempre 8 partes por elemento. Los mapas, menos si hay muchos elementos, para no agrandar el dibujo guardado, pero nunca sin el medio: en una viga de un elemento, los extremos pueden valer 0.
  const HONDO = '@HONDO@', FIJO = 'Depth 4, ', hondo = trozos <= 250 ? FIJO : trozos <= 1000 ? 'Depth 3, ' : 'Depth 2, ';
  const local = (e, l, cx) => `Term { [ ${e} ]; In ${l}; Jacobian JV; }`;
  res.forEach((r, i) => {
    const x = r.sis, cx = x.tipo === 'Harmonic', { q, op } = PP.get(x), f = r.un.f === 1 ? (e) => e : (e) => por(N(1 / r.un.f), e), rot = ascii(K(r.n)), rotJ = (j) => rot.replace(/^([^()]+?)(\([^()]+\))?$/, (z, q, w) => `${q}_${j + 1}${w ?? ''}`), ud = r.un.n ? ` [${ascii(r.un.n)}]` : '';
    const ms = new Map(); const busca = (e) => { if (e.k === 'M') ms.set(e.id, e.m); else [].concat(e.a ?? []).forEach(busca); }; partesR(r).forEach(busca);
    for (const [k, m] of ms) { const w = `m${k}_${x.i}`; if (hechas.has(w)) continue; hechas.add(w);
      const jr = m.r ? J(m.r) : null, usaR = m.a ? [...usa([m.a])].map(([u]) => u) : [], // un punto adonde la incógnita llega por un término de su ecuación, fuera de donde se declaró
        en = usaR[0] && (m.tipo === 'pt' && reg(m.r).zonas && !usaR[0].regs.some((y) => reg(y).els.some((el) => reg(m.r).zonas.has(el))) ? usaR[0].donde.filter((y) => reg(y).els.some((el) => reg(m.r).zonas.has(el))) : usaR[0].regs), D = en && `Region[{${en.map((y) => reg(y).g).join(', ')}}]`;
      if (m.tipo === 'int') { q.push(`{ Name m${k}; Value { Integral { [ ${pr(m.a, cx)} ]; In ${reg(m.r).g}; Jacobian ${jr}; Integration Ig; } } }`); op.push(`Print[ m${k}[${reg(m.r).g}], OnGlobal, Format Table, File "m${k}.txt", LastTimeStepOnly, StoreInVariable $m${k} ];`); } else if (m.tipo === 'glob' || m.tipo === 'reac') { q.push(`{ Name m${k}; Value { Term { [ ${pr(m.a, cx)} ]; In ${reg(m.r).g}; } } }`); op.push(`Print[ m${k}, OnRegion ${reg(m.r).g}, Format Table, File "m${k}.txt", LastTimeStepOnly, StoreInVariable $m${k} ];`); } else if (m.tipo === 'pt') { const p = reg(m.r).xyz ?? falla(`No sé dónde queda «${m.r}».`); q.push(`{ Name m${k}; Value { ${m.l ? m.l.flatMap((y) => porPartes([y.e], y.r, x)).map(([g, [e]]) => local(pr(e, cx), g)).join(' ') : (() => { const l = en.map((y) => porPartes([m.a], y, x)); return l.every((y) => y.length === 1 && y[0][1][0] === m.a) || !l.length ? local(pr(m.a, cx), D) : l.flat().map(([g, [e]]) => local(pr(e, cx), g)).join(' '); })()} } }`); op.push(`Print[ m${k}, OnPoint {${p.map(num).join(', ')}}, ${enDim(m.l ? m.l.map((y) => y.r) : en)}Format Table, File "m${k}.txt", LastTimeStepOnly, StoreInVariable $m${k} ];`); } else { if (cx && m.l.some((y) => algun(y.e, () => true) && y.e.k === 'l')) falla(`«${m.tipo}( )» pide un número real: usa norm( ).`); const Z = m.tipo === 'max' ? 'Max' : 'Min', ps = m.l.flatMap((y) => porPartes([y.e], y.r, x).map(([g, [e]]) => [g, pr(e, cx), J(y.r), e])), fino = adentro(m.l) && !ps.some(([, s]) => /<\w+>\[/.test(s)), tr = ps.map(([g, s, w, e], j) => `Term { [ ${fino ? afina(k, j + 1, e, cx, m.tipo === 'min') : s} ]; In ${g}; Jacobian ${w}; }`); /* el mayor puede caer dentro de un elemento */ if (fino) { m.fino = m.tipo === 'min' ? `$zz_m${k}` : `(-$zz_m${k})`; const R = `Sop_${[...r.usa][0].id}`; q.push(`{ Name m${k}_0; Value { Term { Type Global; [ zz_nada[$zz_n = 0, $zz_hay${k} = 0] ]; In ${R}; } } }`); op.push(`Print[ m${k}_0, OnRegion ${R}, Format Table, File "m${k}.txt", LastTimeStepOnly ];`); } q.push(`{ Name m${k}; Value { ${tr.join(' ')} } }`); op.push(`Print[ m${k}, OnElementsOf Region[{${m.l.map((y) => reg(y.r).g).join(', ')}}], Format Table, ${adentro(m.l) ? FIJO : ''}File "m${k}.txt", LastTimeStepOnly, Store${Z}InRegister ${20 + 3 * k}, ${c3.slice(0, esp).map((c, i) => `Store${Z}${C3[i]}inRegister ${21 + 3 * k + i}`).join(', ')} ];`); m.reg = 20 + 3 * k; }
    }
    const cs = (e) => (e.s ? [e.s] : e.v), n = cs(r.l[0].e).length;
    if (r.mapa) {
      const junto = r.geo && r.vec, k = junto ? 1 : n;
      for (let j = 0; j < k; j++) { const nm = `r${i + 1}${k > 1 ? `_${j + 1}` : ''}`, t = k > 1 ? rotJ(j) : rot; q.push(`{ Name ${nm}; Value { ${r.l.map((y) => { const c = cs(y.e).map(f), T = (s, g) => `Term { [ ${s} ]; In ${g}; Jacobian ${J(y.r)}; }`; if (!junto) return porPartes([c[j]], y.r, x).map(([g, [e]]) => T(pr(e, cx), g)).join(' ');
        return porPartes([0, 1, 2].map((z) => c[z] ?? CERO), y.r, x).map(([g, v]) => T(`Vector[${v.map((e) => pr(e, cx)).join(', ')}]`, g)).join(' '); }).join(' ')} } }`); op.push(`Print[ ${nm}, OnElementsOf Region[{${r.l.map((y) => reg(y.r).g).join(', ')}}], ${adentro(r.l) ? HONDO : ''}File "${nm}.pos", Name "${t}${ud}" ];`); vistas.push({ nm, deforma: r.deforma, vec: junto }); archivos.push(`${nm}.pos`); if (adentro(r.l)) op.push(`${HONDO}Print[ ${nm}, OnElementsOf Region[{${r.l.map((y) => reg(y.r).g).join(', ')}}], ${HONDO}Format Table, File "${nm}_linea.txt", LastTimeStepOnly ];`); }
    } else cs(r.l[0].e).forEach((e, j) => { // un número: con lo que se midió antes
      if (e.z && n > 1) return; const nm = `r${i + 1}${n > 1 ? `_${j + 1}` : ''}`, R = `Sop_${[...r.usa][0].id}`; q.push(`{ Name ${nm}; Value { Term { Type Global; [ ${pr(f(e), cx).replace(/\$m(\d+)/g, (z, y) => { const m = ms.get(Number(y)); return m.fino ?? (m.reg ? `#${m.reg}` : z); })} ]; In ${R}; } } }`);
      const lleva = (z) => ` SendToServer "${K('Resultados')}/${String(++nr).padStart(2, '0')} ${n < 2 ? rot : r.geo ? `${rot}, ${c3[j]}` : rotJ(j)}${z}${ud}"{0} ];`, esCx = cx && (complejo(e) || usa([e]).some(([u, y]) => u.cx && !y));
      if (!hayM) salidas.push({ nm, i, j: n > 1 ? j : null, d: e.d, unidad: r.un.n, factor: r.un.f, ...(esCx ? { cx: true } : {}) }); // en Modes un número es solo el del último modo
      op.push(`Print[ ${nm}, OnRegion ${R}, Format Table, File "${nm}.txt", LastTimeStepOnly${esCx ? ' ];' : `,${lleva('')}`}`);
      if (e.k === 'M' && e.m.reg) for (const [j, c] of c3.slice(0, esp).entries()) { q.push(`{ Name ${nm}${c}; Value { Term { Type Global; [ 1000*${e.m.fino ? `Comp${C3[j]}[$zz_en${e.m.id}]` : `#${e.m.reg + 1 + j}`} ]; In ${R}; } } }`); op.push(`Print[ ${nm}${c}, OnRegion ${R}, Format Table, File "${nm}${c}.txt", LastTimeStepOnly, SendToServer "${K('Resultados')}/${String(++nr).padStart(2, '0')} ${rot}, ${c} [mm]"{0} ];`); archivos.push(`${nm}${c}.txt`); if (!hayM) salidas.push({ nm: `${nm}${c}`, i, j: null, eje: c, d: dM, unidad: 'mm', factor: 1e-3 }); } // dónde está el máximo
      if (esCx) for (const [z, y] of [['Re', 'parte real'], ['Im', 'parte imaginaria']]) { q.push(`{ Name ${nm}${z}; Value { Term { Type Global; [ ${z}[${pr(f(e), cx)}] ]; In ${R}; } } }`); op.push(`Print[ ${nm}${z}, OnRegion ${R}, Format Table, File "${nm}${z}.txt", LastTimeStepOnly,${lleva(`, ${K(y)}`)}`); }
      archivos.push(`${nm}.txt`);
    });
  });
  if (itera) { const x = sis.at(-1), { q, op } = PP.get(x), R = `Sop_${[...x.inc][0].id}`; for (const [n, v, t] of [['vueltas', '$vueltas', 'Vueltas'], ['fallas', '$fallas', 'Veces que no convergió, debe ser 0']]) { q.push(`{ Name ${n}; Value { Term { Type Global; [ ${v} ]; In ${R}; } } }`); op.push(`Print[ ${n}, OnRegion ${R}, Format Table, File "${n}.txt", LastTimeStepOnly, SendToServer "${K('Comprobación')}/${K(t)}"{0} ];`); archivos.push(`${n}.txt`); salidas.push({ nm: n, prop: n === 'vueltas' ? 'iterations' : 'fallas', factor: 1 }); } }
  if (hayM) { // las frecuencias propias: una por modo
    const x = sis[0], { q, op } = PP.get(x), R = `Sop_${[...x.inc][0].id}`; q.push(`{ Name frec; Value { Term { Type Global; [ $EigenvalueReal/(2*Pi) ]; In ${R}; } } }`);
    for (let i = 0; i < M.raiz.n; i++) salidas.push({ nm: `frec${i + 1}`, prop: 'freq', d: U.powDim(dS, -1), unidad: 'Hz', factor: 1 }), op.push(`Print[ frec, OnRegion ${R}, Format Table, File "frec${i + 1}.txt", TimeStep {${i}}, SendToServer "${K('Resultados')}/${String(++nr).padStart(2, '0')} ${K('Frecuencia del modo')} ${i + 1} [Hz]"{0} ];`);
  }
  if (rec.size) {
    const un = (l) => `Region[{${[...l].join(', ')}}]`, G = o.indexOf('Group {'), todos = new Set([...rec.values()].flatMap((m) => [...m.keys()])), cola = [`{ Name ${MEDIO}; Type Local; NameOfSpace H_${MEDIO}; }`], ec = [];
    const gr = [`  Con_${MEDIO} = ${un(todos)}; // ${K('el flujo de cada elemento, sacado del equilibrio: el momento de una viga sin escalones')}`];
    C.push(`{ Name C_${MEDIO}; Case { { Region Con_${MEDIO}; Value 1; } } }`);
    FS.push(`{ Name H_${MEDIO}; Type Form0; BasisFunction { { Name s2; NameOfCoef u2; Function BF_Node_2E; Support Con_${MEDIO}; Entity EdgesOf[All]; } } Constraint { { NameOfCoef u2; EntityType EdgesOf; NameOfConstraint C_${MEDIO}; } } }`);
    LEG.forEach((p, k) => ft.push([`zz_P${k}[]`, p + ';'].join(' = ')));
    ft.push(['zz_flujo[]', `$1+ElementVol[]/2*(${GRADOS.map((k) => (k ? `$${k + 2}*(zz_P${k + 1}[$10]-zz_P${k - 1}[$10])` : '$2*($10+1)')).join('+')});`].join(' = ')); // el flujo al comienzo más la integral de la carga: S = Σ (2k+1) S_k P_k
    ft.push(['zz_pendiente[]', '(Fabs[$2]>1e-9*$3?$1/$2:$4);'].join(' = ')); // donde la rigidez se anula, la pendiente de GetDP
    for (const [z, m] of rec) {
      const n = ajuste(z), av = S(AVANCE), P = GRADOS.map((k) => (k ? S(`zz_P${k}[${AVANCE}]`) : UNO)), ter = [...new Set([...m.values()].flatMap((q) => q.ter))], mia = J(z.regs[0]);
      gr.push(`  Con_${n} = ${un(m.keys())};`);
      for (const k of ['a', ...GRADOS, 'd']) {
        const q = `{${n}_${k}}`; FS.push(`{ Name H_${n}_${k}; Type Form0; BasisFunction { { Name sv; NameOfCoef uv; Function BF_Volume; Support Con_${n}; Entity VolumesOf[All]; } } }`); cola.push(`{ Name ${n}_${k}; Type Local; NameOfSpace H_${n}_${k}; }`);
        ec.push(`Integral { [ Dof${q}, ${q} ]; In Con_${n}; Jacobian ${mia}; Integration Ig; }`);
        if (k === 'd') { const por1 = new Map(); for (const [id, y] of m) { const s = pr(y.D, false); if (!por1.has(s)) por1.set(s, []); por1.get(s).push(id); } for (const [s, ids] of por1) ec.push(`Integral { [ -Fabs[${s}], ${q} ]; In ${un(ids)}; Jacobian ${mia}; Integration Ig; }`); continue; } // la rigidez media
        for (const t of ter) { // los mismos términos de la ecuación, con la prueba cambiada
          if (k !== 'a' && t.w.op === 'g') continue; const v = t.l ? por(t.c, t.l) : t.c, ids = [].concat(reg(t.p.r).id).filter((y) => m.get(y)?.ter.includes(t));
          const e = t.w.op === 'g' ? por(S(`Comp${C3[t.w.j]}[Tangent[]]`), v) : k === 'a' ? por(S('ElementVol[]'), N(0.5), { ...suma(av, N(-1)), d: undefined }, v) : por(P[k], v);
          ec.push(`Integral { [ -(${pr(e, false)}), ${q} ]; In ${un(ids)}; Jacobian ${mia}; Integration Ig; }`);
        }
      }
    }
    o.splice(G + 1, 0, ...gr);
    // ¿Alcanza el grado 7? Se mira lo que le falta a S con puntos distintos de los que la calcularon: 19 de Gauss, y 17 parejos con los extremos y el centro.
    // Es un indicador, como parte del mayor flujo. No mide el error de toda la solución.
    let nz = medidas.length; for (const [z, m] of rec) {
      const n = ajuste(z), { q, op } = PP.get(z.sis), R = `Sop_${z.id}`, mia = J(z.regs[0]), por1 = new Map(); for (const [id, y] of m) { const k = y.ter.map((t) => `${clave(t.c)}|${t.w.op}${t.w.j ?? ''}|${t.l ? clave(t.l) : ''}`).join(' '); if (!por1.has(k)) por1.set(k, { ...y, ids: [] }); por1.get(k).ids.push(id); }
      const tamano = (e) => (e.k === '+' ? `(${e.a.map(tamano).join(' + ')})` : e.k === '*' ? e.a.map(tamano).join('*') : e.k === 'l' && e.op === 'g' ? `(Fabs[${pr(e, false)}] + 1e-3*Fabs[{${comp(e).s}}]/ElementVol[])` : `Fabs[${pr(e, false)}]`); // el de cada sumando, aunque el total se anule. Una pendiente es una resta de dos valores: su redondeo va con ellos
      const falta = [], picos = [], tam = [], sumas = []; for (const { ter, ids } of por1.values()) { const f = ter.filter((t) => t.w.op === 'v').map((t) => (t.l ? por(t.c, t.l) : t.c)), s = f.map((e) => pr(e, false)); const resto = `${s.length ? s.join(' + ') : '0'} - (${GRADOS.map((k) => `${2 * k + 1}*{${n}_${k}}*zz_P${k}[${AVANCE}]`).join(' + ')})`; falta.push(`Integral { [ ElementVol[]*SquNorm[${resto}] ]; In ${un(ids)}; Jacobian ${mia}; Integration Iv; }`); picos.push(`Term { [ ElementVol[]/16*Fabs[${resto}] ]; In ${un(ids)}; Jacobian ${mia}; }`); if (s.length) sumas.push(`Term { [ 1e-9*ElementVol[]*(${f.map(tamano).join(' + ')}) ]; In ${un(ids)}; Jacobian ${mia}; }`); } // sumas: dos cargas que se anulan dejan un resto de redondeo, y no es un error
      tam.push(`Term { [ Fabs[zz_flujo[${['a', ...GRADOS].map((k) => `{${n}_${k}}`).join(', ')}, ${AVANCE}]] + ElementVol[]*Fabs[{${n}_0}] ]; In Con_${n}; Jacobian ${mia}; }`, ...sumas);
      const reg0 = [1, 2, 3].map((k) => 20 + 3 * (nz + k)); nz += 3; const peor = `(Sqrt[#${reg0[0]}] > #${reg0[2]} ? Sqrt[#${reg0[0]}] : #${reg0[2]})`; q.push(`{ Name ${n}_falta; Value { ${falta.join(' ')} } }`, `{ Name ${n}_pico; Value { ${picos.join(' ')} } }`, `{ Name ${n}_tam; Value { ${tam.join(' ')} } }`, `{ Name ${n}_error; Value { Term { Type Global; [ (#${reg0[1]} > 0 ? ${peor}/#${reg0[1]} : ${peor} > 0 ? 1 : 0) ]; In ${R}; } } }`); // sin flujo pero con carga perdida: 1
      [['falta', ''], ['tam', FIJO], ['pico', 'Depth 5, ']].forEach(([k, h], j) => op.push(`Print[ ${n}_${k}, OnElementsOf Con_${n}, Format Table, ${h}File "${n}_${k}.txt", LastTimeStepOnly, StoreMaxInRegister ${reg0[j]} ];`));
      op.push(`Print[ ${n}_error, OnRegion ${R}, Format Table, File "${n}_error.txt", LastTimeStepOnly, SendToServer "${K('Comprobación')}/${K('Lo que falta de la carga dentro de un elemento, debe ser casi 0')}"{0} ];`); salidas.push({ nm: `${n}_error`, prop: 'ajuste', factor: 1 });
    }
    const usa = new Set(); for (const z of rec.keys()) for (const l of eqs[eqs.findIndex((y) => y.startsWith(`{ Name E${z.sis.i};`)) + 1].match(/\{ Name [^}]*\}/g)) usa.add(l);
    for (const x of sis) { const i = eqs.findIndex((y) => y.startsWith(`{ Name E${x.i};`)) + 1; eqs[i] = eqs[i].replace(/ \}$/, ` ${cola.join(' ')} }`); eqs.splice(i + 2, 0, `    Integral { [ 0*Dof{${MEDIO}}, {${MEDIO}} ]; In Con_${MEDIO}; Jacobian JL; Integration Ig; }`); }
    eqs.push('{ Name E_zz; Type FemEquation;', `  Quantity { ${[...usa, ...cola].join(' ')} }`, '  Equation {', ...ec.map((y) => '    ' + y), '  }', '}');
    R1[1] = R1[1].replace(/ \}$/, ' { Name S_zz; NameOfFormulation E_zz; } }'); R1.splice(-2, 0, '    Generate[S_zz]; Solve[S_zz]; SaveSolution[S_zz];');
  }
  const usados = [...PP].filter(([, p]) => p.op.length);
  for (const [, p] of usados) p.op = p.op.map((y) => y.replace(new RegExp('^' + HONDO), '').replace(HONDO, hondo)); // el .pos subdividido no dice de qué línea es cada pedazo: la app lee la tabla
  sec('Function', [...ft, ...finos, ...(lit.function ?? [])]);
  sec('Constraint', [...C, ...(lit.constraint ?? [])]);
  sec('Jacobian', [`{ Name JV; Case { ${JC.join(' ')} } }`, '{ Name JS; Case { { Region All; Jacobian Sur; } } }', '{ Name JL; Case { { Region All; Jacobian Lin; } } }']);
  sec('Integration', [`{ Name Ig; Case { { Type Gauss; Case { { GeoElement Point; NumberOfPoints 1; } { GeoElement Line; NumberOfPoints 10; } { GeoElement Triangle; NumberOfPoints 7; } { GeoElement Quadrangle; NumberOfPoints 7; } { GeoElement Tetrahedron; NumberOfPoints 15; } } } } }`, ...(rec.size ? ['{ Name Iv; Case { { Type Gauss; Case { { GeoElement Line; NumberOfPoints 19; } } } } }'] : [])]);
  sec('FunctionSpace', FS); sec('Formulation', eqs); sec('Resolution', [...R1, ...R2]);
  sec('PostProcessing', usados.flatMap(([x, p], i) => [`{ Name P${x.i}; NameOfFormulation E${x.i}; Quantity {`, ...p.q.map((y) => '  ' + y), ...(i === 0 ? lit.quantity ?? [] : []), '} }']));
  sec('PostOperation', usados.flatMap(([x, p], i) => [`{ Name Ver${x.i}; NameOfPostProcessing P${x.i}; Operation {`, ...p.op.map((y) => '  ' + y), ...(i === usados.length - 1 ? [...(lit.operation ?? []), ...(alFinal?.(vistas) ?? [])] : []), '} }']));
  return { pro: [...o, ...(lit.final ?? []), ''].join('\n'), ver: usados.map(([x]) => `Ver${x.i}`), vistas, archivos, salidas };
}
