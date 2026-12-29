// Exportar a ONELAB una placa: la región del modelo es un relleno con nombre (lo rellenado es material, los contornos de adentro son agujeros). Sin DOM.
// Del dibujo salen los bordes con su forma exacta (rectas, arcos, elipses y splines). Elementos triangulares de lados rectos y segundo grado:
// con los de primer grado el esfuerzo en el borde de un agujero sale entre 20 % y 40 % por debajo.
import * as U from './units.js';
import { hatchLoops, arcOf, ellipseOf, ellipsePoint, ellipseParam, ellipseRange, isPartial, grpLeaves, ctrMembers } from './model.js';
import { splineBezier } from './geom.js';
import { XY, num, falla, ascii, verMapas } from './modelo.js';

export const TAU = 2 * Math.PI, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lado = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
export const enSeg = (a, b, p) => { const L = dist(a, b) ** 2, t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L)) : 0, q = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }; return { ...q, t, d: dist(p, q) }; };
export const adentro = (P, q) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i].y > q.y !== P[j].y > q.y && q.x < ((P[j].x - P[i].x) * (q.y - P[i].y)) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; };
export const area = (P) => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + (a.x * b.y - b.x * a.y) / 2; }, 0), largo = (P) => P.reduce((s, a, i) => s + dist(a, P[(i + 1) % P.length]), 0);

// ---- 1. La forma: los lazos del relleno, revisados. poli: cada borde como polígono; el primero es el de afuera
function lazosDe(doc, M) {
  const { rid, reg } = M, h = doc.hatches[rid], lz = hatchLoops(doc, h), nom = (e) => (doc.lines[e] ?? doc.arcs[e] ?? doc.circles[e] ?? doc.ellipses?.[e] ?? doc.splines?.[e])?.name ?? e;
  if (lz.some((l) => l.open)) falla(`El borde de «${reg}» no cierra: revisa ${lz.find((l) => l.open).ed.map((e) => nom(e.id)).join(', ')}.`);
  const usados = new Set(lz.flatMap((l) => l.ed.map((e) => e.id))), sobra = h.ids.filter((i) => !usados.has(i));
  if (sobra.length) falla(`El borde de «${reg}» tiene elementos repetidos o sueltos: ${sobra.map(nom).join(', ')}. Bórralos y vuelve a hacer el relleno.`);
  if (!lz.length) falla(`«${reg}» no tiene bordes.`);
  for (const l of lz) l.poli = l.pts ? l.pts.filter((p, i) => dist(p, l.pts[(i + 1) % l.pts.length]) > 1e-9) : Array.from({ length: 72 }, (_, i) => ({ x: l.c.x + l.r * Math.cos((i * TAU) / 72), y: l.c.y + l.r * Math.sin((i * TAU) / 72) }));
  lz.sort((a, b) => Math.abs(area(b.poli)) - Math.abs(area(a.poli)));
  const f = lz[0].poli, xs = f.map((p) => p.x), ys = f.map((p) => p.y), O = { x: Math.min(...xs), y: Math.min(...ys) }, tam = Math.hypot(Math.max(...xs) - O.x, Math.max(...ys) - O.y), tol = 1e-4 * tam;
  const cual = (l) => l.ed.map((e) => nom(e.id)).slice(0, 4).join(', ');
  for (const [i, a] of lz.entries()) for (const b of lz.slice(0, i + 1)) {
    const A = a.poli, B = b.poli, mismo = a === b;
    for (let p = 0; p < A.length; p++) for (let q = mismo ? p + 2 : 0; q < B.length; q++) {
      const [a1, a2, b1, b2] = [A[p], A[(p + 1) % A.length], B[q], B[(q + 1) % B.length]];
      if (lado(a1, a2, b1) * lado(a1, a2, b2) < 0 && lado(b1, b2, a1) * lado(b1, b2, a2) < 0) falla(mismo ? `El borde de «${reg}» se cruza consigo mismo (${cual(a)}).` : `Dos bordes de «${reg}» se cruzan: ${cual(b)} con ${cual(a)}.`);
      if (!mismo && (enSeg(b1, b2, a1).d < tol || enSeg(a1, a2, b1).d < tol)) falla(`Dos bordes de «${reg}» se tocan: ${cual(b)} con ${cual(a)}. Entre ellos tiene que quedar material.`);
    }
  }
  for (const [i, a] of lz.entries()) if (i) {
    if (!adentro(f, a.poli[0])) falla(`«${reg}» tiene dos piezas separadas: deja una por modelo.`);
    if (lz.some((b, j) => j && b !== a && adentro(b.poli, a.poli[0]))) falla(`«${reg}» tiene una pieza dentro de un agujero: deja una por modelo.`);
  }
  return { lz, O, tam, tol, nom };
}

// Un tramo de Bézier (p0, c1, c2, p1): su punto y su radio en t, y la parte que va de a hasta b
const mezcla = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
const parte = (B, t) => { const [p, q, r, s] = B, a = mezcla(p, q, t), b = mezcla(q, r, t), c = mezcla(r, s, t), d = mezcla(a, b, t), e = mezcla(b, c, t), f = mezcla(d, e, t); return [[p, a, d, f], [f, e, c, s]]; };
const tramo = (B, a, b) => { const Q = a > 0 ? parte(B, a)[1] : B; return b < 1 ? parte(Q, (b - a) / (1 - a))[0] : Q; };
const radio = (p, q, r) => { const S = Math.abs(lado(p, q, r)), L = dist(p, q); return S > 1e-12 ? (1.5 * L ** 3) / S : Infinity; }; // en el extremo p de un tramo que sigue con q y r

// Cada elemento del borde como una curva que se recorre con t, de 0 a T: en(t) da el punto y el radio, cerca(q) el t más próximo, hitos dónde se parte y arma cómo se escribe un pedazo.
export function elemento(doc, e) {
  const P = (i) => doc.pts[i], l = doc.lines[e], c = doc.circles[e] ?? doc.arcs[e], el = doc.ellipses?.[e], s = doc.splines?.[e];
  if (l) return { T: 1, ends: [l.a, l.b], hitos: [], en: (t) => mezcla(P(l.a), P(l.b), t), cerca: (q) => enSeg(P(l.a), P(l.b), q), arma: () => ({ tipo: 'Line' }) };
  if (c || el) { // un arco de Gmsh mide menos de media vuelta
    const g = el ? ellipseOf(doc, el) : { cx: P(c.c).x, cy: P(c.c).y, ra: c.r, rb: c.r, ux: 1, uy: 0 }, w = el ? ellipseRange(doc, el, g) : doc.arcs[e] ? { t0: arcOf(doc, c).a0, sweep: arcOf(doc, c).sweep } : { t0: 0, sweep: TAU };
    const ends = el ? (isPartial(el) ? [el.p1, el.p2] : []) : doc.arcs[e] ? [c.a, c.b] : [], O = { x: g.cx, y: g.cy }, may = ellipsePoint(g, g.ra >= g.rb ? 0 : TAU / 4), n = Math.ceil(w.sweep / (TAU / (el ? 8 : 4)) - 0.6);
    const en = (t) => ({ ...ellipsePoint(g, w.t0 + t), r: ((g.ra * Math.sin(w.t0 + t)) ** 2 + (g.rb * Math.cos(w.t0 + t)) ** 2) ** 1.5 / (g.ra * g.rb) });
    const cerca = (q) => { let t = ellipseParam(g, q); for (let k = 0; k < 20 && el; k++) { const p = ellipsePoint(g, t), h = 1e-4, a = ellipsePoint(g, t + h), d = { x: (a.x - p.x) / h, y: (a.y - p.y) / h }; t += ((q.x - p.x) * d.x + (q.y - p.y) * d.y) / (d.x ** 2 + d.y ** 2); } t = (((t - w.t0) % TAU) + TAU) % TAU; return { t, d: t <= w.sweep + 1e-9 ? dist(q, en(t)) : Infinity }; };
    return { T: w.sweep, ends, cierra: !ends.length, junto: 0.2, hitos: Array.from({ length: ends.length ? n - 1 : n }, (_, i) => ((i + (ends.length ? 1 : 0)) * w.sweep) / n), en, cerca, arma: () => (el ? { tipo: 'Ellipse', c: O, may } : { tipo: 'Circle', c: O }) };
  }
  const B = splineBezier(s.pts.map(P), s.closed, s.ts).map((b) => [b.p0, b.c1, b.c2, b.p1]), n = B.length, cual = (t) => Math.min(n - 1, Math.floor(t + 1e-9));
  const en = (t) => { const i = cual(t), f = t - i, [a, b] = parte(B[i], f); return { ...a[3], r: f < 0.5 ? radio(b[0], b[1], b[2]) : radio(a[3], a[2], a[1]) }; };
  const cerca = (q) => {
    let t = 0, d = Infinity; for (let i = 0; i <= 24 * n; i++) { const x = dist(q, en(i / 24)); if (x < d) { d = x; t = i / 24; } }
    for (let h = 1 / 48; h > 1e-7; h /= 2) for (const z of [t - h, t + h]) if (z >= 0 && z <= n && dist(q, en(z)) < d) { d = dist(q, en(z)); t = z; }
    return { t: Math.abs(t - Math.round(t)) < 1e-3 ? Math.round(t) : t, d };
  };
  return { T: n, ends: s.closed ? [] : [s.pts[0], s.pts.at(-1)], cierra: s.closed, junto: 1e-6, hitos: Array.from({ length: n }, (_, i) => i).filter((i) => s.closed || i), en, cerca, arma: (a, b) => { const i = cual(a), z = tramo(B[i], a - i, b - i); return { tipo: 'Bezier', med: [z[1], z[2]] }; } };
}

// Los puntos y las curvas de Gmsh. usos: puntos que nombra el modelo ({ p, n, clava }); uno en un borde lo parte ahí, uno de adentro que lleva carga o apoyo se mete en la malla.
function curvas(doc, M, G, usos) {
  const { reg } = M, { lz, tam, tol, nom } = G, V = [], C = [], porEl = new Map(), P = (i) => doc.pts[i];
  const vert = (q, n) => { let i = V.findIndex((v) => dist(v, q) <= Math.max(2e-4, 1e-6 * tam)); if (i < 0) i = V.push({ x: q.x, y: q.y, n: null, r: Infinity }) - 1; if (n) V[i].n ??= n; if (q.r) V[i].r = Math.min(V[i].r, q.r); return i; };
  const E = new Map(lz.flatMap((l) => l.ed.map((e) => [e.id, { ...elemento(doc, e.id), cortes: [] }])));
  for (const e of E.values()) for (const p of e.ends) vert(P(p), P(p).name);
  // dónde queda cada punto que usa el modelo
  for (const s of usos) {
    const q = P(s.p), i = V.findIndex((v) => dist(v, q) <= tol);
    if (i >= 0) { s.v = i; V[i].n = s.n; continue; }
    const [e, z] = [...E.values()].map((e) => [e, e.cerca(q)]).reduce((a, b) => (b[1].d < a[1].d ? b : a));
    if (z.d <= tol) { e.cortes.push({ t: z.t, s }); continue; }
    if (!adentro(lz[0].poli, q) || lz.slice(1).some((l) => adentro(l.poli, q))) falla(`El punto «${s.n}» queda fuera de «${reg}»: ahí no hay material.`);
    s.x = q.x; s.y = q.y; if (s.clava) { s.v = vert(q, s.n); s.solo = true; }
  }
  for (const [id, e] of E) {
    const lejos = (t) => !e.cortes.some((c) => { const d = Math.abs(c.t - t); return Math.min(d, e.cierra ? e.T - d : d) < (e.junto ?? 0); });
    const hs = [...e.cortes, ...e.hitos.filter(lejos).map((t) => ({ t }))].sort((a, b) => a.t - b.t).map((h) => { const v = vert(e.en(h.t), h.s?.n); if (h.s) h.s.v = v; return { t: h.t, v }; });
    const fin = (t, p) => ({ t, v: vert({ ...e.en(t), x: P(p).x, y: P(p).y }) }), lista = e.cierra ? [...hs, { t: hs[0].t + e.T, v: hs[0].v }] : [fin(0, e.ends[0]), ...hs, fin(e.T, e.ends[1])];
    porEl.set(id, lista.slice(1).map((b, i) => C.push({ el: id, a: lista[i].v, b: b.v, ...e.arma(lista[i].t, b.t) }) - 1));
  }
  const signos = lz.map((l) => l.ed.flatMap((e) => { const c = porEl.get(e.id).map((i) => i + 1); return e.fwd ? c : c.reverse().map((i) => -i); }));
  return { V, C, porEl, signos, nom };
}

// Esquinas que entran en el material: ahí el esfuerzo no tiene un valor (crece al afinar la malla)
function entrantes(doc, lz) {
  const out = [];
  for (const [i, l] of lz.entries()) {
    if (l.ed.length < 2) continue;
    const P = l.poli, s = Math.sign(area(P)) * (i ? -1 : 1), un = l.ed.flatMap(({ id }) => { const o = doc.lines[id] ?? doc.arcs[id], e = doc.ellipses?.[id], q = doc.splines?.[id]; return (o ? [o.a, o.b] : e ? [e.p1, e.p2] : [q.pts[0], q.pts.at(-1)]).map((p) => doc.pts[p]); });
    P.forEach((p, j) => { const a = P[(j + P.length - 1) % P.length], b = P[(j + 1) % P.length], g = Math.atan2(lado(a, p, b), (p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)) * s; if (g < -0.35) { const q = un.find((o) => dist(o, p) < 1e-3); if (q) out.push(q); } });
  }
  return out;
}

// ¿Se puede mover sin deformarse? Deslizarse en x, en y, y girar: los apoyos tienen que impedir los tres.
function suelta(fijos, O, tam) {
  const base = [], filas = fijos.flatMap(({ i, ps }) => ps.map((p) => (i ? [0, 1, (p.x - O.x) / tam] : [1, 0, -(p.y - O.y) / tam])));
  for (const f of filas) { let v = f; for (const b of base) { const k = v[0] * b[0] + v[1] * b[1] + v[2] * b[2]; v = v.map((x, j) => x - k * b[j]); } const n = Math.hypot(...v); if (n > 1e-6) base.push(v.map((x) => x / n)); }
  if (base.length === 3) return null;
  return !fijos.some((f) => !f.i) ? 'se desliza en x' : !fijos.some((f) => f.i) ? 'se desliza en y' : 'gira';
}

// ---- 2. Los archivos
export function exportPlaca({ doc, M, nombre, avisos, lit0, K, aM, datos, revisaCotas }) {
  const { u, reg, id, ec, cond, res, muestras, cargas, uUn } = M, G = lazosDe(doc, M), { lz, O, tam, tol } = G;
  const mm = (x) => num(Number((x * aM * 1000).toPrecision(6)));
  const usos = [], uso = (p, clava) => { let s = usos.find((x) => x.p === p); if (!s) usos.push(s = { p, n: M.nomP(p), clava: false }); s.clava ||= clava; return s; };
  for (const t of ec.s) if (t.pt) uso(t.pt, true);
  for (const c of cond) if (c.p) uso(c.p, true);
  for (const m of muestras) if (m.pt) uso(m.pt, false);
  const { V, C, porEl, signos, nom } = curvas(doc, M, G, usos), sitio = (p) => { const s = usos.find((x) => x.p === p); return s.v === undefined ? s : V[s.v]; };

  // los bordes que nombra el modelo: cada uno es un elemento del contorno, o varios
  const deBorde = new Map();
  for (const [b, n] of M.bordes) {
    const els = doc.grps?.[b] ? grpLeaves(doc, b).filter((m) => ['ln', 'ar', 'ci', 'el', 'sp'].includes(m.k) && !doc.lines[m.id]?.vec).map((m) => m.id) : doc.ctrs?.[b] ? ctrMembers(doc, b).map((m) => m.id) : [b], mal = els.filter((e) => !porEl.has(e));
    if (!els.length || mal.length) falla(`«${n}» no es parte del borde de «${reg}»${mal.length && els.length > 1 ? ` (${mal.map(nom).join(', ')})` : ''}.`);
    deBorde.set(b, els);
  }
  const puntosDe = (b) => deBorde.get(b).flatMap((e) => porEl.get(e).flatMap((i) => [C[i].a, C[i].b])), polos = (c) => (c.b ? puntosDe(c.b).map((i) => V[i]) : [sitio(c.p)]);

  // --- los apoyos
  const falta = M.sueltas.length ? `El modelo no usa ${M.sueltas.map((n) => '«' + n + '»').join(', ')}: si es un apoyo, agrégalo a la lista de FEModel.` : '';
  const apoyos = [[], []], lugar = (c) => (c.b ? M.bordes.get(c.b) : M.nomP(c.p)), els = (c) => (c.b ? deBorde.get(c.b) : []);
  for (const c of cond) for (const i of c.comps) {
    for (const o of apoyos[i]) {
      if ((c.b ?? c.p) === (o.b ?? o.p) || els(c).some((e) => els(o).includes(e))) falla(`Hay dos apoyos para ${u}_${XY[i]} en ${lugar(c)}.`);
      if (c.k !== o.k && polos(c).some((p) => polos(o).some((q) => dist(p, q) <= tol))) falla(`${lugar(o)} y ${lugar(c)} se tocan, y piden valores distintos de ${u}_${XY[i]} en el mismo punto.`);
    }
    apoyos[i].push(c);
  }
  if (!ec.s.some((t) => t.u && !t.u.der)) { // con resortes no basta esta cuenta
    const mal = suelta(apoyos.flatMap((l, i) => l.map((c) => ({ i, ps: polos(c) }))), O, tam);
    if (mal) falla(`Con esos apoyos «${reg}» todavía puede moverse sin deformarse (${mal}): falta un apoyo.${falta ? ' ' + falta : ''}`);
  }
  if (falta) avisos.push(falta);

  // --- lo que se dibujó frente a lo que se exporta
  const toca = (p) => V.some((v) => !v.solo && dist(v, p) <= tol);
  revisaCotas(doc, M.escTxt, (k) => (k.t === 'DIST' && k.refs.length === 2 && k.refs.every((r) => doc.pts[r] && toca(doc.pts[r])) ? dist(...k.refs.map((r) => doc.pts[r])) * aM : k.t === 'RAD' && porEl.has(k.refs[0]) ? (doc.circles[k.refs[0]] ? 2 * doc.circles[k.refs[0]].r : doc.arcs[k.refs[0]].r) * aM : null));
  for (const [lid, l] of Object.entries(doc.lines)) {
    if (!l.vec) continue;
    const n = doc.cons[l.vec.d]?.name, ex = [doc.pts[l.a], doc.pts[l.b]];
    if (!cargas.has(lid)) { if (ex.some(toca)) avisos.push(`La carga ${n} está dibujada en «${reg}», pero la ecuación no la usa.`); continue; }
    for (const t of ec.s) if (t.pt && new RegExp(`(^|[^A-Za-z0-9_])${cargas.get(lid).id}_[xy]\\b`).test(t.k) && !ex.some((p) => dist(p, sitio(t.pt)) <= tol)) falla(`La ecuación aplica ${n} en ${M.nomP(t.pt)}, pero la flecha no toca ese punto.`);
  }
  const puntual = [...new Set(ec.s.filter((t) => t.pt && !t.u).map((t) => M.nomP(t.pt)))];
  if (puntual.length) avisos.push(`Hay una carga aplicada en un solo punto (${puntual.join(', ')}): ahí el esfuerzo crece sin límite al afinar la malla. Lejos de ese punto los resultados sí valen.`);
  const esq = res.some((r) => r.campo || r.max) ? entrantes(doc, lz) : [];
  if (esq.length) avisos.push(`En cada esquina que entra en el material (${esq.slice(0, 4).map((p) => p.name ?? `${mm(p.x - O.x)}; ${mm(p.y - O.y)} mm`).join(' | ')}${esq.length > 4 ? '…' : ''}) el esfuerzo crece sin límite al afinar la malla: redondéala con un arco, o no leas el máximo ahí.`);
  if (M.fijas.length) avisos.push(`${M.fijas.map((n) => '«' + n + '»').join(', ')} se exporta con sus números: para cambiar en el panel de ONELAB los datos de los que sale, defínela con dos veces «:».`);
  if (!res.length) avisos.push('El modelo no pide resultados: en ONELAB solo saldrán los dos trabajos de la comprobación.');

  // --- el tamaño de los elementos: unos 40 en la diagonal, al menos cuatro en lo angosto y no más de unos 20 000 en total
  const A = lz.reduce((s, l, i) => s + Math.abs(area(l.poli)) * (i ? -1 : 1), 0) * aM * aM, Per = lz.reduce((s, l) => s + largo(l.poli), 0) * aM, hMin = Math.sqrt(A / 8600);
  const h0 = Number((Math.max(hMin, Math.min((tam * aM) / 40, A / (2 * Per))) * 1000).toPrecision(2));
  if ((2 * A) / Per / (h0 / 1000) < 2) avisos.push(`«${reg}» es muy angosta para su largo: revisa en ONELAB que haya al menos dos elementos en lo angosto.`);

  // --- .geo
  const co = (p) => `${num((p.x - O.x) * aM)}, ${num((p.y - O.y) * aM)}, 0`, pts = V.map((v, i) => `Point(${i + 1}) = {${co(v)}, ${v.r < Infinity ? `Min(h, ${num(TAU * v.r * aM)}/n)` : 'h'}};${v.n ? ' // ' + ascii(v.n) : ''}`);
  const otro = (p) => pts.push(`Point(${pts.length + 1}) = {${co(p)}, h};`), cen = new Map(), centro = (c) => { const k = co(c); if (!cen.has(k)) cen.set(k, otro(c)); return cen.get(k); };
  const tagE = new Map([...new Set([...deBorde.values()].flat())].map((e, i) => [e, 101 + i])), clavos = usos.filter((s) => s.clava), tagP = new Map(clavos.map((s, i) => [s.p, 201 + i]));
  const curv = C.map((c, i) => `${c.tipo}(${i + 1}) = {${[c.a + 1, ...(c.c ? [centro(c.c)] : []), ...(c.may ? [centro(c.may)] : []), ...(c.med ?? []).map(otro), c.b + 1].join(', ')}}; // ${ascii(nom(c.el))}`);
  const geo = [
    `// ${nombre}: ${K('hecho desde el dibujo de A-CAD')}. ${K('Medidas en metros, desde la esquina inferior izquierda. Para cambiar la forma, cambia el dibujo y vuelve a exportar.')}`,
    'DefineConstant[', `  h_mm = {${num(h0)}, Name "${K('Malla')}/1 ${K('Tamaño de los elementos')} [mm]"},`, `  n = {90, Name "${K('Malla')}/2 ${K('Elementos por vuelta en los arcos')}"}`, '];', 'h = h_mm*0.001;',
    ...pts, ...curv, ...signos.map((s, i) => `Curve Loop(${i + 1}) = {${s.join(', ')}}; // ${K(i ? 'agujero' : 'borde de afuera')}`),
    `Plane Surface(1) = {${signos.map((_, i) => i + 1).join(', ')}};`, ...usos.filter((s) => s.solo).map((s) => `Point{${s.v + 1}} In Surface{1}; // ${ascii(s.n)}`),
    'Mesh.ElementOrder = 1; // ' + K('lados rectos; el segundo grado lo pone GetDP'), `Physical Surface("${ascii(reg)}", 1) = {1};`,
    ...[...tagE].map(([e, t]) => `Physical Curve("${ascii(nom(e))}", ${t}) = {${porEl.get(e).map((i) => i + 1).join(', ')}};`),
    ...clavos.map((s) => `Physical Point("${ascii(s.n)}", ${tagP.get(s.p)}) = {${s.v + 1}};`), ''].join('\n');

  // --- .pro: cada término de la ecuación, en su región. Los que llevan los gradientes de las dos funciones se juntan en un tensor por pareja de componentes.
  const RP = id(reg), nomU = XY.map((c) => id(`${u}_${c}`)), rgB = (b) => id(M.bordes.get(b)), rgP = (p) => id(M.nomP(p)), dat = datos();
  const cab = (t) => (t.pt ? `In ${rgP(t.pt)}; Jacobian JacS` : t.reg === 1 ? `In ${RP}; Jacobian JacV` : `In ${rgB(t.reg)}; Jacobian JacS`) + '; Integration Int;';
  const masK = (v, k) => (v === '0' ? k : `${v} + ${k}`.replace('+ -', '- ')), T = {}, Gv = {}, terms = [];
  for (const t of ec.s) {
    if (t.u?.der) { const q = `C_${XY[t.w.i]}${XY[t.u.i]}`; T[q] ??= { a: t.w.i, b: t.u.i, m: [['0', '0'], ['0', '0']] }; T[q].m[t.w.j][t.u.j] = masK(T[q].m[t.w.j][t.u.j], t.k); }
    else if (t.w.der) { const q = `G_${XY[t.w.i]}`; Gv[q] ??= { a: t.w.i, v: ['0', '0'] }; Gv[q].v[t.w.j] = masK(Gv[q].v[t.w.j], t.k); }
    else terms.push(t.u ? { u: 1, eq: `${t.k} * Dof{${nomU[t.u.i]}}, {${nomU[t.w.i]}}`, en: `${t.k} * {${nomU[t.u.i]}} * {${nomU[t.w.i]}}`, c: cab(t) } : { eq: `${t.k}, {${nomU[t.w.i]}}`, en: `${t.k} * {${nomU[t.w.i]}}`, c: cab(t) });
  }
  const vol = cab({ reg: 1 });
  terms.unshift(...Object.entries(T).map(([q, t]) => ({ u: 1, eq: `${q}[] * Dof{d ${nomU[t.b]}}, {d ${nomU[t.a]}}`, en: `${q}[] * {d ${nomU[t.b]}} * {d ${nomU[t.a]}}`, c: vol })), ...Object.entries(Gv).map(([q, t]) => ({ eq: `${q}[], {d ${nomU[t.a]}}`, en: `${q}[] * {d ${nomU[t.a]}}`, c: vol })));

  const Q = [], Op = [], vs = []; let nr = 0;
  const cant = (q, k) => Q.push(`  { Name ${q}; Value { Term { [ ${k} ]; In ${RP}; Jacobian JacV; } } }`), glob = (q, k) => Q.push(`  { Name ${q}; Value { Term { Type Global; [ ${k} ]; In ${RP}; } } }`);
  const manda = (q, rot) => Op.push(`  Print[ ${q}, OnRegion ${RP}, Format Table, File "${q}.txt", SendToServer "${K('Resultados')}/${String(++nr).padStart(2, '0')} ${rot}"{0} ];`);
  for (const m of muestras) {
    cant(`q${m.r}`, m.k);
    if (m.tipo === 'pt') Op.push(`  Print[ q${m.r}, OnPoint {${co(sitio(m.pt))}}, Format Table, File "q${m.r}.txt", StoreInRegister ${m.r} ]; // ${ascii(M.nomP(m.pt))}`);
    else { const z = m.tipo === 'max' ? 'Max' : 'Min'; Op.push(`  Print[ q${m.r}, OnElementsOf ${RP}, Format Table, File "q${m.r}.txt", Store${z}InRegister ${m.r}, Store${z}XinRegister ${m.r + 100}, Store${z}YinRegister ${m.r + 200} ];`); }
  }
  const FRANJAS = ['IntervalsType = 3', 'NbIso = 12'];
  res.forEach((r, i) => {
    const f = r.un.f === 1 ? '' : ` / ${num(r.un.f)}`, un = r.un.n ? ` [${ascii(r.un.n)}]` : '';
    if (r.campo && r.c.length === 2) { // un desplazamiento: la placa deformada
      cant(`r${i + 1}`, `Vector[ ${r.c.map((c) => `(${c.k})${f}`).join(', ')}, 0 ]`);
      Op.push(`  Print[ r${i + 1}, OnElementsOf ${RP}, File "r${i + 1}.pos", Name "${ascii(r.n)}${un}" ];`);
      vs.push({ op: ['VectorType = 5', ...FRANJAS], deforma: num(0.05 * tam * aM) }); return;
    }
    r.c.forEach((c, j) => {
      const q = `r${i + 1}${r.c.length > 1 ? '_' + (j + 1) : ''}`, rot = ascii(c.n) + un;
      if (!r.campo) { glob(q, `(${c.k})${f}`); manda(q, rot); return; }
      cant(q, `(${c.k})${f}`); Op.push(`  Print[ ${q}, OnElementsOf ${RP}, File "${q}.pos", Name "${rot}" ];`);
      vs.push({ op: FRANJAS });
    });
    if (r.max) for (const [j, c] of XY.entries()) { glob(`r${i + 1}${c}`, `#${r.max.r + 100 * (j + 1)} * 1000`); manda(`r${i + 1}${c}`, `${ascii(r.n)}, ${c} [mm]`); } // dónde está el máximo
  });
  if (cond.every((c) => c.k === '0')) {
    const e = U.autoUnit(1, M.dE);
    for (const [q, s, sg, r, i] of [['Ta', terms.filter((t) => t.u), '', 'Trabajo que guarda la placa', 1], ['Tc', terms.filter((t) => !t.u), '-', 'Trabajo de las cargas, debe ser igual', 2]]) {
      Q.push(`  { Name ${q}; Value {${s.map((t) => ` Integral { [ ${sg}(${t.en}) ]; ${t.c} }`).join('')} } }`);
      Op.push(`  Print[ ${q}[Todo], OnGlobal, Format Table, File "${q}.txt", SendToServer "${K('Comprobación')}/${i} ${K(r)} [${e ? ascii(e.name) : 'SI'}]"{0} ];`);
    }
  } else avisos.push('Hay desplazamientos impuestos distintos de cero: no se agrega la comprobación de energía.');

  const lit = (k) => (lit0[k] ? [`  // ---- ${K('escrito en A-CAD, tal cual')}`, lit0[k].replace(/^/gm, '  ')] : []);
  const caso = (l, v) => l.map((c) => ` { Region ${c.b ? rgB(c.b) : rgP(c.p)}; Value ${v(c)}; }`).join(''), hay = apoyos.map((l) => l.length > 0), hayB = apoyos.map((l) => l.some((c) => c.b));
  const FS = (i) => `  { Name H_${nomU[i]}; Type Form0; BasisFunction { { Name sn; NameOfCoef un; Function BF_Node; Support Todo; Entity NodesOf[All]; } { Name se; NameOfCoef ue; Function BF_Node_2E; Support Todo; Entity EdgesOf[All]; } }${hay[i] ? `\n    Constraint { { NameOfCoef un; EntityType NodesOf; NameOfConstraint B_${nomU[i]}; }${hayB[i] ? ` { NameOfCoef ue; EntityType EdgesOf; NameOfConstraint L_${nomU[i]}; }` : ''} }` : ''} }`;
  const regs = [...deBorde.keys()].map((b) => [rgB(b), deBorde.get(b).map((e) => tagE.get(e))]);
  const pro = [
    `// ${nombre}: ${K('hecho desde el dibujo de A-CAD')}.`, `// ${K('Ecuación')}: ${ascii(M.ecTxt.replace(/ε/g, 'eps'))}`,
    'DefineConstant[', ...dat.en,
    '  R_ = {"Placa", Name "GetDP/1ResolutionChoices", Visible 0},', '  P_ = {"Ver", Name "GetDP/2PostOperationChoices", Visible 0},', '  C_ = {"-solve -pos", Name "GetDP/9ComputeCommand", Visible 0}', '];',
    `// ${K('Los mismos datos en el SI')}`, ...dat.si, ...M.cte.map((c) => `${c.id} = ${c.k};${c.d ? ` // ${ascii(U.autoUnit(1, c.d)?.name ?? '')}` : ''}`),
    'Group {', `  ${RP} = Region[1];`, ...regs.map(([n, t]) => `  ${n} = Region[${t.length > 1 ? `{${t.join(', ')}}` : t[0]}];`), ...clavos.map((s) => `  ${rgP(s.p)} = Region[${tagP.get(s.p)}];`),
    `  Todo = Region[{${[RP, ...regs.map(([n]) => n), ...clavos.map((s) => rgP(s.p))].join(', ')}}];`, ...lit('group'), '}',
    'Function {', `  // ${K('Los coeficientes de la ecuación, por parejas: el primero es la componente de la prueba, el segundo la de la incógnita')}`,
    ...Object.entries(T).map(([q, { m }]) => `  ${q}[] = Tensor[ ${m[0].join(', ')}, 0, ${m[1].join(', ')}, 0, 0, 0, 0 ];`), ...Object.entries(Gv).map(([q, { v }]) => `  ${q}[] = Vector[ ${v.join(', ')}, 0 ];`), ...lit('function'), '}',
    'Constraint {', ...apoyos.flatMap((l, i) => [...(hay[i] ? [`  { Name B_${nomU[i]}; Case {${caso(l, (c) => c.k)} } }`] : []), ...(hayB[i] ? [`  { Name L_${nomU[i]}; Case {${caso(l.filter((c) => c.b), () => '0')} } } // ${K('lo que agrega el segundo grado en cada lado')}`] : [])]), ...lit('constraint'), '}',
    'Jacobian {', '  { Name JacV; Case { { Region All; Jacobian Vol; } } }', '  { Name JacS; Case { { Region All; Jacobian Sur; } } } // ' + K('Sur: líneas y puntos dentro de un dibujo 2D'), '}',
    'Integration { { Name Int; Case { { Type Gauss; Case { { GeoElement Point; NumberOfPoints 1; } { GeoElement Line; NumberOfPoints 4; } { GeoElement Triangle; NumberOfPoints 7; } } } } } }',
    'FunctionSpace {', FS(0), FS(1), '}',
    'Formulation { { Name Placa; Type FemEquation;', `  Quantity {${nomU.map((n) => ` { Name ${n}; Type Local; NameOfSpace H_${n}; }`).join('')} }`, '  Equation {',
    ...terms.map((t) => `    Integral { [ ${t.eq} ]; ${t.c} }`), ...lit('equation'), '  } } }',
    'Resolution { { Name Placa; System { { Name S; NameOfFormulation Placa; } } Operation { Generate[S]; Solve[S]; SaveSolution[S]; } } }',
    'PostProcessing { { Name P; NameOfFormulation Placa; Quantity {', ...Q, ...lit('quantity'), '} } }',
    'PostOperation { { Name Ver; NameOfPostProcessing P; Operation {', ...Op, ...lit('operation'),
    ...verMapas(vs, lit0.operation, K('quita los mapas de la corrida anterior y ajusta los nuevos'), ['Mesh.SurfaceEdges = 0;']), '} } }',
    ...(lit0.final ? [`// ---- ${K('escrito en A-CAD, tal cual')}`, lit0.final] : []), ''].join('\n');
  return { geo, pro, avisos };
}
