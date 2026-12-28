// Modelos de elementos finitos escritos con objetos, en cualquier texto del dibujo:
//   u:UnknownFun(Barras; [1'mm; 1'mm])   w:TestFun(u)   Ec::int_(Barras) (…) == F*w(B)   c1::u(A) == 0   m:FEModel(Ec; [c1; c2]; [N; u(B)]; 1/10)
// UnknownFun (la función incógnita), TestFun (la función de prueba) y FEModel (el modelo) reciben nombres y formulas SIN calcularlos (como odesolve): por eso no son clases de %class. Se atienden al definir la variable (tvars.js).
// Aqui se lee y se revisa lo escrito, sin mirar la forma del dibujo, para que el error salga al escribir; la forma y los archivos van en onelab.js.
import * as X from './expr.js';
import * as U from './units.js';
import { nameToId, NAMED } from './names.js';
import { toAst } from './symbolic.js';
import { splitArgs, wholeBracket } from './tvars.js';

export const XY = ['x', 'y'];
const EPS = new Set(['ε', 'ɛ', 'ϵ', 'eps', 'epsilon', 'varepsilon']);
// GetDP lee un entero sin punto como int de 32 bits y lo desborda sin avisar (69000000000 Pa -> 280523264): desde diez cifras lleva punto
const conPunto = (s) => (/^-?\d{10,}$/.test(s) ? s + '.' : s);
export const num = (x) => conPunto(String(Number(x.toPrecision(12))));
export const falla = (m) => { throw new Error(m); };
const EJ = { UnknownFun: "UnknownFun(Barras; [1'mm; 1'mm])", TestFun: 'TestFun(u)', FEModel: 'FEModel(Ec; [c1; c2]; [N; u(B)]; 1/10)', unidad: "[1'mm; 1'mm]" };
const EJF = { ec: 'Ec::int_(Barras) (E_{b}*A_{b}*ε(u)*ε(w)) == F*w(B)', cond: 'c1::u(A) == 0', res: 'N::E_{b}*A_{b}*ε(u)' };
// palabras de GetDP (comprobadas en la 3.6: las rechaza como nombre) y las que usa este programa
const RESERVA = /^(?:Region|Function|Name|Value|Case|Type|Str|Print|Integral|Galerkin|File|In|All|Pi|For|EndFor|If|Else|ElseIf|EndIf|Exp|Sin|Cos|Tan|Asin|Acos|Atan|Sinh|Cosh|Tanh|Fabs|Floor|Ceil|Round|Sign|Modulo|Hypot|Rand|Log|Sqrt|Min|Max|Time|DTime|Theta|Group|Entity|Format|Quantity|Printf|Include|Return|Macro|Call|Operation|System|Support|Constraint|Update|Break|Test|While|Integration|Jacobian|Formulation|Resolution|PostProcessing|PostOperation|Equation|Generate|Solve|Global|Local|Term|Dof|d|Tangent|Vector|CompX|CompY|Todo|tx|ty|Jac|Int|R_|P_|C_)$/;
const G = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', Δ: 'D', ε: 'eps', λ: 'lambda', μ: 'mu', ν: 'nu', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ω: 'omega', θ: 'theta' };
export const ascii = (s) => s.replace(/[α-ωΑ-Ω]/g, (c) => G[c] ?? c).replace(/²/g, '^2').replace(/³/g, '^3').replace(/·/g, '.').replace(/°/g, 'grados ').replace(/[{}]/g, '').normalize('NFD').replace(/[^\x20-\x7e]/g, '');
export const dimTxt = (d) => U.unitMsg(d);
export const unidad = (s) => { try { return { n: s, ...U.parseUnit(s) }; } catch (e) { return falla(`No conozco la unidad «${s}».`); } };
const dM = U.parseUnit('m').d, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const idDe = (doc, n) => nameToId(X.normName(n)) ?? (NAMED.some(([c]) => doc[c]?.[n]) ? n : null);
// Un nombre que no existe en ese punto. El mismo texto que el evaluador (tvars.js dice ademas si se define mas abajo), salvo que su definicion haya fallado.
let MALOS = new Set();
const noRec = (n) => falla(MALOS.has(X.normName(n)) ? `«${n}» tiene un error: corrígelo primero` : `No reconozco «${n}» (no hay una variable con ese nombre)`);

// ---- 1. Los objetos
const OBJ = ['UnknownFun', 'TestFun', 'FEModel'], INI = /^\s*(UnknownFun|Unknown|TestFun|FEModel)\s*\(/i; // «Unknown» fue el nombre de UnknownFun por unas horas: se reconoce para decirlo
export const isModelo = (v) => v?.gen?.nat === true && v.gen.cls === 'FEModel';
export const hasModelo = (expr) => /^\s*FEModel\s*\(/.test(String(expr ?? ''));
// Lo que cambia la lectura de un modelo y no esta en el texto: que cotas son la magnitud de una flecha (para la memoria de tvars.js)
export const vecNames = (doc) => Object.values(doc.cons || {}).filter((k) => k.vec && k.name).map((k) => k.name);
// Los argumentos de «Nombre(…)» si la llamada ocupa toda la expresion; null si sigue algo detras
function argsDe(expr, desde) {
  let d = 1, i = desde;
  for (; i < expr.length && d; i++) { if (expr[i] === '(') d++; else if (expr[i] === ')') d--; }
  if (d) falla('Falta cerrar un paréntesis');
  if (expr.slice(i).trim()) return null;
  const s = expr.slice(desde, i - 1);
  return s.trim() ? splitArgs(s) : [];
}
// La unidad de la incógnita, una por componente: «[1'mm; 1'mm]» o «[1; 1]'mm», en fila o en columna (con coma decimal «[a; b]» es una fila). Que sea un vector lo dice esto, no la magnitud: la flecha de una membrana también se mide en mm y es un solo número.
function unidadVec(s) {
  const f = /^(\[.*\])\s*'\s*(.+)$/.exec(s), c = f && wholeBracket(f[1]) ? f[1] : wholeBracket(s) ? s : null;
  const xs = c ? splitArgs(c.slice(1, -1), true).map((x) => (c === s ? x : `${x}'${f[2]}`)) : [s];
  const dos = () => { const n = "1'" + (/^1\s*'\s*([^\s,;|]+)/.exec(xs[0])?.[1] ?? 'mm'), ej = `[${n}; ${n}]`; falla(`En las barras el desplazamiento tiene dos componentes, x y y. Escribe la unidad de cada una: ${ej}`); };
  if (c && xs.length !== 2) dos();
  const us = xs.map((x) => unidad((/^1\s*'\s*(.+)$/.exec(x) ?? falla(`La unidad de la incógnita se escribe con un 1 adelante, por ejemplo ${EJ.unidad}, y dice «${s}».`))[1]));
  if (us.some((u) => !U.sameDim(u.d, dM))) falla('Por ahora la incógnita solo puede ser un desplazamiento: su unidad es una longitud, como mm.');
  if (!c) dos();
  if (us[0].f !== us[1].f) falla(`Las dos componentes de la incógnita van en la misma unidad, y dicen «${us[0].n}» y «${us[1].n}».`);
  return us[0];
}
// El valor de «x:UnknownFun(…)», «x:TestFun(…)» o «x:FEModel(…)»; null si no es ninguno (o si el usuario ya tiene algo con ese nombre, tambien una variable, porque «k(3)» multiplica: lo suyo manda).
// cur: las variables de ese punto de la lectura; malos: los nombres cuya definicion fallo. Un error lleva .at con el nombre de la formula que lo causa, si no es la propia definicion.
export function modelDef(doc, expr, cur, malos) {
  const ini = INI.exec(String(expr ?? ''));
  if (!ini || own(cur, ini[1])) return null;
  MALOS = malos ?? new Set();
  const cls = OBJ.find((n) => n.toLowerCase() === ini[1].toLowerCase()), a = argsDe(expr, ini[0].length);
  if (!a) return null;
  if (!cls) falla(`«${ini[1]}» ahora se llama «UnknownFun», por ejemplo u:${EJ.UnknownFun}`);
  if (cls !== ini[1]) falla(`«${ini[1]}» se escribe «${cls}»: las mayúsculas cuentan.`);
  const obj = (f) => ({ str: expr.trim(), gen: { k: 'ob', cls, nat: true, f } });
  if (cls === 'UnknownFun') {
    if (a.length !== 2 || !a[0] || !a[1]) falla(`UnknownFun lleva la región y la unidad, por ejemplo u:${EJ.UnknownFun}`);
    const id = idDe(doc, a[0]) ?? falla(`No hay ningún grupo, contorno o línea que se llame «${a[0]}».`);
    if (!['grps', 'ctrs', 'lines'].some((c) => doc[c]?.[id])) falla(`«${a[0]}» no es una línea ni un grupo de líneas.`);
    const un = unidadVec(a[1]);
    return obj({ region: { str: a[0] }, unit: { mat: [[un.f], [un.f]], d: un.d, pu: un.n, pf: un.f } });
  }
  if (cls === 'TestFun') {
    if (a.length !== 1 || !a[0]) falla(`TestFun lleva el nombre de la incógnita, por ejemplo w:${EJ.TestFun}`);
    const n = X.normName(a[0]); if (!own(cur, n)) noRec(a[0]);
    if (cur[n].gen?.nat !== true || cur[n].gen.cls !== 'UnknownFun') falla(`«${a[0]}» no es una incógnita. Defínela antes, por ejemplo u:${EJ.UnknownFun}`);
    return obj({ unknown: { str: n } });
  }
  const M = leeModelo(doc, a, cur);
  return obj({ equation: { str: a[0] }, supports: { str: a[1] }, results: { str: a[2] ?? '' }, scale: { v: M.esc, r: false } });
}
// «N:E_{al}*ε(u)» con un solo «:»: el evaluador no sabe qué es ε(u) y su motivo despista. Devuelve el motivo real, o null si la definicion no usa una incógnita.
export function modelHint(name, expr, cur) {
  if (INI.test(expr)) return null;
  for (const t of String(expr).match(/[\p{L}_][\p{L}\p{N}_]*/gu) || []) for (const n of [t, t.replace(/_[xy]$/, '')]) {
    if (own(cur, n) && cur[n].gen?.nat && cur[n].gen.cls !== 'FEModel') return `«${n}» todavía no tiene un valor. Una fórmula con ella se define con dos veces «:», así: ${name}::${String(expr).trim()}`;
  }
  return null;
}
// El modelo ya leido, para exportarlo
export const modelOf = (doc, expr, cur) => leeModelo(doc, argsDe(expr, INI.exec(expr)[0].length), cur);

// ---- 2. Las fórmulas: una suma de términos «k · u · w», con su magnitud
// Devuelve { u, w, uUn, reg, rid, sueltas, esc, escTxt, ecTxt, ec, dE, cond, res, par, cargas, id, nomP }. Un punto va por su id (pt); nomP dice cómo lo llama el modelo.
function leeModelo(doc, args, cur) {
  if (args.length < 2 || args.length > 4 || !args[0]) falla(`FEModel lleva la ecuación, los apoyos, los resultados y la escala, por ejemplo m:${EJ.FEModel}`);
  const con = (at, f) => { try { return f(); } catch (e) { if (at && !e.at) e.at = at; throw e; } };
  const lista = (s) => (!s ? [] : wholeBracket(s) ? splitArgs(s.slice(1, -1), true) : [s]).filter(Boolean);
  // un dato de FEModel: el nombre de una fórmula, o la fórmula escrita ahí mismo
  const fuente = (s, que) => {
    if (!X.TEXT_NAME_RE.test(s)) return { n: s, at: null, src: s };
    const n = X.normName(s); if (!own(cur, n)) noRec(s);
    if (!cur[n].formula) falla(`«${s}» no es una fórmula. Se define con dos veces «:», por ejemplo ${EJF[que]}`);
    const src = cur[n].fn.body; if (src.includes('::')) con(n, () => falla('Hay dos fórmulas en el mismo renglón: deja una por renglón.'));
    return { n: s, at: n, src };
  };
  let esc = 1;
  if (args[3]) {
    if (args[3].includes(':')) falla(`La escala se escribe como una división: ${args[3].replace(/\s*:\s*/, '/')}`);
    const r = X.evalExpr(args[3], { vars: cur }); esc = r.dim || !(r.value > 0) ? falla('La escala es un número mayor que cero y sin unidad, por ejemplo 1/10.') : r.value;
  }

  // nombres de GetDP: letras sin acento, griegas con su nombre
  const usados = new Map(), hechos = new Map();
  const id = (n) => {
    if (hechos.has(n)) return hechos.get(n);
    let s = n.replace(/[α-ωΑ-Ω]/g, (c) => G[c] ?? 'x').normalize('NFD').replace(/[^A-Za-z0-9_]/g, '');
    if (/^\d|^$/.test(s) || RESERVA.test(s)) s = 'm_' + s;
    while (usados.has(s)) s += '_';
    usados.set(s, n); hechos.set(n, s); return s;
  };

  // la incógnita y la prueba: las que usan las fórmulas
  let u = null, w = null, uUn = null, reg = null, rid = null;
  const pone = (n) => {
    if (u && u !== n) falla(`Por ahora un modelo tiene una sola incógnita, y aquí hay dos: «${u}» y «${n}».`);
    if (!u) { const f = cur[n].gen.f; u = n; reg = f.region.str; rid = idDe(doc, reg); uUn = { n: f.unit.pu, f: f.unit.pf, d: f.unit.d }; }
  };
  const quien = (n) => { // 'u': la incógnita; 'w': la prueba; null: otra cosa
    const g = own(cur, n) && cur[n].gen?.nat ? cur[n].gen : null;
    if (g?.cls === 'UnknownFun') { pone(n); return 'u'; }
    if (g?.cls !== 'TestFun') return null;
    if (w && w !== n) falla(`Por ahora un modelo tiene una sola prueba, y aquí hay dos: «${w}» y «${n}».`);
    w = n; pone(g.f.unknown.str); return 'w';
  };
  const comp = (n) => { // «u_x» -> ['u', 0]
    const m = /^(.+)_([xy])$/.exec(n), q = m && quien(m[1]);
    if (q && own(cur, n)) falla(`«${n}» es una variable y también la componente ${m[2]} de «${m[1]}»: cámbiale el nombre a la variable.`);
    return q ? [q, XY.indexOf(m[2])] : null;
  };
  const nU = () => u ?? 'u', nW = () => w ?? 'w', nomPt = new Map(), nomP = (p) => nomPt.get(p) ?? p;
  const punto = (n) => { const p = idDe(doc, n); if (!p || !doc.pts[p]) falla(`«${n}» no es un punto del dibujo.`); if (!nomPt.has(p)) nomPt.set(p, n); return p; };

  const par = new Map(), cargas = new Map(); // datos usados; vector dibujado -> su dato
  const usaVar = (n) => {
    const nn = X.normName(n), v = own(cur, nn) ? cur[nn] : null;
    if (!v) falla(X.isReservedName(nn) ? `«${n}» es una constante o función de A-CAD, no una variable tuya. Usa otro nombre, por ejemplo ${n}_{b}.` : `No conozco «${n}». Defínelo en un texto, por ejemplo $${n}:1'mm$.`);
    if (typeof v.v !== 'number' || !Number.isFinite(v.v) || v.mat || v.vec || v.fn) falla(`«${n}» no es un número.`);
    if (!par.has(nn)) par.set(nn, { n, v, id: id(n) });
    return { v, id: par.get(nn).id };
  };
  const E1 = (k, d) => ({ s: [{ k, d, u: null, w: null, t: [], pt: null, reg: null }] });
  const esCoef = (e) => e.s?.length === 1 && !e.s[0].u && !e.s[0].w && !e.s[0].t.length;
  const porM = (a, b) => {
    if ((a.u && b.u) || (a.w && b.w)) falla(a.u && b.u ? `La ecuación multiplica «${nU()}» por sí misma (no es lineal). Eso va en un bloque de GetDP.` : `La prueba «${nW()}» aparece dos veces en un término.`);
    if (a.pt && b.pt && a.pt !== b.pt) falla(`Un término mezcla los puntos ${nomP(a.pt)} y ${nomP(b.pt)}.`);
    return { k: a.k === '1' ? b.k : b.k === '1' ? a.k : `${a.k}*${b.k}`, d: U.mulDim(a.d, b.d), u: a.u ?? b.u, w: a.w ?? b.w, t: [...a.t, ...b.t], pt: a.pt ?? b.pt, reg: a.reg ?? b.reg };
  };
  const porS = (a, b) => a.flatMap((x) => b.map((y) => porM(x, y)));
  const por = (a, b) => (a.v && b.v ? { s: [...porS(a.v[0], b.v[0]), ...porS(a.v[1], b.v[1])] } : a.v ? { v: a.v.map((c) => porS(c, b.s)) } : b.v ? { v: b.v.map((c) => porS(a.s, c)) } : { s: porS(a.s, b.s) });
  const neg = (e) => { const f = (s) => s.map((m) => ({ ...m, k: m.k.startsWith('-') ? m.k.slice(1) : '-' + m.k })); return e.v ? { v: e.v.map(f) } : { s: f(e.s) }; };
  const uno = (e) => (e.v ?? [e.s]).flat()[0];
  const mas = (a, b) => {
    if (!a.v !== !b.v) falla('Una suma mezcla un vector con un número.');
    if (!U.sameDim(uno(a).d, uno(b).d)) falla(`Una suma mezcla ${dimTxt(uno(a).d)} con ${dimTxt(uno(b).d)}. Revisa las unidades de las variables.`);
    return a.v ? { v: a.v.map((c, i) => [...c, ...b.v[i]]) } : { s: [...a.s, ...b.s] };
  };
  const campo = (q, i, pt) => [{ k: '1', d: uUn.d, u: q === 'u' ? { i, der: 0 } : null, w: q === 'w' ? { i, der: 0 } : null, t: [], pt, reg: null }];
  const dentro = []; // fórmulas que se están leyendo (N dentro de σ…)
  const nombreF = (raw, pt, ctx) => {
    const n = X.normName(raw), q = quien(n);
    if (q) return { v: [0, 1].map((i) => campo(q, i, pt)) };
    const c = comp(n); if (c) return { s: campo(c[0], c[1], pt) };
    if (n === 'π' || n === 'pi') return E1('Pi');
    if (own(cur, n) && cur[n].formula) {
      if (dentro.includes(n)) falla(`«${raw}» se define con ella misma.`);
      if (/=/.test(cur[n].fn.body)) falla(`«${raw}» es una ecuación, y aquí va una expresión.`);
      dentro.push(n); try { return conUnidad(cur[n].fn.body, ctx).e; } finally { dentro.pop(); }
    }
    const v = usaVar(raw), kv = Object.values(doc.cons).find((k) => k.vec && k.name === n);
    if (!kv) return E1(v.id, v.v.d);
    cargas.set(kv.vec, { id: v.id });
    return { v: [0, 1].map((i) => [{ ...E1(`${v.id}_${XY[i]}`, v.v.d).s[0], vec: kv.vec }]) };
  };
  const ev = (a, ctx) => {
    if (a.k === 'num') return E1(conPunto(String(a.v).replace(',', '.')));
    if (a.k === 'unit') { const q = unidad(a.v); return E1(num(q.f), q.d); }
    if (a.k === 'name') return nombreF(a.v, null, ctx);
    if (a.k === 'neg') return neg(ev(a.a, ctx));
    if (a.k === 'bin') {
      const x = ev(a.a, ctx), y = ev(a.b, ctx);
      if (a.op === '*') return por(x, y);
      if (a.op === '+') return mas(x, y);
      if (a.op === '-') return mas(x, neg(y));
      if (a.op === '/') return esCoef(y) ? por(x, E1(`(1/(${y.s[0].k}))`, U.mulDim(undefined, y.s[0].d, -1))) : falla('Solo sé dividir por un producto de datos.');
      if (a.op === '^' && esCoef(x) && a.b.k === 'num') return E1(`(${x.s[0].k})^${a.b.v}`, U.powDim(x.s[0].d, Number(a.b.v)));
    }
    if (a.k === 'call' && a.args.length === 1) {
      const m = /^(?:int|\\int)_[({](.+)[)}]$/.exec(a.f), arg = a.args[0];
      if (m) {
        if (ctx.integ) falla('Hay una integral dentro de otra.');
        const donde = idDe(doc, m[1]) ?? falla(`No hay ningún grupo, contorno o línea que se llame «${m[1]}».`), r = ev(arg, { integ: true });
        if (r.v) falla('Dentro de la integral queda un vector: falta multiplicar por la prueba.');
        if (rid && donde !== rid) falla(`La integral es sobre «${m[1]}», pero la incógnita vive en «${reg}».`);
        return { s: r.s.map((t) => (t.pt ? falla(`Un término en el punto ${nomP(t.pt)} no va dentro de la integral.`) : { ...t, d: U.mulDim(t.d, dM), reg: 1 })) };
      }
      const f = X.normName(a.f);
      if (EPS.has(a.f)) {
        const an = arg.k === 'name' ? X.normName(arg.v) : null, q = an && quien(an); if (an && !own(cur, an)) noRec(arg.v); if (!q) falla(`ε( ) se aplica a «${nU()}» o a «${nW()}».`);
        if (!ctx.integ && !ctx.res) falla('ε( ) va dentro de la integral.');
        return { s: [0, 1].map((i) => { const c = campo(q, i, null)[0]; return { ...c, d: U.mulDim(c.d, dM, -1), [q]: { i, der: 1 }, t: [`t${XY[i]}[]`] }; }) };
      }
      if (!own(cur, f) && MALOS.has(f)) noRec(a.f);
      if (quien(f) || comp(f)) return arg.k === 'name' ? nombreF(a.f, punto(arg.v), ctx) : falla(`«${a.f}( )» lleva el nombre de un punto, como ${a.f}(B).`);
      falla(`Todavía no sé traducir «${a.f}( )». Calcúlalo en una variable de A-CAD, o usa un bloque de GetDP.`);
    }
    return falla('Hay una parte de la fórmula que no sé traducir. Usa un bloque de GetDP.');
  };
  const ast = (s) => { try { return toAst(s.replace(/\\cdot\b/g, '*').replace(/\\([A-Za-z]+)/g, '$1')); } catch (e) { return falla(`No puedo leer «${s.trim()}»: ${e.message}. Lo que va dentro de la integral lleva paréntesis: int_(${reg ?? 'Barras'}) ( ... ).`); } };
  // «σ::E_{al}*ε(u)'MPa»: la unidad del final dice en qué unidad se pide el resultado (como en «x:expr'unidad»); sobre un dato, «(3)'mm», es parte del valor
  const conUnidad = (src, ctx) => {
    const m = /^([\s\S]*[)\]}])\s*'\s*([^\s'()=]+|\([^'()=]+\))\s*$/.exec(src), e = m && ev(ast(m[1]), ctx);
    if (!m || !(e.v ?? [e.s]).flat().some((t) => t.u || t.w)) return { e: ev(ast(src), ctx), un: null };
    const un = unidad(m[2].replace(/^\((.*)\)$/, '$1')); if (!U.sameDim(uno(e).d, un.d)) falla(`«${m[1].trim()}» da ${dimTxt(uno(e).d)}, no ${un.n}.`);
    return { e, un };
  };

  // --- la ecuación
  const fe = fuente(args[0], 'ec');
  const ec = con(fe.at, () => {
    const l = fe.src.split(/={1,2}/); if (l.length !== 2) falla(`La ecuación lleva un signo «==», por ejemplo ${EJF.ec}`);
    const izq = ev(ast(l[0]), {}), der = l[1].trim() === '0' ? null : ev(ast(l[1]), {}), r = der ? mas(izq, neg(der)) : izq;
    if (r.v) falla(`La ecuación queda como vector: falta multiplicar por la prueba «${nW()}».`);
    if (!u) falla(`La ecuación no usa ninguna incógnita. Defínela antes, por ejemplo u:${EJ.UnknownFun}`);
    for (const t of r.s) {
      if (!t.w) falla(`Un término no lleva la prueba «${nW()}»: ${t.k}.`);
      if (!t.reg && !t.pt) falla(`Un término no dice dónde va: usa int_(${reg}) ( ... ) o un punto, como ${w}(B).`);
      if (t.u && t.u.der !== t.w.der) falla(`No sé traducir un término que mezcla ε(${u}) con ${w}, o al revés. Usa un bloque de GetDP.`);
    }
    if (!r.s.some((t) => t.u)) falla(`La ecuación no tiene la incógnita «${u}».`);
    return r;
  });

  // --- los apoyos: «u(A) == 0», «u_y(B) == -2'mm»
  const cond = [];
  for (const it of lista(args[1])) {
    const f = fuente(it, 'cond');
    con(f.at, () => {
      const l = f.src.split(/={1,2}/); if (l.length !== 2) falla(`«${f.src.trim()}» no es una igualdad. Un apoyo se escribe así: ${EJF.cond}`);
      const lados = l.map((s) => { const a = ast(s), n = a.k === 'call' && a.args.length === 1 ? a.f : a.k === 'name' ? a.v : null, nn = n && X.normName(n), q = nn && quien(nn), c = q ? [q, null] : nn && !EPS.has(n) ? comp(nn) : null; return { a, n, c }; });
      const i = lados.findIndex((x) => x.c), x = lados[i]; if (i < 0) falla(`«${f.src.trim()}» no dice qué punto queda fijo. Un apoyo se escribe así: ${EJF.cond}`);
      if (x.a.k !== 'call' || x.a.args[0].k !== 'name') falla(`Falta el punto del apoyo: ${x.n}(A) == 0`);
      if (x.c[0] === 'w') falla(`Un apoyo va sobre la incógnita «${u}», no sobre la prueba «${x.n}».`);
      const p = punto(x.a.args[0].v), v = ev(lados[1 - i].a, {}); if (!esCoef(v)) falla(`El valor de «${x.n}» debe ser un dato.`);
      const k = /^-?0(?:\.0*)?(?:\*|$)/.test(v.s[0].k) ? '0' : v.s[0].k;
      if (v.s[0].k !== '0' && !U.sameDim(v.s[0].d, uUn.d)) falla(`«${x.n}» se mide en ${dimTxt(uUn.d)}, y la condición da ${dimTxt(v.s[0].d)}.`);
      cond.push({ at: f.at, p, comps: x.c[1] === null ? [0, 1] : [x.c[1]], k });
    });
  }
  if (!cond.length) falla('Faltan los apoyos: sin ellos no hay una solución única.');

  // --- los resultados
  const res = [];
  for (const it of lista(args[2])) {
    const f = fuente(it, 'res');
    con(f.at, () => {
      if (/=/.test(f.src)) falla(`«${f.n}» es una ecuación, y un resultado es una expresión, por ejemplo ${EJF.res}`);
      const { e, un } = conUnidad(f.src, { res: true }), ms = (e.v ?? [e.s]).flat(), pt = ms.find((t) => t.pt)?.pt ?? null, d = ms[0].d;
      if (ms.some((t) => t.w)) falla(`El resultado «${f.n}» usa la prueba «${w}».`);
      if (!ms.some((t) => t.u)) falla(`El resultado «${f.n}» no depende de la incógnita «${u}»: calcúlalo en A-CAD.`);
      if (pt && ms.some((t) => t.u && t.pt !== pt)) falla(`El resultado «${f.n}» mezcla un punto con las barras.`);
      if (!pt && ms.some((t) => t.u && !t.u.der)) falla(`«${f.n}» cambia a lo largo de la barra: pide el valor en un punto, como ${u}(B).`);
      const au = U.autoUnit(1, d);
      res.push({ n: f.at ? f.n : f.n.replace(/'[^']*$/, '').trim(), un: un ?? (U.sameDim(d, uUn.d) ? uUn : au ? { n: au.name, f: au.f ?? 1 } : { n: 'SI', f: 1 }), pt, c: e.v ?? [e.s], vec: !!e.v });
    });
  }
  // una igualdad sobre la incógnita que quedó fuera de FEModel casi seguro es un apoyo olvidado
  const usadas = new Set([fe.at, ...cond.map((c) => c.at)]);
  const sueltas = Object.keys(cur).filter((n) => cur[n]?.formula && !usadas.has(n) && /=/.test(cur[n].fn.body) && new RegExp(`(?:^|[^\\p{L}\\p{N}_])${u}(?:_[xy])?\\s*\\(`, 'u').test(cur[n].fn.body));
  return { u, w, uUn, reg, rid, sueltas, esc, escTxt: args[3] || '1', ecTxt: fe.src.trim(), ec, dE: ec.s[0].d, cond, res, par, cargas, id, nomP };
}
