// OpenCascade en su propio hilo: una pieza pesada no congela la app, y al cerrar el worker se libera su memoria (WebAssembly nunca la devuelve).
import iniciar from 'replicad-opencascadejs';
import wasm from 'replicad-opencascadejs/wasm?url';
import { resuelve } from './solido.js';

let nucleo;
const carga = () => (nucleo ??= (async () => { const t = performance.now(), OC = await iniciar({ locateFile: () => new URL(wasm, self.location.href).href }); return { OC, ms: performance.now() - t }; })());

self.onmessage = async ({ data: { id, receta } }) => {
  try {
    const { OC, ms } = await carga(), t = performance.now(), res = resuelve(OC, receta);
    self.postMessage({ id, res: { ...res, ms: performance.now() - t, carga: ms, mem: OC.wasmMemory.buffer.byteLength } }, res.tri ? [res.tri.v.buffer, res.tri.n.buffer, res.tri.t.buffer] : []);
  } catch (e) { self.postMessage({ id, error: e?.message || String(e), paso: e?.paso, grave: !nucleo || /memory|abort|RuntimeError/i.test(String(e)) }); }
};
