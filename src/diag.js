// Diagnóstico del dibujo: busca cosas que probablemente sobran o están mal (cotas y restricciones repetidas, aristas repetidas, puntos en el
// mismo lugar, puntos huérfanos, líneas de longitud cero) y dice qué se puede reparar sin riesgo. Sin DOM ni solver: lo prueba test/diag.test.mjs.
// Las restricciones redundantes las calcula el solver y las pasa main.js (redundant: {removable, dims}).
import { pointsUsed, deleteItems, DIM_TYPES } from './model.js';
import { dupEdges, removeDupEdges, coincidentPoints, mergeGroup } from './repair.js';
import { esArista } from './aristas3d.js';
import { conLabel } from './tree.js';

const isGen = (doc, id) => esArista(doc, id) || (!!doc.gen?.map && Object.values(doc.gen.map).includes(id));
const SYM = new Set(['DIST', 'PAR', 'PERP', 'COL', 'EQL', 'EQR', 'ANG', 'COI', 'CONC']); // el orden de las referencias no importa
const isDim = (k) => DIM_TYPES.includes(k.t) && !k.hidden;
const conItem = (doc, id) => ({ text: conLabel(doc, doc.cons[id]) + ' (' + doc.cons[id].refs.join(', ') + ')', sel: [{ k: 'co', id }] });
const EDGES = { lines: 'ln', arcs: 'ar', ellipses: 'el', splines: 'sp' };

// Restricciones o cotas idénticas: mismo tipo, mismas referencias y mismo valor. Devuelve [{ keep, dups: [id…] }].
export function dupCons(doc) {
  const by = new Map();
  for (const [id, k] of Object.entries(doc.cons)) {
    const refs = SYM.has(k.t) ? [...k.refs].sort() : k.refs;
    const key = [k.t, refs.join(','), k.v ?? '', k.s1 ?? '', k.s2 ?? '', k.sg ?? '', k.hidden ? 1 : 0].join('|');
    (by.get(key) || by.set(key, []).get(key)).push(id);
  }
  return [...by.values()].filter((l) => l.length > 1).map((l) => ({ keep: l[0], dups: l.slice(1) }));
}

// Direcciones: cada linea tiene un angulo (modulo 180) y PAR, COL, PERP, H y V lo relacionan con el de otra (o con el suelo). Una de estas relaciones es
// sobrante si las que ya se leyeron (primero las hechas a mano, luego las que salieron de una operacion: Dividir, matrices...) ya fijan esa diferencia
// de angulo; y es contradictoria si la fija en otro valor. Exacto para estas cinco, sin solver. Devuelve { drop: [ids], clash: [ids] }.
export function dirRedundant(doc, tol = 1e-9) {
  const P = { G: ['G', 0] }; // id -> [padre, desfase respecto del padre]; 'G' es el suelo (angulo 0)
  const root = (x) => { if (!P[x]) P[x] = [x, 0]; if (P[x][0] === x) return [x, 0]; const [r, o] = root(P[x][0]); P[x] = [r, (P[x][1] + o) % 180]; return [r, P[x][1]]; };
  const rels = (k) => {
    const r = k.refs;
    if (k.t === 'PAR' || k.t === 'COL') return r.slice(1).map((x) => [r[0], x, 0]);
    if (k.t === 'PERP') return [[r[0], r[1], 90]];
    if (k.t === 'H') return r.map((x) => [x, 'G', 0]);
    if (k.t === 'V') return r.map((x) => [x, 'G', 90]);
    return [];
  };
  const drop = [], clash = [];
  const order = Object.entries(doc.cons).sort(([, a], [, b]) => (a.op ? 1 : 0) - (b.op ? 1 : 0));
  for (const [id, k] of order) {
    if (!['PAR', 'COL', 'PERP', 'H', 'V'].includes(k.t) || k.ref || !k.refs.every((x) => x in doc.lines)) continue;
    let redundant = true, any = false, bad = false;
    for (const [a, b, c] of rels(k)) {
      any = true;
      const [ra, oa] = root(a), [rb, ob] = root(b);
      if (ra === rb) { const d = (((oa - ob - c) % 180) + 180) % 180; if (!(d < tol || 180 - d < tol)) bad = true; }
      else { redundant = false; P[ra] = [rb, (((ob + c - oa) % 180) + 180) % 180]; }
    }
    if (bad) clash.push(id); else if (any && redundant) drop.push(id);
  }
  return { drop, clash };
}

export function orphanPoints(doc) {
  const used = pointsUsed(doc);
  return Object.keys(doc.pts).filter((id) => !used.has(id) && !doc.traces?.[id] && !isGen(doc, id));
}

export function zeroLines(doc, tol = 1e-6) {
  return Object.entries(doc.lines).filter(([id, l]) => doc.pts[l.a] && doc.pts[l.b] && Math.hypot(doc.pts[l.a].x - doc.pts[l.b].x, doc.pts[l.a].y - doc.pts[l.b].y) < tol && !isGen(doc, id)).map(([id]) => id);
}

// Las lineas en cero y las restricciones que leen cada una (su direccion no existe: paralela, perpendicular, angulo, punto sobre ella… quedan sin sentido)
export const zeroLineDeps = (doc) => zeroLines(doc).map((id) => ({ id, cons: Object.entries(doc.cons).filter(([, k]) => !k.ref && k.refs.includes(id)).map(([c]) => c) }));

// Lista de categorías con hallazgos. Cada una: { id, title, note, items: [{ text, sel, fix?: { label, run(doc) -> mensaje } }], fix: { label, run(doc) -> mensaje } | null }.
export function diagnose(doc, redundant = { removable: [], dims: [], clash: [] }) {
  const out = [];
  const add = (c) => { if (c.items.length) out.push(c); };

  const dc = dupCons(doc), dcAll = dc.flatMap((g) => g.dups);
  const dcDims = dcAll.filter((id) => isDim(doc.cons[id]));
  add({
    id: 'dupCons', title: 'Restricciones y cotas repetidas',
    note: 'Dicen exactamente lo mismo que otra (mismo tipo, mismas referencias y mismo valor). Las cotas repetidas no se quitan solas: pueden tener nombre y alimentar fórmulas; selecciónalas y bórralas.',
    items: dcAll.map((id) => ({ ...conItem(doc, id), fix: isDim(doc.cons[id]) ? null : { label: 'Quitar', run: (d) => { delete d.cons[id]; return '1 restricción quitada'; } } })),
    fix: dcAll.length > dcDims.length ? { label: 'Quitar todas las repetidas (sin cotas)', run: (d) => { const ids = dc.flatMap((g) => g.dups).filter((id) => d.cons[id] && !isDim(d.cons[id])); for (const id of ids) delete d.cons[id]; return `${ids.length} restricción(es) quitada(s)`; } } : null,
  });

  add({
    id: 'redundant', title: 'Restricciones redundantes',
    note: 'Otras restricciones ya implican lo mismo: no agregan información y hacen más lento el solver. Las cotas redundantes solo se avisan.',
    items: [...redundant.removable, ...redundant.dims].map((id) => conItem(doc, id)),
    fix: null, // lo pone main.js: necesita el solver
  });

  add({
    id: 'clash', title: 'Restricciones que no caben con el resto',
    note: 'Con el resto del dibujo no se pueden cumplir a la vez: el solver falla y culpa a decenas de restricciones, pero la raíz son estas. Si es una cota, su valor choca con lo que imponen las demás. Al reparar se quitan y el dibujo se vuelve a resolver.',
    items: (redundant.clash || []).filter((id) => doc.cons[id]).map((id) => conItem(doc, id)),
    fix: null, // lo pone main.js: necesita el solver
  });
  const dr = dirRedundant(doc);
  add({
    id: 'dirRedundant', title: 'Direcciones sobrantes',
    note: 'Paralela, perpendicular, colineal, horizontal o vertical que ya se deduce de las otras: no cambia el dibujo, pero el solver las reporta como conflicto y se vuelve lento. Suelen venir de Dividir (antes de que repartiera bien sus relaciones) o de una matriz. Quitarlas es seguro: lo que dicen lo siguen diciendo las que quedan.',
    items: dr.drop.map((id) => ({ ...conItem(doc, id), fix: { label: 'Quitar', run: (d) => { delete d.cons[id]; return '1 restricción quitada'; } } })),
    fix: { label: `Quitar las sobrantes (${dr.drop.length})`, run: (d) => { let n = 0; for (const id of dr.drop) if (d.cons[id]) { delete d.cons[id]; n++; } return `${n} restricción(es) quitada(s)`; } },
  });
  add({
    id: 'dirClash', title: 'Direcciones contradictorias',
    note: 'Dicen cosas incompatibles con otras (por ejemplo, paralela y perpendicular a la vez). Esto sí es un conflicto real; revisa cuál quitar.',
    items: dr.clash.map((id) => conItem(doc, id)),
    fix: null,
  });

  const edges = Object.entries(EDGES).flatMap(([coll, k]) => Object.keys(doc[coll] || {}).filter((id) => !isGen(doc, id)).map((id) => ({ k, id })));
  const de = dupEdges(doc, edges);
  add({
    id: 'dupEdges', title: 'Aristas dibujadas dos veces',
    note: 'El mismo trazo (mismos extremos y misma forma) está repetido. Se conserva el que tiene más restricciones.',
    items: de.flatMap((g) => g.dups.map((d) => ({ text: `${d.k === 'ln' ? 'Línea' : d.k === 'ar' ? 'Arco' : d.k === 'el' ? 'Elipse' : 'Spline'} ${d.id} repite a ${g.keep.id}`, sel: [{ k: d.k, id: d.id }], fix: { label: 'Quitar', run: (dd) => { deleteItems(dd, [{ k: d.k, id: d.id }]); return '1 arista quitada'; } } }))),
    fix: de.length ? { label: 'Quitar todas las repetidas', run: (d) => `${removeDupEdges(d, edges)} arista(s) quitada(s)` } : null,
  });

  const cp = coincidentPoints(doc, Object.keys(doc.pts).filter((id) => !isGen(doc, id)));
  add({
    id: 'coincident', title: 'Puntos coincidentes',
    note: 'Dos puntos distintos en la misma posición impiden que las aristas se encadenen. Fusionar deja uno solo (el que tiene más relaciones). Revisa antes: si son partes distintas a propósito, no los fusiones.',
    items: cp.map((g) => ({ text: 'Puntos ' + g.join(', '), sel: g.map((id) => ({ k: 'pt', id })), fix: { label: 'Fusionar', run: (d) => { const r = mergeGroup(d, g); return r.merged ? `${r.merged} punto(s) fusionado(s)` : (r.skipped[0] || 'No se pudo fusionar'); } } })),
    fix: cp.length ? { label: 'Fusionar todos', run: (d) => { let m = 0, s = 0; for (const g of cp) { const r = mergeGroup(d, g); m += r.merged; s += r.skipped.length; } return `${m} punto(s) fusionado(s)` + (s ? `; ${s} no se pudo` : ''); } } : null,
  });

  const orph = orphanPoints(doc), orphAuto = orph.filter((id) => doc.pts[id].auto);
  add({
    id: 'orphans', title: 'Puntos que nadie usa',
    note: 'No pertenecen a ninguna línea, arco, texto ni restricción. Los automáticos suelen ser restos de algo borrado; los demás los pusiste tú y no se tocan.',
    items: orph.map((id) => ({ text: `Punto ${id}${doc.pts[id].auto ? ' (automático)' : ''}`, sel: [{ k: 'pt', id }], fix: { label: 'Quitar', run: (d) => { deleteItems(d, [{ k: 'pt', id }]); return '1 punto quitado'; } } })),
    fix: orphAuto.length ? { label: `Quitar los automáticos (${orphAuto.length})`, run: (d) => { deleteItems(d, orphAuto.filter((id) => d.pts[id]).map((id) => ({ k: 'pt', id }))); return `${orphAuto.length} punto(s) quitado(s)`; } } : null,
  });

  const zd = zeroLineDeps(doc), zl = zd.map((z) => z.id);
  add({
    id: 'zero', title: 'Líneas de longitud cero',
    note: 'Sus dos extremos están en el mismo lugar: no se ven y no tienen dirección. Si de una dependen restricciones, pueden impedir poner cotas; quitarla se lleva esas restricciones, así que si las quieres conservar separa antes sus extremos.',
    items: zd.map(({ id, cons }) => ({ text: cons.length ? `Línea ${id}: de ella dependen ${cons.join(', ')}` : `Línea ${id}`, sel: [{ k: 'ln', id }], fix: { label: 'Quitar', run: (d) => { deleteItems(d, [{ k: 'ln', id }]); return '1 línea quitada'; } } })),
    fix: { label: 'Quitar todas', run: (d) => { deleteItems(d, zl.filter((id) => d.lines[id]).map((id) => ({ k: 'ln', id }))); return `${zl.length} línea(s) quitada(s)`; } },
  });
  return out;
}
