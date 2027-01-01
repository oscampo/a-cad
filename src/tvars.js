// Variables definidas en los textos: «nombre:valor» (dentro de una formula) asigna a «nombre» el valor de una expresion (sin DOM).
// Se leen en el orden de la pagina (arriba a abajo, izquierda a derecha; ver textOrder): una variable vale lo de su ultima definicion anterior,
// y las cotas ven lo que valen al final. El valor puede usar cotas y variables definidas antes. El texto la muestra en cursiva como «nombre:=valor».
import { cuerpos3d, receta3d, firma3d, salida3d, fallo3d, valor3d, version3d, formulas3d, formulasCuerpo, sueltos3d, croquis3d, conAristas, partes3d, nombres3d, autos3d, menciones3d } from './modelo3d.js';
import { firmaDe } from './nucleo3d.js';
import { haySalidaFem, leerFem, salidaDe, estadoFem, falloFem, firmaFem, resultadoFem, conMotor, enPausaFem, ultimaFem, PROPIOS } from './femresult.js';
import { compilarFem } from './femcompila.js';
import { dataVersion, takeExports } from './datastore.js';
import { argChar, decimalMode, elemChar, rowChar } from './locale.js';
const paramSep = () => (decimalMode() === ',' ? /;/ : /[;,]/); // parametros de una funcion: con coma decimal solo «;»
import { setTraceSink, evalExpr, convertExpr, setAngleMode, angleRad, emptyIsStr, exprRefs, isReservedName, reservedWhy, TEXT_NAME_RE, NAME_RE, normName, rngReset, rngState, rngMix, noteFvarsFn, genActive, genRecord, genReplay, genAt, genAsg, takeMembers, genProps, GEN_RE, indexParts } from './expr.js';
import { listaDe, nombreDe } from './femlista.js';
import { nameToId, listNames } from './names.js';
import { splitMath } from './mathlayout.js';
import { parseUnit, sameDim, unitMsg, setUserUnits, addUserUnit, onDocUnits, unitsVersion, UNIT_NAME_RE } from './units.js';
import { solveEqs, splitEq, eqResiduals } from './nsolve.js';
import { isScript, parseScript } from './script.js';
import { qualifyLib } from './qualify.js';
import { symEval, symVersion } from './symbolic.js';
import { modelDef, modelHint, isModelo, hasModelo, vecNames } from './modelo.js';
// Tolerancia de una meta sobre el dibujo («solve(D5 == 40'mm; D1)=»): el solver geometrico no es exacto.
export const GOAL_TOL = 1e-6;

// Marcas de cursiva dentro de un texto ya expandido (caracteres de uso privado: no se escriben a mano).
export const IT0 = '', IT1 = '';
// Vector de un texto dentro de una formula ($...$): lo que va entre VB0 y VB1 se dibuja como vector fila; en un texto plano solo se ven los corchetes.
export const VB0 = '', VB1 = '';
// Nombre de variable con subindice dentro de una formula: lo que va entre NM0 y NM1 se dibuja como nombre (cursiva) con el subindice como texto.
export const NM0 = '', NM1 = '';
const MARKS = /[-]/g; // IT0 a NM1, la marca de llamada a funcion (E006, ver text.js) y las de formula en un script abierto (MC0/MC1, ver mathlayout.js)
const VBM = /[-]/g;
export const plainText = (s) => String(s).replace(MARKS, '');
// Tramos de una linea: [{ s, it }] (it: cursiva).
export function runsOf(line) {
  line = String(line).replace(VBM, '');
  if (!/[]/.test(line)) return [{ s: line, it: false }];
  const out = [];
  let it = false, cur = '';
  for (const ch of line) {
    if (ch === IT0 || ch === IT1) { if (cur) out.push({ s: cur, it }); cur = ''; it = ch === IT0; } else cur += ch;
  }
  if (cur) out.push({ s: cur, it });
  return out;
}

// ---- Calculo en los textos (estilo SMath) ----
// Solo dentro de una formula ($...$ o $$...$$; la entrada por defecto es una formula), un enunciado por linea:
//  «x:valor» asigna (se dibuja «x:=valor»; tambien se acepta «x:=valor»), «f(x; y):expr» define una funcion, «x:0..1;10» un rango;
//  «expr=» al final pide el valor (se dibuja «expr=valor»; no cuentan «==», «<=», «>=», «!=» ni «:=»);
//  «x:expr=» hace las dos cosas: asigna y muestra el valor (se dibuja «x:=expr=valor»; en una funcion el «=» final no cuenta);
//  `...` entre acentos graves es un literal: se dibuja como formula pero nunca se calcula (`f:RR->RR`). Parte la linea en trozos y cada
//  trozo de codigo entre literales es un enunciado aparte. Un acento grave sin cierre queda tal cual con ⚠.
// El texto plano (lo que va fuera de $...$) se dibuja caracter por caracter: ahi nada se calcula.
// Nombre: letras, numeros y _, con un subindice de texto opcional «var_(texto)».
export const NAME_SRC = "[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*?'*(?:_\\([^(){}\\n]+\\)|_\\{[^{}()\\n]+\\})?(?:\\^\\{[^{}()\\n]+\\})?"; // tambien con primas: «Se'»; el subindice entre llaves, «masa_{total}», es siempre parte del nombre, y el superindice «σ^{2}» tambien (el exponente es ^(2) o ^2)
const DEF_LINE = new RegExp('^(\\s*)(' + NAME_SRC + ')(?:\\(([^()\\n]*)\\))?(\\s*:=?)([\\s\\S]*?)(\\s*)$');
const OUT_LINE = /^(\s*)([\s\S]*?\S)(\s*)=(\s*)$/;
// Un trozo de codigo: { k:'def', pre, name, params, sep, expr, eq, post } | { k:'out', pre, expr, mid, post } | { k:'code', s }.
// eq: en «x:expr=», lo que sigue a la expresion («=» con sus espacios); asigna y ademas muestra el valor.
const EQ_TAIL = /^([\s\S]*?\S)(\s*=)$/;
// «expr==» al final de la linea (y «x:expr==»): el calculo simbolico. «==» dentro de la expresion sigue siendo la igualdad.
const SYM_LINE = /^(\s*)([\s\S]*?\S)(\s*)==(\s*)$/;
const SYM_TAIL = /^([\s\S]*?\S)(\s*==)$/;
// «x:valor'unidad»: el valor (sin unidades) va en esa unidad; si ya trae unidades, se muestra en ella (deben ser de la misma magnitud).
// Tambien en una salida: «F='kN». uq: «'unidad» tal como se escribio. Si lo de antes ya lleva «'» («2'kN+300'N»), no es una cola: son unidades dentro de la expresion.
const OUT_UNIT = /^(\s*)([\s\S]*?\S)(\s*)=(\s*'\s*([^'"`=\s](?:[^'"`=]*[^'"`=\s])?))(\s*)$/;
const UNIT_TAIL = /^([\s\S]*?\S)(\s*'\s*([^'"`=\s](?:[^'"`=]*[^'"`=\s])?))$/;
const unitOk = (u) => { try { parseUnit(u); return true; } catch (e) { return false; } }; // «(250'N)/m» no es «(250» en «N)/m»
// «[a, b, c]:[1, 2, 3]»: asignacion multiple, cada nombre toma su valor en orden (el vector de la derecha, fila o columna, o cualquier expresion
// que de un vector). Es una sola linea del texto (se dibuja y se reescribe tal cual) y, para el calculo, calcStmts la separa en una definicion por
// nombre (pick: cual es y cuantas son; grp: el grupo, para calcular la expresion una sola vez, como en el intercambio «[a, b]:[b, a]»).
const MULTI_LINE = new RegExp('^(\\s*)\\[(\\s*' + NAME_SRC + '(?:\\s*[,;]\\s*' + NAME_SRC + ')+\\s*)\\](\\s*:=?)([\\s\\S]*?)(\\s*)$');
const NAME_ONLY = new RegExp('^' + NAME_SRC + '$');
function multiOf(s) {
  const m = MULTI_LINE.exec(s);
  if (!m || !m[4].trim() || m[4].trim()[0] === ':') return null; // «[a, b]::…» no es una asignacion
  const names = []; // separados por «,» o «;» fuera de parentesis (un nombre puede ser «T_(1,2)»)
  { let dp = 0, cur = ''; for (const c of m[2]) { if (c === '(') dp++; else if (c === ')') dp--; if ((c === ',' || c === ';') && !dp) { names.push(cur.trim()); cur = ''; } else cur += c; } names.push(cur.trim()); }
  if (!names.every((x) => NAME_ONLY.test(x))) return null;
  const d = stmtOf('zzmulti' + m[3] + m[4] + m[5]); // la cola («=», «'unidad») se lee como la de cualquier definicion
  if (d.k !== 'def' || d.params !== undefined || d.formula || d.symq) return null;
  return { ...d, pre: m[1], name: '[' + m[2] + ']', multi: names };
}
function stmtOf(s) {
  const mu = s.trimStart()[0] === '[' ? multiOf(s) : null;
  if (mu) return mu;
  let m = DEF_LINE.exec(s);
  if (m && m[5].trim()) {
    const d = { k: 'def', pre: m[1], name: m[2], params: m[3], sep: m[4], expr: m[5], post: m[6] };
    // «f::expr»: una formula (asignacion simbolica); «f::expr==» la simplifica y muestra el resultado, que pasa a ser la formula
    if (m[4].trim() === ':' && m[5][0] === ':' && m[3] === undefined && m[5].slice(1).trim()) {
      d.sep = m[4] + ':'; d.expr = m[5].slice(1); d.formula = true;
      const fq = SYM_TAIL.exec(d.expr);
      if (fq && !/[<>=!:≤≥≠]$/.test(fq[1])) { d.expr = fq[1]; d.symq = fq[2]; }
      return d;
    }
    const sq = SYM_TAIL.exec(m[5]); // «g(x):deriv(f(x); x)==»: define y muestra el resultado simbolico (en una funcion, su formula pasa a ser ese resultado)
    if (sq && !/[<>=!:≤≥≠]$/.test(sq[1])) { d.expr = sq[1]; d.symq = sq[2]; return d; }
    const e = EQ_TAIL.exec(m[5]); // tambien en una funcion: «f(x):x^2=» define f y muestra f(x) con las variables de ese punto
    if (e && !/[<>=!:≤≥≠]$/.test(e[1])) { d.expr = e[1]; d.eq = e[2]; }
    const u = d.params === undefined ? UNIT_TAIL.exec(d.expr) : null;
    if (u && !u[1].includes("'") && unitOk(u[3])) { d.expr = u[1]; d.uq = u[2]; d.unit = u[3]; }
    return d;
  }
  m = SYM_LINE.exec(s); // «expr==» al final: el resultado simbolico (se dibuja «expr ≡ resultado», ver symbolic.js)
  if (m && !/[<>=!:≤≥≠]$/.test(m[2])) return { k: 'out', sym: true, pre: m[1], expr: m[2], mid: m[3], post: m[4] };
  m = OUT_UNIT.exec(s);
  if (m) return { k: 'out', pre: m[1], expr: m[2], mid: m[3], uq: m[4], unit: m[5], post: m[6] };
  m = OUT_LINE.exec(s);
  if (m && !/[<>=!:≤≥≠]$/.test(m[2])) return { k: 'out', pre: m[1], expr: m[2], mid: m[3], post: m[4] };
  return { k: 'code', s };
}
// Trozos de una linea de formula: literales `...` ({ k:'lit', s, closed }) y codigo (ver stmtOf).
export function calcPieces(line) {
  const out = [];
  let i = 0;
  for (;;) {
    const j = line.indexOf('`', i);
    const code = line.slice(i, j < 0 ? line.length : j);
    if (code) out.push(stmtOf(code));
    if (j < 0) break;
    const k = line.indexOf('`', j + 1);
    if (k < 0) { out.push({ k: 'lit', s: line.slice(j + 1), closed: false }); break; }
    out.push({ k: 'lit', s: line.slice(j + 1, k), closed: true });
    i = k + 1;
  }
  return out;
}
export const pieceSrc = (p) => (p.k === 'lit' ? '`' + p.s + (p.closed ? '`' : '') : p.k === 'code' ? p.s
  : p.k === 'def' ? p.pre + p.name + (p.params !== undefined ? '(' + p.params + ')' : '') + p.sep + p.expr + (p.uq ?? '') + (p.eq ?? '') + (p.symq ?? '') + p.post : p.pre + p.expr + p.mid + (p.sym ? '==' : '=') + (p.uq ?? '') + p.post);
// Filtro rapido: ¿puede llevar enunciados?
export const hasCalc = (s) => typeof s === 'string' && s.includes('$') && /[:=]/.test(s);
// Un texto partido en tramos: { t:'txt', raw } y { t:'math', disp, lines: [[trozo]] }. calcSrc lo vuelve a escribir tal cual.
const PARSED = new Map();
export function calcParse(s) {
  s = String(s ?? '');
  let r = PARSED.get(s);
  if (r) return r;
  r = splitMath(s).map((tk) => {
    if (tk.t === 'txt') return { t: 'txt', raw: tk.raw };
    const ex = [], src0 = tk.src.replace(CONT, (m) => (ex.push(m), CONT_MARK));
    const { src, conts, imp } = joinOpen(src0, ex);
    return { t: 'math', disp: tk.disp, lines: src.split('\n').map(calcPieces), ...(conts.length ? { conts } : {}), ...(imp.size ? { imp } : {}) };
  });
  if (PARSED.size > 2000) PARSED.clear();
  PARSED.set(s, r);
  return r;
}
export const calcSrc = (toks) => toks.map((tk) => (tk.t === 'txt' ? tk.raw : (tk.disp ? '$$' : '$') + contBack(tk, tk.lines.map((l) => l.map(pieceSrc).join('')).join('\n')) + (tk.disp ? '$$' : '$'))).join('');
// Una formula larga sigue en la linea siguiente como en Python: «...» al final de una linea (y, si se quiere, al comienzo de la
// siguiente). Para calcular, las dos lineas son un solo enunciado: el corte se cambia por CONT_MARK (un espacio para el calculo);
// tk.conts guarda los cortes tal como estaban y contBack los devuelve al reescribir o mostrar la formula.
const CONT = /[ \t]*\.\.\.[ \t]*\n[ \t]*(?:\.\.\.)?[ \t]*/g;
export const CONT_MARK = '　';
// show: para dibujar. Un corte dentro de un parentesis o corchete abierto se dibuja como si todo estuviera en una linea; uno con «...»,
// partido como se escribio. Sin show (para reescribir la formula) todos vuelven tal como estaban.
export const contBack = (tk, s, show = false) => { let i = 0; return tk.conts ? s.replace(/　/g, () => { const k = i++; return show && tk.imp?.has(k) ? ' ' : tk.conts[k] ?? ' '; }) : s; };
// Dentro de un parentesis o corchete abierto el salto de linea no termina el enunciado (como en Python): «solve(» / «[2x+17y==23;» /
// «x-y==5]» / «[x; y])=» es un solo enunciado, «solve([2x+17y==23; x-y==5], [x; y])=». El corte (con los espacios de sangria) se cambia
// por CONT_MARK como los de «...»; ex: los cortes con «...» que ya estan en src, en orden. Devuelve { src, conts (todos, en orden), imp
// (indices de conts que son de este tipo) }. Lo que va entre comillas invertidas (literal) no cuenta.
function joinOpen(src, ex) {
  const conts = [], imp = new Set();
  if (!src.includes('\n') || !/[([]/.test(src)) return { src, conts: ex, imp };
  // un programa (seq(, for(, while() se dibuja como se escribio, en varias lineas: sus cortes no van en imp
  let out = '', lit = false, e = 0;
  const open = []; // true: el parentesis abierto es el de un programa
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === CONT_MARK) { conts.push(ex[e++]); out += c; continue; }
    if (c === '`') lit = !lit;
    else if (!lit && (c === '(' || c === '[')) open.push(c === '(' && /(?:^|[^A-Za-z0-9_])(?:seq|for|while)\s*$/i.test(out));
    else if (!lit && (c === ')' || c === ']')) open.pop();
    else if (!lit && c === '\n' && open.length) {
      const a = /[ \t]*$/.exec(out)[0], b = /^[ \t]*/.exec(src.slice(i + 1))[0];
      out = out.slice(0, out.length - a.length) + CONT_MARK;
      if (!open.includes(true)) imp.add(conts.length);
      conts.push(a + '\n' + b);
      i += b.length; continue;
    }
    out += c;
  }
  return { src: out, conts, imp };
}
// El texto como se dibuja si tiene formulas partidas dentro de parentesis o corchetes (ver joinOpen); si no, tal cual.
// «f(t, x):f» con f una formula (f::…, o la de un bloque): «f como funcion de t y x». El cuerpo nombra a la propia funcion, que se
// llamaria a si misma; como en «a:a+1», ese nombre es lo que valia antes: la formula, por su resultado simbolico (x_2 dentro es el
// elemento 2 del x que recibe). Solo el nombre suelto, no una llamada «f(…)» (eso si es recursion).
function selfFormula(name, body, cur) {
  const prev = cur[name];
  if (!prev?.formula || !prev.fn) return body;
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp(`(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_.])${esc}(?![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_(])`, 'g');
  if (!re.test(body)) return body;
  let txt; try { txt = symEval(prev.fn.body, { vars: cur }).text; } catch (e) { return body; } // cargando el motor: se recalcula al llegar
  return body.replace(re, '(' + txt + ')');
}
// Las asignaciones con que empieza un bloque sin firma que se calcula como formula: «B:(…); f:(…); » con los valores que ya tenian sus
// variables antes del bloque (una formula, por su resultado simbolico ya calculado: su programa no se vuelve a ejecutar ahi, porque
// dejaria tambien sus otras variables; un numero o una matriz sin unidades, escritos). '' si ninguna tenia valor.
function blockSeed(names, cur) {
  const num = (x) => (decimalMode() === ',' ? String(x).replace('.', ',') : String(x));
  const lit = (x) => {
    if (x.formula && x.fn) { try { return '(' + symEval(x.fn.body, { vars: cur }).text + ')'; } catch (e) { return null; } } // cargando el motor: se recalcula al llegar
    if (x.fn || x.d || x.im || x.mi || x.str !== undefined || x.strs || x.cells || x.gen) return null; // con unidades, complejos, cadenas: el bloque empieza sin ella
    const m = x.mat || (x.vec ? [x.vec] : null);
    if (m) return m.every((r) => r.every(Number.isFinite)) ? '[' + m.map((r) => r.map(num).join(elemChar() + ' ')).join(rowChar() === ';' ? '; ' : ' | ') + ']' : null;
    return Number.isFinite(x.v) ? num(x.v) : null;
  };
  let out = '';
  for (const n of names || []) { const x = cur[n], l = x ? lit(x) : null; if (l !== null) out += n + ':' + l + '; '; }
  return out;
}
export function showFlat(s) {
  s = String(s ?? '');
  if (!s.includes('$') || !s.includes('\n')) return s;
  const toks = calcParse(s);
  if (!toks.some((tk) => tk.imp)) return s;
  return toks.map((tk) => (tk.t === 'txt' ? tk.raw : (tk.disp ? '$$' : '$') + contBack(tk, tk.lines.map((l) => l.map(pieceSrc).join('')).join('\n'), true) + (tk.disp ? '$$' : '$'))).join('');
}
// Enunciados (asignaciones y salidas) de un texto, en orden.
// Un script («%f(x):» y el programa con sangria, ver script.js) es una sola definicion: la funcion (o la variable) que nombra su firma.
const SCRIPTS = new Map();
// Lo que muestra un script colapsado: su firma, o (un bloque «% # Descripcion») la descripcion en vez de la lista de sus variables y funciones
// Los argumentos de una firma se separan como en el resto de la app: «,» con punto decimal y «;» con coma decimal.
const FSIG = /^(class )?[^\s(,]+\(.*\)$/;
export const shownSig = (p) => (p.block && p.desc) || (decimalMode() === ',' && p.sig && FSIG.test(p.sig) ? p.sig.replace(/,\s*/g, '; ') : p.sig);
export function scriptStmt(s) {
  let r = SCRIPTS.get(s);
  if (!r) {
    const q = parseScript(s);
    if (q.block) { // un bloque sin firma: una definicion por cada variable que crea (el bloque entero y despues esa variable)
      const S = '; ', lib = q.lib && Object.keys(q.lib).length ? { lib: q.lib } : {};
      const defs = q.err ? [{ k: 'def', script: true, block: true, name: '', expr: '0', err: q.err }] : q.names.map((n) => q.lib[n]
        ? { k: 'def', script: true, name: n, params: q.lib[n].fn.params.join(';'), expr: q.lib[n].fn.body, ...lib } // una funcion local del bloque: del dibujo
        : { k: 'def', script: true, block: true, name: n, expr: `seq(${q.body}${S}${n})`, bnames: q.names.filter((x) => !q.lib[x]), ...(q.pasos ? { pasos: q.pasos } : {}), ...lib });
      r = { k: 'def', script: true, block: true, name: '', sig: q.sig, expr: '0', defs, ...(q.desc ? { desc: q.desc } : {}), ...(q.err ? { err: q.err } : {}) };
      if (SCRIPTS.size > 500) SCRIPTS.clear();
      SCRIPTS.set(s, r);
      return r;
    }
    if (q.fvars) noteFvarsFn(q.name);
    r = { k: 'def', script: true, name: q.name || '', sig: q.sig, expr: q.body || '0', ...(q.params ? { params: q.params.join(';') } : {}), ...(q.fvars ? { fvars: q.fvars } : {}), ...(q.lib && Object.keys(q.lib).length ? { lib: q.lib, ...(q.params ? { scope: true } : {}) } : {}), ...(q.err ? { err: q.err } : {}) };
    if (SCRIPTS.size > 500) SCRIPTS.clear();
    SCRIPTS.set(s, r);
  }
  return r;
}
// una asignacion multiple («[a, b]:[1, 2]») cuenta como una definicion por nombre (ver multiOf)
const splitMulti = (p) => { if (!p.multi) return [p]; const grp = {}; return p.multi.map((n, i) => ({ ...p, name: n, multi: undefined, pick: { i, n: p.multi.length, grp } })); };
export const calcStmts = (s) => (isScript(s) ? (scriptStmt(s).defs || [scriptStmt(s)]) : hasCalc(s) ? calcParse(s).flatMap((tk) => (tk.t === 'math' ? tk.lines.flat().filter((p) => p.k === 'def' || p.k === 'out').flatMap(splitMulti) : [])) : []);

// ---- Cambio de indicador decimal (doc.decimal): reescribe las expresiones de un texto de calculo ----
// Un rango «x:0.5..2,10» (punto) o «x:0,5..2;10» (coma) se convierte parte por parte, con el separador de «n» del indicador nuevo; los parametros de una funcion se separan con el separador nuevo.
const convRange = (expr, from, to) => {
  if (!expr.includes('..')) return convertExpr(expr, from, to);
  const p = expr.split('..'), cv = (q) => convertExpr(q, from, to);
  if (p.length === 2) { const q = splitRangeN(p[1], from); return q.length === 2 ? cv(p[0]) + '..' + cv(q[0]) + rangeSep(to) + cv(q[1]) : expr; }
  return p.map(cv).join('..');
};
// Lineas de programa que no son enunciados («if c:», «elif c:», «while c:», «for i in a..b:», «return x», una expresion suelta).
const convCode = (s, from, to) => {
  const m = /^(\s*(?:(?:if|elif|while|return)\s+|for\s+[^\s:]+\s+in\s+)?)(.*?)(:?\s*)$/s.exec(s);
  return m && !s.includes('`') ? m[1] + convRange(m[2], from, to) + m[3] : s;
};
export function convertCalcText(s, from, to) {
  if (!hasCalc(s) || from === to) return s;
  const piece = (p) => (p.k === 'def' ? { ...p, expr: convRange(p.expr, from, to), ...(p.params !== undefined ? { params: p.params.split(from === ',' ? /;/ : /[;,]/).map((q) => q.trim()).join(argChar(to) + ' ') } : {}) }
    : p.k === 'out' ? { ...p, expr: convRange(p.expr, from, to) } : p.k === 'code' ? { ...p, s: convCode(p.s, from, to) } : p);
  return calcSrc(calcParse(s).map((tk) => (tk.t === 'math' ? { ...tk, lines: tk.lines.map((l) => l.map(piece)) } : tk)));
}

// ---- Migracion de la sintaxis anterior (antes de la v2): «x{=valor}» y «[=expr]» ----
const OLD_RE = () => new RegExp('(' + NAME_SRC + ')(?:\\(([^(){}\\n]*)\\))?\\{=([^}]*)\\}|\\[=((?:[^\\[\\]]|\\[[^\\[\\]]*\\])*)\\]', 'g');
const oldStmt = (m) => (m[1] !== undefined ? m[1] + (m[2] !== undefined ? '(' + m[2].trim() + ')' : '') + ':' + m[3].trim() : m[4].trim() + '=');
const litOf = (x) => { // lo que no es enunciado pasa a literal `...` (los espacios de los bordes quedan fuera)
  const a = x.match(/^\s*/)[0], c = x.slice(a.length).trimEnd();
  return c ? a + '`' + c + '`' + x.slice(a.length + c.length) : x;
};
// Lo que precede a una salida vieja: «e = [=e]» ya se escribe «e=», asi que la «e =» de delante sobra (no repetir la expresion).
const dropEcho = (pre, m) => {
  if (m[4] === undefined) return pre;
  const e = m[4].trim(), k = pre.trimEnd();
  const body = k.endsWith('=') ? k.slice(0, -1).trimEnd() : '';
  return e && body.endsWith(e) && !/[\p{L}\p{N}_.]/u.test(body[body.length - e.length - 1] ?? '') ? body.slice(0, body.length - e.length) : pre;
};
// Un texto con la sintaxis anterior, escrito con la nueva: en el texto plano cada definicion o salida pasa a ser una formula («$x:v$», «$e=$»);
// dentro de una formula cada una queda en su sitio y lo demas de esa linea pasa a literal `...` (para que no se calcule). Una linea de formula
// sin nada que migrar que ahora se leeria como enunciado (p. ej. «a:b» o «x=») pasa entera a literal.
export function migrateCalc(s) {
  if (typeof s !== 'string' || !(s.includes('{=') || s.includes('[=') || hasCalc(s))) return s;
  return splitMath(s).map((tk) => {
    if (tk.t === 'txt') {
      const src = tk.raw;
      let res = '', last = 0;
      for (const m of src.matchAll(OLD_RE())) {
        const end = m.index + m[0].length;
        res += dropEcho(src.slice(last, m.index), m) + '$' + oldStmt(m) + '$' + (/\d/.test(src[end] ?? '') ? ' ' : ''); // un digito pegado detras se separa
        last = end;
      }
      return res + src.slice(last);
    }
    const lines = tk.src.split('\n').map((ln) => {
      const ms = [...ln.matchAll(OLD_RE())];
      if (!ms.length) return calcPieces(ln).some((p) => p.k === 'def' || p.k === 'out') ? litOf(ln) : ln;
      let res = '', last = 0;
      for (const m of ms) {
        res += litOf(dropEcho(ln.slice(last, m.index), m)) + oldStmt(m); last = m.index + m[0].length;
      }
      return res + litOf(ln.slice(last));
    });
    return (tk.disp ? '$$' : '$') + lines.join('\n') + (tk.disp ? '$$' : '$');
  }).join('');
}
// Un dibujo anterior a la v2 (sin doc.calc): migra sus textos una sola vez. Devuelve cuantos textos cambiaron.
export const CALC_VERSION = 2;
export function migrateCalcDoc(doc) {
  if (!doc || doc.calc >= CALC_VERSION) return 0;
  let n = 0;
  for (const t of Object.values(doc.texts || {})) { const s = migrateCalc(t.text); if (s !== t.text) { t.text = s; n++; } }
  doc.calc = CALC_VERSION;
  return n;
}

// Rangos (vectores de numeros igualmente espaciados): «x:inicio..fin;n» (n elementos entre inicio y fin, ambos incluidos) y
// «x:inicio..paso..fin» (inicio, inicio+paso, ... sin pasar de fin). Cada parte puede ser una formula.
// Devuelve { kind: 'n'|'step', parts } o null si la definicion no es un rango. Un decimal «1.5» no cuenta como «..».
// El separador de «fin» y «n»: «;» siempre; «,» tambien con punto decimal (la coma, a nivel de la expresion, no es parte de un parentesis ni de un decimal).
export const rangeSep = (m = decimalMode()) => (m === '.' ? ',' : ';');
export function splitRangeN(s, mode = decimalMode()) {
  const out = []; let d = 0, cur = '';
  for (const ch of s) {
    if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
    if (d === 0 && (ch === ';' || (ch === ',' && mode === '.'))) { out.push(cur); cur = ''; } else cur += ch;
  }
  return [...out, cur];
}
// Parte por los «..» de afuera de parentesis, corchetes y llaves (un «A_(2..4,1)» dentro de un indice es un rango de indices, no un rango de numeros).
function splitTopDots(s) {
  const out = []; let d = 0, cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
    if (d === 0 && ch === '.' && s[i + 1] === '.') { out.push(cur); cur = ''; i++; } else cur += ch;
  }
  out.push(cur);
  return out;
}
export function parseRange(src) {
  const s = String(src ?? '');
  if (!s.includes('..')) return null;
  const p = splitTopDots(s);
  if (p.length === 1) return null; // los «..» estan dentro de un parentesis: no es un rango de numeros
  if (p.length === 2) { const q = splitRangeN(p[1]); return q.length === 2 ? { kind: 'n', parts: [p[0], q[0], q[1]] } : { kind: 'bad', parts: [] }; }
  if (p.length === 3) return { kind: 'step', parts: p };
  return { kind: 'bad', parts: [] };
}
export const MAX_RANGE = 10000;
// Elementos del rango; ev evalua cada parte a un numero.
export function rangeValues(rg, ev) {
  if (rg.kind === 'bad') throw new Error(`un rango se escribe inicio..fin${rangeSep(decimalMode() ?? ',')}n o inicio..paso..fin`);
  const [a, b, c] = rg.parts.map(ev);
  const out = [];
  if (rg.kind === 'n') { // a..b;c  ->  c elementos
    if (!Number.isInteger(c) || c < 1) throw new Error('n debe ser un entero de 1 o más');
    if (c > MAX_RANGE) throw new Error(`un rango admite hasta ${MAX_RANGE} elementos`);
    for (let i = 0; i < c; i++) out.push(c === 1 ? a : a + ((b - a) * i) / (c - 1));
    return out;
  }
  const step = b, span = c - a; // a..paso..c
  if (step === 0) { if (span === 0) return [a]; throw new Error('el paso no puede ser 0'); }
  if (span !== 0 && Math.sign(span) !== Math.sign(step)) throw new Error('el paso lleva el sentido contrario al de inicio a fin');
  const n = Math.floor(span / step + 1e-9) + 1;
  if (n > MAX_RANGE) throw new Error(`un rango admite hasta ${MAX_RANGE} elementos`);
  for (let i = 0; i < n; i++) out.push(a + step * i);
  return out;
}

// ---- Orden de lectura y solucion ----
// La pagina se lee en orden: de arriba a abajo y, en una misma fila, de izquierda a derecha; dentro de un texto, linea por linea. Una variable vale lo
// que se le dio en la ultima definicion que se leyo ANTES (arriba o a la izquierda): se puede redefinir, y cada salida o definicion posterior usa
// el valor nuevo. Una variable que aun no se definio no existe (avisa de que se define mas abajo). Como en SMath.
// Los textos se ordenan por su esquina superior izquierda (aproximada: caja segun el punto de insercion, el ancla, la altura y las lineas).
// Las cotas con formula tambien van en la pagina: se leen en el lugar de su etiqueta y ven las variables tal como estaban ahi (probes: [{ id, x, y, len }]).
// Las graficas igual, en su esquina superior izquierda (probes: [{ id, top, left }]). La ventana 3D principal de un modelo tambien: ahi aparecen sus cuerpos.
const ROW_TOL = 0.5; // dos elementos estan en la misma fila si sus bordes superiores difieren menos de esta fraccion de su altura
function readingItems(doc, probes = []) {
  const items = [];
  let n = 0;
  for (const [tid, t] of Object.entries(doc.texts || {})) {
    const s = String(t.text ?? '');
    if (!calcStmts(s).length && !t.lib) continue; // t.lib: una biblioteca insertada (un bloque que da sus definiciones como alias.nombre)
    const P = doc.pts?.[t.pt] || { x: 0, y: 0 }, h = t.h > 0 ? t.h : 1, lines = t.lib ? ['▸ ' + (t.lib.name || '') + ' (' + (t.lib.alias || '') + ')'] : isScript(s) ? (t.open ? s.split('\n') : ['  ' + shownSig(scriptStmt(s)) + '  ']) : showFlat(s).split('\n'); // como se dibuja (una formula partida entre parentesis es una linea; un script colapsado, su firma)
    const hh = lines.length * 1.2 * h, w = Math.max(1, ...lines.map((l) => l.length)) * 0.55 * h, an = t.anchor || 'bl';
    items.push({ tid, t, h, n: n++, top: P.y + { t: 0, m: hh / 2, b: hh }[an[0]], left: P.x - { l: 0, c: w / 2, r: w }[an[1]] });
  }
  const vistas = Object.entries(doc.windows3d || {}).filter(([, v]) => v.main && doc.models3d?.[v.model]);
  if (probes.length || vistas.length) {
    const hs = items.map((i) => i.h).sort((a, b) => a - b), hm = hs.length ? hs[hs.length >> 1] : 1; // una cota pesa como un texto de altura tipica
    // una gráfica da su esquina superior izquierda (top, left); una cota, el centro de su etiqueta (x, y, len)
    for (const p of probes) items.push({ probe: p.id, pname: p.name, h: hm, n: n++, top: p.top ?? p.y + 0.6 * hm, left: p.left ?? p.x - (p.len * 0.55 * hm) / 2 });
    for (const [, v] of vistas) items.push({ m3: v.model, h: hm, n: n++, top: v.y + v.h, left: v.x });
  }
  items.sort((a, b) => b.top - a.top || a.n - b.n);
  const rows = [];
  for (const it of items) {
    const row = rows.at(-1);
    if (row && row[0].top - it.top < ROW_TOL * Math.min(row[0].h, it.h)) row.push(it); else rows.push([it]);
  }
  return rows.flatMap((r) => r.sort((a, b) => a.left - b.left || a.n - b.n));
}
// El lugar de un texto en el orden de lectura: { top, left }. Para pedir «lo que existe aqui» (varsAt) desde su propio campo de edicion;
// top va un pelo por encima para que el texto no se vea a si mismo (lo que define el mismo texto no existe todavia al escribirlo).
export function textReadPos(doc, tid) {
  const it = readingItems(doc).find((i) => i.tid === tid);
  return it ? { top: it.top + 1e-6, left: it.left } : null;
}
// Los textos (con definiciones o salidas) en orden de lectura: [[id, texto]].
export const textOrder = (doc) => readingItems(doc).filter((it) => it.tid).map((it) => [it.tid, it.t]);

// Definiciones, salidas y cotas de toda la pagina, en orden de lectura: [{ kind: 'def'|'out'|'dim', tid, idx, ... }]. idx: lugar de esa clase dentro de su texto.
// «Ejecución manual» (t.manual): el texto no se ejecuta solo, sea lo que sea (un cálculo, una definición, una ecuación con nombre, un script o
// algo que dibuja): no define ni calcula nada y no tiene eventos. Funciona como un interruptor para tener varias versiones de lo mismo (dos
// «ec1::…») y dejar activa la que se quiere. Solo se ejecuta si se pide (▶ en gen.js: withManualRun).
let manualRun = null;
export function withManualRun(tid, fn) { const prev = manualRun; manualRun = tid; try { return fn(); } finally { manualRun = prev; } }
function readingEvents(doc, probes = []) {
  const out = [];
  for (const it of readingItems(doc, probes)) {
    if (it.probe !== undefined) { out.push({ kind: 'dim', id: it.probe, name: it.pname }); continue; }
    if (it.m3) { out.push({ kind: 'm3', m: it.m3, modelo: doc.models3d[it.m3] }); continue; }
    if (it.t.manual && !it.t.ran && !it.t.lib && it.tid !== manualRun) continue; // apagado: ver arriba
    if (it.t.lib) { out.push({ kind: 'lib', tid: it.tid, idx: 0, lib: it.t.lib }); continue; }
    let di = 0, oi = 0;
    for (const p of calcStmts(it.t.text)) {
      if (p.k === 'def') out.push({ kind: 'def', tid: it.tid, idx: di++, name: normName(p.name), expr: p.expr.trim(), params: p.params === undefined ? null : p.params.split(paramSep()).map((q) => normName(q.trim())), ...(p.eq !== undefined && p.params !== undefined ? { eq: true } : {}), ...(p.unit ? { unit: p.unit } : {}), ...(p.script ? { script: true } : {}), ...(p.block ? { block: true, bnames: p.bnames } : {}), ...(p.pasos ? { pasos: p.pasos } : {}), ...(p.lib ? { lib: p.lib } : {}), ...(p.scope ? { scope: true } : {}), ...(p.fvars ? { fvars: p.fvars } : {}), ...(p.err ? { err: p.err } : {}), ...(p.symq ? { sym: true } : {}), ...(p.formula ? { formula: true } : {}), ...(p.pick ? { pick: p.pick } : {}) });
      else out.push({ kind: 'out', tid: it.tid, idx: oi++, expr: p.expr, ...(p.sym ? { sym: true } : {}) });
    }
  }
  return out;
}
// Definiciones de todos los textos, en orden de lectura: [{ tid, idx, name, expr, params }].
export const textDefs = (doc) => readingEvents(doc).filter((e) => e.kind === 'def');

// Estado de las variables de texto, leyendo la pagina en orden. dimVars: variables de las cotas ({ nombre: { v, r } }); dimNames: nombres de TODAS las
// cotas (aunque alguna se excluya de dimVars). Devuelve:
//  vals: { nombre: valor } lo que vale cada variable (o funcion, { fn }) al final de la pagina (lo que ven las cotas)
//  errs: Map(nombre -> motivo) de las definiciones que fallan
//  bad: Set('tid:idx') de las definiciones que no valen (nombre reservado, de una cota, invalido, o que fallan)
//  names: Set con los nombres de las definiciones validas (aunque fallen)
//  defs: las definiciones (en orden de lectura); win: Map(nombre -> su ultima definicion); byName: Map(nombre -> todas sus definiciones)
//  defVal: Map('tid:idx' -> valor que esa definicion dio); outEnv: Map('tid:idx' -> variables que ve esa salida «expr=»)
//  fnEnv: Map('tid:idx' -> variables que ve «f(x):expr=», para mostrar f(x) ahi mismo)
//  dimEnv: Map(id de cota -> variables de texto que ve esa cota en su lugar de la pagina)
// «x:expr'unidad»: si expr no lleva unidades, vale expr en esa unidad; si las lleva, deben ser de la misma magnitud y se muestra en ella (pu, pf: unidad y su factor al SI).
// Si no cuadran, se prueba la unidad como parte de la expresion («L1+3'mm» es L1 + 3 mm). Un vector o una matriz lleva una sola unidad
// para todos sus elementos («v:[1, 2, 3]'mm»).
// El valor que guarda una variable de texto a partir del resultado de evalDef
function valOf(r) {
  const u = { ...(r.dim ? { d: r.dim } : {}), ...(r.pu ? { pu: r.pu, pf: r.pf, ...(r.po ? { po: r.po } : {}) } : {}), ...(r.ab ? { ab: 1 } : {}), ...(r.dl ? { dl: 1 } : {}) };
  return r.str !== undefined ? { str: r.str, ...(r.gen ? { gen: r.gen } : {}) } : r.strs ? { strs: r.strs, ...(r.col ? { col: true } : {}) } : r.cells ? { cells: r.cells } : r.mi ? { mat: r.mat, mi: r.mi, r: false, ...u } : r.mat ? (r.mat.length === 1 ? { vec: r.mat[0], r: false, ...u } : { mat: r.mat, r: false, ...u }) : { v: r.value, r: r.rad, ...(r.gen ? { gen: r.gen } : {}), ...u, ...(r.im ? { im: r.im } : {}) }; // un complejo guarda su parte imaginaria (una matriz compleja, siempre como mat + mi) // un vector fila sigue siendo «vec»; el resto de matrices, «mat»
}
// «[a, b, c]:expr»: el elemento i (de n) del resultado, que debe ser un vector fila o columna de n valores (conserva unidad y complejos).
function pickOf(r, { i, n }) {
  if (r.cells) { // texto, numeros y matrices mezclados («[a, b]:[1, "s"]»): cada celda pasa a su variable con su propio tipo
    const R = r.cells.length, C = r.cells[0].length;
    if (R > 1 && C > 1) throw new Error(`la expresión da una matriz de ${R}×${C}: la asignación múltiple pide un vector fila o columna`);
    const flat = r.cells.flat();
    if (flat.length !== n) throw new Error(`la expresión debe dar ${n} valores (uno por variable) y da ${flat.length}`);
    const c = flat[i];
    if (c.obj !== undefined) { const o = c.obj; return o.m ? { mat: o.m, ...(o.mi ? { mi: o.mi } : {}), value: NaN, rad: false, ...(o.d ? { dim: o.d } : {}) } : o.strs ? { strs: o.strs, ...(o.col ? { col: true } : {}) } : { ...o }; }
    if (c.str !== undefined) return { str: c.str };
    return { value: c.v, rad: !!c.r, ...(c.im ? { im: c.im } : {}), ...(c.d ? { dim: c.d } : {}), ...(c.pu ? { pu: c.pu, pf: c.pf, ...(c.po ? { po: c.po } : {}) } : {}) };
  }
  if (r.strs) {
    const flat = Array.isArray(r.strs[0]) ? r.strs.flat() : r.strs;
    if (flat.length !== n) throw new Error(`la expresión debe dar ${n} valores (uno por variable) y da ${flat.length}`);
    const { strs, col, ...rest } = r;
    return { ...rest, str: flat[i] };
  }
  if (!r.mat) throw new Error(`la expresión debe dar ${n} valores (uno por variable) y da un solo valor`);
  const R = r.mat.length, C = r.mat[0].length;
  if (R > 1 && C > 1) throw new Error(`la expresión da una matriz de ${R}×${C}: la asignación múltiple pide un vector fila o columna`);
  if (R * C !== n) throw new Error(`la expresión debe dar ${n} valores (uno por variable) y da ${R * C}`);
  const { mat, mi, value, im, ...rest } = r;
  return { ...rest, value: mat.flat()[i], ...(mi ? { im: mi.flat()[i] } : {}) };
}
export function evalDef(expr, unit, vars) {
  const all = (s) => evalExpr(s, { vars, allowMat: true, allowCplx: true }); // los textos de calculo aceptan complejos
  if (!unit) return all(expr);
  const chk = (w) => { if (w.str !== undefined || w.strs) throw new Error('una cadena no lleva unidad'); return w; };
  const u = parseUnit(unit);
  let r;
  try { r = chk(all(expr)); } catch (e) {
    try { return finish(all(expr + "'" + unit)); } catch (e2) { throw e; } // «L1+3'mm»: 3 sin unidades no se suma a L1, 3 mm si
  }
  function finish(w) { return w.dim && sameDim(w.dim, u.d) ? { ...w, pu: unit, pf: u.f, ...(u.o ? { po: u.o, ab: 1 } : {}) } : w; }
  const fit = withUnit(r, unit, u);
  if (fit) return fit;
  let w = null;
  try { w = all(expr + "'" + unit); } catch (e) { /* no cuadra de ninguna forma */ }
  if (w && w.dim) return finish(w);
  throw new Error(`da ${unitMsg(r.dim)}, que no se puede expresar en ${unit} (${unitMsg(u.d)})`);
}
// La cola «'unidad» sobre un valor ya calculado: sin unidades, vale el valor en esa unidad; con la misma magnitud, solo dice en que unidad
// mostrarlo; si no cuadra, null.
function withUnit(r, unit, u) {
  const po = u.o ? { po: u.o, ab: 1 } : {}; // °C y °F: el cero de la escala (un valor sin unidades escrito en °C es esa temperatura absoluta)
  if (!r.dim) return r.mat ? { ...r, mat: r.mat.map((row) => row.map((x) => x * u.f + (u.o || 0))), ...(r.mi ? { mi: r.mi.map((row) => row.map((x) => x * u.f)) } : {}), dim: u.d, pu: unit, pf: u.f, ...po } : { value: r.value * u.f + (u.o || 0), ...(r.im ? { im: r.im * u.f } : {}), rad: r.rad || !!u.r, dim: u.d, pu: unit, pf: u.f, ...po };
  return sameDim(r.dim, u.d) ? { ...r, pu: unit, pf: u.f, ...po } : null;
}
// Un rango, con unidades si las llevan sus extremos («0'mm..10'mm;5») o la cola («0..10;5'mm»).
export function evalRangeDef(rg, unit, vars) {
  const dims = [], vec = rangeValues(rg, (s) => { const w = evalExpr(s, { vars }); dims.push(w.dim); return w.value; });
  const ends = rg.kind === 'n' ? [dims[0], dims[1]] : dims; // en «a..b;n», n es un numero sin unidades
  if (rg.kind === 'n' && dims[2]) throw new Error('n (el número de elementos) va sin unidades');
  if (ends.some((d) => !sameDim(d, ends[0]))) throw new Error(`los extremos${rg.kind === 'step' ? ' y el paso' : ''} deben tener las mismas unidades (hay ${ends.map(unitMsg).join(', ')})`);
  const r = { mat: vec.map((x) => [x]), value: NaN, rad: false, dim: ends[0] }; // un vector columna (la convencion del algebra; antes era fila)
  if (!unit) return r;
  const u = parseUnit(unit), fit = withUnit(r, unit, u);
  if (!fit) throw new Error(`da ${unitMsg(r.dim)}, que no se puede expresar en ${unit} (${unitMsg(u.d)})`);
  return fit;
}
// Resultados de leer los textos, por clave (ver textVarState). Varios, no uno: una simulacion o una grafica alternan lecturas con distintos puntos
// de la pagina (las variables de todo el dibujo y las que ve una grafica) y con uno solo cada lectura borraba la anterior.
// Cada dibujo (objeto) tiene los suyos: dos dibujos con los mismos textos pero otras opciones no se confunden.
const memos = new WeakMap(), MEMO_MAX = 6;
const ELEM_COLS = ['pts', 'lines', 'circles', 'arcs', 'ellipses', 'splines', 'texts', 'cons', 'graphs']; // donde viven los elementos con id (p3, l5, c2, a8, e1, s3, t4, k1, g2)
const memoOf = (doc) => memos.get(doc) || memos.set(doc, new Map()).get(doc);
// Para reusar el resultado de leer los textos solo cuentan las cotas y medidas del dibujo que los textos nombran: una simulacion mueve el mecanismo
// en cada paso (cambian p3.x, l2.len…) y, si ningun texto las lee, recalcular todo (un odesolve, por ejemplo) daria lo mismo. Si un texto puede leer
// el dibujo sin nombrar la variable (un elemento por su nombre, eval, str2num, typeof, solve, o generar objetos), se usan todas, como antes.
const DYN_CALL = /\b(?:eval|str2num|typeof|isa|solve|point|line|circle|arc|ellipse|spline|text)\s*\(/;
// «l1», «p3», «c2»…: el id de un elemento del dibujo. Si se da exists, solo cuenta un id que existe en el dibujo: «l1» y «l2» como variables del usuario
// (longitudes de un pendulo…) no leen el dibujo, y sin esto cada paso de una simulacion recalculaba todo, un odesolve incluido (30 fotogramas: 26 s en vez de 0.1 s).
const ID_READ = () => /\b[plcaestgk]\d+\b/g;
export function slimDims(events, dimVars, exists = null) {
  // el texto que se calcula (no los ids de los textos ni sus posiciones): una biblioteca insertada cuenta como lectura que no se ve
  const src = events.map((e) => (e.kind === 'm3' ? e.modelo.steps.flatMap((p) => formulas3d(e.modelo, p)).join(' ') : e.lib ? 'eval(' : [e.expr, e.name, e.params && e.params.join(' '), e.fvars && JSON.stringify(e.fvars), e.bnames && JSON.stringify(e.bnames)].filter(Boolean).join(' '))).join(' ; ');
  if (DYN_CALL.test(src) || (exists ? (src.match(ID_READ()) || []).some(exists) : ID_READ().test(src))) return dimVars;
  const out = {};
  // «ini.x» cuenta si el texto nombra «ini» (aunque sea solo, sin la propiedad: un elemento puede llegar por su nombre a una funcion propia)
  for (const n in dimVars) if (src.includes(n.includes('.') ? n.slice(0, n.indexOf('.')) : n)) out[n] = dimVars[n];
  return out;
}
// Unidades de usuario: una linea de un texto de calculo «1'vuelta:2π'rad», «1.70'm:1'persona» o «1'persona:'persona» (una unidad base
// nueva). Es una igualdad entre dos cantidades con exactamente una unidad nueva, en cualquiera de los dos lados; valen en todo el
// documento (no siguen el orden de lectura) y no aceptan prefijos. No puede redefinir una unidad que ya existe (con o sin prefijo: «mm»).
const UDEF_RE = /^\s*([^:']*?)\s*'\s*([^:']+?)\s*:\s*([^:']*?)\s*'\s*([^:']+?)\s*$/;
export const unitDefOf = (s) => { const m = UDEF_RE.exec(String(s ?? '')); return m ? { lb: m[1], lu: m[2].trim(), rb: m[3], ru: m[4].trim() } : null; };
let UKEY = null;
export const UDEF_ERR = new Map(); // linea de la definicion -> motivo por el que no vale
export function syncUserUnits(doc) {
  const srcs = [];
  for (const t of Object.values(doc?.texts || {})) {
    const x = String(t.text ?? '');
    if (!x.includes("'") || !x.includes(':') || !x.includes('$')) continue;
    for (const tk of calcParse(x)) if (tk.t === 'math') for (const l of tk.lines) for (const p of l) if (p.k === 'code' && unitDefOf(p.s)) srcs.push(p.s.trim());
  }
  const key = srcs.join('\n');
  if (key === UKEY) return;
  const had = UKEY !== null && UKEY !== '';
  UKEY = key; UDEF_ERR.clear(); setUserUnits([]);
  if (!srcs.length) { if (had) PARSED.clear(); return; }
  const known = (u) => { try { parseUnit(u); return true; } catch (e) { return false; } };
  const num = (b) => { const s = b.trim(); if (!s) return 1; const r = evalExpr(s, {}); if (r.dim || !(r.value > 0)) throw new Error(`«${s}» debe ser un número mayor que cero`); return r.value; };
  const ok = [], by = new Map(), dup = new Set();
  let pending = srcs.map((s) => ({ s, ...unitDefOf(s) })), progress = true;
  const done = (d, msg) => { if (msg) UDEF_ERR.set(d.s, msg); pending = pending.filter((x) => x !== d); progress = true; };
  while (progress && pending.length) {
    progress = false;
    for (const d of [...pending]) {
      try {
        if (d.lu === d.ru && !d.rb.trim()) { // «1'persona:'persona»: una unidad base nueva
          if (!UNIT_NAME_RE.test(d.lu)) { done(d, `«${d.lu}» no es un nombre de unidad (letras, _ y números, sin empezar por número)`); continue; }
          if (known(d.lu)) { if (by.has(d.lu)) dup.add(d.lu); done(d, `La unidad «${d.lu}» ya existe`); continue; }
          const u = { name: d.lu, base: true }; addUserUnit(u); ok.push(u); by.set(d.lu, d.s); done(d); continue;
        }
        const kl = known(d.lu), kr = known(d.ru);
        if (kl && kr) { for (const n of [d.lu, d.ru]) if (by.has(n)) dup.add(n); done(d, `«${d.lu}» y «${d.ru}» ya existen: una definición de unidad necesita una unidad nueva`); continue; }
        if (!kl && !kr) continue; // quiza la define otra linea: se reintenta en la siguiente vuelta
        const [n, nb, ou, ob] = kl ? [d.ru, d.rb, d.lu, d.lb] : [d.lu, d.lb, d.ru, d.rb];
        if (!UNIT_NAME_RE.test(n)) { done(d, `«${n}» no es un nombre de unidad (letras, _ y números, sin empezar por número)`); continue; }
        const o = parseUnit(ou), f = (num(ob) * o.f) / num(nb);
        const u = { name: n, f, d: o.d, r: o.r }; addUserUnit(u); ok.push(u); by.set(n, d.s); done(d);
      } catch (e) { done(d, e.message); }
    }
  }
  for (const d of pending) UDEF_ERR.set(d.s, `No conozco «${d.lu}» ni «${d.ru}»: una de las dos unidades debe existir`);
  PARSED.clear(); // como se parte «x:5'kg/persona» depende de las unidades que existen: se vuelve a leer
  if (dup.size) { // definida dos veces: ninguna de las dos vale
    for (const n of dup) for (const s of srcs) { const d = unitDefOf(s); if (d.lu === n || d.ru === n) UDEF_ERR.set(s, `La unidad «${n}» se define más de una vez`); }
    setUserUnits(ok.filter((u) => !dup.has(u.name)));
  }
}
onDocUnits(syncUserUnits);

// «clear(all)=» o «clear(a; b)=» (con punto decimal tambien «clear(a, b)=»): borra variables desde ese punto del orden de lectura: las de
// texto (numeros, vectores, matrices, funciones), y tambien una cota o una medida del dibujo («D1», «l3.len»), que deja de leerse mas abajo
// (sigue gobernando el dibujo). «all» borra todo: variables de texto, cotas y medidas del dibujo.
const GEO_NAME_RE = /^[A-Za-z]+\d+\.[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]\w*$/;
// Devuelve null si la salida no es un clear, o { all } / { names } / { err }.
export function clearCall(expr) {
  const m = /^\s*clear\s*\(([\s\S]*)\)\s*$/i.exec(String(expr ?? ''));
  if (!m) return null;
  if (!m[1].trim()) return { all: true }; // «clear()=», como en MATLAB: lo mismo que clear(all)
  const parts = m[1].split(decimalMode() === ',' ? /;/ : /[;,]/).map((s) => s.trim());
  if (parts.length === 1 && parts[0].toLowerCase() === 'all') return { all: true };
  if (parts.some((q) => !q)) return { err: `clear(…) lleva all o nombres de variables separados por «${argChar() === ',' ? ',' : ';'}»` };
  const bad = parts.find((q) => !TEXT_NAME_RE.test(q) && !GEO_NAME_RE.test(q));
  if (bad !== undefined) return { err: `«${bad}» no es un nombre de variable` };
  return { names: parts.map((q) => (GEO_NAME_RE.test(q) ? q : normName(q))) };
}

// Los argumentos de una llamada, separados por «;» (o por «,» con punto decimal) fuera de parentesis y corchetes.
export function splitArgs(s, bar = false) {
  const out = [];
  let d = 0, from = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') d++;
    else if (c === ')' || c === ']') d--;
    else if (d === 0 && (c === ';' || (bar && c === '|' && decimalMode() === ',') || (c === ',' && decimalMode() !== ',' && !(decimalMode() === null && /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || ''))))) { out.push(s.slice(from, i)); from = i + 1; }
  }
  out.push(s.slice(from));
  return out.map((x) => x.trim());
}
// «solve(ec1; ec2; x; y)=»: resuelve las ecuaciones (las que llevan «==») para las incognitas (los nombres sueltos), que deben estar definidas
// antes con su valor inicial; desde ese punto del orden de lectura valen la solucion. Devuelve null si la salida no es un solve, o
// { eqs, names, vec } / { err }. Dos formas: «solve(ec1; ec2; x; y)=» (una lista) o «solve([ec1; ec2], [x; y])=» (dos vectores; en una pagina
// angosta un sistema grande se lee mejor en columnas; con coma decimal, «solve([ec1 | ec2]; [x | y])=»). La salida de la segunda es un vector columna.
export const wholeBracket = (q) => {
  if (q[0] !== '[' || q[q.length - 1] !== ']') return false;
  let d = 0;
  for (let i = 0; i < q.length; i++) { if (q[i] === '[') d++; else if (q[i] === ']') { d--; if (d === 0 && i < q.length - 1) return false; } }
  return d === 0;
};
export function solveCall(expr) {
  const m = /^\s*solve\s*\(([\s\S]*)\)\s*$/i.exec(String(expr ?? ''));
  if (!m) return null;
  let parts = splitArgs(m[1]), vec = false;
  if (parts.some(wholeBracket)) { // la forma de dos vectores: [ecuaciones], [incognitas]
    const sep = argChar() === ',' ? ',' : ';';
    if (parts.length !== 2 || !parts.every(wholeBracket)) return { err: `solve([ecuaciones]${sep} [incógnitas]) lleva dos vectores: las ecuaciones (con «==») y los nombres de las incógnitas` };
    const [a, b] = parts.map((q) => splitArgs(q.slice(1, -1), true));
    parts = [...a, ...b]; vec = true;
  }
  const eqs = [], names = [];
  for (const q of parts) {
    if (!q) return { err: `solve(…) lleva las ecuaciones (con «==») y los nombres de las incógnitas, separados por «${argChar() === ',' ? ',' : ';'}»` };
    if (splitEq(q)) eqs.push(q);
    else if (TEXT_NAME_RE.test(q)) names.push(normName(q));
    else return { err: `«${q}» no es una ecuación (le falta «==») ni el nombre de una incógnita` };
  }
  if (!eqs.length) return { err: 'solve(…) necesita al menos una ecuación con «==», p. ej. solve(x^2 == 2; x)' };
  if (!names.length) return { err: 'solve(…) necesita el nombre de las incógnitas, p. ej. solve(x^2 == 2; x)' };
  if (new Set(names).size !== names.length) return { err: 'solve(…) nombra una incógnita dos veces' };
  return { eqs, names, vec };
}

// «θ_i:expr»: si el nombre es «base_sub», sub es una variable que vale un entero o un vector de enteros (desde 1) y base no es una cota ni un escalar, la definicion asigna
// en esas posiciones de base. Si base no existe, se crea como una columna del tamano del mayor indice, con las demas posiciones vacias: 0 por defecto, "" si el dibujo lo pide
// (doc.emptyCells). null: es una variable llamada asi, como siempre (tambien si «base_sub» ya existe como variable).
// «T_(1)::expr», «T_(m+1)::expr»: la posicion (un solo indice, la misma regla que «T_(1):valor»: las variables de adentro existen y son
// numeros) si la base no existe o es un vector de formulas; null si es un nombre.
function formulaPos(name, cur, dimVars) {
  const dg = /^([^.]+?)_([1-9]\d*)$/u.exec(name); // «T_1::expr» es lo mismo que «T_(1)::expr» (x_i = x_(i) con i un entero positivo)
  if (dg && !(name in cur) && !(dg[1] in dimVars) && !(cur[dg[1]] && !cur[dg[1]].formula)) return { base: dg[1], p: Number(dg[2]) };
  const par = /^(.+?)_\((.+)\)$/u.exec(name);
  if (!par || (name in cur)) return null;
  const [, base, inner] = par, old = cur[base];
  if (base in dimVars || (old && !old.formula) || /[,;|]/.test(inner)) return null;
  const ids = [...inner.matchAll(/([\p{L}_][\p{L}\p{N}_]*)(\s*\()?/gu)].filter((q) => !q[2]).map((q) => normName(q[1]));
  if (!ids.every((n) => { const v = cur[n]; return !!v && !v.fn && !v.vec && !v.mat && !v.cells && v.str === undefined && Number.isFinite(v.v); })) return null;
  let p; try { p = evalExpr(inner, { vars: cur }).value; } catch (e) { return null; }
  return Number.isInteger(p) && p >= 1 && p <= 10000 ? { base, p } : null;
}
// null si los parentesis cuadran; si no, el motivo («Sobra un «)»», «Falta cerrar un «(»»). No cuenta los de dentro de una cadena.
function parenBalance(s) {
  let d = 0, q = false;
  for (const ch of String(s)) {
    if (ch === '"') q = !q;
    if (q) continue;
    if (ch === '(') d++;
    else if (ch === ')' && --d < 0) return 'sobra un «)»: revisa los paréntesis';
  }
  return d === 1 ? 'falta cerrar un «(»: revisa los paréntesis' : d > 1 ? `faltan por cerrar ${d} «(»: revisa los paréntesis` : null;
}
function indexedDef(name, cur, dimVars, strict = false, digits = false) {
  // «B_(…):expr» con parentesis: se leen las variables de adentro. Si todas existen y son numeros (o no hay ninguna: «B_(1)», «A_(2,3)»), es una
  // posicion de B, como dentro de un programa: «p_(m+1):1» con m:3 es p_(4). Si alguna no existe o no es un numero, es parte del nombre:
  // «masa_(total)» (total no es una variable) es una variable llamada asi. Una llamada a una funcion («cols(…)») no cuenta como variable.
  // Sin parentesis («B_1:expr») sigue siendo una variable con ese nombre.
  const par = /^(.+?)_\((.+)\)$/u.exec(name);
  if (par) {
    const [, base, inner] = par, old = cur[base];
    const ids = [...inner.matchAll(/([\p{L}_][\p{L}\p{N}_]*)(\s*\()?/gu)].filter((q) => !q[2]).map((q) => normName(q[1]));
    const num = (n) => { const v = cur[n]; return !!v && !v.fn && !v.unset && !v.unk && !v.vec && !v.mat && !v.cells && !v.strs && v.str === undefined && !v.im && Number.isFinite(v.v); };
    if ((name in cur) || (base in dimVars)) return null;
    if (!ids.every(num)) {
      // con parentesis es la POSICION: «var_(id)» es el elemento id del vector var, y lo de adentro debe ser un numero ya definido. Si es parte del nombre
      // se escribe «var_{id}». (Las funciones y las bibliotecas insertadas no entran: un nombre con parentesis de una funcion no puede ser un elemento.)
      if (strict) { const bad = ids.find((n) => !num(n)); throw new Error(`con paréntesis es la posición (el elemento ${inner} de ${base}), y «${bad}» no es una variable numérica con valor. Si «${inner}» es parte del nombre, escribe ${base}_{${inner}}`); }
      return null;
    }
    if (old && !(old.vec || old.mat || old.cells || old.strs)) return null; // un escalar o una funcion con ese nombre: «B_(1)» es otra variable
    return { base, at: inner, init: old || { v: NaN, r: false, loc: true, unset: true } };
  }
  // «x_1:4» (cifras sin parentesis) es lo mismo que «x_(1):4»: define el elemento 1 del vector x (x_(i) = x_i con i un entero positivo). Una funcion, un escalar con
  // ese nombre, un nombre con «.» (alias de biblioteca) y una biblioteca no entran (digits: solo las definiciones propias del dibujo).
  const dg = digits ? /^([^.]+?)_([1-9]\d*)$/u.exec(name) : null;
  if (dg) {
    const [, base, i] = dg, old = cur[base];
    if ((name in cur) || (base in dimVars) || (old && !(old.vec || old.mat || old.cells || old.strs))) return null;
    return { base, at: i, init: old || { v: NaN, r: false, loc: true, unset: true } };
  }
  const m = /^(.+)_([\p{L}][\p{L}\p{N}_]*)$/u.exec(name);
  if (!m) return null;
  const [, base, sub] = m, ix = cur[sub], old = cur[base];
  if (!ix || ix.fn || ix.unset || ix.im || ix.mi || ix.d || (name in cur) || (base in dimVars)) return null;
  const list = ix.vec ? ix.vec : ix.mat ? ix.mat.flat() : [ix.v]; // un numero (i:2) o un vector de indices (i:[2,4])
  if (!list.length || (ix.mat && ix.mat.length > 1 && ix.mat[0].length > 1) || !list.every((t) => Number.isInteger(t) && t >= 1)) return null;
  if (old && !(old.vec || old.mat || old.cells || old.strs)) return null; // un escalar o una funcion con ese nombre: «base_sub» es otra variable
  const init = old || { v: NaN, r: false, loc: true, unset: true }; // sin base: se crea como columna, con las demas posiciones vacias (0, o "" si el dibujo lo pide)
  return { base, sub, init };
}
// El calculo de los textos con el rastro de traces(…): la lista de filas queda en st.traces (la del primer calculo, aunque el resultado venga de la memoria).
export function textVarState(doc, dimVars = {}, dimNames = new Set(), probes = []) {
  const sink = [], prev = setTraceSink(sink), rec = genRecord();
  try { const st = textVarStateImpl(doc, dimVars, dimNames, probes); if (!st.traces) st.traces = sink; if (rec && !st.genLog) Object.defineProperty(st, 'genLog', { value: rec.log, enumerable: false }); return st; } finally { setTraceSink(prev); rec?.stop(); }
}
// La clave de la memoria de textVarState serializa los eventos; el de una biblioteca insertada lleva todo su contenido (cientos de definiciones, ~1 MB), y eso
// se repetia en cada calculo (decenas por cada movimiento del raton). El contenido de una biblioteca no cambia por dentro (se reemplaza entero al insertarla o
// actualizarla), asi que basta su huella, calculada una vez por objeto. La ruta y el sha que se anotan despues no cambian lo que se calcula.
const libSigs = new WeakMap();
const libSig = (lib) => {
  let s = libSigs.get(lib);
  if (s === undefined) { const { path, sha, ...rest } = lib, j = JSON.stringify(rest); let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < j.length; i++) { const c = j.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } s = `lib:${j.length}:${(h1 >>> 0).toString(36)}:${(h2 >>> 0).toString(36)}`; libSigs.set(lib, s); }
  return s;
};
const libReplacer = (k, v) => (k === 'lib' && v && typeof v === 'object' && Array.isArray(v.defs) ? libSig(v) : v);
// ¿La fórmula espera una solución? «S_(2).W» y «S.W» esperan a la lista S
export const esperaA = (set, expr) => set.size > 0 && (exprRefs(expr).some((n) => { const b = n.split('.')[0]; return set.has(b) || set.has(indexParts(b)?.base); })
  || [...set].some((n) => new RegExp('(?<![\\p{L}\\p{N}_.}])' + n.replace(/[{}()^]/g, '\\$&') + '(?=\\.|_\\(|_[\\p{L}\\p{N}]+\\.)', 'u').test(String(expr)))); // «S_2.W» no se separa sin conocer S_2
const armado = new Map(); let armadoDe = ''; // lo que ya se armó con la misma hoja (ver yaArmado)
const falla3 = (m) => { throw new Error(m); };
const OBJETO = /^\s*(?:femsolve|FEModel|Mesh)\s*\(/;
function textVarStateImpl(doc, dimVars = {}, dimNames = new Set(), probes = []) {
  setAngleMode(doc);
  const st = { vals: {}, errs: new Map(), bad: new Set(), names: new Set(), defs: [], win: new Map(), byName: new Map(), defVal: new Map(), outEnv: new Map(), fnEnv: new Map(), dimEnv: new Map(), clearRes: new Map(), outRng: new Map(), rngOut: new Map(), cleared: new Set(), dimHide: new Map(), openEnd: new Set(), at: new Map(), solveRes: new Map(), symRes: new Map(), goals: [] };
  const blockSeeds = new Map(), blockCur = new Map(); // tid de un bloque sin firma -> sus asignaciones iniciales (blockSeed) y las variables de antes del bloque
  // los errores de un bloque sin firma, por bloque (tid): el bloque muestra solo lo que fallo en el, no el error de otro bloque mas abajo que
  // asigna la misma variable (st.errs va por nombre). El primero de cada bloque.
  st.blockErrs = new Map(); st.outFailed = new Map();
  const multiMemo = new Map(); // «[a, b]:expr»: el resultado de la expresion (o su error), una vez por asignacion multiple
  const formulaStores = new Map(); // «T_(k)::expr»: los elementos (texto) de cada vector de formulas armado asi, para agregar el siguiente
  st.solicitudes = new Map();
  st.cuerpos = new Map(); // cuerpo 3D -> { m, receta, firma, clave } o { m, error }: lo que se pide al núcleo (ventana3d.js)
  st.ext3d = new Map(); st.croquis = []; st.sinArista = new Set(); // sinArista: los croquis que usan una arista que ya no está
  // modelo -> las variables que ve su ventana; croquis sueltos: { m, id, doc, plano } o { m, id, error }
  st.models = new Map(); // variable que guarda un FEModel(…) (modelo.js) -> las variables que veia su definicion
  const esperandoFem = st.esperandoFem = new Set();
  const failed = new Set(); // nombres cuya definicion mas reciente en el orden de lectura fallo (quedan sin definir)
  const blockErr = (tid, msg) => { if (!st.blockErrs.has(tid)) st.blockErrs.set(tid, msg); };
  const events = readingEvents(doc, probes);
  if (!events.some((e) => e.kind !== 'dim')) return st; // sin definiciones ni salidas: nada que leer
  const evJson = JSON.stringify(events, libReplacer), memo = memoOf(doc);
  // las opciones del dibujo que cambian como se calcula lo mismo (setAngleMode): indicador decimal, tolerancia de ≈, notacion cientifica, sistema de unidades, sintaxis
  const opt = [doc.decimal ?? null, doc.approxTol ?? null, doc.sciAt ?? null, doc.units ?? null, doc.calc ?? null, doc.subs ?? null];
  // La malla puede cambiar aunque ningún texto lea las coordenadas de sus puntos.
  // Esta clave solo decide si hay que volver a comparar el modelo, nunca si hay que resolver.
  const geometriaFem = events.some(e => e.kind === 'def' && (e.pasos || /^\s*femsolve\s*\(/.test(e.expr))) && (enPausaFem() ? 'pausa' : [doc.pts, doc.cons, doc.lines, doc.circles,
    doc.arcs, doc.ellipses, doc.splines, doc.hatches, doc.grps, doc.ctrs, doc.texts]);
  const base0 = JSON.stringify([geometriaFem, evJson, slimDims(events, dimVars, (n) => ELEM_COLS.some((c) => doc[c] && n in doc[c])), [...dimNames], listNames(), angleRad(), emptyIsStr(), opt, unitsVersion(), dataVersion(), symVersion(), events.some((e) => e.kind === 'def' && (e.pasos || hasModelo(e.expr))) ? vecNames(doc) : 0, events.some((e) => e.kind === 'm3') ? [version3d(), doc.salida3d, doc.mmu, doc.cuerpos3d] : 0]), key = Array.isArray(geometriaFem) ? JSON.stringify(estadoFem(doc)) + base0 : base0; // dataVersion: lo que lee rfile; symVersion: cambia al terminar de cargar el motor simbolico
  if (memo.has(key) && (!genActive() || memo.get(key).genLog)) { const hit = memo.get(key); memo.delete(key); memo.set(key, hit); if (genActive()) genReplay(hit.genLog); return hit; } // con el dibujo generado activo, solo vale lo calculado con el (genLog: lo que le pidio al recolector, que se repite)
  // // (se vuelve a poner al final: el que menos se usa sale primero) // las mismas definiciones, posiciones y cotas: el mismo resultado (salvo en la regeneracion, que debe ejecutar las llamadas)
  rngReset(); // rand, randn, randi: la misma secuencia en cada calculo del dibujo (ver expr.js)
  const check = (d) => { // ¿vale la definicion? (motivo si no)
    if (d.err) return `script «${d.name || '…'}»: ${d.err}`; // un script con un error de sintaxis (con su linea)
    if (isReservedName(d.name)) return reservedWhy(d.name);
    if (!(d.script && /^[^.]+\.[^.]+$/.test(d.name) ? d.name.split('.').every((q) => TEXT_NAME_RE.test(q) && !isReservedName(q.replace(/'+$/, ''))) : TEXT_NAME_RE.test(d.name))) return `«${d.name}» no es un nombre válido`; // «Clase.metodo» (%Clase.metodo(self; x):) solo en un script
    const own = nameToId(normName(d.name)); // un punto, grupo o contorno ya se llama asi (names.js): nada comparte nombre
    if (own) return doc.pts?.[own] ? `«${d.name}» ya es el nombre del punto ${own}` : doc.lines?.[own] ? `«${d.name}» ya es el nombre de la línea ${own}` : doc.circles?.[own] ? `«${d.name}» ya es el nombre del círculo ${own}` : doc.arcs?.[own] ? `«${d.name}» ya es el nombre del arco ${own}` : doc.ellipses?.[own] ? `«${d.name}» ya es el nombre de la elipse ${own}` : doc.splines?.[own] ? `«${d.name}» ya es el nombre del spline ${own}` : doc.grps?.[own] ? `«${d.name}» ya es el nombre del grupo ${own}` : doc.hatches?.[own] ? `«${d.name}» ya es el nombre del relleno ${own}` : `«${d.name}» ya es el nombre del contorno ${own}`;
    if (d.params) {
      const ps = d.params, badName = ps.find((q) => !NAME_RE.test(q)), reserved = ps.find((q) => isReservedName(q));
      if (!ps.length || ps.some((q) => !q)) return `«${d.name}(…)»: necesita al menos un parámetro, separados por «;»`;
      if (badName !== undefined) return `«${d.name}(…)»: el parámetro «${badName}» no es un nombre válido`;
      if (new Set(ps).size !== ps.length) return `«${d.name}(…)»: tiene parámetros repetidos`;
      if (ps.indexOf('varargin') >= 0 && ps.indexOf('varargin') !== ps.length - 1) return `«${d.name}(…)»: «varargin» va al final de los parámetros (recibe los valores que sobran)`;
      if (reserved !== undefined) return `«${d.name}(…)»: ${reservedWhy(reserved)}`;
    }
    return null;
  };
  const defs = events.filter((e) => e.kind === 'def');
  for (const d of defs) d.why = check(d);
  // Una variable de texto puede llamarse como una cota si se borra con clear() mas abajo: entre su definicion y el clear el nombre es la
  // variable de texto; antes y despues, la cota. openEnd: variables cuya ultima definicion no se borra (siguen vivas al final).
  // Una cota borrada antes con clear() deja libre su nombre: la variable de texto que se define despues no choca con ella (e.freed).
  const open = new Map(), gone = new Set();
  for (const e of events) {
    if (e.kind === 'def' && !e.why) { e.freed = gone.has(e.name); (open.get(e.name) || open.set(e.name, []).get(e.name)).push(e); }
    else if (e.kind === 'out') { const cl = clearCall(e.expr); if (cl?.all) { open.clear(); for (const q of dimNames) gone.add(q); } else if (cl?.names) for (const n of cl.names) { if (open.has(n)) open.delete(n); else if (dimNames.has(n)) gone.add(n); } }
  }
  for (const [n, es] of open) { st.openEnd.add(n); if (dimNames.has(n)) for (const d of es) if (!d.freed) d.why = `«${n}» ya es el nombre de una cota: para usarlo antes en un texto, bórralo con clear(${n}) más abajo`; }
  for (const d of defs) if (!d.why) st.names.add(d.name);
  const usa3d = events.some((e) => e.kind === 'm3') ? menciones3d(doc) : [];
  for (const e of events) if (e.kind === 'm3') for (const p of cuerpos3d(e.modelo)) for (const n of nombres3d(e.modelo, p, usa3d)) { st.names.add(n); st.byName.set(n, formulasCuerpo(e.modelo, p).map((expr) => ({ name: n, expr }))); } // también antes de calcularla: una cota que lee su volumen no pierde su fórmula al abrir
  st.defs = defs;
  const genKeys = new Map(); // variable -> sus propiedades (p2.x, s1.L…) cuando guarda un objeto que dibuja (ver genProps en expr.js)
  const cur = { ...dimVars }, env = st.vals; // cur: lo que ve una expresion en este punto de la lectura (cotas + variables de texto)
  // Una cota que comparte nombre con una variable de texto (borrada con clear) vuelve a leerse en SU lugar de la pagina, no al borrar la
  // variable; y una cota borrada con clear() antes de su etiqueta, tambien desde ahi (la pagina es una cronologia: la cota «aparece» en su
  // etiqueta). pend = esas cotas, esperando su lugar; dimLater = cotas cuyo lugar aun no se lee.
  const dimLater = new Set(events.filter((e) => e.kind === 'dim' && e.name).map((e) => e.name)), pend = new Set();
  const hid = new Set(); // cotas y medidas del dibujo borradas con clear() hasta este punto: ya no se leen
  const later = st.names; // para avisar «se define mas abajo»
  const libAliases = new Set(events.filter((e) => e.kind === 'lib').map((e) => String(e.lib?.alias || ''))); // bibliotecas insertadas (su alias)
  const hint = (msg) => {
    const m = /No reconozco «(.+?)»/.exec(msg);
    if (m && /^(FEModel|femsolve)$/.test(m[1])) return `«${m[1]}» va solo a la derecha de una definición, en la hoja o en un bloque «%» sin nombre. No va dentro de una función ni de otra fórmula.`;
    if (!m || m[1] in cur) return msg;
    if (pend.has(m[1])) return `«${m[1]}» es una cota que se lee desde el lugar de su etiqueta, más abajo (antes se borró con clear())`;
    if (st.cleared.has(m[1])) return `«${m[1]}» se borró con clear() antes de este punto: vuelve a definirla o quita el clear`;
    if (libAliases.has(m[1])) return [...st.cleared].some((n) => n.startsWith(m[1] + '.')) ? `la biblioteca «${m[1]}» se borró con clear() antes de este punto` : `«${m[1]}» es una biblioteca que está más abajo: en el orden de lectura debe insertarse antes de usarla`;
    return later.has(m[1]) ? `«${m[1]}» se define más abajo o más a la derecha: en el orden de lectura debe definirse antes` : msg;
  };
  // Con muchos casos, cada resultado que llega vuelve a leer la hoja. Lo armado para los demás modelos sirve si nada cambió, y si lo que lee de una solución tampoco: eso se va sumando en «lee».
  if (base0 !== armadoDe) { armado.clear(); armadoDe = base0; }
  let lee = '', reFem = null; const fems = new Set();
  const esFem = (n) => { const b = conIndice(n)?.base; for (const q of [n, b]) if (q && !fems.has(q)) { fems.add(q); reFem = new RegExp('(?<![\\p{L}\\p{N}_.}])(?:' + [...fems].map((x) => x.replace(/[{}()^]/g, '\\$&')).join('|') + ')(?![\\p{L}\\p{N}])', 'gu'); } };
  const usaFem = (expr) => { if (reFem) for (const n of new Set(String(expr ?? '').match(reFem))) lee += n + JSON.stringify(cur[n] ?? null); };
  const yaArmado = (q, f) => { if (!Array.isArray(geometriaFem)) return f(); const k = JSON.stringify([lee, ...q]); let v = armado.get(k); if (!v) armado.set(k, v = f()); return v; };
  // Un bloque que arma o resuelve modelos se despliega aquí: cada paso sale como una definición de la hoja, con lo que valen las variables en ese momento.
  const casos = new Map(); // base -> Map(nombre del elemento -> { ix, val })
  const texto = (e, m) => { const k = e.tid + ':' + e.idx; st.bad.add(k); blockErr(e.tid, m); st.errs.set(e.name || 'bloque', m); };
  const enteros = (s, base) => splitArgs(s).map((q) => { const v = evalExpr(q, { vars: cur }).value; if (!Number.isInteger(v) || v < 1 || v > 1000) throw new Error(`El índice «${q.trim()}» de «${base}» debe ser un entero desde 1.`); return v; });
  const conIndice = (n, contadores) => { const p = indexParts(n); return p && !p.base.endsWith('}') && (n.endsWith(')') || /^\d+$/.test(p.src) || contadores?.has(p.src)) ? p : null; };
  const deLista = (n, contadores) => { const p = conIndice(normName(n.trim()), contadores); return p && casos.has(p.base) ? nombreDe(p.base, enteros(p.src, p.base)) : n.trim(); };
  // Un paso «m_(i; j): FEModel(…)» o «S_(k): femsolve(m_(k))»: la variable es m_{1,2} o S_1, y la lista se rehace con ella
  function* conLista(e, p, contadores) {
    const ix = enteros(p.src, p.base), n = nombreDe(p.base, ix), f = /^\s*femsolve\s*\((.*)\)\s*$/s.exec(e.expr);
    if (ix.length > 2) throw new Error(`«${p.base}» lleva uno o dos índices.`);
    if (p.base in dimVars || (p.base in cur && !cur[p.base].gen?.fem && !cur[p.base].pendienteFem)) throw new Error(`«${p.base}» ya tiene otro valor: usa otro nombre para la lista.`);
    const C = casos.get(p.base) ?? new Map(), otro = C.values().next().value;
    if (otro && otro.ix.length !== ix.length) throw new Error(`«${p.base}» lleva siempre el mismo número de índices.`);
    casos.set(p.base, C);
    const q = { ...e, name: n, ...(f ? { expr: `femsolve(${splitArgs(f[1]).map((x) => deLista(x, contadores)).join('; ')})` } : {}) };
    yield q;
    C.set(n, { ix, val: cur[n], espera: esperandoFem.has(n) });
    for (const o of [cur, env]) { delete o[p.base]; for (const k2 of genKeys.get(p.base) || []) delete o[k2]; }
    genKeys.delete(p.base);
    if ([...C.values()].some((c) => c.espera)) { esperandoFem.add(p.base); cur[p.base] = env[p.base] = { str: '…', pendienteFem: true }; return; }
    esperandoFem.delete(p.base);
    if (![...C.values()].some((c) => c.val?.gen)) return;
    const L = listaDe(C), ks = [p.base]; cur[p.base] = env[p.base] = L; st.names.add(p.base);
    for (const [a, v] of Object.entries(L.gen.f)) { const k2 = p.base + '.' + a; cur[k2] = env[k2] = v; ks.push(k2); }
    genKeys.set(p.base, ks.slice(1));
  }
  const MAX_SOL = 100, MAX_PASOS = 5000;
  function* corre(e) {
    let n = 0, sol = 0; const contadores = new Set();
    const en = (p, m) => Object.assign(new Error(`línea ${p.n}: ${m}`), { linea: true });
    function* sigue(pasos) {
      for (const p of pasos) {
        try {
          if (++n > MAX_PASOS) throw en(p, `el bloque pasó de ${MAX_PASOS} pasos y se detuvo.`);
          if (p.t === 'no') throw en(p, `«${p.s}» no va en un bloque que arma modelos: usa for, if y asignaciones, y deja lo demás en otro bloque.`);
          if (p.t !== ':') for (const x of [p.en, ...(p.ramas ?? []).map((q) => q.si)]) usaFem(x);
          if (p.t === 'if') { const a = p.ramas.find((q) => q.si === null || evalExpr(q.si, { vars: cur }).value); if (a) yield* sigue(a.pasos); continue; }
          if (p.t === 'for') {
            const vuelta = (q, fin) => valOf(evalDef(`seq(zzn:0; for(${p.v}; ${p.en}; seq(${q})); ${fin})`, undefined, cur)); // el rango, con las reglas de for
            if (!vuelta('zzn:zzn+1', 'zzn').v) continue;
            const x = vuelta(`zzn:zzn+1; zzl_(zzn):${p.v}`, 'zzl'), l = x.vec ?? x.mat?.flat() ?? [x.v]; if (x.strs || x.str !== undefined) throw new Error('El for de un bloque que arma modelos recorre números.');
            const tenia = Object.hasOwn(cur, p.v), antes = cur[p.v]; contadores.add(p.v);
            try { for (const v of l) { cur[p.v] = { v, r: false, ...(x.d ? { d: x.d } : {}) }; yield* sigue(p.pasos); } }
            finally { if (tenia) cur[p.v] = antes; else delete cur[p.v]; contadores.delete(p.v); }
            continue;
          }
          const f = p.e.startsWith(':'), q = { kind: 'def', tid: e.tid, idx: `${e.idx}b${n}`, name: p.v, expr: f ? p.e.slice(1).trim() : p.e, params: null, ...(f ? { formula: true } : {}) };
          if (/^femsolve\s*\(/.test(q.expr) && ++sol > MAX_SOL) throw en(p, `el bloque pide más de ${MAX_SOL} soluciones. Divídelo o usa menos casos.`);
          const ip = OBJETO.test(q.expr) ? conIndice(q.name, contadores) : null;
          if (ip) yield* conLista(q, ip, contadores);
          else { q.why = check(q) ?? (contadores.has(q.name) ? `«${q.name}» es el contador de un for: usa otro nombre.` : null); if (!q.why && dimNames.has(q.name) && !gone.has(q.name)) q.why = `«${q.name}» ya es el nombre de una cota: usa otro nombre en el bloque.`; yield q; }
          const k = q.tid + ':' + q.idx; if (!st.bad.has(k) || st.esperaFem?.has(k)) continue;
          st.femIncompleto = true;
          const m = `línea ${p.n}: ${[...st.errs].findLast(([a]) => a === q.name || (ip && a.startsWith(ip.base + '_')))?.[1] ?? 'no se pudo calcular'}`;
          if (!q.expr.startsWith('femsolve')) throw Object.assign(new Error(m), { linea: true }); // un dato malo detiene el bloque
          blockErr(e.tid, m); // un caso que no se resuelve no detiene los demás
        } catch (err) { throw err.linea ? err : en(p, hint(err.message)); }
      }
    }
    yield* sigue(e.pasos);
  }
  function* despliega() {
    const hechos = new Set(), malos = new Set();
    for (const e of events) {
      if (e.kind === 'def' && e.pasos && !e.why) {
        if (!hechos.has(e.tid)) {
          hechos.add(e.tid);
          const del = events.filter((q) => q.tid === e.tid && q.kind === 'def'), mal = del.find((q) => q.why);
          for (const q of del) if (q.params && !q.why) { hechos.add(q); yield q; } // las funciones del bloque, antes que sus pasos
          try { if (!mal) yield* corre(e); else malos.add(e.tid); } catch (err) { malos.add(e.tid); texto(e, err.message); }
          if (malos.has(e.tid)) st.femIncompleto = true;
        }
        const k = e.tid + ':' + e.idx, v = cur[e.name]; st.at.set(k, { live: new Set(Object.keys(env)), expr: e.expr });
        if (v && !malos.has(e.tid)) st.defVal.set(k, v); else if (esperandoFem.has(e.name)) (st.esperaFem ??= new Set()).add(k); else st.bad.add(k);
        continue;
      }
      if (hechos.has(e)) continue;
      const ip = e.kind === 'def' && !e.why && !e.script && !e.params && OBJETO.test(e.expr) ? conIndice(e.name) : null; // «S_(2):femsolve(m_(2))» en la hoja, que es lo mismo que «S_2:femsolve(m_2)»
      if (ip && (e.name.endsWith(')') || !(ip.base in dimVars || (ip.base in cur && !cur[ip.base].gen?.fem && !cur[ip.base].pendienteFem)))) { try { yield* conLista(e, ip); } catch (err) { yield { ...e, why: hint(err.message) }; } } else yield e;
    }
  }
  // Los cuerpos de un modelo 3D, en el lugar de su ventana principal. El sólido llega después: mientras tanto esperan, como un femsolve
  const leeCuerpos = ({ m, modelo }) => {
    st.ext3d.set(m, { ...cur }); // lo que ven sus croquis
    for (const s of modelo.steps ?? []) if (s.type === 'sketch') try { if (conAristas(doc, modelo, s, cur).malas) st.sinArista.add(`${m} ${s.id}`); } catch (err) { /* lo dice la pieza o el croquis */ }
    for (const s of sueltos3d(modelo)) { let c; try { c = croquis3d(doc, modelo, s, cur); } catch (err) { c = { id: s.id, error: hint(err.message) }; } st.croquis.push({ m, ...c }); }
    for (const paso of cuerpos3d(modelo)) {
      const n = paso.body, partes = partes3d(modelo, paso);
      for (const k of genKeys.get(n) ?? []) { delete env[k]; delete cur[k]; } genKeys.delete(n);
      let val = null;
      try {
        const mal = check({ name: n }) ?? (st.cuerpos.has(n) ? `Ya hay otro cuerpo llamado «${n}».` : n in dimVars && !hid.has(n) ? `«${n}» ya es el nombre de una cota.` : null); if (mal) falla3(mal);
        if (doc.cuerpos3d) val = doc.cuerpos3d[n] ? valor3d(doc, doc.cuerpos3d[n], partes, autos3d(modelo, n, usa3d, doc.cuerpos3d[n])) : { str: '…', pendienteFem: true }; // la copia de un worker: sin solver, las piezas vienen medidas
        else {
          const receta = receta3d(doc, modelo, n, cur), clave = firmaDe(receta), firma = firma3d(clave), s = salida3d(doc, firma);
          st.cuerpos.set(n, { m, receta, firma, clave });
          if (s) val = valor3d(doc, s, partes, autos3d(modelo, n, usa3d, s)); else if (fallo3d(firma)) falla3(fallo3d(firma)); else val = { str: '…', pendienteFem: true };
        }
      } catch (err) { // la pieza puede depender de un femsolve o de otro cuerpo que todavía no llega
        const espera = esperandoFem.size > 0 && cuerpos3d(modelo).some((p) => p.body === n && formulasCuerpo(modelo, p).some((f) => esperaA(esperandoFem, f)));
        if (!st.cuerpos.get(n)?.receta) { if (!st.cuerpos.has(n)) st.cuerpos.set(n, { m, espera, error: hint(err.message) }); }
        if (espera) val = { str: '…', pendienteFem: true }; else { st.errs.set(n, `«${n}»: ${hint(err.message)}`); failed.add(n); delete env[n]; delete cur[n]; }
      }
      if (!val) { esperandoFem.delete(n); continue; }
      failed.delete(n); st.errs.delete(n); cur[n] = env[n] = val;
      if (val.pendienteFem) esperandoFem.add(n); else esperandoFem.delete(n);
      const pon = (pre, gen) => Object.entries(genProps(gen)).flatMap(([p, v]) => { const k = `${pre}.${p}`; cur[k] = env[k] = v; return [k, ...(v.gen ? pon(k, v.gen) : [])]; }); // Pieza.Tejido y Pieza.Tejido.area
      genKeys.set(n, pon(n, val.gen));
    }
  };
  for (const e of despliega()) {
    const k = e.tid + ':' + e.idx;
    if (e.kind !== 'def' || !/^\s*femsolve/.test(e.expr)) usaFem(e.expr);
    if (e.kind === 'dim') {
      if (e.name) { dimLater.delete(e.name); if (pend.delete(e.name) && !hid.has(e.name) && !(e.name in env)) cur[e.name] = dimVars[e.name]; } // llego el lugar de la cota: vuelve a leerse
      st.dimEnv.set(e.id, { ...env }); st.dimHide.set(e.id, new Set([...hid, ...pend])); continue;
    } // una cota ve las variables de texto de este punto de la lectura
    if (e.kind === 'm3') { leeCuerpos(e); continue; }
    genAt(e.tid); // regeneracion del dibujo: lo que pidan point/line/circle en este enunciado es de este texto
    const drop = (n) => { (dimLater.has(n) ? pend : hid).add(n); delete cur[n]; st.cleared.add(n); };
    const dropGen = (n) => { for (const k2 of genKeys.get(n) || []) { delete env[k2]; if (k2 in dimVars) cur[k2] = dimVars[k2]; else delete cur[k2]; } genKeys.delete(n); }; // al redefinirla o borrarla, sus propiedades se van (vuelven las de la geometria con ese nombre, si hay)
    const back = (n) => { dropGen(n); delete env[n]; if (n in dimVars && !hid.has(n) && !dimLater.has(n)) cur[n] = dimVars[n]; else { delete cur[n]; if (n in dimVars && !hid.has(n)) pend.add(n); } };
    if (e.kind === 'lib') { // biblioteca insertada: sus definiciones valen desde aqui como alias.nombre, atadas a sus propios nombres (qualify.js)
      const L = e.lib, A = String(L.alias || ''), qs = qualifyLib(L, A);
      for (const [di, d] of (L.defs || []).entries()) {
        const key = A + '.' + d.name, q = qs[di];
        let val = null;
        if (d.fvars) noteFvarsFn(d.name);
        if (d.params) val = { fn: { params: d.params, ...(d.fvars ? { fvars: d.fvars } : {}), body: q.expr, ...(q.lib ? { lib: q.lib, ...(d.scope ? { scope: true } : {}) } : {}) } };
        else {
          try { val = valOf(evalDef(q.expr, d.unit, q.lib ? { ...cur, ...q.lib } : cur)); }
          catch (err) { st.errs.set(key, `«${key}»: ${hint(err.message)}`); }
        }
        if (val) { cur[key] = val; env[key] = val; } else delete cur[key];
      }
      continue;
    }
    if (e.kind === 'out' || e.kind === 'def') st.at.set(k, { live: new Set(Object.keys(env)), expr: e.expr });
    if (e.kind === 'out') {
      st.outEnv.set(k, { ...cur });
      if (e.sym) { if (failed.size) st.outFailed.set(k, new Set(failed)); continue; } // las variables cuya ultima definicion (antes de aqui) fallo: «f==» no las toma como letras libres // «expr==»: solo muestra (lo calcula symbolic.js al dibujar el texto, con estas variables); no asigna nada
      if (genActive() && GEN_RE.test(e.expr)) { try { genAsg('_o' + e.idx); evalExpr(e.expr, { vars: cur, allowMat: true, allowCplx: true }); } catch (err) { (st.genBad ||= new Set()).add(e.tid); st.errs.set('gen:' + k, hint(err.message)); } } // una salida «line(a; b)=» tambien dibuja
      st.outRng.set(k, rngMix(rngState(), st.outRng.size)); // rand en una salida: siempre la misma tirada, distinta de la de otra salida
      if (/(?:^|[^A-Za-z0-9_.])rng\s*\(/.test(e.expr)) { try { st.rngOut.set(k, evalExpr(e.expr, { vars: cur, allowMat: true, allowCplx: true })); } catch (err) { /* el error se ve en la salida */ } } // «rng(7)=»: cambia la secuencia desde aqui; la salida muestra ESTE resultado (con «shuffle», la semilla que se uso)
      const cl = clearCall(e.expr);
      if (cl) { // clear: 1 si todas las que nombra existian aqui (las que existian se borran), 0 si alguna no
        let res;
        if (cl.err) res = { err: cl.err };
        else if (cl.all) { // todo: las cotas y medidas del dibujo (dejan de leerse; siguen gobernando el dibujo) y las variables de texto
          for (const n of Object.keys(dimVars)) if (!hid.has(n) && !pend.has(n)) drop(n); // lo que ya existe; una cota con la etiqueta mas abajo vuelve en su lugar
          for (const n of Object.keys(cur)) { delete env[n]; delete cur[n]; st.cleared.add(n); }
          res = { v: 1 };
        }
        else { // una variable de texto con ese nombre se borra primero; si no hay (o ya se borro), la cota o medida del dibujo del mismo nombre
          let all = true;
          for (const n of cl.names) {
            if (n in env) { back(n); st.cleared.add(n); }
            else if (n in dimVars && !hid.has(n) && !pend.has(n)) drop(n);
            else all = false;
          }
          res = { v: all ? 1 : 0 };
        }
        st.clearRes.set(k, res);
      }
      const sv = !cl && solveCall(e.expr);
      if (sv) { // solve: las incognitas valen la solucion desde aqui (su unidad y su marca de radianes son las del valor inicial)
        let res;
        try {
          if (sv.err) throw new Error(sv.err);
          const dimU = sv.names.filter((n) => !(n in env) && n in dimVars && !hid.has(n) && !pend.has(n));
          if (dimU.length) { // incognitas que son cotas: una meta para el dibujo (la resuelve settle, en params.js, moviendo esas cotas)
            if (dimU.length !== sv.names.length) throw new Error('las incógnitas son todas cotas o todas variables de texto, no mezcladas');
            st.goals.push({ k, eqs: sv.eqs, names: sv.names });
            const calc = (s, vv) => { const r = evalExpr(s, { vars: vv, allowMat: true }); if (r.mat) throw new Error(`«${s.trim()}» da un vector o una matriz: cada ecuación es entre números`); return r; };
            const bad = eqResiduals(sv.eqs, calc)(cur).findIndex((q) => !(Math.abs(q.r) <= GOAL_TOL * q.c || Math.abs(q.r) < 1e-12));
            if (bad >= 0) throw new Error(`la ecuación ${bad + 1} no se cumple en el dibujo (¿no hay una solución cerca de las cotas actuales?)`);
            res = { vec: sv.vec, vals: sv.names.map((n) => ({ name: n, val: dimVars[n] })) };
            st.solveRes.set(k, res);
            continue;
          }
          const us = sv.names.map((n) => {
            const x = env[n];
            if (!x) throw new Error(`define «${n}» antes del solve, con su valor inicial (p. ej. ${n}:1)`);
            if (x.fn || x.vec || x.mat) throw new Error(`«${n}» debe ser un número (el valor inicial), no una función, un vector ni una matriz`);
            if (x.im) throw new Error(`«${n}» es un número complejo: solve resuelve ecuaciones reales`);
            if (x.str !== undefined || x.strs) throw new Error(`«${n}» es una cadena: las incógnitas de solve son números`);
            return { name: n, v: x.v, r: !!x.r, d: x.d };
          });
          const calc = (s, vv) => { const r = evalExpr(s, { vars: vv, allowMat: true }); if (r.mat) throw new Error(`«${s.trim()}» da un vector o una matriz: cada ecuación es entre números`); return r; };
          const xs = solveEqs(us, sv.eqs, calc, cur);
          res = { vec: sv.vec, vals: us.map((u, i) => { const old = env[u.name], val = { ...old, v: xs[i] }; cur[u.name] = val; env[u.name] = val; return { name: u.name, val }; }) };
          for (const u of us) (st.byName.get(u.name) || st.byName.set(u.name, []).get(u.name)).push({ name: u.name, expr: sv.eqs.map((q) => { const [a, b] = splitEq(q); return `(${a})-(${b})`; }).join('+') }); // dependencias: lo que leen las ecuaciones
        } catch (err) { res = { err: err.message }; st.errs.set('solve(' + sv.names?.join(', ') + ')', `solve(…): ${hint(err.message)}`); }
        st.solveRes.set(k, res);
      }
      continue;
    }
    if (e.why) { st.bad.add(k); st.errs.set(e.name, e.why); if (e.block) blockErr(e.tid, e.why); failed.add(e.name); continue; }
    st.win.set(e.name, e);
    (st.byName.get(e.name) || st.byName.set(e.name, []).get(e.name)).push(e);
    let val = null, ixfull = null, ixbase = null, exps = []; // exps: lo que eval(texto; 1) dejo para esta definicion
    if (e.block && !blockSeeds.has(e.tid)) { blockSeeds.set(e.tid, blockSeed(e.bnames, cur)); blockCur.set(e.tid, { ...cur }); } // una vez por bloque, antes de su primera variable: lo que valia ANTES del bloque
    // cada variable de un bloque vuelve a ejecutar el bloque: siempre con las variables de antes del bloque, no con las que ya cambio una
    // variable anterior del mismo bloque (si no, «x:horzcat(x, …)» agregaba una columna de mas por cada variable que venia antes)
    const ecur = e.block ? blockCur.get(e.tid) : cur;
    // «x:expr==» / «g(x):expr==»: el resultado simbolico se muestra; en una funcion, ademas, es su formula (exacta y mas rapida: «g(x):deriv(f(x); x)==»
    // deriva una vez y no en cada llamada). Mientras el motor carga, la funcion usa la formula escrita (deriv numerica).
    let symBody = null;
    if (e.sym) {
      try { const r = symEval(e.expr, { vars: e.params ? { ...cur, ...Object.fromEntries(e.params.map((q) => [q, cur[q] && !cur[q].fn ? cur[q] : { v: NaN, r: false, unk: true }])) } : cur }); symBody = r.text; st.symRes.set(k, { text: r.text }); }
      catch (err) { st.symRes.set(k, err.pending ? { pending: true } : { err: err.message }); if (!err.pending) st.errs.set('sym:' + k, `«${e.name}»: ${err.message}`); }
    }
    if (e.formula) {
      val = { fn: { params: [], body: symBody || e.expr }, formula: true }; // «f::expr»: la formula (con «==», ya simplificada); se calcula al usarla
      // «T_(1)::expr»: con una posicion entre parentesis (la regla de «T_(1):valor»), es el elemento 1 de la formula T (un vector de formulas),
      // no una variable llamada «T_(1)»: un bloque que despues usa T_(k) la encuentra (HermitePolynomials, como SylvesterFormula con «:»)
      const pf = formulaPos(e.name, cur, dimVars);
      if (pf) {
        const prev = formulaStores.get(pf.base), els = prev && prev.obj === cur[pf.base] ? [...prev.els] : [];
        while (els.length < pf.p) els.push('0');
        els[pf.p - 1] = '(' + (symBody || e.expr) + ')';
        ixfull = { fn: { params: [], body: '[' + els.join(rowChar() === ';' ? '; ' : ' | ') + ']' }, formula: true }; ixbase = pf.base;
        formulaStores.set(pf.base, { obj: ixfull, els });
      }
    }
    else if (e.params) val = { fn: { params: e.params, ...(e.fvars ? { fvars: e.fvars } : {}), body: selfFormula(e.name, (symBody && e.params) ? symBody : e.expr, cur), ...(e.lib ? { lib: e.lib, ...(e.scope ? { scope: true } : {}) } : {}) } }; // una funcion no se calcula: se calcula al llamarla (con las variables de ese punto)
    else {
      try {
        const llamada = !e.script && !e.pick && !e.unit && !('femsolve' in cur) && /^femsolve\s*\(\s*((?:[^(){}\s;,]|\{[^{}]*\})+)\s*(?:[;,]\s*((?:[^(){}\s;,]|\{[^{}]*\})+)\s*)?\)$/.exec(e.expr.trim());
        let solucion;
        if (llamada) {
          esFem(e.name);
          const modelo = normName(llamada[1]);
          const malla = llamada[2] && cur[normName(llamada[2])]?.gen;
          if (llamada[2] && malla?.cls !== 'Mesh') throw Error('El segundo argumento de femsolve debe ser una malla definida con Mesh.');
          if (!isModelo(cur[modelo])) throw Error('femsolve necesita un FEModel definido antes en el dibujo.');
          if (!st.models.has(modelo)) throw Error('Usa el nombre de la definición de FEModel.');
          st.antesFem ??= new Map(st.errs); // los errores de lo que va antes: los únicos que importan para armar el modelo
          const previa = ultimaFem.lee(doc, e.name);
          if (previa) { st.solicitudes.set(firmaFem(previa.datos), previa.datos); solucion = previa.solucion; }
          else {
            const datos = yaArmado(['s', k, modelo, llamada[2]], () => compilarFem(doc, modelo, cur[modelo].gen.arg, st.models.get(modelo), undefined, undefined, malla?.reglas));
            if (!haySalidaFem(datos)) throw Error('Pide un valor o un mapa compatible en FEModel.');
            const choca = datos.resultados.find((r) => PROPIOS.includes(r.clave)); if (choca) throw Error(`El resultado «${choca.clave}» se llama como un atributo de femsolve: cámbiale el nombre.`);
            const firma = firmaFem(datos);
            st.solicitudes.set(firma, datos);
            try { solucion = leerFem(datos, salidaDe(doc, firma)); }
            catch { /* salida incompleta: volver a resolver */ }
            if (!solucion) {
              if (!conMotor()) throw Error('Esta versión de A-CAD no trae el motor de Gmsh y GetDP. Exporta el modelo con Archivo → Exportar → ONELAB.');
              const fallo = falloFem(doc, firma);
              solucion = fallo
                ? resultadoFem(0, { error: { str: fallo } })
                : { str: '…', pendienteFem: true };
            }
            ultimaFem.pone(doc, e.name, { datos, solucion });
          }
        }
        const mo = solucion || (e.script || e.pick || e.unit ? null : hasModelo(e.expr) ? yaArmado(['m', k, e.name, e.expr], () => modelDef(doc, e.expr, cur, failed, e.name)) : modelDef(doc, e.expr, cur, failed, e.name)); // UnknownFun(…), TestFun(…) y FEModel(…): reciben nombres y formulas sin calcularlos
        const rg = e.script || mo ? null : parseRange(e.expr); // un script puede llevar «1..n» de un for: no es un rango
        genAsg(e.name); takeMembers(); takeExports(); // descartan los de una llamada anterior
        const evalOne = () => (rg ? evalRangeDef(rg, e.unit, cur) : evalDef(e.expr, e.unit, e.lib ? { ...ecur, ...e.lib } : ecur)); // las funciones locales de un script
        let r;
        if (mo) { if (isModelo(mo)) st.models.set(e.name, { ...cur }); }
        else if (e.pick) { // «[a, b]:expr»: la expresion se calcula una sola vez, con lo que valian las variables ANTES de asignar (así «[a, b]:[b, a]» las intercambia); cada nombre toma su elemento
          let c = multiMemo.get(e.pick.grp);
          if (!c) { try { c = { r: evalOne() }; } catch (err) { c = { err }; } multiMemo.set(e.pick.grp, c); }
          if (c.err) throw c.err;
          r = pickOf(c.r, e.pick);
        } else r = evalOne();
        val = mo || valOf(r);
        exps = takeExports(); // eval(texto; 1): sus variables valen desde aqui, como miembros de esta (ver el enlace mas abajo)
        for (const [n] of exps) { const bad = n === e.name ? 'es la misma variable que se define' : check({ name: n }); if (bad) throw new Error(`eval(…; 1): «${n}»: ${bad}`); }
        if (!e.script && !rg && !mo) { // «θ_i:expr» con i un vector de indices: asigna en esas posiciones de θ (que se crea, con «""» en las demas, si no existia)
          const ixd = indexedDef(e.name, cur, dimVars, !e.lib && !e.params && !doc.lib?.on, !e.lib && !e.params && !doc.lib?.on);
          if (ixd) ixfull = valOf(evalExpr('seq(' + ixd.base + '_(' + (ixd.at ?? 'zzix') + '):zzrhs; ' + ixd.base + ')', { vars: { ...cur, [ixd.base]: ixd.init, ...(ixd.at ? {} : { zzix: cur[ixd.sub] }), zzrhs: val }, allowMat: true, allowCplx: true })), ixbase = ixd.base;
        }
      } catch (err) {
        if (err.at) { // un modelo que falla por una de sus formulas («c2::u(D) == 0»): el ⚠ tambien va en ella, con el motivo
          const c = st.byName.get(err.at)?.at(-1);
          if (c) st.bad.add(c.tid + ':' + c.idx);
          st.errs.set(err.at, `«${err.at}»: ${hint(err.message)}`);
          err = new Error(`hay que corregir «${err.at}»`);
        } else if (!e.script && !e.block) { const h = modelHint(e.name, e.expr, cur); if (h) err = new Error(h); }
        // un bloque sin firma que con numeros no se puede (deriva una formula «f::…», usa x_k como simbolo): la variable queda como
        // formula (el bloque, que se ejecuta de forma simbolica donde se usa), si el calculo simbolico lo acepta o todavia esta cargando
        // Como un script, el bloque sigue con lo que ya valian las variables que asigna (un segundo bloque que agrega «B_(n+1)» no
        // empieza B de cero): sus valores de antes entran al comienzo del programa. Sin esto, «B» dentro de su propia formula era ella misma.
        let asFormula = false, body = e.expr, why = err.message;
        const bal = parenBalance(e.expr); // un parentesis de mas o de menos: ese es el motivo (antes lo escondia un error del calculo, «deriv: x no tiene valor…», o un «Sobra ;» del programa)
        if (bal) why = bal;
        if (e.block && !bal) {
          const seed = blockSeeds.get(e.tid);
          if (seed) body = body.replace(/^seq\(/, 'seq(' + seed);
          // si con numeros fallo porque un nombre no existe, puede ser un simbolo (x_(1) en una formula) o un nombre mal escrito (To por T):
          // no se sabe cual, asi que si tampoco se puede como formula se dicen los dos motivos (antes, solo el primero escondia el de las
          // dimensiones; y solo el segundo escondia el nombre mal escrito)
          try { symEval(body, { vars: ecur }); asFormula = true; } catch (e2) { asFormula = !!e2.pending; if (!asFormula && /^No reconozco/.test(why) && !String(e2.message).includes(why)) why = `${why}. Como fórmula tampoco se puede: ${e2.message}`; }
        }
        if (asFormula) val = { fn: { params: [], body, ...(e.lib ? { lib: e.lib } : {}) }, formula: true };
        else { val = null; ixfull = null; st.bad.add(k); if (!(st.errs.has(e.name) && String(why).startsWith(`No reconozco «${e.name}»`))) st.errs.set(e.name, `«${e.name}»: ${hint(why)}`); /* releer la propia definicion que ya fallo no es la causa: se conserva el primer motivo */ if (e.block && !esperaA(esperandoFem, e.expr)) blockErr(e.tid, `«${e.name}»: ${hint(why)}`); }
      }
    }
    // Solo cambia la presentación. No introducir números provisionales en las fórmulas.
    if (val?.pendienteFem || (!val && esperandoFem.size && esperaA(esperandoFem, e.expr))) {
      esperandoFem.add(e.name); st.errs.delete(e.name); // espera un resultado: no es un error
      (st.esperaFem ??= new Set()).add(k);
    } else esperandoFem.delete(e.name);
    if (val) failed.delete(ixfull ? ixbase : e.name); else failed.add(e.name);
    if (val && ixfull) { cur[ixbase] = ixfull; env[ixbase] = ixfull; st.names.add(ixbase); st.defVal.set(k, val); } // una definicion por indices: el valor que se muestra es el de la formula; la variable es toda la lista
    else if (val) {
      dropGen(e.name); cur[e.name] = val; env[e.name] = val; st.defVal.set(k, val); if (e.eq) st.fnEnv.set(k, { ...cur });
      const ks = [], bind = (k2, v) => { cur[k2] = v; env[k2] = v; st.names.add(k2); ks.push(k2); };
      if (val.gen) { const put = (nm, g) => { for (const [p, v] of Object.entries(genProps(g))) { bind(nm + '.' + p, v); if (v.gen?.k === 'ob') put(nm + '.' + p, v.gen); } }; put(e.name, val.gen); } // una instancia dentro de otra: o.q.k // p2.x, s1.L…: la variable manda sobre un elemento del dibujo con ese nombre
      const mem = e.params ? null : takeMembers(); // rect:pru(p5) → rect.pto2, rect.pto2.x: lo que la funcion dibujo en sus variables locales
      if (mem) for (const [n, m] of Object.entries(mem)) { bind(e.name + '.' + n, m); for (const [p, v] of Object.entries(genProps(m.gen))) bind(e.name + '.' + n + '.' + p, v); }
      for (const [n, x] of exps) bind(n, x); // eval(texto; 1): las variables que asigno el texto quedan en el dibujo; se borran si esta definicion se redefine
      if (ks.length) genKeys.set(e.name, ks);
    } else back(e.name); // una definicion que falla deja la variable sin definir (o vuelve a la cota del mismo nombre)
  }
  genAsg(null);
  // Sin todas las firmas no sabemos qué soluciones han dejado de usarse.
  st.femIncompleto ||= events.some(e => e.kind === 'def' && /^\s*femsolve\s*\(/.test(e.expr) && st.bad.has(e.tid + ':' + e.idx));
  memo.set(key, st); if (memo.size > MEMO_MAX) memo.delete(memo.keys().next().value);
  return st;
}
