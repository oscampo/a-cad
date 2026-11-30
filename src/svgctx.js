// Un «contexto 2D» que, en vez de pintar pixeles, guarda lo que se dibuja (una lista de trazos, textos, imagenes y recortes): la misma
// funcion que dibuja la pantalla (render) produce asi una hoja vectorial, que se escribe como SVG (toSVG) o como PDF (pdfout.js).
// Cubre lo que usa render: caminos (moveTo, lineTo, arc, rect, roundRect, closePath), stroke/fill (tambien con un camino propio, ver
// newPath, y la regla evenodd), fillRect/strokeRect, fillText con textAlign/textBaseline y ancho maximo, measureText, save/restore,
// translate/rotate/scale, setLineDash, globalAlpha, clip y drawImage.
// measure: un contexto 2D de verdad para medir el texto con la fuente de la pantalla (las ecuaciones quedan alineadas como en pantalla).
// Lo que cae entero fuera de la hoja (0..W, 0..H) no se guarda: cada hoja lleva solo lo suyo.
// Los arcos se guardan como curvas de Bezier (un tramo por cada cuarto de vuelta o menos), que SVG y PDF dibujan igual.

const n = (v) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const ID = [1, 0, 0, 1, 0, 0];
export const isId = (m) => m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0;
const scaleOf = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

// Un camino: los puntos ya pasan por la matriz m (la del contexto al agregarlos, como en canvas; identidad para newPath()).
// segs: ['M', x, y], ['L', x, y], ['C', x1, y1, x2, y2, x, y], ['Z'].
export class SvgPath {
  constructor(m = ID) { this.m = m; this.segs = []; this.cur = null; this.start = null; this.bb = [Infinity, Infinity, -Infinity, -Infinity]; }
  T(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  box(x, y) { const b = this.bb; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  moveTo(x, y) { const p = this.T(x, y); this.segs.push(['M', p[0], p[1]]); this.cur = this.start = p; this.box(p[0], p[1]); }
  lineTo(x, y) { if (!this.cur) { this.moveTo(x, y); return; } const p = this.T(x, y); this.segs.push(['L', p[0], p[1]]); this.cur = p; this.box(p[0], p[1]); }
  closePath() { if (this.cur) { this.segs.push(['Z']); this.cur = this.start; } }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  roundRect(x, y, w, h, r = 0) {
    let q = Array.isArray(r) ? Number(r[0]) || 0 : typeof r === 'object' ? Number(r?.x) || 0 : Number(r) || 0;
    q = Math.max(0, Math.min(q, Math.abs(w) / 2, Math.abs(h) / 2));
    if (!q) { this.rect(x, y, w, h); return; }
    const sx = Math.sign(w) || 1, sy = Math.sign(h) || 1, qx = q * sx, qy = q * sy, H = Math.PI / 2;
    const ccw = sx * sy < 0; // con un solo lado negativo las esquinas se recorren al reves
    this.moveTo(x + qx, y); this.lineTo(x + w - qx, y); this.arcRel(x + w - qx, y + qy, q, sx, sy, -H, ccw);
    this.lineTo(x + w, y + h - qy); this.arcRel(x + w - qx, y + h - qy, q, sx, sy, 0, ccw);
    this.lineTo(x + qx, y + h); this.arcRel(x + qx, y + h - qy, q, sx, sy, H, ccw);
    this.lineTo(x, y + qy); this.arcRel(x + qx, y + qy, q, sx, sy, Math.PI, ccw); this.closePath();
  }
  arcRel(cx, cy, r, sx, sy, a0) { // un cuarto de esquina de roundRect (con el signo de cada eje)
    const P = (a) => [cx + sx * r * Math.cos(a), cy + sy * r * Math.sin(a)];
    const a1 = a0 + Math.PI / 2, k = (4 / 3) * Math.tan(Math.PI / 8);
    const [x0, y0] = P(a0), [x3, y3] = P(a1);
    const x1 = x0 - k * r * sx * Math.sin(a0), y1 = y0 + k * r * sy * Math.cos(a0), x2 = x3 + k * r * sx * Math.sin(a1), y2 = y3 - k * r * sy * Math.cos(a1);
    this.curveTo(x1, y1, x2, y2, x3, y3);
  }
  curveTo(x1, y1, x2, y2, x, y) {
    const a = this.T(x1, y1), b = this.T(x2, y2), p = this.T(x, y);
    this.segs.push(['C', a[0], a[1], b[0], b[1], p[0], p[1]]); this.cur = p;
    this.box(a[0], a[1]); this.box(b[0], b[1]); this.box(p[0], p[1]);
  }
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
    const parts = Math.max(1, Math.ceil(Math.abs(sw) / (Math.PI / 2) - 1e-9)), d = sw / parts, k = (4 / 3) * Math.tan(d / 4);
    for (let i = 0; i < parts; i++) {
      const t0 = a0 + i * d, t1 = t0 + d, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      this.curveTo(cx + r * (c0 - k * s0), cy + r * (s0 + k * c0), cx + r * (c1 + k * s1), cy + r * (s1 - k * c1), cx + r * c1, cy + r * s1);
    }
  }
  ellipse(cx, cy, rx, ry, rot, a0, a1, ccw = false) { // poligonal (render no la usa hoy; esta por completitud)
    const TAU = Math.PI * 2, sw = !ccw ? (a1 - a0 >= TAU ? TAU : ((a1 - a0) % TAU + TAU) % TAU) : (a0 - a1 >= TAU ? -TAU : -(((a0 - a1) % TAU + TAU) % TAU));
    const k = Math.max(16, Math.ceil(Math.abs(sw) * 24)), cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i <= k; i++) { const a = a0 + (sw * i) / k, x = rx * Math.cos(a), y = ry * Math.sin(a); const px = cx + x * cr - y * sr, py = cy + x * sr + y * cr; if (i || this.cur) this.lineTo(px, py); else this.moveTo(px, py); }
  }
  get empty() { return !this.segs.length; }
}
export const pathD = (segs) => segs.map((s) => s[0] + (s.length > 1 ? s.slice(1).map(n).join(' ') : '')).join('');

export class SvgCtx {
  constructor(W, H, measure, idPrefix = 'c') { // idPrefix: distinto por hoja (varias hojas en un mismo documento comparten los id)
    this.W = W; this.H = H; this.mctx = measure; this.idp = idPrefix;
    this.items = []; this.nclip = 0; this.stack = [];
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
  restore() { if (!this.stack.length) return; for (let i = 0; i < this.st.open; i++) this.items.push({ t: 'end' }); this.st = this.stack.pop(); }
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
  bezierCurveTo(...a) { this.path.m = this.st.m; this.path.curveTo(...a); }
  closePath() { this.path.closePath(); }
  // un camino propio (newPath) se dibuja con la matriz actual (tr); el del contexto ya la lleva
  // (los de fillRect/strokeRect ya se arman con la matriz: no se les aplica otra vez)
  args(p) { if (!(p instanceof SvgPath)) return null; const own = p !== this.path && isId(p.m) && !isId(this.st.m); return { path: p, tr: own ? this.st.m.slice() : null }; }
  visible(bb, pad = 0, tr = null) {
    if (tr) return true; // con transformacion no se recorta (no pasa en render)
    return !(bb[2] + pad < 0 || bb[0] - pad > this.W || bb[3] + pad < 0 || bb[1] - pad > this.H);
  }
  stroke(p = this.path) {
    const A = this.args(p);
    if (!A || A.path.empty) return;
    const k = A.tr ? 1 : scaleOf(this.st.m), lw = this.st.lineWidth * k;
    if (!this.visible(A.path.bb, lw, A.tr)) return;
    const dash = this.st.dash.some((x) => x > 0) ? this.st.dash.map((x) => x * k) : null;
    this.items.push({ t: 'path', segs: A.path.segs, tr: A.tr, stroke: this.st.strokeStyle, lw, cap: this.st.lineCap, join: this.st.lineJoin, ml: this.st.miterLimit, dash, dashOff: dash ? this.st.lineDashOffset * k : 0, alpha: this.st.globalAlpha });
  }
  fill(p = this.path, rule) {
    if (typeof p === 'string') { rule = p; p = this.path; }
    const A = this.args(p);
    if (!A || A.path.empty || !this.visible(A.path.bb, 0, A.tr)) return;
    this.items.push({ t: 'path', segs: A.path.segs, tr: A.tr, fill: this.st.fillStyle, rule: rule === 'evenodd' ? 'evenodd' : 'nonzero', alpha: this.st.globalAlpha });
  }
  clip(p = this.path, rule) {
    if (typeof p === 'string') { rule = p; p = this.path; }
    const A = this.args(p);
    if (!A) return;
    this.items.push({ t: 'clip', segs: A.path.segs, tr: A.tr, rule: rule === 'evenodd' ? 'evenodd' : 'nonzero', id: this.idp + ++this.nclip });
    this.st.open++;
  }
  fillRect(x, y, w, h) { const p = new SvgPath(this.st.m); p.rect(x, y, w, h); this.fill(p); }
  strokeRect(x, y, w, h) { const p = new SvgPath(this.st.m); p.rect(x, y, w, h); this.stroke(p); }
  clearRect() {} // no lo usa la hoja
  // texto: medido con el contexto real y la misma fuente; se guarda en la linea base alfabetica, alineado a la izquierda, con su ancho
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
    const al = this.st.textAlign, fx = al === 'center' ? 0.5 : al === 'right' || al === 'end' ? 1 : 0;
    const x0 = x - fx * w, yb = y + shift;
    const px = parseFloat((/(\d*\.?\d+)px/.exec(this.st.font) || [0, 10])[1]);
    const m = this.st.m, cs = [[x0, yb - px * 1.1], [x0 + w, yb - px * 1.1], [x0, yb + px * 0.4], [x0 + w, yb + px * 0.4]].map(([a, b]) => [m[0] * a + m[2] * b + m[4], m[1] * a + m[3] * b + m[5]]);
    const bb = [Math.min(...cs.map((c) => c[0])), Math.min(...cs.map((c) => c[1])), Math.max(...cs.map((c) => c[0])), Math.max(...cs.map((c) => c[1]))];
    if (!this.visible(bb)) return;
    this.items.push({ t: 'text', s, x: x0, y: yb, w, squeeze, px, font: this.st.font, color: this.st.fillStyle, alpha: this.st.globalAlpha, tr: isId(m) ? null : m.slice() });
  }
  strokeText() {} // no lo usa la hoja
  drawImage(img, ...a) {
    let x, y, w, h;
    if (a.length === 2) { [x, y] = a; w = img.naturalWidth || img.width; h = img.naturalHeight || img.height; } else if (a.length === 4) [x, y, w, h] = a; else return; // la forma de 8 argumentos (recorte) solo la usa la lupa
    const src = img.currentSrc || img.src || (img.toDataURL ? img.toDataURL() : '');
    if (!src) return;
    const p = new SvgPath(this.st.m); p.rect(x, y, w, h);
    if (!this.visible(p.bb)) return;
    this.items.push({ t: 'image', img, src, x, y, w, h, alpha: this.st.globalAlpha, tr: isId(this.st.m) ? null : this.st.m.slice() });
  }
  close() { while (this.stack.length) this.restore(); return this; }
  // la hoja como SVG: en unidades del lienzo (viewBox) y del tamaño fisico pedido
  toSVG(width, height) {
    this.close();
    const defs = [], out = [], al = (a) => (a < 1 ? ` opacity="${n(a)}"` : ''), T = (m) => (m ? ` transform="matrix(${m.map(n).join(' ')})"` : '');
    for (const it of this.items) {
      if (it.t === 'path') {
        if (it.fill != null) out.push(`<path d="${pathD(it.segs)}"${T(it.tr)} fill="${esc(it.fill)}"${it.rule === 'evenodd' ? ' fill-rule="evenodd"' : ''}${al(it.alpha)}/>`);
        else out.push(`<path d="${pathD(it.segs)}"${T(it.tr)} fill="none" stroke="${esc(it.stroke)}" stroke-width="${n(it.lw)}"${it.cap !== 'butt' ? ` stroke-linecap="${it.cap}"` : ''}${it.join !== 'miter' ? ` stroke-linejoin="${it.join}"` : ` stroke-miterlimit="${n(it.ml)}"`}${it.dash ? ` stroke-dasharray="${it.dash.map(n).join(' ')}"${it.dashOff ? ` stroke-dashoffset="${n(it.dashOff)}"` : ''}` : ''}${al(it.alpha)}/>`);
      } else if (it.t === 'clip') {
        defs.push(`<clipPath id="${it.id}"><path d="${pathD(it.segs) || 'M0 0'}"${T(it.tr)}${it.rule === 'evenodd' ? ' clip-rule="evenodd"' : ''}/></clipPath>`);
        out.push(`<g clip-path="url(#${it.id})">`);
      } else if (it.t === 'end') out.push('</g>');
      else if (it.t === 'text') out.push(`<text x="${n(it.x)}" y="${n(it.y)}"${T(it.tr)} style="font:${esc(it.font)};white-space:pre" fill="${esc(it.color)}"${it.squeeze ? ` textLength="${n(it.w)}" lengthAdjust="spacingAndGlyphs"` : ''}${al(it.alpha)}>${esc(it.s)}</text>`);
      else if (it.t === 'image') out.push(`<image x="${n(it.x)}" y="${n(it.y)}" width="${n(it.w)}" height="${n(it.h)}" preserveAspectRatio="none" href="${esc(it.src)}"${T(it.tr)}${al(it.alpha)}/>`);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(this.W)} ${n(this.H)}" width="${width}" height="${height}" overflow="hidden">${defs.length ? '<defs>' + defs.join('') + '</defs>' : ''}${out.join('')}</svg>`;
  }
}
