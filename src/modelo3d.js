// Modelos 3D del dibujo, sin DOM y sin el núcleo. Hay tres cosas distintas:
//   doc.models3d[m]  = { steps }: los pasos. Es lo único que define la pieza
//   cuerpo           = lo que dan los pasos: una variable de la hoja (Cilindro.vol), como el resultado de un femsolve
//   doc.windows3d[w] = { model, main, x, y, w, h, camera }: una vista. La principal (main) dice en qué lugar de la hoja se lee el modelo
// Un paso es { id, type: 'sketch', plane, doc } (doc: un dibujo como el de la hoja) o
// (plane = { origin, x, y }, o { face: 's2.top', on: 's2', up, offset }: una cara plana del paso on. Sigue a la pieza, y su origen es el del modelo proyectado en ella)
// (sus cotas pueden leer las variables de la hoja que están antes de la ventana: croquis3d.js)
//             { id, type: 'extrude', body, sketch, region, from, to, op, names, n, rotulo, num } (region: su perfil, ver esVolumen; from, to: fórmulas)
//             { id, type: 'revolve', …, axis }: lo mismo, pero gira el croquis alrededor de una línea suya (axis: su id) o de un eje del croquis (axis: 'x' o 'y'). from y to son ángulos,
//     en grados si no dicen otra unidad, según la mano derecha y la dirección de la línea
//             { id, type: 'surface', body, op, items, entre, solid }: el relleno de un contorno cerrado, plano o no, hecho con bordes de varios croquis, en orden. Cada uno es un punto, { s: 's1', p: 'p3' }, o una cadena de
//     líneas, { s: 's1', lines: ['l1', …] }. cerrado: sus líneas se tocan todas, y
//     si dejan de hacerlo, avisa. entre: la superficie que va de un contorno al siguiente. solid: entre contornos cerrados, con
//     tapas. Sus caras son t1, t2…, base y top, y sus bordes libres, b1, b2…
// op: 'new' hace el cuerpo body. 'join', 'cut' y 'common' le unen, le restan o le dejan solo lo que tiene en común con esta extrusión, en el orden de los pasos.
//     'split' la divide en regiones. through: la atraviesa toda, sin mirar from ni to. Las divisiones se hacen al final, sobre la pieza con todo lo demás: unir material después borraría la pared entre dos regiones
//             { id, type: 'merge', body, op: 'merge', faces }: esas caras, en la misma superficie, pasan a ser una. También al final, en su orden con las divisiones
//             { id, type: 'solid', body, op: 'solid' }: las superficies de la pieza cierran un volumen, y desde aquí es un sólido
//             { id, type: 'trim', body, op: 'trim', keep, parts: [[cara, u, v, bordes, cuántos], …] }: quita esos trozos de las superficies de la pieza, o deja solo esos. Ver recorta en solido.js
//               En un sólido dividido, quita regiones. sola: queda una
//             { id, type: 'round', body, op: 'fillet' | 'chamfer', edges: { e1: 's2.l1|s2.top', … }, last, r }: redondea o achaflana esas aristas. Va en su lugar entre las demás. La
//     cara que sale de e1 es «s5.e1»; last es la última clave usada, para no repetirla
// La identidad de una cara no cambia con las operaciones: «s2.top» sigue siéndolo con un agujero, y las del agujero son las del paso que lo hizo, «s4.c3»
// Las caras y las aristas no se guardan: salen de la pieza. Se guarda su nombre. El de una cara lateral es el de su línea en el croquis y el de una arista
// lateral, el de su punto; los demás van en names del paso que hace el cuerpo = { 's2.top': 'Tapa', 's2.l1|s2.top': 'Filo' } (cómo se identifican: solido.js).
// Además, cada operación tiene un nombre automático, Ext1, y sus caras y aristas, C1 y A1: «Pieza.Ext1.C3». n es el número de la operación en su pieza, rotulo el nombre que
// le puso alguien y num = { C: { l1: 1 }, A: { 's2.l1|s2.top': 1 }, c, a } los de sus partes y el último usado: un número no se corre ni se vuelve a usar. El paso que hace el
// cuerpo guarda en cuentas = { Ext: 3 } el último de cada tipo de operación.
// doc.salida3d = { firma: { dim, vol, area, caras, aristas } } guarda los números del núcleo, en mm, para leerlos sin volver a calcular.
import { nextId, hatchLoops, arcOf } from './model.js';
import { evalExpr, normName } from './expr.js';
import { calcStmts } from './tvars.js';
import { firmaDe } from './nucleo3d.js';
import { sigOf } from './ghsync.js';
import { mmuOf } from './lenui.js';
import { isValidElName } from './names.js';
import { lados, perfilesDe, malBordes, puentes } from './solido.js';
import { pinta, dentro } from './lazos.js';
import { giraPlano, proyecta3d, ponAristas, pasosDeAristas, aristasDe } from './aristas3d.js';

const falla = (m) => { throw new Error(m); };
export const pasos3d = (doc) => Object.values(doc.models3d ?? {}).flatMap((m) => m.steps ?? []); // los que llevan fórmulas: para renombrar y cambiar el separador decimal
// Los dibujos de los croquis de una hoja. sin: menos los que tienen una cota o una variable propia con ese nombre, que tapa a la de la hoja
export const croquisDe = (doc, sin = null) => pasos3d(doc).filter((p) => p.type === 'sketch').map((p) => p.doc).filter((c) => sin === null || !(Object.values(c.cons ?? {}).some((k) => k.name === sin) || calcTiene(c, sin)));
const calcTiene = (c, n) => Object.values(c.texts ?? {}).some((t) => calcStmts(t.text).some((p) => p.k === 'def' && normName(p.name) === n));
// Las fórmulas de un plano, como [objeto, clave]: se leen y se cambian
export const medidasPlano = (pl) => (!pl ? [] : pl.face ? [[pl, 'offset']] : pl.origin.map((_, i) => [pl.origin, i]));
// Las fórmulas de un croquis: las de sus cotas y las de sus textos de cálculo
export const formulasCroquis = (c) => [...Object.values(c.cons ?? {}).flatMap((k) => [k.expr, k.scaleExpr, k.rexpr]), ...Object.values(c.texts ?? {}).map((t) => t.text)].filter((s) => typeof s === 'string');
// De qué depende un paso: sus fórmulas y las de su croquis. Así una cota de la hoja que lee la pieza no puede darle una medida
export function formulas3d(modelo, paso, vistos = new Set([paso.id])) {
  if (paso.items) return [...new Set(deItems(paso))].flatMap((id) => { const q = modelo.steps.find((p) => p.id === id); return q && !vistos.has(id) ? formulas3d(modelo, q, new Set([...vistos, id])) : []; }).concat([...new Set(deAristas3d(paso).map((a) => modelo.steps.find((p) => p.id === a.h)?.body))].flatMap((b) => pasosDe(modelo, b)).flatMap((q) => (vistos.has(q.id) ? [] : formulas3d(modelo, q, new Set([...vistos, ...pasosDe(modelo, q.body).map((x) => x.id)])))));
  const s = paso.type === 'sketch' ? paso : modelo.steps.find((p) => p.id === paso.sketch), c = s?.doc ?? {}, cotas = Object.values(c.cons ?? {});
  const calc = Object.values(c.texts ?? {}).flatMap((t) => calcStmts(t.text)), suyas = new Set([...cotas.map((k) => k.name), ...calc.filter((p) => p.k === 'def').map((p) => normName(p.name))]);
  const libres = [...cotas.flatMap((k) => [k.expr, k.scaleExpr]), ...calc.map((p) => p.expr)].filter((e) => typeof e === 'string' && e).map((e) => e.replace(/\p{L}[\p{L}\p{N}_]*/gu, (w) => (suyas.has(w) ? '1' : w)));
  const abajo = s?.plane.face && modelo.steps.find((p) => p.id === s.plane.on), abajos = new Set([abajo, ...modelo.steps.filter((p) => pasosDeAristas(c).has(p.id))]), suya = [...abajos].flatMap((p) => (p && !vistos.has(p.id) ? formulas3d(modelo, p, new Set([...vistos, p.id])) : [])); // la pieza que tiene la cara y las de sus aristas
  return [paso.from, paso.to, paso.r, ...medidasPlano(s?.plane).map(([o, k]) => o[k]), ...libres, ...suya].filter((e) => typeof e === 'string' && e);
}
let resolver = (hoja, croquis) => croquis; // lo pone croquis3d.js, que lleva el solver
export const usaResolver = (f) => { resolver = f; };
export const cuerpos3d = (modelo) => (modelo?.steps ?? []).filter((p) => p.body && (p.op ?? 'new') === 'new'); // el paso que hace cada cuerpo
export const pasosDe = (modelo, body) => (modelo?.steps ?? []).filter((p) => p.body === body); // ese y sus operaciones, en orden
export const OPS = { join: 'unir', cut: 'restar', common: 'cortar', split: 'dividir', merge: 'juntar', solid: 'cerrar', trim: 'recortar', fillet: 'redondear', chamfer: 'achaflanar' };
const CLASE = { merge: 'merge', solid: 'solid', trim: 'trim', fillet: 'round', chamfer: 'round' };
export const esBarrido = (p) => p?.type === 'extrude' || p?.type === 'revolve'; // los que salen de un croquis
const deItems = (p) => (p.items ?? []).flatMap((q) => (q.s ? [q.s] : []));
const deAristas3d = (p) => (p.items ?? []).filter((q) => q.e); // y las aristas de piezas: { e: la arista, h: la última operación de su pieza cuando se eligió }
// La cadena de un paso. Al juntar superficies, la de cada una sigue aparte: sus pasos llevan rama, el id del primero, y ese dice a qué cadena se une (con) y antes de qué paso (antes).
// Así lo que divide o recorta a una no toca a las demás
const cadenaDePaso = (modelo, p) => p.rama ?? cuerpos3d(modelo).find((q) => q.body === p.body)?.id;
const ata = (modelo, body, id) => { const p = modelo.steps.find((q) => q.id === id), k = cadenaDePaso(modelo, p); for (const q of pasosDe(modelo, body)) if (q.rama === q.id && q.con === k && !q.antes) q.antes = id; return id; };
// Desde qué paso se toma una arista de una pieza: el último de su cadena. Si es de varias, el último de la pieza
export const ultimo3d = (modelo, body, e) => { const ks = new Set(pasosDeCara(e).map((x) => modelo.steps.find((q) => q.id === x)).filter((q) => q?.body === body).map((q) => cadenaDePaso(modelo, q))), k = ks.size === 1 ? [...ks][0] : cuerpos3d(modelo).find((q) => q.body === body)?.id; return enOrden3d(modelo, body).pasos.findLast((p) => cadenaDePaso(modelo, p) === k)?.id; }; // los croquis de una superficie
export const usaCroquis = (p, id) => p.sketch === id || deItems(p).includes(id);
// El orden en que se hacen los pasos de una pieza. En un sólido, las divisiones y las caras unidas van al final. Un recorte que deja una sola región (sola) va en su lugar, con las
// divisiones de antes: lo que queda es una pieza como cualquier otra. En una superficie van en su lugar: después se recorta o se cierra
function enOrden3d(modelo, body) { let mac = false; const a = [], fin = []; for (const p of pasosDe(modelo, body)) { if ((p.op ?? 'new') === 'new') mac = daVolumen(p); if (mac && p.op === 'trim' && p.sola) a.push(...fin.splice(0)); (mac && (p.op === 'split' || p.op === 'merge' || (p.op === 'trim' && !p.sola)) ? fin : a).push(p); if (p.op === 'solid') mac = true; } return { pasos: [...a, ...fin], fin }; }
// De qué depende un cuerpo: todos sus pasos
export const formulasCuerpo = (modelo, paso) => [...new Set(pasosDe(modelo, paso.body).flatMap((p) => formulas3d(modelo, p)))];
export const firma3d = (firma) => 's2/' + sigOf(firma); // de la firma completa de una receta (firmaDe). s2: cambia si cambia cómo se construye o se mide

export const pasoNuevo = (modelo) => { let i = 1; while (modelo.steps.some((p) => p.id === 's' + i)) i++; return 's' + i; };
// Una ventana vacía, con un modelo sin pasos: solo se ven los tres planos
export function agregaVentana3d(doc, { x, y, w, h }) {
  const m = nextId(doc, 'm3d'), v = nextId(doc, 'v3d');
  (doc.models3d ??= {})[m] = { steps: [] };
  (doc.windows3d ??= {})[v] = { model: m, main: true, x, y, w, h };
  return v;
}
// Extruye un croquis: un relleno da un sólido; sin relleno (region null), sus líneas dan una superficie. Devuelve el id del paso
// Con axis, lo gira
export function agregaExtrusion(modelo, { body, sketch, region = null, from = '0', to, op = 'new', axis = null, through = false }) {
  const id = pasoNuevo(modelo); modelo.steps.push({ id, type: axis ? 'revolve' : 'extrude', body, sketch, region, ...(axis ? { axis } : {}), from, to, op, ...(through ? { through } : {}) }); ata(modelo, body, id); numera3d(modelo); return id;
}
// Una superficie entre bordes de varios croquis. Devuelve el id del paso
export function agregaSuperficie(modelo, { body, items, entre = false, cerrado = false, solid = false, op = 'new' }) { const id = pasoNuevo(modelo); modelo.steps.push({ id, type: 'surface', body, op, items, ...(entre ? { entre } : {}), ...(cerrado ? { cerrado } : {}), ...(solid ? { solid } : {}) }); ata(modelo, body, id); numera3d(modelo); return id; }
// Junta caras de un cuerpo. Devuelve el id del paso
export function agregaJunta(modelo, body, faces) { const id = pasoNuevo(modelo); modelo.steps.push({ id, type: 'merge', body, op: 'merge', faces }); return ata(modelo, body, id); }
// Redondea (fillet) o achaflana (chamfer) aristas de un cuerpo. Devuelve el id del paso
export function agregaRedondeo(modelo, body, op, ids, r) { const id = pasoNuevo(modelo), p = { id, type: 'round', body, op, edges: {}, last: 0, r }; modelo.steps.push(p); ata(modelo, body, id); ponAristas3d(p, ids); numera3d(modelo); return id; }
// Las aristas de un redondeo pasan a ser estas. Las que ya estaban conservan su clave
export function ponAristas3d(p, ids) { const ya = Object.entries(p.edges).filter(([, id]) => ids.includes(id)), con = new Set(ya.map(([, id]) => id)); p.edges = Object.fromEntries([...ya, ...[...new Set(ids)].filter((id) => !con.has(id)).map((id) => [`e${++p.last}`, id])]); }
// La arista que se toca en la pieza terminada, como está al llegar a un redondeo: [ids]. Las divisiones y las uniones de caras van después, así que se mira antes de ellas.
// pid: el redondeo que se edita, o null si es nuevo y va al final
export function aristaPara3d(modelo, body, id, pid = null) {
  const ps = pasosDe(modelo, body), { fin } = enOrden3d(modelo, body), de = (f) => ps.find((p) => p.id === f.split('.')[0]), corta = (f) => { const p = de(f); return p?.op === 'split' && fin.includes(p); }, tope = pid ? ps.findIndex((p) => p.id === pid) : ps.length;
  const caras = id.split('|').map((f) => { for (let m; corta(f) && (m = /^[^.]+\.(s\d+)-(.+)$/.exec(f));) f = `${m[1]}.${m[2]}`; return f; });
  const [f0, f1] = id.split('|'); if (caras.some(corta) || (f0 !== f1 && caras[0] === caras[1])) falla('Esta arista la hizo una división, que va al final. Por ahora no se puede redondear.');
  if (caras.some((f) => ps.indexOf(de(f)) >= tope)) falla('Esta arista la hizo este redondeo o una operación posterior.');
  if (caras.length < 2) return id.includes('|') ? falla('Solo se redondean las aristas de una pieza con volumen.') : caras;
  const junto = (f) => { const s = new Set([f]); for (let n = 0; n < s.size;) { n = s.size; for (const p of ps) if (p.op === 'merge' && p.faces.some((x) => s.has(x))) for (const x of p.faces) s.add(x); } return [...s]; }, par = (a, b) => [a, b].sort().join('|');
  const posibles = junto(caras[0]).flatMap((a) => junto(caras[1]).map((b) => par(a, b))), vistas = new Set(ps.flatMap((p) => Object.keys(p.num?.A ?? {}))), son = posibles.length > 1 ? posibles.filter((x) => vistas.has(x)) : [];
  return son.length ? son : [par(...caras)];
}
// El aviso del núcleo, con el nombre de la arista en lugar de su id
export const avisoCon3d = (modelo, body, msg) => msg.replace(/«(s\d+\.[^»]+)»/g, (_, id) => `«${aristaCorta(modelo, body, id)}»`);
export function aristaCorta(modelo, body, id, salida = null) { const hace = cuerpos3d(modelo).find((p) => p.body === body), f = id.split('|'), n = (hace && partes3d(modelo, hace).find((p) => p.id === id)?.nombre) ?? auto3d(modelo, body, id, salida), lados = f.length > 1 && hace ? `${caraCorta(modelo, hace, f[0])}–${caraCorta(modelo, hace, f[1])}` : ''; return [n, lados && (n ? `(${lados})` : lados)].filter(Boolean).join(' ') || id.split('.')[1]; }
// Las caras que se pueden unir con una: las vecinas en su misma superficie, y las vecinas de esas
export function gemelas3d(salida, id) { const s = new Set([id]); let n; do { n = s.size; for (const [a, b] of salida?.gemelas ?? []) if (s.has(a) || s.has(b)) { s.add(a); s.add(b); } } while (s.size > n); s.delete(id); return [...s].sort(orden); }
// El nombre que se propone para un cuerpo. ocupado: los que ya usa la hoja
export function nombreCuerpo(croquis, region, ocupado = () => false) {
  const ids = region?.solid ? region.lines : rellenosDe(region).flatMap((h) => croquis.hatches?.[h]?.ids ?? []), base = !esVolumen(region) ? 'Superficie' : ids.length && ids.every((i) => i in croquis.circles) ? 'Cilindro' : 'Pieza';
  let n = base; for (let i = 2; ocupado(n); i++) n = base + i;
  return n;
}
// Un paso cambia de operación: hace un cuerpo nuevo (body: su nombre) o pasa a ser una operación de otro. Los nombres de sus caras van con él
export function cambiaOp3d(modelo, paso, op, body) {
  if (op === (paso.op ?? 'new') && body === paso.body) return;
  const de = cuerpos3d(modelo).find((p) => p.body === paso.body), suyos = Object.entries(de?.names ?? {}).filter(([id]) => id.split('|').every((x) => x.startsWith(paso.id + '.')));
  for (const [id] of suyos) delete de.names[id]; if (de?.names && !Object.keys(de.names).length) delete de.names;
  if (body !== paso.body || TIPO(paso) !== TIPO({ type: paso.type, op })) for (const k of ['n', 'rotulo']) delete paso[k]; // en la otra pieza, el número que siga
  if (op !== 'new') delete paso.cuentas;
  paso.op = op; paso.body = body; const a = cuerpos3d(modelo).find((p) => p.body === body); if (a && suyos.length) a.names = { ...a.names, ...Object.fromEntries(suyos) };
  numera3d(modelo);
}
// De qué pasos es una cara: «s6.s2-l1», la parte de «s2.l1» que separó s6, es de los dos
const pasosDeCara = (id) => (id ? id.split(/[.|,-]/).filter((x) => /^s\d+$/.test(x)) : []);
// Los pasos que salen de uno: las piezas de un croquis, las operaciones de una pieza y los croquis dibujados en una de sus caras, y así sucesivamente
export function dependen3d(modelo, id) {
  const s = new Set([id]); let n; do { n = s.size; for (const p of modelo.steps) if (s.has(p.sketch) || deItems(p).some((q) => s.has(q)) || s.has(p.rama) || deAristas3d(p).some((q) => pasosDeCara(q.e).some((x) => s.has(x))) || s.has(p.plane?.on) || pasosDeCara(p.plane?.face).some((q) => s.has(q)) || p.faces?.some((f) => pasosDeCara(f).some((q) => s.has(q))) || (p.edges && Object.values(p.edges).every((f) => pasosDeCara(f).some((q) => s.has(q)))) || (p.parts && p.parts.every(([f]) => pasosDeCara(f).some((q) => s.has(q)))) || (p.body && cuerpos3d(modelo).some((q) => q.body === p.body && s.has(q.id)))) s.add(p.id); } while (s.size > n);
  s.delete(id); return s;
}
// Quita un paso y los que salen de él. Un redondeo solo pierde las aristas que se van
export function quitaPaso3d(modelo, id) { const s = dependen3d(modelo, id), va = new Set([...s, id]), vecino = (x, d) => { const p = modelo.steps.find((q) => q.id === x), l = p?.body ? enOrden3d(modelo, p.body).pasos.filter((q) => cadenaDePaso(modelo, q) === cadenaDePaso(modelo, p)) : []; let i = l.indexOf(p); while (l[i] && va.has(l[i].id)) i += d; return l[i]?.id; };
  for (const p of modelo.steps) { if (va.has(p.antes)) { p.antes = vecino(p.antes, 1); if (!p.antes) delete p.antes; } for (const q of deAristas3d(p)) if (va.has(q.h)) q.h = vecino(q.h, -1) ?? q.h; }
  modelo.steps = modelo.steps.filter((p) => p.id !== id && !s.has(p.id)); const hay = new Set(modelo.steps.map((p) => p.id));
  for (const p of modelo.steps) if (p.edges) p.edges = Object.fromEntries(Object.entries(p.edges).filter(([, f]) => pasosDeCara(f).every((q) => hay.has(q))));
  for (const p of modelo.steps) if (p.parts) { p.parts = p.parts.filter(([f]) => pasosDeCara(f).every((q) => hay.has(q))); }
  for (const p of modelo.steps) for (const q of Object.keys(p.names ?? {})) if (q.split('|').some((x) => pasosDeCara(x).some((t) => !modelo.steps.some((y) => y.id === t)))) { delete p.names[q]; if (!Object.keys(p.names).length) delete p.names; }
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

// Un ángulo en radianes. Un número sin unidad está en grados, como en las cotas
function angulo(expr, vars) {
  const r = evalExpr(String(expr), { vars });
  if (!Number.isFinite(r.value) || r.im || r.mat || r.str !== undefined) falla(`«${expr}» debe ser un número.`);
  if (r.dim?.some((d) => d)) falla(`«${expr}» debe ser un ángulo.`);
  return r.rad ? r.value : r.value * Math.PI / 180;
}

// Lo que se dibujó en el croquis: ni las constructivas ni las aristas de otra pieza
export const esTrazo = (e) => e.ltype !== 'constructiva' && !e.de3d;
// Un perfil (region) es un relleno, 'h1'; varios, ['h1', 'h2']; unas líneas, { lines: ['l1', …], solid }; o null: todas las líneas, que son una sola cadena
export const esVolumen = (r) => typeof r === 'string' || Array.isArray(r) || !!r?.solid;
// ¿Tiene volumen una pieza? Varias superficies lo tienen desde su paso «solid»
export const esMacizo3d = (modelo, body) => pasosDe(modelo, body).some((p) => ((p.op ?? 'new') === 'new' ? daVolumen(p) : p.op === 'solid'));
// Por qué una pieza no puede ser parte de un sólido nuevo, o null
export const noCierra3d = (modelo, body) => (esMacizo3d(modelo, body) ? `«${body}» ya es un sólido.` : null);
export const noRecorta3d = (modelo, body) => (esMacizo3d(modelo, body) && !enOrden3d(modelo, body).fin.some((p) => p.op === 'split') ? `«${body}» es un sólido de una sola región. Divídelo primero con «Dividir 3D…».` : null);
const conCortes = (modelo, body) => pasosDe(modelo, body).some((p) => !['new', 'join', 'merge'].includes(p.op ?? 'new'));
// Varias superficies pasan a ser una sola pieza: la que tiene cortes o, si ninguna, la primera que se hizo. Devuelve su nombre. Si alguna tiene cortes, o si un relleno usa una arista
// de ellas, cada una conserva su cadena
function juntaCuerpos3d(modelo, bodies) {
  const cs = cuerpos3d(modelo).filter((p) => bodies.includes(p.body)), a = cs.find((p) => conCortes(modelo, p.body)) ?? cs[0], rotulos = new Set(pasosDe(modelo, a.body).map((p) => p.rotulo));
  const aparte = bodies.some((b) => conCortes(modelo, b)) || modelo.steps.some((p) => deAristas3d(p).some((q) => bodies.includes(p.body) || bodies.includes(modelo.steps.find((x) => x.id === q.h)?.body)));
  for (const b of cs) if (b !== a) for (const p of pasosDe(modelo, b.body)) {
    if (p === b) { p.op = 'join'; delete p.cuentas; if (p.names) { a.names = { ...a.names, ...p.names }; delete p.names; } if (aparte) p.con = a.id; }
    if (aparte) p.rama ??= b.id; p.body = a.body; delete p.n; if (rotulos.has(p.rotulo)) delete p.rotulo; else rotulos.add(p.rotulo);
  }
  return a.body;
}
// Un recorte nuevo, que junta esas superficies. parts: los trozos, como los da el núcleo. Devuelve { body, id }
export function recorta3d(modelo, bodies, { keep = false, parts = [], vista = false, sola = false } = {}) { const body = juntaCuerpos3d(modelo, bodies), id = pasoNuevo(modelo); modelo.steps.push({ id, type: 'trim', body, op: 'trim', keep, parts, ...(sola ? { sola } : {}), ...(vista ? { vista } : {}) }); ata(modelo, body, id); numera3d(modelo); return { body, id }; }
// Una copia del modelo para elegir los trozos: las superficies juntas, sin quitar nada. pid: el recorte que se edita; lo que va después de él no cuenta
export function previaRecorte3d(modelo, bodies, parts, pid = null) {
  const m = structuredClone(modelo); if (!pid) return { modelo: m, ...recorta3d(m, bodies, { parts, vista: true }) };
  const p = m.steps.find((q) => q.id === pid); Object.assign(p, { parts, vista: true }); m.ve = { body: p.body, id: pid }; return { modelo: m, body: p.body, id: pid }; // ve: la pieza se muestra como queda en ese paso, y solo su cadena
}
// Una copia del modelo para editar el contorno de un relleno que ya es parte de una pieza: sin él ni lo que va después, para que sus bordes se vean. null si es una pieza aparte
export function previaBordes3d(modelo, pid) {
  const m = structuredClone(modelo), p = m.steps.find((q) => q.id === pid), todos = enOrden3d(m, p.body).pasos; if (todos.length < 2 || todos[0] === p) return null;
  const k = p.rama === pid ? p.con : cadenaDePaso(m, p), l = todos.filter((q) => cadenaDePaso(m, q) === k), i = l.findIndex((q) => q.id === (p.rama === pid ? p.antes : pid));
  for (const x of [pid, ...(i < 0 ? [] : l.slice(i).map((q) => q.id))]) if (m.steps.some((q) => q.id === x)) quitaPaso3d(m, x);
  return m;
}
// Varias superficies pasan a ser una sola pieza y cierran un sólido. Devuelve { body, id }
export function cierraSolido3d(modelo, bodies) {
  const body = juntaCuerpos3d(modelo, bodies), id = pasoNuevo(modelo); modelo.steps.push({ id, type: 'solid', body, op: 'solid' }); ata(modelo, body, id); numera3d(modelo); return { body, id };
}
// ¿Este paso da un volumen?
export const daVolumen = (p) => (p.type === 'surface' ? !!p.entre && !!p.solid : esVolumen(p.region));
export const rellenosDe = (r) => (typeof r === 'string' ? [r] : Array.isArray(r) ? r : []);
const CURVAS = ['lines', 'arcs', 'circles', 'splines', 'ellipses'];
// Las líneas que puede barrer un croquis: [id, línea]
export const trazos3d = (croquis, eje = null) => CURVAS.flatMap((k) => Object.entries(croquis[k] ?? {})).filter(([id, e]) => esTrazo(e) && !e.vec && id !== eje);
// Las cadenas que forman unas líneas, cada una en orden y abierta o cerrada. Un círculo es una. todas: [id, línea]
function cadenas(croquis, todas, enredo = 'En un punto del perfil solo se pueden encontrar dos líneas.') {
  if (!todas.length) falla('El croquis no tiene líneas para este perfil.');
  if (todas.some(([id]) => id in (croquis.splines ?? {}) || id in (croquis.ellipses ?? {}))) falla('Por ahora un perfil solo admite líneas, arcos y círculos.');
  const K = (p) => `${Math.round(croquis.pts[p].x * 1e4)},${Math.round(croquis.pts[p].y * 1e4)}`, nodos = new Map(), out = [], queda = new Map();
  for (const [id, e] of todas) if (id in croquis.circles) out.push({ c: croquis.pts[e.c], r: e.r, ed: [{ id }] }); else { queda.set(id, e); for (const p of [e.a, e.b]) nodos.set(K(p), [...(nodos.get(K(p)) ?? []), id]); }
  if ([...nodos.values()].some((l) => l.length > 2)) falla(enredo);
  const sigue = (en) => { const ed = []; for (let i; (i = nodos.get(en).find((q) => queda.has(q)));) { const e = queda.get(i), fwd = K(e.a) === en; queda.delete(i); ed.push({ id: i, fwd }); en = K(fwd ? e.b : e.a); } if (ed.length) out.push({ ed, pts: [] }); };
  for (const [en, l] of nodos) if (l.length === 1) sigue(en); // primero las abiertas, desde una punta
  while (queda.size) sigue(K([...queda.values()][0].a));
  return out;
}
// Las cadenas de unas líneas, para decir qué se eligió: [[id, …]]. Si se enredan, una sola
export function cadenas3d(croquis, ids) { const es = trazos3d(croquis).filter(([id]) => ids.includes(id)), sirve = ([id]) => !(id in (croquis.splines ?? {}) || id in (croquis.ellipses ?? {})); if (!es.length) return []; try { return [...(es.some(sirve) ? cadenas(croquis, es.filter(sirve)).map((l) => l.ed.map((e) => e.id)) : []), ...es.filter((e) => !sirve(e)).map(([id]) => [id])]; } catch { return [es.map(([id]) => id)]; } }
// La cadena entera de una línea: las que siguen por sus puntas, sin pasar por un punto donde se encuentran más de dos
export function cadenaDe3d(croquis, id, eje = null) {
  const es = new Map(trazos3d(croquis, eje)), K = (p) => `${Math.round(croquis.pts[p].x * 1e4)},${Math.round(croquis.pts[p].y * 1e4)}`, nodos = new Map(), s = new Set([id]); if (!es.get(id)?.a || !es.get(id)?.b) return [id];
  for (const [i, e] of es) if (e.a && e.b && !(i in (croquis.ellipses ?? {}))) for (const p of [e.a, e.b]) nodos.set(K(p), [...(nodos.get(K(p)) ?? []), i]);
  for (const i of s) for (const p of [es.get(i).a, es.get(i).b]) { const l = nodos.get(K(p)); if (l?.length === 2) for (const q of l) s.add(q); }
  return [...s];
}
// Los perfiles que barre una operación, en milímetros. eje: la línea alrededor de la que gira, que no barre nada; recta: sus dos puntos
function perfiles(croquis, region, eje = null, recta = null) {
  const k = mmuOf(croquis), P = (q) => [q.x * k, q.y * k];
  const area = (l) => (l.c ? Math.PI * l.r ** 2 : Math.abs(l.pts.reduce((s, a, i) => { const b = l.pts[(i + 1) % l.pts.length]; return s + a.x * b.y - b.x * a.y; }, 0)) / 2);
  const punto = (e, fin) => { const q = croquis.lines[e.id] ?? croquis.arcs[e.id]; return q?.[(e.fwd === false) !== fin ? 'b' : 'a']; }, junto = (a, b) => Math.hypot(croquis.pts[a].x - croquis.pts[b].x, croquis.pts[a].y - croquis.pts[b].y) * k < 1e-4;
  // dónde empieza cada línea. Dos puntos en el mismo lugar son una sola arista: manda el que tiene nombre
  const puntasDe = (ed) => { const n = ed.length, ini = ed.map((e) => punto(e, false)), fin = punto(ed[n - 1], true), elige = (...ps) => ps.find((q) => croquis.pts[q].name) ?? ps.sort()[0]; if (!fin || ini.some((q) => !q)) return []; const cierra = junto(fin, ini[0]); return [...ini.map((q, i) => (i || cierra ? elige(q, i ? punto(ed[i - 1], true) : fin) : q)), ...(cierra ? [] : [fin])]; };
  const uno = (l) => (l.c ? { circulo: [l.ed[0].id, P(l.c), l.r * k] } : { puntas: puntasDe(l.ed), lineas: l.ed.map(({ id, fwd }) => {
    const ln = croquis.lines[id], ar = croquis.arcs[id], e = ln ?? ar;
    if (!e) falla('Por ahora un perfil solo admite líneas, arcos y círculos.');
    const a = P(croquis.pts[fwd ? e.a : e.b]), b = P(croquis.pts[fwd ? e.b : e.a]);
    if (ln) return [id, a, b];
    const { a0, sweep } = arcOf(croquis, ar), c = croquis.pts[ar.c], t = a0 + sweep / 2;
    return [id, a, b, P({ x: c.x + ar.r * Math.cos(t), y: c.y + ar.r * Math.sin(t) })];
  }) });
  if (region == null) { const mala = 'Sin relleno, las líneas del croquis deben formar una sola cadena.', cs = cadenas(croquis, trazos3d(croquis, eje), mala); return cs.length > 1 ? falla(mala) : [uno(cs[0])]; }
  if (region.lines) {
    const es = new Map(trazos3d(croquis, eje)), ids = region.lines.filter((id) => id !== eje); if (!ids.length) falla('Elige al menos una línea para el perfil.'); if (ids.some((id) => !es.has(id))) falla('Una línea de esta operación ya no está en el croquis. Elige su perfil otra vez.');
    const ps = cadenas(croquis, ids.map((id) => [id, es.get(id)])).map(uno); return region.solid ? macizos(ps, recta) : ps;
  }
  const rs = rellenosDe(region); if (!rs.length) falla('Elige al menos un relleno para el perfil.');
  return rs.map((r) => { // el lazo mayor es el borde y los demás, los huecos
    const lazos = hatchLoops(croquis, croquis.hatches?.[r] ?? falla('El relleno de esta operación ya no está en el croquis.')); if (!lazos.length || lazos.some((l) => l.open)) falla('El relleno del croquis necesita un contorno cerrado.');
    const [borde, ...huecos] = lazos.sort((a, b) => area(b) - area(a)).map(uno); return { relleno: true, ...borde, ...(huecos.length ? { huecos } : {}) };
  });
}
// Unos contornos cerrados, como rellenos: uno dentro de otro es su hueco, y uno dentro de un hueco es macizo otra vez. Una cadena abierta con sus dos puntas en el eje de
// giro se cierra por él
function macizos(ps, recta) {
  const cerca = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-4, enEje = (p) => recta && Math.abs(lados({ lineas: [['', p, p]] }, recta)[0]) < 1e-6;
  const cs = ps.map((p) => { const a = p.lineas?.[0][1], b = p.lineas?.at(-1)[2]; if (p.circulo || cerca(a, b)) return p; return enEje(a) && enEje(b) ? { ...p, lineas: [...p.lineas, ['cierre', b, a]] } : falla('Para un sólido, cada contorno debe estar cerrado.'); });
  const dib = cs.map((p) => (p.circulo ? Array.from({ length: 90 }, (_, i) => [p.circulo[1][0] + p.circulo[2] * Math.cos(i * Math.PI / 45), p.circulo[1][1] + p.circulo[2] * Math.sin(i * Math.PI / 45)]) : pinta(p.lineas))), medio = (l) => [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2];
  const en = dib.map((l, i) => dib.flatMap((q, j) => (i !== j && dentro(q, medio(l)) ? [j] : []))), hueco = (i) => en[i].length % 2 === 1;
  return cs.flatMap((p, i) => { if (hueco(i)) return []; const suyos = cs.filter((_, j) => hueco(j) && en[j].includes(i) && en[j].length === en[i].length + 1); return [{ relleno: true, ...p, ...(suyos.length ? { huecos: suyos } : {}) }]; });
}
const perfil = (croquis, region, eje = null, recta = null) => { const [p, ...mas] = perfiles(croquis, region, eje, recta); return mas.length ? { ...p, mas } : p; };
// Por qué estas líneas no pueden dar un sólido, o null. axis: el eje, en un giro
export function sinSolido3d(croquis, ids, axis = null) { try { perfiles(croquis, { lines: ids, solid: true }, axis, axis && ejeDe(croquis, axis)); return null; } catch (e) { return e.message; } }

const punto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// El eje de un giro, en milímetros y en el plano del croquis
function ejeDe(croquis, axis) {
  if (axis === 'x' || axis === 'y') return [[0, 0], axis === 'x' ? [1, 0] : [0, 1]];
  const k = mmuOf(croquis), l = croquis.lines?.[axis] ?? falla('La línea del eje ya no está en el croquis. Elige otro eje.'), e = [l.a, l.b].map((p) => [croquis.pts[p].x * k, croquis.pts[p].y * k]);
  return Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) > 1e-6 ? e : falla('El eje de giro necesita dos puntos distintos.');
}
const cruzado = (pf, eje) => { return perfilesDe(pf).some((p) => { const d = [p, ...(p.huecos ?? [])].flatMap((q) => lados(q, eje)); return Math.min(...d) < -1e-7 && Math.max(...d) > 1e-7; }); };
// Las líneas del croquis que pueden ser un eje: las constructivas primero
export const ejesDe3d = (croquis) => { const ls = Object.entries(croquis.lines ?? {}).filter(([, l]) => !l.de3d && !l.vec), es = ([, l]) => l.ltype === 'constructiva'; return [...ls.filter(es), ...ls.filter((l) => !es(l))].map(([id]) => id); };
// El eje que se propone: la línea elegida, una constructiva o un eje del croquis que el perfil no cruce
export function ejePropuesto(croquis, region, elegida = null) {
  const todos = ejesDe3d(croquis); if (todos.includes(elegida)) return elegida;
  const cs = todos.filter((id) => croquis.lines[id].ltype === 'constructiva'), va = (e) => { try { const r = ejeDe(croquis, e); return !cruzado(perfil(croquis, region, e, r), r); } catch { return false; } };
  return [...cs, 'y', 'x', ...todos].find(va) ?? cs[0] ?? 'y';
}

// Una cara plana de una extrusión o de un giro: { n: hacia afuera del material, c: un punto, puntos: su contorno }. paso: el de la receta
function caraPlana({ op, perfil, plano: { o, x, y }, de, a, eje, ang }, el) {
  if (perfil.mas) { const ps = perfilesDe(perfil), cada = (p) => caraPlana({ op, perfil: p, plano: { o, x, y }, de, a, eje, ang }, el); if (el === 'base' || el === 'top') { const cs = ps.map(cada); return { ...cs[0], puntos: cs.flatMap((c) => c.puntos) }; } return cada(ps.find((p) => [p, ...(p.huecos ?? [])].some((l) => l.circulo?.[0] === el || l.lineas?.some(([id]) => id === el))) ?? ps[0]); }
  if (op === 'girar') return caraDeGiro({ perfil, plano: { o, x, y }, eje, ang }, el);
  const e = cruz3(x, y), s = Math.sign(a - de), en = ([u, v], h) => o.map((q, i) => q + u * x[i] + v * y[i] + h * e[i]), lazos = [perfil, ...(perfil.huecos ?? [])];
  if (el === 'base' || el === 'top') {
    if (!perfil.relleno) falla('La cara de este croquis ya no está en la pieza.');
    const h = el === 'top' ? a : de, k = el === 'top' ? s : -s, c = perfil.circulo;
    return { n: e.map((q) => k * q), c: en([0, 0], h), puntos: (c ? [[1, 1], [-1, -1], [1, -1], [-1, 1]].map(([u, v]) => [c[1][0] + u * c[2], c[1][1] + v * c[2]]) : perfil.lineas.flatMap(([, p, , m]) => (m ? [p, m] : [p]))).map((p) => en(p, h)) };
  }
  for (const [i, l] of lazos.entries()) {
    if (l.circulo?.[0] === el) falla('Esta cara es curva: un croquis necesita una cara plana.');
    const q = l.lineas?.find(([id]) => id === el); if (!q) continue;
    if (q[3]) falla('Esta cara es curva: un croquis necesita una cara plana.');
    const ps = l.lineas.flatMap(([, p, , m]) => (m ? [p, m] : [p])), giro = ps.reduce((t, p, j) => { const r = ps[(j + 1) % ps.length]; return t + p[0] * r[1] - r[0] * p[1]; }, 0);
    const u = q[2][0] - q[1][0], v = q[2][1] - q[1][1], L = Math.hypot(u, v), k = perfil.relleno && (giro < 0) !== i > 0 ? -1 : 1; if (L < 1e-7) falla('La cara de este croquis ya no está en la pieza.');
    return { n: x.map((_, j) => k * (v * x[j] - u * y[j]) / L), c: en(q[1], de), puntos: [[1, de], [2, de], [2, a], [1, a]].map(([j, h]) => en(q[j], h)) };
  }
  return falla('La cara de este croquis ya no está en la pieza.');
}
// En un giro son planas las de los extremos, si no da la vuelta, y las que barre una línea perpendicular al eje
function caraDeGiro({ perfil, plano, eje, ang }, el) {
  const noEsta = () => falla('La cara de este croquis ya no está en la pieza.'), curva = () => falla('Esta cara es curva: un croquis necesita una cara plana.');
  const d = lados(perfil, eje), s = Math.max(...d) > -Math.min(...d) ? 1 : -1;
  if (el === 'base' || el === 'top') { // la extrusión de ese lado: el mismo perfil y el mismo contorno
    if (ang == null) noEsta(); const k = s * Math.sign(ang);
    return caraPlana(el === 'base' ? { perfil, plano, de: 0, a: k } : { perfil, plano: giraPlano(plano, eje, ang), de: -k, a: 0 }, el);
  }
  for (const l of [perfil, ...(perfil.huecos ?? [])]) {
    if (l.circulo?.[0] === el) curva(); const q = l.lineas?.find(([id]) => id === el); if (!q) continue;
    const t = [eje[1][0] - eje[0][0], eje[1][1] - eje[0][1]], L = Math.hypot(...t), v = [q[2][0] - q[1][0], q[2][1] - q[1][1]], dist = (p) => Math.abs(t[0] * (p[1] - eje[0][1]) - t[1] * (p[0] - eje[0][0])) / L;
    if (q[3]) curva(); if (dist(q[1]) < 1e-7 && dist(q[2]) < 1e-7) noEsta(); if (Math.abs(v[0] * t[0] + v[1] * t[1]) > 1e-9 * L * Math.hypot(...v)) curva();
    const c = caraPlana({ perfil, plano, de: 0, a: 1 }, el), R = Math.max(dist(q[1]), dist(q[2])), h = ((q[1][0] - eje[0][0]) * t[0] + (q[1][1] - eje[0][1]) * t[1]) / L / L, m = [eje[0][0] + h * t[0], eje[0][1] + h * t[1]], M = plano.o.map((w, i) => w + m[0] * plano.x[i] + m[1] * plano.y[i]), n = cruz3(plano.x, plano.y), r = cruz3(n, c.n);
    return { n: c.n, c: c.c, puntos: [n, r].flatMap((w) => [1, -1].map((g) => M.map((q0, i) => q0 + g * R * w[i]))) };
  }
  return noEsta();
}
// Hacia dónde va la vertical de un croquis en una cara. Se elige al crearlo y se guarda: así no da un salto cuando una cara inclinada pasa por la horizontal
export const arribaDe = (n) => (Math.abs(n[1]) > 0.7 ? [0, 0, n[1] > 0 ? -1 : 1] : [0, 1, 0]);
const limpio = (v) => v.map((q) => { const r = Math.round(q); return Math.abs(q - r) < 1e-12 ? r + 0 : q; });
// Un croquis en una cara de otro, y con aristas de ese otro, pide el mismo paso varias veces, y cada uno los de abajo: con cada nivel serían el doble o el triple.
// Mientras se responde una consulta, cada paso se calcula una sola vez
let memo = null;
export function conMemo(f) { if (memo) return f(); memo = new Map(); try { return f(); } finally { memo = null; } }
// La cara de un cuerpo por su id, o un error si es curva o no está
export function cara3d(doc, modelo, paso, id, vars, vistos = new Set()) {
  const s = modelo.steps.find((p) => p.id === paso?.sketch); if (!s) falla('La cara de este croquis ya no está en la pieza.');
  const deOtra = /^[^.]+\.(s\d+)-(.+)$/.exec(id); // la parte que separó una división está en el plano de la cara entera
  if (deOtra) return cara3d(doc, modelo, modelo.steps.find((p) => p.id === deOtra[1]), `${deOtra[1]}.${deOtra[2]}`, vars, vistos);
  return conMemo(() => { const c = caraPlana(pasoReceta(doc, modelo, paso, s, vars, vistos), id.split('.')[1]); return paso.op === 'cut' ? { ...c, n: c.n.map((q) => -q) } : c; }); // en un corte el material queda del otro lado
}
// El plano de un croquis, en milímetros: un origen y dos direcciones
export function plano3d(doc, modelo, s, vars, vistos = new Set()) {
  const p = s.plane; if (!p.face) return { o: p.origin.map((q) => largo(q, vars, doc)), x: p.x, y: p.y };
  if (vistos.has(s.id)) falla('Este croquis está en una cara de una pieza que sale de él mismo.');
  const { n, c } = cara3d(doc, modelo, modelo.steps.find((q) => q.id === p.on), p.face, vars, new Set([...vistos, s.id])), k = punto3(p.up, n), v = p.up.map((q, i) => q - k * n[i]), L = Math.hypot(...v);
  if (L < 1e-3) falla('La cara giró tanto que el croquis perdió su vertical. Vuelve a dibujarlo en ella.');
  const y = limpio(v.map((q) => q / L)), d = punto3(n, c) + largo(p.offset ?? '0', vars, doc);
  return { o: limpio(n.map((q) => q * d)), x: limpio(cruz3(y, n)), y };
}
// Los croquis que todavía no usa ninguna pieza, resueltos y en su plano, para verlos en la ventana
export const sueltos3d = (modelo) => (modelo.steps ?? []).filter((p) => p.type === 'sketch' && !modelo.steps.some((q) => usaCroquis(q, p.id)));
// El croquis con las aristas de otras piezas en su lugar de hoy, todavía sin resolver. Solo ve las piezas de los pasos anteriores, así no hay vueltas.
// todas: con las que podría usar, para editarlo. Una pieza con un error se salta si no se usa
export const conAristas = (doc, modelo, s, vars, opc = {}) => conMemo(() => ponSusAristas(doc, modelo, s, vars, opc));
function ponSusAristas(doc, modelo, s, vars, { vistos = new Set(), todas = false }) {
  const usa = pasosDeAristas(s.doc); if (!todas && !usa.size) return { d: s.doc, malas: 0, cerca: new Set() };
  if (vistos.has(s.id)) falla('Este croquis usa una arista de una pieza que sale de él mismo.');
  const v = new Set([...vistos, s.id]), d = structuredClone(s.doc), antes = modelo.steps.slice(0, modelo.steps.indexOf(s)), recetas = [];
  for (const p of antes) if (esBarrido(p) && (todas || usa.has(p.id))) try { recetas.push(pasoReceta(doc, modelo, p, modelo.steps.find((q) => q.id === p.sketch) ?? falla('Falta el croquis de esta operación.'), vars, v)); } catch (e) { if (usa.has(p.id) && !todas) throw e; }
  const hacia = s.plane.face ? largo(s.plane.offset ?? '0', vars, doc) : 0, pr = proyecta3d(recetas, plano3d(doc, modelo, s, vars, vistos), mmuOf(doc), hacia);
  return { malas: ponAristas(d, pr, todas), d, cerca: new Set(aristasDe(d).filter(([c, , e]) => (c === 'pts' ? pr.pts : pr.cur).get(e.de3d)?.z < 1e-6).map(([, id]) => id)) }; // cerca: las que están en la cara o en el plano, y no detrás
}
const suDoc = (doc, modelo, s, vars, vistos) => resolver(doc, conAristas(doc, modelo, s, vars, { vistos }).d, vars);
export const croquis3d = (doc, modelo, s, vars) => conMemo(() => ({ id: s.id, doc: suDoc(doc, modelo, s, vars), plano: plano3d(doc, modelo, s, vars) }));
// Una extrusión o un giro en milímetros y sin fórmulas. Un giro empieza en su plano: si no va desde cero, lo que gira primero es el plano
function pasoReceta(doc, modelo, p, s, vars, vistos, ver = null) {
  if (memo?.has(p)) return memo.get(p);
  if (p.type === 'revolve') {
    const de = angulo(p.from ?? '0', vars), ang = angulo(p.to, vars) - de, total = Math.abs(Math.abs(ang) - 2 * Math.PI) < 1e-9;
    if (Math.abs(ang) < 1e-7) falla('El ángulo de giro no puede ser cero.'); if (!total && Math.abs(ang) > 2 * Math.PI) falla('El giro debe ser de una vuelta como máximo.');
    const c = suDoc(doc, modelo, s, vars, vistos), eje = ejeDe(c, p.axis), pf = perfil(c, p.region, p.axis, eje), pl = plano3d(doc, modelo, s, vars, vistos); if (cruzado(pf, eje)) falla('El perfil cruza el eje de giro.');
    const r = { id: p.id, op: 'girar', perfil: pf, plano: de ? giraPlano(pl, eje, de) : pl, eje, ...(total ? {} : { ang }) };
    memo?.set(p, r); return r;
  }
  if (p.through) { const r = { id: p.id, op: 'extruir', perfil: perfil(suDoc(doc, modelo, s, vars, vistos), p.region), plano: plano3d(doc, modelo, s, vars, vistos), todo: ver ?? falla('La pieza de esta operación ya no está.') }; memo?.set(p, r); return r; }
  const de = largo(p.from ?? '0', vars, doc), a = largo(p.to, vars, doc);
  if (Math.abs(a - de) < 1e-7) falla('La altura de la extrusión no puede ser cero.');
  const r = { id: p.id, op: 'extruir', perfil: perfil(suDoc(doc, modelo, s, vars, vistos), p.region), plano: plano3d(doc, modelo, s, vars, vistos), de, a };
  memo?.set(p, r); return r;
}

// Los bordes de una superficie en el espacio, como los recibe el núcleo
// arista: dónde está una arista de una pieza, si se sabe (en la vista). Sin eso queda por su nombre, para el núcleo
export const bordes3d = (doc, modelo, items, vars, arista = null) => conMemo(() => {
  const vistos = new Map();
  return items.map((q) => {
    if (q.e) return arista ? arista(q) : { arista: q.e, h: q.h };
    const s = modelo.steps.find((x) => x.id === q.s); if (s?.type !== 'sketch') falla('Falta un croquis de esta superficie.'); if (!vistos.has(s.id)) vistos.set(s.id, croquis3d(doc, modelo, s, vars));
    const { doc: c, plano: { o, x, y } } = vistos.get(s.id), k = mmuOf(c), en = ([u, v]) => o.map((w, i) => w + u * x[i] + v * y[i]);
    if (q.p) { const t = c.pts[q.p] ?? falla('Un punto de esta superficie ya no está en su croquis. Elige los bordes otra vez.'); return { punto: en([t.x * k, t.y * k]) }; }
    const es = new Map(trazos3d(c)); if (!q.lines?.length || q.lines.some((id) => !es.has(id))) falla('Una línea de esta superficie ya no está en su croquis. Elige los bordes otra vez.');
    const ps = perfiles(c, { lines: q.lines }); if (ps.length > 1) falla('Cada borde de la superficie debe ser una sola cadena de líneas.'); const [pf] = ps;
    if (pf.circulo) return { circulo: [en(pf.circulo[1]), pf.circulo[2], cruz3(x, y), x] };
    const ls = pf.lineas.map(([, a, b, m]) => [en(a), en(b), ...(m ? [en(m)] : [])]); return { lineas: ls, ...(ls.length > 1 && Math.hypot(...ls[0][0].map((w, i) => w - ls.at(-1)[1][i])) < 1e-5 ? { cerrada: true } : {}) };
  });
});
function superficieReceta(doc, modelo, p, vars, deCual) {
  if (!p.items?.length) falla('Elige el contorno.');
  const conA = deAristas3d(p).length > 0, grupos = bordes3d(doc, modelo, p.items, vars).map((q) => (q.arista ? { arista: q.arista, de: deCual(q.h) } : q)), pega = conA ? null : malBordes(grupos, p.entre, daVolumen(p)); if (pega) falla(pega); // con aristas de piezas, lo mira el núcleo
  if (!conA && p.cerrado && grupos.length > 1 && puentes(grupos).length) falla('El contorno de este relleno se abrió: sus líneas ya no se tocan. Corrige los croquis o elige el contorno otra vez.');
  return { id: p.id, op: 'superficie', grupos, ...(conA && p.cerrado ? { cerrado: true } : {}), ...(p.entre ? { entre: true } : {}), ...(daVolumen(p) ? { solido: true } : {}) };
}

// Lo que recibe el núcleo para hacer un cuerpo: todo en milímetros y sin fórmulas. vars: lo que ve la hoja en el lugar de la ventana principal
export const receta3d = (doc, modelo, body, vars) => conMemo(() => {
  const pasos = [], va = new Map(), raiz = cuerpos3d(modelo).find((p) => p.body === body)?.id ?? falla(`No hay un cuerpo «${body}».`), ve = modelo.ve?.body === body ? modelo.steps.find((p) => p.id === modelo.ve.id) : null;
  // Hace una cadena (k: su primer paso), hasta un paso o entera. Devuelve cómo queda la pieza. Las que se le unen y las que tienen una arista que usa se hacen cuando hacen falta
  const corre = (k, hasta = null) => {
    const suyo = modelo.steps.find((p) => p.id === k).body, todos = enOrden3d(modelo, suyo).pasos, r = va.get(k) ?? va.set(k, { l: todos.filter((p) => cadenaDePaso(modelo, p) === k), i: 0, ver: null, tras: new Map(), abierta: false }).get(k);
    if (hasta && r.tras.has(hasta)) return r.tras.get(hasta); if (r.abierta) falla('Estas piezas dependen una de la otra. Cambia el contorno de uno de los rellenos.');
    const ajeno = suyo === body ? {} : { ajeno: true }, pon = (...l) => { for (const q of l) pasos.push({ ...q, ...ajeno }); }, unidas = new Set(), une = (q) => { unidas.add(q); const b = corre(q.id); pon({ id: `${q.id}+`, op: 'unir', a: r.ver, b: [b], junta: true }); r.ver = `${q.id}+`; }, suyas = todos.filter((p) => p.rama === p.id && p.con === k);
    r.abierta = true;
    for (; r.i < r.l.length && !(hasta && r.tras.has(hasta)); r.i++) { const p = r.l[r.i]; if (r.ver) for (const q of suyas) if (q.antes === p.id) une(q); r.ver = hace(p, r.ver, pon, p.id === k); r.tras.set(p.id, r.ver); }
    if (!hasta) for (const q of suyas) if (!unidas.has(q) && !r.l.some((p) => p.id === q.antes)) une(q);
    r.abierta = false; return hasta ? r.tras.get(hasta) ?? falla('Una arista de este contorno ya no está en su pieza. Elige los bordes otra vez.') : r.ver ?? falla(`No hay un cuerpo «${suyo}».`);
  };
  const deCual = (h) => { const p = modelo.steps.find((q) => q.id === h); return p ? corre(cadenaDePaso(modelo, p), h) : falla('Una arista de este contorno ya no está en su pieza. Elige los bordes otra vez.'); };
  const hace = (p, ver, pon, primero) => {
    const op = primero ? 'new' : p.op ?? 'new'; if (!(CLASE[op] ? p.type === CLASE[op] : esBarrido(p) || (p.type === 'surface' && op !== 'split')) || (op !== 'new' && !OPS[op])) falla('Este paso se hizo con una versión más nueva de A-CAD.');
    if (op === 'merge') { if (!ver) falla('La pieza de esta operación ya no está.'); pon({ id: p.id, op: 'juntar', a: ver, caras: p.faces }); return p.id; }
    if (op === 'solid') { if (!ver) falla('La pieza de esta operación ya no está.'); pon({ id: p.id, op: 'cerrar', a: ver }); return p.id; }
    if (op === 'trim') { if (!ver) falla('La pieza de esta operación ya no está.'); if (!p.parts.length && !p.vista) falla('Este recorte no tiene trozos. Edítalo o bórralo.'); pon({ id: p.id, op: 'recortar', a: ver, trozos: p.parts, ...(p.vista ? { mira: true } : p.keep ? { conserva: true } : {}), ...(p.sola && !p.vista ? { sola: true } : {}) }); return p.id; }
    if (p.type === 'round') {
      if (!ver) falla('La pieza de esta operación ya no está.'); const r = largo(p.r, vars, doc); if (!(r > 1e-6)) falla(op === 'fillet' ? 'El radio debe ser mayor que cero.' : 'La distancia debe ser mayor que cero.');
      if (!Object.keys(p.edges).length) falla('Esta operación no tiene aristas.'); pon({ id: p.id, op: OPS[op], a: ver, aristas: p.edges, r }); return p.id;
    }
    const s = p.type === 'surface' ? null : modelo.steps.find((q) => q.id === p.sketch); if (s && s.type !== 'sketch' || s === undefined) falla('Falta el croquis de esta operación.');
    if (op !== 'new' && !ver) falla('La pieza de esta operación ya no está.');
    pon(s ? pasoReceta(doc, modelo, p, s, vars, undefined, ver) : superficieReceta(doc, modelo, p, vars, deCual));
    if (op === 'new') return p.id; const id = `${p.id}+`; pon(op === 'split' ? { id, op: 'dividir', a: ver, b: p.id } : { id, op: OPS[op], a: ver, b: [p.id], junta: true }); return id; // «+»: la pieza después de esta operación. Sus caras llevan el nombre de las extrusiones
  };
  const ver = ve ? corre(cadenaDePaso(modelo, ve), ve.id) : corre(raiz); return { pasos, ver };
});

// Los números de cada pieza, por su firma: los del dibujo abierto y los de esta sesión (al deshacer vuelve una pieza que el dibujo ya no recuerda)
const memoria = new Map(), fallos = new Map(), TOPE = 300;
let version = 0;
export const version3d = () => version;
const pon = (m, k, v) => { m.delete(k); m.set(k, v); if (m.size > TOPE) m.delete(m.keys().next().value); version++; };
const sirve = (s) => s && Number.isFinite(s.area) && s.area > 0 && (s.dim === 2 || (s.dim === 3 && Number.isFinite(s.vol) && s.vol > 0));
export const salida3d = (doc, f) => [memoria.get(f), doc.salida3d?.[f]].find(sirve) ?? null;
export const fallo3d = (f) => fallos.get(f)?.msg ?? null;
export const pasoMalo3d = (f) => fallos.get(f)?.paso ?? null; // el paso que no se pudo hacer: «s4+» es la operación de s4
export function guarda3d(f, { dim, vol, area, partes: { caras, aristas, regiones, gemelas } = {} }) { fallos.delete(f); pon(memoria, f, { dim, ...(dim === 3 ? { vol } : {}), area, ...(caras ? { caras, aristas, ...(regiones ? { regiones } : {}), ...(gemelas ? { gemelas } : {}) } : {}) }); }
// Los cuerpos ya medidos, por nombre: lo que recibe un worker, que no lleva el solver
export const medidos3d = (doc, cuerpos) => Object.fromEntries([...cuerpos ?? []].map(([n, c]) => [n, c.firma && salida3d(doc, c.firma)]).filter(([, s]) => s));
export function falla3d(f, msg, paso = null) { if (msg) pon(fallos, f, { msg, paso: paso?.replace('+', '') ?? null }); else if (fallos.delete(f)) version++; }
// Lo que va al archivo y a la copia de las gráficas: solo los números de las piezas que hay. firmas: las que pide la hoja ahora
export function conSalida3d(doc, firmas) {
  const s = Object.fromEntries([...firmas].map((f) => [f, salida3d(doc, f)]).filter(([, v]) => v)), { salida3d: antes, ...resto } = doc;
  if (Object.keys(s).length) return { ...resto, salida3d: s };
  return antes ? resto : doc;
}

// ---- caras y aristas
const PROPIAS = new Set(['vol', 'area', 'center', 'inertia', 'bbox']); // lo que ya dice, o dirá, la pieza misma
const elemento = (c, id) => ['lines', 'arcs', 'circles', 'pts'].map((k) => c?.[k]?.[id]).find(Boolean);
// El paso y el croquis de donde sale una parte: «s4.c3» es del paso s4, aunque la pieza la haga otro
export const pasoDeParte = (modelo, id) => modelo.steps.find((p) => p.id === id.split('.')[0]);
const croquisDeParte = (modelo, id) => modelo.steps.find((p) => p.id === pasoDeParte(modelo, id)?.sketch);
// De dónde sale el nombre de una parte: { croquis, id }, el elemento del croquis que la barre, o null si el nombre va en el paso
export function fuente3d(modelo, paso, id) { const e = id.split('.')[1], c = croquisDeParte(modelo, id)?.doc; return !id.includes('|') && e !== 'base' && e !== 'top' && elemento(c, e) ? { croquis: c, id: e } : null; }
// ---- los nombres automáticos
export const AUTO = /^(Ext|Div|Rev|Sup|Imp|Com|Red|Cha|Vac|Bar|Rec|Sim|Mat)\d+$/; // los de hoy y los que usarán otras operaciones: nadie más puede llamarse así
export const TIPO = (p) => ({ split: 'Div', fillet: 'Red', chamfer: 'Cha' })[p.op] ?? ({ revolve: 'Rev', surface: 'Sup' }[p.type] ?? 'Ext');
const orden = (a, b) => a.localeCompare(b, 'en', { numeric: true });
// Los elementos del croquis que barren una cara. En un giro, una línea sobre el eje no barre nada
const barren = (q, c) => barrenTodos(q, c).filter((id) => q.type !== 'revolve' || !sobreEje(c, q.axis, id));
function sobreEje(c, axis, id) { if (id === axis) return true; const l = c.lines?.[id]; if (!l) return false; try { return lados({ lineas: [[id, ...[l.a, l.b].map((p) => [c.pts[p].x, c.pts[p].y])]] }, ejeDe({ ...c, mmu: 1, units: 'mm' }, axis)).every((d) => Math.abs(d) < 1e-6); } catch { return false; } }
const barrenTodos = (q, c) => (q.edges ? Object.keys(q.edges) : q.region == null ? Object.entries({ ...c.lines, ...c.arcs, ...c.circles }).filter(([, e]) => esTrazo(e)).map(([id]) => id) : [...new Set(q.region.lines ?? rellenosDe(q.region).flatMap((h) => c.hatches?.[h]?.ids ?? []))].filter((id) => c.lines?.[id] || c.arcs?.[id] || c.circles?.[id]));
// Los números de una pieza: { cuentas, de: paso -> { n, rotulo, C, A, c, a } }. Los guardados y, para lo nuevo, los que siguen: la hoja puede leerlos antes de que se guarden.
// salida: lo medido. Las aristas solo se conocen ahí; cada una es de la última operación que la toca
export function numeros3d(modelo, body, salida = null) {
  const clave = `# ${body}`, ya = memo?.get(clave); if (ya && ya.salida === salida && ya.modelo === modelo) return ya;
  const ps = pasosDe(modelo, body).filter((p) => !['merge', 'solid', 'trim'].includes(p.type)), cuentas = { ...ps[0]?.cuentas }, de = new Map();
  for (const q of ps) if (q.n) cuentas[TIPO(q)] = Math.max(cuentas[TIPO(q)] ?? 0, q.n);
  for (const q of ps) {
    const n = q.n ?? (cuentas[TIPO(q)] = (cuentas[TIPO(q)] ?? 0) + 1), C = { ...q.num?.C }, A = { ...q.num?.A }; let c = q.num?.c ?? 0;
    for (const e of barren(q, modelo.steps.find((p) => p.id === q.sketch)?.doc ?? {})) C[e] ??= ++c;
    de.set(q.id, { n, rotulo: q.rotulo || `${TIPO(q)}${n}`, C, A, c, a: q.num?.a ?? 0 });
  }
  const lugar = new Map(ps.map((q, i) => [q.id, i]));
  for (const id of Object.keys(salida?.aristas ?? {}).sort(orden)) { const r = de.get(duena(id, lugar)); if (r) r.A[id] ??= ++r.a; }
  for (const id of Object.keys(salida?.caras ?? {}).filter((x) => /-|\.e\d+_|\.t\d+$/.test(x)).sort(orden)) { const [s, e] = id.split('.'), q = de.get(s); if (q) q.C[e] ??= ++q.c; } // las que separó una división, las esquinas de un redondeo y las de una superficie
  const r = { modelo, salida, cuentas, de, lugar }; memo?.set(clave, r); return r;
}
const duena = (id, lugar) => id.split('|').map((x) => x.split('.')[0]).reduce((a, b) => ((lugar.get(b) ?? -1) > (lugar.get(a) ?? -1) ? b : a));
// Guarda en el modelo los números que faltan. medida(body): lo medido, si ya está. Devuelve si cambió algo
export function numera3d(modelo, medida = () => null) {
  let cambio = false; const pon = (o, k, v) => { if (JSON.stringify(o[k]) !== JSON.stringify(v)) { o[k] = v; cambio = true; } };
  for (const p of cuerpos3d(modelo)) {
    const { cuentas, de } = numeros3d(modelo, p.body, medida(p.body)); pon(p, 'cuentas', cuentas);
    for (const q of pasosDe(modelo, p.body).filter((x) => de.has(x.id))) { const { n, C, A, c, a } = de.get(q.id); pon(q, 'n', n); pon(q, 'num', { C, A, c, a }); }
  }
  return cambio;
}
// «Ext1.C3», «Ext1.top» o «Ext2.A5»: el nombre automático de una cara o una arista. null si esa arista no está en lo medido
export function auto3d(modelo, body, id, salida = null) {
  const { de, lugar } = numeros3d(modelo, body, salida), r = de.get(duena(id, lugar)), e = id.split('.')[1]; if (!r) return null;
  if (r.A[id]) return `${r.rotulo}.A${r.A[id]}`; if (id.includes('|')) return null; if (/^R\d$/.test(e)) return `${r.rotulo}.${e}`;
  return e === 'base' || e === 'top' ? `${r.rotulo}.${e}` : r.C[e] ? `${r.rotulo}.C${r.C[e]}` : null;
}
// Las partes de un cuerpo a las que una fórmula llama por su nombre automático: [{ id, k, op, parte }]. Solo esas entran a la hoja: una pieza puede tener cientos.
// usa: lo que da menciones3d
export function autos3d(modelo, body, usa, salida = null) {
  const pide = usa.filter(([b]) => b === body); if (!pide.length) return [];
  const { de } = numeros3d(modelo, body, salida), out = new Map();
  for (const [, op, parte] of pide) for (const [s, r] of de) {
    if (r.rotulo !== op) continue; if (/^R[12]$/.test(parte) && TIPO(modelo.steps.find((p) => p.id === s)) === 'Div') { out.set(`${op}.${parte}`, { id: `${s}.${parte}`, k: 'region', op, parte }); continue; }
    const m = /^([CA])(\d+)$/.exec(parte), id = parte === 'base' || parte === 'top' ? `${s}.${parte}` : m && Object.keys(r[m[1]]).find((k) => r[m[1]][k] === +m[2]);
    if (id) out.set(`${op}.${parte}`, { id: m?.[1] === 'C' ? `${s}.${id}` : id, k: m?.[1] === 'A' ? 'arista' : 'cara', op, parte });
  }
  return [...out.values()];
}
// Lo que las fórmulas del dibujo piden con tres nombres: [['Pieza', 'Ext1', 'C3'], …]
export function menciones3d(doc) {
  const s = [...Object.values(doc.texts ?? {}).map((t) => t.text), ...Object.values(doc.cons ?? {}).flatMap((k) => [k.expr, k.scaleExpr, k.rexpr]), ...Object.values(doc.acts ?? {}).map((a) => a.expr), ...Object.values(doc.graphs ?? {}).map((g) => JSON.stringify(g.series ?? '')), ...pasos3d(doc).flatMap((p) => [p.from, p.to, p.r, ...medidasPlano(p.plane).map(([o, k]) => o[k]), ...(p.type === 'sketch' ? formulasCroquis(p.doc) : [])])].filter((x) => typeof x === 'string').join('\n');
  return [...s.matchAll(/(\p{L}[\p{L}\p{N}_]*)\.(\p{L}[\p{L}\p{N}_]*)\.(\p{L}[\p{L}\p{N}_]*)/gu)].map((m) => m.slice(1));
}
// Por qué una operación no se puede llamar así, o null
export function malRotulo3d(modelo, paso, nombre) {
  const suyo = `${TIPO(paso)}${paso.n}`, hace = cuerpos3d(modelo).find((p) => p.body === paso.body); if (!nombre || nombre === suyo) return null;
  if (!isValidElName(nombre)) return 'Este nombre no se puede usar en una fórmula.'; if (AUTO.test(nombre)) return `«${nombre}» es un nombre automático: usa otro.`;
  return PROPIAS.has(nombre) ? `«${nombre}» ya es una medida de la pieza: usa otro nombre.` : pasosDe(modelo, paso.body).some((q) => q !== paso && q.rotulo === nombre) || (hace && partes3d(modelo, hace).some((p) => p.nombre === nombre)) ? `Otra parte de la pieza se llama «${nombre}»: usa otro nombre.` : null;
}
// Las partes de un cuerpo que tienen nombre: [{ id, k: 'cara' | 'arista', nombre, mal }]. mal: por qué no se puede usar en una fórmula
// paso: el que hace el cuerpo. Solo sus extremos se llaman base y top sin que nadie les ponga nombre: los de las operaciones se repetirían
export function partes3d(modelo, paso) {
  const out = [], pon = (id, k, nombre, solo = false) => out.push({ id, k, nombre: normName(String(nombre)), mal: null, ...(solo ? { solo } : {}) }); // solo: nadie le puso ese nombre
  for (const q of pasosDe(modelo, paso.body)) {
    const c = modelo.steps.find((p) => p.id === q.sketch)?.doc ?? {};
    if (q.type === 'surface' ? q.solid && !q.items.some((x, i) => x.p && (i === 0 || i === q.items.length - 1)) : esVolumen(q.region)) for (const e of ['base', 'top']) { const id = `${q.id}.${e}`, n = paso.names?.[id]; if (n) pon(id, 'cara', n); else if (q.id === paso.id) pon(id, 'cara', e, true); }
    const suyas = q.edges ? [] : barrenTodos(q, c), puntas = new Set();
    for (const id of suyas) { const e = elemento(c, id); if (!e || !esTrazo(e)) continue; if (e.name) pon(`${q.id}.${id}`, 'cara', e.name); for (const r of [e.a, e.b]) if (r && c.pts[r]?.name) puntas.add(r); }
    for (const r of puntas) pon(`${q.id}.${r}`, 'arista', c.pts[r].name);
  }
  for (const [id, n] of Object.entries(paso.names ?? {})) if (id.includes('|')) pon(id, 'arista', n); else if (!/\.(base|top)$/.test(id)) pon(id, /\.b\d+$/.test(id) ? 'arista' : 'cara', n);
  for (const p of out) p.mal = PROPIAS.has(p.nombre) ? `«${p.nombre}» ya es una medida de la pieza: usa otro nombre.` : AUTO.test(p.nombre) ? `«${p.nombre}» es un nombre automático: usa otro.` : pasosDe(modelo, paso.body).some((q) => q.rotulo === p.nombre) ? `Otra parte de la pieza se llama «${p.nombre}»: usa otro nombre.` : out.some((q) => q !== p && q.nombre === p.nombre) ? `Otra cara o arista de la pieza se llama «${p.nombre}»: usa otro nombre.` : !isValidElName(p.nombre) ? 'Este nombre no se puede usar en una fórmula.' : null;
  return out;
}
// Los otros ids de una cara: los de las que se juntaron con ella
export const otras3d = (salida, id) => Object.entries(salida?.caras ?? {}).filter(([, c]) => c[2] === id).map(([q]) => q);
// El id por el que una cara tiene nombre: el suyo o el de una que se juntó con ella
export function conNombre3d(modelo, paso, id, salida) { const con = new Set(partes3d(modelo, paso).filter((p) => !p.solo).map((p) => p.id)); return [id, ...otras3d(salida, id)].find((q) => con.has(q)) ?? id; }
// Las caras de una pieza medida y, en cada una, sus aristas: [{ id, nombre, aristas: [{ id, nombre, con }] }]. con: la cara del otro lado, o null en un borde libre
export function caras3d(modelo, paso, salida) {
  const de = new Map(partes3d(modelo, paso).filter((p) => !p.solo).map((p) => [p.id, p])), n = (id) => (de.get(id) ?? de.get(otras3d(salida, id).find((q) => de.has(q))))?.nombre ?? null;
  return Object.entries(salida?.caras ?? {}).filter(([, c]) => !c[2]).map(([id]) => ({ id, nombre: n(id), aristas: Object.entries(salida.aristas ?? {}).map(([a, [, , fs = a.split('|')]]) => [a, fs]).filter(([, fs]) => fs.includes(id)).map(([a, fs]) => ({ id: a, nombre: n(a), con: fs.find((f) => f !== id) ?? (a === `${id}|${id}` ? id : null) })) }));
}
// Cómo se llama una cara en los textos: el nombre que le pusieron o, sin él, el automático
export function caraCorta(modelo, paso, id) { return partes3d(modelo, paso).find((p) => p.id === id && !p.solo)?.nombre ?? auto3d(modelo, paso.body, id) ?? id.split('.')[1]; }
// Cómo se muestra una parte
export function etiqueta3d(modelo, paso, id, k, salida = null) {
  if (k === 'region') return `Región ${auto3d(modelo, paso.body, id, salida)}`;
  const q = conNombre3d(modelo, paso, id, salida), n = partes3d(modelo, paso).find((p) => p.id === q && !p.solo)?.nombre ?? auto3d(modelo, paso.body, id, salida); if (k === 'cara') return `Cara ${n ?? id.split('.')[1]}`;
  return n ? `Arista ${n}` : 'Arista';
}
// Dónde está un croquis hecho en una cara: «cara top de Caja»
export function caraTxt(modelo, { face, on }) {
  const p = modelo.steps.find((q) => q.id === on), c = p && cuerpos3d(modelo).find((q) => q.body === p.body); return c ? `cara ${caraCorta(modelo, c, face)} de ${p.body}` : 'otro plano';
}
const MEDIDA = { cara: 'area', arista: 'L', region: 'vol' };
// Los nombres que una pieza agrega a la hoja, sin calcularla
export const nombres3d = (modelo, paso, usa = []) => [...autos3d(modelo, paso.body, usa).flatMap((p) => [`${paso.body}.${p.op}`, `${paso.body}.${p.op}.${p.parte}`, `${paso.body}.${p.op}.${p.parte}.${MEDIDA[p.k]}`]), paso.body, `${paso.body}.vol`, `${paso.body}.area`, ...partes3d(modelo, paso).filter((p) => !p.mal).flatMap((p) => [`${paso.body}.${p.nombre}`, `${paso.body}.${p.nombre}.${p.k === 'cara' ? 'area' : 'L'}`])];

// El cuerpo como objeto de la hoja. Una superficie no tiene .vol: pedirlo avisa, no da cero. partes: las de partes3d; autos: las de autos3d
export function valor3d(doc, { dim, vol, area, caras, aristas, regiones }, partes = [], autos = []) {
  const [u, mm] = doc.units === 'US' ? ['in', 25.4] : ['mm', 1];
  const con = (v, n) => ({ v: v * 1e-3 ** n, r: false, d: [n, 0, 0, 0, 0, 0, 0], pu: n > 1 ? `${u}^${n}` : u, pf: (mm * 1e-3) ** n });
  const parte = (k, id) => { if (k === 'region') return regiones?.[id] ? { str: 'Región', gen: { k: 'ob', nat: true, cls: 'Region', f: { vol: con(regiones[id][0], 3) } } } : null; const m = (k === 'cara' ? caras : aristas)?.[id]; return m ? { str: k === 'cara' ? 'Cara' : 'Arista', gen: { k: 'ob', nat: true, cls: k === 'cara' ? 'Face' : 'Edge', f: k === 'cara' ? { area: con(m[0], 2) } : { L: con(m[0], 1) } } } : null; };
  const f = { ...(dim === 3 ? { vol: con(vol, 3) } : {}), area: con(area, 2) };
  for (const { id, k, nombre, mal } of partes) {
    const v = mal ? null : parte(k, id); if (v) f[nombre] = v;
  }
  for (const { id, k, op, parte: p } of autos) { const v = parte(k, id); if (v) (f[op] ??= { str: 'Operación', gen: { k: 'ob', nat: true, cls: 'Feature', f: {} } }).gen.f[p] = v; }
  return { str: dim === 3 ? 'Sólido' : 'Superficie', gen: { k: 'ob', nat: true, cls: 'Body', f } };
}
