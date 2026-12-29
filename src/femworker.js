// Una instancia por resolución. Al cerrar el diálogo se descartan también los archivos virtuales.
async function resolver({ runtime, geo, pro, calculo }) {
  const log = [];
  const print = linea => {
    log.push(linea);
    if (log.length > 12) log.shift();
  };
  const { default: createGmsh } = await import(/* @vite-ignore */ runtime);
  const g = await createGmsh({ print, printErr: print });
  const fs = g.lib.FS;
  g.initialize([], false);
  g.option.setNumber('General.NoPopup', 1);
  fs.chdir('/tmp');
  fs.writeFile('modelo.geo', geo);
  fs.writeFile('modelo.pro', pro);
  g.open('modelo.geo');
  g.model.mesh.generate(calculo.dimension);
  g.write('modelo.msh');
  g.onelab.clear();
  const args = ['GetDP', 'modelo.pro', '-msh', 'modelo.msh', '-solve', 'Resolver', '-pos', ...calculo.operaciones];
  const errors = g.lib.ccall('gmshWebOnelabSolve', 'number', ['string'], [args.join('\n')]);
  if (errors) throw Error(log.join('\n') || 'Error de GetDP');
  const valores = {};
  for (const { nm } of calculo.salidas) {
    const ruta = nm + '.txt';
    if (!fs.analyzePath(ruta).exists) throw Error('GetDP no produjo ' + ruta);
    const fila = fs.readFile(ruta, { encoding: 'utf8' }).trim();
    const v = Number(fila.split(/\s+/)[1]);
    if (!Number.isFinite(v) || fila.includes('\n')) throw Error('Se esperaba un escalar en ' + ruta);
    valores[nm] = v;
  }
  return valores;
}

self.onmessage = ({ data }) => resolver(data).then(
  valores => self.postMessage({ valores }),
  error => self.postMessage({ error: error.message || String(error) })
);
