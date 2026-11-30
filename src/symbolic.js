// Calculo simbolico (sin DOM): «expr==» en un texto se calcula de forma simbolica y se dibuja «expr ≡ resultado».
// El motor es Compute Engine (@cortex-js/compute-engine, MIT, version fija en package.json): pesa ~1.8 MB comprimido, asi que se descarga
// solo la primera vez que hace falta (loadSym). Mientras llega, symEval lanza SymPending y la salida muestra «⏳»; al terminar de cargar,
// onSymReady avisa para redibujar. Las reglas de integracion (Rubi, ~360 KB comprimido, 1.5 s en un iPad) se cargan solo si una integral
// queda sin resolver con lo basico.
// Flujo: el texto de A-CAD se lee aqui mismo (toAst, un subconjunto: numeros, nombres, unidades, + - * / ^, funciones elementales, las
// funciones del documento, que se expanden con su formula) -> MathJSON -> Compute Engine -> MathJSON -> texto de A-CAD (fromMj).
// Cada resultado se COMPRUEBA con el evaluador numerico de A-CAD en varios puntos antes de mostrarse (verify): asi un error de la
// traduccion o del motor nunca sale como un resultado: sale ⚠.
// Las variables que ya tienen valor en el dibujo siguen siendo simbolos («a*x^2==» da a·x²): el resultado vale aunque cambien.
// Angulos: con «Angulos en grados» las funciones trigonometricas reciben grados. Para el motor, sin(u) es Sin(dg·u) (dg = pi/180, un
// simbolo constante) y asin(u) es Arcsin(u)/dg; de vuelta, Sin(dg·u) es sin(u) y un dg suelto es (pi/180).
import { evalExpr, angleRad, normName, rewriteSeries, setSymCall } from './expr.js';
import { decimalMode, setDecimal, argText, localNum, elemChar, rowChar } from './locale.js';
import { sameDim } from './units.js';

export class SymPending extends Error { constructor() { super('cargando el cálculo simbólico'); this.pending = true; } }

// ---- carga diferida del motor
let CE = null, ce = null, loading = null, RULES = false, rulesLoading = null;
const readyFns = new Set();
let VER = 0; // sube al terminar de cargar el motor o las reglas: lo que se guardo en memoria con «cargando» debe recalcularse
export const symVersion = () => VER;
export const symReady = () => !!ce;
export const onSymReady = (fn) => { readyFns.add(fn); return () => readyFns.delete(fn); };
const fireReady = () => { VER++; for (const f of readyFns) { try { f(); } catch (e) { /* un oyente que falla no detiene a los demas */ } } };
// Como se carga el motor: lo pone quien usa este modulo (main.js en la app, las pruebas en Node) con setSymLoader. Aqui no hay un
// import() del paquete a proposito: el trabajador de las graficas tambien importa este modulo (a traves del evaluador) y un trabajador
// no se parte en trozos, asi que lo metería entero (13 MB) en el suyo. Sin cargador (el trabajador), el calculo simbolico no esta.
let LOADER = null;
export const setSymLoader = (l) => { LOADER = l; };
// Si la descarga falla (sin conexion), no se reintenta en cada dibujo: se espera RETRY_MS y mientras tanto la salida da ⚠ con el motivo.
const RETRY_MS = 20000;
let failedAt = 0, LOAD_ERR = '';
export const symLoadError = () => LOAD_ERR;
export function loadSym() {
  if (ce) return Promise.resolve(true);
  if (!LOADER) { LOAD_ERR = 'el cálculo simbólico no está disponible aquí'; return Promise.resolve(false); }
  if (failedAt && Date.now() - failedAt < RETRY_MS) return Promise.resolve(false);
  LOAD_ERR = ''; // un intento nuevo: el motivo del anterior ya no vale
  if (!loading) {
    loading = LOADER.core().then((m) => { CE = m; ce = new m.ComputeEngine(); failedAt = 0; LOAD_ERR = ''; fireReady(); return true; })
      .catch((e) => { loading = null; failedAt = Date.now(); LOAD_ERR = 'no se pudo descargar el motor de cálculo simbólico (¿sin conexión?); se vuelve a intentar en unos segundos'; fireReady(); return false; });
  }
  return loading;
}
function loadRules() {
  if (RULES) return Promise.resolve(true);
  if (!rulesLoading) {
    // las reglas leen process.env (variables de depuracion de Node) al cargarse: en el navegador no existe y fallan sin esto
    if (typeof globalThis.process === 'undefined') globalThis.process = { env: {} };
    rulesLoading = LOADER.rules().then((m) => { m.loadIntegrationRules(ce); RULES = true; fireReady(); return true; })
      .catch((e) => { RULES = 'error'; fireReady(); return false; });
  }
  return rulesLoading;
}
// Para las pruebas: carga todo y espera (en la app, loadSym se llama solo cuando hace falta)
export async function symLoadAll() { await loadSym(); await loadRules(); }

// ---- lectura del texto de A-CAD
const NAME = /^[A-Za-zα-ωΑ-Ωϑϕϖɛ_][A-Za-z0-9α-ωΑ-Ωϑϕϖɛ_]*/;
const LOGIC_W = new Set(['and', 'or', 'not', 'xor']);
const err = (m) => new Error(m);
function lex(src) {
  const s = String(src), out = [], dec = decimalMode();
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s|　/.test(c)) { i++; continue; }
    let m;
    // numero: «2.5», «2,5» (con coma decimal, o sin indicador si la coma va pegada a una cifra), «1e-3»
    if ((m = (dec === ',' ? /^\d+(?:,\d+)?(?:[eE][-+]?\d+)?/ : dec === '.' ? /^\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/ : /^\d+(?:[.,]\d+)?(?:[eE][-+]?\d+)?/).exec(s.slice(i)))) { out.push({ t: 'num', v: m[0].replace(',', '.') }); i += m[0].length; continue; }
    if (c === "'") { // unidad: «'kN», «'mm^2»
      m = /^'\s*([A-Za-zµμΩ°%][A-Za-z0-9µμΩ°%]*(?:\^-?\d+)?)/.exec(s.slice(i));
      if (!m) throw err('Una comilla suelta: las unidades van como 3\'kN');
      out.push({ t: 'unit', v: m[1] }); i += m[0].length; continue;
    }
    const prev = out.at(-1);
    if (c === '_' && s[i + 1] === '(' && prev?.t === 'op' && (prev.v === ')' || prev.v === ']')) { out.push({ t: 'op', v: '_' }); i++; continue; } // «H(x;y)_(1;2)»: un elemento
    if ((m = NAME.exec(s.slice(i)))) {
      let name = m[0], j = i + name.length;
      if (name.endsWith('_') && s[j] === '(') { name = name.slice(0, -1); j--; } // «C_(surf)»: el «_» es del subindice
      const sub = /^_\([^(){}\n]+\)/.exec(s.slice(j)); // subindice de texto «C_(surf)»
      if (sub) { name += sub[0]; j += sub[0].length; }
      while (s[j] === "'" && !/[A-Za-zµμΩ°%]/.test(s[j + 1] || '')) { name += "'"; j++; } // primas: «x'», no la unidad de «x'kN»
      out.push({ t: 'name', v: normName(name) }); i = j; continue; // como el evaluador: «sigma» es σ
    }
    if (s.startsWith('==', i)) { out.push({ t: 'op', v: '==' }); i += 2; continue; }
    // programas (seq, for, while, if): «a:valor», rangos «1..n», comparaciones
    if ((m = /^(<=|>=|!=|<|>|≤|≥|≠)/.exec(s.slice(i)))) { out.push({ t: 'op', v: { '≤': '<=', '≥': '>=', '≠': '!=' }[m[1]] || m[1] }); i += m[1].length; continue; }
    if (s.startsWith('..', i)) { out.push({ t: 'op', v: '..' }); i += 2; continue; }
    if (c === ':' && s[i + 1] === ':') throw err('Dentro de un programa se asigna con «:», no con «::»: si guarda fórmulas o números lo decide cómo se calcula el programa (con == o recibiendo una fórmula)');
    if (c === ':' && s[i + 1] !== '=') { out.push({ t: 'op', v: ':' }); i++; continue; }
    if ('∧∨¬⊕'.includes(c)) { out.push({ t: 'name', v: { '∧': 'and', '∨': 'or', '¬': 'not', '⊕': 'xor' }[c] }); i++; continue; } // como las palabras and, or, not, xor
    if (c === ',' && dec === ',') throw err('Con coma decimal los valores se separan con «;»: solve(x^2-y==0; x)==');
    if (c === '|' && dec === ',') { out.push({ t: 'sep', v: '|' }); i++; continue; } // con coma decimal, las filas de una matriz: [a; b | c; d]
    if ('+-*/^()[];,·×−'.includes(c)) {
      const v = c === '·' || c === '×' ? '*' : c === '−' ? '-' : c;
      out.push({ t: v === ';' || (v === ',' && dec !== ',') ? 'sep' : 'op', v }); i++; continue;
    }
    if (c === '≡') throw err('«≡» es como se dibuja «==» al final: escribe «==»');
    throw err(`«${c}» no se puede usar en cálculo simbólico`);
  }
  return out;
}
// AST: { k:'num', v } | { k:'name', v } | { k:'unit', v } | { k:'neg', a } | { k:'bin', op, a, b } | { k:'call', f, args } | { k:'eq', a, b }
// | { k:'mat', rows } | { k:'idx', a, at }; en programas: { k:'asg', t, v } (t: el nombre, «m_(j,k)» incluido) | { k:'cmp', op, a, b } | { k:'range', a, b, step }
export function toAst(src) {
  const T = lex(src);
  let p = 0;
  const peek = () => T[p], isOp = (v) => T[p]?.t === 'op' && T[p].v === v;
  const CMP = ['<', '>', '<=', '>=', '!='];
  // condiciones de if y while: «or» < «xor» < «and» < «not» < comparaciones (como en el evaluador numerico)
  const isW = (w) => T[p]?.t === 'name' && T[p].v === w && !(T[p + 1]?.t === 'op' && T[p + 1].v === '(' && w !== 'not');
  const lor = () => { let a = lxor(); while (isW('or')) { p++; a = { k: 'logic', op: 'or', a, b: lxor() }; } return a; };
  const lxor = () => { let a = land(); while (isW('xor')) { p++; a = { k: 'logic', op: 'xor', a, b: land() }; } return a; };
  const land = () => { let a = lnot(); while (isW('and')) { p++; a = { k: 'logic', op: 'and', a, b: lnot() }; } return a; };
  const lnot = () => { if (isW('not')) { p++; return { k: 'not', a: lnot() }; } return eq(); };
  const asg = () => { const a = lor(); if (isOp(':')) { p++; if (a.k !== 'name') throw err('Antes de «:» va el nombre que recibe el valor'); return { k: 'asg', t: a.v, v: asg() }; } return a; };
  const eq = () => {
    const a = range();
    if (isOp('==')) { p++; return { k: 'eq', a, b: range() }; }
    if (T[p]?.t === 'op' && CMP.includes(T[p].v)) { const op = T[p++].v; return { k: 'cmp', op, a, b: range() }; }
    return a;
  };
  const range = () => { // «a..b», «a..paso..b»
    const a = sum();
    if (!isOp('..')) return a;
    p++; const b = sum();
    if (!isOp('..')) return { k: 'range', a, b };
    p++; return { k: 'range', a, step: b, b: sum() };
  };
  const sum = () => { let a = term(); while (isOp('+') || isOp('-')) { const op = T[p++].v; a = { k: 'bin', op, a, b: term() }; } return a; };
  const startsAtom = (t) => t && (t.t === 'num' || (t.t === 'name' && !LOGIC_W.has(t.v)) || (t.t === 'op' && t.v === '('));
  const term = () => {
    let a = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) { const op = T[p++].v; a = { k: 'bin', op, a, b: unary() }; continue; }
      if (startsAtom(peek()) && (T[p - 1]?.t === 'num' || T[p - 1]?.t === 'unit' || (T[p - 1]?.t === 'op' && T[p - 1].v === ')'))) { a = { k: 'bin', op: '*', a, b: power() }; continue; } // «2x», «2(x+1)», «(a)(b)»
      if (peek()?.t === 'unit') { a = { k: 'bin', op: '*', a, b: { k: 'unit', v: T[p++].v } }; continue; } // «x'kN»
      return a;
    }
  };
  const unary = () => { if (isOp('-')) { p++; return { k: 'neg', a: unary() }; } if (isOp('+')) { p++; return unary(); } return power(); };
  const power = () => { const b = index(atom()); if (isOp('^')) { p++; return { k: 'bin', op: '^', a: b, b: unary() }; } return b; };
  const index = (a) => { // «M_(i)», «M_(i; j)»: posiciones enteras desde 1
    while (isOp('_')) {
      p += 2; // «_» y «(»
      const at = [];
      for (;;) { const s0 = p, e = eq(); if (e.k !== 'num' || !/^[1-9]\d*$/.test(e.v)) throw err('En cálculo simbólico, el elemento de una matriz se pide con números enteros: M_(1; 2)'); at.push(Number(e.v)); if (peek()?.t === 'sep') { p++; continue; } break; }
      if (!isOp(')')) throw err('Falta cerrar un paréntesis');
      p++;
      if (at.length > 2) throw err('Un elemento de una matriz lleva una o dos posiciones');
      a = { k: 'idx', a, at };
    }
    return a;
  };
  const atom = () => {
    const t = T[p++];
    if (!t) throw err('La expresión está incompleta');
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'unit') return { k: 'unit', v: t.v };
    if (t.t === 'op' && t.v === '(') { const e = lor(); if (!isOp(')')) throw err('Falta cerrar un paréntesis'); p++; return e; }
    if (t.t === 'op' && t.v === '[') { // vector o matriz: [a, b; c, d] (con coma decimal [a; b | c; d])
      if (isOp(']')) throw err('Una matriz no puede estar vacía');
      const rows = [[]];
      for (;;) { rows.at(-1).push(eq()); const s = peek(); if (s?.t === 'sep') { p++; if (s.v === rowChar()) rows.push([]); continue; } break; }
      if (!isOp(']')) throw err('Falta cerrar un corchete');
      p++;
      if (rows.some((r) => r.length !== rows[0].length)) throw err('Las filas de una matriz deben tener el mismo número de elementos');
      return { k: 'mat', rows };
    }
    if (t.t === 'name') {
      if (isOp('(')) {
        p++;
        const args = [];
        if (!isOp(')')) for (;;) { args.push(asg()); if (peek()?.t === 'sep') { p++; continue; } break; }
        if (!isOp(')')) throw err('Falta cerrar un paréntesis');
        p++;
        return { k: 'call', f: t.v, args };
      }
      return { k: 'name', v: t.v };
    }
    throw err(`Sobra «${t.v}»`);
  };
  const e = lor();
  if (p < T.length) throw err(`Sobra «${T[p].v}»`);
  return e;
}

// ---- AST -> MathJSON
const TRIG = { sin: 'Sin', sen: 'Sin', cos: 'Cos', tan: 'Tan', sec: 'Sec', csc: 'Csc', cot: 'Cot' };
const ATRIG = { asin: 'Arcsin', acos: 'Arccos', atan: 'Arctan' };
const PLAIN = { factorial: 'Factorial', sinh: 'Sinh', cosh: 'Cosh', tanh: 'Tanh', asinh: 'Arsinh', acosh: 'Arcosh', atanh: 'Artanh', exp: 'Exp', ln: 'Ln', sqrt: 'Sqrt', raiz: 'Sqrt', abs: 'Abs' };
const DG = 'dg'; // pi/180 (solo con angulos en grados)
const OPS = new Set(['deriv', 'integral', 'simplify', 'expand', 'factor']);
// ctx: { vars (las del dibujo en ese punto), names: Map nombre->simbolo, units: Map unidad->simbolo, deg, depth }
function sym(ctx, name) {
  if (name === 'e') return 'ExponentialE';
  if (name === 'pi' || name === 'π') return 'Pi';
  if (!ctx.names.has(name)) ctx.names.set(name, 'v' + ctx.names.size); // un simbolo simple para el motor; de vuelta, el nombre de A-CAD
  return ctx.names.get(name);
}
function numMj(v) {
  if (/e/i.test(v) || !v.includes('.')) return Number(v);
  const [a, b] = v.split('.'); // decimal exacto: 0.25 -> 1/4 (el motor trabaja con fracciones exactas)
  if (b.length > 9) return Number(v);
  return ['Rational', Number(a + b), 10 ** b.length];
}
function toMj(ctx, n) {
  switch (n.k) {
    case 'num': return numMj(n.v);
    case 'name': if (ctx.vars?.[n.v]?.formula) return toMj({ ...ctx, depth: (ctx.depth || 0) + 1 }, formulaAst(n.v, ctx.vars, ctx.depth)); return sym(ctx, n.v);
    case 'unit': { if (!ctx.units.has(n.v)) ctx.units.set(n.v, 'u' + ctx.units.size); return ctx.units.get(n.v); }
    case 'neg': return ['Negate', toMj(ctx, n.a)];
    case 'eq': return ['Equal', toMj(ctx, n.a), toMj(ctx, n.b)];
    case 'bin': return [{ '+': 'Add', '-': 'Subtract', '*': 'Multiply', '/': 'Divide', '^': 'Power' }[n.op], toMj(ctx, n.a), toMj(ctx, n.b)];
    case 'call': return callMj(ctx, n);
    case 'logic': case 'not': throw err('and, or, not y xor solo van en la condición de if o while');
    case 'asg': case 'range': case 'cmp': throw err(n.k === 'asg' ? '«nombre:valor» solo va dentro de un programa (seq, for, while)' : n.k === 'range' ? 'Un rango «a..b» solo va en for' : 'Una comparación solo va en la condición de if o while');
    case 'mat': throw err('Aquí no puede ir una matriz: la matriz va sola, o con deriv, integral, expand, factor, + - y *');
  }
  throw err('Expresión que no entiendo');
}
// «f::expr»: f es esa formula (sin parametros); donde aparezca, se cambia por ella
function formulaAst(name, vars, depth = 0) {
  if (depth > 12) throw err(`«${name}» se usa a sí misma demasiadas veces`);
  return toAst(vars[name].fn.body);
}
function varArg(n, what) { if (n?.k !== 'name') throw err(`${what}: el segundo valor es el nombre de la variable, p. ej. x`); return n.v; }
function callMj(ctx, n) {
  const f = n.f, A = n.args, arg = (i) => toMj(ctx, A[i]);
  const one = (name) => { if (A.length !== 1) throw err(`«${name}» recibe un solo valor`); };
  if (TRIG[f]) { one(f); return [TRIG[f], ctx.deg ? ['Multiply', DG, arg(0)] : arg(0)]; }
  if (ATRIG[f]) { one(f); return ctx.deg ? ['Divide', [ATRIG[f], arg(0)], DG] : [ATRIG[f], arg(0)]; }
  if (PLAIN[f]) { one(f); return [PLAIN[f], arg(0)]; }
  if (f === 'log' || f === 'log10') { one(f); return ['Log', arg(0)]; } // en A-CAD log es en base 10
  if (f === 'nthroot') { if (A.length !== 2) throw err('nthroot(x; n) recibe 2 valores'); return ['Root', arg(0), arg(1)]; }
  if (f === 'deriv') {
    if (A.length < 2 || A.length > 3) throw err(`deriv(expresión${argText()} x) o deriv(expresión${argText()} x${argText()} n)`);
    const x = sym(ctx, varArg(A[1], 'deriv')), k = A.length === 3 ? A[2] : { k: 'num', v: '1' };
    if (k.k !== 'num' || !/^[1-9]$/.test(k.v)) throw err('deriv: el orden es un entero de 1 a 9');
    return ['D', arg(0), ...Array(Number(k.v)).fill(x)];
  }
  if (f === 'integral') {
    if (A.length === 2) { ctx.indef = (ctx.indef || 0) + 1; return ['Integrate', arg(0), sym(ctx, varArg(A[1], 'integral'))]; }
    if (A.length === 4) return ['Integrate', arg(0), ['Limits', sym(ctx, varArg(A[1], 'integral')), arg(2), arg(3)]];
    throw err(`integral(expresión${argText()} x) o integral(expresión${argText()} x${argText()} a${argText()} b)`);
  }
  if (f === 'simplify') { one(f); return arg(0); } // «==» ya simplifica
  if (f === 'expand') { one(f); return ['Expand', arg(0)]; }
  if (f === 'factor') { one(f); return ['Factor', arg(0)]; }
  // una funcion del documento: su formula con los parametros cambiados por lo que recibe
  const fn = ctx.vars?.[f]?.fn;
  if (fn) {
    if (fn.params.length !== A.length) throw err(`«${f}» recibe ${fn.params.length} valor${fn.params.length === 1 ? '' : 'es'}`);
    if ((ctx.depth || 0) > 12) throw err(`«${f}» se llama a sí misma demasiadas veces`);
    const body = toAst(fn.body);
    const sub = Object.fromEntries(fn.params.map((q, i) => [String(q).trim(), A[i]]));
    return toMj({ ...ctx, depth: (ctx.depth || 0) + 1 }, substAst(body, sub));
  }
  if (f === 'solve') throw err('solve(…)== va solo en su línea');
  throw err(`«${f}» no se puede usar en cálculo simbólico`);
}
function substAst(n, sub) {
  switch (n.k) {
    case 'name': return Object.prototype.hasOwnProperty.call(sub, n.v) ? sub[n.v] : n;
    case 'neg': return { ...n, a: substAst(n.a, sub) };
    case 'bin': case 'eq': return { ...n, a: substAst(n.a, sub), b: substAst(n.b, sub) };
    case 'call': return { ...n, args: n.args.map((x) => substAst(x, sub)) };
    case 'mat': return { ...n, rows: n.rows.map((r) => r.map((x) => substAst(x, sub))) };
    case 'idx': return { ...n, a: substAst(n.a, sub) };
    case 'asg': return { ...n, v: substAst(n.v, sub) };
    case 'cmp': case 'logic': return { ...n, a: substAst(n.a, sub), b: substAst(n.b, sub) };
    case 'not': return { ...n, a: substAst(n.a, sub) };
    case 'range': return { ...n, a: substAst(n.a, sub), b: substAst(n.b, sub), ...(n.step ? { step: substAst(n.step, sub) } : {}) };
    default: return n;
  }
}

// ---- programas: seq, for, while e if se ejecutan aqui mismo con formulas como valores (no numeros). Las variables locales guardan
// arboles: un contador de for es un numero; «m_(j;k):deriv(f; x_k)» guarda en la celda (j, k) de m la derivada como formula, con x_k
// cambiado por x_1, x_2… segun k. Lo que decide el camino (los limites de for, la condicion de if o while, los subindices) se calcula con
// numeros: si depende de un simbolo sin valor, el motivo. Una funcion del documento cuyo cuerpo es un programa («%Hesse(f): …») recibe sus
// valores como formulas: Hesse(f(x)) deriva la formula de f(x), no un numero. El resultado se comprueba como cualquier otro, con la
// expresion ya desenrollada (lo que se comprueba es el calculo del motor, no la ejecucion del programa).
const PROG = new Set(['seq', 'for', 'while', 'if']);
const PROG_RE = /(^|[^A-Za-z0-9_])(seq|for|while|if)\s*\(/;
const MAX_STEPS = 100000;
// ¿la funcion «name» del documento es (o llama a) un programa?
function progFn(name, vars, seen = new Set()) {
  const fn = vars?.[name]?.fn;
  if (!fn || seen.has(name)) return false;
  seen.add(name);
  const body = String(fn.body);
  if (PROG_RE.test(body)) return true;
  return (body.match(/[A-Za-zα-ωΑ-Ωϑϕϖɛ_][A-Za-z0-9α-ωΑ-Ωϑϕϖɛ_]*(?=\s*\()/g) || []).some((m) => progFn(m, vars, seen));
}
// recorre una expresion y ejecuta los programas que haya (llamadas a seq/for/while/if o a funciones que son programas)
function runProgs(n, vars, depth = 0) {
  const R = (x) => runProgs(x, vars, depth);
  switch (n.k) {
    case 'call': {
      if (PROG.has(n.f)) return execProg(n, new Map(), vars, depth, { c: 0 });
      const args = n.args.map(R), fn = vars?.[n.f]?.fn;
      if (fn && progFn(n.f, vars)) {
        if (fn.params.length !== args.length) throw err(`«${n.f}» recibe ${fn.params.length} valor${fn.params.length === 1 ? '' : 'es'}`);
        if (depth > 12) throw err(`«${n.f}» se llama a sí misma demasiadas veces`);
        const env = new Map(fn.params.map((q, i) => [normName(String(q).trim()), args[i]]));
        return execProg(toAst(fn.body), env, vars, depth + 1, { c: 0 });
      }
      return { ...n, args };
    }
    case 'name': { // «m::seq(for(…); m)»: una formula que es un programa se ejecuta donde se usa
      const fo = vars?.[n.v];
      if (!fo?.formula || !PROG_RE.test(String(fo.fn.body))) return n;
      if (depth > 12) throw err(`«${n.v}» se usa a sí misma demasiadas veces`);
      return runProgs(formulaAst(n.v, vars, depth), vars, depth + 1);
    }
    case 'neg': return { ...n, a: R(n.a) };
    case 'bin': case 'eq': return { ...n, a: R(n.a), b: R(n.b) };
    case 'mat': return { ...n, rows: n.rows.map((r) => r.map(R)) };
    case 'idx': return { ...n, a: R(n.a) };
    default: return n;
  }
}
// el valor numerico de una expresion del programa (limites, condiciones, subindices)
function progNum(a, vars, what) {
  try { return evalExpr(srcOf(a), { vars, allowMat: true }); } catch (e) { throw err(`${what} se calcula con números y aquí no se puede: ${e.message}`); }
}
function progInt(a, vars, what) {
  const r = progNum(a, vars, what);
  if (r.mat || !Number.isInteger(Math.round(r.value * 1e9) / 1e9)) throw err(`${what} debe ser un número entero`);
  return Math.round(r.value);
}
const NUM = (v) => (v < 0 ? { k: 'neg', a: { k: 'num', v: String(-v) } } : { k: 'num', v: String(v) });
const ZERO = { k: 'num', v: '0' };
// «x_k», «m_(j;k)»: la base y las posiciones (arboles); null si no es un nombre con subindice
function splitSub(name) {
  const m = /^(.+?)_(?:\((.+)\)|([A-Za-z0-9α-ωΑ-Ω]+))$/.exec(name);
  if (!m) return null;
  try { return { base: m[1], at: m[2] !== undefined ? splitArgs(m[2]).map(toAst) : [toAst(m[3])] }; } catch (e) { return null; }
}
function splitArgs(s) { // separa por «,» o «;» de primer nivel
  const out = []; let d = 0, cur = '';
  for (const c of s) { if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; if (!d && (c === ';' || (c === ',' && decimalMode() !== ','))) { out.push(cur); cur = ''; } else cur += c; }
  out.push(cur);
  return out;
}
const usesLocal = (a, env) => [...freeNames(a)].some((x) => env.has(x));
function execProg(n, env, vars, depth, steps) {
  const X = (x) => execProg(x, env, vars, depth, steps);
  if (++steps.c > MAX_STEPS) throw err('El programa da demasiadas vueltas (más de 100 000 pasos)');
  switch (n.k) {
    case 'asg': { const v = X(n.v); progAssign(n.t, v, env, vars, X); return v; }
    case 'name': {
      if (env.has(n.v)) return env.get(n.v);
      if (vars?.[n.v]?.formula) return X(formulaAst(n.v, vars)); // «f::expr»: su formula (con las variables locales de aqui)
      const sb = splitSub(n.v);
      if (sb && (env.has(sb.base) || sb.at.some((a) => usesLocal(a, env)))) {
        const pos = sb.at.map((a) => progInt(X(a), vars, 'Un subíndice'));
        const base = env.get(sb.base);
        if (base) { // un elemento de una matriz local
          if (base.k !== 'mat') throw err(`«${sb.base}» no es un vector ni una matriz: no lleva índice`);
          return lift({ k: 'idx', a: base, at: pos }, vars);
        }
        return { k: 'name', v: normName(sb.base + '_' + (pos.length === 1 ? pos[0] : '(' + pos.join(argText()) + ')')) }; // x_k con k = 2: el simbolo x_2
      }
      return n;
    }
    case 'neg': return { ...n, a: X(n.a) };
    case 'bin': case 'eq': case 'cmp': case 'logic': return { ...n, a: X(n.a), b: X(n.b) };
    case 'not': return { ...n, a: X(n.a) };
    case 'mat': return { ...n, rows: n.rows.map((r) => r.map(X)) };
    case 'idx': return lift({ ...n, a: X(n.a) }, vars);
    case 'range': throw err('Un rango «a..b» solo va en for');
    case 'call': {
      const A = n.args;
      if (n.f === 'seq') { if (!A.length) throw err('seq(…) está vacío'); let last; for (const s of A) last = X(s); return last; }
      if (n.f === 'for') {
        if (A.length < 3 || A[0].k !== 'name') throw err(`for(i${argText()} a..b${argText()} …)`);
        const it = A[0].v, list = progList(A[1], vars, X);
        let last = ZERO;
        for (const v of list) { env.set(it, NUM(v)); for (const s of A.slice(2)) last = X(s); }
        return last;
      }
      if (n.f === 'while') {
        if (A.length < 2) throw err(`while(condición${argText()} …)`);
        let last = ZERO, k = 0;
        while (progTrue(X(A[0]), vars)) { if (++k > 10000) throw err('while da más de 10 000 vueltas'); for (const s of A.slice(1)) last = X(s); }
        return last;
      }
      if (n.f === 'if') {
        if (A.length < 2 || A.length > 3) throw err(`if(condición${argText()} si_verdadero${argText()} si_falso)`);
        if (progTrue(X(A[0]), vars)) return X(A[1]);
        if (A.length === 3) return X(A[2]);
        throw err('if sin «si_falso» y la condición no se cumple: no hay valor');
      }
      return runProgs({ ...n, args: A.map(X) }, vars, depth); // una llamada: sus valores ya con las variables locales; si es un programa, se ejecuta
    }
    default: return n;
  }
}
function progTrue(c, vars) {
  const r = progNum(c, vars, 'La condición');
  if (r.mat) throw err('La condición da un vector: debe ser un solo valor');
  return r.value !== 0;
}
function progList(r, vars, X) {
  if (r.k === 'range') {
    const a = progNum(X(r.a), vars, 'El inicio del rango').value, b = progNum(X(r.b), vars, 'El final del rango').value;
    const st = r.step ? progNum(X(r.step), vars, 'El paso del rango').value : 1;
    if (!st || !Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(st)) throw err('Rango sin fin: revisa sus límites y el paso');
    const out = [];
    for (let v = a; st > 0 ? v <= b + 1e-9 : v >= b - 1e-9; v += st) { out.push(Math.round(v * 1e12) / 1e12); if (out.length > 10000) throw err('El rango tiene más de 10 000 valores'); }
    return out;
  }
  const v = progNum(X(r), vars, 'Los valores de for');
  return v.mat ? v.mat.flat() : [v.value];
}
// «a:valor», «m_(j;k):valor» (la matriz crece con ceros, como en el evaluador numerico)
function progAssign(t, v, env, vars, X) {
  const sb = splitSub(t);
  if (!sb || !(env.has(sb.base) || sb.at.some((a) => usesLocal(a, env)) || sb.at.every((a) => a.k === 'num'))) { env.set(t, v); return; }
  if (isMat(v)) throw err(`«${t}»: una celda recibe un solo valor, no una matriz`);
  const pos = sb.at.map((a) => progInt(X(a), vars, 'Un subíndice'));
  if (pos.length > 2 || pos.some((q) => q < 1)) throw err(`«${t}»: un elemento lleva una o dos posiciones, desde 1`);
  const old = env.get(sb.base);
  if (old && old.k !== 'mat') throw err(`«${sb.base}» no es un vector ni una matriz: no lleva índice`);
  const rows = old ? old.rows.map((r) => r.slice()) : [[]];
  const [i, j] = pos.length === 2 ? pos : rows.length === 1 ? [1, pos[0]] : [pos[0], 1];
  const C = Math.max(rows[0].length, j);
  while (rows.length < i) rows.push([]);
  for (const r of rows) while (r.length < C) r.push(ZERO);
  rows[i - 1][j - 1] = v;
  env.set(sb.base, { k: 'mat', rows });
}

// ---- vectores y matrices: se calculan elemento por elemento. lift lleva las matrices hacia arriba: deriv([a, b]; x) es
// [deriv(a; x), deriv(b; x)], k*[a, b] es [k*a, k*b], [..]+[..] suma elemento a elemento, [..]*[..] es el producto de matrices y una
// funcion del documento cuya formula es una matriz se expande. Devuelve una expresion sin matrices o { k:'mat', rows } con celdas sin
// matrices; lo que no tiene sentido elemento por elemento (sin([a, b]), [..]^2) da el motivo.
const isMat = (n) => n?.k === 'mat';
const mapMat = (m, f) => ({ k: 'mat', rows: m.rows.map((r) => r.map(f)) });
const sizeOf = (m) => `${m.rows.length}×${m.rows[0].length}`;
const ELEMWISE = new Set(['deriv', 'integral', 'simplify', 'expand', 'factor']);
function lift(n, vars, depth = 0) {
  const L = (x) => lift(x, vars, depth);
  switch (n.k) {
    case 'mat': {
      const rows = n.rows.map((r) => r.map(L));
      if (rows.some((r) => r.some(isMat))) throw err('Una matriz dentro de otra (por bloques) todavía no se calcula de forma simbólica');
      return { k: 'mat', rows };
    }
    case 'name': {
      if (vars?.[n.v]?.formula) { // «f::…»: su formula (si es un programa, ejecutado)
        if (depth > 12) throw err(`«${n.v}» se usa a sí misma demasiadas veces`);
        const body = formulaAst(n.v, vars, depth);
        return lift(PROG_RE.test(String(vars[n.v].fn.body)) ? runProgs(body, vars, depth + 1) : body, vars, depth + 1);
      }
      const sb = splitSub(n.v); // «m_(1,2)» con m una formula que da una matriz: su elemento
      if (sb && vars?.[sb.base]?.formula && sb.at.every((a) => a.k === 'num' && /^[1-9]\d*$/.test(a.v))) return lift({ k: 'idx', a: { k: 'name', v: sb.base }, at: sb.at.map((a) => Number(a.v)) }, vars, depth);
      return n;
    }
    case 'idx': { // un elemento: con una posicion, de un vector; con dos, fila y columna
      const a = L(n.a);
      if (!isMat(a)) throw err('Solo se puede pedir un elemento de un vector o una matriz');
      const R = a.rows.length, C = a.rows[0].length;
      let i, q;
      if (n.at.length === 1) { if (R > 1 && C > 1) throw err(`Un elemento de una matriz lleva fila y columna: M_(i${argText()} j)`); [i, q] = R === 1 ? [1, n.at[0]] : [n.at[0], 1]; }
      else [i, q] = n.at;
      if (i > R || q > C) throw err(`No existe ese elemento: la matriz es de ${sizeOf(a)}`);
      return a.rows[i - 1][q - 1];
    }
    case 'neg': { const a = L(n.a); return isMat(a) ? mapMat(a, (c) => ({ k: 'neg', a: c })) : { ...n, a }; }
    case 'eq': { const a = L(n.a), b = L(n.b); if (isMat(a) || isMat(b)) throw err('Una ecuación con matrices no se puede calcular de forma simbólica'); return { ...n, a, b }; }
    case 'bin': {
      const a = L(n.a), b = L(n.b);
      if (!isMat(a) && !isMat(b)) return { ...n, a, b };
      if (n.op === '+' || n.op === '-') {
        if (!isMat(a) || !isMat(b)) throw err('Un número y una matriz no se suman ni se restan: multiplica el número por una matriz de unos');
        if (sizeOf(a) !== sizeOf(b)) throw err(`Para sumar o restar, las matrices deben ser del mismo tamaño (hay ${sizeOf(a)} y ${sizeOf(b)})`);
        return { k: 'mat', rows: a.rows.map((r, i) => r.map((c, q) => ({ k: 'bin', op: n.op, a: c, b: b.rows[i][q] }))) };
      }
      if (n.op === '*' && isMat(a) && isMat(b)) { // producto de matrices
        if (a.rows[0].length !== b.rows.length) throw err(`Para multiplicar matrices, las columnas de la primera deben ser las filas de la segunda (hay ${sizeOf(a)} y ${sizeOf(b)})`);
        return { k: 'mat', rows: a.rows.map((r) => b.rows[0].map((_, q) => r.map((c, k) => ({ k: 'bin', op: '*', a: c, b: b.rows[k][q] })).reduce((s, t) => ({ k: 'bin', op: '+', a: s, b: t })))) };
      }
      if (n.op === '*') return isMat(a) ? mapMat(a, (c) => ({ k: 'bin', op: '*', a: c, b })) : mapMat(b, (c) => ({ k: 'bin', op: '*', a, b: c }));
      if (n.op === '/' && isMat(a) && !isMat(b)) return mapMat(a, (c) => ({ k: 'bin', op: '/', a: c, b }));
      throw err(n.op === '^' ? 'La potencia de una matriz no se calcula de forma simbólica: multiplícala por sí misma' : 'No se puede dividir entre una matriz');
    }
    case 'call': {
      const fn = vars?.[n.f]?.fn;
      if (fn && /\[/.test(String(fn.body))) { // una funcion del documento cuya formula tiene matrices: se expande
        if (fn.params.length !== n.args.length) throw err(`«${n.f}» recibe ${fn.params.length} valor${fn.params.length === 1 ? '' : 'es'}`);
        if (depth > 12) throw err(`«${n.f}» se llama a sí misma demasiadas veces`);
        const sub = Object.fromEntries(fn.params.map((q, i) => [String(q).trim(), n.args[i]]));
        const body = lift(substAst(toAst(fn.body), sub), vars, depth + 1);
        if (isMat(body)) return body;
      }
      const args = n.args.map(L);
      if (ELEMWISE.has(n.f) && isMat(args[0])) {
        if (args.slice(1).some(isMat)) throw err(`${n.f}: solo el primer valor puede ser una matriz`);
        return mapMat(args[0], (c) => ({ ...n, args: [c, ...args.slice(1)] }));
      }
      if (args.some(isMat)) throw err(`«${n.f}» no se calcula de forma simbólica sobre una matriz`);
      return { ...n, args };
    }
    default: return n;
  }
}

// ---- MathJSON -> texto de A-CAD (con los parentesis justos)
const BACK = { Sinh: 'sinh', Cosh: 'cosh', Tanh: 'tanh', Arsinh: 'asinh', Arcosh: 'acosh', Artanh: 'atanh', Ln: 'ln', Sqrt: 'sqrt', Abs: 'abs', Sec: 'sec', Csc: 'csc', Cot: 'cot', Sin: 'sin', Cos: 'cos', Tan: 'tan', Arcsin: 'asin', Arccos: 'acos', Arctan: 'atan', Factorial: 'factorial' };
const PREC = { eq: 0, add: 1, mul: 2, neg: 2, div: 2, pow: 4, atom: 9 };
const num = (x) => { const s = Number.isInteger(x) ? String(x) : String(Number(x.toPrecision(15))); return localNum(s); };
function fromMj(ctx, j) {
  const back = ctx.back || (ctx.back = new Map([...[...ctx.names].map(([a, b]) => [b, a]), ...[...ctx.units].map(([a, b]) => [b, "'" + a])]));
  const w = (s, p, min) => (p < min ? '(' + s + ')' : s);
  const go = (j) => { // -> [texto, precedencia]
    if (typeof j === 'number') return j < 0 ? [num(j), PREC.neg] : [num(j), PREC.atom];
    if (typeof j === 'string') {
      if (j === 'Pi') return ['pi', PREC.atom];
      if (j === 'ExponentialE') return ['e', PREC.atom];
      if (j === DG) return ['(pi/180)', PREC.atom];
      if (back.has(j)) return [back.get(j), PREC.atom];
      throw err(`el resultado trae «${j}», que A-CAD no conoce`);
    }
    if (j && typeof j === 'object' && !Array.isArray(j)) { if (j.num !== undefined) return [localNum(String(j.num)), PREC.atom]; throw err('resultado que no entiendo'); }
    const [h, ...a] = j;
    switch (h) {
      case 'Rational': return [num(a[0]) + '/' + num(a[1]), PREC.div];
      case 'Half': return [w(go(a[0])[0], go(a[0])[1], PREC.mul + 1) + '/2', PREC.div];
      case 'Add': {
        let s = '';
        a.forEach((x, i) => {
          const neg = Array.isArray(x) && x[0] === 'Negate', [t, p] = go(neg ? x[1] : x);
          const isNeg = !neg && /^-/.test(t) && p >= PREC.mul;
          if (i === 0) s = neg ? '-' + w(t, p, PREC.mul + 1) : t;
          else if (neg) s += '-' + w(t, p, PREC.mul + 1);
          else if (isNeg) s += '-' + t.slice(1);
          else s += '+' + t;
        });
        return [s, PREC.add];
      }
      case 'Subtract': { const [t1, p1] = go(a[0]), [t2, p2] = go(a[1]); return [t1 + '-' + w(t2, p2, PREC.mul), PREC.add]; }
      case 'Negate': { const [t, p] = go(a[0]); return ['-' + w(t, p, PREC.mul), PREC.neg]; }
      case 'Multiply': {
        let f = a;
        // con grados: Arcsin(u)/dg -> asin(u) (lo que A-CAD da en grados)
        if (ctx.deg) { const iInv = f.findIndex((x) => Array.isArray(x) && x[0] === 'Power' && x[1] === DG && x[2] === -1), iA = f.findIndex((x) => Array.isArray(x) && /^Arc(sin|cos|tan)$/.test(x[0])); if (iInv >= 0 && iA >= 0) { const arc = f[iA]; f = f.filter((_, i) => i !== iInv && i !== iA); f.push(['$deg', arc]); } }
        let sign = '';
        if (f[0] === -1) { sign = '-'; f = f.slice(1); }
        const parts = f.map((x) => { const [t, p] = go(x); return w(t, p, PREC.mul); });
        return [sign + parts.join('*'), sign ? PREC.neg : PREC.mul];
      }
      case '$deg': { const fn = BACK[a[0][0]]; return [fn + '(' + go(a[0][1])[0] + ')', PREC.atom]; }
      case 'Divide': {
        // con grados: x/(dg·y) -> 180·x/(pi·y)
        if (ctx.deg && (a[1] === DG || (Array.isArray(a[1]) && a[1][0] === 'Multiply' && a[1].includes(DG)))) {
          const rest = a[1] === DG ? [] : a[1].slice(1).filter((x) => x !== DG);
          return go(['Divide', a[0] === 1 ? 180 : ['Multiply', 180, a[0]], rest.length ? ['Multiply', 'Pi', ...rest] : 'Pi']);
        }
        const [t1, p1] = go(a[0]), [t2, p2] = go(a[1]);
        return [w(t1, p1, PREC.mul) + '/' + w(t2, p2, PREC.pow), PREC.div];
      }
      case 'Power': {
        if (a[0] === 'ExponentialE') return ['e^' + w(go(a[1])[0], go(a[1])[1], PREC.atom), PREC.pow];
        const [t1, p1] = go(a[0]), [t2, p2] = go(a[1]);
        return [w(t1, p1, PREC.atom) + '^' + w(t2, p2, PREC.atom), PREC.pow];
      }
      case 'Exp': return ['e^' + w(go(a[0])[0], go(a[0])[1], PREC.atom), PREC.pow];
      case 'Sqrt': return ['sqrt(' + go(a[0])[0] + ')', PREC.atom];
      case 'Root': return ['nthroot(' + go(a[0])[0] + argText() + ' ' + go(a[1])[0] + ')', PREC.atom];
      case 'Log': return a.length === 1 || a[1] === 10 ? ['log(' + go(a[0])[0] + ')', PREC.atom] : ['ln(' + go(a[0])[0] + ')/ln(' + go(a[1])[0] + ')', PREC.div];
      case 'Equal': return [go(a[0])[0] + '==' + go(a[1])[0], PREC.eq];
      case 'Sin': case 'Cos': case 'Tan': case 'Sec': case 'Csc': case 'Cot': {
        const fn = BACK[h];
        if (!ctx.deg) return [fn + '(' + go(a[0])[0] + ')', PREC.atom];
        const inner = stripDg(a[0]);
        return inner ? [fn + '(' + go(inner)[0] + ')', PREC.atom] : [fn + '((' + go(a[0])[0] + ")'rad)", PREC.atom];
      }
      case 'Arcsin': case 'Arccos': case 'Arctan':
        return ctx.deg ? [BACK[h] + '(' + go(a[0])[0] + ')*pi/180', PREC.mul] : [BACK[h] + '(' + go(a[0])[0] + ')', PREC.atom];
      default:
        if (BACK[h]) return [BACK[h] + '(' + a.map((x) => go(x)[0]).join(argText() + ' ') + ')', PREC.atom];
        throw err(`El resultado necesita la función especial «${h}», que A-CAD no tiene`);
    }
  };
  return go(j)[0];
}
// dg·u -> u (el argumento de una funcion trigonometrica con angulos en grados); null si no tiene esa forma
function stripDg(j) {
  if (j === DG) return 1;
  if (!Array.isArray(j)) return null;
  if (j[0] === 'Multiply') { const i = j.indexOf(DG); if (i < 1) return null; const rest = j.filter((_, k) => k !== i).slice(1); return rest.length === 1 ? rest[0] : ['Multiply', ...rest]; }
  if (j[0] === 'Add') { const parts = j.slice(1).map(stripDg); return parts.every((x) => x !== null) ? ['Add', ...parts] : null; }
  if (j[0] === 'Negate') { const x = stripDg(j[1]); return x === null ? null : ['Negate', x]; }
  return null;
}
const hasHead = (j, hs) => Array.isArray(j) && (hs.includes(j[0]) || j.some((x) => hasHead(x, hs)));

// ---- comprobacion numerica: el resultado debe valer lo mismo que la expresion en varios puntos
// a, b: textos de A-CAD que deben valer lo mismo; free: los nombres sueltos. Sus valores: los del dibujo (con sus unidades) multiplicados
// por 1, 0.83 y 1.21; los que no tienen valor, 0.37, 0.61 y 0.89. Hace falta que al menos 2 puntos se puedan calcular.
// Primero con los valores del dibujo; si ahi la expresion no se puede calcular (fuera de su dominio: asin(1.5)), con valores pequenos.
const FACT = [1, 0.83, 1.21], PLAINV = [0.37, 0.61, 0.89];
function scalarOf(v) { return v && !v.fn && !v.vec && !v.mat && !v.unk && Number.isFinite(v.v) && !v.im ? v : null; }
function testEnv(free, vars, k) {
  const env = { ...(vars || {}) }, own = k < 3, i = k % 3;
  for (const n of free) {
    const s = scalarOf(vars?.[n]);
    env[n] = own && s && s.v !== 0 ? { ...s, v: s.v * FACT[i] } : { v: PLAINV[i] * (1 + 0.13 * ([...n].length % 4)), r: false, ...(s?.d ? { d: s.d } : {}) };
  }
  return env;
}
function verify(a, b, free, vars, { tol = 2e-5 } = {}) {
  let ok = 0;
  for (let k = 0; k < 6 && ok < 3; k++) {
    const env = testEnv(free, vars, k);
    let ra, rb;
    try { ra = evalExpr(a, { vars: env }); } catch (e) { continue; }
    if (!Number.isFinite(ra.value)) continue;
    try { rb = evalExpr(b, { vars: env }); } catch (e) { return false; } // la expresion se calcula ahi y el resultado no: no es lo mismo
    if (!Number.isFinite(rb.value) || ra.im || rb.im) return false;
    if (!sameDim(ra.dim, rb.dim) && Math.abs(ra.value) > 1e-12) return false;
    if (Math.abs(ra.value - rb.value) > tol * Math.max(1, Math.abs(ra.value), Math.abs(rb.value))) return false;
    ok++;
  }
  return ok >= 2;
}
// los nombres sueltos de un texto de A-CAD (variables y parametros; no funciones, constantes ni unidades)
function freeNames(ast, out = new Set()) {
  if (!ast) return out;
  if (ast.k === 'name' && ast.v !== 'e' && ast.v !== 'pi' && ast.v !== 'π') out.add(ast.v);
  for (const x of [ast.a, ast.b, ...(ast.args || [])]) freeNames(x, out);
  return out;
}

// ---- lo que se muestra: «expr==» -> { text } (el resultado en sintaxis de A-CAD) o un Error con el motivo; SymPending si el motor todavia no esta
const CACHE = new Map();
export function symEval(src, { vars = null } = {}) {
  const deg = !angleRad();
  const key = src + '\u0001' + deg + '\u0001' + decimalMode() + '\u0001' + varsKey(vars, src);
  if (CACHE.has(key)) { const c = CACHE.get(key); if (c.err) throw err(c.err); return c; }
  if (!ce) { loadSym(); if (LOAD_ERR) throw err(LOAD_ERR); throw new SymPending(); } // sin conexion o sin cargador: el motivo; si no, «…» hasta que llegue
  let res;
  try { res = symEval1d(src, vars, deg); } catch (e) { if (e.pending) throw e; CACHE.set(key, { err: e.message }); if (CACHE.size > 400) CACHE.clear(); throw e; }
  CACHE.set(key, res); if (CACHE.size > 400) CACHE.clear();
  return res;
}
// Sin indicador decimal, «1,3» se lee como un decimal (como en el evaluador): si falla y hay comas, se reintenta con punto decimal. Si las
// dos lecturas fallan vale el motivo de la primera, salvo que sea de posiciones o de numero de valores (lo que da leer 1,3 como 1.3)
function symEval1d(src, vars, deg) {
  try { return symEval1(src, vars, deg); } catch (e) {
    if (e.pending || decimalMode() !== null || !String(src).includes(',')) throw e;
    setDecimal('.');
    try { return symEval1(src, vars, deg); } catch (e2) { if (e2.pending) throw e2; throw /números enteros|recibe|posiciones/.test(e.message) ? e2 : e; } finally { setDecimal(null); }
  }
}
setSymCall((src, vars) => symEval(src, { vars }).text); // «Hesse(f)=» con f una formula: ver expr.js
// la cache depende de las funciones del documento que usa la expresion (su formula), no de los valores: los valores no cambian el resultado
function varsKey(vars, src) {
  if (!vars) return '';
  const used = new Set((String(src).match(/[A-Za-zα-ωΑ-Ωϑϕϖɛ_][A-Za-z0-9α-ωΑ-Ωϑϕϖɛ_]*/g) || []));
  let k = '';
  const seen = new Set(), visit = (n) => { if (seen.has(n)) return; seen.add(n); const f = vars[n]?.fn; if (f) { k += n + '(' + f.params.join(';') + ')' + f.body + '|'; for (const m of String(f.body).match(/[A-Za-zα-ωΑ-Ωϑϕϖɛ_][A-Za-z0-9α-ωΑ-Ωϑϕϖɛ_]*/g) || []) visit(m); } };
  for (const n of used) visit(n);
  // el valor de una variable no cambia el resultado, pero si si es un numero o una funcion (o si tiene unidades): que entre en la clave
  for (const n of used) { const v = vars[n]; if (v && !v.fn) k += n + ':' + (v.d ? JSON.stringify(v.d) : '') + (v.r ? 'r' : '') + '|'; }
  return k;
}
// lo que el evaluador numerico de A-CAD sabe calcular de una expresion simbolica: expand(e), factor(e) y simplify(e) valen lo mismo que e
function numericAst(n) {
  if (!n || typeof n !== 'object') return n;
  if (n.k === 'call' && (n.f === 'expand' || n.f === 'factor' || n.f === 'simplify') && n.args.length === 1) return numericAst(n.args[0]);
  if (n.k === 'call') return { ...n, args: n.args.map(numericAst) };
  if (n.k === 'neg') return { ...n, a: numericAst(n.a) };
  if (n.k === 'bin' || n.k === 'eq') return { ...n, a: numericAst(n.a), b: numericAst(n.b) };
  return n;
}
function symEval1(src0, vars, deg) {
  const src = rewriteSeries(String(src0)); // «int(x^2)dx» e «int_0^1(x^2)dx» como integral(...)
  const ast0 = toAst(src);
  // solve(ec1; ...; x; y)==: despeje simbolico
  if (ast0.k === 'call' && ast0.f === 'solve') return solveSym({ vars, names: new Map(), units: new Map(), deg }, ast0, vars);
  const L = lift(runProgs(ast0, vars), vars); // los programas se ejecutan primero (con formulas como valores)
  if (!isMat(L)) return { text: symScalar(L, vars, deg) }; // L: con los elementos de matriz ya resueltos (H(x; y)_(1; 1))
  // una matriz: cada elemento por separado (cada uno con su comprobacion); el primero que falla dice donde
  const big = L.rows.length > 1 && L.rows[0].length > 1;
  const cells = L.rows.map((r, i) => r.map((c, q) => {
    try { return symScalar(c, vars, deg); } catch (e) { if (e.pending) throw e; throw err(`elemento ${big ? `(${i + 1}, ${q + 1})` : i + q + 1}: ${e.message}`); }
  }));
  return { text: '[' + cells.map((r) => r.join(elemChar() + ' ')).join(rowChar() === ';' ? '; ' : ' | ') + ']', mat: cells };
}
function symScalar(ast, vars, deg) {
  const ctx = { vars, names: new Map(), units: new Map(), deg };
  // una integral indefinida va sola (o como formula de una funcion): no tiene un valor que comprobar dentro de otra expresion
  const topInt = ast.k === 'call' && ast.f === 'integral' && ast.args.length === 2;
  let j = toMj(ctx, ast);
  if (ctx.indef && !topInt) throw err(`Una integral indefinida va sola: integral(expresión${argText()} x)==`);
  declare(ctx);
  let r = ce.box(j).evaluate();
  if (hasHead(r.json, ['Integrate'])) {
    if (!RULES) { loadRules(); throw new SymPending(); } // con las reglas de integracion quiza si
    throw err('No tiene forma simbólica (o no la encuentro): usa integral(…) con límites, que es numérica');
  }
  if (hasHead(r.json, ['D', 'Derivative', 'Apply'])) throw err('No sé derivar alguna de las funciones de la expresión');
  if (!(ast.k === 'call' && (ast.f === 'factor' || ast.f === 'expand'))) r = r.simplify(); // simplificar desharia lo factorizado o expandido
  const text = fromMj(ctx, r.json);
  // comprobacion
  const free = [...new Set([...freeNames(ast), ...ctx.names.keys()])].filter((n) => !vars?.[n]?.fn); // tambien los nombres que trae la formula de una funcion del documento (x_1, x_2 en f(x))
  let good;
  if (topInt) { const x = ast.args[1].v; good = verify(srcOf(inline(ast.args[0], vars)), `deriv(${text}${argText()} ${x})`, free, vars); }
  else good = verify(srcOf(numericAst(inline(ast, vars))), text, free, vars);
  if (!good) throw err('El resultado no coincide con la expresión al comprobarlo con números: no lo muestro');
  return text;
}
// Los simbolos NO se declaran (p. ej. como reales): con «x» e «y» reales, Compute Engine 0.207 no despeja x de x^2-y=0 (no sabe si
// y >= 0) y devuelve nada; y la declaracion queda en el motor para todos los calculos siguientes que usen ese simbolo. Sin declarar
// da ±sqrt(y), y la comprobacion con numeros descarta lo que no valga para los valores del dibujo.
function declare() {}
// La expresion con las funciones del documento cambiadas por su formula, para comprobarla con numeros: la derivada numerica cambia la
// variable en el punto, y una funcion no ve ese cambio si la variable no es su parametro (en f(x):x_1^2*x_2, deriv(f(x); x_1) daria 0)
function inline(n, vars, depth = 0) {
  if (!n || typeof n !== 'object') return n;
  const I = (x) => inline(x, vars, depth);
  switch (n.k) {
    case 'call': {
      const fn = vars?.[n.f]?.fn, args = n.args.map(I);
      if (!fn || fn.params.length !== args.length || depth > 12) return { ...n, args };
      let body; try { body = toAst(fn.body); } catch (e) { return { ...n, args }; }
      return inline(substAst(body, Object.fromEntries(fn.params.map((q, i) => [String(q).trim(), args[i]]))), vars, depth + 1);
    }
    case 'name': return vars?.[n.v]?.formula && depth <= 12 ? inline(formulaAst(n.v, vars, depth), vars, depth + 1) : n;
    case 'neg': return { ...n, a: I(n.a) };
    case 'bin': case 'eq': return { ...n, a: I(n.a), b: I(n.b) };
    default: return n;
  }
}
// el texto de A-CAD de un trozo del arbol (para comprobar una parte)
function srcOf(n) {
  switch (n.k) {
    case 'num': return localNum(n.v);
    case 'name': return n.v;
    case 'unit': return "'" + n.v;
    case 'neg': return '-(' + srcOf(n.a) + ')';
    case 'bin': return '(' + srcOf(n.a) + ')' + n.op + '(' + srcOf(n.b) + ')';
    case 'eq': return srcOf(n.a) + '==' + srcOf(n.b);
    case 'cmp': return '(' + srcOf(n.a) + ')' + n.op + '(' + srcOf(n.b) + ')';
    case 'logic': return '(' + srcOf(n.a) + ') ' + n.op + ' (' + srcOf(n.b) + ')';
    case 'not': return 'not (' + srcOf(n.a) + ')';
    case 'mat': return '[' + n.rows.map((r) => r.map(srcOf).join(elemChar() + ' ')).join(rowChar() === ';' ? '; ' : ' | ') + ']';
    case 'call': return n.f + '(' + n.args.map(srcOf).join(argText() + ' ') + ')';
  }
  return '';
}
function solveSym(ctx, ast, vars) {
  const eqs = ast.args.filter((x) => x.k === 'eq'), xs = ast.args.filter((x) => x.k !== 'eq');
  if (!eqs.length || !xs.length || xs.some((x) => x.k !== 'name') || ast.args.some((x, i) => x.k === 'eq' && i >= eqs.length)) throw err(`solve(ecuación${argText()} x)==: primero las ecuaciones (con ==), después las incógnitas`);
  const J = eqs.map((e) => toMj(ctx, e)), X = xs.map((x) => sym(ctx, x.v));
  declare(ctx);
  const box = ce.box(J.length === 1 ? J[0] : ['And', ...J]);
  let sol = box.solve(X);
  if (!sol || (Array.isArray(sol) && !sol.length)) throw err('No encuentro una solución simbólica: prueba solve(…)= numérico, con valores iniciales');
  const names = xs.map((x) => x.v);
  const rows = []; // [{nombre: texto}]
  // «If(condicion, valor)»: el motor dice cuando vale (|y| <= 1 para asin(y)); se muestra el valor y la comprobacion con numeros revisa
  // que se cumpla. Las soluciones complejas (raices cubicas de la unidad) no se muestran: A-CAD da las reales.
  const plain = (j) => (Array.isArray(j) && j[0] === 'If' && j.length === 3 ? plain(j[2]) : j);
  const complex = (j) => hasHead(j, ['Complex']) || JSON.stringify(j).includes('"ImaginaryUnit"');
  if (J.length === 1 && X.length === 1) { for (const s of (Array.isArray(sol) ? sol : [sol])) { const j = plain(s.json); if (!complex(j)) rows.push({ [names[0]]: fromMj(ctx, j) }); } }
  else for (const o of (Array.isArray(sol) ? sol : [sol])) {
    const js = X.map((x) => { const j = o[x]?.json; if (j === undefined) throw err('solución incompleta'); return plain(j); });
    if (!js.some(complex)) rows.push(Object.fromEntries(names.map((n, i) => [n, fromMj(ctx, js[i])])));
  }
  if (!rows.length) throw err('Solo hay soluciones complejas: A-CAD muestra las reales');
  // comprobacion: cada solucion cumple cada ecuacion (lado izquierdo menos derecho vale 0)
  const free = [...new Set([...freeNames(ast), ...ctx.names.keys()])].filter((n) => !names.includes(n) && !vars?.[n]?.fn);
  for (const row of rows) for (const e of eqs) {
    const sub = Object.fromEntries(Object.entries(row).map(([n, t]) => [n, toAst(t)]));
    const diff = '(' + srcOf(substAst(inline(e.a, vars), sub)) + ')-(' + srcOf(substAst(inline(e.b, vars), sub)) + ')';
    if (!verifyZero(diff, free, vars)) throw err('Una solución no cumple la ecuación al comprobarla con números: no la muestro');
  }
  const text = rows.map((r) => Object.entries(r).map(([n, t]) => n + '==' + t).join(argText() + ' ')).join(argText() + ' ');
  return { text, solve: rows };
}
function verifyZero(diff, free, vars) {
  let ok = 0;
  for (let k = 0; k < 6 && ok < 3; k++) {
    const env = testEnv(free, vars, k);
    let r;
    try { r = evalExpr(diff, { vars: env }); } catch (e) { continue; }
    if (!Number.isFinite(r.value) || r.im) continue;
    if (Math.abs(r.value) > 1e-6 * Math.max(1, ...Object.values(env).map((v) => Math.abs(v?.v || 0)).filter(Number.isFinite))) return false;
    ok++;
  }
  return ok >= 2;
}
// Para dibujar «expr==»: ¿es una salida simbolica?
export const SYM_OPS = OPS;
