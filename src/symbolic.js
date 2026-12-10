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
import { evalExpr, angleRad, normName, rewriteSeries, setSymCall, DERIV_MAX } from './expr.js';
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
const NAME = /^[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*/;
const LOGIC_W = new Set(['and', 'or', 'not', 'xor']);
const err = (m) => new Error(m);
// Una cadena («"1"», «"x"») es un simbolo opaco: no es el numero que parece (a*"1" no se simplifica a a). Dentro del calculo viaja como un
// nombre interno (zzstr0, zzstr1…), con el que el motor opera y la comprobacion con numeros le da un valor de prueba, como a una letra;
// al mostrar el resultado vuelve a escribirse entre comillas (strBack).
const STR_LIST = [], STR_IDX = new Map();
const strAtom = (t) => { if (!STR_IDX.has(t)) { STR_IDX.set(t, STR_LIST.length); STR_LIST.push(t); } return 'zzstr' + STR_IDX.get(t); };
const strBack = (s) => String(s).replace(/zzstr(\d+)/g, (_, n) => '"' + STR_LIST[Number(n)] + '"');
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
    if (c === '_' && prev?.t === 'op' && (prev.v === ')' || prev.v === ']') && (m = /^_(\d+)(?![\w.])/.exec(s.slice(i)))) { out.push({ t: 'op', v: '_' }, { t: 'op', v: '(' }, { t: 'num', v: m[1] }, { t: 'op', v: ')' }); i += m[0].length; continue; } // «(A/2)_1» es «(A/2)_(1)» (antes, un nombre «_1» que multiplicaba)
    if (c === '\\' && /^\\det(?![A-Za-z])/.test(s.slice(i))) { i++; continue; } // «\det(A)» es det(A) (solo se dibuja distinto: |A|)
    if (c === '\\' && (m = /^\\(and|or|not|xor|wedge|vee|neg|land|lor|lnot|oplus)(?![A-Za-z])/.exec(s.slice(i)))) { // «\and», «\lor»…: como en el evaluador numerico (LOGIC_BS)
      out.push({ t: 'name', v: { wedge: 'and', land: 'and', vee: 'or', lor: 'or', neg: 'not', lnot: 'not', oplus: 'xor' }[m[1]] || m[1] }); i += m[0].length; continue;
    }
    if (c === '"' || c === '“') { // una cadena: un simbolo opaco (ver strAtom); con comillas rectas o tipograficas (las del teclado del iPad)
      const j = s.slice(i + 1).search(c === '"' ? /"/ : /[”"]/);
      if (j < 0) throw err('Una cadena sin cerrar: van entre comillas, "texto"');
      out.push({ t: 'name', v: strAtom(s.slice(i + 1, i + 1 + j)) }); i += j + 2; continue;
    }
    if ((m = NAME.exec(s.slice(i)))) {
      let name = m[0], j = i + name.length;
      if (name.endsWith('_') && (s[j] === '(' || s[j] === '{')) { name = name.slice(0, -1); j--; } // «C_(surf)», «masa_{total}»: el «_» es del subindice
      if (s[j] === '_' && s[j + 1] === '{') { // «masa_{total}»: siempre parte del nombre (un solo simbolo); «x_{2}» es x_2
        const e = s.indexOf('}', j + 2);
        if (e > 0 && !/[{()\n]/.test(s.slice(j + 2, e))) { name += s.slice(j, e + 1); j = e + 1; }
      }
      if (!name) throw err('Un «_» suelto: el subíndice va pegado a un nombre, como x_(1)'); // nunca un nombre vacio (no avanzaria: un ciclo sin fin)
      if (s[j] === '_' && s[j + 1] === '(') { // subindice «C_(surf)», «steps_(1,cols(x))»: hasta su parentesis de cierre (con parentesis dentro)
        let d = 0, q = j + 1;
        for (; q < s.length; q++) { if (s[q] === '(') d++; else if (s[q] === ')' && --d === 0) break; else if (s[q] === '\n' || s[q] === '{' || s[q] === '}') { q = -1; break; } }
        if (q > 0 && q < s.length) {
          const sub = s.slice(j, q + 1), num = /^_\(\s*([1-9]\d*)\s*\)$/.exec(sub);
          name += num ? '_' + num[1] : sub; j = q + 1; // «x_(1)» y «x_1» son lo mismo (el elemento 1 de x) cuando el indice es un entero positivo; «x_{1}» es otro nombre
        }
      }
      if (s[j] === '^' && s[j + 1] === '{') { // «σ^{2}»: el superindice entre llaves es texto, parte del nombre (el exponente es ^(2) o ^2)
        const e = s.indexOf('}', j + 2);
        if (e > 0 && !/[{()\n]/.test(s.slice(j + 2, e))) { name += s.slice(j, e + 1); j = e + 1; }
      }
      while (s[j] === "'" && !/[A-Za-zµμΩ°%]/.test(s[j + 1] || '')) { name += "'"; j++; } // primas: «x'», no la unidad de «x'kN»
      out.push({ t: 'name', v: normName(name) }); i = j; continue; // como el evaluador: «sigma» es σ
    }
    if (s.startsWith('==', i)) { out.push({ t: 'op', v: '==' }); i += 2; continue; }
    if (c === '!' && s[i + 1] !== '=' && (prev?.t === 'num' || prev?.t === 'name' || (prev?.t === 'op' && (prev.v === ')' || prev.v === ']')))) { out.push({ t: 'op', v: '!' }); i++; continue; } // «n!»: factorial
    // programas (seq, for, while, if): «a:valor», rangos «1..n», comparaciones
    if ((m = /^(<=|>=|!=|<|>|≤|≥|≠)/.exec(s.slice(i)))) { out.push({ t: 'op', v: { '≤': '<=', '≥': '>=', '≠': '!=' }[m[1]] || m[1] }); i += m[1].length; continue; }
    if (s.startsWith('..', i)) { out.push({ t: 'op', v: '..' }); i += 2; continue; }
    if (c === '.' && '*/^'.includes(s[i + 1] || ' ')) { out.push({ t: 'op', v: '.' + s[i + 1] }); i += 2; continue; } // elemento a elemento: .* ./ .^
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
  // detras de un operando, «and (b≤2)» es el operador (antes, con «(» detras, se tomaba como una llamada and(...) y daba «Sobra and»)
  const isW = (w) => T[p]?.t === 'name' && T[p].v === w;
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
      if (isOp('*') || isOp('/') || isOp('.*') || isOp('./')) { const op = T[p++].v; a = { k: 'bin', op, a, b: unary() }; continue; }
      if (startsAtom(peek()) && (T[p - 1]?.t === 'num' || T[p - 1]?.t === 'unit' || (T[p - 1]?.t === 'op' && T[p - 1].v === ')'))) { a = { k: 'bin', op: '*', a, b: power() }; continue; } // «2x», «2(x+1)», «(a)(b)»
      if (peek()?.t === 'unit') { a = { k: 'bin', op: '*', a, b: { k: 'unit', v: T[p++].v } }; continue; } // «x'kN»
      return a;
    }
  };
  const unary = () => { if (isOp('-')) { p++; return { k: 'neg', a: unary() }; } if (isOp('+')) { p++; return unary(); } return power(); };
  const power = () => {
    let b = index(atom());
    while (isOp('!')) { p++; b = { k: 'call', f: 'factorial', args: [b] }; } // «n!»: factorial(n), antes que ^
    if (isOp('^') && T[p + 1]?.t === 'name' && T[p + 1].v === 'T') { p += 2; return index({ k: 'tr', a: b }); } // A^T: la transpuesta (como en el evaluador)
    if (isOp('^') || isOp('.^')) { const op = T[p++].v; return { k: 'bin', op, a: b, b: unary() }; }
    return b;
  };
  const index = (a) => { // «M_(i)», «M_(i; j)»: posiciones enteras desde 1
    while (isOp('_')) {
      p += 2; // «_» y «(»
      const at = [];
      for (;;) { const e = eq(); at.push(e.k === 'num' && /^[1-9]\d*$/.test(e.v) ? Number(e.v) : e); if (peek()?.t === 'sep') { p++; continue; } break; }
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
    case 'tr': return toMj(ctx, n.a); // la transpuesta de un numero es el mismo
    case 'eq': return ['Equal', toMj(ctx, n.a), toMj(ctx, n.b)];
    case 'bin': return [{ '+': 'Add', '-': 'Subtract', '*': 'Multiply', '/': 'Divide', '^': 'Power', '.*': 'Multiply', './': 'Divide', '.^': 'Power' }[n.op], toMj(ctx, n.a), toMj(ctx, n.b)];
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
    const x = sym(ctx, varArg(A[1], 'deriv')), o = A.length === 3 ? derivOrder(A[2], ctx.vars) : 1;
    if (o === null) throw err(`deriv: el orden es un entero de 0 a ${DERIV_MAX} (un número, o una variable del dibujo que vale uno)`);
    // el orden dado por una variable (n:5): esa variable vale 5 en toda la expresion que se deriva (z^n es z^5), no solo como orden; si no,
    // quedaba n como simbolo dentro del resultado (z^(n-5)...), que en z=0 daba 0^(-1)
    const e0 = A.length === 3 && A[2].k === 'name' ? toMj(ctx, substAst(A[0], { [A[2].v]: { k: 'num', v: String(o) } })) : arg(0);
    return o === 0 ? e0 : ['D', e0, ...Array(o).fill(x)]; // orden 0: la expresion misma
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
  // f'(a), f''(a): la derivada de la funcion f (de un solo parametro) cuando f' no esta definida: el cuerpo derivado respecto de su parametro, con el parametro cambiado por a
  if (!ctx.vars?.[f] && /'+$/.test(f)) {
    const base = f.replace(/'+$/, ''), bf = ctx.vars?.[base]?.fn;
    if (bf && !ctx.vars[base].formula) {
      if (bf.params.length !== 1) throw err(`«${f}» es la derivada de «${base}», que recibe ${bf.params.length} valores: escribe deriv(${base}(${bf.params.join(';')}); ${bf.params[0] || 'x'})`);
      if (A.length !== 1) throw err(`«${f}» recibe un valor`);
      if ((ctx.depth || 0) > 12) throw err(`«${f}» se llama a sí misma demasiadas veces`);
      ctx.depth = (ctx.depth || 0) + 1; // el cuerpo se traduce con el mismo contexto: asi su parametro y el de la derivada son el mismo simbolo
      let body;
      try { body = toMj(ctx, toAst(bf.body)); } finally { ctx.depth--; }
      const x = sym(ctx, String(bf.params[0]).trim());
      return ce.box(['D', body, ...Array(f.length - base.length).fill(x)]).evaluate().subs({ [x]: ce.box(arg(0)) }).json; // primero se deriva y despues se evalua en a: f'(2*x) no es la derivada de f(2*x)
    }
  }
  if (f === 'solve') throw err('solve(…)== va solo en su línea');
  throw err(`«${f}» no se puede usar en cálculo simbólico`);
}
function substAst(n, sub) {
  switch (n.k) {
    case 'name': return Object.prototype.hasOwnProperty.call(sub, n.v) ? sub[n.v] : n;
    case 'neg': case 'tr': return { ...n, a: substAst(n.a, sub) };
    case 'bin': case 'eq': return { ...n, a: substAst(n.a, sub), b: substAst(n.b, sub) };
    case 'call': return { ...n, args: n.args.map((x) => substAst(x, sub)) };
    case 'mat': return { ...n, rows: n.rows.map((r) => r.map((x) => substAst(x, sub))) };
    case 'idx': return { ...n, a: substAst(n.a, sub), at: n.at.map((q) => (typeof q === 'number' ? q : substAst(q, sub))) };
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
  return (body.match(/[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*(?=\s*\()/g) || []).some((m) => progFn(m, vars, seen));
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
    case 'neg': case 'tr': return { ...n, a: R(n.a) };
    case 'bin': case 'eq': return { ...n, a: R(n.a), b: R(n.b) };
    case 'mat': return { ...n, rows: n.rows.map((r) => r.map(R)) };
    case 'idx': return { ...n, a: R(n.a), at: n.at.map((q) => (typeof q === 'number' ? q : R(q))) };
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
  const m = /^(.+?)_(?:\((.+)\)|([A-Za-z0-9α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ]+))$/.exec(name);
  if (!m) return null;
  try { return { base: m[1], at: m[2] !== undefined ? splitArgs(m[2]).map(toAst) : [toAst(m[3])], paren: m[2] !== undefined }; } catch (e) { return null; }
}
function splitArgs(s) { // separa por «,» o «;» de primer nivel
  const out = []; let d = 0, cur = '';
  for (const c of s) { if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; if (!d && (c === ';' || (c === ',' && decimalMode() !== ','))) { out.push(cur); cur = ''; } else cur += c; }
  out.push(cur);
  return out;
}
const usesLocal = (a, env) => [...freeNames(a)].some((x) => env.has(x));
// ¿la posicion se calcula con numeros? (cifras, variables locales o variables numericas del dibujo)
const numPos = (a, env, vars) => [...freeNames(a)].every((x) => env.has(x) || (vars?.[x] && !vars[x].fn && Number.isFinite(vars[x].v)));
function execProg(n, env, vars, depth, steps) {
  const X = (x) => execProg(x, env, vars, depth, steps);
  if (++steps.c > MAX_STEPS) throw err('El programa da demasiadas vueltas (más de 100 000 pasos)');
  switch (n.k) {
    case 'asg': { const v = X(n.v); progAssign(n.t, v, env, vars, X); return v; }
    case 'name': {
      if (env.has(n.v)) return env.get(n.v);
      if (vars?.[n.v]?.formula) { // «f::expr»: su formula (con las variables locales de aqui)
        const open = (steps.open ||= new Set());
        if (open.has(n.v)) throw err(`«${n.v}» se usa dentro de su propia fórmula antes de tener valor`);
        open.add(n.v);
        try { return X(formulaAst(n.v, vars)); } finally { open.delete(n.v); }
      }
      const sb = splitSub(n.v);
      // «x_(i)» con i un contador (o «x_(n)» con n del dibujo): el elemento i de x, el simbolo «x_(2)»; «x_k» sin parentesis con k un contador:
      // el nombre «x_2». Se conserva la forma escrita: x_(1) (elemento 1 del vector x) y x_1 (la variable x₁) son cosas distintas
      if (sb && (env.has(sb.base) || sb.at.some((a) => usesLocal(a, env)) || (sb.paren && sb.at.every((a) => numPos(a, env, vars))))) {
        const pos = sb.at.map((a) => progInt(X(a), vars, 'Un subíndice'));
        const base = env.get(sb.base);
        if (base) { // un elemento de una matriz local
          if (base.k !== 'mat') throw err(`«${sb.base}» no es un vector ni una matriz: no lleva índice`);
          return lift({ k: 'idx', a: base, at: pos }, vars);
        }
        return { k: 'name', v: normName(sb.base + '_' + (pos.length === 1 ? pos[0] : '(' + pos.join(argText()) + ')')) }; // x_k y x_(k) con k = 2: el mismo simbolo x_2
      }
      return n;
    }
    case 'neg': case 'tr': return { ...n, a: X(n.a) };
    case 'bin': case 'eq': case 'cmp': case 'logic': return { ...n, a: X(n.a), b: X(n.b) };
    case 'not': return { ...n, a: X(n.a) };
    case 'mat': return { ...n, rows: n.rows.map((r) => r.map(X)) };
    case 'idx': return lift({ ...n, a: X(n.a), at: n.at.map((q) => (typeof q === 'number' ? q : progInt(X(q), vars, 'Una posición'))) }, vars); // (f(x))_(j) con j un contador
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
  // celda si la base ya es una matriz local, o si las posiciones se calculan con numeros: contadores, cifras o variables numericas del
  // dibujo entre parentesis («B_(n+1)» con n:2 es B_(3)); si no, «x_k» es un nombre (como en script.js: «f_n» sin parentesis es la
  // variable f_n, salvo que n sea un contador)
  if (!sb || !(env.has(sb.base) || sb.at.some((a) => usesLocal(a, env)) || (sb.paren && sb.at.every((a) => numPos(a, env, vars))) || sb.at.every((a) => a.k === 'num'))) { env.set(t, v); return; }
  // una funcion del dibujo (f(x):sin(x)) no es un vector: f_(i):… la reemplazaria en silencio (despues f(0) y f== daban ⚠ sin motivo)
  if (!env.has(sb.base) && vars?.[sb.base]?.fn && !vars[sb.base].formula) throw err(`«${sb.base}» es una función: «${t}» no es una posición de un vector; para guardar valores en posiciones usa otro nombre (d_(i):…)`);
  if (isMat(v)) throw err(`«${t}»: una celda recibe un solo valor, no una matriz`);
  const pos = sb.at.map((a) => progInt(X(a), vars, 'Un subíndice'));
  if (pos.length > 2 || pos.some((q) => q < 1)) throw err(`«${t}»: un elemento lleva una o dos posiciones, desde 1`);
  let old = env.get(sb.base);
  // un vector de formulas del dibujo (T_(1)::L(z; n), y el bloque agrega T_(k+1)): el programa sigue con lo que ya valia T, no empieza de cero
  // (sin esto, T_(1) quedaba como 0 en el resultado, aunque la derivada lo leia bien)
  if (!old && vars?.[sb.base]?.formula) { try { const fa = formulaAst(sb.base, vars, 0); if (fa?.k === 'mat') old = { k: 'mat', rows: fa.rows }; } catch (e) { /* empieza de cero */ } }
  if (old && old.k !== 'mat') throw err(`«${sb.base}» no es un vector ni una matriz: no lleva índice`);
  const rows = old ? old.rows.map((r) => r.slice()) : [[]];
  const [i, j] = pos.length === 2 ? pos : rows.length === 1 && rows[0].length > 1 ? [1, pos[0]] : [pos[0], 1]; // uno nuevo o de un elemento crece como columna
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
// funciones de un valor: sobre una matriz, elemento por elemento (como en el evaluador numerico)
const EW1 = new Set([...Object.keys(TRIG), ...Object.keys(ATRIG), ...Object.keys(PLAIN), 'log', 'log10']);
// solo reordenan (el resultado son elementos de las entradas, o ceros): se calculan con el evaluador numerico sobre marcas 1, 2, 3… y
// cada marca vuelve a ser su elemento. Asi siguen exactamente las convenciones del numerico (orientacion, orden de reshape). El numero:
// cuantos valores son elementos; los demas son tamaños (numeros).
const REARR = { transpose: 1, flip: 1, fliplr: 1, flipud: 1, diag: 1, repmat: 1, reshape: 1, horzcat: Infinity, vertcat: Infinity };
// con numeros se calculan con el evaluador numerico y el resultado entra en la formula; con simbolos no se puede (o todavia no)
const ORDERS = new Set(['max', 'min', 'sort', 'median', 'any', 'find', 'rank', 'cond', 'pinv', 'interp1', 'polyfit']);
const LATER = new Set(['det', 'inv', 'linsolve', 'norm', 'dist', 'variance', 'std', 'eig', 'roots']);
const NUMONLY = new Set([...ORDERS, ...LATER, 'eye', 'zeros', 'ones', 'linspace', 'logspace']);
const B = (op, a, b) => ({ k: 'bin', op, a, b });
const sumOf = (list) => list.reduce((s, t) => B('+', s, t));
const prodOf = (list) => list.reduce((s, t) => B('*', s, t));
const numAst = (v) => { if (!Number.isFinite(v)) throw err('un valor que no es un número finito'); const s = String(Math.abs(v)); return v < 0 ? { k: 'neg', a: { k: 'num', v: s } } : { k: 'num', v: s }; };
const valAst = (r) => (r.mat ? { k: 'mat', rows: r.mat.map((row) => row.map(numAst)) } : numAst(r.value));
const isVec = (m) => m.rows.length === 1 || m.rows[0].length === 1;
const likeVec = (m, list) => (m.rows.length === 1 ? { k: 'mat', rows: [list] } : { k: 'mat', rows: list.map((c) => [c]) }); // con la orientacion de m
const matSrc = (rows, cell) => '[' + rows.map((r) => r.map(cell).join(elemChar() + ' ')).join(rowChar() === ';' ? '; ' : ' | ') + ']';
function needVec(f, m) { if (!isVec(m)) throw err(`«${f}» es para vectores (fila o columna), no para una matriz de ${sizeOf(m)}`); return m.rows.flat(); }
function square(f, m) { if (m.rows.length !== m.rows[0].length) throw err(`«${f}» es para matrices cuadradas (esta es de ${sizeOf(m)})`); }
// el resultado del evaluador numerico sobre marcas -> los elementos que marcan
function byMarks(src, cellsOf, what) {
  let r;
  try { r = evalExpr(src, { allowMat: true }); } catch (e) { throw err(`${what}: ${e.message}`); }
  const back = (v) => { if (v === 0) return ZERO; const c = cellsOf[v - 1]; if (!Number.isInteger(v) || !c) throw err(`${what}: resultado que no entiendo`); return c; };
  return r.mat ? { k: 'mat', rows: r.mat.map((row) => row.map(back)) } : back(r.value);
}
// ---- algebra lineal con simbolos, con las mismas convenciones que el evaluador numerico (las comprueba el resultado entero)
const isZero = (c) => c.k === 'num' && Number(c.v) === 0;
const N1 = { k: 'num', v: '1' }, N2 = { k: 'num', v: '2' };
const sqrtOf = (x) => ({ k: 'call', f: 'sqrt', args: [x] });
const MAXDET = 6, MAXINV = 4; // una inversa de 4×4 con simbolos tarda ~0.8 s; de 5×5, varios segundos
// el determinante por cofactores (por la primera fila; los ceros no suman terminos)
function detRows(M) {
  const n = M.length;
  if (n === 1) return M[0][0];
  if (n === 2) return B('-', B('*', M[0][0], M[1][1]), B('*', M[0][1], M[1][0]));
  const terms = [];
  M[0].forEach((c, j) => {
    if (isZero(c)) return;
    const t = B('*', c, detRows(M.slice(1).map((r) => r.filter((_, q) => q !== j))));
    terms.push(j % 2 ? { k: 'neg', a: t } : t);
  });
  return terms.length ? sumOf(terms) : ZERO;
}
function detAst(m) {
  if (!isMat(m)) return m;
  if (m.rows.length !== m.rows[0].length) throw err(`Solo las matrices cuadradas tienen determinante (esta es de ${sizeOf(m)})`);
  if (m.rows.length > MAXDET) throw err(`Con símbolos, el determinante es de matrices de hasta ${MAXDET}×${MAXDET}`);
  return detRows(m.rows);
}
// la inversa: la adjunta (los cofactores, traspuestos) dividida entre el determinante
function invAst(m) {
  const n = m.rows.length;
  if (n !== m.rows[0].length) throw err(`Solo las matrices cuadradas tienen inversa (esta es de ${sizeOf(m)})`);
  if (n > MAXINV) throw err(`Con símbolos, la inversa es de matrices de hasta ${MAXINV}×${MAXINV}`);
  const D = detRows(m.rows);
  if (n === 1) return { k: 'mat', rows: [[B('/', N1, D)]] };
  const cof = (i, j) => { const c = detRows(m.rows.filter((_, r) => r !== i).map((r) => r.filter((_, q) => q !== j))); return (i + j) % 2 ? { k: 'neg', a: c } : c; };
  return { k: 'mat', rows: m.rows.map((_, i) => m.rows.map((__, j) => B('/', cof(j, i), D))) };
}
function algebra(f, args) {
  const A0 = args[0], M = (x) => (isMat(x) ? x : { k: 'mat', rows: [[x]] });
  const cellsOf = (x) => M(x).rows.flat();
  switch (f) {
    case 'det': return detAst(M(A0));
    case 'inv': return invAst(M(A0));
    case 'linsolve': { // A x = b, con A cuadrada (el numerico, con una no cuadrada, da minimos cuadrados: con simbolos no)
      const A = M(A0), b = M(args[1]);
      if (A.rows.length !== A.rows[0].length) throw err('Con símbolos, linsolve es para matrices cuadradas (con una no cuadrada da mínimos cuadrados: solo con números)');
      if (b.rows.length !== A.rows.length) throw err(`linsolve: b debe tener ${A.rows.length} filas`);
      const I = invAst(A);
      return { k: 'mat', rows: I.rows.map((r) => b.rows[0].map((_, q) => sumOf(r.map((c, k) => B('*', c, b.rows[k][q]))))) };
    }
    case 'norm': return sqrtOf(sumOf(cellsOf(A0).map((c) => B('^', c, N2)))); // de un vector, la euclidea; de una matriz, la de Frobenius
    case 'dist': {
      const p = cellsOf(A0), q = cellsOf(args[1]);
      if (p.length !== q.length) throw err(`dist: los dos puntos deben tener el mismo número de coordenadas (hay ${p.length} y ${q.length})`);
      return sqrtOf(sumOf(p.map((c, i) => B('^', B('-', c, q[i]), N2))));
    }
    case 'variance': case 'std': { // la muestral (entre n-1), de todos los elementos
      const v = cellsOf(A0), n = v.length;
      if (n < 2) throw err(`«${f}» necesita al menos 2 valores`);
      const mean = B('/', sumOf(v), numAst(n)), s2 = B('/', sumOf(v.map((c) => B('^', B('-', c, mean), N2))), numAst(n - 1));
      return f === 'std' ? sqrtOf(s2) : s2;
    }
    case 'eig': { // hasta 2×2: en columna, de menor a mayor (con la raiz positiva), como el numerico
      const A = M(A0), n = A.rows.length;
      if (n !== A.rows[0].length) throw err(`Solo las matrices cuadradas tienen valores propios (esta es de ${sizeOf(A)})`);
      if (n === 1) return { k: 'mat', rows: [[A.rows[0][0]]] };
      if (n > 2) throw err('Con símbolos, los valores propios son de matrices de hasta 2×2 (con más, la fórmula es enorme o no existe): con números sí');
      const t = B('+', A.rows[0][0], A.rows[1][1]), s = sqrtOf(B('-', B('^', t, N2), B('*', { k: 'num', v: '4' }, detRows(A.rows))));
      return { k: 'mat', rows: [[B('/', B('-', t, s), N2)], [B('/', B('+', t, s), N2)]] };
    }
    case 'roots': { // hasta grado 2: de mayor a menor (con el primer coeficiente positivo), como el numerico
      const p = cellsOf(A0);
      if (p.length === 2) return B('/', { k: 'neg', a: p[1] }, p[0]);
      if (p.length !== 3) throw err('Con símbolos, roots es para polinomios de grado 1 o 2: con números, de cualquier grado');
      const [a, b, c] = p, s = sqrtOf(B('-', B('^', b, N2), B('*', { k: 'num', v: '4' }, B('*', a, c)))), den = B('*', N2, a);
      return { k: 'mat', rows: [[B('/', B('+', { k: 'neg', a: b }, s), den)], [B('/', B('-', { k: 'neg', a: b }, s), den)]] };
    }
  }
  throw err(`«${f}» con símbolos todavía no se calcula (por ahora, solo con números)`);
}
// ¿el arbol usa una formula del dibujo, una funcion de matrices (det, inv…) o una funcion del dibujo que a su vez las usa (o tiene una matriz)?
// Entonces una funcion del dibujo con ese cuerpo se expande al calcular (Jacobi(x):m, Jacobian(x):\det(Jacobi(x))).
function usesMatStuff(a, vars, depth = 0) {
  if (!a || typeof a !== 'object' || depth > 12) return false;
  if (a.k === 'name' && vars?.[a.v]?.formula) return true;
  if (a.k === 'mat') return true;
  if (a.k === 'call') {
    if (MATF.has(a.f)) return true;
    const fn = vars?.[a.f]?.fn;
    if (fn) { if (/\[/.test(String(fn.body))) return true; try { if (usesMatStuff(toAst(fn.body), vars, depth + 1)) return true; } catch (e) { /* no se lee */ } }
  }
  return [a.a, a.b, ...(a.args || []), ...(a.rows ? a.rows.flat() : [])].some((x) => usesMatStuff(x, vars, depth));
}
function lift(n, vars, depth = 0) {
  const L = (x) => lift(x, vars, depth);
  switch (n.k) {
    case 'mat': {
      const rows = n.rows.map((r) => r.map(L));
      if (!rows.some((r) => r.some(isMat))) return { k: 'mat', rows };
      // por bloques ([V; M], [A, b]): como el evaluador numerico, con marcas
      const marks = []; const mark = (c) => { marks.push(c); return String(marks.length); };
      return byMarks(matSrc(rows, (c) => (isMat(c) ? matSrc(c.rows, mark) : mark(c))), marks, 'Matriz por bloques');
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
      if (n.at.some((q) => typeof q !== 'number')) throw err('En cálculo simbólico, el elemento de una matriz se pide con números enteros: M_(1; 2)'); // una posicion calculada solo vale dentro de un programa
      const a = L(n.a);
      if (!isMat(a)) throw err('Solo se puede pedir un elemento de un vector o una matriz');
      const R = a.rows.length, C = a.rows[0].length;
      let i, q;
      if (n.at.length === 1) { if (R > 1 && C > 1) throw err(`Un elemento de una matriz lleva fila y columna: M_(i${argText()} j)`); [i, q] = R === 1 ? [1, n.at[0]] : [n.at[0], 1]; }
      else [i, q] = n.at;
      if (i > R || q > C) throw err(`No existe ese elemento: la matriz es de ${sizeOf(a)}`);
      return a.rows[i - 1][q - 1];
    }
    case 'tr': { const a = L(n.a); return isMat(a) ? { k: 'mat', rows: a.rows[0].map((_, q) => a.rows.map((r) => r[q])) } : a; } // A^T
    case 'neg': { const a = L(n.a); return isMat(a) ? mapMat(a, (c) => ({ k: 'neg', a: c })) : { ...n, a }; }
    case 'eq': { const a = L(n.a), b = L(n.b); if (isMat(a) || isMat(b)) throw err('Una ecuación con matrices no se puede calcular de forma simbólica'); return { ...n, a, b }; }
    case 'bin': {
      const a = L(n.a), b = L(n.b), op = n.op;
      const plain = { '.*': '*', './': '/', '.^': '^' }[op] || op;
      if (!isMat(a) && !isMat(b)) return { ...n, op: plain, a, b };
      // elemento a elemento: + - siempre, .* ./ .^; con un numero, ese numero con cada elemento
      if (op === '+' || op === '-' || op === '.*' || op === './' || op === '.^') {
        if (isMat(a) && isMat(b)) {
          if (sizeOf(a) !== sizeOf(b)) throw err(`Elemento a elemento, las matrices deben ser del mismo tamaño (hay ${sizeOf(a)} y ${sizeOf(b)})`);
          return { k: 'mat', rows: a.rows.map((r, i) => r.map((c, q) => B(plain, c, b.rows[i][q]))) };
        }
        return isMat(a) ? mapMat(a, (c) => B(plain, c, b)) : mapMat(b, (c) => B(plain, a, c));
      }
      if (op === '*' && isMat(a) && isMat(b)) { // producto de matrices; de 1×1 (fila por columna) es un numero, como en el evaluador numerico
        if (a.rows[0].length !== b.rows.length) throw err(`Para multiplicar matrices, las columnas de la primera deben ser las filas de la segunda (hay ${sizeOf(a)} y ${sizeOf(b)})`);
        const P = a.rows.map((r) => b.rows[0].map((_, q) => sumOf(r.map((c, k) => B('*', c, b.rows[k][q])))));
        return P.length === 1 && P[0].length === 1 ? P[0][0] : { k: 'mat', rows: P };
      }
      if (op === '*') return isMat(a) ? mapMat(a, (c) => B('*', c, b)) : mapMat(b, (c) => B('*', a, c));
      if (op === '/' && isMat(a) && !isMat(b)) return mapMat(a, (c) => B('/', c, b));
      if (op === '^' && isMat(a) && !isMat(b)) { // A^n con n entero: A·A·…·A (A^0, la identidad)
        if (a.rows.length !== a.rows[0].length) throw err(`Solo las matrices cuadradas se elevan a una potencia (esta es de ${sizeOf(a)}); la potencia elemento a elemento es .^`);
        const neg = b.k === 'neg' && b.a.k === 'num', e = neg ? b.a : b; // A^(-n): la inversa a la n
        if (e.k !== 'num' || !/^\d+$/.test(e.v)) throw err('La potencia de una matriz en cálculo simbólico es con un número entero');
        const N = a.rows.length, k = Number(e.v), base = neg ? invAst(a) : a;
        if (k > 20) throw err('La potencia de una matriz en cálculo simbólico llega hasta 20');
        let P = { k: 'mat', rows: a.rows.map((_, i) => a.rows.map((__, q) => (i === q ? { k: 'num', v: '1' } : ZERO))) };
        for (let t = 0; t < k; t++) P = { k: 'mat', rows: P.rows.map((r) => base.rows[0].map((_, q) => sumOf(r.map((c, s) => B('*', c, base.rows[s][q]))))) };
        return N === 1 ? P.rows[0][0] : P;
      }
      throw err(op === '^' ? 'El exponente no puede ser un vector ni una matriz (para elevar elemento a elemento usa .^)' : 'No se puede dividir entre una matriz');
    }
    case 'call': {
      const fn = vars?.[n.f]?.fn;
      // una funcion del documento cuya formula tiene matrices, o usa una formula del dibujo (Jacobi(x):m, con m una matriz): se expande
      let viaFormula = false;
      if (fn && !/\[/.test(String(fn.body))) { try { viaFormula = usesMatStuff(toAst(fn.body), vars, depth); } catch (e) { /* cuerpo que no se lee: como antes */ } }
      if (fn && viaFormula && !/\[/.test(String(fn.body))) { // Jacobian(x):\det(Jacobi(x)): el cuerpo, expandido (det recibe la matriz)
        if (fn.params.length !== n.args.length) throw err(`«${n.f}» recibe ${fn.params.length} valor${fn.params.length === 1 ? '' : 'es'}`);
        if (depth > 12) throw err(`«${n.f}» se llama a sí misma demasiadas veces`);
        return lift(substAst(toAst(fn.body), Object.fromEntries(fn.params.map((q, i) => [String(q).trim(), n.args[i]]))), vars, depth + 1);
      }
      if (fn && /\[/.test(String(fn.body))) {
        if (fn.params.length !== n.args.length) throw err(`«${n.f}» recibe ${fn.params.length} valor${fn.params.length === 1 ? '' : 'es'}`);
        if (depth > 12) throw err(`«${n.f}» se llama a sí misma demasiadas veces`);
        const sub = Object.fromEntries(fn.params.map((q, i) => [String(q).trim(), n.args[i]]));
        const body = lift(substAst(toAst(fn.body), sub), vars, depth + 1);
        if (isMat(body)) return body;
      }
      const f = n.f, args = n.args.map(L), A0 = args[0];
      if (fn) { if (args.some(isMat)) throw err(`«${f}» no se calcula de forma simbólica sobre una matriz`); return { ...n, args }; }
      if (NUMONLY.has(f)) { // con numeros, el evaluador numerico; con simbolos, el motivo
        const free = args.some((a) => [...freeNames(isMat(a) ? { k: 'call', f: 'x', args: a.rows.flat() } : a)].length);
        if (!free) { try { return valAst(evalExpr(srcOf({ ...n, args }), { allowMat: true })); } catch (e) { throw err(`«${f}»: ${e.message}`); } }
        if (!LATER.has(f)) throw err(ORDERS.has(f) ? `«${f}» necesita números: con símbolos no se sabe qué valor es mayor ni cuál cumple la condición` : `«${f}» recibe números (los tamaños o los límites), no símbolos`);
        return algebra(f, args); // det, inv, linsolve, norm, dist, variance, std, eig, roots con simbolos
      }
      if (!args.some(isMat)) return { ...n, args };
      if (ELEMWISE.has(f) || EW1.has(f)) { // deriv, integral…; sin, sqrt… elemento por elemento
        if (args.slice(1).some(isMat)) throw err(`${f}: solo el primer valor puede ser una matriz`);
        return mapMat(A0, (c) => ({ ...n, args: [c, ...args.slice(1)] }));
      }
      if (REARR[f]) { // solo reordenan: con marcas, por el evaluador numerico
        const marks = []; const mark = (c) => { marks.push(c); return String(marks.length); };
        const parts = args.map((a, i) => {
          if (i < REARR[f]) return isMat(a) ? matSrc(a.rows, mark) : mark(a);
          if (isMat(a) || [...freeNames(a)].length) throw err(`«${f}»: los tamaños son números`);
          return srcOf(a);
        });
        return byMarks(`${f}(${parts.join(argText() + ' ')})`, marks, `«${f}»`);
      }
      const R0 = isMat(A0) ? A0.rows.length : 1, C0 = isMat(A0) ? A0.rows[0].length : 1;
      const cellsA = isMat(A0) ? A0.rows.flat() : [A0];
      switch (f) {
        case 'rows': return numAst(R0);
        case 'cols': return numAst(C0);
        case 'len': case 'numel': return numAst(R0 * C0);
        case 'size': return { k: 'mat', rows: [[numAst(R0), numAst(C0)]] };
        case 'sum': return sumOf(cellsA);
        case 'prod': return prodOf(cellsA);
        case 'mean': return B('/', sumOf(cellsA), numAst(cellsA.length));
        case 'cumsum': case 'cumprod': { const v = needVec(f, A0), out = []; v.forEach((c, i) => out.push(i ? B(f === 'cumsum' ? '+' : '*', out[i - 1], c) : c)); return likeVec(A0, out); }
        case 'trace': square(f, A0); return sumOf(A0.rows.map((r, i) => r[i]));
        case 'dot': case 'cross': {
          const B1 = args[1];
          if (args.length !== 2 || !isMat(A0) || !isMat(B1)) throw err(`«${f}» recibe dos vectores`);
          const u = needVec(f, A0), v = needVec(f, B1);
          if (u.length !== v.length) throw err(`«${f}»: los vectores deben tener el mismo número de elementos (hay ${u.length} y ${v.length})`);
          if (f === 'dot') return sumOf(u.map((c, i) => B('*', c, v[i])));
          if (u.length !== 3) throw err('«cross» es para vectores de 3 elementos');
          const x = (i, j) => B('-', B('*', u[i], v[j]), B('*', u[j], v[i]));
          return likeVec(A0, [x(1, 2), x(2, 0), x(0, 1)]);
        }
        case 'kron': {
          const B1 = args[1];
          if (args.length !== 2 || !isMat(B1)) throw err('«kron» recibe dos matrices');
          const rows = [];
          for (const ra of A0.rows) for (const rb of B1.rows) rows.push(ra.flatMap((ca) => rb.map((cb) => B('*', ca, cb))));
          return { k: 'mat', rows };
        }
        case 'conv': {
          const u = needVec(f, A0), v = needVec(f, isMat(args[1]) ? args[1] : { k: 'mat', rows: [[args[1]]] });
          const out = [];
          for (let k = 0; k < u.length + v.length - 1; k++) { const t = []; for (let i = 0; i < u.length; i++) if (k - i >= 0 && k - i < v.length) t.push(B('*', u[i], v[k - i])); out.push(sumOf(t)); }
          return likeVec(A0, out);
        }
        case 'polyder': { const p = needVec(f, A0), N = p.length - 1; return N < 1 ? { k: 'mat', rows: [[ZERO]] } : likeVec(A0, p.slice(0, -1).map((c, i) => B('*', numAst(N - i), c))); }
        case 'polyint': { const p = needVec(f, A0), N = p.length; return likeVec(A0, [...p.map((c, i) => B('/', c, numAst(N - i))), ZERO]); }
        case 'polyval': {
          const p = needVec(f, A0), x = args[1];
          if (args.length !== 2) throw err('polyval(p; x)');
          const horner = (xv) => p.reduce((acc, c, i) => (i ? B('+', B('*', acc, xv), c) : c), ZERO);
          return isMat(x) ? mapMat(x, horner) : horner(x);
        }
      }
      throw err(`«${f}» no se calcula de forma simbólica sobre una matriz`);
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
          if (i === 0) s = neg ? '-' + w(t, p, PREC.mul) : t;
          else if (neg) s += '-' + w(t, p, PREC.mul);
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
      case 'Factorial': { const q = go(a[0])[0]; return [(/^[A-Za-z0-9_α-ωΑ-ΩáéíóúüñÁÉÍÓÚÜÑ.]+$/.test(q) ? q : '(' + q + ')') + '!', PREC.atom]; } // n!, (n+1)!: como se escribe (y se dibuja), no factorial(n)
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
  // cada nombre sin valor, uno distinto (por su lugar en orden alfabetico, sin una relacion lineal entre ellos): con valores iguales,
  // a*d-b*c vale 0 en todos los puntos y la comprobacion no tendria donde calcular (antes dependian solo del largo del nombre)
  [...free].sort().forEach((n, j) => {
    const s = scalarOf(vars?.[n]);
    // una variable del dibujo con valor entero y sin unidades (un orden, un exponente, un indice: n:5 en (-1)^n) se prueba con su valor exacto:
    // con 5·0,83 = 4,15, (-1)^n no es un numero real y la comprobacion no tenia donde calcular
    env[n] = s && !s.d && Number.isInteger(s.v) && s.v !== 0 ? { ...s } : own && s && s.v !== 0 ? { ...s, v: s.v * FACT[i] } : { v: PLAINV[i] * (1 + 0.173 * j + 0.0113 * j * j), r: false, ...(s?.d ? { d: s.d } : {}) };
  });
  return env;
}
// Con una cadena en la expresion («[a'm, "2"]…»), sus unidades no se pueden comprobar: una cadena es un simbolo opaco y podria llevar
// cualquier unidad (a'm*"1"+"2"*b no es una suma de metros con algo sin unidades). Entonces cada unidad se comprueba como un simbolo mas
// (un nombre con valor de prueba), en la expresion y en el resultado. Sin cadenas, las unidades se comprueban como siempre.
const UNIT_IDX = new Map();
function opaqueUnits(a, b, free) {
  if (!/zzstr\d/.test(a + b)) return { a, b, free };
  const names = new Set(free);
  const sub = (s) => s.replace(/'([A-Za-zµμΩ°%][A-Za-z0-9µμΩ°%]*)/g, (_, u) => { if (!UNIT_IDX.has(u)) UNIT_IDX.set(u, UNIT_IDX.size); const n = 'zzunit' + UNIT_IDX.get(u); names.add(n); return n; });
  return { a: sub(a), b: sub(b), free: [...names] };
}
function verify(a, b, free, vars, opts) { return checking(() => verify1(a, b, free, vars, opts)); }
function verify1(a, b, free, vars, { tol = 2e-5 } = {}) {
  ({ a, b, free } = opaqueUnits(a, b, free));
  let ok = 0, unitErr = null;
  for (let k = 0; k < 6 && ok < 3; k++) {
    const env = testEnv(free, vars, k);
    let ra, rb;
    try { ra = evalExpr(a, { vars: env, allowCplx: true }); } catch (e) { if (UNIT_ERR.test(e.message)) unitErr = e.message; continue; }
    if (!Number.isFinite(ra.value)) continue;
    try { rb = evalExpr(b, { vars: env, allowCplx: true }); } catch (e) { return false; } // la expresion se calcula ahi y el resultado no: no es lo mismo
    if (!Number.isFinite(rb.value)) return false;
    if (!sameDim(ra.dim, rb.dim) && Math.abs(ra.value) > 1e-12) return false;
    const big = tol * Math.max(1, Math.hypot(ra.value, ra.im || 0), Math.hypot(rb.value, rb.im || 0)); // complejos (una raiz de b^2-4ac < 0): parte real e imaginaria
    if (Math.abs(ra.value - rb.value) > big || Math.abs((ra.im || 0) - (rb.im || 0)) > big) return false;
    ok++;
  }
  if (!ok && unitErr) throw err(unitErr); // la expresion misma no cuadra en unidades (a'm+2*b): ese es el motivo, no que el resultado no coincida
  return ok >= 2;
}
const UNIT_ERR = /unidad|No se puede (sumar|restar|comparar)/i;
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
  try {
    res = symEval1d(src, vars, deg);
    res = { ...res, text: strBack(res.text), ...(res.mat ? { mat: res.mat.map((r) => r.map(strBack)) } : {}) }; // las cadenas, otra vez entre comillas
  } catch (e) { if (e.pending) throw e; const msg = strBack(e.message); CACHE.set(key, { err: msg }); if (CACHE.size > 400) CACHE.clear(); throw msg === e.message ? e : err(msg); }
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
// «Hesse(f)=» con f una formula: ver expr.js. Dentro de una comprobacion con numeros no: la comprobacion calcula la expresion con el
// evaluador numerico, que volveria a pedir el calculo simbolico de lo que se esta comprobando (un ciclo)
let VERIFYING = 0;
const checking = (fn) => { VERIFYING++; try { return fn(); } finally { VERIFYING--; } };
setSymCall((src, vars) => { if (VERIFYING) throw err('no se calcula de forma simbólica dentro de una comprobación'); return symEval(src, { vars }).text; });
// la cache depende de las funciones del documento que usa la expresion (su formula), no de los valores: los valores no cambian el resultado
function varsKey(vars, src) {
  if (!vars) return '';
  const used = new Set((String(src).match(/[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*/g) || []));
  let k = '';
  // «f_2» depende tambien de f (un elemento de una formula): se visitan las bases de un nombre con subindice
  const seen = new Set(), visit = (n) => {
    if (seen.has(n)) return; seen.add(n);
    for (let i = n.indexOf('_'); i > 0; i = n.indexOf('_', i + 1)) visit(n.slice(0, i));
    const f = vars[n]?.fn; if (f) { k += n + '(' + f.params.join(';') + ')' + f.body + '|'; for (const m of String(f.body).match(/[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*/g) || []) visit(m); }
  };
  for (const n of used) visit(n);
  // si es un numero o una funcion (o si tiene unidades) cambia el resultado, y tambien su valor: un programa lo usa en sus limites y
  // subindices («for i in 2..n», «B_(n+1)»). Tambien los nombres que se leen dentro de las formulas, no solo los del texto.
  for (const n of seen) { const v = vars[n]; if (v && !v.fn) k += n + ':' + (v.d ? JSON.stringify(v.d) : '') + (v.r ? 'r' : '') + '=' + (v.mat ? JSON.stringify(v.mat) : v.vec ? JSON.stringify(v.vec) : v.v) + '|'; }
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
  // con matrices, ademas de cada elemento se comprueba el resultado entero contra el evaluador numerico: asi lo que hace lift (transpuesta,
  // sum, reshape, el producto…) sigue las mismas convenciones que el numerico
  const whole = (text) => {
    if (!wholeCheck(ast0, vars)) return;
    const free = [...new Set([...freeNames(ast0), ...freeNames(toAst(text))])].filter((x) => !vars?.[x]?.fn);
    if (checking(() => verifyMat(srcOf(numericAst(inline(ast0, vars))), text, free, vars)) === false) throw err('El resultado no coincide con la expresión al comprobarlo con números: no lo muestro');
  };
  if (!isMat(L)) { const text = symScalar(L, vars, deg); whole(text); return { text }; } // L: con los elementos de matriz ya resueltos (H(x; y)_(1; 1))
  // una matriz: cada elemento por separado (cada uno con su comprobacion); el primero que falla dice donde
  const big = L.rows.length > 1 && L.rows[0].length > 1;
  const cells = L.rows.map((r, i) => r.map((c, q) => {
    try { return symScalar(c, vars, deg); } catch (e) { if (e.pending) throw e; throw err(`elemento ${big ? `(${i + 1}, ${q + 1})` : i + q + 1}: ${e.message}`); }
  }));
  const text = '[' + cells.map((r) => r.join(elemChar() + ' ')).join(rowChar() === ';' ? '; ' : ' | ') + ']';
  whole(text);
  return { text, mat: cells };
}
// ¿hace falta comprobar el resultado entero? Si hay matrices, transpuestas, operaciones elemento a elemento o funciones de matrices, y
// ningun programa: un programa decide su camino con los valores del dibujo (un if), y en los puntos de prueba podria tomar otro
const MATF = new Set([...Object.keys(REARR), 'rows', 'cols', 'len', 'numel', 'size', 'sum', 'prod', 'mean', 'cumsum', 'cumprod', 'trace', 'dot', 'cross', 'kron', 'conv', 'polyder', 'polyint', 'polyval', ...NUMONLY]);
function wholeCheck(ast, vars) {
  let mat = false, prog = false;
  const walk = (n) => {
    if (!n || typeof n !== 'object' || prog) return;
    if (n.k === 'mat' || n.k === 'tr' || (n.k === 'bin' && n.op[0] === '.')) mat = true;
    if (n.k === 'name' && vars?.[n.v]?.formula && PROG_RE.test(String(vars[n.v].fn.body))) prog = true;
    if (n.k === 'call') { if (PROG.has(n.f) || progFn(n.f, vars)) prog = true; if (MATF.has(n.f)) mat = true; }
    for (const x of [n.a, n.b, ...(n.args || []), ...(n.rows ? n.rows.flat() : [])]) walk(x);
  };
  walk(ast);
  return mat && !prog;
}
// a (la expresion) y b (el resultado) valen lo mismo, como matrices o numeros, en los puntos de prueba. null: la expresion no se pudo
// calcular con numeros en ningun punto (un programa que deriva una formula): queda lo comprobado elemento por elemento
function verifyMat(a, b, free, vars) {
  ({ a, b, free } = opaqueUnits(a, b, free));
  let ok = 0;
  for (let k = 0; k < 6 && ok < 3; k++) {
    const env = testEnv(free, vars, k);
    let ra, rb;
    try { ra = evalExpr(a, { vars: env, allowMat: true, allowCplx: true }); } catch (e) { continue; }
    try { rb = evalExpr(b, { vars: env, allowMat: true, allowCplx: true }); } catch (e) { return false; }
    const A = ra.mat || [[ra.value]], Bm = rb.mat || [[rb.value]], AI = ra.mi || [[ra.im || 0]], BI = rb.mi || [[rb.im || 0]];
    if (A.length !== Bm.length || A[0].length !== Bm[0].length) return false;
    for (let i = 0; i < A.length; i++) for (let q = 0; q < A[0].length; q++) {
      const x = A[i][q], y = Bm[i][q], xi = AI[i]?.[q] || 0, yi = BI[i]?.[q] || 0;
      if (!Number.isFinite(x)) continue;
      const tol = 2e-5 * Math.max(1, Math.hypot(x, xi), Math.hypot(y, yi));
      if (!Number.isFinite(y) || Math.abs(x - y) > tol || Math.abs(xi - yi) > tol) return false;
    }
    ok++;
  }
  return ok ? true : null;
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
  if (!(ast.k === 'call' && (ast.f === 'factor' || ast.f === 'expand'))) {
    // e^a·e^b en un producto: el motor no los junta (e^(z²/2)·e^(−z²/2) quedaba sin simplificar y ni siquiera cancelaba z^6·X − z^6·X con
    // los factores en otro orden: HermitePolynomials). Se juntan en e^(a+b) antes de simplificar
    const cj = joinExps(r.json);
    if (cj !== r.json) { try { r = ce.box(cj).evaluate(); } catch (e) { /* queda como estaba */ } }
    r = r.simplify(); // simplificar desharia lo factorizado o expandido
  }
  const text = fromMj(ctx, r.json);
  // comprobacion
  const free = [...new Set([...freeNames(ast), ...ctx.names.keys()])].filter((n) => !vars?.[n]?.fn); // tambien los nombres que trae la formula de una funcion del documento (x_1, x_2 en f(x))
  let good;
  const hiDeriv = ast.k === 'call' && ast.f === 'deriv' && ast.args.length === 3 && ast.args[1].k === 'name' && (derivOrder(ast.args[2], vars) ?? 0) > 4;
  if (topInt) { const x = ast.args[1].v; good = verify(srcOf(inline(ast.args[0], vars)), `deriv(${text}${argText()} ${x})`, free, vars); }
  else if (hiDeriv) { // orden 5 a 9: las diferencias finitas no son confiables pasado el orden 4 (la comprobacion rechazaba resultados correctos); se comprueba como la
    // derivada primera (numerica, confiable) de la derivada simbolica de orden n−1, que a su vez quedo comprobada (hasta llegar al orden 4)
    const n = derivOrder(ast.args[2], vars), x = ast.args[1].v;
    const prev = symScalar(orderAsNum(ast, n - 1, n), vars, deg);
    good = verify(`deriv(${prev}${argText()} ${x})`, text, [...new Set([...free, ...freeNames(toAst(prev))])].filter((q) => !vars?.[q]?.fn), vars);
  }
  else good = verify(srcOf(numericAst(hiDerivsAsSym(inline(ast, vars), vars, deg))), text, free, vars); // una derivada de orden > 4 dentro (H(z; n) con n:5): su resultado ya comprobado
  if (!good) throw err('El resultado no coincide con la expresión al comprobarlo con números: no lo muestro');
  return text;
}
// Los simbolos NO se declaran (p. ej. como reales): con «x» e «y» reales, Compute Engine 0.207 no despeja x de x^2-y=0 (no sabe si
// y >= 0) y devuelve nada; y la declaracion queda en el motor para todos los calculos siguientes que usen ese simbolo. Sin declarar
// da ±sqrt(y), y la comprobacion con numeros descarta lo que no valga para los valores del dibujo.
function declare() {}
// La expresion con las funciones del documento cambiadas por su formula, para comprobarla con numeros: la derivada numerica cambia la
// variable en el punto, y una funcion no ve ese cambio si la variable no es su parametro (en f(x):x_1^2*x_2, deriv(f(x); x_1) daria 0)
// En MathJSON, cada producto con dos o mas exponenciales (["Exp", a] o ["Power", "ExponentialE", a]) queda con uno solo, ["Exp", a + b + …].
// Devuelve el mismo objeto si no cambio nada.
function joinExps(j) {
  if (!Array.isArray(j)) return j;
  let changed = false;
  let args = j.slice(1).map((x) => { const y = joinExps(x); if (y !== x) changed = true; return y; });
  if (j[0] === 'Multiply') {
    // productos anidados y signos: (−z⁵·e^b)·e^a es un solo producto −1·z⁵·e^b·e^a (si no, los dos exponenciales no se veian juntos)
    const flat = []; const push = (x) => { if (Array.isArray(x) && x[0] === 'Multiply') x.slice(1).forEach(push); else if (Array.isArray(x) && x[0] === 'Negate') { flat.push(-1); push(x[1]); } else flat.push(x); };
    args.forEach(push);
    if (flat.length !== args.length) { args = flat; changed = true; }
    const expArg = (x) => (Array.isArray(x) && x[0] === 'Exp' ? x[1] : Array.isArray(x) && x[0] === 'Power' && x[1] === 'ExponentialE' ? x[2] : undefined);
    const ex = args.map(expArg).filter((a) => a !== undefined);
    if (ex.length >= 2) return ['Multiply', ...args.filter((x) => expArg(x) === undefined), ['Exp', ['Add', ...ex]]];
    // e^a·(t1·e^b + t2·e^c): el exponencial entra a cada termino de la suma, donde se junta con el suyo
    const hasExp = (x) => Array.isArray(x) && (expArg(x) !== undefined || x.slice(1).some(hasExp));
    const si = args.findIndex((x) => Array.isArray(x) && x[0] === 'Add' && x.slice(1).some(hasExp));
    if (ex.length === 1 && si >= 0) {
      const e1 = args.find((x) => expArg(x) !== undefined), sum = args[si];
      const rest = args.filter((x, q) => q !== si && x !== e1);
      const dist = ['Add', ...sum.slice(1).map((t) => joinExps(['Multiply', t, e1]))];
      return rest.length ? ['Multiply', ...rest, dist] : dist;
    }
  }
  return changed ? [j[0], ...args] : j;
}
// El orden de deriv(e; x; n): un numero entero de 1 a 9, o una variable del dibujo que vale uno (n:5 y deriv(…; z; n)); null si no.
// «deriv(f; x; n)» con el orden como numero (o, si lo daba una variable «n», con esa variable cambiada por su valor dentro de f: z^n -> z^5). from: el valor que tenia la variable.
function orderAsNum(call, o, from = o) {
  const a2 = call.args[2], f = a2?.k === 'name' ? substAst(call.args[0], { [a2.v]: { k: 'num', v: String(from) } }) : call.args[0];
  return { ...call, args: [f, call.args[1], { k: 'num', v: String(o) }] };
}
function derivOrder(k, vars) {
  const v = k?.k === 'num' ? Number(k.v) : k?.k === 'name' && vars?.[k.v] && !vars[k.v].fn && !vars[k.v].mat && !vars[k.v].vec ? vars[k.v].v : NaN;
  return Number.isInteger(v) && v >= 0 && v <= DERIV_MAX ? v : null;
}
// Las derivadas de orden 5 a 9 dentro de una expresion, cambiadas por su resultado simbolico (ya comprobado, ver symScalar): la comprobacion
// con numeros no puede calcularlas (las diferencias finitas no son confiables pasado el orden 4) y rechazaba resultados correctos.
const hasDeriv = (n) => !!n && typeof n === 'object' && ((n.k === 'call' && n.f === 'deriv') || [n.a, n.b, ...(n.args || []), ...(n.rows ? n.rows.flat() : [])].some(hasDeriv));
function hiDerivsAsSym(n, vars, deg) {
  if (!n || typeof n !== 'object') return n;
  const R = (x) => hiDerivsAsSym(x, vars, deg);
  if (n.k === 'call' && n.f === 'deriv' && n.args.length === 3 && n.args[1].k === 'name') {
    const o = derivOrder(n.args[2], vars);
    if (o !== null && o > 4) return toAst(symScalar(orderAsNum(n, o), vars, deg));
  }
  if (n.k === 'call' && n.f === 'deriv' && n.args.length >= 2 && n.args[1].k === 'name') {
    // derivadas anidadas (T_(k+1):deriv(T_(k); z)/k en un for, como en LaguerrePolynomials): la comprobacion numerica de cada derivada primera dentro de otra
    // cuesta ~14^profundidad (con 5 niveles, un minuto). Lo de adentro, que ya es una expresion simbolica comprobada, se cambia por su resultado: queda un solo nivel
    const inner = R(n.args[0]);
    if (hasDeriv(inner)) { try { return { ...n, args: [toAst(symScalar(inner, vars, deg)), ...n.args.slice(1)] }; } catch (e) { /* queda anidada: se comprueba como antes */ } }
    return { ...n, args: [inner, ...n.args.slice(1)] };
  }
  if (n.k === 'call') return { ...n, args: n.args.map(R) };
  if (n.k === 'neg' || n.k === 'tr' || n.k === 'not') return { ...n, a: R(n.a) };
  if (n.k === 'bin' || n.k === 'eq' || n.k === 'cmp' || n.k === 'logic') return { ...n, a: R(n.a), b: R(n.b) };
  if (n.k === 'mat') return { ...n, rows: n.rows.map((r) => r.map(R)) };
  return n;
}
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
    case 'neg': case 'tr': return { ...n, a: I(n.a) };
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
    case 'tr': return '(' + srcOf(n.a) + ')^T';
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
  // Las ecuaciones y las incognitas pueden venir sueltas (solve(ec1; ec2; x; y)==) o en dos vectores (solve([ec1; ec2], [x; y])==, igual que en el numerico):
  // un vector se abre en sus elementos, de modo que las dos formas (y su mezcla) valen lo mismo.
  const args = ast.args.flatMap((a) => (a.k === 'mat' ? a.rows.flat() : [a]));
  const eqs = args.filter((x) => x.k === 'eq'), xs = args.filter((x) => x.k !== 'eq');
  if (!eqs.length || !xs.length || xs.some((x) => x.k !== 'name') || args.some((x, i) => x.k === 'eq' && i >= eqs.length)) throw err(`solve(ecuación${argText()} x)==: primero las ecuaciones (con ==), después las incógnitas; también como dos vectores: solve([ec1${rowChar()} ec2]${argText()} [x${rowChar()} y])==`);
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
  // La respuesta lleva el mismo formato que las incognitas: si se dieron en un vector, cada solucion sale como un vector de la misma orientacion
  // ([x==1; y==2] para una columna, [x==1, y==2] para una fila); si se dieron sueltas, como siempre (x==1, y==2).
  const unkVec = ast.args.find((a) => a.k === 'mat' && a.rows.flat().every((x) => x.k === 'name'));
  const colVec = unkVec && !(unkVec.rows.length === 1 && unkVec.rows[0].length > 1);
  const one = (r) => {
    const parts = Object.entries(r).map(([n, t]) => n + '==' + t);
    return unkVec ? '[' + parts.join(colVec ? (rowChar() === '|' ? ' | ' : rowChar() + ' ') : argText() + ' ') + ']' : parts.join(argText() + ' ');
  };
  const text = rows.map(one).join(argText() + ' ');
  return { text, solve: rows };
}
function verifyZero(diff, free, vars) { return checking(() => verifyZero1(diff, free, vars)); }
function verifyZero1(diff, free, vars) {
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
