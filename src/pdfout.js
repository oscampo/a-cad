// PDF vectorial propio (sin el dialogo de imprimir): cada hoja es la lista de dibujo de un SvgCtx (svgctx.js), escrita con pdf-lib.
// El texto queda como texto, con fuentes incrustadas (solo las letras que se usan): TeX Gyre Termes para Times y Liberation para
// Arial/Helvetica y Courier New, que miden igual que las de la pantalla, asi lo medido en la pantalla calza en el PDF. Una fuente de la pantalla sin equivalente (Palatino,
// Optima…) sale en la Liberation mas parecida, estirada o comprimida a lo ancho para ocupar exactamente lo que ocupa en la pantalla.
// Unidades: las del lienzo (px a 96 por pulgada); la pagina es en puntos (72 por pulgada), con y hacia abajo como el lienzo.
import { PDFDocument, PDFDict, PDFName, PDFStream, PDFOperator, PDFOperatorNames as OP, pushGraphicsState, popGraphicsState, concatTransformationMatrix, moveTo, lineTo, appendBezierCurve, closePath, stroke, fill, clip, clipEvenOdd, endPath, setLineWidth, setLineCap, setLineJoin, setDashPattern, setFillingRgbColor, setStrokingRgbColor, setGraphicsState, beginText, endText, setFontAndSize, setTextMatrix, showText, drawObject } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const PT = 72 / 96; // puntos por px

// Familias de la pantalla -> Liberation (serif, sans o mono), por el nombre de la familia CSS.
export function fontOf(css) {
  const m = /^\s*((?:(?:italic|oblique|normal|bold|bolder|lighter|[1-9]00|small-caps)\s+)*)(\d*\.?\d+)px\s*(?:\/\S+\s+)?(.*)$/i.exec(css || '') || [];
  const pre = (m[1] || '').toLowerCase(), size = parseFloat(m[2]) || 10, fam = (m[3] || '').toLowerCase();
  const italic = /italic|oblique/.test(pre), bold = /bold|[6-9]00/.test(pre);
  const first = fam.split(',')[0] || '';
  const kind = /courier|menlo|consolas|mono|typewriter/.test(first) ? 'mono'
    : /times|georgia|palatino|book antiqua|serif/.test(first) && !/sans-serif/.test(first) ? 'serif'
      : /^\s*serif\s*$/.test(fam) ? 'serif' : 'sans';
  return { kind, italic, bold, size };
}
// serif: TeX Gyre Termes (clon de Times: mismo diseño y mismos anchos); lo que no tiene, de Liberation Serif.
const FILE = { termes: 'TeXGyreTermes', serif: 'LiberationSerif', sans: 'LiberationSans', mono: 'LiberationMono' };
const EXT = { termes: '.otf' };
const CHAIN = { serif: ['termes', 'serif', 'sans', 'mono'], sans: ['sans', 'serif', 'mono'], mono: ['mono', 'sans', 'serif'] };
const styleName = (it, b) => (b && it ? 'BoldItalic' : b ? 'Bold' : it ? 'Italic' : 'Regular');

// Colores CSS -> {r, g, b, a} en 0..1. norm: el navegador traduce lo demas (nombres, hsl) a #rrggbb o rgba().
export function parseColor(c, norm) {
  let s = String(c ?? '').trim().toLowerCase();
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (!m && !/^rgba?\(/.test(s) && norm) { s = norm(s); m = /^#([0-9a-f]{3,8})$/.exec(s); }
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join('');
    const v = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
    return { r: v(0), g: v(2), b: v(4), a: h.length === 8 ? v(6) : 1 };
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+)(%?))?\s*\)$/.exec(s);
  if (m) return { r: m[1] / 255, g: m[2] / 255, b: m[3] / 255, a: m[4] == null ? 1 : m[5] ? m[4] / 100 : +m[4] };
  return { r: 0, g: 0, b: 0, a: 1 };
}

// Letras que ninguna Liberation tiene: la mas parecida que si tienen (si tampoco, se deja y sale el recuadro vacio).
const SUBST = { '⋅': '·', '∙': '·', '⋮': '⁞', '⋯': '…', '⋱': '…', '−': '-', '′': "'", '″': '"', '⟨': '<', '⟩': '>', '∗': '*', '▶': '►', '✓': '√', '✔': '√', '✗': '×', '✘': '×' }; 

// Letras que ninguna fuente tiene y que son otra girada media vuelta: ∇ es Δ al reves. Se dibuja el contorno de esa otra, con el
// grosor de su fuente; como texto no, porque al copiar del PDF saldria la otra letra.
const TURNED = { '∇': 'Δ' };
// El contorno de una letra girada media vuelta sobre su centro, desde x en la linea base y (hacia abajo): operadores de PDF.
function turnedGlyph(glyph, k, hs, x, y) {
  const b = glyph.path.bbox, X = (u) => x + (b.minX + b.maxX - u) * k * hs, Y = (v) => y - (b.minY + b.maxY - v) * k;
  const o = []; let px = 0, py = 0;
  for (const { command, args: a } of glyph.path.commands) {
    if (command === 'closePath') { o.push(closePath()); continue; }
    if (command === 'moveTo') o.push(moveTo(X(a[0]), Y(a[1])));
    else if (command === 'lineTo') o.push(lineTo(X(a[0]), Y(a[1])));
    else {
      const c = command === 'bezierCurveTo' ? a : [px + (a[0] - px) * 2 / 3, py + (a[1] - py) * 2 / 3, a[2] + (a[0] - a[2]) * 2 / 3, a[3] + (a[1] - a[3]) * 2 / 3, a[2], a[3]]; // cuadratica -> cubica
      o.push(appendBezierCurve(X(c[0]), Y(c[1]), X(c[2]), Y(c[3]), X(c[4]), Y(c[5])));
    }
    [px, py] = a.slice(-2);
  }
  return [...o, fill()];
}

// pages: [{ ctx: SvgCtx, wmm, hmm }]. loadFont(nombre de archivo sin extension) -> ArrayBuffer. loadImage(it) -> {bytes, png} o null.
export async function buildPdf(pages, { loadFont, loadImage, norm, title = 'A-CAD' } = {}) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(title); pdf.setCreator('A-CAD'); pdf.setProducer('A-CAD (pdf-lib)');
  // cada fuente se lee una vez (para saber que letras tiene) y se incrusta solo si se usa
  const faces = new Map(), embeds = new Map(), missing = new Set();
  const getFont = (kind, it, b) => {
    const k = FILE[kind] + '-' + styleName(it, b) + (EXT[kind] || '.ttf');
    if (!faces.has(k)) faces.set(k, (async () => { const bytes = await loadFont(k); return { k, bytes, fk: fontkit.create(new Uint8Array(bytes)) }; })());
    return faces.get(k);
  };
  // las OTF (CFF) van enteras: el recorte de pdf-lib las deja invalidas (pdftoppm no las lee); las TTF, solo con las letras usadas
  const emb = (F) => { if (!embeds.has(F.k)) embeds.set(F.k, pdf.embedFont(F.bytes, { subset: !F.k.endsWith('.otf') })); return embeds.get(F.k); };
  const has = (F, ch) => { const cp = ch.codePointAt(0); return cp < 32 || F.fk.hasGlyphForCodePoint(cp); };
  const colorCache = new Map(), col = (c) => { if (!colorCache.has(c)) colorCache.set(c, parseColor(c, norm)); return colorCache.get(c); };

  for (const { ctx, wmm, hmm } of pages) {
    ctx.close();
    const Wpt = (wmm / 25.4) * 72, Hpt = (hmm / 25.4) * 72;
    const page = pdf.addPage([Wpt, Hpt]);
    const gsKeys = new Map(); // opacidad -> nombre del estado grafico
    const gs = (fa, sa) => {
      const key = fa.toFixed(3) + '/' + sa.toFixed(3);
      if (!gsKeys.has(key)) gsKeys.set(key, page.node.newExtGState('GS', pdf.context.obj({ Type: 'ExtGState', ca: fa, CA: sa })));
      return gsKeys.get(key);
    };
    const ops = [pushGraphicsState(), concatTransformationMatrix(PT, 0, 0, -PT, 0, Hpt)];
    const pathOps = (segs) => {
      const o = [];
      for (const s of segs) {
        if (s[0] === 'M') o.push(moveTo(s[1], s[2]));
        else if (s[0] === 'L') o.push(lineTo(s[1], s[2]));
        else if (s[0] === 'C') o.push(appendBezierCurve(s[1], s[2], s[3], s[4], s[5], s[6]));
        else o.push(closePath());
      }
      return o;
    };
    const cm = (m) => (m ? [concatTransformationMatrix(...m)] : []);
    const CAP = { butt: 0, round: 1, square: 2 }, JOIN = { miter: 0, round: 1, bevel: 2 };
    for (const it of ctx.items) {
      if (it.t === 'path') {
        const c = col(it.fill ?? it.stroke), a = c.a * (it.alpha ?? 1);
        if (a <= 0) continue;
        ops.push(pushGraphicsState(), ...cm(it.tr));
        if (a < 1) ops.push(setGraphicsState(gs(a, a)));
        if (it.fill != null) {
          ops.push(setFillingRgbColor(c.r, c.g, c.b), ...pathOps(it.segs), it.rule === 'evenodd' ? PDFOperator.of(OP.FillEvenOdd) : fill());
        } else {
          ops.push(setStrokingRgbColor(c.r, c.g, c.b), setLineWidth(it.lw), setLineCap(CAP[it.cap] ?? 0), setLineJoin(JOIN[it.join] ?? 0));
          if (it.dash) ops.push(setDashPattern(it.dash, it.dashOff || 0));
          ops.push(...pathOps(it.segs), stroke());
        }
        ops.push(popGraphicsState());
      } else if (it.t === 'clip') {
        ops.push(pushGraphicsState(), ...cm(it.tr), ...pathOps(it.segs.length ? it.segs : [['M', 0, 0]]), it.rule === 'evenodd' ? clipEvenOdd() : clip(), endPath());
        if (it.tr) { const [a, b, c, d, e, f] = it.tr, det = a * d - b * c; ops.push(concatTransformationMatrix(d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det)); } // el recorte queda; la matriz vuelve
      } else if (it.t === 'end') ops.push(popGraphicsState());
      else if (it.t === 'text') {
        const c = col(it.color), a = c.a * (it.alpha ?? 1);
        if (a <= 0) continue;
        const fo = fontOf(it.font), order = CHAIN[fo.kind], F = await getFont(order[0], fo.italic, fo.bold);
        // tramos: cada letra con la primera fuente que la tiene (la del texto, luego las otras dos); si ninguna, su reemplazo
        const runs = [], EM = 0.9; // ⚠ (los avisos de error): ninguna fuente lo tiene; se dibuja (triangulo y signo), de 0.9 em de ancho
        for (let ch of it.s) {
          if (ch === '⚠' && ![F, ...await Promise.all(order.slice(1).map((k) => getFont(k, fo.italic, fo.bold)))].some((G) => has(G, ch))) { runs.push({ warn: true }); continue; }
          let FF = null;
          for (const k of order) { const G = k === order[0] ? F : await getFont(k, fo.italic, fo.bold); if (has(G, ch)) { FF = G; break; } }
          if (!FF && SUBST[ch]) { ch = SUBST[ch]; for (const k of order) { const G = await getFont(k, fo.italic, fo.bold); if (has(G, ch)) { FF = G; break; } } }
          if (!FF && TURNED[ch]) {
            let G = null;
            for (const k of order) { const g = await getFont(k, fo.italic, fo.bold); if (has(g, TURNED[ch])) { G = g.fk; break; } }
            if (G) { runs.push({ turned: G.glyphForCodePoint(TURNED[ch].codePointAt(0)), k: fo.size / G.unitsPerEm }); continue; }
          }
          if (!FF) { missing.add(ch); FF = F; }
          const last = runs[runs.length - 1];
          if (last?.F === FF) last.s += ch; else runs.push({ F: FF, s: ch });
        }
        for (const r of runs) if (r.F) r.f = await emb(r.F);
        const rw = (r) => (r.warn ? EM * fo.size : r.turned ? r.turned.advanceWidth * r.k : r.f.widthOfTextAtSize(r.s, fo.size));
        const wpdf = runs.reduce((w, r) => w + rw(r), 0);
        const hs = wpdf > 0 && it.w > 0 ? Math.max(0.5, Math.min(2, it.w / wpdf)) : 1; // a lo ancho, lo que mide en la pantalla
        ops.push(pushGraphicsState(), ...cm(it.tr));
        if (a < 1) ops.push(setGraphicsState(gs(a, a)));
        ops.push(setFillingRgbColor(c.r, c.g, c.b), setStrokingRgbColor(c.r, c.g, c.b));
        let x = it.x;
        for (const r of runs) {
          const w = rw(r) * hs;
          if (r.warn) { // triangulo de contorno con la base en la linea base, y el signo de admiracion dentro
            const z = fo.size, y = it.y, x0 = x + 0.05 * z, x1 = x + w - 0.05 * z, xm = (x0 + x1) / 2, top = y - 0.78 * z;
            ops.push(setLineWidth(0.075 * z), setLineJoin(1), setLineCap(1), moveTo(x0, y), lineTo(x1, y), lineTo(xm, top), closePath(), stroke(),
              setLineWidth(0.085 * z), moveTo(xm, top + 0.25 * z), lineTo(xm, y - 0.27 * z), stroke(),
              moveTo(xm + 0.05 * z, y - 0.13 * z), appendBezierCurve(xm + 0.05 * z, y - 0.1 * z, xm + 0.028 * z, y - 0.08 * z, xm, y - 0.08 * z),
              appendBezierCurve(xm - 0.028 * z, y - 0.08 * z, xm - 0.05 * z, y - 0.1 * z, xm - 0.05 * z, y - 0.13 * z),
              appendBezierCurve(xm - 0.05 * z, y - 0.16 * z, xm - 0.028 * z, y - 0.18 * z, xm, y - 0.18 * z),
              appendBezierCurve(xm + 0.028 * z, y - 0.18 * z, xm + 0.05 * z, y - 0.16 * z, xm + 0.05 * z, y - 0.13 * z), fill());
          } else if (r.turned) ops.push(...turnedGlyph(r.turned, r.k, hs, x, it.y));
          else ops.push(beginText(), setFontAndSize(fontName(page, r.f), fo.size), setTextMatrix(hs, 0, 0, -1, x, it.y), showText(r.f.encodeText(r.s)), endText());
          x += w;
        }
        ops.push(popGraphicsState());
      } else if (it.t === 'image') {
        const im = loadImage ? await loadImage(it) : null;
        if (!im) continue;
        const emb = im.png ? await pdf.embedPng(im.bytes) : await pdf.embedJpg(im.bytes);
        const name = page.node.newXObject('Im', emb.ref);
        ops.push(pushGraphicsState(), ...cm(it.tr));
        if (it.alpha < 1) ops.push(setGraphicsState(gs(it.alpha, it.alpha)));
        ops.push(concatTransformationMatrix(it.w, 0, 0, -it.h, it.x, it.y + it.h), drawObject(name), popGraphicsState());
      }
    }
    ops.push(popGraphicsState());
    page.pushOperators(...ops);
  }
  await pdf.flush();
  fixOpenType(pdf, await Promise.all([...embeds].filter(([k]) => k.endsWith('.otf')).map(([, f]) => f)));
  const bytes = await pdf.save();
  return { bytes, missing: [...missing] };
}

// El nombre de la fuente en los recursos de la pagina (uno por fuente y pagina).
function fontName(page, f) {
  const cache = (page.__acadFonts ||= new Map());
  if (!cache.has(f)) cache.set(f, page.node.newFontDictionary(f.name, f.ref));
  return cache.get(f);
}

// pdf-lib incrusta una OpenType con contornos CFF (las .otf) como si fuera TrueType (CIDFontType2 + FontFile2), lo que la especificacion
// no permite (y un visor estricto puede rechazar): se declara como lo que es, CIDFontType0 + FontFile3 /OpenType. Va entera (sin
// recortar), asi los CID que escribio pdf-lib (los numeros de glifo) siguen valiendo. fonts: las PDFFont de las .otf.
function fixOpenType(pdf, fonts) {
  const N = (s) => PDFName.of(s), ctx = pdf.context;
  for (const f of fonts) {
    const t0 = ctx.lookup(f.ref, PDFDict), cid = t0 && ctx.lookup(t0.lookup(N('DescendantFonts')).get(0), PDFDict);
    const fd = cid && ctx.lookup(cid.get(N('FontDescriptor')), PDFDict), ref = fd?.get(N('FontFile2'));
    const st = ref && ctx.lookup(ref);
    if (!(st instanceof PDFStream) || cid.get(N('Subtype')) !== N('CIDFontType2')) continue;
    cid.set(N('Subtype'), N('CIDFontType0')); cid.delete(N('CIDToGIDMap'));
    fd.delete(N('FontFile2')); fd.set(N('FontFile3'), ref); st.dict.set(N('Subtype'), N('OpenType'));
  }
}
