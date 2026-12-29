// El cálculo vive en el worker. Leer/redibujar una fórmula nunca lanza GetDP.
// La caché es por dibujo y de sesión. Una edición invalida también la clave de tvars.
import { dataVersion } from './datastore.js';

const runs = new WeakMap();
let revision = 0;
export const firmaFem = doc => JSON.stringify([dataVersion(), doc]);
export function corridaFem(doc) {
  const run = runs.get(doc);
  return run && run.firma === firmaFem(doc) ? run : null;
}

export function guardarFem(doc, firma, modelo, salidas, valores) {
  if (firma !== firmaFem(doc)) throw Error('El dibujo cambió durante el cálculo. Vuelve a resolver.');
  const f = {};
  for (const { nm, d, unidad, factor } of salidas) {
    const v = valores[nm] * factor;
    if (!Number.isFinite(valores[nm]) || !Number.isFinite(v)) throw Error('Resultado inválido en ' + nm);
    f[nm] = { v, d, r: false, ...(unidad && unidad !== 'SI' ? { pu: unidad, pf: factor } : {}) };
  }
  const resultado = { str: 'femsolve(' + modelo + ')', gen: { k: 'ob', cls: 'FEMResult', nat: true, f } };
  runs.set(doc, { firma, modelo, resultado, revision: ++revision });
}
