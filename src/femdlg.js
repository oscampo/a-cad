import { exportOnelab } from './onelab.js';
import { firmaFem, guardarFem } from './femresult.js';

export function abrirFem(doc, actualizar, ejemplo) {
  const dlg = document.getElementById('dlgFem');
  const msg = document.getElementById('femMsg'), go = document.getElementById('femGo');
  const demo = document.getElementById('femDemo'), salir = document.getElementById('femClose');
  let worker;
  function parar() {
    worker?.terminate();
    worker = null;
    salir.textContent = 'Cerrar';
    go.disabled = demo.disabled = false;
  }
  dlg.onclose = parar;
  demo.onclick = () => { dlg.close(); ejemplo(); };
  go.disabled = true;
  dlg.showModal();
  try {
    const datos = exportOnelab(doc, 'modelo', { resolver: true });
    const { modelo, tipo, salidas } = datos.calculo;
    if (tipo !== 'Steady') throw Error('Esta versión de femsolve admite modelos Steady.');
    if (!salidas.length) throw Error('Pide un resultado numérico en FEModel, por ejemplo max(vm).');
    const firma = firmaFem(doc);
    const lista = valores => salidas.map(({ nm, etiqueta, unidad }) =>
      'S.' + nm + ' · ' + etiqueta + (valores ? ' = ' + Number(valores[nm].toPrecision(7)) : '') + ' ' + unidad).join('\n');
    const ayuda = 'En un texto después del modelo escribe $S:femsolve(' + modelo + ')$.';
    msg.textContent = [ayuda, lista(), ...datos.avisos].join('\n\n');
    go.disabled = false;
    go.onclick = () => {
      go.disabled = demo.disabled = true;
      salir.textContent = 'Detener';
      msg.textContent = 'Cargando Gmsh y GetDP y resolviendo en este dispositivo…';
      const fallo = error => { parar(); msg.textContent = String(error); };
      try {
        worker = new Worker(new URL('./femworker.js', import.meta.url), { type: 'module' });
        worker.onerror = e => fallo(e.message || 'No se pudo iniciar el motor FEM.');
        worker.onmessage = ({ data }) => {
          if (!dlg.open) return;
          if (data.error) return fallo(data.error);
          try {
            guardarFem(doc, firma, modelo, salidas, data.valores);
            parar();
            actualizar();
            msg.textContent = lista(data.valores) + '\n\n' + ayuda;
          } catch (e) { fallo(e.message); }
        };
        worker.postMessage({ ...datos, runtime: new URL('onelab/gmsh.mjs', document.baseURI).href });
      } catch (e) { fallo(e.message); }
    };
  } catch (e) { msg.textContent = e.message; }
}
