// Worker de graficas (ver graphpool.js): evalua una formula f(x,y) en lotes de puntos con las variables que ve la grafica en su lugar de la pagina.
// Devuelve el resultado crudo de evalExpr (valor, magnitud, marca de angulo); la conversion a la unidad de la grafica la hace graphs.js, igual para todos los lotes.
import { setAngleMode, angleRad, evalExpr } from './expr.js';
import { varsAt } from './params.js';

let S = null;
self.onmessage = (ev) => {
  const m = ev.data;
  try {
    if (m.t === 'init') {
      const doc = JSON.parse(m.doc);
      setAngleMode(doc);
      const rad = m.g.angles === 'rad' ? true : m.g.angles === 'deg' ? false : angleRad();
      delete doc.graphs; // como la copia que usa graphs.js
      S = { sid: m.sid, env: { ...varsAt(doc, m.g.y + m.g.h, m.g.x).vars }, rad, field: m.field };
      self.postMessage({ id: m.id });
    } else if (m.t === 'eval') {
      if (!S || S.sid !== m.sid) throw new Error('el worker no tiene esa sesión');
      const vals = m.pts.map(([x, y]) => {
        S.env.x = { v: x, r: false }; S.env.y = { v: y, r: false };
        try { const r = evalExpr(S.field, { vars: S.env, radians: S.rad }); return { value: r.value, dim: r.dim, rad: r.rad }; } catch (e) { return { err: e.message }; }
      });
      self.postMessage({ id: m.id, vals });
    }
  } catch (e) { self.postMessage({ id: m.id, error: e.message }); }
};
