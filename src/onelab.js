// Exportar a ONELAB: toma el modelo escrito con objetos en el dibujo (modelo.js: «m:FEModel(…)»), revisa la forma y arma el .geo (Gmsh) y el .pro (GetDP).
// Sin DOM. Aqui van las barras rectas que trabajan a lo largo de su eje; una placa (la region es un relleno) va en placa.js. Lo que no entiende lo rechaza con un mensaje, no lo adivina.
import * as X from './expr.js';
import * as U from './units.js';
import { geoClassOf } from './geo.js';
import { grpLeaves, ctrMembers } from './model.js';
import { textVars, textVarErrors } from './params.js';
import { dimShown } from './dims.js';
import { textDefs } from './tvars.js';
import { vecArrow } from './vectors.js';
import { XY, num, falla, ascii, isModelo, modelOf, modelArgs, escalaDe, verMapas } from './modelo.js';
import { esClasico, exportFem } from './femdoc.js';
import { exportPlaca } from './placa.js';
import { tr } from './i18n.js';

// ---- 1. Código de GetDP escrito tal cual, en cualquier texto: un renglón «GetDP Quantity:» y debajo un bloque de código
const SEC = ['group', 'function', 'constraint', 'equation', 'quantity', 'operation', 'final'];
function leeGetdp(doc, avisos) {
  const lit = {};
  for (const t of Object.values(doc.texts)) {
    let rot = null, cod = null, prep = ''; // rot: la parte que dice el renglón, si el siguiente debe ser su bloque
    for (const ln of String(t.text).split('\n')) {
      if (cod) { if (/^\s*```\s*$/.test(ln)) cod = null; else cod.push(ln); continue; }
      // «GetDP:», «GetDP Operation:», y «GetDP en Operation:», que se rechaza con un mensaje: si se ignorara, el código se perdería sin aviso
      const m = /^\s*(?:[-*]\s+)?\**\s*GetDP(?:\s*,?\s+(en\s+|in\s+)?([^\s:*]+))?\s*:?\s*\**\s*:?\s*$/i.exec(ln);
      if (m) { rot = (m[2] ?? 'final').toLowerCase(); prep = m[1]?.trim() ?? ''; continue; }
      if (/^\s*```/.test(ln)) {
        if (rot === null) { cod = []; continue; } // un bloque de código cualquiera: no es del modelo
        if (!SEC.includes(rot)) falla(`GetDP no tiene una parte «${rot}»: las partes son ${SEC.slice(0, -1).join(', ')}, o ninguna (va al final).`);
        if (prep) falla(`Escribe «GetDP ${rot[0].toUpperCase() + rot.slice(1)}:», sin «${prep}».`);
        cod = lit[rot] ??= []; rot = null; continue;
      }
      if (ln.trim() && rot !== null && !SEC.includes(rot)) { rot = null; continue; } // «GetDP resuelve» en una frase: no es un renglón de código
      if (ln.trim()) { if (rot !== null) falla(`Debajo del renglón «GetDP» va un bloque de código, y dice «${ln.trim().slice(0, 40)}».`); }
    }
    if (rot !== null && SEC.includes(rot)) falla('Al renglón «GetDP» le falta debajo su bloque de código.');
  }
  for (const [k, l] of Object.entries(lit)) {
    const a = l.join('\n'), b = a.replace(/[“”]/g, '"').replace(/\u00a0/g, ' ').replace(/\p{Cf}/gu, ''); // el teclado del iPad mete comillas curvas y letras invisibles
    if (a !== b) avisos.push('En el bloque de GetDP cambié comillas curvas o quité letras invisibles.');
    lit[k] = b;
  }
  return lit;
}

// ---- 2. El modelo y la forma
// Los datos en el .pro: en: con su unidad, para el panel de ONELAB; si: los mismos en el SI; las cargas dibujadas, por componentes
function datos(doc, vars, { par, cargas }, K) {
  // si un dato depende de otro, cambiar uno solo en el panel daría un modelo incoherente: los dos quedan de solo lectura
  const defs = new Map(textDefs(doc).map((e) => [X.normName(e.name), e.expr])), hijos = (n, vis = new Set()) => { for (const r of X.exprRefs(defs.get(n) ?? '')) if (!vis.has(r) && Object.hasOwn(vars, r)) { vis.add(r); hijos(r, vis); } return vis; };
  const de = (k) => par.get(k).de ?? k, usados = new Set([...par.keys()].map(de)), fijos = new Set(); // de: el vector al que pertenece una componente
  for (const n of usados) { const h = [...hijos(n)].filter((r) => usados.has(r)); if (h.length) [n, ...h].forEach((r) => fijos.add(r)); }
  return {
    en: [...par.entries()].map(([k, p], i) => `  ${p.id}_d = {${num((p.v.v - (p.v.po || 0)) / (p.v.pf || 1))}, Name "${K('Datos')}/${String(i + 1).padStart(2, '0')} ${ascii(p.n)}${p.v.pu ? ` [${ascii(p.v.pu)}]` : ''}"${fijos.has(de(k)) ? ', ReadOnly 1' : ''}},`),
    si: [...[...par.values()].map((p) => `${p.id} = ${p.id}_d${p.v.pf && p.v.pf !== 1 ? `*${num(p.v.pf)}` : ''}${p.v.po ? ` + ${num(p.v.po)}` : ''};${p.v.d ? ` // ${ascii(U.autoUnit(1, p.v.d)?.name ?? '')}` : ''}`),
      ...[...cargas.values()].flatMap((c) => c.dir.map((x, i) => `${c.id}_${XY[i]} = ${num(x)}*${c.id};`))],
  };
}
// Hacia dónde apunta cada carga dibujada como flecha
function flechas(doc, cargas) {
  for (const [vid, c] of cargas) { const f = vecArrow(doc, doc.lines[vid]), z = (x) => (Math.abs(x) < 1e-12 ? 0 : x); c.dir = [z(f.dir.x), z(f.dir.y)]; }
}
// Una cota tiene que decir lo mismo que se exporta: mide(k) da lo que saldría, en metros, o null si esa cota no es de la forma
function revisaCotas(doc, escTxt, mide) {
  for (const k of Object.values(doc.cons)) {
    const sale = k.vec || k.hidden ? null : mide(k); if (sale === null) continue;
    const un = k.du ? U.parseUnit(k.du) : null; if (un?.d && !U.sameDim(un.d, U.parseUnit('m').d)) continue;
    const dice = dimShown(doc, k) * (un ? un.f : 1 / U.unitsPerM());
    if (Math.abs(dice / sale - 1) > 1e-4) falla(`La cota ${k.name} dice ${num(dice)} m, pero con la escala ${escTxt} se exportarían ${num(sale)} m. Revisa la escala, el último dato de FEModel.`);
  }
}

// Devuelve { geo, pro, avisos }, o lanza un error con lo que hay que corregir. No cambia el dibujo. nombre: sin espacios ni acentos (ver onelabBase).
export function exportOnelab(doc, nombre = 'modelo') {
  X.setAngleMode(doc); // unidad del dibujo, punto o coma decimal, angulos
  const avisos = [], todas = (textVarErrors(doc) || []).map((e) => e.msg), malas = todas.filter((m) => !/: (?:hay que corregir «[^»]+»|«[^»]+» tiene un error: corrígelo primero)$/.test(m)); // la causa, no los que fallan por ella
  if (todas.length) falla(`El dibujo tiene un error en ${(malas.length ? malas : todas).map((m) => m.replace(/^(«[^»]+»: )([\s\S]+)$/, (x, a, b) => a + tr(b))).join('; ')}`);
  const st = textVars(doc), ms = Object.keys(st.vals).filter((n) => !n.includes('.') && isModelo(st.vals[n]));
  if (!ms.length) falla(Object.values(doc.texts).some((t) => /^#+\s*modelo\s*$/i.test(String(t.text).split('\n')[0])) ? 'El texto «## Modelo» ya no se usa: ahora el modelo se define con objetos, por ejemplo m:FEModel(Ec; [c1; c2]; [N; u(B)]; 1/10).' : 'Falta el modelo: defínelo en un texto, por ejemplo m:FEModel(Ec; [c1; c2]; [N; u(B)]; 1/10).');
  if (ms.length > 1) falla(`Hay más de un modelo (${ms.join(', ')}): deja uno.`);
  const vars = st.models.get(ms[0]), expr = st.win.get(ms[0]).expr, args = modelArgs(expr); // vars: lo que valía cada dato donde se definió el modelo
  if (!esClasico(args, vars)) { const K = (s) => ascii(tr(s)); return exportFem({ doc, args, cur: vars, esc: escalaDe(args[3], vars), escTxt: args[3] || '1', nombre, avisos, lit0: leeGetdp(doc, avisos), K, datos: (M) => datos(doc, vars, M, K), revisaCotas }); }
  const M = modelOf(doc, expr, vars), { u, reg, rid, cargas, ec, dE, res, id } = M;
  const lit0 = leeGetdp(doc, avisos), K = (s) => ascii(tr(s)); // K: un comentario o un rotulo del archivo, en el idioma de la app
  const aM = 1 / U.unitsPerM() / M.esc; // de unidades del dibujo a metros reales
  flechas(doc, cargas);
  if (M.placa) return exportPlaca({ doc, M, nombre, avisos, lit0, K, aM, datos: () => datos(doc, vars, M, K), revisaCotas });

  // --- las barras y los nodos
  const cls = geoClassOf(doc, rid), k0 = { lines: 'ln', arcs: 'ar', splines: 'sp', circles: 'ci', ellipses: 'el' };
  const miem = cls === 'grps' ? grpLeaves(doc, rid) : cls === 'ctrs' ? ctrMembers(doc, rid) : [{ k: k0[cls] ?? falla(`«${reg}» no es una línea, un grupo de líneas ni un relleno.`), id: rid }];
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
  const punto = (p) => { // el id de un punto del modelo -> el nombre de su nodo
    const q = nodoDe(p); if (q < 0) falla(`El punto «${M.nomP(p)}» no es un extremo de ninguna barra de «${reg}».`);
    if (!usoPt.has(q)) usoPt.set(q, M.nomP(p));
    return usoPt.get(q);
  };
  for (const t of [...ec.s, ...res.flatMap((r) => r.c.flat())]) if (t.pt) t.pt = punto(t.pt);
  for (const r of res) if (r.pt) r.pt = punto(r.pt);
  // cada cota puesta entre dos nodos tiene que decir lo mismo que se exporta
  revisaCotas(doc, M.escTxt, (k) => (k.t !== 'DIST' || k.refs.length !== 2 || !k.refs.every((r) => doc.pts[r]) || k.refs.some((r) => nodoDe(r) < 0) ? null : dist(...k.refs) * aM));
  // una carga dibujada en un nodo y aplicada en otro (o en ninguno) casi seguro es un error
  for (const [lid, l] of Object.entries(doc.lines)) {
    if (!l.vec) continue;
    const n = doc.cons[l.vec.d]?.name, toca = [l.a, l.b].map(nodoDe).filter((q) => q >= 0), en = new Set(ec.s.filter((t) => t.pt && new RegExp(`(^|[^A-Za-z0-9_])${cargas.get(lid)?.id}_[xy]\\b`).test(t.k)).map((t) => t.pt));
    if (!cargas.has(lid)) { if (toca.length) avisos.push(`La carga ${n} está dibujada en ${toca.map((q) => P(nodos[q]).name ?? nodos[q]).join(' y ')}, pero la ecuación no la usa.`); continue; }
    for (const p of en) if (!toca.some((q) => usoPt.get(q) === p)) falla(`La ecuación aplica ${n} en ${p}, pero la flecha no toca ese punto.`);
  }

  // --- los apoyos, por nodo
  const cond = [[], []];
  for (const c of M.cond) for (const i of c.comps) { const p = punto(c.p); if (cond[i].some((x) => x.p === p)) falla(`Hay dos apoyos para ${u}_${XY[i]} en ${p}.`); cond[i].push({ p, v: c.k }); }
  const falta = M.sueltas.length ? `El modelo no usa ${M.sueltas.map((n) => '«' + n + '»').join(', ')}: si es un apoyo, agrégalo a la lista de FEModel.` : '';
  try { mecanismo(barras, nodos, P, cond, ec, usoPt); } catch (e) { falla(falta ? `${tr(e.message)} ${tr(falta)}` : e.message); }
  if (falta) avisos.push(falta);
  if (!res.length) avisos.push('El modelo no pide resultados: en ONELAB solo saldrán los dos trabajos de la comprobación.');

  // ---- 3. Los archivos
  const dat = datos(doc, vars, M, K), tagB = (i) => 101 + i, tagN = (q) => 201 + q, RB = id(reg), idB = barras.map((b) => (b.n === reg ? RB : id(b.n)));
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
  const Q = [], O = [], vs = []; let nr = 0;
  const pide = (q, r, archivo, rot) => O.push(`  Print[ ${q}[${r}], OnGlobal, Format Table, File "${archivo}.txt", SendToServer "${K('Resultados')}/${String(++nr).padStart(2, '0')} ${rot}"{0} ];`);
  res.forEach((r, i) => r.c.forEach((ms, j) => {
    const q = `r${i + 1}${r.vec ? XY[j] : ''}`, f = r.un.f === 1 ? '' : ` / ${num(r.un.f)}`, rot = ascii(r.n) + (r.vec ? `, ${XY[j]}` : '');
    if (r.pt) { Q.push(`  { Name ${q}; Value { Integral { [ (${suma(ms)})${f} ]; In ${id(r.pt)}; Jacobian Jac; Integration Int; } } } // ${rot}: ${K('en un punto, la integral es el valor')}`); pide(q, id(r.pt), q, `${rot} [${ascii(r.un.n)}]`); return; }
    Q.push(`  { Name ${q}; Value { Integral { [ (${suma(ms)})${f} / ElementVol[] ]; In ${RB}; Jacobian Jac; Integration Int; } } } // ${rot}: ${K('el promedio de la barra')}`);
    Q.push(`  { Name ${q}m; Value { Term { [ (${suma(ms)})${f} ]; In ${RB}; Jacobian Jac; } } }`);
    barras.forEach((b, k) => pide(q, idB[k], `${q}_${idB[k]}`, `${rot}, ${ascii(b.n)} [${ascii(r.un.n)}]`));
    O.push(`  Print[ ${q}m, OnElementsOf ${RB}, File "${q}.pos", Name "${rot} [${ascii(r.un.n)}]" ];`);
    vs.push({ op: ['LineWidth = 10', 'IntervalsType = 3', `NbIso = ${Math.min(barras.length, 10)}`] });
  }));
  const homog = cond.flat().every((c) => c.v === '0');
  if (homog) {
    const lado = (n, f, sg) => { const ts = ec.s.filter(f); Q.push(`  { Name ${n}; Value {${ts.map((t) => ` Integral { [ ${sg}(${enU(t)}) ]; ${cab(t)} }`).join('')} } }`); };
    const e = U.autoUnit(1, dE); lado('Ta', (t) => t.u, ''); lado('Tc', (t) => !t.u, '-');
    O.push(...[['Ta', K('Trabajo que guardan las barras')], ['Tc', K('Trabajo de las cargas, debe ser igual')]].map(([q, r], i) => { return `  Print[ ${q}[Todo], OnGlobal, Format Table, File "${q}.txt", SendToServer "${K('Comprobación')}/${i + 1} ${r} [${e ? ascii(e.name) : 'SI'}]"{0} ];`; }));
  } else avisos.push('Hay desplazamientos impuestos distintos de cero: no se agrega la comprobación de energía.');
  const lit = (k) => (lit0[k] ? [`  // ---- ${K('escrito en A-CAD, tal cual')}`, lit0[k].replace(/^/gm, '  ')] : []);
  const FS = (i) => `  { Name H_${nomU[i]}; Type Form0; BasisFunction { { Name sn; NameOfCoef un; Function BF_Node; Support Todo; Entity NodesOf[All]; } }${cond[i].length ? `\n    Constraint { { NameOfCoef un; EntityType NodesOf; NameOfConstraint B_${nomU[i]}; } }` : ''} }`;
  const proTxt = [
    `// ${nombre}: ${K('hecho desde el dibujo de A-CAD')}.`, `// ${K('Ecuación')}: ${ascii(M.ecTxt.replace(/ε/g, 'eps'))}`,
    'DefineConstant[',
    ...dat.en,
    '  R_ = {"Barras", Name "GetDP/1ResolutionChoices", Visible 0},', '  P_ = {"Ver", Name "GetDP/2PostOperationChoices", Visible 0},', '  C_ = {"-solve -pos", Name "GetDP/9ComputeCommand", Visible 0}', '];',
    `// ${K('Los mismos datos en el SI')}`, ...dat.si,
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
    ...verMapas(vs, lit0.operation, K('quita los mapas de la corrida anterior y ajusta los nuevos')), '} } }',
    ...(lit0.final ? [`// ---- ${K('escrito en A-CAD, tal cual')}`, lit0.final] : []), ''].join('\n');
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
