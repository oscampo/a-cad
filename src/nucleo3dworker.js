// Un solo motor por compilación. La cola externa serializa las recetas.
import { iniciaMotor } from './motorocct.js';

let nucleo;
async function inicia() {
  const t = performance.now(), motor = await iniciaMotor();
  return { motor, ms: performance.now() - t };
}

// grave: el núcleo no sirve más, y nucleo3d.js cierra este worker. Si solo falla la pieza, sigue abierto
self.onmessage = async ({ data: { id, receta } }) => {
  let listo;
  try { listo = await (nucleo ??= inicia()); }
  catch (e) { nucleo = null; self.postMessage({ id, error: 'No se pudo cargar el núcleo 3D.', causa: String(e?.message ?? e), grave: true }); return; }
  try {
    const { motor, ms } = listo, t = performance.now(), res = await motor.resolver(receta);
    self.postMessage({ id, res: { ...res, ms: performance.now() - t, carga: ms, mem: motor.memoria() } }, res.tri ? [res.tri.v.buffer, res.tri.n.buffer, res.tri.t.buffer, res.tri.lineas.v.buffer] : []);
  } catch (e) {
    let tri = null;
    if (e?.paso) {
      const pasos = receta.pasos.slice(0, receta.pasos.findIndex(p => p.id === e.paso.replace('+', '')));
      if (pasos.length) try { tri = (await listo.motor.resolver({ pasos })).tri; } catch { /* sin vista anterior */ }
    }
    self.postMessage(e?.paso ? { id, error: e.message, paso: e.paso, tri, mem: listo.motor.memoria() } : { id, error: 'El núcleo 3D se quedó sin memoria o falló.', causa: String(e?.message ?? e), grave: true }); }
};
