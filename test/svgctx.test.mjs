// Hoja vectorial: el contexto que escribe SVG con la misma API de dibujo que la pantalla (para imprimir y guardar como PDF).
import assert from 'node:assert/strict';
import { SvgCtx } from '../src/svgctx.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
// medidor de mentira: cada letra mide 0.5 em; la linea base «middle» queda 0.3 em por encima de la alfabetica
const fake = () => { const m = { font: '', textBaseline: 'alphabetic', textAlign: 'left' }; m.measureText = (s) => { const px = parseFloat(/(\d*\.?\d+)px/.exec(m.font)[1]); return { width: s.length * px * 0.5, actualBoundingBoxAscent: px * 0.7 - (m.textBaseline === 'middle' ? px * 0.3 : 0) }; }; return m; };
const ctx = () => new SvgCtx(100, 100, fake());

t('trazo: camino, grosor, guiones y extremos; lo que queda fuera de la hoja no se escribe', () => {
  const c = ctx();
  c.strokeStyle = '#f00'; c.lineWidth = 2; c.setLineDash([4, 2]); c.lineCap = 'round';
  c.beginPath(); c.moveTo(10, 10); c.lineTo(50, 10); c.stroke();
  c.beginPath(); c.moveTo(500, 500); c.lineTo(600, 600); c.stroke(); // fuera
  const s = c.toSVG('10mm', '10mm');
  assert.match(s, /<path d="M10 10L50 10" fill="none" stroke="#f00" stroke-width="2" stroke-linecap="round" stroke-miterlimit="10" stroke-dasharray="4 2"\/>/);
  assert.equal(s.match(/<path/g).length, 1);
  assert.match(s, /viewBox="0 0 100 100" width="10mm" height="10mm"/);
});

t('arco: media vuelta y vuelta entera con curvas de Bezier (una por cuarto de vuelta), en el sentido de canvas', () => {
  const c = ctx();
  c.beginPath(); c.arc(50, 50, 10, 0, Math.PI); c.stroke();
  c.beginPath(); c.arc(50, 50, 10, 0, 7); c.stroke();
  const s = c.toSVG('1mm', '1mm');
  assert.match(s, /d="M60 50C60 55.52 55.52 60 50 60C44.48 60 40 55.52 40 50"/); // por abajo: en canvas el angulo crece hacia y positivo
  assert.match(s, /d="M60 50(C[^C"]+){4}"/);
});

t('transformacion: traslada y escala los puntos y el grosor; rotar y restaurar', () => {
  const c = ctx();
  c.save(); c.translate(10, 20); c.scale(2, 2); c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(5, 0); c.stroke(); c.restore();
  c.beginPath(); c.moveTo(0, 0); c.lineTo(5, 0); c.stroke();
  const s = c.toSVG('1mm', '1mm');
  assert.match(s, /d="M10 20L20 20"[^>]*stroke-width="3"/);
  assert.match(s, /d="M0 0L5 0"[^>]*stroke-width="1"/); // lineWidth vuelve a 1 con restore
});

t('relleno con un camino propio y evenodd; recorte abre y cierra un grupo', () => {
  const c = ctx();
  const p = c.newPath(); p.rect(0, 0, 50, 50); p.rect(10, 10, 10, 10);
  c.save(); c.globalAlpha = 0.5; c.fillStyle = 'blue'; c.fill(p, 'evenodd'); c.clip(p, 'evenodd');
  c.fillRect(0, 0, 100, 100); c.restore();
  const s = c.toSVG('1mm', '1mm');
  assert.match(s, /fill="blue" fill-rule="evenodd" opacity="0.5"/);
  assert.match(s, /<clipPath id="c1"><path d="M0 0L50 0L50 50L0 50ZM10 10L20 10L20 20L10 20Z" clip-rule="evenodd"\/><\/clipPath>/);
  assert.match(s, /<g clip-path="url\(#c1\)"><path d="M0 0L100 0L100 100L0 100Z" fill="blue" opacity="0.5"\/><\/g>/);
});

t('texto: queda como texto, con la fuente, alineado y en la linea base alfabetica; el ancho maximo lo comprime', () => {
  const c = ctx();
  c.font = 'italic 10px "Times New Roman", serif'; c.fillStyle = '#000';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('a<b', 50, 50);
  c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillText('abcd', 90, 80, 10);
  const s = c.toSVG('1mm', '1mm');
  assert.match(s, /<text x="42.5" y="53" style="font:italic 10px &quot;Times New Roman&quot;, serif;white-space:pre" fill="#000">a&lt;b<\/text>/);
  assert.match(s, /<text x="80" y="80"[^>]*textLength="10" lengthAdjust="spacingAndGlyphs">abcd<\/text>/);
});

t('fillRect y strokeRect con la matriz: se trasladan una sola vez (el fondo de un texto queda bajo el texto)', () => {
  const c = ctx();
  c.save(); c.translate(30, 40); c.fillStyle = '#ff0'; c.fillRect(0, 0, 10, 5); c.strokeRect(0, 0, 10, 5); c.restore();
  const s = c.toSVG('1mm', '1mm');
  assert.equal((s.match(/d="M30 40L40 40L40 45L30 45Z"/g) || []).length, 2);
  assert.doesNotMatch(s, /transform=/);
});

t('texto rotado: lleva la matriz; una hoja vacia es un svg valido', () => {
  const c = ctx();
  c.font = '10px sans-serif'; c.translate(20, 50); c.rotate(-Math.PI / 2); c.fillText('y', 0, 0);
  assert.match(c.toSVG('1mm', '1mm'), /<text x="0" y="0" transform="matrix\(0 -1 1 0 20 50\)"/);
  assert.match(ctx().toSVG('1mm', '1mm'), /^<svg [^>]*><\/svg>$/);
});

console.log(`\n${passed} pruebas de la hoja vectorial pasaron`);
