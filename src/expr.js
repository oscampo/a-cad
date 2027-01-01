// Evaluador de expresiones matematicas para las cotas ("3π/4", "10*sin(30)", "10+1/3"). Sin eval.
// Devuelve { value, rad }: rad indica que el valor viene de π (esta en radianes), para que una cota angular
// lo convierta a grados. sin/cos/tan toman grados, salvo que su argumento contenga π (entonces radianes).
// Variables: las cotas con nombre (D1, A1, R2, O3 o el que les des) se pueden usar en las formulas: vars = { nombre: { v, r } }.
// Un angulo vale su medida en radianes (r = true), igual que π: sin(A1) funciona y R*A1 es la longitud de arco.

import { casoDe, atributosDe } from './femlista.js';
import { parseUnit, sameDim, mulDim, powDim, unitMsg, setUnitSystem, setDrawUnit, unitsPerM, docUnitsHook, autoUnit, userUnitNames, unitsVersion } from './units.js';
import { solveEqs } from './nsolve.js';
import { dataRead, dataWrite, dataName, valueText, isEntered, isSimEnding, soundPlay, exportVar } from './datastore.js';
import { GREEK, GREEK_UP, addCalcFns } from './asciimath.js';
import { nameToId } from './names.js';
import { gridOf, cellsToValue, needSimple, stackGrids, transposeGrid, sizeOfGrid } from './cells.js';
import { setDecimal, decimalMode, elemChar, rowChar, argChar, argText, localNum, setSci } from './locale.js';

const TAU_DEG = 180 / Math.PI;
// Funcion Gamma de Euler para reales: exacta (producto) en los enteros 1..171, Lanczos (g=7, 9 terminos) en el resto y reflexion para x<0.5.
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function gammaFn(x) {
  if (!Number.isFinite(x)) throw new Error('gamma(x): x debe ser un número finito');
  if (Number.isInteger(x)) {
    if (x <= 0) throw new Error('gamma(x): no está definida en 0 ni en los enteros negativos');
    if (x > 171) throw new Error('gamma(x): el resultado es demasiado grande (x hasta 171)');
    let f = 1; for (let k = 2; k < x; k++) f *= k;
    return f;
  }
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaFn(1 - x));
  if (x > 171.7) throw new Error('gamma(x): el resultado es demasiado grande (x hasta 171.6)');
  const y = x - 1, t = y + 7.5;
  let a = LANCZOS[0];
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (y + i);
  const r = Math.sqrt(2 * Math.PI) * Math.pow(t, y + 0.5) * Math.exp(-t) * a;
  if (!Number.isFinite(r)) throw new Error('gamma(x): el resultado es demasiado grande (x hasta 171.6)');
  return r;
}
const FUNCS = {
  sin: (x, r) => Math.sin(r ? x : x / TAU_DEG), sen: (x, r) => Math.sin(r ? x : x / TAU_DEG),
  cos: (x, r) => Math.cos(r ? x : x / TAU_DEG), tan: (x, r) => Math.tan(r ? x : x / TAU_DEG),
  asin: (x, r, rm) => (rm ? Math.asin(x) : Math.asin(x) * TAU_DEG), acos: (x, r, rm) => (rm ? Math.acos(x) : Math.acos(x) * TAU_DEG), atan: (x, r, rm) => (rm ? Math.atan(x) : Math.atan(x) * TAU_DEG),
  sqrt: Math.sqrt, raiz: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10, log10: Math.log10,
  // trigonometria extra: sec, csc y cot siguen la regla de sin/cos/tan; las hiperbolicas no llevan angulos
  sec: (x, r) => 1 / Math.cos(r ? x : x / TAU_DEG), csc: (x, r) => 1 / Math.sin(r ? x : x / TAU_DEG), cot: (x, r) => 1 / Math.tan(r ? x : x / TAU_DEG),
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh,
  deg: (x) => x * TAU_DEG, rad: (x) => x / TAU_DEG, // de radianes a grados y de grados a radianes
  // redondeo
  floor: Math.floor, piso: Math.floor, ceil: Math.ceil, techo: Math.ceil, trunc: Math.trunc, sign: Math.sign, signo: Math.sign,
  // numeros complejos (con un numero real: real(x) = x, imag(x) = 0, conj(x) = x, angle(x) = 0 o 180°)
  real: (x) => x, imag: () => 0, conj: (x) => x, angle: (x, r, rm) => (x < 0 ? (rm ? Math.PI : 180) : 0),
  // como en MATLAB: fix (hacia el cero), log2, factorial; las trigonometricas en grados valen igual en cualquier modo de angulos
  fix: Math.trunc, log2: Math.log2,
  gamma: (x) => gammaFn(x),
  factorial: (x) => { if (!Number.isInteger(x) || x < 0 || x > 170) throw new Error('factorial(n): n debe ser un entero de 0 a 170'); let f = 1; for (let k = 2; k <= x; k++) f *= k; return f; },
  sind: (x) => Math.sin(x / TAU_DEG), cosd: (x) => Math.cos(x / TAU_DEG), tand: (x) => Math.tan(x / TAU_DEG),
  asind: (x) => Math.asin(x) * TAU_DEG, acosd: (x) => Math.acos(x) * TAU_DEG, atand: (x) => Math.atan(x) * TAU_DEG,
};
const KEEP_U = new Set(['abs', 'floor', 'piso', 'ceil', 'techo', 'trunc', 'real', 'imag', 'conj', 'fix']); // con unidades, conservan las del argumento
const KEEP_RAD = new Set(['sqrt', 'raiz', 'abs', 'floor', 'piso', 'ceil', 'techo', 'trunc']); // conservan la marca de radianes del argumento
const MAKE_RAD = new Set(['rad']); // su resultado es un angulo en radianes
const CONSTS = { pi: Math.PI, π: Math.PI, e: Math.E };

// Funciones de varios valores (se separan con «;» o con «, »; «2,5» es un solo numero con coma decimal).
// r: el resultado viene de radianes si algun valor viene de radianes.
const anyR = (A) => A.some((a) => a.r);
const rnd = (x, n) => { const f = 10 ** n; return (Math.sign(x) * Math.round(Math.abs(x) * f * (1 + 1e-12))) / f; }; // 2.675 -> 2.68 (la mitad se aleja del cero)
const MULTI = {
  min: { n: [2], f: (A) => ({ v: Math.min(...A.map((a) => a.v)), r: anyR(A) }) },
  max: { n: [2], f: (A) => ({ v: Math.max(...A.map((a) => a.v)), r: anyR(A) }) },
  clamp: { n: [3, 3], f: (A) => ({ v: Math.min(Math.max(A[0].v, Math.min(A[1].v, A[2].v)), Math.max(A[1].v, A[2].v)), r: anyR(A) }) }, // clamp(x; minimo; maximo)
  hypot: { n: [2], f: (A) => ({ v: Math.hypot(...A.map((a) => a.v)), r: anyR(A) }) },
  atan2: { n: [2, 2], f: (A, rm) => { const v = Math.atan2(A[0].v, A[1].v); return { v: rm ? v : v * TAU_DEG, r: false }; } }, // atan2(y; x), en grados
  mod: { n: [2, 2], f: (A) => { if (A[1].v === 0) throw rt('División entre cero'); return { v: A[0].v - A[1].v * Math.floor(A[0].v / A[1].v), r: anyR(A) }; } }, // el resultado lleva el signo del divisor
  round: { n: [1, 2], f: (A) => { const d = A.length > 1 ? A[1].v : 0; if (!Number.isInteger(d) || d < 0 || d > 12) throw new Error('round(x; n): n debe ser un entero de 0 a 12'); return { v: rnd(A[0].v, d), r: A[0].r }; } },
};
MULTI.redondear = MULTI.round;
const intOf = (a, fn, what) => { if (!Number.isInteger(a.v)) throw new Error(`${fn}: ${what} debe ser un entero`); return a.v; };
const gcd2 = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
Object.assign(MULTI, {
  rem: { n: [2, 2], f: (A) => { if (A[1].v === 0) throw rt('División entre cero'); return { v: A[0].v - A[1].v * Math.trunc(A[0].v / A[1].v), r: anyR(A) }; } }, // el resto lleva el signo del dividendo (mod, el del divisor)
  gcd: { n: [2, 2], f: (A) => ({ v: gcd2(intOf(A[0], 'gcd(a, b)', 'a'), intOf(A[1], 'gcd(a, b)', 'b')), r: false }) },
  lcm: { n: [2, 2], f: (A) => { const a = intOf(A[0], 'lcm(a, b)', 'a'), b = intOf(A[1], 'lcm(a, b)', 'b'); return { v: a && b ? Math.abs(a * b) / gcd2(a, b) : 0, r: false }; } },
  nchoosek: { n: [2, 2], f: (A) => { const n = intOf(A[0], 'nchoosek(n, k)', 'n'), k = intOf(A[1], 'nchoosek(n, k)', 'k'); if (k < 0 || n < 0 || k > n) throw new Error('nchoosek(n, k): hace falta 0 ≤ k ≤ n'); let c = 1; for (let i = 1; i <= Math.min(k, n - k); i++) c = (c * (n - Math.min(k, n - k) + i)) / i; return { v: Math.round(c), r: false }; } },
  nthroot: { n: [2, 2], f: (A) => { const x = A[0].v, n = A[1].v; if (!Number.isInteger(n) || n === 0) throw new Error('nthroot(x, n): n debe ser un entero distinto de 0'); if (x < 0 && n % 2 === 0) throw rt('nthroot(x, n): con x negativo, n debe ser impar (para un complejo usa x^(1/n))'); return { v: Math.sign(x) * Math.abs(x) ** (1 / n), r: false }; } },
});
const LAZY = new Set(['if', 'si', 'fzero', 'seq', 'for', 'while', 'integral', 'ode', 'odesolve', 'deriv', 'sumatoria', 'productoria', 'wfile', 'rfile', 'break', 'continue', 'return', 'entered']); // break, continue y return: senales de los programas (ver lazyFor) // wfile/rfile: el nombre del archivo no se evalua (ver lazyWfile) // fzero(ecuacion; x; inicial): la ecuacion se calcula muchas veces (ver lazyFzero) // if(condicion; si_verdadero; si_falso), o si(...) como alias: solo se evalua la rama elegida
// Funciones de vectores y matrices (reciben un vector o una matriz): inv, det; resumenes (sobre todos los elementos): sum, prod, mean, median, std, variance, norm, len;
// forma: rows, cols, trace, diag, eye(n); acumuladas: cumsum, cumprod; entre dos vectores: dot, cross. min(x) y max(x) con un solo vector tambien resumen.
const MATFN = new Set(['inv', 'det', 'sum', 'prod', 'mean', 'median', 'std', 'variance', 'norm', 'len', 'rows', 'cols', 'trace', 'diag', 'eye', 'cumsum', 'cumprod', 'dot', 'cross']);
// error de calculo (division entre cero, raiz negativa): una rama de if() que no se elige no lo propaga
const rt = (m) => { const e = new Error(m); e.rt = true; return e; };

// Nombres que no puede llevar una cota: funciones y constantes del evaluador.
// «j» (solo en esa minuscula exacta) es la unidad imaginaria: no puede ser un nombre. «t», «α», «θ» y «ω» estuvieron reservadas para el
// tiempo y los calculos dinamicos, pero eso impedia usarlas en los textos («A::[1,-sin(t)]», «f(θ):…»): ahora son nombres libres, como x e y.
// «t» sigue siendo el tiempo dentro de los actuadores y de las graficas que simulan (ahi el tiempo manda sobre una t de los textos).
export const TIME_VAR = 't';
export const FUTURE_VARS = new Set(['j']);
export const LOGIC_WORDS = ['and', 'or', 'not', 'xor']; // operadores logicos: solo en esa minuscula exacta
const LOGIC_BS = { and: 'and', wedge: 'and', land: 'and', or: 'or', vee: 'or', lor: 'or', not: 'not', neg: 'not', lnot: 'not', xor: 'xor', oplus: 'xor' }; // con barra: «\and», «\wedge», «\lor»…
export const isReservedName = (n) => { const l = String(n).toLowerCase(); if (l === 'time') return false; /* time() es blanda: una variable «time» gana */ return FUTURE_VARS.has(n) || LOGIC_WORDS.includes(n) || l in FUNCS || l in MULTI || l in CONSTS || LAZY.has(l) || MATFN.has(l) || l in NF || l in SFL || l === 'log10' || l === 'clear' || l === 'all' || l === 'solve'; };
export const reservedWhy = (n) => (LOGIC_WORDS.includes(n) ? `«${n}» es un operador lógico (and, or, not, xor)` : n === TIME_VAR ? `«${n}» está reservada para el tiempo` : n === 'j' ? '«j» es la unidad imaginaria (3+4j)' : FUTURE_VARS.has(n) ? `«${n}» está reservada para uso futuro` : String(n).toLowerCase() === 'all' ? `«${n}» está reservada para clear(all)` : `«${n}» es una función o constante`);
export const NAME_RE = /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*$/;
const ID_RE = /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*/;
// Variables de texto con subindice: «var_(texto-del-subindice)». El subindice es texto libre (sin parentesis ni llaves); espacios sobrantes no cuentan.
// Nombre con subindice o indice entre parentesis: «C_(surf)», «b_(14 - i)», y con parentesis dentro: «b_(k + 7*(j - 1))» (se cuentan).
const SUB_HEAD = /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*?'*_\(/;
// Desde k (justo despues de un «(»): donde termina el parentesis que lo cierra (indice siguiente), o -1 (sin cerrar, salto de linea o llaves)
function closeParen(s, k) { let d = 1; for (let q = k; q < s.length; q++) { const c = s[q]; if (c === '\n' || c === '{' || c === '}') return -1; if (c === '(') d++; else if (c === ')' && !--d) return q + 1; } return -1; }
// Nombre con subindice entre llaves, «masa_{total}», «σ_{max}», «T_{a b}»: SIEMPRE parte del nombre (la variable «masa sub total»), nunca una
// posicion. La posicion es «x_(2)» (con parentesis). Una letra o cifras solas («x_{2}», «σ_{y}») son lo mismo que «x_2», «σ_y» (normName).
// Lo mismo con el superindice: «σ^{2}», «T_{a}^{max}», «x^{*}» (llaves = texto, parte del nombre). El exponente es «^(2)» o «^2»: «x^{1}» NO es x elevado a 1, es la variable «x con superindice 1».
const BRACE_RE = { exec: (s) => { const m = /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*?'*(?:_\{[^{}()\n]+\}(?:\^\{[^{}()\n]+\})?|\^\{[^{}()\n]+\})/.exec(s); return m ? [m[0]] : null; } };
const SUB_RE = { exec: (s) => { const h = SUB_HEAD.exec(s); if (!h) return null; const e = closeParen(s, h[0].length); return e > h[0].length + 1 ? [s.slice(0, e)] : null; } };
// Un nombre puede terminar en primas: «Se'», «Se''», «σ'_(a)» (ver primesAt para distinguirlas de una unidad).
export const TEXT_NAME_RE = /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*?'*(?:_\([^(){}\n]+\)|_\{[^{}()\n]+\})?(?:\^\{[^{}()\n]+\})?$/;
// Indices de vectores y matrices con la notacion matematica: «v_2», «v_i» (un indice) y «A_(fila,columna)», «v_(i+1)» (entre parentesis, con formulas).
// Un nombre que existe como variable (p. ej. «k_(total)» o «x_1») es esa variable: solo es un indice si el nombre entero no existe y su base si.
export function indexParts(raw) {
  if (raw.endsWith(')')) { // el «(» que cierra el «)» final: «b_(k + 7*(j - 1))» es b con el indice «k + 7*(j - 1)»
    let d = 0, k = raw.length - 1;
    for (; k >= 0; k--) { if (raw[k] === ')') d++; else if (raw[k] === '(' && !--d) break; }
    if (k > 1 && raw[k - 1] === '_') return { base: raw.slice(0, k - 1), src: raw.slice(k + 1, -1) };
  }
  const j = raw.lastIndexOf('_');
  if (j > 0 && /^[A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]+$/.test(raw.slice(j + 1))) return { base: raw.slice(0, j), src: raw.slice(j + 1) };
  return null;
}
function indexOfVar(raw, vars) {
  const ip = indexParts(raw), x = ip && Object.prototype.hasOwnProperty.call(vars, ip.base) ? vars[ip.base] : null;
  return x && (x.vec || x.mat || x.cells || x.loc || x.strs || x.gen || x.formula) ? ip : null; // formula: «m::[…]», m_(1,2) es un elemento de su valor // gen.list: un spline o un grupo de contorno: s_i es su i-esimo punto, k1_i su i-esimo elemento
}
const splitIdx = (s, mode = decimalMode()) => { // «i, j+1» -> ['i', 'j+1'] (las comas de dentro de parentesis no separan)
  const out = []; let d = 0, cur = '';
  for (const ch of s) {
    if ('([' .includes(ch)) d++; else if (')]'.includes(ch)) d--;
    if (((ch === ',' && mode !== ',') || ch === ';') && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  out.push(cur.trim());
  return out;
};
// «2..4» en un indice (un rango, de menor a mayor) -> ['2', '4']; el «..» de afuera de parentesis y corchetes. null si no es un rango.
// Un vector de indices (A_i con i:[2,5,7]): { list } con enteros desde 1.
const idxList = (m, e, base) => { const f = m.flat(); if (m.length > 1 && m[0].length > 1) throw new Error(`El índice «${e}» de «${base}» es una matriz: usa un vector`); return { list: f.map((t) => { if (!Number.isInteger(Math.round(t * 1e9) / 1e9)) throw new Error(`El índice «${e}» de «${base}» debe tener enteros (hay un ${Math.round(t * 1e6) / 1e6})`); return Math.round(t); }) }; };
const rangeSplit = (s) => {
  let d = 0;
  for (let i = 0; i < s.length - 1; i++) {
    const ch = s[i];
    if ('(['.includes(ch)) d++; else if (')]'.includes(ch)) d--; else if (d === 0 && ch === '.' && s[i + 1] === '.') return [s.slice(0, i).trim(), s.slice(i + 2).trim()];
  }
  return null;
};
// Letras griegas: un nombre se escribe con su letra o con su nombre de AsciiMath y es la misma variable («alpha» y «α», «Delta_1» y
// «Δ_1»): se guarda y se busca con la letra, la misma que se dibuja (phi es ϕ y varphi es φ, como en asciimath.js). «pi» no cambia:
// es la constante (π ya lo es).
const GREEK_CHAR = { ...GREEK, ...GREEK_UP };
export const greekName = (s) => String(s).replace(/^[A-Za-z]+(?=_|'|\^|$)/, (w) => (w !== 'pi' && Object.prototype.hasOwnProperty.call(GREEK_CHAR, w) ? GREEK_CHAR[w] : w));
export const normName = (s) => greekName(String(s).replace(/_\(\s*([^()]*?)\s*\)$/, '_($1)').replace(/_\{\s*([^{}]*?)\s*\}/g, '_{$1}').replace(/\^\{\s*([^{}]*?)\s*\}/g, '^{$1}')); // «x^{2}» es una variable con superindice de texto, nunca una potencia // «x_{i}» es siempre un nombre propio: distinto de «x_i» y de «x_(i)», valga lo que valga i (solo se quitan los espacios de adentro)

// Numeros segun el indicador decimal del dibujo: «.» solo punto; «,» punto o coma (la coma decimal vale tambien dentro de corchetes);
// sin indicador (dibujos anteriores) los dos, y dentro de corchetes solo el punto.
const SCI = '([eE][+-]?\\d+(?![A-Za-z_\\d]))?';
const RE_DOT = new RegExp('^(\\d+(\\.\\d+)?|\\.\\d+)' + SCI), RE_ANY = new RegExp('^(\\d+([.,]\\d+)?|[.,]\\d+)' + SCI);
const numRe = (depth) => { const m = decimalMode(); return m === '.' ? RE_DOT : m === ',' ? RE_ANY : depth > 0 ? RE_DOT : RE_ANY; };
// Primas al final de un nombre («Se'», «Se''»): la comilla que sigue a un nombre es una prima si lo que viene despues no puede empezar
// una unidad («Se'=», «Se'*2», «Se':»); si puede, la ultima comilla es la de la unidad («Se'MPa» es Se en MPa, como siempre).
// «f'(3)» es la funcion f' si ya existe; si no, «'(…)» sigue siendo una unidad entre parentesis. Devuelve cuantas primas son del nombre.
// El atributo con paréntesis de un resultado de femsolve que empieza en s: el más largo, sin contar los espacios
const femAttr = (f, s, todos = false) => {
  let r = null;
  for (const k of Object.keys(f)) { if (!todos && !k.includes('(')) continue; const m = new RegExp('^' + [...k].map((c) => c.replace(/[\\^$.*+?()[\]{}|/]/, '\\$&')).join('\\s*') + '(?![\\p{L}\\p{N}])', 'u').exec(s); if (m && m[0].length > (r?.len ?? 0)) r = { k, len: m[0].length }; }
  return r;
};
const IDX_TAIL = { exec: (s) => { if (s.startsWith('_(')) { const e = closeParen(s, 2); return e > 3 ? [s.slice(0, e)] : null; } return /^_[A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]+/.exec(s); } }; // indice despues de un nombre con subindice: «_(1,2)», «_(i+(1))» o «_k»
function primesAt(src, k, name, vars) {
  let q = 0;
  while (src[k + q] === "'") q++;
  if (!q) return 0;
  const after = /^\s*(.?)/.exec(src.slice(k + q))[1];
  if (!/[A-Za-zµμΩ°%áéíóúñÑ_(]/.test(after)) return q;
  if (after === '(' && vars && Object.prototype.hasOwnProperty.call(vars, normName(name + "'".repeat(q)))) return q;
  return q - 1;
}
// loose: no falla con identificadores desconocidos (para listar las variables de una formula)
function tokenize(src, vars = null, loose = false) {
  const toks = [];
  let i = 0, depth = 0; // depth: corchetes abiertos (dentro de [ ] la coma siempre separa: «[1,2,3]»; la coma decimal solo vale fuera)
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '"' || c === '“' || c === '”') { // cadena: «"texto"» (tambien con las comillas “ ” del teclado del iPad); «""» dentro es una comilla
      let j = i + 1, out = '';
      for (; j < src.length; j++) {
        const q = src[j];
        if (q === '"' && src[j + 1] === '"') { out += '"'; j++; continue; }
        if (q === '"' || q === '”' || q === '“') break;
        out += q;
      }
      if (j >= src.length) { if (loose) { i = src.length; continue; } throw new Error('Falta cerrar una cadena (")'); }
      toks.push({ t: 'str', v: out, i, j: j + 1 }); i = j + 1; continue;
    }
    const last = toks[toks.length - 1], afterValue = !!last && (last.t === 'num' || last.t === 'var' || last.t === 'ufn' || last.t === 'str' || last.t === 'dpt' || (last.t === 'id' && last.v in CONSTS) || (last.t === 'idx') || last.t === 'unit' || (last.t === 'op' && (last.v === ')' || last.v === ']')));
    // separador de argumentos: «;», o una coma tras un valor («max(a, 5)»); «2,5» ya lo tomo el numero como decimal
    if (c === ';' || (c === ',' && afterValue && decimalMode() !== ',')) { // con coma decimal la coma no separa: los argumentos van con «;»
      toks.push({ t: 'sep', c, d: depth, i, j: i + 1 }); i++; continue; }
    if (c === '_' && src[i + 1] === '(' && (last?.fem || (last?.t === 'op' && (last.v === ')' || last.v === ']')))) { // «H(1,1)_(2,1)»: un elemento del resultado de una llamada o de una matriz
      let q = i + 2, d = 1; for (; q < src.length && d; q++) { if (src[q] === '(') d++; else if (src[q] === ')') d--; }
      if (d) throw new Error('Falta cerrar un paréntesis');
      toks.push({ t: 'pidx', src: src.slice(i + 2, q - 1), i, j: q }); i = q; continue;
    }
    { const pm = c === '_' && (last?.fem || (last?.t === 'op' && (last.v === ')' || last.v === ']'))) ? /^_(\d+)(?![\w.])/.exec(src.slice(i)) : null; // «(A/2)_1»: como «(A/2)_(1)»
      if (pm) { toks.push({ t: 'pidx', src: pm[1], i, j: i + pm[0].length }); i += pm[0].length; continue; } }
    if (c === '.' && last?.t === 'idx' && vars?.[last.base]?.gen?.fem) { // «S_(2).u(B)», de una lista de soluciones
      const g = vars[last.base].gen, at = femAttr(atributosDe(g), src.slice(i + 1), true);
      if (at) { toks.push({ t: 'pattr', v: at.k, fem: true, i, j: i + 1 + at.len }); i += 1 + at.len; continue; }
      const n = /^[\p{L}\p{N}_{}]*/u.exec(src.slice(i + 1))[0], u = g.items.find(Boolean); sinMapa(u, `${last.base}_(${last.src})`, n);
      throw new Error(`«${last.base}_(${last.src})» no tiene «${n}» (atributos: ${Object.keys(u?.gen.f ?? {}).join(', ')})`);
    }
    if (c === '.' && last && ((last.t === 'op' && last.v === ')') || last.t === 'pattr' || (loose && !vars && last.t === 'var' && last.v.includes('.')) || (last.t === 'idx' && vars?.[last.base]?.gen?.k === 'obl') || (last.t === 'var' && vars && Object.prototype.hasOwnProperty.call(vars, last.v) && !vars[last.v]?.fn && /^\.[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*\(/.test(src.slice(i))))) { // «Pelota.update(o0; 0.5).p»: un atributo del objeto que devolvio la llamada (y «.q.k» encadenado); «o0.update(0.5)» y «….update(0.5)»: un metodo
      const am = /^\.([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)(?![A-Za-z0-9_])/.exec(src.slice(i));
      if (am) { toks.push({ t: 'pattr', v: am[1], call: src[i + am[0].length] === '(', i, j: i + am[0].length }); i += am[0].length; continue; }
    }
    if (c === '|' && depth > 0 && decimalMode() === ',') { toks.push({ t: 'sep', c, d: depth, i, j: i + 1 }); i++; continue; } // con coma decimal, «|» separa las filas de una matriz
    if (c === "'") { // unidad: «250'N», «3'(m/s)», «20'°»
      const um = /^'\s*(\([^()]*\)|[A-Za-zµμΩ°%áéíóúñÑ_][A-Za-zµμΩ°%áéíóúñÑ_0-9]*[²³]?)/.exec(src.slice(i));
      if (!um) { // «x(t)''»: la prima despues del parentesis es una unidad (x(t)'m es x(t) en metros); la derivada lleva la prima antes: x''(t)
        const call = /([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)\s*\(\s*([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)\s*\)\s*$/.exec(src.slice(0, i)), pr = /^'+/.exec(src.slice(i))[0];
        throw new Error("Después de «'» va una unidad, p. ej. 250'N o 3'(m/s)" + (call ? `. La derivada se escribe con la prima antes del paréntesis: ${call[1]}${pr}(${call[2]})` : ''));
      }
      let u;
      try { u = parseUnit(um[1].replace(/^\((.*)\)$/, '$1')); } catch (e) { if (!loose) throw e; u = { f: 1 }; }
      toks.push({ t: 'unit', u, i, j: i + um[0].length }); i += um[0].length; continue;
    }
    if (c === '∧' || c === '∨' || c === '¬' || c === '⊕') { toks.push({ t: 'lg', v: c === '∧' ? 'and' : c === '∨' ? 'or' : c === '⊕' ? 'xor' : 'not', i, j: i + 1 }); i++; continue; } // ∧ ∨ ¬ ⊕ = and or not xor
    const cm = /^(<=|>=|==|!=|~~|<|>|≤|≥|≠|≈)/.exec(src.slice(i));
    if (cm) { toks.push({ t: 'cmp', v: { '≤': '<=', '≥': '>=', '≠': '!=', '~~': '≈' }[cm[0]] || cm[0], i, j: i + cm[0].length }); i += cm[0].length; continue; } // ≈ (o ~~): casi igual
    // Notacion cientifica: 2.5e6, 3e-4, 1E3 («e» y «E» no pueden ser nombres de variable: son la constante e). «2E3» es 2000 aunque
    // exista una variable E3: para multiplicar, «2*E3».
    let m = numRe(depth).exec(src.slice(i));
    if (m) {
      const L = m[0].length, sx = src[i + L];
      if ((sx === 'i' || sx === 'j') && !/[A-Za-z0-9_α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ']/.test(src[i + L + 1] || '')) { toks.push({ t: 'num', v: 0, im: Number(m[0].replace(',', '.')), i, j: i + L + 1 }); i += L + 1; continue; } // «3j», «2.5i»: un imaginario
      toks.push({ t: 'num', v: Number(m[0].replace(',', '.')), i, j: i + L }); i += L; continue;
    }
    if (c === '√') { toks.push({ t: 'sqrt', i, j: i + 1 }); i++; continue; }
    if (c === 'π') { toks.push({ t: 'id', v: 'π', i, j: i + 1 }); i++; continue; }
    if (/[A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ_]/.test(c) && fileNamePos(toks)) { // el nombre de archivo de rfile(…) o wfile(valor, …): se toma tal cual (como en SMath, no se evalua)
      const fm = /^[^\s,;()"]+/.exec(src.slice(i)), after = /^\s*(.?)/.exec(src.slice(i + fm[0].length))[1];
      if (after === ')' || after === ',' || after === ';') { toks.push({ t: 'var', v: fm[0], file: true, i, j: i + fm[0].length }); i += fm[0].length; continue; }
    }
    m = BRACE_RE.exec(src.slice(i)) || SUB_RE.exec(src.slice(i)) || ID_RE.exec(src.slice(i));
    if (m && (m[0].endsWith(')') || m[0].endsWith('}'))) { const ex = IDX_TAIL.exec(src.slice(i + m[0].length)); if (ex) m = [m[0] + ex[0]]; } // «T_(st)_(1,2)»: el indice de un nombre con subindice
    if (m && !m[0].endsWith(')')) { const q = primesAt(src, i + m[0].length, m[0], vars); if (q) m = [m[0] + "'".repeat(q)]; } // «Se'»: primas del nombre
    if (m) {
      let ix = null;
      const L = m[0].length; // largo escrito (el nombre se normaliza: «a_( b )» es «a_(b)»)
      let raw = normName(m[0]), name = raw.toLowerCase();
      if (m[0] === 'gamma' && src[i + L] === '(' && !vars?.[raw]?.fn) { raw = 'gamma'; name = 'gamma'; } // «gamma(x)» es la funcion Gamma (no la letra γ, que sigue siendo «gamma» solo)
      if (LOGIC_WORDS.includes(raw)) { toks.push({ t: 'lg', v: raw, i, j: i + L }); i += L; continue; } // and, or, not, xor
      // propiedad de un elemento: p12.x, l3.len (nombre + «.» + propiedad)
      // el nombre que el usuario le puso a un punto, grupo o contorno (names.js): vale lo mismo que su id (una cota o una variable con ese nombre gana)
      const eid = vars && Object.prototype.hasOwnProperty.call(vars, raw) ? undefined : nid(raw);
      const propNext = /^\.([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]\w*)/.exec(src.slice(i + L));
      let dm = (/^[A-Za-z]+\d+$/.test(raw) || eid) ? propNext : null; // solo nombres como p12, l3, c1 (o el nombre de un elemento)
      // «S1.v_{B}», «S1.Δθ»: el nombre sigue después de lo leído, así que no es una propiedad (.x, .len): lo lee la regla general de abajo
      if (dm && (/^[α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]/.test(src.slice(i + L + dm[0].length)) || (dm[0].endsWith('_') && /^[{(]/.test(src.slice(i + L + dm[0].length))))) dm = null;
      if (eid && dm && !loose) { raw = eid; name = raw.toLowerCase(); } // «ini.x» se lee como «p3.x»
      else if (eid && !dm && inGenArgs(toks)) { raw = eid; name = raw.toLowerCase(); } // «ini» como valor de una funcion o de typeof: el elemento
      if (dm) {
        const full = raw + '.' + dm[1], flen = L + dm[0].length; // flen: lo escrito (el nombre del usuario puede ser mas largo o mas corto que el id)
        if (loose || (vars && Object.prototype.hasOwnProperty.call(vars, full))) { const isFn = !loose && vars[full]?.fn, mp = isFn ? { name: full, ext: 0 } : memberProp(full, src, i + flen, vars, loose), n = flen + mp.ext; toks.push({ t: isFn ? 'ufn' : 'var', v: mp.name, i, j: i + n }); i += n; continue; } // «Vec3.modulo(self)»: una clase cuyo nombre parece el de un elemento (letras y cifras) llama a su metodo, no lee una propiedad
        if (!(vars && Object.prototype.hasOwnProperty.call(vars, raw))) throw new Error(`No reconozco «${full}» (propiedades: p1.x, p1.y, l1.len, l1.ang, c1.r, c1.d)`);
      }
      // un resultado de femsolve que se pidió con una fórmula: «S.u(B)», «S.max(vm)», «S.σ(T)_(1)»; se lee como está en la lista de FEModel
      if (src[i + L] === '.' && vars?.[raw]?.gen?.numeric) {
        const m2 = femAttr(vars[raw].gen.f, src.slice(i + L + 1));
        if (m2) {
          const n = L + 1 + m2.len, ex = (vars[raw].gen.f[m2.k].mat || vars[raw].gen.f[m2.k].cells) && src.startsWith('_(', i + n) ? IDX_TAIL.exec(src.slice(i + n)) : null;
          if (ex) toks.push({ t: 'idx', base: raw + '.' + m2.k, src: ex[0].slice(2, -1), i, j: i + n + ex[0].length }); else toks.push({ t: 'var', v: raw + '.' + m2.k, i, j: i + n });
          i += n + (ex ? ex[0].length : 0); continue;
        }
        const p2 = vars[raw].gen.fem && femAttr(atributosDe(vars[raw].gen), src.slice(i + L + 1), true);
        if (p2 && !(p2.k in vars[raw].gen.f)) throw new Error(`«${raw}.${p2.k}» no se puede reunir: falta algún caso o los casos no tienen la misma forma. Léelos uno por uno, por ejemplo ${raw}_(${vars[raw].gen.dos ? '1; 1' : 1}).${p2.k}`);
      }
      // nombre de una biblioteca insertada: «UF.C_(surf)», «UF.S_e'», «UF.b_k» (alias + «.» + nombre; ver qualify.js y tvars.js)
      if ((/^[A-Za-z][A-Za-z0-9]{0,11}$/.test(raw) || (loose && (raw.endsWith('}') || /^\p{L}[\p{L}\p{N}]*_[\p{L}\p{N}]+$/u.test(raw))) || vars?.[raw]?.gen?.k === 'ob' || vars?.[raw]?.gen?.k === 'obl') && src[i + L] === '.' && /[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]/.test(src[i + L + 1] || '')) {
        let m2 = BRACE_RE.exec(src.slice(i + L + 1)) || SUB_RE.exec(src.slice(i + L + 1)) || ID_RE.exec(src.slice(i + L + 1));
        if (m2 && /[)}]$/.test(m2[0])) { const ex = IDX_TAIL.exec(src.slice(i + L + 1 + m2[0].length)); if (ex) m2 = [m2[0] + ex[0]]; }
        if (m2 && !m2[0].endsWith(')')) { // primas: «UF.S_e'(…)» es la funcion S_e' de la biblioteca si existe
          const k2 = i + L + 1 + m2[0].length; let q = 0; while (src[k2 + q] === "'") q++;
          if (q) { const after = /^\s*(.?)/.exec(src.slice(k2 + q))[1]; if (/[A-Za-zµμΩ°%áéíóúñÑ_(]/.test(after) && !(after === '(' && vars && Object.prototype.hasOwnProperty.call(vars, raw + '.' + normName(m2[0] + "'".repeat(q))))) q--; }
          if (q) m2 = [m2[0] + "'".repeat(q)];
        }
        if (m2) {
          const full = raw + '.' + normName(m2[0]), LL = L + 1 + m2[0].length;
          if (loose) { const mp = memberProp(full, src, i + LL, vars, true), n = LL + mp.ext; toks.push({ t: 'var', v: mp.name, i, j: i + n }); i += n; continue; }
          if (vars && Object.prototype.hasOwnProperty.call(vars, full)) {
            let fullN = full, LLn = LL; // «UV.Vec.modulo(a)»: el metodo de una clase de una biblioteca (alias.Clase.metodo) es otro nombre de la biblioteca
            for (let g = 0; g < 2; g++) { const mm = /^\.([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)/.exec(src.slice(i + LLn)); if (mm && vars[fullN]?.fn && Object.prototype.hasOwnProperty.call(vars, fullN + '.' + mm[1])) { fullN += '.' + mm[1]; LLn += mm[0].length; } else break; }
            const mp = vars[fullN]?.fn ? { name: fullN, ext: 0 } : memberProp(fullN, src, i + LLn, vars, false), n = LLn + mp.ext; toks.push({ t: vars[fullN]?.fn ? 'ufn' : 'var', v: mp.name, i, j: i + n }); i += n; continue;
          }
          if (vars && (ix = indexOfVar(full, vars))) { toks.push({ t: 'idx', base: ix.base, src: ix.src, i, j: i + LL }); i += LL; continue; }
          if (vars && Object.prototype.hasOwnProperty.call(vars, raw) && !vars[raw]?.fn && src[i + LL] === '(') { toks.push({ t: 'var', v: raw, i, j: i + L }); i += L; continue; } // «o0.update(0.5)»: la llamada a un metodo; el «.update» lo toma la regla de abajo
          if (vars?.[raw]?.gen?.k === 'obl') throw new Error(`«${raw}» es una lista y sus elementos no tienen «${normName(m2[0])}» en común (o no es un número ni un texto)`);
          sinMapa(vars?.[raw], raw, normName(m2[0]));
          if (vars?.[raw]?.gen?.k === 'ob') throw new Error(`«${raw}» es ${vars[raw].gen.cls} y no tiene «${normName(m2[0])}» (atributos: ${Object.keys(vars[raw].gen.f).join(', ')})`);
          if (vars && Object.keys(vars).some((k) => k.startsWith(raw + '.'))) throw new Error(`La biblioteca «${raw}» no tiene «${normName(m2[0])}»`);
        }
      }
      if (vars && Object.prototype.hasOwnProperty.call(vars, raw)) toks.push({ t: vars[raw]?.fn ? 'ufn' : 'var', v: raw, i, j: i + L }); // ufn: funcion definida en un texto
      else if (vars && (ix = indexOfVar(raw, vars))) { // v_2, v_i, A_(1,2): un elemento de un vector o matriz
        // varargin_i.x: la propiedad de un punto (o linea, circulo…) que llego de mas a la funcion, como p.x en un parametro con nombre
        const pm = (vars[ix.base]?.args || vars[ix.base]?.gen?.list) && !loose ? /^\.(x|y|L|len|ang|r|d|n|area|xmin|xmax|ymin|ymax|w|h|v|ra|rb|sweep)(?![A-Za-z0-9_])/.exec(src.slice(i + L)) : null; // tambien k1_i.len, s_i.x
        toks.push({ t: 'idx', base: ix.base, src: ix.src, ...(pm ? { prop: pm[1] } : {}), i, j: i + L + (pm ? pm[0].length : 0) });
        if (pm) i += pm[0].length;
      }
      else if (raw === 'T' && last?.t === 'op' && last.v === '^') toks.push({ t: 'tr', i, j: i + 1 }); // x^T: la transpuesta
      else if (raw === 'j') toks.push({ t: 'num', v: 0, im: 1, i, j: i + L }); // la unidad imaginaria (solo «j» minuscula)
      else if (name in FUNCS || name in MULTI || name in CONSTS || LAZY.has(name) || MATFN.has(name) || name in NF) toks.push({ t: 'id', v: name, i, j: i + L });
      else if (name in SFL) toks.push({ t: 'id', v: SFL[name], i, j: i + L }); // funciones de cadenas (startsWith o startswith)
      else if (loose) toks.push({ t: 'var', v: raw, i, j: i + L });
      else if (vars && (raw + '.x') in vars && (raw + '.y') in vars && !((raw + '.r') in vars) && !((raw + '.ra') in vars) && inGenArgs(toks)) toks.push({ t: inGenArgs(toks) === 'gen' ? 'str' : 'dpt', v: raw, i, j: i + L }); // un punto del dibujo: como extremo de line/arc/spline o centro de circle es su nombre (line(p5; b)); como argumento de una funcion propia, su nombre y su lugar (pru(p5))
      else if (inGenArgs(toks) === 'ufn' && topoOf(raw)) toks.push({ t: 'dpt', v: raw, i, j: i + L }); // un elemento del dibujo (l5, c2, a8, s3, k1) como valor de una funcion propia o de typeof: su nombre y sus datos
      else if (last?.t === 'op' && last.v === '(' && toks[toks.length - 2]?.t === 'id' && toks[toks.length - 2].v === 'simend' && /^\s*\)/.test(src.slice(i + L))) toks.push({ t: 'str', v: raw, i, j: i + L }); // simend(sim1): el nombre del controlador, sin comillas, si no es una variable
      else if (FUTURE_VARS.has(raw)) throw new Error(`${reservedWhy(raw)} (todavía no tiene valor)`);
      else if (/^(nargin|varargin)(_|$)/.test(raw)) throw new Error(raw.startsWith('nargin') ? '«nargin» solo vale dentro de una función: es cuántos valores recibió' : '«varargin» solo vale dentro de una función que lo tenga como último parámetro: f(a, varargin):…');
      else if (/^(.+?)_[(A-Za-z0-9]/.test(raw) && vars?.[/^(.+?)_[(A-Za-z0-9]/.exec(raw)[1]]?.fn) { const b = /^(.+?)_[(A-Za-z0-9]/.exec(raw)[1]; throw new Error(`«${b}» es una función: «${raw}» no es una posición de un vector; para guardar valores en posiciones usa otro nombre (d_(i):…)`); } // f(x):sin(x) y luego f_(i):…
      else if (/^[^.]+?_\(.+\)_\(.+\)$/.test(raw) && vars?.[/^([^.]+?)_\(/.exec(raw)?.[1]]?.cells) throw new Error(`«${raw}»: para un elemento de lo que guarda una posición, encierra la posición entre paréntesis: (${/^(.+\))_\(/.exec(raw)?.[1] || raw})_(…)`); // D_(1,1)_(2,2) -> (D_(1,1))_(2,2)
      else if (/\^\{[^{}]*\}$/.test(raw)) throw new Error(`No reconozco «${raw}»: con llaves es el nombre de una variable con superíndice de texto, y no está definida. Para elevar a una potencia escribe ${raw.replace(/\^\{([^{}]*)\}$/, '^($1)')}`);
      else throw new Error(`No reconozco «${raw}»` + (/\d/.test(raw) || raw.length === 1 ? ' (no hay una variable con ese nombre)' : ''));
      i += L; continue;
    }
    if (c === '.' && src[i + 1] === '.') { toks.push({ t: 'op', v: '..', i, j: i + 2 }); i += 2; continue; } // rango de for: 1..n
    if (c === ':' && src[i + 1] === ':') throw new Error('Dentro de un programa se asigna con «:», no con «::»: si guarda fórmulas o números lo decide cómo se calcula el programa (con == o recibiendo una fórmula)');
    if (c === ':') { toks.push({ t: 'asg', i, j: i + 1 }); i++; continue; } // asignacion: solo dentro de seq(), for() o while()
    if (c === '*' && src[i + 1] === '*') { toks.push({ t: 'op', v: '^', i, j: i + 2 }); i += 2; continue; }
    if (c === '.' && '*/^'.includes(src[i + 1] ?? ' ')) { toks.push({ t: 'op', v: '.' + src[i + 1], i, j: i + 2 }); i += 2; continue; } // elemento a elemento: .* ./ .^
    if (c === '[') depth++; else if (c === ']') depth = Math.max(0, depth - 1);
    { // la barra invertida + cdot o times (como en las fórmulas de doble dólar) vale «⋅» o «×»
      const lx = c === '\\' ? /^\\(cdot|times)(?![A-Za-z])/.exec(src.slice(i)) : null;
      if (lx) { toks.push({ t: 'op', v: '*', ...(lx[1] === 'times' ? { x: true } : { d: true }), i, j: i + lx[0].length }); i += lx[0].length; continue; }
      const lg = c === '\\' ? /^\\(and|or|not|xor|wedge|vee|neg|land|lor|lnot|oplus)(?![A-Za-z])/.exec(src.slice(i)) : null; // los operadores logicos con barra: «\and» ∧, «\or» ∨, «\not» ¬, «\xor» ⊕ (y sus nombres de LaTeX)
      if (lg) { toks.push({ t: 'lg', v: LOGIC_BS[lg[1]], i, j: i + lg[0].length }); i += lg[0].length; continue; }
      if (c === '\\' && /^\\det(?![A-Za-z])/.test(src.slice(i))) { i++; continue; } // «\det(A)» es det(A) (solo se dibuja distinto: |A|)
    }
    if (c === '!' && last && (last.t === 'num' || last.t === 'var' || last.t === 'idx' || (last.t === 'op' && (last.v === ')' || last.v === ']')))) { toks.push({ t: 'op', v: '!', i, j: i + 1 }); i++; continue; } // «n!»: factorial («!=» ya se leyo como comparacion)
    if ('+-*/^()[]×÷·⋅−'.includes(c)) { toks.push({ t: 'op', v: c === '×' || c === '·' || c === '⋅' ? '*' : c === '÷' ? '/' : c === '−' ? '-' : c, ...(c === '×' ? { x: true } : c === '·' || c === '⋅' ? { d: true } : {}), i, j: i + 1 }); i++; continue; }
    if (c === ',' && decimalMode() === ',') throw new Error('Con coma decimal los argumentos se separan con «;» (la coma es el decimal)');
    if (c === '.' && last && (last.t === 'var' || last.t === 'idx')) { // pt_i.x: el guion bajo marca un indice, y un elemento no lleva «.x»
      const pm = /^\.(x|y|L|len|ang|r|d)(?![A-Za-z0-9_])/.exec(src.slice(i)), nm = last.t === 'idx' ? last.base + '_' + last.src : last.v;
      if (pm && String(nm).includes('_')) throw new Error(`«${nm}${pm[0]}»: un nombre con guion bajo es un elemento (un índice), no lleva «${pm[0]}». Guarda el punto en un nombre sin guion bajo (q) y lee q${pm[0]}`);
    }
    if (c === '.' && last && last.t === 'var' && vars && !vars[last.v]?.fn) { // «o.q» con o un numero, un vector u otra cosa que no es una instancia, o «a.p.z» con a.p una instancia sin «z»
      const mq = /^\.([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)/.exec(src.slice(i));
      if (mq) sinMapa(vars[last.v], last.v, normName(mq[1]));
      if (mq && vars[last.v]?.gen?.k === 'ob') throw new Error(`«${last.v}» es ${vars[last.v].gen.cls} y no tiene «${normName(mq[1])}» (atributos: ${Object.keys(vars[last.v].gen.f).join(', ')})`);
      if (mq && Object.prototype.hasOwnProperty.call(vars, last.v)) throw new Error(`«${last.v}» no es una instancia de una clase, no tiene «${normName(mq[1])}»`);
    }
    if (c === '.' && last && last.t === 'idx' && vars) { // «L_(i).p» donde no se puede leer el atributo de un elemento (dentro de una funcion): se guarda el elemento en una variable
      const mq = /^\.([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)/.exec(src.slice(i));
      if (mq) throw new Error(`«${last.base}_(${last.src})» no admite «.${normName(mq[1])}» aquí: guarda el elemento en una variable (o:${last.base}_(${last.src})) y lee o.${normName(mq[1])}`);
    }
    throw new Error(`Carácter no válido «${c}»`);
  }
  return toks;
}

// v3: la lectura de una formula (sus tokens) se guarda y se reutiliza. tokenize depende del texto y de lo que consulta: que nombres existen en vars
// y de que clase son (funcion, vector, matriz…), los nombres de los elementos del dibujo (nameToId), la topologia (TOPO), el indicador decimal y las
// unidades definidas. Al leer por primera vez se registra cada consulta (un Proxy sobre vars y los dos registros de abajo); la lectura guardada vale
// mientras todas esas consultas den lo mismo. Si tokenize lista todas las variables (Object.keys), no se guarda. Ninguna parte del calculo modifica
// los tokens, asi que se comparten. ACAD_TOKCHECK=1 (en Node): cada acierto se compara con una lectura nueva y una diferencia es un error (las
// pruebas lo usan como prueba de equivalencia); ACAD_TOKCACHE=0 la apaga.
let REC = null; // las consultas a nameToId y TOPO mientras se registra una lectura
function nid(raw) { const v = nameToId(raw); if (REC) REC.ids.set(raw, v); return v; }
function topoOf(raw) { const v = !!(TOPO && TOPO(raw)); if (REC) REC.topo.set(raw, v); return v; }
const ENV = typeof process !== 'undefined' && process.env ? process.env : {};
let TOKCACHE_ON = ENV.ACAD_TOKCACHE !== '0';
const TOKCHECK = ENV.ACAD_TOKCHECK === '1';
export const setTokCache = (on) => { TOKCACHE_ON = !!on; TOK_CACHE.clear(); };
const TOK_CACHE = new Map(), TOK_MAX = 5000;
export const tokCacheStats = { hits: 0, misses: 0 };
const firmas = new WeakMap(); // resultado de femsolve -> sus atributos y su forma
const firmaRes = (g) => {
  let r = firmas.get(g);
  if (!r) firmas.set(g, r = JSON.stringify([g.k, g.dos, Object.entries(g.f).map(([k, v]) => [k, v.mat ? 1 : v.cells ? 2 : 0]), g.fem ? Object.keys(atributosDe(g)) : 0, Object.keys(g.campos ?? {})]));
  return r;
};
const sigOf = (vars, k) => {
  if (!vars || !Object.prototype.hasOwnProperty.call(vars, k)) return 0;
  const v = vars[k];
  if (!v || typeof v !== 'object') return 1;
  if (v.gen?.numeric) return firmaRes(v.gen); // «S.u(B)» se lee según lo que se pidió en FEModel, y eso puede cambiar
  return 1 | (v.fn ? 2 : 0) | (v.vec ? 4 : 0) | (v.mat ? 8 : 0) | (v.cells ? 16 : 0) | (v.loc ? 32 : 0) | (v.strs ? 64 : 0) | (v.gen ? 128 : 0) | (v.args ? 256 : 0) | (v.gen?.list ? 512 : 0);
};
function recordTokens(src, vars, loose) {
  const deps = new Map();
  let wild = false;
  const note = (t, k) => { if (typeof k === 'string' && !deps.has(k)) deps.set(k, sigOf(t, k)); };
  const P = vars && new Proxy(vars, {
    get(t, k) { note(t, k); return t[k]; },
    has(t, k) { note(t, k); return k in t; },
    getOwnPropertyDescriptor(t, k) { note(t, k); return Object.getOwnPropertyDescriptor(t, k); },
    ownKeys(t) { wild = true; return Reflect.ownKeys(t); },
  });
  const prev = REC;
  REC = { ids: new Map(), topo: new Map() };
  try { const toks = tokenize(src, P || vars, loose); return { toks, deps, ids: REC.ids, topo: REC.topo, wild }; } finally { REC = prev; }
}
function stillValid(e, vars) {
  for (const [k, sg] of e.deps) if (sigOf(vars, k) !== sg) return false;
  for (const [raw, v] of e.ids) if (nameToId(raw) !== v) return false;
  for (const [raw, v] of e.topo) if (!!(TOPO && TOPO(raw)) !== v) return false;
  return true;
}
function tokenizeC(src, vars = null, loose = false) {
  if (!TOKCACHE_ON) return tokenize(src, vars, loose);
  // por la formula y, dentro, por el modo (corto): sin armar en cada lectura una clave con la formula entera (un ode lee las mismas miles de veces)
  const mode = (loose ? 'L' : 'S') + decimalMode() + '|' + unitsVersion();
  let byMode = TOK_CACHE.get(src);
  const list = byMode?.get(mode);
  if (list) for (const e of list) if (stillValid(e, vars)) {
    tokCacheStats.hits++;
    if (TOKCHECK) { const fresh = JSON.stringify(tokenize(src, vars, loose)); if (fresh !== JSON.stringify(e.toks)) throw new Error('TOKCHECK: la lectura guardada de «' + src + '» no coincide con una nueva'); }
    return e.toks;
  }
  tokCacheStats.misses++;
  const e = recordTokens(src, vars, loose); // si falla (un nombre que no existe…), el error sale como siempre y no se guarda nada
  if (!e.wild) {
    if (list) { list.unshift(e); if (list.length > 4) list.pop(); } // la misma formula en otros contextos (otra funcion la llama con otras variables)
    else { if (!byMode) { if (TOK_CACHE.size >= TOK_MAX) TOK_CACHE.clear(); TOK_CACHE.set(src, (byMode = new Map())); } byMode.set(mode, [e]); }
  }
  return e.toks;
}

// Sin indicador, «f(a,0,0)» y «f(0.7,0,0)» leian la coma como separador (al fallar la lectura decimal). En un parentesis donde alguna coma
// separa sin espacio, o hay un decimal con punto, todas separan: se abre «0,0» a «0, 0» antes de convertir.
function splitTightArgs(src) {
  const groups = [], cut = [];
  let quote = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '"') quote = !quote;
    if (quote) continue;
    if (c === '(') groups.push({ commas: [], sep: false });
    else if (c === ')') { const g = groups.pop(); if (g?.sep) cut.push(...g.commas); }
    else if (groups.length) {
      const g = groups[groups.length - 1];
      if (c === ',') { if (/\d/.test(src[i - 1] ?? '') && /\d/.test(src[i + 1] ?? '')) g.commas.push(i); else if (!/\s/.test(src[i + 1] ?? '')) g.sep = true; }
      else if (c === '.' && /\d/.test(src[i - 1] ?? '') && /\d/.test(src[i + 1] ?? '')) g.sep = true;
    }
  }
  return cut.sort((x, y) => y - x).reduce((out, i) => out.slice(0, i + 1) + ' ' + out.slice(i + 1), src);
}

// Reescribe una expresion de un indicador decimal a otro (null: dibujos anteriores): decimales, separadores de argumentos y, dentro de corchetes,
// de elementos y de filas. Devuelve la misma cadena si no se puede leer.
export function convertExpr(src, from, to) {
  src = String(src ?? '');
  if (from === to) return src;
  if (from === null) src = splitTightArgs(src); // sin indicador se leian las dos formas
  const prev = decimalMode();
  let toks;
  setDecimal(from);
  try { toks = tokenize(src, null, true); } catch (e) { return src; } finally { setDecimal(prev); }
  const dc = to === ',' ? ',' : '.';
  let out = '', at = 0;
  for (const k of toks) {
    let rep = null;
    if (k.t === 'num') rep = src.slice(k.i, k.j).replace(/[.,]/, dc);
    else if (k.t === 'sep') rep = k.d > 0 ? (k.c === rowChar(from) ? rowChar(to) : elemChar(to)) : argChar(to);
    else if (k.t === 'var' && /_\(.*\)$/.test(src.slice(k.i, k.j))) { // A_(i,j): los separadores del indice
      const w = src.slice(k.i, k.j), a = w.lastIndexOf('_(') + 2;
      rep = w.slice(0, a) + splitIdx(w.slice(a, -1), from).join(argChar(to)) + ')';
    }
    if (rep !== null && rep !== src.slice(k.i, k.j)) {
      let pre = src.slice(at, k.i);
      if (k.t === 'sep' && k.d > 0 && k.c === rowChar(from) && from === ',') pre = pre.replace(/ $/, ''); // «2 | 3» -> «2; 3»
      else if (k.t === 'sep' && k.d > 0 && k.c === rowChar(from) && to === ',' && !/\s$/.test(pre)) rep = ' ' + rep; // «2; 3» -> «2 | 3»
      out += pre + rep; at = k.j;
    }
  }
  return out + src.slice(at);
}

// Variables que usa una formula (nombres que no son numeros, funciones ni constantes).
// has(nombre): ¿existe esa variable? Si se da, un nombre con indice («v_2», «A_(i,j)») cuenta como la variable indexada y las variables de sus indices.
export function exprRefs(src, has = null) {
  try {
    const out = [];
    for (const k of tokenize(rewriteSeries(String(src ?? '')), null, true)) {
      if (k.t !== 'var') continue;
      const ip = has && !has(k.v) ? indexParts(k.v) : null;
      if (ip && has(ip.base)) out.push(ip.base, ...splitIdx(ip.src).filter((s) => s && s !== ':').flatMap((s) => exprRefs(s, has))); else out.push(k.v);
    }
    return [...new Set(out)];
  } catch (e) { return []; }
}
// Cambia el nombre de una variable dentro de una formula (solo la palabra entera).
export function renameInExpr(src, from, to) {
  let out = '', last = 0;
  try {
    for (const k of tokenize(String(src ?? ''), null, true)) if (k.t === 'var' && k.v === from) { out += src.slice(last, k.i) + to; last = k.j; }
  } catch (e) { return src; }
  return out + src.slice(last);
}

// Cambia una variable por otra dentro de una formula: la palabra entera, y tambien como base de un indice («v_(2)», «v_i») y dentro de un indice
// («T_(k)», «v_i» con i la variable). isName(nombre): un nombre definido tal cual («masa_(total)») no es un indice y solo cambia si es la variable misma.
export function renameVar(src, from, to, isName = () => false) {
  const swap = (v) => {
    if (v === from) return to;
    if (isName(v)) return v;
    const ip = indexParts(v);
    if (!ip) return v;
    const base = ip.base === from ? to : ip.base;
    return v.endsWith(')') ? base + '_(' + renameVar(ip.src, from, to, isName) + ')' : base + '_' + (ip.src === from ? to : ip.src);
  };
  let out = '', last = 0;
  try {
    for (const k of tokenize(String(src ?? ''), null, true)) {
      if (k.t !== 'var') continue;
      const nv = swap(k.v);
      if (nv !== k.v) { out += src.slice(last, k.i) + nv; last = k.j; }
    }
  } catch (e) { return src; }
  return out + String(src ?? '').slice(last);
}

// Matrices: un valor puede ser una matriz { m: [[...], ...] } (un vector fila es de 1 x n; la transpuesta de un vector fila, de n x 1).
const isM = (a) => !!a?.m;
// Un 0 sin unidades vale con cualquier unidad (0 m = 0 kN = 0): se puede sumar, restar y comparar con una cantidad, y estar en una matriz
// con elementos que la tienen («x>0» con x en in, «if(x>a; x-a; 0)»). Solo el cero exacto: 1 + 2 m sigue siendo ⚠.
const zero0 = (a) => !isM(a) && !a?.d && a?.v === 0 && !a?.im;
const dimsOf = (a) => `${a.m.length}×${a.m[0].length}`;
const nameM = (a) => (a.m.length === 1 ? `un vector fila de ${a.m[0].length}` : a.m[0].length === 1 ? `un vector columna de ${a.m.length}` : `una matriz de ${dimsOf(a)}`);
const mapM = (a, f) => ({ m: a.m.map((r) => r.map(f)) });
const transposeM = (a) => ({ m: a.m[0].map((_, k) => a.m.map((r) => r[k])) });
function addM(a, b, s) {
  if (!isM(a) || !isM(b)) return isM(a) ? mapM(a, (x) => x + s * b.v) : mapM(b, (y) => a.v + s * y); // un numero se suma a (o se resta de) cada elemento
  if (a.m.length !== b.m.length || a.m[0].length !== b.m[0].length) throw new Error(`No se puede ${s > 0 ? 'sumar' : 'restar'} ${nameM(a)} y ${nameM(b)}: deben tener el mismo tamaño`);
  return { m: a.m.map((r, i) => r.map((x, k) => x + s * b.m[i][k])) };
}
// «·» y «×» tecleados significan lo mismo que dot() y cross() (ver el apartado de cálculo): con dos vectores son el producto escalar y el vectorial
// (en cualquier orientación); con un escalar multiplican; entre matrices, «·» es el producto matricial y «×» da error con la pista «*».
const isVec = (a) => isM(a) && (a.m.length === 1 || a.m[0].length === 1) && a.m.flat().length > 1;
// columna por fila (a bᵀ) es el producto exterior, una matriz: ahí «·» es el producto matricial, no dot().
const isOuter = (a, b) => isVec(a) && isVec(b) && a.m.length > 1 && a.m[0].length === 1 && b.m.length === 1 && b.m[0].length > 1;
function dotTimes(kind, a, b) { // kind: 'd' (·) o 'x' (×); devuelve el valor
  if (kind === 'd' && isOuter(a, b)) return mulM(a, b);
  if (isVec(a) && isVec(b)) return matFn(kind === 'd' ? 'dot' : 'cross', [a, b]);
  if (kind === 'x' && isM(a) && isM(b)) throw new Error(`«×» entre matrices no es el producto matricial: usa «*» (y cross(a${argText()} b) para el producto vectorial de dos vectores)`);
  return mulM(a, b);
}
function mulM(a, b) {
  if (!isM(a)) return mapM(b, (x) => a.v * x);
  if (!isM(b)) return mapM(a, (x) => x * b.v);
  const n = a.m[0].length;
  if (n !== b.m.length) throw new Error(`No se puede multiplicar ${nameM(a)} por ${nameM(b)}: las columnas de la primera (${n}) deben ser las filas de la segunda (${b.m.length})` + (a.m.length === 1 && b.m.length === 1 ? '. Para el producto punto de dos vectores fila usa v*w^T' : ''));
  const out = a.m.map((r) => b.m[0].map((_, k) => r.reduce((s, x, j) => s + x * b.m[j][k], 0)));
  return out.length === 1 && out[0].length === 1 ? { v: out[0][0], r: false } : { m: out };
}

// Inversa por Gauss-Jordan con pivote parcial.
function invM(m) {
  const n = m.length;
  if (m[0].length !== n) throw new Error(`Solo las matrices cuadradas tienen inversa (esta es de ${n}×${m[0].length})`);
  const big = Math.max(1e-300, ...m.flat().map(Math.abs));
  const a = m.map((r, i) => [...r, ...Array.from({ length: n }, (_, k) => (k === i ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let q = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[q][c])) q = r;
    if (Math.abs(a[q][c]) <= 1e-12 * big) throw new Error('La matriz es singular: no tiene inversa');
    [a[c], a[q]] = [a[q], a[c]];
    const d = a[c][c];
    for (let k = 0; k < 2 * n; k++) a[c][k] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c]; if (f !== 0) for (let k = 0; k < 2 * n; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r) => r.slice(n));
}
// Determinante: formulas exactas hasta 3x3 (los enteros dan enteros) y eliminacion con pivote parcial despues.
function detM(m) {
  const n = m.length;
  if (m[0].length !== n) throw new Error(`Solo las matrices cuadradas tienen determinante (esta es de ${n}×${m[0].length})`);
  if (n === 1) return m[0][0];
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
  if (n === 3) return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const a = m.map((r) => [...r]);
  let det = 1;
  for (let c = 0; c < n; c++) {
    let q = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[q][c])) q = r;
    if (a[q][c] === 0) return 0;
    if (q !== c) { [a[c], a[q]] = [a[q], a[c]]; det = -det; }
    det *= a[c][c];
    for (let r = c + 1; r < n; r++) { const f = a[r][c] / a[c][c]; for (let k = c; k < n; k++) a[r][k] -= f * a[c][k]; }
  }
  return det;
}
const eyeM = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, k) => (i === k ? 1 : 0)));
const mulRaw = (a, b) => a.map((r) => b[0].map((_, k) => r.reduce((s, x, j) => s + x * b[j][k], 0)));
// A^n con n entero (A cuadrada): A^0 = I, A^(-1) = inversa, A^(-2) = inversa al cuadrado...
function powM(a, n) {
  const sq = a.m.length;
  if (a.m[0].length !== sq) throw new Error(`Solo las matrices cuadradas se elevan a una potencia (esta es de ${dimsOf(a)}); la potencia elemento a elemento es .^`);
  if (!Number.isInteger(n)) throw new Error('La potencia de una matriz debe ser un número entero (A^2, A^(-1)); la potencia elemento a elemento es .^');
  if (Math.abs(n) > 1000) throw new Error('La potencia de una matriz admite hasta ±1000');
  let base = n < 0 ? invM(a.m) : a.m, e = Math.abs(n), out = eyeM(sq);
  while (e > 0) { if (e & 1) out = mulRaw(out, base); base = mulRaw(base, base); e >>= 1; }
  return { m: out };
}
// Operaciones elemento a elemento (.* ./ .^ y las funciones): un escalar se extiende a todos los elementos; dos matrices deben tener el mismo tamano.
function sameShape(a, b, what) {
  if (a.m.length !== b.m.length || a.m[0].length !== b.m[0].length) throw new Error(`No se puede ${what} ${nameM(a)} y ${nameM(b)}: deben tener el mismo tamaño`);
}
function elementwise(a, b, f, what) {
  if (isM(a) && isM(b)) { sameShape(a, b, what); return { m: a.m.map((r, i) => r.map((x, k) => f(x, b.m[i][k]))) }; }
  return isM(a) ? mapM(a, (x) => f(x, b.v)) : mapM(b, (y) => f(a.v, y));
}
const divEl = (x, y) => { if (y === 0) throw rt('División entre cero'); return x / y; };

// ---- Cadenas ----
// Una cadena es { str: 'texto' }; un vector de cadenas, { strs: ['a', 'b'] }. Se unen con «+» (o strcat) y se comparan con == y !=;
// en cualquier otra operacion numerica avisan (un numero se convierte con num2str).
const isS = (a) => typeof a?.str === 'string' || !!a?.strs;
const strErr = (what) => new Error(`${what}: para un número dentro de una cadena usa num2str(…)`);
function strAdd(a, b, s) {
  if (s < 0) throw new Error('Las cadenas no se restan');
  if (!isS(a) || !isS(b)) throw strErr('No se puede sumar una cadena con un número');
  if (a.strs && b.strs) { if (a.strs.length !== b.strs.length) throw new Error(`No se pueden unir vectores de cadenas de distinto tamaño (${a.strs.length} y ${b.strs.length})`); return { strs: a.strs.map((x, i) => x + b.strs[i]), ...(a.col ? { col: true } : {}) }; }
  if (a.strs) return { strs: a.strs.map((x) => x + b.str), ...(a.col ? { col: true } : {}) };
  if (b.strs) return { strs: b.strs.map((x) => a.str + x), ...(b.col ? { col: true } : {}) };
  return { str: a.str + b.str };
}
// ---- Numeros complejos ----
// Un escalar complejo es { v (parte real), im (parte imaginaria), r, d }; una matriz compleja, { m (partes reales), mi (imaginarias) }.
// Sin im (o mi) el valor es real y todo va por el camino de siempre. Aqui se opera con pares [re, im].
const isC = (a) => (isM(a) ? !!a.mi : !!a?.im);
const cpair = (a) => [a.v, a.im || 0];
const cval = (z, r = false, d) => { const o = { v: z[0], r }; if (z[1]) o.im = z[1]; if (d) o.d = d; return o; };
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; if (q === 0) throw rt('División entre cero'); return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
const cabs = (a) => Math.hypot(a[0], a[1]);
const carg = (a) => Math.atan2(a[1], a[0]);
const cexp = (a) => { const e = Math.exp(a[0]); return a[1] ? [e * Math.cos(a[1]), e * Math.sin(a[1])] : [e, 0]; };
const clog = (a) => { if (a[0] === 0 && a[1] === 0) throw rt('Logaritmo de cero'); return [Math.log(cabs(a)), carg(a)]; };
const csqrt = (a) => { const r = cabs(a); if (r === 0) return [0, 0]; const re = Math.sqrt(Math.max(0, (r + a[0]) / 2)), im = Math.sqrt(Math.max(0, (r - a[0]) / 2)); return [re, a[1] < 0 ? -im : im]; };
function cpow(a, b) {
  if (a[0] === 0 && a[1] === 0) { if (b[0] === 0 && b[1] === 0) return [1, 0]; if (b[0] > 0) return [0, 0]; throw rt('División entre cero'); }
  if (!b[1] && Number.isInteger(b[0]) && Math.abs(b[0]) <= 64) { // potencia entera: por multiplicaciones (exacta: (3+4j)^2 = -7+24j)
    let out = [1, 0], base = b[0] < 0 ? cdiv([1, 0], a) : a, e = Math.abs(b[0]);
    while (e > 0) { if (e & 1) out = cmul(out, base); base = cmul(base, base); e >>= 1; }
    return out;
  }
  return cexp(cmul(b, clog(a)));
}
const csin = (a) => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])];
const ccos = (a) => [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])];
const csinh = (a) => [Math.sinh(a[0]) * Math.cos(a[1]), Math.cosh(a[0]) * Math.sin(a[1])];
const ccosh = (a) => [Math.cosh(a[0]) * Math.cos(a[1]), Math.sinh(a[0]) * Math.sin(a[1])];
const casin = (z) => { const l = clog(cadd([-z[1], z[0]], csqrt(csub([1, 0], cmul(z, z))))); return [l[1], -l[0]]; }; // -j·ln(jz + √(1-z²))
const cacos = (z) => csub([Math.PI / 2, 0], casin(z));
const catan = (z) => { const jz = [-z[1], z[0]], l = csub(clog(csub([1, 0], jz)), clog(cadd([1, 0], jz))); return [-l[1] / 2, l[0] / 2]; };
const casinh = (z) => clog(cadd(z, csqrt(cadd(cmul(z, z), [1, 0]))));
const cacosh = (z) => clog(cadd(z, cmul(csqrt(cadd(z, [1, 0])), csqrt(csub(z, [1, 0])))));
const catanh = (z) => { const l = csub(clog(cadd([1, 0], z)), clog(csub([1, 0], z))); return [l[0] / 2, l[1] / 2]; };
const cscale = (a, k) => [a[0] * k, a[1] * k];
// Funciones con un argumento complejo: f(z, radianes) -> z. Las trigonometricas siguen la regla de los angulos (en grados si no son radianes).
const DEG_IN = (f) => (z, rm) => f(rm ? z : cscale(z, 1 / TAU_DEG)), DEG_OUT = (f) => (z, rm) => (rm ? f(z) : cscale(f(z), TAU_DEG));
const CF = {
  sqrt: csqrt, raiz: csqrt, exp: cexp, ln: clog, log: (z) => cscale(clog(z), 1 / Math.LN10), log10: (z) => cscale(clog(z), 1 / Math.LN10),
  sin: DEG_IN(csin), sen: DEG_IN(csin), cos: DEG_IN(ccos), tan: DEG_IN((z) => cdiv(csin(z), ccos(z))),
  sec: DEG_IN((z) => cdiv([1, 0], ccos(z))), csc: DEG_IN((z) => cdiv([1, 0], csin(z))), cot: DEG_IN((z) => cdiv(ccos(z), csin(z))),
  sinh: csinh, cosh: ccosh, tanh: (z) => cdiv(csinh(z), ccosh(z)), asinh: casinh, acosh: cacosh, atanh: catanh,
  asin: DEG_OUT(casin), acos: DEG_OUT(cacos), atan: DEG_OUT(catan),
  sign: (z) => { const r = cabs(z); return r ? cscale(z, 1 / r) : [0, 0]; }, signo: (z) => { const r = cabs(z); return r ? cscale(z, 1 / r) : [0, 0]; },
};
// Funciones que con un numero real fuera de su dominio real dan un complejo (como en MATLAB): √(-4) = 2j, ln(-1) = πj, acos(2).
const DOM_C = new Set(['sqrt', 'raiz', 'ln', 'log', 'log10', 'asin', 'acos', 'acosh', 'atanh']);
// Matrices complejas: como matrices de pares
const cm = (a) => a.m.map((r, i) => r.map((x, k) => [x, a.mi ? a.mi[i][k] : 0]));
const fromCm = (P) => { const m = P.map((r) => r.map((z) => z[0])), mi = P.map((r) => r.map((z) => z[1])); return mi.some((r) => r.some((x) => x !== 0)) ? { m, mi } : { m }; };
const cmapM = (a, f) => fromCm(cm(a).map((r) => r.map(f)));
const ctransposeM = (a) => ({ m: a.m[0].map((_, k) => a.m.map((r) => r[k])), ...(a.mi ? { mi: a.mi[0].map((_, k) => a.mi.map((r) => r[k])) } : {}) });
function celementwise(a, b, f, what) {
  if (isM(a) && isM(b)) { sameShape(a, b, what); const B = cm(b); return fromCm(cm(a).map((r, i) => r.map((z, k) => f(z, B[i][k])))); }
  return isM(a) ? cmapM(a, (z) => f(z, cpair(b))) : cmapM(b, (z) => f(cpair(a), z));
}
function caddM(a, b, s) { // suma (s = 1) o resta (s = -1) con matrices complejas; un numero se suma a cada elemento
  if (isM(a) && isM(b)) { if (a.m.length !== b.m.length || a.m[0].length !== b.m[0].length) throw new Error(`No se puede ${s > 0 ? 'sumar' : 'restar'} ${nameM(a)} y ${nameM(b)}: deben tener el mismo tamaño`); const B = cm(b); return fromCm(cm(a).map((r, i) => r.map((z, k) => cadd(z, cscale(B[i][k], s))))); }
  return isM(a) ? cmapM(a, (z) => cadd(z, cscale(cpair(b), s))) : cmapM(b, (z) => cadd(cpair(a), cscale(z, s)));
}
const cmulRaw = (A, B) => A.map((r) => B[0].map((_, k) => r.reduce((s, z, j) => cadd(s, cmul(z, B[j][k])), [0, 0])));
function cmulM(a, b) {
  if (!isM(a)) return cmapM(b, (z) => cmul(cpair(a), z));
  if (!isM(b)) return cmapM(a, (z) => cmul(z, cpair(b)));
  const n = a.m[0].length;
  if (n !== b.m.length) throw new Error(`No se puede multiplicar ${nameM(a)} por ${nameM(b)}: las columnas de la primera (${n}) deben ser las filas de la segunda (${b.m.length})`);
  const out = cmulRaw(cm(a), cm(b));
  return out.length === 1 && out[0].length === 1 ? cval(out[0][0]) : fromCm(out);
}
function cinvRaw(P) { // Gauss-Jordan con pivote parcial (por el modulo)
  const n = P.length;
  if (P[0].length !== n) throw new Error(`Solo las matrices cuadradas tienen inversa (esta es de ${n}×${P[0].length})`);
  const big = Math.max(1e-300, ...P.flat().map(cabs));
  const a = P.map((r, i) => [...r, ...Array.from({ length: n }, (_, k) => [k === i ? 1 : 0, 0])]);
  for (let c = 0; c < n; c++) {
    let q = c;
    for (let r = c + 1; r < n; r++) if (cabs(a[r][c]) > cabs(a[q][c])) q = r;
    if (cabs(a[q][c]) <= 1e-12 * big) throw new Error('La matriz es singular: no tiene inversa');
    [a[c], a[q]] = [a[q], a[c]];
    const d = a[c][c];
    for (let k = 0; k < 2 * n; k++) a[c][k] = cdiv(a[c][k], d);
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c]; if (f[0] || f[1]) for (let k = 0; k < 2 * n; k++) a[r][k] = csub(a[r][k], cmul(f, a[c][k])); }
  }
  return a.map((r) => r.slice(n));
}
function cdetRaw(P) {
  const n = P.length;
  if (P[0].length !== n) throw new Error(`Solo las matrices cuadradas tienen determinante (esta es de ${n}×${P[0].length})`);
  const a = P.map((r) => r.map((z) => [...z]));
  let det = [1, 0];
  for (let c = 0; c < n; c++) {
    let q = c;
    for (let r = c + 1; r < n; r++) if (cabs(a[r][c]) > cabs(a[q][c])) q = r;
    if (!a[q][c][0] && !a[q][c][1]) return [0, 0];
    if (q !== c) { [a[c], a[q]] = [a[q], a[c]]; det = [-det[0], -det[1]]; }
    det = cmul(det, a[c][c]);
    for (let r = c + 1; r < n; r++) { const f = cdiv(a[r][c], a[c][c]); for (let k = c; k < n; k++) a[r][k] = csub(a[r][k], cmul(f, a[c][k])); }
  }
  return det;
}
function cpowM(a, n) {
  const sq = a.m.length;
  if (a.m[0].length !== sq) throw new Error(`Solo las matrices cuadradas se elevan a una potencia (esta es de ${dimsOf(a)}); la potencia elemento a elemento es .^`);
  if (!Number.isInteger(n)) throw new Error('La potencia de una matriz debe ser un número entero (A^2, A^(-1)); la potencia elemento a elemento es .^');
  if (Math.abs(n) > 1000) throw new Error('La potencia de una matriz admite hasta ±1000');
  let base = n < 0 ? cinvRaw(cm(a)) : cm(a), e = Math.abs(n), out = Array.from({ length: sq }, (_, i) => Array.from({ length: sq }, (_, k) => [i === k ? 1 : 0, 0]));
  while (e > 0) { if (e & 1) out = cmulRaw(out, base); base = cmulRaw(base, base); e >>= 1; }
  return fromCm(out);
}
// Funciones de vectores y matrices con complejos (las que tienen sentido; las demas avisan)
function cmatFn(name, A) {
  const [a, b] = A, P = isM(a) ? cm(a).flat() : [cpair(a)];
  const csum = (L) => L.reduce(cadd, [0, 0]);
  switch (name) {
    case 'inv': return isM(a) ? fromCm(cinvRaw(cm(a))) : cval(cdiv([1, 0], cpair(a)));
    case 'det': return cval(isM(a) ? cdetRaw(cm(a)) : cpair(a));
    case 'sum': return cval(csum(P));
    case 'prod': return cval(P.reduce(cmul, [1, 0]));
    case 'mean': return cval(cscale(csum(P), 1 / P.length));
    case 'norm': return { v: Math.sqrt(P.reduce((s, z) => s + z[0] * z[0] + z[1] * z[1], 0)), r: false };
    case 'len': return { v: P.length, r: false };
    case 'rows': return { v: isM(a) ? a.m.length : 1, r: false };
    case 'cols': return { v: isM(a) ? a.m[0].length : 1, r: false };
    case 'trace': { if (!isM(a)) return a; if (a.m.length !== a.m[0].length) throw new Error(`Solo las matrices cuadradas tienen traza (esta es de ${dimsOf(a)})`); const Q = cm(a); return cval(csum(Q.map((r, i) => r[i]))); }
    case 'diag': {
      if (!isM(a)) return fromCm([[cpair(a)]]);
      const Q = cm(a);
      if (a.m.length === 1 || a.m[0].length === 1) { const v = Q.flat(); return fromCm(v.map((z, i) => v.map((_, k) => (i === k ? z : [0, 0])))); }
      return fromCm(Array.from({ length: Math.min(a.m.length, a.m[0].length) }, (_, i) => [Q[i][i]]));
    }
    case 'cumsum': case 'cumprod': {
      if (isM(a) && a.m.length !== 1 && a.m[0].length !== 1) throw new Error(`«${name}» es para vectores (fila o columna), no para ${nameM(a)}`);
      let acc = name === 'cumsum' ? [0, 0] : [1, 0];
      const out = P.map((z) => (acc = name === 'cumsum' ? cadd(acc, z) : cmul(acc, z)));
      return !isM(a) ? cval(out[0]) : fromCm(a.m.length > 1 ? out.map((z) => [z]) : [out]);
    }
    case 'dot': { // como en MATLAB: conjuga el primero
      const Q = isM(b) ? cm(b).flat() : [cpair(b)];
      if (P.length !== Q.length) throw new Error(`«dot» pide dos vectores del mismo tamaño (${P.length} y ${Q.length})`);
      return cval(csum(P.map((z, i) => cmul([z[0], -z[1]], Q[i]))));
    }
    default: throw new Error(`«${name}» todavía no admite números complejos`);
  }
}

const flatOf = (a) => (isM(a) ? a.m.flat() : [a.v]);
// Un vector (fila o columna) o un numero, como lista.
function vectorOf(a, name) {
  if (!isM(a)) return [a.v];
  if (a.m.length !== 1 && a.m[0].length !== 1) throw new Error(`«${name}» es para vectores (fila o columna), no para ${nameM(a)}`);
  return a.m.flat();
}
// Una lista como vector con la orientacion de a (columna si a es columna, si no fila).
const likeVec = (a, arr) => (isM(a) && a.m.length > 1 && a.m[0].length === 1 ? { m: arr.map((x) => [x]) } : { m: [arr] });
const sum = (arr) => arr.reduce((s, x) => s + x, 0);
// Funciones de vectores y matrices (MATFN).
const dotArgs = () => argText() === ','; // los mensajes nombran el separador del modo
function matFn(name, A) {
  const need = name === 'dot' || name === 'cross' ? 2 : 1;
  if (A.length !== need) throw new Error(need === 1 ? `«${name}» recibe un valor (un vector o una matriz)` : dotArgs() ? `«${name}» recibe dos vectores separados por «,»: ${name}(a, b)` : `«${name}» recibe dos vectores separados por «;»: ${name}(a; b)`);
  const [a, b] = A, flat = flatOf(a);
  switch (name) {
    case 'inv': // inversa de una matriz cuadrada (de un numero, su inverso)
      if (!isM(a)) { if (a.v === 0) throw rt('División entre cero'); return { v: 1 / a.v, r: false }; }
      return { m: invM(a.m) };
    case 'det': return { v: isM(a) ? detM(a.m) : a.v, r: false };
    case 'sum': return { v: sum(flat), r: isM(a) ? false : a.r };
    case 'prod': return { v: flat.reduce((s, x) => s * x, 1), r: false };
    case 'mean': return { v: sum(flat) / flat.length, r: false };
    case 'median': { const s = [...flat].sort((x, y) => x - y), h = s.length >> 1; return { v: s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2, r: false }; }
    case 'variance': case 'std': { // muestral (entre n-1); con un solo elemento, 0
      const n = flat.length;
      if (n < 2) return { v: 0, r: false };
      const mu = sum(flat) / n, v = sum(flat.map((x) => (x - mu) ** 2)) / (n - 1);
      return { v: name === 'std' ? Math.sqrt(v) : v, r: false };
    }
    case 'norm': { // euclidiana (de Frobenius en una matriz), sin desbordar
      const big = Math.max(...flat.map(Math.abs));
      return { v: big === 0 ? 0 : big * Math.sqrt(sum(flat.map((x) => (x / big) ** 2))), r: false };
    }
    case 'len': return { v: flat.length, r: false };
    case 'rows': return { v: isM(a) ? a.m.length : 1, r: false };
    case 'cols': return { v: isM(a) ? a.m[0].length : 1, r: false };
    case 'trace': {
      if (!isM(a)) return a;
      if (a.m.length !== a.m[0].length) throw new Error(`Solo las matrices cuadradas tienen traza (esta es de ${dimsOf(a)})`);
      return { v: sum(a.m.map((r, i) => r[i])), r: false };
    }
    case 'diag': { // de un vector: la matriz diagonal; de una matriz: su diagonal como columna
      if (!isM(a)) return { m: [[a.v]] };
      if (a.m.length === 1 || a.m[0].length === 1) { const v = a.m.flat(); return { m: v.map((x, i) => v.map((_, k) => (i === k ? x : 0))) }; }
      return { m: Array.from({ length: Math.min(a.m.length, a.m[0].length) }, (_, i) => [a.m[i][i]]) };
    }
    case 'eye': {
      if (isM(a) || !Number.isInteger(a.v) || a.v < 1 || a.v > 100) throw new Error('eye(n): n debe ser un entero de 1 a 100');
      return { m: eyeM(a.v) };
    }
    case 'cumsum': case 'cumprod': {
      const v = vectorOf(a, name);
      let acc = name === 'cumsum' ? 0 : 1;
      const out = v.map((x) => (acc = name === 'cumsum' ? acc + x : acc * x));
      return isM(a) ? likeVec(a, out) : { v: out[0], r: false };
    }
    case 'dot': {
      const x = vectorOf(a, 'dot'), y = vectorOf(b, 'dot');
      if (x.length !== y.length) throw new Error(`«dot» pide dos vectores del mismo tamaño (${x.length} y ${y.length})`);
      return { v: sum(x.map((q, i) => q * y[i])), r: false };
    }
    case 'cross': {
      const x = vectorOf(a, 'cross'), y = vectorOf(b, 'cross');
      if (x.length !== 3 || y.length !== 3) throw new Error('«cross» (producto vectorial) pide dos vectores de 3 elementos');
      return likeVec(a, [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]);
    }
    default: throw new Error(`«${name}» no está disponible`);
  }
}


// ---- Funciones de MATLAB (tanda 1): vectores, matrices, algebra lineal, polinomios, interpolacion e integracion numerica ----
// Cada una recibe los valores ya calculados (A) y devuelve un valor; maneja las unidades y los complejos donde tienen sentido.
const withD = (x, d) => { if (d) x.d = d; else delete x.d; return x; };
const vecErr = (name, a) => new Error(`«${name}» es para vectores (fila o columna), no para ${nameM(a)}`);
function intArg(a, name, what, lo, hi) {
  if (isM(a) || isC(a) || a.d || !Number.isInteger(a.v) || a.v < lo || a.v > hi) throw new Error(`${name}: ${what} debe ser un entero de ${lo} a ${hi}`);
  return a.v;
}
function realVec(a, name) { // { arr, col, d } de un vector real (o un numero)
  if (isC(a)) throw new Error(`«${name}» no admite números complejos`);
  if (!isM(a)) return { arr: [a.v], col: false, d: a.d };
  if (a.m.length !== 1 && a.m[0].length !== 1) throw vecErr(name, a);
  return { arr: a.m.flat(), col: a.m.length > 1 && a.m[0].length === 1, d: a.d };
}
function anyVec(a, name) { // { arr: [[re, im]], col, d } de un vector (real o complejo)
  if (!isM(a)) return { arr: [cpair(a)], col: false, d: a.d };
  if (a.m.length !== 1 && a.m[0].length !== 1) throw vecErr(name, a);
  return { arr: cm(a).flat(), col: a.m.length > 1 && a.m[0].length === 1, d: a.d };
}
const vecOut = (arr, col, d) => withD(col ? { m: arr.map((x) => [x]) } : { m: [arr] }, d);
const cvecOut = (arr, col, d) => withD(fromCm(col ? arr.map((z) => [z]) : [arr]), d);
const asMat = (a) => (isM(a) ? a : { m: [[a.v]], ...(a.im ? { mi: [[a.im]] } : {}), d: a.d });
const noU = (a, name) => { if (a?.d) throw new Error(`«${name}» necesita valores sin unidades (recibió ${unitMsg(a.d)})`); };
const sizeLim = (n, m, name) => { if (n * m > 10000) throw new Error(`${name}: una matriz admite hasta 10000 elementos`); };
// Matriz real (sin complejos) como arreglo
function realMat(a, name) { if (isC(a)) throw new Error(`«${name}» todavía no admite números complejos`); return isM(a) ? a.m : [[a.v]]; }

// SVD por rotaciones de Jacobi (de un lado): A = U·diag(S)·Vᵀ. Para rank, cond y pinv.
function svdJ(A0) {
  let A = A0, tr = false;
  if (A.length < A[0].length) { A = A[0].map((_, k) => A.map((r) => r[k])); tr = true; }
  const m = A.length, n = A[0].length, U = A.map((r) => [...r]), V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, k) => (i === k ? 1 : 0)));
  for (let sweep = 0; sweep < 80; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      let al = 0, be = 0, ga = 0;
      for (let i = 0; i < m; i++) { al += U[i][p] * U[i][p]; be += U[i][q] * U[i][q]; ga += U[i][p] * U[i][q]; }
      if (Math.abs(ga) <= 1e-15 * Math.sqrt(al * be) || ga === 0) continue;
      off++;
      const ze = (be - al) / (2 * ga), t = Math.sign(ze || 1) / (Math.abs(ze) + Math.sqrt(1 + ze * ze)), c = 1 / Math.sqrt(1 + t * t), sn = c * t;
      for (let i = 0; i < m; i++) { const x = U[i][p], y = U[i][q]; U[i][p] = c * x - sn * y; U[i][q] = sn * x + c * y; }
      for (let i = 0; i < n; i++) { const x = V[i][p], y = V[i][q]; V[i][p] = c * x - sn * y; V[i][q] = sn * x + c * y; }
    }
    if (!off) break;
  }
  const S = Array.from({ length: n }, (_, k) => Math.hypot(...U.map((r) => r[k])));
  for (let k = 0; k < n; k++) if (S[k] > 0) for (let i = 0; i < m; i++) U[i][k] /= S[k];
  return tr ? { U: V, S, V: U } : { U, S, V };
}
const svdTol = (A, S) => Math.max(A.length, A[0].length) * Number.EPSILON * Math.max(0, ...S);
// Raices de un polinomio (coeficientes [re, im], del mayor grado al menor) por Durand-Kerner, pulidas con Newton.
function polyRoots(c0) {
  let c = c0.map((z) => [...z]);
  while (c.length && !c[0][0] && !c[0][1]) c.shift();
  const out = [];
  while (c.length > 1 && !c[c.length - 1][0] && !c[c.length - 1][1]) { c.pop(); out.push([0, 0]); } // raices en 0
  const n = c.length - 1;
  if (n < 1) return out;
  const a = c.map((z) => cdiv(z, c[0])); // monico
  const ev = (z) => a.reduce((acc, q) => cadd(cmul(acc, z), q), [0, 0]);
  const R = 1 + Math.max(...a.slice(1).map(cabs));
  let z = Array.from({ length: n }, (_, k) => cmul([R, 0], cpow([0.4, 0.9], [k, 0])));
  for (let it = 0; it < 1000; it++) {
    let worst = 0;
    z = z.map((zk, k) => {
      let den = [1, 0];
      for (let j = 0; j < n; j++) if (j !== k) den = cmul(den, csub(zk, z[j]));
      const step = cabs(den) ? cdiv(ev(zk), den) : [1e-8, 1e-8];
      worst = Math.max(worst, cabs(step) / Math.max(1, cabs(zk)));
      return csub(zk, step);
    });
    if (worst < 1e-15) break;
  }
  const d = a.slice(0, -1).map((q, i) => cscale(q, n - i)); // derivada, para pulir
  const evd = (x) => d.reduce((acc, q) => cadd(cmul(acc, x), q), [0, 0]);
  z = z.map((x) => { for (let k = 0; k < 3; k++) { const dd = evd(x); if (!cabs(dd)) break; x = csub(x, cdiv(ev(x), dd)); } return x; });
  const all = [...z, ...out].map((x) => { const sc = Math.max(1, cabs(x)); return [Math.abs(x[0]) < 1e-12 * sc ? 0 : x[0], Math.abs(x[1]) < 1e-9 * sc ? 0 : x[1]]; });
  return all.sort((p, q) => q[0] - p[0] || q[1] - p[1]);
}
// Polinomio caracteristico det(λI - A) por Faddeev-LeVerrier (con complejos): coeficientes del mayor grado al menor.
function charPoly(P) {
  const n = P.length, I = (k) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, q) => [i === q ? k[0] : 0, i === q ? k[1] : 0]));
  const coef = [[1, 0]];
  let M = I([0, 0]);
  for (let k = 1; k <= n; k++) {
    M = cmulRaw(P, M).map((r, i) => r.map((z, q) => (i === q ? cadd(z, coef[k - 1]) : z)));
    const AM = cmulRaw(P, M);
    coef.push(cscale(AM.reduce((s, r, i) => cadd(s, r[i]), [0, 0]), -1 / k));
  }
  return coef;
}
// Valores propios de una matriz simetrica real por Jacobi (mas precisos que con el polinomio)
function eigSym(A0) {
  const n = A0.length, A = A0.map((r) => [...r]);
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-30) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), sn = t * c;
      for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - sn * y; A[k][q] = sn * x + c * y; }
      for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - sn * y; A[q][k] = sn * x + c * y; }
    }
  }
  return A.map((r, i) => r[i]).sort((x, y) => x - y);
}
// Integral numerica adaptativa (Gauss-Kronrod 7-15) de f en [a, b]
const GK_X = [0.991455371120813, 0.949107912342759, 0.864864423359769, 0.741531185599394, 0.586087235467691, 0.405845151377397, 0.207784955007898, 0];
const GK_WK = [0.022935322010529, 0.063092092629979, 0.104790010322250, 0.140653259715525, 0.169004726639267, 0.190350578064785, 0.204432940075298, 0.209482141084728];
const GK_WG = [0, 0.129484966168870, 0, 0.279705391489277, 0, 0.381830050505119, 0, 0.417959183673469];
function gk(f, a, b) {
  const c = (a + b) / 2, h = (b - a) / 2;
  let k = 0, g = 0;
  for (let i = 0; i < 8; i++) {
    if (i === 7) { const y = f(c); k += GK_WK[7] * y; g += GK_WG[7] * y; continue; }
    const y1 = f(c - h * GK_X[i]), y2 = f(c + h * GK_X[i]);
    k += GK_WK[i] * (y1 + y2); g += GK_WG[i] * (y1 + y2);
  }
  return { v: k * h, e: Math.abs((k - g) * h) };
}
// ode(...): Dormand-Prince 5(4) con paso adaptativo (tolerancia relativa 1e-6, absoluta 1e-9). F(t, y) da las derivadas, stop(t, y) (opcional) dice si ya
// se cumplio la condicion de parada y tick() cuenta el tiempo. Los pasos terminan justo en cada instante de salida (n tramos iguales de a a b), asi la
// salida no se interpola. Si F falla en un punto de prueba (p. ej. fuera de una tabla), el paso se achica; si ni asi se puede avanzar, es un error.
// Con stop, un punto de prueba que ya cumple la condicion tambien achica el paso: la integracion llega hasta el instante en que se cumple y termina ahi.
function odeSolve(F, y0, a, b, n, stop, tick) {
  const RTOL = 1e-6, ATOL = 1e-9, MAXST = 100000;
  const C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
  const A = [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]];
  const B5 = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0];
  const B4 = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40];
  const span = b - a, dg = span / n, hmin = span * 1e-10, m = y0.length;
  const rows = [[a, ...y0]];
  let t = a, y = y0.slice();
  if (stop && stop(t, y)) return rows;
  let K1 = F(t, y), h = dg, next = 1, count = 0;
  while (next <= n) {
    tick();
    if (++count > MAXST) throw new Error('ode: demasiados pasos (100000): ¿el sistema es muy rígido o el intervalo muy largo?');
    const target = next === n ? b : a + next * dg, hT = Math.min(h, target - t);
    const K = [K1];
    let bad = null, crossed = false;
    try {
      for (let q = 1; q < 7 && !crossed; q++) {
        const ys = y.map((yi, i) => { let acc = 0; for (let j = 0; j < q; j++) acc += A[q][j] * K[j][i]; return yi + hT * acc; });
        if (stop && stop(t + C[q] * hT, ys)) crossed = true; else K.push(F(t + C[q] * hT, ys));
      }
    } catch (e) { bad = e; }
    if (bad || crossed) {
      h = hT * (crossed ? 0.5 : 0.25);
      if (h < hmin) {
        if (crossed) { if (t > rows[rows.length - 1][0]) rows.push([t, ...y]); return rows; } // llego al instante en que se cumple la condicion
        throw new Error(`ode: no se puede seguir desde t = ${t}: ${bad.message}`);
      }
      continue;
    }
    const y5 = new Array(m), y4 = new Array(m);
    for (let i = 0; i < m; i++) { let s5 = 0, s4 = 0; for (let j = 0; j < 7; j++) { s5 += B5[j] * K[j][i]; s4 += B4[j] * K[j][i]; } y5[i] = y[i] + hT * s5; y4[i] = y[i] + hT * s4; }
    let err = 0;
    for (let i = 0; i < m; i++) err = Math.max(err, Math.abs(y5[i] - y4[i]) / (ATOL + RTOL * Math.max(Math.abs(y[i]), Math.abs(y5[i]))));
    if (!Number.isFinite(err)) { h = hT * 0.25; if (h < hmin) throw new Error(`ode: no se puede seguir desde t = ${t}: la solución no es finita`); continue; }
    const fac = err === 0 ? 5 : Math.min(5, Math.max(0.2, 0.9 * Math.pow(err, -0.2)));
    if (err <= 1) {
      t += hT; y = y5; K1 = K[6];
      if (stop && stop(t, y)) { rows.push([t, ...y]); return rows; }
      if (target - t <= span * 1e-12) { t = target; rows.push([t, ...y]); next++; }
      h = hT < h ? Math.max(h, hT * fac) : hT * fac; // un paso recortado por el instante de salida no baja el paso que ya iba bien
    } else h = hT * Math.min(fac, 0.9);
  }
  return rows;
}
function integrate(f, a, b) {
  let segs = [{ a, b, ...gk(f, a, b) }];
  for (let it = 0; it < 200; it++) {
    const tot = segs.reduce((s, q) => s + q.v, 0), err = segs.reduce((s, q) => s + q.e, 0);
    if (err <= Math.max(1e-10 * Math.abs(tot), 1e-14)) return tot;
    segs.sort((p, q) => q.e - p.e);
    const w = segs.shift(), m = (w.a + w.b) / 2;
    segs.push({ a: w.a, b: m, ...gk(f, w.a, m) }, { a: m, b: w.b, ...gk(f, m, w.b) });
  }
  return segs.reduce((s, q) => s + q.v, 0);
}

// Numeros aleatorios (rand, randn, randi, como en MATLAB): una secuencia REPRODUCIBLE. El dibujo se recalcula con cada cambio; con azar de
// verdad una nube de puntos cambiaria al mover cualquier cosa y una salida no coincidiria con su grafica. Cada calculo del dibujo empieza la
// secuencia desde la misma semilla (rngReset, en textVarState); rng(n) en un texto la cambia desde ese punto de la lectura.
let RNG = 0;
// rng("shuffle"): la semilla la da quien usa el evaluador (main.js: cambia con cada cambio confirmado del dibujo, y por eso con cada paso de
// wfile, y se mantiene al redibujar); sin quien la de, una al azar en cada llamada
let SHUFFLE = () => (Date.now() ^ Math.floor(Math.random() * 2147483647)) >>> 0;
export const setShuffleSeed = (f) => { SHUFFLE = f; };
export function rngReset(seed = 1) { RNG = (Math.abs(Math.round(seed)) * 2654435761 + 1013904223) >>> 0; return RNG; }
// Punto de la secuencia: cada salida «…=» y cada grafica parte del suyo (tvars.js lo guarda en el orden de lectura), asi se ve siempre lo
// mismo aunque la pantalla se redibuje; rngMix da un punto distinto para la salida k (dos salidas no repiten la tirada)
export const rngState = () => RNG;
export const rngSet = (s) => { RNG = s >>> 0; };
export function rngMix(s, k) { let h = (s ^ Math.imul((k >>> 0) + 1, 0x9e3779b9)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; }
rngReset();
function rnd01() { RNG = (RNG + 0x6d2b79f5) >>> 0; let t = RNG; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } // mulberry32
const gauss = () => { let u = 0; while (u === 0) u = rnd01(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd01()); };
const randDims = (A, name, from = 0) => { const n = A[from] ? intArg(A[from], `${name}(n, m)`, 'n', 1, 10000) : 1, m = A[from + 1] ? intArg(A[from + 1], `${name}(n, m)`, 'm', 1, 10000) : A[from] ? n : 1; sizeLim(n, m, name); return [n, m]; };
// Spline cubica de interpolacion, como «spline» de MATLAB: pendientes s_i en los puntos (X creciente) con segunda derivada continua en los
// interiores y la condicion «not-a-knot» en los extremos (la tercera derivada tambien es continua en el segundo y el penultimo punto). Con 3
// puntos, la parabola que pasa por ellos; con 2, la recta. Sistema tridiagonal (algoritmo de Thomas).
// La tabla de interp1 ya ordenada ({ X, Y, S: pendientes de la spline cuando se piden, err }): se guarda por el par de vectores. Los de una variable
// del dibujo son siempre el mismo arreglo de una llamada a otra (H y D en ρ(h):interp1(H, D, h, "spline")), y ordenarla y armar la spline en cada
// llamada era lo que mas costaba dentro de un ode. Un vector escrito en la formula es nuevo en cada llamada: no se guarda nada util, pero da lo mismo.
const INTERP_TABLES = new WeakMap();
function interpTable(a0, a1) {
  const keep = isM(a0) && isM(a1) && !isC(a0) && !isC(a1);
  let byY = keep ? INTERP_TABLES.get(a0.m) : null, e = byY?.get(a1.m);
  if (e) return e;
  const xs = realVec(a0, 'interp1'), ys = realVec(a1, 'interp1');
  if (xs.arr.length !== ys.arr.length || xs.arr.length < 2) e = { err: 'interp1(xs, ys, x): xs e ys deben tener el mismo número de elementos (al menos 2)' };
  else { const idx = xs.arr.map((_, i) => i).sort((i, k) => xs.arr[i] - xs.arr[k]); e = { X: idx.map((i) => xs.arr[i]), Y: idx.map((i) => ys.arr[i]), S: null }; }
  if (keep) { if (!byY) INTERP_TABLES.set(a0.m, (byY = new WeakMap())); byY.set(a1.m, e); }
  return e;
}
function splineSlopes(X, Y) {
  const n = X.length, h = [], d = [];
  for (let i = 0; i < n - 1; i++) { h.push(X[i + 1] - X[i]); if (!(h[i] > 0)) throw new Error('interp1(…, "spline"): los valores de xs deben ser distintos'); d.push((Y[i + 1] - Y[i]) / h[i]); }
  if (n === 2) return [d[0], d[0]];
  if (n === 3) { // la parabola: pendiente en cada punto
    const c = (d[1] - d[0]) / (h[0] + h[1]);
    return [d[0] - c * h[0], d[0] + c * h[0], d[1] + c * h[1]];
  }
  const a = new Array(n).fill(0), b = new Array(n).fill(0), c = new Array(n).fill(0), r = new Array(n).fill(0); // a: bajo la diagonal, b: diagonal, c: sobre ella
  const x31 = h[0] + h[1], xn = h[n - 3] + h[n - 2];
  b[0] = h[1]; c[0] = x31; r[0] = ((h[0] + 2 * x31) * h[1] * d[0] + h[0] * h[0] * d[1]) / x31;
  for (let i = 1; i < n - 1; i++) { a[i] = h[i]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i - 1]; r[i] = 3 * (h[i] * d[i - 1] + h[i - 1] * d[i]); }
  a[n - 1] = xn; b[n - 1] = h[n - 3]; r[n - 1] = (h[n - 2] * h[n - 2] * d[n - 3] + (2 * xn + h[n - 2]) * h[n - 3] * d[n - 2]) / xn;
  for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; r[i] -= w * r[i - 1]; }
  const s = new Array(n); s[n - 1] = r[n - 1] / b[n - 1];
  for (let i = n - 2; i >= 0; i--) s[i] = (r[i] - c[i] * s[i + 1]) / b[i];
  return s;
}
const randOut = ([n, m], f) => (n === 1 && m === 1 ? { v: f(), r: false } : { m: Array.from({ length: n }, () => Array.from({ length: m }, f)) });
const NF = {
  rand: { n: [0, 2], f: (A) => randOut(randDims(A, 'rand'), rnd01) }, // uniforme en [0, 1): rand(), rand(n) (n×n), rand(1, n) (una fila)
  time: { n: [0, 1], f: () => ({ v: Date.now() / 1000 + 11644473600, r: false, d: [0, 0, 1, 0, 0, 0, 0] }) }, // time(0): el reloj, en segundos (con unidad de tiempo) desde el 1 de enero de 1601 UTC, como time() de SMath; el argumento no influye. Una variable «time» propia gana (no es un nombre reservado)
  randn: { n: [0, 2], f: (A) => randOut(randDims(A, 'randn'), gauss) }, // normal estandar (media 0, desviacion 1)
  randi: { n: [1, 3], f: (A) => { // enteros: randi(imax, …) de 1 a imax, randi([a, b], …) de a a b
    const lim = isM(A[0]) ? A[0].m.flat() : [1, A[0].v];
    if (lim.length !== 2 || !lim.every(Number.isInteger) || lim[1] < lim[0]) throw new Error('randi(imax, n, m) o randi([a, b], n, m): imax, a y b son enteros, con a ≤ b');
    return randOut(randDims(A, 'randi', 1), () => lim[0] + Math.floor(rnd01() * (lim[1] - lim[0] + 1)));
  } },
  rng: { n: [1, 1], opts: 0, f: (A) => { if (typeof A[0].str === 'string') { if (A[0].str.toLowerCase() !== 'shuffle') throw new Error('rng(semilla) o rng("shuffle")'); const sd = SHUFFLE() % 2147483647; rngReset(sd); return { v: sd, r: false }; } const v = A[0].v; if (!Number.isInteger(v) || v < 0) throw new Error('rng(semilla): la semilla es un entero ≥ 0'); rngReset(v); return { v, r: false }; } }, // cambia la secuencia desde aqui
  zeros: { n: [1, 2], f: (A) => { const n = intArg(A[0], 'zeros(n, m)', 'n', 1, 10000), m = A[1] ? intArg(A[1], 'zeros(n, m)', 'm', 1, 10000) : n; sizeLim(n, m, 'zeros'); return { m: Array.from({ length: n }, () => Array(m).fill(0)) }; } },
  ones: { n: [1, 2], f: (A) => { const n = intArg(A[0], 'ones(n, m)', 'n', 1, 10000), m = A[1] ? intArg(A[1], 'ones(n, m)', 'm', 1, 10000) : n; sizeLim(n, m, 'ones'); return { m: Array.from({ length: n }, () => Array(m).fill(1)) }; } },
  linspace: { n: [2, 3], f: (A) => {
    const [a, b] = A;
    if (isM(a) || isM(b) || isC(a) || isC(b)) throw new Error('linspace(a, b, n): a y b son números reales');
    if (!sameDim(a.d, b.d) && !zero0(a) && !zero0(b)) throw new Error(`linspace(a, b, n): a y b deben tener las mismas unidades (${unitMsg(a.d)} y ${unitMsg(b.d)})`);
    const n = A[2] ? intArg(A[2], 'linspace(a, b, n)', 'n', 1, 10000) : 100;
    return withD({ m: [Array.from({ length: n }, (_, i) => (n === 1 ? b.v : a.v + ((b.v - a.v) * i) / (n - 1)))] }, a.d || b.d);
  } },
  logspace: { n: [2, 3], f: (A) => {
    const [a, b] = A; noU(a, 'logspace'); noU(b, 'logspace');
    if (isM(a) || isM(b) || isC(a) || isC(b)) throw new Error('logspace(a, b, n): a y b son números reales (los exponentes)');
    const n = A[2] ? intArg(A[2], 'logspace(a, b, n)', 'n', 1, 10000) : 50;
    return { m: [Array.from({ length: n }, (_, i) => 10 ** (n === 1 ? b.v : a.v + ((b.v - a.v) * i) / (n - 1)))] };
  } },
  size: { n: [1, 1], f: (A) => ({ m: [isM(A[0]) ? [A[0].m.length, A[0].m[0].length] : [1, 1]] }) },
  transpose: { n: [1, 1], f: (A) => { const a = A[0]; return isM(a) ? withD(isC(a) ? ctransposeM(a) : transposeM(a), a.d) : a; } },
  sort: { n: [1, 1], f: (A) => { const v = realVec(A[0], 'sort'); return isM(A[0]) ? vecOut([...v.arr].sort((x, y) => x - y), v.col, v.d) : A[0]; } },
  flip: { n: [1, 1], f: (A) => { const a = A[0]; if (!isM(a)) return a; const P = cm(a); return withD(fromCm(a.m.length === 1 ? [P[0].slice().reverse()] : P.slice().reverse()), a.d); } },
  fliplr: { n: [1, 1], f: (A) => { const a = A[0]; if (!isM(a)) return a; return withD(fromCm(cm(a).map((r) => r.slice().reverse())), a.d); } },
  flipud: { n: [1, 1], f: (A) => { const a = A[0]; if (!isM(a)) return a; return withD(fromCm(cm(a).slice().reverse()), a.d); } },
  repmat: { n: [2, 3], f: (A) => {
    const a = asMat(A[0]), n = intArg(A[1], 'repmat(A, n, m)', 'n', 1, 10000), m = A[2] ? intArg(A[2], 'repmat(A, n, m)', 'm', 1, 10000) : n, P = cm(a);
    sizeLim(P.length * n, P[0].length * m, 'repmat');
    return withD(fromCm(Array.from({ length: P.length * n }, (_, i) => Array.from({ length: P[0].length * m }, (_, k) => P[i % P.length][k % P[0].length]))), a.d);
  } },
  reshape: { n: [3, 3], f: (A) => { // como en MATLAB: por columnas
    const a = asMat(A[0]), n = intArg(A[1], 'reshape(A, n, m)', 'n', 1, 10000), m = intArg(A[2], 'reshape(A, n, m)', 'm', 1, 10000), P = cm(a), R = P.length, C = P[0].length;
    if (n * m !== R * C) throw new Error(`reshape(A, n, m): A tiene ${R * C} elementos y ${n}×${m} son ${n * m}`);
    const col = []; for (let k = 0; k < C; k++) for (let i = 0; i < R; i++) col.push(P[i][k]);
    return withD(fromCm(Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, k) => col[k * n + i]))), a.d);
  } },
  horzcat: { n: [1, 100], f: (A) => catM(A, true) },
  vertcat: { n: [1, 100], f: (A) => catM(A, false) },
  kron: { n: [2, 2], f: (A) => {
    const a = asMat(A[0]), b = asMat(A[1]), P = cm(a), Q = cm(b), R = Q.length, C = Q[0].length;
    sizeLim(P.length * R, P[0].length * C, 'kron');
    return withD(fromCm(Array.from({ length: P.length * R }, (_, i) => Array.from({ length: P[0].length * C }, (_, k) => cmul(P[Math.floor(i / R)][Math.floor(k / C)], Q[i % R][k % C])))), mulDim(a.d, b.d));
  } },
  find: { n: [1, 1], f: (A) => { // las posiciones (desde 1, por columnas como en MATLAB) de los elementos distintos de 0; 0 si no hay
    const a = A[0];
    if (isS(a)) throw new Error('find(v): v es un número, un vector o una matriz (para cadenas, strfind)');
    const P = isM(a) ? cm(a) : [[cpair(a)]], out = [];
    for (let k = 0; k < P[0].length; k++) for (let i = 0; i < P.length; i++) if (P[i][k][0] !== 0 || P[i][k][1] !== 0) out.push(k * P.length + i + 1);
    return !out.length ? { v: 0, r: false } : out.length === 1 ? { v: out[0], r: false } : { m: [out] };
  } },
  any: { n: [1, 1], f: (A) => { const a = A[0], P = isM(a) ? cm(a).flat() : [cpair(a)]; return { v: P.some((z) => z[0] !== 0 || z[1] !== 0) ? 1 : 0, r: false }; } },
  rank: { n: [1, 1], f: (A) => { const M = realMat(A[0], 'rank'), { S } = svdJ(M), tol = svdTol(M, S); return { v: S.filter((x) => x > tol).length, r: false }; } },
  cond: { n: [1, 1], f: (A) => {
    const M = realMat(A[0], 'cond'), { S } = svdJ(M), mx = Math.max(...S), mn = Math.min(...S);
    if (!(mn > svdTol(M, S))) throw new Error('cond(A): la matriz es singular (su número de condición es infinito)');
    return { v: mx / mn, r: false };
  } },
  pinv: { n: [1, 1], f: (A) => {
    const a = A[0], M = realMat(a, 'pinv'), { U, S, V } = svdJ(M), tol = svdTol(M, S);
    const out = V.map((vr) => U.map((ur) => vr.reduce((s, x, k) => s + (S[k] > tol ? (x * ur[k]) / S[k] : 0), 0)));
    return withD(out.length === 1 && out[0].length === 1 ? { v: out[0][0], r: false } : { m: out }, powDim(a.d, -1));
  } },
  linsolve: { n: [2, 2], f: (A) => { // x tal que A·x = b (como A\b): cuadrada, por eliminacion; si no, minimos cuadrados (pinv)
    const a = asMat(A[0]), b = asMat(A[1]);
    if (a.m.length !== b.m.length) throw new Error(`linsolve(A, b): A tiene ${a.m.length} filas y b ${b.m.length}: deben ser las mismas`);
    const d = mulDim(b.d, a.d, -1);
    let X;
    if (a.m.length === a.m[0].length) X = isC(a) || isC(b) ? fromCm(cmulRaw(cinvRaw(cm(a)), cm(b))) : { m: mulRaw(invM(a.m), b.m) };
    else { const p = NF.pinv.f([a]); X = { m: mulRaw(p.m || [[p.v]], realMat(b, 'linsolve')) }; }
    return withD(X.m.length === 1 && X.m[0].length === 1 ? cval([X.m[0][0], X.mi ? X.mi[0][0] : 0]) : X, d);
  } },
  eig: { n: [1, 1], f: (A) => { // valores propios (columna); complejos si los hay
    const a = asMat(A[0]), n = a.m.length;
    if (a.m[0].length !== n) throw new Error(`Solo las matrices cuadradas tienen valores propios (esta es de ${dimsOf(a)})`);
    if (n > 12) throw new Error('eig(A): admite matrices de hasta 12×12');
    const sym = !isC(a) && a.m.every((r, i) => r.every((x, k) => Math.abs(x - a.m[k][i]) <= 1e-12 * Math.max(1, Math.abs(x))));
    const vals = sym ? eigSym(a.m).map((x) => [x, 0]) : polyRoots(charPoly(cm(a))).reverse();
    return withD(fromCm(vals.map((z) => [z])), a.d);
  } },
  diff: { n: [1, 1], f: (A) => { const v = anyVec(A[0], 'diff'); if (v.arr.length < 2) throw new Error('diff(v): el vector necesita al menos 2 elementos'); return cvecOut(v.arr.slice(1).map((z, i) => csub(z, v.arr[i])), v.col, v.d); } },
  cummax: { n: [1, 1], f: (A) => { const v = realVec(A[0], 'cummax'); let m = -Infinity; return vecOut(v.arr.map((x) => (m = Math.max(m, x))), v.col, v.d); } },
  cummin: { n: [1, 1], f: (A) => { const v = realVec(A[0], 'cummin'); let m = Infinity; return vecOut(v.arr.map((x) => (m = Math.min(m, x))), v.col, v.d); } },
  mode: { n: [1, 1], f: (A) => { // el mas repetido; con empate, el menor
    const a = A[0]; if (isC(a)) throw new Error('«mode» no admite números complejos');
    const xs = isM(a) ? a.m.flat() : [a.v], cnt = new Map();
    for (const x of xs) cnt.set(x, (cnt.get(x) || 0) + 1);
    let best = null; for (const [x, c] of cnt) if (best === null || c > cnt.get(best) || (c === cnt.get(best) && x < best)) best = x;
    return withD({ v: best, r: false }, a.d);
  } },
  trapz: { n: [1, 2], f: (A) => { // trapz(y) (paso 1) o trapz(x, y)
    const y = anyVec(A.length === 1 ? A[0] : A[1], 'trapz'), x = A.length === 1 ? null : realVec(A[0], 'trapz');
    if (x && x.arr.length !== y.arr.length) throw new Error(`trapz(x, y): x tiene ${x.arr.length} elementos e y ${y.arr.length}`);
    let s = [0, 0]; for (let i = 1; i < y.arr.length; i++) s = cadd(s, cscale(cadd(y.arr[i], y.arr[i - 1]), (x ? x.arr[i] - x.arr[i - 1] : 1) / 2));
    return cval(s, false, x ? mulDim(x.d, y.d) : y.d);
  } },
  cumtrapz: { n: [1, 2], f: (A) => {
    const y = anyVec(A.length === 1 ? A[0] : A[1], 'cumtrapz'), x = A.length === 1 ? null : realVec(A[0], 'cumtrapz');
    if (x && x.arr.length !== y.arr.length) throw new Error(`cumtrapz(x, y): x tiene ${x.arr.length} elementos e y ${y.arr.length}`);
    let s = [0, 0]; const out = y.arr.map((z, i) => (i ? (s = cadd(s, cscale(cadd(z, y.arr[i - 1]), (x ? x.arr[i] - x.arr[i - 1] : 1) / 2))) : [0, 0]));
    return cvecOut(out, y.col, x ? mulDim(x.d, y.d) : y.d);
  } },
  interp1: { n: [3, 5], opts: 3, f: (A) => { // interpolacion en una tabla: interp1(xs, ys, x), x un numero o un vector; "linear" (por defecto) o "spline" (cubica, como en MATLAB); con "extrap" extrapola fuera de la tabla
    const T = interpTable(A[0], A[1]), q = A[2];
    let extrap = false, cubic = false;
    for (const o of A.slice(3)) { const w = typeof o.str === 'string' ? o.str.toLowerCase() : null; if (w === 'extrap') extrap = true; else if (w === 'spline') cubic = true; else if (w !== 'linear') throw new Error('interp1(xs, ys, x, método, "extrap"): el método es "linear" (por defecto) o "spline" (cúbica); "extrap" extrapola fuera de la tabla'); }
    if (T.err) throw new Error(T.err);
    if (!sameDim(A[0].d, q.d) && !zero0(q)) throw new Error(`interp1(xs, ys, x): x debe tener las unidades de xs (${unitMsg(A[0].d)})`);
    const X = T.X, Y = T.Y;
    const S = cubic ? (T.S ||= splineSlopes(X, Y)) : null; // pendientes en cada punto de la tabla (la cubica de cada tramo queda dada por sus extremos y sus pendientes)
    const one = (x) => {
      if (!extrap && (x < X[0] - 1e-12 * Math.abs(X[0]) || x > X[X.length - 1] + 1e-12 * Math.abs(X[X.length - 1]))) throw rt(`interp1: ${x} está fuera de la tabla (de ${X[0]} a ${X[X.length - 1]}); para extrapolar: interp1(xs, ys, x, "extrap")`);
      let k = 1; while (k < X.length - 1 && X[k] < x) k++; // fuera de la tabla, con el primer o el ultimo tramo
      const h = X[k] - X[k - 1], t = h === 0 ? 0 : (x - X[k - 1]) / h;
      if (!S) return Y[k - 1] + t * (Y[k] - Y[k - 1]);
      const t2 = t * t, t3 = t2 * t; // Hermite cubica en el tramo
      return (2 * t3 - 3 * t2 + 1) * Y[k - 1] + (t3 - 2 * t2 + t) * h * S[k - 1] + (-2 * t3 + 3 * t2) * Y[k] + (t3 - t2) * h * S[k];
    };
    if (isC(q)) throw new Error('«interp1» no admite números complejos');
    return withD(isM(q) ? { m: q.m.map((r) => r.map(one)) } : { v: one(q.v), r: false }, A[1].d);
  } },
  polyval: { n: [2, 2], f: (A) => {
    const p = anyVec(A[0], 'polyval'), x = A[1]; noU(A[0], 'polyval'); noU(x, 'polyval');
    const ev = (z) => p.arr.reduce((acc, q) => cadd(cmul(acc, z), q), [0, 0]);
    return isM(x) ? cmapM(x, ev) : cval(ev(cpair(x)));
  } },
  roots: { n: [1, 1], f: (A) => { const p = anyVec(A[0], 'roots'); noU(A[0], 'roots'); const r = polyRoots(p.arr); if (!r.length) throw new Error('roots(p): el polinomio es constante, no tiene raíces'); return r.length === 1 ? cval(r[0]) : fromCm(r.map((z) => [z])); } },
  polyfit: { n: [3, 3], f: (A) => { // minimos cuadrados: coeficientes del mayor grado al menor
    const x = realVec(A[0], 'polyfit'), y = realVec(A[1], 'polyfit'), n = intArg(A[2], 'polyfit(x, y, n)', 'n', 0, 20);
    noU(A[0], 'polyfit'); noU(A[1], 'polyfit');
    if (x.arr.length !== y.arr.length) throw new Error(`polyfit(x, y, n): x tiene ${x.arr.length} elementos e y ${y.arr.length}`);
    if (x.arr.length < n + 1) throw new Error(`polyfit(x, y, n): para un grado ${n} hacen falta al menos ${n + 1} puntos`);
    const V = x.arr.map((xi) => Array.from({ length: n + 1 }, (_, k) => xi ** (n - k)));
    const p = NF.pinv.f([{ m: V }]), P = p.m || [[p.v]];
    return { m: [P.map((r) => r.reduce((s, q, i) => s + q * y.arr[i], 0))] };
  } },
  conv: { n: [2, 2], f: (A) => { // producto de polinomios (convolucion)
    const p = anyVec(A[0], 'conv'), q = anyVec(A[1], 'conv');
    const out = Array.from({ length: p.arr.length + q.arr.length - 1 }, () => [0, 0]);
    p.arr.forEach((a, i) => q.arr.forEach((b, k) => { out[i + k] = cadd(out[i + k], cmul(a, b)); }));
    return cvecOut(out, p.col && q.col, mulDim(p.d, q.d));
  } },
  polyder: { n: [1, 1], f: (A) => { const p = anyVec(A[0], 'polyder'), n = p.arr.length - 1; if (n < 1) return { m: [[0]] }; return cvecOut(p.arr.slice(0, -1).map((z, i) => cscale(z, n - i)), p.col, p.d); } },
  polyint: { n: [1, 1], f: (A) => { const p = anyVec(A[0], 'polyint'), n = p.arr.length; return cvecOut([...p.arr.map((z, i) => cscale(z, 1 / (n - i))), [0, 0]], p.col, p.d); } },
  dist: { n: [2, 2], f: (A) => { // distancia entre dos puntos (vectores del mismo tamaño)
    const p = realVec(A[0], 'dist'), q = realVec(A[1], 'dist');
    if (p.arr.length !== q.arr.length) throw new Error(`dist(p, q): p tiene ${p.arr.length} coordenadas y q ${q.arr.length}`);
    if (!sameDim(p.d, q.d)) throw new Error(`dist(p, q): p y q deben tener las mismas unidades (${unitMsg(p.d)} y ${unitMsg(q.d)})`);
    return withD({ v: Math.hypot(...p.arr.map((x, i) => x - q.arr[i])), r: false }, p.d);
  } },
};

// ---- Funciones de cadenas (con los nombres de MATLAB) ----
// Un numero como texto, como lo muestra la app: hasta 3 decimales (los muy pequeños con 4 cifras), con la coma decimal del dibujo y su unidad
// (la habitual del sistema de unidades: 210254000 Pa es «210.254 MPa»). n: decimales fijos.
const fmtPlain = (x, n) => localNum(n !== undefined ? x.toFixed(n) : x !== 0 && Math.abs(x) < 1e-3 ? String(Number(x.toPrecision(4))) : Math.abs(x) >= 1000 ? String(Number(x.toFixed(1))) : String(Math.round(x * 1000) / 1000));
// num2str(x; "exacto"): el texto de un valor que str2num lee de vuelta tal cual (la misma conversion que guarda wfile): 15 cifras, cadenas entre comillas,
// matrices con celdas, unidades («5'mm») y la marca de radianes («0.785398163397448'rad»).
// El texto exacto de una instancia como llamada a su constructor (con los atributos agregados por append); una lista, list(…). str2num lo vuelve a calcular: asi una instancia se guarda con wfile.
function objText(a) {
  if (a.gen.k === 'obl') return 'list(' + a.gen.items.map(objText).join('; ') + ')';
  const f = a.gen.f, extra = a.gen.extra || [], base = a.gen.base || Object.keys(f).filter((k) => !extra.includes(k));
  const at = (x) => (x.gen?.k === 'ob' || x.gen?.k === 'obl' ? objText(x) : exactText(objArg(x), { str: 'exacto' }));
  let t = a.gen.cls + '(' + base.map((k) => at(f[k])).join('; ') + ')';
  for (const k of extra) t = 'append(' + t + '; ' + JSON.stringify(k) + '; ' + at(f[k]) + ')';
  return t;
}
// traces(valor; "etiqueta"): devuelve el mismo valor y deja una fila en el rastro del calculo del dibujo (el panel «Rastro»). Solo registra cuando el calculo de los
// textos lo pide (setTraceSink, desde tvars.js); en graficas, actuadores y simulaciones solo devuelve el valor, para no llenar el rastro con miles de muestras.
let traceSink = null;
export const TRACE_MAX = 500;
export function setTraceSink(s) { const p = traceSink; traceSink = s; return p; }
function traceText(a) {
  const cut = (t) => (t.length > 160 ? t.slice(0, 157) + '…' : t);
  try {
    if (a?.gen) return cut(objText(a));
    if (a?.fn) return '(fn)';
    if (a?.strs) return `${a.strs.length} textos ` + cut('[' + a.strs.map((s) => JSON.stringify(s)).join('; ') + ']');
    if (isS(a)) return JSON.stringify(a.str);
    if (isM(a)) return `${a.m.length}×${a.m[0].length} ` + cut(numText(a));
    return numText(a);
  } catch (e) { return '(valor)'; }
}
function exactText(a, mode) {
  const m = String(mode.str ?? '').trim().toLowerCase();
  if (m !== 'exacto' && m !== 'exact') throw rt('num2str(x; "exacto"): el segundo valor es un número de decimales o la palabra "exacto"');
  if (a?.gen?.k === 'ob' || a?.gen?.k === 'obl') return decimalMode() === ',' ? convertExpr(objText(a), '.', ',') : objText(a); // una instancia o una lista: el texto del constructor, que str2num vuelve a calcular («Pelota(2; 3)»)
  if (a?.fn) throw rt('num2str: una función no se convierte en texto');
  const hasD = a.d && a.d.some((e) => e);
  const mag = a.m ? Math.max(0, ...a.m.flat().map((x) => Math.abs(x))) : Math.hypot(a.v ?? 0, a.im || 0);
  const units = !hasD ? [] : a.pu && a.pf ? [{ name: a.pu, f: a.pf, o: a.po }] : [autoUnit(mag, a.d)].filter(Boolean);
  const t = valueText(a, units);
  return !hasD && !a.m && !a.cells && !isS(a) && a.r ? t + "'rad" : t;
}
function numText(a, n) {
  if (isS(a)) return a.str ?? a.strs.join(' ');
  const one = (re, im, d) => {
    let f = 1, name = '';
    if (d) { const u = autoUnit(Math.hypot(re, im), d); if (u) { f = u.f; name = ' ' + u.name; } }
    const R = fmtPlain(re / f, n), I = fmtPlain(Math.abs(im) / f, n), z = (t) => /^-?0(?:[.,]0*)?$/.test(t);
    const core = !im || z(I) ? R : z(R) ? (im < 0 ? '-' : '') + I + 'j' : R + (im < 0 ? '-' : '+') + I + 'j';
    return (name && /[+-]/.test(core.slice(1)) ? '(' + core + ')' : core) + name;
  };
  if (!isM(a)) return one(a.v, a.im || 0, a.d);
  return '[' + a.m.map((r, i) => r.map((x, k) => one(x, a.mi ? a.mi[i][k] : 0, a.d)).join(elemChar() + ' ')).join(rowChar() === ';' ? '; ' : ' | ') + ']';
}
const strArg = (a, fn, what = 'el texto') => { if (typeof a?.str !== 'string') throw new Error(`${fn}: ${what} debe ser una cadena`); return a.str; };
const strOrVec = (a, fn, f) => { if (a?.strs) return { strs: a.strs.map(f), ...(a.col ? { col: true } : {}) }; return { str: f(strArg(a, fn)) }; };
const bool = (x) => ({ v: x ? 1 : 0, r: false });
// sprintf(formato, valores…): %d %i %f %e %g %s y %% (con ancho y decimales: %8.3f); los valores se recorren en orden (un vector, elemento por elemento) y el formato se repite si sobran
function sprintfA(A) {
  const fmt = strArg(A[0], 'sprintf(formato, …)', 'el formato');
  const vals = [];
  for (const a of A.slice(1)) {
    if (isS(a)) { vals.push(...(a.strs || [a.str])); continue; }
    if (isC(a)) throw new Error('sprintf: no admite números complejos (usa num2str)');
    if (a.d) throw new Error(`sprintf: un valor tiene unidades (${unitMsg(a.d)}); divide por la unidad que quieres, p. ej. F/1'kN, o usa num2str`);
    vals.push(...(isM(a) ? a.m.flat() : [a.v]));
  }
  const RE = /%([-+0 ]*)(\d+)?(?:\.(\d+))?([difeEgGs%])/g;
  let out = '', k = 0, guard = 0;
  do {
    out += fmt.replace(RE, (m, fl, w, pr, c) => {
      if (c === '%') return '%';
      const v = vals[k++];
      if (v === undefined) return '';
      let t;
      if (c === 's') t = typeof v === 'string' ? v : fmtPlain(v);
      else {
        if (typeof v === 'string') throw new Error(`sprintf: «%${c}» espera un número y recibió la cadena «${v}»`);
        const p = pr !== undefined ? Number(pr) : undefined;
        t = c === 'd' || c === 'i' ? (Number.isInteger(v) ? String(v) : v.toExponential(p ?? 4)) : c === 'f' ? v.toFixed(p ?? 6) : c === 'e' || c === 'E' ? v.toExponential(p ?? 6) : String(Number(v.toPrecision(p || 6)));
        if (c === 'E') t = t.toUpperCase();
        if (fl.includes('+') && v >= 0) t = '+' + t; else if (fl.includes(' ') && v >= 0) t = ' ' + t;
        t = localNum(t);
      }
      const W = Number(w || 0);
      if (t.length < W) t = fl.includes('-') ? t.padEnd(W) : fl.includes('0') && c !== 's' ? t.padStart(W, '0') : t.padStart(W);
      return t;
    });
  } while (k > 0 && k < vals.length && ++guard < 1000);
  return { str: out };
}
// ---- Dibujar desde un script: point("A"; x; y), line("A"; "B"), circle("A"; r) ----
// Cada una devuelve el NOMBRE del objeto (una cadena), que es como los demas se refieren a el. Fuera del paso de regeneracion (gen.js) no hacen
// nada mas: asi un texto puede reevaluarse cuantas veces quiera (al redibujar) sin que el dibujo cambie. Durante la regeneracion, GEN recoge
// lo que piden; el dibujo lo reconcilia despues (los objetos generados los gobierna el script).
let GEN = null;
export const setGenSink = (s) => { GEN = s; };
export const genActive = () => !!GEN;
// Graba lo que el calculo le pide al recolector de dibujo (at, point, line…) para poder repetirlo sin recalcular (ver textVarState en tvars.js).
export function genRecord() {
  if (!GEN) return null;
  const real = GEN, log = [];
  GEN = new Proxy(real, { get(t, k) { const v = t[k]; if (typeof v !== 'function') return v; return k === 'cur' ? v.bind(t) : (...a) => { log.push([k, a]); return v.apply(t, a); }; } });
  return { log, stop() { GEN = real; } };
}
export function genReplay(log) { for (const [k, a] of log) GEN[k](...a); }
// El nombre de lo que dibuja point(x; y) sin etiqueta es el de la variable a la que se asigna (lo pone quien evalua el enunciado: tvars.js); si el
// enunciado dibuja varios (un for, una funcion), el 1.o lleva el nombre y los demas «nombre#2», «nombre#3»…
// Dentro de un programa (una funcion o un seq), «pa:point(…)» es una variable LOCAL: lo que dibuja se llama «r.pa» (r: la variable a la que se asigna la llamada,
// pa: el nombre local) y no «r», para que «r» sea solo lo que la funcion devuelve. Cada nombre base cuenta aparte: r.p, r.p#2 (un for).
let ASG = null, LOC = null;
const CNTS = new Map();
export const genAsg = (name) => { ASG = name; LOC = null; CNTS.clear(); };
const implicitName = () => {
  const base = LOC && ASG ? ASG + '.' + LOC : ASG || '_', n = (CNTS.get(base) || 0) + 1;
  CNTS.set(base, n);
  return base + (n > 1 ? '#' + n : '');
};
// Las propiedades de lo que dibuja una variable (p2.x, s1.L, c.r…), calculadas de lo que pidio el script y no leidas del dibujo: no dependen de
// que ya se haya regenerado ni pueden formar un lazo. Las mismas que tienen los elementos del dibujo (geo.js).
// S.vm, un mapa de femsolve: tiene un valor en cada punto, no uno solo
function sinMapa(x, S, n) {
  if (n === 'mesh' && x?.gen?.mesh && !x.gen.campos?.mesh) throw Error(`Dibuja la malla en una gráfica con MeshPlot(${S}.mesh).`);
  const c = x?.gen?.campos; if (!c) return;
  const k = Object.keys(c).find((q) => n === q || (n.startsWith(q + '_') && (n.length === q.length + 1 || /^[xyz]$/.test(n.slice(q.length + 1)))));
  if (k) throw new Error(`«${S}.${k}» es un mapa, con un valor en cada punto: dibújalo en una gráfica, con ${c[k].junto ? 'Arrows' : 'Map'}(${S}.${k}), o pide un número en FEModel, como max(${k})`);
}
export function genProps(g) {
  const num = (v) => ({ v, r: false });
  if (g?.fem) return g.f; // una lista de soluciones: ya reunidos (femlista.js)
  if (g?.k === 'obl') { // una lista de instancias: cada atributo comun es un vector columna (L.x), de numeros con la misma unidad o de cadenas
    const its = g.items, out = {};
    if (!its.length) return out;
    for (const k of Object.keys(its[0].gen.f)) {
      if (!its.every((o) => k in o.gen.f)) continue;
      const vs = its.map((o) => o.gen.f[k]);
      if (vs.every((x) => typeof x.str === 'string' && !x.gen && !x.strs)) out[k] = { strs: vs.map((x) => x.str), col: true };
      else if (vs.every((x) => !x.mat && !x.vec && !x.cells && !x.strs && !x.gen && typeof x.str !== 'string' && Number.isFinite(x.v) && !x.im) && vs.every((x) => JSON.stringify(x.d || null) === JSON.stringify(vs[0].d || null))) out[k] = { mat: vs.map((x) => [x.v]), ...(vs[0].d ? { d: vs[0].d } : {}) };
    }
    return out;
  }
  if (g?.k === 'ob') return g.f; // una instancia de una clase de valor: sus atributos tal como se guardaron (cada uno un valor completo: numero, matriz, cadena u otra instancia)
  if (g?.k === 'pt') return { x: num(g.x), y: num(g.y) };
  if (g?.k === 'ln' && g.a && g.b) { const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, L = Math.hypot(dx, dy); return { L: num(L), len: num(L), ang: { v: Math.atan2(dy, dx), r: true } }; }
  if (g?.k === 'ci') return { r: num(g.r), d: num(2 * g.r), x: num(g.x), y: num(g.y) };
  if (g?.k === 'ar' && g.r !== undefined) return { r: num(g.r), x: num(g.x), y: num(g.y) };
  const box = () => Object.fromEntries(['xmin', 'xmax', 'ymin', 'ymax', 'w', 'h'].filter((q) => g[q] !== undefined).map((q) => [q, num(g[q])])); // la caja envolvente de un contorno o un grupo
  if (g?.k === 'ct') return { n: num(g.n), ...(g.L !== undefined ? { L: num(g.L), len: num(g.L) } : {}), ...(g.area !== undefined ? { area: num(g.area) } : {}), ...box() }; // un grupo de contorno: k1.n, k1.L, k1.area, k1.xmin…
  if (g?.k === 'gp') return { n: num(g.n), ...box() }; // un grupo: g1.n (cuantos objetos tiene), g1.w, g1.h, g1.xmin…
  if (g?.k === 'tx') return g.x !== undefined ? { x: num(g.x), y: num(g.y) } : {}; // un texto: t3.x, t3.y (su punto de insercion)
  if (g?.k === 'co') return g.v !== undefined ? { v: num(g.v) } : {}; // una relacion: k7.v (su valor, si lo tiene)
  if (g?.k === 'el' && g.ra !== undefined) return { x: num(g.x), y: num(g.y), ra: num(g.ra), rb: num(g.rb), ang: { v: g.ang, r: true }, ...(g.sweep !== undefined ? { sweep: { v: g.sweep, r: true } } : {}) }; // una elipse: e.x, e.y, e.ra, e.rb, e.ang y, el arco eliptico, e.sweep
  if (g?.k === 'sp' && g.n !== undefined) return { n: num(g.n) };
  return {};
}
// Los puntos de un elemento, por su papel: e.a, e.b (linea), e.c (centro), e.p1, e.p2 (arco eliptico): [[rol, valor de punto]]. Los mismos del arbol de elementos (topo.js).
const ROLES = ['a', 'b', 'c', 'p1', 'p2'];
export const genRoles = (g) => (g && typeof g === 'object' ? ROLES.filter((r) => g[r]?.k === 'pt').map((r) => [r, g[r]]) : []);
// Los nombres «objeto.propiedad» y «objeto.papel[.coordenada]» que un objeto dibujado puede tener (para borrar los de una asignacion anterior y para dejar lugar en los programas).
const GEN_PROPS = ['x', 'y', 'L', 'len', 'ang', 'r', 'd', 'n', 'area', 'xmin', 'xmax', 'ymin', 'ymax', 'w', 'h', 'v', 'ra', 'rb', 'sweep'];
const GEN_KEYS = [...GEN_PROPS, ...ROLES, ...ROLES.flatMap((r) => ['x', 'y'].map((c) => r + '.' + c))];
// Escribe en vars las propiedades de un objeto dibujado bajo su nombre (nombre.x, nombre.a, nombre.a.x…); lo que habia antes bajo ese nombre se borra.
// fill: lo que el objeto no tiene (un circulo no tiene .n ni .a) queda como «sin valor» en vez de no existir: asi una funcion que recibe de todo (varargin, typeof) puede nombrar
// k.n en una rama y k.c.x en otra sin que falle al leerla; solo da error si esa rama se ejecuta con un objeto que no lo tiene.
// «nombre.x», «nombre.a.y»…: los nombres que bindGen borra y rellena, armados una vez por nombre (eran ~40 cadenas nuevas por parametro en cada llamada)
const genKeyMemo = new Map();
const genKeysOf = (name) => {
  let r = genKeyMemo.get(name);
  if (!r) { if (genKeyMemo.size > 4000) genKeyMemo.clear(); r = GEN_KEYS.map((k) => name + '.' + k); genKeyMemo.set(name, r); }
  return r;
};
// oldGen: lo que valia ese nombre antes (si quien llama ya le puso el valor nuevo, como callUser con sus parametros): sus atributos son los que pueden haber quedado
function bindGen(vars, name, g, fill = false, oldGen = vars[name]?.gen) {
  const old = oldGen;
  if (old?.k === 'ob' || old?.k === 'obl') { // los atributos de la instancia anterior y lo que cuelga de ellos (nombre.atributo y nombre.atributo.…): un solo recorrido, no uno por atributo
    const own = new Set(Object.keys(old.k === 'ob' ? old.f : genProps(old))), pre = name + '.';
    for (const kk of Object.keys(vars)) if (kk.startsWith(pre)) { const rest = kk.slice(pre.length), dot = rest.indexOf('.'); if (own.has(dot < 0 ? rest : rest.slice(0, dot))) delete vars[kk]; }
  }
  const nk = genKeysOf(name);
  for (const k of nk) if (k in vars) delete vars[k];
  if (!g) return;
  for (const [pr, val] of Object.entries(genProps(g))) {
    vars[name + '.' + pr] = { ...val, loc: true };
    if (val.gen?.k === 'ob') bindGen(vars, name + '.' + pr, val.gen); // una instancia dentro de otra: o.q.k
  }
  for (const [role, pg] of genRoles(g)) {
    vars[name + '.' + role] = { str: pg.id ?? '', gen: pg, loc: true };
    for (const [pr, val] of Object.entries(genProps(pg))) vars[name + '.' + role + '.' + pr] = { ...val, loc: true };
  }
  if (fill) for (const k of nk) if (!(k in vars)) vars[k] = { v: NaN, r: false, loc: true, unset: true };
}
// Un objeto dibujado del dibujo (una linea, un arco, un circulo, un spline, un grupo de contorno) por su nombre: lo da params.js (textVars) mientras se evalua.
let TOPO = null;
export const setTopo = (fn) => { const prev = TOPO; TOPO = fn; return prev; }; // devuelve el anterior (para restaurarlo: las llamadas se anidan)
// typeof(x): que es lo que llego: «number», «string», «strings», «matrix», «complex», «point», «line», «circle», «arc», «ellipse», «spline» o «contour».
const GEN_TYPE = { pt: 'point', ln: 'line', ci: 'circle', ar: 'arc', el: 'ellipse', sp: 'spline', ct: 'contour', gp: 'group', tx: 'text', co: 'dimension' };
function typeOf(a) {
  if (a?.gen && GEN_TYPE[a.gen.k]) return GEN_TYPE[a.gen.k];
  if (a?.gen?.k === 'obl') return 'list'; // una lista de instancias
  if (a?.gen?.k === 'ob') return a.gen.cls; // una instancia de una clase de valor (%class): typeof da el nombre de la clase
  if (typeof a?.str === 'string') return 'string';
  if (a?.strs) return 'strings';
  if (a?.mat || a?.m || a?.cells) return 'matrix';
  if (a?.im) return 'complex';
  return 'number';
}
// Los miembros (variables locales que guardan un objeto dibujado) de la ultima llamada de mas afuera a una funcion propia: tvars los toma y los expone como rect.pto2.
let LAST_MEMBERS = null;
export const takeMembers = () => { const m = LAST_MEMBERS; LAST_MEMBERS = null; return m; };
export const genAt = (ns) => { GEN?.at?.(ns); }; // el texto cuyo enunciado se evalua (los nombres son locales a el)
export const GEN_RE = /(?:^|[^A-Za-z0-9_.])(?:point|line|circle|arc|ellipse|earc|spline|contour)\s*\(/i;
export const GEN_FUNCS = ['point', 'line', 'circle', 'arc', 'ellipse', 'earc', 'spline', 'contour'];
// ¿Se esta dentro de los argumentos de line/circle/arc/spline? (los «[ ]» de spline([a; b]) no cuentan). Ahi un nombre como «p5», que no es una variable pero
// si un punto del dibujo (tiene p5.x y p5.y), se toma como su nombre en vez de dar «No reconozco».
function inGenArgs(toks) {
  for (let k = toks.length - 1, d = 0; k >= 0; k--) {
    const t = toks[k];
    if (t.t !== 'op') continue;
    if (t.v === ')' || t.v === ']') d++;
    else if (t.v === '[') { if (d > 0) d--; }
    else if (t.v === '(') { if (d > 0) d--; else return toks[k - 1]?.t === 'ufn' || (toks[k - 1]?.t === 'id' && ['typeof', 'isa'].includes(toks[k - 1].v)) ? 'ufn' : toks[k - 1]?.t === 'id' && ['line', 'circle', 'arc', 'ellipse', 'earc', 'spline', 'contour'].includes(toks[k - 1].v) ? 'gen' : false; }
  }
  return false;
}
// «rect.pto2.x»: tras un nombre de un miembro (rect.pto2) puede venir «.propiedad»; se toma junto si esa variable existe (o, al leer sin valores, si es una de las conocidas).
function memberProp(full, src, at, vars, loose) {
  const pm = /^\.([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]\w*)/.exec(src.slice(at));
  if (pm && (loose ? /^(x|y|L|len|ang|r|d)$/.test(pm[1]) : vars && Object.prototype.hasOwnProperty.call(vars, full + '.' + pm[1]))) { const mas = loose ? { name: full + '.' + pm[1], ext: 0 } : memberProp(full + '.' + pm[1], src, at + pm[0].length, vars, false); return { name: mas.name, ext: pm[0].length + mas.ext }; } // «Pieza.Ext1.C3.area»
  return { name: full, ext: 0 };
}
const genName = (a, fn, what) => { if (typeof a?.str !== 'string' || !a.str.trim()) throw new Error(`${fn}: ${what} es un nombre entre comillas, p. ej. "A"`); return a.str.trim(); };
const genNum = (a, fn, what) => {
  if (!Number.isFinite(a?.v) || a.im || a.mat || a.fn) throw new Error(`${fn}: ${what} debe ser un número`);
  if (a.d && a.d.some((x) => x)) throw new Error(`${fn}: ${what} lleva unidades; las coordenadas van en unidades del dibujo (divide por la unidad, p. ej. L/1'mm)`);
  return a.v;
};
const genStyle = (a, fn) => { if (a === undefined) return undefined; if (typeof a?.str !== 'string') throw new Error(`${fn}: el tipo de línea es una cadena, p. ej. "eje"`); return a.str.trim(); };
// Igualdad de dos valores guardados como atributo (o de dos instancias): estructural y con la tolerancia de los numeros (una instancia dentro de otra tambien)
function objEq(a, b) {
  if (a?.gen?.k === 'obl' || b?.gen?.k === 'obl') return a?.gen?.k === 'obl' && b?.gen?.k === 'obl' && a.gen.items.length === b.gen.items.length && a.gen.items.every((o, i) => objEq(o, b.gen.items[i]));
  if (a?.gen?.k === 'ob' || b?.gen?.k === 'ob') {
    if (a?.gen?.k !== 'ob' || b?.gen?.k !== 'ob' || a.gen.cls !== b.gen.cls) return false;
    const ka = Object.keys(a.gen.f), kb = Object.keys(b.gen.f);
    return ka.length === kb.length && ka.every((q) => q in b.gen.f && objEq(a.gen.f[q], b.gen.f[q]));
  }
  if (typeof a?.str === 'string' || typeof b?.str === 'string') return a?.str === b?.str;
  if (a?.strs || b?.strs || a?.cells || b?.cells) return JSON.stringify(a?.strs || a?.cells) === JSON.stringify(b?.strs || b?.cells);
  const num = (x, y) => Math.abs(x - y) <= TOL * Math.max(1, Math.abs(x), Math.abs(y));
  const ma = a?.mat || a?.m || (a?.vec ? [a.vec] : null), mb = b?.mat || b?.m || (b?.vec ? [b.vec] : null);
  if (ma || mb) return !!ma && !!mb && ma.length === mb.length && ma.every((r, i) => r.length === mb[i].length && r.every((x, j) => num(x, mb[i][j]))) && JSON.stringify(a.d || null) === JSON.stringify(b.d || null);
  return num(a?.v, b?.v) && num(a?.im || 0, b?.im || 0) && JSON.stringify(a?.d || null) === JSON.stringify(b?.d || null);
}
// obj("Clase"; "a"; va; "b"; vb…): una instancia inmutable de una clase de valor (la crea el constructor que arma «%class Clase(a; b):», ver script.js)
// Un atributo guardado como argumento de una llamada (la forma de un resultado: la matriz es {m})
const objArg = (x) => (x.mat ? { m: x.mat, ...(x.mi ? { mi: x.mi } : {}), ...(x.d ? { d: x.d } : {}) } : x.vec ? { m: [x.vec], ...(x.d ? { d: x.d } : {}) } : x);
// Un valor como se guarda de atributo: el mismo formato que una variable (como keep, mas abajo)
const objField = (v, cls, k) => {
  if (v.fn || v.fnv) throw new Error(`${cls}: el atributo «${k}» no puede ser una función`);
  return v.cells ? { cells: v.cells } : isS(v) ? { ...v } : isM(v) ? { mat: v.m, ...(v.mi ? { mi: v.mi } : {}), ...(v.d ? { d: v.d } : {}) } : { v: v.v, ...(v.im ? { im: v.im } : {}), r: !!v.r, d: v.d };
};
const objShow = (cls, f) => cls + '(' + Object.entries(f).map(([k, x]) => k + '=' + (x.gen?.k === 'ob' ? x.str : typeof x.str === 'string' ? JSON.stringify(x.str) : Number.isFinite(x.v) ? +x.v.toPrecision(6) : x.mat || x.m || x.vec ? '[…]' : '?')).join(', ') + ')';
const mkList = (items, fn) => {
  for (const o of items) if (o?.gen?.k !== 'ob') throw new Error(`${fn}: una lista guarda instancias de una clase (%class), no números, textos ni otras listas`);
  if (items.length > LOOP_MAX) throw new Error(`${fn}: la lista no puede pasar de ${LOOP_MAX.toLocaleString('es')} elementos`);
  return { str: '[' + items.map((o) => o.str).join('; ') + ']', gen: { k: 'obl', items: items.map((o) => ({ str: o.str, gen: o.gen })) } };
};
const SF = {
  obj: { n: [1, 41], f: (A) => {
    const cls = genName(A[0], 'obj', 'la clase'), f = {};
    for (let i = 1; i + 1 < A.length; i += 2) f[genName(A[i], 'obj', 'el atributo')] = objField(A[i + 1], cls, A[i].str);
    return { str: objShow(cls, f), gen: { k: 'ob', cls, f } };
  } },
  // objcheck("Clase"; nargin; minimo; maximo): lo que arma el constructor de una clase con atributos por defecto (no se usa directamente)
  objcheck: { n: [4, 4], f: (A) => {
    const cls = genName(A[0], 'objcheck', 'la clase'), n = A[1].v, lo = A[2].v, hi = A[3].v;
    if (n < lo) throw new Error(`${cls} necesita al menos ${lo} atributo(s) (recibió ${n})`);
    if (n > hi) throw new Error(`${cls} recibe como máximo ${hi} atributo(s) (recibió ${n})`);
    return { v: 0, r: false };
  } },
  // objinh(self; "Madre"): lo que arma el constructor de una clase que extiende a otra: guarda la cadena de clases madre y calcula los atributos derivados de las madres (no se usa directamente)
  objinh: { n: [2, 2], f: (A) => {
    const o = A[0]; if (o?.gen?.k !== 'ob') throw new Error('objinh: el primer valor debe ser una instancia de una clase');
    const ext = []; let cur = genName(A[1], 'objinh', 'la clase madre');
    while (cur && !ext.includes(cur) && ext.length < 32) { ext.push(cur); cur = CALLER?.(cur + '.__ext', [{ v: 0, r: false }])?.str || ''; }
    const base = o.gen.base || Object.keys(o.gen.f);
    let x = { str: o.str, gen: { ...o.gen, base, ext } };
    for (const c of [...ext].reverse()) for (const n of (CALLER?.(c + '.__der', [{ v: 0, r: false }])?.str || '').split(',').filter(Boolean)) {
      const v = CALLER?.(c + '.' + n, [x]); if (!v) throw new Error(`«${c}» no define el atributo derivado «${n}»`);
      const f = { ...x.gen.f, [n]: objField(v, x.gen.cls, n) }; x = { str: objShow(x.gen.cls, f), gen: { ...x.gen, f } };
    }
    return x;
  } },
  // objstr(self): si la clase (o una madre) define el metodo str(self), ese texto es el que muestra la instancia
  objstr: { n: [1, 1], f: (A) => {
    const o = A[0]; if (o?.gen?.k !== 'ob') throw new Error('objstr: el valor debe ser una instancia de una clase');
    for (const c of [o.gen.cls, ...(o.gen.ext || [])]) { const r = CALLER?.(c + '.str', [o]); if (r) { if (typeof r.str !== 'string') throw new Error(`«${c}.str» debe dar una cadena`); return { str: r.str, gen: o.gen }; } }
    return o;
  } },
  // list(a; b; …): una lista de instancias (sin argumentos, vacia); push(L; o; …): otra lista con esas instancias al final (la original no cambia)
  list: { n: [0, 400], f: (A) => mkList(A, 'list') },
  push: { n: [2, 400], f: (A) => { if (A[0]?.gen?.k !== 'obl') throw new Error('push: el primer valor debe ser una lista (list(…)); para agregar un atributo a una instancia usa append'); return mkList([...A[0].gen.items, ...A.slice(1)], 'push'); } },
  // append(o; "a"; v): una copia con un atributo NUEVO (que la clase no declara); si ya existe, usa withattr. El atributo viaja con la instancia (withattr, herencia, ==, texto de pantalla)
  append: { n: [3, 3], f: (A) => {
    const o = A[0];
    if (o?.gen?.k !== 'ob') throw new Error('append: el primer valor debe ser una instancia de una clase');
    const k = genName(A[1], 'append', 'el atributo');
    if (k in o.gen.f) throw new Error(`append: «${o.gen.cls}» ya tiene «${k}»; para cambiarlo usa withattr`);
    const f = { ...o.gen.f, [k]: objField(A[2], o.gen.cls, k) };
    return { str: objShow(o.gen.cls, f), gen: { ...o.gen, f, base: o.gen.base || Object.keys(o.gen.f), extra: [...(o.gen.extra || []), k] } };
  } },
  // withattr(o; "a"; va; "b"; vb): una copia de la instancia con esos atributos cambiados (la misma clase); la original no cambia. Los atributos tienen que existir.
  withattr: { n: [3, 41], f: (A) => {
    const o = A[0];
    if (o?.gen?.k !== 'ob') throw new Error('withattr: el primer valor debe ser una instancia de una clase');
    const f = { ...o.gen.f };
    if (A.length % 2 === 0) throw new Error('withattr(o; "atributo"; valor; …): cada atributo lleva su valor');
    for (let i = 1; i + 1 < A.length; i += 2) { const k = genName(A[i], 'withattr', 'el atributo'); if (!(k in f)) throw new Error(`withattr: «${o.gen.cls}» no tiene «${k}» (atributos: ${Object.keys(o.gen.f).join(', ')})`); f[k] = objField(A[i + 1], o.gen.cls, k); }
    const again = CALLER?.(o.gen.cls, (o.gen.base || Object.keys(f).filter((q) => !o.gen.extra?.includes(q))).map((q) => objArg(f[q]))); // vuelve a pasar por el constructor (recalcula los atributos derivados)
    if (again?.gen?.k === 'ob') {
      const extra = o.gen.extra; if (!extra?.length) return again;
      const f2 = { ...again.gen.f }; for (const q of extra) f2[q] = f[q]; // los atributos agregados con append viajan con la copia
      const plain = again.str === objShow(again.gen.cls, again.gen.f);
      return { str: plain ? objShow(again.gen.cls, f2) : again.str, gen: { ...again.gen, f: f2, extra } };
    }
    return { str: objShow(o.gen.cls, f), gen: { k: 'ob', cls: o.gen.cls, f, ...(o.gen.base ? { base: o.gen.base } : {}), ...(o.gen.ext ? { ext: o.gen.ext } : {}) } };
  } },
  // objprop(o; "a"; v): lo que arma el constructor de una clase con atributos derivados: agrega el atributo derivado a la instancia (no se usa directamente)
  objprop: { n: [3, 3], f: (A) => {
    const o = A[0]; if (o?.gen?.k !== 'ob') throw new Error('objprop: el primer valor debe ser una instancia de una clase');
    const k = genName(A[1], 'objprop', 'el atributo'), f = { ...o.gen.f, [k]: objField(A[2], o.gen.cls, k) };
    return { str: objShow(o.gen.cls, f), gen: { k: 'ob', cls: o.gen.cls, f, base: o.gen.base || Object.keys(o.gen.f), ...(o.gen.ext ? { ext: o.gen.ext } : {}) } };
  } },
  point: { n: [2, 3], f: (A) => { // point(x; y): se llama como la variable; point("A"; x; y): con nombre explicito (p. ej. dentro de un for)
    const nm = A.length === 3 ? genName(A[0], 'point', 'el nombre') : implicitName(), i = A.length === 3 ? 1 : 0;
    const x = genNum(A[i], 'point', 'x'), y = genNum(A[i + 1], 'point', 'y'); GEN?.point(nm, x, y); return { str: nm, gen: { k: 'pt', x, y, ...(GEN?.cur?.() ? { ns: GEN.cur() } : {}) } }; // ns: el texto que lo genero; al usar la variable en otro texto, line/arc/circle saben de donde viene
  } },
  line: { n: [2, 3], f: (A) => { const a = genName(A[0], 'line', 'el primer punto'), b = genName(A[1], 'line', 'el segundo punto'); GEN?.line(a, b, genStyle(A[2], 'line'), { a: A[0].gen?.ns, b: A[1].gen?.ns }); const p = A[0].gen, q = A[1].gen; return { str: a + '-' + b, gen: { k: 'ln', ref: { k: 'ln', ns: GEN?.cur?.(), a, b, oa: p?.ns, ob: q?.ns }, ...(p?.k === 'pt' && q?.k === 'pt' ? { a: p, b: q } : {}) } }; } }, // ref: de donde sale, para que contour(...) lo reconozca
  arc: { n: [3, 4], f: (A) => { const c = genName(A[0], 'arc', 'el centro'), a = genName(A[1], 'arc', 'el primer extremo'), b = genName(A[2], 'arc', 'el segundo extremo'); GEN?.arc(c, a, b, genStyle(A[3], 'arc'), { c: A[0].gen?.ns, a: A[1].gen?.ns, b: A[2].gen?.ns }); const p = A[0].gen, q = A[1].gen; return { str: 'arc(' + c + ',' + a + '-' + b + ')', gen: { k: 'ar', ref: { k: 'ar', ns: GEN?.cur?.(), c, a, b, oc: p?.ns, oa: q?.ns, ob: A[2].gen?.ns }, ...(p?.k === 'pt' && q?.k === 'pt' ? { x: p.x, y: p.y, r: Math.hypot(q.x - p.x, q.y - p.y) } : {}) } }; } },
  // ellipse(c; a; b): una elipse de centro c, con a en el extremo del eje 1 y b en un punto del eje 2 (la distancia de b al eje 1 es el semieje menor); earc(c; a; b; p1; p2) es el
  // arco eliptico de p1 a p2 en sentido antihorario (p1 y p2 sobre la elipse). Todos son puntos creados con point; el tipo de linea es opcional.
  ellipse: { n: [3, 4], f: (A) => { const c = genName(A[0], 'ellipse', 'el centro'), a = genName(A[1], 'ellipse', 'el extremo del eje 1'), b = genName(A[2], 'ellipse', 'un punto del eje 2'); GEN?.ellipse(c, a, b, undefined, undefined, genStyle(A[3], 'ellipse'), { c: A[0].gen?.ns, a: A[1].gen?.ns, b: A[2].gen?.ns }); return { str: 'ellipse(' + c + ',' + a + ',' + b + ')', gen: { k: 'el', ref: { k: 'el', ns: GEN?.cur?.(), c, a, b, oc: A[0].gen?.ns, oa: A[1].gen?.ns, ob: A[2].gen?.ns }, ...(A[0].gen?.k === 'pt' ? { c: A[0].gen } : {}), ...(A[1].gen?.k === 'pt' ? { a: A[1].gen } : {}), ...(A[2].gen?.k === 'pt' ? { b: A[2].gen } : {}) } }; } },
  earc: { n: [5, 6], f: (A) => { const c = genName(A[0], 'earc', 'el centro'), a = genName(A[1], 'earc', 'el extremo del eje 1'), b = genName(A[2], 'earc', 'un punto del eje 2'), p1 = genName(A[3], 'earc', 'el punto donde empieza'), p2 = genName(A[4], 'earc', 'el punto donde termina'); GEN?.ellipse(c, a, b, p1, p2, genStyle(A[5], 'earc'), { c: A[0].gen?.ns, a: A[1].gen?.ns, b: A[2].gen?.ns, p1: A[3].gen?.ns, p2: A[4].gen?.ns }); return { str: 'earc(' + c + ',' + a + ',' + b + ',' + p1 + ',' + p2 + ')', gen: { k: 'el', ref: { k: 'el', ns: GEN?.cur?.(), c, a, b, p1, p2, oc: A[0].gen?.ns, oa: A[1].gen?.ns, ob: A[2].gen?.ns, op1: A[3].gen?.ns, op2: A[4].gen?.ns }, ...(A[0].gen?.k === 'pt' ? { c: A[0].gen } : {}), ...(A[1].gen?.k === 'pt' ? { a: A[1].gen } : {}), ...(A[2].gen?.k === 'pt' ? { b: A[2].gen } : {}), ...(A[3].gen?.k === 'pt' ? { p1: A[3].gen } : {}), ...(A[4].gen?.k === 'pt' ? { p2: A[4].gen } : {}) } }; } },
  spline: { n: [1, 3], f: (A) => {
    const v = A[0];
    if (!v?.strs || v.strs.length < 2) throw new Error('spline: los puntos son un vector de nombres, p. ej. ["A", "B", "C"] (al menos 2)');
    const names = v.strs.map((s) => s.trim());
    let closed = false, style;
    for (const o of A.slice(1)) { if (typeof o?.str !== 'string') throw new Error('spline: "cerrado" o el tipo de línea son cadenas, p. ej. "cerrado", "eje"'); const s = o.str.trim(); if (/^(cerrado|closed)$/i.test(s)) closed = true; else style = s; }
    if (closed && names.length < 3) throw new Error('spline: un spline cerrado necesita al menos 3 puntos');
    GEN?.spline(names, closed, style);
    return { str: 'spline(' + names.join(',') + ')', gen: { k: 'sp', ref: { k: 'sp', ns: GEN?.cur?.(), names, closed } } };
  } },
  // contour(l1; a1; l2; "nombre"): agrupa como un contorno los elementos que se dan (variables que guardan una linea, un arco o un spline
  // dibujados por un script); un texto suelto es el nombre del grupo. Se define por los elementos y no por los puntos: entre dos puntos
  // pueden pasar varios elementos y un mismo punto estar en mas de un contorno.
  contour: { n: [2, 50], f: (A) => {
    const refs = [];
    let name;
    for (const o of A) {
      if (o?.gen?.ref) refs.push(o.gen.ref);
      else if (typeof o?.str === 'string' && o.str.trim() && !o.gen) name = o.str.trim();
      else throw new Error('contour: los elementos son variables que guardan una línea, un arco o un spline, p. ej. contour(l1; a1; "perfil")');
    }
    if (refs.length < 2) throw new Error('contour: un contorno necesita al menos 2 elementos (variables que guardan una línea, un arco o un spline)');
    GEN?.contour(refs, name);
    return { str: 'contour(' + refs.length + ')' };
  } },
  circle: { n: [2, 3], f: (A) => { const c = genName(A[0], 'circle', 'el centro'), r = genNum(A[1], 'circle', 'el radio'); if (!(r > 0)) throw new Error('circle: el radio debe ser mayor que 0'); GEN?.circle(c, r, genStyle(A[2], 'circle'), { c: A[0].gen?.ns }); const p = A[0].gen; return { str: 'o(' + c + ')', ...(p?.k === 'pt' ? { gen: { k: 'ci', x: p.x, y: p.y, r } } : {}) }; } },
  // typeof(x) dice que es x («point», «line», «circle», «arc», «spline», «contour», «number»…) e isa(x; "tipo") da 1 si lo es y 0 si no: para una funcion
  // que recibe de todo (varargin) y decide segun lo que llega. Un objeto del dibujo (l5, c2, k1) llega a una funcion propia o a typeof por su nombre.
  typeof: { n: [1, 1], f: (A) => ({ str: typeOf(A[0]) }) },
  fieldnames: { n: [1, 1], f: ([a]) => {
    if (a?.gen?.k !== 'ob') throw Error('fieldnames necesita una instancia de una clase.');
    return { strs: Object.keys(a.gen.f), col: true };
  } },
  isa: { n: [2, 2], f: (A) => { const t = strArg(A[1], 'isa(x; tipo)', 'el tipo'); return { v: (t === 'earc' ? A[0]?.gen?.k === 'el' && A[0].gen.p1?.k === 'pt' : typeOf(A[0]) === t || (A[0]?.gen?.k === 'ob' && !!A[0].gen.ext?.includes(t))) ? 1 : 0, r: false }; } }, // «earc»: un arco eliptico (typeof dice «ellipse» de los dos; el arco tiene p1 y p2)
  // traces(valor; "etiqueta"): el mismo valor, y una fila en el panel Rastro (etiqueta, valor): para ver valores dentro de un script o de una funcion sin cambiar el resultado
  traces: { n: [1, 2], f: (A) => {
    if (A[1] !== undefined && !isS(A[1])) throw new Error('traces(valor; "etiqueta"): la etiqueta debe ser una cadena');
    if (traceSink) { if (traceSink.length < TRACE_MAX) traceSink.push({ label: A[1]?.str ?? '', text: traceText(A[0]), type: typeOf(A[0]) }); else traceSink.over = (traceSink.over || 0) + 1; }
    return A[0];
  } },
  // error("mensaje"): detiene el calculo con ese mensaje (para validar lo que recibe una funcion: else: error("solo T, L o R"))
  error: { n: [1, 1], f: (A) => { throw rt(strArg(A[0], 'error(mensaje)', 'el mensaje')); } },
  // num2str(x; "exacto"): el texto con que str2num devuelve el mismo valor (15 cifras, cadenas entre comillas, unidades como 5'mm, radianes como 'rad)
  num2str: { n: [1, 2], f: (A) => (isS(A[1]) ? { str: exactText(A[0], A[1]) } : { str: numText(A[0], A[1] !== undefined ? intArg(A[1], 'num2str(x, n)', 'n', 0, 12) : undefined) }) },
  string: { n: [1, 1], f: (A) => (A[0].strs ? A[0] : { str: numText(A[0]) }) },
  str2double: { n: [1, 1], f: (A) => { const t = strArg(A[0], 'str2double(s)').trim().replace(',', '.'), v = Number(t); if (!t || !Number.isFinite(v)) throw rt(`str2double: «${A[0].str}» no es un número`); return { v, r: false }; } },
  str2num: { n: [1, 1], f: (A) => SF.str2double.f(A) },
  eval: { n: [1, 2], f: () => { throw new Error('eval'); } }, // se calcula en call(): necesita las variables del dibujo
  sprintf: { n: [1, 50], f: sprintfA },
  strcat: { n: [1, 50], f: (A) => A.reduce((acc, a) => (acc ? strAdd(acc, a, 1) : (isS(a) ? a : (() => { throw strErr('strcat une cadenas'); })())), null) },
  upper: { n: [1, 1], f: (A) => strOrVec(A[0], 'upper(s)', (x) => x.toUpperCase()) },
  lower: { n: [1, 1], f: (A) => strOrVec(A[0], 'lower(s)', (x) => x.toLowerCase()) },
  strtrim: { n: [1, 1], f: (A) => strOrVec(A[0], 'strtrim(s)', (x) => x.trim()) },
  reverse: { n: [1, 1], f: (A) => strOrVec(A[0], 'reverse(s)', (x) => [...x].reverse().join('')) },
  simend: { n: [0, 1], f: (A) => { if (A.length && typeof A[0]?.str !== 'string') throw new Error('simend("nombre"): el nombre del controlador va entre comillas'); return { v: (A.length ? isSimEnding(A[0].str.trim()) : isSimEnding()) ? 1 : 0, r: false }; } }, // simend(): 1 solo en el paso que corre al terminar una simulacion; simend("nombre"): la de ese controlador (ver datastore.js)
  play: { n: [1, 1], f: (A) => { if (typeof A[0]?.str !== 'string') throw new Error('play("nombre"): el nombre del sonido va entre comillas'); return { v: soundPlay(A[0].str.trim()), r: false }; } }, // 1 si el dibujo tiene ese sonido (suena al confirmar el paso), 0 si no
  isempty: { n: [1, 1], f: (A) => ({ v: typeof A[0]?.str === 'string' ? (A[0].str === '' ? 1 : 0) : A[0]?.strs ? (A[0].strs.every((x) => x === '') ? 1 : 0) : 0, r: false }) }, // una cadena vacia; un numero o un vector nunca lo estan
  numel: { n: [1, 1], f: (A) => ({ v: A[0]?.gen?.k === 'obl' ? A[0].gen.items.length : A[0]?.strs ? A[0].strs.length : isM(A[0]) ? A[0].m.length * A[0].m[0].length : 1, r: false }) }, // tambien un vector de cadenas (el de strsplit)
  replace: { n: [3, 3], f: (A) => SF.strrep.f(A) }, // como strrep (MATLAB tiene los dos)
  strrep: { n: [3, 3], f: (A) => { const o = strArg(A[1], 'strrep(s, viejo, nuevo)', 'viejo'), nw = strArg(A[2], 'strrep(s, viejo, nuevo)', 'nuevo'); if (!o) throw new Error('strrep: el texto a reemplazar no puede estar vacío'); return strOrVec(A[0], 'strrep(s, viejo, nuevo)', (x) => x.split(o).join(nw)); } },
  strsplit: { n: [1, 2], f: (A) => { const t = strArg(A[0], 'strsplit(s, separador)'), d = A[1] ? strArg(A[1], 'strsplit(s, separador)', 'el separador') : null; return { strs: d ? t.split(d) : t.trim().split(/\s+/), col: true }; } }, // un vector columna, como los demas
  strjoin: { n: [1, 2], f: (A) => { if (!A[0].strs && typeof A[0].str !== 'string') throw new Error('strjoin(v, separador): v es un vector de cadenas'); const d = A[1] ? strArg(A[1], 'strjoin(v, separador)', 'el separador') : ' '; return { str: (A[0].strs || [A[0].str]).join(d) }; } },
  strlength: { n: [1, 1], f: (A) => (A[0].strs ? { m: A[0].col ? A[0].strs.map((x) => [[...x].length]) : [A[0].strs.map((x) => [...x].length)] } : { v: [...strArg(A[0], 'strlength(s)')].length, r: false }) },
  importData: { n: [1, 9], f: (A) => importData(A) }, // lee un archivo de la carpeta Datos como una matriz o un vector (ver importData mas abajo)
  contains: { n: [2, 2], f: (A) => bool(strArg(A[0], 'contains(s, patrón)').includes(strArg(A[1], 'contains(s, patrón)', 'el patrón'))) },
  startsWith: { n: [2, 2], f: (A) => bool(strArg(A[0], 'startsWith(s, patrón)').startsWith(strArg(A[1], 'startsWith(s, patrón)', 'el patrón'))) },
  endsWith: { n: [2, 2], f: (A) => bool(strArg(A[0], 'endsWith(s, patrón)').endsWith(strArg(A[1], 'endsWith(s, patrón)', 'el patrón'))) },
  strfind: { n: [2, 2], f: (A) => { // posiciones (desde 1) donde aparece el patron; 0 si no aparece
    const t = strArg(A[0], 'strfind(s, patrón)'), q = strArg(A[1], 'strfind(s, patrón)', 'el patrón'), out = [];
    if (q) for (let i = t.indexOf(q); i >= 0; i = t.indexOf(q, i + 1)) out.push(i + 1);
    return !out.length ? { v: 0, r: false } : out.length === 1 ? { v: out[0], r: false } : { m: [out] };
  } },
  strcmp: { n: [2, 2], f: (A) => cmpStr(A, (x) => x) },
  strcmpi: { n: [2, 2], f: (A) => cmpStr(A, (x) => x.toLowerCase()) },
  extractBefore: { n: [2, 2], f: (A) => ({ str: cut(A, 'extractBefore(s, patrón)', true) }) },
  extractAfter: { n: [2, 2], f: (A) => ({ str: cut(A, 'extractAfter(s, patrón)', false) }) },
  extractBetween: { n: [3, 3], f: (A) => {
    if (!isS(A[1]) && !isS(A[2])) { // con posiciones (desde 1, incluidas), como en MATLAB: extractBetween("abcdef", 2, 4) es "bcd"
      const t = strArg(A[0], 'extractBetween(s, inicio, fin)'), ch = [...t], a = A[1].v, b = A[2].v;
      if (![a, b].every(Number.isInteger) || a < 1 || b < a - 1 || b > ch.length) throw new Error(`extractBetween(s, inicio, fin): las posiciones van de 1 a ${ch.length} (inicio ≤ fin + 1)`);
      return { str: ch.slice(a - 1, b).join('') };
    }
    const t = strArg(A[0], 'extractBetween(s, inicio, fin)'), a = strArg(A[1], 'extractBetween(s, inicio, fin)', 'inicio'), b = strArg(A[2], 'extractBetween(s, inicio, fin)', 'fin'), i = t.indexOf(a); if (i < 0) throw rt(`extractBetween: «${a}» no aparece`); const j = t.indexOf(b, i + a.length); if (j < 0) throw rt(`extractBetween: «${b}» no aparece después de «${a}»`); return { str: t.slice(i + a.length, j) }; } },
};
function cmpStr(A, norm) { // strcmp(a, b): 1 si son iguales (0 si alguna no es cadena); con un vector, elemento por elemento
  const [a, b] = A, eq = (x, y) => (typeof x === 'string' && typeof y === 'string' && norm(x) === norm(y) ? 1 : 0);
  if (a.strs || b.strs) { const L = a.strs || b.strs.map(() => a.str), R = b.strs || a.strs.map(() => b.str); if (L.length !== R.length) throw new Error('strcmp: los vectores de cadenas deben tener el mismo tamaño'); return { m: [L.map((x, i) => eq(x, R[i]))] }; }
  return bool(eq(a.str, b.str));
}
function cut(A, fn, before) { // extractBefore / extractAfter con un patron (cadena) o una posicion (numero)
  const t = strArg(A[0], fn), q = A[1];
  if (isS(q)) { const i = t.indexOf(q.str); if (i < 0) throw rt(`${fn.split('(')[0]}: «${q.str}» no aparece`); return before ? t.slice(0, i) : t.slice(i + q.str.length); }
  const k = intArg(q, fn, 'la posición', 1, [...t].length);
  return before ? [...t].slice(0, k - 1).join('') : [...t].slice(k).join('');
}
const SFL = Object.fromEntries(Object.keys(SF).map((k) => [k.toLowerCase(), k])); // los nombres se escriben sin importar mayusculas (startsWith, startswith)

// Todos los nombres de funciones y constantes del evaluador (la referencia de la ayuda debe nombrarlos todos: test/funcref.test.mjs).
export const FUNC_NAMES = [...Object.keys(FUNCS), ...Object.keys(MULTI), ...MATFN, ...LAZY, ...Object.keys(NF), ...Object.keys(SF), ...Object.keys(CONSTS)];
addCalcFns([...Object.keys(FUNCS), ...Object.keys(MULTI), ...MATFN, ...LAZY, ...Object.keys(NF), ...Object.keys(SF), 'solve']); // se dibujan como funcion (ver asciimath.js)
// Con cadenas: un vector de cadenas es una lista (sin filas ni columnas). repmat(s; n; m) la repite n*m veces; horzcat/vertcat(a; b; …) unen cadenas y vectores de cadenas en uno.
function strLists(name, A, sep) {
  const items = (a) => (a.strs ? a.strs : [a.str]), LIM = 100000;
  if (name === 'repmat') {
    if (!isS(A[0])) throw new Error('repmat: lo que se repite es una cadena o un vector de cadenas');
    const num = (a, w) => { if (!a || isS(a) || isM(a) || !Number.isInteger(a.v) || a.v < 1 || a.v > 10000) throw new Error(`repmat(s; n; m): ${w} debe ser un entero de 1 a 10000`); return a.v; };
    const n = num(A[1], 'n'), m = A[2] ? num(A[2], 'm') : n, base = items(A[0]);
    if (base.length * n * m > LIM) throw new Error(`repmat: el vector de cadenas no puede pasar de ${LIM.toLocaleString('es')} elementos`);
    return { strs: Array.from({ length: n * m }, () => base).flat() };
  }
  if (!A.every(isS)) throw new Error(`${name}: no se mezclan cadenas y números (un número se convierte con num2str)`);
  const out = A.flatMap(items);
  if (out.length > LIM) throw new Error(`${name}: el vector de cadenas no puede pasar de ${LIM.toLocaleString('es')} elementos`);
  return { strs: out };
}
// horzcat(A, B, …) y vertcat(A, B, …): como [A, B] y [A; B]
function catM(A, horiz) {
  const Ms = A.map(asMat), d0 = Ms.find((a) => !zero0(a) && a.d)?.d;
  for (const a of Ms) if (!sameDim(a.d, d0) && !(a.m.every((r) => r.every((x) => x === 0)) && !a.d)) throw new Error(`${horiz ? 'horzcat' : 'vertcat'}: los bloques deben tener las mismas unidades`);
  const Ps = Ms.map(cm);
  if (horiz) {
    const h = Ps[0].length; if (Ps.some((P) => P.length !== h)) throw new Error('horzcat: los bloques deben tener el mismo número de filas');
    return withD(fromCm(Array.from({ length: h }, (_, i) => Ps.flatMap((P) => P[i]))), d0);
  }
  const w = Ps[0][0].length; if (Ps.some((P) => P[0].length !== w)) throw new Error('vertcat: los bloques deben tener el mismo número de columnas');
  return withD(fromCm(Ps.flat()), d0);
}

// Ángulos del dibujo (opción «Ángulos en: grados / radianes» del documento, doc.angles): los textos de cálculo y las gráficas
// evalúan con este valor por defecto; las cotas y los actuadores lo fijan explícito (siempre en grados).
let DEF_RAD = false;
// Una llamada que recibe una formula «f::…» («Hesse(f)=») se calcula de forma simbolica y despues con numeros: un programa que deriva su
// parametro necesita la formula, no su valor. symbolic.js pone aqui su calculo al cargarse (este modulo no lo importa: symbolic.js lo importa a el).
let SYM_CALL = null;
export const DERIV_MAX = 50; // el orden mayor de deriv: hasta 4 con diferencias finitas; mas, con la derivada simbolica (exacta)
export const setSymCall = (f) => { SYM_CALL = f; };
// Tolerancia de las comparaciones (opción del dibujo doc.approxTol, en Configuración): a ≈ b, a == b, a < b… tratan como iguales a dos valores con |a − b| ≤ tol·máx(1, |a|, |b|) (con unidades, sin el 1)
export const APPROX_TOL = 1e-12;
let TOL = APPROX_TOL;
export const approxTol = () => TOL;
// Las posiciones que el usuario no definio en una matriz o un vector (al asignar un elemento mas alla del final, o a una variable que no existia):
// 0 por defecto, para que se pueda calcular; "" si el dibujo lo pide (doc.emptyCells === 'str', la casilla del editor de matrices).
let EMPTY_STR = false;
export const emptyIsStr = () => EMPTY_STR;
export const setAngleMode = (doc) => { EMPTY_STR = doc?.emptyCells === 'str'; DEF_RAD = doc?.angles === 'rad'; TOL = Number(doc?.approxTol) > 0 ? Number(doc.approxTol) : APPROX_TOL; setSci(doc?.sciAt); setDecimal(doc?.decimal); setUnitSystem(doc?.units); setDrawUnit(doc?.mmu); docUnitsHook(doc); }; // el indicador decimal del dibujo va con la opcion de angulos: se activan juntos
export const angleRad = () => DEF_RAD;

// Dibujos anteriores (sin indicador decimal) leen «0,0» como un decimal: «f(0.7,0,0)» daba error. Si la lectura de siempre falla y la expresion
// tiene comas, se reintenta con punto decimal (la coma separa); lo que ya funcionaba no cambia.
export function evalExpr(src, opts = {}) {
  if (evalDepth === 0) { loopN = 0; loopT0 = 0; }
  evalDepth++;
  try { return evalExpr0(src, opts); } finally { evalDepth--; }
}
const ARITY_RE = /» recibe (?:un|de )?\d* ?valor|lleva \d+ valores/;
// «rows(f(x))», «size(g(a; b))» con un nombre sin valor dentro, solas o dentro de otra expresion («rows(f(x))+1»): el tamaño de un resultado no
// necesita los valores. Cada medida se cambia por su valor, medido en el resultado simbolico de la llamada (f(x):[x_1^2-4; 2*x_1+4*x_2] da 2×1), y
// la expresion se calcula de nuevo. null si no hay ninguna que se pueda medir.
function shapeOfCall(src, opts, e) {
  if (!SYM_CALL || typeof src !== 'string' || !/^No reconozco/.test(e?.message || '')) return null;
  const re = /(?<![A-Za-z0-9_α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ.])(rows|cols|size|numel|len|length)\s*\(/g;
  let out = '', last = 0, any = false, m;
  while ((m = re.exec(src))) {
    const from = m.index + m[0].length;
    let d = 0, j = from;
    for (; j < src.length; j++) { const c = src[j]; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') { if (!d) break; d--; } }
    if (j >= src.length || src[j] !== ')') break;
    let sh = null;
    try { sh = matShape(SYM_CALL(src.slice(from, j), opts?.vars)); } catch (e2) { /* se deja como estaba */ }
    if (sh) {
      const f = m[1], q = f === 'rows' ? String(sh[0]) : f === 'cols' ? String(sh[1]) : f === 'size' ? '[' + sh[0] + elemChar() + ' ' + sh[1] + ']' : f === 'numel' ? String(sh[0] * sh[1]) : String(Math.max(sh[0], sh[1]));
      out += src.slice(last, m.index) + q; last = j + 1; any = true;
    }
    re.lastIndex = j + 1;
  }
  if (!any) return null;
  return evalExpr0(out + src.slice(last), opts); // si falla, el motivo es el que queda (otro nombre sin valor)
}
function evalExpr0(src, opts) {
  try { return evalExpr1(src, opts); } catch (e) {
    const sh = shapeOfCall(src, opts, e); // rows(f(x)) con x sin valor: el tamano no necesita los valores
    if (sh) return sh;
    if (decimalMode() !== null || typeof src !== 'string' || !src.includes(',')) throw e;
    setDecimal('.');
    // si las dos lecturas fallan, vale el motivo de la primera, salvo que sea un numero de valores: «H(1,1)_(3,1)» leido con coma decimal es
    // H(1.1) («H recibe 2 valores»), y el motivo real es el de la lectura con punto («fuera de rango»)
    try { return evalExpr1(src, opts); } catch (e2) { throw ARITY_RE.test(e.message) && !ARITY_RE.test(e2.message) ? e2 : e; } finally { setDecimal(null); }
  }
}
// Programas en las formulas (como en SMath): seq(a, b, …, r) hace todo en orden y vale lo ultimo; for(i, a..b, cuerpo) y
// while(condicion, cuerpo) repiten. Dentro, «s:valor» asigna una variable LOCAL: vale solo en esa formula (no crea variables del
// documento ni cambia el orden de lectura). withLocals copia las variables (para no tocar las de afuera) y da un lugar a cada nombre que se
// asigna o que es la variable de un for, para poder leer la formula antes de que tenga valor.
const PROG_RE = /(?:^|[^A-Za-z0-9_])(?:seq|for|while)\s*\(/i;
const ASG_RE = /(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_'.])([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*'*)\s*:(?!=)/g;
const ASG_IDX_RE = /(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_'.])([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]*)_\((?:[^()]|\([^()]*\))*\)\s*:(?![:=])/g;
const ASG_BRACE_RE = /(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_'.])([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*?(?:_\{[^{}()\n]+\}(?:\^\{[^{}()\n]+\})?|\^\{[^{}()\n]+\}))\s*:(?![:=])/g; // «masa_{tot}:5»: el subindice entre llaves es parte del nombre
const FOR_RE = /(?:^|[^A-Za-z0-9_])for\s*\(\s*([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*'*)\s*[,;]/g;
// own: vars es de uso exclusivo de esta evaluacion (la copia que armo callUser, o la que dejo otro paso): el programa le asigna sus locales sin copiarla otra vez
function withLocals(s, vars, own = false) {
  if (!PROG_RE.test(s)) return vars;
  const out = own && vars ? vars : { ...(vars || {}) }, names = new Set();
  for (const re of [ASG_RE, ASG_BRACE_RE, FOR_RE]) for (const m of s.matchAll(re)) names.add(normName(m[1]));
  for (const m of s.matchAll(ASG_IDX_RE)) { const b = normName(m[1]); if (!Object.prototype.hasOwnProperty.call(out, b)) names.add(b); } // «v_(1,3):5» con v sin valor: v es local y se crea al asignarle el elemento
  // «C_n:…» con n el contador de un for: tambien es una posicion de C (C_n sin parentesis lo es cuando n es un contador), asi que C es
  // local desde el comienzo; si no, C nacia dentro del cuerpo del for y se perdia al salir (un bloque que arma C_2, C_3… no la entregaba)
  const counters = new Set([...s.matchAll(FOR_RE)].map((m) => normName(m[1])));
  if (counters.size) for (const m of s.matchAll(ASG_RE)) { const sb = /^(.+)_([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]*)$/.exec(normName(m[1])); if (sb && counters.has(sb[2]) && !Object.prototype.hasOwnProperty.call(out, sb[1])) names.add(sb[1]); }
  // «v_1:…» (cifras) es lo mismo que «v_(1):…»: el elemento 1 de v (v_(i) = v_i con i entero positivo); v es local desde el comienzo, y no se crea una variable «v_1»
  for (const m of s.matchAll(ASG_RE)) { const dg = /^([^.]+?)_([1-9]\d*)$/.exec(normName(m[1])); if (dg && !Object.prototype.hasOwnProperty.call(out, dg[1])) names.add(dg[1]); }
  const has = (n) => Object.prototype.hasOwnProperty.call(out, n) || names.has(n);
  const usedProps = new Set(); // los «nombre.prop» que el texto lee: una variable local asignada con un objeto dibujado los tendra
  for (const m of s.matchAll(/(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_'.])([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)\.((?:a|b|c|p1|p2)\.(?:x|y)|x|y|L|len|ang|r|d|n|area|a|b|c|p1|p2)(?![A-Za-z0-9_])/g)) { usedProps.add(normName(m[1]) + '.' + m[2]); if (m[2].includes('.')) usedProps.add(normName(m[1]) + '.' + m[2].split('.')[0]); } // «o.a.x» pide tambien «o.a»
  const anyProps = new Set(); // todo «nombre.atributo» que el texto lee, aunque el atributo no sea de los de un elemento (los de una instancia de clase)
  for (const m of s.matchAll(/(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_'.])([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)((?:\.[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9_]*)+)(?!\()/g)) { const p = m[2].split('.').slice(1); for (let i = 1; i <= p.length; i++) anyProps.add(normName(m[1]) + '.' + p.slice(0, i).join('.')); }
  for (const n of names) {
    const ip = indexParts(n);
    if (ip && ip.base !== n && has(ip.base) && !Object.prototype.hasOwnProperty.call(out, n)) continue; // «v_1:…»: un elemento de v, no una variable nueva (stmt avisa)
    if (!Object.prototype.hasOwnProperty.call(out, n)) {
      out[n] = { v: NaN, r: false, loc: true, unset: true };
      const drawn = GEN_RE.test(s);
      for (const k of anyProps) if (k.startsWith(n + '.') && !Object.prototype.hasOwnProperty.call(out, k)) out[k] = { v: NaN, r: false, loc: true, unset: true }; // o.p de una instancia de clase (%class): sus atributos se conocen al asignarla
      for (const pr of GEN_KEYS) if ((drawn || usedProps.has(n + '.' + pr)) && !Object.prototype.hasOwnProperty.call(out, n + '.' + pr)) out[n + '.' + pr] = { v: NaN, r: false, loc: true, unset: true }; // pto2.x, s1.L de lo que dibuja la variable, o de un punto que le llega (pt:varargin_1, luego pt.x) (se llenan al asignarla)
    }
    else if (!out[n]?.fn && !out[n]?.loc) out[n] = { ...out[n], loc: true }; // ya existe afuera (b:-0.113) y el programa lo asigna (b:[…]): b_k es un indice aunque afuera b sea un numero; conserva su valor por si se lee antes
  }
  return out;
}
// Tope de los ciclos: un while que no termina congelaria la app (todo se recalcula al arrastrar, al escribir, en cada paso de una
// simulacion). Se cuentan las vueltas de toda una evaluacion (tambien las de las funciones que llama) y el tiempo.
export const LOOP_MAX = 100000, LOOP_MS = 1500;
let loopN = 0, loopT0 = 0, evalDepth = 0;
function loopTick() {
  if (++loopN > LOOP_MAX) throw new Error(`El ciclo pasó de ${LOOP_MAX.toLocaleString('es')} vueltas: revisa la condición del while o el rango del for`);
  if (!loopT0) loopT0 = Date.now();
  else if ((loopN & 255) === 0 && Date.now() - loopT0 > LOOP_MS) throw new Error(`El ciclo tardó más de ${LOOP_MS / 1000} s: revisa la condición del while o el rango del for`);
}
// La notacion de una sumatoria o productoria, «sum_(k=1)^8(k^2)» y «prod_(k=1)^n(k)» (en AsciiMath se dibuja Σ y Π), se calcula como
// sumatoria(k^2; k; 1; 8) y productoria(k; k; 1; n). El sumando va entre parentesis: sin ellos no se sabe donde termina.
const matchClose = (s, open) => { let d = 0, q = false; for (let i = open; i < s.length; i++) { const c = s[i]; if (c === '"') q = !q; if (q) continue; if (c === '(') d++; else if (c === ')' && --d === 0) return i; } return -1; };
function rewriteSums(S) {
  const re = /(?<![A-Za-z0-9_α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ\\])\\?(sum|prod)\s*_\(/g; // también «\sum» y «\prod» (como en LaTeX)
  let m, out = S;
  for (let guard = 0; guard < 40 && (re.lastIndex = 0, m = (() => { re.lastIndex = 0; let f; while ((f = re.exec(out))) { const o = f.index + f[0].length - 1, c = matchClose(out, o); if (c > 0 && /^\s*[A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ_][A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ_0-9]*\s*=/.test(out.slice(o + 1, c))) return { f, o, c }; } return null; })()); guard++) {
    const { f, o, c } = m, hm = /^\s*([A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ_][A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ_0-9]*)\s*=\s*([\s\S]+)$/.exec(out.slice(o + 1, c)), name = f[1] === 'sum' ? 'sum' : 'prod';
    let q = c + 1; while (out[q] === ' ') q++;
    if (out[q] !== '^') throw new Error('«sum_(k=…)» necesita el límite superior y el sumando entre paréntesis: sum_(k=1)^8(k)');
    q++; while (out[q] === ' ') q++;
    let hi, qe;
    if (out[q] === '(') { qe = matchClose(out, q); if (qe < 0) throw new Error('Falta cerrar un paréntesis'); hi = out.slice(q + 1, qe); qe++; } else { const hm2 = /^[A-Za-z0-9_.α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ]+/.exec(out.slice(q)); if (!hm2) throw new Error('Falta el límite superior de la sumatoria: sum_(k=1)^8(k)'); hi = hm2[0]; qe = q + hi.length; }
    let r = qe; while (out[r] === ' ') r++;
    if (out[r] !== '(') throw new Error('El sumando va entre paréntesis: sum_(k=1)^8(k), no sum_(k=1)^8 k');
    const re2 = matchClose(out, r);
    if (re2 < 0) throw new Error('Falta cerrar un paréntesis');
    out = out.slice(0, f.index) + `${name === 'sum' ? 'sumatoria' : 'productoria'}(${out.slice(r + 1, re2)}; ${hm[1]}; ${hm[2].trim()}; ${hi.trim()})` + out.slice(re2 + 1);
  }
  return out;
}
// La notacion de una integral, «int_0^3(x^2)dx», «int_(a)^(b) f(x) dx» (en AsciiMath se dibuja ∫), se calcula como integral(x^2; x; 0; 3). El diferencial («dx», «dt»)
// cierra el integrando y dice la variable; va separado de lo que lo precede (un espacio o «)»). Los limites: un numero, un nombre o algo entre parentesis.
function rewriteIntegrals(S) {
  const re = /(?<![A-Za-z0-9_α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ\\])\\?int\s*_/g, bound = (out, q) => {
    while (out[q] === ' ') q++;
    if (out[q] === '(') { const e = matchClose(out, q); return e < 0 ? null : { text: out.slice(q + 1, e), end: e + 1 }; }
    const m = /^-?[A-Za-z0-9_.α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ]+/.exec(out.slice(q));
    return m ? { text: m[0], end: q + m[0].length } : null;
  };
  let out = S;
  for (let guard = 0; guard < 40; guard++) {
    // de la ultima a la primera: en «int_0^2 int_0^x y dy dx» la de adentro cierra con el primer diferencial y la de afuera con el siguiente
    let f = null, lo = null, q = 0;
    for (const c of [...out.matchAll(re)].reverse()) {
      const l = bound(out, c.index + c[0].length);
      let r = l ? l.end : 0; while (out[r] === ' ') r++;
      if (l && out[r] === '^') { f = c; lo = l; q = r; break; } // lo demas no es la notacion de una integral (p. ej. un nombre con subindice)
    }
    if (!f) break;
    const hi = bound(out, q + 1);
    if (!hi) throw new Error('Falta el límite superior de la integral: int_0^3(x^2)dx');
    let i = hi.end, d = 0, quote = false, end = -1, v = '';
    for (; i < out.length; i++) {
      const c = out[i];
      if (c === '"') quote = !quote;
      if (quote) continue;
      if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--;
      else if (d === 0 && c === 'd' && !/[A-Za-z0-9_α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ.]/.test(out[i - 1] || ' ')) {
        const m = /^d([A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ][A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ0-9_]*)(?![A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ0-9_(])/.exec(out.slice(i));
        if (m && out.slice(hi.end, i).trim()) { end = i + m[0].length; v = m[1]; break; }
      }
    }
    if (end < 0) throw new Error('Falta el diferencial de la integral (dx, dt…), separado del integrando: int_0^3(x^2)dx');
    const body = out.slice(hi.end, end - 1 - v.length).trim();
    out = out.slice(0, f.index) + `integral(${body}; ${v}; ${lo.text.trim()}; ${hi.text.trim()})` + out.slice(end);
  }
  return out;
}
// La integral indefinida, «int(x^2)dx» (se dibuja ∫ x² dx), es integral(x^2; x): una formula, que se calcula con «==» (ver symbolic.js).
function rewriteIndef(S) {
  const re = /(?<![A-Za-z0-9_α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ\\])\\?int\s*\(/g;
  let out = S;
  for (let guard = 0; guard < 40; guard++) {
    let hit = null;
    for (const c of [...out.matchAll(re)].reverse()) {
      const o = c.index + c[0].length - 1, e = matchClose(out, o);
      if (e < 0) continue;
      const m = /^\s*d([A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ][A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ0-9_]*)(?![A-Za-zα-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ0-9_(])/.exec(out.slice(e + 1));
      if (m) { hit = { c, o, e, m }; break; }
    }
    if (!hit) break;
    const { c, o, e, m } = hit;
    out = out.slice(0, c.index) + `integral(${out.slice(o + 1, e)}; ${m[1]})` + out.slice(e + 1 + m[0].length);
  }
  return out;
}
export function rewriteSeries(S) {
  if (!/\\?int\s*[_(]|(sum|prod)\s*_\(/.test(S)) return S;
  return rewriteIntegrals(rewriteIndef(rewriteSums(S)));
}
// La incognita de fzero(…; x; …) puede no existir todavia: se le da un lugar para poder leer la formula (no tiene valor; lo pone fzero).
const FVN = new Set(); // nombres de las funciones con un parametro «G(s)» en su firma (ver script.js): su argumento es una expresion de s
export const noteFvarsFn = (n) => { FVN.add(String(n)); };
function withUnknowns(s, vars) {
  const fvHit = FVN.size > 0 && [...FVN].some((n) => s.includes(n));
  if (!fvHit && !/fzero|integral|deriv|sumatoria|productoria|\bode\s*\(/i.test(s)) return vars;
  let out = vars;
  const lt = tokenizeC(s, vars, true);
  for (let i = 0; i < lt.length; i++) {
    if (lt[i].t === 'id' && lt[i].v === 'ode' && lt[i + 1]?.t === 'op' && lt[i + 1].v === '(') { // ode(…; t; [h; v]; …): la variable independiente y los estados no existen todavia fuera de la llamada
      let d = 0, a = 0;
      for (let j = i + 2; j < lt.length; j++) {
        const t = lt[j];
        if (t.t === 'op' && (t.v === '(' || t.v === '[')) d++;
        else if (t.t === 'op' && (t.v === ')' || t.v === ']')) { if (d === 0) break; d--; }
        else if (t.t === 'sep' && d === 0) a++;
        else if ((a === 1 || a === 2) && (t.t === 'var' || t.t === 'ufn') && !(vars && Object.prototype.hasOwnProperty.call(vars, t.v))) { out = { ...(out || {}) }; out[t.v] = { v: NaN, r: false, unk: true }; }
      }
      continue;
    }
    const uf = lt[i].t === 'ufn' ? vars?.[lt[i].v]?.fn : null;
    if (uf?.fvars && lt[i + 1]?.t === 'op' && lt[i + 1].v === '(') { // «bode(H(s))»: la s del argumento no es una variable del dibujo, es la que declara la firma
      let d = 0, a = 0;
      for (let j = i + 2; j < lt.length; j++) {
        const t = lt[j];
        if (t.t === 'op' && (t.v === '(' || t.v === '[')) d++;
        else if (t.t === 'op' && (t.v === ')' || t.v === ']')) { if (d === 0) break; d--; }
        else if (t.t === 'sep' && d === 0) a++;
        else if ((t.t === 'var' || t.t === 'ufn') && uf.fvars[uf.params[a]]?.includes(t.v) && !(vars && Object.prototype.hasOwnProperty.call(vars, t.v))) { out = { ...(out || {}) }; out[t.v] = { v: NaN, r: false, unk: true }; }
      }
      continue;
    }
    if (!(lt[i].t === 'id' && (lt[i].v === 'fzero' || lt[i].v === 'integral' || lt[i].v === 'deriv' || lt[i].v === 'sumatoria' || lt[i].v === 'productoria') && lt[i + 1]?.t === 'op' && lt[i + 1].v === '(')) continue; // la incognita de fzero o la variable de integral
    let d = 0, j = i + 2;
    for (; j < lt.length; j++) { const t = lt[j]; if (t.t === 'op' && (t.v === '(' || t.v === '[')) d++; else if (t.t === 'op' && (t.v === ')' || t.v === ']')) { if (d === 0) break; d--; } else if (t.t === 'sep' && d === 0) break; }
    const x = lt[j]?.t === 'sep' ? lt[j + 1] : null;
    // una funcion definida antes con el mismo nombre (F(x) y luego fzero(…; F; …)) tambien queda tapada: dentro de fzero, F es la incognita
    if ((x?.t === 'var' || x?.t === 'ufn') && !(vars && Object.prototype.hasOwnProperty.call(vars, x.v) && !vars[x.v]?.fn)) { out = { ...(out || {}) }; out[x.v] = { v: NaN, r: false, unk: true }; }
  }
  return out;
}
// f'(a), f''(a): la derivada de la funcion f (de un solo parametro) cuando f' no esta definida: deriv(f(x); x; n). Una f' definida (por el usuario) manda,
// como hasta ahora: la prima sigue siendo parte del nombre (Se', σ'_(a), f'(x) como funcion propia).
const PRIME_CALL = /(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_.'])([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)('+)\s*\(/g;
// odesolve(ecuaciones; condiciones; [y(t); …]; a; b): las incognitas y su variable no existen fuera de la llamada: se les da un lugar (y también y', y'', …:
// una prima, no una unidad, como en «v'(t)»). Lo que ya existe en el dibujo no se toca.
const ODE_UNKNOWN = /([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)'*\s*\(\s*([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)\s*\)/g; // «h(t)», «v'(t)»
function splitTop(str) { // los argumentos de una llamada (fuera de parentesis y corchetes), separados por «;» (o «,» si la coma no es decimal)
  const out = []; let d = 0, cur = '', q = false;
  for (const c of str) {
    if (c === '"') q = !q;
    if (!q) { if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; }
    if (!q && d === 0 && (c === ';' || (c === ',' && decimalMode() !== ','))) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}
const NM0 = '[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*';
// ¿El argumento es la lista de funciones desconocidas «[h(t); v(t)]»? (si no, es el principio del intervalo: las incognitas se deducen de las ecuaciones)
const ODE_LIST = new RegExp(`^\\s*\\[?\\s*${NM0}'*\\s*\\(\\s*${NM0}\\s*\\)(\\s*[;,]\\s*${NM0}'*\\s*\\(\\s*${NM0}\\s*\\)\\s*)*\\]?\\s*$`);
// Las incognitas de unas ecuaciones escritas como en el papel: los «nombre(variable)» (con o sin primas) cuyo nombre no existe en el dibujo ni es una funcion
// de la app; la variable es lo que va dentro del parentesis (t). Devuelve { names, t }.
function odeInfer(text, vars) {
  const names = [], ts = new Set(), re = new RegExp(`(${NM0})('*)\\s*\\(\\s*(${NM0})\\s*\\)`, 'g');
  const free = (n) => !(vars && Object.prototype.hasOwnProperty.call(vars, n) && !vars[n]?.unk) && !isReservedName(n);
  for (const m of text.matchAll(re)) {
    if (!free(m[1])) continue;
    if (!names.includes(m[1])) names.push(m[1]);
    if (!(vars && Object.prototype.hasOwnProperty.call(vars, m[3]) && !vars[m[3]]?.unk)) ts.add(m[3]);
  }
  return { names, t: ts.size === 1 ? [...ts][0] : null };
}
function odesolveNames(s, vars) {
  let out = vars, from = 0, o;
  const add = (nm) => { if (!Object.prototype.hasOwnProperty.call(out, nm)) { if (out === vars) out = { ...vars }; out[nm] = { v: NaN, r: false, unk: true }; } };
  while ((o = s.indexOf('odesolve', from)) >= 0) {
    from = o + 8;
    const open = /^\s*\(/.exec(s.slice(from));
    if (!open) continue;
    const op = from + open[0].length - 1, cl = matchClose(s, op);
    if (cl < 0) continue;
    const args = splitTop(s.slice(op + 1, cl)), third = args[2] || '';
    if (ODE_LIST.test(third) || /^\s*\[/.test(third)) { // la lista (o algo entre corchetes: intento de lista, lazyOdesolve avisa que falta la variable)
      for (const m of third.matchAll(ODE_UNKNOWN)) {
        for (let k = 0; k < 8; k++) add(m[1] + "'".repeat(k));
        add(m[2]);
      }
      let text = args[0] || ''; // también las de las ecuaciones: si la lista omite una función, el aviso es «hay 1 función y 2 ecuaciones», no «no reconozco θ»
      for (const m of ((args[0] || '') + ' ' + (args[1] || '')).matchAll(new RegExp(NM0, 'g'))) { const f = vars?.[m[0]]; if (f?.formula && typeof f.fn?.body === 'string') text += ' ' + f.fn.body; }
      for (const nm of odeInfer(text, vars).names) for (let k = 0; k < 8; k++) add(nm + "'".repeat(k));
    } else { // sin la lista: se deducen de las ecuaciones (y de las formulas que se nombran en ellas: ec1::r(t)'' == …)
      let text = args[0] || '';
      for (const m of ((args[0] || '') + ' ' + (args[1] || '')).matchAll(new RegExp(NM0, 'g'))) { const f = vars?.[m[0]]; if (f?.formula && typeof f.fn?.body === 'string') text += ' ' + f.fn.body; }
      const inf = odeInfer(text, vars);
      for (const nm of inf.names) for (let k = 0; k < 8; k++) add(nm + "'".repeat(k));
      if (inf.names.length && inf.t) add(inf.t);
    }
  }
  return out;
}
function withPrimes(s, vars) {
  if (s.includes('odesolve')) vars = odesolveNames(s, vars || {});
  if (!vars) return vars;
  if (!s.includes("'")) return vars;
  let out = vars, m;
  PRIME_CALL.lastIndex = 0;
  while ((m = PRIME_CALL.exec(s))) {
    const name = m[1] + m[2], base = vars[m[1]];
    if (Object.prototype.hasOwnProperty.call(out, name) || !base?.fn || base.formula) continue;
    const ps = base.fn.params;
    if (ps.length !== 1 || ps[0] === 'varargin') throw new Error(`«${name}» es la derivada de «${m[1]}», que recibe ${ps.length} valores: escribe deriv(${m[1]}(${ps.join('; ')}); ${ps[0] || 'x'})`);
    if (out === vars) out = { ...vars };
    out[name] = { fn: { params: [ps[0]], body: `deriv(${m[1]}(${ps[0]}); ${ps[0]}; ${m[2].length})` } };
  }
  return out;
}
// Quien llama a una funcion propia desde donde se esta evaluando ahora (lo usa with, que vuelve a pasar por el constructor de la clase); evalExpr1 lo pone y lo restaura
let CALLER = null;
function evalExpr1(src, opts = {}) { const prev = CALLER; try { return evalExpr1b(src, opts); } finally { CALLER = prev; } }
function evalExpr1b(src, { radians = DEF_RAD, vars = null, allowMat = false, allowCplx = false, depth = 0, globals = null, members = null, scope = null, ownVars = false } = {}) {
  CALLER = (n, A) => (vars?.[n]?.fn ? callUser(n, A) : null);
  const S = rewriteSeries(String(src ?? ''));
  { const v1 = withPrimes(S, vars), v2 = withUnknowns(S, v1); vars = withLocals(S, v2, (ownVars && v2 === vars) || v2 !== vars); }
  if (scope) scope.v = vars; // el alcance de un script: las variables con que se calcula su programa (ver callUser)
  const toks = tokenizeC(S, vars);
  if (!toks.length) throw new Error('Escribe un valor');
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v) => peek()?.t === 'op' && peek().v === v;
  const startsFactor = () => { const k = peek(); return k && (k.t === 'num' || k.t === 'id' || k.t === 'var' || k.t === 'ufn' || k.t === 'idx' || k.t === 'unit' || k.t === 'sqrt' || (k.t === 'op' && (k.v === '(' || k.v === '['))); };
  const bin = (a, b, v) => ({ v, r: a.r || b.r });
  // Unidades: d es la dimension de un escalar (sin d, un numero sin unidades). Sumar pide la misma; multiplicar y dividir las combinan.
  // Un vector o una matriz lleva una sola dimension para todos sus elementos (d); wd la pone en un resultado.
  const wd = (x, d) => { if (d) x.d = d; else delete x.d; return x; };
  // Funciones de un argumento con unidades (escalar o elemento a elemento): la raiz las parte a la mitad, abs y el redondeo las conservan,
  // signo no las lleva; el resto pide un numero sin unidades.
  const fnDim = (name, a) => {
    if (!a.d) return undefined;
    if (name === 'sqrt' || name === 'raiz') return powDim(a.d, 0.5);
    if (KEEP_U.has(name)) return a.d;
    if (name === 'sign' || name === 'signo') return undefined;
    throw new Error(`«${name}» necesita un número sin unidades (recibió ${unitMsg(a.d)})`);
  };
  // Funciones de varios argumentos con unidades: los valores deben tener la misma dimension; el resultado la conserva (atan2 da un angulo).
  const multiDim = (name, A) => {
    if (!A.some((x) => x.d)) return undefined;
    if (name === 'round' || name === 'redondear') { if (A[1]?.d) throw new Error('round(x; n): n es un número sin unidades'); return A[0].d; }
    if (name === 'nthroot') { if (A[1].d) throw new Error('nthroot(x, n): n es un número sin unidades'); return powDim(A[0].d, 1 / A[1].v); } // nthroot(27'm^3, 3) = 3 m
    if (name === 'gcd' || name === 'lcm' || name === 'nchoosek') throw new Error(`«${name}» necesita números enteros sin unidades`);
    if (A.some((x) => !sameDim(x.d, A[0].d))) throw new Error(`«${name}» necesita valores con las mismas unidades (recibió ${A.map((x) => unitMsg(x.d)).join(', ')})`);
    return name === 'atan2' ? undefined : A[0].d;
  };
  // Funciones de vectores y matrices con unidades: la dimension del resultado.
  const matDim = (name, A) => {
    const [a, b] = A;
    if (!a?.d && !b?.d) return undefined;
    switch (name) {
      case 'inv': return powDim(a.d, -1);
      case 'det': return powDim(a.d, isM(a) ? a.m.length : 1);
      case 'prod': return powDim(a.d, isM(a) ? a.m.flat().length : 1);
      case 'variance': return powDim(a.d, 2);
      case 'len': case 'rows': case 'cols': return undefined;
      case 'dot': case 'cross': return mulDim(a?.d, b?.d);
      case 'eye': throw new Error('eye(n): n es un número sin unidades');
      case 'cumprod': throw new Error('«cumprod» todavía no funciona con unidades');
      default: return a.d; // sum, mean, median, std, norm, trace, diag, cumsum
    }
  };
  const addU = (a, b, s) => { if (!sameDim(a.d, b.d)) { if (zero0(b)) return a.d; if (zero0(a)) return b.d; throw new Error(`No se puede ${s > 0 ? 'sumar' : 'restar'} ${unitMsg(a.d)} y ${unitMsg(b.d)}`); } return a.d || b.d; };
  // 0 (sin unidades) por cualquier cosa es el 0 que vale con cualquier unidad: «P*0» o el 0 de una rama de if() no se vuelve «0 N» y se
  // puede sumar a un momento. Salvo con una unidad escrita (asUnit): «0'mm» y «0*'m» siguen siendo 0 mm y 0 m.
  // Una temperatura absoluta en °C o °F (a.ab, de «30'°C») no se multiplica, divide ni eleva: ¿el cero de la escala o el tamaño del grado? Se pide explícito.
  const noAbs = (a, b, o) => { if (a.ab || b?.ab) throw new Error(`«${o}» no vale con una temperatura en °C o °F (es absoluta, con su cero): para el número en °C usa (T-0'°C)/1'K, y para una diferencia o una escala sin cero, K o °R`); };
  const mulU = (a, b, s, v, asUnit = false) => (!asUnit && (zero0(a) || (s > 0 && zero0(b))) ? { v: 0, r: false } : { v, r: a.r || b.r, d: mulDim(a.d, b.d, s), ...(a.dl || b.dl ? { dl: 1 } : {}) });
  // Temperaturas: ab = escala con cero (°C, °F); dl = una diferencia (el resultado de restar dos temperaturas): se muestra sin el desplazamiento.
  const isTemp = (d) => !!d && sameDim(d, [0, 0, 0, 0, 1, 0, 0]);
  const tempFlags = (a, b, s) => {
    if (!isTemp(a.d) || !isTemp(b.d)) return {};
    if (s > 0) return a.dl && b.dl ? { dl: 1 } : (a.ab || b.ab ? { ab: 1 } : {});
    if (a.dl) return { dl: 1 };
    if (b.dl) return a.ab ? { ab: 1 } : {};
    return { dl: 1 }; // dos temperaturas absolutas: su resta es una diferencia
  };

  // comparacion (la de menor precedencia): da 1 si se cumple y 0 si no. «==» y «!=» toleran el error de redondeo.
  const ASG_MSG = () => `«:» asigna un valor solo dentro de seq(), for() o while(), p. ej. seq(s:0${argText()} s:s+1${argText()} s)`;
  // un enunciado de un programa: «nombre:valor» (asigna la variable local y vale ese valor) o una expresion
  function stmt() {
    const k = peek(), n = toks[p + 1];
    if (n?.t === 'asg') {
      if (k.t === 'idx') { p += 2; return assignElem(k, cmp()); } // p_i:valor, A_(i,j):valor (sobre una copia local)
      if (k.t !== 'var' && k.t !== 'ufn') throw new Error(ASG_MSG());
      if (vars[k.v]?.fn && !vars[k.v].loc) throw new Error(`«${k.v}» es una función: dentro de un programa no se le puede asignar un valor`);
      p += 2;
      const prevLoc = LOC; LOC = k.v; // lo que dibuje el valor se llama «variable-de-la-llamada.nombre-local»
      let a;
      try { a = cmp(); } finally { LOC = prevLoc; }
      bindGen(vars, k.v, a.gen); // pto2.x, s1.L, e.a.x: lo que dibuja o recibe una variable local tiene sus propiedades (las de una asignacion anterior se borran)
      vars[k.v] = a.cells ? { cells: a.cells, loc: true } : isS(a) ? { ...a, loc: true } : isM(a) ? wd({ mat: a.m, ...(a.mi ? { mi: a.mi } : {}), loc: true }, a.d) : { v: a.v, ...(a.im ? { im: a.im } : {}), r: !!a.r, d: a.d, loc: true };
      return a;
    }
    return cmp();
  }
  // Asignar a un elemento dentro de un programa: «p_i:p_i + 1», «A_(i,j):0», «s_2:"x"». Se trabaja sobre una copia local (la variable
  // del documento no cambia fuera del programa). Como en MATLAB, un indice mas alla del final agranda el vector (o la matriz) con ceros.
  // El valor tiene la magnitud del vector; un vector de ceros sin unidades toma la del primer valor que recibe. Vale el valor asignado.
  // p_i:valor, A_(i,j):valor, A_(2..3,1):valor, A_(:,2):[...], A_(end+1,1):valor (dentro de un programa, sobre una copia local). El destino se trata como una cuadricula de celdas:
  // una celda puede pasar de numero a texto (la matriz queda con celdas de distinto tipo) y lo que crece se rellena con 0, o con cadenas vacias si ya hay texto.
  // Las variables con «end» (el ultimo indice de esa direccion); sin «end» en el indice no hace falta copiar todas las variables en cada lectura (A_i, n_i…: es lo mas frecuente)
  const endEnv = (src, n) => (src.includes('end') ? { ...vars, end: { v: n, r: false } } : vars);
  function assignElem(k, a) {
    if (vars[k.base]?.gen?.k === 'obl') { // L_(i):o cambia (o agrega al final, i = numel+1) una instancia de una lista local
      const L = vars[k.base].gen.items, ix = splitIdx(k.src), nm = `${k.base}_(${k.src})`;
      if (ix.length !== 1) throw new Error(`«${k.base}» es una lista: lleva un índice, ${k.base}_(i)`);
      if (a?.gen?.k !== 'ob') throw new Error(`A «${nm}» se le asigna una instancia de una clase`);
      const q = evalExpr(ix[0], { vars: endEnv(ix[0], L.length), depth: depth + 1, globals }).value;
      if (!(Number.isInteger(q) && q >= 1 && q <= L.length + 1)) throw new Error(`«${nm}»: el índice va de 1 a ${L.length + 1} (la lista tiene ${L.length})`);
      const items = [...L]; items[q - 1] = a;
      const nl = mkList(items, 'lista');
      vars[k.base] = { ...nl, loc: true }; bindGen(vars, k.base, nl.gen);
      return nl;
    }
    const fresh = !!vars[k.base]?.unset, x = fresh ? { mat: [[0]] } : vars[k.base], name = `${k.base}_(${k.src})`; // sin valor («v_(1,3):5» sin v antes): se crea hasta el indice, con las demas posiciones vacias (0, o "" si el dibujo lo pide)
    if (!x || (!x.vec && !x.mat && !x.strs && !x.cells)) throw new Error(x?.unset ? `«${k.base}» se usa antes de darle un valor` : `«${k.base}» no es un vector ni una matriz: no se le asigna un elemento`);
    if (a?.fn) throw new Error(`A «${name}» se le asigna un valor, no una función`);
    const grid0 = fresh ? [[{ pad: 1 }]] : x.cells ? x.cells : x.strs ? gridOf(x) : gridOf({ m: x.mat || [x.vec], ...(x.mi ? { mi: x.mi } : {}), ...(x.d ? { d: x.d } : {}) });
    const R = grid0.length, C = grid0[0].length, parts = splitIdx(k.src);
    if (parts.length > 2) throw new Error('Un elemento lleva un índice (vector) o dos (matriz): A_(fila,columna)');
    if (parts.length === 1 && (parts[0] === ':' || (R > 1 && C > 1))) throw new Error(parts[0] === ':' ? 'Un «:» solo no vale: usa A_(fila,:) o A_(:,columna)' : `«${k.base}» es una matriz de ${R}×${C}: lleva dos índices, ${k.base}_(fila,columna)`);
    const grow = (n) => { if (n > LOOP_MAX) throw new Error(`«${name}»: el vector no puede pasar de ${LOOP_MAX.toLocaleString('es')} elementos`); };
    const one = (s0, n) => { // «end» es el ultimo de esa direccion (A_(end+1,1) agrega una fila)
      const v = evalExpr(s0, { vars: endEnv(s0, n), depth: depth + 1, globals }).value;
      if (!Number.isInteger(Math.round(v * 1e9) / 1e9) || Math.round(v) < 1) throw new Error(`El índice «${s0}» de «${k.base}» debe ser un entero desde 1 (vale ${Math.round(v * 1e6) / 1e6})`);
      return Math.round(v);
    };
    const sel = parts.map((s0, pos) => {
      if (!s0) throw new Error(`Falta un índice en «${name}»`);
      const n = parts.length === 2 ? (pos === 0 ? R : C) : (R === 1 ? C : R);
      if (s0 === ':') return Array.from({ length: n }, (_, t) => t + 1);
      const rg = rangeSplit(s0);
      if (!rg) { // un indice, o un vector de indices (A_i:... con i:[2,5,7]): se asigna en esas posiciones
        const ev = evalExpr(s0, { vars: endEnv(s0, n), depth: depth + 1, globals, allowMat: true });
        if (!ev.mat) return [one(s0, n)];
        const l = idxList(ev.mat, s0, k.base).list, bad = l.find((t) => t < 1);
        if (bad !== undefined) throw new Error(`El índice «${s0}» de «${k.base}» debe ser un entero desde 1 (hay un ${bad})`);
        grow(Math.max(...l));
        return l;
      }
      const lo = one(rg[0], n), hi = one(rg[1], n);
      if (lo > hi) throw new Error(`El rango «${s0}» de «${name}» va de menor a mayor`);
      grow(hi);
      return Array.from({ length: hi - lo + 1 }, (_, t) => lo + t);
    });
    const row = R === 1 && C > 1; // un indice: crece en su direccion; uno nuevo o de un elemento crece como columna (x_i en un for da un vector columna)
    const rs = parts.length === 2 ? sel[0] : row ? [1] : sel[0], cs = parts.length === 2 ? sel[1] : row ? sel[0] : [1];
    // una matriz o un vector en UNA posicion: se guarda entero en esa celda (un almacen de objetos, como las matrices anidadas de SMath: B_n:C_n-q_n*eye(m))
    const multiStr = !!a.strs && a.strs.length > 1, multiCells = !!a.cells && a.cells.flat().length > 1; // un vector de cadenas o una matriz con celdas (texto y numeros) tambien se guarda entero en una posicion
    const nest = rs.length * cs.length === 1 && ((isM(a) && (a.m.length > 1 || a.m[0].length > 1)) || multiStr || multiCells);
    if (!nest && (x.vec || x.mat) && !isS(a) && !a.cells && !sameDim(x.d, a.d) && !zero0(a)) { // un destino numerico con unidades no recibe otra magnitud (con ceros sin unidades, toma la del valor)
      if (!(!x.d && (x.mat || [x.vec]).every((row) => row.every((v) => v === 0)))) throw new Error(`«${name}» lleva ${unitMsg(x.d)}: no se le asigna ${unitMsg(a.d)}`);
    }
    const vg = nest ? [[{ obj: multiStr ? { strs: a.strs, ...(a.col ? { col: true } : {}) } : multiCells ? { cells: a.cells } : { m: a.m, ...(a.mi ? { mi: a.mi } : {}), ...(a.d ? { d: a.d } : {}) } }]] : gridOf(a), nr = rs.length, nc = cs.length, vr = vg.length, vc = vg[0].length;
    let place;
    if (vr === 1 && vc === 1) place = () => vg[0][0]; // un valor para todas las celdas
    else if (vr === nr && vc === nc) place = (i, j) => vg[i][j];
    else if ((nr === 1 || nc === 1) && (vr === 1 || vc === 1) && vr * vc === nr * nc) place = (i, j) => (vr === 1 ? vg[0][i * nc + j] : vg[i * nc + j][0]); // un vector en un vector, fila o columna
    else throw new Error(`«${name}» recibe ${nr}×${nc} elementos y el valor es de ${vr}×${vc}`);
    const maxR = Math.max(R, ...rs), maxC = Math.max(C, ...cs);
    grow(maxR * maxC);
    const g = Array.from({ length: maxR }, (_, i) => Array.from({ length: maxC }, (_, j) => grid0[i]?.[j] ?? { pad: 1 }));
    rs.forEach((r, i) => cs.forEach((c, j) => { g[r - 1][c - 1] = { ...place(i, j) }; }));
    const padStr = EMPTY_STR || !!x.strs; // un vector de cadenas (una lista de textos) crece con ""; lo demas, con 0 salvo que el dibujo pida ""
    for (const row of g) row.forEach((c, j) => { if (c.pad) row[j] = padStr ? { str: '' } : { v: 0, r: false }; });
    const val = cellsToValue(g);
    if (val.cells || g.some((row) => row.some((c) => c.obj !== undefined))) vars[k.base] = { cells: g, loc: true }; // con un objeto: siempre el almacen (aunque sea de una sola celda)
    else if (val.str !== undefined || val.strs) vars[k.base] = { strs: g.flat().map((c) => c.str), ...(g[0].length === 1 && g.length > 1 ? { col: true } : {}), loc: true };
    else {
      const m = g.map((row) => row.map((c) => c.v)), mi = g.some((row) => row.some((c) => c.im)) ? { mi: g.map((row) => row.map((c) => c.im || 0)) } : {}, d = val.d;
      vars[k.base] = g.length === 1 && !x.mat ? { vec: m[0], ...mi, r: false, d, loc: true } : { mat: m, ...mi, d, loc: true };
    }
    return a;
  }
  const progSep = (msg) => { if (peek()?.t !== 'sep') throw new Error(msg()); p++; };
  const closeP = (msg) => { if (!isOp(')')) throw new Error(peek()?.t === 'sep' ? msg() : 'Falta cerrar un paréntesis'); p++; };
  const SEQ_MSG = () => `seq(a${argText()} b${argText()} …) lleva los pasos separados por «${argText()}»; vale el último`;
  const FOR_MSG = () => `for(i${argText()} inicio..fin${argText()} cuerpo) o for(i${argText()} vector${argText()} cuerpo): la variable, lo que recorre y lo que repite`;
  const WHILE_MSG = () => `while(condición${argText()} cuerpo): repite el cuerpo mientras la condición se cumpla`;
  function lazySeq() { // ya se leyo «seq(»
    if (isOp(')')) throw new Error(SEQ_MSG());
    let last;
    for (;;) { last = stmt(); if (peek()?.t === 'sep') { p++; continue; } break; }
    closeP(SEQ_MSG);
    return last;
  }
  function lazyFor() { // ya se leyo «for(»
    const xt = peek();
    if (xt?.t !== 'var' || toks[p + 1]?.t !== 'sep') throw new Error(FOR_MSG());
    p += 2;
    const a = cmp();
    let seq;
    if (isS(a)) { if (isOp('..')) throw new Error('El rango de for va entre números, no entre cadenas'); seq = a.strs ? a.strs.map((x) => ({ str: x })) : [a]; } // recorre las cadenas de un vector
    else if (isOp('..')) {
      p++;
      let b = cmp(), st = null;
      if (isOp('..')) { p++; st = b; b = cmp(); } // «inicio..paso..fin», como los rangos de las variables (0..0.1..1)
      if ([a, b, st].some((x) => x && (isM(x) || isC(x) || isS(x)))) throw new Error(`El rango de for va entre números reales: for(i${argText()} 1..n${argText()} …) o for(i${argText()} 0..0.1..1${argText()} …)`);
      if (!sameDim(a.d, b.d) && !zero0(a) && !zero0(b)) throw new Error(`El rango de for va de ${unitMsg(a.d)} a ${unitMsg(b.d)}: deben tener las mismas unidades`);
      if (st && !sameDim(st.d, a.d || b.d) && !zero0(st)) throw new Error(`El paso del rango de for está en ${unitMsg(st.d)} y el rango en ${unitMsg(a.d || b.d)}: deben tener las mismas unidades`);
      const d = a.d || b.d || st?.d, h = st ? st.v : 1;
      if (!(Math.abs(h) > 0) || !Number.isFinite(h)) throw new Error('El paso del rango de for no puede ser 0');
      const span = (b.v - a.v) / h, n = span < -1e-9 ? 0 : Math.floor(span + 1e-9) + 1; // con paso negativo baja (10..-1..1); en la direccion contraria no da vueltas
      if (n > LOOP_MAX) throw new Error(`El rango de for tiene ${n} valores: el tope es ${LOOP_MAX.toLocaleString('es')}`);
      seq = Array.from({ length: Math.max(0, n) }, (_, q) => ({ v: st ? Math.round((a.v + q * h) * 1e12) / 1e12 : a.v + q, r: !!a.r, d }));
    } else if (isM(a)) seq = a.m.flat().map((v, q) => ({ v, r: false, d: a.d, ...(a.mi && a.mi.flat()[q] ? { im: a.mi.flat()[q] } : {}) })); // recorre los elementos de un vector (o de una matriz, fila por fila)
    else seq = [a];
    progSep(FOR_MSG);
    const p0 = p;
    let last = { v: 0, r: false };
    let cut = !seq.length;
    for (const x of seq) {
      loopTick(); vars[xt.v] = { ...x, loc: true }; p = p0;
      try { last = stmt(); } catch (e) { if (e?.flow === 'break') { cut = true; break; } if (e?.flow === 'continue') { cut = true; continue; } throw e; }
      cut = false;
    }
    if (cut) { p = p0; skipArg(); } // sin vueltas, o la ultima termino con break/continue a mitad del cuerpo
    closeP(FOR_MSG);
    return last;
  }
  function lazyWhile() { // ya se leyo «while(»
    const p0 = p;
    let last = { v: 0, r: false };
    for (;;) {
      p = p0;
      const c = cmp();
      if (isM(c)) throw new Error('La condición de while es un número, no un vector ni una matriz');
      if (isC(c)) throw new Error('La condición de while no puede ser un número complejo: usa abs(…), real(…) o imag(…)');
      if (isS(c)) throw new Error('La condición de while no puede ser una cadena');
      progSep(WHILE_MSG);
      if (c.v === 0) { skipArg(); break; }
      loopTick();
      const pb = p;
      try { last = stmt(); } catch (e) { if (e?.flow === 'break') { p = pb; skipArg(); break; } if (e?.flow === 'continue') continue; throw e; }
    }
    closeP(WHILE_MSG);
    return last;
  }
  // Operadores logicos, de menor a mayor precedencia: or y xor, and, not, y por fin la comparacion. Un valor es verdadero si no es 0 (como la condicion de if()).
  // Dan 1 o 0, sin unidades. «and» y «or» cortocircuitan: si el primer valor ya decide, el otro lado no se evalua (se salta, como la rama que if() no elige).
  const LG_STOP = { and: ['and', 'or', 'xor'], or: ['or', 'xor'] };
  const isLg = (...w) => peek()?.t === 'lg' && w.includes(peek().v);
  const truth = (a, w) => {
    if (a?.cells) a = needSimple(a, w);
    if (isM(a)) throw new Error(`«${w}» compara números, no vectores ni matrices`);
    if (isC(a)) throw new Error(`«${w}» no vale con números complejos: usa abs(…), real(…) o imag(…)`);
    if (isS(a)) throw new Error(`«${w}» no vale con cadenas: compáralas, p. ej. s == "sí"`);
    return a.v !== 0;
  };
  const bool = (b) => ({ v: b ? 1 : 0, r: false });
  function skipOperand(stops) { // salta el segundo valor de and/or sin evaluarlo: hasta el siguiente operador de su nivel o el final del argumento
    let d = 0;
    for (; p < toks.length; p++) {
      const t = toks[p];
      if (t.t === 'op' && (t.v === '(' || t.v === '[')) d++;
      else if (t.t === 'op' && (t.v === ')' || t.v === ']')) { if (d === 0) return; d--; } else if (d === 0 && (t.t === 'sep' || (t.t === 'lg' && stops.includes(t.v)))) return;
    }
  }
  // Un vector o una matriz (de 0 y 1, como el de «v > 100»): not, and, or y xor van elemento a elemento, con otro del mismo tamano o con un numero.
  // Solo un numero suelto cortocircuita (con un vector hay que ver los dos lados).
  const lgIn = (a, w) => (a?.cells ? needSimple(a, w) : a);
  const lgChk = (x, w) => {
    if (isC(x) || x.mi) throw new Error(`«${w}» no vale con números complejos: usa abs(…), real(…) o imag(…)`);
    if (isS(x)) throw new Error(`«${w}» no vale con cadenas: compáralas, p. ej. s == "sí"`);
  };
  function lgEach(a, b, w) {
    lgChk(a, w); lgChk(b, w);
    const A = isM(a) ? a.m : null, B = isM(b) ? b.m : null, R = (A || B).length, C = (A || B)[0].length;
    if (A && B && (A.length !== B.length || A[0].length !== B[0].length)) throw new Error(`«${w}» entre dos matrices pide el mismo tamaño (${A.length}×${A[0].length} y ${B.length}×${B[0].length})`);
    const f = w === 'and' ? (x, y) => x && y : w === 'or' ? (x, y) => x || y : (x, y) => x !== y;
    return { m: Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => (f(A ? A[i][j] !== 0 : a.v !== 0, B ? B[i][j] !== 0 : b.v !== 0) ? 1 : 0))) };
  }
  function lnot() {
    if (!isLg('not')) return cmpOp();
    p++;
    const a = lgIn(lnot(), 'not');
    if (isM(a)) { lgChk(a, 'not'); return { m: a.m.map((r) => r.map((x) => (x === 0 ? 1 : 0))) }; }
    return bool(!truth(a, 'not'));
  }
  function land() {
    let a = lnot();
    while (isLg('and')) {
      p++;
      a = lgIn(a, 'and');
      if (!isM(a) && !truth(a, 'and')) { skipOperand(LG_STOP.and); a = bool(false); continue; }
      const b = lgIn(lnot(), 'and');
      a = isM(a) || isM(b) ? lgEach(a, b, 'and') : bool(truth(b, 'and'));
    }
    return a;
  }
  function cmp() { // la expresion completa: or / xor, el nivel mas bajo
    let a = land();
    while (isLg('or', 'xor')) {
      const w = peek().v; p++;
      a = lgIn(a, w);
      if (w === 'or' && !isM(a) && truth(a, 'or')) { skipOperand(LG_STOP.or); a = bool(true); continue; }
      const b = lgIn(land(), w);
      a = isM(a) || isM(b) ? lgEach(a, b, w) : w === 'or' ? bool(truth(b, 'or')) : bool(truth(a, 'xor') !== truth(b, 'xor'));
    }
    return a;
  }
  // == y != con una matriz de celdas (texto y numeros mezclados) o un vector de cadenas: elemento a elemento. Un texto y un numero nunca son iguales.
  function eqCells(a, b, want) {
    const A = gridOf(a), B = gridOf(b), one = (G) => G.length === 1 && G[0].length === 1;
    if (!one(A) && !one(B) && (A.length !== B.length || A[0].length !== B[0].length)) throw new Error(`Para comparar dos matrices deben tener el mismo tamaño (${A.length}×${A[0].length} y ${B.length}×${B[0].length})`);
    const R = one(A) ? B.length : A.length, C = one(A) ? B[0].length : A[0].length;
    const same = (x, y) => {
      if (x.obj !== undefined || y.obj !== undefined) throw new Error('No se compara una celda que guarda una matriz: elige su contenido, p. ej. M_(2,1)_(3,4)');
      if ((x.str !== undefined) !== (y.str !== undefined)) return false;
      if (x.str !== undefined) return x.str === y.str;
      if (!sameDim(x.d, y.d) && !zero0(x) && !zero0(y)) return false;
      return Math.abs(x.v - y.v) <= TOL * Math.max(x.d || y.d ? 0 : 1, Math.abs(x.v), Math.abs(y.v)) && Math.abs((x.im || 0) - (y.im || 0)) <= TOL * Math.max(1, Math.abs(x.im || 0), Math.abs(y.im || 0));
    };
    const m = Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => (same(one(A) ? A[0][0] : A[i][j], one(B) ? B[0][0] : B[i][j]) === want ? 1 : 0)));
    return R === 1 && C === 1 ? { v: m[0][0], r: false } : { m };
  }
  function cmpOp() {
    let a = expr();
    const k = peek();
    if (k?.t === 'asg') throw new Error(ASG_MSG());
    if (!k || k.t !== 'cmp') return a;
    p++;
    let b = expr();
    if ((a.cells || b.cells || a.strs || b.strs) && (k.v === '==' || k.v === '!=')) return eqCells(a, b, k.v === '=='); // matrices con texto: elemento a elemento, 0 o 1 (para find(M == "[Vie]"))
    if (a.cells || b.cells) { a = nc(a, k.v); b = nc(b, k.v); }
    if (isOb(a) || isOb(b) || a?.gen?.k === 'obl' || b?.gen?.k === 'obl') { // instancias de una clase (y listas de ellas): igualdad estructural (la misma clase y cada atributo igual, con la tolerancia de los numeros); no el texto con que se muestran
      if (k.v !== '==' && k.v !== '!=') throw new Error(`Las instancias de una clase se comparan con == y !=, no con «${k.v}»`);
      return { v: objEq(a, b) === (k.v === '==') ? 1 : 0, r: false };
    }
    if (isS(a) || isS(b)) { // cadenas: solo == y != entre dos cadenas
      if (!isS(a) || !isS(b)) throw new Error('Una cadena solo se compara con otra cadena (para un número, num2str(…))');
      if (k.v !== '==' && k.v !== '!=') throw new Error(`Las cadenas se comparan con == y !=, no con «${k.v}»`);
      if (a.strs || b.strs) throw new Error('Para comparar vectores de cadenas usa strcmp(…)');
      return { v: (a.str === b.str) === (k.v === '==') ? 1 : 0, r: false };
    }
    const cmpNum = (x, y, hasD) => { // dos numeros reales: 1 si se cumple, 0 si no (la igualdad tolera el redondeo; con unidades la tolerancia es relativa: 3'pF no es 0)
      const eq = Math.abs(x - y) <= TOL * Math.max(hasD ? 0 : 1, Math.abs(x), Math.abs(y));
      return { '<': x < y && !eq, '>': x > y && !eq, '<=': x < y || eq, '>=': x > y || eq, '==': eq, '!=': !eq, '≈': Math.abs(x - y) <= TOL * Math.max(1, Math.abs(x), Math.abs(y)) }[k.v] ? 1 : 0;
    };
    if (isM(a) || isM(b)) { // un vector o una matriz contra un numero (o dos del mismo tamano): elemento a elemento, 0 o 1, como en find(v > 100)
      if (isC(a) || isC(b) || a.mi || b.mi) throw new Error('No se pueden comparar vectores o matrices con números complejos: usa abs(…) o real(…)');
      if (!sameDim(a.d, b.d) && !(!isM(a) && zero0(a)) && !(!isM(b) && zero0(b))) throw new Error(`No se puede comparar ${unitMsg(a.d)} con ${unitMsg(b.d)}`);
      const A = isM(a) ? a.m : null, B = isM(b) ? b.m : null, R = (A || B).length, C = (A || B)[0].length;
      if (A && B && (A.length !== B.length || A[0].length !== B[0].length)) throw new Error(`Para comparar dos matrices deben tener el mismo tamaño (${A.length}×${A[0].length} y ${B.length}×${B[0].length})`);
      return { m: Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => cmpNum(A ? A[i][j] : a.v, B ? B[i][j] : b.v, !!(a.d || b.d)))) };
    }
    if (isC(a) || isC(b)) { // con complejos solo == y != (no hay orden): para comparar tamaños, abs() o real()
      if (k.v !== '==' && k.v !== '!=' && k.v !== '≈') throw new Error(`No se pueden comparar números complejos con «${k.v}»: usa abs(…) o real(…)`);
      if (!sameDim(a.d, b.d) && !zero0(a) && !zero0(b)) throw new Error(`No se puede comparar ${unitMsg(a.d)} con ${unitMsg(b.d)}`);
      const x = cpair(a), y = cpair(b), eq = k.v === '≈' ? cabs(csub(x, y)) <= TOL * Math.max(1, cabs(x), cabs(y)) : cabs(csub(x, y)) <= TOL * Math.max(a.d ? 0 : 1, cabs(x), cabs(y));
      return { v: (k.v !== '!=') === eq ? 1 : 0, r: false };
    }
    if (!sameDim(a.d, b.d) && !zero0(a) && !zero0(b)) throw new Error(`No se puede comparar ${unitMsg(a.d)} con ${unitMsg(b.d)}`);
    const x = a.v, y = b.v, eq = Math.abs(x - y) <= TOL * Math.max(a.d ? 0 : 1, Math.abs(x), Math.abs(y)); // con unidades, la tolerancia es relativa (3'pF no es 0)
    const ok = { '<': x < y && !eq, '>': x > y && !eq, '<=': x < y || eq, '>=': x > y || eq, '==': eq, '!=': !eq, '≈': Math.abs(x - y) <= TOL * Math.max(1, Math.abs(x), Math.abs(y)) }[k.v];
    return { v: ok ? 1 : 0, r: false };
  }
  // if(condicion; si_verdadero; si_falso) (o si): solo se evalua la rama elegida (la otra se salta sin evaluarla; asi una funcion de usuario puede llamarse a si misma)
  const SI_MSG = () => (dotArgs() ? 'if(condición, si_verdadero, si_falso) lleva 3 valores separados por «,»' : 'if(condición; si_verdadero; si_falso) lleva 3 valores separados por «;»');
  function skipArg() { // avanza hasta el final del argumento actual (una «;» o un «)» fuera de parentesis y corchetes)
    let d = 0;
    for (; p < toks.length; p++) {
      const t = toks[p];
      if (t.t === 'op' && (t.v === '(' || t.v === '[')) d++;
      else if (t.t === 'op' && (t.v === ')' || t.v === ']')) { if (d === 0) return; d--; } else if (t.t === 'sep' && d === 0) return;
    }
  }
  function lazyIf(name) { // ya se leyo «if(» (o «si(»)
    if (isOp(')')) throw new Error(`«${name}» necesita al menos un valor`);
    const c = nc(cmp(), 'if');
    if (isC(c)) throw new Error('La condición de if() no puede ser un número complejo: usa abs(…), real(…) o imag(…)');
    if (isS(c)) throw new Error('La condición de if() no puede ser una cadena: compárala, p. ej. s == "sí"');
    const sep = () => { if (peek()?.t !== 'sep') throw new Error(SI_MSG()); p++; };
    if (isM(c)) return ifEach(c, sep);
    const yes = c.v !== 0;
    let pick;
    sep();
    if (yes) { pick = stmt(); sep(); skipArg(); } else { skipArg(); sep(); pick = stmt(); }
    if (!isOp(')')) throw new Error(peek()?.t === 'sep' ? SI_MSG() : 'Falta cerrar un paréntesis');
    p++;
    return pick;
  }
  // if(v > 0; a; b) con un vector o una matriz de condición: elemento a elemento, como 0.3*(h>h1) + 20*(h<=h1). Cada rama es un número o un vector/matriz del
  // tamaño de la condición; una rama se calcula solo si algún elemento la elige (así una que fallaría, o una recursión, no se toca sin necesidad).
  function ifEach(c, sep) {
    const R = c.m.length, C = c.m[0].length, flat = c.m.flat();
    const branch = (need) => {
      if (!need) { skipArg(); return null; }
      const b = nc(stmt(), 'if');
      if (isS(b) || b.cells) throw new Error('Con una condición vector o matriz, cada rama de if() es un número o un vector del mismo tamaño, no una cadena');
      if (isC(b)) throw new Error('Con una condición vector o matriz, las ramas de if() no pueden ser números complejos');
      if (isM(b) && (b.m.length !== R || b.m[0].length !== C)) throw new Error(`Las ramas de if() son números o del tamaño de la condición (${dimsOf(c)}), no de ${dimsOf(b)}`);
      return b;
    };
    sep(); const a = branch(flat.some((x) => x !== 0));
    sep(); const b = branch(flat.some((x) => x === 0));
    if (!isOp(')')) throw new Error(peek()?.t === 'sep' ? SI_MSG() : 'Falta cerrar un paréntesis');
    p++;
    const z0 = (x) => !x || (!isM(x) && zero0(x));
    if (a && b && !sameDim(a.d, b.d) && !z0(a) && !z0(b)) throw new Error(`Las ramas de if() deben tener las mismas unidades (${unitMsg(a.d)} y ${unitMsg(b.d)})`);
    const at = (x, i, j) => (isM(x) ? x.m[i][j] : x.v);
    const out = { m: c.m.map((r, i) => r.map((v, j) => at(v !== 0 ? a : b, i, j))) };
    const d = (a && !z0(a) && a.d) || (b && !z0(b) && b.d) || a?.d || b?.d;
    if (d) out.d = d;
    return out;
  }
  // fzero(ecuacion; x) o fzero(ecuacion; x; inicial): el valor de x que cumple la ecuacion («a == b», o una expresion que vale 0).
  // Sin valor inicial usa el de x en ese punto (si x es una variable) o 1. La x de la ecuacion es la incognita, no la variable de afuera.
  const FZ_MSG = () => `fzero(ecuación${argText()} x${argText()} inicial): la ecuación, el nombre de la incógnita y (si quieres) su valor inicial`;
  function lazyFzero() { // ya se leyo «fzero(»
    const a0 = p; skipArg(); const a1 = p;
    if (a1 === a0 || peek()?.t !== 'sep') throw new Error(FZ_MSG());
    p++;
    const xt = peek();
    if (xt?.t !== 'var' || (toks[p + 1] && !(toks[p + 1].t === 'sep' || (toks[p + 1].t === 'op' && toks[p + 1].v === ')')))) throw new Error(FZ_MSG());
    p++;
    let g = null;
    if (peek()?.t === 'sep') { p++; g = cmp(); }
    if (!isOp(')')) throw new Error(FZ_MSG());
    p++;
    const name = xt.v, here = vars?.[name];
    if (!g) g = here && !here.unk && !here.fn && Number.isFinite(here.v) ? { v: here.v, r: !!here.r, d: here.d } : { v: 1, r: false };
    if (isM(g)) throw new Error('fzero busca un número: el valor inicial no puede ser un vector');
    const calc = (s, vv) => { const r = evalExpr(s, { radians, vars: vv, depth: depth + 1, globals: globals || vars }); if (r.mat) throw new Error('la ecuación da un vector: fzero resuelve una ecuación de una incógnita'); if (r.im) throw new Error('la ecuación da un número complejo: fzero resuelve ecuaciones reales'); if (r.str !== undefined || r.strs) throw new Error('la ecuación da una cadena'); return r; };
    try {
      const [x] = solveEqs([{ name, v: g.v, r: g.r, d: g.d }], [S.slice(toks[a0].i, toks[a1 - 1].j)], calc, vars || {});
      return wd({ v: x, r: g.r }, g.d);
    } catch (e) { throw new Error(`fzero: ${e.message}`); }
  }
  // wfile(valor, nombre) y rfile(nombre), como en SMath: guardan un valor en el almacen de datos de A-CAD y lo leen (ver datastore.js).
  // El nombre es el de una variable (no importa su valor, ni si existe: «MiVariable») o una cadena («"datos.txt"»). wfile vale 1.
  const nextEnds = () => toks[p + 1] && (toks[p + 1].t === 'sep' || (toks[p + 1].t === 'op' && toks[p + 1].v === ')'));
  function fileArg(fn) {
    const k = peek();
    if ((k?.t === 'var' || k?.t === 'ufn') && nextEnds()) { p++; return dataName(k.v); }
    const a = cmp();
    if (typeof a?.str !== 'string') throw new Error(`${fn}: el nombre del archivo es un nombre (MiVariable) o una cadena ("datos.txt")`);
    return dataName(a.str);
  }
  const closeCall = (fn, sig) => { if (!isOp(')')) throw new Error(`${fn}(${sig}): ${peek()?.t === 'sep' ? 'sobra un argumento' : 'falta cerrar un paréntesis'}`); p++; };
  function lazyWfile() { // ya se leyo «wfile(»
    const SIG = `valor${argText()} nombre`;
    if (isOp(')')) throw new Error(`wfile(${SIG}): falta el valor`);
    const k0 = peek(), single = k0?.t === 'var' && toks[p + 1]?.t === 'sep' ? vars?.[k0.v] : null; // «wfile(a, …)»: en la unidad de a
    const a = cmp();
    if (peek()?.t !== 'sep') throw new Error(`wfile(${SIG}): falta el nombre del archivo`);
    p++;
    const name = fileArg('wfile');
    closeCall('wfile', SIG);
    if (a?.fn || (!isS(a) && !isM(a) && !a?.cells && !Number.isFinite(a?.v))) throw new Error('wfile guarda un número, un vector, una matriz o una cadena');
    const big = a.cells ? 0 : isM(a) ? Math.max(...a.m.flat().map(Math.abs), ...(a.mi ? a.mi.flat().map(Math.abs) : [])) : Math.hypot(a.v || 0, a.im || 0);
    const units = [single?.pu && single.pf && !single.dv && sameDim(single.d, a.d) && !userUnitNames().includes(single.pu) ? { name: single.pu, f: single.pf, o: a.dl ? 0 : single.po || 0 } : null, autoUnit(big, a.d)];
    dataWrite(name, valueText(a, units, (t) => sameValue(readData(t), a)));
    return { v: 1, r: false };
  }
  // rfile(nombre, inicial): «inicial» si todavia no hay datos con ese nombre (extension de A-CAD: en SMath el segundo argumento es una ruta).
  // Solo se calcula si hace falta.
  function lazyRfile() { // ya se leyo «rfile(»
    if (isOp(')')) throw new Error('rfile(nombre): falta el nombre del archivo');
    const name = fileArg('rfile'), t = dataRead(name);
    if (peek()?.t === 'sep') {
      p++;
      if (t !== null) { skipArg(); closeCall('rfile', `nombre${argText()} inicial`); try { return readData(t); } catch (e) { throw new Error(`rfile: «${name}» no se puede leer: ${e.message}`); } }
      const v = cmp();
      closeCall('rfile', `nombre${argText()} inicial`);
      return v;
    }
    closeCall('rfile', 'nombre');
    if (t === null) throw new Error(`rfile: no hay datos «${name}» (se guardan con wfile(valor${argText()} ${name}))`);
    try { return readData(t); } catch (e) { throw new Error(`rfile: «${name}» no se puede leer: ${e.message}`); }
  }
  // entered(nombre): 1 en el paso que inicio un Enter sobre el texto que define nombre (tambien sin cambiarlo); 0 en cualquier otro paso
  // (abrir el dibujo, mover algo, editar otro texto). Para ejecutar una orden al confirmarla. El nombre no se evalua.
  function lazyEntered() { // ya se leyo «entered(»
    const k = peek();
    if (!k || !(k.t === 'var' || k.t === 'ufn' || k.t === 'idx') || !nextEnds()) throw new Error('entered(nombre): el nombre de una variable definida en un texto, p. ej. entered(orden)');
    p++;
    closeCall('entered', 'nombre');
    return { v: isEntered(normName(k.t === 'idx' ? k.base : k.v)) ? 1 : 0, r: false };
  }
  // Funciones con numeros complejos: con un argumento complejo, o con uno real fuera del dominio real (√(-4) = 2j). null: va por el camino real.
  function cplxCall(name, A) {
    const anyC = A.some(isC);
    if (!anyC) { // ¿un real fuera de su dominio? (solo las de DOM_C, con un argumento)
      if (!DOM_C.has(name) || A.length !== 1) return null;
      const a = A[0], xs = isM(a) ? a.m.flat() : [a.v];
      if (!xs.some((x) => Number.isFinite(x) && Number.isNaN(FUNCS[name](x, a.r || radians, radians)))) return null;
    }
    if (MATFN.has(name)) { const d = matDim(name, A); return wd(cmatFn(name, A), d); }
    if (name in MULTI) throw new Error(`«${name}» no admite números complejos (usa abs(…), real(…) o imag(…))`);
    if (A.length !== 1) throw new Error(`«${name}» recibe un solo valor`);
    const a = A[0], d = name === 'angle' ? undefined : fnDim(name, a);
    const one = (z) => {
      switch (name) {
        case 'abs': return [cabs(z), 0];
        case 'real': return [z[0], 0];
        case 'imag': return [z[1], 0];
        case 'conj': return [z[0], -z[1]];
        case 'angle': return [radians ? carg(z) : carg(z) * TAU_DEG, 0];
        default: if (!CF[name]) throw new Error(`«${name}» no admite números complejos`); return CF[name](z, radians);
      }
    };
    if (isM(a)) return wd(cmapM(a, one), d);
    return cval(one(cpair(a)), name === 'angle' ? false : a.r, d);
  }
  // integral(expr; x; a; b): la integral de expr (con la variable x) entre a y b, numerica (Gauss-Kronrod adaptativa). Como fzero, la x de la
  // expresion es la variable de integracion, no la de afuera. Con unidades: las de expr por las de x.
  const INT_MSG = () => `integral(expresión${argText()} x${argText()} a${argText()} b): la expresión, el nombre de la variable y los límites`;
  // sumatoria(expr; k; desde; hasta) y productoria(...): la expresion con k = desde, desde+1, ..., hasta (enteros, sin unidades). Una sumatoria vacia vale 0 y una productoria, 1.
  function lazySeries(fn) {
    const SM = () => (fn === 'productoria' ? 'productoria(expresión; k; desde; hasta)' : 'sumatoria(expresión; k; desde; hasta)'), a0 = p; skipArg(); const a1 = p;
    if (a1 === a0 || peek()?.t !== 'sep') throw new Error(SM());
    p++;
    const xt = peek();
    const isJ = xt?.t === 'num' && xt.im === 1 && S.slice(xt.i, xt.j) === 'j'; // «j» como indice (prod_(j=1)^n): fuera de la serie es la unidad imaginaria; dentro es el contador, como en for(j; …)
    if (xt?.t !== 'var' && xt?.t !== 'ufn' && !isJ) throw new Error(SM());
    p++;
    if (peek()?.t !== 'sep') throw new Error(SM());
    p++;
    const lo = cmp();
    if (peek()?.t !== 'sep') throw new Error(SM());
    p++;
    const hi = cmp();
    if (!isOp(')')) throw new Error(SM());
    p++;
    const num = (b) => !isM(b) && !isC(b) && !isS(b) && !b.cells && !b.d && Number.isInteger(b.v);
    if (!num(lo) || !num(hi)) throw new Error(`${fn}: los límites son números enteros sin unidades`);
    if (hi.v - lo.v + 1 > 100000) throw new Error(`${fn}: hasta 100000 términos`);
    const src = S.slice(toks[a0].i, toks[a1 - 1].j), name = isJ ? 'j' : xt.v, prod = fn === 'productoria';
    let acc = prod ? 1 : 0, d, n = 0, gen = null; // gen: el acumulado como valor cuando algun termino es un vector o una matriz
    const scope = { ...(vars || {}) }; // una sola copia de las variables para toda la serie: solo cambia la del indice (copiarlas en cada termino era lo que mas costaba)
    // un termino como variable (para combinarlo con + o * del propio evaluador: suma de matrices, producto de matrices en orden, unidades)
    const asVar = (r) => (r.mat ? { mat: r.mat, ...(r.mi ? { mi: r.mi } : {}), ...(r.dim ? { d: r.dim } : {}), r: false } : { v: r.value, ...(r.im ? { im: r.im } : {}), ...(r.dim ? { d: r.dim } : {}), r: !!r.rad });
    for (let k = lo.v; k <= hi.v; k++) {
      scope[name] = { v: k, r: false };
      const r = evalExpr(src, { radians, vars: scope, depth: depth + 1, globals: globals || vars, allowMat: true });
      if (r.cells) throw new Error(`${fn}: la expresión da una matriz con celdas de distinto tipo`);
      if (r.str !== undefined || r.strs) throw new Error(`${fn}: la expresión da una cadena`);
      if (r.mat && !gen) gen = n === 0 ? null : { v: acc, r: false, ...(d ? { d: prod ? powDim(d, n) : d } : {}) }; // desde aqui, con matrices
      if (r.mat || gen) { // matrices: la suma de matrices o el producto de matrices, en el orden de k (A_1*A_2*…), con las reglas de + y *
        gen = !gen ? asVar(r) : asVar(evalExpr(prod ? 'zzacc*zzterm' : 'zzacc+zzterm', { vars: { zzacc: gen, zzterm: asVar(r) }, allowMat: true, allowCplx: true }));
        n++; continue;
      }
      if (r.im) throw new Error(`${fn}: la expresión da un número complejo; usa real(…) e imag(…) por separado`);
      if (n === 0) d = r.dim || undefined; else if (!sameDim(d, r.dim) && !(!prod && (r.value === 0))) throw new Error(`${fn}: los términos deben tener las mismas unidades (${unitMsg(d)} y ${unitMsg(r.dim)})`);
      acc = prod ? acc * r.value : acc + r.value; n++;
    }
    if (gen) return gen.mat ? wd({ m: gen.mat, ...(gen.mi ? { mi: gen.mi } : {}) }, gen.d) : wd({ v: gen.v, ...(gen.im ? { im: gen.im } : {}), r: !!gen.r }, gen.d);
    return n === 0 ? { v: prod ? 1 : 0, r: false } : { v: acc, r: false, ...(prod ? (d ? { d: powDim(d, n) } : {}) : (d ? { d } : {})) };
  }
  // ode(derivadas; t; [estados]; [iniciales]; a; b): resuelve el sistema y' = derivadas (numerico, paso adaptativo) de a hasta b. Las derivadas son un
  // vector con una expresion por estado, escritas con la variable t y los nombres de los estados, como en fzero(…; x; …). La salida es una matriz con una
  // fila [t, y1, y2, …] por instante. Opcional: ode(…; n) pone n tramos iguales (201 filas con 200) y ode(…; n; parada) termina cuando se cumple la condicion.
  const ODE_MSG = () => `ode(derivadas${argText()} t${argText()} [estados]${argText()} [iniciales]${argText()} a${argText()} b): las derivadas (una por estado), la variable independiente, los nombres de los estados, sus valores iniciales y el intervalo; después, si quieres, el número de tramos y una condición de parada`;
  function lazyOde() { // ya se leyo «ode(»
    const a0 = p; skipArg(); const a1 = p;
    const sepNext = () => { if (peek()?.t !== 'sep') throw new Error(ODE_MSG()); p++; };
    const nameTok = () => { const t = peek(); if (t?.t !== 'var' && t?.t !== 'ufn') throw new Error(ODE_MSG()); p++; return t; };
    if (a1 === a0) throw new Error(ODE_MSG());
    sepNext();
    const tt = nameTok();
    sepNext();
    const names = [];
    if (isOp('[')) { p++; for (;;) { names.push(nameTok().v); if (peek()?.t === 'sep') { p++; continue; } break; } if (!isOp(']')) throw new Error(ODE_MSG()); p++; } else names.push(nameTok().v);
    if (new Set([...names, tt.v]).size !== names.length + 1) throw new Error('ode: la variable independiente y los estados deben tener nombres distintos');
    sepNext();
    const y0v = cmp(); sepNext();
    const lo = cmp(); sepNext();
    const hi = cmp();
    let nn = 200, stopSrc = null;
    if (peek()?.t === 'sep') {
      p++; const nv = cmp();
      if (isM(nv) || isC(nv) || !Number.isInteger(nv.v) || nv.v < 1 || nv.v > 100000) throw new Error('ode: el número de tramos es un entero de 1 a 100000');
      nn = nv.v;
      if (peek()?.t === 'sep') { p++; const s0 = p; skipArg(); if (p === s0) throw new Error(ODE_MSG()); stopSrc = S.slice(toks[s0].i, toks[p - 1].j); }
    }
    if (!isOp(')')) throw new Error(ODE_MSG());
    p++;
    if ([y0v, lo, hi].some((x) => isC(x) || isS(x) || x.cells)) throw new Error('ode: los valores iniciales y los límites son números reales');
    if (y0v.d || lo.d || hi.d) throw new Error('ode: por ahora no admite magnitudes con unidades: escribe los valores sin unidades');
    if (isM(lo) || isM(hi)) throw new Error('ode: los límites del intervalo son números');
    const y0 = isM(y0v) ? y0v.m.flat() : [y0v.v];
    if (y0.length !== names.length) throw new Error(`ode: hay ${names.length} estado${names.length === 1 ? '' : 's'} (${names.join(', ')}) y ${y0.length} valor${y0.length === 1 ? '' : 'es'} iniciales`);
    if (!(hi.v > lo.v)) throw new Error('ode: el intervalo va de a hasta b, con a menor que b');
    const dsrc = S.slice(toks[a0].i, toks[a1 - 1].j), scope = { ...(vars || {}) };
    const setS = (t, y) => { scope[tt.v] = { v: t, r: false }; for (let i = 0; i < names.length; i++) scope[names[i]] = { v: y[i], r: false }; };
    const ev = (src) => evalExpr(src, { radians, vars: scope, depth: depth + 1, globals: globals || vars, allowMat: true });
    const F = (t, y) => {
      setS(t, y);
      const r = ev(dsrc);
      if (r.im || r.str !== undefined || r.strs || r.cells) throw new Error('las derivadas son números reales');
      if (r.dim) throw new Error('las derivadas llevan unidades: por ahora ode no las admite');
      const d = r.mat ? r.mat.flat() : [r.value];
      if (d.length !== names.length) throw new Error(`hay ${names.length} estado${names.length === 1 ? '' : 's'} y las derivadas son ${d.length}`);
      if (d.some((x) => !Number.isFinite(x))) throw new Error('una derivada no es un número finito');
      return d;
    };
    const stop = stopSrc ? (t, y) => { setS(t, y); const r = ev(stopSrc); if (r.mat || r.im || r.str !== undefined) throw new Error('la condición de parada da un número: una comparación como h<=0'); return r.value !== 0 && !Number.isNaN(r.value); } : null;
    try { return { m: odeSolve(F, y0, lo.v, hi.v, nn, stop, loopTick) }; } catch (e) { throw new Error(/^ode:/.test(e.message) || /^El ciclo/.test(e.message) ? e.message : `ode: ${e.message}`); }
  }
  // odesolve([ecuaciones]; [condiciones iniciales]; [y(t); …]; a; b): lo mismo que ode, con las ecuaciones escritas como en el papel: m*v'(t) == …, v(t) == h'(t)
  // (o deriv(v(t), t)), las condiciones h(0) == h0 (y v'(0) == … para las de orden mayor) y las funciones desconocidas con su variable. Las derivadas se
  // despejan numericamente en cada paso (las ecuaciones son lineales en ellas): asi valen las funciones y las tablas del dibujo. Una ecuacion de orden mayor
  // pasa a primer orden (y'' lleva los estados y, y'). Opcional: n tramos y una condicion de parada (h(t)<=0). La salida es la de ode: [t, estados…].
  const OS_MSG = () => `odesolve([ecuaciones]${argText()} [condiciones iniciales]${argText()} [y(t)${rowChar()} …]${argText()} a${argText()} b): las ecuaciones, las condiciones iniciales, las funciones desconocidas con su variable y el intervalo; después, si quieres, el número de tramos y una condición de parada`;
  function lazyOdesolve() { // ya se leyo «odesolve(»
    const isO = (t, v) => t?.t === 'op' && t.v === v;
    const isN = (t) => t?.t === 'var' || t?.t === 'ufn';
    const sepNext = () => { if (peek()?.t !== 'sep') throw new Error(OS_MSG()); p++; };
    // c: de donde sale un trozo: la llamada misma ({ T: toks, X: S }) o el texto de una formula con nombre (Ec1::m*v'(t) == …), leido aparte
    const srcOf = (c, a, b) => c.X.slice(c.T[a].i, c.T[b].j);
    const listArg = () => { // un argumento «[a; b; c]» (o un solo elemento): los intervalos de tokens de cada elemento
      const a0 = p; skipArg(); const a1 = p;
      if (a1 === a0) throw new Error(OS_MSG());
      let lo0 = a0, hi0 = a1 - 1;
      if (isO(toks[lo0], '[')) { let d = 0, q = lo0; for (; q <= hi0; q++) { if (isO(toks[q], '[') || isO(toks[q], '(')) d++; else if (isO(toks[q], ']') || isO(toks[q], ')')) { d--; if (d === 0) break; } } if (q === hi0) { lo0++; hi0--; } }
      const items = []; let d = 0, st = lo0;
      for (let q = lo0; q <= hi0; q++) {
        const t = toks[q];
        if (isO(t, '(') || isO(t, '[')) d++; else if (isO(t, ')') || isO(t, ']')) d--; else if (t.t === 'sep' && d === 0) { items.push([st, q - 1]); st = q + 1; }
      }
      items.push([st, hi0]);
      return items.filter(([x, y]) => y >= x);
    };
    const eqs = listArg(); sepNext();
    const ics = listArg(); sepNext();
    // la lista de funciones desconocidas «[h(t); v(t)]» es opcional: sin ella (odesolve(ecuaciones; condiciones; a; b)) se deducen de las ecuaciones
    const hasList = isO(toks[p], '[') || (() => { let q = p; const sepOrEnd = toks[q + 4]; return isN(toks[q]) && isO(toks[q + 1], '(') && isN(toks[q + 2]) && isO(toks[q + 3], ')') && vars?.[toks[q].v]?.unk && (sepOrEnd?.t === 'sep' || isO(sepOrEnd, ']')); })();
    const unks = hasList ? listArg() : null; if (hasList) sepNext();
    const lo = cmp(); sepNext();
    const hi = cmp();
    let nn = 200, stopR = null;
    if (peek()?.t === 'sep') {
      p++; const nv = cmp();
      if (isM(nv) || isC(nv) || !Number.isInteger(nv.v) || nv.v < 1 || nv.v > 100000) throw new Error('ode: el número de tramos es un entero de 1 a 100000');
      nn = nv.v;
      if (peek()?.t === 'sep') { p++; const s0 = p; skipArg(); if (p === s0) throw new Error(OS_MSG()); stopR = [s0, p - 1]; }
    }
    if (!isOp(')')) throw new Error(OS_MSG());
    p++;
    if ([lo, hi].some((x) => isC(x) || isS(x) || x.cells || isM(x))) throw new Error('ode: los límites del intervalo son números');
    if (lo.d || hi.d) throw new Error('ode: por ahora no admite magnitudes con unidades: escribe los valores sin unidades');
    if (!(hi.v > lo.v)) throw new Error('ode: el intervalo va de a hasta b, con a menor que b');
    // un elemento que es solo el nombre de una formula (Ec1::m*v'(t) == …, C1::h(0) == h_{0}) vale lo que ella dice, como si estuviera escrita ahi
    const MAIN = { T: toks, X: S };
    const itemOf = ([a, b]) => {
      const t = toks[a], f = a === b && isN(t) ? vars?.[t.v] : null;
      if (!f?.formula || typeof f.fn?.body !== 'string') return { c: MAIN, a, b };
      const T = tokenizeC(f.fn.body, vars);
      if (!T.length) throw new Error(`odesolve: «${t.v}» está vacía`);
      return { c: { T, X: f.fn.body }, a: 0, b: T.length - 1 };
    };
    // las funciones desconocidas, con su variable: [h(t); v(t)]
    const names = [], wanted = []; let tname = null;
    if (unks === null) { // deducidas de las ecuaciones: los «nombre(variable)» cuyo nombre no existia (los marco el analisis previo como desconocidos)
      for (const it of eqs) {
        const { c, a, b } = itemOf(it);
        for (let q = a; q <= b; q++) {
          const t = c.T[q];
          if (!(isN(t) && isO(c.T[q + 1], '(') && isN(c.T[q + 2]) && isO(c.T[q + 3], ')'))) continue;
          const base = t.v.replace(/'+$/, ''), v = c.T[q + 2].v;
          if (!vars?.[base]?.unk || !vars?.[v]?.unk) continue;
          if (tname !== null && tname !== v) throw new Error('odesolve: todas las funciones desconocidas llevan la misma variable');
          tname = v; if (!names.includes(base)) names.push(base);
        }
      }
      if (!names.length || tname === null) throw new Error(`odesolve: no encontré las funciones desconocidas en las ecuaciones: escríbelas con su variable (r(t)'' == …) o dalas como tercer argumento, p. ej. [r(t)${rowChar()} θ(t)]`);
    } else for (const [a, b] of unks) { // h(t), o su derivada v'(t): lo que se pide de la salida, en ese orden
      if (b - a !== 3 || !isN(toks[a]) || !isO(toks[a + 1], '(') || !isN(toks[a + 2]) || !isO(toks[a + 3], ')')) throw new Error('odesolve: las funciones desconocidas se escriben con su variable, p. ej. [h(t); v(t)]');
      if (tname !== null && tname !== toks[a + 2].v) throw new Error('odesolve: todas las funciones desconocidas llevan la misma variable');
      const base = toks[a].v.replace(/'+$/, '');
      tname = toks[a + 2].v; wanted.push({ base, o: toks[a].v.length - base.length, src: srcOf(MAIN, a, b) });
      if (!names.includes(base)) names.push(base);
    }
    if (new Set([...names, tname]).size !== names.length + 1) throw new Error('odesolve: la variable y las funciones desconocidas deben tener nombres distintos');
    const idxOfName = new Map(names.map((nm, j) => [nm, j]));
    // la fuente de una ecuacion con nombres internos: h(t) y v'(t) o deriv(v(t), t) son simbolos (orden o, funcion j) y t es zzT
    const symOf = (o, j) => `zzD${o}Q${j}`;
    // deriv(y(t), t), deriv(y(t), t, n), y''(t) y deriv(deriv(y(t), t), t) son la misma derivada: de y, de orden 1, n y 2. T[q] es el «deriv».
    const parseDeriv = (T, q) => {
      if (!isO(T[q + 1], '(')) return null;
      let order, j, pos;
      if (T[q + 2]?.v === 'deriv') { const r = parseDeriv(T, q + 2); if (!r) return null; order = r.order; j = r.j; pos = r.end + 1; }
      else if (isN(T[q + 2]) && idxOfName.has(T[q + 2].v.replace(/'+$/, '')) && isO(T[q + 3], '(') && T[q + 4]?.v === tname && isO(T[q + 5], ')')) { const base = T[q + 2].v.replace(/'+$/, ''); order = T[q + 2].v.length - base.length; j = idxOfName.get(base); pos = q + 6; }
      else return null;
      if (T[pos]?.t !== 'sep' || T[pos + 1]?.v !== tname) return null;
      pos += 2; let n = 1;
      if (T[pos]?.t === 'sep' && T[pos + 1]?.t === 'num' && Number.isInteger(T[pos + 1].v) && T[pos + 1].v >= 1) { n = T[pos + 1].v; pos += 2; }
      return isO(T[pos], ')') ? { order: order + n, j, end: pos } : null;
    };
    const norm = (c, a, b) => {
      const T = c.T;
      let out = '', last = T[a].i;
      for (let q = a; q <= b; q++) {
        const t = T[q];
        let rep = null, end = q;
        const dv = t.v === 'deriv' ? parseDeriv(T, q) : null;
        if (dv) { rep = symOf(dv.order, dv.j); end = dv.end;
        } else if (isN(t) && isO(T[q + 1], '(') && T[q + 2]?.v === tname && isO(T[q + 3], ')') && idxOfName.has(t.v.replace(/'+$/, ''))) {
          const base = t.v.replace(/'+$/, '');
          rep = symOf(t.v.length - base.length, idxOfName.get(base)); end = q + 3;
        } else if (isN(t) && t.v === tname) rep = 'zzT';
        if (rep !== null) { out += c.X.slice(last, t.i) + rep; last = T[end].j; q = end; }
      }
      return out + c.X.slice(last, T[b].j);
    };
    const eqSplit = (c, a, b, ic) => { // lado == lado: la posicion del == de nivel superior
      let d = 0, e = -1;
      for (let q = a; q <= b; q++) {
        const t = c.T[q];
        if (isO(t, '(') || isO(t, '[')) d++; else if (isO(t, ')') || isO(t, ']')) d--; else if (d === 0 && t.t === 'cmp' && t.v === '==') { if (e >= 0) throw new Error(ic ? 'odesolve: cada condición inicial lleva un solo ==' : 'odesolve: cada ecuación lleva un solo =='); e = q; }
      }
      if (e <= a || e >= b) throw new Error(ic ? `odesolve: cada condición inicial se escribe lado == lado: ${srcOf(c, a, b)}` : `odesolve: cada ecuación se escribe lado == lado: ${srcOf(c, a, b)}`);
      return e;
    };
    const eqAt = eqs.map((it) => { const { c, a, b } = itemOf(it); return { c, a, b, e: eqSplit(c, a, b, false) }; });
    const resid = eqAt.map(({ c, a, b, e }) => `(${norm(c, a, e - 1)}) - (${norm(c, e + 1, b)})`);
    const K = names.map(() => 0); // el orden mayor con que aparece cada funcion
    for (const r of resid) for (const m of r.matchAll(/zzD(\d+)Q(\d+)/g)) K[+m[2]] = Math.max(K[+m[2]], +m[1]);
    for (const w of wanted) if (K[idxOfName.get(w.base)] >= 1 && w.o >= K[idxOfName.get(w.base)]) throw new Error(`odesolve: «${w.src}» no se puede pedir: el sistema solo lleva hasta la derivada de orden ${K[idxOfName.get(w.base)] - 1} de ${w.base}`);
    names.forEach((nm) => { if (K[idxOfName.get(nm)] < 1) throw new Error(`odesolve: «${nm}» no aparece derivada en ninguna ecuación`); });
    if (resid.length !== names.length) throw new Error(`odesolve: hay ${names.length} función(es) desconocida(s) y ${resid.length} ecuación(es): tiene que haber una ecuación por función`);
    const states = [], idxOf = new Map(); // los estados: y, y', …, hasta el orden anterior al mayor
    names.forEach((nm, j) => { for (let o = 0; o < K[j]; o++) { idxOf.set(o + ':' + j, states.length); states.push({ o, j, sym: symOf(o, j) }); } });
    const dsym = names.map((nm, j) => symOf(K[j], j));
    const scope = { ...(vars || {}) };
    const ev = (src) => evalExpr(src, { radians, vars: scope, depth: depth + 1, globals: globals || vars, allowMat: true });
    // las condiciones iniciales: h(0) == h_{0}, v'(0) == …
    const y0 = new Array(states.length).fill(null);
    for (const it of ics) {
      const { c, a, b } = itemOf(it), T = c.T;
      const e = eqSplit(c, a, b, true);
      const t0 = T[a], base = isN(t0) ? t0.v.replace(/'+$/, '') : null;
      if (!base || !idxOfName.has(base) || !isO(T[a + 1], '(') || !isO(T[e - 1], ')') || e - 1 <= a + 1) throw new Error(`odesolve: una condición inicial se escribe y(a) == valor, p. ej. h(0) == 100: ${srcOf(c, a, b)}`);
      const j = idxOfName.get(base), o = t0.v.length - base.length;
      if (o >= K[j]) throw new Error(`odesolve: sobra la condición inicial de ${t0.v}(…): el sistema solo necesita hasta la de orden ${K[j] - 1}`);
      const tv = ev(srcOf(c, a + 2, e - 2)), vv = ev(srcOf(c, e + 1, b));
      if (tv.mat || vv.mat || tv.im || vv.im || tv.str !== undefined || vv.str !== undefined) throw new Error('ode: los valores iniciales y los límites son números reales');
      if (tv.dim || vv.dim) throw new Error('ode: por ahora no admite magnitudes con unidades: escribe los valores sin unidades');
      if (Math.abs(tv.value - lo.v) > 1e-9 * Math.max(1, Math.abs(lo.v))) throw new Error(`odesolve: las condiciones iniciales son en ${tv.value} y el intervalo empieza en ${lo.v}`);
      const k = idxOf.get(o + ':' + j);
      if (y0[k] !== null) throw new Error(`odesolve: la condición inicial de ${t0.v}(${lo.v}) está repetida`);
      y0[k] = vv.value;
    }
    const miss = y0.findIndex((x) => x === null);
    if (miss >= 0) throw new Error(`odesolve: falta la condición inicial de ${names[states[miss].j]}${"'".repeat(states[miss].o)}(${lo.v})`);
    const setT = (t, y) => { scope.zzT = { v: t, r: false }; for (let i = 0; i < states.length; i++) scope[states[i].sym] = { v: y[i], r: false }; };
    const setD = (d) => { for (let j = 0; j < names.length; j++) scope[dsym[j]] = { v: d[j], r: false }; };
    // Cada ecuacion, separada en sus sumandos (de nivel superior, en los dos lados): los que no llevan las derivadas que se despejan (casi siempre lo
    // caro: tablas, funciones del dibujo) se calculan una vez por paso; los que si (m*v'(t), casi siempre baratos), una vez mas por cada derivada que
    // contienen. Es la misma suma: solo cambia cuantas veces se calcula cada parte. Un lado con comparaciones o «and» no se parte (queda entero).
    const dset = new Set(dsym), DRE = /zzD\d+Q\d+/g;
    const endsOperand = (t) => !!t && (t.t === 'num' || isN(t) || t.t === 'str' || isO(t, ')') || isO(t, ']') || isO(t, '!'));
    const termsOf = (c, a, b, sgn) => {
      const T = c.T;
      let d = 0;
      for (let q = a; q <= b; q++) { const t = T[q]; if (isO(t, '(') || isO(t, '[')) d++; else if (isO(t, ')') || isO(t, ']')) d--; else if (d === 0 && (t.t === 'cmp' || t.t === 'lg' || t.t === 'asg' || isO(t, '..'))) return [{ sgn, src: norm(c, a, b) }]; }
      const out = []; let st = a, s = sgn; d = 0;
      for (let q = a; q <= b; q++) {
        const t = T[q];
        if (isO(t, '(') || isO(t, '[')) d++; else if (isO(t, ')') || isO(t, ']')) d--;
        else if (d === 0 && q > st && (isO(t, '+') || isO(t, '-')) && endsOperand(T[q - 1])) { out.push({ sgn: s, src: norm(c, st, q - 1) }); s = t.v === '-' ? -sgn : sgn; st = q + 1; }
      }
      out.push({ sgn: s, src: norm(c, st, b) });
      return out;
    };
    const joinT = (ts) => ts.map((x, k) => (x.sgn < 0 ? '-' : k ? '+' : '') + '(' + x.src + ')').join(' ');
    const parts = eqAt.map(({ c, a, b, e }) => {
      const ts = [...termsOf(c, a, e - 1, 1), ...termsOf(c, e + 1, b, -1)], dOf = (src) => (src.match(DRE) || []).filter((x) => dset.has(x));
      const withD = ts.filter((x) => dOf(x.src).length), free = ts.filter((x) => !dOf(x.src).length);
      return { free: free.length ? joinT(free) : '', dpart: withD.length ? joinT(withD) : '', js: new Set(withD.flatMap((x) => dOf(x.src)).map((x) => dsym.indexOf(x))) };
    });
    const num = (src) => {
      if (!src) return 0;
      const r = ev(src);
      if (r.mat || r.im || r.dim || r.str !== undefined || r.strs || r.cells) throw new Error('las ecuaciones dan números reales');
      if (!Number.isFinite(r.value)) throw new Error('una ecuación no da un número finito');
      return r.value;
    };
    const n = names.length;
    let checked = false;
    const F = (t, y) => {
      setT(t, y);
      const zero = new Array(n).fill(0);
      setD(zero);
      const fr = parts.map((pt) => num(pt.free)), d0 = parts.map((pt) => num(pt.dpart)), r0 = fr.map((x, i) => x + d0[i]);
      const M = Array.from({ length: n }, () => new Array(n + 1).fill(0));
      for (let j = 0; j < n; j++) { // la columna j: solo cambian las ecuaciones que llevan esa derivada
        const e = zero.slice(); e[j] = 1; setD(e);
        for (let i = 0; i < n; i++) if (parts[i].js.has(j)) M[i][j] = num(parts[i].dpart) - d0[i];
      }
      const res = () => parts.map((pt, i) => fr[i] + num(pt.dpart)); // con las derivadas que esten puestas (la parte libre no depende de ellas)
      for (let i = 0; i < n; i++) M[i][n] = -r0[i];
      const Amat = M.map((rw) => rw.slice(0, n)), scale = Math.max(...Amat.map((rw) => Math.max(...rw.map(Math.abs))));
      for (let c = 0; c < n; c++) { // Gauss-Jordan con pivote
        let piv = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[piv][c])) piv = i;
        if (!(Math.abs(M[piv][c]) > 1e-12 * scale)) throw new Error('odesolve: las ecuaciones no se pueden despejar para las derivadas (¿falta una ecuación, o hay una que no lleva derivadas?)');
        [M[c], M[piv]] = [M[piv], M[c]];
        for (let i = 0; i < n; i++) if (i !== c) { const f = M[i][c] / M[c][c]; for (let k = c; k <= n; k++) M[i][k] -= f * M[c][k]; }
      }
      const sol = M.map((rw, i) => rw[n] / rw[i]);
      if (!checked) { // lineales en las derivadas: en otro punto, el residuo es el predicho por la recta (no basta ver que la solucion lo anula: y'^2 == 1 tambien lo hace)
        const probe = Array.from({ length: n }, (_, j) => 0.5 + j), pred = r0.map((r, i) => r + Amat[i].reduce((a2, c, j) => a2 + c * probe[j], 0));
        setD(probe);
        const rr = res(), sc = Math.max(1, ...r0.map(Math.abs), ...pred.map(Math.abs));
        if (rr.some((x, i) => Math.abs(x - pred[i]) > 1e-6 * sc)) throw new Error('odesolve: las ecuaciones deben ser lineales en las derivadas (despéjalas a mano y usa ode)');
        checked = true;
      }
      return states.map((st) => (st.o + 1 < K[st.j] ? y[idxOf.get((st.o + 1) + ':' + st.j)] : sol[st.j]));
    };
    const stopSrc = stopR ? norm(MAIN, stopR[0], stopR[1]) : null;
    const stop = stopSrc ? (t, y) => { setT(t, y); setD(new Array(n).fill(0)); const r = ev(stopSrc); if (r.mat || r.im || r.str !== undefined) throw new Error('la condición de parada da un número: una comparación como h(t)<=0'); return r.value !== 0 && !Number.isNaN(r.value); } : null;
    try {
      const rows = odeSolve(F, y0, lo.v, hi.v, nn, stop, loopTick);
      if (unks === null) return { m: rows }; // sin la lista: todos los estados, en el orden en que aparecen: [t, r, r', θ, θ']
      // con la lista: solo esas incognitas y en el orden que se dio: [t, r, θ] (las derivadas que hicieron falta para resolver quedan dentro)
      const cols = [0, ...wanted.map((w) => 1 + idxOf.get(w.o + ':' + idxOfName.get(w.base)))];
      return { m: rows.map((r) => cols.map((c) => r[c])) };
    } catch (e) { throw new Error(/^(odesolve|ode):/.test(e.message) || /^El ciclo/.test(e.message) ? e.message : `odesolve: ${e.message}`); }
  }
  function lazyIntegral() { // ya se leyo «integral(»
    const a0 = p; skipArg(); const a1 = p;
    if (a1 === a0 || peek()?.t !== 'sep') throw new Error(INT_MSG());
    p++;
    const xt = peek();
    if (xt?.t !== 'var' && xt?.t !== 'ufn') throw new Error(INT_MSG());
    p++;
    if (isOp(')')) throw new Error(`integral(expresión${argText()} x) es la integral indefinida: una fórmula, no un número. Para verla escribe «==» al final; para un valor, da los límites: integral(expresión${argText()} x${argText()} a${argText()} b)`);
    if (peek()?.t !== 'sep') throw new Error(INT_MSG());
    p++;
    const lo = cmp();
    if (peek()?.t !== 'sep') throw new Error(INT_MSG());
    p++;
    const hi = cmp();
    if (!isOp(')')) throw new Error(INT_MSG());
    p++;
    if (isM(lo) || isM(hi) || isC(lo) || isC(hi)) throw new Error('integral: los límites son números reales');
    if (!sameDim(lo.d, hi.d) && !zero0(lo) && !zero0(hi)) throw new Error(`integral: los límites deben tener las mismas unidades (${unitMsg(lo.d)} y ${unitMsg(hi.d)})`);
    const xd = lo.d || hi.d, src = S.slice(toks[a0].i, toks[a1 - 1].j), name = xt.v;
    let fd, nev = 0;
    const scope = { ...(vars || {}) }; // una sola copia: solo cambia la variable de integracion
    const f = (x) => {
      if (++nev > 20000) throw new Error('integral: la función necesita demasiadas evaluaciones (¿tiene una singularidad en el intervalo?)');
      scope[name] = { v: x, r: false, d: xd };
      const r = evalExpr(src, { radians, vars: scope, depth: depth + 1, globals: globals || vars });
      if (r.mat) throw new Error('integral: la expresión da un vector; integra un número');
      if (r.im) throw new Error('integral: la expresión da un número complejo; integra real(…) e imag(…) por separado');
      if (r.str !== undefined || r.strs) throw new Error('integral: la expresión da una cadena');
      if (fd === undefined) fd = r.dim || null;
      return r.value;
    };
    const v = integrate(f, lo.v, hi.v);
    if (!Number.isFinite(v)) throw rt('integral: no converge (¿una singularidad en el intervalo?)');
    return wd({ v, r: false }, mulDim(fd || undefined, xd));
  }
  // deriv(expr; x) o deriv(expr; x; n): la derivada de expr respecto de x, en el valor que x tiene en ese punto (numerica: diferencias
  // centrales con extrapolacion de Richardson). Como en integral, la x de la expresion es la variable; aqui debe tener valor. Con unidades:
  // las de expr divididas por las de x (a la n). La derivada como formula es «deriv(expr; x)==» (symbolic.js).
  const DER_MSG = () => `deriv(expresión${argText()} x) o deriv(expresión${argText()} x${argText()} n): la expresión, el nombre de la variable y, si quieres, el orden`;
  function lazyDeriv() { // ya se leyo «deriv(»
    const a0 = p; skipArg(); const a1 = p;
    if (a1 === a0 || peek()?.t !== 'sep') throw new Error(DER_MSG());
    p++;
    const xt = peek();
    if (xt?.t !== 'var' && xt?.t !== 'ufn' && xt?.t !== 'idx') throw new Error(DER_MSG());
    p++;
    let n = 1;
    if (peek()?.t === 'sep') {
      p++;
      const k = cmp();
      if (isM(k) || isC(k) || isS(k) || k.d || !Number.isInteger(k.v) || k.v < 0 || k.v > DERIV_MAX) throw new Error(`deriv: el orden es un entero de 0 a ${DERIV_MAX}`);
      n = k.v;
    }
    if (!isOp(')')) throw new Error(DER_MSG());
    p++;
    // respecto de un elemento de un vector («deriv(f; x_1)» con x:[2;1], x_1 = x_(1)): se perturba solo ese elemento
    let elem = null, name = xt.v, here;
    if (xt.t === 'idx') {
      const bv = vars?.[xt.base];
      if (!bv || !(bv.vec || bv.mat) || bv.im || bv.mi || /[,;]/.test(xt.src)) throw new Error(`deriv: «${xt.base}_(${xt.src})» no es un elemento numérico de un vector. Para la derivada como fórmula escribe «==» al final`);
      const pos = Math.round(evalExpr(xt.src, { vars, radians }).value), flat = bv.vec || bv.mat.flat();
      if (!Number.isInteger(pos) || pos < 1 || pos > flat.length) throw new Error(`deriv: ${xt.base}_(${xt.src}) está fuera del vector (de ${flat.length} elemento${flat.length === 1 ? '' : 's'})`);
      const put = (x) => (bv.vec ? { ...bv, vec: bv.vec.map((v, i) => (i === pos - 1 ? x : v)) } : { ...bv, mat: bv.mat.map((r, i) => r.map((v, j) => (i * r.length + j === pos - 1 ? x : v))) });
      elem = { base: xt.base, bv, put }; name = xt.base + '_' + pos; here = { v: flat[pos - 1], r: false, ...(bv.d ? { d: bv.d } : {}) };
    } else here = vars?.[name];
    if (!here || here.unk || here.fn || here.vec || here.mat || here.im || !Number.isFinite(here.v)) throw new Error(`deriv: «${name}» no tiene un valor numérico en este punto. Para la derivada como fórmula escribe «==» al final`);
    const src = S.slice(toks[a0].i, toks[a1 - 1].j), x0 = here.v;
    if (n === 0) { // orden 0: la expresion misma (H(z; 0) = (-1)^0·e^(z²/2)·e^(-z²/2) = 1, polinomios de Hermite)
      const r0 = evalExpr(src, { radians, vars, depth: depth + 1, globals });
      return wd({ v: r0.value, ...(r0.im ? { im: r0.im } : {}), r: !!r0.rad }, r0.dim);
    }
    if (n > 4) { // las diferencias finitas pierden 1 o 2 cifras por orden (con el orden 4 quedan ~8): pasado 4, la derivada exacta (simbolica) evaluada en el punto
      if (!SYM_CALL) throw new Error('deriv: un orden mayor que 4 se calcula de forma simbólica, que aquí no está disponible');
      // x como simbolo (sin su valor): la formula derivada es la misma en cada punto y el calculo simbolico la guarda (una grafica la pide una vez, no en cada punto)
      const sv = { ...(globals || {}), ...(vars || {}), [name]: { v: NaN, r: false, unk: true } };
      const txt = SYM_CALL(`deriv(${src}${argText()} ${name}${argText()} ${n})`, sv);
      const rN = evalExpr(txt, { radians, vars, depth: depth + 1, globals });
      return wd({ v: rN.value, ...(rN.im ? { im: rN.im } : {}), r: !!rN.rad }, rN.dim);
    }
    const scope = { ...(vars || {}) };
    // las funciones del documento leen las variables que no son sus parametros de «globals»: alli tambien debe cambiar x (con
    // f(x):x_1^2*x_2, deriv(f(x); x_1) daba 0). Solo si es la misma variable: un parametro local con ese nombre no es la global
    const gscope = !globals ? scope : (elem ? globals[elem.base] === elem.bv : globals[name] === here) ? { ...globals } : globals;
    let fd;
    const f = (x) => {
      const key = elem ? elem.base : name; // un elemento: se reemplaza el vector entero con ese elemento cambiado
      scope[key] = elem ? elem.put(x) : { ...here, v: x };
      if (gscope !== scope && gscope !== globals) gscope[key] = scope[key];
      const r = evalExpr(src, { radians, vars: scope, depth: depth + 1, globals: gscope });
      if (r.mat) throw new Error('deriv: la expresión da un vector; deriva un número');
      if (r.im) throw new Error('deriv: la expresión da un número complejo');
      if (r.str !== undefined || r.strs) throw new Error('deriv: la expresión da una cadena');
      if (fd === undefined) fd = r.dim || null;
      return r.value;
    };
    const binom = (a, b) => { let c = 1; for (let i = 1; i <= b; i++) c = (c * (a - b + i)) / i; return c; };
    const D = (h) => { let s = 0; for (let k = 0; k <= n; k++) s += (k % 2 ? -1 : 1) * binom(n, k) * f(x0 + (n / 2 - k) * h); return s / h ** n; };
    // tabla de Richardson: D(h), D(h/2), ... (el error de la diferencia central va con h^2)
    const T = [];
    let h = (n === 1 ? 0.05 : 0.15) * Math.max(1, Math.abs(x0)); // paso inicial, relativo al valor de x
    let best = NaN, bestErr = Infinity;
    for (let i = 0; i < 7; i++, h /= 2) {
      const row = [D(h)];
      for (let j = 1; j <= i; j++) row[j] = row[j - 1] + (row[j - 1] - T[i - 1][j - 1]) / (4 ** j - 1);
      T.push(row);
      if (i > 0) { const e = Math.abs(row[i] - T[i - 1][i - 1]); if (e < bestErr) { bestErr = e; best = row[i]; } else if (i > 2 && e > 4 * bestErr) break; }
    }
    if (!Number.isFinite(best)) throw rt('deriv: la expresión no se puede derivar en ese punto');
    return wd({ v: best, r: false }, here.d ? mulDim(fd || undefined, powDim(here.d, -n)) : fd || undefined);
  }
  function call(name, A) {
    if (A.some((a) => a?.cells)) { // una matriz con celdas: size, rows, cols, numel, transpose, horzcat, vertcat y typeof la entienden; las demas la reciben numerica (o de cadenas) o dan un error
      const cr = cellsCall(name, A);
      if (cr) return cr;
      A = A.map((a) => (a?.cells ? needSimple(a, name) : a));
    }
    const sep = decimalMode() === '.' ? ' (sepáralos con «,»)' : decimalMode() === ',' ? ' (sepáralos con «;»)' : ' (sepáralos con «;»: «2,5» es un solo número)';
    if (name === 'str2num' || name === 'eval') { // la cadena se calcula: str2num como una expresion (como en MATLAB), eval como instrucciones (con «:» y «;», asignan variables locales y vale la ultima)
      if (name === 'eval' ? A.length < 1 || A.length > 2 : A.length !== 1) throw new Error(name === 'eval' ? 'eval recibe la cadena que se ejecuta y, si quieres que sus variables queden en el dibujo, un 1: eval(texto; 1)' : 'str2num recibe 1 valor: la cadena que se calcula');
      if (name === 'eval' && A.length === 2 && (isS(A[1]) || isM(A[1]) || !Number.isFinite(A[1].v))) throw new Error('eval(texto; 1): el segundo valor es 1 (las variables que asigna el texto quedan en el dibujo) o 0');
      const exportAsg = name === 'eval' && A.length === 2 && A[1].v !== 0, sc = exportAsg ? {} : null; // eval(texto; 1): sc.v recoge las variables con que se ejecuto
      if (typeof A[0].str !== 'string') throw new Error(name === 'eval' ? 'eval: el argumento es una cadena, p. ej. eval("a:2; a*3")' : 'str2num: el argumento es una cadena, p. ej. str2num("2+3")');
      if (depth >= 40) throw new Error(name === 'eval' ? 'eval se llama a sí misma demasiadas veces' : 'str2num se llama a sí misma demasiadas veces');
      if (!A[0].str.trim()) throw new Error(name === 'eval' ? 'eval: la cadena está vacía' : 'str2num: la cadena está vacía');
      // str2num es solo de expresiones: no ejecuta wfile ni play. eval si (es «ejecutar»). Se busca por texto (no con el analizador, que falla con lo que no entiende, como un «=» al final, y dejaria pasar el bloqueo).
      if (name === 'str2num' && /(^|[^A-Za-z0-9_α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ.])(wfile|play)\s*\(/i.test(A[0].str)) throw new Error('str2num: wfile y play no se ejecutan desde una cadena (usa eval)');
      let r;
      const code = name === 'eval' ? A[0].str.replace(/(^|[^=<>!~])=\s*$/, '$1') : A[0].str; // en eval, un «=» al final es la marca de «dame el valor» de un texto: «q_(2,2)=» es q_(2,2) (no «==», «<=», «>=» ni «!=»)
      if (!code.trim()) throw new Error(name === 'eval' ? 'eval: la cadena está vacía' : 'str2num: la cadena está vacía');
      try { r = evalExpr(name === 'eval' ? `seq(${code})` : code, { radians, vars, allowMat: true, allowCplx: true, depth: depth + 1, globals: globals || vars, ...(sc ? { scope: sc } : {}) }); } catch (e) { throw /^(str2num|eval)/.test(e.message) ? e : name === 'eval' && /Carácter no válido «=»/.test(e.message) ? new Error(`eval: «${A[0].str}»: «=» solo vale al final (muestra el valor); para asignar usa «:», p. ej. a:4`) : new Error(`${name}: «${A[0].str}»: ${e.message}`); }
      if (sc?.v) { // eval(texto; 1): lo que el texto asigno (variables nuevas o con otro valor) queda anotado; textVarState lo enlaza al terminar la definicion
        for (const [n, x] of Object.entries(sc.v)) {
          if (!x?.loc || x === vars?.[n] || x.fn) continue;
          const { loc, ...val } = x;
          exportVar(n, val.mat && val.mat.length === 1 && !val.mi ? (({ mat, ...rest }) => ({ vec: mat[0], ...rest }))(val) : val); // un vector fila se guarda como «vec», igual que las variables de texto
        }
      }
      if (r.str !== undefined) return r.gen?.k === 'ob' || r.gen?.k === 'obl' ? { str: r.str, gen: r.gen } : { str: r.str };
      if (r.strs) return { strs: r.strs, ...(r.col ? { col: true } : {}) };
      if (r.cells) return { cells: r.cells };
      if (r.mat) return wd({ m: r.mat, ...(r.mi ? { mi: r.mi } : {}) }, r.dim);
      return wd({ v: r.value, ...(r.im ? { im: r.im } : {}), r: !!r.rad }, r.dim);
    }
    if (name in SF) { // funciones de cadenas
      const [lo, hi] = SF[name].n;
      if (A.length < lo || A.length > hi) throw new Error(`«${name}» recibe ${hi === lo ? `${lo} ${lo === 1 ? 'valor' : 'valores'}` : `de ${lo} a ${hi} valores`}${sep}`);
      return SF[name].f(A, { radians });
    }
    if ((name === 'repmat' || name === 'horzcat' || name === 'vertcat') && A.some(isS)) return strLists(name, A, sep); // vectores de cadenas: repmat("a"; 1; 24), horzcat(nm; "x")
    if (A.length === 1 && isS(A[0]) && ['size', 'rows', 'cols', 'len', 'length'].includes(name)) { // las medidas de una lista de textos: un vector fila de n cadenas es 1×n (una cadena sola, 1×1)
      const n = A[0].strs ? A[0].strs.length : 1, col = !!A[0].col; // un vector columna de cadenas es n×1
      return name === 'size' ? { m: [col ? [n, 1] : [1, n]] } : { v: name === 'rows' ? (col ? n : 1) : name === 'cols' ? (col ? 1 : n) : n, r: false };
    }
    if (A.some((a, k) => isS(a) && !(NF[name]?.opts !== undefined && k >= NF[name].opts))) throw new Error(`«${name}» no recibe cadenas`); // opts: desde que argumento acepta opciones de texto («"extrap"»)
    if (name in NF) { // funciones de MATLAB (tanda 1)
      const [lo, hi] = NF[name].n;
      if (A.length < lo || A.length > hi) throw new Error(`«${name}» recibe ${hi === lo ? `${lo} ${lo === 1 ? 'valor' : 'valores'}` : `de ${lo} a ${hi} valores`}${sep}`);
      return NF[name].f(A, { radians });
    }
    const cr = cplxCall(name, A);
    if (cr) return cr;
    if (MATFN.has(name)) { const d = matDim(name, A); return wd({ ...matFn(name, A) }, d); }
    if ((name === 'min' || name === 'max') && A.length === 1) { // min(x), max(x): el menor o el mayor de todos los elementos
      if (!isM(A[0])) throw new Error(dotArgs() ? `«${name}» recibe dos valores (${name}(a, b)) o un vector` : `«${name}» recibe dos valores (${name}(a; b)) o un vector`);
      return wd({ v: Math[name](...A[0].m.flat()), r: false }, A[0].d);
    }
    if (A.some((a) => isM(a))) { // funciones sobre vectores y matrices: a cada elemento (los escalares se extienden)
      if (name in FUNCS) {
        if (A.length !== 1) throw new Error(`«${name}» recibe un solo valor`);
        const d = fnDim(name, A[0]), u = !!A[0].d; // con unidades, el valor va sin la regla de los angulos
        return wd(mapM(A[0], (x) => (u ? FUNCS[name](x) : FUNCS[name](x, radians, radians))), d);
      }
      const M = MULTI[name], [lo, hi] = [M.n[0], M.n[1] ?? Infinity];
      if (A.length < lo || A.length > hi) throw new Error(`«${name}» recibe ${hi === Infinity ? `${lo} valores o más` : lo === hi ? `${lo} valores` : `${lo} o ${hi} valores`}${sep}`);
      const d = multiDim(name, A), ms = A.filter(isM);
      for (const m of ms.slice(1)) sameShape(ms[0], m, `aplicar «${name}» a`);
      return wd({ m: ms[0].m.map((row, i) => row.map((_, k) => M.f(A.map((a) => ({ v: isM(a) ? a.m[i][k] : a.v, r: false })), radians).v)) }, d);
    }
    if (name in FUNCS) {
      if (A.length !== 1) throw new Error(`«${name}» recibe un solo valor`);
      const a = A[0];
      if (a.d) return wd({ v: FUNCS[name](a.v), r: false }, fnDim(name, a)); // con unidades: ver fnDim
      return { v: FUNCS[name](A[0].v, A[0].r || radians, radians), r: MAKE_RAD.has(name) || (KEEP_RAD.has(name) && A[0].r) };
    }
    const M = MULTI[name], [lo, hi] = [M.n[0], M.n[1] ?? Infinity];
    if (A.length < lo || A.length > hi) throw new Error(`«${name}» recibe ${hi === Infinity ? `${lo} valores o más` : lo === hi ? `${lo} valores` : `${lo} o ${hi} valores`}${sep}`);
    if (A.some((x) => x.d)) { const d = multiDim(name, A); return wd({ ...M.f(A, radians) }, d); }
    return M.f(A, radians);
  }

  // Funcion definida en un texto: sus parametros valen lo que se le pasa; lo demas (cotas y variables) es lo de todo el dibujo, no lo del que la llama.
  function callUser(name, A) {
    const f = vars[name].fn, va = f.params[f.params.length - 1] === 'varargin', nFix = va ? f.params.length - 1 : f.params.length;
    // varargin (el ultimo parametro, como en MATLAB): recibe los valores que sobran, de cualquier tipo (varargin_1, varargin_(k));
    // nargin: cuantos valores recibio la funcion
    if (va && A.length < nFix) throw new Error(`«${name}» recibe al menos ${nFix}: ${name}(${f.params.join(argText() + ' ')})`);
    if (!va && A.length !== f.params.length) throw new Error(`«${name}» recibe ${f.params.length === 1 ? 'un valor' : dotArgs() ? `${f.params.length} valores separados por «,»` : `${f.params.length} valores separados por «;»`}: ${name}(${f.params.join(argText() + ' ')})`);
    if (depth >= 200) throw new Error(`«${name}» se llama a sí misma demasiadas veces (200 niveles)`);
    const g = globals || vars, local = f.env ? { ...f.env.v } : { ...(vars[name].formula ? vars : g), ...(f.lib || {}) }; // una formula «f::…» ve las variables de donde se usa (las locales de un programa tambien) // f.lib: las funciones locales de un script (ver script.js)
    // un script con firma: sus funciones locales ven sus parametros y variables (el alcance del script, con el valor que tengan al llamarlas),
    // no solo las del dibujo; cada una lleva ese alcance (no enumerable: el estado del dibujo se compara con JSON.stringify)
    // (el programa se evalua sobre una copia de estas variables: evalExpr deja en scope.v la que usa, para que las locales vean lo que el programa asigna)
    const scope = f.scope && f.lib && !f.env ? { v: local } : null;
    if (scope) for (const [gn, lf] of Object.entries(f.lib)) {
      const w = { params: lf.fn.params, body: lf.fn.body }; Object.defineProperty(w, 'lib', { value: f.lib }); Object.defineProperty(w, 'env', { value: scope }); local[gn] = { fn: w };
    }
    const keep = (a) => a.gen?.numeric ? { ...a } : a.fnv ? { fn: a.fnv.fn } : a.cells ? { cells: a.cells } : isS(a) ? { ...a } : isM(a) ? wd({ mat: a.m, ...(a.mi ? { mi: a.mi } : {}) }, a.d) : { v: a.v, ...(a.im ? { im: a.im } : {}), r: !!a.r, d: a.d };
    if (va) local.varargin = { args: A.slice(nFix).map(keep), loc: true };
    local.nargin = { v: A.length, r: false, loc: true };
    const prevGen = f.params.slice(0, nFix).map((q) => local[q]?.gen); // lo que valian los parametros (variables del dibujo con el mismo nombre) antes de ponerles el valor
    f.params.slice(0, nFix).forEach((q, i) => { local[q] = A[i].fnv ? { fn: A[i].fnv.fn } : A[i].cells ? { cells: A[i].cells } : isS(A[i]) ? { ...A[i] } : isM(A[i]) ? wd({ mat: A[i].m, ...(A[i].mi ? { mi: A[i].mi } : {}) }, A[i].d) : { v: A[i].v, ...(A[i].im ? { im: A[i].im } : {}), r: !!A[i].r, d: A[i].d }; });
    f.params.slice(0, nFix).forEach((q, i) => { if (A[i]?.gen) bindGen(local, q, A[i].gen, true, prevGen[i] ?? null); }); // un parametro que es un punto, una linea…: tiene sus propiedades (p.x, l.L)
    try {
      const memOut = depth === 0 ? {} : null; // la llamada de mas afuera guarda lo que sus locales dibujaron (takeMembers)
      const r = evalExpr(f.body, { radians, vars: local, allowMat: true, allowCplx: true, depth: depth + 1, globals: g, members: memOut, scope, ownVars: true });
      if (memOut) LAST_MEMBERS = memOut;
      if (typeof r.str === 'string') return r.gen ? { str: r.str, gen: r.gen } : { str: r.str }; // gen: los datos del objeto que dibuja (ver point)
      if (r.strs) return { strs: r.strs, ...(r.col ? { col: true } : {}) };
      if (r.cells) return { cells: r.cells };
      return r.mat ? wd({ m: r.mat, ...(r.mi ? { mi: r.mi } : {}) }, r.dim) : { v: r.value, ...(r.im ? { im: r.im } : {}), r: r.rad, d: r.dim };
    } catch (e) {
      if (/^En «/.test(e.message)) throw e;
      const ne = new Error(`En «${name}»: ${e.message}`); ne.rt = e.rt; throw ne;
    }
  }

  const nc = (a, what) => (a?.cells ? needSimple(a, what) : a); // una matriz con celdas en un operador: numerica (o de cadenas) si se puede, o un error que dice por que
  // el metodo m de la clase de la instancia o de una de sus madres (la mas cercana): su nombre, o null
  const methodOf = (o, m) => { if (o?.gen?.k !== 'ob') return null; for (const c of [o.gen.cls, ...(o.gen.ext || [])]) if (vars?.[c + '.' + m]?.fn) return c + '.' + m; return null; };
  // un operador con una instancia: «a+b» llama a Clase.add(a; b) (la de a); si solo b lo es, a Clase.radd(a; b)
  const OPNAME = { '+': 'add', '-': 'sub', '*': 'mul', '.*': 'mul', '/': 'div', './': 'div', '^': 'pow' };
  const opCall = (o, a, b) => {
    const m = OPNAME[o], mn = methodOf(a, m) || methodOf(b, 'r' + m);
    if (!mn) throw new Error(`«${(a?.gen?.k === 'ob' ? a : b).gen.cls}» no define el operador «${o}» (método ${(a?.gen?.k === 'ob' ? a : b).gen.cls}.${a?.gen?.k === 'ob' ? m : 'r' + m})`);
    return callUser(mn, [a, b]);
  };
  const isOb = (x) => x?.gen?.k === 'ob' && !x.gen.numeric; // el estado FEM conserva sus operadores numéricos
  function expr() {
    let a = term();
    while (isOp('+') || isOp('-')) {
      const o = toks[p++].v, s = o === '+' ? 1 : -1; let b = term();
      if (isOb(a) || isOb(b)) { a = opCall(o, a, b); continue; }
      if (a.cells || b.cells) { a = nc(a, o); b = nc(b, o); }
      if (isS(a) || isS(b)) { a = strAdd(a, b, s); continue; } // cadenas: «+» las une
      if (a.ab && b.ab && s > 0) throw new Error("No se suman dos temperaturas en °C o °F (son absolutas, con su cero): una diferencia se resta, y para sumar usa K");
      if (isC(a) || isC(b)) { const d = addU(a, b, s); a = isM(a) || isM(b) ? wd(caddM(a, b, s), d) : cval(cadd(cpair(a), cscale(cpair(b), s)), a.r || b.r, d); continue; }
      a = isM(a) || isM(b) ? wd(addM(a, b, s), addU(a, b, s)) : { v: a.v + s * b.v, r: a.r || b.r, d: addU(a, b, s), ...tempFlags(a, b, s) };
    }
    return a;
  }
  // producto (o='*'), cociente ('/') o elemento a elemento ('.*', './') con algun complejo
  function cMulDiv(a, b, o) {
    const s = o === '*' || o === '.*' ? 1 : -1, d = mulDim(a.d, b.d, s);
    if (o === '/' && isM(b)) throw new Error('No se puede dividir entre un vector o una matriz (para dividir elemento a elemento usa ./, p. ej. 1./v)');
    if (!isM(a) && !isM(b)) return cval((s > 0 ? cmul : cdiv)(cpair(a), cpair(b)), a.r || b.r, d);
    if (o === '*') return wd(cmulM(a, b), d);
    if (o === '/') return wd(cmapM(a, (z) => cdiv(z, cpair(b))), d);
    return wd(celementwise(a, b, s > 0 ? cmul : cdiv, s > 0 ? 'multiplicar elemento a elemento' : 'dividir elemento a elemento'), d);
  }
  function term() {
    let a = unary(), last = null; // last: «d» o «x» si «a» salió de un «·» o un «×» entre dos vectores de esta misma cadena (sin paréntesis)
    for (;;) {
      if (!(isOp('*') && (peek().x || peek().d))) last = null; // cualquier otro operador rompe la cadena
      if (isOp('.*') || isOp('./')) { // elemento a elemento
        const o = toks[p++].v; let b = unary();
        if (isOb(a) || isOb(b)) { a = opCall(o, a, b); continue; }
        if (a.cells || b.cells) { a = nc(a, o); b = nc(b, o); }
        if (isS(a) || isS(b)) throw new Error('Una cadena no se multiplica ni se divide');
        noAbs(a, b, o);
        if (isC(a) || isC(b)) { a = cMulDiv(a, b, o); continue; }
        if (!isM(a) && !isM(b)) { if (o === './' && b.v === 0) throw rt('División entre cero'); a = mulU(a, b, o === '.*' ? 1 : -1, o === '.*' ? a.v * b.v : a.v / b.v); } else a = wd(o === '.*' ? elementwise(a, b, (x, y) => x * y, 'multiplicar elemento a elemento') : elementwise(a, b, divEl, 'dividir elemento a elemento'), mulDim(a.d, b.d, o === '.*' ? 1 : -1));
      } else if (isOp('*') || isOp('/')) {
        const ot = toks[p++], o = ot.v, asUnit = peek()?.t === 'unit'; let b = unary();
        if (isOb(a) || isOb(b)) { a = opCall(o, a, b); continue; }
        if (a.cells || b.cells) { a = nc(a, o); b = nc(b, o); }
        if (isS(a) || isS(b)) throw new Error('Una cadena no se multiplica ni se divide');
        noAbs(a, b, o);
        if (isC(a) || isC(b)) { a = cMulDiv(a, b, o); continue; }
        if (o === '*' && (ot.x || ot.d)) { // «×» y «·» tecleados: ver dotTimes
          const kind = ot.x ? 'x' : 'd', bv = isVec(b), av = isVec(a);
          if (bv && ((kind === 'x' && last === 'x') || last === 'd')) throw new Error(`Precedencia ambigua: «${last === 'd' ? 'a·b' : 'a×b'}» seguido de «${kind === 'x' ? '×' : '·'}» con otro vector se lee distinto según el orden; usa paréntesis, por ejemplo a·(b×c) o (a×b)×c`);
          const v = isM(a) || isM(b) ? wd(dotTimes(kind, a, b), mulDim(a.d, b.d)) : mulU(a, b, 1, a.v * b.v, asUnit);
          last = av && bv && !(kind === 'd' && isOuter(a, b)) ? kind : null; a = v; continue;
        }
        last = null;
        if (o === '/') {
          if (isM(b)) throw new Error('No se puede dividir entre un vector o una matriz (para dividir elemento a elemento usa ./, p. ej. 1./v)');
          if (b.v === 0) throw rt('División entre cero');
          a = isM(a) ? wd(mapM(a, (x) => x / b.v), mulDim(a.d, b.d, -1)) : mulU(a, b, -1, a.v / b.v, asUnit);
        } else a = isM(a) || isM(b) ? wd(mulM(a, b), mulDim(a.d, b.d)) : mulU(a, b, 1, a.v * b.v, asUnit);
      } else if (startsFactor()) { // multiplicacion implicita: 2π, 3(4+1)
        const asUnit = peek()?.t === 'unit'; let b = unary();
        if (isOb(a) || isOb(b)) { a = opCall('*', a, b); continue; }
        if (a.cells || b.cells) { a = nc(a, '*'); b = nc(b, '*'); }
        if (isS(a) || isS(b)) throw new Error('Una cadena no se multiplica ni se divide');
        noAbs(a, b, '*');
        if (isC(a) || isC(b)) { a = cMulDiv(a, b, '*'); continue; }
        a = isM(a) || isM(b) ? wd(mulM(a, b), mulDim(a.d, b.d)) : mulU(a, b, 1, a.v * b.v, asUnit);
      } else return a;
    }
  }
  function unary() {
    if (isOp('-')) { p++; const a0 = unary(); if (isOb(a0)) { const mn = methodOf(a0, 'neg'); if (!mn) throw new Error(`«${a0.gen.cls}» no define el signo menos (método ${a0.gen.cls}.neg)`); return callUser(mn, [a0]); } const a = nc(a0, '-'); if (isS(a)) throw new Error('Una cadena no lleva signo'); if (isC(a)) return isM(a) ? wd(cmapM(a, (z) => [-z[0], -z[1]]), a.d) : cval([-a.v, -a.im], a.r, a.d); return isM(a) ? wd(mapM(a, (x) => -x), a.d) : { v: -a.v, r: a.r, d: a.d }; }
    if (isOp('+')) { p++; return unary(); }
    return power();
  }
  // el valor de una formula «f::…» con las variables de este punto; si con numeros no se puede (un programa que deriva otra formula,
  // «x_k» como simbolo), de forma simbolica y luego con numeros
  function formulaValue(name) {
    try { return callUser(name, []); } catch (e) {
      if (!SYM_CALL || e.pending) throw e;
      let txt; try { txt = SYM_CALL(name, vars); } catch (e2) { if (e2.pending) throw e2; throw e; }
      const r = evalExpr(txt, { radians, vars, allowMat: true, allowCplx: true, depth: depth + 1, globals });
      return r.mat ? wd({ m: r.mat, ...(r.mi ? { mi: r.mi } : {}) }, r.dim) : { v: r.value, ...(r.im ? { im: r.im } : {}), r: r.rad, d: r.dim };
    }
  }
  // un elemento, una fila, una columna o una parte de x ({ vec } o { mat, mi, d }): v_2, A_(i,j), A_(i,:), A_(2..4,1); base: el nombre para los mensajes
  function elemOf(x, src, base) {
      const xd = x.d, m = x.mat || [x.vec], R = m.length, C = m[0].length, name = `${base}_(${src})`;
      const ix = splitIdx(src).map((s, pos, all) => {
        if (!s) throw new Error(`Falta un índice en «${name}»`);
        if (s === ':') return ':';
        const n = all.length === 2 ? (pos === 0 ? R : C) : R === 1 ? C : C === 1 ? R : R * C; // «end»: el ultimo de esa direccion (con un solo indice en una matriz, el ultimo por columnas)
        const one = (e) => {
          const ev = evalExpr(e, { vars: endEnv(e, n), depth: depth + 1, globals, allowMat: true });
          if (ev.mat) return idxList(ev.mat, e, base); // un vector de indices: A_i con i:[2,5,7]
          const v = ev.value;
          if (!Number.isInteger(Math.round(v * 1e9) / 1e9)) throw new Error(`El índice «${e}» de «${base}» debe ser un entero (vale ${Math.round(v * 1e6) / 1e6})`);
          return Math.round(v);
        };
        const rg = rangeSplit(s);
        return rg ? { a: one(rg[0]), b: one(rg[1]) } : one(s); // un rango «2..4» es { a, b }
      });
      if (ix.length > 2) throw new Error('Un elemento lleva un índice (vector) o dos (matriz): A_(fila,columna)');
      if (ix.length === 1 && ix[0] === ':') throw new Error('Un «:» solo no vale: usa A_(fila,:) o A_(:,columna)');
      if (ix.length === 1 && R > 1 && C > 1) { // un solo indice en una matriz: la posicion por columnas (la que da find), A_(18) o A_(find(A > 3))
        const L = linPick(ix[0], R, C, base);
        const vals = L.map(([r, c]) => (x.mi && x.mi[r][c] ? [m[r][c], x.mi[r][c]] : [m[r][c], 0]));
        if (vals.length === 1) return wd(vals[0][1] ? { v: vals[0][0], im: vals[0][1], r: false } : { v: vals[0][0], r: false }, xd);
        return wd(x.mi ? fromCm([vals]) : { m: [vals.map((q) => q[0])] }, xd);
      }
      if (ix.some((q) => q !== ':' && typeof q === 'object')) { // un rango: una parte de la matriz (A_(2..4,1), A_(:,1..2), A_(1..2,2..3)); de menor a mayor
        const pick = (q, n, nombre) => {
          if (q === ':') return Array.from({ length: n }, (_, t) => t + 1);
          if (q.list) { const bad = q.list.find((t) => t < 1 || t > n); if (bad !== undefined) throw new Error(nombre === 'las filas' ? `Índice fuera de rango: «${base}» tiene ${n} filas y pides el ${bad}` : nombre === 'las columnas' ? `Índice fuera de rango: «${base}» tiene ${n} columnas y pides el ${bad}` : `Índice fuera de rango: «${base}» tiene ${n} elementos y pides el ${bad}`); return q.list; } const lo = typeof q === 'object' ? q.a : q, hi = typeof q === 'object' ? q.b : q;
          if (lo > hi || lo < 1 || hi > n) throw new Error(nombre === 'las filas' ? `Rango fuera de «${base}»: pides las filas ${lo}..${hi} y hay ${n} (de menor a mayor, desde 1)` : nombre === 'las columnas' ? `Rango fuera de «${base}»: pides las columnas ${lo}..${hi} y hay ${n} (de menor a mayor, desde 1)` : `Rango fuera de «${base}»: pides los elementos ${lo}..${hi} y hay ${n} (de menor a mayor, desde 1)`);
          return Array.from({ length: hi - lo + 1 }, (_, t) => lo + t);
        };
        let rs, cs;
        if (ix.length === 2) { rs = pick(ix[0], R, 'las filas'); cs = pick(ix[1], C, 'las columnas'); } else if (R === 1) { rs = [1]; cs = pick(ix[0], C, 'los elementos'); } else { rs = pick(ix[0], R, 'los elementos'); cs = [1]; }
        const sub = rs.map((r) => cs.map((c) => m[r - 1][c - 1])), subi = x.mi ? rs.map((r) => cs.map((c) => x.mi[r - 1][c - 1])) : null;
        if (rs.length === 1 && cs.length === 1) return wd(subi && subi[0][0] ? { v: sub[0][0], im: subi[0][0], r: false } : { v: sub[0][0], r: false }, xd);
        return wd(subi && subi.some((r) => r.some((x) => x)) ? fromCm(sub.map((r, a) => r.map((v, b) => [v, subi[a][b]]))) : { m: sub }, xd);
      }
      const [i, j] = ix.length === 2 ? ix : R === 1 ? [1, ix[0]] : [ix[0], 1];
      const out = (q, lim) => q !== ':' && (q < 1 || q > lim);
      if (out(i, R) || out(j, C)) throw new Error(`Índice fuera de rango: «${base}» es ${R === 1 ? `un vector de ${C}` : C === 1 ? `un vector de ${R}` : `una matriz de ${R}×${C}`}` + (ix.length === 2 ? ` y pides la fila ${i}, columna ${j}` : ` y pides el elemento ${ix[0]}`));
      const mi = x.mi; // parte imaginaria (una matriz compleja)
      if (i === ':' && j === ':') return wd({ m, ...(mi ? { mi } : {}) }, xd);
      if (i === ':') return wd(mi ? fromCm(m.map((r, q) => [[r[j - 1], mi[q][j - 1]]])) : { m: m.map((r) => [r[j - 1]]) }, xd); // la columna j
      if (j === ':') return wd(mi ? fromCm([m[i - 1].map((v, q) => [v, mi[i - 1][q]])]) : { m: [m[i - 1]] }, xd); // la fila i
      return wd(mi && mi[i - 1][j - 1] ? { v: m[i - 1][j - 1], im: mi[i - 1][j - 1], r: false } : { v: m[i - 1][j - 1], r: false }, xd);
  }
  // Un solo indice en una matriz de R×C: la posicion por columnas (1 es arriba a la izquierda, R es abajo en la primera columna), como en MATLAB y como la da find.
  // q es un entero, una lista de enteros o un rango { a, b }; devuelve las parejas [fila, columna] desde 0.
  function linPick(q, R, C, base) {
    const N = R * C, L = typeof q === 'number' ? [q] : q.list ? q.list : Array.from({ length: Math.max(0, q.b - q.a + 1) }, (_, t) => q.a + t);
    if (typeof q === 'object' && !q.list && q.a > q.b) throw new Error(`El rango «${q.a}..${q.b}» de «${base}» va de menor a mayor`);
    for (const t of L) if (t < 1 || t > N) throw new Error(`Índice fuera de rango: «${base}» es una matriz de ${R}×${C} (${N} elementos) y pides el elemento ${t}`);
    return L.map((t) => [(t - 1) % R, Math.floor((t - 1) / R)]);
  }
  // Una parte de una cuadricula de celdas (un almacen, un vector de cadenas, una matriz con texto): C_(i,j), C_(i,:), C_(2..4,1). Devuelve la sub-cuadricula.
  function cellsPick(grid, src, base) {
      const R = grid.length, C = grid[0].length, name = `${base}_(${src})`;
      const ix = splitIdx(src).map((s2, pos, all) => {
        if (!s2) throw new Error(`Falta un índice en «${name}»`);
        if (s2 === ':') return ':';
        const n = all.length === 2 ? (pos === 0 ? R : C) : R === 1 ? C : C === 1 ? R : R * C;
        const one = (e) => { const ev = evalExpr(e, { vars: endEnv(e, n), depth: depth + 1, globals, allowMat: true }); if (ev.mat) return idxList(ev.mat, e, base); const v = ev.value; if (!Number.isInteger(Math.round(v * 1e9) / 1e9)) throw new Error(`El índice «${e}» de «${base}» debe ser un entero (vale ${Math.round(v * 1e6) / 1e6})`); return Math.round(v); };
        const rg = rangeSplit(s2);
        return rg ? { a: one(rg[0]), b: one(rg[1]) } : one(s2);
      });
      if (ix.length > 2) throw new Error('Un elemento lleva un índice (vector) o dos (matriz): A_(fila,columna)');
      if (ix.length === 1 && ix[0] === ':') throw new Error('Un «:» solo no vale: usa A_(fila,:) o A_(:,columna)');
      if (ix.length === 1 && R > 1 && C > 1) return [linPick(ix[0], R, C, base).map(([r, c]) => grid[r][c])]; // la posicion por columnas, en una fila
      const pick = (q, n, nom) => {
        if (q === ':') return Array.from({ length: n }, (_, t) => t + 1);
        if (q.list) { const bad = q.list.find((t) => t < 1 || t > n); if (bad !== undefined) throw new Error(nom === 'f' ? `Índice fuera de rango: «${base}» tiene ${n} filas y pides el ${bad}` : nom === 'c' ? `Índice fuera de rango: «${base}» tiene ${n} columnas y pides el ${bad}` : `Índice fuera de rango: «${base}» tiene ${n} elementos y pides el ${bad}`); return q.list; } const lo = typeof q === 'object' ? q.a : q, hi = typeof q === 'object' ? q.b : q;
        if (lo > hi || lo < 1 || hi > n) throw new Error(typeof q === 'object' ? (nom === 'f' ? `Rango fuera de «${base}»: pides las filas ${lo}..${hi} y hay ${n} (de menor a mayor, desde 1)` : nom === 'c' ? `Rango fuera de «${base}»: pides las columnas ${lo}..${hi} y hay ${n} (de menor a mayor, desde 1)` : `Rango fuera de «${base}»: pides los elementos ${lo}..${hi} y hay ${n} (de menor a mayor, desde 1)`) : (nom === 'f' ? `Índice fuera de rango: «${base}» tiene ${n} filas y pides la ${lo}` : nom === 'c' ? `Índice fuera de rango: «${base}» tiene ${n} columnas y pides la ${lo}` : `Índice fuera de rango: «${base}» tiene ${n} elementos y pides la ${lo}`));
        return Array.from({ length: hi - lo + 1 }, (_, t) => lo + t);
      };
      let rs, cs;
      if (ix.length === 2) { rs = pick(ix[0], R, 'f'); cs = pick(ix[1], C, 'c'); } else if (R === 1) { rs = [1]; cs = pick(ix[0], C, 'e'); } else { rs = pick(ix[0], R, 'e'); cs = [1]; }
      return rs.map((r) => cs.map((c) => grid[r - 1][c - 1]));
  }
  function power() {
    let a = primary();
    while (peek()?.t === 'pidx' || peek()?.t === 'pattr') { // «H(1,1)_(2,1)», «[1,2;3,4]_(1,2)»: un elemento del valor que acaba de calcularse; «f(x).p»: un atributo del objeto
      const k = toks[p++];
      if (k.t === 'pattr' && k.call && a?.gen?.k === 'obl') { // «L.metodo(args)»: el metodo en cada instancia de la lista; instancias dan otra lista, numeros un vector columna, cadenas un vector de cadenas
        p++; // «(»
        const A = [];
        if (!isOp(')')) for (;;) { A.push(expr()); if (peek()?.t === 'sep') { p++; continue; } break; }
        if (!isOp(')')) throw new Error(`Falta cerrar el paréntesis de «${k.v}(…)»`);
        p++;
        const rs = a.gen.items.map((o, i) => { const mn = methodOf(o, k.v); if (!mn) throw new Error(`«${o.gen.cls}» (elemento ${i + 1} de la lista) no tiene el método «${k.v}»`); return callUser(mn, [o, ...A]); });
        if (rs.length && rs.every(isOb)) a = mkList(rs, k.v);
        else if (rs.length && rs.every((x) => typeof x.str === 'string' && !x.gen && !x.strs)) a = { strs: rs.map((x) => x.str), col: true };
        else if (rs.length && rs.every((x) => !isS(x) && !isM(x) && !x.cells && !x.fn && Number.isFinite(x.v) && !x.im && JSON.stringify(x.d || null) === JSON.stringify(rs[0].d || null))) a = wd({ m: rs.map((x) => [x.v]) }, rs[0].d);
        else if (!rs.length) a = { m: [[0]], v: 0, r: false };
        else throw new Error(`«${k.v}» da resultados que no se juntan en una lista ni en un vector (instancias, números con la misma unidad o cadenas)`);
        continue;
      }
      if (k.t === 'pattr' && !k.call && a?.gen?.k === 'obl') {
        const f = genProps(a.gen)[normName(k.v)] ?? genProps(a.gen)[k.v];
        if (!f) throw new Error(`«${k.v}» no es un atributo común de la lista (de números o de cadenas)`);
        a = f.mat ? { m: f.mat, ...(f.d ? { d: f.d } : {}) } : { ...f };
        continue;
      }
      if (k.t === 'pattr' && k.call) { // un metodo: «o0.update(0.5)» llama a Clase.update(o0; 0.5), con la clase de la instancia
        if (a?.gen?.k !== 'ob') throw new Error(`El resultado no es una instancia de una clase: no tiene el método «${k.v}»`);
        const mn = methodOf(a, k.v);
        if (!mn) throw new Error(`«${a.gen.cls}» no tiene el método «${k.v}»`);
        p++; // «(»
        const A = [a];
        if (!isOp(')')) for (;;) { A.push(expr()); if (peek()?.t === 'sep') { p++; continue; } break; }
        if (!isOp(')')) throw new Error(`Falta cerrar el paréntesis de «${k.v}(…)»`);
        p++;
        a = callUser(mn, A);
        continue;
      }
      if (k.t === 'pattr') {
        if (a?.gen?.k !== 'ob') throw new Error(`El resultado no es una instancia de una clase: no tiene «${k.v}»`);
        const f = a.gen.f[normName(k.v)] ?? a.gen.f[k.v];
        if (!f) throw new Error(`«${a.gen.cls}» no tiene «${k.v}» (atributos: ${Object.keys(a.gen.f).join(', ')})`);
        a = f.mat ? { m: f.mat, ...(f.mi ? { mi: f.mi } : {}), ...(f.d ? { d: f.d } : {}) } : f.vec ? { m: [f.vec], ...(f.d ? { d: f.d } : {}) } : { ...f };
        continue;
      }
      if (a.strs || a.cells) { a = cellsToValue(cellsPick(gridOf(a), k.src, '…')); continue; } // «(D_(2,2))_(2)»: un elemento de un vector de cadenas o de una matriz con celdas (un almacen)
      if (isS(a)) throw new Error('Una cadena sola no lleva índice: solo un vector de cadenas, una matriz o un vector de números');
      if (!isM(a)) throw new Error('El resultado no es un vector ni una matriz: no lleva índice');
      a = elemOf({ mat: a.m, ...(a.mi ? { mi: a.mi } : {}), d: a.d }, k.src, '…'); // «…»: el resultado (sin un nombre propio en los mensajes, que valen igual en ingles)
    }
    while (isOp('!')) { // «n!», «(n+1)!»: el factorial, como factorial(n) (se aplica antes que ^: 3!^2 es 36)
      p++;
      if (isS(a) || isC(a) || a.d) throw new Error('«!» (factorial) es de un número entero sin unidades');
      a = isM(a) ? wd(mapM(a, FUNCS.factorial)) : { v: FUNCS.factorial(a.v), r: false };
    }
    if (isS(a) && !isOb(a) && (isOp('^') || isOp('.^')) && toks[p + 1]?.t !== 'tr') throw new Error('Una cadena no se eleva a una potencia');
    if (isOp('^')) {
      p++;
      if (isOb(a)) return opCall('^', a, unary()); // Clase.pow(a; b)
      // «A^T» con una variable T en el dibujo (T:6): sobre una matriz o un vector es la transpuesta (elevar una matriz a T casi nunca es lo que se
      // quiere, y una no cuadrada ni se puede); sobre un numero, la potencia. Antes una T del dibujo convertia toda transpuesta en «^6».
      const trVar = peek()?.t === 'var' && peek().v === 'T' && (isM(a) || !!a.cells) && !(toks[p + 1]?.t === 'op' && (toks[p + 1].v === '(' || toks[p + 1].v === '['));
      if (peek()?.t === 'tr' || trVar) { p++; return a.cells ? cellsToValue(transposeGrid(a.cells)) : isM(a) ? wd(isC(a) ? ctransposeM(a) : transposeM(a), a.d) : a; } // x^T (un vector de cadenas queda igual)
      a = nc(a, '^');
      const b = nc(unary(), '^');
      if (isS(b)) throw new Error('El exponente no puede ser una cadena');
      if (b.d) throw new Error(`El exponente no puede llevar unidades (lleva ${unitMsg(b.d)})`);
      if (isC(b) && (isM(a) || a.d)) throw new Error('Un exponente complejo solo vale con un número sin unidades');
      if (isM(a) && !isM(b) && isC(a)) return wd(cpowM(a, b.v), powDim(a.d, b.v));
      if (!isM(a) && !isM(b) && (isC(a) || isC(b) || (a.v < 0 && !Number.isInteger(b.v)))) return cval(cpow(cpair(a), cpair(b)), a.r, isC(b) ? undefined : powDim(a.d, b.v)); // (-8)^(1/3), (3+4j)^2, 2^j
      if (isM(a) && !isM(b)) return wd(powM(a, b.v), powDim(a.d, b.v)); // A^2, A^(-1)
      if (isM(b)) throw new Error('El exponente no puede ser un vector ni una matriz (para elevar elemento a elemento usa .^)');
      return { v: Math.pow(a.v, b.v), r: a.r, d: powDim(a.d, b.v) };
    }
    if (isOp('.^')) { // elemento a elemento
      p++;
      a = nc(a, '.^');
      const b = nc(unary(), '.^');
      if (b.d) throw new Error(`El exponente no puede llevar unidades (lleva ${unitMsg(b.d)})`);
      const neg = (q) => (isM(q) ? q.m.some((r) => r.some((x) => x < 0)) : q.v < 0), frac = (q) => (isM(q) ? q.m.some((r) => r.some((x) => !Number.isInteger(x))) : !Number.isInteger(q.v));
      if (isC(a) || isC(b) || (neg(a) && frac(b))) { // complejos (o una base negativa con exponente no entero): como en MATLAB
        if (isC(b) && a.d) throw new Error('Un exponente complejo solo vale con un número sin unidades');
        if (isM(b) && a.d) throw new Error('Con unidades, el exponente de .^ es un número, no un vector');
        const d = isM(b) || isC(b) ? undefined : powDim(a.d, b.v);
        return !isM(a) && !isM(b) ? cval(cpow(cpair(a), cpair(b)), a.r, d) : wd(celementwise(a, b, cpow, 'elevar elemento a elemento'), d);
      }
      return !isM(a) && !isM(b) ? { v: Math.pow(a.v, b.v), r: a.r, d: powDim(a.d, b.v) } : wd(elementwise(a, b, Math.pow, 'elevar elemento a elemento'), isM(b) ? (a.d ? (() => { throw new Error('Con unidades, el exponente de .^ es un número, no un vector'); })() : undefined) : powDim(a.d, b.v));
    }
    return a;
  }
  function primary() {
    const k = toks[p++];
    if (!k) throw new Error('Expresión incompleta');
    if (k.t === 'str') return { str: k.v };
    if (k.t === 'dpt') { // un objeto del dibujo: su nombre y sus datos (un punto: su lugar; una linea, un arco, un circulo, un spline, un grupo: ver topo.js)
      if (!((k.v + '.r') in vars) && !((k.v + '.ra') in vars) && (k.v + '.x') in vars && (k.v + '.y') in vars) return { str: k.v, gen: { k: 'pt', id: k.v, x: vars[k.v + '.x'].v, y: vars[k.v + '.y'].v } };
      return { str: k.v, gen: TOPO(k.v) };
    }
    if (k.t === 'num') {
      const a = k.im ? { v: 0, im: k.im, r: false } : { v: k.v, r: false };
      if (peek()?.t !== 'unit') return a;
      // un numero con su unidad es UNA cantidad: se une antes que / y * («10'kN/2'm» es 10 kN entre 2 m; antes daba 10 kN/2·m). El
      // exponente que sigue es de la unidad («2'm^2» son 2 m², no (2 m)²).
      const uk = toks[p++];
      let u = { v: uk.u.f, r: !!uk.u.r, d: uk.u.d, ...(uk.u.o ? { o: uk.u.o } : {}) };
      if (isOp('^') && toks[p + 1]?.t !== 'tr') { p++; const e = unary(); if (isM(e) || isC(e) || isS(e) || e.d) throw new Error('El exponente de una unidad es un número'); u = { v: u.v ** e.v, r: u.r, d: powDim(u.d, e.v) }; }
      return a.im ? cval([0, a.im * u.v], false, u.d) : wd({ v: a.v * u.v + (u.o || 0), r: u.r, ...(u.o ? { ab: 1 } : {}) }, u.d); // 30'°C: la temperatura 303,15 K (con su cero)
    }
    if (k.t === 'unit') return { v: k.u.f, r: !!k.u.r, d: k.u.d, ...(k.u.o ? { ab: 1 } : {}) }; // 'N, 'mm: vale su factor al SI, con su dimension
    if (k.t === 'idx' && vars[k.base]?.gen?.k === 'obl') { // L_i: la i-esima instancia de una lista (end es la ultima)
      const L = vars[k.base].gen.items, ix = splitIdx(k.src);
      if (vars[k.base].gen.fem) return { ...casoDe(k.base, vars[k.base].gen, ix.map((q) => evalExpr(q, { vars, depth: depth + 1, globals }).value)) };
      if (ix.length !== 1) throw new Error(`«${k.base}» es una lista: lleva un índice, ${k.base}_i`);
      const q = evalExpr(ix[0], { vars: endEnv(ix[0], L.length), depth: depth + 1, globals }).value;
      if (!(Number.isInteger(q) && q >= 1 && q <= L.length)) throw new Error(`Pides «${k.base}_${q}», pero la lista «${k.base}» tiene ${L.length} instancias`);
      return { ...L[q - 1] };
    }
    if (k.t === 'idx' && vars[k.base]?.gen && !vars[k.base].gen.list) throw new Error(`«${k.base}» no es un spline ni un contorno: no tiene «${k.base}_i» (es ${GEN_TYPE[vars[k.base].gen.k] || 'otra cosa'})`);
    if (k.t === 'idx' && vars[k.base]?.gen?.list) { // s_i (el i-esimo punto de un spline), k1_i (el i-esimo elemento de un grupo de contorno); con .prop, su propiedad (k1_i.len)
      const L = vars[k.base].gen.list, ix = splitIdx(k.src);
      if (ix.length !== 1) throw new Error(`«${k.base}» lleva un índice: ${k.base}_i`);
      const q = evalExpr(ix[0], { vars, depth: depth + 1, globals }).value;
      if (!(Number.isInteger(q) && q >= 1 && q <= L.length)) throw new Error(`Pides «${k.base}_${q}», pero «${k.base}» tiene ${L.length} (${k.base}.n)`);
      const g = L[q - 1];
      if (k.prop) {
        const pv = genProps(g)[k.prop];
        if (!pv) throw new Error(`«${k.base}_${q}» no tiene «.${k.prop}»`);
        return { v: pv.v, r: !!pv.r };
      }
      return { str: g.id ?? '', gen: g };
    }
    if (k.t === 'idx' && vars[k.base]?.args) { // varargin_k: el k-esimo valor de sobra, del tipo que sea
      const L = vars[k.base].args, ix = splitIdx(k.src);
      if (ix.length !== 1) throw new Error(`«${k.base}» lleva un índice: ${k.base}_k`);
      const q = evalExpr(ix[0], { vars, depth: depth + 1, globals }).value;
      if (!(Number.isInteger(q) && q >= 1 && q <= L.length)) throw new Error(L.length ? `Pides «${k.base}_${q}», pero «${k.base}» trae ${L.length} (revisa nargin)` : `«${k.base}» está vacío: la función no recibió valores de más (revisa nargin)`);
      const x = L[q - 1];
      if (k.prop) { // varargin_k.x: la propiedad del objeto dibujado que llego (un punto, una linea…)
        const pv = x.gen ? genProps(x.gen)[k.prop] : null;
        if (!pv) throw new Error(x.gen ? `«${k.base}_${q}» no tiene «.${k.prop}»` : `«${k.base}_${q}» no es un punto, una línea ni un círculo del dibujo: no tiene «.${k.prop}»`);
        return { v: pv.v, r: !!pv.r };
      }
      if (typeof x.str === 'string') return x.gen ? { str: x.str, gen: x.gen } : { str: x.str }; // gen: un punto del dibujo conserva sus datos (pt:varargin_1 y luego pt.x)
      if (x.mat) return wd({ m: x.mat, ...(x.mi ? { mi: x.mi } : {}) }, x.d);
      return { v: x.v, ...(x.im ? { im: x.im } : {}), r: !!x.r, d: x.d };
    }
    if (k.t === 'idx' && vars[k.base]?.strs) { // un elemento de un vector de cadenas: s_2
      const L = vars[k.base].strs, ix = splitIdx(k.src);
      if (ix.length === 2) return cellsToValue(cellsPick(gridOf(vars[k.base]), k.src, k.base)); // S_(2,1): como una matriz de una fila o una columna
      if (ix.length !== 1) throw new Error(`«${k.base}» es un vector de cadenas: lleva un índice`);
      const evi = (e) => Math.round(evalExpr(e, { vars: endEnv(e, L.length), depth: depth + 1, globals }).value); // «end»: la ultima
      const rg = rangeSplit(ix[0]);
      if (rg) { // s_(2..3): una parte del vector
        const a = evi(rg[0]), b = evi(rg[1]);
        if (!(a >= 1 && b <= L.length && a <= b)) throw new Error(`Rango fuera de «${k.base}»: pides ${a}..${b} y tiene ${L.length} cadenas (de menor a mayor)`);
        const sl = L.slice(a - 1, b);
        return sl.length === 1 ? { str: sl[0] } : { strs: sl, ...(vars[k.base].col ? { col: true } : {}) };
      }
      const ev0 = evalExpr(ix[0], { vars: endEnv(ix[0], L.length), depth: depth + 1, globals, allowMat: true });
      if (ev0.mat) { const l = idxList(ev0.mat, ix[0], k.base).list, bad = l.find((t) => t < 1 || t > L.length); if (bad !== undefined) throw new Error(`Índice fuera de rango: «${k.base}» tiene ${L.length} cadenas y pides la ${bad}`); return l.length === 1 ? { str: L[l[0] - 1] } : { strs: l.map((t) => L[t - 1]), ...(vars[k.base].col ? { col: true } : {}) }; } // un vector de indices
      const q = evi(ix[0]);
      if (!(q >= 1 && q <= L.length)) throw new Error(`Índice fuera de rango: «${k.base}» tiene ${L.length} cadenas y pides la ${q}`);
      return { str: L[q - 1] };
    }
    if (k.t === 'idx' && vars[k.base]?.cells) { // C_(i,j), C_(i,:), C_(2..4,1): un elemento (un numero o una cadena) o una parte, que vuelve a ser numerica o de cadenas si es de un solo tipo
      const sub = cellsPick(vars[k.base].cells, k.src, k.base);
      if (allowCplx && toks.length === 1 && sub.length === 1 && sub[0].length === 1 && sub[0][0].obj !== undefined) return { cells: sub }; // «Y_1=» (la expresion es solo ese elemento): se muestra como la celda que es, [[…]], no como la matriz suelta
      return cellsToValue(sub);
    }
    if (k.t === 'idx' && vars[k.base]?.formula) { // «m::[…]» o un programa que da una matriz: el elemento de su valor
      const a = formulaValue(k.base);
      if (!isM(a)) throw new Error(`«${k.base}» no es un vector ni una matriz: no lleva índice`);
      return elemOf({ mat: a.m, ...(a.mi ? { mi: a.mi } : {}), d: a.d }, k.src, k.base);
    }
    if (k.t === 'idx') { // v_2, A_(i,j), A_(i,:), A_(:,j): un elemento, una fila o una columna (los indices empiezan en 1)
      if (!vars[k.base].vec && !vars[k.base].mat) throw new Error(vars[k.base].unset ? `«${k.base}» se usa antes de darle un valor` : `«${k.base}» no es un vector ni una matriz: no lleva índice`);
      return elemOf(vars[k.base], k.src, k.base);
    }
    if (k.t === 'ufn') { // funcion definida en un texto: foo(x; y):...
      if (isOp('(')) { // ¿recibe una formula «f::…» como valor? Entonces la llamada entera se calcula de forma simbolica y luego con numeros
        let q = p + 1, d = 0, start = q, fArg = false;
        const argEnd = (a, b) => { if (b - a === 1 && (toks[a].t === 'ufn' || toks[a].t === 'var') && vars[toks[a].v]?.formula) fArg = true; };
        for (; q < toks.length; q++) {
          const t = toks[q];
          if (t.t === 'op' && (t.v === '(' || t.v === '[')) d++;
          else if (t.t === 'op' && (t.v === ')' || t.v === ']')) { if (!d) break; d--; }
          else if (t.t === 'sep' && !d) { argEnd(start, q); start = q + 1; }
        }
        if (q < toks.length) argEnd(start, q);
        if (fArg && !vars[k.v].formula) {
          if (!SYM_CALL) throw new Error(`«${k.v}» recibe una fórmula: aquí no se puede calcular de forma simbólica`);
          const src = S.slice(k.i, toks[q].j);
          const txt = SYM_CALL(src, vars); // SymPending mientras carga el motor (la salida muestra «…»)
          p = q + 1;
          const r = evalExpr(txt, { radians, vars, allowMat: true, allowCplx: true, depth: depth + 1, globals });
          return r.mat ? wd({ m: r.mat, ...(r.mi ? { mi: r.mi } : {}) }, r.dim) : { v: r.value, ...(r.im ? { im: r.im } : {}), r: r.rad, d: r.dim };
        }
      }
      if (vars[k.v].formula) { // «f::expr»: una formula (sin parametros); con numeros vale la formula con las variables de este punto
        if (isOp('(')) throw new Error(`«${k.v}» es una fórmula (${k.v}::…), no una función: se usa sin paréntesis`);
        return formulaValue(k.v);
      }
      if (!isOp('(')) throw new Error(`«${k.v}» es una función: escríbela con paréntesis, p. ej. ${k.v}(…)`);
      p++;
      const A = [];
      const fp = vars[k.v].fn.params;
      if (isOp(')') && !(fp.length === 1 && fp[0] === 'varargin')) throw new Error(`«${k.v}» necesita al menos un valor`);
      if (!isOp(')')) for (;;) {
        const fvn = vars[k.v].fn.fvars?.[fp[A.length]]; // un parametro declarado «G(s)» en la firma del script: recibe una expresion de s (bode(H(s))), que no se calcula aqui sino cuando el script llama G(valor)
        if (fvn) {
          let q = p, d = 0;
          for (; q < toks.length; q++) { const t = toks[q]; if (t.t === 'op' && (t.v === '(' || t.v === '[')) d++; else if (t.t === 'op' && (t.v === ')' || t.v === ']')) { if (!d) break; d--; } else if (t.t === 'sep' && !d) break; }
          if (q === p) throw new Error(`«${k.v}» recibe una expresión de ${fvn.join(', ')}, p. ej. ${k.v}(H(${fvn.join(', ')}))`);
          const f1 = toks[p];
          if (q - p === 1 && (f1.t === 'ufn' || f1.t === 'var') && vars[f1.v]?.fn && !vars[f1.v].formula) throw new Error(`«${f1.v}» es una función: para «${k.v}» escríbela con su variable, ${f1.v}(${fvn.join(', ')})`);
          const w = { params: fvn, body: S.slice(f1.i, toks[q - 1].j) };
          Object.defineProperty(w, 'env', { value: { v: vars } }); // se calcula con las variables de donde se escribió
          A.push({ fnv: { fn: w } }); p = q;
          if (peek()?.t === 'sep') { p++; continue; } break;
        }
        // una funcion de texto como argumento («bode(H)»): llega como la funcion misma, para llamarla dentro con G(w); solo asi, el nombre suelto
        const t0 = peek(), t1 = toks[p + 1], fv = t0 && (t0.t === 'ufn' || t0.t === 'var') ? vars[t0.v] : null;
        if (fv?.fn && !fv.formula && t1 && (t1.t === 'sep' || (t1.t === 'op' && t1.v === ')'))) { p++; A.push({ fnv: fv }); } else A.push(cmp());
        if (peek()?.t === 'sep') { p++; continue; } break;
      } // f() solo con f(varargin)
      if (!isOp(')')) throw new Error('Falta cerrar un paréntesis');
      p++;
      return callUser(k.v, A);
    }
    if (k.t === 'var') {
      const x = vars[k.v];
      if (x.gen?.numeric && !x.gen.fem) return { v: x.v, r: false, gen: x.gen };
      if (x.unset) throw new Error(`«${k.v}» se usa antes de darle un valor (dentro del programa: ${k.v}:valor)`);
      if (typeof x.str === 'string') return x.gen ? { str: x.str, gen: x.gen } : { str: x.str };
      if (x.strs) return { strs: x.strs, ...(x.col ? { col: true } : {}) };
      if (x.cells) return { cells: x.cells };
      if (x.fn) throw new Error(`«${k.v}» es una función: escríbela con paréntesis, p. ej. ${k.v}(…)`);
      if (x.args) throw new Error(`«${k.v}» es la lista de los valores de más: usa ${k.v}_1, ${k.v}_(k) y nargin`);
      if (x.mat) return wd({ m: x.mat, ...(x.mi ? { mi: x.mi } : {}) }, x.d);
      if (x.vec) return wd({ m: [x.vec] }, x.d);
      return { v: x.v, ...(x.im ? { im: x.im } : {}), r: !!x.r, d: x.d, ...(x.ab ? { ab: 1 } : {}), ...(x.dl ? { dl: 1 } : {}) };
    }
    if (k.t === 'sqrt') { const a = primary(); if (isC(a) || (isM(a) ? a.m.some((r) => r.some((x) => x < 0)) : a.v < 0)) return isM(a) ? wd(cmapM(a, csqrt), powDim(a.d, 0.5)) : cval(csqrt(cpair(a)), a.r, powDim(a.d, 0.5)); if (isM(a)) { if (a.m.some((r) => r.some((x) => x < 0))) throw rt('Raíz de un número negativo'); return wd(mapM(a, Math.sqrt), powDim(a.d, 0.5)); } if (a.v < 0) throw rt('Raíz de un número negativo'); return { v: Math.sqrt(a.v), r: a.r, d: powDim(a.d, 0.5) }; }
    if (k.t === 'op' && k.v === '[') {
      // matriz: [1, 2, 3] (fila) o [1, 2; 3, 4] (filas separadas por «;»). Como en MATLAB, un elemento puede ser un vector o una
      // matriz (por bloques): «,» pone los bloques lado a lado (mismo numero de filas) y «;» uno debajo del otro (mismo numero de
      // columnas): con V y M filas de 2, [V; M] es la matriz de 2×2 y [V, M] una fila de 4.
      if (isOp(']')) throw new Error('Una matriz no puede estar vacía');
      const raw = [[]]; let mixed = false; // lo leido por filas; mixed: hay una cadena o una matriz con celdas (texto y numeros mezclados)
      for (;;) {
        const s0 = p; let a = cmp();
        if (!isS(a) && !a.cells && !a.m && p === s0 + 1 && toks[s0].t === 'var') { const x = vars?.[toks[s0].v]; if (x?.pu && x.pf && !x.dv) a = { ...a, pu: x.pu, pf: x.pf, ...(x.po ? { po: x.po } : {}) }; } // la celda recuerda en que unidad estaba la variable (30 K sigue siendo K)
        if (isS(a) || a.cells) mixed = true;
        raw.at(-1).push(a);
        const s = peek();
        if (s?.t === 'sep') { p++; if (s.c === rowChar()) raw.push([]); continue; } // filas: «;» (o «|» con coma decimal); elementos: «,» (o «;»)
        break;
      }
      if (!isOp(']')) throw new Error('Falta cerrar un corchete');
      p++;
      if (mixed) { // una matriz con texto: celdas de distinto tipo (cells.js); un vector de cadenas de una fila sigue siendo { strs }, y lo que sea de un solo tipo vuelve a ser numerico
        if (raw.length === 1 && raw[0].every((a) => a.str !== undefined)) return { strs: raw[0].map((a) => a.str) };
        if (raw.length > 1 && raw.every((r) => r.length === 1 && r[0].str !== undefined)) return { strs: raw.map((r) => r[0].str), col: true }; // ["a"; "b"]: un vector columna de cadenas
        return cellsToValue(stackGrids(raw.map((r) => r.map(gridOf)), rowChar(), elemChar()));
      }
      let d0 = null, z0 = true; // todos los elementos con la misma dimension (la de la matriz); z0: hasta aqui solo ceros sin unidades
      for (const r of raw) for (const a of r) {
        if (d0 === null || (z0 && !zero0(a))) { if (!zero0(a) || d0 === null) d0 = a.d; } else if (!sameDim(a.d, d0) && !zero0(a)) throw new Error(`Los elementos de una matriz deben tener las mismas unidades (hay ${unitMsg(d0)} y ${unitMsg(a.d)})`);
        if (!zero0(a)) z0 = false;
      }
      const brow = raw.map((r) => r.map((a) => (isM(a) ? a : { m: [[a.v]], ...(a.im ? { mi: [[a.im]] } : {}) }))); // filas de bloques; cada bloque, una matriz (un numero es de 1×1)
      const blocky = brow.some((r) => r.some((b) => b.m.length !== 1 || b.m[0].length !== 1));
      const rows = [], rowsI = [], cplx = brow.some((r) => r.some((b) => b.mi));
      brow.forEach((bs, i) => {
        const h = bs[0].m.length;
        const odd = bs.find((b) => b.m.length !== h);
        if (odd) throw new Error(`Para poner lado a lado (con «${elemChar()}») los bloques deben tener el mismo número de filas: en la fila ${i + 1} hay ${nameM(bs[0])} y ${nameM(odd)}`);
        for (let r = 0; r < h; r++) { rows.push(bs.flatMap((b) => b.m[r])); if (cplx) rowsI.push(bs.flatMap((b) => (b.mi ? b.mi[r] : b.m[r].map(() => 0)))); }
      });
      const w = rows[0].length, bad = rows.find((r) => r.length !== w);
      if (bad) {
        if (!blocky) throw new Error('Todas las filas de una matriz deben tener el mismo número de elementos');
        const wOf = (bs) => bs.reduce((s, b) => s + b.m[0].length, 0), j = brow.findIndex((bs) => wOf(bs) !== wOf(brow[0]));
        throw new Error(`Para apilar (con «${rowChar()}») las filas deben tener el mismo número de columnas: la 1.ª tiene ${wOf(brow[0])} y la ${j + 1}.ª ${wOf(brow[j])}`);
      }
      if (rows.length * w > 10000) throw new Error('Una matriz admite hasta 10000 elementos');
      return wd(cplx ? { m: rows, mi: rowsI } : { m: rows }, d0);
    }
    if (k.t === 'op' && k.v === '(') {
      const a = cmp();
      if (isOp('..')) { // un rango dentro de una expresion: (1..10,10) o (1..10;10) son n valores de a hasta b, (0..0.5..2) va de paso en paso; un vector columna, como x:1..10;10
        p++;
        let b = cmp(), st = null, n = null;
        if (isOp('..')) { p++; st = b; b = cmp(); }
        else if (peek()?.t === 'sep' && (peek().c === ';' || peek().c === ',')) { p++; n = cmp(); }
        else throw new Error(`un rango se escribe (inicio..fin${decimalMode() === '.' ? ',' : ';'}n) o (inicio..paso..fin)`);
        if (!isOp(')')) throw new Error('Falta cerrar un paréntesis');
        p++;
        if ([a, b, st, n].some((x) => x && (isM(x) || isC(x) || isS(x)))) throw new Error('un rango va entre números reales');
        if (!sameDim(a.d, b.d) && !zero0(a) && !zero0(b)) throw new Error(`El rango va de ${unitMsg(a.d)} a ${unitMsg(b.d)}: deben tener las mismas unidades`);
        const d = a.d || b.d || st?.d, vals = [];
        if (st) {
          if (st.v === 0 || !Number.isFinite(st.v)) { if (st.v === 0 && a.v === b.v) vals.push(a.v); else throw new Error('el paso no puede ser 0'); }
          else {
            const span = b.v - a.v;
            if (span !== 0 && Math.sign(span) !== Math.sign(st.v)) throw new Error('el paso lleva el sentido contrario al de inicio a fin');
            const cnt = Math.floor(span / st.v + 1e-9) + 1;
            if (cnt > 10000) throw new Error('un rango admite hasta 10000 elementos');
            for (let q = 0; q < cnt; q++) vals.push(a.v + st.v * q);
          }
        } else {
          if (isM(n) || !Number.isInteger(n.v) || n.v < 1) throw new Error('n debe ser un entero de 1 o más');
          if (n.v > 10000) throw new Error('un rango admite hasta 10000 elementos');
          for (let q = 0; q < n.v; q++) vals.push(n.v === 1 ? a.v : a.v + ((b.v - a.v) * q) / (n.v - 1));
        }
        return wd({ m: vals.map((v) => [v]) }, d);
      }
      if (!isOp(')')) throw new Error('Falta cerrar un paréntesis');
      p++;
      return a;
    }
    if (k.t === 'id') {
      if (k.v in CONSTS) return { v: CONSTS[k.v], r: k.v === 'pi' || k.v === 'π' };
      if (k.v === 'break' || k.v === 'continue') { // break() sale del for/while; continue() pasa a la vuelta siguiente
        if (isOp('(')) { p++; if (!isOp(')')) throw new Error(`«${k.v}» no lleva valores: ${k.v}()`); p++; }
        throw { flow: k.v };
      }
      if (k.v === 'return') { // return(valor): el valor de la funcion (o del script), sin seguir
        if (!isOp('(')) throw new Error('return lleva el valor entre paréntesis: return(x)');
        p++;
        const v = isOp(')') ? { v: 0, r: false } : stmt();
        if (!isOp(')')) throw new Error('Falta cerrar un paréntesis');
        p++;
        throw { flow: 'return', value: v };
      }
      if (!isOp('(')) throw new Error(`«${k.v}» necesita paréntesis, p. ej. ${k.v}(30)`);
      p++;
      if (k.v === 'fzero') return lazyFzero();
      if (k.v === 'integral') return lazyIntegral();
      if (k.v === 'ode') return lazyOde();
      if (k.v === 'odesolve') return lazyOdesolve();
      if (k.v === 'deriv') return lazyDeriv();
      if (k.v === 'sumatoria' || k.v === 'productoria') return lazySeries(k.v);
      if (k.v === 'seq') return lazySeq();
      if (k.v === 'for') return lazyFor();
      if (k.v === 'while') return lazyWhile();
      if (k.v === 'wfile') return lazyWfile();
      if (k.v === 'rfile') return lazyRfile();
      if (k.v === 'entered') return lazyEntered();
      if (LAZY.has(k.v)) return lazyIf(k.v);
      if (SHAPE_FN.has(k.v) && peek()?.t === 'ufn' && vars[peek().v]?.formula && toks[p + 1]?.t === 'op' && toks[p + 1].v === ')') { // «cols(A)» con «A::[1, -sin(t)]»: el tamaño no necesita los valores
        const nm = peek().v;
        let a;
        try { a = formulaValue(nm); } catch (e) {
          if (e.pending || !SYM_CALL) throw e;
          const sh = matShape(SYM_CALL(nm, vars));
          if (!sh) throw e;
          a = { cells: Array.from({ length: sh[0] }, () => Array.from({ length: sh[1] }, () => ({ v: 0 }))) };
        }
        p += 2;
        return call(k.v, [a]);
      }
      const A = [];
      if (isOp(')') && (k.v === 'rand' || k.v === 'randn' || k.v === 'simend' || k.v === 'list')) { p++; return call(k.v, A); } // rand() y randn(): un numero
      if (isOp(')')) throw new Error(`«${k.v}» necesita al menos un valor`);
      for (;;) {
        A.push(cmp());
        if (peek()?.t === 'sep') { p++; continue; }
        break;
      }
      if (!isOp(')')) throw new Error('Falta cerrar un paréntesis');
      p++;
      return call(k.v, A);
    }
    throw new Error('Expresión no válida');
  }
  let res;
  try { res = cmp(); if (p < toks.length) throw new Error('Sobra algo al final de la expresión'); } catch (e) {
    if (e?.flow === 'return') res = e.value; // return(x): el valor de la funcion o del script
    else if (e?.flow) throw new Error(`«${e.flow}» va dentro de un for o un while`);
    else throw e;
  }
  // los miembros de una llamada a funcion (la de mas afuera): las variables locales que guardan un objeto dibujado, para leerlos como rect.pto2
  if (members) for (const [n, x] of Object.entries(vars)) if (x?.loc && typeof x.str === 'string' && x.gen && !n.includes('.')) members[n] = { str: x.str, gen: x.gen };
  // un complejo solo sale donde se acepta (los textos de calculo y las funciones); una cota, un actuador o una grafica necesitan un real
  if (isS(res)) { // una cadena solo sale en los textos de calculo (y las funciones); una cota o una grafica necesitan un numero
    if (!allowCplx && res.gen?.k === 'obl') throw new Error(`El resultado es una lista de ${res.gen.items.length} instancias: aquí hace falta un número; usa un atributo de la lista (L.atributo) o un elemento (L_(1))`);
    if (!allowCplx && res.gen?.k === 'ob') throw new Error(`El resultado es una instancia de ${res.gen.cls}: aquí hace falta un número; usa uno de sus atributos (${Object.keys(res.gen.f).join(', ')}), p. ej. «….${Object.keys(res.gen.f)[0]}»`);
    if (!allowCplx) throw new Error('El resultado es una cadena: aquí hace falta un número');
    return res.strs ? { strs: res.strs, ...(res.col ? { col: true } : {}), value: NaN } : { str: res.str, ...(res.gen ? { gen: res.gen } : {}), value: NaN };
  }
  if (res.cells) { // una matriz con celdas de distinto tipo: solo sale en los textos de calculo y las funciones
    if (!allowCplx) throw new Error(res.cells.some((r) => r.some((c) => c.obj !== undefined)) ? 'El resultado es un almacén de objetos (una matriz que guarda matrices en sus celdas): aquí hace falta un número' : 'El resultado es una matriz con texto: aquí hace falta un número');
    return { cells: res.cells, value: NaN };
  }
  if (isC(res) && !allowCplx) throw new Error('El resultado es un número complejo: aquí hace falta un número real (usa abs(…), angle(…), real(…) o imag(…))');
  if (isM(res)) {
    if (!allowMat) throw new Error(`El resultado es ${nameM(res)}, no un número`);
    if (!res.m.every((r) => r.every(Number.isFinite)) || (res.mi && !res.mi.every((r) => r.every(Number.isFinite)))) throw new Error('El resultado no es un número');
    return { mat: res.m, ...(res.mi ? { mi: res.mi } : {}), value: NaN, rad: false, dim: res.d };
  }
  if (!Number.isFinite(res.v) || (res.im !== undefined && !Number.isFinite(res.im))) throw new Error('El resultado no es un número');
  return { value: res.v, ...(res.gen?.numeric ? { gen: res.gen } : {}), ...(res.im ? { im: res.im } : {}), rad: res.r, dim: res.d, ...(res.dl ? { dl: 1 } : {}) };
}

// ¿Lo que sigue es el nombre de archivo de rfile(…) (justo tras «rfile(») o de wfile(valor, …) (justo tras su primera coma)?
function fileNamePos(toks) {
  const n = toks.length, last = toks[n - 1];
  if (!last) return false;
  if (last.t === 'op' && last.v === '(') return toks[n - 2]?.t === 'id' && (toks[n - 2].v === 'rfile' || toks[n - 2].v === 'entered'); // entered(nombre): tampoco se evalua
  if (last.t !== 'sep') return false;
  let d = 0;
  for (let q = n - 2; q >= 0; q--) { // en wfile, un argumento de mas tambien se toma como nombre: asi el aviso es «sobra un argumento»
    const t = toks[q];
    if (t.t === 'op' && (t.v === ')' || t.v === ']')) d++;
    else if (t.t === 'op' && (t.v === '(' || t.v === '[')) { if (!d) return t.v === '(' && toks[q - 1]?.t === 'id' && toks[q - 1].v === 'wfile'; d--; } // en rfile, despues de la coma va el valor inicial
  }
  return false;
}
// Una matriz con celdas como texto simple, para mostrarla: [“Datos”, “col1”; “fil1”, 1] (la tabla dibujada es otra cosa).
export function cellsPlain(grid) {
  return '[' + grid.map((r) => r.map((c) => (c.obj !== undefined ? c.obj.strs ? cellsPlain(gridOf(c.obj)) : c.obj.cells ? cellsPlain(c.obj.cells) : cellsPlain((c.obj.m || [[c.obj.v]]).map((row) => row.map((v) => ({ v, r: false, ...(c.obj.d ? { d: c.obj.d } : {}) })))) : c.str !== undefined ? '“' + c.str + '”' : numText({ v: c.v, ...(c.im ? { im: c.im } : {}), r: !!c.r, ...(c.d ? { d: c.d } : {}) }))).join(elemChar() + ' ')).join(rowChar() === ';' ? '; ' : ' | ') + ']';
}
// El tamaño [filas, columnas] de un resultado simbolico escrito («[1, 2, -sin(t)]», «[a; b]»; con coma decimal «[a; b | c; d]»); un escalar es 1×1.
// null si las filas no tienen el mismo numero de elementos. Solo cuenta los separadores de primer nivel (no los de «atan2(a, b)»).
const SHAPE_FN = new Set(['rows', 'cols', 'size', 'numel', 'len', 'length', 'isempty']);
function matShape(txt) {
  const s = String(txt).trim();
  if (s[0] !== '[' || s.at(-1) !== ']') return [1, 1];
  const rc = rowChar(), ec = elemChar(), rows = [1];
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { d--; if (d === 0 && i < s.length - 1) return null; }
    else if (d === 1 && c === rc) rows.push(1);
    else if (d === 1 && c === ec) rows[rows.length - 1]++;
  }
  return rows.every((n) => n === rows[0]) ? [rows.length, rows[0]] : null;
}
// Las funciones que entienden una matriz con celdas tal cual (el resto la recibe numerica o de cadenas, o da un error): medidas, transponer, juntar y el tipo.
function cellsCall(name, A) {
  const one = A.length === 1 ? A[0] : null;
  if (name === 'size' && one) return { m: [sizeOfGrid(one.cells)] };
  if (name === 'rows' && one) return { v: one.cells.length, r: false };
  if (name === 'cols' && one) return { v: one.cells[0].length, r: false };
  if (name === 'numel' && one) return { v: one.cells.length * one.cells[0].length, r: false };
  if ((name === 'len' || name === 'length') && one) return { v: Math.max(one.cells.length, one.cells[0].length), r: false };
  if (name === 'isempty' && one) return { v: 0, r: false };
  if (name === 'transpose' && one) return cellsToValue(transposeGrid(one.cells));
  if (name === 'typeof' && one) return { str: 'matrix' };
  if (name === 'isa' && A.length === 2) return { v: A[1].str === 'matrix' ? 1 : 0, r: false };
  if (name === 'horzcat' || name === 'vertcat') { const gs = A.map(gridOf); return cellsToValue(name === 'horzcat' ? stackGrids([gs]) : stackGrids(gs.map((g) => [g]))); }
  return null;
}
// El valor que guarda un archivo de datos, como lo usa el evaluador por dentro. Se lee siempre con punto decimal (asi lo escribe wfile).
function readData(t) {
  const prev = decimalMode();
  setDecimal('.');
  let r;
  try { r = evalExpr(t, { allowCplx: true, allowMat: true }); } finally { setDecimal(prev); }
  if (r.str !== undefined) return { str: r.str };
  if (r.strs) return { strs: r.strs, ...(r.col ? { col: true } : {}) };
  if (r.cells) return { cells: r.cells };
  const x = r.mat ? { m: r.mat, ...(r.mi ? { mi: r.mi } : {}) } : { v: r.value, ...(r.im ? { im: r.im } : {}), r: !!r.rad };
  if (r.dim) x.d = r.dim;
  return x;
}
// importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f): lee un archivo de la carpeta Datos (un CSV, un PRN, texto con columnas) como una matriz o un vector.
//   nombre: el archivo (cadena). d_dec: «,» o «.» (0: el del dibujo). d_arg: «;» o «,» (0: el del dibujo; solo vale para las expresiones). d_col: lo que separa las
//   columnas (0: espacios; «\t» es el tabulador). r_1, r_2, c_1, c_2: la primera y la ultima fila y columna que se leen (desde 1; 0: desde la primera o hasta la ultima).
//   f: 0 numeros; 1 expresiones («"texto"», «$matematicas$», una cuenta); 2 mixto (un numero se lee como numero, «"texto"» y «$…$» como en 1, y otro texto va tal cual).
// Las celdas con comillas o entre «$» no se parten por el delimitador. Las expresiones se evaluan solas (sin las variables del dibujo). El resultado es el valor mas simple:
// una matriz numerica, un vector de cadenas o, si hay texto y numeros (o unidades distintas), una matriz con celdas.
const NUM_CELL = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
function splitCells(line, delim) {
  const ws = delim === ' ', cells = [];
  let cur = '', q = false, m = false, i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (q) { cur += ch; if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } i++; continue; }
    if (m) { cur += ch; if (ch === '$') m = false; i++; continue; }
    if (ch === '"') { q = true; cur += ch; i++; continue; }
    if (ch === '$') { m = true; cur += ch; i++; continue; }
    if (ws ? /\s/.test(ch) : line.startsWith(delim, i)) {
      if (ws) { if (cur !== '') { cells.push(cur); cur = ''; } i++; } else { cells.push(cur); cur = ''; i += delim.length; }
      continue;
    }
    cur += ch; i++;
  }
  if (!ws || cur !== '') cells.push(cur);
  return cells;
}
function importData(A) {
  const FN = 'importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f)';
  const name = dataName(strArg(A[0], FN, 'el nombre del archivo'));
  const text = dataRead(name);
  if (text === null) throw new Error(`importData: no hay datos «${name}» (se agregan en Archivo → Datos)`);
  const zero = (a) => a === undefined || (!isS(a) && !isM(a) && a.v === 0);
  const sArg = (a, what, ok) => { if (zero(a)) return null; const s = strArg(a, FN, what); if (ok && !ok.includes(s)) throw new Error(`importData: ${what} es ${ok.map((x) => '«' + x + '»').join(' o ')} (o 0)`); return s; };
  const nArg = (a, what) => { if (a === undefined) return 0; if (isS(a) || isM(a) || !Number.isInteger(a.v) || a.v < 0) throw new Error(`importData: ${what} es un entero (0 o más)`); return a.v; };
  const dec = sArg(A[1], 'd_dec', [',', '.']) ?? (decimalMode() === ',' ? ',' : '.');
  const argc = sArg(A[2], 'd_arg', [';', ',']);
  let delim = sArg(A[3], 'd_col') ?? ' ';
  if (delim === '\\t') delim = '\t';
  if (argc && argc === dec) throw new Error(`importData: «${argc}» no puede ser a la vez el separador decimal y el de argumentos`);
  const [r1, r2, c1, c2] = [nArg(A[4], 'r_1'), nArg(A[5], 'r_2'), nArg(A[6], 'c_1'), nArg(A[7], 'c_2')];
  const f = A[8] === undefined ? 0 : A[8].v;
  if (isS(A[8]) || ![0, 1, 2].includes(f)) throw new Error('importData: f es 0 (números), 1 (expresiones) o 2 (mixto)');
  const lines = String(text).split(/\r\n|\n|\r/).filter((l) => l.trim() !== '');
  const R = lines.length;
  if (!R) throw new Error(`importData: «${name}» está vacío`);
  const ra = r1 || 1, rb = r2 || R;
  if (ra > R || rb > R || ra > rb) throw new Error(`importData: las filas ${ra} a ${rb} no caben en «${name}» (tiene ${R})`);
  const fileRows = lines.slice(ra - 1, rb).map((l) => splitCells(l, delim));
  const C = Math.max(...fileRows.map((r) => r.length)), ca = c1 || 1, cb = c2 || C;
  if (ca > C || cb > C || ca > cb) throw new Error(`importData: las columnas ${ca} a ${cb} no caben en «${name}» (tiene ${C})`);
  const where = (i, j) => `«${name}» fila ${ra + i}, columna ${ca + j}`;
  const cell = (raw, i, j) => {
    const t = raw.trim();
    try {
      if (f === 0) {
        let u = t.replace(/−/g, '-');
        if (dec === ',') { if ((u.match(/,/g) || []).length > 1) u = ''; u = u.replace(',', '.'); }
        if (!NUM_CELL.test(u)) throw new Error(t === '' ? 'la celda está vacía' : `«${t}» no es un número`);
        return { v: Number(u) };
      }
      if (f === 2 && t !== '') {
        let u = t.replace(/−/g, '-');
        if (dec === ',' && (u.match(/,/g) || []).length === 1) u = u.replace(',', '.');
        if (NUM_CELL.test(u)) return { v: Number(u) };
        if (!/^"[\s\S]*"$/.test(t) && !/^\$[\s\S]*\$$/.test(t)) return { s: t }; // otro texto: tal cual
      }
      if (t === '') { if (f === 2) return { s: '' }; throw new Error('la celda está vacía'); }
      if (/^"[\s\S]*"$/.test(t) && t.length >= 2) return { s: t.slice(1, -1).replace(/""/g, '"') };
      const body = /^\$[\s\S]*\$$/.test(t) && t.length >= 2 ? t.slice(1, -1) : t;
      const prev = decimalMode();
      setDecimal(dec);
      let r;
      try { r = evalExpr(body, { allowCplx: true, allowMat: true }); } finally { setDecimal(prev); }
      if (r.str !== undefined) return { s: r.str };
      if (r.strs || r.mat) throw new Error('una celda no puede ser un vector ni una matriz');
      return { v: r.value, ...(r.im ? { im: r.im } : {}), ...(r.dim ? { d: r.dim } : {}), ...(r.rad ? { r: true } : {}) };
    } catch (e) { throw new Error(`importData: ${where(i, j)}: ${e.message}`); }
  };
  const cells = fileRows.map((row, i) => {
    const out = [];
    for (let j = 0; j < cb - ca + 1; j++) {
      if (ca - 1 + j >= row.length) { if (f === 2) { out.push({ s: '' }); continue; } throw new Error(`importData: ${where(i, j)}: la fila no tiene esa columna`); }
      out.push(cell(row[ca - 1 + j], i, j));
    }
    return out;
  });
  // La cuadricula de celdas (cada una un numero con su unidad o un texto) como el valor mas simple que la contiene: una matriz numerica si todo son numeros de una misma
  // magnitud, un vector de cadenas si todo es texto en una fila o columna y, si hay de todo (o unidades distintas), una matriz con celdas.
  return cellsToValue(cells.map((r) => r.map((x) => (x.s !== undefined ? { str: x.s } : { v: x.v, ...(x.im ? { im: x.im } : {}), ...(x.d ? { d: x.d } : {}), r: !!x.r }))));
}

const close = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y));
function sameValue(b, a) {
  if (a.cells) return !!b.cells && a.cells.length === b.cells.length && a.cells.every((r, i) => r.length === b.cells[i].length && r.every((c, q) => { const e = b.cells[i][q]; return c.str !== undefined ? c.str === e.str : e.str === undefined && close(c.v, e.v) && close(c.im || 0, e.im || 0) && (c.d ? sameDim(c.d, e.d || []) : !e.d || e.d.every((z) => !z)); }));
  if (isS(a)) return JSON.stringify(a.str ?? a.strs) === JSON.stringify(b.str ?? b.strs);
  if (!(a.d ? sameDim(a.d, b.d || []) : !b.d || b.d.every((e) => !e))) return false;
  if (isM(a)) return isM(b) && a.m.length === b.m.length && a.m.every((r, i) => r.length === b.m[i].length && r.every((x, q) => close(x, b.m[i][q]) && close(a.mi?.[i][q] || 0, b.mi?.[i][q] || 0)));
  return !isM(b) && close(a.v, b.v) && close(a.im || 0, b.im || 0);
}

// ¿El texto es un numero sin mas? (entonces no se guarda como formula)
export const isPlainNumber = (s) => /^\s*[-+]?(\d+([.,]\d+)?|[.,]\d+)\s*$/.test(String(s));

// Valor numerico de lo que escribio el usuario; angle: lo que viene de π se pasa de radianes a grados.
// radians: la cota angular se escribe en radianes (los numeros y sin/cos/tan van en radianes); si no, en grados.
export function parseValue(src, { angle = false, radians = false, vars = null } = {}) {
  let { value, rad, dim } = evalExpr(src, { radians: angle && radians, vars });
  if (dim && dim[0] === 1 && dim.slice(1).every((x) => x === 0)) value *= unitsPerM(); // una longitud con unidades («2'cm») va al dibujo en sus unidades (mm, o in con el sistema anglosajon); otras magnitudes, en el SI
  return Number((angle && (rad || radians) ? value * TAU_DEG : value).toPrecision(12));
}
