#!/usr/bin/env node
// Conversor SMath (.sm) -> A-CAD (.acad). Aproximado: traduce fórmulas, programas, textos y secciones;
// lo que no tiene equivalente (tablas, imágenes, funciones inexistentes) queda en el informe.
// Uso: node tools/sm2acad.mjs entrada.sm [salida.acad] [--flow] [--json]
//      node tools/sm2acad.mjs "el(M,i,j)" [--imag]   (una expresión suelta de SMath; escribe la de A-CAD)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newDoc, addPoint, addText } from '../src/model.js';
import { addGraph } from '../src/graphs.js';
import { isReservedName, NAME_RE, TEXT_NAME_RE } from '../src/expr.js';

const PX_MM = 25.4 / 96; // SMath trabaja a 96 ppi

// ---------- XML mínimo (el .sm es XML plano y regular) ----------
const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const unent = (s) => s.replace(/&(#x?[0-9a-f]+|lt|gt|amp|quot|apos);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return ENT[e.toLowerCase()];
});
export function parseXml(src) {
  const root = { tag: '#root', attrs: {}, kids: [], text: '' };
  const st = [root];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<\/\s*([^\s>]+)\s*>|<([^\s/>!?]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(src.replace(/^﻿/, '')))) {
    const top = st[st.length - 1];
    if (m[2]) { if (st.length > 1) st.pop(); } else if (m[3]) {
      const attrs = {};
      m[4].replace(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, k, a, b) => { attrs[k] = unent(a ?? b); return ''; });
      const n = { tag: m[3], attrs, kids: [], text: '' };
      top.kids.push(n);
      if (!m[5]) st.push(n);
    } else if (m[1] != null) top.text += m[1]; else if (m[6] != null) top.text += unent(m[6]);
  }
  return root;
}
const kid = (n, tag) => n.kids.find((k) => k.tag === tag);
const kids = (n, tag) => n.kids.filter((k) => k.tag === tag);
const plain = (n) => (n.text + n.kids.map(plain).join('')).replace(/\s+/g, ' ').trim();
const rawText = (n) => n.text + n.kids.map(rawText).join('');

// ---------- RPN de SMath -> árbol ----------
const NUM = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
export function rpnToTree(es) {
  const s = [];
  const pop = () => { if (!s.length) throw new Error('fórmula incompleta (faltan operandos)'); return s.pop(); };
  for (const e of es) {
    const t = e.attrs.type, a = Number(e.attrs.args || 0), v = e.text;
    if (t === 'operand' && (v === 'break' || v === 'continue') && !e.attrs.style) s.push({ k: 'call', f: v, args: [] }); // break y continue de SMath son operandos sueltos
    else if (t === 'operand') s.push(e.attrs.style === 'string' ? { k: 'str', v } : NUM.test(v) ? { k: 'num', v } : { k: 'name', v, ...(e.attrs.style === 'unit' ? { unit: true } : {}) });
    else if (t === 'function') { const args = []; for (let i = 0; i < a; i++) args.unshift(pop()); s.push({ k: 'call', f: v, args }); }
    else if (t === 'operator') { if (a === 1) s.push({ k: 'un', op: v, a: pop() }); else { const b = pop(), c = pop(); s.push({ k: 'op', op: v, a: c, b }); } }
    else if (t === 'bracket') { const x = pop(); s.push({ k: 'par', e: x }); }
    else throw new Error('elemento desconocido: ' + t);
  }
  return s;
}

// ---------- recorrido de utilidades ----------
function walk(n, f) {
  if (!n || typeof n !== 'object') return;
  f(n);
  if (n.args) n.args.forEach((x) => walk(x, f));
  for (const k of ['a', 'b', 'e']) if (n[k]) walk(n[k], f);
}

// ---------- traducción de funciones por nombre ----------
const SIMPLE = {
  length: 'numel', Floor: 'floor', Ceil: 'ceil', Gamma: 'gamma', Re: 'real', Im: 'imag', arg: 'angle', augment: 'horzcat', stack: 'vertcat', concat: 'strcat',
  Ones: 'ones', Zeros: 'zeros', reverse: 'flip', frac: 'frac', transpose: 'transpose', rows: 'rows', cols: 'cols', strtoupper: 'upper', strtolower: 'lower', var2str: 'num2str',
};
// precedencias de A-CAD: asignación < or < and < not < comparación < +- < */ < menos unario < ^
const PR = { ':': 0, or: 1, and: 2, not: 3, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, un: 7, '^': 8 };
const CMP = { '≤': '<=', '≥': '>=', '≠': '!=', '<': '<', '>': '>', '≡': '==', '=': '==' };

export function convertSm(xml, opts = {}) {
  const flow = !!opts.flow;
  const report = { texts: 0, scripts: 0, skipped: [], warnings: [], unknown: {}, renames: {}, mapped: {} };
  const warn = (m) => report.warnings.push(m);
  const root = parseXml(xml);
  const ws = kid(root, 'worksheet') || kid(root, 'regions');
  if (!ws) throw new Error('No parece un archivo de SMath (.sm)');
  const top = kid(ws, 'regions') || ws; // formato nuevo: <regions type="content"> dentro de <worksheet>

  // 1) reunir regiones en orden de lectura (las áreas contienen regiones y terminan con un terminador)
  const items = [];
  const num = (r, k) => (r.attrs[k] == null ? null : Number(r.attrs[k]));
  const visit = (r, sec) => {
    for (const c of kids(r, 'region')) {
      const left = num(c, 'left') ?? 0, topv = num(c, 'top') ?? 0;
      const area = kid(c, 'area');
      if (area) {
        if (area.attrs.terminator) continue;
        const ti = kid(area, 'title');
        const title = ti ? plain(ti) : '';
        if (title) items.push({ kind: 'title', text: title, left, top: topv });
        visit(c, title || sec);
        continue;
      }
      const m = kid(c, 'math'), tx = kid(c, 'text');
      if (m) items.push({ kind: 'math', node: m, left, top: topv });
      else if (tx) items.push({ kind: 'text', text: textOf(tx), left, top: topv });
      else if (kid(c, 'plot')) items.push({ kind: 'plot', node: kid(c, 'plot'), left, top: topv, w: num(c, 'width'), h: num(c, 'height') });
      else if (kid(c, 'table')) items.push({ kind: 'table', node: kid(c, 'table'), left, top: topv });
      else if (kid(c, 'hyperlink')) items.push({ kind: 'link', node: kid(c, 'hyperlink'), left, top: topv });
      else if (kid(c, 'radiobuttonlist') || kid(c, 'comboboxlist')) items.push({ kind: 'ctl', node: kid(c, 'radiobuttonlist') || kid(c, 'comboboxlist'), radio: !!kid(c, 'radiobuttonlist'), left, top: topv });
      else if (kid(c, 'image')) items.push({ kind: 'skip', what: 'imagen', left, top: topv });
      else if (kid(c, 'modeller')) items.push({ kind: 'skip', what: 'dibujo vectorial (modeller)', left, top: topv });
      else items.push({ kind: 'skip', what: 'región desconocida', left, top: topv });
    }
  };
  const textOf = (tx) => { const c = kid(tx, 'content') || tx; const ps = kids(c, 'p'); return (ps.length ? ps : [c]).map((p) => rawText(p).split(/\r?\n/).map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').trim()).filter(Boolean).join('\n'); };
  visit(top, '');

  // 2) árbol de cada región matemática
  for (const it of items) {
    if (it.kind !== 'math' && it.kind !== 'plot' && it.kind !== 'table') continue;
    const inp = kid(it.node, 'input');
    try {
      const st = rpnToTree(inp ? kids(inp, 'e') : []);
      it.tree = st.length === 1 ? st[0] : null;
      if (st.length > 1) { it.err = `${st.length} expresiones sueltas en una región`; it.trees = st; }
      if (!st.length) it.err = it.kind === 'table' ? '' : 'región vacía';
    } catch (e) { it.err = e.message; }
  }

  // «≡» es asignación global solo como sentencia; dentro de una condición o una expresión es igualdad.
  const allAsg = (n) => n.k === 'call' && n.f === 'mat' && n.args.length > 2 && n.args.slice(0, -2).every((x) => x.k === 'op' && (x.op === ':' || x.op === '≡'));
  const normE = (n) => {
    if (!n || typeof n !== 'object') return n;
    if (n.k === 'call') {
      if (n.f === 'line') { n.args.slice(0, -2).forEach(normS); return n; }
      if (n.f === 'for' && n.args.length === 3) { normE(n.args[1]); normS(n.args[2]); return n; }
      if (n.f === 'while' && n.args.length === 2) { normE(n.args[0]); normS(n.args[1]); return n; }
      if (n.f === 'if' || n.f === 'cases') {
        const odd = n.args.length % 2 === 1, last = n.args.length - 1;
        n.args.forEach((x, i) => {
          const val = n.f === 'if' ? (i % 2 === 1 || (odd && i === last)) : i % 2 === 0; // if: (cond; valor; …; sino) · cases: (valor; cond; …; sino)
          (val ? normS : normE)(x);
        });
        return n;
      }
      if (allAsg(n)) { n.args.slice(0, -2).forEach(normS); return n; }
      n.args.forEach(normE); return n;
    }
    if (n.k === 'op') { if (n.op === '≡') n.op = '='; if (n.op === ':') { normE(n.a); normS(n.b); return n; } normE(n.a); normE(n.b); return n; }
    if (n.k === 'un') normE(n.a); if (n.k === 'par') normE(n.e);
    return n;
  };
  function normS(n, root = false) {
    if (!n || typeof n !== 'object') return n;
    if (n.k === 'op' && (n.op === ':' || (n.op === '≡' && root))) { n.op = ':'; normE(n.a); normS(n.b); return n; }
    return normE(n);
  }
  for (const it of items) if (it.tree) normS(it.tree, true);

  // 3) nombres ligados (asignados, parámetros de funciones, contadores de for) y funciones del usuario
  const bound = new Set(), userFns = new Set(), assigned = new Set();
  const isAsg = (n) => n.k === 'op' && n.op === ':';
  for (const it of items) if (it.tree) {
    walk(it.tree, (n) => {
      if (isAsg(n)) {
        if (n.a.k === 'name') { bound.add(n.a.v); assigned.add(n.a.v); }
        if (n.a.k === 'call' && n.a.f === 'el' && n.a.args[0]?.k === 'name') { bound.add(n.a.args[0].v); assigned.add(n.a.args[0].v); }
        if (n.a.k === 'call' && n.a.f !== 'el') { userFns.add(n.a.f); n.a.args.forEach((p) => walk(p, (q) => { if (q.k === 'name') bound.add(q.v); })); }
      }
      if (n.k === 'call' && n.f === 'for' && n.args[0]?.k === 'name') bound.add(n.args[0].v);
    });
  }

  for (const f of userFns) if (assigned.has(f)) warn(`«${f}» se usa como función y como variable: en A-CAD conviene separarlas`);
  // 4) renombres: nombres de SMath que A-CAD no admite o que chocan con sus funciones
  const ren = new Map(); const used = new Set();
  const iBound = bound.has('i'), jBound = bound.has('j');
  const mapName = (nm) => {
    if (ren.has(nm)) return ren.get(nm);
    let out = nm;
    if (opts.plainIJ && (nm === 'i' || nm === 'j') && !bound.has(nm)) { out = nm; if (nm === 'j') warn('«j» libre se dejó como está: en A-CAD «j» es la unidad imaginaria (no se puede usar como variable); usa otro nombre para un índice'); } // modo expresión: i y j sueltos son índices, no la unidad imaginaria
    else if (nm === 'i' && !iBound) out = 'j'; // SMath: i es la unidad imaginaria; en A-CAD es j
    else if (nm === 'j' && jBound) out = 'jj';
    else if (nm === 'j') out = 'j';
    else {
      const clean = (x) => x.replace(/#/g, 'N').replace(/[^A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ]/g, '');
      const dot = nm.indexOf('.'); // «var.sub» de SMath es «var_{sub}» en A-CAD
      const base = clean(dot > 0 ? nm.slice(0, dot) : nm), sub = dot > 0 ? nm.slice(dot + 1).split('.').map(clean).filter(Boolean).join('.') : ''; // «a.b.c» -> «a_{b.c}» (A-CAD no admite llaves anidadas)
      out = sub && base ? `${base}_{${sub}}` : base + sub;
      if (!out || /^\d/.test(out)) out = 'v' + out;
      if (bound.has(nm) || userFns.has(nm)) { if (isReservedName(out)) out += '1'; }
    }
    while (used.has(out + '\0' + nm) === false && [...ren.entries()].some(([k, v]) => v === out && k !== nm)) out += '1';
    if (!NAME_RE.test(out) && !TEXT_NAME_RE.test(out)) out = 'v' + out.replace(/[^A-Za-z0-9]/g, '');
    ren.set(nm, out);
    if (out !== nm) report.renames[nm] = out;
    return out;
  };

  // 5) emisión de expresiones
  const SELF = {}; // contador de uso de funciones desconocidas
  const strLit = (v) => '"' + v.replace(/\\([0-9A-Fa-f]{4})\\/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/"/g, '""') + '"'; // SMath escribe un caracter como \0020\ (espacio), \002E\ (punto)…
  const atomic = (n) => n.k === 'num' || n.k === 'name' || n.k === 'str' || (n.k === 'call' && !['range', 'for', 'while', 'if', 'line'].includes(n.f)) || n.k === 'par';
  const prec = (n) => {
    if (n.k === 'op') return n.op === ':' || n.op === '≡' ? 0 : n.op === '&' ? PR.and : n.op === '|' ? PR.or : n.op in CMP ? PR['=='] : PR[n.op] ?? 5;
    if (n.k === 'un') return n.op === '¬' ? PR.not : PR.un;
    if (n.k === 'call' && n.f === 'range') return -1;
    return 10;
  };
  const W = (n, min, ctx) => { const s = ex(n, ctx); return prec(n) < min ? '(' + s + ')' : s; };
  const lit = (x) => (x.k === 'num' ? Number(x.v) : x.k === 'un' && x.op === '-' && x.a.k === 'num' ? -Number(x.a.v) : x.k === 'par' ? lit(x.e) : null);
  const bound1 = (x, ctx) => (lit(x) != null ? ex(x, ctx) : atomic(x) ? ex(x, ctx) : '(' + ex(x, ctx) + ')');
  const rangeStr = (n, ctx) => {
    const A = n.args, a = lit(A[0]), b = lit(A[1]);
    const T = (x) => bound1(x, ctx);
    if (A.length === 2) {
      if (a != null && b != null && a > b) return `${T(A[0])}..-1..${T(A[1])}`; // SMath baja solo
      return T(A[0]) + '..' + T(A[1]);
    }
    if (A.length === 3) {
      const c = lit(A[2]);
      if (a != null && b != null && c != null) { // SMath orienta el signo del paso hacia el final
        const st = Math.abs(c) * (b >= a ? 1 : -1);
        return `${T(A[0])}..${st}..${T(A[1])}`;
      }
      warn('range con paso y límites no numéricos: SMath orienta el signo solo, A-CAD pide el paso con su signo; revisa los rangos descendentes');
      return `${T(A[0])}..${T(A[2])}..${T(A[1])}`;
    }
    warn(`range con ${A.length} argumentos`); return 'range(' + A.map((x) => ex(x, ctx)).join('; ') + ')';
  };
  const idx = (n, ctx) => {
    const [b, ...ix] = n.args;
    const base = b.k === 'name' || b.k === 'call' ? ex(b, ctx) : '(' + ex(b, ctx) + ')';
    return base + '_(' + ix.map((x) => ex(x, ctx)).join(',') + ')';
  };
  const callStr = (n, ctx) => {
    const f = n.f, A = n.args;
    const list = (a) => a.map((x) => ex(x, ctx)).join('; ');
    switch (f) {
      case 'el': if (A.length >= 2 && A.length <= 3) return idx(n, ctx); break;
      case 'mat': {
        const r = Number(A[A.length - 2]?.v), c = Number(A[A.length - 1]?.v);
        if (Number.isInteger(r) && Number.isInteger(c) && A.length === r * c + 2) {
          const rows = []; for (let i = 0; i < r; i++) rows.push(A.slice(i * c, i * c + c).map((x) => ex(x, ctx)).join(', '));
          return '[' + rows.join('; ') + ']';
        }
        warn('mat con dimensiones que no cuadran'); break;
      }
      case 'range': return rangeStr(n, ctx);
      case 'line': {
        let body = A;
        const k = Number(A[A.length - 2]?.v), one = A[A.length - 1]?.v;
        if (A.length >= 3 && A[A.length - 2].k === 'num' && one === '1' && k === A.length - 2) body = A.slice(0, -2); else warn('line con cola inesperada (no es «N; 1»)');
        return 'seq(' + list(body) + ')';
      }
      case 'for': return 'for(' + ex(A[0], ctx) + '; ' + (A[1].k === 'call' && A[1].f === 'range' ? rangeStr(A[1], ctx) : ex(A[1], ctx)) + '; ' + ex(A[2], ctx) + ')';
      case 'submatrix': if (A.length === 5) {
        const b = A[0].k === 'name' ? ex(A[0], ctx) : '(' + ex(A[0], ctx) + ')';
        const w = (x) => (atomic(x) ? ex(x, ctx) : '(' + ex(x, ctx) + ')');
        report.mapped.submatrix = (report.mapped.submatrix || 0) + 1;
        return `${b}_(${w(A[1])}..${w(A[2])},${w(A[3])}..${w(A[4])})`;
      } break;
      case 'cases': case 'if': {
        if (f === 'if' && A.length === 3) break;
        if (A.length < 2) break;
        report.mapped[f + (f === 'cases' ? '→if' : '(n)')] = (report.mapped[f + (f === 'cases' ? '→if' : '(n)')] || 0) + 1;
        const { pairs, other } = branches(n);
        const go = (i) => (i >= pairs.length ? (other ? ex(other, ctx) : '0') : `if(${ex(pairs[i][0], ctx)}; ${ex(pairs[i][1], ctx)}; ${go(i + 1)})`);
        return go(0);
      }
      case 'eval': if (A.length === 1) { warn('eval(x): se dejó solo x (A-CAD no tiene eval)'); return ex(A[0], ctx); } break;
      case 'sys': { // como valor: matriz heterogenea en columna (el «almacen» de A-CAD); solo guarda numeros y textos
        report.mapped['sys→matriz heterogénea'] = (report.mapped['sys→matriz heterogénea'] || 0) + 1;
        warn('sys(…) como valor pasó a una matriz heterogénea [a; b; …]: vale si los elementos son números o textos; si alguno es una matriz, A-CAD la une como bloque o da error');
        return '[' + sysItems(n).map((x) => ex(x, ctx)).join('; ') + ']';
      }
      case 'break': case 'continue': return f + '()';
      case 'findrows': if (A.length === 3 && !userFns.has(f)) { // findrows(M; f; c): las filas de M cuya columna c vale f (0 si no hay)
        const { M, cmp } = frParts(A, ctx); report.mapped.findrows = (report.mapped.findrows || 0) + 1;
        if (A[1].k !== 'str' && A[1].k !== 'num') warn('findrows(…; f; …): si f es un texto, A-CAD compara con strcmp(M_(:,c); f) y no con ==');
        return `if(sum(${cmp}) == 0; 0; ${M}_(find(${cmp}),:))`;
      } break;
      case 'row': case 'col': if (A.length === 2 && !userFns.has(f)) { const b = A[0].k === 'name' ? ex(A[0], ctx) : '(' + ex(A[0], ctx) + ')'; report.mapped[f] = (report.mapped[f] || 0) + 1; return f === 'row' ? `${b}_(${ex(A[1], ctx)},:)` : `${b}_(:,${ex(A[1], ctx)})`; } break;
      case 'frac': if (A.length === 1 && !userFns.has(f)) { report.mapped.frac = (report.mapped.frac || 0) + 1; return `(${ex(A[0], ctx)}-trunc(${ex(A[0], ctx)}))`; } break;
      case 'sum': // sum(expr; k; desde; hasta) de SMath es la sumatoria: en A-CAD, sumatoria(expr; k; desde; hasta) (sum(v) suma los elementos de un vector y no lleva indice)
        if (A.length === 4 && A[1].k === 'name' && !userFns.has(f)) {
          report.mapped['sum→sumatoria'] = (report.mapped['sum→sumatoria'] || 0) + 1;
          let from = ex(A[2], ctx);
          if (A[2].k === 'call' && A[2].f === 'Clear' && A[2].args.length === 1 && A[2].args[0].k === 'name' && A[2].args[0].v === A[1].v) { // «Clear(k)» como inicio: se usa para que k este libre, y SMath lo evalua a un numero
            from = '1'; warn(`sum(…; ${mapName(A[1].v)}; Clear(${mapName(A[1].v)}); …): el inicio «Clear(${mapName(A[1].v)})» se tomó como 1 (supuesto: en SMath da 1); revisa que la suma empiece donde debe`);
          }
          return `sumatoria(${ex(A[0], ctx)}; ${ex(A[1], ctx)}; ${from}; ${ex(A[3], ctx)})`;
        }
        if (A.length > 1) warn('sum con índice: revísala a mano (A-CAD usa sumatoria(expr; k; desde; hasta))');
        break;
      default: break;
    }
    // funciones del usuario y de A-CAD
    let name = f;
    if (SIMPLE[f] && !userFns.has(f)) { name = SIMPLE[f]; report.mapped[f] = (report.mapped[f] || 0) + 1; if (f === 'Zeros' && A.length === 1) return `zeros(${ex(A[0], ctx)}; 1)`; if (f === 'var2str') name = 'num2str'; } else if (userFns.has(f) || /^[^.]+\.[^.]/.test(f)) name = mapName(f); // una función con punto (JC.D) se renombra aunque no esté definida aquí
    else if (!isReservedName(f) && f !== 'time' && !['if', 'while', 'for', 'seq', 'solve'].includes(f)) { SELF[f] = (SELF[f] || 0) + 1; report.unknown[f] = SELF[f]; }
    if (SIMPLE[f] && !userFns.has(f) && !isReservedName(name)) report.unknown[name + ' (de ' + f + ')'] = (report.unknown[name + ' (de ' + f + ')'] || 0) + 1;
    return name + '(' + list(A) + ')';
  };
  function ex(n, ctx = {}) {
    switch (n.k) {
      case 'num': return n.v;
      case 'str': return strLit(n.v);
      case 'name': if (n.unit && !assigned.has(n.v)) { report.mapped['unidad'] = (report.mapped['unidad'] || 0) + 1; return "'" + n.v; } return mapName(n.v); // «day» de SMath es una unidad: en A-CAD "'day" (si el documento la asigna, es una variable con nombre de unidad, como NOW)
      case 'par': return atomic(n.e) && n.e.k !== 'par' ? ex(n.e, ctx) : '(' + ex(n.e, ctx) + ')';
      case 'call': return callStr(n, ctx);
      case 'un': {
        if (n.op === '¬') return 'not ' + W(n.a, PR.not, ctx);
        if (n.op === '-') { if (n.a.k === 'num') return '-' + n.a.v; return '-' + W(n.a, PR.un, ctx); }
        warn('operador unario desconocido: ' + n.op); return n.op + W(n.a, PR.un, ctx);
      }
      case 'op': {
        const o = n.op;
        if (o === ':') {
          return ex(n.a, ctx) + ':' + (n.b.k === 'call' && n.b.f === 'range' ? rangeStr(n.b, ctx) : ex(n.b, ctx));
        }
        if (['≠', '!=', '=', '≡'].includes(o) && n.b.k === 'num' && n.b.v === '0' && n.a.k === 'call' && n.a.f === 'findrows' && n.a.args.length === 3 && !userFns.has('findrows')) { // «findrows(…) ≠ 0»: ¿hay alguna fila?
          report.mapped.findrows = (report.mapped.findrows || 0) + 1;
          return `sum(${frParts(n.a.args, ctx).cmp}) ${o === '≠' || o === '!=' ? '!=' : '=='} 0`;
        }
        const m = o === '&' ? 'and' : o === '|' ? 'or' : CMP[o] || o;
        if (!(m in PR)) warn('operador desconocido: ' + o);
        const p = PR[m] ?? 5;
        const lmin = m === '^' ? p + 1 : p;
        const rmin = '+*and or'.split(' ').includes(m) ? p : m === '^' ? p : p + 1;
        const wrapR = n.b.k === 'un' && prec(n.b) >= rmin; // (si no, W ya lo envolvió)
        const L = W(n.a, lmin, ctx), R = W(n.b, rmin, ctx);
        const sep = m === '^' || m === '*' || m === '/' ? m : ' ' + m + ' ';
        return L + sep + (wrapR ? '(' + R + ')' : R);
      }
      default: throw new Error('nodo desconocido');
    }
  }
  // 6) sentencias de script (con sangría)
  // if(c1; v1; c2; v2; …; sino) y cases(v1; c1; v2; c2; …; sino) -> { pairs: [[cond, valor]…], other }
  const branches = (n) => {
    const A = n.args, pairs = [];
    const n2 = A.length - (A.length % 2);
    for (let i = 0; i < n2; i += 2) pairs.push(n.f === 'if' ? [A[i], A[i + 1]] : [A[i + 1], A[i]]);
    return { pairs, other: A.length % 2 ? A[A.length - 1] : null };
  };
  const SP = '  ';
  const frParts = (A, ctx) => { // partes de findrows(M; f; c): la matriz, y la comparacion de la columna c con f
    const M = A[0].k === 'name' ? ex(A[0], ctx) : '(' + ex(A[0], ctx) + ')', col = `${M}_(:,${ex(A[2], ctx)})`;
    return { M, cmp: A[1].k === 'str' ? `strcmp(${col}; ${ex(A[1], ctx)})` : `${col} == ${W(A[1], PR['=='] + 1, ctx)}` };
  };
  const sysItems = (n) => { // sys(a; b; …; N; 1): la cola es el numero de elementos y un 1
    const A = n.args;
    if (A.length >= 3 && A[A.length - 1].k === 'num' && A[A.length - 1].v === '1' && A[A.length - 2].k === 'num' && Number(A[A.length - 2].v) === A.length - 2) return A.slice(0, -2);
    warn('sys con cola inesperada (no es «N; 1»)'); return A;
  };
  const isBlock = (n) => n.k === 'call' && n.f === 'line';
  const bodyStmts = (n) => (isBlock(n) ? n.args.slice(0, -2) : [n]);
  const pure = (n) => n.k === 'num' || n.k === 'name' || n.k === 'str';
  function stmt(n, ind, ret) { // ret: null (descartar valor) | 'bare' | 'return'
    const pad = SP.repeat(ind);
    const out = [];
    if (n.k === 'op' && n.op === ':') {
      const rhs = n.b;
      if (n.a.k === 'call' && n.a.f !== 'el') { // función local
        const head = `${mapName(n.a.f)}(${n.a.args.map((x) => ex(x)).join('; ')}):`;
        if (isBlock(rhs)) { out.push(pad + head); out.push(...block(rhs, ind + 1, 'bare')); } else out.push(pad + head + ex(rhs));
        return out;
      }
      out.push(pad + ex({ ...n, b: rhs }));
      if (ret && n.a.k === 'name') out.push(pad + (ret === 'return' ? 'return ' : '') + ex(n.a));
      return out;
    }
    if (n.k === 'call' && n.f === 'for' && n.args.length === 3) {
      const r = n.args[1].k === 'call' && n.args[1].f === 'range' ? rangeStr(n.args[1], {}) : ex(n.args[1]);
      out.push(`${pad}for ${ex(n.args[0])} in ${r}:`); { const b = block(n.args[2], ind + 1, null); out.push(...(b.length ? b : [SP.repeat(ind + 1) + '0'])); } return out;
    }
    if (n.k === 'call' && n.f === 'while' && n.args.length === 2) {
      out.push(`${pad}while ${ex(n.args[0])}:`); { const b = block(n.args[1], ind + 1, null); out.push(...(b.length ? b : [SP.repeat(ind + 1) + '0'])); } return out;
    }
    if (n.k === 'call' && (n.f === 'if' || n.f === 'cases') && n.args.length >= 2) {
      const r = ret ? 'return' : null;
      let cur = n, first = true;
      for (;;) {
        const { pairs, other } = branches(cur);
        for (const [c, v] of pairs) {
          out.push(`${pad}${first ? 'if' : 'elif'} ${ex(c)}:`);
          const b = block(v, ind + 1, r); out.push(...(b.length ? b : [SP.repeat(ind + 1) + '0']));
          first = false;
        }
        if (!other) break;
        if (other.k === 'call' && (other.f === 'if' || other.f === 'cases') && other.args.length >= 2 && !(other.f === 'if' && other.args.length === 3 && false)) { cur = other; continue; }
        const b = block(other, ind + 1, r);
        if (b.length) { out.push(`${pad}else:`); out.push(...b); }
        break;
      }
      return out;
    }
    if (allAsg(n)) { // [a:…, b:…] como sentencias
      n.args.slice(0, -2).forEach((x) => out.push(...stmt(x, ind, null)));
      if (ret) out.push(pad + (ret === 'return' ? 'return ' : '') + '[' + n.args.slice(0, -2).map((x) => ex(x.a)).join(', ') + ']');
      return out;
    }
    if (n.k === 'call' && (n.f === 'break' || n.f === 'continue') && n.args.length === 0) return [pad + n.f];
    if (n.k === 'call' && n.f === 'sys' && !ret) { // sys como sentencia: cada elemento es una sentencia del bloque
      report.mapped['sys→bloque'] = (report.mapped['sys→bloque'] || 0) + 1;
      sysItems(n).forEach((x) => out.push(...stmt(x, ind, null)));
      return out;
    }
    if (isBlock(n)) return block(n, ind, ret);
    if (ret) return [pad + (ret === 'return' ? 'return ' : '') + ex(n)];
    return pure(n) ? [] : [pad + ex(n)];
  }
  function block(n, ind, ret) {
    const ss = bodyStmts(n); const out = [];
    ss.forEach((s, i) => out.push(...stmt(s, ind, i === ss.length - 1 ? ret : null)));
    return out;
  }

  // sentencias de nivel superior (for/while/if con asignaciones): en A-CAD son un bloque «%», no una fórmula con «=»
  const hasEffect = (t) => {
    if (t.k === 'call' && t.f === 'sys') return true;
    if (!(t.k === 'call' && ['for', 'while', 'if', 'cases'].includes(t.f))) return false;
    if (t.f === 'for' || t.f === 'while') return true;
    let e = false; walk(t, (q) => { if (q.k === 'op' && q.op === ':') e = true; }); return e;
  };
  { // SMath reasigna una variable de región en región; A-CAD pide una sola definición por variable
    const cnt = {};
    for (const it of items) if (it.tree && it.tree.k === 'op' && it.tree.op === ':' && it.tree.a.k === 'name') cnt[it.tree.a.v] = (cnt[it.tree.a.v] || 0) + 1;
    for (const [k, v] of Object.entries(cnt)) if (v > 1) warn(`«${k}» se asigna en ${v} regiones: A-CAD admite una sola definición por variable (el programa original la va cambiando en el orden de lectura)`);
  }
  // «nombre: sys(...)» que solo se usa en gráficas: en A-CAD las gráficas definen sus propios ejes (por ejemplo logarítmicos), así que se omite
  const plotNames = new Set();
  for (const it of items) if (it.kind === 'plot' && it.tree) walk(it.tree, (q) => { if (q.k === 'name') plotNames.add(q.v); });
  const usedBy = (name, self) => items.some((o) => o !== self && o.kind === 'math' && o.tree && (() => { let u = false; walk(o.tree, (q) => { if (q.k === 'name' && q.v === name) u = true; }); return u; })());
  for (const it of items) {
    const t = it.tree;
    if (it.kind === 'math' && t && t.k === 'op' && t.op === ':' && t.a.k === 'name' && t.b.k === 'call' && t.b.f === 'sys' && plotNames.has(t.a.v) && !usedBy(t.a.v, it)) it.plotOnly = true;
  }
  // 7) textos de salida
  const out = [], graphsOut = [], tablesOut = [];
  // Región «table» de SMath -> objeto tabla de A-CAD (src/tables.js): datos, zonas opcionales, estilo y titulo/nota
  const HEX = { black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', orange: '#ffa500', gray: '#808080', grey: '#808080', lightgray: '#d3d3d3', silver: '#c0c0c0', purple: '#800080', pink: '#ffc0cb', brown: '#a52a2a', cyan: '#00ffff', magenta: '#ff00ff', lightblue: '#add8e6', lightgreen: '#90ee90', lightyellow: '#ffffe0' };
  const hex = (c) => { c = String(c ?? '').trim(); const m = /^#([0-9a-f]{6})$/i.exec(c); return m ? '#' + m[1].toLowerCase() : HEX[c.toLowerCase()] || null; };
  const pair = (v) => String(v ?? '').split(',').map((x) => x.trim());
  const tableSpec = (it, nth) => {
    const nd = it.node, rg = kid(nd, 'regions');
    if (!rg) throw new Error('sin <regions>');
    const flag = (z) => (rg.attrs[z] || '').split(',')[0].trim() === 'True';
    const zone = (z) => kid(rg, z);
    const tds = (z) => (zone(z) ? kids(zone(z), 'tr').map((tr) => kids(tr, 'td').map((td) => rawText(td))) : []);
    const lit = (rows, what) => { // celdas fijas: solo escalares y cadenas; una matriz dentro de una celda no se puede escribir como literal
      const cv = rows.map((r) => r.map((x) => { if (/^mat\(/.test(x)) { if (rows.length === 1 && r.length === 1) return null; throw new Error(`${what}: una celda guarda una matriz fija; en A-CAD debe salir de una expresión`); } try { return convertExpr(x).text; } catch { return '"' + x.replace(/"/g, '""') + '"'; } }));
      if (cv.length === 1 && cv[0].length === 1 && cv[0][0] === null) return convertExpr(rows[0][0]).text;
      return '[' + cv.map((r) => r.join(', ')).join('; ') + ']';
    };
    const sp = { table: {} };
    if (it.tree) sp.src = ex(it.tree);
    else sp.src = lit(tds('body'), 'datos');
    for (const [z, key] of [['header', 'header'], ['footer', 'footer'], ['lstub', 'stubL'], ['rstub', 'stubR']]) {
      if (!flag(z)) continue;
      const inp = (zone(z)?.attrs.input || '').trim();
      try { sp[key] = inp ? convertExpr(inp).text : lit(tds(z), z); } catch (e) { warn(`tabla (${it.left},${it.top}): la zona «${z}» no se convirtió (${e.message})`); }
    }
    const t = {};
    const b = zone('body')?.attrs || {};
    const fg = hex(pair(b.color)[0]), bgs = pair(b.bgColor).map(hex), rows = b.style === 'Rows';
    const bz = { al: { Left: 'l', Center: 'c', Right: 'r' }[b.align] || 'c' };
    if (fg && fg !== '#000000') bz.fg = fg;
    if (bgs[0] && bgs[0] !== '#ffffff') { bz.bg = bgs[0]; if (rows && bgs[1]) bz.bg2 = bgs[1]; }
    else if (rows && bgs[1] && bgs[1] !== '#ffffff') bz.bg2 = bgs[1];
    const zones = { body: bz };
    for (const [z, key] of [['header', 'header'], ['footer', 'footer'], ['lstub', 'stubL'], ['rstub', 'stubR']]) {
      const a = zone(z)?.attrs; if (!a || !flag(z)) continue;
      const c = hex(pair(a.bgColor)[0]), f = hex(pair(a.color)[0]);
      zones[key] = { al: { Left: 'l', Center: 'c', Right: 'r' }[a.align] || 'c', b: true, bg: c && c !== '#ffffff' ? c : '', ...(f && f !== '#000000' ? { fg: f } : {}) };
    }
    const bsz = pair(b.borderSize).map(Number), fsz = pair(nd.attrs.frameBorderSize).map(Number);
    const hv = (bsz[0] > 0 ? 'h' : '') + (bsz[1] > 0 ? 'v' : '');
    const fcol = hex(pair(nd.attrs.frameBorderColor)[0]), icol = hex(pair(b.borderColor)[0]);
    const frame = { border: Math.min(3, Math.max(0, ...fsz.filter(Number.isFinite))), inb: Math.min(3, Math.max(0, ...bsz.filter(Number.isFinite))), inner: hv || 'hv' };
    if (!hv) frame.inb = 0;
    const lc = (fcol && fcol !== '#000000' ? fcol : icol && icol !== '#000000' ? icol : null); if (lc) frame.bcol = lc;
    // texto: titulo (arriba o abajo), nota al pie y descripcion; «%T» es el numero de la tabla en SMath
    const cap = kid(rg, 'caption'), fn = kid(rg, 'footnote'), desc = kid(nd, 'description');
    const capOn = (rg.attrs.caption || '').split(',')[0].trim() === 'True', capPos = (rg.attrs.caption || '').split(',')[1]?.trim();
    const tops = [], bots = [];
    if (capOn && cap?.attrs.text) (capPos === 'Top' ? tops : bots).push(cap.attrs.text.replace(/%T/g, String(nth)));
    if (flag('footnote') && fn?.attrs.text) bots.push(fn.attrs.text);
    if (desc && desc.attrs.active !== 'false') { const dt = rawText(kid(desc, 'content') || desc).replace(/\s+/g, ' ').trim(); if (dt) (desc.attrs.position === 'Bottom' ? bots : tops).push(dt); }
    if (tops.length) t.caption = tops.join(' · ');
    if (bots.length) t.note = bots.join(' · ');
    const fm = /(\d+(?:\.\d+)?)\s*(pt|px)/.exec(b.font || '');
    const pt = fm ? Number(fm[1]) * (fm[2] === 'px' ? 0.75 : 1) : 12;
    Object.assign(t, { src: sp.src, zones, frame, sz: pt * 25.4 / 72 });
    for (const k of ['header', 'footer', 'stubL', 'stubR']) if (sp[k]) t[k] = sp[k];
    warn(`tabla de (${it.left},${it.top}): estilo convertido de forma aproximada (separadores: se supone que el primer valor de borderSize es el de filas; márgenes y formato numérico quedan por defecto)`);
    return t;
  };
  const sysDefs = {};
  for (const it of items) { const t = it.tree; if (it.kind === 'math' && t && t.k === 'op' && t.op === ':' && t.a.k === 'name' && t.b.k === 'call' && t.b.f === 'sys') sysDefs[t.a.v] = t.b; }
  const warnRegion = (it, msg) => report.skipped.push(`(${it.left},${it.top}) ${msg}`);
  for (const it of items) {
    if (it.kind === 'title') out.push({ ...it, text: '## ' + it.text });
    else if (it.kind === 'text') { let t = it.text; if (!t) continue; if (/^[#%"\s$]/.test(t)) t = '"' + t; out.push({ ...it, text: t }); }
    else if (it.kind === 'ctl') {
      const inp = kid(it.node, 'input'), es = inp ? kids(inp, 'e') : [];
      const v = es[0] ? mapName(es[0].text) : null, sel = Number(it.node.attrs.selected), lst = (it.node.attrs.input || '').replace(/^~/, '');
      if (!v || !sel) { warnRegion(it, 'control sin variable de salida'); continue; }
      if (it.radio) out.push({ ...it, text: `$$${v}:${sel}$$` });
      else { const col = Number(it.node.attrs.outputColumn || 1); out.push({ ...it, text: `$$${v}:${mapName(lst)}_(${sel},${col})$$` }); }
      warn(`control de SMath «${v}» (${it.radio ? 'opciones' : 'lista'}): quedó como valor fijo ${it.radio ? sel : 'de la fila ' + sel}; en A-CAD se cambia a mano`);
    }
    else if (it.kind === 'link') { const u = plain(kid(it.node, 'input') || it.node.kids[0] || it.node); out.push({ ...it, text: u }); }
    else if (it.kind === 'plot') {
      if (!it.tree) { warnRegion(it, 'gráfica omitida: ' + (it.err || 'vacía')); continue; }
      // sys(f1; f2; …) (o un nombre definido como tal) = varias series; cada una es una matriz de columnas x, y
      let t = it.tree;
      if (t.k === 'name' && sysDefs[t.v]) t = sysDefs[t.v];
      const els = t.k === 'call' && t.f === 'sys' ? sysItems(t) : [t];
      const series = [];
      try {
        for (const e of els) { const s = ex(e); const q = e.k === 'name' ? s : '(' + s + ')'; series.push(`${q}_(:,2) vs ${q}_(:,1)`); }
      } catch (e) { warnRegion(it, 'gráfica omitida: ' + e.message); continue; }
      report.mapped['gráfica'] = (report.mapped['gráfica'] || 0) + 1;
      graphsOut.push({ ...it, series });
      warn(`gráfica de (${it.left},${it.top}) con ${series.length} serie(s): se supone que cada elemento es una matriz de dos columnas (x, y); los ejes quedan automáticos (ajusta la escala log a mano)`);
    }
    else if (it.kind === 'table') {
      try { const spec = tableSpec(it, tablesOut.length + 1); if (spec) { tablesOut.push({ ...it, spec }); report.mapped['tabla'] = (report.mapped['tabla'] || 0) + 1; } } catch (e) { warnRegion(it, 'tabla omitida: ' + e.message); }
    }
    else if (it.kind === 'skip') warnRegion(it, it.what + ' omitido');
    else if (it.kind === 'math') {
      if (!it.tree) { warnRegion(it, 'fórmula no convertida: ' + (it.err || 'vacía')); continue; }
      if (it.plotOnly) { warnRegion(it, `lista sys «${it.tree.a.v}» omitida: solo alimenta una gráfica (sus elementos pasaron a series de la gráfica)`); continue; }
      const t = it.tree;
      if (t.k === 'name' && userFns.has(t.v)) { warnRegion(it, `región suelta «${t.v}» (nombre de función sin argumentos)`); continue; }
      try {
        if (t.k === 'op' && t.op === ':') {
          if (t.a.k === 'call' && t.a.f !== 'el' && isBlock(t.b)) {
            const lines = [`% ${mapName(t.a.f)}(${t.a.args.map((x) => ex(x)).join('; ')}):`, ...block(t.b, 1, 'bare')];
            report.scripts++;
            out.push({ ...it, text: lines.join('\n') });
          } else if (t.a.k === 'call' && t.a.f === 'el') { report.scripts++; out.push({ ...it, text: ['%', ...stmt(t, 1, null)].join('\n') }); } else out.push({ ...it, text: '$$' + ex(t) + '$$' });
        } else if (t.k === 'call' && (isBlock(t) || hasEffect(t))) { report.scripts++; out.push({ ...it, text: ['%', ...(isBlock(t) ? block(t, 1, 'bare') : stmt(t, 1, null))].join('\n') }); } else out.push({ ...it, text: '$$' + ex(t) + '=$$' });
      } catch (e) { warnRegion(it, 'error al traducir: ' + e.message); }
    }
  }
  function safe(f) { try { return f(); } catch { return '?'; } }

  // 8) documento
  const d = newDoc();
  d.decimal = '.';
  const H = 12 * 25.4 / 72;
  const ord = out.slice().sort((a, b) => a.top - b.top || a.left - b.left);
  let y = 0;
  for (const it of ord) {
    const x = flow ? 25 : it.left * PX_MM + 20;
    let yy;
    if (flow) { yy = -20 - y; y += (it.text.split('\n').length + 1) * H * 0.9 + 4; } else yy = -it.top * PX_MM - 20;
    const p = addPoint(d, x, yy, true); d.pts[p].txOnly = true;
    addText(d, p, it.text, { h: H, anchor: 'tl', readable: false });
    report.texts++;
  }
  for (const g of graphsOut) {
    const w = (g.w || 449) * PX_MM, h = (g.h || 233) * PX_MM;
    addGraph(d, flow ? 25 : g.left * PX_MM + 20, flow ? -20 - y - h : -(g.top + (g.h || 233)) * PX_MM - 20, w, h, g.series);
    if (flow) y += h + 4;
  }
  for (const g of tablesOut) {
    const t = g.spec, ytop = flow ? -20 - y : -g.top * PX_MM - 20;
    (d.tables ||= {})['tb' + (++d.n)] = { x: flow ? 25 : g.left * PX_MM + 20, y: ytop - 10, w: 40, h: 10, ...t };
    if (flow) y += 60;
  }
  const dup = Object.entries(report.renames).filter(([, v]) => Object.values(report.renames).filter((x) => x === v).length > 1);
  if (dup.length) warn('nombres distintos que terminan iguales: ' + dup.map(([k, v]) => `${k}→${v}`).join(', '));
  const pkg = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8'));
  return { file: { app: 'a-cad', version: pkg.version, doc: d }, report };
}

export function formatReport(r, name = '') {
  const L = [];
  L.push(`${name}: ${r.texts} textos (${r.scripts} scripts)`);
  if (r.skipped.length) L.push('Omitido:', ...r.skipped.map((s) => '  - ' + s));
  const unk = Object.entries(r.unknown).sort((a, b) => b[1] - a[1]);
  if (unk.length) L.push('Funciones sin equivalente en A-CAD (se dejaron con su nombre):', '  ' + unk.map(([k, v]) => `${k}(${v})`).join(' '));
  const mp = Object.entries(r.mapped);
  if (mp.length) L.push('Traducidas: ' + mp.map(([k, v]) => `${k}(${v})`).join(' '));
  const rn = Object.entries(r.renames);
  if (rn.length) L.push('Nombres cambiados: ' + rn.map(([k, v]) => `${k}→${v}`).join(' '));
  if (r.warnings.length) L.push('Avisos:', ...[...new Set(r.warnings)].map((s) => '  - ' + s));
  return L.join('\n');
}

// ---------- una expresión suelta: «sm2acad.mjs "el(M,i,j)"» ----------
// Lee la forma escrita de SMath (funciones con comas, ':' para asignar, 'unidad con apóstrofo, "cadenas", nombres con puntos) y la pasa por
// el mismo conversor: se arma la fórmula en postfija como en un .sm y se convierte como una región suelta.
// Cadena de SMath: las comillas internas no se escapan («"eval(a.b:"self")"»). Una comilla cierra solo si lo que sigue es «,», «)» o el fin
// y los paréntesis dentro de la cadena van equilibrados; «""» también vale como comilla escapada (como en A-CAD).
function readStr(src, i) {
  let v = '', depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '"') {
      if (src[i + 1] === '"') { v += '"'; i++; continue; }
      if (depth <= 0 && /^\s*(?:[,)]|$)/.test(src.slice(i + 1))) return { v, end: i + 1 };
      v += c; continue;
    }
    if (c === '(') depth++; else if (c === ')') depth--;
    v += c;
  }
  throw new Error('falta cerrar la cadena «"»');
}
function parseSmExpr(src) {
  const T = [];
  const re = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|(")|('?)([A-Za-zα-ωΑ-Ω_~][\w.#~α-ωΑ-Ω]*)|(:=|==|!=|<=|>=|≠|≤|≥|≡|[-+*\/^:<>=&|¬(),]))/gy;
  let m, pos = 0;
  while (pos < src.length && (re.lastIndex = pos, m = re.exec(src))) {
    pos = re.lastIndex;
    if (m[1] != null) T.push({ t: 'num', v: m[1] });
    else if (m[2] != null) { const r = readStr(src, pos); T.push({ t: 'str', v: r.v }); pos = r.end; }
    else if (m[4] != null) T.push({ t: 'name', v: m[4].replace(/\.+$/, ''), unit: !!m[3] });
    else T.push({ t: 'op', v: m[5] });
  }
  if (src.slice(pos).trim()) throw new Error('no entiendo «' + src.slice(pos).trim().slice(0, 20) + '»');
  let p = 0;
  const peek = () => T[p], isOp = (v) => T[p] && T[p].t === 'op' && T[p].v === v;
  const LV = [[':', ':=', '≡'], ['|'], ['&'], ['==', '!=', '<=', '>=', '<', '>', '=', '≠', '≤', '≥'], ['+', '-'], ['*', '/']];
  function bin(l) {
    if (l === LV.length) return unary();
    let a = bin(l + 1);
    while (T[p] && T[p].t === 'op' && LV[l].includes(T[p].v)) {
      const o = T[p++].v;
      const b = l === 0 ? bin(0) : bin(l + 1); // la asignación asocia a la derecha
      a = { k: 'op', op: o === ':=' ? ':' : o === '==' ? '=' : o, a, b };
    }
    return a;
  }
  function unary() {
    if (isOp('-')) { p++; return { k: 'un', op: '-', a: unary() }; }
    if (isOp('¬')) { p++; return { k: 'un', op: '¬', a: unary() }; }
    if (T[p] && T[p].t === 'name' && T[p].v === 'not') { p++; return { k: 'un', op: '¬', a: unary() }; }
    return pow();
  }
  function pow() { const a = atom(); if (isOp('^')) { p++; return { k: 'op', op: '^', a, b: unary() }; } return a; }
  function atom() {
    const t = T[p++];
    if (!t) throw new Error('la expresión está incompleta');
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'str') return { k: 'str', v: t.v };
    if (t.t === 'name') {
      if (isOp('(') && !t.unit) {
        p++; const args = [];
        if (!isOp(')')) { for (;;) { args.push(bin(0)); if (isOp(',')) { p++; continue; } break; } }
        if (!isOp(')')) throw new Error('falta «)»');
        p++; return { k: 'call', f: t.v, args };
      }
      return { k: 'name', v: t.v, ...(t.unit ? { unit: true } : {}) };
    }
    if (t.t === 'op' && t.v === '(') { const e = bin(0); if (!isOp(')')) throw new Error('falta «)»'); p++; return { k: 'par', e }; }
    throw new Error('no esperaba «' + t.v + '»');
  }
  const tree = bin(0);
  if (p < T.length) throw new Error('sobra «' + T[p].v + '»');
  return tree;
}
const treeToXml = (n) => {
  const E = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  switch (n.k) {
    case 'num': return '<e type="operand">' + n.v + '</e>';
    case 'str': return n.v ? '<e type="operand" style="string">' + E(n.v) + '</e>' : '<e type="operand" style="string" />';
    case 'name': return '<e type="operand"' + (n.unit ? ' style="unit"' : '') + '>' + E(n.v) + '</e>';
    case 'call': return n.args.map(treeToXml).join('') + '<e type="function" args="' + n.args.length + '">' + E(n.f) + '</e>';
    case 'op': return treeToXml(n.a) + treeToXml(n.b) + '<e type="operator" args="2">' + E(n.op) + '</e>';
    case 'un': return treeToXml(n.a) + '<e type="operator" args="1">' + E(n.op) + '</e>';
    case 'par': return treeToXml(n.e) + '<e type="bracket">(</e>';
    default: throw new Error('nodo desconocido');
  }
};
// «smath» (texto de una expresión de SMath) -> { text: expresión de A-CAD, report }. Las asignaciones y los programas salen como sentencias de A-CAD.
export function convertExpr(smath, { imag = false } = {}) { // imag: «i» suelta es la unidad imaginaria (pasa a «j»); por defecto es un índice
  const xml = '<?xml version="1.0"?><worksheet><regions type="content"><region left="0" top="0" width="10" height="10"><math><input>' + treeToXml(parseSmExpr(smath)) + '</input></math></region></regions></worksheet>';
  const { file, report } = convertSm(xml, { plainIJ: !imag });
  const t = Object.values(file.doc.texts)[0]?.text;
  if (t == null) throw new Error(report.skipped[0] || 'no se pudo convertir');
  const m = /^\$\$([\s\S]*?)\$\$/.exec(t);
  return { text: m ? m[1].replace(/=$/, '').replace(/^(.*[^=!<>])=$/, '$1') : t, report };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const flags = new Set(process.argv.slice(2).filter((a) => a.startsWith('--')));
  if (!args.length) { console.error('Uso: node tools/sm2acad.mjs entrada.sm [salida.acad] [--flow] [--json]'); process.exit(2); }
  const inp = args[0];
  if (!/\.sm$/i.test(inp) && !fs.existsSync(inp)) { // no es un archivo: es una expresión de SMath
    try {
      const { text, report } = convertExpr(inp === '-' ? fs.readFileSync(0, 'utf8').trim() : inp, { imag: flags.has('--imag') });
      console.log(text);
      const info = formatReport(report).split('\n').slice(1).join('\n'); // sin el encabezado de archivo
      if (info.trim()) console.error(info);
    } catch (e) { console.error('Error: ' + e.message); process.exit(1); }
    process.exit(0);
  }
  const outp = args[1] || inp.replace(/\.sm$/i, '') + '.acad';
  const { file, report } = convertSm(fs.readFileSync(inp, 'utf8'), { flow: flags.has('--flow') });
  fs.writeFileSync(outp, JSON.stringify(file));
  console.error(flags.has('--json') ? JSON.stringify(report, null, 1) : formatReport(report, path.basename(inp)));
  console.error('→ ' + outp);
}
