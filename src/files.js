// Nombres de archivo para guardar y exportar (sin DOM).
// Quita caracteres no validos y la extension si el usuario la tecleo; devuelve '' si no queda nada.
// Un dibujo de A-CAD es un .acad (por dentro, JSON). Los .json de antes siguen abriendose y listandose.
export const FILE_EXT = 'acad', APP_ID = 'a-cad', FILE_MIME = 'application/x-acad';
// Una biblioteca es un .acad.lib (antes, .alib.json). Los tres se listan en GitHub.
export const isDrawingName = (n) => /\.(acad\.lib|acad|json)$/i.test(n);
export function cleanFileBase(input, ext) {
  let s = String(input ?? '').replace(/[\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  const re = new RegExp('\\.' + ext.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'); // «alib.json»: con su punto
  s = s.replace(re, '');
  // al abrir un archivo de A-CAD, cualquiera de sus extensiones (de antes y de hoy) se quita: el nombre de «X.acad.lib» y de «X.alib.json» es X
  if (/^(acad|json|acad\.lib|alib\.json)$/i.test(ext)) s = s.replace(/\.(acad\.lib|alib\.json|acad|json)$/i, '');
  s = s.replace(/^\.+/, '').replace(/[. ]+$/, '').trim();
  return s.slice(0, 120);
}
