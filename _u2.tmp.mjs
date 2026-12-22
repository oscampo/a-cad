import fs from 'fs';
import { initSolver, solve } from './src/solver.js';
import { setAngleMode } from './src/expr.js';
await initSolver();
const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).doc; setAngleMode(src);
const P = src.pts.p38;
for (const [n, pre, x, y] of [['X panel', 1, 0, P.y], ['Y panel', 1, P.x, 0], ['Y sin escribir antes', 0, P.x, 0], ['X sin escribir antes', 0, 0, P.y], ['Y=10 panel', 1, P.x, 10], ['ambos panel', 1, 0, 0]]) {
  const d = structuredClone(src); if (pre) Object.assign(d.pts.p38, { x, y });
  const r = solve(d, [{ id: 'p38', x, y }]);
  console.log(n.padEnd(22), JSON.stringify({ ok: r.ok, st: r.status, c: r.conflicts, col: r.collapse }), r.ok ? d.pts.p38.x.toFixed(3) + ',' + d.pts.p38.y.toFixed(3) : '');
}
