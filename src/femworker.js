// Corre Gmsh y GetDP como dos programas aparte: solo reciben argumentos y archivos, como en una terminal (tools/motor/README.md).
import { redGmsh, AVISO_MALLA, empacaMapas, leeTabla, conPicos, VERSION_MAPAS } from './femmapa.js';
// Un worker por resolución. Al terminarlo se descartan también los archivos virtuales.
const DIM = { 15: 0, 1: 1, 8: 1, 26: 1, 27: 1, 28: 1, 4: 3, 5: 3, 6: 3, 7: 3, 11: 3, 12: 3, 13: 3, 14: 3, 17: 3, 18: 3, 19: 3 }; // tipos de elemento de Gmsh: lo demás es plano

async function correr(crear, programa, args, entran, mira = () => {}) {
  const log = [];
  const print = (l) => { const linea = l.replace(/\x1b\[[\d;]*m/g, ''); mira(linea); log.push(linea); if (log.length > 400) log.shift(); };
  const { FS: fs, callMain } = await crear({ print, printErr: print });
  fs.chdir('/tmp');
  for (const [nombre, texto] of entran) fs.writeFile(nombre, texto);
  let salida;
  try { salida = callMain(args); }
  catch (e) { if (typeof e?.status !== 'number') throw Error(`${programa}: ${e?.message || e}`); salida = e.status; }
  const errores = log.filter((l) => /^Error\s*:/.test(l));
  if (salida || errores.length) throw Error(`${programa}: ${(errores.length ? errores.slice(0, 6) : log.slice(-6)).join('\n') || 'terminó con error ' + salida}`);
  return fs;
}

// Sin apoyos suficientes la matriz es singular, y GetDP entrega números sin sentido sin avisar. Se nota en el residuo: en vez de caer a
// casi cero, queda del tamaño de la carga o más. Se compara también con el mayor de la corrida: al converger, un paso arranca ya muy pequeño.
export function vigilaResiduo() {
  let r0 = 0, mayor = 0, r = 0, malo = false;
  const cierra = () => { if (r0 > 0 && !(r <= 1e-4 * r0) && !(r <= 1e-6 * mayor)) malo = true; r0 = 0; };
  return {
    mira(linea) {
      const m = /(\d+) KSP Residual norm (\S+)/.exec(linea);
      if (!m) return;
      if (m[1] === '0') { cierra(); r0 = Number(m[2]); mayor = Math.max(mayor, r0); r = r0; } else r = Number(m[2]);
    },
    malo() { cierra(); return malo; },
  };
}

export async function resolver({ runtime, geo, pro, calculo, piezas, uniones, resultados = [], mas = [], autorizado = false }, confirmar) {
  const inicio = performance.now();
  const [gmsh, getdp] = await Promise.all(['gmsh', 'getdp'].map(async (x) => (await import(/* @vite-ignore */ `${runtime}${x}/${x}.js`)).default));
  // GetDP va sin la biblioteca de Gmsh: por sí solo lee la malla en el formato 2.2
  const malla = (await correr(gmsh, 'Gmsh', ['modelo.geo', '-' + calculo.dimension, '-format', 'msh2', '-o', 'modelo.msh'], [['modelo.geo', geo]])).readFile('modelo.msh', { encoding: 'utf8' });
  const filas = malla.split('\n'), n = filas.indexOf('$Nodes'), m = filas.indexOf('$Elements');
  const nodes = Number(filas[n + 1]) - /^Physical Point\(9999\)/m.test(geo); // sin el punto auxiliar de region.js
  const elements = filas.slice(m + 2, filas.indexOf('$EndElements')).filter((l) => (DIM[l.split(' ')[1]] ?? 2) === calculo.dimension).length;
  if (!autorizado && elements > AVISO_MALLA && confirmar) await confirmar(elements);
  const red = redGmsh(filas, n, m);
  const residuo = vigilaResiduo();
  const fs = await correr(getdp, 'GetDP', ['modelo.pro', '-msh', 'modelo.msh', '-solve', 'Resolver', '-pos', ...calculo.operaciones],
    [['modelo.msh', malla], ['modelo.pro', pro], ...mas], residuo.mira); // mas: eigen.par, lo que pide Modes
  if (residuo.malo()) throw Error('El sistema de ecuaciones no tiene solución única: revisa que los apoyos o valores conocidos alcancen para fijar la incógnita.');
  const valores = {}; let aviso;
  for (const { nm, cx, prop } of calculo.salidas) {
    const ruta = nm + '.txt';
    if (!fs.analyzePath(ruta).exists) throw Error('GetDP no produjo ' + ruta);
    const fila = fs.readFile(ruta, { encoding: 'utf8' }).trim();
    if (!fila && prop === 'freq') throw Error('GetDP encontró menos modos de los que pide Modes. Pide menos, o usa una malla más fina.');
    const c = fila.split(/\s+/).map(Number), v = cx ? c.slice(-2) : [c[1]];
    if (!v.every(Number.isFinite) || fila.includes('\n')) throw Error('Se esperaba un escalar en ' + ruta);
    if (prop === 'fallas' && v[0] > 0) throw Error('Iterate no convergió: sube el número de vueltas o revisa la ecuación.');
    if (prop === 'ajuste' && v[0] > 0.01) aviso = 'Una carga cambia mucho dentro de un elemento, y su curvatura puede salir mal entre los nudos: usa más elementos en esa línea.';
    valores[nm] = cx ? v : v[0];
  }
  // los mapas: un .pos por resultado, o uno por componente. De Harmonic y Modes habría que elegir qué instante o qué modo se ve: todavía no
  const curva = new Map(filas.slice(m + 2, filas.indexOf('$EndElements')).map((l) => l.split(' ')).filter((a) => a[1] === '1').map((a) => [a[0], a[4]]));
  const lista = resultados.flatMap(({ campo: c }, i) => {
    if (!c || c.tipo === 'Harmonic' || c.tipo === 'Modes') return [];
    const partes = (c.junto || c.n === 1 ? [''] : Array.from({ length: c.n }, (_, j) => `_${j + 1}`)).map((j) => `r${i + 1}${j}.pos`);
    return partes.every((f) => fs.analyzePath(f).exists) ? [{ i, n: c.n, partes: partes.map((f) => { const t = f.replace('.pos', '_linea.txt'), lee = (q) => fs.readFile(q, { encoding: 'utf8' }); return fs.analyzePath(t).exists ? leeTabla(lee(t), curva) : lee(f); }) }] : [];
  });
  const tablas = lista.flatMap((r) => r.partes).filter((x) => typeof x !== 'string'), afinadas = new Map(conPicos(tablas).map((t, k) => [tablas[k], t]));
  for (const r of lista) r.partes = r.partes.map((x) => afinadas.get(x) ?? x);
  const mapas = empacaMapas(lista, piezas, uniones);
  return { ...(aviso ? { aviso } : {}), valores, mapas: { ...mapas, ...(red && !mapas.grande ? { red } : { sinRed: true }), version: VERSION_MAPAS }, metricas: { nodes, elements, time: (performance.now() - inicio) / 1000 } };
}

if (typeof self !== 'undefined') self.onmessage = ({ data }) => resolver(data, elementos => new Promise(resolve => {
  // El editor termina el worker si se cancela.
  self.onmessage = resolve;
  self.postMessage({ elementos });
})).then(
  respuesta => self.postMessage(respuesta),
  error => self.postMessage({ error: error.message || String(error) })
);
