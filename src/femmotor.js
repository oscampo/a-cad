// La lectura de textos solo declara la solicitud. El editor la ejecuta al confirmar
// un cambio. La vista previa de un texto y los redibujos no arrancan workers.
import { VERSION_MAPAS } from './femmapa.js';
import { textVars } from './params.js';
import { exportOnelab } from './onelab.js';
import { haySalidaFem, guardarFem, firmaFem, marcarFallo, falloFem, leerFem } from './femresult.js';

function vigente(doc, datos) {
  // Los mapas anteriores carecen de la identidad o tangencia de las piezas 1D.
  if (doc.salidaFem?.mapas?.version !== VERSION_MAPAS && datos.resultados.some(r => r.campo?.lineal)) return null;
  try { return doc.salidaFem?.mapas || !datos.resultados.some((r) => r.campo) ? leerFem(datos, doc.salidaFem) : null; } // guardado antes de que hubiera mapas: se calcula otra vez
  catch { return null; }
}

function sigueIgual(doc, firma) {
  try { return firmaFem(exportOnelab(doc, 'modelo', { resolver: true })) === firma; }
  catch { return false; }
}

export const LIMITE = 5; // minutos: un modelo enorme, o un dibujo ajeno, no debe dejar el equipo calculando sin fin
export const LAZO = 'El modelo depende de su propio resultado: una cota de la pieza usa un valor de femsolve. Deja esa cota con un número.';
// acomodar: mueve las cotas que leen el resultado y devuelve cómo deshacerlo (o null si no hay ninguna)
export function motorFem({ documento, ocupado, actualizar, avisar, crear, runtime, acomodar = () => null }) {
  let activo, timer;
  const detener = () => { clearTimeout(activo?.limite); activo?.worker?.terminate(); activo = null; };
  function revisar() {
    clearTimeout(timer);
    const doc = documento();
    if (activo && activo.doc !== doc) detener();
    if (ocupado()) { timer = setTimeout(revisar, 250); return; }
    const solicitud = textVars(doc).fem;
    if (!solicitud) { detener(); return; }
    let datos;
    try {
      datos = exportOnelab(doc, 'modelo', { resolver: true });
      if (!haySalidaFem(datos)) throw Error('Pide un valor o un mapa compatible en FEModel.');
    } catch (e) {
      detener();
      if (falloFem(doc)?.error !== e.message) {
        marcarFallo(doc, solicitud, e.message);
        actualizar();
      }
      avisar(e.message);
      return;
    }
    const firma = firmaFem(datos);
    if (activo?.firma === firma) return;
    detener();
    if (vigente(doc, datos) || falloFem(doc)?.firma === firma) return;
    marcarFallo(doc, datos, null);
    const tarea = { doc, datos, firma };
    activo = tarea;
    function terminar(res) {
      if (activo !== tarea) return;
      if (documento() !== doc) { detener(); return; }
      if (ocupado()) { setTimeout(() => terminar(res), 250); return; }
      detener();
      // No aplicar una respuesta anterior a una edición, aunque llegue durante la espera.
      if (!textVars(doc).fem) return;
      let actual;
      try { actual = exportOnelab(doc, 'modelo', { resolver: true }); }
      catch { return; }
      if (firmaFem(actual) !== firma) { programar(); return; }
      try {
        if (res.error) throw Error(res.error);
        guardarFem(doc, datos, actual, res.valores, res.metricas, res.mapas);
        const deshacer = acomodar();
        if (deshacer && !sigueIgual(documento(), firma)) { // sin este corte volvería a calcular sin fin
          deshacer();
          const d = documento();
          delete d.salidaFem;
          marcarFallo(d, datos, LAZO);
          avisar(LAZO);
        }
      } catch (e) {
        marcarFallo(doc, datos, e.message);
        avisar(e.message);
      }
      actualizar();
    }
    try {
      const worker = crear();
      tarea.worker = worker;
      worker.onerror = e => terminar({ error: e.message || 'No se pudo iniciar el motor FEM.' });
      worker.onmessage = e => terminar(e.data);
      tarea.limite = setTimeout(() => terminar({ error: `El cálculo pasó de ${LIMITE} minutos y se detuvo. Usa una malla más gruesa o menos pasos.` }), LIMITE * 60000);
      worker.postMessage({ ...datos, runtime });
      actualizar();
    } catch (e) { terminar({ error: e.message }); }
  }
  function programar() {
    clearTimeout(timer);
    if (!activo && !Object.values(documento().texts).some(t => /femsolve\s*\(/.test(t.text))) return;
    timer = setTimeout(revisar, 180);
  }
  return { programar, revisar };
}
