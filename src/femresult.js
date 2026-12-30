// El .acad conserva las columnas numéricas que leyó el worker de los .txt de GetDP.
// Las unidades y los nombres siempre se toman del modelo que se acaba de compilar.
import { TOPE } from './femmapa.js';
import { sigOf } from './ghsync.js';

export function firmaFem({ geo, pro, calculo }) {
  return ['fem1', geo, pro, JSON.stringify(calculo)].map(sigOf).join('/');
}

// El estado se puede usar como número y los atributos siguen el mismo camino que FEModel.
export function resultadoFem(v, f) {
  return { v, r: false, gen: { k: 'ob', nat: true, cls: 'FEMResult', numeric: true, f } };
}

// Un campo dibujable basta, aunque no se pida ningún escalar en GetDP.
export const haySalidaFem = datos => datos.calculo.salidas.length > 0 ||
  datos.resultados.some(r => r.campo && !['Harmonic', 'Modes'].includes(r.campo.tipo));

export const PROPIOS = ['error', 'results', 'time', 'nodes', 'elements', 'freq', 'iterations'];

// Los atributos de S: cada resultado numérico, y de un máximo o un mínimo, también su lugar (S.vmax_x, S.vmax_y).
export function leerFem(datos, salida) {
  if (!salida || salida.firma !== firmaFem(datos)) return null;
  const { salidas } = datos.calculo, res = datos.resultados, f = { error: { str: '' } };
  const de = ({ nm, d, unidad, factor, cx }) => {
    const g = salida.valores?.[nm], [x, y] = cx ? g ?? [] : [g, 0];
    if (![x, y, x * factor, y * factor].every(Number.isFinite)) throw Error('Resultado inválido en ' + nm);
    return { v: x * factor, ...(y ? { im: y * factor } : {}), d, r: false, ...(unidad && unidad !== 'SI' ? { pu: unidad, pf: factor } : {}) };
  };
  const leidas = salidas.map((s) => ({ ...s, x: de(s) })); // todas, también las que no tienen nombre: una salida incompleta no vale
  res.forEach((r, i) => {
    if (r.mapa) return;
    const l = leidas.filter((s) => s.i === i && !s.eje);
    if (r.ceros && r.ceros.length > 1) { if (l.length) { const { v, im, ...un } = l[0].x, col = (q) => r.ceros.map((z, j) => [l.find((s) => s.j === j)?.x[q] ?? 0]); f[r.clave] = { ...un, mat: col('v'), ...(l.some((s) => s.x.im) ? { mi: col('im') } : {}) }; } }
    else if (l.length) f[r.clave] = l[0].x;
    for (const s of leidas) if (s.i === i && s.eje) f[`${r.clave}_${s.eje}`] = s.x;
  });
  const fr = leidas.filter((s) => s.prop === 'freq'), it = leidas.find((s) => s.prop === 'iterations');
  if (fr.length) { const { v, ...un } = fr[0].x; f.freq = { ...un, mat: fr.map((s) => [s.x.v]) }; }
  if (it) f.iterations = { v: it.x.v, r: false };
  f.results = { strs: res.map((r) => r.nombre), col: true };
  const m = salida.metricas;
  if (Number.isFinite(m?.time)) f.time = { v: m.time, d: [0, 0, 1, 0, 0, 0, 0], pu: 's', pf: 1 };
  for (const n of ['nodes', 'elements']) if (Number.isInteger(m?.[n])) f[n] = { v: m[n] };
  const S = resultadoFem(1, f);
  S.gen.mesh = salida.mapas?.red;
  S.gen.sinRed = salida.mapas?.sinRed;
  S.gen.campos = {}; // los mapas (S.vm) no son un valor: solo los dibuja una gráfica, con Map y Arrows
  res.forEach((r, i) => { if (r.campo) S.gen.campos[r.clave] = { ...r.campo, i, unidad: r.unidad, mapas: salida.mapas }; });
  return S;
}

// ¿Esta versión trae el motor? Solo la compilada con «npm run build:fem». Fuera del navegador (las pruebas), sí.
export const conMotor = () => { const e = import.meta.env; return !e || e.MODE === 'fem'; };

// Mientras se arrastra o corre una simulación no se vuelve a armar el modelo en cada cuadro: vale lo último leído, y al soltar se calcula.
let pausa = () => false; const ultima = new WeakMap();
export const pausaFem = (fn) => { pausa = fn; };
export const enPausaFem = () => !!pausa();
export const ultimaFem = {
  lee: (doc, n) => enPausaFem() ? ultima.get(doc)?.get(n) : null,
  pone(doc, n, v) {
    if (!ultima.has(doc)) ultima.set(doc, new Map());
    ultima.get(doc).set(n, v);
  }
};

// La primera solución conserva el formato histórico. Las demás también llevan
// su propia firma, independiente del nombre que recibe el resultado en la hoja.
export const salidasFem = doc => [doc.salidaFem, ...(doc.salidasFem ?? [])].filter(Boolean);
export const salidaDe = (doc, firma) => salidasFem(doc).find(s => s.firma === firma);
function reemplaza(doc, lista) {
  if (lista.length) doc.salidaFem = lista[0];
  else delete doc.salidaFem;
  if (lista.length > 1) doc.salidasFem = lista.slice(1);
  else delete doc.salidasFem;
}
export function descartarFem(doc, firma) {
  reemplaza(doc, salidasFem(doc).filter(s => s.firma !== firma));
}
export function depurarFem(doc, { solicitudes, femIncompleto }) {
  if (femIncompleto) return;
  const lista = salidasFem(doc);
  const usadas = lista.filter(s => solicitudes.has(s.firma));
  if (usadas.length !== lista.length) reemplaza(doc, usadas);
}
export function guardarFem(doc, enviado, actual, valores, metricas, mapas = { campos: {} }, { recuperar = false } = {}) {
  const salida = { firma: firmaFem(enviado), valores, metricas, mapas };
  if (!leerFem(actual, salida)) throw Error('El modelo cambió durante el cálculo. Vuelve a resolver.');
  const lista = salidasFem(doc).filter(s => s.firma !== salida.firma);
  reemplaza(doc, [salida, ...lista]);
  // La recuperación explícita se ve en memoria. docOut limita siempre la copia guardada.
  if (!recuperar) ajustarGraficosFem(doc);
}

// Un solo presupuesto por dibujo. Recortar desde la solución más antigua
// y sin mutar los mapas compartidos con el historial o el documento abierto.
export function ajustarGraficosFem(doc, limite = TOPE, soloRed = false) {
  const lista = salidasFem(doc);
  const pesos = lista.map(s => s.mapas ? JSON.stringify(s.mapas).length : 0);
  let total = pesos.reduce((a, b) => a + b, 0);
  if (total <= limite) return;
  for (const red of soloRed ? [true] : [true, false]) {
    for (let i = lista.length - 1; i >= 0 && total > limite; i--) {
      const s = lista[i], m = s.mapas;
      if (!m || (red ? !m.red : !m.malla)) continue;
      const mapas = red ? { ...m, red: undefined, sinRed: true }
        : { campos: {}, version: m.version, sinRed: m.sinRed, sinMapas: true };
      lista[i] = { ...s, mapas };
      const peso = JSON.stringify(mapas).length;
      total += peso - pesos[i];
      pesos[i] = peso;
    }
  }
  reemplaza(doc, lista);
}

// La cuota restante depende de otros dibujos y del navegador. Solo se
// aligera la copia de recuperación si localStorage rechaza el guardado.
export function guardarConCuota(doc, json, escribe) {
  if (!doc.salidaFem) return escribe(json);
  const copia = { ...doc };
  for (const soloRed of [true, false]) {
    try { escribe(json); return; }
    catch (e) {
      if (e.name !== 'QuotaExceededError') throw e;
      ajustarGraficosFem(copia, 0, soloRed);
      json = JSON.stringify(copia);
    }
  }
  escribe(json);
}

// Un fallo de un caso no impide calcular los siguientes.
const fallos = new WeakMap();
export const falloFem = (doc, firma) => fallos.get(doc)?.get(firma);
export const estadoFem = doc => [
  salidasFem(doc).map(s => ({ ...s, mapas: [s.mapas?.version ?? !!s.mapas, !!s.mapas?.red, !!s.mapas?.sinRed, !!s.mapas?.sinMapas] })),
  [...(fallos.get(doc) ?? [])]
];
export function marcarFallo(doc, datos, error) {
  const firma = firmaFem(datos);
  if (!fallos.has(doc)) fallos.set(doc, new Map());
  if (error) fallos.get(doc).set(firma, error);
  else fallos.get(doc).delete(firma);
}
export function limpiarFallos(doc, solicitudes) {
  const previos = fallos.get(doc);
  if (previos) for (const f of previos.keys()) if (!solicitudes.has(f)) previos.delete(f);
}
