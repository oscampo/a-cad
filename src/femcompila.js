// Del modelo a los archivos de Gmsh y GetDP. Lo usan la exportación (onelab.js) y femsolve al leer los textos (tvars.js).
// No importa i18n.js ni params.js: tvars.js también corre en el trabajador de las gráficas, y con ellos cargaría todo el catálogo de idiomas.
import * as X from './expr.js';
import * as U from './units.js';
import { dimShown } from './dims.js';
import { textDefs } from './tvars.js';
import { num, falla, ascii, escalaDe } from './modelo.js';
import { exportFem } from './femdoc.js';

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
    if (Math.abs(dice / sale - 1) > 1e-4) falla(`La cota ${k.name} dice ${num(dice)} m, pero con la escala ${escTxt} se exportarían ${num(sale)} m. Revisa la escala, el cuarto dato de FEModel.`);
  }
}

// Reutilizable al leer S:femsolve(m). No llama a textVars (ya estamos leyendo el texto).
// El cálculo interno mantiene un idioma fijo aunque cambie el de la interfaz.
export function compilarFem(doc, modelo, args, vars, nombre = 'modelo', K = ascii, reglas) {
  const avisos = [];
  const salida = exportFem({ doc, reglas, args, cur: vars, esc: escalaDe(args[3], vars), escTxt: args[3] || '1', nombre, avisos, lit0: leeGetdp(doc, avisos), K, datos: (M) => datos(doc, vars, M, K), revisaCotas });
  salida.calculo.modelo = modelo;
  return salida;
}
