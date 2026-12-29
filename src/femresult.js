// El .acad conserva las columnas numéricas que leyó el worker de los .txt de GetDP.
// Las unidades y los nombres siempre se toman del modelo que se acaba de compilar.
import { sigOf } from './ghsync.js';

export function firmaFem({ geo, pro, calculo }) {
  return ['fem1', geo, pro, JSON.stringify(calculo)].map(sigOf).join('/');
}

export function leerFem(datos, salida) {
  if (!salida || salida.firma !== firmaFem(datos)) return null;
  const { modelo, salidas } = datos.calculo, f = {};
  for (const { nm, d, unidad, factor } of salidas) {
    const x = salida.valores?.[nm];
    if (!Number.isFinite(x) || !Number.isFinite(x * factor)) throw Error('Resultado inválido en ' + nm);
    f[nm] = { v: x * factor, d, r: false, ...(unidad && unidad !== 'SI' ? { pu: unidad, pf: factor } : {}) };
  }
  return { str: 'femsolve(' + modelo + ')', gen: { k: 'ob', cls: 'FEMResult', nat: true, f } };
}

export function guardarFem(doc, enviado, actual, valores) {
  const salida = { firma: firmaFem(enviado), valores };
  if (!leerFem(actual, salida)) throw Error('El modelo cambió durante el cálculo. Vuelve a resolver.');
  doc.salidaFem = salida;
}
