import iniciar from 'replicad-opencascadejs';
import wasm from 'replicad-opencascadejs/wasm?url';
import { resuelve } from './solido.js';

export async function iniciaMotor() {
  const oc = await iniciar({ locateFile: () => new URL(wasm, self.location.href).href });
  return { resolver: receta => resuelve(oc, receta), memoria: () => oc.wasmMemory.buffer.byteLength };
}
