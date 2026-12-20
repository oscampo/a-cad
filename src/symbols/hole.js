// Familia «agujeros» (ISO 129-1): diametro, profundidad, abocardado, avellanado. Proporciones de ISO 7083:2021, tabla 6 (simbolos 48 a 50),
// medidas sobre la cuadricula por la altura H de la caja (la altura de las cifras). Ver symbols.js para el formato de una entrada.
export const HOLE = [
  { id: 'diam', names: ['diam'], ch: '\u2300', name: 'Diámetro', std: 'ISO 129-1', w: 0.9, lwf: 0.12,
    ops: [{ c: [0, 0, 0.45] }, { l: [[-0.21, -0.5], [0.21, 0.5]] }] }, // el trazo oblicuo ocupa exactamente H y atraviesa el circulo, un poco menor
  { id: 'depth', names: ['depth'], ch: '\u21A7', name: 'Profundidad', std: 'ISO 129-1', w: 0.71, lwf: 0.1,
    ops: [{ l: [[-0.355, 0.32], [0.355, 0.32]] }, { l: [[0, 0.32], [0, -0.34]] }, { l: [[-0.25, 0.045], [0, -0.34], [0.25, 0.045]] }] }, // barra corta al inicio de la flecha (arriba), punta abierta abajo
  { id: 'cbore', names: ['cbore', 'counterbore'], ch: '\u2334', name: 'Abocardado', std: 'ISO 129-1', w: 1.4, lwf: 0.1,
    ops: [{ l: [[-0.7, 0.34], [-0.7, -0.34], [0.7, -0.34], [0.7, 0.34]] }] }, // U de 1,4 H por 0,68 H
  { id: 'csink', names: ['csink', 'countersink'], ch: '\u2335', name: 'Avellanado', std: 'ISO 129-1', w: 1.3, lwf: 0.1,
    ops: [{ l: [[-0.65, 0.325], [0, -0.325], [0.65, 0.325]] }] }, // V de 90 grados: 1,3 H por 0,65 H
];
