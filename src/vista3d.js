// Dibuja sólidos con WebGL, sin bibliotecas. Un solo lienzo fuera de la página sirve a todas las ventanas: cada una copia su imagen, y así también
// salen en la hoja exportada. Una cámara es { g: giro, a: alza, r: radio que se ve, c: centro }, en radianes y milímetros, con y hacia arriba.
const VS = 'attribute vec3 p,n;uniform mat4 m;uniform mat3 r;varying vec3 w;void main(){w=r*n;gl_Position=m*vec4(p,1.);}';
const FS = 'precision mediump float;varying vec3 w;uniform vec3 c;void main(){vec3 k=normalize(w);if(!gl_FrontFacing)k=-k;float l=.35+.5*max(dot(k,normalize(vec3(.4,.7,.9))),0.)+.2*max(dot(k,normalize(vec3(-.8,-.2,.5))),0.);gl_FragColor=vec4(c*l,1.);}';
// Los trazos (planos, ejes y croquis) son cintas de triángulos con su color: una línea de WebGL no puede ser más gruesa que un píxel
const VT = 'attribute vec3 p;attribute vec4 c;uniform mat4 m;varying vec4 q;void main(){q=c;gl_Position=m*vec4(p,1.);}';
const FT = 'precision mediump float;varying vec4 q;void main(){gl_FragColor=vec4(q.rgb*q.a,q.a);}';
const COLOR = [0.55, 0.68, 0.85], ELEGIDO = [0.98, 0.66, 0.36], LADO = 2048;

// Filas: derecha, arriba y hacia quien mira, en los ejes de la pieza
// R: los tres ejes ya hechos, para mirar de frente una cara en la que la vertical no va hacia y
export function ejesDe({ g, a, R }) { if (R) return R; const x = Math.cos(g), z = Math.sin(g), c = Math.cos(a), e = Math.sin(a); return [[x, 0, -z], [-z * e, c, -x * e], [z * c, e, x * c]]; }
// La cámara que encuadra unos triángulos. Conserva la dirección de la anterior
export function encuadra(tri, { g = 0.72, a = 0.48 } = {}, otros = []) { // otros: más puntos, seguidos
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const v of [tri?.v ?? [], otros]) for (let i = 0; i < v.length; i++) { const x = v[i], j = i % 3; if (x < lo[j]) lo[j] = x; if (x > hi[j]) hi[j] = x; }
  return { g, a, r: +(Math.hypot(...lo.map((x, j) => hi[j] - x)) / 2 * 1.05 || 1).toPrecision(5), c: lo.map((x, j) => +((x + hi[j]) / 2).toPrecision(5)) };
}

// El punto p, en milímetros, visto por la cámara en un cuadro de W × H: [x, y] desde su esquina superior izquierda
export function proyecta(cam, W, H) {
  const R = ejesDe(cam), k = Math.min(W, H) / 2 / cam.r;
  return (p) => { const d = p.map((q, i) => q - cam.c[i]), e = (f) => f[0] * d[0] + f[1] * d[1] + f[2] * d[2]; return [W / 2 + k * e(R[0]), H / 2 - k * e(R[1])]; };
}
// Lo que se dibuja junto a la pieza, listo para pintor3d. px: el grueso, en píxeles de la imagen de W × H
export function trazos(cam, W, H) {
  const p = [], c = [], R = ejesDe(cam), mm = 2 * cam.r / Math.min(W, H), cerca = R[2].map((x) => x * cam.r * 0.004); // un poco hacia quien mira: una línea sobre una cara no titila
  const tri = (col, ...ps) => { for (const q of ps) { p.push(...q); c.push(...col); } };
  const mas = (a, b, k = 1) => a.map((x, i) => x + k * b[i]);
  const t = {
    get p() { return p; }, get c() { return c; },
    cara(col, a, b, d, e) { tri(col, a, b, d, a, d, e); },
    linea(col, px, a, b) {
      const dx = R[0].reduce((s, f, i) => s + f * (b[i] - a[i]), 0), dy = R[1].reduce((s, f, i) => s + f * (b[i] - a[i]), 0), L = Math.hypot(dx, dy); if (L < 1e-9) return;
      const n = R[0].map((f, i) => (-dy * f + dx * R[1][i]) / L * px * mm / 2), A = mas(a, cerca), B = mas(b, cerca);
      t.cara(col, mas(A, n), mas(B, n), mas(B, n, -1), mas(A, n, -1));
    },
    flecha(col, px, a, b, punta) {
      const dx = R[0].reduce((s, f, i) => s + f * (b[i] - a[i]), 0), dy = R[1].reduce((s, f, i) => s + f * (b[i] - a[i]), 0), L = Math.hypot(dx, dy); if (L < punta * mm) return; // de frente no se ve
      const atras = mas(b, a.map((x, i) => x - b[i]), punta * mm / L), n = R[0].map((f, i) => (-dy * f + dx * R[1][i]) / L * punta * mm * 0.32);
      t.linea(col, px, a, atras); tri(col, mas(b, cerca), mas(mas(atras, cerca), n), mas(mas(atras, cerca), n, -1));
    },
  };
  return t;
}
// Las cámaras que miran de frente a cada plano de dibujo
export const deFrente = ({ x, y }) => { const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return { g: Math.abs(n[1]) > 1 - 1e-9 ? 0 : Math.atan2(n[0], n[2]), a: Math.asin(Math.max(-1, Math.min(1, n[1]))), R: [x, y, n] }; };
export const DE_FRENTE = { frontal: { g: 0, a: 0 }, superior: { g: 0, a: Math.PI / 2 }, lateral: { g: Math.PI / 2, a: 0 } };

export function pintor3d({ crear = () => document.createElement('canvas'), alVolver = () => {} } = {}) {
  const lienzo = crear(), subidas = new Map(); let gl, u, pr, pt, um, bt;
  function prepara() {
    gl = lienzo.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) throw Error('Este navegador no da WebGL.');
    subidas.clear();
    const programa = (vs, fs, b) => {
      const q = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(q, h); }
      gl.bindAttribLocation(q, 0, 'p'); gl.bindAttribLocation(q, 1, b); gl.linkProgram(q); return q;
    };
    pr = programa(VS, FS, 'n'); pt = programa(VT, FT, 'c'); um = gl.getUniformLocation(pt, 'm'); bt = [gl.createBuffer(), gl.createBuffer()];
    u = Object.fromEntries(['m', 'r', 'c'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    gl.getExtension('OES_element_index_uint'); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
  }
  lienzo.addEventListener?.('webglcontextlost', (e) => e.preventDefault());
  lienzo.addEventListener?.('webglcontextrestored', () => { prepara(); alVolver(); });
  prepara();
  function usa(tri) {
    let b = subidas.get(tri); const nueva = !b;
    if (nueva) subidas.set(tri, b = [0, 1, 2].map(() => gl.createBuffer()));
    [tri.v, tri.n].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b[i]); if (nueva) gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b[2]); if (nueva) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri.t, gl.STATIC_DRAW);
  }
  return {
    // tri: la pieza, o null. trazo: lo de trazos(); elegido(cuerpo, cara): si esa cara se resalta. Un grupo es [primer índice, cuántos, cuerpo, cara]
    // Devuelve el lienzo con la imagen de W × H (o menos, si es enorme): hay que copiarla antes de pedir otra. null si el navegador soltó WebGL
    pinta(tri, cam, W, H, { trazo = null, elegido = null } = {}) {
      if (gl.isContextLost()) return null;
      const k = Math.min(1, LADO / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // Proyección paralela, como en un plano. La profundidad abarca la pieza entera, aunque la vista esté muy cerca
      const R = ejesDe(cam), s = 1 / cam.r, [lx, ly] = [s * Math.min(1, h / w), s * Math.min(1, w / h)], t = R.map((f) => -(f[0] * cam.c[0] + f[1] * cam.c[1] + f[2] * cam.c[2]));
      let lejos = cam.r; for (const v of [tri?.v ?? [], trazo?.p ?? []]) if (v.length) { const e = encuadra({ v }); lejos = Math.max(lejos, e.r + Math.hypot(...e.c.map((x, i) => x - cam.c[i]))); }
      const q = [lx, ly, -0.9 / lejos];
      const M = [0, 1, 2].flatMap((j) => [R[0][j] * q[0], R[1][j] * q[1], R[2][j] * q[2], 0]).concat(t[0] * q[0], t[1] * q[1], t[2] * q[2], 1);
      if (tri) {
        gl.useProgram(pr); usa(tri); gl.uniformMatrix4fv(u.m, false, M); gl.uniformMatrix3fv(u.r, false, [0, 1, 2].flatMap((j) => [R[0][j], R[1][j], R[2][j]]));
        for (const [i0, n, q, cara] of tri.grupos) { gl.uniform3fv(u.c, elegido?.(q, cara) ? ELEGIDO : COLOR); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, i0 * 4); }
      }
      if (trazo?.p.length) { // la pieza tapa lo que tiene detrás; los trazos, entre ellos, quedan en el orden en que se pusieron
        gl.useProgram(pt); gl.uniformMatrix4fv(um, false, M); gl.enable(gl.BLEND); gl.depthMask(false);
        [[trazo.p, 3], [trazo.c, 4]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, bt[i]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
        gl.drawArrays(gl.TRIANGLES, 0, trazo.p.length / 3); gl.depthMask(true); gl.disable(gl.BLEND);
      }
      return lienzo;
    },
    suelta(tri) { for (const b of subidas.get(tri) ?? []) gl.deleteBuffer(b); subidas.delete(tri); },
  };
}

// Los vértices de consulta son extremos de aristas visibles. Dentro de cada
// grupo, los puntos de teselación aparecen dos veces, incluso en un aro.
const cacheVertices = new WeakMap();
export function vertices3d(lineas) {
  if (cacheVertices.has(lineas)) return cacheVertices.get(lineas);
  const { v, grupos } = lineas, todos = new Map();
  for (const [i, n, cuerpo] of grupos) {
    const extremos = new Map();
    for (let j = 3*i; j < 3*(i+n); j += 3) {
      const p = [v[j],v[j+1],v[j+2]], id = p.map(x => Math.round(x*1e6)).join('/');
      if (!extremos.delete(id)) extremos.set(id,p);
    }
    for (const [id,p] of extremos) todos.set(cuerpo+'@'+id, { cuerpo,id,p });
  }
  const lista = [...todos.values()];
  cacheVertices.set(lineas,lista);
  return lista;
}

export function tocaVertice(lineas, ve, profundidad, golpe, px, py, radio) {
  let mejor = null, d = 6, z = -Infinity;
  for (const q of vertices3d(lineas)) {
    const [x,y] = ve(q.p), distancia = Math.hypot(x-px,y-py);
    if (distancia > d) continue;
    const h = profundidad(...q.p);
    if ((distancia === d && h <= z) || h < golpe(x,y).z - 0.001*radio) continue;
    mejor = q; d = distancia; z = h;
  }
  return mejor;
}
