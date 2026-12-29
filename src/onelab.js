// Exportar a ONELAB: toma el modelo escrito con objetos en el dibujo (modelo.js: «m:FEModel(…)»), revisa la forma y arma el .geo (Gmsh) y el .pro (GetDP).
// Sin DOM. Aqui se busca el modelo y se arma el .zip; los archivos los hacen femcompila.js y femdoc.js. Lo que no entiende lo rechaza con un mensaje, no lo adivina.
import * as X from './expr.js';
import { textVars, textVarErrors } from './params.js';
import { falla, ascii, isModelo, modelArgs } from './modelo.js';
import { compilarFem } from './femcompila.js';
import { tr } from './i18n.js';

// Devuelve { geo, pro, avisos }, o lanza un error con lo que hay que corregir. No cambia el dibujo. nombre: sin espacios ni acentos (ver onelabBase).
export function exportOnelab(doc, nombre = 'modelo', { resolver = false } = {}) {
  X.setAngleMode(doc); // unidad del dibujo, punto o coma decimal, angulos
  const todas = textVarErrors(doc, true).map((e) => e.msg), malas = todas.filter((m) => !/: (?:hay que corregir «[^»]+»|«[^»]+» tiene un error: corrígelo primero)$/.test(m)); // la causa, no los que fallan por ella
  if (todas.length) falla(`El dibujo tiene un error en ${(malas.length ? malas : todas).map((m) => m.replace(/^(«[^»]+»: )([\s\S]+)$/, (x, a, b) => a + tr(b))).join('; ')}`);
  const st = textVars(doc), ms = Object.keys(st.vals).filter((n) => !n.includes('.') && isModelo(st.vals[n]));
  if (!ms.length) falla(Object.values(doc.texts).some((t) => /^#+\s*modelo\s*$/i.test(String(t.text).split('\n')[0])) ? 'El texto «## Modelo» ya no se usa: ahora el modelo se define con objetos, por ejemplo m:FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10).' : 'Falta el modelo: defínelo en un texto, por ejemplo m:FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10).');
  if (ms.length > 1) falla(`Hay más de un modelo (${ms.join(', ')}): deja uno.`);
  const vars = st.models.get(ms[0]), expr = st.win.get(ms[0]).expr, args = modelArgs(expr); // vars: lo que valía cada dato donde se definió el modelo
  return compilarFem(doc, ms[0], args, vars, nombre, resolver ? ascii : s => ascii(tr(s)));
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
