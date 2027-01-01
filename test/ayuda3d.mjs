// Una ventana 3D con un cilindro de 20 × 80 mm (o 0.75 × 3 in) sobre el plano superior, para las pruebas.
import { addPoint, addCon, nextId } from '../src/model.js';
import { mmuOf } from '../src/lenui.js';
import { agregaVentana3d, agregaExtrusion, nombreCuerpo } from '../src/modelo3d.js';
import { agregaCroquis } from '../src/croquis3d.js';

export function ventanaCilindro(doc, rect, ocupado) {
  const v = agregaVentana3d(doc, rect), m = doc.models3d[doc.windows3d[v].model], s = agregaCroquis(doc, m, 'superior', '0'), c = m.steps[0].doc, k = 1 / mmuOf(doc);
  const [r, alto] = doc.mmu === 25.4 ? [0.75, 3] : [20 * k, 80 * k], o = Object.keys(c.pts)[0] ?? addPoint(c, 0, 0), ci = nextId(c, 'c'); c.circles[ci] = { c: o, r };
  const ha = nextId(c, 'h'); c.hatches[ha] = { ids: [ci], kind: 'solid' }; addCon(c, { t: 'RAD', refs: [ci], v: r });
  agregaExtrusion(m, { body: nombreCuerpo(c, ha, ocupado), sketch: s, region: ha, to: String(alto) });
  return v;
}
