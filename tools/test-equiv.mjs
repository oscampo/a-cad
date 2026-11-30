// Prueba de equivalencia de la v3: corre toda la bateria (npm test) dos veces mas, una con ACAD_TOKCHECK=1 (cada lectura reutilizada se compara
// con una nueva; una diferencia es un error) y otra con ACAD_TOKCACHE=0 (sin reutilizar nada). Las dos deben pasar igual que la normal.
import { spawnSync } from 'node:child_process';

for (const [name, env] of [['verificando cada lectura reutilizada', { ACAD_TOKCHECK: '1' }], ['sin caché de lectura', { ACAD_TOKCACHE: '0' }]]) {
  const t0 = Date.now();
  const r = spawnSync(process.platform === 'win32' ? 'npm.cmd test' : 'npm test', { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], shell: true, encoding: 'utf8' });
  const ok = r.status === 0;
  console.log(`${ok ? 'ok ' : 'FALLA'} npm test ${name} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  if (!ok) { console.log((r.stdout || '').split('\n').slice(-30).join('\n'), r.stderr || ''); process.exit(1); }
}
