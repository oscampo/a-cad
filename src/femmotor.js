// La lectura de textos solo declara la solicitud. El editor la ejecuta al confirmar
// un cambio. La vista previa de un texto y los redibujos no arrancan workers.
import { AVISO_MALLA, VERSION_MAPAS } from './femmapa.js';
import { textVars } from './params.js';
import { descartarFem, depurarFem, limpiarFallos, salidaDe, guardarFem, marcarFallo, falloFem, leerFem } from './femresult.js';

function vigente(salida, datos) {
  // Los mapas anteriores carecen de la identidad o tangencia de las piezas 1D.
  if (salida?.mapas?.version !== VERSION_MAPAS && datos.resultados.some(r => r.campo?.lineal)) return null;
  try { return salida?.mapas || !datos.resultados.some((r) => r.campo) ? leerFem(datos, salida) : null; } // guardado antes de que hubiera mapas: se calcula otra vez
  catch { return null; }
}

function pedidos(doc) {
  return textVars(doc).solicitudes ?? new Map();
}

const CANCELADO = 'Cálculo cancelado. Usa una malla más gruesa.';
export const LIMITE = 5; // minutos: un modelo enorme, o un dibujo ajeno, no debe dejar el equipo calculando sin fin
export const LAZO = 'El modelo depende de su propio resultado: una cota de la pieza usa un valor de femsolve. Deja esa cota con un número.';
// acomodar: mueve las cotas que leen el resultado y devuelve cómo deshacerlo (o null si no hay ninguna)
export function motorFem({ documento, ocupado, actualizar, avisar, crear, runtime, confirmar = () => false, mostrarReintento = () => {}, acomodar = () => null }) {
  let activo, timer;
  const detener = () => { clearTimeout(activo?.limite); activo?.worker?.terminate(); activo = null; };
  // Cada pulsación captura solo las firmas que necesitan recuperación.
  // No borrar los números vigentes mientras se vuelven a calcular los gráficos.
  const reintentos = new WeakMap();
  function recuperables(doc, solicitudes) {
    return [...solicitudes].filter(([f]) => {
      if ((activo?.doc === doc && activo.firma === f) || reintentos.get(doc)?.has(f)) return false;
      const m = salidaDe(doc, f)?.mapas;
      return m?.sinRed || m?.sinMapas || falloFem(doc, f) === CANCELADO;
    });
  }
  function reintentar() {
    const doc = documento();
    if (!reintentos.has(doc)) reintentos.set(doc, new Set());
    for (const [f, datos] of recuperables(doc, pedidos(doc))) {
      reintentos.get(doc).add(f);
      marcarFallo(doc, datos, null);
    }
    revisar();
  }
  function revisar() {
    clearTimeout(timer);
    const doc = documento();
    if (activo && activo.doc !== doc) detener();
    if (ocupado()) { timer = setTimeout(revisar, 250); return; }
    const estado = textVars(doc), { solicitudes } = estado;
    depurarFem(doc, estado);
    limpiarFallos(doc, solicitudes);
    const cola = reintentos.get(doc);
    if (cola) for (const f of cola) if (!solicitudes.has(f)) cola.delete(f);
    mostrarReintento(recuperables(doc, solicitudes).length > 0);
    if (activo && solicitudes.has(activo.firma)) return;
    detener();
    const pendiente = [...solicitudes].find(([f, d]) => cola?.has(f) || (!falloFem(doc, f) && !vigente(salidaDe(doc, f), d)));
    if (!pendiente) return;
    const [firma, datos] = pendiente;
    const recuperar = cola?.delete(firma) && !!salidaDe(doc, firma);
    const tarea = { doc, datos, firma };
    activo = tarea;
    function terminar(res) {
      if (activo !== tarea) return;
      if (documento() !== doc) { detener(); return; }
      if (ocupado()) { setTimeout(() => terminar(res), 250); return; }
      detener();
      // No aplicar una respuesta anterior a una edición, aunque llegue durante la espera.
      const actual = pedidos(doc).get(firma);
      if (!actual) { programar(); return; }
      try {
        if (res.error) throw Error(res.error);
        guardarFem(doc, datos, actual, res.valores, res.metricas, res.mapas, { recuperar });
        const deshacer = acomodar();
        if (deshacer && !pedidos(documento()).has(firma)) { // sin este corte volvería a calcular sin fin
          deshacer();
          const d = documento();
          descartarFem(d, firma);
          marcarFallo(d, datos, LAZO);
          avisar(LAZO);
        } else if (res.aviso) avisar(res.aviso);
      } catch (e) {
        marcarFallo(doc, datos, e.message);
        avisar(e.message);
      }
      const actuales = pedidos(documento());
      mostrarReintento(recuperables(documento(), actuales).length > 0);
      actualizar();
      if (solicitudes.size > 1 || actuales.size > 1) programar();
    }
    try {
      const autorizado = datos.estimacion > AVISO_MALLA;
      const cancelar = () => terminar({ error: CANCELADO });
      if (autorizado && !confirmar(datos.estimacion, true)) { cancelar(); return; }
      const worker = crear();
      tarea.worker = worker;
      worker.onerror = e => terminar({ error: e.message || 'No se pudo iniciar el motor FEM.' });
      worker.onmessage = ({ data }) => {
        if (activo !== tarea) return;
        if (!data.elementos) terminar(data);
        else if (confirmar(data.elementos, false)) worker.postMessage({ continuar: true });
        else cancelar();
      };
      tarea.limite = setTimeout(() => terminar({ error: `El cálculo pasó de ${LIMITE} minutos y se detuvo. Usa una malla más gruesa o menos pasos.` }), LIMITE * 60000);
      worker.postMessage({ ...datos, runtime, ...(autorizado ? { autorizado } : {}) });
      actualizar();
    } catch (e) { terminar({ error: e.message }); }
  }
  function programar() {
    clearTimeout(timer);
    if (!activo && !documento().salidaFem && !Object.values(documento().texts).some(t => /femsolve\s*\(/.test(t.text))) { mostrarReintento(false); return; }
    timer = setTimeout(revisar, 180);
  }
  return { programar, revisar, reintentar };
}
