// Modelos de elementos finitos escritos con objetos, en cualquier texto del dibujo:
//   u:UnknownFun(Barras; [1'mm; 1'mm])   w:TestFun(u)   Ec::int_(Barras) (…) == F*w(B)   c1::u(A) == 0   m:FEModel(Ec; [c1; c2]; [N; u(B)]; 1/10)
// La región dice de qué se trata: un grupo de líneas son barras, y ε(u) es un número (lo que se estira cada una); un relleno es una placa, y ε(u) es el vector [ε_x; ε_y; γ_xy].
// UnknownFun (la función incógnita), TestFun (la función de prueba) y FEModel (el modelo) reciben nombres y formulas SIN calcularlos (como odesolve): por eso no son clases de %class. Se atienden al definir la variable (tvars.js).
// Aqui se lee y se revisa lo escrito, sin mirar la forma del dibujo, para que el error salga al escribir; la forma y los archivos van en onelab.js.
import * as X from './expr.js';
import * as U from './units.js';
import { grpLeaves } from './model.js';
import { nameToId, NAMED } from './names.js';
import { toAst } from './symbolic.js';
import { splitArgs, wholeBracket } from './tvars.js';
import { esClasico, revisaGeneral, revisaIncognita, OBJ_GEN } from './femdoc.js';

export const XY = ['x', 'y'];
export const EPS = new Set(['ε', 'ɛ', 'ϵ', 'eps', 'epsilon', 'varepsilon']);
// GetDP lee un entero sin punto como int de 32 bits y lo desborda sin avisar (69000000000 Pa -> 280523264): desde diez cifras lleva punto
export const conPunto = (s) => (/^-?\d{10,}$/.test(s) ? s + '.' : s);
export const num = (x) => conPunto(String(Number(x.toPrecision(12))));
export const falla = (m) => { throw new Error(m); };
const EJ = { UnknownFun: "UnknownFun(Barras; [1'mm; 1'mm])", TestFun: 'TestFun(u)', FEModel: 'FEModel(Ec; [c1; c2]; [N; u(B)]; 1/10)', unidad: "[1'mm; 1'mm]" };
const EJF = { ec: 'Ec::int_(Barras) (E_{b}*A_{b}*ε(u)*ε(w)) == F*w(B)', cond: 'c1::u(A) == 0', res: 'N::E_{b}*A_{b}*ε(u)' };
const BORDES = ['lines', 'arcs', 'circles', 'ellipses', 'splines', 'ctrs', 'grps']; // lo que puede ser un borde de una placa
// palabras de GetDP (comprobadas en la 3.6: las rechaza como nombre) y las que usa este programa
export const RESERVA = /^(?:Region|Function|Name|Value|Case|Type|Str|Print|Integral|Galerkin|File|In|All|Pi|For|EndFor|If|Else|ElseIf|EndIf|Exp|Sin|Cos|Tan|Asin|Acos|Atan|Sinh|Cosh|Tanh|Fabs|Floor|Ceil|Round|Sign|Modulo|Hypot|Rand|Log|Sqrt|Min|Max|Time|DTime|Theta|Group|Entity|Format|Quantity|Printf|Include|Return|Macro|Call|Operation|System|Support|Constraint|Update|Break|Test|While|Integration|Jacobian|Formulation|Resolution|PostProcessing|PostOperation|Equation|Generate|Solve|Global|Local|Term|Dof|d|Tangent|Vector|CompX|CompY|Todo|tx|ty|Jac|JacV|JacS|Int|R_|P_|C_|C_[xy][xy]|G_[xy]|Tensor|Normal|Norm|CompZ|ElementVol)$/;
export const G = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', Δ: 'D', ε: 'eps', λ: 'lambda', μ: 'mu', ν: 'nu', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ω: 'omega', θ: 'theta' };
// Cómo se ven los mapas en Gmsh. Va todo en el último archivo que lee, no uno por mapa: Gmsh oculta los anteriores cada vez que llega uno nuevo,
// y la web app de ONELAB lee cada archivo dos veces, la primera sin el mapa listo todavía. `vs`: los ajustes de cada mapa propio, sin «View[k].»; `lit`: el código de GetDP del dibujo; `extra`: otras opciones de Gmsh
export function verMapas(vs, lit, nota, extra = []) {
  const suyos = (lit?.match(/\.pos"/g) ?? []).length, n = vs.length + suyos; if (!n) return [];
  const pon = (v, i) => ['ShowTime = 0', ...v, `Visible = ${i || suyos ? 0 : 1}`].map((a) => `View[${i}].${a};`).join(' ');
  const deforma = (v, i) => (v.deforma ? [`If(View[${i}].Max > 0)`, `  View[${i}].DisplacementFactor = ${v.deforma}/View[${i}].Max;`, 'EndIf'] : []);
  const l = [`If(PostProcessing.NbViews >= ${n})`, `For i In {PostProcessing.NbViews-1-${n}:0:-1}`, '  Delete View[i];', 'EndFor', ...vs.flatMap((v, i) => [pon(v.op, i), ...deforma(v, i)]), ...extra, 'EndIf'];
  return [`  Echo[ Str[${l.map((x) => `"${x}"`).join(',\n    ')}], File "vistas.geo", LastTimeStepOnly ]; // ${nota}`];
}
export const ascii = (s) => s.replace(/[α-ωΑ-Ω]/g, (c) => G[c] ?? c).replace(/²/g, '^2').replace(/³/g, '^3').replace(/·/g, '.').replace(/°/g, 'grados ').replace(/[{}]/g, '').normalize('NFD').replace(/[^\x20-\x7e]/g, '');
export const dimTxt = (d) => U.unitMsg(d);
export const unidad = (s) => { try { return { n: s, ...U.parseUnit(s) }; } catch (e) { return falla(`No conozco la unidad «${s}».`); } };
const dM = U.parseUnit('m').d, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const idDe = (doc, n) => nameToId(X.normName(n)) ?? (NAMED.some(([c]) => doc[c]?.[n]) ? n : null);
// Un nombre que no existe en ese punto. El mismo texto que el evaluador (tvars.js dice ademas si se define mas abajo), salvo que su definicion haya fallado.
let MALOS = new Set();
const noRec = (n) => falla(MALOS.has(X.normName(n)) ? `«${n}» tiene un error: corrígelo primero` : `No reconozco «${n}» (no hay una variable con ese nombre)`);

// ---- 1. Los objetos
const OBJ = ['UnknownFun', 'TestFun', 'FEModel', 'RegionFun', 'InfiniteShell', 'Steady', 'Harmonic', 'Transient', 'Modes', 'Iterate'], INI = /^\s*(UnknownFun|Unknown|TestFun|FEModel|RegionFun|InfiniteShell|Steady|Harmonic|Transient|Modes|Iterate)\s*\(/i; // «Unknown» fue el nombre de UnknownFun por unas horas: se reconoce para decirlo
export const isModelo = (v) => v?.gen?.nat === true && v.gen.cls === 'FEModel';
export const hasModelo = (expr) => /^\s*FEModel\s*\(/.test(String(expr ?? ''));
// Lo que cambia la lectura de un modelo y no esta en el texto: que cotas son la magnitud de una flecha, y que rellenos hay (para la memoria de tvars.js)
export const vecNames = (doc) => [...Object.values(doc.cons || {}).filter((k) => k.vec && k.name).map((k) => k.name), ...Object.keys(doc.hatches || {})];
// Los argumentos de «Nombre(…)» si la llamada ocupa toda la expresion; null si sigue algo detras
function argsDe(expr, desde) {
  let d = 1, i = desde;
  for (; i < expr.length && d; i++) { if (expr[i] === '(') d++; else if (expr[i] === ')') d--; }
  if (d) falla('Falta cerrar un paréntesis');
  if (expr.slice(i).trim()) return null;
  const s = expr.slice(desde, i - 1);
  return s.trim() ? splitArgs(s) : [];
}
// El valor de «x:UnknownFun(…)», «x:TestFun(…)» o «x:FEModel(…)»; null si no es ninguno (o si el usuario ya tiene algo con ese nombre, tambien una variable, porque «k(3)» multiplica: lo suyo manda).
// cur: las variables de ese punto de la lectura; malos: los nombres cuya definicion fallo. Un error lleva .at con el nombre de la formula que lo causa, si no es la propia definicion.
export function modelDef(doc, expr, cur, malos, name = 'u') {
  const ini = INI.exec(String(expr ?? ''));
  if (!ini || own(cur, ini[1])) return null;
  MALOS = malos ?? new Set();
  const cls = OBJ.find((n) => n.toLowerCase() === ini[1].toLowerCase()); if (cls !== ini[1] && OBJ_GEN.includes(cls)) return null; // «modes(…)» en minúscula puede ser otra cosa
  const a = argsDe(expr, ini[0].length);
  if (!a) return null;
  if (!cls) falla(`«${ini[1]}» ahora se llama «UnknownFun», por ejemplo u:${EJ.UnknownFun}`);
  if (cls !== ini[1]) falla(`«${ini[1]}» se escribe «${cls}»: las mayúsculas cuentan.`);
  const obj = (f, mas) => ({ str: expr.trim(), gen: { k: 'ob', cls, nat: true, f, arg: a.map((x) => x.trim()), ...mas } });
  if (OBJ_GEN.includes(cls)) { if (!a.length || !a[0]) falla(`${cls} necesita sus datos entre paréntesis.`); return obj(Object.fromEntries(a.map((x, i) => [`arg${i + 1}`, { str: x.trim() }]))); }
  if (cls === 'UnknownFun') {
    if (a.length < 2 || a.length > 3 || !a[0] || !a[1]) falla(`UnknownFun lleva la región y la unidad, por ejemplo u:${EJ.UnknownFun}`);
    const id = wholeBracket(a[0]) || a.length > 2 ? null : idDe(doc, a[0]), nat = { nat: true, cls, arg: a.map((x) => x.trim()) };
    if (!wholeBracket(a[0]) && !own(cur, X.normName(a[0])) && !idDe(doc, a[0])) falla(`No hay ningún grupo, contorno, línea o relleno que se llame «${a[0]}».`);
    if (doc.pts?.[id]) falla(`«${a[0]}» no es una línea, un grupo de líneas ni un relleno.`);
    const q = revisaIncognita(doc, X.normName(name), nat, cur);
    // el desplazamiento de unas barras o de un solo relleno: lo exporta onelab.js, si la ecuación va sola
    const plano = !!id && q.vec === 2 && q.comps.every(Boolean) && U.sameDim(q.d, dM) && !(doc.grps?.[id] && grpLeaves(doc, id).some((m) => m.k === 'ha')), un = q.un;
    return obj({ region: { str: a[0] }, unit: q.vec ? { mat: q.comps.map((c) => [c ? un.f : 0]), d: un.d, pu: un.n, pf: un.f } : { v: un.f, d: un.d, pu: un.n, pf: un.f } }, { plano });
  }
  if (cls === 'TestFun') {
    if (a.length !== 1 || !a[0]) falla(`TestFun lleva el nombre de la incógnita, por ejemplo w:${EJ.TestFun}`);
    const n = X.normName(a[0]); if (!own(cur, n)) noRec(a[0]);
    if (cur[n].gen?.nat !== true || cur[n].gen.cls !== 'UnknownFun') falla(`«${a[0]}» no es una incógnita. Defínela antes, por ejemplo u:${EJ.UnknownFun}`);
    return obj({ unknown: { str: n } });
  }
  if (a.length < 2 || a.length > 4 || !a[0]) falla(`FEModel lleva la ecuación, los apoyos, los resultados y la escala, por ejemplo m:${EJ.FEModel}`);
  const M = esClasico(a, cur) ? leeModelo(doc, a, cur) : { esc: escalaDe(a[3], cur), general: revisaGeneral(doc, a, cur) };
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
export const modelArgs = (expr) => argsDe(expr, INI.exec(expr)[0].length);
export const modelOf = (doc, expr, cur) => leeModelo(doc, modelArgs(expr), cur);
export function escalaDe(s, cur) {
  if (!s) return 1;
  if (s.includes(':')) falla(`La escala se escribe como una división: ${s.replace(/\s*:\s*/, '/')}`);
  const r = X.evalExpr(s, { vars: cur }); return r.dim || !(r.value > 0) ? falla('La escala es un número mayor que cero y sin unidad, por ejemplo 1/10.') : r.value;
}

// ---- 2. Las fórmulas: una suma de términos «k · u · w», con su magnitud
// Devuelve { u, w, uUn, reg, rid, placa, sueltas, esc, escTxt, ecTxt, ec, dE, cond, res, par, cargas, cte, fijas, bordes, muestras, id, nomP }. Un punto va por su id (pt); nomP dice cómo lo llama el modelo.
// Una expresión es un número { s }, un vector { v, f } o una matriz { m }, y cada número es una suma de términos (vacía si vale cero). f: 1 si está acostado (con ^T), 0 si es una columna, 2 si es un dato, que vale de las dos formas.
// En los resultados de una placa los campos ya van escritos en GetDP dentro de k (cam: cambia de un punto a otro; gl: es un valor ya medido, #21), así una raíz o un cuadrado no necesitan más.
function leeModelo(doc, args, cur) {
  if (args.length < 2 || args.length > 4 || !args[0]) falla(`FEModel lleva la ecuación, los apoyos, los resultados y la escala, por ejemplo m:${EJ.FEModel}`);
  const con = (at, f) => { try { return f(); } catch (e) { if (at && !e.at) e.at = at; throw e; } };
  const lista = (s) => (!s ? [] : wholeBracket(s) ? splitArgs(s.slice(1, -1), true) : [s]).filter(Boolean);
  // un dato de FEModel: el nombre de una fórmula, o la fórmula escrita ahí mismo
  const fuente = (s, que) => {
    if (!X.TEXT_NAME_RE.test(s)) return { n: s, at: null, src: s };
    const n = X.normName(s); if (que === 'res' && placa && !(own(cur, n) && cur[n].formula) && deRes(n)) return { n: s, at: null, src: s };
    if (!own(cur, n)) noRec(s);
    if (!cur[n].formula) falla(`«${s}» no es una fórmula. Se define con dos veces «:», por ejemplo ${EJF[que]}`);
    const src = cur[n].fn.body; if (src.includes('::')) con(n, () => falla('Hay dos fórmulas en el mismo renglón: deja una por renglón.'));
    return { n: s, at: n, src };
  };
  const esc = escalaDe(args[3], cur);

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
  let u = null, w = null, uUn = null, reg = null, rid = null, placa = false;
  const pone = (n) => {
    if (u && u !== n) falla(`Por ahora un modelo tiene una sola incógnita, y aquí hay dos: «${u}» y «${n}».`);
    if (!u) { const f = cur[n].gen.f; u = n; reg = f.region.str; rid = idDe(doc, reg); placa = !!doc.hatches?.[rid]; uUn = { n: f.unit.pu, f: f.unit.pf, d: f.unit.d }; }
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

  const bordes = new Map(); // región que no es la de la incógnita -> cómo la llama el modelo
  const borde = (n, b) => { if (!BORDES.some((c) => doc[c]?.[b])) falla(`«${n}» no es un borde de «${reg}».`); if (!bordes.has(b)) bordes.set(b, n); return b; };

  const par = new Map(), cargas = new Map(), cte = [], fijas = []; // datos usados; vector dibujado -> su dato; matrices, elemento por elemento; las que llegan ya calculadas
  const idE = (n, i) => id(`${n}_${i}·`); // «D_11»: con el punto no se confunde con una variable que se llame así
  const matriz = (n, m) => ({ m: m.map((f, i) => f.map((s, j) => { if (!s.length) return s; const q = idE(n, `${i + 1}${j + 1}`); if (!cte.some((c) => c.id === q)) cte.push({ id: q, k: s[0].k, d: s[0].d }); return E1(q, s[0].d).s; })) });
  const datoM = (n, nn, v, m) => {
    if (m.length === 1 || m[0].length === 1) return { f: 2, v: m.flat().map((x, i) => { const k = `${nn}·${i}`; if (!par.has(k)) par.set(k, { n: `${n}_${i + 1}`, v: { ...v, v: x }, id: idE(n, i + 1), de: nn }); return E1(par.get(k).id, v.d).s; }) };
    if (!fijas.includes(n)) fijas.push(n);
    return matriz(n, m.map((f) => f.map((x) => (x ? E1(num(x), v.d).s : []))));
  };
  const usaVar = (n) => {
    const nn = X.normName(n), v = own(cur, nn) ? cur[nn] : null;
    if (!v) falla(X.isReservedName(nn) ? `«${n}» es una constante o función de A-CAD, no una variable tuya. Usa otro nombre, por ejemplo ${n}_{b}.` : `No conozco «${n}». Defínelo en un texto, por ejemplo $${n}:1'mm$.`);
    const m = v.mat ?? v.vec?.map((x) => [x]); if (m && !v.fn && m.flat().every((x) => typeof x === 'number' && Number.isFinite(x))) return { m: datoM(n, nn, v, m) };
    if (typeof v.v !== 'number' || !Number.isFinite(v.v) || v.mat || v.vec || v.fn) falla(`«${n}» no es un número.`);
    if (!par.has(nn)) par.set(nn, { n, v, id: id(n) });
    return { v, id: par.get(nn).id };
  };
  const E1 = (k, d, mas) => ({ s: [{ k, d, u: null, w: null, t: [], pt: null, reg: null, ...mas }] });
  const solo = (s) => s.every((t) => !t.u && !t.w && !t.t.length), esCoef = (e) => e.s?.length === 1 && solo(e.s);
  const junto = (s) => (s.length < 2 ? s : E1(`(${s.map((t) => t.k).join(' + ').replace(/\+ -/g, '- ')})`, s[0].d, { cam: s.some((t) => t.cam), gl: s.some((t) => t.gl) }).s); // una suma de datos, como un solo coeficiente
  const en = (k) => { let d = 0; for (let i = 0; i < k.length; i++) { if (k[i] === '(') d++; else if (k[i] === ')' && !--d && i < k.length - 1) return `(${k})`; } return k[0] === '(' ? k : `(${k})`; }; // entre paréntesis, sin repetirlos
  const partes = (e) => (e.s ? [e.s] : e.v ?? e.m.flat()), todos = (e) => partes(e).flat(), cada = (e, f) => (e.s ? { s: f(e.s) } : e.v ? { ...e, v: e.v.map(f) } : { m: e.m.map((r) => r.map(f)) });
  const forma = (e) => (e.s ? 'un número' : e.v ? `un vector de ${e.v.length}` : `una matriz de ${e.m.length}×${e.m[0].length}`);
  const porM = (a, b) => {
    if ((a.u && b.u) || (a.w && b.w)) falla(a.u && b.u ? `La ecuación multiplica «${nU()}» por sí misma (no es lineal). Eso va en un bloque de GetDP.` : `La prueba «${nW()}» aparece dos veces en un término.`);
    if (a.pt && b.pt && a.pt !== b.pt) falla(`Un término mezcla los puntos ${nomP(a.pt)} y ${nomP(b.pt)}.`);
    return { k: a.k === '1' ? b.k : b.k === '1' ? a.k : `${a.k}*${b.k}`, d: U.mulDim(a.d, b.d), u: a.u ?? b.u, w: a.w ?? b.w, t: [...a.t, ...b.t], pt: a.pt ?? b.pt, reg: a.reg ?? b.reg, cam: a.cam || b.cam, gl: a.gl || b.gl };
  };
  const porS = (a, b) => { const [p, q] = placa ? [a, b].map((s) => (solo(s) ? junto(s) : s)) : [a, b]; return p.flatMap((x) => q.map((y) => porM(x, y))); };
  const junta = (a, b) => (a.length && b.length && !U.sameDim(a[0].d, b[0].d) ? falla(`Una suma mezcla ${dimTxt(a[0].d)} con ${dimTxt(b[0].d)}. Revisa las unidades de las variables.`) : [...a, ...b]);
  const prod = (a, b) => (a.length === b.length ? a.map((x, i) => porS(x, b[i])).reduce(junta) : falla(`No se puede multiplicar un vector de ${a.length} componentes por uno de ${b.length}.`)); // fila por columna
  const por = (a, b) => {
    if (b.s) return cada(a, (c) => porS(c, b.s));
    if (a.s) return cada(b, (c) => porS(a.s, c));
    if (b.v && b.f === 1) falla('La transpuesta va en el primer vector de un producto, como p^T*w.');
    if (a.v && b.v) return { s: prod(a.v, b.v) };
    if (a.v && !a.f) falla('Un vector que multiplica a una matriz por la izquierda va transpuesto, como ε(w)^T*D*ε(u).');
    const n = a.v ? a.v.length : a.m[0].length, k = b.v ? b.v.length : b.m.length; if (n !== k) falla(`No se puede multiplicar ${forma(a)} por ${forma(b)}.`);
    if (b.v) return { f: 0, v: a.m.map((r) => prod(r, b.v)) };
    const col = b.m[0].map((_, j) => b.m.map((r) => r[j]));
    return a.v ? { f: 1, v: col.map((c) => prod(a.v, c)) } : { m: a.m.map((r) => col.map((c) => prod(r, c))) };
  };
  const neg = (e) => cada(e, (s) => s.map((m) => ({ ...m, k: m.k.startsWith('-') ? m.k.slice(1) : '-' + m.k })));
  const uno = (e) => todos(e)[0];
  const mas = (a, b) => {
    if (forma(a) !== forma(b)) falla(!a.s !== !b.s && !a.m && !b.m ? 'Una suma mezcla un vector con un número.' : `Una suma mezcla ${forma(a)} con ${forma(b)}.`);
    const x = partes(a), y = partes(b); let i = 0;
    return cada(a, () => junta(x[i], y[i++]));
  };
  const nomU = (i) => id(`${u}_${XY[i]}`); // el nombre de cada componente en GetDP
  const muestras = []; // valores que GetDP mide antes de escribir un resultado, en un punto o en toda la placa, y guarda en #21, #22…
  const mide = (tipo, s, pt = null) => {
    const { k, d } = s[0]; let m = muestras.find((x) => x.tipo === tipo && x.pt === pt && x.k === k);
    if (!m) muestras.push(m = { tipo, k, d, pt, r: 21 + muestras.length });
    return E1(`#${m.r}`, d, { gl: true }).s;
  };
  const enPunto = (raw, e, p) => (todos(e).some((t) => t.cam) ? cada(e, (s) => (s.some((t) => t.cam) ? mide('pt', junto(s), p) : s)) : falla(`«${raw}» no cambia de un punto a otro.`));
  const campo = (q, i, pt) => [{ k: '1', d: uUn.d, u: q === 'u' ? { i, der: 0 } : null, w: q === 'w' ? { i, der: 0 } : null, t: [], pt, reg: null }];
  const dentro = []; // fórmulas que se están leyendo (N dentro de σ…)
  const nombreF = (raw, pt, ctx) => {
    const n = X.normName(raw), q = quien(n);
    const de = (q, i) => (placa && ctx.res && q === 'u' ? (pt ? mide('pt', E1(`{${nomU(i)}}`, uUn.d).s, pt) : E1(`{${nomU(i)}}`, uUn.d, { cam: true }).s) : campo(q, i, pt));
    if (q) return { f: 0, v: [0, 1].map((i) => de(q, i)) };
    const c = comp(n); if (c) return { s: de(c[0], c[1]) };
    if (n === 'π' || n === 'pi') return E1('Pi');
    if (own(cur, n) && cur[n].formula) {
      if (dentro.includes(n)) falla(`«${raw}» se define con ella misma.`);
      if (/=/.test(cur[n].fn.body)) falla(`«${raw}» es una ecuación, y aquí va una expresión.`);
      dentro.push(n);
      try { const { e, un } = conUnidad(cur[n].fn.body, ctx); if (un) ctx.uns?.push(un); return e.m && solo(todos(e)) ? matriz(raw, e.m) : e; } finally { dentro.pop(); }
    }
    const el = indice(n);
    if (el) { const e = nombreF(el[0], null, ctx); return e.v?.[el[1] - 1] ? { s: e.v[el[1] - 1] } : falla(`«${raw}» pide el elemento ${el[1]} de «${el[0]}», que es ${forma(e)}.`); }
    if (!own(cur, n)) { const m = /^(.+)_\{?(x|y|xy)\}?$/.exec(n); if (m && placa && own(cur, m[1]) && cur[m[1]].formula) falla(`«${raw}» se escribe con un número: ${m[1]}_1 es la componente en x, ${m[1]}_2 en y, y ${m[1]}_3 la cortante.`); }
    const v = usaVar(raw), kv = Object.values(doc.cons).find((k) => k.vec && k.name === n);
    if (v.m) return v.m;
    if (!kv) return E1(v.id, v.v.d);
    cargas.set(kv.vec, { id: v.id });
    return { v: [0, 1].map((i) => [{ ...E1(`${v.id}_${XY[i]}`, v.v.d).s[0], vec: kv.vec }]) };
  };
  // «σ_1», «σ_{1}»: el elemento 1 de una fórmula, de un vector o de la incógnita; null si es otra cosa
  const indice = (n) => { const m = own(cur, n) ? null : /^(.+?)_(?:\{(\d)\}|\((\d)\)|(\d))$/.exec(n); return m && own(cur, m[1]) && (cur[m[1]].formula || cur[m[1]].vec || cur[m[1]].mat || quien(m[1])) ? [m[1], Number(m[2] ?? m[3] ?? m[4])] : null; };
  const deRes = (n) => quien(n) || comp(n) || indice(n) || (own(cur, n) && cur[n].formula);
  const numero = (a) => (a.k === 'num' ? Number(String(a.v).replace(',', '.')) : a.k === 'neg' ? -numero(a.a) : a.k === 'bin' && a.op === '/' ? numero(a.a) / numero(a.b) : NaN);
  const raiz = (s) => E1(`Sqrt[${s[0].k}]`, U.powDim(s[0].d, 0.5), { cam: s[0].cam, gl: s[0].gl });
  const FN = { sqrt: raiz, abs: (s) => E1(`Fabs[${s[0].k}]`, s[0].d, { cam: s[0].cam, gl: s[0].gl }) };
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
      if (a.op === '/') { const q = y.s?.length && solo(y.s) ? junto(y.s)[0] : falla('Solo sé dividir por un producto de datos.'); return por(x, E1(`(1/${en(q.k)})`, U.mulDim(undefined, q.d, -1), { cam: q.cam, gl: q.gl })); }
      if (a.op === '^' && x.s?.some((t) => t.u)) falla(`La ecuación multiplica «${nU()}» por sí misma (no es lineal). Eso va en un bloque de GetDP.`);
      if (a.op === '^' && x.s?.length && solo(x.s)) {
        const q = junto(x.s), n = numero(a.b);
        if (n === 0.5) return raiz(q);
        if (Number.isInteger(n)) return E1(`${en(q[0].k)}^${n < 0 ? `(${n})` : n}`, U.powDim(q[0].d, n), { cam: q[0].cam, gl: q[0].gl });
      }
    }
    if (a.k === 'tr') { const x = ev(a.a, ctx); return x.s ? x : x.v ? { v: x.v, f: x.f === 2 ? 2 : 1 - x.f } : { m: x.m[0].map((_, j) => x.m.map((r) => r[j])) }; }
    if (a.k === 'mat') {
      const m = a.rows.map((r) => r.map((c) => { const x = ev(c, ctx); if (!x.s) falla('Cada elemento de una matriz es un número.'); return x.s.length === 1 && x.s[0].k === '0' ? [] : solo(x.s) ? junto(x.s) : x.s; }));
      return m.length > 1 && m[0].length > 1 ? { m } : m.flat().length === 1 ? { s: m[0][0] } : { f: 2, v: m.flat() };
    }
    if (a.k === 'idx') { const x = ev(a.a, ctx), [i, j] = a.at, s = x.v && !j ? x.v[i - 1] : x.m && j ? x.m[i - 1]?.[j - 1] : null; return s ? { s } : falla(`No existe el elemento ${a.at.join('; ')} de ${forma(x)}.`); }
    if (a.k === 'call' && (a.f === 'max' || a.f === 'min') && a.args.length) {
      const xs = a.args.map((c) => { const x = ev(c, ctx); return x.s?.length && solo(x.s) ? junto(x.s)[0] : falla(x.s ? `«${a.f}( )» no se puede usar en la ecuación.` : `«${a.f}( )» pide un número, y recibe ${forma(x)}. Pide una componente, como ${a.f}(σ_1).`); });
      if (xs.length > 1) return xs.slice(1).reduce((p, x) => (U.sameDim(p.s[0].d, x.d) ? E1(`${a.f === 'max' ? 'Max' : 'Min'}[${p.s[0].k}, ${x.k}]`, x.d, { cam: p.s[0].cam || x.cam, gl: p.s[0].gl || x.gl }) : falla(`«${a.f}( )» compara ${dimTxt(p.s[0].d)} con ${dimTxt(x.d)}.`)), { s: [xs[0]] });
      return xs[0].cam ? { s: mide(a.f, xs) } : falla(`«${a.f}( )» busca en toda la placa, y lo que recibe no cambia de un punto a otro.`);
    }
    if (a.k === 'call' && a.args.length === 1) {
      const m = /^(?:int|\\int)_[({](.+)[)}]$/.exec(a.f), arg = a.args[0];
      if (m) {
        if (ctx.integ) falla('Hay una integral dentro de otra.');
        if (placa && ctx.res) falla('Un resultado todavía no puede ser una integral. Usa un bloque de GetDP.');
        const donde = idDe(doc, m[1]) ?? falla(`No hay ningún grupo, contorno, línea o relleno que se llame «${m[1]}».`), r = ev(arg, { integ: true });
        if (!r.s) falla(r.m && !placa ? `«${reg}» es un grupo de líneas y se lee como barras, donde ε(${nU()}) es un número y no hay matrices. Para una placa, la región es un relleno con nombre.` : r.m ? 'Dentro de la integral queda una matriz: falta multiplicar por la prueba.' : 'Dentro de la integral queda un vector: falta multiplicar por la prueba.');
        if (placa) {
          const b = donde === rid ? 1 : borde(m[1], donde);
          return { s: r.s.map((t) => (t.pt ? falla(`Un término en el punto ${nomP(t.pt)} no va dentro de la integral.`) : b !== 1 && (t.u?.der || t.w?.der) ? falla(`ε( ) va en la integral sobre «${reg}», no en la de un borde.`) : { ...t, d: U.mulDim(U.mulDim(t.d, dM), b === 1 ? dM : undefined), reg: b })) };
        }
        if (rid && donde !== rid) falla(`La integral es sobre «${m[1]}», pero la incógnita vive en «${reg}».`);
        return { s: r.s.map((t) => (t.pt ? falla(`Un término en el punto ${nomP(t.pt)} no va dentro de la integral.`) : { ...t, d: U.mulDim(t.d, dM), reg: 1 })) };
      }
      const f = X.normName(a.f);
      if (EPS.has(a.f)) {
        const an = arg.k === 'name' ? X.normName(arg.v) : null, q = an && quien(an); if (an && !own(cur, an)) noRec(arg.v); if (!q) falla(`ε( ) se aplica a «${nU()}» o a «${nW()}».`);
        if (!ctx.integ && !ctx.res) falla('ε( ) va dentro de la integral.');
        if (placa) {
          const g = (i, j) => (ctx.res && q === 'u' ? E1(`Comp${'XY'[j]}[{d ${nomU(i)}}]`, U.mulDim(uUn.d, dM, -1), { cam: true }).s : campo(q, i, null).map((c) => ({ ...c, d: U.mulDim(c.d, dM, -1), [q]: { i, der: 1, j } }))), xy = [...g(0, 1), ...g(1, 0)];
          return { f: 0, v: [g(0, 0), g(1, 1), ctx.res && q === 'u' ? junto(xy) : xy] }; // la tercera es el ángulo completo, γ_xy
        }
        return { s: [0, 1].map((i) => { const c = campo(q, i, null)[0]; return { ...c, d: U.mulDim(c.d, dM, -1), [q]: { i, der: 1 }, t: [`t${XY[i]}[]`] }; }) };
      }
      if (!own(cur, f) && MALOS.has(f)) noRec(a.f);
      if (own(FN, f)) { const x = ev(arg, ctx); return x.s?.length && solo(x.s) ? FN[f](junto(x.s)) : falla(x.s ? `«${a.f}( )» de «${nU()}» o de «${nW()}» no es lineal: no va en la ecuación.` : `«${a.f}( )» pide un número, y recibe ${forma(x)}.`); }
      if (placa && arg.k === 'name' && deRes(f) && !quien(f) && !comp(f)) return ctx.res ? enPunto(a.f, nombreF(a.f, null, ctx), punto(arg.v)) : falla(`«${a.f}(${arg.v})» es el valor en un punto: va en los resultados, no en la ecuación.`);
      if (quien(f) || comp(f)) return arg.k === 'name' ? nombreF(a.f, punto(arg.v), ctx) : falla(`«${a.f}( )» lleva el nombre de un punto, como ${a.f}(B).`);
      falla(`Todavía no sé traducir «${a.f}( )». Calcúlalo en una variable de A-CAD, o usa un bloque de GetDP.`);
    }
    return falla('Hay una parte de la fórmula que no sé traducir. Usa un bloque de GetDP.');
  };
  const ast = (s) => { try { return toAst(s.replace(/\\cdot\b/g, '*').replace(/\\([A-Za-z]+)/g, '$1')); } catch (e) { return falla(`No puedo leer «${s.trim()}»: ${e.message}. Lo que va dentro de la integral lleva paréntesis: int_(${reg ?? 'Barras'}) ( ... ).`); } };
  // «σ::E_{al}*ε(u)'MPa»: la unidad del final dice en qué unidad se pide el resultado (como en «x:expr'unidad»); sobre un dato, «(3)'mm», es parte del valor
  const conUnidad = (src, ctx) => {
    const m = /^([\s\S]*[)\]}])\s*'\s*([^\s'()=]+|\([^'()=]+\))\s*$/.exec(src), e = m && ev(ast(m[1]), ctx);
    if (!m || !todos(e).some((t) => t.u || t.w || t.cam || t.gl)) return { e: ev(ast(src), ctx), un: null };
    const un = unidad(m[2].replace(/^\((.*)\)$/, '$1')); if (!U.sameDim(uno(e).d, un.d)) falla(`«${m[1].trim()}» da ${dimTxt(uno(e).d)}, no ${un.n}.`);
    return { e, un };
  };

  // --- la ecuación
  const fe = fuente(args[0], 'ec');
  const ec = con(fe.at, () => {
    if (/[^:]:[^:]/.test(fe.src)) falla('El producto de tensores «σ:ε» se escribe con vectores: ε(w)^T*σ, donde σ::D*ε(u).');
    const l = fe.src.split(/={1,2}/); if (l.length !== 2) falla(`La ecuación lleva un signo «==», por ejemplo ${EJF.ec}`);
    const izq = ev(ast(l[0]), {}), der = l[1].trim() === '0' ? null : ev(ast(l[1]), {});
    if (placa && izq.s?.length && der?.s?.length) { const [p, q] = [izq, der].map((e) => uno(e).d), z = U.mulDim(p, q, -1); if (U.sameDim(z, dM) || U.sameDim(z, U.powDim(dM, -1))) falla(`A un lado de la ecuación le falta el espesor: el izquierdo da ${dimTxt(p)} y el derecho ${dimTxt(q)}.`); }
    const r = der ? mas(izq, neg(der)) : izq;
    if (!r.s) falla(`La ecuación queda como vector: falta multiplicar por la prueba «${nW()}».`);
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
      const ln = x.a.args[0].v, lid = idDe(doc, ln), b = placa && lid && !doc.pts[lid] ? borde(ln, lid) : null, p = b ? null : placa && !lid ? falla(`«${ln}» no es un punto ni un borde del dibujo.`) : punto(ln), v = ev(lados[1 - i].a, {}); if (!esCoef(v)) falla(`El valor de «${x.n}» debe ser un dato.`);
      const k = /^-?0(?:\.0*)?(?:\*|$)/.test(v.s[0].k) ? '0' : v.s[0].k;
      if (v.s[0].k !== '0' && !U.sameDim(v.s[0].d, uUn.d)) falla(`«${x.n}» se mide en ${dimTxt(uUn.d)}, y la condición da ${dimTxt(v.s[0].d)}.`);
      cond.push({ at: f.at, p, b, comps: x.c[1] === null ? [0, 1] : [x.c[1]], k });
    });
  }
  if (!cond.length) falla('Faltan los apoyos: sin ellos no hay una solución única.');

  // --- los resultados
  const res = [];
  for (const it of lista(args[2])) {
    const f = fuente(it, 'res');
    con(f.at, () => {
      if (/=/.test(f.src)) falla(`«${f.n}» es una ecuación, y un resultado es una expresión, por ejemplo ${EJF.res}`);
      const uns = [], r = conUnidad(f.src, { res: true, uns }), e = r.e, ms = todos(e), pt = ms.find((t) => t.pt)?.pt ?? null, d = ms[0]?.d; let un = r.un;
      if (e.m) falla(`El resultado «${f.n}» es una matriz: pide sus elementos uno por uno.`);
      if (ms.some((t) => t.w)) falla(`El resultado «${f.n}» usa la prueba «${w}».`);
      if (!ms.some((t) => t.u || t.cam || t.gl)) falla(`El resultado «${f.n}» no depende de la incógnita «${u}»: calcúlalo en A-CAD.`);
      if (pt && ms.some((t) => t.u && t.pt !== pt)) falla(`El resultado «${f.n}» mezcla un punto con las barras.`);
      if (!pt && ms.some((t) => t.u && !t.u.der)) falla(`«${f.n}» cambia a lo largo de la barra: pide el valor en un punto, como ${u}(B).`);
      if (ms.some((t) => !U.sameDim(t.d, d))) falla(`Las componentes del resultado «${f.n}» tienen unidades distintas: pídelas por separado.`);
      const au = U.autoUnit(1, d), n = f.at ? f.n : f.n.replace(/'(?:\([^()]*\)|[^'();,\]])*$/, '').trim(); un ??= uns.find((x) => U.sameDim(x.d, d)); // sin unidad propia, la de la fórmula que usa
      if (placa) {
        const [, base, arg] = /^([^()]+)(\([^()]+\))$/.exec(n) ?? [0, n, ''], cs = partes(e);
        res.push({ n, un: un ?? (U.sameDim(d, uUn.d) ? uUn : au ? { n: au.name, f: au.f ?? 1 } : { n: d ? 'SI' : '', f: 1 }), campo: ms.some((t) => t.cam), c: cs.map((s, i) => ({ n: e.v ? `${base}_${cs.length === 2 ? XY[i] : i + 1}${arg}` : n, k: s.length ? junto(s)[0].k : '0' })), max: ms.length === 1 ? muestras.find((m) => m.tipo !== 'pt' && ms[0].k === `#${m.r}`) ?? null : null });
        return;
      }
      res.push({ n, un: un ?? (U.sameDim(d, uUn.d) ? uUn : au ? { n: au.name, f: au.f ?? 1 } : { n: 'SI', f: 1 }), pt, c: e.v ?? [e.s], vec: !!e.v });
    });
  }
  // una igualdad sobre la incógnita que quedó fuera de FEModel casi seguro es un apoyo olvidado
  const usadas = new Set([fe.at, ...cond.map((c) => c.at)]);
  const sueltas = Object.keys(cur).filter((n) => cur[n]?.formula && !usadas.has(n) && /=/.test(cur[n].fn.body) && new RegExp(`(?:^|[^\\p{L}\\p{N}_])${u}(?:_[xy])?\\s*\\(`, 'u').test(cur[n].fn.body));
  return { u, w, uUn, reg, rid, placa, cte, fijas, bordes, muestras, sueltas, esc, escTxt: args[3] || '1', ecTxt: fe.src.trim(), ec, dE: ec.s[0].d, cond, res, par, cargas, id, nomP };
}
