// Genera src/symdata.js: contornos de ↧ ⌴ ⌵ tomados de osifont (ISO 3098), normalizados a la altura de las cifras.
// Uso: node tools/gen-symbols.mjs <osifont-lgpl3fe.ttf> <ruta a opentype.js, p. ej. .../node_modules/opentype.js/dist/opentype.module.js>
// osifont: https://github.com/hikikomori82/osifont  (GNU LGPL v3 con excepcion de fuente). Ver la nota de licencia en src/symdata.js.
import fs from 'fs';
const [, , ttf, ot] = process.argv;
const opentype = (await import(ot)).default || (await import(ot));
const b = fs.readFileSync(ttf), f = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const digit = f.charToGlyph('0').getBoundingBox(), Hd = digit.y2 - digit.y1, mid = (digit.y1 + digit.y2) / 2; // altura y centro de las cifras
const r = (v) => Math.round(v * 1000) / 1000;
const flat = (cmds) => { // curvas a segmentos (8 por tramo)
  const out = []; let cur = null, x = 0, y = 0;
  for (const c of cmds) {
    if (c.type === 'M') { cur = [[c.x, c.y]]; out.push(cur); x = c.x; y = c.y; }
    else if (c.type === 'L') { cur.push([c.x, c.y]); x = c.x; y = c.y; }
    else if (c.type === 'Q') { for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; cur.push([u * u * x + 2 * u * t * c.x1 + t * t * c.x, u * u * y + 2 * u * t * c.y1 + t * t * c.y]); } x = c.x; y = c.y; }
    else if (c.type === 'C') { for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; cur.push([u * u * u * x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, u * u * u * y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y]); } x = c.x; y = c.y; }
  }
  return out;
};
const res = {};
for (const [name, ch] of [['DEPTH', '\u21A7'], ['CBORE', '\u2334'], ['CSINK', '\u2335']]) {
  const g = f.charToGlyph(ch), bb = g.getBoundingBox(), cx = (bb.x1 + bb.x2) / 2;
  const polys = flat(g.path.commands).map((p) => p.map(([px, py]) => [r((px - cx) / Hd), r((py - mid) / Hd)]));
  res[name] = { w: r((bb.x2 - bb.x1) / Hd), polys };
}
fs.writeFileSync(new URL('../src/symdata.js', import.meta.url), `// GENERADO por tools/gen-symbols.mjs, no editar a mano.
// Contornos de ↧ ⌴ ⌵ tomados de osifont (https://github.com/hikikomori82/osifont), GNU LGPL v3 con excepcion de fuente.
// Unidades: altura de las cifras = 1, origen en el centro horizontal del simbolo y en el centro vertical de las cifras, y hacia arriba.
export const SYMDATA = ${JSON.stringify(res)};
`);
console.log(Object.entries(res).map(([k, v]) => `${k} w=${v.w} contornos=${v.polys.length} puntos=${v.polys.reduce((a, p) => a + p.length, 0)}`).join('\n'));
