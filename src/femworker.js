// Una instancia por resolución. Al terminar el worker se descartan también los archivos virtuales.
async function resolver({ runtime, geo, pro, calculo, mas = [] }) {
  const inicio = performance.now(), log = [];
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
  for (const [nombre, texto] of mas) fs.writeFile(nombre, texto); // eigen.par, lo que pide Modes
  g.open('modelo.geo');
  g.model.mesh.generate(calculo.dimension);
  const nodes = g.model.mesh.getNodes(-1, -1, false, false)[0].length;
  const elements = g.model.mesh.getElements(calculo.dimension)[1].reduce((n, tags) => n + tags.length, 0);
  g.write('modelo.msh');
  g.onelab.clear();
  const args = ['GetDP', 'modelo.pro', '-msh', 'modelo.msh', '-solve', 'Resolver', '-pos', ...calculo.operaciones];
  const errors = g.lib.ccall('gmshWebOnelabSolve', 'number', ['string'], [args.join('\n')]);
  if (errors) throw Error(log.join('\n') || 'Error de GetDP');
  const valores = {};
  for (const { nm, cx, prop } of calculo.salidas) {
    const ruta = nm + '.txt';
    if (!fs.analyzePath(ruta).exists) throw Error('GetDP no produjo ' + ruta);
    const fila = fs.readFile(ruta, { encoding: 'utf8' }).trim();
    if (!fila && prop === 'freq') throw Error('GetDP encontró menos modos de los que pide Modes. Pide menos, o usa una malla más fina.');
    const c = fila.split(/\s+/).map(Number), v = cx ? c.slice(-2) : [c[1]];
    if (!v.every(Number.isFinite) || fila.includes('\n')) throw Error('Se esperaba un escalar en ' + ruta);
    if (prop === 'fallas' && v[0] > 0) throw Error('Iterate no convergió: sube el número de vueltas o revisa la ecuación.');
    valores[nm] = cx ? v : v[0];
  }
  return { valores, metricas: { nodes, elements, time: (performance.now() - inicio) / 1000 } };
}

self.onmessage = ({ data }) => resolver(data).then(
  respuesta => self.postMessage(respuesta),
  error => self.postMessage({ error: error.message || String(error) })
);
