// Varios modelos o soluciones con un índice: S_(k), S_(i; j). Sin DOM.
// Cada elemento es una variable (S_1, S_{1,2}), como si se hubiera escrito en la hoja, y S es la lista: S_(k).W lee una solución, y S.W las reúne en un vector o en una matriz.
export const nombreDe = (base, ix) => (ix.length === 1 ? `${base}_${ix[0]}` : `${base}_{${ix.join(',')}}`);

const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// casos: Map(nombre -> { ix, val }), todos con el mismo número de índices. val sin gen: ese caso falló.
export function listaDe(casos) {
  const l = [...casos.values()], dos = l[0].ix.length === 2, nf = Math.max(...l.map((c) => c.ix[0])), nc = dos ? Math.max(...l.map((c) => c.ix[1])) : 1;
  const items = Array(nf * nc).fill(null);
  for (const { ix, val } of l) if (val?.gen) items[(ix[0] - 1) * nc + (dos ? ix[1] - 1 : 0)] = val;
  const f = {}, primero = items[0]?.gen.f ?? {};
  if (items.every(Boolean)) for (const k of Object.keys(primero)) {
    const x = items.map((o) => o.gen.f[k]), u = x[0]; if (!x.every((q) => q && igual(q.d, u.d))) continue;
    const un = { ...(u.d ? { d: u.d } : {}), ...(u.pu && x.every((q) => q.pu === u.pu && q.pf === u.pf) ? { pu: u.pu, pf: u.pf } : {}) };
    const filas = (v) => Array.from({ length: nf }, (_, i) => v.slice(i * nc, (i + 1) * nc));
    const una = (q) => (typeof q.str === 'string' ? { str: q.str } : { obj: { m: q.mat, ...(q.mi ? { mi: q.mi } : {}), ...(q.d ? { d: q.d } : {}), ...(q.pu ? { pu: q.pu, pf: q.pf } : {}) } }); // con dos índices, cada posición guarda su vector o su texto
    if (x.every((q) => typeof q.str === 'string')) f[k] = dos ? { cells: filas(x.map(una)) } : { strs: x.map((q) => q.str), col: true };
    else if (x.every((q) => !q.mat && !q.strs && Number.isFinite(q.v))) f[k] = { ...un, mat: filas(x.map((q) => q.v)), ...(x.some((q) => q.im) ? { mi: filas(x.map((q) => q.im ?? 0)) } : {}) };
    else if (!dos && x.every((q) => q.mat?.length === u.mat?.length && q.mat?.every((z) => z.length === 1))) f[k] = { ...un, mat: x.map((q) => q.mat.flat()), ...(x.some((q) => q.mi) ? { mi: x.map((q) => q.mi?.flat() ?? q.mat.map(() => 0)) } : {}) }; // un vector por solución: una fila por cada una
    else if (x.every((q) => q.mat)) f[k] = { cells: filas(x.map(una)) }; // un vector o una matriz en cada posición
  }
  return { str: '[' + filasTxt(items, nc) + ']', gen: { k: 'obl', fem: true, numeric: true, items, nf, nc, dos, f } };
}
const filasTxt = (items, nc) => Array.from({ length: items.length / nc }, (_, i) => items.slice(i * nc, (i + 1) * nc).map((o) => (Number.isFinite(o?.v) ? +o.v.toPrecision(3) : o ? o.gen.cls : '–')).join(', ')).join('; ');

// El elemento que piden los índices ya calculados
export function casoDe(base, g, ix) {
  if (ix.length !== (g.dos ? 2 : 1)) throw new Error(g.dos ? `«${base}» lleva dos índices, por ejemplo ${base}_(1; 2)` : `«${base}» lleva un índice, por ejemplo ${base}_(1)`);
  const [i, j = 1] = ix, val = ix.every((q) => Number.isInteger(q) && q >= 1) && i <= g.nf && j <= g.nc ? g.items[(i - 1) * g.nc + j - 1] : null;
  if (!val) throw new Error(`No hay «${base}_(${ix.join('; ')})»: ese caso no se calculó.`);
  return val;
}
// Los atributos que tiene algún caso
export const atributosDe = (g) => Object.assign({}, ...g.items.map((o) => o?.gen.f));
