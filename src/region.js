// La forma de un modelo con varias regiones: de los rellenos, los bordes y los puntos que nombra el modelo sale el .geo de Gmsh. Sin DOM.
// Dos regiones que se tocan tienen que compartir los nodos de la malla: cada borde se parte donde toca un vértice de otro, y los pedazos que quedan iguales se escriben una sola vez.
// Lo que no se puede unir (bordes que se cruzan, regiones encimadas) se rechaza: exportado así, GetDP daría un resultado malo sin avisar.
import { hatchLoops, grpLeaves, ctrMembers } from './model.js';
import { TAU, dist, enSeg, adentro, area, elemento } from './curvas.js';
import { num, falla, ascii, idDe } from './modelo.js';

const CURVAS = { ln: 'lines', ar: 'arcs', ci: 'circles', el: 'ellipses', sp: 'splines' }, COLS = Object.values(CURVAS);
const lado = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const nomEl = (doc, e) => COLS.map((c) => doc[c]?.[e]).find(Boolean)?.name ?? e;

// Qué es una parte del dibujo: { dim, els }, con els los rellenos (dim 2), los elementos (1) o el punto (0); null si no hay nada con ese nombre
export function parteDe(doc, n) {
  const id = idDe(doc, n); if (!id) return null;
  if (doc.pts[id]) return { dim: 0, els: [id] };
  if (doc.hatches?.[id]) return { dim: 2, els: [id] };
  const m = doc.grps?.[id] ? grpLeaves(doc, id) : doc.ctrs?.[id] ? ctrMembers(doc, id) : COLS.some((c) => doc[c]?.[id]) ? [{ k: Object.keys(CURVAS).find((k) => doc[CURVAS[k]]?.[id]), id }] : null;
  if (!m) return null;
  const ha = m.filter((x) => x.k === 'ha').map((x) => x.id); if (ha.length) return { dim: 2, els: ha }; // un grupo con rellenos es la unión de ellos
  const els = m.filter((x) => CURVAS[x.k] && !doc.lines[x.id]?.vec && doc.lines[x.id]?.ltype !== 'constructiva').map((x) => x.id);
  return els.length ? { dim: 1, els } : falla(`«${n}» no tiene líneas ni rellenos.`);
}

// regs: [{ n, dim, els, aro?, clava? }]: lo que nombra el modelo (clava: un punto que tiene que ser un nodo). rectas: los elementos que van en una sola pieza (barras); una: las que además llevan un solo elemento. placas: por barra, los rellenos que la sostienen de lado si está en ellos. pares: [[a, b]] bordes periódicos, a es la copia.
// Devuelve { geo, datos: Map(n -> { id, pts, trozos, xyz, centro, radios }), V, nomV(i), entrantes(regiones), traslado(a, b), toca(p), porEl, avisos, tam }; trozos: los vértices de cada pedazo de la región
export function forma(doc, { reglas, regs, rectas = new Set(), una = rectas, placas = new Map(), pares = [], aM, nombre, K, origen = null, sentido = null }) {
  const avisos = [], P = (i) => doc.pts[i], nom = (e) => nomEl(doc, e), nomH = (h) => doc.hatches[h].name ?? regs.find((r) => r.dim === 2 && r.els.includes(h))?.n ?? h;
  const hs = [...new Set(regs.filter((r) => r.dim === 2).flatMap((r) => r.els))], cs = [...new Set(regs.filter((r) => r.dim === 1).flatMap((r) => r.els))];

  // --- los lazos de cada relleno
  const lazos = new Map();
  for (const h of hs) {
    const lz = hatchLoops(doc, doc.hatches[h]), ab = lz.find((l) => l.open), us = new Set(lz.flatMap((l) => l.ed.map((e) => e.id))), sobra = doc.hatches[h].ids.filter((i) => !us.has(i));
    if (ab) falla(`El borde de «${nomH(h)}» no cierra: revisa ${ab.ed.map((e) => nom(e.id)).join(', ')}.`);
    if (sobra.length) falla(`El borde de «${nomH(h)}» tiene elementos repetidos o sueltos: ${sobra.map(nom).join(', ')}. Bórralos y vuelve a hacer el relleno.`);
    if (!lz.length) falla(`«${nomH(h)}» no tiene bordes.`);
    lazos.set(h, lz);
  }
  for (const e of rectas) if (!doc.lines[e]) falla(`«${regs.find((r) => r.dim === 1 && r.els.includes(e)).n}» tiene ${nom(e)}, que no es una línea recta. ε(u) en barras solo vale en rectas.`);
  const E = new Map([...new Set([...hs.flatMap((h) => lazos.get(h).flatMap((l) => l.ed.map((e) => e.id))), ...cs])].map((e) => [e, elemento(doc, e)]));
  const caja = (l) => { const x = l.map((p) => p.x), y = l.map((p) => p.y); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; }, diag = (b) => Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
  const muestra = [...E.values()].flatMap((e) => Array.from({ length: 9 }, (_, i) => e.en((i * e.T) / 8)));
  if (!muestra.length) falla('El modelo no nombra ninguna región del dibujo.');
  const tam = diag(caja(muestra)), tol = Math.max(5e-4, 1e-6 * tam);

  // --- el origen: el punto que dice el modelo, o la esquina inferior izquierda de lo que se exporta. Así el modelo no depende de su lugar en la hoja.
  const menor = (e, c) => { // el mínimo de x o de y en un elemento: entre 65 puntos, y luego afinado a cada lado del menor
    const n = 64, v = (i) => e.en((i * e.T) / n)[c], l = Array.from({ length: n + 1 }, (_, i) => v(i)), k = l.indexOf(Math.min(...l)); let m = Math.min(l[k], ...e.ends.map((p) => P(p)[c]));
    for (let [a, b] of [[k - 1, k], [k, k + 1], ...(e.cierra && !k ? [[n - 1, n]] : [])]) { if (a < 0 || b > n) continue; for (let i = 0; i < 80; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (v(p) < v(q)) b = q; else a = p; } m = Math.min(m, v(a)); }
    return m;
  };
  const O = origen ?? { x: Math.min(...[...E.values()].map((e) => menor(e, 'x'))), y: Math.min(...[...E.values()].map((e) => menor(e, 'y'))) };

  // --- los vértices: extremos, puntos del modelo y donde se parten los arcos. Uno que cae sobre otro elemento lo parte ahí.
  const V = [], vert = (q, n) => { let i = V.findIndex((v) => dist(v, q) <= tol); if (i < 0) i = V.push({ x: q.x, y: q.y, n: null, r: Infinity }) - 1; if (n) V[i].n ??= n; return i; };
  for (const e of E.values()) for (const p of e.ends) vert(P(p), P(p).name);
  const puntos = regs.filter((r) => r.dim === 0), enBorde = (q) => [...E.values()].some((e) => e.cerca(q).d <= tol);
  for (const r of puntos) if (r.clava || enBorde(P(r.els[0]))) r.v = vert(P(r.els[0]), r.n);
  const cortar = (e) => { const l = []; V.forEach((v, i) => { const z = e.cerca(v); if (z.d <= tol) l.push({ t: z.t, v: i }); }); return l; };
  for (const e of E.values()) {
    const cortes = cortar(e), lejos = (t) => !cortes.some((c) => { const d = Math.abs(c.t - t); return Math.min(d, e.cierra ? Math.abs(e.T - d) : d) < (e.junto ?? 0); });
    for (const t of e.hitos.filter(lejos)) vert(e.en(t));
  }
  const pares2 = pares.map(([a, b]) => { const de = (n) => regs.find((r) => r.n === n), c = (r) => { const b0 = caja(r.els.flatMap((e) => Array.from({ length: 65 }, (_, i) => E.get(e).en((i * E.get(e).T) / 64)))); return { x: (b0.x0 + b0.x1) / 2, y: (b0.y0 + b0.y1) / 2 }; }, A = c(de(a)), B = c(de(b)); return { a, b, A: de(a), B: de(b), t: { x: A.x - B.x, y: A.y - B.y } }; });
  for (const p of pares2) for (const [de, a, s] of [[p.A, p.B, -1], [p.B, p.A, 1]]) for (const e of de.els) for (const c of cortar(E.get(e))) { const q = { x: V[c.v].x + s * p.t.x, y: V[c.v].y + s * p.t.y }; if (a.els.some((o) => E.get(o).cerca(q).d <= tol)) vert(q); }

  const nomV = (i) => V[i].n ?? `(${num(V[i].x)}; ${num(V[i].y)})`;
  { const b = [...new Set([...rectas].flatMap((e) => E.get(e).ends.map((p) => vert(P(p)))))]; b.forEach((i, k) => b.slice(0, k).forEach((j) => { if (dist(V[i], V[j]) < 0.01 * tam) falla(`${nomV(j)} y ${nomV(i)} casi coinciden, pero no se tocan. Únelos.`); })); }

  // --- las curvas: cada elemento, por pedazos; un pedazo que ya está se reutiliza
  const C = [], porEl = new Map(), clave = new Map();
  for (const [id, e] of E) {
    let l = cortar(e).sort((a, b) => a.t - b.t);
    if (e.cierra) { l = l.filter((c, i) => !l.slice(0, i).some((d) => d.v === c.v)); l.push({ t: l[0].t + e.T, v: l[0].v }); } else {
      const [i, j] = e.ends.map((p) => vert(P(p))); if (i === j) falla(`${nom(id)} mide cero o es un arco casi cerrado: revísalo.`);
      l = [{ t: 0, v: i }, ...l.filter((c) => c.v !== i && c.v !== j), { t: e.T, v: j }];
    }
    if (rectas.has(id)) for (const c of l.slice(1, -1)) avisos.push(`El nodo ${nomV(c.v)} cae en medio de la barra ${nom(id)}: quedan unidas ahí.`);
    porEl.set(id, l.slice(1).map((b, i) => {
      const a = l[i], n = e.arma(a.t, b.t).tipo === 'Line' ? 1 : 24, pol = Array.from({ length: n + 1 }, (_, k) => (k === 0 ? V[a.v] : k === n ? V[b.v] : e.en(a.t + ((b.t - a.t) * k) / n))), m = e.en((a.t + b.t) / 2), k = [a.v, b.v].sort((x, y) => x - y).join();
      const ya = (clave.get(k) ?? []).find((c) => dist(C[c].m, m) <= 4 * tol); if (ya !== undefined && rectas.has(id) && rectas.has(C[ya].el)) falla(`La barra ${nom(id)} está dibujada dos veces.`); if (ya !== undefined) return { c: ya, s: C[ya].a === a.v ? 1 : -1 };
      for (const [v, t] of [[a.v, a.t], [b.v, b.t]]) V[v].r = Math.min(V[v].r, e.en(t).r ?? Infinity);
      const c = C.push({ el: id, a: a.v, b: b.v, ta: a.t, tb: b.t, pol, m, L: pol.slice(1).reduce((s, p, q) => s + dist(p, pol[q]), 0), caja: caja(pol), usada: false, ...e.arma(a.t, b.t) }) - 1; clave.set(k, [...(clave.get(k) ?? []), c]); return { c, s: 1 };
    }));
  }

  // En cada extremo, la tangente apunta hacia el interior de la pieza. k: la curvatura, con signo según el lado hacia donde dobla
  const finales = () => {
    const extremos = V.map(() => []);
    C.forEach((c, i) => {
      const e = E.get(c.el);
      for (const fin of [false, true]) {
        const v = fin ? c.b : c.a, p = V[v];
        const q = c.med ? c.med[fin ? 1 : 0] : V[fin ? c.a : c.b];
        const t = fin ? c.tb : c.ta, d = e.tangente ? e.tangente(t) : { x: q.x - p.x, y: q.y - p.y };
        const largo = Math.hypot(d.x, d.y);
        if (!largo) continue;
        const factor = (e.tangente && t === Math.max(c.ta, c.tb) ? -1 : 1) / largo, x = d.x * factor, y = d.y * factor, r = c.tipo === 'Line' ? Infinity : e.en(t).r ?? Infinity;
        extremos[v].push({ c: i, fin, x, y, k: Math.sign(x * (c.pol[fin ? c.pol.length - 2 : 1].y - p.y) - y * (c.pol[fin ? c.pol.length - 2 : 1].x - p.x)) / r });
      }
    });
    return extremos;
  };
  // Índice de curva Gmsh (desde 1) → pieza original. Una curva del dibujo
  // puede requerir varios arcos en .geo. El signo distingue curvas de rectas.
  // uniones: [pieza, pieza, vértice] donde dos se tocan sin quiebre, y al menos una es curva.
  const suaves = () => {
    const piezas = [0], primera = new Map();
    for (const c of C) {
      if (!primera.has(c.el)) primera.set(c.el, c.tipo === 'Line' ? piezas.length : -piezas.length);
      piezas.push(primera.get(c.el));
    }
    // Una unión suave tiene dos tangentes opuestas. Evaluarlas antes de mallar.
    const extremos = finales().map((l) => l.map((p) => ({ ...p, pieza: piezas[p.c + 1] }))), uniones = [];
    extremos.forEach((lista, v) => {
      for (let j = 1; j < lista.length; j++) for (let k = 0; k < j; k++) {
        const a = lista[j], b = lista[k];
        if (a.pieza === b.pieza || (a.pieza > 0 && b.pieza > 0)) continue;
        if (Math.hypot(a.x + b.x, a.y + b.y) > 1e-6) continue;
        uniones.push([a.pieza, b.pieza, v]);
      }
    });
    return { piezas, uniones };
  };
  // --- el sentido: si el modelo usa κ o γ, los elementos de cada línea van en un sentido que sale de la forma, y no de cómo se trazó: así el signo de un momento no depende de por dónde se empezó.
  // Hay uno solo por línea, el mismo para todas las incógnitas y resultados. Un recorrido sigue mientras la línea siga sin quiebre, también a través de un cruce: una rama que sale de un aro no lo parte.
  // sentido.grupos: las líneas de cada problema. Dos que no comparten ninguno no se siguen una a la otra: agregar un problema ajeno no cambia nada.
  // sentido.mas: las que solo aparecen en un resultado, después y aparte: pedir otro resultado no cambia las primeras.
  // Solo cambia el sentido de los elementos, con un signo en el grupo físico. La geometría y la malla quedan iguales: pedir κ no cambia la solución.
  const gira = new Set();
  if (sentido) {
    const puntas = finales(), hechas = new Set(), curvasDe = (els) => [...new Set(els.flatMap((e) => porEl.get(e).map((x) => x.c)))];
    const cruz = (a, b) => a.x * b.y - a.y * b.x;
    for (const grupos of [sentido.grupos, [sentido.mas]]) {
      const de = new Map(); grupos.forEach((els, g) => { for (const c of curvasDe(els)) if (!hechas.has(c)) (de.get(c) ?? de.set(c, new Set()).get(c)).add(g); });
      // la que sigue en cada punta: tangente, y si hay varias, la de la misma curvatura
      const elige = (p, l) => { const s = l.filter((q) => q !== p && [...de.get(p.c)].some((g) => de.get(q.c).has(g)) && Math.hypot(p.x + q.x, p.y + q.y) <= 1e-6), k = s.filter((q) => Math.abs(p.k + q.k) <= 1e-6 * Math.max(Math.abs(p.k), Math.abs(q.k))); return s.length === 1 ? s[0] : k.length === 1 ? k[0] : null; };
      const sigue = new Map(); puntas.forEach((todas) => { const l = todas.filter((p) => de.has(p.c)), m = new Map(l.map((p) => [p, elige(p, l)])); for (const [p, q] of m) if (q && m.get(q) === p) sigue.set(p.c + '|' + p.fin, q); });
      const listas = new Set();
      for (const c0 of [...de.keys()].sort((a, b) => a - b)) {
        if (listas.has(c0)) continue;
        // hacia atrás hasta el comienzo, o hasta dar la vuelta; y de ahí hacia adelante
        let c = c0, inv = false, vuelta = false; for (;;) { const q = sigue.get(c + '|' + inv); if (!q) break; if (q.c === c0) { vuelta = true; break; } c = q.c; inv = !q.fin; }
        if (vuelta) { c = c0; inv = false; }
        const l = []; for (;;) { l.push({ c, inv }); listas.add(c); const q = sigue.get(c + '|' + !inv); if (!q || listas.has(q.c)) break; c = q.c; inv = q.fin; }
        const pol = l.flatMap((y) => (y.inv ? [...C[y.c].pol].reverse() : C[y.c].pol)), a = pol[0], z = pol.at(-1), dx = z.x - a.x, dy = z.y - a.y, lejos = Math.hypot(dx, dy);
        const area2 = pol.reduce((s, p, k) => (k ? s + cruz({ x: pol[k - 1].x - a.x, y: pol[k - 1].y - a.y }, { x: p.x - a.x, y: p.y - a.y }) : s), 0), b = caja(pol), grande = Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
        // un aro, como las agujas del reloj; lo abierto, de izquierda a derecha, y si no avanza, de abajo hacia arriba
        let al = lejos <= 4 * tol ? (Math.abs(area2) > 1e-6 * grande * grande ? area2 > 0 : null) : Math.abs(dx) > 1e-6 * lejos ? dx < 0 : dy < 0;
        if (al === null) { const y = l.reduce((p, q) => (C[q.c].m.x - C[p.c].m.x || C[q.c].m.y - C[p.c].m.y) < 0 ? q : p), o = C[y.c], ex = o.pol.at(-1).x - o.pol[0].x, ey = o.pol.at(-1).y - o.pol[0].y; al = (Math.abs(ex) > 1e-6 * Math.hypot(ex, ey) ? ex < 0 : ey < 0) !== y.inv; } // un ocho: no tiene un lado de afuera
        for (const y of l) if (y.inv !== al) gira.add(y.c);
      }
      for (const c of de.keys()) hechas.add(c);
    }
  }

  // --- cruces: después de partir, dos curvas solo pueden tocarse en un vértice
  const cruza = (a, b) => { for (let i = 1; i < a.pol.length; i++) for (let j = 1; j < b.pol.length; j++) {
    const [p, q, r, s] = [a.pol[i - 1], a.pol[i], b.pol[j - 1], b.pol[j]], A = lado(r, s, p), B = lado(r, s, q);
    if (A * B < 0 && lado(p, q, r) * lado(p, q, s) < 0) { const f = A / (A - B), x = { x: p.x + f * (q.x - p.x), y: p.y + f * (q.y - p.y) }; if (![a.a, a.b].some((v) => [b.a, b.b].includes(v) && dist(V[v], x) < 1e-3 * tam)) return x; }
  } return null; };
  const cruces = []; C.forEach((a, i) => { for (let j = 0; j < i; j++) { const b = C[j]; if (a.caja.x0 <= b.caja.x1 && b.caja.x0 <= a.caja.x1 && a.caja.y0 <= b.caja.y1 && b.caja.y0 <= a.caja.y1 && cruza(a, b)) cruces.push([b, a]); } });
  if (cruces.length && hs.length) falla(`${nom(cruces[0][0].el)} y ${nom(cruces[0][1].el)} se cruzan sin un punto en común. Dos regiones vecinas comparten el borde, y ninguna se encima en otra: recorta los que sobran.`);
  for (const [a, b] of cruces.slice(0, 4)) avisos.push(`Las barras ${nom(a.el)} y ${nom(b.el)} se cruzan sin un nodo: ahí no quedan unidas.`);

  // --- las superficies: cada lazo de afuera con sus agujeros
  const S = [], enS = (s, q) => s.lz.reduce((c, l) => c !== adentro(l.pol, q), false);
  for (const [h, lz] of lazos) {
    const ls = lz.map((l) => { const ps = l.ed.flatMap((e) => { const p = porEl.get(e.id); return e.fwd ? p : [...p].reverse().map((x) => ({ c: x.c, s: -x.s })); }), pol = ps.flatMap(({ c, s }) => (s > 0 ? C[c].pol.slice(0, -1) : [...C[c].pol].reverse().slice(0, -1))); return { ps, pol, A: Math.abs(area(pol)) }; }).sort((a, b) => b.A - a.A);
    ls.forEach((l, i) => { // un punto apenas adentro del lazo
      for (let j = 0; j < l.pol.length && !l.q; j++) { const a = l.pol[j], b = l.pol[(j + 1) % l.pol.length], L = dist(a, b); if (L < 4 * tol) continue; for (const s of [1, -1]) { const q = { x: (a.x + b.x) / 2 - (s * 2 * tol * (b.y - a.y)) / L, y: (a.y + b.y) / 2 + (s * 2 * tol * (b.x - a.x)) / L }; if (adentro(l.pol, q)) { l.q = q; break; } } }
      if (!l.q) falla(`«${nomH(h)}» tiene un borde demasiado angosto (${l.ps.map((x) => nom(C[x.c].el)).slice(0, 4).join(', ')}).`);
      const en = ls.slice(0, i).filter((o) => adentro(o.pol, l.q)); l.hondo = en.length; l.padre = en.at(-1);
    });
    for (const l of ls) if (l.hondo % 2 === 0) l.s = S.push({ h, lz: [l], A: l.A }) - 1; else { const s = S[l.padre.s]; s.lz.push(l); s.A -= l.A; }
  }
  S.forEach((s) => s.lz.forEach((l) => l.ps.forEach(({ c }) => { C[c].usada = true; (C[c].S ??= new Set()).add(s); s.Per = (s.Per ?? 0) + C[c].L; })));
  for (const s of S) for (const l of s.lz) for (const { c } of l.ps) { // a cada lado de un borde hay una región o ninguna
    const p = C[c].pol, i = p.length >> 1, a = p[i - 1] ?? p[0], b = p[i] ?? p[1], L = dist(a, b);
    for (const g of [1, -1]) { const q = { x: (a.x + b.x) / 2 - (g * 2 * tol * (b.y - a.y)) / L, y: (a.y + b.y) / 2 + (g * 2 * tol * (b.x - a.x)) / L }, en = S.filter((x) => enS(x, q)); if (en.length > 1) { const [x, y] = [...en].sort((m, n) => n.A - m.A); falla(`«${nomH(x.h)}» y «${nomH(y.h)}» se enciman. Si «${nomH(y.h)}» va dentro de «${nomH(x.h)}», vuelve a hacer el relleno de «${nomH(x.h)}» con el contorno de «${nomH(y.h)}» como agujero.`); } }
  }

  // --- puntos y líneas que quedan dentro de una región: la malla tiene que pasar por ellos
  const dentroS = [];
  C.forEach((c, i) => { if (c.usada) return; if (!S.length) return; const p = c.pol, a = p[(p.length - 1) >> 1], b = p[((p.length - 1) >> 1) + 1] ?? p[0], q = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, s = S.findIndex((x) => enS(x, q)); if (s < 0) falla(`«${regs.find((r) => r.dim === 1 && r.els.includes(c.el))?.n ?? nom(c.el)}» no está en el borde ni dentro de ninguna región del modelo.`); c.S = new Set([S[s]]); dentroS.push(`Curve{${i + 1}} In Surface{${s + 1}};`); });
  const usados = new Set(C.flatMap((c) => [c.a, c.b]));
  for (const r of puntos) { const q = P(r.els[0]); if (r.v !== undefined && usados.has(r.v)) continue; const s = S.findIndex((x) => enS(x, q)); if (s < 0) falla(`El punto «${r.n}» queda fuera de las regiones del modelo.`); if (r.v !== undefined) { V[r.v].S = S[s]; dentroS.push(`Point{${r.v + 1}} In Surface{${s + 1}}; // ${ascii(r.n)}`); } }

  // --- un hueco muy angosto entre dos partes casi seguro es un error del dibujo
  if (S.length > 1) for (const [i, v] of V.entries()) { const c = C.find((x) => { if (x.a === i || x.b === i || !x.usada || !usados.has(i)) return false; const z = x.pol.slice(1).map((p, k) => enSeg(x.pol[k], p, v)).reduce((a, b) => (b.d < a.d ? b : a)); if (z.d <= tol || z.d > 2e-3 * tam) return false; const q = { x: (v.x + z.x) / 2, y: (v.y + z.y) / 2 }; return !S.some((s) => enS(s, q)); }); if (c) { avisos.push(`Hay un hueco muy angosto entre ${v.n ?? `(${num(v.x)}; ${num(v.y)})`} y ${nom(c.el)}: si las dos regiones se tocan, une sus puntos.`); break; } }

  // --- el tamaño de los elementos, en cada región: unos 40 en su diagonal y al menos dos en lo angosto; si pasan de unos 30 000, más grandes
  for (const s of S) { s.d = diag(caja(s.lz[0].pol)); s.t = Math.min(s.d / 40, s.A / (2 * s.Per)); }
  const cuenta = S.reduce((n, s) => n + s.A / (0.43 * s.t ** 2), 0), F = cuenta > 30000 ? Math.sqrt(cuenta / 30000) : 1;
  for (const s of S) { s.t *= F; if ((2 * s.A) / s.Per / s.t < 1.5) avisos.push(`«${nomH(s.h)}» es muy angosta para su largo: revisa en ONELAB que haya al menos dos elementos en lo angosto.`); }
  const h = V.map(() => tam / 40); V.forEach((v, i) => { const t = [...(v.S ? [v.S] : []), ...C.filter((c) => c.a === i || c.b === i).flatMap((c) => [...(c.S ?? [])])].map((s) => s.t); if (t.length) h[i] = Math.min(...t); });

  // --- bordes periódicos: los dos lados con los mismos nodos
  const copia = new Map(); // curva de un borde periódico → la original: Gmsh le copia sus nodos
  const per = pares2.map(({ a, b, A, B, t }) => { const l = [], de = (r) => [...new Set(r.els.flatMap((e) => porEl.get(e).map((x) => x.c)))], bs = de(B); for (const i of de(A)) { const c = C[i], en = (v) => ({ x: V[v].x - t.x, y: V[v].y - t.y }), m = { x: c.m.x - t.x, y: c.m.y - t.y }, j = bs.find((k) => dist(C[k].m, m) <= 8 * tol && [C[k].a, C[k].b].some((v) => dist(V[v], en(c.a)) <= 4 * tol)); if (j === undefined) falla(`«${a}» y «${b}» no son iguales: en un borde periódico, uno es la copia del otro corrida, sin girar.`); copia.set(i, j); l.push([i + 1, (dist(V[C[j].a], en(c.a)) <= 4 * tol ? 1 : -1) * (j + 1)]); } if (l.length !== bs.length) falla(`«${a}» y «${b}» no son iguales: en un borde periódico, uno es la copia del otro corrida, sin girar.`); return `Periodic Curve {${l.map((x) => x[0]).join(', ')}} = {${l.map((x) => x[1]).join(', ')}} Translate {${num(t.x * aM)}, ${num(t.y * aM)}, 0};`; });

  // --- los números de cada parte: un pedazo que está en dos partes lleva uno solo, porque Gmsh lo escribiría dos veces en la malla
  const datos = new Map(), fis = []; let nPt = 5000;
  const atomos = (dim, piezas, base) => { const m = new Map(); for (const r of regs.filter((x) => x.dim === dim)) for (const i of piezas(r)) { if (!m.has(i)) m.set(i, new Set()); m.get(i).add(r.n); } const g = new Map(); for (const [i, ns] of m) { const k = [...ns].join('\n'); if (!g.has(k)) g.set(k, { ns, l: [] }); g.get(k).l.push(i); } let t = base; for (const { ns, l } of g.values()) { t++; fis.push(`Physical ${dim === 2 ? 'Surface' : 'Curve'}("${ascii([...ns].join(' + '))}", ${t}) = {${l.map((i) => (dim === 1 && gira.has(i) ? -1 : 1) * (i + 1)).join(', ')}};`); for (const n of ns) { if (!datos.has(n)) datos.set(n, { id: [], pts: [] }); datos.get(n).id.push(t); } } };
  atomos(2, (r) => S.flatMap((s, i) => (r.els.includes(s.h) ? [i] : [])), 0); atomos(1, (r) => new Set(r.els.flatMap((e) => porEl.get(e).map((x) => x.c))), 1000);
  const co = (p) => [p.x - O.x, p.y - O.y].map((v) => (Math.abs(v) < 1e-9 * tam ? 0 : v * aM)).concat(0);
  for (const r of regs) {
    if (r.dim === 0) { const zonas = new Set(r.v === undefined ? [S.find((s) => enS(s, P(r.els[0]))).h] : [V[r.v].S?.h, ...C.filter((c) => c.a === r.v || c.b === r.v).flatMap((c) => [c.el, ...[...(c.S ?? [])].map((s) => s.h)])]); // las líneas y los rellenos donde está
      const t = ++nPt, i = puntos.find((x) => x !== r && x.v !== undefined && x.v === r.v && datos.has(x.n)); datos.set(r.n, i ? { ...datos.get(i.n) } : { id: [t], zonas, pts: r.v === undefined ? [] : [r.v], xyz: co(r.v === undefined ? P(r.els[0]) : V[r.v]) }); if (!i && r.v !== undefined) fis.push(`Physical Point("${ascii(r.n)}", ${t}) = {${r.v + 1}};`); continue; }
    const cu = r.dim === 1 ? r.els.flatMap((e) => porEl.get(e).map((x) => x.c)) : S.filter((s) => r.els.includes(s.h)).flatMap((s) => s.lz.flatMap((l) => l.ps.map((x) => x.c)));
    datos.get(r.n).pts = [...new Set(cu.flatMap((c) => [C[c].a, C[c].b]))];
    datos.get(r.n).curvas = r.dim === 1 ? cu : [];
    datos.get(r.n).trozos = r.dim === 1 ? cu.map((c) => [C[c].a, C[c].b]) : S.filter((s) => r.els.includes(s.h)).map((s) => [...s.lz.flatMap((l) => l.ps.flatMap((x) => [C[x.c].a, C[x.c].b])), ...C.flatMap((c) => (!c.usada && c.S?.has(s) ? [c.a, c.b] : [])), ...V.flatMap((v, i) => (v.S === s ? [i] : []))]);
    if (r.aro) { // el aro del infinito: dos círculos con el mismo centro
      const lz = lazos.get(r.els[0]), ci = r.els.length === 1 && lz.length === 2 && lz.every((l) => l.ed.every((e) => (doc.circles[e.id] ?? doc.arcs[e.id]))) ? lz.map((l) => l.ed.map((e) => doc.circles[e.id] ?? doc.arcs[e.id])) : null;
      if (!ci || ci.some((l) => l.some((c) => dist(P(c.c), P(ci[0][0].c)) > tol || Math.abs(c.r - l[0].r) > tol))) falla(`«${r.n}» lleva un relleno entre dos círculos con el mismo centro.`);
      Object.assign(datos.get(r.n), { centro: co(P(ci[0][0].c)), radios: ci.map((l) => l[0].r * aM).sort((a, b) => a - b) });
    }
  }

  // Esquinas de afuera que entran en el material de unas regiones: ahí el esfuerzo no tiene un valor (crece al afinar la malla)
  const entrantes = (ns) => { const de = new Set(regs.filter((r) => r.dim === 2 && ns.includes(r.n)).flatMap((r) => r.els)), out = new Set();
    for (const s of S) if (de.has(s.h)) s.lz.forEach((l, k) => { const g0 = Math.sign(area(l.pol)) * (k ? -1 : 1), Q = l.pol; Q.forEach((p, j) => { const a = Q[(j + Q.length - 1) % Q.length], b = Q[(j + 1) % Q.length], g = Math.atan2(lado(a, p, b), (p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)) * g0; if (g >= -0.35) return; const v = V.findIndex((x) => dist(x, p) <= tol); if (v >= 0 && C.every((c) => (c.a !== v && c.b !== v) || !c.usada || c.S.size === 1)) out.add(v); }); });
    return [...out].map((v) => V[v].n ?? co(V[v]).slice(0, 2).map((x) => num(Number((x * 1000).toPrecision(6)))).join('; ') + ' mm'); };

  // Un borde copia y su original llevan la misma malla. Si uno es una barra de un solo elemento, el otro también.
  const original = (c) => { const ya = new Set(); while (copia.has(c) && !ya.has(c)) { ya.add(c); c = copia.get(c); } return c; };
  const suelta = (c) => una.has(c.el) && ![...(c.S ?? [])].some((s) => placas.get(c.el)?.has(s.h)); // nada la sostiene de lado
  const conBarra = new Set(C.flatMap((c, i) => (suelta(c) ? [original(i)] : []))), sola = (i) => (suelta(C[i]) ? 'suya' : conBarra.has(original(i)) ? 'pareja' : null);
  const { instrucciones, estimacion, trozos } = mallado(doc, reglas, { C, V, S, porEl, h, aM, original, sola, co });

  // --- .geo
  const pts = V.map((v, i) => `Point(${i + 1}) = {${co(v).map(num).join(', ')}, ${v.r < Infinity ? `Min(${num(h[i] * aM)}*f, ${num(TAU * v.r * aM)}/n)` : `${num(h[i] * aM)}*f`}};${v.n ? ' // ' + ascii(v.n) : ''}`);
  const otro = (p) => pts.push(`Point(${pts.length + 1}) = {${co(p).map(num).join(', ')}, 1};`), cen = new Map(), centro = (c) => { const k = co(c).join(); if (!cen.has(k)) cen.set(k, otro(c)); return cen.get(k); };
  const curv = C.map((c, i) => `${c.tipo}(${i + 1}) = {${[c.a + 1, ...(c.c ? [centro(c.c)] : []), ...(c.may ? [centro(c.may)] : []), ...(c.med ?? []).map(otro), c.b + 1].join(', ')}}; // ${ascii(nom(c.el))}`);
  let nl = 0; const sup = S.flatMap((s, i) => { const ids = s.lz.map((l) => { nl++; return [nl, `Curve Loop(${nl}) = {${l.ps.map((x) => x.s * (x.c + 1)).join(', ')}};`]; }); return [...ids.map((x) => x[1]), `Plane Surface(${i + 1}) = {${ids.map((x) => x[0]).join(', ')}}; // ${ascii(nomH(s.h))}`]; });
  const solos = C.flatMap((c, i) => (sola(i) ? [i + 1] : []));
  // Si toda la malla es una vertical, GetDP la toma como un problema en x, no encuentra ningún punto en ella y S.T(B) da 0 sin avisar: un punto suelto la deja en el plano
  const xs = V.map((v) => num(co(v)[0])), vertical = !S.length && C.every((c) => c.tipo === 'Line') && xs.every((x) => x === xs[0]);
  if (vertical) { const p = co(V[0]), q = Math.max(...V.map((v) => Math.abs(co(v)[1] - p[1]))) / 1000; pts.push(`Point(${pts.length + 1}) = {${num(p[0] + q)}, ${num(p[1])}, 0, 1}; // ${K('auxiliar: con una sola línea vertical, GetDP no encuentra los puntos')}`); fis.push(`Physical Point(9999) = {${pts.length}};`); }
  const geo = [`// ${nombre}: ${K('hecho desde el dibujo de A-CAD')}. ${K('Medidas en metros, desde el origen del modelo. Para cambiar la forma, cambia el dibujo y vuelve a exportar.')}`,
    'DefineConstant[', `  f = {1, Name "${K('Malla')}/1 ${K('Tamaño de los elementos: 0.5 es la mitad')}"},`, `  n = {60, Name "${K('Malla')}/2 ${K('Elementos por vuelta en los arcos')}"}`, '];',
    ...pts, ...curv, ...sup, ...dentroS, ...per, ...instrucciones, ...(solos.length ? [`Transfinite Curve {${solos.join(', ')}} = 2; // ${K('una barra es un solo elemento')}`] : []), 'Mesh.ElementOrder = 1; // ' + K('lados rectos; el segundo grado lo pone GetDP'), ...fis, ''].join('\n');
  const { piezas, uniones: tangencias } = suaves(), uniones = tangencias.map(([a, b, v]) => [a, b, ...co(V[v]).slice(0, 2).map((t) => Math.fround(Number(num(t)) * 1000))]); // mismas coordenadas que en .geo, en mm Float32 como en el mapa
  // ¿Está toda la línea en el borde o adentro de esos rellenos?
  const dentro = (lin, zonas) => lin.every((e) => porEl.get(e).every(({ c }) => S.some((s) => zonas.includes(s.h) && (C[c].S?.has(s) || s.lz.some((l) => l.ps.some((x) => x.c === c))))));
  // Puntos de unas líneas, como los ve GetDP (en m, desde el origen), y su dirección. En sitios sin simetría: en el medio o en un extremo, un factor como y^2 puede valer 0
  const muestras = (els) => els.flatMap((id) => porEl.get(id).flatMap(({ c }) => {
    const { a, b, tipo, ta, tb } = C[c], e = E.get(C[c].el), de = (p, q, m) => { const L = Math.hypot(q.x - p.x, q.y - p.y); return { p: [...co(m), 0].slice(0, 3).map(Number), t: [(q.x - p.x) / L, (q.y - p.y) / L, 0] }; };
    return [0.0731, 0.2893, 0.4519, 0.6637, 0.8971].map((f) => { if (tipo === 'Line') return de(V[a], V[b], { x: V[a].x + f * (V[b].x - V[a].x), y: V[a].y + f * (V[b].y - V[a].y) }); const t = ta + f * (tb - ta), h = 1e-5 * (tb - ta); return de(e.en(t - h), e.en(t + h), e.en(t)); });
  }));
  return { geo, dentro, muestras, estimacion, trozos, piezas, uniones, datos, avisos, tam, V, co, curvas: C, nomV, entrantes, traslado: (a, b) => { const p = pares2.find((x) => x.a === a && x.b === b); return [p.t.x * aM, p.t.y * aM, 0]; }, toca: (p) => V.some((v, i) => usados.has(i) && dist(v, p) <= tol), porEl };
}

// Tamaños objetivo en metros. En un vértice compartido gana el menor.
// Las divisiones son exactas y se aplican a cada línea del grupo.
function mallado(doc, reglas, { C, V, S, porEl, h, aM, original, sola, co }) {
  const instrucciones = [], tamanos = new Map(), cortes = new Map(), campos = [];
  const tamano = (v, l) => tamanos.set(v, Math.min(l, tamanos.get(v) ?? Infinity));
  for (const { zona, longitud, divisiones } of reglas ?? []) {
    const parte = parteDe(doc, zona);
    if (!parte) falla(`No se reconoce «${zona}» en Mesh.`);
    if (divisiones && parte.dim !== 1) falla('Divisions solo se aplica a líneas.');
    for (const id of parte.els) {
      if (!parte.dim) {
        // También admite puntos de consulta que no son vértices de Gmsh.
        const [x, y] = co(doc.pts[id]), k = campos.length + 1;
        campos.push(k);
        instrucciones.push(`Field[${k}] = MathEval;`, `Field[${k}].F = "${num(longitud)}+0.25*Sqrt((x-(${num(x)}))^2+(y-(${num(y)}))^2)";`);
        continue;
      }
      const curvas = parte.dim === 1 ? porEl.get(id) : S.filter(s => s.h === id).flatMap(s => s.lz.flatMap(l => l.ps));
      if (!curvas?.length) falla(`«${zona}» no pertenece a la geometría del modelo.`);
      if (divisiones && curvas.length !== 1) falla('Para usar Divisions elige una línea sin cortes interiores.');
      for (const { c } of curvas) {
        const { L } = C[c], barra = sola(c);
        if (barra && (divisiones > 1 || longitud < L * aM * (1 - 1e-10)))
          falla(barra === 'suya' ? `«${zona}» solo resiste esfuerzo axial. Al dividir la barra, los nodos intermedios quedarían sueltos de lado. Usa un solo elemento.`
            : `«${zona}» es parte de un borde periódico, y su pareja es una barra que solo resiste esfuerzo axial: los dos llevan un solo elemento.`);
        if (divisiones) {
          const o = original(c);
          if (cortes.has(c) && cortes.get(c) !== divisiones) falla('Una línea tiene dos cantidades de divisiones distintas.');
          if (cortes.has(o) && cortes.get(o) !== divisiones) falla(`«${zona}» es parte de un borde periódico: lleva las mismas divisiones que su pareja, ${cortes.get(o)} y no ${divisiones}.`);
          cortes.set(o, divisiones);
        } else for (const q of [C[c], C[original(c)]]) { tamano(q.a, longitud); tamano(q.b, longitud); }
      }
    }
  }
  if (campos.length) instrucciones.push(`Field[${campos.length + 1}] = Min;`, `Field[${campos.length + 1}].FieldsList = {${campos.join(', ')}};`, `Background Field = ${campos.length + 1};`);
  for (const [v, l] of tamanos) {
    const medida = V[v].r < Infinity ? `Min(${num(l)}, ${num(TAU * V[v].r * aM)}/n)` : num(l);
    instrucciones.push(`MeshSize {${v + 1}} = ${medida};`);
  }
  for (const [c, n] of cortes) instrucciones.push(`Transfinite Curve {${c + 1}} = ${n + 1};`);
  // El tamaño varía a lo largo de cada curva. Incluir el límite por radio
  // que se escribió en el .geo, también cuando no hay Mesh explícito.
  const talla = v => Math.min(tamanos.get(v) ?? h[v] * aM, TAU * V[v].r * aM / 60);
  const tramos = C.map(({ a, b, L }, i) => {
    const longitud = L * aM, n = sola(i) ? 1 : cortes.get(original(i));
    if (n) return { longitud, cantidad: n, peso: Math.sqrt(n * longitud) };
    const x = talla(a), y = talla(b);
    // Integrales de 1/h y de 1/√h con h lineal entre extremos.
    const densidad = x === y ? 1 / x : Math.log1p((y - x) / x) / (y - x);
    return { longitud, cantidad: Math.ceil(longitud * densidad), peso: 2 * longitud / (Math.sqrt(x) + Math.sqrt(y)) };
  });
  let total = tramos.reduce((n, t) => n + t.cantidad, 0);
  for (const s of S) {
    // Media de orden -1/2 sobre el perímetro. Un borde corto y muy
    // refinado influye localmente sin imponer su tamaño en toda el área.
    let peso = 0, perimetro = 0;
    for (const lazo of s.lz) for (const { c } of lazo.ps) {
      peso += tramos[c].peso;
      perimetro += tramos[c].longitud;
    }
    total += 2.31 * s.A * aM ** 2 * (peso / perimetro) ** 4;
  }
  return { instrucciones, estimacion: Math.ceil(total), trozos: tramos.reduce((n, t, i) => n + (C[i].usada ? 0 : t.cantidad), 0) };
}
