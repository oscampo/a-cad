// Un «contexto 2D» que, en vez de pintar pixeles, escribe SVG: la misma funcion que dibuja la pantalla (render) produce asi
// una hoja vectorial para imprimir o guardar como PDF. Cubre lo que usa render: trazos (moveTo, lineTo, arc, rect, roundRect,
// closePath), stroke/fill (tambien con un camino propio, ver newPath, y la regla evenodd), fillRect/strokeRect, fillText con
// textAlign/textBaseline y ancho maximo, measureText, save/restore, translate/rotate/scale, setLineDash, globalAlpha, clip y
// drawImage. El texto queda como texto (seleccionable, con la fuente del sistema: el navegador la incrusta al imprimir).
// measure: un contexto 2D de verdad para medir el texto con la misma fuente (las ecuaciones quedan alineadas como en pantalla).
// Lo que cae entero fuera de la hoja (0..W, 0..H) no se escribe: cada hoja lleva solo lo suyo.

const n = (v) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const ID = [1, 0, 0, 1, 0, 0];
const isId = (m) => m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0;
const scaleOf = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
const similar = (m) => Math.abs(m[0] - m[3]) < 1e-9 * (1 + Math.abs(m[0])) && Math.abs(m[1] + m[2]) < 1e-9 * (1 + Math.abs(m[1])) || Math.abs(m[0] + m[3]) < 1e-9 * (1 + Math.abs(m[0])) && Math.abs(m[1] - m[2]) < 1e-9 * (1 + Math.abs(m[1]));

// Un camino: los puntos ya pasan por la matriz m (la del contexto al agregarlos, como en canvas; identidad para newPath()).
export class SvgPath {
  constructor(m = ID) { this.m = m; this.d = []; this.cur = null; this.start = null; this.bb = [Infinity, Infinity, -Infinity, -Infinity]; }
  T(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  box(x, y, r = 0) { const b = this.bb; b[0] = Math.min(b[0], x - r); b[1] = Math.min(b[1], y - r); b[2] = Math.max(b[2], x + r); b[3] = Math.max(b[3], y + r); }
  moveTo(x, y) { const p = this.T(x, y); this.d.push('M' + n(p[0]) + ' ' + n(p[1])); this.cur = this.start = p; this.box(p[0], p[1]); }
  lineTo(x, y) { if (!this.cur) { this.moveTo(x, y); return; } const p = this.T(x, y); this.d.push('L' + n(p[0]) + ' ' + n(p[1])); this.cur = p; this.box(p[0], p[1]); }
  closePath() { if (this.cur) { this.d.push('Z'); this.cur = this.start; } }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  roundRect(x, y, w, h, r = 0) {
    let q = Array.isArray(r) ? Number(r[0]) || 0 : typeof r === 'object' ? Number(r.x) || 0 : Number(r) || 0;
    q = Math.max(0, Math.min(q, Math.abs(w) / 2, Math.abs(h) / 2));
    if (!q) { this.rect(x, y, w, h); return; }
    const sx = Math.sign(w) || 1, sy = Math.sign(h) || 1, qx = q * sx, qy = q * sy;
    this.moveTo(x + qx, y); this.lineTo(x + w - qx, y); this.corner(x + w - qx, y + qy, q, -Math.PI / 2, sx, sy);
    this.lineTo(x + w, y + h - qy); this.corner(x + w - qx, y + h - qy, q, 0, sx, sy);
    this.lineTo(x + qx, y + h); this.corner(x + qx, y + h - qy, q, Math.PI / 2, sx, sy);
    this.lineTo(x, y + qy); this.corner(x + qx, y + qy, q, Math.PI, sx, sy); this.closePath();
  }
  corner(cx, cy, r, a0, sx, sy) { for (let i = 1; i <= 6; i++) { const a = a0 + (i / 6) * (Math.PI / 2); this.lineTo(cx + sx * r * Math.cos(a), cy + sy * r * Math.sin(a)); } }
  // Como en canvas: sin ccw el angulo crece (en pantalla, con y hacia abajo, en el sentido del reloj); 2π o mas es la vuelta entera.
  arc(cx, cy, r, a0, a1, ccw = false) {
    if (!(r >= 0)) return;
    const TAU = Math.PI * 2;
    let sw;
    if (!ccw) sw = a1 - a0 >= TAU ? TAU : ((a1 - a0) % TAU + TAU) % TAU;
    else sw = a0 - a1 >= TAU ? -TAU : -(((a0 - a1) % TAU + TAU) % TAU);
    const sx = cx + r * Math.cos(a0), sy = cy + r * Math.sin(a0);
    if (this.cur) this.lineTo(sx, sy); else this.moveTo(sx, sy);
    if (!sw || !r) return;
    const m = this.m;
    if (similar(m)) { // una o dos ordenes A (una vuelta entera, en dos mitades)
      const R = r * scaleOf(m), flip = m[0] * m[3] - m[1] * m[2] < 0, parts = Math.abs(sw) > Math.PI * 1.999 ? 2 : 1;
      for (let k = 1; k <= parts; k++) {
        const a = a0 + (sw * k) / parts, p = this.T(cx + r * Math.cos(a), cy + r * Math.sin(a));
        const large = Math.abs(sw / parts) > Math.PI ? 1 : 0, sweep = (sw > 0) !== flip ? 1 : 0;
        this.d.push('A' + n(R) + ' ' + n(R) + ' 0 ' + large + ' ' + sweep + ' ' + n(p[0]) + ' ' + n(p[1]));
        this.cur = p;
      }
      const c = this.T(cx, cy); this.box(c[0], c[1], R);
    } else { // escala distinta en x y en y: poligonal fina
      const k = Math.max(8, Math.ceil(Math.abs(sw) * 24));
      for (let i = 1; i <= k; i++) { const a = a0 + (sw * i) / k; this.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    }
  }
  ellipse(cx, cy, rx, ry, rot, a0, a1, ccw = false) { // poligonal (render no la usa hoy; esta por completitud)
    const TAU = Math.PI * 2, sw = !ccw ? (a1 - a0 >= TAU ? TAU : ((a1 - a0) % TAU + TAU) % TAU) : (a0 - a1 >= TAU ? -TAU : -(((a0 - a1) % TAU + TAU) % TAU));
    const k = Math.max(16, Math.ceil(Math.abs(sw) * 24)), cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i <= k; i++) { const a = a0 + (sw * i) / k, x = rx * Math.cos(a), y = ry * Math.sin(a); const px = cx + x * cr - y * sr, py = cy + x * sr + y * cr; if (i || this.cur) this.lineTo(px, py); else this.moveTo(px, py); }
  }
  get empty() { return !this.d.length; }
}

export class SvgCtx {
  constructor(W, H, measure, idPrefix = 'c') { // idPrefix: distinto por hoja (varias hojas en un mismo documento comparten los id)
    this.W = W; this.H = H; this.mctx = measure; this.idp = idPrefix;
    this.out = []; this.defs = []; this.nclip = 0; this.stack = [];
    this.st = { m: ID, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, globalAlpha: 1, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', dash: [], lineDashOffset: 0, open: 0 };
    this.path = new SvgPath(ID);
  }
  // estado: propiedades del contexto 2D
  get fillStyle() { return this.st.fillStyle; } set fillStyle(v) { this.st.fillStyle = v; }
  get strokeStyle() { return this.st.strokeStyle; } set strokeStyle(v) { this.st.strokeStyle = v; }
  get lineWidth() { return this.st.lineWidth; } set lineWidth(v) { if (v > 0) this.st.lineWidth = v; }
  get lineCap() { return this.st.lineCap; } set lineCap(v) { this.st.lineCap = v; }
  get lineJoin() { return this.st.lineJoin; } set lineJoin(v) { this.st.lineJoin = v; }
  get miterLimit() { return this.st.miterLimit; } set miterLimit(v) { this.st.miterLimit = v; }
  get globalAlpha() { return this.st.globalAlpha; } set globalAlpha(v) { if (v >= 0 && v <= 1) this.st.globalAlpha = v; }
  get font() { return this.st.font; } set font(v) { this.st.font = v; }
  get textAlign() { return this.st.textAlign; } set textAlign(v) { this.st.textAlign = v; }
  get textBaseline() { return this.st.textBaseline; } set textBaseline(v) { this.st.textBaseline = v; }
  get lineDashOffset() { return this.st.lineDashOffset; } set lineDashOffset(v) { this.st.lineDashOffset = v; }
  setLineDash(d) { this.st.dash = (d || []).filter((x) => Number.isFinite(x) && x >= 0); if (this.st.dash.length % 2) this.st.dash = [...this.st.dash, ...this.st.dash]; }
  getLineDash() { return this.st.dash.slice(); }
  save() { this.stack.push(this.st); this.st = { ...this.st, open: 0 }; }
  restore() { if (!this.stack.length) return; for (let i = 0; i < this.st.open; i++) this.out.push('</g>'); this.st = this.stack.pop(); }
  // transformaciones
  setTransform(a, b, c, d, e, f) { this.st.m = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; }
  resetTransform() { this.st.m = ID; }
  transform(a, b, c, d, e, f) { this.st.m = mul(this.st.m, [a, b, c, d, e, f]); }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
  scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
  // caminos
  newPath() { return new SvgPath(ID); } // en lugar de new Path2D(): un camino que se puede leer
  beginPath() { this.path = new SvgPath(this.st.m); }
  moveTo(x, y) { this.path.m = this.st.m; this.path.moveTo(x, y); }
  lineTo(x, y) { this.path.m = this.st.m; this.path.lineTo(x, y); }
  arc(...a) { this.path.m = this.st.m; this.path.arc(...a); }
  ellipse(...a) { this.path.m = this.st.m; this.path.ellipse(...a); }
  rect(...a) { this.path.m = this.st.m; this.path.rect(...a); }
  roundRect(...a) { this.path.m = this.st.m; this.path.roundRect(...a); }
  closePath() { this.path.closePath(); }
  // un camino propio (newPath) se dibuja con la matriz actual; el del contexto ya la lleva
  pathArgs(p) { return p instanceof SvgPath ? { path: p, tr: p === this.path || isId(this.st.m) ? '' : ` transform="matrix(${this.st.m.map(n).join(' ')})"`, k: p === this.path ? 1 : scaleOf(this.st.m) } : null; }
  visible(bb, pad = 0, tr = false) {
    if (tr) return true; // con transformacion no se recorta (no pasa en render)
    return !(bb[2] + pad < 0 || bb[0] - pad > this.W || bb[3] + pad < 0 || bb[1] - pad > this.H);
  }
  alpha() { return this.st.globalAlpha < 1 ? ` opacity="${n(this.st.globalAlpha)}"` : ''; }
  stroke(p = this.path) {
    const A = this.pathArgs(p);
    if (!A || A.path.empty) return;
    const lw = this.st.lineWidth * (A.tr ? 1 : scaleOf(this.st.m));
    if (!this.visible(A.path.bb, lw, !!A.tr)) return;
    const k = A.tr ? 1 : scaleOf(this.st.m);
    const dash = this.st.dash.length && this.st.dash.some((x) => x > 0) ? ` stroke-dasharray="${this.st.dash.map((x) => n(x * k)).join(' ')}"${this.st.lineDashOffset ? ` stroke-dashoffset="${n(this.st.lineDashOffset * k)}"` : ''}` : '';
    const cap = this.st.lineCap !== 'butt' ? ` stroke-linecap="${this.st.lineCap}"` : '', join = this.st.lineJoin !== 'miter' ? ` stroke-linejoin="${this.st.lineJoin}"` : ` stroke-miterlimit="${n(this.st.miterLimit)}"`;
    this.out.push(`<path d="${A.path.d.join('')}"${A.tr} fill="none" stroke="${esc(this.st.strokeStyle)}" stroke-width="${n(lw)}"${cap}${join}${dash}${this.alpha()}/>`);
  }
  fill(p = this.path, rule) {
    if (typeof p === 'string') { rule = p; p = this.path; }
    const A = this.pathArgs(p);
    if (!A || A.path.empty || !this.visible(A.path.bb, 0, !!A.tr)) return;
    this.out.push(`<path d="${A.path.d.join('')}"${A.tr} fill="${esc(this.st.fillStyle)}"${rule === 'evenodd' ? ' fill-rule="evenodd"' : ''}${this.alpha()}/>`);
  }
  clip(p = this.path, rule) {
    if (typeof p === 'string') { rule = p; p = this.path; }
    const A = this.pathArgs(p);
    if (!A) return;
    const id = this.idp + ++this.nclip;
    this.defs.push(`<clipPath id="${id}"><path d="${A.path.d.join('') || 'M0 0'}"${A.tr}${rule === 'evenodd' ? ' clip-rule="evenodd"' : ''}/></clipPath>`);
    this.out.push(`<g clip-path="url(#${id})">`);
    this.st.open++;
  }
  fillRect(x, y, w, h) { const p = new SvgPath(this.st.m); p.rect(x, y, w, h); this.fill(p); }
  strokeRect(x, y, w, h) { const p = new SvgPath(this.st.m); p.rect(x, y, w, h); this.stroke(p); }
  clearRect() {} // no lo usa la hoja
  // texto: medido con el contexto real y la misma fuente; se escribe en la linea base alfabetica, alineado a la izquierda
  measureText(s) { this.mctx.font = this.st.font; this.mctx.textBaseline = this.st.textBaseline; this.mctx.textAlign = 'left'; return this.mctx.measureText(s); }
  fillText(s, x, y, maxW) {
    s = String(s);
    if (!s) return;
    const mc = this.mctx;
    mc.font = this.st.font; mc.textAlign = 'left';
    mc.textBaseline = 'alphabetic'; const ma = mc.measureText(s);
    let shift = 0;
    if (this.st.textBaseline !== 'alphabetic') { mc.textBaseline = this.st.textBaseline; shift = ma.actualBoundingBoxAscent - mc.measureText(s).actualBoundingBoxAscent; }
    const w0 = ma.width, squeeze = maxW > 0 && w0 > maxW, w = squeeze ? maxW : w0;
    const al = this.st.textAlign, dir = 'ltr';
    const fx = al === 'center' ? 0.5 : al === 'right' || (al === 'end' && dir === 'ltr') ? 1 : 0;
    const x0 = x - fx * w, yb = y + shift;
    const px = parseFloat((/(\d*\.?\d+)px/.exec(this.st.font) || [0, 10])[1]);
    // caja aproximada para saber si cae en la hoja
    const m = this.st.m, cs = [[x0, yb - px * 1.1], [x0 + w, yb - px * 1.1], [x0, yb + px * 0.4], [x0 + w, yb + px * 0.4]].map(([a, b]) => [m[0] * a + m[2] * b + m[4], m[1] * a + m[3] * b + m[5]]);
    const bb = [Math.min(...cs.map((c) => c[0])), Math.min(...cs.map((c) => c[1])), Math.max(...cs.map((c) => c[0])), Math.max(...cs.map((c) => c[1]))];
    if (!this.visible(bb)) return;
    const tr = isId(m) ? '' : ` transform="matrix(${m.map(n).join(' ')})"`;
    this.out.push(`<text x="${n(x0)}" y="${n(yb)}"${tr} style="font:${esc(this.st.font)};white-space:pre" fill="${esc(this.st.fillStyle)}"${squeeze ? ` textLength="${n(w)}" lengthAdjust="spacingAndGlyphs"` : ''}${this.alpha()}>${esc(s)}</text>`);
  }
  strokeText() {} // no lo usa la hoja
  drawImage(img, ...a) {
    let x, y, w, h;
    if (a.length === 2) { [x, y] = a; w = img.naturalWidth || img.width; h = img.naturalHeight || img.height; } else if (a.length === 4) [x, y, w, h] = a; else return; // la forma de 8 argumentos (recorte) solo la usa la lupa
    const src = img.currentSrc || img.src || (img.toDataURL ? img.toDataURL() : '');
    if (!src) return;
    const p = new SvgPath(this.st.m); p.rect(x, y, w, h);
    if (!this.visible(p.bb)) return;
    const tr = isId(this.st.m) ? '' : ` transform="matrix(${this.st.m.map(n).join(' ')})"`;
    this.out.push(`<image x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="none" href="${esc(src)}"${tr}${this.alpha()}/>`);
  }
  // la hoja: en unidades del lienzo (viewBox) y del tamaño fisico pedido
  toSVG(width, height) {
    while (this.stack.length) this.restore();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(this.W)} ${n(this.H)}" width="${width}" height="${height}" overflow="hidden">${this.defs.length ? '<defs>' + this.defs.join('') + '</defs>' : ''}${this.out.join('')}</svg>`;
  }
}
