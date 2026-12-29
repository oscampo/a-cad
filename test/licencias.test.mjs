// El aviso de licencias que viaja con la app está al día con las bibliotecas instaladas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { licencias } from '../tools/licencias.mjs';

const hay = readFileSync(new URL('../public/licencias.txt', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
assert.ok(hay === licencias(), 'public/licencias.txt quedó viejo: corre «npm run licencias»');
for (const n of Object.keys(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).dependencies)) assert.ok(hay.includes(`\n${n} `), n);
assert.match(hay, /GNU LESSER GENERAL PUBLIC LICENSE/);
console.log('ok  licencias de terceros al día');
