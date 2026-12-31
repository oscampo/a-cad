// Pide sólidos al worker de OpenCascade. De cada modelo solo importa lo último que se pidió: si una medida cambia sin parar, lo que quedó en
// medio no se calcula. A diferencia de femmotor.js, un cambio no cierra el worker: volver a cargar el núcleo cuesta más que terminar la pieza.
export const firmaDe = ({ pasos, ver, caras }) => JSON.stringify([pasos, ver, caras]); // la cámara y los colores no entran

// llega(modelo, { res | error, firma, vigente }): con vigente false, la pieza ya cambió. Sirve para que la vista siga al dedo, no para calcular
export function nucleo3d({ crear, llega }) {
  let worker = null, activa = null, n = 0;
  const pendientes = new Map(), ultima = new Map(), cuenta = { pedidas: 0, hechas: 0, saltadas: 0, viejas: 0, cargas: 0 };

  function sigue() {
    if (activa || !pendientes.size) return;
    const [modelo, tarea] = pendientes.entries().next().value;
    pendientes.delete(modelo); activa = tarea;
    if (!worker) {
      worker = crear(); cuenta.cargas++;
      const w = worker;
      w.onmessage = ({ data }) => { if (w === worker && data.id === activa?.id) termina(data); };
      w.onerror = (e) => { if (w !== worker) return; e.preventDefault?.(); termina({ error: e.message || 'No se pudo iniciar el núcleo 3D.', grave: true }); };
    }
    worker.postMessage({ id: tarea.id, receta: tarea.receta });
  }
  function termina({ res, error, paso, grave }) {
    const { modelo, firma } = activa, vigente = ultima.get(modelo) === firma;
    activa = null;
    if (grave) suelta(); // quedó en mal estado: la próxima pieza empieza con uno nuevo
    if (ultima.has(modelo)) { cuenta.hechas++; if (!vigente) cuenta.viejas++; llega(modelo, { ...(error ? { error, paso } : { res }), firma, vigente }); }
    sigue();
  }
  const suelta = () => { worker?.terminate(); worker = null; };

  return {
    cuenta,
    pide(modelo, receta) {
      const firma = firmaDe(receta);
      if (ultima.get(modelo) === firma) return firma;
      cuenta.pedidas++; ultima.set(modelo, firma);
      // volvió a lo que ya se está calculando: basta esperarlo
      if (pendientes.delete(modelo)) cuenta.saltadas++;
      if (!(activa?.modelo === modelo && activa.firma === firma)) pendientes.set(modelo, { id: ++n, modelo, firma, receta });
      sigue();
      return firma;
    },
    espera: (modelo) => pendientes.has(modelo) || activa?.modelo === modelo,
    olvida(modelo) { ultima.delete(modelo); pendientes.delete(modelo); },
    cierra() { suelta(); activa = null; pendientes.clear(); ultima.clear(); },
  };
}
