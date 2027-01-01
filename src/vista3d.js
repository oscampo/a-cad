// Muestra triángulos con WebGL, sin bibliotecas. Un dedo gira, dos acercan. Dibuja solo cuando algo cambia.
const VS = 'attribute vec3 p,n;uniform mat4 m;uniform mat3 r;varying vec3 w;void main(){w=r*n;gl_Position=m*vec4(p,1.);}';
const FS = 'precision mediump float;varying vec3 w;uniform vec3 c;void main(){vec3 k=normalize(w);if(!gl_FrontFacing)k=-k;float l=.35+.5*max(dot(k,normalize(vec3(.4,.7,.9))),0.)+.2*max(dot(k,normalize(vec3(-.8,-.2,.5))),0.);gl_FragColor=vec4(c*l,1.);}';

export function vista3d(canvas, { alPerder = () => {}, alDibujar = () => {} } = {}) {
  let gl, u, bufs, pieza = null, resalta = null, giro = -0.6, alza = 0.45, zoom = 1, centro = null, radio = 1, espera = 0;
  function prepara() {
    gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) throw Error('Este navegador no da WebGL.');
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n'); gl.linkProgram(pr); gl.useProgram(pr);
    u = Object.fromEntries(['m', 'r', 'c'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    bufs = [0, 1, 2].map(() => gl.createBuffer());
    gl.getExtension('OES_element_index_uint'); gl.enable(gl.DEPTH_TEST); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
  }
  function sube() {
    if (!pieza) return;
    [pieza.v, pieza.n].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[i]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs[2]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pieza.t, gl.DYNAMIC_DRAW);
  }
  function dibuja() {
    espera = 0;
    if (gl.isContextLost()) return;
    const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * d), H = Math.round(canvas.clientHeight * d);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (pieza && W && H) {
      // z del modelo hacia arriba; proyección paralela, como en un plano
      const a = Math.cos(giro), b = Math.sin(giro), c = Math.cos(alza), e = Math.sin(alza), R = [[a, b, 0], [-b * e, a * e, c], [b * c, -a * c, e]];
      const s = zoom / radio, sx = s * Math.min(1, H / W), sy = s * Math.min(1, W / H), k = [sx, sy, -0.2 * s / zoom], t = R.map((f) => -(f[0] * centro[0] + f[1] * centro[1] + f[2] * centro[2]));
      gl.uniformMatrix4fv(u.m, false, [0, 1, 2].flatMap((j) => [R[0][j] * k[0], R[1][j] * k[1], R[2][j] * k[2], 0]).concat(t[0] * k[0], t[1] * k[1], t[2] * k[2], 1));
      gl.uniformMatrix3fv(u.r, false, [0, 1, 2].flatMap((j) => [R[0][j], R[1][j], R[2][j]]));
      for (const [i0, n, de] of pieza.grupos) { gl.uniform3fv(u.c, de.includes(resalta) ? [1, 0.55, 0.15] : [0.55, 0.68, 0.85]); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, i0 * 4); }
    }
    alDibujar();
  }
  const pide = () => { if (!espera) espera = requestAnimationFrame(dibuja); };
  const dedos = new Map(); let lejos = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { dedos.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } lejos = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const q = dedos.get(e.pointerId); if (!q) return;
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 1) { giro += (e.clientX - q[0]) * 0.01; alza = Math.max(-1.57, Math.min(1.57, alza + (e.clientY - q[1]) * 0.01)); }
    else { const [a, b] = [...dedos.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (lejos) zoom = Math.max(0.2, Math.min(20, zoom * l / lejos)); lejos = l; }
    pide();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { dedos.delete(e.pointerId); lejos = 0; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.2, Math.min(20, zoom * Math.exp(-e.deltaY * 0.001))); pide(); }, { passive: false });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); alPerder(); });
  canvas.addEventListener('webglcontextrestored', () => { prepara(); sube(); pide(); });
  prepara();
  return {
    pon(tri, { encuadra = false } = {}) {
      pieza = tri;
      if (encuadra || !centro) {
        const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
        for (let i = 0; i < tri.v.length; i++) { const x = tri.v[i], j = i % 3; if (x < a[j]) a[j] = x; if (x > b[j]) b[j] = x; }
        centro = a.map((x, j) => (x + b[j]) / 2); radio = Math.hypot(...a.map((x, j) => b[j] - x)) / 2 || 1;
      }
      if (!gl.isContextLost()) sube();
      pide();
    },
    resalta(de) { resalta = de; pide(); },
    pide,
  };
}
