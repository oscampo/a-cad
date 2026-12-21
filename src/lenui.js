// Unidad del dibujo y unidad de longitud que muestra la interfaz.
// Unidad del dibujo: doc.mmu son los mm que mide 1 unidad (1 por omision; 25,4 con el sistema anglosajon: 1 unidad = 1 in). Los numeros del dibujo no
// cambian, solo lo que significan; la pagina, el PDF, el SVG de corte y las unidades de las cotas («1 in») la usan para llegar al mundo fisico.
// Unidad de la interfaz: mm, o pulgadas si el sistema del documento es el anglosajon (doc.units === 'US', tambien en los archivos viejos con mmu = 1).
const IN = 25.4;
export const mmuOf = (doc) => (doc?.mmu > 0 ? doc.mmu : 1);
export const lenUnit = (doc) => (doc?.units === 'US' ? { n: 'in', f: IN, dec: 3 } : { n: 'mm', f: 1, dec: 1 }); // f: mm por unidad mostrada
export const toUi = (v, doc, dec) => { const u = lenUnit(doc); return +((v * mmuOf(doc)) / u.f).toFixed(dec ?? u.dec); }; // de unidades del dibujo a lo que se muestra
export const fromUi = (x, doc) => +((x * lenUnit(doc).f) / mmuOf(doc)).toFixed(6); // de lo tecleado a unidades del dibujo
export const mmToUi = (mm, doc, dec) => { const u = lenUnit(doc); return +(mm / u.f).toFixed(dec ?? u.dec); }; // de mm a lo que se muestra
export const mmToUnits = (mm, doc) => +(mm / mmuOf(doc)).toFixed(6); // de mm a unidades del dibujo
const num = (x, dec) => String(+x.toFixed(dec)).replace('.', ','); // coma decimal, como las etiquetas en español de la interfaz
// «Carta (215,9 × 279,4 mm)» o «Carta (8,5 × 11 in)»; w y h en mm
export const pageLabel = (name, w, h, doc) => { const u = lenUnit(doc), d = u.n === 'in' ? 2 : 1; return `${name} (${num(w / u.f, d)} × ${num(h / u.f, d)} ${u.n})`; };
