// Exportar a ONELAB: toma el modelo escrito con objetos en el dibujo (modelo.js: «m:FEModel(…)»), revisa la forma y arma el .geo (Gmsh) y el .pro (GetDP).
// Sin DOM. Aqui se busca el modelo, se lee el codigo de GetDP escrito a mano y se arma el .zip; los archivos los hace femdoc.js. Lo que no entiende lo rechaza con un mensaje, no lo adivina.
import * as X from './expr.js';
import * as U from './units.js';
import { textVars, textVarErrors } from './params.js';
import { dimShown } from './dims.js';
import { textDefs } from './tvars.js';
import { num, falla, ascii, isModelo, modelArgs, escalaDe } from './modelo.js';
import { exportFem } from './femdoc.js';
import { tr } from './i18n.js';

// ---- 1. Código de GetDP escrito tal cual, en cualquier texto: un renglón «GetDP Quantity:» y debajo un bloque de código
const SEC = ['group', 'function', 'constraint', 'equation', 'quantity', 'operation', 'final'];
function leeGetdp(doc, avisos) {
  const lit = {};
  for (const t of Object.values(doc.texts)) {
    let rot = null, cod = null, prep = ''; // rot: la parte que dice el renglón, si el siguiente debe ser su bloque
    for (const ln of String(t.text).split('\n')) {
      if (cod) { if (/^\s*```\s*$/.test(ln)) cod = null; else cod.push(ln); continue; }
      // «GetDP:», «GetDP Operation:», y «GetDP en Operation:», que se rechaza con un mensaje: si se ignorara, el código se perdería sin aviso
      const m = /^\s*(?:[-*]\s+)?\**\s*GetDP(?:\s*,?\s+(en\s+|in\s+)?([^\s:*]+))?\s*:?\s*\**\s*:?\s*$/i.exec(ln);
      if (m) { rot = (m[2] ?? 'final').toLowerCase(); prep = m[1]?.trim() ?? ''; continue; }
      if (/^\s*```/.test(ln)) {
        if (rot === null) { cod = []; continue; } // un bloque de código cualquiera: no es del modelo
        if (!SEC.includes(rot)) falla(`GetDP no tiene una parte «${rot}»: las partes son ${SEC.slice(0, -1).join(', ')}, o ninguna (va al final).`);
        if (prep) falla(`Escribe «GetDP ${rot[0].toUpperCase() + rot.slice(1)}:», sin «${prep}».`);
        cod = lit[rot] ??= []; rot = null; continue;
      }
      if (ln.trim() && rot !== null && !SEC.includes(rot)) { rot = null; continue; } // «GetDP resuelve» en una frase: no es un renglón de código
      if (ln.trim()) { if (rot !== null) falla(`Debajo del renglón «GetDP» va un bloque de código, y dice «${ln.trim().slice(0, 40)}».`); }
    }
    if (rot !== null && SEC.includes(rot)) falla('Al renglón «GetDP» le falta debajo su bloque de código.');
  }
  for (const [k, l] of Object.entries(lit)) {
    const a = l.join('\n'), b = a.replace(/[“”]/g, '"').replace(/\u00a0/g, ' ').replace(/\p{Cf}/gu, ''); // el teclado del iPad mete comillas curvas y letras invisibles
    if (a !== b) avisos.push('En el bloque de GetDP cambié comillas curvas o quité letras invisibles.');
    lit[k] = b;
  }
  return lit;
}

// ---- 2. El modelo y la forma
// Los datos en el .pro: en: con su unidad, para el panel de ONELAB; si: los mismos en el SI
function datos(doc, vars, { par }, K) {
  // si un dato depende de otro, cambiar uno solo en el panel daría un modelo incoherente: los dos quedan de solo lectura
  const defs = new Map(textDefs(doc).map((e) => [X.normName(e.name), e.expr])), hijos = (n, vis = new Set()) => { for (const r of X.exprRefs(defs.get(n) ?? '')) if (!vis.has(r) && Object.hasOwn(vars, r)) { vis.add(r); hijos(r, vis); } return vis; };
  const de = (k) => par.get(k).de ?? k, usados = new Set([...par.keys()].map(de)), fijos = new Set(); // de: el vector al que pertenece una componente
  for (const n of usados) { const h = [...hijos(n)].filter((r) => usados.has(r)); if (h.length) [n, ...h].forEach((r) => fijos.add(r)); }
  return {
    en: [...par.entries()].map(([k, p], i) => `  ${p.id}_d = {${num((p.v.v - (p.v.po || 0)) / (p.v.pf || 1))}, Name "${K('Datos')}/${String(i + 1).padStart(2, '0')} ${ascii(p.n)}${p.v.pu ? ` [${ascii(p.v.pu)}]` : ''}"${fijos.has(de(k)) ? ', ReadOnly 1' : ''}},`),
    si: [...[...par.values()].map((p) => `${p.id} = ${p.id}_d${p.v.pf && p.v.pf !== 1 ? `*${num(p.v.pf)}` : ''}${p.v.po ? ` + ${num(p.v.po)}` : ''};${p.v.d ? ` // ${ascii(U.autoUnit(1, p.v.d)?.name ?? '')}` : ''}`),],
  };
}
// Una cota tiene que decir lo mismo que se exporta: mide(k) da lo que saldría, en metros, o null si esa cota no es de la forma
function revisaCotas(doc, escTxt, mide) {
  for (const k of Object.values(doc.cons)) {
    const sale = k.vec || k.hidden ? null : mide(k); if (sale === null) continue;
    const un = k.du ? U.parseUnit(k.du) : null; if (un?.d && !U.sameDim(un.d, U.parseUnit('m').d)) continue;
    const dice = dimShown(doc, k) * (un ? un.f : 1 / U.unitsPerM());
    if (Math.abs(dice / sale - 1) > 1e-4) falla(`La cota ${k.name} dice ${num(dice)} m, pero con la escala ${escTxt} se exportarían ${num(sale)} m. Revisa la escala, el último dato de FEModel.`);
  }
}

// Devuelve { geo, pro, avisos }, o lanza un error con lo que hay que corregir. No cambia el dibujo. nombre: sin espacios ni acentos (ver onelabBase).
export function exportOnelab(doc, nombre = 'modelo', { resolver = false } = {}) {
  X.setAngleMode(doc); // unidad del dibujo, punto o coma decimal, angulos
  const todas = textVarErrors(doc, resolver).map((e) => e.msg), malas = todas.filter((m) => !/: (?:hay que corregir «[^»]+»|«[^»]+» tiene un error: corrígelo primero)$/.test(m)); // la causa, no los que fallan por ella
  if (todas.length) falla(`El dibujo tiene un error en ${(malas.length ? malas : todas).map((m) => m.replace(/^(«[^»]+»: )([\s\S]+)$/, (x, a, b) => a + tr(b))).join('; ')}`);
  const st = textVars(doc), ms = Object.keys(st.vals).filter((n) => !n.includes('.') && isModelo(st.vals[n]));
  if (!ms.length) falla(Object.values(doc.texts).some((t) => /^#+\s*modelo\s*$/i.test(String(t.text).split('\n')[0])) ? 'El texto «## Modelo» ya no se usa: ahora el modelo se define con objetos, por ejemplo m:FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10).' : 'Falta el modelo: defínelo en un texto, por ejemplo m:FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10).');
  if (ms.length > 1) falla(`Hay más de un modelo (${ms.join(', ')}): deja uno.`);
  const vars = st.models.get(ms[0]), expr = st.win.get(ms[0]).expr, args = modelArgs(expr); // vars: lo que valía cada dato donde se definió el modelo
  return compilarFem(doc, ms[0], args, vars, nombre, resolver ? ascii : s => ascii(tr(s)));
}

// Reutilizable al leer S:femsolve(m). No llama a textVars (ya estamos leyendo el texto).
// El cálculo interno mantiene un idioma fijo aunque cambie el de la interfaz.
export function compilarFem(doc, modelo, args, vars, nombre = 'modelo', K = ascii) {
  const avisos = [];
  const salida = exportFem({ doc, args, cur: vars, esc: escalaDe(args[3], vars), escTxt: args[3] || '1', nombre, avisos, lit0: leeGetdp(doc, avisos), K, datos: (M) => datos(doc, vars, M, K), revisaCotas });
  salida.calculo.modelo = modelo;
  return salida;
}

// Gmsh busca «x.geo» al abrir «x.pro»: los dos llevan el mismo nombre, sin espacios ni acentos.
export const onelabBase = (n) => String(n ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'modelo';

// Un .zip sin comprimir (los archivos son textos cortos). files: [[nombre, texto]]. La web app de ONELAB lo abre directo.
const crc32 = (b) => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
export function zipStore(files, date = new Date()) {
  const enc = new TextEncoder(), parts = [], dir = [];
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1), day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const rec = (len, fields) => { const v = new DataView(new ArrayBuffer(len)); for (const [o, n, x] of fields) n === 4 ? v.setUint32(o, x, true) : v.setUint16(o, x, true); return new Uint8Array(v.buffer); };
  let at = 0;
  for (const [name, text] of files) {
    const nm = enc.encode(name), data = enc.encode(text), crc = crc32(data), n = data.length;
    parts.push(rec(30, [[0, 4, 0x04034b50], [4, 2, 20], [10, 2, time], [12, 2, day], [14, 4, crc], [18, 4, n], [22, 4, n], [26, 2, nm.length]]), nm, data);
    dir.push(rec(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [12, 2, time], [14, 2, day], [16, 4, crc], [20, 4, n], [24, 4, n], [28, 2, nm.length], [42, 4, at]]), nm);
    at += 30 + nm.length + n;
  }
  const size = dir.reduce((z, p) => z + p.length, 0), all = [...parts, ...dir, rec(22, [[0, 4, 0x06054b50], [8, 2, files.length], [10, 2, files.length], [12, 4, size], [16, 4, at]])];
  const out = new Uint8Array(all.reduce((z, p) => z + p.length, 0));
  let p = 0; for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}
