// Copiar textos con sus resultados para pegarlos fuera de A-CAD (un correo, un post, un documento): el grupo Copiar de la barra.
// Tres formatos, a partir de lo que el texto muestra (las salidas ya calculadas):
//  - 'uni': legible en cualquier lugar, con Unicode (x⁵ − 10x³ + 15x, √2, ≤, ≡, matrices como [1, 2; 3, 4]).
//  - 'tex': LaTeX ($x^{5} - 10x^{3} + 15x$), para Overleaf, GitHub, foros con formulas.
//  - 'acad': la escritura de A-CAD (x^5-10*x^3+15*x), para pegarla en otro dibujo.
// Sin DOM: la formula se lee con el mismo parser AsciiMath que la dibuja (asciimath.js) y se recorre su arbol.
import { parse, GREEK, GREEK_UP } from './asciimath.js';
import { splitMath } from './mathlayout.js';
import { plainText } from './tvars.js';
import { undoCalcNotation, sourceCalls } from './text.js';

const noMarks = (s) => plainText(s); // las marcas internas (cursiva, nombres, vectores) no van al portapapeles

// ---- Unicode ----
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '−': '⁻', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', T: 'ᵀ' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '−': '₋', '-': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
const mapAll = (s0, M) => { const s = String(s0).replace(/\s+/g, ''); return [...s].every((c) => M[c]) ? [...s].map((c) => M[c]).join('') : null; };
const REL = new Set(['≡', '≤', '≥', '≠', '≈', '→', '⇒', '∈', '∉', '<', '>', '=']);
// sin parentesis si es un solo simbolo (σ_y, x^n); con parentesis si son varios (x_(ab))
const wrapIdx = (pre, s) => ([...String(s)].length === 1 ? pre + s : pre + '(' + s + ')');
const tall = (n) => /"t":"(frac|mat|sqrt|ss)"/.test(JSON.stringify(n));

// ---- LaTeX ----
const GREEK_TEX = Object.fromEntries([...Object.entries(GREEK || {}), ...Object.entries(GREEK_UP || {})].map(([k, v]) => [v, '\\' + k + ' ']));
const SYM_TEX = { '≡': '\\equiv', '≤': '\\le', '≥': '\\ge', '≠': '\\neq', '≈': '\\approx', '→': '\\to', '←': '\\leftarrow', '⇒': '\\Rightarrow', '×': '\\times', '·': '\\cdot', '⋅': '\\cdot', '∞': '\\infty', '±': '\\pm', '∇': '\\nabla', '∂': '\\partial', '∑': '\\sum', '∏': '\\prod', '∫': '\\int', '∈': '\\in', '∉': '\\notin', '∧': '\\land', '∨': '\\lor', '¬': '\\lnot', '⊕': '\\oplus', '°': '^{\\circ}', '−': '-', '⚠': '\\text{⚠}', '≔': ':=' };
const TEX_FN = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinh', 'cosh', 'tanh', 'coth', 'arcsin', 'arccos', 'arctan', 'log', 'ln', 'exp', 'det', 'min', 'max', 'lim', 'gcd', 'deg', 'dim', 'ker', 'sup', 'inf', 'arg']);
const BIG_TEX = { sum: '\\sum', prod: '\\prod', int: '\\int', oint: '\\oint', lim: '\\lim' };
const texDelim = (c, left) => (c == null || c === '' ? (left ? '\\left.' : '\\right.') : (left ? '\\left' : '\\right') + ({ '{': '\\{', '}': '\\}', '|': '|', '‖': '\\|', '⟨': '\\langle', '⟩': '\\rangle', '⌊': '\\lfloor', '⌋': '\\rfloor', '⌈': '\\lceil', '⌉': '\\rceil' }[c] || c));
const MAT_ENV = { '[': 'bmatrix', '(': 'pmatrix', '|': 'vmatrix', '{': 'Bmatrix', '‖': 'Vmatrix' };

const isLetterish = (n) => n && (n.t === 'v' || n.t === 'fn' || n.t === 'group' || (n.t === 'ss' && isLetterish(n.base)) || n.t === 'sqrt');
const simple = (n) => !n || n.t === 'v' || n.t === 'n' || n.t === 'name' || (n.t === 'row' && n.c.length === 1 && simple(n.c[0]));
const one = (n) => (n?.t === 'row' && n.c.length === 1 ? n.c[0] : n);
const isFact = (n) => { const r = one(n); return r?.t === 'row' && r.c.length === 2 && r.c[1].t === 'sym' && r.c[1].s === '!' && (simple(r.c[0]) || one(r.c[0])?.t === 'group'); }; // n!, (n+1)!

function ser(n, f) {
  if (!n) return '';
  const S = (x) => ser(x, f), tex = f === 'tex';
  switch (n.t) {
    case 'row': {
      let out = '';
      n.c.forEach((x, i) => {
        if (x.t === 'o') {
          const prev = n.c[i - 1], next = n.c[i + 1];
          if ((x.s === '⋅' || x.s === '*') && prev?.t === 'n' && isLetterish(next)) return; // 10·x → 10x
          if (x.s === ',' || x.s === ';') { out += x.s + ' '; return; }
          const s = tex ? (SYM_TEX[x.s] ? SYM_TEX[x.s] + (/^\[a-z]+$/i.test(SYM_TEX[x.s]) ? ' ' : '') : x.s).trim() : x.s === '*' ? '·' : x.s === '⋅' ? '·' : x.s;
          const lone = !prev || prev.t === 'o' || prev.t === 'sym'; // un signo al empezar: «−x», sin espacios
          out += x.k === 'bin' || x.k === 'rel' ? (lone ? s : ' ' + s + ' ') : s;
          return;
        }
        out += S(x);
      });
      return out.replace(/ {2,}/g, ' ');
    }
    case 'v': return tex ? (GREEK_TEX[n.s] || (n.s.length > 1 ? `\\mathrm{${n.s}}` : n.s)) : n.s;
    case 'name': return tex ? `\\mathit{${n.s ?? n.v}}` : (n.s ?? n.v);
    case 'n': return tex ? String(n.s).replace('−', '-') : n.s;
    case 'o': return tex ? (SYM_TEX[n.s] || n.s) : n.s;
    case 'sym': { const s = tex ? (SYM_TEX[n.s] ? SYM_TEX[n.s] + ' ' : GREEK_TEX[n.s] || n.s) : n.s; return REL.has(n.s) ? ' ' + s.trim() + ' ' : s; }
    case 'space': return ' ';
    case 'txt': return tex ? `\\text{${n.s}}` : n.s;
    case 'fn': return tex ? (BIG_TEX[n.s] || (TEX_FN.has(n.s) ? '\\' + n.s + ' ' : `\\operatorname{${n.s}}`)) : ({ sum: '∑', prod: '∏', int: '∫' }[n.s] || n.s);
    case 'group': {
      const body = S(n.body);
      if (tex) return tall(n.body) || n.l === '{' || !n.r ? texDelim(n.l, true) + body + texDelim(n.r, false) : (n.l ?? '') + body + (n.r ?? '');
      return (n.l ?? '') + body + (n.r ?? '');
    }
    case 'frac': {
      if (tex) return `\\frac{${S(n.a)}}{${S(n.b)}}`;
      const w = (x) => (simple(x) || isFact(x) || one(x)?.t === 'group' || one(x)?.t === 'sqrt' ? S(x) : '(' + S(x) + ')');
      return w(n.a) + '/' + w(n.b);
    }
    case 'sqrt': {
      if (tex) return n.idx ? `\\sqrt[${S(n.idx)}]{${S(n.body)}}` : `\\sqrt{${S(n.body)}}`;
      const b = simple(n.body) ? S(n.body) : '(' + S(n.body) + ')';
      return (n.idx ? (mapAll(S(n.idx), SUP) ?? '(' + S(n.idx) + ')') : '') + '√' + b;
    }
    case 'ss': {
      // dx_k, dy_(j): el diferencial con su subindice, todo en romana (\mathrm{dx_k}), como el dx de d/dx
      const dr = one(n.base);
      const isDiff = n.sub && !n.sup && dr?.t === 'row' && dr.c.length === 2 && dr.c[0].t === 'v' && dr.c[0].s === 'd' && dr.c[1].t === 'v' && /^[A-Za-zα-ω]$/.test(dr.c[1].s);
      if (isDiff && !tex) return 'd' + dr.c[1].s + (mapAll(S(n.sub), SUB) ?? wrapIdx('_', S(n.sub)));
      if (tex && n.sub && !n.sup && dr?.t === 'row' && dr.c.length === 2 && dr.c[0].t === 'v' && dr.c[0].s === 'd' && dr.c[1].t === 'v' && /^[A-Za-zα-ω]$/.test(dr.c[1].s)) { const sb = S(n.sub); return `\\mathrm{d${dr.c[1].s}_${sb.length === 1 ? sb : '{' + sb + '}'}}`; }
      const base = S(n.base), bSimple = simple(n.base) || n.base?.t === 'fn' || one(n.base)?.t === 'group';
      if (tex) {
        const b = n.base?.t === 'fn' && BIG_TEX[n.base.s] ? BIG_TEX[n.base.s] : bSimple ? base : `{${base}}`;
        return b + (n.sub ? `_{${S(n.sub)}}` : '') + (n.sup ? `^{${S(n.sup)}}` : '');
      }
      const b = bSimple ? base : '(' + base + ')';
      const sub = n.sub ? (mapAll(S(n.sub), SUB) ?? wrapIdx('_', S(n.sub))) : '';
      const sup = n.sup ? (mapAll(S(n.sup), SUP) ?? wrapIdx('^', S(n.sup))) : '';
      return b + sub + sup;
    }
    case 'mat': {
      if (tex) { const env = MAT_ENV[n.l] || 'matrix'; return `\\begin{${env}} ` + n.rows.map((r) => r.map(S).join(' & ')).join(' \\\\ ') + ` \\end{${env}}`; }
      return (n.l || '[') + n.rows.map((r) => r.map(S).join(', ')).join('; ') + (n.r || ']');
    }
    case 'acc': { const b = S(n.body); return tex ? `\\${n.k || 'hat'}{${b}}` : b + ({ hat: '̂', bar: '̄', vec: '⃗', dot: '̇', ddot: '̈', tilde: '̃' }[n.k] || ''); }
    case 'font': case 'color': case 'big': case 'brace': case 'stack': return S(n.body ?? n.a ?? n.base);
    default: return n.s ?? (n.body ? S(n.body) : '');
  }
}

// Las cadenas se muestran con comillas tipograficas dentro de las rectas ("“a”", y un vector, "[“a”, “b”]"); en la escritura de A-CAD son solo "a" y ["a", "b"].
const acadStrs = (s) => s
  .replace(/"\[((?:“[^”"]*”(?:[,;|] ?)?)+)\]"/g, (m, inner) => '[' + inner.replace(/“([^”"]*)”/g, '"$1"') + ']')
  .replace(/"“([^”"]*)”"/g, '"$1"');

// Una formula (una linea de AsciiMath, como la dibuja el texto) en el formato f.
export function formulaAs(src, f, calls = null) {
  const s = String(src).replace(/[]/g, '');
  if (f === 'acad') return undoCalcNotation(acadStrs(noMarks(s)), calls).replace(/:-=/g, ' :≡ ').replace(/-=/g, ' ≡ ').replace(/\s+/g, ' ').trim();
  try { return ser(parse(s), f).replace(/\s+/g, ' ').trim(); } catch (e) { return noMarks(s); }
}

// Lo que muestra un texto (con sus salidas ya calculadas: textValue) en el formato f. Las formulas en bloque ($$…$$) van una por linea.
// source: el texto tal como se escribio; en A-CAD, deriv(…) e integral(…) se copian literales de ahi (con el separador del usuario).
export function shownAs(shown, f, source = null) {
  const out = [], calls = f === 'acad' && source != null ? sourceCalls(String(source)) : null;
  for (const seg of splitMath(String(shown))) {
    if (seg.t !== 'math') { out.push(noMarks(seg.raw ?? seg.s)); continue; }
    const lines = seg.src.split('\n').map((ln) => formulaAs(ln, f, calls)).filter((ln) => ln !== '');
    if (f === 'tex') out.push(seg.disp ? lines.map((ln) => '$$' + ln + '$$').join('\n') : '$' + lines.join(' ') + '$');
    else out.push(lines.join('\n'));
  }
  return out.join('').replace(/```[^\n]*\n?/g, '').replace(/\n{3,}/g, '\n\n').trim();
}
