// Familia «tolerancias geometricas» (ISO 1101): los 14 simbolos de caracteristica. Proporciones tomadas de la tabla 1 de ISO 1101:1983
// (ISO 7083 fija el trazo en h/10), por la altura H de la caja. Sin ch cuando el caracter Unicode es de uso comun en otros textos
// (circulo, angulo, flecha): ahi el simbolo se pide solo con «\nombre». Las puntas de flecha del alabeo se dibujan con contorno y eje.
const arc = (cx, cy, r, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [+(cx + r * Math.cos(a)).toFixed(3), +(cy + r * Math.sin(a)).toFixed(3)]; });
// flecha a 45 grados con su pie en (x0,y0) y largo L; cabeza de 0,42 por 0,26 (con el trazo se ve rellena); el eje llega hasta su base
const arrow = (x0, y0, L = 0.95) => {
  const s = Math.SQRT1_2, tx = x0 + L * s, ty = y0 + L * s, bx = tx - 0.42 * s, by = ty - 0.42 * s, px = -0.13 * s, py = 0.13 * s;
  const r = (v) => +v.toFixed(3);
  return [{ l: [[x0, y0], [r(bx), r(by)]] }, { l: [[r(bx + px), r(by + py)], [r(tx), r(ty)], [r(bx - px), r(by - py)], [r(bx + px), r(by + py)]] }];
};
export const GDT = [
  { id: 'straightness', names: ['straightness'], ch: '\u23E4', name: 'Rectitud', std: 'ISO 1101', w: 1, lwf: 0.1, ops: [{ l: [[-0.5, 0], [0.5, 0]] }] },
  { id: 'flatness', names: ['flatness'], ch: '\u23E5', name: 'Planitud', std: 'ISO 1101', w: 1, lwf: 0.1, ops: [{ l: [[-0.28, 0.34], [0.5, 0.34], [0.28, -0.34], [-0.5, -0.34], [-0.28, 0.34]] }] },
  { id: 'circularity', names: ['circularity'], name: 'Circularidad', std: 'ISO 1101', w: 0.94, lwf: 0.1, ops: [{ c: [0, 0, 0.47] }] },
  { id: 'cylindricity', names: ['cylindricity'], ch: '\u232D', name: 'Cilindricidad', std: 'ISO 1101', w: 0.84, lwf: 0.1,
    ops: [{ c: [0, 0, 0.32] }, { l: [[-0.42, -0.44], [-0.233, 0.44]] }, { l: [[0.233, -0.44], [0.42, 0.44]] }] },
  { id: 'profileline', names: ['profileline'], ch: '\u2312', name: 'Perfil de línea', std: 'ISO 1101', w: 0.94, lwf: 0.1, ops: [{ l: arc(0, -0.235, 0.47) }] },
  { id: 'profilesurface', names: ['profilesurface'], ch: '\u2313', name: 'Perfil de superficie', std: 'ISO 1101', w: 0.94, lwf: 0.1, ops: [{ l: [...arc(0, -0.235, 0.47), [0.47, -0.235]] }] },
  { id: 'parallelism', names: ['parallelism'], ch: '\u2AFD', name: 'Paralelismo', std: 'ISO 1101', w: 0.85, lwf: 0.1,
    ops: [{ l: [[-0.425, -0.45], [-0.025, 0.45]] }, { l: [[0.025, -0.45], [0.425, 0.45]] }] },
  { id: 'perpendicularity', names: ['perpendicularity'], ch: '\u27C2', name: 'Perpendicularidad', std: 'ISO 1101', w: 1, lwf: 0.1,
    ops: [{ l: [[0, 0.465], [0, -0.465]] }, { l: [[-0.5, -0.465], [0.5, -0.465]] }] },
  { id: 'angularity', names: ['angularity'], name: 'Angularidad', std: 'ISO 1101', w: 1, lwf: 0.1, ops: [{ l: [[0.5, -0.275], [-0.5, -0.275], [0.45, 0.275]] }] },
  { id: 'position', names: ['position'], ch: '\u2316', name: 'Posición', std: 'ISO 1101', w: 1, lwf: 0.1,
    ops: [{ c: [0, 0, 0.33] }, { l: [[-0.5, 0], [0.5, 0]] }, { l: [[0, -0.5], [0, 0.5]] }] },
  { id: 'concentricity', names: ['concentricity', 'coaxiality'], ch: '\u25CE', name: 'Concentricidad y coaxialidad', std: 'ISO 1101', w: 0.92, lwf: 0.1, ops: [{ c: [0, 0, 0.46] }, { c: [0, 0, 0.25] }] },
  { id: 'symmetry', names: ['symmetry'], ch: '\u232F', name: 'Simetría', std: 'ISO 1101', w: 1, lwf: 0.1,
    ops: [{ l: [[-0.28, 0.23], [0.28, 0.23]] }, { l: [[-0.5, 0], [0.5, 0]] }, { l: [[-0.29, -0.23], [0.29, -0.23]] }] },
  { id: 'runout', names: ['runout'], name: 'Alabeo circular', std: 'ISO 1101', w: 0.95, lwf: 0.1, ops: arrow(-0.475, -0.48) },
  { id: 'totalrunout', names: ['totalrunout'], ch: '\u2330', name: 'Alabeo total', std: 'ISO 1101', w: 1.9, lwf: 0.1,
    ops: [...arrow(-0.95, -0.48), ...arrow(0, -0.48), { l: [[-0.95, -0.48], [0, -0.48]] }] },
  // Modificadores (ISO 2692): letra dentro de un circulo, que van tras el valor de la tolerancia o de un datum. Sin proporciones normalizadas a mano: circulo de 0,96 de la altura y letra de 0,5
  { id: 'mmc', names: ['mmc'], ch: '\u24C2', name: 'Condición de máximo material (M)', std: 'ISO 2692', w: 0.96, lwf: 0.08,
    ops: [{ c: [0, 0, 0.48] }, { l: [[-0.2, -0.22], [-0.2, 0.22], [0, -0.04], [0.2, 0.22], [0.2, -0.22]] }] },
  { id: 'lmc', names: ['lmc'], ch: '\u24C1', name: 'Condición de mínimo material (L)', std: 'ISO 2692', w: 0.96, lwf: 0.08,
    ops: [{ c: [0, 0, 0.48] }, { l: [[-0.12, 0.23], [-0.12, -0.22], [0.2, -0.22]] }] },
  { id: 'proj', names: ['proj', 'projected'], ch: '\u24C5', name: 'Zona de tolerancia proyectada (P)', std: 'ISO 2692', w: 0.96, lwf: 0.08,
    ops: [{ c: [0, 0, 0.48] }, { l: [[-0.14, -0.24], [-0.14, 0.24], [0.08, 0.24], [0.18, 0.15], [0.18, 0.03], [0.08, -0.06], [-0.14, -0.06]] }] },
];
