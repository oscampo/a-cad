// PDF propio: la lista de dibujo de una hoja escrita con pdf-lib y las fuentes Liberation (public/fonts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SvgCtx } from '../src/svgctx.js';
import { buildPdf, fontOf, parseColor } from '../src/pdfout.js';
import { layoutMath } from '../src/mathlayout.js';
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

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
  assert.deepEqual(missing, []); // todo tiene letra (⋅ sale como ·)
  const doc = await PDFDocument.load(bytes);
  assert.equal(doc.getPageCount(), 2);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 612) < 0.01 && Math.abs(height - 792) < 0.01, width + ' x ' + height); // carta: 8.5 x 11 pulgadas
  const base = doc.context.enumerateIndirectObjects().map(([, o]) => o?.get?.(PDFName.of('BaseFont'))?.toString()).filter(Boolean).join(' ');
  assert.match(base, /TeXGyreTermes-Italic/); // Times: Termes assert.match(base, /LiberationSans-\d/); assert.doesNotMatch(base, /Mono/); // solo las que se usan
  assert.ok(bytes.length < 200000, 'con subconjuntos de letras: ' + bytes.length);
});

// Lo que dibuja una fórmula: los símbolos de asciimath.js y mathlayout.js, y las letras de \bbb, \cc y \fr
const formula = () => {
  const c = new Set(['▸', '▾']); // los scripts plegados y desplegados
  for (const f of ['asciimath', 'mathlayout']) for (const m of readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').matchAll(/'([^\x00-\x7f\u{e000}-\u{f8ff}])'/gu)) c.add(m[1]); // sin las marcas internas (uso privado)
  const az = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (const k of ['bbb', 'cc', 'fr']) for (const x of az) for (const r of layoutMath(`\\${k}(${x})`, false, (s) => s.length * 0.5, 'serif').ops) for (const y of r.s || '') c.add(y);
  return c;
};
const pagina = (s, font = 'italic 16px "Times New Roman", serif') => { const c = new SvgCtx(400, 400, fake()); c.font = font; c.fillStyle = '#000'; c.fillText(s, 20, 200); return [{ ctx: c, wmm: 100, hmm: 100 }]; };

await t('todo símbolo que dibuja una fórmula tiene letra en el PDF', async () => {
  const todos = [...formula()]; assert.ok(todos.includes('𝔸') && todos.includes('𝒜') && todos.includes('𝔄') && todos.includes('∇') && todos.length > 250, String(todos.length));
  for (const font of ['italic 16px "Times New Roman", serif', 'bold 16px "Segoe UI", sans-serif', '16px "Courier New", monospace']) {
    const { missing } = await buildPdf(pagina(todos.join(''), font), { loadFont });
    assert.deepEqual(missing, [], 'agrégalo a tools/build-pdf-symbols.mjs: ' + missing.join(' '));
  }
});

// Las letras que quedan escritas en el PDF (las que se copian), en hexadecimal
const letras = async (bytes) => (await PDFDocument.load(bytes)).context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream).map(([, o]) => { try { return new TextDecoder('latin1').decode(decodePDFRawStream(o).decode()); } catch { return ''; } }).filter((x) => x.includes('beginbfchar')).join(' ');
const tiene = (cmaps, ch) => new RegExp(`> <${ch.codePointAt(0).toString(16).padStart(4, '0')}>`, 'i').test(cmaps);

await t('los símbolos van como texto (se pueden copiar), y su fuente solo se pide si hacen falta', async () => {
  const pide = async (s) => { const k = []; const r = await buildPdf(pagina(s), { loadFont: (f) => { k.push(f); return loadFont(f); } }); return { ...r, stix: k.some((f) => /STIX/.test(f)) }; };
  assert.equal((await pide('▶ a·b ⋅ c − 1 = ∫ x')).stix, false); // el ⋅ del producto sale como · y ▶ como ►, que se ven igual
  const { bytes, stix } = await pide('∇·J ∈ ℝ'); assert.equal(stix, true);
  const cmaps = await letras(bytes);
  for (const ch of '∇∈ℝ') assert.ok(tiene(cmaps, ch), ch);
});

await t('⋮ ⋯ ⋱ ⟨ ⟩ ✓ salen tal cual; el parecido (… < > √) solo sin la fuente de símbolos', async () => {
  const s = '⋮⋯⋱⟨x⟩✓✔✗', sans = '16px "Segoe UI", sans-serif'; // Liberation Sans va recortada: su lista trae solo las letras usadas (Termes va entera)
  const con = await buildPdf(pagina(s, sans), { loadFont }), a = await letras(con.bytes);
  assert.deepEqual(con.missing, []);
  for (const ch of '⋮⋯⋱⟨⟩✓×') assert.ok(tiene(a, ch), ch); // ✔ sale como ✓; ✗ no está en STIX Two Math y sale como ×
  for (const ch of '⁞…<>√') assert.ok(!tiene(a, ch), ch);
  const sin = await buildPdf(pagina(s, sans), { loadFont: (f) => { if (/STIX/.test(f)) throw new Error('sin conexión'); return loadFont(f); } }), b = await letras(sin.bytes);
  assert.deepEqual(sin.missing, []);
  for (const ch of '⁞…<>√×') assert.ok(tiene(b, ch), ch);
});

await t('sin conexión y sin la fuente de símbolos, el PDF sale y el aviso los nombra', async () => {
  const { bytes, missing } = await buildPdf(pagina('a ∈ b'), { loadFont: (f) => { if (/STIX/.test(f)) throw new Error('sin conexión'); return loadFont(f); } });
  assert.deepEqual(missing, ['∈']); assert.ok(bytes.length > 1000);
});

console.log(`\n${passed} pruebas del PDF propio pasaron`);
