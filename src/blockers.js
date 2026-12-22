// «¿Qué lo impide?»: cuando una cota o una restriccion no cabe, busca un conjunto pequeño de restricciones que, quitadas, la dejan caber.
// Es reduccion por borrado (delta debugging) resolviendo copias del dibujo; no toca el original. El conjunto no es unico: puede haber otros.
import { DIM_TYPES } from './model.js';

// apply(copia) -> true si lo que se queria hacer resuelve en esa copia. Devuelve { ids, partial } o { ids: null } si ni quitando todo cabe.
export function findBlockers(doc, apply, { budgetMs = 8000, now = () => Date.now() } = {}) {
  const t0 = now(), { assets, ...rest } = doc, base = JSON.stringify(rest); // los recursos (imagenes, sonidos) no cuentan y pesan
  const works = (drop) => {
    const d = JSON.parse(base);
    for (const id of drop) delete d.cons[id];
    try { return !!apply(d); } catch { return false; }
  };
  const cand = Object.keys(doc.cons).filter((id) => !doc.cons[id].ref && doc.cons[id].t !== 'LEAD');
  const isDim = (id) => !doc.cons[id].hidden && (DIM_TYPES.includes(doc.cons[id].t) || doc.cons[id].t === 'ANG4');
  // primero se intenta sin tocar las cotas visibles; dentro del conjunto van delante, para que se descarten antes que las relaciones
  const soft = cand.filter((id) => !isDim(id));
  let drop = works(soft) ? soft : null;
  if (!drop) { const all = [...cand.filter(isDim), ...soft]; drop = works(all) ? all : null; }
  if (!drop) return { ids: null, partial: false };
  for (let size = Math.ceil(drop.length / 2); size >= 1; size = Math.floor(size / 2)) {
    for (let i = 0; i < drop.length;) {
      if (now() - t0 > budgetMs) return { ids: drop, partial: true };
      const c = drop.filter((_, j) => j < i || j >= i + size);
      if (works(c)) drop = c; else i += size;
    }
  }
  return { ids: drop, partial: false };
}
