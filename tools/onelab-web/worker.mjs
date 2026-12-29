// Experimento de placa. Los nombres de parámetro y salida pertenecen a este ejemplo.
import createGmsh from './local/gmsh.mjs';

async function barrer({ inicio, fin, n }) {
  const log = [];
  const print = line => {
    log.push(line);
    if (log.length > 10) log.shift();
  };
  const g = await createGmsh({ print, printErr: print });
  const fs = g.lib.FS;
  g.initialize([], false);
  g.option.setNumber('General.NoPopup', 1);
  fs.chdir('/tmp');
  for (const name of ['a.geo', 'a.pro']) {
    const res = await fetch('./local/' + name);
    if (!res.ok) throw Error('Falta ' + name);
    fs.writeFile(name, await res.text());
  }
  g.open('a.geo');
  g.model.mesh.generate(2);
  g.write('a.msh');
  const salida = 'r3_1.txt';
  for (let i = 0; i < n; i++) {
    const p = inicio + (fin - inicio) * i / (n - 1);
    const t = performance.now();
    g.onelab.clear();
    if (fs.analyzePath(salida).exists) fs.unlink(salida);
    const args = ['GetDP', 'a.pro', '-msh', 'a.msh', '-setnumber', 'p_1_d', String(p),
      '-solve', 'Resolver', '-pos', 'Ver1'];
    const errors = g.lib.ccall('gmshWebOnelabSolve', 'number', ['string'], [args.join('\n')]);
    if (errors || !fs.analyzePath(salida).exists) throw Error(log.join('\n') || 'Sin resultado');
    const fila = fs.readFile(salida, { encoding: 'utf8' }).trim().split(/\s+/);
    const sigma = Number(fila[1]);
    if (!Number.isFinite(sigma)) throw Error('Esfuerzo inválido');
    postMessage({ p, sigma, ms: performance.now() - t, bytes: g.lib.HEAPU8?.byteLength });
  }
  postMessage({ fin: true });
}

onmessage = e => barrer(e.data).catch(error => postMessage({ error: String(error) }));
