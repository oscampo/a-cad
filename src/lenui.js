// Unidad de longitud que muestra la interfaz (pagina, margenes, grosor y escala del SVG de corte): milimetros, o pulgadas si el sistema de
// unidades del documento es el anglosajon (doc.units === 'US'). Lo guardado sigue en mm: esto solo convierte lo que se ve y lo que se teclea.
const IN = 25.4;
export const lenUnit = (doc) => (doc?.units === 'US' ? { n: 'in', f: IN, dec: 3 } : { n: 'mm', f: 1, dec: 1 }); // f: mm por unidad mostrada
export const toUi = (mm, doc, dec) => { const u = lenUnit(doc); return +(mm / u.f).toFixed(dec ?? u.dec); };
export const fromUi = (x, doc) => +(x * lenUnit(doc).f).toFixed(6);
const num = (x, dec) => String(+x.toFixed(dec)).replace('.', ','); // coma decimal, como las etiquetas en español de la interfaz
// «Carta (215,9 × 279,4 mm)» o «Carta (8,5 × 11 in)»
export const pageLabel = (name, w, h, doc) => { const u = lenUnit(doc), d = u.n === 'in' ? 2 : 1; return `${name} (${num(w / u.f, d)} × ${num(h / u.f, d)} ${u.n})`; };
