// El aviso de licencias que viaja con la app está al día con las bibliotecas instaladas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { licencias } from '../tools/licencias.mjs';

const hay = readFileSync(new URL('../public/licencias.txt', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
assert.ok(hay === licencias(), 'public/licencias.txt quedó viejo: corre «npm run licencias»');
for (const n of Object.keys(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).dependencies)) assert.ok(hay.includes(`\n${n} `), n);
assert.match(hay, /GNU LESSER GENERAL PUBLIC LICENSE/);
// La LGPL pide las fuentes del núcleo 3D que se distribuye, no las de otra versión (tools/nucleo/README.md)
const lee = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8')), F = lee('tools/nucleo/fuentes.json'), N = lee('package-lock.json').packages['node_modules/' + F.paquete];
assert.deepEqual([N.version, N.integrity], [F.version, F.integridad], 'El núcleo 3D cambió: actualiza tools/nucleo/fuentes.json y publica sus fuentes');
console.log('ok  licencias de terceros al día');
