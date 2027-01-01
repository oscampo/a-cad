import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { idMotor } from './tools/motor/instalar.mjs';

// Identificador de la compilacion: el commit corto desde el que se genera (con «+» si hay cambios sin commitear). Se ve junto a la
// version, abajo a la izquierda del dibujo, para saber exactamente que compilacion corre cada dispositivo.
const git = (cmd) => execSync(cmd, { cwd: new URL('.', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); // en la carpeta del proyecto, no en la de quien lanza vite
let build = 'dev';
try { build = git('git rev-parse --short HEAD') + (git('git status --porcelain') ? '+' : ''); } catch { /* sin git: queda «dev» */ }

// Con «--mode fem» la app lleva el motor de femsolve en motor/<id>/ (tools/motor/README.md)
const experimental = {
  resolve: { alias: { './motorocct.js': fileURLToPath(new URL('./src/motorgeonel.js', import.meta.url)) } },
  plugins: [{
    name: 'avisos-geonel',
    apply: 'build',
    writeBundle({ dir }) {
      const avisos = ['LICENSE', 'THIRD_PARTY_NOTICES'].map(n => readFileSync(new URL('./node_modules/geonel/' + n, import.meta.url), 'utf8'));
      appendFileSync(resolve(dir, 'licencias.txt'), ['','geonel 0.2.0', ...avisos].join('\n'));
    }
  }]
};
export default defineConfig(({ mode }) => ({
  ...(mode === 'geonel' ? experimental : {}),
  base: './', build: { target: 'es2022' }, define: { __BUILD__: JSON.stringify(build + (mode === 'geonel' ? ' Geonel' : '')), __PREVIEW__: JSON.stringify(process.env.PREVIEW_NAME || ''), __MOTOR__: JSON.stringify(mode === 'fem' ? idMotor() : '') } }));
