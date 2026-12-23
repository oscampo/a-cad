// Registro de fallos (src/faillog.js) y memoria ampliada del solver (src/wasmmem.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addFail, consDiff, failFile, isFailMsg, FAIL_MAX } from '../src/faillog.js';
import { withMemory, MEM_MB } from '../src/wasmmem.js';
import { initSolver, solve, solverMemory, takeLastFail } from '../src/solver.js';
import { newDoc, addPoint, addCon } from '../src/model.js';

let passed = 0;
const t = async (name, fn) => { await fn(); passed++; console.log('ok  ' + name); };
const wasm = new Uint8Array(readFileSync(new URL('../node_modules/@salusoft89/planegcs/dist/planegcs_dist/planegcs.wasm', import.meta.url)));
const exportedMB = (bytes) => { // memoria con la que nace el modulo: se instancia con importaciones vacias
  const mod = new WebAssembly.Module(bytes), imp = {};
  for (const i of WebAssembly.Module.imports(mod)) (imp[i.module] ||= {})[i.name] = () => 0;
  const mem = Object.values(new WebAssembly.Instance(mod, imp).exports).find((x) => x instanceof WebAssembly.Memory);
  return mem.buffer.byteLength / 1048576;
};
const chico = () => { const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 5, 0); d.pts[a].fixed = true; addCon(d, { t: 'DIST', refs: [a, b], v: 9 }); return d; };

await t('el binario se amplia solo en su seccion de memoria; uno inesperado se deja como esta', () => {
  const base = exportedMB(wasm); assert.ok(base < 64, `original: ${base} MB`);
  for (const mb of MEM_MB) assert.equal(exportedMB(withMemory(wasm, mb)), mb);
  assert.equal(withMemory(wasm, 16), null, 'nunca la reduce');
  assert.equal(withMemory(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]), 128), null);
  assert.equal(withMemory(withMemory(wasm, 128), 64), null);
});
await t('si el dispositivo no puede reservar tanta memoria, se baja al siguiente tamaño y al original', async () => {
  const real = WebAssembly.instantiate; let min;
  WebAssembly.instantiate = (b, i) => (exportedMB(b) > min ? Promise.reject(new RangeError('could not allocate memory')) : real(b, i));
  try {
    min = 64; await initSolver(wasm); assert.equal(solverMemory(), 64);
    min = 30; await initSolver(wasm); assert.equal(solverMemory(), 0); assert.equal(solve(chico(), []).ok, true);
    min = 1; await assert.rejects(initSolver(wasm), /allocate/, 'si ni la original cabe, se dice');
  } finally { WebAssembly.instantiate = real; }
  await initSolver(wasm);
});
await t('un rechazo deja su motivo una sola vez; una resolucion buena no', () => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 5, 0); d.pts[a].fixed = true; addCon(d, { t: 'DIST', refs: [a, b], v: 5 });
  takeLastFail(); assert.equal(solve(d, []).ok, true); assert.equal(takeLastFail(), null);
  addCon(d, { t: 'DIST', refs: [a, b], v: 9 }); assert.equal(solve(d, []).ok, false);
  assert.ok(takeLastFail()); assert.equal(takeLastFail(), null);
});
await t('solo los avisos de rechazo del solver cuentan', () => {
  for (const m of ['No se pudo: entra en conflicto con otras restricciones', 'Valor imposible con las restricciones actuales', 'No se puede mover: el solver no converge', 'Se deshizo la acción: l1 quedaría']) assert.ok(isFailMsg(m), m);
  for (const m of ['Guardado: x.acad', 'Ya tienen marca de centro', 'No hay nada marcado']) assert.ok(!isFailMsg(m), m);
});
await t('el archivo trae el dibujo de antes, el intento y que cambio; el registro no crece sin limite', () => {
  const antes = { pts: {}, cons: { k1: { t: 'DIST', refs: [], v: 1 }, k2: { t: 'H', refs: [] } } }, intento = { pts: {}, cons: { k1: { t: 'DIST', refs: [], v: 2 }, k3: { t: 'V', refs: [] } } };
  const list = []; addFail(list, { mensaje: 'm', antes: JSON.stringify(antes), intento: JSON.stringify(intento), solver: { status: 2 } });
  const o = JSON.parse(failFile(list, { version: 'x' })); assert.equal(o.formato, 'a-cad-fallos'); assert.equal(o.version, 'x');
  assert.deepEqual(o.fallos[0].antes, antes); assert.deepEqual(o.fallos[0].intento, intento); assert.deepEqual(o.fallos[0].cambio, consDiff(antes, intento));
  assert.deepEqual(Object.keys(o.fallos[0].cambio.nuevas), ['k3']); assert.deepEqual(o.fallos[0].cambio.cambiadas.k1.map((k) => k.v), [1, 2]); assert.deepEqual(Object.keys(o.fallos[0].cambio.quitadas), ['k2']);
  for (let i = 0; i < 30; i++) addFail(list, { mensaje: 'n' + i, antes: '{}' });
  assert.equal(list.length, FAIL_MAX); assert.equal(list.at(-1).mensaje, 'n29');
  addFail(list, { mensaje: 'pesado', antes: 'x'.repeat(13e6) }); assert.equal(list.length, 1, 'el ultimo siempre queda');
});
console.log(`faillog: ${passed} ok`);
