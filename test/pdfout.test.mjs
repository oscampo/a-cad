// PDF propio: la lista de dibujo de una hoja escrita con pdf-lib y las fuentes Liberation (public/fonts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SvgCtx } from '../src/svgctx.js';
import { buildPdf, fontOf, parseColor } from '../src/pdfout.js';
import { PDFDocument, PDFName } from 'pdf-lib';

let passed = 0;
const t = async (name, fn) => { await fn(); passed++; console.log('ok  ' + name); };
const fake = () => { const m = { font: '', textBaseline: 'alphabetic', textAlign: 'left' }; m.measureText = (s) => { const px = parseFloat(/(\d*\.?\d+)px/.exec(m.font)[1]); return { width: s.length * px * 0.5, actualBoundingBoxAscent: px * 0.7 }; }; return m; };
const loadFont = async (k) => readFileSync(new URL(`../public/fonts/${k}`, import.meta.url));

await t('la fuente de la pantalla elige la Liberation: serif, sans o mono, con cursiva y negrita', () => {
  assert.deepEqual(fontOf('italic 12px "Times New Roman", Times, Georgia, serif'), { kind: 'serif', italic: true, bold: false, size: 12 });
  assert.deepEqual(fontOf('bold 9.5px "Courier New", Menlo, monospace'), { kind: 'mono', italic: false, bold: true, size: 9.5 });
  assert.equal(fontOf('10px -apple-system, system-ui, "Segoe UI", sans-serif').kind, 'sans');
  assert.equal(fontOf('10px Palatino, "Palatino Linotype", serif').kind, 'serif');
  assert.equal(fontOf('italic bold 14px "Helvetica Neue", Helvetica, Arial, sans-serif').bold, true);
});

await t('colores: #rgb, #rrggbbaa, rgb() y rgba()', () => {
  assert.deepEqual(parseColor('#f00'), { r: 1, g: 0, b: 0, a: 1 });
  const c = parseColor('#00000033'); assert.equal(c.r, 0); assert.ok(Math.abs(c.a - 0.2) < 1e-9);
  assert.deepEqual(parseColor('rgb(255, 0, 255)'), { r: 1, g: 0, b: 1, a: 1 });
  assert.equal(parseColor('rgba(0,0,0,0.5)').a, 0.5);
  assert.equal(parseColor('blue', () => '#0000ff').b, 1); // los nombres los traduce el navegador
});

await t('una hoja: tamaño exacto, trazos, rellenos, recorte, texto con griego y simbolos', async () => {
  const W = 215.9 * 96 / 25.4, H = 279.4 * 96 / 25.4, c = new SvgCtx(W, H, fake());
  c.strokeStyle = '#00000080'; c.lineWidth = 2; c.setLineDash([4, 2]); c.beginPath(); c.arc(100, 100, 30, 0, 7); c.stroke();
  const p = c.newPath(); p.rect(10, 10, 50, 50); p.rect(20, 20, 10, 10); c.fillStyle = 'rgba(255,0,0,0.4)'; c.fill(p, 'evenodd');
  c.save(); c.beginPath(); c.rect(0, 0, 300, 300); c.clip(); c.font = 'italic 16px "Times New Roman", serif'; c.fillStyle = '#000'; c.fillText('θ_i := ∑ n⋅δ ≤ √x ⋮ … a = ⚠', 40, 200); c.restore();
  c.save(); c.translate(50, 400); c.rotate(-Math.PI / 2); c.font = '10px sans-serif'; c.fillText('eje y', 0, 0); c.restore();
  const { bytes, missing } = await buildPdf([{ ctx: c, wmm: 215.9, hmm: 279.4 }, { ctx: new SvgCtx(W, H, fake()), wmm: 215.9, hmm: 279.4 }], { loadFont });
  assert.deepEqual(missing, []); // todo tiene letra (⋅ y ⋮ por su reemplazo)
  const doc = await PDFDocument.load(bytes);
  assert.equal(doc.getPageCount(), 2);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 612) < 0.01 && Math.abs(height - 792) < 0.01, width + ' x ' + height); // carta: 8.5 x 11 pulgadas
  const base = doc.context.enumerateIndirectObjects().map(([, o]) => o?.get?.(PDFName.of('BaseFont'))?.toString()).filter(Boolean).join(' ');
  assert.match(base, /TeXGyreTermes-Italic/); // Times: Termes assert.match(base, /LiberationSans-\d/); assert.doesNotMatch(base, /Mono/); // solo las que se usan
  assert.ok(bytes.length < 200000, 'con subconjuntos de letras: ' + bytes.length);
});

console.log(`\n${passed} pruebas del PDF propio pasaron`);
