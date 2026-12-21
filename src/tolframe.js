// Marco de tolerancia (ISO 1101) como datos y como texto: lo que escribe y lee el dialogo «Tolerancia». Sin DOM.
//   { kind:'char',  sym:'flatness', dia:false, val:'0,05', mod:'' | 'mmc' | 'lmc' | 'proj', datums:[{ t:'A', mod:'' | 'mmc' | 'lmc' }] }
//   { kind:'datum', t:'A' }          \frame{A}
//   { kind:'exact', val:'25' }       \frame{25}  (cota teoricamente exacta)
// El texto es `\frame{\sym | ⌀val mod | A mod | B}`: las mismas celdas que dibuja el motor de texto (mathlayout.js, frameCells).
import { splitSyms, symById, DIAM } from './symbols.js';
import { frameCells } from './mathlayout.js';

export const TOL_MODS = ['mmc', 'lmc', 'proj'], DATUM_MODS = ['mmc', 'lmc'];
// Las caracteristicas: los simbolos de ISO 1101 del registro
export const tolChars = (syms) => syms.filter((e) => e.std === 'ISO 1101');
const BAD = /[|{}\n]/;
const code = (id) => '\\' + symById(id).names[0];
const clean = (s) => String(s ?? '').trim();

// El texto de un marco (sin «\frame{ }» si inner), o null si falta algo o hay caracteres que parten celdas
export function tolBuild(m, inner = false) {
  let cells;
  if (m.kind === 'datum') cells = [clean(m.t)];
  else if (m.kind === 'exact') cells = [clean(m.val)];
  else {
    if (!m.sym || !symById(m.sym)) return null;
    cells = [code(m.sym), [m.dia ? DIAM : '', clean(m.val)].filter(Boolean).join('') + (m.mod ? ' ' + code(m.mod) : '')];
    for (const d of m.datums || []) if (clean(d.t)) cells.push(clean(d.t) + (d.mod ? ' ' + code(d.mod) : ''));
    if (!clean(m.val)) return null;
  }
  if (!cells[0] || cells.some((c) => BAD.test(c))) return null;
  const body = cells.join(' | ');
  return inner ? body : `\\frame{${body}}`;
}

// El texto de adentro de un marco -> el modelo, o null si no es de la forma que escribe el dialogo
export function tolParse(src) {
  const cells = frameCells(src);
  if (!cells.length || cells.some((c) => !c)) return null;
  if (cells.length === 1) {
    const c = cells[0];
    if (splitSyms(c).some((g) => g.sym)) return null;
    return /^[A-Za-z](?:[A-Za-z0-9-]{0,2})$/.test(c) && /[A-Za-z]/.test(c[0]) && c.length <= 3 ? { kind: 'datum', t: c } : { kind: 'exact', val: c };
  }
  const first = splitSyms(cells[0]);
  if (first.length !== 1 || !first[0].sym) return null;
  const e = symById(first[0].sym);
  if (!e || e.std !== 'ISO 1101') return null;
  const tail = (c, mods) => { // texto con un modificador al final: { t, mod }
    const g = splitSyms(c);
    const last = g.at(-1);
    if (last?.sym) { if (!mods.includes(last.sym)) return null; const t = g.slice(0, -1).map((x) => x.s ?? '').join('').trim(); return g.slice(0, -1).some((x) => x.sym) ? null : { t, mod: last.sym }; }
    return g.some((x) => x.sym) ? null : { t: c, mod: '' };
  };
  let vc = cells[1], dia = false;
  const vg = splitSyms(vc);
  if (vg[0]?.sym === 'diam') { dia = true; vc = vc.slice(vc.startsWith(DIAM) ? DIAM.length : vc.indexOf('diam') + 4).trim(); }
  const v = tail(vc, TOL_MODS);
  if (!v) return null;
  const datums = [];
  for (const c of cells.slice(2)) { const d = tail(c, DATUM_MODS); if (!d || !d.t) return null; datums.push({ t: d.t, mod: d.mod }); }
  return { kind: 'char', sym: e.id, dia, val: v.t, mod: v.mod, datums };
}
