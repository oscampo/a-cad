// Estado de «guardado» del dibujo abierto (lógica pura; las firmas y el rótulo están en main.js).
// El dibujo está sin guardar si su firma (ghsync.sigOf) difiere de la que tenía al abrirlo, guardarlo (archivo o GitHub) o empezarlo.
// Un dibujo vacío y sin nombre no cuenta. Sin firma de referencia (autoguardado de antes de existir esto) se supone sin guardar, que es lo seguro.
export const isDirty = ({ sigNow, fileSig, hasName, empty }) => !(empty && !hasName) && (!fileSig || sigNow !== fileSig);

// El rótulo de arriba a la derecha: «nombre.acad» o «sin nombre», con «*» si hay cambios sin guardar.
export const tagText = (name, ext, dirty) => (name ? name + '.' + ext : 'sin nombre') + (dirty ? '*' : '');
