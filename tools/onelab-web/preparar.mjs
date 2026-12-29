// Solo desarrollo. No incorporar el runtime de terceros al paquete de A-CAD.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { exportOnelab } from '../../src/onelab.js';

const local = new URL('./local/', import.meta.url);
await mkdir(local, { recursive: true });
const archivos = {
  'gmsh.mjs': 'a424871b54101e3bf9d5574e68196964304bc71398ae509bc655f323a0fbe9d0',
  'libgmsh.mjs': '359dc40ca68df13a41441406cfaff11a18f61640466b72f4566f7b4118ab82a8',
  'libgmsh.wasm': '624e9b343580610603de77aacee0d0347ec92390f4c508907ec6725e09d5f6ec',
};
for (const [nombre, esperado] of Object.entries(archivos)) {
  const ruta = new URL(nombre, local);
  const valido = datos => createHash('sha256').update(datos).digest('hex') === esperado;
  const previo = await readFile(ruta).catch(e => {
    if (e.code !== 'ENOENT') throw e;
  });
  if (previo && valido(previo)) continue;
  const url = 'https://onelab.info/webapp/build/' + nombre;
  console.log('Descargando', url);
  const res = await fetch(url);
  if (!res.ok) throw Error(url + ' HTTP ' + res.status);
  const datos = new Uint8Array(await res.arrayBuffer());
  if (!valido(datos)) throw Error('Cambió la versión de ONELAB. Revisar compatibilidad y hashes antes de continuar.');
  await writeFile(ruta, datos);
}
// Con --editor basta el motor, que sirve para cualquier modelo. La placa es solo de la página de prueba (index.html).
if (!process.argv.includes('--editor')) {
  const ejemplo = new URL('../../ejemplos/placa-onelab.acad', import.meta.url);
  const { doc } = JSON.parse(await readFile(ejemplo, 'utf8'));
  const { geo, pro } = exportOnelab(doc);
  if (!pro.includes('p_1_d = {100,') || !pro.includes('File "r3_1.txt", LastTimeStepOnly, SendToServer "Resultados/01 sigma_1(T) [MPa]"')
      || !pro.includes('"-solve Resolver -pos Ver1"')) throw Error('Revisar las entradas y salidas de la placa.');
  await writeFile(new URL('a.geo', local), geo);
  await writeFile(new URL('a.pro', local), pro);
  console.log('Placa lista.');
}

// Instalar exclusivamente en una compilación local, después de Vite.
if (process.argv.includes('--editor')) {
  const destino = new URL('../../dist/onelab/', import.meta.url);
  await mkdir(destino, { recursive: true });
  for (const nombre of Object.keys(archivos)) await copyFile(new URL(nombre, local), new URL(nombre, destino));
}
