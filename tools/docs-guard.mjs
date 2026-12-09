// Guardián de la documentación: lo que hay que hacer tras editar docs/*.md para no romper el CI, en un solo paso.
//   node tools/docs-guard.mjs --staged   (hook pre-commit) si lo que vas a confirmar toca la documentación: regenera la ayuda
//                                        (src/help-gen, que sale de docs/) y la agrega al commit, corre las pruebas de la
//                                        documentación y, si alguna falla, cancela el commit diciendo qué hacer.
//   node tools/docs-guard.mjs --explain  (CI) solo corre las pruebas y explica los fallos (sin regenerar nada).
// NO toca el texto de docs/: solo regenera lo que se deriva de él. Si node o git no están, el hook avisa y deja pasar.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const mode = process.argv.includes('--explain') ? 'explain' : 'staged';
const run = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', shell: false });
const DOC_FILES = /^(docs\/|src\/funcref\.js$|tools\/i18n\/|src\/help-gen\/|tools\/build-help\.mjs$|tools\/md-html\.mjs$)/;
const TESTS = ['docs', 'funcref', 'refi18n', 'helpsearch', 'i18n']; // las pruebas que dependen de la documentación (unos 4 s)

// Qué hacer ante cada fallo conocido (el primero que coincide con el mensaje)
const HINTS = [
  [/src\/help-gen\/\w+\.js quedo viejo/, 'La ayuda integrada se genera desde docs/. Corre:  npm run help'],
  [/el enlace «(.+?)» apunta a «(.+?)», pero ese tema no existe/, 'Un enlace apunta a un título o un archivo que ya no existe (¿renombraste un título?). Un enlace a un título usa su nombre en minúsculas con guiones: «## Cabeza y cola» es «#cabeza-y-cola». Cambia el enlace al ancla nueva, en español y en docs/en.'],
  [/la traduccion no sigue la estructura/, 'La versión en inglés (docs/en/) no tiene la misma estructura (mismos títulos, listas, tablas) que el español. Ajusta docs/en/ al mismo orden y cantidad de títulos y viñetas.'],
  [/el español cambio y la traduccion no/, 'El español cambió y su traducción en docs/en/ lleva otro resumen. Traduce el cambio en docs/en/<archivo>.md y luego corre:  npm run help:sync   (sella el resumen; si es solo una errata que no cambia el sentido, basta con sellar).'],
  [/docs\/(en\/)?funciones\.md quedo viejo|docs\/(en\/)?07-texto-y-calculo\.md quedo viejo/, 'La referencia de funciones se genera desde src/funcref.js. Corre:  npm run docs:funciones  y luego  npm run help:sync'],
  [/sin traducir o con problemas/, 'Hay textos de las referencias sin traducir. Corre:  npm run ref:sync , traduce lo que quede vacío en tools/i18n/ref/*.tsv y corre:  npm run i18n'],
  [/faltan en src\/i18n/, 'Hay cadenas nuevas de la interfaz sin traducir. Agrégalas a tools/i18n/*.tsv y corre:  npm run i18n'],
  [/queda una marca de Markdown/, 'Quedó una marca de Markdown (### o **) sin convertir en la ayuda: revisa que el texto no tenga negritas o títulos mal cerrados.'],
  [/falta el boton/, 'Un botón de un desplegable no aparece en docs/desplegables.md (y docs/en/desplegables.md).'],
];

function failures() {
  const out = [];
  for (const t of TESTS) {
    const r = run(process.execPath, [`test/${t}.test.mjs`]);
    if (r.status === 0) continue;
    const text = `${r.stdout || ''}\n${r.stderr || ''}`;
    const msgs = [...text.matchAll(/AssertionError[^\n]*\]:\s*([^\n]+)/g)].map((m) => m[1]);
    const detail = [...text.matchAll(/^\+\s+'([^']{0,220})/gm)].map((m) => m[1]); // líneas «actual» de un deepEqual (los enlaces rotos)
    out.push({ test: t, msgs: msgs.length ? msgs : [text.split('\n').find((l) => /Error/.test(l)) || 'falló'], detail, text });
  }
  return out;
}

function explain(fails) {
  const lines = [];
  for (const f of fails) {
    lines.push(`✗ test/${f.test}.test.mjs`);
    for (const m of f.msgs) lines.push('    ' + m);
    for (const d of f.detail.slice(0, 12)) lines.push('    · ' + d);
    const seen = new Set();
    for (const [re, hint] of HINTS) if (re.test(f.text) && !seen.has(hint)) { seen.add(hint); lines.push('  → ' + hint); }
  }
  return lines.join('\n');
}

if (mode === 'explain') {
  const fails = failures();
  if (!fails.length) { console.log('La documentación y sus traducciones están al día.'); process.exit(0); }
  const msg = explain(fails);
  console.error(msg);
  if (process.env.GITHUB_STEP_SUMMARY) { import('node:fs').then(({ appendFileSync }) => appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## La documentación no está al día\n\n```\n' + msg + '\n```\n')); }
  process.exit(1);
}

// --staged
const staged = run('git', ['diff', '--cached', '--name-only']);
if (staged.error || staged.status !== 0) { console.warn('docs-guard: no pude leer lo que vas a confirmar (¿git?); no se comprobó nada.'); process.exit(0); }
const files = staged.stdout.split('\n').map((s) => s.trim()).filter(Boolean);
const touched = files.filter((f) => DOC_FILES.test(f));
if (!touched.length) process.exit(0);
console.log(`docs-guard: ${touched.length} archivo(s) de documentación en este commit; regenerando la ayuda y comprobando…`);
const gen = run(process.execPath, ['tools/build-help.mjs']);
if (gen.status !== 0) { console.error('docs-guard: «npm run help» falló:\n' + (gen.stderr || gen.stdout)); process.exit(1); }
const before = files.filter((f) => f.startsWith('src/help-gen/'));
run('git', ['add', 'src/help-gen']);
const after = run('git', ['diff', '--cached', '--name-only']).stdout.split('\n').filter((f) => f.startsWith('src/help-gen/'));
if (after.length > before.length) console.log('docs-guard: la ayuda estaba vieja; la regeneré y la agregué al commit (' + after.join(', ') + ').');
const es = touched.filter((f) => /^docs\/[^/]+\.md$/.test(f) && !/^docs\/(README|LICENSE)/.test(f));
const lonely = es.filter((f) => !files.includes('docs/en/' + f.slice(5)));
const fails = failures();
if (fails.length) {
  console.error('\ndocs-guard: el commit se canceló porque la documentación no pasa sus pruebas:\n' + explain(fails));
  console.error('\nCorrige y vuelve a confirmar. (Para saltarte la comprobación, solo si sabes por qué: git commit --no-verify)');
  process.exit(1);
}
if (lonely.length) console.log('docs-guard: aviso: cambiaste ' + lonely.join(', ') + ' pero no su traducción en docs/en/. Si el cambio altera el sentido, tradúcelo (la prueba solo comprueba que el resumen y la estructura coincidan, no el contenido).');
console.log('docs-guard: documentación al día.');
