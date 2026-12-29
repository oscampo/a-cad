// La lectura de textos solo declara la solicitud. El editor la ejecuta al confirmar
// un cambio. La vista previa de un texto y los redibujos no arrancan workers.
import { textVars } from './params.js';
import { exportOnelab } from './onelab.js';
import { guardarFem, firmaFem, marcarFallo, falloFem, leerFem } from './femresult.js';

function vigente(doc, datos) {
  try { return leerFem(datos, doc.salidaFem); }
  catch { return null; }
}

function sigueIgual(doc, firma) {
  try { return firmaFem(exportOnelab(doc, 'modelo', { resolver: true })) === firma; }
  catch { return false; }
}

export const LAZO = 'El modelo depende de su propio resultado: una cota de la pieza usa un valor de femsolve. Deja esa cota con un número.';
// acomodar: mueve las cotas que leen el resultado y devuelve cómo deshacerlo (o null si no hay ninguna)
export function motorFem({ documento, ocupado, actualizar, avisar, crear, runtime, acomodar = () => null }) {
  let activo, timer;
  const detener = () => { activo?.worker?.terminate(); activo = null; };
  function cancelar() {
    if (!activo) return;
    const { doc, datos } = activo;
    detener();
    marcarFallo(doc, datos, 'Cálculo cancelado');
    actualizar();
  }
  function revisar(forzar = false) {
    clearTimeout(timer);
    const doc = documento();
    if (activo && activo.doc !== doc) detener();
    if (ocupado()) { timer = setTimeout(() => revisar(forzar), 250); return; }
    const solicitud = textVars(doc).fem;
    if (!solicitud && !forzar) { detener(); return; }
    let datos;
    try {
      datos = exportOnelab(doc, 'modelo', { resolver: true });
      if (datos.calculo.tipo !== 'Steady' || !datos.calculo.salidas.length) throw Error('Usa Steady y pide al menos una salida numérica.');
    } catch (e) {
      detener();
      if (solicitud && falloFem(doc)?.error !== e.message) {
        marcarFallo(doc, solicitud, e.message);
        actualizar();
      }
      if (forzar || solicitud) avisar(e.message);
      return;
    }
    const firma = firmaFem(datos);
    if (activo?.firma === firma && !forzar) return;
    detener();
    if (!forzar && (vigente(doc, datos) || falloFem(doc)?.firma === firma)) return;
    marcarFallo(doc, datos, null);
    const tarea = { doc, datos, firma };
    activo = tarea;
    function terminar(res) {
      if (activo !== tarea) return;
      if (documento() !== doc) { detener(); return; }
      if (ocupado()) { setTimeout(() => terminar(res), 250); return; }
      detener();
      // No aplicar una respuesta anterior a una edición, aunque llegue durante la espera.
      if (solicitud && !textVars(doc).fem) return;
      let actual;
      try { actual = exportOnelab(doc, 'modelo', { resolver: true }); }
      catch { return; }
      if (firmaFem(actual) !== firma) { programar(); return; }
      try {
        if (res.error) throw Error(res.error);
        guardarFem(doc, datos, actual, res.valores, res.metricas);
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
      worker.postMessage({ ...datos, runtime });
      actualizar();
    } catch (e) { terminar({ error: e.message }); }
  }
  function programar() {
    clearTimeout(timer);
    if (!activo && !Object.values(documento().texts).some(t => /femsolve\s*\(/.test(t.text))) return;
    timer = setTimeout(revisar, 180);
  }
  return { programar, revisar, cancelar, enCurso: () => !!activo };
}

export function abrirFem(doc, motor, ejemplo) {
  const dlg = document.getElementById('dlgFem');
  const msg = document.getElementById('femMsg'), go = document.getElementById('femGo');
  document.getElementById('femDemo').onclick = () => { dlg.close(); ejemplo(); };
  go.disabled = true;
  try {
    const datos = exportOnelab(doc, 'modelo', { resolver: true });
    const base = textVars(doc).nombreFem || 'S';
    const f = vigente(doc, datos)?.gen.f, fallo = falloFem(doc);
    const lista = datos.resultados.map(({ nombre, clave, mapa, unidad }, i) => {
      if (mapa) return `${i + 1} · ${nombre}, mapa de ONELAB`;
      if (!clave) return `${i + 1} · ${nombre}, sin nombre: defínelo antes, por ejemplo $r_{${i + 1}}::${nombre}$`;
      const v = f?.[clave], fmt = x => Number((x / (v.pf || 1)).toPrecision(7));
      const valor = !v ? '' : ' = ' + (v.mat ? '[' + v.mat.map(([x]) => fmt(x)).join('; ') + ']' : fmt(v.v));
      return base + '.' + clave + ' · ' + nombre + valor + ' ' + unidad;
    });
    for (const k of ['nodes', 'elements', 'time']) {
      if (f?.[k]) lista.push(base + '.' + k + ' = ' + f[k].v + (k === 'time' ? ' s' : ''));
    }
    const estado = motor.enCurso() ? 'Calculando…' : fallo?.firma === firmaFem(datos) ? fallo.error : '';
    msg.textContent = [estado, 'Cálculo automático con $' + base + ':femsolve(' + datos.calculo.modelo + ')=$ después del modelo.',
      'Atributos con fieldnames(' + base + ')= · Salidas con' + ' ' + base + '.results=', ...lista, ...datos.avisos].filter(Boolean).join('\n');
    go.disabled = false;
    const detener = motor.enCurso();
    go.textContent = detener ? 'Detener' : 'Forzar cálculo';
    go.onclick = () => { dlg.close(); detener ? motor.cancelar() : motor.revisar(true); };
  } catch (e) { msg.textContent = e.message; }
  dlg.showModal();
}
