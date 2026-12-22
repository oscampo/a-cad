// Simetrias del dibujo, agrupadas por eje: las restricciones que crea la herramienta Simetria van ocultas (una SYM por par de puntos e
// igual radio por cada circulo o arco), y sin una marca no se ve que existen. Una marca por eje las representa a todas.
const pointsOf = (o) => [o.a, o.b, o.c, o.p1, o.p2, ...(o.pts || [])].filter(Boolean);
const SETS = [['lines', 'ln'], ['circles', 'ci'], ['arcs', 'ar'], ['ellipses', 'el'], ['splines', 'sp']];

// [{ axis, sym: ids de las SYM, eqr: ids de sus igual radio, rep: el id que representa a la marca, items: [{ k, id }] originales y copias }]
export function symGroups(doc) {
  const by = new Map();
  for (const [id, k] of Object.entries(doc.cons)) {
    if (k.t !== 'SYM' || !doc.lines[k.refs[2]]) continue;
    const axis = k.refs[2];
    if (!by.has(axis)) by.set(axis, { axis, sym: [], pairs: [] });
    const g = by.get(axis); g.sym.push(id); g.pairs.push([k.refs[0], k.refs[1]]);
  }
  return [...by.values()].map((g) => {
    const mate = new Map();
    for (const [p, q] of g.pairs) { mate.set(p, q); mate.set(q, p); }
    const ctr = (x) => (doc.circles[x] || doc.arcs[x])?.c;
    const eqr = Object.entries(doc.cons).filter(([, k]) => k.t === 'EQR' && k.hidden && !k.chain).filter(([, k]) => {
      const [a, b] = k.refs.map(ctr);
      return a && b && (mate.get(a) === b || (a === b && !mate.has(a))); // centros reflejados (o un centro sobre el eje)
    }).map(([id]) => id);
    const items = [];
    for (const [set, kd] of SETS) for (const [id, o] of Object.entries(doc[set] || {})) {
      if (id === g.axis) continue;
      const P = pointsOf(o);
      if (P.length && P.some((p) => mate.has(p)) && P.every((p) => mate.has(p) || onAxis(doc, p, g.axis))) items.push({ k: kd, id });
    }
    return { axis: g.axis, sym: g.sym, eqr, rep: g.sym[0], items };
  });
}
function onAxis(doc, p, axis) {
  const P = doc.pts[p], l = doc.lines[axis], A = doc.pts[l.a], B = doc.pts[l.b];
  const L = Math.hypot(B.x - A.x, B.y - A.y);
  return !!P && L > 0 && Math.abs((B.x - A.x) * (P.y - A.y) - (B.y - A.y) * (P.x - A.x)) / L <= 1e-6 * (1 + L);
}
export const symGroupOf = (doc, conId) => (doc.cons[conId]?.t === 'SYM' ? symGroups(doc).find((g) => g.sym.includes(conId)) || null : null);
// Los ids que hay que borrar al quitar la marca: la simetria completa de ese eje.
export const symExpand = (doc, ids) => [...new Set(ids.flatMap((id) => { const g = symGroupOf(doc, id); return g ? [...g.sym, ...g.eqr] : [id]; }))];
