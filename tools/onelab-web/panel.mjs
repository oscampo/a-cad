const el = selector => document.querySelector(selector);
const form = el('form'), barra = el('progress'), estado = el('output');
let worker, filas;
function terminar(mensaje) {
  worker?.terminate();
  worker = null;
  estado.textContent = mensaje;
  for (const control of form.elements) control.disabled = control === el('#stop');
  el('#csv').disabled = !filas.length;
}

el('#stop').onclick = () => terminar('Detenido. Se conservan los casos ya calculados.');
form.onsubmit = event => {
  event.preventDefault();
  const { inicio, fin, n } = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, Number(v)]));
  filas = [];
  el('tbody').replaceChildren();
  el('#csv').disabled = true;
  barra.value = 0;
  barra.max = n;
  for (const control of form.elements) control.disabled = control !== el('#stop');
  estado.textContent = 'Inicializando Gmsh y GetDP y preparando la malla…';
  try {
    const actual = new Worker('./worker.mjs', { type: 'module' });
    worker = actual;
    actual.onerror = e => {
      if (worker === actual) terminar(e.message || 'Revisa la instalación local de ONELAB.');
    };
    actual.onmessage = ({ data }) => {
      if (worker !== actual) return;
      if (data.error) return terminar(data.error);
      if (data.fin) {
        const ok = filas.length === n && filas.every(f => Math.abs(f[2] - 3.17) < .01);
        return terminar(ok ? n + ' casos dentro de la referencia (σ₁/p ≈ 3,17).' : 'Revisar los resultados. Hay diferencias con la referencia.');
      }
      const { p, sigma, ms, bytes } = data;
      const fila = [p, sigma, sigma / p, ms, bytes / 2 ** 20];
      filas.push(fila);
      const tr = el('tbody').insertRow();
      fila.forEach((v, i) => { tr.insertCell().textContent = v.toFixed([3, 4, 5, 0, 1][i]); });
      barra.value = filas.length;
      estado.textContent = 'Calculados ' + filas.length + ' de ' + n;
    };
    actual.postMessage({ inicio, fin, n });
  } catch (error) { terminar(error.message); }
};

el('#csv').onclick = () => {
  const csv = ['p_MPa,sigma1_T_MPa,razon,ms,wasm_MiB', ...filas.map(f => f.join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'placa.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

const offline = el('#offline');
offline.onclick = async () => {
  offline.disabled = true;
  offline.textContent = 'Guardando…';
  try {
    const registro = await navigator.serviceWorker.register('./offline.js');
    const instalando = registro.installing;
    if (instalando) await new Promise((resolve, reject) => {
      instalando.onstatechange = () => {
        if (instalando.state === 'redundant') reject(Error('No se pudo guardar el motor.'));
        if (['installed', 'activated'].includes(instalando.state)) resolve();
      };
    });
    await navigator.serviceWorker.ready;
    offline.textContent = 'Guardado para uso sin conexión';
  } catch (error) {
    offline.textContent = 'Error al guardar. Reintentar';
    offline.disabled = false;
    console.error(error);
  }
};
