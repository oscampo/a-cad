export const caja = (w, h, x = 0, y = 0) => ({ relleno: true, lineas: [['ab', [x, y], [x + w, y]], ['de', [x + w, y], [x + w, y + h]], ['ar', [x + w, y + h], [x, y + h]], ['iz', [x, y + h], [x, y]]] });
export const circ = (r, c = [0, 0], relleno = true) => ({ relleno, circulo: ['c', c, r] });
// media cámara de Ussing
export const camara = (Da) => ({ pasos: [
  { id: 's1', op: 'girar', perfil: { relleno: true, lineas: [['tejido', [0, 0], [0, Da / 2]], ['anillo', [0, Da / 2], [1.5, Da / 2]], ['escalon', [1.5, Da / 2], [1.5, 4]], ['tubo', [1.5, 4], [38.6, 4]], ['fondo', [38.6, 4], [38.6, 0]], ['eje', [38.6, 0], [0, 0]]] }, eje: [[0, 0], [1, 0]] },
  { id: 's2', op: 'extruir', perfil: circ(2.1, [7, 0]), a: -12.5 }, { id: 's3', op: 'unir', a: 's1', b: 's2' },
  { id: 'v', op: 'extruir', perfil: circ(0.5, [10, 0]), de: 1.4, a: 7 }, { id: 'i', op: 'extruir', perfil: circ(0.5, [17, 0]), de: 1.4, a: 7 },
  { id: 's4', op: 'restar', a: 's3', b: ['v', 'i'] }], caras: { Tejido: 's1.tejido', Tubo: 's1.tubo', PinV: 'v.c', PuntaV: 'v.base', Escalon: 's1.escalon' } });
