// Resume un perfil de CPU de V8 (node --cpu-prof): las funciones con mas tiempo propio y, agrupado, cuanto se va en leer el texto de las
// formulas (tokenize, nombres griegos, normName, splitIdx, rangeSplit, rewriteSeries…) frente al resto.
// Uso: node tools/bench-prof.mjs <carpeta con el .cpuprofile> [n]
import fs from 'node:fs';
import path from 'node:path';

const [, , dir, top = '15'] = process.argv;
const f = fs.readdirSync(dir).filter((x) => x.endsWith('.cpuprofile')).map((x) => path.join(dir, x)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
const p = JSON.parse(fs.readFileSync(f, 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n])), self = new Map();
p.samples.forEach((id, i) => { const n = byId.get(id), c = n.callFrame, k = `${c.functionName || '(anónima)'} ${path.basename(c.url)}:${c.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + p.timeDeltas[i]); });
const tot = [...self.values()].reduce((a, b) => a + b, 0);
const READ = /^(tokenize|greekName|normName|splitIdx|rangeSplit|rewriteSeries|rewriteSums|rewriteIntegrals|matchClose|primesAt|indexOfVar|memberProp|nameToId) /;
let read = 0;
for (const [k, v] of self) if (READ.test(k)) read += v;
console.log(`total ${(tot / 1000).toFixed(0)} ms · leer el texto (tokenize y afines): ${(100 * read / tot).toFixed(1)} %`);
[...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, Number(top)).forEach(([k, v]) => console.log(`${(100 * v / tot).toFixed(1).padStart(5)} %  ${k}`));
