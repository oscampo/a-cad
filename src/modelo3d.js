// Modelos 3D del dibujo, sin DOM y sin el núcleo. Hay tres cosas distintas:
//   doc.models3d[m]  = { steps }: los pasos. Es lo único que define la pieza
//   cuerpo           = lo que dan los pasos: una variable de la hoja (Cilindro.vol), como el resultado de un femsolve
//   doc.windows3d[w] = { model, main, x, y, w, h, camera }: una vista. La principal (main) dice en qué lugar de la hoja se lee el modelo
// Un paso es { id, type: 'sketch', plane, doc } (doc: un dibujo como el de la hoja) o
// (sus cotas pueden leer las variables de la hoja que están antes de la ventana: croquis3d.js)
//             { id, type: 'extrude', body, sketch, region, from, to, op: 'new' } (region: un relleno del croquis, o null: sus líneas; from, to: fórmulas)
// doc.salida3d = { firma: { dim, vol, area } } guarda los números del núcleo, en mm, para leerlos sin volver a calcular.
import { nextId, hatchLoops, arcOf } from './model.js';
import { evalExpr, normName } from './expr.js';
import { calcStmts } from './tvars.js';
import { firmaDe } from './nucleo3d.js';
import { sigOf } from './ghsync.js';
import { mmuOf } from './lenui.js';

const falla = (m) => { throw new Error(m); };
export const pasos3d = (doc) => Object.values(doc.models3d ?? {}).flatMap((m) => m.steps ?? []); // los que llevan fórmulas: para renombrar y cambiar el separador decimal
// Los dibujos de los croquis de una hoja. sin: menos los que tienen una cota o una variable propia con ese nombre, que tapa a la de la hoja
export const croquisDe = (doc, sin = null) => pasos3d(doc).filter((p) => p.type === 'sketch').map((p) => p.doc).filter((c) => sin === null || !(Object.values(c.cons ?? {}).some((k) => k.name === sin) || calcTiene(c, sin)));
const calcTiene = (c, n) => Object.values(c.texts ?? {}).some((t) => calcStmts(t.text).some((p) => p.k === 'def' && normName(p.name) === n));
// Las fórmulas de un croquis: las de sus cotas y las de sus textos de cálculo
export const formulasCroquis = (c) => [...Object.values(c.cons ?? {}).flatMap((k) => [k.expr, k.scaleExpr, k.rexpr]), ...Object.values(c.texts ?? {}).map((t) => t.text)].filter((s) => typeof s === 'string');
// De qué depende un paso: sus fórmulas y las de su croquis. Así una cota de la hoja que lee la pieza no puede darle una medida
export function formulas3d(modelo, paso) {
  const s = paso.type === 'sketch' ? paso : modelo.steps.find((p) => p.id === paso.sketch), c = s?.doc ?? {}, cotas = Object.values(c.cons ?? {});
  const calc = Object.values(c.texts ?? {}).flatMap((t) => calcStmts(t.text)), suyas = new Set([...cotas.map((k) => k.name), ...calc.filter((p) => p.k === 'def').map((p) => normName(p.name))]);
  const libres = [...cotas.flatMap((k) => [k.expr, k.scaleExpr]), ...calc.map((p) => p.expr)].filter((e) => typeof e === 'string' && e).map((e) => e.replace(/\p{L}[\p{L}\p{N}_]*/gu, (w) => (suyas.has(w) ? '1' : w)));
  return [paso.from, paso.to, ...(s?.plane.origin ?? []), ...libres].filter((e) => typeof e === 'string' && e);
}
let resolver = (hoja, croquis) => croquis; // lo pone croquis3d.js, que lleva el solver
export const usaResolver = (f) => { resolver = f; };
export const cuerpos3d = (modelo) => (modelo?.steps ?? []).filter((p) => p.body);
// Los resultados de una compilación experimental no sustituyen los del motor estable.
const versionMotor3d = import.meta.env?.MODE === 'geonel' ? 'geonel-0.2.0-v1/' : 's1/';
export const firma3d = (firma) => versionMotor3d + sigOf(firma); // de la firma completa de una receta (firmaDe). s1: cambia si cambia cómo se construye o se mide

export const pasoNuevo = (modelo) => { let i = 1; while (modelo.steps.some((p) => p.id === 's' + i)) i++; return 's' + i; };
// Una ventana vacía, con un modelo sin pasos: solo se ven los tres planos
export function agregaVentana3d(doc, { x, y, w, h }) {
  const m = nextId(doc, 'm3d'), v = nextId(doc, 'v3d');
  (doc.models3d ??= {})[m] = { steps: [] };
  (doc.windows3d ??= {})[v] = { model: m, main: true, x, y, w, h };
  return v;
}
// Extruye un croquis: un relleno da un sólido; sin relleno (region null), sus líneas dan una superficie. Devuelve el id del paso
export function agregaExtrusion(modelo, { body, sketch, region = null, from = '0', to }) {
  const id = pasoNuevo(modelo); modelo.steps.push({ id, type: 'extrude', body, sketch, region, from, to, op: 'new' }); return id;
}
// El nombre que se propone para un cuerpo. ocupado: los que ya usa la hoja
export function nombreCuerpo(croquis, region, ocupado = () => false) {
  const ids = region == null ? [] : croquis.hatches[region]?.ids ?? [], base = region == null ? 'Superficie' : ids.length && ids.every((i) => i in croquis.circles) ? 'Cilindro' : 'Pieza';
  let n = base; for (let i = 2; ocupado(n); i++) n = base + i;
  return n;
}
// Quita un paso y los que salen de él
export function quitaPaso3d(modelo, id) { modelo.steps = modelo.steps.filter((p) => p.id !== id && p.sketch !== id); }
// Borra la ventana y, con la principal, su modelo y las demás vistas
export function quitaVentana3d(doc, id) {
  const v = doc.windows3d?.[id]; if (!v) return;
  delete doc.windows3d[id];
  if (v.main) { delete doc.models3d?.[v.model]; for (const [k, o] of Object.entries(doc.windows3d)) if (o.model === v.model) delete doc.windows3d[k]; }
  for (const k of ['windows3d', 'models3d']) if (doc[k] && !Object.keys(doc[k]).length) delete doc[k];
}

// Una fórmula de un paso en milímetros. Un número sin unidad está en la unidad del dibujo, como las cotas
function largo(expr, vars, doc) {
  const r = evalExpr(String(expr), { vars });
  if (!Number.isFinite(r.value) || r.im || r.mat || r.str !== undefined) falla(`«${expr}» debe ser un número.`);
  if (!r.dim || r.dim.every((d) => !d)) return r.value * mmuOf(doc);
  if (r.dim.some((d, i) => d !== (i ? 0 : 1))) falla(`«${expr}» debe ser una longitud.`);
  return r.value * 1000;
}

// Las líneas de un croquis sin relleno, en orden: una sola cadena, abierta o cerrada, o un solo círculo
function cadena(croquis) {
  const todas = Object.entries({ ...croquis.lines, ...croquis.arcs, ...croquis.circles, ...croquis.splines, ...croquis.ellipses }).filter(([, e]) => !e.cons && !e.vec);
  const mala = () => falla('Sin relleno, las líneas del croquis deben formar una sola cadena.');
  if (!todas.length) falla('El croquis no tiene líneas para extruir.');
  if (todas.some(([id]) => id in (croquis.splines ?? {}) || id in (croquis.ellipses ?? {}))) falla('Por ahora una extrusión solo admite líneas, arcos y círculos.');
  const [[id, c]] = todas; if (id in croquis.circles) return todas.length > 1 ? mala() : { c: croquis.pts[c.c], r: c.r, ed: [{ id }] };
  const K = (p) => `${Math.round(croquis.pts[p].x * 1e4)},${Math.round(croquis.pts[p].y * 1e4)}`, nodos = new Map();
  for (const [i, e] of todas) { if (i in croquis.circles) mala(); for (const p of [e.a, e.b]) nodos.set(K(p), [...(nodos.get(K(p)) ?? []), i]); }
  if ([...nodos.values()].some((l) => l.length > 2)) mala();
  let en = [...nodos].find(([, l]) => l.length === 1)?.[0] ?? K(c.a); const ed = [], queda = new Map(todas);
  for (let i; (i = nodos.get(en).find((q) => queda.has(q)));) { const e = queda.get(i), fwd = K(e.a) === en; queda.delete(i); ed.push({ id: i, fwd }); en = K(fwd ? e.b : e.a); }
  return queda.size ? mala() : { ed, pts: [] };
}
// El perfil de un relleno del croquis, en milímetros: el lazo mayor es el borde y los demás, los huecos
function perfil(croquis, region) {
  const k = mmuOf(croquis), P = (q) => [q.x * k, q.y * k], h = region == null ? null : croquis.hatches?.[region] ?? falla('El relleno de esta extrusión ya no está en el croquis.');
  const lazos = h ? hatchLoops(croquis, h) : [cadena(croquis)];
  if (h && (!lazos.length || lazos.some((l) => l.open))) falla('El relleno del croquis necesita un contorno cerrado.');
  const area = (l) => (l.c ? Math.PI * l.r ** 2 : Math.abs(l.pts.reduce((s, a, i) => { const b = l.pts[(i + 1) % l.pts.length]; return s + a.x * b.y - b.x * a.y; }, 0)) / 2);
  const uno = (l) => (l.c ? { circulo: [l.ed[0].id, P(l.c), l.r * k] } : { lineas: l.ed.map(({ id, fwd }) => {
    const ln = croquis.lines[id], ar = croquis.arcs[id], e = ln ?? ar;
    if (!e) falla('Por ahora una extrusión solo admite líneas, arcos y círculos.');
    const a = P(croquis.pts[fwd ? e.a : e.b]), b = P(croquis.pts[fwd ? e.b : e.a]);
    if (ln) return [id, a, b];
    const { a0, sweep } = arcOf(croquis, ar), c = croquis.pts[ar.c], t = a0 + sweep / 2;
    return [id, a, b, P({ x: c.x + ar.r * Math.cos(t), y: c.y + ar.r * Math.sin(t) })];
  }) });
  const [borde, ...huecos] = lazos.sort((a, b) => area(b) - area(a)).map(uno);
  if (region == null) return borde;
  return { relleno: true, ...borde, ...(huecos.length ? { huecos } : {}) };
}

const plano3d = (doc, s, vars) => ({ o: s.plane.origin.map((q) => largo(q, vars, doc)), x: s.plane.x, y: s.plane.y });
// Los croquis que todavía no usa ninguna pieza, resueltos y en su plano, para verlos en la ventana
export const sueltos3d = (modelo) => (modelo.steps ?? []).filter((p) => p.type === 'sketch' && !modelo.steps.some((q) => q.sketch === p.id));
export const croquis3d = (doc, s, vars) => ({ id: s.id, doc: resolver(doc, s.doc, vars), plano: plano3d(doc, s, vars) });

// Lo que recibe el núcleo para hacer un cuerpo: todo en milímetros y sin fórmulas. vars: lo que ve la hoja en el lugar de la ventana principal
export function receta3d(doc, modelo, body, vars) {
  const pasos = [], por = Object.fromEntries((modelo.steps ?? []).map((p) => [p.id, p]));
  for (const p of cuerpos3d(modelo)) {
    if (p.type !== 'extrude' || p.op !== 'new') falla('Este paso se hizo con una versión más nueva de A-CAD.');
    const s = por[p.sketch]; if (s?.type !== 'sketch') falla('Falta el croquis de esta extrusión.');
    if (p.body !== body) continue;
    const de = largo(p.from ?? '0', vars, doc), a = largo(p.to, vars, doc);
    if (Math.abs(a - de) < 1e-7) falla('La altura de la extrusión no puede ser cero.');
    pasos.push({ id: p.id, op: 'extruir', perfil: perfil(resolver(doc, s.doc, vars), p.region), plano: plano3d(doc, s, vars), de, a });
  }
  return { pasos, ver: pasos.at(-1)?.id ?? falla(`No hay un cuerpo «${body}».`) };
}

// Los números de cada pieza, por su firma: los del dibujo abierto y los de esta sesión (al deshacer vuelve una pieza que el dibujo ya no recuerda)
const memoria = new Map(), fallos = new Map(), TOPE = 300;
let version = 0;
export const version3d = () => version;
const pon = (m, k, v) => { m.delete(k); m.set(k, v); if (m.size > TOPE) m.delete(m.keys().next().value); version++; };
const sirve = (s) => s && Number.isFinite(s.area) && s.area > 0 && (s.dim === 2 || (s.dim === 3 && Number.isFinite(s.vol) && s.vol > 0));
export const salida3d = (doc, f) => [memoria.get(f), doc.salida3d?.[f]].find(sirve) ?? null;
export const fallo3d = (f) => fallos.get(f) ?? null;
export function guarda3d(f, { dim, vol, area }) { fallos.delete(f); pon(memoria, f, { dim, ...(dim === 3 ? { vol } : {}), area }); }
// Los cuerpos ya medidos, por nombre: lo que recibe un worker, que no lleva el solver
export const medidos3d = (doc, cuerpos) => Object.fromEntries([...cuerpos ?? []].map(([n, c]) => [n, c.firma && salida3d(doc, c.firma)]).filter(([, s]) => s));
export function falla3d(f, msg) { if (msg) pon(fallos, f, msg); else if (fallos.delete(f)) version++; }
// Lo que va al archivo y a la copia de las gráficas: solo los números de las piezas que hay. firmas: las que pide la hoja ahora
export function conSalida3d(doc, firmas) {
  const s = Object.fromEntries([...firmas].map((f) => [f, salida3d(doc, f)]).filter(([, v]) => v)), { salida3d: antes, ...resto } = doc;
  if (Object.keys(s).length) return { ...resto, salida3d: s };
  return antes ? resto : doc;
}

// El cuerpo como objeto de la hoja. Una superficie no tiene .vol: pedirlo avisa, no da cero
export function valor3d(doc, { dim, vol, area }) {
  const [u, mm] = doc.units === 'US' ? ['in', 25.4] : ['mm', 1];
  const con = (v, n) => ({ v: v * 1e-3 ** n, r: false, d: [n, 0, 0, 0, 0, 0, 0], pu: `${u}^${n}`, pf: (mm * 1e-3) ** n });
  return { str: dim === 3 ? 'Sólido' : 'Superficie', gen: { k: 'ob', nat: true, cls: 'Body', f: { ...(dim === 3 ? { vol: con(vol, 3) } : {}), area: con(area, 2) } } };
}
