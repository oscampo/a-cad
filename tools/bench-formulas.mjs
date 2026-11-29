// Banco de pruebas del motor de formulas (v3: compilar las formulas). Mide, con un dibujo cualquiera:
//   1. el recalculo completo de sus textos (lo que pasa al editar),
//   2. el costo por punto de una expresion de x e y (lo que hace una grafica de campo), y
//   3. que parte del tiempo se va en leer el texto de las formulas (tokenizar) frente a calcular.
// Uso: node tools/bench-formulas.mjs <dibujo.json> ["expresion de x e y"] [x0 x1 y0 y1]
// El dibujo no se guarda en el repositorio: se lee de donde este. Sin expresion, solo mide el recalculo.
import fs from 'node:fs';
import { setAngleMode } from '../src/expr.js';
import { textVarErrors } from '../src/params.js';
import { computeGraph } from '../src/graphs.js';
import { addText, addPoint } from '../src/model.js';

const [, , file, field, ...lim] = process.argv;
if (!file) { console.log('uso: node tools/bench-formulas.mjs <dibujo.json> ["f(x,y)"] [x0 x1 y0 y1]'); process.exit(1); }
const raw = JSON.parse(fs.readFileSync(file, 'utf8')), doc = raw.doc || raw;
setAngleMode(doc);
const med = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1];
const time = (fn, reps) => { const ts = []; for (let k = 0; k < reps; k++) { const t0 = performance.now(); fn(); ts.push(performance.now() - t0); } return med(ts); };

// 1. recalculo completo: cada vuelta con una copia nueva y una definicion distinta al final (el motor recuerda el ultimo calculo de un dibujo identico)
let nb = 0;
const fresh = () => { const d = JSON.parse(JSON.stringify(doc)); addText(d, addPoint(d, 0, -1e7), '$$zzbench:' + ++nb + '$$', {}); return d; };
const errs = textVarErrors(fresh());
const tDoc = time(() => { const d = fresh(); setAngleMode(d); textVarErrors(d); }, 5);
console.log(`recalculo del dibujo: ${tDoc.toFixed(0)} ms (mediana de 5; ${Object.keys(doc.texts || {}).length} textos, ${errs.length} errores)`);

// 2. costo por punto de la expresion: una grafica de campo con un nivel fijo y la rejilla minima (10x10), sin refinamiento util
if (field) {
  const [x0, x1, y0, y1] = lim.length === 4 ? lim.map(Number) : [-1, 1, -1, 1];
  const g = { x: 0, y: -1e6, w: 100, h: 80, series: [field + '=[1e300]'], n: 1, axes: { x1: { min: x0, max: x1 }, y1: { min: y0, max: y1 } } };
  const t = time(() => computeGraph(doc, g, null), 3);
  const pts = 6 + 100; // la prueba de costo y la rejilla minima
  console.log(`«${field}»: ${(t / pts).toFixed(2)} ms por punto (mediana de 3, ${pts} puntos)`);
}

// 3. reparto del tiempo: perfil de CPU de V8 (node --cpu-prof) si se pide con BENCH_PROF=1
if (process.env.BENCH_PROF) console.log('perfil: ejecuta con node --cpu-prof --cpu-prof-dir=<carpeta> y resume con tools/bench-prof.mjs <carpeta>');
