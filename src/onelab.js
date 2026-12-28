// Exportar a ONELAB: lee del dibujo un texto «## Modelo» con la ecuacion escrita por el usuario y arma el .geo (Gmsh) y el .pro (GetDP).
// Sin DOM. Por ahora solo barras rectas que trabajan a lo largo de su eje: lo que no entiende lo rechaza con un mensaje, no lo adivina.
import * as X from './expr.js';
import * as U from './units.js';
import { elementNames, geoClassOf } from './geo.js';
import { grpLeaves, ctrMembers } from './model.js';
import { varsOf, textVarErrors } from './params.js';
import { dimShown } from './dims.js';
import { textDefs } from './tvars.js';
import { vecArrow } from './vectors.js';
import { toAst } from './symbolic.js';
import { tr } from './i18n.js';

const XY = ['x', 'y'];
const EPS = new Set(['ε', 'ɛ', 'ϵ', 'eps', 'epsilon', 'varepsilon']);
const EJ_INC = '**Incógnita:** $u$, vector en $Barras$, en mm; prueba $w$';
const num = (x) => String(Number(x.toPrecision(12)));
// palabras de GetDP (comprobadas en la 3.6: las rechaza como nombre) y las que usa este programa
const RESERVA = /^(?:Region|Function|Name|Value|Case|Type|Str|Print|Integral|Galerkin|File|In|All|Pi|For|EndFor|If|Else|ElseIf|EndIf|Exp|Sin|Cos|Tan|Asin|Acos|Atan|Sinh|Cosh|Tanh|Fabs|Floor|Ceil|Round|Sign|Modulo|Hypot|Rand|Log|Sqrt|Min|Max|Time|DTime|Theta|Group|Entity|Format|Quantity|Printf|Include|Return|Macro|Call|Operation|System|Support|Constraint|Update|Break|Test|While|Integration|Jacobian|Formulation|Resolution|PostProcessing|PostOperation|Equation|Generate|Solve|Global|Local|Term|Dof|d|Tangent|Vector|CompX|CompY|Todo|tx|ty|Jac|Int|R_|P_|C_)$/;
const falla = (m) => { throw new Error(m); };

// ---- 1. El texto «## Modelo»: renglones «**Rótulo:** contenido» y bloques de código
const LLANO = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function leeModelo(doc, avisos) {
  const ts = Object.values(doc.texts).filter((t) => /^#+\s*modelo\s*$/i.test(String(t.text).split('\n')[0]));
  if (ts.length !== 1) falla(ts.length ? 'Hay más de un texto «## Modelo»: deja uno.' : 'Falta el modelo: escribe un texto que empiece con «## Modelo» y tenga la incógnita, la ecuación, las condiciones y los resultados.');
  const R = {}, lit = {};
  let cur = null, cod = null;
  for (const ln of ts[0].text.split('\n').slice(1)) {
    if (cod) { if (/^\s*```\s*$/.test(ln)) cod = null; else cod.push(ln); continue; }
    const m = /^\s*(?:[-*]\s+)?\*\*(.+?):?\*\*:?\s*(.*)$/.exec(ln);
    if (m) { cur = LLANO(m[1]).replace(/s$/, ''); if (!cur.startsWith('getdp')) R[cur] = (R[cur] ? R[cur] + '; ' : '') + m[2]; continue; }
    if (/^\s*```/.test(ln)) {
      if (!cur?.startsWith('getdp')) falla('Un bloque de código necesita encima el rótulo **GetDP:** o **GetDP en Operation:**.');
      cod = lit[/^getdp(?:\s*,?\s*en)?\s*(\w*)$/.exec(cur)?.[1] || 'final'] ??= []; continue;
    }
    if (!ln.trim()) cur = null; else if (cur && !cur.startsWith('getdp')) R[cur] += ' ' + ln.trim();
  }
  for (const k of Object.keys(R)) if (!['incognita', 'ecuacion', 'condicion', 'condicione', 'resultado', 'escala'].includes(k)) falla(`No conozco el rótulo «${k}». Uso: Incógnita, Ecuación, Condiciones, Resultados, Escala y GetDP.`);
  const SEC = ['group', 'function', 'constraint', 'equation', 'quantity', 'operation', 'final'];
  for (const [k, l] of Object.entries(lit)) {
    if (!SEC.includes(k)) falla(`GetDP en «${k}»: las partes son ${SEC.slice(0, -1).join(', ')}, o ninguna (va al final).`);
    const a = l.join('\n'), b = a.replace(/[“”]/g, '"').replace(/\u00a0/g, ' ').replace(/\p{Cf}/gu, ''); // el teclado del iPad mete comillas curvas y letras invisibles
    if (a !== b) avisos.push('En el bloque de GetDP cambié comillas curvas o quité letras invisibles.');
    lit[k] = b;
  }
  return { inc: R.incognita, ec: R.ecuacion, cond: R.condicione ?? R.condicion, res: R.resultado, esc: R.escala, lit };
}
// Separa por «;» fuera de las fórmulas
const items = (s) => String(s ?? '').split(/;(?=(?:[^$]*\$[^$]*\$)*[^$]*$)/).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean);
const mats = (s) => [...s.matchAll(/\$\$?([^$]+)\$\$?/g)].map((m) => m[1].trim());
// Lo que queda fuera de las fórmulas (cada una es «§»): si no es lo esperado se rechaza, porque ignorarlo quitaría en silencio un apoyo o una carga
const fuera = (s) => String(s ?? '').replace(/\$\$?[^$]+\$\$?/g, '§').trim();

// ---- 2. La conversión
// Devuelve { geo, pro, avisos }, o lanza un error con lo que hay que corregir. No cambia el dibujo. nombre: sin espacios ni acentos (ver onelabBase).
export function exportOnelab(doc, nombre = 'modelo') {
  X.setAngleMode(doc); // unidad del dibujo, punto o coma decimal, angulos
  const avisos = [];
  const vars = varsOf(doc), malas = textVarErrors(doc) || [];
  if (malas.length) falla(`El dibujo tiene un error en ${malas.map((e) => e.key.split('|')[0] + ': ' + e.msg).join('; ')}`);
  const md = leeModelo(doc, avisos), nombres = elementNames(doc);
  const idDe = (n) => nombres.get(X.normName(n)) ?? (geoClassOf(doc, n) ? n : null);
  const dimTxt = (d) => U.unitMsg(d);
  const unidad = (s) => { try { return { n: s, ...U.parseUnit(s) }; } catch (e) { return falla(`No conozco la unidad «${s}».`); } };

  // nombres de GetDP: letras sin acento, griegas con su nombre. K: un comentario o un rotulo del archivo, en el idioma de la app
  const G = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', Δ: 'D', ε: 'eps', λ: 'lambda', μ: 'mu', ν: 'nu', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ω: 'omega', θ: 'theta' };
  const ascii = (s) => s.replace(/[α-ωΑ-Ω]/g, (c) => G[c] ?? c).replace(/²/g, '^2').replace(/³/g, '^3').replace(/·/g, '.').replace(/°/g, 'grados ').replace(/[{}]/g, '').normalize('NFD').replace(/[^\x20-\x7e]/g, '');
  const K = (s) => ascii(tr(s));
  const usados = new Map(), hechos = new Map();
  const id = (n) => {
    if (hechos.has(n)) return hechos.get(n);
    let s = n.replace(/[α-ωΑ-Ω]/g, (c) => G[c] ?? 'x').normalize('NFD').replace(/[^A-Za-z0-9_]/g, '');
    if (/^\d|^$/.test(s) || RESERVA.test(s)) s = 'm_' + s;
    while (usados.has(s)) s += '_';
    usados.set(s, n); hechos.set(n, s); return s;
  };

  // --- la escala y la incógnita
  let esc = 1;
  if (md.esc) { const m = /^(\d+(?:[.,]\d+)?)\s*:\s*(\d+(?:[.,]\d+)?)$/.exec(md.esc.replace(/\$/g, '').trim()); esc = m ? parseFloat(m[1].replace(',', '.')) / parseFloat(m[2].replace(',', '.')) : falla('Escala: escribe por ejemplo «**Escala:** 1:10».'); }
  const aM = 1 / U.unitsPerM() / esc; // de unidades del dibujo a metros reales
  const mi = /^\$(.+?)\$\s*,\s*(vector|escalar)\s+en\s+\$(.+?)\$\s*,\s*en\s+([^;$]+?)\s*;\s*prueba\s+\$(.+?)\$\.?$/i.exec(md.inc ?? '');
  if (!mi) falla(`Falta la incógnita, o no la entiendo. Ejemplo: ${EJ_INC}`);
  const [, u, tipo, reg, uu, w] = mi, uUn = unidad(uu);
  if (/escalar/i.test(tipo)) falla('Por ahora solo se resuelve una incógnita vector sobre barras.');
  for (const n of [u, w]) if (vars[X.normName(n)] || idDe(n)) falla(`«${n}» ya es una variable o un elemento del dibujo: la incógnita y la prueba necesitan otro nombre.`);

  // --- las barras y los nodos
  const rid = idDe(reg) ?? falla(`No hay ningún grupo, contorno o línea que se llame «${reg}».`);
  const cls = geoClassOf(doc, rid), k0 = { lines: 'ln', arcs: 'ar', splines: 'sp', circles: 'ci', ellipses: 'el' };
  const miem = cls === 'grps' ? grpLeaves(doc, rid) : cls === 'ctrs' ? ctrMembers(doc, rid) : [{ k: k0[cls] ?? falla(`«${reg}» no es una línea ni un grupo de líneas.`), id: rid }];
  const barras = [];
  for (const it of miem) {
    if (['tx', 'co', 'pt', 'ha'].includes(it.k)) continue;
    if (it.k !== 'ln') falla(`«${reg}» tiene ${it.id}, que no es una línea recta. ε(u) en barras solo vale en rectas.`);
    const l = doc.lines[it.id];
    if (l.vec) falla(`«${reg}» tiene el vector ${l.name ?? it.id}: una carga no es una barra.`);
    if (l.ltype === 'constructiva') { avisos.push(`${it.id} es una línea constructiva: no se exporta.`); continue; }
    barras.push({ n: l.name ?? it.id, a: l.a, b: l.b });
  }
  if (!barras.length) falla(`«${reg}» no tiene líneas.`);
  const P = (p) => doc.pts[p], dist = (p, q) => Math.hypot(P(p).x - P(q).x, P(p).y - P(q).y);
  const ptos = barras.flatMap((b) => [b.a, b.b]), tam = Math.max(...ptos.map((p) => dist(p, ptos[0])));
  const nodos = [], nodoDe = (p) => nodos.findIndex((n) => dist(n, p) <= 1e-6 * tam);
  for (const p of ptos) if (nodoDe(p) < 0) nodos.push(p);
  for (let i = 0; i < nodos.length; i++) for (let j = 0; j < i; j++) if (dist(nodos[i], nodos[j]) < 0.01 * tam) falla(`${P(nodos[i]).name ?? nodos[i]} y ${P(nodos[j]).name ?? nodos[j]} casi coinciden, pero no se tocan. Únelos.`);
  const vistas = new Set();
  for (const b of barras) {
    b.i = nodoDe(b.a); b.j = nodoDe(b.b); b.L = dist(b.a, b.b) * aM;
    const k = [b.i, b.j].sort((x, y) => x - y).join();
    if (b.i === b.j) falla(`La barra ${b.n} mide cero.`);
    if (vistas.has(k)) falla(`La barra ${b.n} está dibujada dos veces.`);
    vistas.add(k);
    for (const [q, p] of nodos.entries()) if (q !== b.i && q !== b.j) {
      const e = P(b.a), f = P(b.b), t = ((P(p).x - e.x) * (f.x - e.x) + (P(p).y - e.y) * (f.y - e.y)) / dist(b.a, b.b) ** 2, d = Math.hypot(e.x + t * (f.x - e.x) - P(p).x, e.y + t * (f.y - e.y) - P(p).y);
      if (t > 0 && t < 1 && d < 1e-3 * tam) falla(`El nodo ${P(p).name ?? p} cae en medio de la barra ${b.n}: parte la barra ahí, o no quedan unidas.`);
    }
  }
  for (const [i, b] of barras.entries()) for (const c of barras.slice(0, i)) {
    const [p, q, r, s] = [b.a, b.b, c.a, c.b].map(P), lado = (e, f, g) => (f.x - e.x) * (g.y - e.y) - (f.y - e.y) * (g.x - e.x);
    if (new Set([b.i, b.j, c.i, c.j]).size === 4 && lado(p, q, r) * lado(p, q, s) < 0 && lado(r, s, p) * lado(r, s, q) < 0) avisos.push(`Las barras ${c.n} y ${b.n} se cruzan sin un nodo: ahí no quedan unidas.`);
  }
  const usoPt = new Map(); // nodo -> nombre con el que lo llama el modelo
  const punto = (n) => {
    const p = idDe(n), q = p && doc.pts[p] ? nodoDe(p) : falla(`«${n}» no es un punto del dibujo.`);
    if (q < 0) falla(`El punto «${n}» no es un extremo de ninguna barra de «${reg}».`);
    if (!usoPt.has(q)) usoPt.set(q, n);
    return usoPt.get(q);
  };
  // cada cota puesta entre dos nodos tiene que decir lo mismo que se exporta
  for (const k of Object.values(doc.cons)) {
    if (k.t !== 'DIST' || k.vec || k.hidden || k.refs.length !== 2 || !k.refs.every((r) => doc.pts[r]) || k.refs.some((r) => nodoDe(r) < 0)) continue;
    const un = k.du ? U.parseUnit(k.du) : null; if (un?.d && !U.sameDim(un.d, U.parseUnit('m').d)) continue;
    const dice = dimShown(doc, k) * (un ? un.f : 1 / U.unitsPerM()), sale = dist(...k.refs) * aM;
    if (Math.abs(dice / sale - 1) > 1e-4) falla(`La cota ${k.name} dice ${num(dice)} m, pero con la escala ${md.esc ?? '1:1'} se exportarían ${num(sale)} m. Revisa «**Escala:**».`);
  }

  // --- las fórmulas: una suma de términos «k · u · w», con su magnitud
  const par = new Map(), dM = U.parseUnit('m').d;
  const usaVar = (n) => {
    const nn = X.normName(n), v = Object.hasOwn(vars, nn) ? vars[nn] : null;
    if (!v) falla(X.isReservedName(nn) ? `«${n}» es una constante o función de A-CAD, no una variable tuya. Usa otro nombre, por ejemplo ${n}_{b}.` : `No conozco «${n}». Defínelo en un texto, por ejemplo $${n}:1'mm$.`);
    if (typeof v.v !== 'number' || !Number.isFinite(v.v) || v.mat || v.vec || v.fn) falla(`«${n}» no es un número.`);
    if (!par.has(nn)) par.set(nn, { n, v, id: id(n) });
    return { v, id: par.get(nn).id };
  };
  const E1 = (k, d) => ({ s: [{ k, d, u: null, w: null, t: [], pt: null, reg: null }] });
  const esCoef = (e) => e.s?.length === 1 && !e.s[0].u && !e.s[0].w && !e.s[0].t.length;
  const porM = (a, b) => {
    if ((a.u && b.u) || (a.w && b.w)) falla(a.u ? `La ecuación multiplica «${u}» por sí misma (no es lineal). Eso va en un bloque de GetDP.` : `La prueba «${w}» aparece dos veces en un término.`);
    if (a.pt && b.pt && a.pt !== b.pt) falla(`Un término mezcla los puntos ${a.pt} y ${b.pt}.`);
    return { k: a.k === '1' ? b.k : b.k === '1' ? a.k : `${a.k}*${b.k}`, d: U.mulDim(a.d, b.d), u: a.u ?? b.u, w: a.w ?? b.w, t: [...a.t, ...b.t], pt: a.pt ?? b.pt, reg: a.reg ?? b.reg };
  };
  const porS = (a, b) => a.flatMap((x) => b.map((y) => porM(x, y)));
  const por = (a, b) => (a.v && b.v ? { s: [...porS(a.v[0], b.v[0]), ...porS(a.v[1], b.v[1])] } : a.v ? { v: a.v.map((c) => porS(c, b.s)) } : b.v ? { v: b.v.map((c) => porS(a.s, c)) } : { s: porS(a.s, b.s) });
  const neg = (e) => { const f = (s) => s.map((m) => ({ ...m, k: m.k.startsWith('-') ? m.k.slice(1) : '-' + m.k })); return e.v ? { v: e.v.map(f) } : { s: f(e.s) }; };
  const mas = (a, b) => {
    if (!a.v !== !b.v) falla('Una suma mezcla un vector con un número.');
    const ma = (a.v ?? [a.s]).flat()[0], mb = (b.v ?? [b.s]).flat()[0];
    if (!U.sameDim(ma.d, mb.d)) falla(`Una suma mezcla ${dimTxt(ma.d)} con ${dimTxt(mb.d)}. Revisa las unidades de las variables.`);
    return a.v ? { v: a.v.map((c, i) => [...c, ...b.v[i]]) } : { s: [...a.s, ...b.s] };
  };
  const campo = (q, i, pt) => [{ k: '1', d: uUn.d, u: q === u ? { i, der: 0 } : null, w: q === w ? { i, der: 0 } : null, t: [], pt, reg: null }];
  const comp = (n) => { for (const q of [u, w]) for (const i of [0, 1]) if (n === `${q}_${XY[i]}`) return [q, i]; return null; };
  const cargas = new Map();
  const nombreF = (n, pt = null) => {
    if (n === u || n === w) return { v: [0, 1].map((i) => campo(n, i, pt)) };
    const c = comp(n); if (c) return { s: campo(c[0], c[1], pt) };
    if (n === 'π' || n === 'pi') return E1('Pi');
    const q = usaVar(n), kv = Object.values(doc.cons).find((k) => k.vec && k.name === X.normName(n));
    if (!kv) return E1(q.id, q.v.d);
    const f = vecArrow(doc, doc.lines[kv.vec]), z = (x) => (Math.abs(x) < 1e-12 ? 0 : x);
    cargas.set(kv.vec, { id: q.id, dir: [z(f.dir.x), z(f.dir.y)] });
    return { v: [0, 1].map((i) => [{ ...E1(`${q.id}_${XY[i]}`, q.v.d).s[0], vec: kv.vec }]) };
  };
  const ev = (a, ctx) => {
    if (a.k === 'num') return E1(String(a.v).replace(',', '.'));
    if (a.k === 'unit') { const q = unidad(a.v); return E1(num(q.f), q.d); }
    if (a.k === 'name') return nombreF(a.v);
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
        if (idDe(m[1]) !== rid) falla(`La integral es sobre «${m[1]}», pero la incógnita vive en «${reg}».`);
        const r = ev(arg, { integ: true }); if (r.v) falla('Dentro de la integral queda un vector: falta multiplicar por la prueba.');
        return { s: r.s.map((t) => (t.pt ? falla(`Un término en el punto ${t.pt} no va dentro de la integral.`) : { ...t, d: U.mulDim(t.d, dM), reg: 1 })) };
      }
      if (EPS.has(a.f)) {
        if (arg.k !== 'name' || (arg.v !== u && arg.v !== w)) falla(`ε( ) se aplica a «${u}» o a «${w}».`);
        if (!ctx.integ && !ctx.res) falla('ε( ) va dentro de la integral.');
        return { s: [0, 1].map((i) => { const c = campo(arg.v, i, null)[0], q = c.u ? 'u' : 'w'; return { ...c, d: U.mulDim(c.d, dM, -1), [q]: { i, der: 1 }, t: [`t${XY[i]}[]`] }; }) };
      }
      if ((a.f === u || a.f === w || comp(a.f)) && arg.k === 'name') return nombreF(a.f, punto(arg.v));
      falla(`Todavía no sé traducir «${a.f}( )». Calcúlalo en una variable de A-CAD, o usa un bloque de GetDP.`);
    }
    return falla('Hay una parte de la fórmula que no sé traducir. Usa un bloque de GetDP.');
  };
  const lee = (s, ctx) => {
    let ast; try { ast = toAst(s.replace(/\\cdot\b/g, '*').replace(/\\([A-Za-z]+)/g, '$1')); } catch (e) { falla(`No puedo leer «${s}»: ${e.message}. Lo que va dentro de la integral lleva paréntesis: int_(${reg}) ( ... ).`); }
    return ev(ast, ctx);
  };

  // --- la ecuación
  const ecs = mats(md.ec ?? ''); if (!/^§\.?$/.test(fuera(md.ec))) falla('Escribe una sola ecuación, por ejemplo **Ecuación:** $int_(Barras) (E_{b}*A_{b}*ε(u)*ε(w)) = F*w(B)$');
  const lados = ecs[0].split(/={1,2}/); if (lados.length !== 2) falla('La ecuación lleva un signo =.');
  const izq = lee(lados[0], {}), der = lados[1].trim() === '0' ? null : lee(lados[1], {}), ec = der ? mas(izq, neg(der)) : izq;
  if (ec.v) falla(`La ecuación queda como vector: falta multiplicar por la prueba «${w}».`);
  const dE = ec.s[0].d;
  for (const t of ec.s) {
    if (!t.w) falla(`Un término no lleva la prueba «${w}»: ${t.k}.`);
    if (!t.reg && !t.pt) falla(`Un término no dice dónde va: usa int_(${reg}) ( ... ) o un punto, como ${w}(B).`);
    if (t.u && t.u.der !== t.w.der) falla(`No sé traducir un término que mezcla ε(${u}) con ${w}, o al revés. Usa un bloque de GetDP.`);
  }
  if (!ec.s.some((t) => t.u)) falla(`La ecuación no tiene la incógnita «${u}».`);
  // una carga dibujada en un nodo y aplicada en otro (o en ninguno) casi seguro es un error
  for (const [lid, l] of Object.entries(doc.lines)) {
    if (!l.vec) continue;
    const n = doc.cons[l.vec.d]?.name, toca = [l.a, l.b].map(nodoDe).filter((q) => q >= 0), en = new Set(ec.s.filter((t) => t.pt && new RegExp(`(^|[^A-Za-z0-9_])${cargas.get(lid)?.id}_[xy]\\b`).test(t.k)).map((t) => t.pt));
    if (!cargas.has(lid)) { if (toca.length) avisos.push(`La carga ${n} está dibujada en ${toca.map((q) => P(nodos[q]).name ?? nodos[q]).join(' y ')}, pero la ecuación no la usa.`); continue; }
    for (const p of en) if (!toca.some((q) => usoPt.get(q) === p)) falla(`La ecuación aplica ${n} en ${p}, pero la flecha no toca ese punto.`);
  }

  // --- condiciones
  const cond = [[], []];
  for (const it of items(md.cond)) {
    const m = mats(it), e = m[0]?.split('=');
    if (!/^§\s+en\s+§(?:\s*(?:,|,?\s*[ye]\b)\s*(?:en\s+)?§)*$/i.test(fuera(it)) || e.length !== 2) falla(`Condiciones: no entiendo «${it}». La igualdad y cada punto van entre $, por ejemplo $u = 0$ en $A$ y $C$.`);
    const q = e[0].trim(), c = q === u ? [0, 1] : comp(q)?.[0] === u ? [comp(q)[1]] : falla(`La condición es sobre «${q}», no sobre «${u}».`);
    const v = lee(e[1], {}); if (!esCoef(v)) falla(`El valor de «${q}» debe ser un dato.`);
    if (v.s[0].k !== '0' && !U.sameDim(v.s[0].d, uUn.d)) falla(`«${q}» se mide en ${dimTxt(uUn.d)}, y la condición da ${dimTxt(v.s[0].d)}.`);
    for (const n of m.slice(1)) for (const i of c) { const p = punto(n); if (cond[i].some((x) => x.p === p)) falla(`Hay dos condiciones para ${u}_${XY[i]} en ${n}.`); cond[i].push({ p, v: v.s[0].k }); }
  }
  if (!cond[0].length && !cond[1].length) falla('Faltan las condiciones: sin apoyos no hay una solución única.');
  mecanismo(barras, nodos, P, cond, ec, usoPt);

  // --- resultados
  const res = [];
  for (const it of items(md.res)) {
    const m = mats(it)[0], q = /\$\s+en\s+(\S+)\s*$/.exec(it); if (!/^§\s+en\s+\S+$/i.test(fuera(it)) || !q) falla(`Resultados: no entiendo «${it}». Cada uno lleva su fórmula entre $ y su unidad, separados por «;»: $N = E_{b}*A_{b}*ε(u)$ en N; $u(B)$ en mm.`);
    const p = m.split('='), un = unidad(q[1]), e = lee(p.at(-1), { res: true }), ms = (e.v ?? [e.s]).flat(), pt = ms.find((t) => t.pt)?.pt ?? null;
    if (ms.some((t) => t.w)) falla(`El resultado «${m}» usa la prueba «${w}».`);
    if (pt && ms.some((t) => t.u && t.pt !== pt)) falla(`El resultado «${m}» mezcla un punto con las barras.`);
    if (!pt && ms.some((t) => t.u && !t.u.der)) falla(`«${m}» cambia a lo largo de la barra: pide el valor en un punto, como ${u}(B).`);
    if (!U.sameDim(ms[0].d, un.d)) falla(`«${m}» da ${dimTxt(ms[0].d)}, no ${un.n}.`);
    res.push({ n: p.length > 1 ? p[0].trim() : m, un, pt, c: e.v ?? [e.s], vec: !!e.v });
  }

  // ---- 3. Los archivos
  // si un dato depende de otro, cambiar uno solo en el panel daría un modelo incoherente: los dos quedan de solo lectura
  const defs = new Map(textDefs(doc).map((e) => [X.normName(e.name), e.expr])), hijos = (n, vis = new Set()) => { for (const r of X.exprRefs(defs.get(n) ?? '')) if (!vis.has(r) && Object.hasOwn(vars, r)) { vis.add(r); hijos(r, vis); } return vis; };
  const fijos = new Set(); for (const n of par.keys()) { const h = [...hijos(n)].filter((r) => par.has(r)); if (h.length) [n, ...h].forEach((r) => fijos.add(r)); }
  const tagB = (i) => 101 + i, tagN = (q) => 201 + q, RB = id(reg), idB = barras.map((b) => (b.n === reg ? RB : id(b.n)));
  const pts = [...usoPt].sort((a, b) => a[0] - b[0]), nomU = XY.map((c) => id(`${u}_${c}`));
  const geoTxt = [
    `// ${nombre}: ${K('hecho desde el dibujo de A-CAD')}. ${K('Medidas en metros. Para cambiar la forma, cambia el dibujo y vuelve a exportar.')}`,
    ...nodos.map((p, i) => `Point(${i + 1}) = {${num((P(p).x - P(nodos[0]).x) * aM)}, ${num((P(p).y - P(nodos[0]).y) * aM)}, 0, 1};${P(p).name ? ' // ' + P(p).name : ''}`),
    ...barras.map((b, i) => `Line(${i + 1}) = {${b.i + 1}, ${b.j + 1}}; // ${b.n}, ${num(b.L)} m`),
    `// ${K('Un solo elemento recto por barra: con más, los nodos intermedios quedan sueltos hacia los lados y no hay solución')}`,
    `Transfinite Line {1:${barras.length}} = 2;`, 'Mesh.ElementOrder = 1;',
    ...barras.map((b, i) => `Physical Line("${ascii(b.n)}", ${tagB(i)}) = {${i + 1}};`),
    ...pts.map(([q, n]) => `Physical Point("${ascii(n)}", ${tagN(q)}) = {${q + 1}};`), ''].join('\n');

  const cab = (t) => `In ${t.pt ? id(t.pt) : RB}; Jacobian Jac; Integration Int;`, D = (i) => `{d ${nomU[i]}}`, V = (i) => `{${nomU[i]}}`;
  const coef = (t) => [t.k, ...t.t].join('*').replace(/^1\*/, '').replace(/^-1\*/, '-');
  const termino = (t) => (t.u ? `[ ${coef(t)} * Dof${t.u.der ? D(t.u.i) : V(t.u.i)}, ${t.w.der ? D(t.w.i) : V(t.w.i)} ]` : t.w.der ? `[ ${coef(t)} * Tangent[], ${D(t.w.i)} ]` : `[ ${coef(t)}, ${V(t.w.i)} ]`);
  const enU = (t) => (t.u ? `${coef(t)} * ${t.u.der ? D(t.u.i) : V(t.u.i)} * ${t.w.der ? D(t.w.i) : V(t.w.i)}` : t.w.der ? `${coef(t)} * Tangent[] * ${D(t.w.i)}` : `${coef(t)} * ${V(t.w.i)}`);
  const suma = (ms) => ms.map((t) => (t.u ? `${coef(t)} * ${t.u.der ? 'Tangent[] * ' + D(t.u.i) : V(t.u.i)}` : coef(t))).join(' + ').replace(/\+ -/g, '- ');
  const Q = [], O = []; let nr = 0, mapas = 0;
  const pide = (q, r, archivo, rot) => O.push(`  Print[ ${q}[${r}], OnGlobal, Format Table, File "${archivo}.txt", SendToServer "${K('Resultados')}/${String(++nr).padStart(2, '0')} ${rot}"{0} ];`);
  res.forEach((r, i) => r.c.forEach((ms, j) => {
    const q = `r${i + 1}${r.vec ? XY[j] : ''}`, f = r.un.f === 1 ? '' : ` / ${num(r.un.f)}`, rot = ascii(r.n) + (r.vec ? `, ${XY[j]}` : '');
    if (r.pt) { Q.push(`  { Name ${q}; Value { Integral { [ (${suma(ms)})${f} ]; In ${id(r.pt)}; Jacobian Jac; Integration Int; } } } // ${rot}: ${K('en un punto, la integral es el valor')}`); pide(q, id(r.pt), q, `${rot} [${ascii(r.un.n)}]`); return; }
    Q.push(`  { Name ${q}; Value { Integral { [ (${suma(ms)})${f} / ElementVol[] ]; In ${RB}; Jacobian Jac; Integration Int; } } } // ${rot}: ${K('el promedio de la barra')}`);
    Q.push(`  { Name ${q}m; Value { Term { [ (${suma(ms)})${f} ]; In ${RB}; Jacobian Jac; } } }`);
    barras.forEach((b, k) => pide(q, idB[k], `${q}_${idB[k]}`, `${rot}, ${ascii(b.n)} [${ascii(r.un.n)}]`));
    O.push(`  Print[ ${q}m, OnElementsOf ${RB}, File "${q}.pos", Name "${rot} [${ascii(r.un.n)}]" ];`, `  Echo[ Str["k = PostProcessing.NbViews-1; View[k].LineWidth = 10; View[k].ShowTime = 0; View[k].IntervalsType = 3; View[k].NbIso = ${Math.min(barras.length, 10)}; View[k].Visible = ${mapas ? 0 : 1};"], File "vista${++mapas}.geo", LastTimeStepOnly ];`);
  }));
  const homog = cond.flat().every((c) => c.v === '0');
  if (homog) {
    const lado = (n, f, sg) => { const ts = ec.s.filter(f); Q.push(`  { Name ${n}; Value {${ts.map((t) => ` Integral { [ ${sg}(${enU(t)}) ]; ${cab(t)} }`).join('')} } }`); };
    const e = U.autoUnit(1, dE); lado('Ta', (t) => t.u, ''); lado('Tc', (t) => !t.u, '-');
    O.push(...[['Ta', K('Trabajo que guardan las barras')], ['Tc', K('Trabajo de las cargas, debe ser igual')]].map(([q, r], i) => { return `  Print[ ${q}[Todo], OnGlobal, Format Table, File "${q}.txt", SendToServer "${K('Comprobación')}/${i + 1} ${r} [${e ? ascii(e.name) : 'SI'}]"{0} ];`; }));
  } else avisos.push('Hay desplazamientos impuestos distintos de cero: no se agrega la comprobación de energía.');
  const lit = (k) => (md.lit[k] ? [`  // ---- ${K('escrito en A-CAD, tal cual')}`, md.lit[k].replace(/^/gm, '  ')] : []);
  mapas += (md.lit.operation?.match(/\.pos"/g) ?? []).length;
  const FS = (i) => `  { Name H_${nomU[i]}; Type Form0; BasisFunction { { Name sn; NameOfCoef un; Function BF_Node; Support Todo; Entity NodesOf[All]; } }${cond[i].length ? `\n    Constraint { { NameOfCoef un; EntityType NodesOf; NameOfConstraint B_${nomU[i]}; } }` : ''} }`;
  const proTxt = [
    `// ${nombre}: ${K('hecho desde el dibujo de A-CAD')}.`, `// ${K('Ecuación')}: ${ascii(ecs[0].replace(/ε/g, 'eps'))}`,
    'DefineConstant[',
    ...[...par.entries()].map(([k, p], i) => `  ${p.id}_d = {${num((p.v.v - (p.v.po || 0)) / (p.v.pf || 1))}, Name "${K('Datos')}/${String(i + 1).padStart(2, '0')} ${ascii(p.n)}${p.v.pu ? ` [${ascii(p.v.pu)}]` : ''}"${fijos.has(k) ? ', ReadOnly 1' : ''}},`),
    '  R_ = {"Barras", Name "GetDP/1ResolutionChoices", Visible 0},', '  P_ = {"Ver", Name "GetDP/2PostOperationChoices", Visible 0},', '  C_ = {"-solve -pos", Name "GetDP/9ComputeCommand", Visible 0}', '];',
    `// ${K('Los mismos datos en el SI')}`, ...[...par.values()].map((p) => `${p.id} = ${p.id}_d${p.v.pf && p.v.pf !== 1 ? `*${num(p.v.pf)}` : ''}${p.v.po ? ` + ${num(p.v.po)}` : ''};${p.v.d ? ` // ${ascii(U.autoUnit(1, p.v.d)?.name ?? '')}` : ''}`),
    ...[...cargas.values()].flatMap((c) => c.dir.map((x, i) => `${c.id}_${XY[i]} = ${num(x)}*${c.id};`)),
    'Group {', ...barras.map((b, i) => (b.n === reg ? null : `  ${idB[i]} = Region[${tagB(i)}];`)).filter(Boolean), `  ${RB} = Region[{${barras.map((_, i) => tagB(i)).join(', ')}}];`,
    ...pts.map(([q, n]) => `  ${id(n)} = Region[${tagN(q)}];`), `  Todo = Region[{${[RB, ...pts.map(([, n]) => id(n))].join(', ')}}];`, ...lit('group'), '}',
    'Function {', '  tx[] = CompX[Tangent[]]; ty[] = CompY[Tangent[]]; // ' + K('dirección de cada barra'), ...lit('function'), '}',
    'Constraint {', ...cond.map((c, i) => (c.length ? `  { Name B_${nomU[i]}; Case {${c.map((x) => ` { Region ${id(x.p)}; Value ${x.v}; }`).join('')} } }` : null)).filter(Boolean), ...lit('constraint'), '}',
    'Jacobian { { Name Jac; Case { { Region All; Jacobian Sur; } } } } // ' + K('Sur: líneas y puntos dentro de un dibujo 2D'),
    'Integration { { Name Int; Case { { Type Gauss; Case { { GeoElement Point; NumberOfPoints 1; } { GeoElement Line; NumberOfPoints 4; } } } } } } // ' + K('con 2 puntos, GetDP 3.6 integra mal x^2 en una línea'),
    'FunctionSpace {', FS(0), FS(1), '}',
    'Formulation { { Name Barras; Type FemEquation;', `  Quantity {${nomU.map((n) => ` { Name ${n}; Type Local; NameOfSpace H_${n}; }`).join('')} }`, '  Equation {',
    ...ec.s.map((t) => `    Integral { ${termino(t)}; ${cab(t)} }`), ...lit('equation'), '  } } }',
    'Resolution { { Name Barras; System { { Name S; NameOfFormulation Barras; } } Operation { Generate[S]; Solve[S]; SaveSolution[S]; } } }',
    'PostProcessing { { Name P; NameOfFormulation Barras; Quantity {', ...Q, ...lit('quantity'), '} } }',
    'PostOperation { { Name Ver; NameOfPostProcessing P; Operation {', ...O, ...lit('operation'),
    ...(mapas ? [`  Echo[ Str["For i In {PostProcessing.NbViews-1-${mapas}:0:-1}", "  Delete View[i];", "EndFor"], File "limpia.geo", LastTimeStepOnly ]; // ${K('quita los mapas de la corrida anterior')}`] : []), '} } }',
    ...(md.lit.final ? [`// ---- ${K('escrito en A-CAD, tal cual')}`, md.lit.final] : []), ''].join('\n');
  return { geo: geoTxt, pro: proTxt, avisos };
}

// ¿Se mueve sin que ninguna barra se estire? Con todas las barras iguales a 1, la rigidez de los nodos libres tiene que ser invertible.
function mecanismo(barras, nodos, P, cond, ec, usoPt) {
  if (ec.s.some((t) => t.u && t.pt)) return; // con resortes en un punto no basta esta cuenta
  const n = 2 * nodos.length, K = Array.from({ length: n }, () => new Float64Array(n)), fijo = new Set();
  cond.forEach((c, i) => c.forEach((x) => { for (const [q, m] of usoPt) if (m === x.p) fijo.add(2 * q + i); }));
  for (const b of barras) {
    const a = P(b.a), e = P(b.b), L = Math.hypot(e.x - a.x, e.y - a.y), g = [[2 * b.i, -(e.x - a.x) / L], [2 * b.i + 1, -(e.y - a.y) / L], [2 * b.j, (e.x - a.x) / L], [2 * b.j + 1, (e.y - a.y) / L]];
    for (const [r, x] of g) for (const [c, y] of g) K[r][c] += x * y;
  }
  const lib = [...Array(n).keys()].filter((i) => !fijo.has(i)), S = lib.map((r) => lib.map((c) => K[r][c]));
  for (let i = 0; i < S.length; i++) {
    let p = i; for (let r = i; r < S.length; r++) if (Math.abs(S[r][i]) > Math.abs(S[p][i])) p = r;
    if (Math.abs(S[p][i]) < 1e-9) falla(`La estructura es un mecanismo: el nodo ${P(nodos[lib[i] >> 1]).name ?? nodos[lib[i] >> 1]} puede moverse sin que ninguna barra se estire. Falta una barra o un apoyo.`);
    [S[i], S[p]] = [S[p], S[i]];
    for (let r = i + 1; r < S.length; r++) { const f = S[r][i] / S[i][i]; for (let c = i; c < S.length; c++) S[r][c] -= f * S[i][c]; }
  }
}

// Gmsh busca «x.geo» al abrir «x.pro»: los dos llevan el mismo nombre, sin espacios ni acentos.
export const onelabBase = (n) => String(n ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'modelo';

// Un .zip sin comprimir (los archivos son textos cortos). files: [[nombre, texto]]. La web app de ONELAB lo abre directo.
const crc32 = (b) => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
export function zipStore(files, date = new Date()) {
  const enc = new TextEncoder(), parts = [], dir = [];
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1), day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const rec = (len, fields) => { const v = new DataView(new ArrayBuffer(len)); for (const [o, n, x] of fields) n === 4 ? v.setUint32(o, x, true) : v.setUint16(o, x, true); return new Uint8Array(v.buffer); };
  let at = 0;
  for (const [name, text] of files) {
    const nm = enc.encode(name), data = enc.encode(text), crc = crc32(data), n = data.length;
    parts.push(rec(30, [[0, 4, 0x04034b50], [4, 2, 20], [10, 2, time], [12, 2, day], [14, 4, crc], [18, 4, n], [22, 4, n], [26, 2, nm.length]]), nm, data);
    dir.push(rec(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [12, 2, time], [14, 2, day], [16, 4, crc], [20, 4, n], [24, 4, n], [28, 2, nm.length], [42, 4, at]]), nm);
    at += 30 + nm.length + n;
  }
  const size = dir.reduce((z, p) => z + p.length, 0), all = [...parts, ...dir, rec(22, [[0, 4, 0x06054b50], [8, 2, files.length], [10, 2, files.length], [12, 4, size], [16, 4, at]])];
  const out = new Uint8Array(all.reduce((z, p) => z + p.length, 0));
  let p = 0; for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}
