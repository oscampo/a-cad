// Aviso de «hay una versión nueva en GitHub» (lógica pura; la ventana y las llamadas están en main.js).
// El dibujo abierto se reabre del autoguardado del navegador sin mirar GitHub: si otro dispositivo guardó una versión más nueva, aquí se sigue
// con la vieja. Se compara el sha que este navegador recuerda (el de la última vez que abrió o guardó el archivo) con el actual, y una firma del
// dibujo con la que tenía entonces, para saber si en este dispositivo también hay cambios.

// Firma corta de un texto (FNV-1a de 32 bits y su largo). No es criptográfica: solo dice «es lo mismo» o «cambió».
export function sigOf(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16) + '.' + s.length.toString(16);
}

// known: sha recordado; cur: sha actual en GitHub (null si no existe o no se pudo leer); sigNow: firma del dibujo ahora; sigSynced: la de la última sincronización.
// 'none'   sin aviso (no cambió, no hay archivo, o no hay referencia: sin un sha recordado no se sabe qué es «nuevo»)
// 'remote' GitHub cambió y aquí no hay cambios sin guardar: se puede actualizar sin perder nada
// 'both'   GitHub cambió y aquí también (o no se sabe si hay cambios: se supone que sí, que es lo seguro)
export function classify({ known, cur, sigNow, sigSynced }) {
  if (!cur || !known || cur === known) return 'none';
  return sigSynced && sigNow === sigSynced ? 'remote' : 'both';
}

// ¿Toca volver a mirar? Como mucho una vez por minuto (cada mirada es una llamada a la API de GitHub).
export const checkDue = (last, now, gap = 60000) => now - last < 0 || now - last >= gap; // con el reloj retrocedido también se mira

// Fecha corta de un commit para el aviso («9 dic, 14:32»), o '' si no hay fecha válida.
export function whenText(iso, lang) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  try { return d.toLocaleString(lang || undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
}
