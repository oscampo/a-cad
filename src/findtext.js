// Buscar y reemplazar dentro del texto de un script (sin DOM). Sin expresiones regulares: el texto se busca tal cual.
// «Palabra completa» entiende los nombres de A-CAD: letras (tambien griegas y con acento), numeros, «_», «'» y llaves cuentan como parte del nombre,
// asi «x» no aparece dentro de «max», de «x_1» ni de «JC_{DN}». Pruebas en test/findtext.test.mjs.
const NAME_CH = /[\p{L}\p{N}_'{}]/u;
const isNameCh = (ch) => !!ch && NAME_CH.test(ch);

// Coincidencias de q en text: [{ start, end }] en orden, sin solaparse. opts: { word, matchCase, max }. Sin q (o con saltos de linea): ninguna.
export function findAll(text, q, { word = false, matchCase = false, max = 5000 } = {}) {
  const s = String(text ?? ''), out = [];
  if (!q || /[\r\n]/.test(q)) return out;
  const hay = matchCase ? s : s.toLowerCase(), needle = matchCase ? q : q.toLowerCase();
  if (hay.length !== s.length) return out; // algunas mayusculas cambian de largo al pasar a minusculas (ß): sin ellas las posiciones no cuadran, y no se inventan coincidencias
  for (let i = hay.indexOf(needle); i >= 0 && out.length < max; i = hay.indexOf(needle, i + needle.length)) {
    const end = i + needle.length;
    if (word && (isNameCh(s[i - 1]) && isNameCh(s[i]) || isNameCh(s[end]) && isNameCh(s[end - 1]))) continue;
    out.push({ start: i, end });
  }
  return out;
}

// La coincidencia que sigue a pos (o la primera, dando la vuelta); dir -1: la anterior. Indice en la lista, o -1 si no hay.
export function stepMatch(matches, pos, dir = 1) {
  if (!matches.length) return -1;
  if (dir > 0) { const i = matches.findIndex((m) => m.start >= pos); return i < 0 ? 0 : i; }
  for (let i = matches.length - 1; i >= 0; i--) if (matches[i].start < pos) return i;
  return matches.length - 1;
}

// El texto con todas las coincidencias cambiadas: { text, count }
export function replaceAll(text, q, r, opts) {
  const ms = findAll(text, q, opts);
  let out = '', at = 0;
  for (const m of ms) { out += text.slice(at, m.start) + r; at = m.end; }
  return { text: out + text.slice(at), count: ms.length };
}

// Linea y columna (desde 0) de una posicion del texto
export function lineCol(text, pos) {
  const before = String(text).slice(0, pos), line = before.split('\n').length - 1;
  return { line, col: before.length - before.lastIndexOf('\n') - 1 };
}
