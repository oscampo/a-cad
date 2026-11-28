// Cierre automatico de delimitadores al escribir un texto (la entrada en el lienzo y el campo Texto de las propiedades). Sin DOM en
// las funciones de calculo (se prueban en Node); attachAutoPair las conecta a un <textarea>.
//  - Al teclear «[», «(», «{», «$», «<» o «`» aparece su cierre y el cursor queda en medio: «[|]».
//  - Con texto seleccionado, lo encierra: seleccionar «x» y teclear «(» da «(x)», con «x» todavia seleccionado.
//  - Teclear el cierre justo delante del que ya esta («]» con «|]») solo avanza el cursor, no lo duplica.
//  - Borrar con el par vacio («[|]») borra los dos.
//  - «$» dentro de «$|$» da «$$|$$» (formula en bloque).
// Cuando NO se cierra solo (para no estorbar al escribir):
//  - si lo que sigue al cursor es una letra o un numero («(» delante de «x+1» pone solo «(»);
//  - «$» o «`» que cierran algo ya abierto (el segundo «$» de «$x»: se escribe tal cual);
//  - «<» dentro de una formula, donde es «menor que» (a<b, <=), y «$» en una entrada que ya es toda formula;
//  - «$» o «`» pegados detras de una letra o un numero (US$, 5$).
// No se cierran «"» (empezar con «"» hace texto normal), «'» (unidades), ni «*», «_», «~» (multiplicar, subindices).

export const PAIRS = { '[': ']', '(': ')', '{': '}', '$': '$', '<': '>', '`': '`' };
const CLOSERS = new Set([']', ')', '}', '>']);
const word = (c) => c !== undefined && /[\p{L}\p{N}_]/u.test(c);

// ¿La posicion pos de v esta dentro de una formula? wholeMath: la entrada entera es una formula (en la entrada del lienzo, lo que no
// empieza con «"» o un espacio). Si no, lo que va entre «$...$» o «$$...$$» (un «\$» no cuenta).
export function inMathAt(v, pos, wholeMath = false) {
  if (wholeMath) return true;
  let on = null; // null fuera, '$' o '$$' dentro
  for (let i = 0; i < pos; i++) {
    if (v[i] === '\\') { i++; continue; }
    if (v[i] !== '$') continue;
    const dd = v[i + 1] === '$' && i + 1 < pos;
    if (on === null) on = dd ? '$$' : '$';
    else if (on === '$$' ? dd : true) on = null;
    if (dd) i++;
  }
  return on !== null;
}
// ¿Hay una comilla invertida abierta en la linea del cursor?
const openTick = (v, pos) => ((v.slice(v.lastIndexOf('\n', pos - 1) + 1, pos).match(/`/g) || []).length % 2) === 1;

// Lo que hace teclear ch con la seleccion [s, e): { v, s, e } (texto y seleccion nuevos) o null (que el navegador lo escriba normal).
export function pairInsert(v, s, e, ch, wholeMath = false) {
  const next = v[e], prev = v[s - 1];
  // saltar el cierre que ya esta delante
  if (s === e && next === ch && (CLOSERS.has(ch) || ch === '`' || ch === '$')) {
    if (ch === '$' && prev === '$' && v[s - 2] !== '$' && !inMathAt(v, s - 1, false)) return { v: v.slice(0, s) + '$$' + v.slice(s), s: s + 1, e: s + 1 }; // «$|$» -> «$$|$$»
    return { v, s: s + 1, e: s + 1 };
  }
  const close = PAIRS[ch];
  if (!close) return null;
  const math = inMathAt(v, s, wholeMath);
  if (ch === '$' && (wholeMath || math)) return null; // en una formula, «$» cierra (o no significa nada)
  if (ch === '<' && math) return null; // menor que
  if (ch === '`' && openTick(v, s)) return null; // cierra un `codigo`
  // encerrar la seleccion
  if (s !== e) return { v: v.slice(0, s) + ch + v.slice(s, e) + close + v.slice(e), s: s + 1, e: e + 1 };
  if (word(next)) return null;
  if ((ch === '$' || ch === '`') && word(prev)) return null;
  return { v: v.slice(0, s) + ch + close + v.slice(s), s: s + 1, e: s + 1 };
}

// Borrar hacia atras con el cursor en s: si queda entre un par vacio («[|]»), borra los dos. null: borrado normal.
export function pairDelete(v, s, e) {
  if (s !== e || s < 1) return null;
  const o = v[s - 1];
  if (PAIRS[o] === undefined || v[s] !== PAIRS[o]) return null;
  return { v: v.slice(0, s - 1) + v.slice(s + 1), s: s - 1, e: s - 1 };
}

// El contexto de matematica en pos: { math, top, at } con top el delimitador abierto mas interno («[», «(» o «{») y at su posicion; las cadenas «"..."» no cuentan.
function mathCtx(v, pos, wholeMath) {
  let on = wholeMath ? '$$' : null, stack = [], q = false;
  for (let i = 0; i < pos; i++) {
    const c = v[i];
    if (!wholeMath) {
      if (c === '\\') { i++; continue; }
      if (c === '$') { const dd = v[i + 1] === '$' && i + 1 < pos; if (on === null) { on = dd ? '$$' : '$'; stack = []; q = false; } else if (on === '$$' ? dd : true) { on = null; stack = []; q = false; } if (dd) i++; continue; }
    }
    if (on === null) continue;
    if (c === '"') { q = !q; continue; }
    if (q) continue;
    if (c === '(' || c === '[' || c === '{') stack.push({ c, at: i }); else if (c === ')' || c === ']' || c === '}') stack.pop();
  }
  const top = stack[stack.length - 1];
  return { math: on !== null, q, top: top?.c, at: top?.at };
}

// Fila nueva en una matriz: teclear la marca de fila («;», o «|» con coma decimal) dentro de «[...]» de una formula pone un salto de linea y deja el cursor debajo del
// primer elemento (en la primera fila) o con la misma sangria que la fila anterior. No actua dentro de una cadena ni de un parentesis de la matriz, ni al pegar.
export function matrixRowInsert(v, s, e, ch, wholeMath = false, rowCh = ';') {
  if (ch !== rowCh || s !== e) return null;
  const cx = mathCtx(v, s, wholeMath);
  if (!cx.math || cx.q || cx.top !== '[') return null;
  const ls = v.lastIndexOf('\n', s - 1) + 1; // inicio de la linea del cursor
  let indent;
  if (cx.at >= ls) { // la «[» esta en esta linea: debajo del primer elemento
    let k = cx.at + 1;
    while (v[k] === ' ') k++;
    indent = v[k] === undefined || v[k] === '\n' ? cx.at + 1 - ls : k - ls;
  } else indent = /^[ ]*/.exec(v.slice(ls, s))[0].length; // una fila siguiente: la sangria de la fila
  const ins = ch + '\n' + ' '.repeat(indent);
  return { v: v.slice(0, s) + ins + v.slice(e), s: s + ins.length, e: s + ins.length };
}
// Retroceso justo despues de esa fila nueva (solo la sangria en la linea): quita el salto y la sangria y deja el cursor tras la marca de fila.
export function matrixRowDelete(v, s, e, wholeMath = false, rowCh = ';') {
  if (s !== e) return null;
  const ls = v.lastIndexOf('\n', s - 1) + 1;
  if (ls === 0 || !/^[ ]*$/.test(v.slice(ls, s)) || v[ls - 2] !== rowCh) return null;
  const cx = mathCtx(v, s, wholeMath);
  if (!cx.math || cx.q || cx.top !== '[') return null;
  return { v: v.slice(0, ls - 1) + v.slice(s), s: ls - 1, e: ls - 1 };
}

// Conecta el cierre automatico a un <textarea>. isMath(): la entrada entera es una formula. Tras cambiar el texto se dispara «input»,
// como al escribir, para quien escuche ese evento (la entrada del lienzo se redimensiona con el).
export function attachAutoPair(ta, isMath = () => false, rowCh = () => ';') {
  ta.addEventListener('beforeinput', (ev) => {
    if (ev.isComposing || ev.defaultPrevented) return; // ya lo atendio otro (la letra griega de greek.js)
    let r = null;
    if (ev.inputType === 'insertText' && ev.data && ev.data.length === 1) r = matrixRowInsert(ta.value, ta.selectionStart, ta.selectionEnd, ev.data, isMath(), rowCh()) || pairInsert(ta.value, ta.selectionStart, ta.selectionEnd, ev.data, isMath());
    else if (ev.inputType === 'deleteContentBackward') r = matrixRowDelete(ta.value, ta.selectionStart, ta.selectionEnd, isMath(), rowCh()) || pairDelete(ta.value, ta.selectionStart, ta.selectionEnd);
    if (!r) return;
    ev.preventDefault();
    ta.value = r.v;
    ta.setSelectionRange(r.s, r.e);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
