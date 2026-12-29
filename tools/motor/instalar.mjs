// Copia el motor compilado (tools/motor/local/) a dist/motor/, para «npm run build:fem». Con --revisa solo mira que esté.
import { cp, access } from 'node:fs/promises';

const local = new URL('./local/', import.meta.url), destino = new URL('../../dist/motor/', import.meta.url);
const partes = ['gmsh/gmsh.js', 'gmsh/gmsh.wasm', 'getdp/getdp.js', 'getdp/getdp.wasm', 'licencias/LEEME.txt'];
for (const p of partes) {
  try { await access(new URL(p, local)); }
  catch { console.error(`Falta tools/motor/local/${p}. Compila el motor y copia ahí el contenido de «salida» (tools/motor/README.md).`); process.exit(1); }
}
if (!process.argv.includes('--revisa')) for (const d of ['gmsh', 'getdp', 'licencias']) await cp(new URL(d + '/', local), new URL(d + '/', destino), { recursive: true });
