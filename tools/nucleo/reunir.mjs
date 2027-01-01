// Reúne en una carpeta el núcleo 3D (un paquete de npm, sin modificar) y el código fuente exacto con que se compiló. La LGPL 2.1 pide ofrecerlo
// en el mismo lugar desde donde se distribuye el programa. Uso: node tools/nucleo/reunir.mjs carpeta
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const F = JSON.parse(readFileSync(new URL('./fuentes.json', import.meta.url), 'utf8'));
const salida = resolve(process.argv[2] ?? (() => { throw Error('Falta la carpeta de salida.'); })());
const tmp = mkdtempSync(join(tmpdir(), 'nucleo-')), exige = (ok, m) => { if (!ok) throw Error(m); };
const corre = (cmd, args, o = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 30, ...o });
const leeDe = (n, ruta) => corre('git', ['-C', join(tmp, n), 'show', `${F.fuentes[n].commit}:${ruta}`]).toString();

mkdirSync(salida, { recursive: true });
exige(!readdirSync(salida).length, 'La carpeta de salida debe estar vacía.');
try {
  // Por el commit, git comprueba que el contenido es exactamente ese
  for (const [n, { repo, commit }] of Object.entries(F.fuentes)) {
    const d = join(tmp, n);
    corre('git', ['init', '-q', d]);
    corre('git', ['-C', d, 'fetch', '-q', '--depth', '1', repo, commit]);
    const tar = corre('git', ['-C', d, 'archive', `--prefix=${n}-${commit.slice(0, 12)}/`, commit]);
    writeFileSync(join(salida, `fuente-${n}-${commit.slice(0, 12)}.tar.gz`), corre('gzip', ['-9n'], { input: tar, stdio: ['pipe', 'pipe', 'inherit'] }));
    console.log('ok ', n, commit);
  }

  const [{ filename }] = JSON.parse(corre('npm', ['pack', `${F.paquete}@${F.version}`, '--json', '--pack-destination', tmp]));
  const paquete = readFileSync(join(tmp, filename));
  exige('sha512-' + createHash('sha512').update(paquete).digest('base64') === F.integridad, 'El paquete de npm no es el esperado.');
  writeFileSync(join(salida, filename), paquete);

  // Las fuentes corresponden a este paquete: la receta nombra la versión y la imagen, y la imagen fija el commit de cada biblioteca
  const pkg = JSON.parse(corre('tar', ['-xzOf', join(tmp, filename), 'package/package.json']).toString()), receta = JSON.parse(leeDe('replicad', 'packages/replicad-opencascadejs/package.json'));
  exige(pkg.gitHead === F.fuentes.replicad.commit, 'El paquete salió de otro commit de replicad.');
  exige(receta.version === F.version && receta.scripts.buildSingle === pkg.scripts.buildSingle, 'La receta no es la de este paquete.');
  const imagen = /opencascade\.js:(\d+\.\d+\.\d+)-single-threaded/.exec(receta.scripts.buildSingle)?.[1];
  exige(imagen && JSON.parse(leeDe('opencascade.js', 'package.json')).version === imagen, `opencascade.js no es la versión ${imagen}.`);
  const deps = JSON.parse(leeDe('opencascade.js', 'DEPS.json')).dependencies;
  for (const n of ['occt', 'rapidjson', 'freetype']) exige(deps[n].commit === F.fuentes[n].commit, `${n}: la compilación usa el commit ${deps[n].commit}.`);

  writeFileSync(join(salida, 'LGPL-2.1.txt'), leeDe('occt', 'LICENSE_LGPL_21.txt'));
  writeFileSync(join(salida, 'OCCT_LGPL_EXCEPTION.txt'), leeDe('occt', 'OCCT_LGPL_EXCEPTION.txt'));
  writeFileSync(join(salida, 'LEEME.md'), `El núcleo 3D de A-CAD y su código fuente exacto. No es una versión de A-CAD.

- \`${filename}\`: el núcleo, tal como se publica en npm. A-CAD no lo modifica.
${Object.entries(F.fuentes).map(([n, f]) => `- \`fuente-${n}-${f.commit.slice(0, 12)}.tar.gz\`: ${f.que}. Copia de ${f.repo}/tree/${f.commit}`).join('\n')}
- \`LGPL-2.1.txt\` y \`OCCT_LGPL_EXCEPTION.txt\`: la licencia de Open CASCADE y de esta compilación.

Para cambiar el núcleo: modifica las fuentes, compila con \`npm run build\` en \`packages/replicad-opencascadejs\` (pide Docker y ytt; la imagen se
arma con las fuentes de opencascade.js) y reemplaza \`replicad_single.js\` y \`replicad_single.wasm\` en A-CAD, que se compila con \`npm run build\`.
`);
  const sumas = readdirSync(salida).sort().map((f) => `${createHash('sha256').update(readFileSync(join(salida, f))).digest('hex')}  ${f}`).join('\n') + '\n';
  writeFileSync(join(salida, 'SHA256SUMS'), sumas);
  console.log(sumas);
} finally { rmSync(tmp, { recursive: true, force: true }); }
