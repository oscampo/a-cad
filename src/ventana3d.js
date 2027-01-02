// La 3D Window en la hoja: pide los cuerpos al núcleo, guarda lo que llega y dibuja las ventanas. Los gestos y el cuadro de propiedades van en main.js.
import { textVars } from './params.js';
import { curvasDe, puntosDe, bucleDe } from './croquis3d.js';
import { puentes, encadena } from './solido.js';
import { cuerpos3d, guarda3d, falla3d, fallo3d, avisoCon3d, aristaPara3d, firma3d, salida3d, conSalida3d, croquis3d, bordes3d, conMemo } from './modelo3d.js';
import { BUILTIN_LTYPES } from './model.js';
import { dashFromPattern } from './geom.js';
import { mmuOf } from './lenui.js';
import { nucleo3d } from './nucleo3d.js';
import { pintor3d, encuadra, ejesDe, proyecta, trazos } from './vista3d.js';

export const TIRA = 22; // alto de la tira de arriba, en píxeles: por ahí se mueve la ventana
export const LAZO3D = 'La pieza depende de su propio resultado: una de sus medidas usa su volumen o su área. Deja esa medida con un número.';

const EJES = [['x', [0.86, 0.15, 0.15, 1]], ['y', [0.09, 0.64, 0.29, 1]], ['z', [0.15, 0.39, 0.92, 1]]], NARANJA = [0.92, 0.35, 0.05], BORDE = [0.13, 0.19, 0.28, 0.9], GRIS = [0.45, 0.5, 0.56];
// Cada plano, por sus dos ejes: el que va a lo ancho, el que va a lo alto y el que lo atraviesa
const PARED = { frontal: [0, 1, 2], superior: [0, 2, 1], lateral: [2, 1, 0] };
const crus = (css) => `rgba(${css.slice(0, 3).map((x) => Math.round(x * 255)).join()},1)`;
// Los tres planos son la esquina que queda detrás: cada pared va del origen hacia quien mira, así que al girar cambia de lado. Hacia arriba no cambia
const lado = (R, i) => (i !== 1 && R[2][i] < 0 ? -1 : 1);
// El paso de la cuadrícula, redondo en la unidad del dibujo: 1, 2 o 5
function pasoDe(r, mmu) { const q = r / 4 / mmu, p = 10 ** Math.floor(Math.log10(q)), m = q / p; return (m < 2 ? 1 : m < 5 ? 2 : 5) * p * mmu; }

// documento(): el dibujo abierto. ocupado(): hay una simulación o un arrastre. llego(): hay números nuevos. acomodar(): mueve las cotas que los leen y
// devuelve cómo deshacerlo (o null)
export const claveTrozo = (z) => z.slice(0, 4).join(' ');
export function ventanas3d({ documento, ocupado, crear, llego, redibuja, acomodar = () => null }) {
  const piezas = new Map(); // cuerpo -> { firma, tri }: lo último que se pudo mostrar. Si una operación falla, la pieza antes de ella
  const copias = new Map(); // ventana -> { clave, lienzo }: para no usar WebGL si solo se mueve la hoja
  const graves = new Set(); // piezas que no se hicieron porque falló el núcleo (sin red, sin memoria), no por su forma
  let pintor = null, sinVista = null, avisa = 0, vueltas = 0;
  // La vista del editor usa la misma cola y el mismo WebGL, sin publicar
  // resultados provisionales en las fórmulas ni en la caché del documento.
  const borrador = Symbol('editor');
  let recibe, provisional;
  const nucleo = nucleo3d({ crear, llega });

  function llega(n, { res, error, paso, tri, firma, vigente, grave }) {
    if (n === borrador) {
      if (!vigente || !recibe) return;
      if (res?.tri) {
        if (provisional) pintor?.suelta(provisional);
        provisional = res.tri;
        provisional.grupos = provisional.grupos.map(([i,c,de,z])=>[i,c,0,de[0],z]);
        provisional.lineas.grupos = provisional.lineas.grupos.map(([i,c,a,l])=>[i,c,0,a,l]);
      }
      recibe({res,error});
      return;
    }
    const f = firma3d(firma);
    const muestra = (t) => { t.grupos = t.grupos.map(([i0, c, de, z]) => [i0, c, 0, de[0], z]); t.lineas.grupos = t.lineas.grupos.map(([i0, c, a, l]) => [i0, c, 0, a, l]); const p = piezas.get(n); if (p) pintor?.suelta(p.tri); piezas.set(n, { firma: f, tri: t }); };
    if (res) {
      if (res.tri) muestra(res.tri);
      guarda3d(f, res);
    } else if (vigente) { const m = Object.values(documento().models3d ?? {}).find((x) => x.steps.some((p) => p.body === n)); falla3d(f, m ? avisoCon3d(m, n, error) : error, paso); if (grave) graves.add(f); else if (tri) muestra(tri); }
    if (vigente) avisa = avisa || setTimeout(aplica, 0);
    redibuja();
  }
  // Los números entran a la hoja. Una cota que lee un volumen puede cambiar otra pieza; si las medidas no dejan de cambiar,
  // alguna depende de sí misma y se corta: no terminaría nunca
  function aplica() {
    avisa = 0;
    if (ocupado()) { avisa = setTimeout(aplica, 200); return; }
    const firmas = () => new Set([...textVars(documento()).cuerpos?.values() ?? []].map((c) => c.firma).filter(Boolean));
    const antes = firmas(), deshacer = acomodar();
    if (deshacer) { const ahora = firmas(), perdidas = [...antes].filter((f) => !ahora.has(f)); vueltas = perdidas.length ? vueltas + 1 : 0; if (vueltas > 4) { deshacer(); vueltas = 0; for (const f of perdidas) falla3d(f, LAZO3D); } }
    const d = documento(), s = conSalida3d(d, firmas()).salida3d;
    if (s) d.salida3d = s; else delete d.salida3d;
    llego();
  }

  // Pide lo que falte. Con la misma pieza no hace nada, así que se llama en cada dibujo de la hoja: mientras se arrastra una medida la pieza la sigue
  function pide(st) {
    const hay = new Set(), d = documento();
    for (const [n, c] of st.cuerpos ?? []) {
      hay.add(n);
      if (c.firma && !avisa && !d.salida3d?.[c.firma] && salida3d(d, c.firma)) avisa = setTimeout(aplica, 0); // los números siguen en memoria y el dibujo no los tiene
      if (!c.receta) { nucleo.olvida(n); continue; }
      if (fallo3d(c.firma) || (piezas.get(n)?.firma === c.firma && salida3d(d, c.firma))) continue;
      nucleo.reintenta(n, c.receta); // si ya la está haciendo, solo la espera
    }
    for (const n of piezas.keys()) if (!hay.has(n)) { pintor?.suelta(piezas.get(n).tri); piezas.delete(n); nucleo.olvida(n); }
  }

  // Todos los cuerpos de un modelo que ya se pueden mostrar, en un solo juego de triángulos y aristas. nombres: el de cada cuerpo
  const juntos = new Map();
  function juntaDe(d, v, st) {
    const hay = cuerpos3d(d.models3d?.[v.model]).map((p) => p.body).filter((n) => piezas.has(n)); // con una medida o una operación que falla se sigue viendo la última que se pudo hacer, y el aviso dice qué pasa
    if (!hay.length) return { tri: null, nombres: [] };
    const ps = hay.map((n) => piezas.get(n)), j = juntos.get(v.model);
    if (ps.length === 1) return { tri: ps[0].tri, nombres: hay };
    if (j && j.ps.length === ps.length && j.ps.every((p, i) => p === ps[i])) return { tri: j.tri, nombres: hay };
    if (j) pintor?.suelta(j.tri);
    const suma = (k) => ps.reduce((s, p) => s + p.tri[k].length, 0), tri = { v: new Float32Array(suma('v')), n: new Float32Array(suma('n')), t: new Uint32Array(suma('t')), grupos: [], lineas: { v: new Float32Array(ps.reduce((s, p) => s + p.tri.lineas.v.length, 0)), grupos: [] } };
    let a = 0, b = 0, c = 0;
    ps.forEach(({ tri: q }, i) => { tri.v.set(q.v, a); tri.n.set(q.n, a); for (let h = 0; h < q.t.length; h++) tri.t[b + h] = q.t[h] + a / 3; for (const [i0, n, , de, z] of q.grupos) tri.grupos.push([i0 + b, n, i, de, z]); tri.lineas.v.set(q.lineas.v, c); for (const [i0, n, , de, l] of q.lineas.grupos) tri.lineas.grupos.push([i0 + c / 3, n, i, de, l]); c += q.lineas.v.length; a += q.v.length; b += q.t.length; });
    juntos.set(v.model, { ps, tri });
    return { tri, nombres: hay };
  }
  // La cámara guardada o, si no hay, la que muestra todo. El origen entra si está cerca; sin nada que mostrar, se ve la esquina de los planos
  const propia = ({ camera: q }) => (q?.r > 0 && q.c?.length === 3 && [q.g, q.a, ...q.c].every(Number.isFinite) ? q : null);
  function encuadre(d, v, tri, lineas) {
    const puntos = lineas.flat(2), dir = { ...(Number.isFinite(v.camera?.g) ? { g: v.camera.g } : {}), ...(Number.isFinite(v.camera?.a) ? { a: v.camera.a } : {}) }, L = d.mmu === 25.4 ? 101.6 : 100;
    if (!tri && !puntos.length) return encuadra(null, dir, [0, 0, 0, L, L, L]);
    const e = encuadra(tri, dir, puntos); return Math.hypot(...e.c) < 2.5 * e.r ? encuadra(tri, dir, [...puntos, 0, 0, 0]) : e;
  }
  const faltan = (d, v, nombres) => cuerpos3d(d.models3d?.[v.model]).length > nombres.length;
  function imagen(id, tri, cam, W, H, mas = {}) {
    const clave = [W, H, cam.g, cam.a, cam.R, cam.r, cam.c, mas.clave].join(), h = copias.get(id);
    if (h?.clave === clave && h.tri === tri) return h.lienzo;
    try { pintor ??= pintor3d({ alVolver: () => { copias.clear(); redibuja(); } }); } catch (e) { sinVista = e.message; return null; }
    const de = pintor.pinta(tri, cam, W, H, { trazo: mas.trazo?.(), elegido: mas.elegido }); if (!de) return null;
    const lienzo = h?.lienzo ?? document.createElement('canvas'); lienzo.width = de.width; lienzo.height = de.height;
    lienzo.getContext('2d').drawImage(de, 0, 0);
    copias.set(id, { clave, tri, lienzo });
    return lienzo;
  }

  // Los croquis sueltos de un modelo, en el espacio, y lo que hay que encuadrar: la pieza y ellos
  const croquisDe = (st, m) => (st.croquis ?? []).filter((c) => c.m === m && c.doc).flatMap((c) => curvasDe(c.doc, c.plano));

  // Todos los croquis de un modelo, con los puntos y las líneas que se pueden tocar para una superficie: [{ id, puntos, lineas }]
  const conBordes = new WeakMap();
  function bordesDe(d, m, st) {
    const ya = conBordes.get(st) ?? conBordes.set(st, new Map()).get(st); if (ya.has(m)) return ya.get(m);
    const modelo = d.models3d?.[m], vars = st.ext3d?.get(m), r = conMemo(() => (modelo && vars ? modelo.steps.filter((p) => p.type === 'sketch').flatMap((s) => { try { const c = croquis3d(d, modelo, s, vars); return [{ id: s.id, raras: new Set([...Object.keys(c.doc.splines ?? {}), ...Object.keys(c.doc.ellipses ?? {})]), puntos: puntosDe(c.doc, c.plano), lineas: curvasDe(c.doc, c.plano, true) }]; } catch (e) { return []; } }) : []));
    ya.set(m, r); return r;
  }
  // Las aristas de las piezas que pueden ser borde de una superficie, como los croquis de bordesDe: { aristas: true, lineas: [[id, puntos]], libres: las que no tocan a otra cara }.
  // Sin las que están encima de una línea de un croquis, que manda. sin: las piezas que no cuentan. Los puntos del núcleo llegan en 32 bits: una punta se lleva a la que ya hay ahí
  const pegado = (p, l, e = 0.12) => { for (let i = 1; i < l.length; i++) { const a = l[i - 1], u = l[i].map((x, j) => x - a[j]), t = Math.max(0, Math.min(1, u.reduce((s, x, j) => s + x * (p[j] - a[j]), 0) / (u.reduce((s, x) => s + x * x, 0) || 1))); if (Math.hypot(...p.map((x, j) => x - a[j] - t * u[j])) < e) return true; } return false; };
  const medio = (l) => { const n = l.length; return n % 2 ? l[n >> 1] : l[n / 2].map((w, j) => (w + l[n / 2 - 1][j]) / 2); }, junto3 = (p, q, e = 2e-3) => Math.hypot(...p.map((x, i) => x - q[i])) < e;
  const igualL = (a, b) => ((junto3(a[0], b[0]) && junto3(a.at(-1), b.at(-1))) || (junto3(a[0], b.at(-1)) && junto3(a.at(-1), b[0]))) && pegado(medio(a), b) && pegado(a[a.length >> 2], b);
  let suyas = { tri: null };
  function aristasDe(d, v, st, sin) {
    const { tri, nombres } = juntaDe(d, v, st), clave = [...sin].join(); if (suyas.tri === tri && suyas.st === st && suyas.clave === clave) return suyas.r;
    const bs = bordesDe(d, v.model, st), ya = bs.flatMap((b) => b.lineas.filter(([id]) => !b.raras.has(id)).map(([, l]) => l)), puntas = bs.flatMap((b) => b.lineas.flatMap(([, l]) => [l[0], l.at(-1)])), a = (p) => { const q = puntas.find((x) => junto3(x, p)); if (q) return q; puntas.push(p); return p; }, todas = [];
    if (tri) for (const [i0, n, q, id, libre] of tri.lineas.grupos) if (!sin.has(nombres[q])) { const p = tri.lineas.v, P = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]], l = [P(i0)]; for (let i = i0; i < i0 + n; i += 2) l.push(P(i + 1)); l[0] = a(l[0]); l[l.length - 1] = a(l.at(-1)); todas.push({ id, l, libre, q }); }
    const sueltas = todas.filter((x) => x.libre && !todas.some((y) => y !== x && y.libre && igualL(x.l, y.l))), lineas = todas.filter((x) => !ya.some((l) => igualL(x.l, l))).map((x) => [x.id, x.l]);
    suyas = { tri, st, clave, r: { aristas: true, lineas, puntos: [], sueltas } }; return suyas.r;
  }
  const esDe = (q, b, id) => (b.aristas ? q.e === id : q.s === b.id && !!q.lines?.includes(id)), NADIE = new Set();
  // Los bordes de una superficie, con las aristas donde se ven. Lanza si una no se ve
  const gruposDe = (d, v, st, items, sin) => bordes3d(d, d.models3d[v.model], items, st.ext3d.get(v.model), (q) => {
    const ls = aristasDe(d, v, st, sin).lineas.filter(([id]) => id === q.e).map(([, l]) => l), l = ls.length ? encadena(ls.map((l) => [l[0], l.at(-1), l.length > 2 ? medio(l) : undefined])) : null; if (!l) throw Error('Una arista de este contorno no se ve: la cambió una operación posterior de su pieza.');
    return { lineas: l, ...(junto3(l[0][0], l.at(-1)[1], 1e-5) ? { cerrada: true } : {}) };
  });
  // Los bordes elegidos de una superficie: lo que se puede tocar, lo elegido con su número de orden y, punteadas, las rectas que pone la superficie
  function pintaBordes(c, d, v, st, sel, cam, x, y, W, H, k, bg) {
    const ve = (p) => { const q = proyecta(cam, W, H)(p); return [x + q[0], y + q[1]]; }, sin = sel.sin ?? NADIE, bs = [...bordesDe(d, v.model, st), aristasDe(d, v, st, sin)], de = (q) => (q.e ? bs.at(-1) : bs.find((b) => b.id === q.s)), linea = (ps) => { c.beginPath(); ps.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...ve(p))); c.stroke(); };
    c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = c.fillStyle = crus(NARANJA);
    c.lineWidth = 1.8 * k; for (const b of bs) for (const [, l] of b.lineas) linea(l);
    let gs = []; try { gs = gruposDe(d, v, st, sel.items, sin); } catch (e) { /* el aviso lo da el panel */ }
    c.strokeStyle = '#2563eb'; c.lineWidth = 2 * k; c.setLineDash([6 * k, 5 * k]); for (const l of puentes(gs, sel.entre)) linea(l); c.setLineDash([]);
    c.lineWidth = 4.5 * k; for (const q of sel.items) { const b = de(q); for (const [id, l] of b?.lineas ?? []) if (esDe(q, b, id)) linea(l); }
    for (const b of bs) for (const [, p] of b.puntos) { const q = ve(p); c.beginPath(); c.arc(...q, 4 * k, 0, 7); c.fillStyle = bg; c.fill(); c.strokeStyle = crus(NARANJA); c.lineWidth = 1.8 * k; c.stroke(); }
    c.font = `600 ${11 * k}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    sel.items.forEach((q, i) => { const b = de(q), l = !q.p && b?.lineas.find(([id]) => id === (q.e ?? q.lines[q.lines.length >> 1]))?.[1], p = q.p ? b?.puntos.find(([id]) => id === q.p)?.[1] : l && medio(l); if (!p) return; const z = ve(p); c.beginPath(); c.arc(...z, 8 * k, 0, 7); c.fillStyle = '#2563eb'; c.fill(); c.fillStyle = '#ffffff'; c.fillText(String(i + 1), z[0], z[1] + 0.5 * k); });
    c.restore();
  }

  // Los bordes de unas superficies que no tocan a otra: { n: cuántos, lineas: los tramos }, o null si a una le falta algo por calcular.
  // Se mira en lo que se dibuja, donde un arco se aparta hasta 0.05 mm
  let libres = { tri: null };
  function abiertosDe(d, st, tri, nombres, ids) {
    const clave = ids.join(); if (libres.tri === tri && libres.clave === clave && tri) return libres.r;
    const sal = new Map(ids.map((n) => { const f = st.cuerpos?.get(n)?.firma; return [n, f && !fallo3d(f) && nombres.includes(n) && piezas.get(n)?.firma === f ? salida3d(d, f) : null]; })); if (!tri || [...sal.values()].includes(null)) return null;
    const { v, grupos } = tri.lineas, P = (i) => [v[3 * i], v[3 * i + 1], v[3 * i + 2]], bs = grupos.filter(([, , q, , l]) => l && sal.has(nombres[q])).map(([i0, n]) => Array.from({ length: n / 2 }, (_, i) => [P(i0 + 2 * i), P(i0 + 2 * i + 1)]));
    const cerca = (p, [a, b]) => { const u = b.map((x, i) => x - a[i]), t = Math.max(0, Math.min(1, u.reduce((s, x, i) => s + x * (p[i] - a[i]), 0) / (u.reduce((s, x) => s + x * x, 0) || 1))); return Math.hypot(...p.map((x, i) => x - a[i] - t * u[i])) < 0.12; }, lineas = []; let n = 0;
    bs.forEach((b, i) => { const otros = bs.filter((_, j) => j !== i).flat(), k = Math.max(1, Math.ceil(16 / b.length)), antes = lineas.length; for (const [p, q] of b) for (let h = 0; h < k; h++) { const en = (t) => p.map((x, j) => x + (q[j] - x) * t), m = en((h + 0.5) / k); if (!otros.some((s) => cerca(m, s))) lineas.push([en(h / k), en((h + 1) / k)]); } if (lineas.length > antes) n++; });
    libres = { tri, clave, r: { n, lineas } }; return libres.r;
  }

  // Las paredes, los ejes, las aristas y los croquis sueltos. sel: lo elegido, { k: 'plano' | 'croquis' | 'cuerpo' | 'cara' | 'arista', id, cuerpo }
  function traza(cam, W, H, k, { planos, sel, cros, paso, hasta, tri, nombres, borde = BORDE }) {
    const t = trazos(cam, W, H), R = ejesDe(cam), O = [0, 0, 0];
    const pt = (u, a, v, b) => { const p = [0, 0, 0]; p[u] = a; p[v] = b; return p; };
    if (planos) {
      const medio = cam.r * Math.hypot(W, H) / Math.min(W, H) + Math.hypot(...[R[0], R[1]].map((f) => f.reduce((s, x, i) => s + x * cam.c[i], 0))); // lo que falta para pasar el borde de la ventana
      const n = [0, 1, 2].map((i) => Math.min(60, Math.ceil(medio / Math.max(0.2, Math.hypot(R[0][i], R[1][i])) / paso)));
      for (const [id, [u, v, w]] of Object.entries(PARED)) {
        if (Math.abs(R[2][w]) < 0.02) continue; // de canto no se ve
        const es = sel?.k === 'plano' && sel.id === id, A = lado(R, u) * n[u] * paso, B = lado(R, v) * n[v] * paso, al = (w === 1 && R[2][1] < 0 ? 0.35 : 1) * (sel?.k === 'plano' && !es ? 0.35 : 1);
        if (es) t.cara([...NARANJA, 0.13], O, pt(u, A, v, 0), pt(u, A, v, B), pt(u, 0, v, B));
        const col = es ? [...NARANJA, 0.75] : [...GRIS, 0.42 * al];
        for (let i = 0; i <= n[u]; i++) { const a = A * i / n[u]; t.linea(col, k, pt(u, a, v, 0), pt(u, a, v, B)); }
        for (let i = 0; i <= n[v]; i++) { const b = B * i / n[v]; t.linea(col, k, pt(u, 0, v, b), pt(u, A, v, b)); }
      }
    }
    if (tri) {
      const { v, grupos } = tri.lineas, P = (i) => [v[3 * i], v[3 * i + 1], v[3 * i + 2]], es = ([, , q, a]) => sel?.k === 'arista' && sel.id === a && sel.cuerpo === nombres[q];
      for (const g of [...grupos].sort((a, b) => es(a) - es(b))) { const s = es(g); for (let i = g[0]; i < g[0] + g[1]; i += 2) t.linea(s ? [...NARANJA, 1] : borde, (s ? 4 : borde === BORDE ? 1.3 : 2) * k, P(i), P(i + 1)); } // la elegida, encima
    }
    for (const { id, lineas } of cros) { const es = sel?.id === id && ['croquis', 'cara', 'arista', 'aristas', 'paso'].includes(sel.k); for (const l of lineas) for (let i = 1; i < l.length; i++) t.linea([...NARANJA, 1], (es ? 4 : 2) * k, l[i - 1], l[i]); }
    if (planos) hasta.forEach((L, i) => t.flecha(EJES[i][1], 2.4 * k, O, [0, 1, 2].map((j) => (i === j ? L : 0)), 11 * k));
    return t;
  }
  // Hasta dónde llega cada eje: que sobresalga de la pieza
  const ejesHasta = (cam, tri) => { let hi = [0, 0, 0]; if (tri) for (let i = 0; i < tri.v.length; i++) if (tri.v[i] > hi[i % 3]) hi[i % 3] = tri.v[i]; return hi.map((x) => Math.max(0.55 * cam.r, x + 0.25 * cam.r)); };

  // El contorno de lo elegido, en el espacio. Se dibuja encima de la pieza, con el trazo «oculta»: así se ve aunque quede detrás
  function contorno(d, v, st, sel, tri, nombres) {
    const m = d.models3d?.[v.model];
    if (sel?.k === 'croquis' || sel?.k === 'paso') { const q = m?.steps.find((p) => p.id === sel.id), s = sel.k === 'paso' ? m.steps.find((p) => p.id === q?.sketch) : q, // de una operación, su croquis. Un redondeo no tiene
      vars = st.ext3d?.get(v.model); if (!s || !vars) return []; try { const c = croquis3d(d, m, s, vars); return curvasDe(c.doc, c.plano); } catch (e) { return []; } }
    const redondeo = sel?.k === 'aristas' ? sel.paso : null, mira = new Set(sel?.ids); // las aristas que se eligen y, del redondeo que se edita, los bordes de sus caras
    if (!tri || !['cara', 'arista', 'aristas'].includes(sel?.k)) return [];
    const u = st.cuerpos?.get(sel.cuerpo), as = (u?.firma && salida3d(d, u.firma)?.aristas) || {}, deRed = (a) => { try { return aristaPara3d(m, sel.cuerpo, a, redondeo).some((x) => mira.has(x)); } catch (e) { return !!redondeo && a.split('|').some((f) => f.startsWith(redondeo + '.')); } }, suya = (a) => (sel.k === 'aristas' ? deRed(a) : sel.k === 'arista' ? a === sel.id : (as[a]?.[2] ?? a.split('|')).includes(sel.id));
    const { v: p, grupos } = tri.lineas, P = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]], out = [];
    for (const [i0, n, q, a] of grupos) if (nombres[q] === sel.cuerpo && suya(a)) { let l = null, fin = null; for (let i = i0; i < i0 + n; i += 2) { const [x, y] = [P(i), P(i + 1)]; if (!l || x.some((c, j) => c !== fin[j])) out.push(l = [x]); l.push(y); fin = y; } }
    return out;
  }

  // ¿Sus dos caras siguen una a la otra? Se comparan sus normales en un extremo de la arista, donde las dos tienen un vértice
  function lisa(tri, [i0, , q], caras) {
    if (caras.length !== 2) return false; if (caras[0] === caras[1]) return true; const p = [0, 1, 2].map((j) => tri.lineas.v[3 * i0 + j]);
    const [a, b] = caras.map((id) => { let m = Infinity, n = null; for (const [t0, c, k, f] of tri.grupos) if (k === q && f === id) for (let i = t0; i < t0 + c; i++) { const v = 3 * tri.t[i], h = Math.hypot(tri.v[v] - p[0], tri.v[v + 1] - p[1], tri.v[v + 2] - p[2]); if (h < m) { m = h; n = [tri.n[v], tri.n[v + 1], tri.n[v + 2]]; } } return n; });
    return !!a && !!b && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.9998 * Math.hypot(...a) * Math.hypot(...b);
  }

  return {
    ensaya(receta, fn) { recibe = fn; nucleo.reintenta(borrador, receta); },
    cancelaEnsayo() { recibe = null; nucleo.olvida(borrador); },
    imagenEnsayo(cam, w, h, k, id, acabado) {
      return provisional && imagen(borrador, provisional, cam, w, h, {
        clave: id,
        elegido: acabado ? (_,cara)=>cara?.startsWith(id+'.') : null,
        trazo: () => traza(cam, w, h, k, { tri: provisional, cros: [] }),
      });
    },
    finEnsayo() {
      recibe = null; nucleo.olvida(borrador); copias.delete(borrador);
      if (provisional) pintor?.suelta(provisional);
      provisional = null;
    },
    // ¿Falta algo para mostrar el dibujo completo? (antes de exportarlo)
    falta() { return [...textVars(documento()).cuerpos?.entries() ?? []].some(([n, c]) => c.espera || (c.firma && !fallo3d(c.firma) && piezas.get(n)?.firma !== c.firma)); },
    // Solo lo que falló por el núcleo: un error de la pieza se repetiría igual. Devuelve si había algo
    reintenta() { const hay = [...graves].filter((f) => fallo3d(f)); graves.clear(); for (const f of hay) falla3d(f, null); if (hay.length) redibuja(); return hay.length > 0; },
    // null: la pieza no ha llegado y todavía no se sabe desde dónde se mira
    camara(v) { const d = documento(), st = textVars(d), { tri, nombres } = juntaDe(d, v, st); return propia(v) ?? (!tri && faltan(d, v, nombres) ? null : encuadre(d, v, tri, croquisDe(st, v.model))); },
    ajustada(v) { const d = documento(), st = textVars(d), { tri, nombres } = juntaDe(d, v, st); return !tri && faltan(d, v, nombres) ? null : encuadre(d, v, tri, croquisDe(st, v.model)); },
    // Los trozos de una pieza que se está recortando: los del núcleo (ver recorta en solido.js); { error } si no se pudo, o null si todavía no llegan
    trozos(n) { const c = textVars(documento()).cuerpos?.get(n), error = c && (c.error && !c.espera ? c.error : c.firma ? fallo3d(c.firma) : null); if (error) return { error }; const p = piezas.get(n); return c?.firma && p?.firma === c.firma ? p.tri.grupos.map((q) => q[4]).filter(Boolean) : null; },
    abiertos(v, ids) { const d = documento(), st = textVars(d), { tri, nombres } = juntaDe(d, v, st); return abiertosDe(d, st, tri, nombres, ids); },
    // El contorno de una línea, { s, l }, o de una arista, { e }. Primero, solo con los croquis. Si no cierra, el hueco: los bordes de las superficies que no tocan a otra
    bucle(v, q, sin = NADIE) {
      const d = documento(), st = textVars(d), bs = bordesDe(d, v.model, st), solo = q.s ? bucleDe(bs, q.s, q.l) : { items: [{ e: q.e }], cerrado: false }; if (solo.cerrado) return solo;
      const { lineas, sueltas } = aristasDe(d, v, st, sin), l = q.s ? bs.find((b) => b.id === q.s).lineas.find(([id]) => id === q.l)[1] : lineas.find(([id]) => id === q.e)?.[1], i = l ? sueltas.findIndex((x) => igualL(x.l, l)) : -1; if (i < 0) return solo;
      const r = bucleDe([{ id: '', lineas: sueltas.map((x, j) => [String(j), x.l]) }], '', String(i)); if (!r.cerrado) return solo;
      const items = []; for (const j of r.items[0].lines) { const x = sueltas[j], b = bs.find((b) => b.lineas.some(([id, l]) => !b.raras.has(id) && igualL(l, x.l))), id = b?.lineas.find(([id, l]) => !b.raras.has(id) && igualL(l, x.l))[0]; if (!b) items.push({ e: x.id }); else if (items.at(-1)?.s === b.id) items.at(-1).lines.push(id); else items.push({ s: b.id, lines: [id] }); }
      return { items, cerrado: true };
    },
    grupos(v, items, sin = NADIE) { const d = documento(); return gruposDe(d, v, textVars(d), items, sin); },
    hayArista(v, e, sin = NADIE) { const d = documento(); return aristasDe(d, v, textVars(d), sin).lineas.some(([id]) => id === e); },
    deQuien(v, e) { const d = documento(), { tri, nombres } = juntaDe(d, v, textVars(d)), g = tri?.lineas.grupos.find((q) => q[3] === e); return g ? nombres[g[2]] : null; },
    // El punto o la línea de un croquis más cerca del dedo: { s, p } o { s, l }. En una punta manda el punto, y entre dos en el mismo lugar, el que queda delante
    tocaBorde(v, px, py, W, H, radio = 14, sin = NADIE) {
      const d = documento(), cam = this.camara(v); if (!cam) return null; const ve = proyecta(cam, W, H), R = ejesDe(cam), hondo = (p) => p.reduce((s, x, i) => s + x * R[2][i], 0), st = textVars(d), as = aristasDe(d, v, st, sin), bs = [...bordesDe(d, v.model, st), as]; let m = null;
      const va = (dist, z, q) => { if (dist < radio && (!m || dist < m.dist - 0.5 || (dist < m.dist + 0.5 && z > m.z))) m = { dist, z, q }; };
      for (const b of bs) for (const [p, c] of b.puntos) { const q = ve(c); va(Math.hypot(q[0] - px, q[1] - py), hondo(c), { s: b.id, p }); } const punto = m; m = null;
      for (const b of bs) for (const [l, ps] of b.lineas) if (!b.raras?.has(l) || !as.lineas.some(([, x]) => igualL(x, ps))) for (let i = 1; i < ps.length; i++) { const a = ve(ps[i - 1]), e = ve(ps[i]), x = e[0] - a[0], y = e[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * x + (py - a[1]) * y) / (x * x + y * y || 1))); va(Math.hypot(a[0] + t * x - px, a[1] + t * y - py), hondo(ps[i - 1].map((w, j) => w + t * (ps[i][j] - w))), b.aristas ? { e: l } : { s: b.id, l }); }
      return (punto && (!m || punto.dist < m.dist + 8) ? punto : m)?.q ?? null; // en una ventana pequeña, el medio de una línea puede quedar cerca de un punto
    },
    // radio: a cuántos píxeles del dedo puede estar una arista. conFilo: sin las que separan dos caras que siguen una a la otra, que no se pueden redondear
    // Qué hay en el punto (px, py) de la vista de W × H: un croquis suelto, una arista, una cara o un plano. null si nada
    // Con radio 0, solo la cara que está bajo el dedo. detras(trozo): los que no tapan a los demás
    toca(v, px, py, W, H, radio = 8, conFilo = false, detras = null) {
      const d = documento(), st = textVars(d), { tri, nombres } = juntaDe(d, v, st), cam = this.camara(v); if (!cam) return null;
      const ve = proyecta(cam, W, H), R = ejesDe(cam);
      if (radio) for (const c of st.croquis ?? []) if (c.m === v.model && c.doc) for (const l of curvasDe(c.doc, c.plano)) for (let i = 1, a = ve(l[0]); i < l.length; i++) {
        const b = ve(l[i]), x = b[0] - a[0], y = b[1] - a[1], q = Math.max(0, Math.min(1, ((px - a[0]) * x + (py - a[1]) * y) / (x * x + y * y || 1)));
        if (Math.hypot(a[0] + q * x - px, a[1] + q * y - py) < 10) return { k: 'croquis', id: c.id };
        a = b;
      }
      if (tri) {
        const P = []; for (let i = 0; i < tri.v.length; i += 3) P.push(ve([tri.v[i], tri.v[i + 1], tri.v[i + 2]]));
        const z3 = (x, y, z) => R[2][0] * x + R[2][1] * y + R[2][2] * z, hondo = (i) => z3(tri.v[3 * i], tri.v[3 * i + 1], tri.v[3 * i + 2]);
        const golpe = (x, y, salta = null) => { // la cara que se ve en ese punto
          let z = -Infinity, g = null;
          for (const q of tri.grupos) if (!salta?.(q[4])) for (let i = q[0]; i < q[0] + q[1]; i += 3) {
            const [a, b, c] = [tri.t[i], tri.t[i + 1], tri.t[i + 2]], A = P[a], B = P[b], C = P[c], D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (!D) continue;
            const s = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / D, t = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / D;
            if (s < 0 || t < 0 || s + t > 1) continue;
            const h = (1 - s - t) * hondo(a) + s * hondo(b) + t * hondo(c); if (h > z) { z = h; g = q; }
          }
          return { z, g };
        };
        // Las aristas cerca del dedo, de la más próxima a la más lejana, si ninguna cara las tapa
        const { v: L, grupos } = tri.lineas, cerca = [];
        for (const g of grupos) {
          if (conFilo && lisa(tri, g, salida3d(d, st.cuerpos?.get(nombres[g[2]])?.firma)?.aristas?.[g[3]]?.[2] ?? g[3].split('|'))) continue;
          let m = null;
          for (let i = g[0]; i < g[0] + g[1]; i += 2) {
            const p = [L[3 * i], L[3 * i + 1], L[3 * i + 2]], q = [L[3 * i + 3], L[3 * i + 4], L[3 * i + 5]], a = ve(p), b = ve(q), x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * x + (py - a[1]) * y) / (x * x + y * y || 1)));
            const c = [a[0] + t * x, a[1] + t * y], d = Math.hypot(c[0] - px, c[1] - py); if (d < radio && (!m || d < m.d)) m = { d, c, z: z3(...p.map((u, j) => u + t * (q[j] - u))), g };
          }
          if (m) cerca.push(m);
        }
        for (const { c, z, g } of cerca.sort((a, b) => a.d - b.d).slice(0, 8)) if (z > golpe(...c).z - 0.02 * cam.r) return { k: 'arista', id: g[3], cuerpo: nombres[g[2]] };
        const g = (detras && golpe(px, py, detras).g) || golpe(px, py).g; if (g) return { k: 'cara', id: g[3], cuerpo: nombres[g[2]], trozo: g[4] };
      }
      const mm = 2 * cam.r / Math.min(W, H), p = cam.c.map((x, i) => x + mm * ((px - W / 2) * R[0][i] + (H / 2 - py) * R[1][i])); let mejor = null;
      for (const [id, [u, w, n]] of Object.entries(PARED)) {
        if (Math.abs(R[2][n]) < 0.05) continue;
        const s = -p[n] / R[2][n], h = p.map((x, i) => x + s * R[2][i]); if (h[u] * lado(R, u) >= 0 && h[w] * lado(R, w) >= 0 && (!mejor || s > mejor.s)) mejor = { s, id };
      }
      return mejor && { k: 'plano', id: mejor.id };
    },
    // La pieza de fondo mientras se edita un croquis, tenue y a la misma escala. hoja: el dibujo que la tiene; cam: la cámara de frente al plano
    fondo(c, hoja, v, cam, W, H, k = 1, fg = '#000000') {
      c.save(); c.fillStyle = fg; const rgb = /^#[0-9a-f]{6}$/.test(c.fillStyle) ? c.fillStyle : '#000000'; c.restore(); // el lienzo escribe cualquier color como #rrggbb
      const { tri, nombres } = juntaDe(hoja, v, { cuerpos: new Map() }), aristas = { planos: false, sel: null, cros: [], tri, nombres, borde: [1, 3, 5].map((i) => parseInt(rgb.slice(i, i + 2), 16) / 255).concat(1) }; // las aristas se ven aunque la pieza quede tenue
      const im = tri && W >= 1 && H >= 1 ? imagen('croquis', tri, cam, Math.round(W), Math.round(H), { clave: [k, rgb].join(), trazo: () => traza(cam, W, H, k, aristas) }) : null;
      if (im) { c.save(); c.globalAlpha = 0.35; c.drawImage(im, 0, 0, W, H); c.restore(); }
    },
    // sel: lo elegido en esta ventana; planos: si se ven los planos; gira: otra cámara, mientras la vista gira
    // c: el lienzo de la hoja; x, y, W, H: la ventana, en píxeles de ese lienzo; k: píxeles del lienzo por píxel de pantalla
    dibuja(c, id, v, { x, y, W, H, k, fg, bg, tr = (s) => s, sel = null, planos = false, gira = null, titulo = null }) {
      const d = documento(), st = textVars(d); pide(st);
      const cs = cuerpos3d(d.models3d?.[v.model]).map((p) => p.body), { tri, nombres } = juntaDe(d, v, st), T = Math.min(TIRA * k, H / 2);
      const falla = (n) => { const u = st.cuerpos?.get(n); return u?.error && !u.espera ? u.error : u?.firma ? fallo3d(u.firma) : null; }, malo = cs.find(falla), mal = malo && (cs.length > 1 ? `${malo}: ` : '') + tr(falla(malo));
      const alto = H - T, cros = (st.croquis ?? []).filter((q) => q.m === v.model && q.doc).map((q) => ({ id: q.id, lineas: curvasDe(q.doc, q.plano) })), ver = planos || v.planos || !cs.length;
      const marca = contorno(d, v, st, sel, tri, nombres), cam = gira ?? propia(v) ?? encuadre(d, v, tri, cros.flatMap((q) => q.lineas)), hasta = ejesHasta(cam, tri), vistos = marca.length && !cros.some((q) => q.id === sel.id) ? [...cros, { id: sel.id, lineas: marca }] : cros, opc = { planos: ver, sel, cros: vistos, paso: pasoDe(cam.r, mmuOf(d)), hasta, tri, nombres };
      const im = W >= 1 && alto >= 1 && (tri || ver || vistos.length) ? imagen(id, tri, cam, Math.round(W), Math.round(alto), { clave: JSON.stringify([ver, sel, opc.paso, k, vistos]), trazo: () => traza(cam, W, alto, k, opc), elegido: sel?.k === 'cuerpo' ? (q) => nombres[q] === sel.id : sel?.k === 'cuerpos' ? (q) => sel.ids.includes(nombres[q]) : sel?.k === 'trozos' ? (q, cara, z) => !!z && (sel.keep ? (sel.ids.includes(claveTrozo(z)) || (sel.ids.length ? 'fuera' : false)) : sel.ids.includes(claveTrozo(z)) && 'fuera') : sel?.k === 'caras' ? (q, cara) => nombres[q] === sel.cuerpo && sel.ids.includes(cara) : sel?.k === 'cara' ? (q, cara) => cara === sel.id && nombres[q] === sel.cuerpo : sel?.k === 'paso' ? (() => { const fs = d.models3d?.[v.model]?.steps.find((p) => p.id === sel.id)?.faces; return (q, cara) => !!cara && (fs ? fs.includes(cara) : cara.startsWith(sel.id + '.')); })() : sel?.k === 'region' ? (() => { const fs = salida3d(d, st.cuerpos?.get(sel.cuerpo)?.firma)?.regiones?.[sel.id]?.[2] ?? []; return (q, cara) => nombres[q] === sel.cuerpo && fs.includes(cara); })() : null }) : null;
      c.save(); c.setLineDash([]); c.beginPath(); c.rect(x, y, W, H); c.clip();
      c.fillStyle = bg; c.fillRect(x, y, W, H);
      if (im) {
        c.drawImage(im, x, y + T, W, alto);
        if (marca.length) {
          const ve = proyecta(cam, W, alto); c.save(); c.beginPath(); c.rect(x, y + T, W, alto); c.clip(); c.strokeStyle = crus(NARANJA); c.lineWidth = 2.2 * k; c.setLineDash(dashFromPattern(BUILTIN_LTYPES.oculta.pattern).map((q) => q * 3 * k)); c.beginPath();
          for (const l of marca) l.forEach((p, i) => { const q = ve(p); c[i ? 'lineTo' : 'moveTo'](x + q[0], y + T + q[1]); }); c.stroke(); c.restore();
        }
        if (sel?.k === 'bordes') pintaBordes(c, d, v, st, sel, cam, x, y + T, W, alto, k, bg);
        if (sel?.k === 'cuerpos') { // los bordes que impiden cerrar
          const ve = proyecta(cam, W, alto); c.save(); c.beginPath(); c.rect(x, y + T, W, alto); c.clip(); c.strokeStyle = '#dc2626'; c.lineWidth = 4 * k; c.lineCap = 'round'; c.beginPath();
          for (const l of abiertosDe(d, st, tri, nombres, sel.ids)?.lineas ?? []) l.forEach((p, i) => { const q = ve(p); c[i ? 'lineTo' : 'moveTo'](x + q[0], y + T + q[1]); }); c.stroke(); c.restore();
        }
        if (ver) { // el nombre de cada eje, en su punta
          const ve = proyecta(cam, W, alto), o = ve([0, 0, 0]); c.font = `600 ${13 * k}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          EJES.forEach(([q, col], i) => { const e = ve([0, 1, 2].map((j) => (i === j ? hasta[i] : 0))), L = Math.hypot(e[0] - o[0], e[1] - o[1]); if (L < 12 * k) return; c.fillStyle = crus(col); c.fillText(q, x + e[0] + (e[0] - o[0]) / L * 10 * k, y + T + e[1] + (e[1] - o[1]) / L * 10 * k); });
        } else {
        const R = ejesDe(cam), L = Math.min(22 * k, W / 6, alto / 6), ox = x + L * 1.6, oy = y + H - L * 1.6; // los ejes, para saber hacia dónde se mira
        c.lineWidth = 1.5 * k; c.font = `${10 * k}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        [['x', '#dc2626'], ['y', '#16a34a'], ['z', '#2563eb']].map(([q, col], i) => [q, col, R[0][i], -R[1][i], R[2][i]]).sort((a, b) => a[4] - b[4]).forEach(([q, col, dx, dy]) => {
          c.strokeStyle = c.fillStyle = col; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + dx * L, oy + dy * L); c.stroke(); if (Math.hypot(dx, dy) > 0.25) c.fillText(q, ox + dx * L * 1.35, oy + dy * L * 1.35);
        });
        }
      }
      const cro = (st.croquis ?? []).find((q) => q.m === v.model && q.error), perdio = [...(st.sinArista ?? [])].some((q) => q.startsWith(v.model + ' ')), msg = mal ? '⚠ ' + mal : cro ? '⚠ ' + tr(cro.error) : perdio ? '⚠ ' + tr('Un croquis usa una arista que ya no está en la pieza.') : sinVista ? '⚠ ' + tr(sinVista) : cs.length > nombres.length ? tr('Preparando la pieza…') : null;
      if (msg) {
        c.fillStyle = mal || cro || perdio || sinVista ? '#dc2626' : fg; c.font = `${12 * k}px system-ui, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'top';
        let fila = '', yy = y + T + 8 * k; const ancho = W - 16 * k;
        for (const w of msg.split(' ')) { const q = fila ? fila + ' ' + w : w; if (fila && c.measureText(q).width > ancho) { c.fillText(fila, x + 8 * k, yy); yy += 16 * k; fila = w; } else fila = q; }
        c.fillText(fila, x + 8 * k, yy);
      }
      c.fillStyle = fg + '14'; c.fillRect(x, y, W, T);
      c.fillStyle = fg; c.font = `600 ${12 * k}px system-ui, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(titulo ?? ((cs.join(', ') || tr('Ventana 3D')) + (cs.some((n) => { const u = st.cuerpos?.get(n); return u?.firma && !falla(n) && piezas.get(n)?.firma !== u.firma; }) ? ' …' : '')), x + 8 * k, y + T / 2);
      c.restore();
      c.save(); c.setLineDash([]); c.strokeStyle = fg + '55'; c.lineWidth = k; c.strokeRect(x, y, W, H); c.restore();
    },
    olvida(id) { copias.delete(id); },
  };
}
