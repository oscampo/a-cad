// Arma MyLibrary/PseudoClasses.acad.lib y el dibujo de demostración en una carpeta: node tools/pseudoclasses/build.mjs [carpeta]
import { writeFileSync, mkdirSync } from 'node:fs';
import { checkLibrary } from '../../src/library.js';
import { libDoc, demoDoc, asFile } from './lib.mjs';

const out = process.argv[2] || '.';
mkdirSync(out, { recursive: true });
const L = libDoc(), problems = checkLibrary(L);
if (problems.length) { console.error('La biblioteca tiene problemas:\n- ' + problems.join('\n- ')); process.exit(1); }
writeFileSync(`${out}/PseudoClasses.acad.lib`, JSON.stringify(asFile(L)));
writeFileSync(`${out}/pseudoClasses-biblioteca.acad`, JSON.stringify(asFile(demoDoc(L))));
console.log(`PseudoClasses.acad.lib y pseudoClasses-biblioteca.acad en ${out}`);
