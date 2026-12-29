// Pone el motor de femsolve en la app, para «npm run build:fem». Con --trae lo deja en tools/motor/local/, descargado del release que
// dice motor.json; sin argumentos lo copia a dist/motor/. Un motor compilado a mano (sin el archivo «version») se respeta.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const local = new URL('./local/', import.meta.url), destino = new URL('../../dist/motor/', import.meta.url);
const partes = ['gmsh/gmsh.js', 'gmsh/gmsh.wasm', 'getdp/getdp.js', 'getdp/getdp.wasm'];
const sha = (...datos) => datos.reduce((h, d) => h.update(d), createHash('sha256')).digest('hex');
const completo = () => [...partes, 'licencias/LEEME.txt'].every((p) => existsSync(new URL(p, local)));

// Resumen del contenido: es el nombre de la carpeta en la app, así un motor nuevo nunca se confunde con el guardado
export const idMotor = () => sha(...partes.map((p) => readFileSync(new URL(p, local)))).slice(0, 12);

async function trae() {
  const { url, sha256 } = JSON.parse(readFileSync(new URL('./motor.json', import.meta.url), 'utf8')), marca = new URL('version', local);
  if (completo() && (!existsSync(marca) || readFileSync(marca, 'utf8') === sha256)) return;
  console.log('Descargando', url);
  const r = await fetch(url);
  if (!r.ok) throw Error(`${url}: HTTP ${r.status}`);
  const datos = Buffer.from(await r.arrayBuffer());
  if (sha(datos) !== sha256) throw Error('El motor descargado no es el que dice tools/motor/motor.json.');
  rmSync(local, { recursive: true, force: true });
  mkdirSync(local, { recursive: true });
  writeFileSync(new URL('motor.tar.gz', local), datos);
  execFileSync('tar', ['-xzf', 'motor.tar.gz'], { cwd: fileURLToPath(local) }); // Windows 10 y posteriores también traen tar
  rmSync(new URL('motor.tar.gz', local));
  if (!completo()) throw Error('Al motor descargado le faltan archivos.');
  writeFileSync(marca, sha256);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--trae')) await trae();
  else {
    for (const d of ['gmsh', 'getdp']) cpSync(new URL(d + '/', local), new URL(`${idMotor()}/${d}/`, destino), { recursive: true });
    cpSync(new URL('licencias/', local), new URL('licencias/', destino), { recursive: true });
  }
}
