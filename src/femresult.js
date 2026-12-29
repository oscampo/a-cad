// El .acad conserva las columnas numéricas que leyó el worker de los .txt de GetDP.
// Las unidades y los nombres siempre se toman del modelo que se acaba de compilar.
import { sigOf } from './ghsync.js';

export function firmaFem({ geo, pro, calculo }) {
  return ['fem1', geo, pro, JSON.stringify(calculo)].map(sigOf).join('/');
}

export function leerFem(datos, salida) {
  if (!salida || salida.firma !== firmaFem(datos)) return null;
  const { salidas } = datos.calculo, f = { error: { str: '' } };
  for (const { nm, d, unidad, factor } of salidas) {
    const x = salida.valores?.[nm];
    if (!Number.isFinite(x) || !Number.isFinite(x * factor)) throw Error('Resultado inválido en ' + nm);
    f[nm] = { v: x * factor, d, r: false, ...(unidad && unidad !== 'SI' ? { pu: unidad, pf: factor } : {}) };
  }
  const m = salida.metricas;
  if (Number.isFinite(m?.time)) f.time = { v: m.time, d: [0, 0, 1, 0, 0, 0, 0], pu: 's', pf: 1 };
  for (const n of ['nodes', 'elements']) if (Number.isInteger(m?.[n])) f[n] = { v: m[n] };
  return { v: 1, r: false, fem: f };
}

export function guardarFem(doc, enviado, actual, valores, metricas) {
  const salida = { firma: firmaFem(enviado), valores, metricas };
  if (!leerFem(actual, salida)) throw Error('El modelo cambió durante el cálculo. Vuelve a resolver.');
  doc.salidaFem = salida;
}

// Los fallos y cancelaciones solo pertenecen a esta sesión y esta revisión.
const fallos = new WeakMap();
export const falloFem = doc => fallos.get(doc);
export function marcarFallo(doc, datos, error) {
  if (error) fallos.set(doc, { firma: firmaFem(datos), error });
  else fallos.delete(doc);
}
