// Modelos de elementos finitos escritos con objetos, en cualquier texto del dibujo:
//   u:UnknownFun(Barras; [1'mm; 1'mm])   w:TestFun(u)   Ec::int_(Barras) (…) == F*w(B)   c1::u(A) == 0   m:FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10)
// La región dice de qué se trata: un grupo de líneas son barras, y ε(u) es un número (lo que se estira cada una); un relleno es una placa, y ε(u) es el vector [ε_x; ε_y; γ_xy].
// UnknownFun (la función incógnita), TestFun (la función de prueba) y FEModel (el modelo) reciben nombres y formulas SIN calcularlos (como odesolve): por eso no son clases de %class. Se atienden al definir la variable (tvars.js).
// Aqui se lee y se revisa lo escrito, sin mirar la forma del dibujo, para que el error salga al escribir; la forma y los archivos van en onelab.js.
import * as X from './expr.js';
import * as U from './units.js';
import { nameToId, NAMED } from './names.js';
import { toAst } from './symbolic.js';
import { splitArgs, wholeBracket } from './tvars.js';
import { revisaGeneral, revisaIncognita, OBJ_GEN } from './femdoc.js';

export const KAPPA = new Set(['κ', 'ϰ', 'kappa', 'varkappa']), GAMMA = new Set(['γ', 'gamma']); // la curvatura de una viga y su deformación por cortante
export const EPS = new Set(['ε', 'ɛ', 'ϵ', 'eps', 'epsilon', 'varepsilon']);
// GetDP lee un entero sin punto como int de 32 bits y lo desborda sin avisar (69000000000 Pa -> 280523264): desde diez cifras lleva punto
export const conPunto = (s) => (/^-?\d{10,}$/.test(s) ? s + '.' : s);
export const num = (x) => conPunto(String(Number(x.toPrecision(12))));
export const falla = (m) => { throw new Error(m); };
const EJ = { UnknownFun: "UnknownFun(Barras; [1'mm; 1'mm])", TestFun: 'TestFun(u)', FEModel: 'FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10)', unidad: "[1'mm; 1'mm]" };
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
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const idDe = (doc, n) => nameToId(X.normName(n)) ?? (NAMED.some(([c]) => doc[c]?.[n]) ? n : null);
// Un nombre que no existe en ese punto. El mismo texto que el evaluador (tvars.js dice ademas si se define mas abajo), salvo que su definicion haya fallado.
let MALOS = new Set();
const noRec = (n) => falla(MALOS.has(X.normName(n)) ? `«${n}» tiene un error: corrígelo primero` : `No reconozco «${n}» (no hay una variable con ese nombre)`);

// ---- 1. Los objetos
const OBJ = ['Mesh', 'UnknownFun', 'TestFun', 'FEModel', 'RegionFun', 'InfiniteShell', 'Steady', 'Harmonic', 'Transient', 'Modes', 'Iterate'], INI = /^\s*(Mesh|UnknownFun|Unknown|TestFun|FEModel|RegionFun|InfiniteShell|Steady|Harmonic|Transient|Modes|Iterate)\s*\(/i; // «Unknown» fue el nombre de UnknownFun por unas horas: se reconoce para decirlo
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
  if (cls === 'Mesh') {
    const lista = s => wholeBracket(s) ? splitArgs(s.slice(1, -1), true) : [s];
    if (a.length !== 2 || !a.every(Boolean)) falla("Usa Mesh(Placa; 5'mm) o Mesh(Viga; Divisions(20)).");
    const zonas = lista(a[0]), medidas = lista(a[1]);
    if (zonas.length !== medidas.length) falla('Mesh necesita una medida por cada zona.');
    const reglas = zonas.map((zona, i) => {
      const div = /^Divisions\s*\((.*)\)$/s.exec(medidas[i]);
      const { value, dim } = X.evalExpr(div ? div[1] : medidas[i], { vars: cur });
      if (div) {
        if (dim || !Number.isSafeInteger(value) || value < 1) falla('Divisions necesita un entero positivo sin unidad.');
        return { zona, divisiones: value };
      }
      if (dim?.[0] !== 1 || dim.slice(1).some(Boolean) || !Number.isFinite(value) || value <= 0)
        falla("Mesh necesita una longitud positiva con unidad, por ejemplo 5'mm. Para dividir una línea usa Divisions(20).");
      return { zona, longitud: value };
    });
    return obj({ regions: { str: a[0] }, sizes: { str: a[1] } }, { reglas });
  }
  if (OBJ_GEN.includes(cls)) { if (!a.length || !a[0]) falla(`${cls} necesita sus datos entre paréntesis.`); return obj(Object.fromEntries(a.map((x, i) => [`arg${i + 1}`, { str: x.trim() }]))); }
  if (cls === 'UnknownFun') {
    if (a.length < 2 || a.length > 3 || !a[0] || !a[1]) falla(`UnknownFun lleva la región y la unidad, por ejemplo u:${EJ.UnknownFun}`);
    const id = wholeBracket(a[0]) ? null : idDe(doc, a[0]), nat = { nat: true, cls, arg: a.map((x) => x.trim()) };
    if (!wholeBracket(a[0]) && !own(cur, X.normName(a[0])) && !idDe(doc, a[0])) falla(`No hay ningún grupo, contorno, línea o relleno que se llame «${a[0]}».`);
    if (doc.pts?.[id]) falla(`«${a[0]}» no es una línea, un grupo de líneas ni un relleno.`);
    const q = revisaIncognita(doc, X.normName(name), nat, cur);
    const un = q.un;
    return obj({ region: { str: a[0] }, unit: q.vec ? { mat: q.comps.map((c) => [c ? un.f : 0]), d: un.d, pu: un.n, pf: un.f } : { v: un.f, d: un.d, pu: un.n, pf: un.f } });
  }
  if (cls === 'TestFun') {
    if (a.length !== 1 || !a[0]) falla(`TestFun lleva el nombre de la incógnita, por ejemplo w:${EJ.TestFun}`);
    const n = X.normName(a[0]); if (!own(cur, n)) noRec(a[0]);
    if (cur[n].gen?.nat !== true || cur[n].gen.cls !== 'UnknownFun') falla(`«${a[0]}» no es una incógnita. Defínela antes, por ejemplo u:${EJ.UnknownFun}`);
    return obj({ unknown: { str: n } });
  }
  if (a.length < 2 || a.length > 5 || !a[0]) falla(`FEModel lleva la ecuación, los apoyos, los resultados, la escala y, si hace falta, el origen, por ejemplo m:${EJ.FEModel}`);
  const esc = escalaDe(a[3], cur); revisaGeneral(doc, a, cur);
  return obj({ equation: { str: a[0] }, supports: { str: a[1] }, results: { str: a[2] ?? '' }, scale: { v: esc, r: false }, ...(a[4] ? { origin: { str: a[4] } } : {}) });
}
// «N:E_{al}*ε(u)» con un solo «:»: el evaluador no sabe qué es ε(u) y su motivo despista. Devuelve el motivo real, o null si la definicion no usa una incógnita.
export function modelHint(name, expr, cur) {
  if (INI.test(expr) || /^\s*femsolve\s*\(/.test(expr)) return null;
  const sueltos = String(expr).replace(/\.\s*[\p{L}_][\p{L}\p{N}_{}]*(?:\([^()]*\))?/gu, ' '); // «S.u(B)» lee un resultado: no usa la incógnita u
  for (const t of sueltos.match(/[\p{L}_][\p{L}\p{N}_]*/gu) || []) for (const n of [t, t.replace(/_[xy]$/, '')]) {
    if (own(cur, n) && cur[n].gen?.cls === 'Body') return `«${n}» no tiene lo que pide «${String(expr).trim()}». Si es una cara o una arista, ya no está en la pieza.`;
    if (own(cur, n) && cur[n].gen?.nat && cur[n].gen.cls !== 'FEModel') return `«${n}» todavía no tiene un valor. Una fórmula con ella se define con dos veces «:», así: ${name}::${String(expr).trim()}`;
  }
  return null;
}
// El modelo ya leido, para exportarlo
export const modelArgs = (expr) => argsDe(expr, INI.exec(expr)[0].length);
export function escalaDe(s, cur) {
  if (!s) return 1;
  if (s.includes(':')) falla(`La escala se escribe como una división: ${s.replace(/\s*:\s*/, '/')}`);
  const r = X.evalExpr(s, { vars: cur }); return r.dim || !(r.value > 0) ? falla('La escala es un número mayor que cero y sin unidad, por ejemplo 1/10.') : r.value;
}
