// Fuente de símbolos del PDF: recorta STIX Two Math a los símbolos que dibuja la app y que las otras fuentes de public/fonts no tienen.
// Uso: node tools/build-pdf-symbols.mjs STIXTwoMath-Regular.ttf   (de https://github.com/google/fonts/tree/main/ofl/stixtwomath)
// Escribe public/fonts/STIXTwoMathSubset-Regular.ttf. Si se agrega un símbolo a asciimath.js, test/pdfout.test.mjs avisa: súmalo a RANGES y vuelve a correrlo.
import { readFileSync, writeFileSync } from 'node:fs';
import fontkit from '@pdf-lib/fontkit';

const RANGES = [
  [0x2070, 0x209c], // superíndices y subíndices
  [0x2100, 0x214f], // ℂ ℕ ℝ ℵ ℋ…
  [0x2190, 0x21ff], [0x27f5, 0x27ff], // flechas
  [0x2200, 0x22ff], [0x2a00, 0x2aff], // operadores y relaciones
  [0x2308, 0x230b], [0x2322, 0x2323], [0x27e6, 0x27eb], // ⌊⌋ ⌈⌉ ⌢ ⟨⟩
  [0x25a0, 0x25ff], [0x2610, 0x2612], [0x2713, 0x2718], // ▸ ▾ △ ◎ ☐ ☑ ✓
  [0x27c0, 0x27e5], [0x2916, 0x2916], [0x27f2, 0x27f3], // ⟂ ⤖ ⟳
  [0x1d49c, 0x1d56b], [0x1d7d8, 0x1d7e1], // \cc, \fr y \bbb
];
const src = readFileSync(process.argv[2]), out = new URL('../public/fonts/STIXTwoMathSubset-Regular.ttf', import.meta.url);
const font = fontkit.create(new Uint8Array(src)), tab = {};
for (let i = 0; i < src.readUInt16BE(4); i++) { const o = 12 + 16 * i, p = src.readUInt32BE(o + 8); tab[src.toString('latin1', o, o + 4)] = src.subarray(p, p + src.readUInt32BE(o + 12)); }

// Contorno de cada letra, sin las instrucciones de pantalla
const long = tab.head.readInt16BE(50) === 1, loca = (g) => (long ? tab.loca.readUInt32BE(4 * g) : 2 * tab.loca.readUInt16BE(2 * g));
const gids = [0], pos = new Map([[0, 0]]), take = (g) => { if (!pos.has(g)) { pos.set(g, gids.length); gids.push(g); } return pos.get(g); };
const cps = [];
for (const [a, b] of RANGES) for (let c = a; c <= b; c++) if (font.hasGlyphForCodePoint(c)) cps.push([c, take(font.glyphForCodePoint(c).id)]);
cps.sort((a, b) => a[0] - b[0]);
const glyphs = [];
for (let i = 0; i < gids.length; i++) { // gids crece con las partes de las letras compuestas
  const d = Buffer.from(tab.glyf.subarray(loca(gids[i]), loca(gids[i] + 1)));
  if (!d.length) { glyphs.push(d); continue; }
  const n = d.readInt16BE(0);
  if (n >= 0) { const e = 10 + 2 * n, k = d.readUInt16BE(e); glyphs.push(Buffer.concat([d.subarray(0, e), Buffer.alloc(2), d.subarray(e + 2 + k)])); continue; }
  let p = 10, fl;
  do {
    fl = d.readUInt16BE(p); d.writeUInt16BE(fl & ~0x100, p); d.writeUInt16BE(take(d.readUInt16BE(p + 2)), p + 2);
    p += 4 + (fl & 1 ? 4 : 2) + (fl & 8 ? 2 : fl & 0x40 ? 4 : fl & 0x80 ? 8 : 0);
  } while (fl & 0x20);
  glyphs.push(d.subarray(0, p));
}
const N = gids.length, u16 = (...v) => { const b = Buffer.alloc(2 * v.length); v.forEach((x, i) => b.writeUInt16BE(x & 0xffff, 2 * i)); return b; }, u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, 4 * i)); return b; };
const pad = (b, k = 4) => (b.length % k ? Buffer.concat([b, Buffer.alloc(k - (b.length % k))]) : b);

const nh = tab.hhea.readUInt16BE(34), hmtx = Buffer.concat(gids.map((g) => { const k = Math.min(g, nh - 1); return Buffer.concat([tab.hmtx.subarray(4 * k, 4 * k + 2), g < nh ? tab.hmtx.subarray(4 * g + 2, 4 * g + 4) : tab.hmtx.subarray(4 * nh + 2 * (g - nh), 4 * nh + 2 * (g - nh) + 2)]); }));
const parts = glyphs.map((g) => pad(g)), off = [0]; for (const p of parts) off.push(off.at(-1) + p.length);
// cmap: formato 4 (hasta U+FFFF) y formato 12 (todos)
const runs = (list) => { const r = []; for (const [c, g] of list) { const l = r.at(-1); if (l && c === l[1] + 1 && g === l[2] + c - l[0]) l[1] = c; else r.push([c, c, g]); } return r; };
const r4 = [...runs(cps.filter(([c]) => c < 0xffff)), [0xffff, 0xffff, 0]], sc = r4.length, lg = Math.floor(Math.log2(sc)), r12 = runs(cps);
const f4 = Buffer.concat([u16(4, 16 + 8 * sc, 0, 2 * sc, 2 ** (lg + 1), lg, 2 * sc - 2 ** (lg + 1)), u16(...r4.map((r) => r[1])), u16(0), u16(...r4.map((r) => r[0])), u16(...r4.map((r) => r[2] - r[0])), u16(...r4.map(() => 0))]);
f4.writeUInt16BE(1, f4.length - 2 * sc - 2); // 0xffff + 1 = 0: la letra vacía
const f12 = Buffer.concat([u16(12, 0), u32(16 + 12 * r12.length, 0, r12.length, ...r12.flat())]);
const cmap = Buffer.concat([u16(0, 2, 3, 1), u32(20), u16(3, 10), u32(20 + f4.length), f4, f12]);
// name: el derecho de autor y la licencia del original; el nombre dice que es un recorte
const orig = (id) => { for (let i = 0; i < tab.name.readUInt16BE(2); i++) { const o = 6 + 12 * i; if (tab.name.readUInt16BE(o) === 3 && tab.name.readUInt16BE(o + 6) === id) { const p = tab.name.readUInt16BE(4) + tab.name.readUInt16BE(o + 10); return Buffer.from(tab.name.subarray(p, p + tab.name.readUInt16BE(o + 8))).swap16().toString('utf16le'); } } return ''; };
const NAME = 'STIX Two Math Subset', names = [[0, orig(0)], [1, NAME], [2, 'Regular'], [3, NAME + '; A-CAD'], [4, NAME], [5, orig(5)], [6, 'STIXTwoMathSubset-Regular'], [13, orig(13)], [14, orig(14)]].filter(([, s]) => s).map(([id, s]) => [id, Buffer.from(s, 'utf16le').swap16()]);
let at = 0; const name = Buffer.concat([u16(0, names.length, 6 + 12 * names.length), ...names.map(([id, b]) => { const r = u16(3, 1, 0x409, id, b.length, at); at += b.length; return r; }), ...names.map(([, b]) => b)]);

const head = Buffer.from(tab.head), hhea = Buffer.from(tab.hhea), maxp = Buffer.from(tab.maxp), post = Buffer.alloc(32);
head.writeUInt32BE(0, 8); head.writeInt16BE(1, 50); hhea.writeUInt16BE(N, 34); maxp.writeUInt16BE(N, 4); tab.post.copy(post, 0, 0, 32); post.writeUInt32BE(0x30000, 0);
const T = { 'OS/2': tab['OS/2'], cmap, glyf: Buffer.concat(parts), head, hhea, hmtx, loca: u32(...off), maxp, name, post }, keys = Object.keys(T).sort((a, b) => (a < b ? -1 : 1));
const sum = (b) => { let s = 0; b = pad(b); for (let i = 0; i < b.length; i += 4) s = (s + b.readUInt32BE(i)) >>> 0; return s; };
const k = keys.length, l2 = Math.floor(Math.log2(k)); let o = 12 + 16 * k;
const dir = keys.map((t) => { const e = Buffer.concat([Buffer.from(t, 'latin1'), u32(sum(T[t]), o, T[t].length)]); o += pad(T[t]).length; return e; });
const file = Buffer.concat([u32(0x10000), u16(k, 16 * 2 ** l2, l2, 16 * k - 16 * 2 ** l2), ...dir, ...keys.map((t) => pad(T[t]))]);
let h = 12 + 16 * k; for (const t of keys) { if (t === 'head') break; h += pad(T[t]).length; }
file.writeUInt32BE((0xb1b0afba - sum(file)) >>> 0, h + 8);
writeFileSync(out, file);
console.log(`${cps.length} símbolos, ${N} letras, ${(file.length / 1024).toFixed(0)} KB (de ${(src.length / 1024).toFixed(0)} KB)`);
