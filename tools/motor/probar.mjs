// Resuelve los ejemplos con el motor de compilar.sh y compara con los valores conocidos. Uso: node tools/motor/probar.mjs <carpeta>/salida
// Cada programa recibe solo argumentos y archivos, como en una terminal.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { exportOnelab } from '../../src/onelab.js';

const base = resolve(process.argv[2] ?? 'salida');
async function correr(programa, args, entra) {
  const log = [], print = (l) => log.push(l);
  const { default: crear } = await import(pathToFileURL(`${base}/${programa}/${programa}.js`).href);
  const g = await crear({ print, printErr: print });
  g.FS.chdir('/tmp');
  for (const [n, t] of entra) g.FS.writeFile(n, t);
  let c;
  try { c = g.callMain(args); } catch (e) { if (typeof e?.status !== 'number') throw e; c = e.status; }
  if (c) throw Error(`${programa}: ${log.slice(-6).join('\n')}`);
  return (n) => g.FS.readFile(n, { encoding: 'utf8' });
}
const CASOS = { 'grua-onelab': [-0.231884057971, -0.913043478261], 'placa-onelab': [317.21], 'microcinta-onelab': [509.113] };
let mal = 0;
for (const [n, espera] of Object.entries(CASOS)) {
  const { doc } = JSON.parse(readFileSync(new URL(`../../ejemplos/${n}.acad`, import.meta.url), 'utf8'));
  const { geo, pro, calculo } = exportOnelab(doc, 'modelo', { resolver: true });
  const malla = (await correr('gmsh', ['m.geo', '-' + calculo.dimension, '-format', 'msh2', '-o', 'm.msh'], [['m.geo', geo]]))('m.msh');
  const lee = await correr('getdp', ['m.pro', '-msh', 'm.msh', '-solve', 'Resolver', '-pos', ...calculo.operaciones], [['m.pro', pro], ['m.msh', malla]]);
  espera.forEach((x, i) => {
    const v = Number(lee(calculo.salidas[i].nm + '.txt').trim().split(/\s+/)[1]), bien = Math.abs(v - x) <= 1e-5 * Math.abs(x);
    if (!bien) mal++;
    console.log(bien ? 'bien' : 'MAL ', n, v, 'esperado', x);
  });
}
process.exit(mal ? 1 : 0);
