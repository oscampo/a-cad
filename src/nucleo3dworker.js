// OpenCascade en su propio hilo: una pieza pesada no congela la app, y al cerrar el worker se libera su memoria (WebAssembly nunca la devuelve).
import iniciar from 'replicad-opencascadejs';
import wasm from 'replicad-opencascadejs/wasm?url';
import { resuelve, antesDe } from './solido.js';

let nucleo;
const inicia = async () => { const t = performance.now(), OC = await iniciar({ locateFile: () => new URL(wasm, self.location.href).href }); return { OC, ms: performance.now() - t }; };

// grave: el núcleo no sirve más, y nucleo3d.js cierra este worker. Si solo falla la pieza, sigue abierto
self.onmessage = async ({ data: { id, receta } }) => {
  let listo;
  try { listo = await (nucleo ??= inicia()); }
  catch (e) { nucleo = null; self.postMessage({ id, error: 'No se pudo cargar el núcleo 3D.', causa: String(e?.message ?? e), grave: true }); return; }
  try {
    const { OC, ms } = listo, t = performance.now(), res = resuelve(OC, receta);
    self.postMessage({ id, res: { ...res, ms: performance.now() - t, carga: ms, mem: OC.wasmMemory.buffer.byteLength } }, res.tri ? [res.tri.v.buffer, res.tri.n.buffer, res.tri.t.buffer, res.tri.lineas.v.buffer] : []);
  } catch (e) { const tri = e?.paso ? antesDe(listo.OC, receta, e.paso) : null; self.postMessage(e?.paso ? { id, error: e.message, paso: e.paso, tri, mem: listo.OC.wasmMemory.buffer.byteLength } : { id, error: 'El núcleo 3D se quedó sin memoria o falló.', causa: String(e?.message ?? e), grave: true }); }
};
