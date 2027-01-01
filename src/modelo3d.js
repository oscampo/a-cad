// Modelos 3D del dibujo, sin DOM y sin el núcleo. Hay tres cosas distintas:
//   doc.models3d[m]  = { steps }: los pasos. Es lo único que define la pieza
//   cuerpo           = lo que dan los pasos: una variable de la hoja (Cilindro.vol), como el resultado de un femsolve
//   doc.windows3d[w] = { model, main, x, y, w, h, camera }: una vista. La principal (main) dice en qué lugar de la hoja se lee el modelo
// Un paso es { id, type: 'sketch', plane, doc } (doc: un dibujo como el de la hoja) o
//             { id, type: 'extrude', body, sketch, region, from, to, op: 'new' } (region: un relleno del croquis; from, to: fórmulas)
// doc.salida3d = { firma: { dim, vol, area } } guarda los números del núcleo, en mm, para leerlos sin volver a calcular.
import { newDoc, nextId, addPoint, hatchLoops, arcOf } from './model.js';
import { evalExpr } from './expr.js';
import { PLANOS } from './solido.js';
import { firmaDe } from './nucleo3d.js';
import { sigOf } from './ghsync.js';
import { mmuOf } from './lenui.js';

const falla = (m) => { throw new Error(m); };
export const pasos3d = (doc) => Object.values(doc.models3d ?? {}).flatMap((m) => m.steps ?? []); // los que llevan fórmulas: para renombrar y cambiar el separador decimal
// Las fórmulas de un paso: de qué depende lo que sale de él
export const formulas3d = (p) => [p.from, p.to, ...(p.plane?.origin ?? [])].filter((e) => typeof e === 'string' && e);
export const cuerpos3d = (modelo) => (modelo?.steps ?? []).filter((p) => p.body);
export const firma3d = (firma) => 's1/' + sigOf(firma); // de la firma completa de una receta (firmaDe). s1: cambia si cambia cómo se construye o se mide

// Un croquis con un círculo relleno y su extrusión, en la ventana nueva. ocupado: nombres que ya se usan en la hoja
export function agregaVentana3d(doc, { x, y, w, h }, ocupado = () => false) {
  const k = 1 / mmuOf(doc), [r, alto] = doc.mmu === 25.4 ? [0.75, 3] : [20 * k, 80 * k], c = { ...newDoc(), ...(doc.mmu ? { mmu: doc.mmu } : {}) }, p = addPoint(c, 0, 0);
  const ci = nextId(c, 'c'); c.circles[ci] = { c: p, r };
  const ha = nextId(c, 'h'); c.hatches[ha] = { ids: [ci], kind: 'solid' };
  let body = 'Cilindro'; for (let i = 2; ocupado(body); i++) body = 'Cilindro' + i;
  const m = nextId(doc, 'm3d'), v = nextId(doc, 'v3d');
  (doc.models3d ??= {})[m] = { steps: [
    { id: 's1', type: 'sketch', plane: { origin: ['0', '0', '0'], x: PLANOS.superior.x, y: PLANOS.superior.y }, doc: c },
    { id: 's2', type: 'extrude', body, sketch: 's1', region: ha, from: '0', to: String(alto).replace('.', doc.decimal === ',' ? ',' : '.'), op: 'new' },
  ] };
  (doc.windows3d ??= {})[v] = { model: m, main: true, x, y, w, h };
  return v;
}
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

// El perfil de un relleno del croquis, en milímetros: el lazo mayor es el borde y los demás, los huecos
function perfil(croquis, region) {
  const h = croquis.hatches?.[region]; if (!h) falla('El relleno de esta extrusión ya no está en el croquis.');
  const k = mmuOf(croquis), P = (q) => [q.x * k, q.y * k], lazos = hatchLoops(croquis, h);
  if (!lazos.length || lazos.some((l) => l.open)) falla('El relleno del croquis necesita un contorno cerrado.');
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
  return { relleno: true, ...borde, ...(huecos.length ? { huecos } : {}) };
}

// Lo que recibe el núcleo para hacer un cuerpo: todo en milímetros y sin fórmulas. vars: lo que ve la hoja en el lugar de la ventana principal
export function receta3d(doc, modelo, body, vars) {
  const pasos = [], por = Object.fromEntries((modelo.steps ?? []).map((p) => [p.id, p]));
  for (const p of cuerpos3d(modelo)) {
    if (p.type !== 'extrude' || p.op !== 'new') falla('Este paso se hizo con una versión más nueva de A-CAD.');
    const s = por[p.sketch]; if (s?.type !== 'sketch') falla('Falta el croquis de esta extrusión.');
    if (p.body !== body) continue;
    const de = largo(p.from ?? '0', vars, doc), a = largo(p.to, vars, doc);
    if (Math.abs(a - de) < 1e-7) falla('La altura de la extrusión no puede ser cero.');
    pasos.push({ id: p.id, op: 'extruir', perfil: perfil(s.doc, p.region), plano: { o: s.plane.origin.map((q) => largo(q, vars, doc)), x: s.plane.x, y: s.plane.y }, de, a });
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
