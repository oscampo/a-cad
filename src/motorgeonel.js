// Solo en la compilación experimental. Importar únicamente el WASM de un
// hilo. La entrada general de npm también empaquetaría el módulo multihilo.
import { loadGeonel } from '../node_modules/geonel/dist/geonel_api.mjs';
import iniciar from '../node_modules/geonel/dist/geonel.mjs';
import { resuelveGeonel } from './geonel.js';

export async function iniciaMotor() {
  const g = await loadGeonel(() => ({ default: iniciar }), { threads: 1 });
  return { resolver: receta => resuelveGeonel(g, receta), memoria: () => g.memory };
}
