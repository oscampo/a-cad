// Los croquis de un modelo 3D. Cada uno es un dibujo 2D aparte (paso.doc) que se edita con las herramientas de siempre y que lee las variables de la
// hoja que están antes de su ventana. Al cambiar una, el croquis se resuelve en una copia: la hoja no se toca. Este módulo lleva el solver, por eso
// modelo3d.js no lo importa y los workers de las gráficas reciben las piezas ya medidas.
import { settle, conExternas } from './params.js';
import { solve } from './solver.js';
import { usaResolver, formulasCroquis } from './modelo3d.js';
import { newDoc, addPoint, arcOf, isHidden, splinePolyline, ellipsePolyline } from './model.js';
import { ID_LIKE, setNames } from './names.js';
import { elementNames } from './geo.js';
import { mmuOf } from './lenui.js';
import { PLANOS } from './solido.js';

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
  const formulas = formulasCroquis(croquis); if (!formulas.length) return croquis;
  // solo entran las que nombra: con todas, cada cambio de la hoja lo volvería a resolver. Una que ya no existe da su error
  const palabras = new Set(formulas.join(' ').match(/\p{L}[\p{L}\p{N}]*/gu) ?? []);
  const usadas = Object.entries(externasDe(vars)).filter(([n]) => palabras.has(/^\p{L}[\p{L}\p{N}]*/u.exec(n)?.[0]));
  const clave = JSON.stringify([croquis, usadas, AJUSTES.map((k) => hoja[k])]);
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
export const BASES = { superior: { fija: 'z', en: 2, ejes: ['x', 'y'] }, frontal: { fija: 'y', en: 1, ejes: ['x', 'z'] }, lateral: { fija: 'x', en: 0, ejes: ['y', 'z'] } };
export const baseDe = (plano) => Object.keys(BASES).find((b) => String(PLANOS[b].x) === String(plano.x) && String(PLANOS[b].y) === String(plano.y)) ?? null;
export function planoDe(base, distancia = '0') { const origin = ['0', '0', '0']; origin[BASES[base].en] = distancia; return { origin, x: [...PLANOS[base].x], y: [...PLANOS[base].y] }; }
export const distanciaDe = (plano) => plano.origin[BASES[baseDe(plano)]?.en ?? 2];

// El número con que se muestra: su lugar entre los croquis del modelo
export const numeroDe = (modelo, id) => modelo.steps.filter((p) => p.type === 'sketch').findIndex((p) => p.id === id) + 1;
// Un croquis vacío, con su origen como punto fijo. Devuelve su id
export function agregaCroquis(hoja, modelo, base, distancia) {
  let i = 1; while (modelo.steps.some((p) => p.id === 's' + i)) i++;
  const d = conAjustes({ ...newDoc(), ...(hoja.mmu ? { mmu: hoja.mmu } : {}) }, hoja);
  d.pts[addPoint(d, 0, 0)].fixed = true;
  modelo.steps.push({ id: 's' + i, type: 'sketch', plane: planoDe(base, distancia), doc: d });
  return 's' + i;
}
// Pone en el modelo un croquis editado. Si se borró el relleno de la pieza y quedó uno solo, ese es el nuevo
export function poneCroquis(modelo, id, croquis) {
  const p = modelo.steps.find((q) => q.id === id), rellenos = Object.keys(croquis.hatches ?? {});
  p.doc = croquis;
  for (const e of modelo.steps) if (e.sketch === id && !croquis.hatches?.[e.region] && rellenos.length === 1) e.region = rellenos[0];
}

// Las líneas de un croquis en el espacio, en milímetros: listas de puntos [x, y, z]. Sin las constructivas ni lo oculto
export function curvasDe(croquis, { o, x, y }) {
  const k = mmuOf(croquis), P = (i) => croquis.pts[i], out = [];
  const arco = (c, r, a0, w) => { const n = Math.max(8, Math.ceil(Math.abs(w) / (Math.PI / 36))); return Array.from({ length: n + 1 }, (_, i) => ({ x: c.x + r * Math.cos(a0 + w * i / n), y: c.y + r * Math.sin(a0 + w * i / n) })); };
  const cada = (col, f) => { for (const e of Object.values(croquis[col] ?? {})) if (!e.cons && !isHidden(croquis, e)) out.push(f(e)); };
  cada('lines', (l) => [P(l.a), P(l.b)]);
  cada('circles', (c) => arco(P(c.c), c.r, 0, 2 * Math.PI));
  cada('arcs', (a) => { const { a0, sweep } = arcOf(croquis, a); return arco(P(a.c), a.r, a0, sweep); });
  cada('splines', (s) => splinePolyline(croquis, s, 12));
  cada('ellipses', (e) => ellipsePolyline(croquis, e, 72));
  return out.map((l) => l.map((p) => o.map((c, i) => c + k * (p.x * x[i] + p.y * y[i]))));
}
