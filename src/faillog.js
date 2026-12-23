// Registro de fallos: cada accion que el solver rechaza queda con el dibujo de antes, el intento y el motivo, para poder repetirla despues.
// Vive en la memoria de la pestaña (no se guarda ni se envia solo): el usuario lo guarda como archivo si quiere.
export const FAIL_MAX = 10, FAIL_CHARS = 12e6; // los mas recientes, y un tope de tamaño
// Avisos que son un rechazo del solver. main.js solo registra si ademas hubo una resolucion fallida reciente.
export const isFailMsg = (msg) => /onflicto|mposible|No se puede mover|^No se pudo( |:)|Se deshizo la acción|demasiado grande para el solver/.test(String(msg));

const size = (e) => e.antes.length + (e.intento?.length || 0);
// e: { mensaje, antes (JSON del dibujo), intento? (JSON), agregar?, arrastre?, solver? }
export function addFail(list, e, now = new Date()) {
  list.push({ hora: now.toISOString(), ...e, intento: e.intento && e.intento !== e.antes ? e.intento : undefined });
  let total = list.reduce((s, x) => s + size(x), 0);
  while (list.length > 1 && (list.length > FAIL_MAX || total > FAIL_CHARS)) total -= size(list.shift());
  return list[list.length - 1];
}
// Que cambia en las restricciones entre el dibujo de antes y el intento: { nuevas, cambiadas: { id: [antes, despues] }, quitadas }
export function consDiff(a, b) {
  const A = a.cons || {}, B = b.cons || {}, out = { nuevas: {}, cambiadas: {}, quitadas: {} };
  for (const id of Object.keys(B)) { if (!A[id]) out.nuevas[id] = B[id]; else if (JSON.stringify(A[id]) !== JSON.stringify(B[id])) out.cambiadas[id] = [A[id], B[id]]; }
  for (const id of Object.keys(A)) if (!B[id]) out.quitadas[id] = A[id];
  return out;
}
export function failFile(list, info = {}) {
  const fallos = list.map((e) => {
    const antes = JSON.parse(e.antes), intento = e.intento ? JSON.parse(e.intento) : undefined;
    return { hora: e.hora, mensaje: e.mensaje, solver: e.solver, agregar: e.agregar, arrastre: e.arrastre, cambio: intento && consDiff(antes, intento), antes, intento };
  });
  return JSON.stringify({ formato: 'a-cad-fallos', ...info, fallos }, null, 1);
}
