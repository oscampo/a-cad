// Los mapas de GetDP: del texto .pos (formato 4.2 de Gmsh) a una forma compacta que se guarda en el .acad, y de vuelta. Sin DOM: lo usan el worker y la gráfica.
// Un vértice es un nodo dentro de una región: entre dos materiales el esfuerzo salta, y ahí hay dos vértices en el mismo lugar.
const ESQ = { 15: 1, 1: 2, 8: 3, 26: 4, 27: 5, 28: 6, 2: 3, 9: 6, 3: 4, 10: 9, 16: 8 }; // nodos de cada tipo de elemento de Gmsh
const PLANO = { 2: [[0, 1, 2]], 9: [[0, 1, 2]], 3: [[0, 1, 2], [0, 2, 3]], 10: [[0, 1, 2], [0, 2, 3]], 16: [[0, 1, 2], [0, 2, 3]] }; // y sus triángulos

// { nc, elems: [{ reg, tipo, xy: [[x, y]…], v: [[…]…] }] } con los valores del último paso
export function leePos(s) {
  const T = s.split(/\s+/), en = (k) => { const i = T.indexOf(k); if (i < 0) throw Error('Mapa de GetDP sin ' + k); return i + 1; };
  const P = new Map(), E = new Map();
  let i = en('$Nodes'), nb = +T[i]; i += 4;
  while (nb--) { const c = +T[i + 3]; i += 4; for (let k = 0; k < c; k++) P.set(T[i + k], [+T[i + c + 3 * k], +T[i + c + 3 * k + 1]]); i += 4 * c; }
  i = en('$Elements'); nb = +T[i]; i += 4;
  while (nb--) {
    const reg = T[i] + '/' + T[i + 1], tipo = +T[i + 2], c = +T[i + 3], n = ESQ[tipo]; i += 4;
    if (!n) throw Error('Mapa de GetDP con un elemento que no conozco: ' + tipo);
    for (let k = 0; k < c; k++, i += 1 + n) E.set(T[i], { reg, tipo, tag: T[i], xy: T.slice(i + 1, i + 1 + n).map((q) => P.get(q)) });
  }
  const q = s.slice(s.lastIndexOf('$ElementNodeData')).split('\n');
  let l = 2 + Number(q[1]); l += 1 + Number(q[l]);
  const nc = Number(q[l + 2]); l += 1 + Number(q[l]);
  const U = q.slice(l).join(' ').trim().split(/\s+/), elems = [];
  let u = 4, b = +U[0];
  while (b--) {
    const m = +U[u + 1], c = +U[u + 2], tags = U.slice(u + 3, u + 3 + c); u += 3 + c;
    for (const t of tags) { elems.push({ ...E.get(t), v: Array.from({ length: m }, (_, j) => Array.from({ length: nc }, (_, k) => +U[u + j * nc + k])) }); u += m * nc; }
  }
  return { nc, elems };
}

// Lo mismo desde una tabla de GetDP, con las líneas subdivididas (Depth): «1 elemento  x y z  x y z  0 0 0  valores en cada extremo». curva: de qué curva es cada elemento de la malla.
export function leeTabla(s, curva) {
  const elems = [], van = new Map(); let nc = 1;
  for (const f of s.split('\n')) { const c = f.trim().split(/\s+/); if (c.length < 13 || c[0] !== '1') continue; const v = c.slice(11).map(Number), k = van.get(c[1]) ?? 0; van.set(c[1], k + 1); nc = v.length / 2; elems.push({ reg: '1/' + curva.get(c[1]), tipo: 1, el: c[1], tag: c[1] + ':' + k, xy: [[+c[2], +c[3]], [+c[5], +c[6]]], v: [v.slice(0, nc), v.slice(nc)] }); }
  return { nc, elems };
}

// El pico de una curva suele caer entre dos muestras: se le agrega un punto ahí, para que el dibujo llegue hasta lo que dan max( ) y min( ).
// Todas las tablas parten igual cada elemento: la deformada de un mapa se lee en los mismos puntos que su color.
const lagrange = (f, k, m, t) => { let r = 0; for (let i = k; i <= k + m; i++) { let w = f[i]; for (let j = k; j <= k + m; j++) if (j !== i) w *= (t - j) / (i - j); r += w; } return r; };
const GANA = 1e-6; // lo que un pico debe sobresalir, frente al mayor valor del campo
function curvaEn(f, j) { // entre las muestras j y j+1: el polinomio de grado 4 por las 5 más cercanas, y dos de grado 3 para saber si la curva es suave ahí
  const n = f.length - 1, k = Math.max(0, Math.min(n - 4, j - 1)), g = (t) => lagrange(f, k, 4, t), duda = (t) => Math.max(...[k, k + 1].map((q) => Math.abs(lagrange(f, q, 3, t) - g(t))));
  return { g, duda };
}
export function conPicos(tablas) {
  const elementos = new Map();
  tablas.forEach((T, q) => { T.elems.forEach((e) => { if (!elementos.has(e.el)) elementos.set(e.el, new Map()); const m = elementos.get(e.el); if (!m.has(q)) m.set(q, []); m.get(q).push(e); }); });
  const tope = tablas.map((T) => Array.from({ length: T.nc }, (_, c) => T.elems.reduce((m, e) => Math.max(m, Math.abs(e.v[0][c]), Math.abs(e.v[1][c])), 0)));
  for (const porTabla of elementos.values()) {
    const L = [...porTabla.values()], n = L[0].length, igual = (a, b) => a[0] === b[0] && a[1] === b[1];
    if (n < 4 || L.some((l) => l.length !== n || l.some((e, k) => !igual(e.xy[0], L[0][k].xy[0]) || (k && !igual(e.xy[0], l[k - 1].xy[1]))))) continue;
    const S = [...porTabla].flatMap(([q, l]) => tope[q].map((m, c) => ({ m, f: [l[0].v[0][c], ...l.map((e) => e.v[1][c])] }))), nuevos = Array.from({ length: n }, () => []);
    for (const { m, f } of S) for (let j = 0; j < n; j++) {
      const { g, duda } = curvaEn(f, j), d = (t) => g(t + 1e-4) - g(t - 1e-4), signo = Math.sign(d(j));
      if (!signo || signo * d(j + 1) >= 0) continue;
      let a = j, b = j + 1; for (let k = 0; k < 40; k++) { const t = (a + b) / 2; if (signo * d(t) > 0) a = t; else b = t; }
      const gana = signo * (g(a) - (signo > 0 ? Math.max : Math.min)(f[j], f[j + 1]));
      if (gana > GANA * m && duda(a) < 0.1 * gana && !nuevos[j].some((t) => Math.abs(t - a) < 1e-3)) nuevos[j].push(a);
    }
    for (const [q, l] of porTabla) l.forEach((e, j) => {
      if (!nuevos[j].length) return;
      const fs = e.v[0].map((_, c) => [l[0].v[0][c], ...l.map((x) => x.v[1][c])]), en = nuevos[j].sort((a, b) => a - b).map((t) => ({ xy: e.xy[0].map((x, i) => x + (t - j) * (e.xy[1][i] - x)), v: fs.map((f) => { const { g, duda } = curvaEn(f, j), recta = f[j] + (t - j) * (f[j + 1] - f[j]), y = g(t); return duda(t) <= 0.1 * Math.abs(y - recta) ? y : recta; }) })); // en una esquina, como abs(M), la curva no es de fiar: queda la recta
      const P = [{ xy: e.xy[0], v: e.v[0] }, ...en, { xy: e.xy[1], v: e.v[1] }];
      e.partes = P.slice(1).map((b, k) => ({ ...e, tag: `${e.tag}.${k}`, xy: [P[k].xy, b.xy], v: [P[k].v, b.v] }));
    });
  }
  const r = tablas.map((T) => ({ ...T, elems: T.elems.flatMap((e) => e.partes ?? [e]) }));
  return r.some((T) => T.elems.length > SOBRAN) ? sinSobrantes(r, tope) : r;
}
// En una malla fina casi todos los puntos caen en la recta entre sus vecinos: se quitan los que nadie echaría de menos, los mismos en todas las tablas, y los picos se quedan.
const SOBRAN = 2000, CERCA = 1e-5;
function sinSobrantes(tablas, tope) {
  const grupos = new Map();
  tablas.forEach((T, q) => T.elems.forEach((e) => { if (!grupos.has(e.el)) grupos.set(e.el, new Map()); const m = grupos.get(e.el); if (!m.has(q)) m.set(q, []); m.get(q).push(e); }));
  const sale = tablas.map(() => []);
  for (const m of grupos.values()) {
    const L = [...m], n = L[0][1].length;
    if (L.some(([, l]) => l.length !== n || l.some((e, k) => e.xy[1][0] !== L[0][1][k].xy[1][0] || e.xy[1][1] !== L[0][1][k].xy[1][1]))) { for (const [q, l] of L) sale[q].push(...l); continue; }
    const P = [L[0][1][0].xy[0], ...L[0][1].map((e) => e.xy[1])], t = P.map((p) => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]));
    const F = L.flatMap(([q, l]) => tope[q].map((M, c) => ({ M, f: [l[0].v[0][c], ...l.map((e) => e.v[1][c])] })));
    const pico = (k) => F.some(({ M, f }) => (f[k] - f[k - 1]) * (f[k + 1] - f[k]) < 0 && Math.min(Math.abs(f[k] - f[k - 1]), Math.abs(f[k + 1] - f[k])) > 1e-9 * M);
    const cabe = (a, b) => { for (let k = a + 1; k < b; k++) { const w = (t[k] - t[a]) / (t[b] - t[a]); if (F.some(({ M, f }) => Math.abs(f[a] + w * (f[b] - f[a]) - f[k]) > CERCA * M)) return false; } return true; };
    const queda = [0]; for (let b = 2; b <= n; b++) if (pico(b - 1) || !cabe(queda.at(-1), b)) queda.push(b - 1); queda.push(n);
    for (const [q, l] of L) for (let k = 1; k < queda.length; k++) { const a = l[queda[k - 1]], b = l[queda[k] - 1]; sale[q].push({ ...a, xy: [a.xy[0], b.xy[1]], v: [a.v[0], b.v[1]] }); }
  }
  return tablas.map((T, q) => ({ ...T, elems: sale[q] }));
}

const a64 = (a) => { const b = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const de64 = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
const HUECO = -32768;
export const VERSION_MAPAS = 4; // 4: los picos dentro de un elemento, también en mallas grandes
export const TOPE = 2e6; // letras: un .acad no debe crecer sin fin por una malla muy fina

// lista: [{ i, partes: [texto .pos de cada componente, o lo que devuelve leeTabla], n }] -> { malla, campos: { [i]: … } }. lo y hi son los extremos sin promediar, los mismos que da max( ).
export function empacaMapas(lista, piezas, uniones) {
  const id = new Map(), xy = [], tris = [], lineas = [], entidades = [], ya = new Set(), campos = {};
  const vert = (r, p) => { const k = r + ':' + p[0] + ':' + p[1]; let v = id.get(k); if (v === undefined) { id.set(k, v = xy.length / 2); xy.push(p[0] * 1000, p[1] * 1000); } return v; };
  const crudos = [];
  for (const { i, partes, n } of lista) {
    const comps = [];
    for (const s of partes) {
      const { nc, elems } = typeof s === 'string' ? leePos(s) : s, usa = partes.length > 1 ? 1 : Math.min(n, nc);
      const C = Array.from({ length: usa }, () => ({ s: [], c: [], lo: Infinity, hi: -Infinity }));
      for (const e of elems) {
        const T = PLANO[e.tipo], linea = e.reg.startsWith('1/');
        if (!T && !linea) continue;
        // En una línea el valor pertenece al elemento, incluso si otro de
        // la misma región comparte ese nodo. Las vistas comparten sus tags.
        const V = e.xy.map((p, j) => vert(linea ? e.reg + '/' + e.tag + '/' + j : e.reg, p));
        if (linea) {
          // Gmsh escribe los dos extremos y después los nodos interiores.
          const orden = [V[0], ...V.slice(2), V[1]];
          for (let j = 1; j < orden.length; j++) {
            const a = orden[j - 1], b = orden[j], key = a + ',' + b;
            if (!ya.has(key)) {
              ya.add(key); lineas.push(a, b);
              // El bloque $Elements identifica la curva, no el elemento de malla.
              const curva = Number(e.reg.slice(2));
              entidades.push(piezas?.[curva] ?? curva);
            }
          }
        }
        e.v.forEach((v, j) => C.forEach((q, k) => { q.s[V[j]] = (q.s[V[j]] ?? 0) + v[k]; q.c[V[j]] = (q.c[V[j]] ?? 0) + 1; q.lo = Math.min(q.lo, v[k]); q.hi = Math.max(q.hi, v[k]); }));
        for (const t of T ?? []) { const w = t.map((j) => V[j]), k = w.join(); if (!ya.has(k)) { ya.add(k); tris.push(...w); } }
      }
      comps.push(...C);
    }
    if (comps.length && comps.every((c) => c.lo <= c.hi)) crudos.push([i, comps]);
  }
  const N = xy.length / 2;
  if (!crudos.length) return { campos };
  const Indices = N < 65536 ? Uint16Array : Uint32Array;
  for (const [i, comps] of crudos) campos[i] = comps.map(({ s, c, lo, hi }) => {
    // Un cero de fuerza o desplazamiento debe seguir siendo cero. En las
    // vistas con líneas guardar directamente las muestras, sin cuantizarlas.
    if (lineas.some(j => c[j])) return { lo, hi, real: true, v: a64(Float64Array.from({ length: N }, (_, k) => c[k] ? s[k] / c[k] : NaN)) };
    return { lo, hi, v: a64(Int16Array.from({ length: N }, (_, k) => (c[k] ? Math.round((s[k] / c[k] - lo) / (hi - lo || 1) * 65534) - 32767 : HUECO))) };
  });
  const malla = { n: N, xy: a64(Float32Array.from(xy)), t: a64(Indices.from(tris)) };
  if (lineas.length) {
    malla.lineas = a64(Indices.from(lineas));
    if (uniones?.length) malla.uniones = uniones;
    malla.entidades = a64(Int32Array.from(entidades));
  }
  const r = { malla, campos };
  return JSON.stringify(r).length > TOPE ? { campos: {}, grande: true } : r;
}

export function mallaDe({ malla: m }) {
  const Indices = m.n < 65536 ? Uint16Array : Uint32Array;
  return { n: m.n, uniones: m.uniones, xy: de64(m.xy, Float32Array), t: de64(m.t, Indices), lineas: de64(m.lineas || '', Indices), entidades: de64(m.entidades || '', Int32Array) };
}
export const campoDe = (mapas, i) => mapas.campos[i].map(({ lo, hi, v, real }) => ({ lo, hi, v: real ? de64(v, Float64Array) : Float64Array.from(de64(v, Int16Array), (q) => (q === HUECO ? NaN : lo + (q + 32767) / 65534 * (hi - lo))) }));

// MSH 2.2 de Gmsh, antes del posprocesado. Un .pos puede cubrir solo
// parte del dominio o repetir nodos a cada lado de una discontinuidad.
export function redGmsh(filas, n, m) {
  const N = Number(filas[n + 1]), ids = new Map(), lineas = [], t = [];
  if (N * 8 > TOPE) return null;
  const xy = new Float32Array(2 * N);
  for (let i = 0; i < N; i++) {
    const [id, x, y] = filas[n + 2 + i].trim().split(/\s+/);
    ids.set(id, i);
    xy[2 * i] = 1000 * x;
    xy[2 * i + 1] = 1000 * y;
  }
  for (let i = m + 2; i < m + 2 + Number(filas[m + 1]); i++) {
    const a = filas[i].trim().split(/\s+/);
    if (a[1] === '15') continue;
    const p = a.slice(3 + Number(a[2])).map(id => ids.get(id));
    if (a[1] === '1') lineas.push(...p);
    else if (a[1] === '2') t.push(...p);
    else return null; // no inventar aristas de otros tipos de elementos
  }
  const Indices = N < 65536 ? Uint16Array : Uint32Array;
  if ((xy.byteLength + (t.length + lineas.length) * Indices.BYTES_PER_ELEMENT) * 4 / 3 > TOPE) return null;
  return { n: N, xy: a64(xy), t: a64(Indices.from(t)), lineas: a64(Indices.from(lineas)) };
}
export const AVISO_MALLA = 30000;
