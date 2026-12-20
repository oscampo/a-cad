// Hoja de muestra del registro de simbolos (symbols.js): un SVG con cada simbolo junto a las cifras 0 8, para revisarlos a ojo al añadir uno.
// Uso: node tools/symbol-sheet.mjs [salida.svg]   (por defecto, symbol-sheet.svg en la carpeta actual)
import fs from 'node:fs';
import { FAMILIES, symOps } from '../src/symbols.js';

const H = 40, rowH = 90, colW = 230;
let y = 40, out = '';
for (const f of FAMILIES) {
  out += `<text x="10" y="${y}" font-family="sans-serif" font-size="16" font-weight="bold">${f.name}</text>`;
  y += 20;
  f.syms.forEach((e, i) => {
    const x = 20 + (i % 4) * colW, yy = y + Math.floor(i / 4) * rowH, o = symOps(e.id, H), cy = yy + H, cx = x + 20 + o.w / 2;
    out += `<rect x="${cx - o.w / 2 - 4}" y="${cy - H / 2}" width="${o.w + 8}" height="${H}" fill="none" stroke="#ddd"/>`;
    for (const op of o.ops) out += op.c ? `<circle cx="${cx + op.c[0]}" cy="${cy - op.c[1]}" r="${op.c[2]}" fill="none" stroke="#000" stroke-width="${o.lw}"/>` : `<polyline points="${op.l.map(([a, b]) => `${cx + a},${cy - b}`).join(' ')}" fill="none" stroke="#000" stroke-width="${o.lw}"/>`;
    out += `<text x="${cx + o.w / 2 + 14}" y="${cy + H / 2}" font-family="sans-serif" font-size="${H / 0.72}" fill="#999">08</text>`;
    out += `<text x="${x}" y="${yy + H * 2 + 6}" font-family="sans-serif" font-size="11" fill="#555">${e.id}  ${e.ch || '(sin caracter)'}  ${e.names.map((n) => '\\' + n).join(' ')}</text>`;
  });
  y += Math.ceil(f.syms.length / 4) * rowH + 20;
}
const file = process.argv[2] || 'symbol-sheet.svg';
fs.writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${20 + 4 * colW}" height="${y}" style="background:#fff">${out}</svg>`);
console.log('hoja escrita en', file);
