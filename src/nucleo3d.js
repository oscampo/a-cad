// Pide sólidos al worker de OpenCascade. De cada modelo solo importa lo último que se pidió: si una medida cambia sin parar, lo que quedó en
// medio no se calcula. A diferencia de femmotor.js, un cambio no cierra el worker: volver a cargar el núcleo cuesta más que terminar la pieza.
export const firmaDe = ({ pasos, ver, caras }) => JSON.stringify([pasos, ver, caras]); // la cámara y los colores no entran

const INTENTOS = 3; // caídas seguidas con la misma pieza antes de esperar a que alguien pida reintenta()

// La memoria del núcleo crece con una pieza pesada (de 100 a 200 MB) y solo baja al cerrarlo. Abrirlo otra vez tarda 85 ms en un iPad y 650 en
// un celular lento: se cierra solo, pero no mientras se está modelando
const PESADO = 150 * 2 ** 20, OCIO = 20000;

// llega(modelo, { res | error, paso, tri, firma, vigente }): con vigente false, la pieza ya cambió. Sirve para que la vista siga al dedo, no para calcular
export function nucleo3d({ crear, llega, ocio = OCIO }) {
  let worker = null, activa = null, n = 0, reloj, pesado = false; // pesado: se queda así mientras viva el worker, aunque lo siguiente sea liviano o falle
  const pendientes = new Map(), ultima = new Map(), fallos = new Map(), cuenta = { pedidas: 0, hechas: 0, saltadas: 0, viejas: 0, cargas: 0 };

  function sigue() {
    if (activa || !pendientes.size) return;
    clearTimeout(reloj);
    const [modelo, tarea] = pendientes.entries().next().value;
    pendientes.delete(modelo); activa = tarea;
    // Si no se puede ni empezar, el error llega después de que pide() termine, como los demás
    const falla = (e, grave) => queueMicrotask(() => { if (activa === tarea) termina({ error: e?.message || 'No se pudo iniciar el núcleo 3D.', grave }); });
    if (!worker) {
      try { worker = crear(); } catch (e) { falla(e, true); return; }
      cuenta.cargas++;
      const w = worker;
      w.onmessage = ({ data }) => { if (w === worker && data.id === activa?.id) termina(data); };
      w.onerror = (e) => { if (w !== worker) return; e.preventDefault?.(); if (!activa) { suelta(); return; } termina({ error: e.message || 'No se pudo iniciar el núcleo 3D.', grave: true }); };
    }
    try { worker.postMessage({ id: tarea.id, receta: tarea.receta }); } catch (e) { falla(e, false); } // la receta no se puede enviar: el worker sigue bien
  }
  function termina({ res, error, paso, tri, grave, mem = res?.mem }) {
    const { modelo, firma } = activa, vigente = ultima.get(modelo) === firma;
    activa = null;
    if (mem > PESADO) pesado = true;
    if (!grave && pesado) reloj = setTimeout(suelta, ocio);
    if (grave) suelta(); // quedó en mal estado: la próxima pieza empieza con uno nuevo
    if (ultima.has(modelo)) {
      cuenta.hechas++;
      // Un error de la pieza se repetiría igual. Una caída del núcleo (sin red, sin memoria) no: la misma pieza se puede volver a pedir
      if (vigente) { if (grave) fallos.set(modelo, (fallos.get(modelo) ?? 0) + 1); else fallos.delete(modelo); } else cuenta.viejas++;
      llega(modelo, { ...(error ? { error, paso, tri, grave: !!grave } : { res }), firma, vigente });
    }
    sigue();
  }
  const suelta = () => { clearTimeout(reloj); worker?.terminate(); worker = null; pesado = false; };

  return {
    cuenta,
    pide(modelo, receta) {
      const firma = firmaDe(receta);
      const igual = ultima.get(modelo) === firma, cayo = fallos.get(modelo) ?? 0;
      if (igual && (this.espera(modelo) || !cayo || cayo >= INTENTOS)) return firma;
      if (!igual) fallos.delete(modelo);
      cuenta.pedidas++; ultima.set(modelo, firma);
      // volvió a lo que ya se está calculando: basta esperarlo
      if (pendientes.delete(modelo)) cuenta.saltadas++;
      if (!(activa?.modelo === modelo && activa.firma === firma)) pendientes.set(modelo, { id: ++n, modelo, firma, receta });
      sigue();
      return firma;
    },
    espera: (modelo) => pendientes.has(modelo) || activa?.modelo === modelo,
    reintenta(modelo, receta) { if (!this.espera(modelo)) { fallos.delete(modelo); ultima.delete(modelo); } return this.pide(modelo, receta); },
    olvida(modelo) { fallos.delete(modelo); ultima.delete(modelo); pendientes.delete(modelo); },
    // Cierra el núcleo si está quieto, por ejemplo antes de un cálculo que necesite la memoria. Lo ya entregado sigue vigente
    libera() { if (activa || pendientes.size) return false; suelta(); return true; },
    cierra() { suelta(); activa = null; pendientes.clear(); ultima.clear(); fallos.clear(); },
  };
}
