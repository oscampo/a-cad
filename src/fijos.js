// Lo que no se edita a mano en el dibujo: lo que generó un script y las aristas de una pieza dentro de un croquis
import { isGen as deScript } from './gen.js';
import { esArista } from './aristas3d.js';
export const isGen = (doc, id) => deScript(doc, id) || esArista(doc, id);
