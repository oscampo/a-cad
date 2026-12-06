// Migracion de subindices: «nombre_(texto)» -> «nombre_{texto}».
// Antes, un nombre con parentesis era una POSICION si lo de adentro era una variable numerica y parte del NOMBRE si no (masa_(total) sin una variable «total»): el mismo texto
// cambiaba de significado segun lo que hubiera definido antes. Ahora «var_(id)» es siempre el elemento id del vector var, y «var_{id}» siempre la variable «var sub id».
// Al abrir un dibujo anterior, cada «nombre_(palabras)» cuyo contenido es solo palabras que el dibujo NO define como variable, contador de un for o parametro pasa a llevar llaves.
// Sin DOM. Corre una vez por dibujo (doc.subs = SUBS_VERSION); un dibujo nuevo ya nace con esa marca.
import { splitMath } from './mathlayout.js';

export const SUBS_VERSION = 1;
const W = '[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*';
const RESERVED = new Set(['end', 'pi', 'π', 'e', 'j', 'i', 'T']); // «v_(end)» es la posicion del ultimo; «e», «j» e «i» son constantes
const SUB_PAREN = new RegExp('(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_.\'])(' + W + ")(\\s*'*)_\\(\\s*(" + W + '(?:\\s+' + W + ')*)\\s*\\)', 'g'); // solo palabras (y espacios) entre los parentesis

// Los nombres que el dibujo define: «x:», «x::», «f(a; b):» (la funcion y sus parametros), «for k in», y las cotas con nombre.
function definedNames(doc) {
  const out = new Set(Object.values(doc.cons || {}).map((k) => k.name).filter(Boolean));
  const add = (n) => { if (n) out.add(n.replace(/\s+/g, ' ').trim()); };
  const WL = '[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*?'; // perezoso: «masa_(total)» es la base «masa» con subindice, no un nombre «masa_» con parametros
  const re = new RegExp('(?<![A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_.\'])(' + WL + ")'*(?:_\\([^()\\n]*\\)|_\\{[^{}\\n]*\\})?\\s*(?:\\(([^()\\n]*)\\))?\\s*::?(?![:=]?=)", 'g');
  const forRe = new RegExp('\\bfor\\s+(' + W + ')\\s+in\\b', 'g');
  for (const t of Object.values(doc.texts || {})) {
    const s = String(t.text ?? '');
    for (const m of s.matchAll(re)) { add(m[1]); for (const q of String(m[2] || '').split(/[;,]/)) add(q.trim()); }
    for (const m of s.matchAll(forRe)) add(m[1]);
    for (const m of s.matchAll(new RegExp('\\bfor\\s+(' + W + ')\\s*[:=]', 'g'))) add(m[1]);
    for (const m of s.matchAll(/\bfor\s*\(\s*([A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*)\s*[,;]/g)) add(m[1]); // for(k; 1..n; …)
  }
  return out;
}

// El texto de un trozo de calculo con los nombres migrados; n cuenta los cambios.
function fix(src, defined, count) {
  return src.replace(SUB_PAREN, (m, base, gap, inner) => {
    const words = inner.split(/\s+/);
    if (words.some((w) => defined.has(w) || RESERVED.has(w))) return m; // una variable, un contador o una palabra reservada: es una posicion
    count.n++;
    return base + gap + '_{' + inner + '}';
  });
}

// Migra todos los textos (menos las bibliotecas insertadas). Devuelve cuantos textos cambio.
export function migrateSubscripts(doc) {
  if (!doc || doc.subs >= SUBS_VERSION || doc.lib?.on) return 0; // una biblioteca (doc.lib.on) sigue con «nombre_(texto)»: su ecosistema (qualify, library, autocompletado) aun lo usa
  doc.subs = SUBS_VERSION;
  const defined = definedNames(doc);
  let changed = 0;
  for (const t of Object.values(doc.texts || {})) {
    if (t.lib || typeof t.text !== 'string') continue;
    const count = { n: 0 };
    let out;
    if (/^\s*%/.test(t.text)) out = fix(t.text, defined, count); // un script: todo es codigo
    else out = splitMath(t.text).map((seg) => (seg.t === 'math' ? (seg.disp ? '$$' + fix(seg.src, defined, count) + '$$' : '$' + fix(seg.src, defined, count) + '$') : seg.raw ?? seg.s)).join('');
    if (count.n) { t.text = out; changed++; }
  }
  return changed;
}
