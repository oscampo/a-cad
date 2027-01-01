// Las mismas recetas de la hoja, incluyendo los identificadores del croquis.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { resuelve } from '../src/solido.js';

export const OC = await iniciar();
const g = process.argv.includes('--geonel') && await (await import('geonel')).load({threads:1});
if (g) process.once('exit', () => g.close());
export async function calcula(receta, { costura } = {}) {
  const ref = resuelve(OC, receta);
  if (!g) return ref;
  const { resuelveGeonel } = await import('../src/geonel.js');
  const s = await resuelveGeonel(g, receta);
  const cerca = (a,b) => assert.ok(Math.abs(a-b) < 1e-6*Math.max(1,Math.abs(b)), a+' ≠ '+b);
  assert.equal(s.dim,ref.dim);
  cerca(s.area,ref.area);
  if (s.dim === 3) cerca(s.vol,ref.vol);
  assert.deepEqual(s.partes.gemelas,ref.partes.gemelas);
  const esperado = structuredClone(ref.partes);
  if (costura) {
    const clave = costura+"|"+costura;
    // OCCT deja una costura al partir por segunda vez la pared de un aro.
    // Verificar explícitamente la diferencia local, sin omitir las otras aristas.
    assert.deepEqual(esperado.aristas[clave],[10,1,[costura]]);
    assert.equal(s.partes.aristas[clave],undefined);
    assert.equal(esperado.caras[costura][1],2);
    assert.equal(s.partes.caras[costura][1],1);
    delete esperado.aristas[clave];
    esperado.caras[costura][1]--;
  }
  for (const tipo of ['caras','aristas','regiones']) {
    const a = s.partes[tipo] ?? {}, b = esperado[tipo] ?? {};
    assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort());
    for (const id in b) {
      cerca(a[id][0],b[id][0]);
      assert.deepEqual(a[id].slice(1),b[id].slice(1),tipo+' '+id);
    }
  }
  if (s.tri) {
    const {v,grupos} = s.tri.lineas;
    assert.deepEqual(new Set(grupos.map(q=>q[2])),new Set(Object.keys(s.partes.aristas)));
    for (const [i,n] of grupos) assert.ok(n>0 && n%2===0 && 3*(i+n)<=v.length);
  }
  return s;
}

// Un fallo esperado en OCCT no debe impedir que se ejecute la misma receta en Geonel.
export async function compruebaRechazo(receta, mensaje) {
  const fallo = e => e.paso === receta.ver && mensaje.test(e.message);
  assert.throws(() => resuelve(OC, receta), fallo);
  if (g) {
    const { resuelveGeonel } = await import('../src/geonel.js');
    await assert.rejects(resuelveGeonel(g, receta), fallo);
  }
}
