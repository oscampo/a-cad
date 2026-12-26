import { visibleDoc, hatchLoops, allLtypes, arcOf, arcSamples, splinePolyline, ellipsePolyline } from './model.js';
import { dashFromPattern, norm, splineBezier } from './geom.js';
import { textFrame, textCorners, textPose, shownText, textValue, runsOf, plainText, framePrims, hasFrame, LINE_SPACING, fontCss, TEXT_BG_PAD } from './text.js';
import { vecArrow } from './vectors.js';
import { centerMarks, CM_W, cmArms, isMarkAxis } from './centers.js';
import { layoutDim, lblIsMath, lblPlain, leadBody, leadBodies, leadLabelPlace, ARROW, ARROW_HW, DIAM, hasSyms, splitSyms, symOps } from './dims.js';

const DIM_KINDS = new Set(['DRAD', 'DIST', 'DISTPL', 'ANG', 'ANG4', 'RAD', 'LEAD']); // LEAD: lineas indicativas (anotaciones)
const approx = (ln) => 0.6 * ln.length; // ancho aproximado de texto (por altura 1)

function bounds(doc) {
  const xs = [], ys = [];
  for (const p of Object.values(doc.pts)) { xs.push(p.x); ys.push(p.y); }
  for (const c of Object.values(doc.circles)) { const p = doc.pts[c.c]; xs.push(p.x - c.r, p.x + c.r); ys.push(p.y - c.r, p.y + c.r); }
  for (const a of Object.values(doc.arcs || {})) { const p = doc.pts[a.c]; xs.push(p.x - a.r, p.x + a.r); ys.push(p.y - a.r, p.y + a.r); }
  for (const sp of Object.values(doc.splines || {})) for (const q of splinePolyline(doc, sp, 8)) { xs.push(q.x); ys.push(q.y); }
  for (const e of Object.values(doc.ellipses || {})) for (const q of ellipsePolyline(doc, e, 48)) { xs.push(q.x); ys.push(q.y); }
  for (const tr of Object.values(doc.traces || {})) for (const q of tr.pts) { xs.push(q.x); ys.push(q.y); }
  for (const im of Object.values(doc.images || {})) { xs.push(im.x, im.x + im.w); ys.push(im.y, im.y + im.h); }
  if (!xs.length) return null;
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}
const n = (v) => Math.round(v * 1000) / 1000;
const col = (c) => (!c || c === 'auto' ? '#000000' : c);
const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Instrucciones de dibujo (px segun view) de todas las cotas visibles.
export function dimLayouts(doc, view) {
  const out = [];
  for (const k of Object.values(doc.cons)) {
    if (!DIM_KINDS.has(k.t) || k.hidden) continue;
    try { const L = layoutDim(doc, k, view); if (k.t === 'LEAD') { const b = leadBody(doc, k); L.lead = b ? { color: b.color, w: b.w ?? 2, ltype: b.ltype, ls: b.ls } : { color: k.color, w: k.w ?? 2, ltype: k.ltype, ls: k.ls }; } out.push(L); } catch { /* referencia perdida: se omite */ } // LEAD con cuerpo: la flecha del color del elemento
  }
  return out;
}

// Las etiquetas de las lineas indicativas salen como textos (en unidades del dibujo, con formulas): un punto provisional
// para cada una y su texto. Devuelve el documento con esos puntos y la lista de textos.
function withLeadTexts(doc) {
  const pts = { ...doc.pts }, extra = [];
  let i = 0;
  for (const k of Object.values(doc.cons || {})) {
    if (k.t !== 'LEAD' || k.hidden) continue;
    const Lp = leadLabelPlace(doc, k, 3); if (!Lp) continue;
    const id = '__lead' + i++; pts[id] = Lp.P;
    extra.push({ pt: id, text: Lp.text, h: Lp.h, anchor: Lp.anchor, dimFont: true, color: (leadBody(doc, k) || k).color, ...(k.font ? { font: k.font } : {}), ...(k.valOnly ? { valOnly: true } : {}), lead: true });
  }
  return { doc: { ...doc, pts }, extra };
}
const lblTxt = (t) => (lblIsMath(t) ? lblPlain(t) : t);
const lblOf = (l) => l.plain ?? lblTxt(l.text); // la fraccion tecleada se dibuja con AsciiMath en pantalla; en el SVG/DXF va como texto («1 3/4») // una etiqueta con formula va como texto plano en el SVG
// Etiqueta de cota con marco \frame{...}: sale del motor de texto, como los textos y las lineas indicativas. Primitivas en px del layout
// (y hacia abajo) con su origen en el centro de la caja; cx: ese centro (el borde cercano a la llamada manda, como en pantalla)
function frameLabel(l) {
  const px = l.px || 12, t = { text: lblOf(l), h: px, anchor: 'mc', dimFont: true, ...(l.font ? { font: l.font } : {}) }, f = textFrame(t, approx, 'mc');
  const cx = l.edge === 'l' ? l.x + 4 * px / 12 + f.w / 2 : l.edge === 'r' ? l.x - 4 * px / 12 - f.w / 2 : l.x;
  return { cx, cy: l.y, prims: framePrims(f, t), w: f.w, h: f.hh };
}
const labelBox = (l) => {
  if (hasFrame(lblOf(l))) { const F = frameLabel(l), g = (l.px || 12) / 12; return { x: F.cx - F.w / 2 - 4 * g, y: F.cy - F.h / 2 - 2 * g, w: F.w + 8 * g, h: F.h + 4 * g }; }
  const g = (l.px || 12) / 12, w = 0.6 * 12 * g * lblOf(l).length + 8 * g, h = 18 * g;
  return { x: l.edge === 'l' ? l.x : l.edge === 'r' ? l.x - w : l.x - w / 2, y: l.y - h / 2, w, h };
};

// Extension (px segun view) que ocupan las cotas y los textos, para no recortarlos al exportar.
export function extraExtents(doc, view, vis = {}) {
  doc = visibleDoc(doc);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = (x, y) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
  for (const L of vis.dims === false ? [] : dimLayouts(doc, view)) {
    for (const l of L.lines) { add(l[0], l[1]); add(l[2], l[3]); }
    for (const a of L.arcs) { add(a.cx - a.r, a.cy - a.r); add(a.cx + a.r, a.cy + a.r); }
    const g = L.size || 1; for (const ar of L.arrows) { const ln = ar.len ?? ARROW * (ar.g || g), hw = ar.hw ?? ARROW * ARROW_HW * (ar.g || g); add(ar.x - ar.dx * ln - hw, ar.y - ar.dy * ln - hw); add(ar.x - ar.dx * ln + hw, ar.y - ar.dy * ln + hw); }
    if (L.label && !L.label.model) { const b = labelBox(L.label); add(b.x, b.y); add(b.x + b.w, b.y + b.h); }
  }
  const WL = withLeadTexts(doc); doc = WL.doc;
  for (const t of vis.texts === false ? [] : [...Object.values(doc.texts || {}), ...WL.extra]) {
    if (!doc.pts[t.pt]) continue;
    for (const p of textCorners(doc, t, approx)) add(p.x * view.s + view.ox, view.oy - p.y * view.s);
  }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
}

// Una cota como SVG (coordenadas del propio layout).
function dimSvg(L, color, leadAttrs = null) {
  const out = [];
  for (const l of L.lines) out.push(`<line x1="${n(l[0])}" y1="${n(l[1])}" x2="${n(l[2])}" y2="${n(l[3])}" ${leadAttrs || `stroke="${color}" stroke-width="1"`}/>`);
  for (const a of L.arcs) {
    const p = (t) => `${n(a.cx + a.r * Math.cos(t))} ${n(a.cy + a.r * Math.sin(t))}`;
    const delta = a.ccw ? norm(a.a0 - a.a1) : norm(a.a1 - a.a0);
    out.push(`<path d="M${p(a.a0)} A${n(a.r)} ${n(a.r)} 0 ${delta > Math.PI ? 1 : 0} ${a.ccw ? 0 : 1} ${p(a.a1)}" fill="none" stroke="${color}" stroke-width="1"${a.dashed ? ' stroke-dasharray="4 3"' : ''}/>`);
  }
  for (const { x, y, dx, dy, g: ga, len, hw } of L.arrows) {
    const g = ga || L.size || 1, aw = hw ?? ARROW * ARROW_HW * g, ln = len ?? ARROW * g, bx = x - dx * ln, by = y - dy * ln, nx = -dy, ny = dx;
    out.push(`<polygon points="${n(x)},${n(y)} ${n(bx + nx * aw)},${n(by + ny * aw)} ${n(bx - nx * aw)},${n(by - ny * aw)}" fill="${color}"/>`);
  }
  if (L.label && !L.label.model) { // la de una linea indicativa sale con los textos
    const b = labelBox(L.label);
    out.push(`<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" rx="3" fill="#fff" fill-opacity="0.85"/>`);
    const lt = lblOf(L.label), px = L.label.px || 12, ff = L.label.font ? fontCss(L.label.font).replace(/"/g, "'") : 'sans-serif';
    if (hasFrame(lt)) { // marco de tolerancia: textos en su linea base y trazos como rutas, con el motor de texto
      const F = frameLabel(L.label);
      out.push(`<g transform="translate(${n(F.cx)} ${n(F.cy)})" fill="${color}">${F.prims.map((p) => (p.k === 't'
        ? `<text x="${n(p.x)}" y="${n(-p.y)}" font-size="${n(p.size)}" font-family="${fontCss(p.font).replace(/"/g, "'")}"${p.it ? ' font-style="italic"' : ''}${p.bold ? ' font-weight="bold"' : ''}>${esc(p.s)}</text>`
        : `<path d="M${p.pts.map(([x, y]) => `${n(x)} ${n(-y)}`).join(' L')}" fill="none" stroke="${color}" stroke-width="${n(Math.max(p.lw, 0.5))}" stroke-linecap="round" stroke-linejoin="round"/>`)).join('')}</g>`);
    } else if (hasSyms(lt)) { // simbolos (⌀ ↧ ⌴ ⌵): van como vectores, de la altura de las cifras (no el glifo de la fuente, que cambia de una a otra o no existe)
      const H = 0.72 * px, gapS = 0.16 * H, segs = splitSyms(lt);
      const items = segs.map((g, k) => g.sym ? { ...g, ...symOps(g.sym, H), g0: k > 0 && !/\s$/.test(segs[k - 1].s || '') ? gapS : 0, g1: k < segs.length - 1 && !/^\s/.test(segs[k + 1].s || '') ? gapS : 0 } : { ...g, w: approx(g.s) * px, g0: 0, g1: 0 });
      const total = items.reduce((a, it) => a + it.g0 + it.w + it.g1, 0);
      let x0 = L.label.edge === 'l' ? L.label.x + 4 * px / 12 : L.label.edge === 'r' ? L.label.x - 4 * px / 12 - total : L.label.x - total / 2;
      const cy = L.label.y;
      for (const it of items) {
        x0 += it.g0;
        if (it.sym) {
          const cx = x0 + it.w / 2;
          for (const op of it.ops) {
            if (op.c) out.push(`<circle cx="${n(cx + op.c[0])}" cy="${n(cy - op.c[1])}" r="${n(op.c[2])}" fill="none" stroke="${color}" stroke-width="${n(it.lw)}"/>`);
            else if (op.l.length === 2) out.push(`<line x1="${n(cx + op.l[0][0])}" y1="${n(cy - op.l[0][1])}" x2="${n(cx + op.l[1][0])}" y2="${n(cy - op.l[1][1])}" stroke="${color}" stroke-width="${n(it.lw)}"/>`);
            else out.push(`<polyline points="${op.l.map(([a, b]) => `${n(cx + a)},${n(cy - b)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${n(it.lw)}"/>`);
          }
        } else out.push(`<text x="${n(x0)}" y="${n(L.label.y)}" font-family="${ff}" font-size="${n(px)}" text-anchor="start" dominant-baseline="central"${L.label.italic ? ' font-style="italic"' : ''}${L.label.underline ? ' text-decoration="underline"' : ''} fill="${color}">${esc(it.s)}</text>`);
        x0 += it.w + it.g1;
      }
    } else out.push(`<text x="${n(L.label.edge === 'l' ? L.label.x + 4 * px / 12 : L.label.edge === 'r' ? L.label.x - 4 * px / 12 : L.label.x)}" y="${n(L.label.y)}" font-family="${ff}" font-size="${n(px)}" text-anchor="${L.label.edge === 'l' ? 'start' : L.label.edge === 'r' ? 'end' : 'middle'}" dominant-baseline="central"${L.label.italic ? ' font-style="italic"' : ''}${L.label.underline ? ' text-decoration="underline"' : ''} fill="${color}">${esc(lt)}</text>`);
  }
  return out;
}

// SVG con 1 unidad de modelo = K unidades de dibujo. Trazos de tipos de linea en
// unidades de papel (3 por unidad de patron), como en pantalla. Las cotas se dibujan con el
// mismo layout que en pantalla (flechas y etiquetas de 12 px).
export function exportSVG(doc, ltScale = 1, vis = {}) {
  doc = visibleDoc(doc);
  const b = bounds(doc);
  if (!b) return null;
  const K = 6, pad = 20;
  const W = n((b.x1 - b.x0) * K + pad * 2), H = n((b.y1 - b.y0) * K + pad * 2);
  const X = (x) => n((x - b.x0) * K + pad), Y = (y) => n((b.y1 - y) * K + pad);
  const view = { s: K, ox: pad - b.x0 * K, oy: pad + b.y1 * K }; // x*K+ox = X(x), oy-y*K = Y(y)
  const lt = allLtypes(doc);
  const dash = (t, ls = 1) => {
    const d = dashFromPattern((t === 'constructiva' ? lt.trazopunto : (lt[t] || lt.continua)).pattern, 0.6).map((v) => n(Math.max(v, 0.01) * 3 * ltScale * (ls || 1)));
    return d.length ? ` stroke-dasharray="${d.join(' ')}"` : '';
  };
  const out = [];
  let clip = 0;
  // imagenes: debajo de todo, con sus datos dentro del SVG
  for (const im of Object.values(doc.images || {})) { const src = doc.assets?.[im.a]; if (src) out.push(`<image x="${X(im.x)}" y="${Y(im.y + im.h)}" width="${n(im.w * K)}" height="${n(im.h * K)}" preserveAspectRatio="none"${im.alpha != null && im.alpha < 1 ? ` opacity="${n(im.alpha)}"` : ''} href="${src}"/>`); }
  for (const h of Object.values(doc.hatches)) {
    const loops = hatchLoops(doc, h);
    if (!loops.length) continue;
    const d = loops.map((lp) => (lp.pts
      ? 'M' + lp.pts.map((p) => `${X(p.x)} ${Y(p.y)}`).join(' L') + ' Z'
      : `M${X(lp.c.x + lp.r)} ${Y(lp.c.y)} A${n(lp.r * K)} ${n(lp.r * K)} 0 1 0 ${X(lp.c.x - lp.r)} ${Y(lp.c.y)} A${n(lp.r * K)} ${n(lp.r * K)} 0 1 0 ${X(lp.c.x + lp.r)} ${Y(lp.c.y)} Z`)).join(' ');
    if (h.kind === 'solid') { out.push(`<path d="${d}" fill="${col(h.color)}" fill-opacity="${h.alpha ?? 0.45}" fill-rule="evenodd" stroke="none"/>`); continue; }
    const id = `c${++clip}`;
    out.push(`<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath>`);
    const R = Math.hypot(W, H);
    const angs = h.kind === 'cross' ? [h.angle, h.angle + 90] : [h.angle];
    out.push(`<g clip-path="url(#${id})" stroke="${col(h.color)}" stroke-width="1">`);
    for (const a of angs) {
      const t = (-a * Math.PI) / 180, dx = Math.cos(t), dy = Math.sin(t);
      for (let k = -R; k <= R; k += Math.max(2, h.spacing || 8)) {
        const px = W / 2 - dy * k, py = H / 2 + dx * k;
        out.push(`<line x1="${n(px - dx * R)}" y1="${n(py - dy * R)}" x2="${n(px + dx * R)}" y2="${n(py + dy * R)}"/>`);
      }
    }
    out.push('</g>');
  }
  for (const c of Object.values(doc.circles)) {
    const p = doc.pts[c.c];
    out.push(`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${n(c.r * K)}" fill="none" stroke="${col(c.color)}" stroke-width="${c.w}"${dash(c.ltype, c.ls)}/>`);
  }
  for (const ar of Object.values(doc.arcs || {})) {
    const p = doc.pts[ar.c], { a0, sweep } = arcOf(doc, ar);
    const pt = (t) => `${X(p.x + ar.r * Math.cos(t))} ${Y(p.y + ar.r * Math.sin(t))}`;
    const R = n(ar.r * K);
    const attrs = `fill="none" stroke="${col(ar.color)}" stroke-width="${ar.w}"${dash(ar.ltype, ar.ls)}`;
    if (sweep > Math.PI * 2 - 1e-6) out.push(`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${R}" ${attrs}/>`);
    else out.push(`<path d="M${pt(a0)} A${R} ${R} 0 ${sweep > Math.PI ? 1 : 0} 0 ${pt(a0 + sweep)}" ${attrs}/>`);
  }
  for (const m of centerMarks(doc)) for (const w of cmArms(m)) {
    const st = `stroke="${col(m.color)}" stroke-width="${CM_W}"${dash('eje', m.ls)}/>`;
    out.push(w.q ? `<path d="M${X(m.cx)} ${Y(m.cy)} A${n(w.R * K)} ${n(w.R * K)} 0 0 ${w.sweep > 0 ? 0 : 1} ${X(w.x2)} ${Y(w.y2)}" fill="none" ${st}` : `<line x1="${X(m.cx)}" y1="${Y(m.cy)}" x2="${X(w.x2)}" y2="${Y(w.y2)}" ${st}`);
  }
  for (const l of Object.values(doc.lines)) {
    if (isMarkAxis(l)) continue; // el eje de una marca de centro no se exporta: la marca ya sale en sus brazos
    const a = doc.pts[l.a], q = doc.pts[l.b];
    out.push(`<line x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(q.x)}" y2="${Y(q.y)}" stroke="${col(l.color)}" stroke-width="${l.w}"${dash(l.ltype === 'constructiva' ? 'continua' : l.ltype, l.ls)}/>`);
    const A = l.vec && vecArrow(doc, l); // cabeza de flecha del vector
    if (A) {
      const len = Math.min(9 + l.w * 2, A.len * K * 0.6), hw = len * 0.33, tx = X(A.tip.x), ty = Y(A.tip.y), ux = A.dir.x, uy = -A.dir.y;
      out.push(`<polygon points="${n(tx)},${n(ty)} ${n(tx - ux * len - uy * hw)},${n(ty - uy * len + ux * hw)} ${n(tx - ux * len + uy * hw)},${n(ty - uy * len - ux * hw)}" fill="${col(l.color)}"/>`);
    }
  }
  // splines y trazados: poligonal muestreada
  const polyPath = (pts, closed) => 'M' + pts.map((q) => `${X(q.x)} ${Y(q.y)}`).join(' L') + (closed ? ' Z' : '');
  for (const sp of Object.values(doc.splines || {})) {
    out.push(`<path d="${polyPath(splinePolyline(doc, sp, 16), sp.closed)}" fill="none" stroke="${col(sp.color)}" stroke-width="${sp.w}" stroke-linejoin="round"${dash(sp.ltype, sp.ls)}/>`);
  }
  for (const e of Object.values(doc.ellipses || {})) {
    out.push(`<path d="${polyPath(e.p1 && e.p2 ? ellipsePolyline(doc, e, 120) : ellipsePolyline(doc, e, 120).slice(0, -1), !(e.p1 && e.p2))}" fill="none" stroke="${col(e.color)}" stroke-width="${e.w}" stroke-linejoin="round"${dash(e.ltype, e.ls)}/>`);
  }
  for (const tr of Object.values(doc.traces || {})) {
    if (tr.pts.length < 2) continue;
    out.push(`<path d="${polyPath(tr.pts, false)}" fill="none" stroke="${col(tr.color)}" stroke-width="${tr.w}" stroke-linejoin="round"${dash(tr.ltype, tr.ls)}/>`);
  }
  // textos: ancho aproximado (0.6 de la altura por caracter) solo para alinear
  const WL = withLeadTexts(doc); doc = WL.doc; // las etiquetas de las lineas indicativas, como textos
  for (const t0 of vis.texts === false ? [] : [...Object.values(doc.texts || {}), ...WL.extra]) {
    const t = t0.lead ? { ...t0, text: textValue(doc, t0) } : shownText(doc, t0); // la etiqueta de una linea indicativa lee las variables como un texto
    const P = doc.pts[t.pt];
    if (!P) continue;
    const pose = textPose(doc, t);
    const f = textFrame(t, approx, pose.anchor);
    if (t.bg) { const pad = TEXT_BG_PAD * t.h; out.push(`<rect transform="translate(${X(P.x)} ${Y(P.y)}) rotate(${n(-pose.ang)})" x="${n((f.xmin - pad) * K)}" y="${n((-f.ymax - pad) * K)}" width="${n((f.w + 2 * pad) * K)}" height="${n((f.hh + 2 * pad) * K)}" fill="${esc(t.bg === 'auto' ? '#ffffff' : t.bg)}"/>`); } // color de fondo
    if (f.math) { // formulas: cada primitiva con su posicion (texto en su linea base, trazos como rutas)
      const els = framePrims(f, t).map((p) => (p.k === 't'
        ? `<text x="${n(p.x * K)}" y="${n(-p.y * K)}" font-size="${n(p.size * K)}" font-family="${fontCss(p.font).replace(/"/g, "'")}"${p.it ? ' font-style="italic"' : ''}${p.bold ? ' font-weight="bold"' : ''}${p.col ? ` fill="${esc(p.col)}"` : ''}>${esc(p.s)}</text>`
        : `<path d="M${p.pts.map(([x, y]) => `${n(x * K)} ${n(-y * K)}`).join(' L')}" fill="${p.fill ? (p.col ? esc(p.col) : col(t.color)) : 'none'}" stroke="${p.col ? esc(p.col) : col(t.color)}" stroke-width="${n(Math.max(p.lw * K, 0.5))}" stroke-linecap="round" stroke-linejoin="round"${p.op < 1 ? ` opacity="${n(p.op)}"` : ''}/>`));
      out.push(`<g transform="translate(${X(P.x)} ${Y(P.y)}) rotate(${n(-pose.ang)})" fill="${col(t.color)}">${els.join('')}</g>`);
      continue;
    }
    const anchor = { l: 'start', c: 'middle', r: 'end' }[pose.anchor[1]];
    const lines = f.lines.map((ln, i) => `<tspan x="${n((anchor === 'start' ? f.xmin : anchor === 'middle' ? f.xmin + f.w / 2 : f.xmin + f.w) * K)}" y="${n((-f.ymax + (i * LINE_SPACING + 0.95) * t.h) * K)}">${runsOf(ln).map((r) => (r.it ? `<tspan font-style="italic">${esc(r.s)}</tspan>` : esc(r.s))).join('')}</tspan>`).join('');
    out.push(`<text transform="translate(${X(P.x)} ${Y(P.y)}) rotate(${n(-pose.ang)})" font-family="${t.font ? fontCss(t.font).replace(/"/g, "'") : 'sans-serif'}" font-size="${n(t.h * K)}" text-anchor="${anchor}" fill="${col(t.color)}">${lines}</text>`);
  }
  // cotas
  if (vis.dims !== false) for (const L of dimLayouts(doc, view)) out.push(...(L.lead ? dimSvg(L, col(L.lead.color), `stroke="${col(L.lead.color)}" stroke-width="${L.lead.w}"${dash(L.lead.ltype, L.lead.ls)}`) : dimSvg(L, '#000000'))); // una linea indicativa, con su color, grosor y tipo
  // el lienzo crece para que quepan cotas y textos
  const ex = extraExtents(doc, view, vis);
  const m = 8;
  const sx = ex ? Math.max(0, m - ex.minX) : 0, sy = ex ? Math.max(0, m - ex.minY) : 0;
  const W2 = n(Math.max(W, ex ? ex.maxX + m : 0) + sx), H2 = n(Math.max(H, ex ? ex.maxY + m : 0) + sy);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W2}" height="${H2}" viewBox="0 0 ${W2} ${H2}">`,
    '<rect width="100%" height="100%" fill="#fff"/>',
    `<g transform="translate(${n(sx)} ${n(sy)})">`,
    ...out,
    '</g>',
    '</svg>',
  ].join('\n');
}

// DXF minimo (R12): LINE, CIRCLE, ARC, TEXT, POINT y, para las cotas, LINE/ARC/SOLID/TEXT.
// viewScale: px por unidad del dibujo con que se ven las cotas (tamano de flechas y texto).
// Los tipos de linea y colores se pierden.
export function exportDXF(doc, viewScale = 5, vis = {}) {
  doc = visibleDoc(doc);
  if (!bounds(doc)) return null;
  const rows = [];
  const g = (code, v) => rows.push(String(code), String(v));
  g(0, 'SECTION'); g(2, 'ENTITIES');
  for (const l of Object.values(doc.lines)) {
    if (isMarkAxis(l)) continue;
    const a = doc.pts[l.a], b = doc.pts[l.b];
    g(0, 'LINE'); g(8, '0'); g(10, a.x); g(20, a.y); g(30, 0); g(11, b.x); g(21, b.y); g(31, 0);
    const A = l.vec && vecArrow(doc, l); // cabeza de flecha del vector: dos lineas cortas en V
    if (A) {
      const len = Math.min((9 + l.w * 2) / (viewScale > 0 ? viewScale : 5), A.len * 0.6), hw = len * 0.33;
      for (const sg of [1, -1]) { g(0, 'LINE'); g(8, '0'); g(10, A.tip.x); g(20, A.tip.y); g(30, 0); g(11, A.tip.x - A.dir.x * len - sg * -A.dir.y * hw); g(21, A.tip.y - A.dir.y * len - sg * A.dir.x * hw); g(31, 0); }
    }
  }
  for (const c of Object.values(doc.circles)) {
    const p = doc.pts[c.c];
    g(0, 'CIRCLE'); g(8, '0'); g(10, p.x); g(20, p.y); g(30, 0); g(40, c.r);
  }
  const deg = (t) => ((((t * 180) / Math.PI) % 360) + 360) % 360;
  for (const ar of Object.values(doc.arcs || {})) {
    const p = doc.pts[ar.c], { a0, sweep } = arcOf(doc, ar);
    if (sweep > Math.PI * 2 - 1e-6) { g(0, 'CIRCLE'); g(8, '0'); g(10, p.x); g(20, p.y); g(30, 0); g(40, ar.r); continue; }
    g(0, 'ARC'); g(8, '0'); g(10, p.x); g(20, p.y); g(30, 0); g(40, ar.r); g(50, deg(a0)); g(51, deg(a0 + sweep));
  }
  for (const m of centerMarks(doc)) for (const w of cmArms(m)) {
    if (w.q) { const e = w.a0 + w.sweep; g(0, 'ARC'); g(8, '0'); g(10, w.q.x); g(20, w.q.y); g(30, 0); g(40, w.R); g(50, deg(Math.min(w.a0, e))); g(51, deg(Math.max(w.a0, e))); continue; }
    g(0, 'LINE'); g(8, '0'); g(10, m.cx); g(20, m.cy); g(30, 0); g(11, w.x2); g(21, w.y2); g(31, 0);
  }
  // splines y trazados como POLYLINE (R12) con los vertices muestreados
  const poly = (pts, closed) => {
    g(0, 'POLYLINE'); g(8, '0'); g(66, 1); g(70, closed ? 1 : 0);
    for (const q of pts) { g(0, 'VERTEX'); g(8, '0'); g(10, q.x); g(20, q.y); g(30, 0); }
    g(0, 'SEQEND'); g(8, '0');
  };
  for (const sp of Object.values(doc.splines || {})) poly(splinePolyline(doc, sp, 16), sp.closed);
  for (const e of Object.values(doc.ellipses || {})) { const part = !!(e.p1 && e.p2), P = ellipsePolyline(doc, e, 120); poly(part ? P : P.slice(0, -1), !part); }
  for (const tr of Object.values(doc.traces || {})) if (tr.pts.length >= 2) poly(tr.pts, false);
  // textos: una entidad TEXT por linea, alineada segun el punto de insercion (ancho aproximado)
  const WL = withLeadTexts(doc); doc = WL.doc; // las etiquetas de las lineas indicativas, como textos
  for (const t0 of vis.texts === false ? [] : [...Object.values(doc.texts || {}), ...WL.extra]) {
    const t = t0.lead ? { ...t0, text: textValue(doc, t0) } : shownText(doc, t0); // la etiqueta de una linea indicativa lee las variables como un texto
    const P = doc.pts[t.pt];
    if (!P) continue;
    const pose = textPose(doc, t);
    const f = textFrame(t, approx, pose.anchor);
    const a = (pose.ang * Math.PI) / 180, c0 = Math.cos(a), s0 = Math.sin(a);
    if (f.math) { // formulas: textos en su linea base y trazos como polilineas
      const W = (x, y) => ({ x: P.x + x * c0 - y * s0, y: P.y + x * s0 + y * c0 });
      for (const p of framePrims(f, t)) {
        if (p.k === 't') { const q = W(p.x, p.y); g(0, 'TEXT'); g(8, '0'); g(10, q.x); g(20, q.y); g(30, 0); g(40, p.size); g(1, p.s.replace(/\s+/g, ' ')); g(50, pose.ang); }
        else poly(p.pts.map(([x, y]) => W(x, y)), false);
      }
      continue;
    }
    const h72 = { l: 0, c: 1, r: 2 }[pose.anchor[1]];
    f.lines.forEach((ln, i) => {
      const x = h72 === 0 ? f.xmin : h72 === 1 ? f.xmin + f.w / 2 : f.xmin + f.w;
      const y = f.ymax - (i + 1) * 1.2 * t.h + 0.2 * t.h; // linea base
      const wx = P.x + x * c0 - y * s0, wy = P.y + x * s0 + y * c0;
      g(0, 'TEXT'); g(8, '0'); g(10, wx); g(20, wy); g(30, 0); g(40, t.h); g(1, plainText(ln).replace(/\s+/g, ' '));
      g(50, pose.ang); g(72, h72); g(11, wx); g(21, wy); g(31, 0); g(73, 0);
    });
  }
  // cotas como geometria: el layout esta en px de pantalla (y hacia abajo); se pasa a unidades del dibujo
  const S = viewScale > 0 ? viewScale : 5;
  const mx = (x) => x / S, my = (y) => -y / S;
  for (const L of vis.dims === false ? [] : dimLayouts(doc, { s: S, ox: 0, oy: 0 })) {
    for (const l of L.lines) { g(0, 'LINE'); g(8, '0'); g(10, mx(l[0])); g(20, my(l[1])); g(30, 0); g(11, mx(l[2])); g(21, my(l[3])); g(31, 0); }
    for (const a of L.arcs) {
      // angulos del lienzo (y hacia abajo): el del dibujo es su opuesto; ccw en pantalla = creciente en el dibujo
      const m0 = -a.a0, m1 = -a.a1;
      g(0, 'ARC'); g(8, '0'); g(10, mx(a.cx)); g(20, my(a.cy)); g(30, 0); g(40, a.r / S);
      g(50, deg(a.ccw ? m0 : m1)); g(51, deg(a.ccw ? m1 : m0));
    }
    const ga = L.size || 1;
    for (const { x, y, dx, dy, g: g1, len, hw } of L.arrows) {
      const gg = g1 || ga, ln = len ?? ARROW * gg, bx = x - dx * ln, by = y - dy * ln, nx = -dy, ny = dx, w = hw ?? ARROW * ARROW_HW * gg;
      const P = [[x, y], [bx + nx * w, by + ny * w], [bx - nx * w, by - ny * w], [bx - nx * w, by - ny * w]];
      g(0, 'SOLID'); g(8, '0');
      P.forEach(([px, py], i) => { g(10 + i, mx(px)); g(20 + i, my(py)); g(30 + i, 0); });
    }
    if (L.label && !L.label.model && hasFrame(lblOf(L.label))) { // marco de tolerancia: textos y lineas, con el motor de texto
      const F = frameLabel(L.label);
      for (const p of F.prims) {
        if (p.k === 't') { g(0, 'TEXT'); g(8, '0'); g(10, mx(F.cx + p.x)); g(20, my(F.cy - p.y)); g(30, 0); g(40, p.size / S); g(1, p.s.replace(/\s+/g, ' ')); }
        else poly(p.pts.map(([x, y]) => ({ x: mx(F.cx + x), y: my(F.cy - y) })), false);
      }
    } else if (L.label && !L.label.model) {
      g(0, 'TEXT'); g(8, '0'); g(10, mx(L.label.x)); g(20, my(L.label.y)); g(30, 0); g(40, (11 * (L.label.px || 12)) / 12 / S); g(1, (L.label.underline ? '%%u' : '') + lblOf(L.label).replace(/\u2300/g, '%%c'));
      if (L.label.italic) g(51, 15); // cota de referencia: oblicuo
      const ex = L.label.edge === 'l' ? L.label.x + 4 * (L.label.px || 12) / 12 : L.label.edge === 'r' ? L.label.x - 4 * (L.label.px || 12) / 12 : L.label.x; // el borde cercano a la llamada: alineado a la izquierda o a la derecha
      g(72, L.label.edge === 'l' ? 0 : L.label.edge === 'r' ? 2 : 1); g(11, mx(ex)); g(21, my(L.label.y)); g(31, 0); g(73, 2);
    }
  }
  for (const p of Object.values(doc.pts)) if (!p.auto) { g(0, 'POINT'); g(8, '0'); g(10, p.x); g(20, p.y); g(30, 0); }
  g(0, 'ENDSEC'); g(0, 'EOF');
  return rows.join('\r\n') + '\r\n';
}

// Clase de linea de un elemento: tipo de linea + color + grosor. El corte laser se filtra por clase.
export const styleKey = (e) => `${e.ltype ?? 'continua'}|${e.color ?? 'auto'}|${e.w ?? 2}`;
// Clases presentes en el dibujo, con cuantos elementos tiene cada una (lineas, circulos, arcos y splines).
export function laserClasses(doc) {
  const m = new Map();
  const lb = leadBodies(doc); // el cuerpo de una linea indicativa es una anotacion: no se corta
  for (const set of [doc.lines, doc.circles, doc.arcs || {}, doc.splines || {}, doc.ellipses || {}]) {
    for (const [id, e] of Object.entries(set)) {
      if (lb.has(id)) continue;
      const key = styleKey(e);
      if (!m.has(key)) { const [ltype, color, w] = key.split('|'); m.set(key, { key, ltype, color, w: Number(w), count: 0 }); }
      m.get(key).count++;
    }
  }
  return [...m.values()].sort((a, b) => (a.ltype === 'continua' ? 0 : 1) - (b.ltype === 'continua' ? 0 : 1) || b.w - a.w || b.count - a.count);
}

// SVG para corte laser: a escala real (1 unidad del dibujo = unit mm), solo lineas, circulos, arcos y
// splines (curvas Bezier exactas), sin cotas, textos, puntos ni rellenos. El origen queda en la esquina
// superior izquierda del contenido. Cada clase de linea (tipo + color + grosor) se manda a "corte",
// "marcado" (otro color, p. ej. pliegues) o se omite.
// o: { unit (mm por unidad), stroke (mm), cutColor, markColor, modes: { claseKey: 'cut'|'mark'|'skip' },
//      onlyContinuous (compatibilidad: sin modes, corta solo el trazo continuo) }
export function exportSVGLaser(doc, o = {}) {
  doc = visibleDoc(doc);
  const unit = Number(o.unit) > 0 ? Number(o.unit) : 1;
  const stroke = Number(o.stroke) > 0 ? Number(o.stroke) : 0.1;
  const cutColor = o.cutColor || o.color || '#ff0000', markColor = o.markColor || '#0000ff';
  const modeOf = (e) => {
    if (o.modes) return o.modes[styleKey(e)] || 'skip';
    return o.onlyContinuous === false || (e.ltype ?? 'continua') === 'continua' ? 'cut' : 'skip';
  };
  const lb = leadBodies(doc); // el cuerpo de una linea indicativa es una anotacion: no se corta
  const pick = (set) => Object.entries(set || {}).filter(([id]) => !lb.has(id)).map(([, e]) => ({ e, mode: modeOf(e) })).filter((x) => x.mode !== 'skip');
  const lines = pick(doc.lines), circles = pick(doc.circles), arcs = pick(doc.arcs), splines = pick(doc.splines), ellipses = pick(doc.ellipses);
  const xs = [], ys = [];
  const add = (x, y) => { xs.push(x); ys.push(y); };
  for (const { e: l } of lines) { add(doc.pts[l.a].x, doc.pts[l.a].y); add(doc.pts[l.b].x, doc.pts[l.b].y); }
  for (const { e: c } of circles) { const p = doc.pts[c.c]; add(p.x - c.r, p.y - c.r); add(p.x + c.r, p.y + c.r); }
  for (const { e: a } of arcs) for (const q of arcSamples(doc, a)) add(q.x, q.y);
  for (const { e: sp } of splines) for (const q of splinePolyline(doc, sp, 24)) add(q.x, q.y);
  for (const { e } of ellipses) for (const q of ellipsePolyline(doc, e, 90)) add(q.x, q.y);
  if (!xs.length) return null;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const f = (v) => Math.round(v * 1e4) / 1e4;
  const X = (x) => f((x - x0) * unit), Y = (y) => f((y1 - y) * unit);
  const W = f((x1 - x0) * unit), H = f((y1 - y0) * unit);
  const out = { cut: [], mark: [] };
  for (const { e: l, mode } of lines) out[mode].push(`<path d="M${X(doc.pts[l.a].x)} ${Y(doc.pts[l.a].y)} L${X(doc.pts[l.b].x)} ${Y(doc.pts[l.b].y)}"/>`);
  for (const { e: c, mode } of circles) { const p = doc.pts[c.c]; out[mode].push(`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${f(c.r * unit)}"/>`); }
  for (const { e: a, mode } of arcs) {
    const p = doc.pts[a.c], { a0, sweep } = arcOf(doc, a), r = f(a.r * unit);
    const pt = (t) => `${X(p.x + a.r * Math.cos(t))} ${Y(p.y + a.r * Math.sin(t))}`;
    if (sweep > Math.PI * 2 - 1e-6) out[mode].push(`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${r}"/>`);
    else out[mode].push(`<path d="M${pt(a0)} A${r} ${r} 0 ${sweep > Math.PI ? 1 : 0} 0 ${pt(a0 + sweep)}"/>`);
  }
  for (const { e: sp, mode } of splines) {
    const segs = splineBezier(sp.pts.map((id) => doc.pts[id]), sp.closed, sp.ts);
    if (!segs.length) continue;
    const q = (pt) => `${X(pt.x)} ${Y(pt.y)}`;
    out[mode].push(`<path d="M${q(segs[0].p0)} ${segs.map((b) => `C${q(b.c1)} ${q(b.c2)} ${q(b.p1)}`).join(' ')}${sp.closed ? ' Z' : ''}"/>`);
  }
  for (const { e, mode } of ellipses) {
    const part = !!(e.p1 && e.p2), P = ellipsePolyline(doc, e, 180);
    out[mode].push(`<path d="M${(part ? P : P.slice(0, -1)).map((q) => `${X(q.x)} ${Y(q.y)}`).join(' L')}${part ? '' : ' Z'}"/>`);
  }
  const grp = (id, color, items) => (items.length ? [`<g id="${id}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">`, ...items, '</g>'] : []);
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">`,
    ...grp('corte', cutColor, out.cut),
    ...grp('marcado', markColor, out.mark),
    '</svg>',
  ].join('\n');
  return { svg, width: W, height: H, count: out.cut.length + out.mark.length, cut: out.cut.length, mark: out.mark.length };
}
