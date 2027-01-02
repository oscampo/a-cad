// Los croquis de un modelo 3D. Cada uno es un dibujo 2D aparte (paso.doc) que se edita con las herramientas de siempre y que lee las variables de la
// hoja que están antes de su ventana. Al cambiar una, el croquis se resuelve en una copia: la hoja no se toca. Este módulo lleva el solver, por eso
// modelo3d.js no lo importa y los workers de las gráficas reciben las piezas ya medidas.
import { settle, conExternas } from './params.js';
import { solve } from './solver.js';
import { usaResolver, formulasCroquis, pasoNuevo, arribaDe, cara3d, esTrazo, pasoDeParte, rellenosDe, trazos3d, cadenaDe3d } from './modelo3d.js';
import { newDoc, addPoint, arcOf, isHidden, splinePolyline, ellipsePolyline } from './model.js';
import { ID_LIKE, setNames } from './names.js';
import { elementNames } from './geo.js';
import { aristasDe } from './aristas3d.js';
import { mmuOf } from './lenui.js';
import { unitsVersion } from './units.js';
import { PLANOS, baseDe } from './solido.js';

const AJUSTES = ['decimal', 'angles', 'units', 'approxTol', 'sciAt', 'calc', 'subs'];
// Lo que el croquis toma siempre de la hoja, para que una fórmula valga lo mismo en los dos lados. La unidad es la que tenía la hoja al crearlo
export function conAjustes(croquis, hoja) {
  const d = { ...newDoc(), ...structuredClone(croquis) };
  for (const k of AJUSTES) if (hoja[k] === undefined) delete d[k]; else d[k] = hoja[k];
  for (const k of ['page', 'dimText', 'dimH']) delete d[k]; // sin hoja: la letra de las cotas tiene un tamaño fijo en pantalla
  return d;
}
// De las variables de la hoja, las que puede leer un croquis: sin la geometría llamada por su id (p1.x), que en el croquis es otra cosa
export function externasDe(vars) {
  const hay = (n) => Object.prototype.hasOwnProperty.call(vars, n);
  return Object.fromEntries(Object.entries(vars).filter(([n]) => { const i = n.indexOf('.'), b = i < 0 ? n : n.slice(0, i); return i < 0 || !ID_LIKE.test(b) || hay(b); }));
}

const hechos = new Map(), TOPE = 40;
// El croquis con las medidas que dan hoy las variables de la hoja. Lanza un error si no hay solución
export function resuelveCroquis(hoja, croquis, vars) {
  const formulas = formulasCroquis(croquis); if (!formulas.length && !aristasDe(croquis).length) return croquis;
  // solo entran las que nombra: con todas, cada cambio de la hoja lo volvería a resolver. Una que ya no existe da su error
  const palabras = new Set(formulas.join(' ').match(/\p{L}[\p{L}\p{N}]*/gu) ?? []);
  const usadas = Object.entries(externasDe(vars)).filter(([n]) => palabras.has(/^\p{L}[\p{L}\p{N}]*/u.exec(n)?.[0]));
  const clave = JSON.stringify([croquis, usadas, AJUSTES.map((k) => hoja[k]), unitsVersion()]); // las unidades propias de la hoja también miden
  let r = hechos.get(clave);
  if (!r) {
    const d = conAjustes(croquis, hoja);
    const s = conExternas(Object.fromEntries(usadas), () => settle(d, solve, []));
    setNames(elementNames(hoja)); // el cálculo de la hoja sigue con sus nombres
    r = s.ok ? { d } : { error: s.error || 'El croquis no se puede resolver con estas medidas.' };
  } else hechos.delete(clave);
  hechos.set(clave, r); if (hechos.size > TOPE) hechos.delete(hechos.keys().next().value);
  if (r.error) throw Error(r.error);
  return r.d;
}
usaResolver(resuelveCroquis);

// Los tres planos básicos. fija: la coordenada que los corre (en: su lugar en el origen)
// ejes: qué dirección del espacio es la horizontal y la vertical del croquis, y su signo
export const BASES = { frontal: { fija: 'z', en: 2, ejes: [['x', 1], ['y', 1]] }, superior: { fija: 'y', en: 1, ejes: [['x', 1], ['z', -1]] }, lateral: { fija: 'x', en: 0, ejes: [['z', -1], ['y', 1]] } };
export { baseDe };
export function planoDe(base, distancia = '0') { const origin = ['0', '0', '0']; origin[BASES[base].en] = distancia; return { origin, x: [...PLANOS[base].x], y: [...PLANOS[base].y] }; }
export const distanciaDe = (plano) => (plano.face ? plano.offset ?? '0' : plano.origin[BASES[baseDe(plano)]?.en ?? 2]);

// El número con que se muestra: su lugar entre los croquis del modelo
export const numeroDe = (modelo, id) => modelo.steps.filter((p) => p.type === 'sketch').findIndex((p) => p.id === id) + 1;
// El plano de un croquis nuevo en una cara de un cuerpo. Da un error si la cara es curva
export const planoEnCara = (hoja, modelo, paso, id, vars) => { const p = pasoDeParte(modelo, id) ?? paso; return { face: id, on: p.id, up: arribaDe(cara3d(hoja, modelo, p, id, vars).n), offset: '0' }; }; // la cara puede ser de una operación de la pieza
// Un croquis vacío, con su origen como punto fijo. base: uno de los tres planos, o el plano mismo. Devuelve su id
export function agregaCroquis(hoja, modelo, base, distancia) {
  const id = pasoNuevo(modelo);
  const d = conAjustes({ ...newDoc(), ...(hoja.mmu ? { mmu: hoja.mmu } : {}) }, hoja);
  d.pts[addPoint(d, 0, 0)].fixed = true;
  modelo.steps.push({ id, type: 'sketch', plane: typeof base === 'string' ? planoDe(base, distancia) : base, doc: d });
  return id;
}
// Pone en el modelo un croquis editado. Si se borró el relleno de una pieza, la pieza sigue a uno creado en esta edición: el del mismo contorno o, si solo
// falta uno y solo hay uno nuevo, ese. Uno que ya estaba es de otra cosa y no se toma: la pieza avisa y se elige a mano
export function poneCroquis(modelo, id, croquis) {
  const p = modelo.steps.find((q) => q.id === id), viejo = p.doc, antes = viejo.hatches ?? {}, hoy = croquis.hatches ?? {}, suyas = modelo.steps.filter((e) => e.sketch === id), faltan = [...new Set(suyas.flatMap((e) => rellenosDe(e.region)).filter((r) => !(r in hoy)))];
  const nuevos = Object.keys(hoy).filter((h) => !(h in antes)), de = (h) => [...h.ids].sort().join(), por = new Map();
  p.doc = croquis;
  for (const r of faltan) { const igual = antes[r] ? nuevos.filter((h) => de(hoy[h]) === de(antes[r])) : []; if (igual.length === 1) por.set(r, igual[0]); }
  if (!por.size && faltan.length === 1 && nuevos.length === 1) por.set(faltan[0], nuevos[0]);
  for (const e of suyas) { if (rellenosDe(e.region).length) e.region = Array.isArray(e.region) ? e.region.map((r) => por.get(r) ?? r) : por.get(e.region) ?? e.region; else if (e.region?.lines) e.region = { ...e.region, lines: lineasDeHoy(viejo, croquis, e.region.lines, e.axis ?? null) }; }
  for (const e of modelo.steps) if (e.items) e.items = e.items.map((q) => (q.s === id && q.lines ? { ...q, lines: lineasDeHoy(viejo, croquis, q.lines, null) } : q));
}
// Las líneas elegidas, después de editar el croquis. Una cadena que estaba entera sigue entera, con lo que se le agregó o se le cambió. De las demás siguen las
// mismas líneas, con los trozos en que se partieron: sin esto quedaría un hueco sin avisar
function lineasDeHoy(viejo, hoy, ids, eje) {
  const hay = new Map(trazos3d(hoy, eje)), era = new Map(trazos3d(viejo, eje)), out = new Set(ids); if (ids.every((id) => hay.has(id)) && hay.size === era.size && [...hay.keys()].every((id) => era.has(id))) return ids;
  for (const id of ids) if (hay.has(id) && era.has(id) && cadenaDe3d(viejo, id, eje).every((q) => ids.includes(q))) { const c = cadenaDe3d(hoy, id, eje), suya = new Set(cadenaDe3d(viejo, id, eje)); if (c.every((q) => suya.has(q) || !era.has(q) || ids.includes(q))) { for (const q of suya) if (!hay.has(q)) out.delete(q); for (const q of c) out.add(q); } }
  const P = (d, i) => d.pts[i], K = mmuOf(hoy), en = (p, a, b) => { const L = Math.hypot(b.x - a.x, b.y - a.y), t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L / L; return t > -1e-6 && t < 1 + 1e-6 && Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / L * K < 1e-4; };
  for (const [q, e] of hay) if (!era.has(q) && !out.has(q)) for (const id of ids) {
    const l = viejo.lines?.[id], n = hoy.lines?.[q]; if (l && n && [n.a, n.b].every((p) => en(P(hoy, p), P(viejo, l.a), P(viejo, l.b)))) out.add(q);
    const ar = viejo.arcs?.[id], c = ar && P(viejo, ar.c), m = hoy.arcs?.[q] && P(hoy, e.c); if (ar && m && Math.hypot(c.x - m.x, c.y - m.y) * K < 1e-4 && Math.abs(ar.r - e.r) * K < 1e-4) { const g = arcOf(viejo, ar); if ([e.a, e.b].every((p) => { const t = Math.atan2(P(hoy, p).y - c.y, P(hoy, p).x - c.x) - g.a0, w = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return w < g.sweep + 1e-4 || w > 2 * Math.PI - 1e-4; })) out.add(q); }
  }
  return [...out];
}

// Las líneas de un croquis en el espacio, en milímetros: listas de puntos [x, y, z]. Sin las constructivas ni lo oculto
export function curvasDe(croquis, { o, x, y }, conId = false) {
  const k = mmuOf(croquis), P = (i) => croquis.pts[i], out = [], en = (p) => o.map((c, i) => c + k * (p.x * x[i] + p.y * y[i]));
  const arco = (c, r, a0, w) => { const n = Math.max(8, Math.ceil(Math.abs(w) / (Math.PI / 36))); return Array.from({ length: n + 1 }, (_, i) => ({ x: c.x + r * Math.cos(a0 + w * i / n), y: c.y + r * Math.sin(a0 + w * i / n) })); };
  const cada = (col, f) => { for (const [id, e] of Object.entries(croquis[col] ?? {})) if (esTrazo(e) && !isHidden(croquis, e)) out.push([id, f(e)]); };
  cada('lines', (l) => [P(l.a), P(l.b)]);
  cada('circles', (c) => arco(P(c.c), c.r, 0, 2 * Math.PI));
  cada('arcs', (a) => { const { a0, sweep } = arcOf(croquis, a); return arco(P(a.c), a.r, a0, sweep); });
  cada('splines', (s) => splinePolyline(croquis, s, 12));
  cada('ellipses', (e) => ellipsePolyline(croquis, e, 72));
  return conId ? out.map(([id, l]) => [id, l.map(en)]) : out.map(([, l]) => l.map(en));
}
// El contorno al que pertenece una línea, aunque pase por varios croquis: sigue por las puntas que se tocan en el espacio, mientras haya un solo camino. bordes: [{ id, lineas: [[id, puntos]] }]
// Devuelve { items: [{ s, lines }], cerrado }
export function bucleDe(bordes, s, l) {
  const todas = bordes.flatMap((b) => b.lineas.map(([id, p]) => ({ s: b.id, id, a: p[0], b: p.at(-1) }))), junto = (p, q) => Math.hypot(...p.map((x, i) => x - q[i])) < 1e-4, yo = todas.find((e) => e.s === s && e.id === l), va = [yo]; if (!yo) return { items: [], cerrado: false };
  let cerrado = junto(yo.a, yo.b);
  for (const atras of [false, true]) for (let x = atras ? yo.a : yo.b; !cerrado;) {
    const tocan = todas.filter((e) => e !== (atras ? va[0] : va.at(-1)) && (junto(e.a, x) || junto(e.b, x))); if (tocan.length !== 1) break;
    const [e] = tocan; if (va.includes(e)) { cerrado = true; break; } va[atras ? 'unshift' : 'push'](e); x = junto(e.a, x) ? e.b : e.a;
  }
  if (cerrado) { const i = va.findIndex((e, j) => e.s !== va.at(j - 1).s); if (i > 0) va.push(...va.splice(0, i)); } // empieza donde cambia de croquis
  const items = []; for (const e of va) if (items.at(-1)?.s === e.s) items.at(-1).lines.push(e.id); else items.push({ s: e.s, lines: [e.id] });
  return { items, cerrado };
}
// Los puntos que se pueden tocar para una superficie: los extremos de sus líneas, los centros y los que no usa ninguna línea ni ningún texto
export function puntosDe(croquis, { o, x, y }) {
  const k = mmuOf(croquis), va = new Set(), usa = new Set(Object.values(croquis.texts ?? {}).map((t) => t.pt));
  for (const col of ['lines', 'arcs', 'circles', 'splines', 'ellipses']) for (const e of Object.values(croquis[col] ?? {})) { const ps = [e.a, e.b, e.c].filter((q) => typeof q === 'string'), suya = esTrazo(e) && !isHidden(croquis, e) && ['lines', 'arcs', 'circles'].includes(col); for (const q of suya ? ps : [...ps, ...(e.pts ?? [])]) (suya ? va : usa).add(q); }
  return Object.entries(croquis.pts).filter(([id, p]) => va.has(id) || (!usa.has(id) && !p.de3d && !isHidden(croquis, p))).map(([id, p]) => [id, o.map((c, i) => c + k * (p.x * x[i] + p.y * y[i]))]);
}
