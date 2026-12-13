// Completado dentro de un script («%f(x):» con sangria, ver script.js) escrito en el campo «Texto» de las propiedades (sin DOM).
// Suma a lo que ya sugiere complete.js (lo que existe en ese lugar de la pagina) los nombres que solo viven en el script (parametros, variables que
// asigna, contadores de for, funciones locales) y las palabras del lenguaje (for, if, return…). Pruebas en test/scriptcomplete.test.mjs.
import { completeContext, visibleNames, memberNames, rankNames } from './complete.js';

export const KEYWORDS = [
  ['for', 'for i in 1..n:', 'Repite el bloque con i de 1 a n.'],
  ['while', 'while cond:', 'Repite el bloque mientras se cumpla la condición.'],
  ['if', 'if cond:', 'Ejecuta el bloque si se cumple la condición.'],
  ['elif', 'elif cond:', 'Otra condición, tras un if.'],
  ['else', 'else:', 'El bloque cuando no se cumplió ningún if ni elif.'],
  ['return', 'return x', 'Termina el script con el valor x.'],
  ['break', 'break', 'Sale del for o del while.'],
  ['continue', 'continue', 'Pasa a la vuelta siguiente del for o del while.'],
  ['in', 'for i in 1..n:', 'Separa el contador del rango en un for.'],
];

const N = "[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ][A-Za-z0-9α-ωΑ-Ωϑϕϖɛáéíóúüñ_'{}]*";
const FN = new RegExp(`^\\s*(${N}?)(?<!_)\\(([^()]*)\\)\\s*:(?!:)`); // «g(x): …» (el nombre no acaba en «_»: «m_(1,2):» es una asignacion indexada)
const IDX = new RegExp(`^\\s*(${N}?)_\\([^:]*\\)\\s*:(?![:=])`);
const VAR = new RegExp(`^\\s*(${N})\\s*:(?![:=])`);
const FOR = /^\s*for\s+([^\s:]+)\s+in\b/;
const SIG = new RegExp(`^%\\s*(${N}?)(?<!_)\\(([^()]*)\\)\\s*:`);

// Los nombres propios del script: [{ name, insert, kind: 'local', what, params? }], sin repetir. what: de donde sale.
export function scriptLocals(text) {
  const out = new Map();
  const add = (name, what, params = null) => { if (name && !out.has(name)) out.set(name, { name, insert: name, kind: 'local', what, params }); };
  const lines = String(text ?? '').split('\n');
  lines.forEach((ln, i) => {
    let m;
    if (i === 0 && (m = SIG.exec(ln))) { add(m[1], 'función del script', splitParams(m[2])); for (const p of splitParams(m[2])) add(p, 'parámetro'); return; }
    if (/^\s*#/.test(ln) || /^\s*(if|elif|while|else)\b/.test(ln)) return;
    if ((m = FOR.exec(ln))) { add(m[1], 'contador del for'); return; }
    if ((m = FN.exec(ln))) { add(m[1], 'función local', splitParams(m[2])); for (const p of splitParams(m[2])) add(p, 'parámetro'); return; }
    if ((m = IDX.exec(ln)) || (m = VAR.exec(ln))) add(m[1], 'variable del script');
  });
  return [...out.values()];
}
const splitParams = (s) => s.split(/[,;]/).map((x) => x.trim()).filter(Boolean);

// Sugerencias en la posicion pos del texto del script, escrito en el lugar (top, left) del orden de lectura. { ctx, items } como suggest() de complete.js.
// Nada en la firma (primera linea), en comentarios ni en cadenas.
export function scriptSuggest(doc, text, pos, top, left, { min = 1 } = {}) {
  const s = String(text ?? '');
  if (!s.slice(0, pos).includes('\n')) return { ctx: { none: 'firma' }, items: [] }; // la firma «%f(x):» la escribe uno
  const ctx = completeContext(s, pos); // un script empieza con «%»: la regla de «texto normal» no lo toca
  if (ctx.none) return { ctx, items: [] };
  const { all, vars } = visibleNames(doc, top, left);
  if (ctx.scope === 'member') return { ctx, items: rankNames(memberNames(vars, ctx.base), ctx.q) };
  if (ctx.q.length < min) return { ctx, items: [] };
  const locals = scriptLocals(s).filter((l) => !(ctx.q && l.name === ctx.q)); // lo que ya esta escrito entero no se ofrece a si mismo
  const kws = KEYWORDS.map(([name, sig, help]) => ({ name, insert: name, kind: 'kw', sig, help }));
  const shadow = new Set([...locals.map((l) => l.name), ...kws.map((k) => k.name)]);
  const list = [...locals, ...kws, ...all.filter((a) => !shadow.has(a.name))];
  return { ctx, items: rankNames(list, ctx.q) };
}
