// Dibuja sólidos con WebGL, sin bibliotecas. Un solo lienzo fuera de la página sirve a todas las ventanas: cada una copia su imagen, y así también
// salen en la hoja exportada. Una cámara es { g: giro, a: alza, r: radio que se ve, c: centro }, en radianes y milímetros, con z hacia arriba.
const VS = 'attribute vec3 p,n;uniform mat4 m;uniform mat3 r;varying vec3 w;void main(){w=r*n;gl_Position=m*vec4(p,1.);}';
const FS = 'precision mediump float;varying vec3 w;uniform vec3 c;void main(){vec3 k=normalize(w);if(!gl_FrontFacing)k=-k;float l=.35+.5*max(dot(k,normalize(vec3(.4,.7,.9))),0.)+.2*max(dot(k,normalize(vec3(-.8,-.2,.5))),0.);gl_FragColor=vec4(c*l,1.);}';
const COLOR = [0.55, 0.68, 0.85], LADO = 2048;

// Filas: derecha, arriba y hacia quien mira, en los ejes de la pieza
export function ejesDe({ g, a }) { const x = Math.cos(g), y = Math.sin(g), c = Math.cos(a), e = Math.sin(a); return [[x, y, 0], [-y * e, x * e, c], [y * c, -x * c, e]]; }
// La cámara que encuadra unos triángulos. Conserva la dirección de la anterior
export function encuadra(tri, { g = -0.6, a = 0.45 } = {}) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < tri.v.length; i++) { const x = tri.v[i], j = i % 3; if (x < lo[j]) lo[j] = x; if (x > hi[j]) hi[j] = x; }
  return { g, a, r: +(Math.hypot(...lo.map((x, j) => hi[j] - x)) / 2 * 1.05 || 1).toPrecision(5), c: lo.map((x, j) => +((x + hi[j]) / 2).toPrecision(5)) };
}

// El punto p, en milímetros, visto por la cámara en un cuadro de W × H: [x, y] desde su esquina superior izquierda
export function proyecta(cam, W, H) {
  const R = ejesDe(cam), k = Math.min(W, H) / 2 / cam.r;
  return (p) => { const d = p.map((q, i) => q - cam.c[i]), e = (f) => f[0] * d[0] + f[1] * d[1] + f[2] * d[2]; return [W / 2 + k * e(R[0]), H / 2 - k * e(R[1])]; };
}
// Las cámaras que miran de frente a cada plano de dibujo
export const DE_FRENTE = { superior: { g: 0, a: Math.PI / 2 }, frontal: { g: 0, a: 0 }, lateral: { g: Math.PI / 2, a: 0 } };

export function pintor3d({ crear = () => document.createElement('canvas'), alVolver = () => {} } = {}) {
  const lienzo = crear(), subidas = new Map(); let gl, u;
  function prepara() {
    gl = lienzo.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) throw Error('Este navegador no da WebGL.');
    subidas.clear();
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n'); gl.linkProgram(pr); gl.useProgram(pr);
    u = Object.fromEntries(['m', 'r', 'c'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    gl.getExtension('OES_element_index_uint'); gl.enable(gl.DEPTH_TEST); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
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
    // Devuelve el lienzo con la imagen de W × H (o menos, si es enorme): hay que copiarla antes de pedir otra. null si el navegador soltó WebGL
    pinta(tri, cam, W, H) {
      if (gl.isContextLost()) return null;
      const k = Math.min(1, LADO / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      usa(tri);
      // Proyección paralela, como en un plano. La profundidad abarca la pieza entera, aunque la vista esté muy cerca
      const R = ejesDe(cam), s = 1 / cam.r, [lx, ly] = [s * Math.min(1, h / w), s * Math.min(1, w / h)], t = R.map((f) => -(f[0] * cam.c[0] + f[1] * cam.c[1] + f[2] * cam.c[2]));
      const e = encuadra(tri), lejos = e.r + Math.hypot(...e.c.map((x, i) => x - cam.c[i])), q = [lx, ly, -0.9 / lejos];
      gl.uniformMatrix4fv(u.m, false, [0, 1, 2].flatMap((j) => [R[0][j] * q[0], R[1][j] * q[1], R[2][j] * q[2], 0]).concat(t[0] * q[0], t[1] * q[1], t[2] * q[2], 1));
      gl.uniformMatrix3fv(u.r, false, [0, 1, 2].flatMap((j) => [R[0][j], R[1][j], R[2][j]])); gl.uniform3fv(u.c, COLOR);
      for (const [i0, n] of tri.grupos) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, i0 * 4);
      return lienzo;
    },
    suelta(tri) { for (const b of subidas.get(tri) ?? []) gl.deleteBuffer(b); subidas.delete(tri); },
  };
}
