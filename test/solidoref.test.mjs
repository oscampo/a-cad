// Piezas con solución exacta. Acompañan al núcleo: si una deja de coincidir, el núcleo o solido.js cambió de resultado.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { resuelve, conNucleo, construye } from '../src/solido.js';
const OC = await iniciar(), pi = Math.PI, eje = [[0, 0], [1, 0]];
const cerca = (a, b, m, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${m}: ${a} y no ${b}`);
const r = (pasos, caras) => resuelve(OC, { pasos, caras, vista: false });
const circ = (r0, c = [0, 0], relleno = true) => ({ relleno, circulo: ['c', c, r0] });
const pol = (ps, relleno = true) => ({ relleno, lineas: ps.map((a, i) => ['l' + i, a, ps[(i + 1) % ps.length]]) });
const ext = (id, perfil, a, mas) => ({ id, op: 'extruir', perfil, a, ...mas }), gira = (perfil, ang) => [{ id: 's', op: 'girar', perfil, eje, ang }];
const mal = (pasos, re) => assert.throws(() => r(pasos), (e) => re.test(e.message) && !!e.paso);

{ // superficie cilíndrica: tiene área y no tiene volumen
  const s = r([ext('s', circ(20, [0, 0], false), 80)]);
  assert.equal(s.dim, 2); assert.ok(!('vol' in s)); cerca(s.area, 3200 * pi, 'superficie'); assert.equal(r([ext('s', circ(20), 80)]).dim, 3);
  assert.ok(!('vol' in r(gira(pol([[0, 0], [10, 0], [10, 4], [0, 4]], false))))); // cerrada, pero hueca: sigue siendo superficie
}
{ // tubo: relleno con agujero, y con varios
  const t = r([ext('s', { ...circ(20), huecos: [{ circulo: ['h', [0, 0], 12] }] }, 50)], { Dentro: 's.h', Tapa: 's.top' });
  cerca(t.vol, pi * (400 - 144) * 50, 'tubo'); cerca(t.caras.Dentro.area, 2 * pi * 12 * 50, 'cara interior'); cerca(t.caras.Tapa.area, pi * 256, 'corona'); assert.equal(t.sinOrigen, 0);
  const cuadro = (x, y, n) => ({ lineas: [['a' + n, [x, y], [x + 2, y]], ['b' + n, [x + 2, y], [x + 2, y + 2]], ['c' + n, [x + 2, y + 2], [x, y + 2]], ['d' + n, [x, y + 2], [x, y]]] });
  for (const h of [cuadro(3, 3, 1), { lineas: [...cuadro(3, 3, 1).lineas].reverse().map(([n, a, b]) => [n, b, a]) }]) cerca(r([ext('s', { ...pol([[0, 0], [20, 0], [20, 10], [0, 10]]), huecos: [h, { circulo: ['h', [14, 5], 1] }] }, 3)]).vol, 3 * (200 - 4 - pi), 'dos huecos, en cualquier sentido');
  mal([ext('s', { ...circ(5), huecos: [{ circulo: ['h', [9, 0], 1] }] }, 5)], /huecos/);
}
{ // giro parcial: la línea sobre el eje no barre nada, y base y tapa son las caras de inicio y final
  const R = [[0, 0], [10, 0], [10, 4], [0, 4]], F = { eje: 's.l0', der: 's.l1', arr: 's.l2', izq: 's.l3', base: 's.base', tapa: 's.top' };
  for (const ang of [undefined, 2 * pi, pi, pi / 3, -pi, 1.5 * pi]) {
    const q = ang === undefined ? 1 : Math.abs(ang) / 2 / pi, c = r(gira(pol(R), ang), F), entera = q === 1;
    cerca(c.vol, 160 * pi * q, 'volumen'); cerca(c.caras.der.area, 16 * pi * q, 'disco'); cerca(c.caras.izq.area, 16 * pi * q, 'disco'); cerca(c.caras.arr.area, 80 * pi * q, 'manto');
    assert.deepEqual(c.caras.eje, { area: 0, partes: 0 }); assert.equal(c.caras.base.partes, entera ? 0 : 1); if (!entera) { cerca(c.caras.base.area, 40, 'base'); cerca(c.caras.tapa.area, 40, 'tapa'); }
    assert.equal(c.sinOrigen, 0); cerca(Object.values(c.caras).reduce((s, x) => s + x.area, 0), c.area, 'ninguna cara contada dos veces');
  }
  // un perfil que solo toca el eje en una esquina, y uno separado con dos discos en el mismo plano
  const k = r(gira(pol([[0, 0], [10, 5], [0, 5]])), { cono: 's.l0', disco: 's.l2' }); cerca(k.vol, pi * 250 * 2 / 3, 'cono restado'); cerca(k.caras.disco.area, 25 * pi, 'su disco');
  const u = r(gira(pol([[0, 2], [6, 2], [6, 4], [3, 4], [3, 6], [6, 6], [6, 8], [0, 8]])), { a: 's.l1', b: 's.l5' }); cerca(u.caras.a.area, 12 * pi, 'corona interior'); cerca(u.caras.b.area, 28 * pi, 'corona exterior'); assert.equal(u.sinOrigen, 0);
  mal(gira(pol(R), 7), /vuelta/); mal(gira(pol(R), 0), /vuelta/); mal(gira(pol(R.map(([x, y]) => [x, y - 2]))), /cruza/); mal(gira(circ(3, [0, 1])), /cruza/);
}
{ // esfera, con un arco, y media esfera; toro, entero y en parte
  const media = { relleno: true, lineas: [['arco', [-6, 0], [6, 0], [0, 6]], ['eje', [6, 0], [-6, 0]]] };
  const e = r(gira(media), { S: 's.arco', E: 's.eje' }); cerca(e.vol, 288 * pi, 'esfera'); cerca(e.caras.S.area, 144 * pi, 'su área'); assert.equal(e.caras.E.partes, 0);
  const h = r(gira(media, pi), { S: 's.arco', B: 's.base', T: 's.top', E: 's.eje' }); cerca(h.vol, 144 * pi, 'media esfera'); cerca(h.caras.S.area, 72 * pi, 'su casquete'); cerca(h.caras.B.area + h.caras.T.area, 36 * pi, 'su corte'); assert.equal(h.caras.E.partes, 0);
  const t = r(gira(circ(2, [0, 10])), { T: 's.c' }); cerca(t.vol, 2 * pi * 10 * 4 * pi, 'toro'); cerca(t.caras.T.area, 4 * pi * pi * 20, 'su área');
  cerca(r(gira(circ(2, [0, 10]), pi / 2)).vol, pi * 10 * 2 * pi, 'codo');
  mal(gira({ relleno: true, lineas: [['a', [-3, 1], [3, 1], [0, -1]], ['b', [3, 1], [-3, 1]]] }), /cruza/); // solo el arco pasa al otro lado
}
{ // caja girada: la matriz de inercia completa sale de seis ejes, tres de ellos a 45°
  const [a, b, c, t] = [10, 20, 30, 0.5], rot = ([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)], m = a * b * c, q = Math.SQRT1_2;
  conNucleo(OC, (g) => {
    const s = construye(OC, g, { pasos: [ext('s', pol([[0, 0], [a, 0], [a, b], [0, b]].map(rot)), c)] }).get('s'), p = g(new OC.GProp_GProps()); OC.BRepGProp.VolumeProperties(s.forma, p, false, false, false);
    const I = (d) => p.MomentOfInertia(g(new OC.gp_Ax1(g(p.CentreOfMass()), g(new OC.gp_Dir(...d))))), D = [I([1, 0, 0]), I([0, 1, 0]), I([0, 0, 1])], P = [I([q, q, 0]) - (D[0] + D[1]) / 2, I([q, 0, q]) - (D[0] + D[2]) / 2, I([0, q, q]) - (D[1] + D[2]) / 2];
    const i1 = m * (b * b + c * c) / 12, i2 = m * (a * a + c * c) / 12, C = Math.cos(t), S = Math.sin(t);
    [[D[0], i1 * C * C + i2 * S * S], [D[1], i1 * S * S + i2 * C * C], [D[2], m * (a * a + b * b) / 12], [P[0], (i1 - i2) * S * C], [P[1], 0], [P[2], 0]].forEach(([x, y], i) => cerca(x / m, y / m, 'inercia ' + i, 1e-8));
  });
}
{ // dos cilindros iguales que se cruzan: lo común mide 16 r³ / 3
  const A = ext('a', circ(5), 20, { de: -20 }), B = ext('b', circ(5), 20, { de: -20, plano: { o: [0, 0, 0], x: [0, 1, 0], y: [0, 0, 1] } }), v = 40 * 25 * pi, com = 16 * 125 / 3;
  cerca(r([A, B, { id: 'x', op: 'cortar', a: 'a', b: 'b' }]).vol, com, 'común', 1e-6); cerca(r([A, B, { id: 'x', op: 'unir', a: 'a', b: 'b' }]).vol, 2 * v - com, 'unión', 1e-6); cerca(r([A, B, { id: 'x', op: 'restar', a: 'a', b: 'b' }]).vol, v - com, 'resta', 1e-6);
}
{ // volumen con superficie, y operaciones que no dejan nada: aviso, nunca un cero
  const S = ext('s', circ(5), 10), H = ext('h', circ(3, [0, 0], false), 30, { de: -10 }), G = ext('g', circ(9), 20, { de: -1 }), T = ext('t', circ(5), 20, { de: 10 }), op = (o, a, b) => [a, b, { id: 'x', op: o, a: a.id, b: b.id }];
  mal(op('unir', S, H), /unir/); mal(op('unir', H, S), /unir/); mal(op('restar', S, H), /restar/);
  const c = r(op('cortar', H, S)); assert.equal(c.dim, 2); assert.ok(!('vol' in c)); cerca(c.area, 60 * pi, 'superficie recortada'); cerca(r(op('restar', H, S)).area, 180 * pi, 'lo que queda fuera');
  mal(op('restar', S, G), /nada/); mal(op('cortar', S, T), /nada/); // solo se tocan
}
{ // un contorno que se cruza o pasa por encima de sí mismo: el núcleo le daba un volumen creíble (50 mm³ al segundo). Tocarse en un punto sí se puede (lazos3d.test.mjs)
  for (const ps of [[[0, 0], [10, 10], [0, 10], [10, 0]], [[0, 0], [10, 10], [0, 10], [8, 0]], [[0, 0], [10, 0], [10, 5], [5, -0.001], [0, 5]], [[0, 0], [9, 0], [9, 9], [0, 9], [0, 0.5], [8, 0.5], [8, 8], [1, 8]], [[0, 0], [10, 0], [5, 0]], [[0, 0], [10, 0], [10, 5], [7, 5], [7, 0], [3, 0], [3, 5], [0, 5]], [[0, 0], [10, 0], [10, 10], [5, 10], [5, 15], [5, 10], [0, 10]], [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0], [2, 1], [2, 3], [1, 2]]]) mal([ext('s', pol(ps), 5)], /se cruc|se cruza/);
  mal([ext('s', { relleno: true, lineas: [['a', [0, 0], [10, 0]], ['b', [10, 0], [10, 3]], ['c', [10, 3], [0, 3], [5, -2]], ['d', [0, 3], [0, 0]]] }, 5)], /se cruza/);
  cerca(r([ext('s', pol([[0, 0], [9, 0], [9, 9], [5, 2], [0, 9]]), 5)]).vol, 247.5, 'cóncavo, pero válido');
  for (const h of [[[18, 2], [23, 2], [23, 7], [18, 7]], [[0, 5], [4, 5], [4, 9], [0, 9]], [[2, 2], [8, 8], [2, 8], [8, 2]]]) mal([ext('s', { ...pol([[0, 0], [20, 0], [20, 20], [0, 20]]), huecos: [{ lineas: pol(h).lineas.map(([n, a, b]) => ['h' + n, a, b]) }] }, 5)], /huecos/);
}
{ // una línea sobre el eje no genera superficie; con otra al lado, sí
  const linea = (ps) => ({ lineas: ps.slice(1).map((b, i) => ['l' + i, ps[i], b]) });
  mal(gira(linea([[0, 0], [10, 0]])), /no genera/); mal(gira(linea([[0, 0], [10, 0]]), pi), /no genera/);
  cerca(r(gira(linea([[0, 0], [10, 0], [10, 3]]))).area, 9 * pi, 'solo el disco');
}
{ // arcos: el cruce con el eje se calcula exacto. Este se mete 0.05 mm, entre dos muestras de las que se usaban antes
  const R0 = 100, h = R0 - 0.05, f = 2.8125 * pi / 180, P = (a) => [R0 * Math.cos(a), h + R0 * Math.sin(a)];
  const arco = (a, m, b) => ({ relleno: true, lineas: [['arco', P(a), P(b), P(m)], ['cuerda', P(b), P(a)]] });
  mal(gira(arco(pi + f / 2, 1.5 * pi + f / 2, 2 * pi + f / 2)), /cruza el eje/); mal(gira(arco(2 * pi + f / 2, 1.5 * pi + f / 2, pi + f / 2)), /cruza el eje/); // en los dos sentidos
  assert.ok(r(gira(arco(f, pi / 2, pi - f))).vol > 0); assert.ok(r(gira(arco(pi - f, pi / 2, f))).vol > 0); // el resto de la circunferencia cruza, este arco no
}
console.log('ok  piezas de referencia');
