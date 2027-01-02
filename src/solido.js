// De una receta a sólidos con OpenCascade. Sin DOM y sin worker: recibe el núcleo ya cargado (lo prueban test/solido.test.mjs y nucleo3dworker.js).
//
// receta = { pasos: [...], ver: 'Pieza', caras: { Tejido: 's1.l1' } }, todo en milímetros y radianes, ya sin fórmulas:
//   { id, op: 'extruir', perfil, plano, de, a }      perfil sin relleno: superficie; con relleno: volumen
//   { id, op: 'girar', perfil, plano, eje: [[x, y], [x, y]], ang }   ang: una vuelta si no está
//   { id, op: 'unir' | 'restar' | 'cortar', a: 'id', b: ['id', …], junta }  cortar: lo que tienen en común. junta: une las caras que quedan al mismo nivel
//   { id, op: 'dividir', a: 'id', b: 'id' }  la extrusión o el giro b separa la pieza en regiones, que comparten la pared, y parte las caras que toca. Si no la atraviesa, solo las caras
//   { id, op: 'recortar', a: 'id', trozos: [['s1.t1', u, v, bordes, cuántos], …], conserva }  quita esos trozos de una superficie, o deja solo esos. Ver recorta
//     Si la pieza es un sólido dividido, los trozos son sus regiones. sola: debe quedar una. Ver recortaRegiones
//   { id, op: 'juntar', a: 'id', caras: ['s1.l1', …] }  esas caras, en la misma superficie, pasan a ser una
// perfil = { relleno: true, lineas: [['l1', [x, y], [x, y]], …], puntas: ['p1', …] (donde empieza cada línea y, si no cierra, donde termina la última) } o { relleno, circulo: ['c1', [x, y], r] }. Un arco lleva un cuarto dato: un punto
// por donde pasa. Un relleno puede traer huecos: [otro perfil, …]. Un paso puede barrer varios a la vez: los demás van en mas: [otro perfil, …]
// plano = { o: [x, y, z], x: [..], y: [..] }: un origen y dos direcciones perpendiculares de largo 1
//
// El número de una cara cambia al rehacer el sólido. Por eso cada una lleva de dónde salió: «s1.l1» es la que barre la línea l1 en el paso s1,
// «s1.base» y «s1.top» son las de los extremos. Una booleana dice en qué quedó cada cara (Modified, IsDeleted) y la procedencia pasa a esas.
// Al dividir, el trozo de cara que queda dentro del perfil (o a la izquierda, si es una línea abierta) es una cara nueva, «s6.s2-l1», y el otro sigue siendo «s2.l1». Las
// regiones son «s6.R1», adentro, y «s6.R2», afuera. Si se vuelven a dividir, un sólido pertenece a una de cada división.
// Una arista se llama por las dos caras que la comparten, «s1.base|s1.l1», o por el punto del perfil que la barre, «s1.p3»: dos líneas pueden tocarse en
// los dos extremos, y el extremo de una superficie tiene una sola cara. Así la identifica quien la use, también al pasar la pieza a otro programa.
import { lazosDe } from './lazos.js';
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Los tres planos, con y hacia arriba: el frontal es la hoja 2D. Cada uno se mira desde el lado positivo de su eje, hacia donde crece una extrusión
export const PLANOS = { frontal: { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0] }, superior: { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, -1] }, lateral: { o: [0, 0, 0], x: [0, 0, -1], y: [0, 1, 0] } };
// El nombre del plano al que es paralelo uno guardado, o null
export const baseDe = (plano) => Object.keys(PLANOS).find((b) => String(PLANOS[b].x) === String(plano.x) && String(PLANOS[b].y) === String(plano.y)) ?? null;
const HASH = 2147483647;
const VUELTA = 2 * Math.PI, MIN = 1e-7;

// A qué distancia con signo del eje quedan los puntos del perfil: si hay de los dos lados, el sólido se metería en sí mismo
export function lados(perfil, [a, b]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = (p) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l;
  if (perfil.circulo) { const [, c, r] = perfil.circulo; return [d(c) - r, d(c) + r]; }
  return perfil.lineas.flatMap(([, p, q, m]) => [d(p), d(q), ...(m ? topesDeArco(p, m, q, [(a[1] - b[1]) / l, (b[0] - a[0]) / l]).map(d) : [])]);
}
// Los perfiles que barre un paso
export const perfilesDe = ({ mas = [], ...p }) => [p, ...mas];
const fueraDelEje = ([A, B], [u, v]) => Math.abs((B[0] - A[0]) * (v - A[1]) - (B[1] - A[1]) * (u - A[0])) / Math.hypot(B[0] - A[0], B[1] - A[1]) > MIN;
// Los puntos más lejanos, en la dirección n y en la contraria, del arco que va de p a q pasando por m. Solo cuentan los que están en el arco
function topesDeArco(p, m, q, n) {
  const A = m[0] - p[0], B = m[1] - p[1], C = q[0] - p[0], D = q[1] - p[1], k = 2 * (A * D - B * C);
  if (Math.abs(k) < 1e-12) return [m];
  const u = (D * (A * A + B * B) - B * (C * C + D * D)) / k, v = (A * (C * C + D * D) - C * (A * A + B * B)) / k, r = Math.hypot(u, v), c = [p[0] + u, p[1] + v];
  const pos = (x) => ((x % VUELTA) + VUELTA) % VUELTA, desde = Math.atan2(-v, -u), t = (z) => pos(Math.atan2(z[1] - c[1], z[0] - c[0]) - desde), w = t(q), alReves = t(m) > w; // al revés: el arco va en el otro sentido
  return [1, -1].map((s) => [c[0] + s * r * n[0], c[1] + s * r * n[1]]).filter((z) => (t(z) >= w) === alReves);
}

// Lo que crea el núcleo vive en la memoria de WebAssembly: no la limpia el navegador. Todo pasa por «g» y se suelta junto al terminar.
export function conNucleo(OC, haz) {
  const vivos = [], g = (x) => { if (x?.delete) vivos.push(x); return x; };
  try { return haz(g); } finally { for (const x of vivos.reverse()) if (!x.isDeleted?.()) x.delete(); }
}

// Las partes de una forma, de un tipo: 'FACE', 'EDGE', 'VERTEX'. Una que comparten dos sale dos veces
const partes = (OC, g) => (s, tipo) => { const T = OC.TopAbs_ShapeEnum, out = [], e = g(new OC.TopExp_Explorer(s, T['TopAbs_' + tipo], T.TopAbs_SHAPE)); for (; e.More(); e.Next()) out.push(g(e.Current())); return out; };

export function construye(OC, g, receta) {
  const sub = partes(OC, g);
  const P = (p) => g(new OC.gp_Pnt(...p)), D = (d) => g(new OC.gp_Dir(...d));
  const lista = (l) => { g(l); const c = g(new OC.NCollection_List_TopoDS_Shape(l)), out = []; while (c.Size() > 0) { out.push(g(c.First())); c.RemoveFirst(); } return out; };
  const clave = (s) => OC.ReplicadShapeHasher.HashCode(s, HASH);
  const caras = (s) => { const out = [], e = g(new OC.TopExp_Explorer(s, OC.TopAbs_ShapeEnum.TopAbs_FACE, OC.TopAbs_ShapeEnum.TopAbs_SHAPE)), ya = new Map(); for (; e.More(); e.Next()) { const f = g(e.Current()), k = clave(f); if (ya.get(k)?.some((x) => x.IsSame(f))) continue; ya.set(k, [...(ya.get(k) ?? []), f]); out.push(f); } return out; };
  const tiene = (s, t) => { const e = g(new OC.TopExp_Explorer(s, OC.TopAbs_ShapeEnum['TopAbs_' + t], OC.TopAbs_ShapeEnum.TopAbs_SHAPE)); return e.More(); };
  // OpenCascade arma sin quejarse un perfil que se cruza, y hasta le da un volumen creíble
  const sano = (s) => g(new OC.BRepCheck_Analyzer(s, true, false, false)).IsValid();
  // [cara, procedencia] sueltas -> las caras del sólido, cada una con todas sus procedencias
  const reune = (forma, pares) => {
    const cs = caras(forma).map((f) => ({ f, de: new Set() })), por = new Map();
    for (const c of cs) { const k = clave(c.f); por.set(k, [...(por.get(k) ?? []), c]); }
    for (const [f, de] of pares) for (const c of por.get(clave(f)) ?? []) if (c.f.IsSame(f)) for (const q of de) c.de.add(q);
    return { forma, caras: cs };
  };
  const cuerpos = new Map();
  const dame = (id) => cuerpos.get(id) ?? (() => { throw Error(`El paso «${id}» no existe o va después.`); })();

  // Un contorno que se toca en un punto da varios cuerpos que se tocan ahí, y es un solo paso. sueltos: al operar van uno por uno, porque un cuerpo que se toca a sí mismo no sirve
  function barre(p) {
    if (p.todo) { // atraviesa toda esa pieza, hacia los dos lados: se mide cuánto ocupa en la dirección de la extrusión
      const { o, x, y } = p.plano, n = cruz(x, y), b = g(new OC.Bnd_Box()); OC.BRepBndLib.Add(dame(p.todo).forma, b, false); const q = [b.CornerMin(), b.CornerMax()].map((c) => { g(c); return [c.X(), c.Y(), c.Z()]; });
      const h = Array.from({ length: 8 }, (_, i) => [0, 1, 2].reduce((s, j) => s + (q[(i >> j) & 1][j] - o[j]) * n[j], 0)), m = 1 + 0.05 * Math.hypot(...q[0].map((c, j) => q[1][j] - c)); return barre({ ...p, todo: null, de: Math.min(...h) - m, a: Math.max(...h) + m });
    }
    if (p.perfil.mas?.length) { // varios perfiles: los que se tocan o se enciman quedan en una sola pieza
      const rs = perfilesDe(p.perfil).map((q) => barre({ ...p, perfil: q })), de3 = rs[0].dim === 3, cuantos = (s) => sub(s, 'SOLID').length, suma = rs.reduce((s, r) => s + cuantos(r.forma), 0);
      const r = opera({ op: 'unir', junta: true, sueltas: true }, rs[0], rs.slice(1)); if (!de3 || cuantos(r.forma) < suma) return { ...r, paso: p };
      return { ...compuesto(rs), paso: p };
    }
    const ps = lazosDe(p.perfil); if (!ps) return barreUno(p);
    return { ...compuesto(ps.map((q) => barreUno({ ...p, perfil: q }))), paso: p };
  }
  function compuesto(rs) {
    const b = g(new OC.TopoDS_Builder()), c = g(new OC.TopoDS_Compound()); b.MakeCompound(c); for (const r of rs) b.Add(c, r.forma);
    return { dim: rs[0].dim, sueltos: rs.flatMap((r) => r.sueltos ?? [r.forma]), marcas: rs.flatMap((r) => r.marcas), ...reune(c, rs.flatMap((r) => r.caras.map(({ f, de }) => [f, [...de]]))) };
  }
  const pon = (l, c) => { for (const s of c.sueltos ?? [c.forma]) g(l.Append(s)); };
  function barreUno(p) {
    const { o, x, y } = p.plano ?? PLANOS.frontal, n = cruz(x, y), de = p.op === 'extruir' ? p.de ?? 0 : 0;
    const en = ([u, v]) => o.map((c, i) => c + u * x[i] + v * y[i] + de * n[i]);
    const ang = p.op === 'girar' && Math.abs(Math.abs(p.ang ?? VUELTA) - VUELTA) > 1e-9 ? p.ang : null; // null: la vuelta completa
    if (ang != null && !(Math.abs(ang) > MIN && Math.abs(ang) < VUELTA)) throw Error('El ángulo de giro debe ser distinto de cero y de una vuelta como máximo.');
    if (p.op === 'girar') {
      if (!(Math.hypot(p.eje[1][0] - p.eje[0][0], p.eje[1][1] - p.eje[0][1]) > MIN)) throw Error('El eje de giro necesita dos puntos distintos.');
      const d = lados(p.perfil, p.eje); if (Math.min(...d) < -MIN && Math.max(...d) > MIN) throw Error('El perfil cruza el eje de giro.');
    }
    const bordes = [];
    function cadena(perfil) {
      const w = g(new OC.BRepBuilderAPI_MakeWire());
      const pon = (nombre, mk, medio) => { g(mk); if (!mk.IsDone()) throw Error(`«${nombre}» no se pudo construir.`); w.Add(g(mk.Edge())); if (!w.IsDone()) throw Error('Las líneas del perfil no forman una cadena.'); bordes.push([nombre, g(w.Edge()), medio]); };
      if (perfil.circulo) {
        const [nombre, c, r] = perfil.circulo;
        if (!(r > 0)) throw Error(`El radio de «${nombre}» debe ser mayor que cero.`);
        pon(nombre, new OC.BRepBuilderAPI_MakeEdge(g(new OC.gp_Circ(g(new OC.gp_Ax2(P(en(c)), D(n), D(x))), r))));
      } else for (const [nombre, a, b, m] of perfil.lineas) {
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= MIN) continue; // una línea que se cerró no barre nada
        pon(nombre, m ? new OC.BRepBuilderAPI_MakeEdge(g(g(new OC.GC_MakeArcOfCircle(P(en(a)), P(en(m)), P(en(b)))).Value())) : new OC.BRepBuilderAPI_MakeEdge(P(en(a)), P(en(b))), m ?? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      }
      if (!w.IsDone()) throw Error('Las líneas del perfil no forman una cadena.');
      return g(w.Wire());
    }
    let base = cadena(p.perfil);
    if (p.perfil.relleno) {
      const mf = g(new OC.BRepBuilderAPI_MakeFace(base, true)); if (!mf.IsDone() || !base.Closed()) throw Error('El relleno necesita un contorno cerrado, que no se cruce ni se toque.');
      if (!sano(g(mf.Face()))) throw Error('El contorno del relleno se cruza o se toca a sí mismo.');
      for (const h of p.perfil.huecos ?? []) mf.Add(cadena(h));
      base = g(mf.Face());
      if (p.perfil.huecos?.length) { const fx = g(new OC.ShapeFix_Face(base)); fx.FixOrientation(); base = g(fx.Face()); if (!sano(base)) throw Error('Los huecos deben quedar dentro del relleno, sin tocarse.'); }
    }
    let mk;
    if (p.op === 'extruir') {
      const h = p.a - de; if (!(Math.abs(h) > MIN)) throw Error('La altura de la extrusión no puede ser cero.');
      mk = g(new OC.BRepPrimAPI_MakePrism(base, g(new OC.gp_Vec(...n.map((c) => c * h))), false, true));
    } else {
      const [a, b] = p.eje.map(en), ax = g(new OC.gp_Ax1(P(a), D(b.map((c, i) => c - a[i]))));
      mk = ang == null ? g(new OC.BRepPrimAPI_MakeRevol(base, ax, false)) : g(new OC.BRepPrimAPI_MakeRevol(base, ax, ang, false));
    }
    if (!mk.IsDone()) throw Error('No se pudo construir el sólido de este paso.');
    const pares = [], mudas = [];
    if (p.perfil.relleno && (p.op === 'extruir' || ang != null)) pares.push([g(mk.FirstShape()), [`${p.id}.base`]], [g(mk.LastShape()), [`${p.id}.top`]]);
    for (const [nombre, e, medio] of bordes) { const fs = lista(mk.Generated(e)); for (const f of fs) pares.push([f, [`${p.id}.${nombre}`]]); if (!fs.length && medio) mudas.push([nombre, medio]); }
    // Solo en una vuelta completa el núcleo calla de qué línea sale cada disco plano. El punto medio de la línea está en la cara que ella barre y
    // en ninguna otra. Una línea sobre el eje no barre nada: no se busca.
    if (p.op === 'girar' && ang == null) {
      const fuera = (q) => fueraDelEje(p.eje, q);
      const libres = caras(g(mk.Shape())).filter((f) => !pares.some(([q]) => q.IsSame(f)));
      for (const [nombre, medio] of mudas) if (fuera(medio)) {
        const v = g(g(new OC.BRepBuilderAPI_MakeVertex(P(en(medio)))).Vertex()), tocan = libres.filter((f) => { const d = g(new OC.BRepExtrema_DistShapeShape(v, f)); return d.IsDone() && d.Value() < 1e-6; });
        if (tocan.length !== 1) throw Error(`No se pudo saber qué cara sale de «${nombre}».`);
        pares.push([tocan[0], [`${p.id}.${nombre}`]]);
      }
    }
    const marcas = [], orden = (...ids) => ids.map((i) => `${p.id}.${i}`).sort().join('|');
    const vs = sub(base, 'VERTEX').map((v) => { const q = g(OC.BRep_Tool.Pnt(g(OC.TopoDS.Vertex(v)))); return [v, [q.X(), q.Y(), q.Z()]]; });
    for (const { lineas = [], puntas = [] } of [p.perfil, ...(p.perfil.relleno ? p.perfil.huecos ?? [] : [])]) puntas.forEach((n, i) => {
      if (!n) return; // el punto donde se toca no es de ninguna esquina
      const c = en(lineas[i]?.[1] ?? lineas.at(-1)[2]), v = vs.find(([, q]) => Math.hypot(...q.map((x, j) => x - c[j])) < 1e-6); if (!v) return;
      for (const e of lista(mk.Generated(v[0]))) marcas.push([e, `${p.id}.${n}`]);
    });
    if (!p.perfil.relleno && (p.op === 'extruir' || ang != null)) for (const [nombre, e, medio] of bordes) if (p.op === 'extruir' || !medio || fueraDelEje(p.eje, medio)) marcas.push([g(mk.FirstShape(e)), orden('base', nombre)], [g(mk.LastShape(e)), orden('top', nombre)]);
    const dim = p.perfil.relleno ? 3 : 2, forma = g(mk.Shape());
    if (!tiene(forma, dim === 3 ? 'SOLID' : 'FACE')) throw Error('El perfil está sobre el eje de giro y no genera nada.');
    if (!sano(forma)) throw Error('Este paso da una pieza que se cruza o se toca a sí misma.');
    return { dim, marcas, paso: p, ...reune(forma, pares) };
  }

  const booleana = (p) => opera(p, dame(p.a), [p.b].flat().map(dame));
  function opera(p, A, Bs) { // sueltas: pueden quedar separadas
    // Un volumen y una superficie no se unen, y a un volumen no se le quita una superficie
    if (p.op === 'unir' && Bs.some((b) => b.dim !== A.dim)) throw Error('No se puede unir un volumen con una superficie.');
    if (p.op === 'restar' && Bs.some((b) => b.dim < A.dim)) throw Error('A un volumen no se le puede restar una superficie.');
    const dim = p.op === 'cortar' ? Math.min(A.dim, ...Bs.map((b) => b.dim)) : A.dim;
    const op = g(new OC[{ unir: 'BRepAlgoAPI_Fuse', restar: 'BRepAlgoAPI_Cut', cortar: 'BRepAlgoAPI_Common' }[p.op]]());
    const la = g(new OC.NCollection_List_TopoDS_Shape()), lb = g(new OC.NCollection_List_TopoDS_Shape());
    pon(la, A); for (const b of Bs) pon(lb, b);
    op.SetArguments(la); op.SetTools(lb); op.SetNonDestructive(true); // los cuerpos de antes siguen existiendo
    op.Build(g(new OC.Message_ProgressRange()));
    if (op.HasErrors()) throw Error('La operación entre estos cuerpos falló.');
    const forma = g(op.Shape());
    if (!tiene(forma, dim === 3 ? 'SOLID' : 'FACE')) throw Error('Esta operación no deja nada.'); // un cero pasaría por un resultado
    if (!sano(forma)) throw Error('El resultado de esta operación no es una pieza válida.');
    // Una operación que no cambia nada casi siempre es una extrusión hacia el otro lado: pasaría por un resultado
    if (p.op === 'restar') { const mide = (s) => (dim === 3 ? volumen : area)(OC, g, s), v = mide(A.forma); if (v - mide(forma) < 1e-9 * v) throw Error('Esta operación no le quita nada a la pieza. Revisa hacia qué lado va.'); }
    const trozos = (s) => sub(s, 'SOLID').length;
    if (p.op === 'unir' && !p.sueltas && dim === 3 && trozos(forma) >= trozos(A.forma) + Bs.reduce((s, b) => s + trozos(b.forma), 0)) throw Error('Esta operación no toca la pieza. Revisa hacia qué lado va.');
    const queda = (s) => { const m = lista(op.Modified(s)); return m.length ? m : op.IsDeleted(s) ? [] : [s]; };
    // viene: de qué cara de cada cuerpo sale, [cuerpo, cara]
    const pares = [A, ...Bs].flatMap((c, i) => c.caras.flatMap(({ f, de }, j) => queda(f).map((q) => [q, de, `${i} ${j}`])));
    const marcas = [A, ...Bs].flatMap((c) => c.marcas).flatMap(([e, n]) => queda(e).map((q) => [q, n])), r = { dim, marcas, ...reune(forma, pares) };
    return (p.junta && juntas(r, pares)) || r;
  }
  // Unas superficies que encierran un volumen, como sólido. Cada arista debe estar en dos caras
  function macizo(c) {
    const cose = g(new OC.BRepBuilderAPI_Sewing(1e-4, true, true, true, false)); for (const { f } of c.caras) cose.Add(f); cose.Perform(g(new OC.Message_ProgressRange()));
    const libres = cose.NbFreeEdges(), s = g(cose.SewedShape()), cs = libres ? [] : sub(s, 'SHELL'); if (libres) throw Error(libres === 1 ? 'Para un sólido, las superficies deben cerrar del todo: queda un borde abierto.' : `Para un sólido, las superficies deben cerrar del todo: quedan ${libres} bordes abiertos.`);
    if (cs.length !== 1) throw Error('Para un sólido, las superficies deben formar un solo cuerpo cerrado.');
    let forma = g(g(new OC.BRepBuilderAPI_MakeSolid(g(OC.TopoDS.Shell(cs[0])))).Solid()); if (volumen(OC, g, forma) < 0) forma = g(forma.Reversed()); if (!sano(forma) || !(volumen(OC, g, forma) > 1e-9)) throw Error('El resultado de esta operación no es una pieza válida.');
    const de = (x) => (cose.IsModifiedSubShape(x) ? g(cose.ModifiedSubShape(x)) : x); return { dim: 3, marcas: c.marcas.map(([e, n]) => [de(e), n]), ...reune(forma, c.caras.map(({ f, de: d }) => [de(f), d])) };
  }

  // Quita trozos de unas superficies que se cruzan o están divididas. Varios trozos de una cara se llaman igual: cada uno se reconoce por los bordes que lo rodean. Si varios tienen los mismos
  // (cuántos), por un punto suyo, [cara, u, v], donde u y v van de 0 a 1 en la cara entera, antes de partirla. Así sigue a las medidas. Si cambian los que hay, avisa en vez de adivinar.
  // mira: no quita nada y devuelve los trozos, [cara, u, v, bordes, cuántos, si sobresale, si ya estaba elegido]
  // Las regiones de un sólido dividido: quita las elegidas, o deja solo esas. Una región se reconoce por de qué lado de cada división está: ['s4.R1,s6.R2', [centro, de 0 a 1 en la
  // caja de la pieza], 0, sus caras, cuántas hay con ese nombre]. Si hay varias, por sus caras, y si tampoco, por su centro
  function recortaRegiones(p, A) {
    const no = (m) => { throw Error(m); }, rs = A.regiones; if (!rs) no('Este sólido es de una sola región. Divídelo primero con «Dividir 3D…».');
    const b = g(new OC.Bnd_Box()); OC.BRepBndLib.Add(A.forma, b, false); const xyz = (q) => { g(q); return [q.X(), q.Y(), q.Z()]; }, m = xyz(b.CornerMin()), M = xyz(b.CornerMax());
    const son = rs.map((r) => { const fs = sub(r.f, 'FACE'), q = g(new OC.GProp_GProps()); OC.BRepGProp.VolumeProperties(r.f, q, false, false, false); return { fs, id: [...r.de].sort().join(), caras: A.caras.filter((c) => fs.some((f) => f.IsSame(c.f))).map((c) => [...c.de][0]).sort().join(), c: xyz(q.CentreOfMass()).map((x, i) => +((x - m[i]) / (M[i] - m[i])).toFixed(6)) }; });
    const cual = (t) => { let l = son.filter((x) => x.id === t[0]); if (l.length !== (t[4] ?? 1)) return undefined; if (l.length > 1) l = l.filter((x) => x.caras === t[3]); const d = (x) => Math.hypot(...x.c.map((q, i) => q - t[1][i])); return l.length ? son.indexOf(l.reduce((a, x) => (d(x) < d(a) ? x : a))) : undefined; };
    const ids = (p.trozos ?? []).map(cual);
    if (p.mira) return { ...A, trozos: A.caras.map((c) => son.flatMap((x, i) => (x.fs.some((f) => f.IsSame(c.f)) ? [[x.id, x.c, 0, x.caras, son.filter((y) => y.id === x.id).length, false, ids.includes(i)]] : []))) };
    if (ids.includes(undefined) || new Set(ids).size !== ids.length) no('Las regiones de este recorte cambiaron. Edítalo y elígelas otra vez.');
    const van = rs.filter((_, i) => ids.includes(i) === !!p.conserva); if (!van.length) no('Este recorte no deja nada.');
    if (p.sola && van.length > 1) no('Este recorte dejaba una sola región y ahora quedan varias. Edítalo y elígelas otra vez.');
    const t = g(new OC.TopoDS_Builder()), c = g(new OC.TopoDS_Compound()); if (van.length > 1) { t.MakeCompound(c); for (const r of van) t.Add(c, r.f); } const forma = van.length > 1 ? c : van[0].f; if (!sano(forma)) no('El resultado de esta operación no es una pieza válida.');
    const fs = sub(forma, 'FACE'); return { dim: 3, marcas: [...A.marcas], ...reune(forma, A.caras.filter((x) => fs.some((f) => f.IsSame(x.f))).map((x) => [x.f, [...x.de]])), ...(van.length > 1 ? { regiones: van } : {}) };
  }
  function recorta(p) {
    const A = dame(p.a), no = (m) => { throw Error(m); }; if (A.dim === 3) return recortaRegiones(p, A);
    const entera = (id) => { for (let m; (m = /^[^.]+\.(s\d+)-(.+)$/.exec(id));) id = `${m[1]}.${m[2]}`; return id; }, son = A.caras.map((c) => entera([...c.de][0])), vistas = new Map();
    const cara = (id) => { if (!vistas.has(id)) { const f = cuerpos.get(id.split('.')[0])?.caras.find((c) => c.de.has(id))?.f; if (f) { const s = g(new OC.BRepAdaptor_Surface(g(OC.TopoDS.Face(f)), true)); vistas.set(id, { s, f, u: [s.FirstUParameter(), s.LastUParameter()], v: [s.FirstVParameter(), s.LastVParameter()] }); } } return vistas.get(id); };
    const punto = ([id, u, v]) => { const q = cara(id); if (!q) return null; const x = g(q.s.Value(q.u[0] + u * (q.u[1] - q.u[0]), q.v[0] + v * (q.v[1] - q.v[0]))); return g(g(new OC.BRepBuilderAPI_MakeVertex(x)).Vertex()); };
    const cual = (t) => { const iguales = [...son.keys()].filter((i) => son[i] === t[0] && bordes[i] === t[3]); if (iguales.length !== (t[4] ?? 1)) return undefined; if (iguales.length === 1) return iguales[0]; const x = punto(t); let m = null; if (x) iguales.forEach((i) => { const c = A.caras[i]; const d = g(new OC.BRepExtrema_DistShapeShape(x, c.f)); if (d.IsDone() && d.Value() < (m?.d ?? 1e-5)) m = { d: d.Value(), i }; }); return m?.i; };
    const m = new Map(), usos = []; // usos: cada arista, con las caras que la tienen
    A.caras.forEach((c, i) => { for (const e of sub(c.f, 'EDGE')) { const k = clave(e), l = m.get(k) ?? []; let a = l.find((x) => x.e.IsSame(e)); if (!a) { a = { e, en: [], L: largoDe(e) }; m.set(k, [...l, a]); usos.push(a); } a.en.push(i); } });
    const nombre = (a) => A.marcas.find(([x]) => x.IsSame(a.e))?.[1] ?? [...new Set(a.en.map((i) => [...A.caras[i].de][0]))].sort().join('|'), lados = son.map(() => new Set()); for (const a of usos) if (a.L > MIN) { const n = nombre(a); for (const i of a.en) lados[i].add(n); }
    const bordes = lados.map((s) => [...s].sort().join(',')), ids = (p.trozos ?? []).map(cual);
    if (p.mira) {
      const quedan = new Set(son.keys()); for (let hay = true; hay;) { hay = false; for (const a of usos) if (a.L > MIN) { const q = a.en.filter((i) => quedan.has(i)); if (q.length === 1) { quedan.delete(q[0]); hay = true; } } } // lo que sobresale: con un borde libre, y lo que queda libre al quitarlo
      const R = (x) => +x.toFixed(6);
      return { ...A, trozos: A.caras.map((c, i) => { const q = cara(son[i]); if (!q) no('No se pudo saber de qué superficie es un trozo.'); const s = g(new OC.GeomAPI_ProjectPointOnSurf(P(puntoDe(c.f).c), g(OC.BRep_Tool.Surface(g(OC.TopoDS.Face(q.f)))), OC.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad)); if (!s.NbPoints()) no('No se pudo saber de qué superficie es un trozo.'); const { U, V } = s.LowerDistanceParameters(0, 0); return [son[i], R((U - q.u[0]) / (q.u[1] - q.u[0])), R((V - q.v[0]) / (q.v[1] - q.v[0])), bordes[i], son.filter((x, j) => x === son[i] && bordes[j] === bordes[i]).length, !quedan.has(i), ids.includes(i)]; }) };
    }
    if (ids.includes(undefined) || new Set(ids).size !== ids.length) no('Los trozos de este recorte cambiaron. Edítalo y elígelos otra vez.');
    const van = A.caras.filter((_, i) => ids.includes(i) === !!p.conserva); if (!van.length) no('Este recorte no deja nada.');
    const b = g(new OC.TopoDS_Builder()), c = g(new OC.TopoDS_Compound()); b.MakeCompound(c); for (const { f } of van) b.Add(c, f); if (!sano(c)) no('El resultado de esta operación no es una pieza válida.');
    // un borde que hizo el corte conserva su nombre, el de las dos caras, aunque una ya no esté
    const marcas = [...A.marcas], ya = (e) => A.marcas.some(([x]) => x.IsSame(e)); for (const a of usos) if (a.en.some((i) => ids.includes(i) !== !!p.conserva) && a.en.length > 1 && !ya(a.e)) marcas.push([a.e, nombre(a)]);
    return { dim: 2, marcas, ...reune(c, van.map(({ f, de }) => [f, [...de]])) };
  }

  // Parte A con los elementos de T, sin quitar ni agregar nada
  function parte(A, T) {
    const op = g(new OC.BRepAlgoAPI_Splitter()), la = g(new OC.NCollection_List_TopoDS_Shape()), lb = g(new OC.NCollection_List_TopoDS_Shape()); pon(la, A); pon(lb, T);
    op.SetArguments(la); op.SetTools(lb); op.SetNonDestructive(true); op.Build(g(new OC.Message_ProgressRange())); if (op.HasErrors()) throw Error('La operación entre estos cuerpos falló.');
    const forma = g(op.Shape()), fs = sub(forma, 'FACE'); return { op, forma, fs, veces: (f) => fs.filter((q) => q.IsSame(f)).length, queda: (s) => { const m = lista(op.Modified(s)); return m.length ? m : op.IsDeleted(s) ? [] : [s]; } };
  }
  // Un punto de una cara y su normal, lejos del borde: el centro de su triángulo más grande
  function puntoDe(f) {
    const L = Math.sqrt(area(OC, g, f)), m = g(OC.ReplicadMeshExtractor.extract(f, L * 1e-5, 0.1, false)), b = OC.wasmMemory.buffer, v = new Float32Array(b, m.getVerticesPtr(), m.getVerticesSize()), t = new Uint32Array(b, m.getTrianglesPtr(), m.getTrianglesSize()); let mejor = null;
    for (let i = 0; i < t.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => v[3 * t[i + k] + j])), n = cruz(B.map((x, j) => x - A[j]), C.map((x, j) => x - A[j])), s = Math.hypot(...n); if (!(s <= mejor?.s)) mejor = { s, c: A.map((x, j) => (x + B[j] + C[j]) / 3), n: n.map((x) => x / s) }; }
    return { ...mejor, L };
  }
  // ¿Un punto está dentro de lo que barre una extrusión o un giro? Con una línea abierta: ¿está a su izquierda?
  function dentroDe({ op, perfil, plano: { o, x, y }, de = 0, a, eje, ang }) {
    if (perfil.mas) { const fs = perfilesDe(perfil).map((q) => dentroDe({ op, perfil: q, plano: { o, x, y }, de, a, eje, ang })); return (p) => fs.some((f) => f(p)); }
    const n = cruz(x, y), pinta = (q) => (q.circulo ? Array.from({ length: 720 }, (_, i) => [q.circulo[1][0] + q.circulo[2] * Math.cos(i * VUELTA / 720), q.circulo[1][1] + q.circulo[2] * Math.sin(i * VUELTA / 720)]) : q.lineas.flatMap(([, p, r, m]) => (m ? enArco(p, m, r) : [p])).concat(q.lineas[0] && !cierra(q) ? [q.lineas.at(-1)[2]] : []));
    const lazos = [perfil, ...(perfil.huecos ?? [])].map((q) => ({ p: pinta(q), c: cierra(q) })), e = 1e-4 * Math.abs(a - de);
    const en = (l, u, v) => { let s = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > v !== l[j][1] > v && u < (l[j][0] - l[i][0]) * (v - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) s = !s; return s; };
    const giro = op === 'girar' && (() => { const [A, B] = eje, L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], d = lados(perfil, eje), s = Math.max(...d) > -Math.min(...d) ? 1 : -1; return { A, t, r: [-s * t[1], s * t[0]], s, w: Math.abs(Math.abs(ang ?? VUELTA) - VUELTA) > 1e-9 ? ang : null }; })(); // r: del eje hacia el perfil
    return (p) => {
      const d = p.map((q, i) => q - o[i]); let [u, v, w] = [x, y, n].map((k) => k.reduce((s, q, i) => s + q * d[i], 0));
      if (giro) { // el punto, devuelto al plano del perfil
        const { A, t, r, s } = giro, h = (u - A[0]) * t[0] + (v - A[1]) * t[1], c = (u - A[0]) * r[0] + (v - A[1]) * r[1], R = Math.hypot(c, w), g = (((Math.atan2(s * w, c) * Math.sign(giro.w ?? 1)) % VUELTA) + VUELTA) % VUELTA;
        if (perfil.relleno && giro.w != null && g > Math.abs(giro.w) + 1e-4 && g < VUELTA - 1e-4) return false;
        u = A[0] + h * t[0] + R * r[0]; v = A[1] + h * t[1] + R * r[1];
      } else if (perfil.relleno && (w < Math.min(de, a) - e || w > Math.max(de, a) + e)) return false;
      if (lazos[0].c) return lazos.reduce((s, l) => s !== en(l.p, u, v), false);
      const l = lazos[0].p; let m = Infinity, izq = false;
      for (let i = 1; i < l.length; i++) { const [A, B] = [l[i - 1], l[i]], X = B[0] - A[0], Y = B[1] - A[1], t = Math.max(0, Math.min(1, ((u - A[0]) * X + (v - A[1]) * Y) / (X * X + Y * Y))), q = Math.hypot(u - A[0] - t * X, v - A[1] - t * Y), lado = X * (v - A[1]) - Y * (u - A[0]);
        if (q < m - 1e-9 || (Math.abs(q - m) <= 1e-9 && Math.abs(lado) / Math.hypot(X, Y) > izq.k)) { m = q; izq = { k: Math.abs(lado) / Math.hypot(X, Y), si: lado > 0 }; } } // en un vértice manda el tramo que lo ve más de frente
      return izq.si;
    };
  }
  const cierra = (q) => !!q.circulo || Math.hypot(q.lineas[0][1][0] - q.lineas.at(-1)[2][0], q.lineas[0][1][1] - q.lineas.at(-1)[2][1]) < 1e-5;
  function enArco(p, m, q) { // en tramos, sin el último punto
    const A = m[0] - p[0], B = m[1] - p[1], C = q[0] - p[0], D = q[1] - p[1], k = 2 * (A * D - B * C); if (Math.abs(k) < 1e-12) return [p];
    const c = [p[0] + (D * (A * A + B * B) - B * (C * C + D * D)) / k, p[1] + (A * (C * C + D * D) - C * (A * A + B * B)) / k], r = Math.hypot(p[0] - c[0], p[1] - c[1]), an = ([u, v]) => Math.atan2(v - c[1], u - c[0]), pos = (t) => ((t % VUELTA) + VUELTA) % VUELTA;
    const a0 = an(p), w = pos(an(q) - a0), giro = pos(an(m) - a0) < w ? w : w - VUELTA; return Array.from({ length: 360 }, (_, i) => [c[0] + r * Math.cos(a0 + giro * i / 360), c[1] + r * Math.sin(a0 + giro * i / 360)]);
  }
  const contiene = (s, p) => { const d = g(new OC.BRepExtrema_DistShapeShape(g(g(new OC.BRepBuilderAPI_MakeVertex(P(p))).Vertex()), s)); return d.IsDone() && d.Value() < 1e-9; };

  function divide(p) {
    const A = dame(p.a), B = dame(p.b), dentro = dentroDe(B.paso), nada = () => { throw Error(A.dim === 2 ? 'Esta división no parte la superficie: debe cruzarla de borde a borde.' : 'Esta operación no divide nada. Revisa hacia qué lado va.'); };
    let r = parte(A, B); const deA = (q, f) => A.caras.some((c) => q.queda(c.f).some((x) => x.IsSame(f)));
    const paredes = B.caras.flatMap((c) => r.queda(c.f).filter((f) => r.veces(f) && !deA(r, f)).map((f) => ({ f, de: c.de, n: r.veces(f) }))), medias = () => { throw Error('La superficie termina dentro de la pieza. Alárgala hasta que la atraviese.'); };
    if (A.dim === 3 && paredes.some((w) => w.n === 1)) { // no la atraviesa: queda solo su huella en las caras
      if (paredes.some((w) => w.n > 1)) medias();
      const sec = g(new OC.BRepAlgoAPI_Section(A.forma, B.forma, false)); sec.Build(g(new OC.Message_ProgressRange())); r = parte(A, { forma: g(sec.Shape()) }); paredes.length = 0;
    }
    const pares = [], idDe = (c) => `${p.b}.${[...c.de][0].replace('.', '-')}`;
    for (const c of A.caras) { const qs = r.queda(c.f); for (const f of qs) pares.push([f, qs.length > 1 && c.de.size && dentro(puntoDe(f).c) ? [idDe(c)] : [...c.de]]); }
    for (const w of paredes) pares.push([w.f, [...w.de]]);
    if (!sano(r.forma)) throw Error('El resultado de esta operación no es una pieza válida.');
    const t = reune(r.forma, pares), por = new Map(); // una arista con una sola cara es una línea que no llega a partirla
    if (A.dim === 3) for (const c of t.caras) for (const e of sub(c.f, 'EDGE')) { const k = clave(e), l = por.get(k) ?? [], q = l.find((x) => x.e.IsSame(e)); if (q) q.n++; else por.set(k, [...l, { e, n: 1 }]); }
    if ([...por.values()].flat().some((x) => x.n === 1 && largoDe(x.e) > MIN)) medias();
    const solidos = (s) => (A.dim === 3 ? sub(s, 'SOLID') : []), antes = A.regiones ?? solidos(A.forma).map((f) => ({ f, de: new Set() })), ahora = solidos(r.forma); if (t.caras.length === A.caras.length && ahora.length === antes.length) nada();
    const regiones = antes.flatMap((a) => { const qs = r.queda(a.f).flatMap((x) => ahora.filter((s) => s.IsSame(x))), suyas = qs.length ? qs : ahora.filter((s) => s.IsSame(a.f)); return suyas.map((f) => { const q = puntoEn(f, paredes); return { f, en: q ?? a.en, de: new Set([...(suyas.length > 1 && q ? [`${p.b}.${dentro(q) ? 'R1' : 'R2'}`] : []), ...a.de]) }; }); });
    if (A.dim === 3 && regiones.length !== ahora.length) throw Error('No se pudo saber qué región es cada una.');
    const marcas = [...A.marcas.map((m) => [m, r.queda]), ...(paredes.length ? B.marcas.map((m) => [m, r.queda]) : [])].flatMap(([[e, n], q]) => q(e).map((x) => [x, n]));
    return { dim: A.dim, marcas, ...t, ...(regiones.length > 1 ? { regiones } : {}) };
  }
  const largoDe = (e) => { const q = g(new OC.GProp_GProps()); OC.BRepGProp.LinearProperties(e, q, false, false); return q.Mass(); };
  // Un punto dentro de un sólido, junto a una de estas paredes
  function puntoEn(s, paredes) {
    const fs = sub(s, 'FACE'); for (const w of paredes) if (fs.some((f) => f.IsSame(w.f))) { const { c, n, L } = puntoDe(w.f); for (const e of [1e-3 * L, -1e-3 * L]) { const q = c.map((x, i) => x + e * n[i]); if (contiene(s, q)) return q; } }
    return null;
  }

  // Redondea o achaflana aristas: p.aristas = { e1: id, … }, p.r el radio o la distancia. La cara que sale de una arista se llama por su clave, «s5.e1», y la de una esquina,
  // por las de las aristas que llegan a ella, «s5.e1_e2». El núcleo sigue de largo por las aristas tangentes: lo que hace en ellas también es de la que se eligió
  function suaviza(p) {
    const A = dame(p.a), no = (m) => { throw Error(m); }; if (A.dim !== 3) no('Solo se redondean las aristas de una pieza con volumen.'); if (!(p.r > MIN)) no('La medida debe ser mayor que cero.');
    const aristas = (cs) => { const m = new Map(), out = []; for (const c of cs) for (const e of sub(c.f, 'EDGE')) { const k = clave(e), l = m.get(k) ?? []; let a = l.find((x) => x.e.IsSame(e)); if (!a) { a = { e: g(OC.TopoDS.Edge(e)), en: [] }; m.set(k, [...l, a]); out.push(a); } a.en.push(c); } return out; };
    const es = aristas(A.caras), costura = (a) => new Set(a.en).size < a.en.length; for (const [e, n] of A.marcas) { const a = es.find((x) => x.e.IsSame(e)); if (a) a.marca ??= n; }
    const entre = (a, [x, y]) => a.en.length === 2 && ((a.en[0].de.has(x) && a.en[1].de.has(y)) || (a.en[0].de.has(y) && a.en[1].de.has(x)));
    const mk = g(p.op === 'redondear' ? new OC.BRepFilletAPI_MakeFillet(A.forma, OC.ChFi3d_FilletShape.ChFi3d_Rational) : new OC.BRepFilletAPI_MakeChamfer(A.forma));
    const imposible = () => no(p.op === 'redondear' ? 'Este redondeo no cabe en la pieza. Prueba con un radio menor o con menos aristas.' : 'Este chaflán no cabe en la pieza. Prueba con una distancia menor o con menos aristas.');
    for (const [k, id] of Object.entries(p.aristas)) {
      const suyas = es.filter((a) => !costura(a) && largoDe(a.e) > MIN && (a.marca ? a.marca === id : id.includes('|') && entre(a, id.split('|')))); if (!suyas.length) no(`La arista «${id}» ya no está en la pieza.`);
      for (const a of suyas) { a.k = k; try { mk.Add(p.r, a.e); } catch (e) { if (e instanceof WebAssembly.RuntimeError) throw e; imposible(); } if (!mk.Contour(a.e)) no(`La arista «${id}» no tiene filo: sus caras ya siguen una a la otra.`); }
    }
    const del = new Map(); for (const a of es) { const c = mk.Contour(a.e); if (c && a.k && !del.has(c)) del.set(c, a.k); a.c = c; }
    for (const a of es) if (a.c) a.k ??= del.get(a.c);
    const hace = () => { try { mk.Build(g(new OC.Message_ProgressRange())); } catch (e) { if (e instanceof WebAssembly.RuntimeError) throw e; return null; } if (!mk.IsDone()) return null; const f = g(mk.Shape()); return tiene(f, 'SOLID') && sano(f) && volumen(OC, g, f) > 0 ? f : null; };
    const forma = p.talla ? null : hace(); if (!forma) return talla(p, A, es.filter((a) => a.c)) ?? imposible(); // talla en la receta: solo para probarlo
    const fs = caras(forma), esta = (s, l) => l.some((q) => q.IsSame(s)), pares = [], pon = (f, n) => { if (esta(f, fs)) pares.push([f, [n]]); };
    for (const { f, de } of A.caras) for (const q of esta(f, fs) ? [f] : lista(mk.Modified(f))) pares.push([q, [...de]]);
    for (const a of es) if (a.c) { for (const f of lista(mk.Generated(a.e))) pon(f, `${p.id}.${a.k}`); }
    const vs = []; for (const a of es) if (a.k) for (const v of sub(a.e, 'VERTEX')) { const q = vs.find((x) => x.v.IsSame(v)); if (q) q.ks.add(a.k); else vs.push({ v, ks: new Set([a.k]) }); }
    for (const { v, ks } of vs) for (const f of lista(mk.Generated(v))) if (!pares.some(([q]) => q.IsSame(f))) pon(f, `${p.id}.${[...ks].sort((x, y) => x.slice(1) - y.slice(1)).join('_')}`);
    const r = reune(forma, pares), nuevas = aristas(r.caras), marcas = []; // una arista con nombre que quedó más corta sigue siendo ella: está encima de la de antes, entre las mismas caras
    const en = (e, t) => { const c = g(new OC.BRepAdaptor_Curve(e)), q = g(c.Value(c.FirstParameter() + t * (c.LastParameter() - c.FirstParameter()))); return [q.X(), q.Y(), q.Z()]; }, lejos = (q, e) => { const d = g(new OC.BRepExtrema_DistShapeShape(g(g(new OC.BRepBuilderAPI_MakeVertex(P(q))).Vertex()), e)); return !d.IsDone() || d.Value() > 1e-6; };
    for (const a of es) if (a.marca && !a.c) for (const b of nuevas) if (b.e.IsSame(a.e) || (b.en.length === a.en.length && b.en.every((c) => a.en.some((x) => [...c.de].some((n) => x.de.has(n)))) && ![0, 0.37, 1].some((t) => lejos(en(b.e, t), a.e)))) marcas.push([b.e, a.marca]);
    return { dim: 3, marcas, ...r };
  }

  // El redondeo del núcleo falla justo cuando una cara desaparece del todo: un radio igual al espesor, o dos redondeos que se encuentran en medio. Esto lo hace exacto: barre a lo largo
  // de la arista lo que sobra (o lo que falta, en un rincón) entre las dos caras y el arco, y lo resta o lo une. Sirve si en un corte perpendicular las dos caras se ven rectas.
  // as: las aristas, cada una con su clave (k) y su contorno (c). Devuelve null si no se puede
  function talla(p, A, as) {
    const punto = (q) => [q.X(), q.Y(), q.Z()], mas = (q, v, k) => q.map((x, i) => x + k * v[i]), por = (u, v) => u.reduce((t, x, i) => t + x * v[i], 0), uni = (v) => { const L = Math.hypot(...v); return v.map((x) => x / L); }, TIPO = OC.GeomAbs_CurveType, redondo = p.op === 'redondear';
    const toca = (q, f) => { const d = g(new OC.BRepExtrema_DistShapeShape(g(g(new OC.BRepBuilderAPI_MakeVertex(P(q))).Vertex()), f)); return d.IsDone() && d.Value() < 1e-6; };
    const normal = (f, q) => { const c = g(OC.TopoDS.Face(f)), pr = g(new OC.GeomAPI_ProjectPointOnSurf(P(q), g(OC.BRep_Tool.Surface(c)))); if (!pr.NbPoints()) return null; const { U, V } = pr.LowerDistanceParameters(0, 0), v = g(new OC.gp_Vec(0, 0, 0)); g(new OC.BRepGProp_Face(c, false)).Normal(U, V, g(new OC.gp_Pnt(0, 0, 0)), v); const n = punto(v); return Math.hypot(...n) > 1e-12 ? uni(n) : null; };
    const plana = (f) => g(new OC.BRepAdaptor_Surface(g(OC.TopoDS.Face(f)), false)).GetType() === OC.GeomAbs_SurfaceType.GeomAbs_Plane;
    const puntas = (a) => sub(a.e, 'VERTEX').map((v) => ({ v, q: punto(g(OC.BRep_Tool.Pnt(g(OC.TopoDS.Vertex(v))))) })), cunas = [];
    for (const a of as) {
      const c = g(new OC.BRepAdaptor_Curve(a.e)), t0 = c.FirstParameter(), W = c.LastParameter() - t0, tipo = c.GetType(), gira = tipo === TIPO.GeomAbs_Circle; if (!gira && tipo !== TIPO.GeomAbs_Line) return null;
      const en = (t) => punto(g(c.Value(t))), m = en(t0 + W / 2), vuelta = gira && Math.abs(W - VUELTA) < 1e-9, eje = gira && (() => { const x = g(g(c.Circle()).Axis()); return { o: punto(g(x.Location())), d: punto(g(x.Direction())) }; })();
      const lleva = (q, w, vec = false) => { // un punto de la arista, o una dirección, w más adelante
        if (!gira) return vec ? q : mas(q, t, w); const v = vec ? q : mas(q, eje.o, -1), h = por(v, eje.d), k = cruz(eje.d, v), r = v.map((x, i) => x * Math.cos(w) + k[i] * Math.sin(w) + eje.d[i] * h * (1 - Math.cos(w))); return vec ? r : mas(r, eje.o, 1);
      };
      const t = gira ? uni(cruz(eje.d, mas(m, eje.o, -1))) : uni(mas(en(t0 + W), en(t0), -1)), ns = a.en.map((x) => normal(x.f, m)); if (ns.length !== 2 || ns.includes(null)) return null;
      // hacia dónde sale cada cara de la arista, y el corte: la esquina, los dos puntos de tangencia y el medio del arco
      const e = Math.min(p.r, largoDe(a.e)) * 1e-3, ds = ns.map((n, i) => { const d = uni(cruz(n, t)), si = [1, -1].filter((k) => toca(mas(m, d, k * e), a.en[i].f)); return si.length === 1 ? d.map((x) => x * si[0]) : null; }); if (ds.includes(null)) return null;
      const co = por(...ds), mitad = Math.acos(Math.max(-1, Math.min(1, co))) / 2, d = redondo ? p.r / Math.tan(mitad) : p.r, bis = uni(mas(ds[0], ds[1], 1)); if (!(mitad > 1e-3 && mitad < Math.PI / 2 - 1e-3)) return null;
      const T = ds.map((u) => mas(m, u, d)), M = mas(m, bis, redondo ? p.r / Math.sin(mitad) - p.r : 0), quita = por(ns[0], ds[1]) * (volumen(OC, g, A.forma) > 0 ? 1 : -1) < 0;
      if (gira && [...T, M].some((q) => { const v = mas(q, eje.o, -1), w = mas(m, eje.o, -1), r = (x) => mas(x, eje.d, -por(x, eje.d)); return por(r(v), r(w)) < -1e-9; })) return null; // pasa al otro lado del eje
      // dónde termina: en la sección, si la arista sigue o si ahí hay una cara perpendicular; si la cara es oblicua, un poco más allá y se recorta con ella
      const ext = vuelta ? [] : puntas(a), fin = [0, 0], corta = [];
      for (const { v, q } of ext) {
        const i = Math.hypot(...mas(q, en(t0), -1)) < Math.hypot(...mas(q, en(t0 + W), -1)) ? 0 : 1, otras = as.filter((b) => b !== a && puntas(b).some((x) => x.v.IsSame(v))); if (otras.some((b) => b.c === a.c)) continue;
        if (otras.length > 1) return null; // tres en una esquina: ahí va un pedazo de esfera
        const ter = A.caras.filter((x) => !a.en.includes(x) && sub(x.f, 'VERTEX').some((y) => y.IsSame(v))); if (ter.length !== 1 || !plana(ter[0].f)) return null;
        const n = normal(ter[0].f, q), s = lleva(t, (i ? 1 : -1) * W / 2, true), k = Math.abs(por(n, s)); if (k > 1 - 1e-9) continue; if (gira || k < 1e-3) return null;
        fin[i] = 2 * d / k; corta.push({ q, n: por(n, s) * (i ? 1 : -1) > 0 ? n : n.map((x) => -x) }); // n: hacia afuera de la arista
      }
      const desde = -W / 2 - fin[0], largo = W + fin[0] + fin[1], S = [m, T[0], M, T[1]].map((q) => P(lleva(q, desde))), linea = (x, y) => g(g(new OC.BRepBuilderAPI_MakeEdge(x, y)).Edge());
      const arco = redondo ? g(g(new OC.BRepBuilderAPI_MakeEdge(g(g(new OC.GC_MakeArcOfCircle(S[1], S[2], S[3])).Value()))).Edge()) : linea(S[1], S[3]);
      const barre1 = (x) => { const k = gira ? (vuelta ? g(new OC.BRepPrimAPI_MakeRevol(x, g(new OC.gp_Ax1(P(eje.o), D(eje.d))), false)) : g(new OC.BRepPrimAPI_MakeRevol(x, g(new OC.gp_Ax1(P(eje.o), D(eje.d))), largo, false))) : g(new OC.BRepPrimAPI_MakePrism(x, g(new OC.gp_Vec(...t.map((y) => y * largo))), false, true)); return k.IsDone() ? k : null; };
      const recorta = (f, cara = null) => { // cara: la del arco, que se sigue
        for (const { q, n } of corta) { const pl = g(g(new OC.BRepBuilderAPI_MakeFace(g(new OC.gp_Pln(P(q), D(n))))).Face()), x = g(new OC.BRepAlgoAPI_Common(f, g(g(new OC.BRepPrimAPI_MakeHalfSpace(pl, P(mas(q, n, -1)))).Solid()), g(new OC.Message_ProgressRange()))); if (x.HasErrors()) return {}; f = g(x.Shape()); if (cara) cara = lista(x.Modified(cara))[0] ?? cara; }
        return { f, cara };
      };
      // las dos franjas que se van deben estar enteras en sus caras: si no, el radio no cabe
      for (const i of [0, 1]) { const k = barre1(linea(S[0], S[i ? 3 : 1])), { f } = k ? recorta(g(k.Shape())) : {}; if (!f) return null; const x = g(new OC.BRepAlgoAPI_Common(f, a.en[i].f, g(new OC.Message_ProgressRange()))); if (x.HasErrors()) return null; const todo = area(OC, g, f); if (!(Math.abs(area(OC, g, g(x.Shape())) - todo) < 1e-7 * todo)) return null; }
      const w = g(new OC.BRepBuilderAPI_MakeWire()); w.Add(arco); const suArco = g(w.Edge()); w.Add(linea(S[3], S[0])); w.Add(linea(S[0], S[1])); if (!w.IsDone()) return null;
      const mf = g(new OC.BRepBuilderAPI_MakeFace(g(w.Wire()), true)), k = mf.IsDone() && barre1(g(mf.Face())), nueva = k && lista(k.Generated(suArco))[0]; if (!nueva) return null;
      const { f, cara } = recorta(g(k.Shape()), nueva); if (!f) return null; cunas.push({ quita, cuerpo: { dim: 3, marcas: [], ...reune(f, [[cara, [`${p.id}.${a.k}`]]]) } });
    }
    if (!cunas.length) return null;
    try {
      let r = A;
      for (const quita of [true, false]) { const Bs = cunas.filter((c) => c.quita === quita).map((c) => c.cuerpo); if (Bs.length) r = opera({ op: quita ? 'restar' : 'unir', junta: !quita }, r, Bs); }
      if (cunas.every((c) => !c.quita) && !(volumen(OC, g, r.forma) > volumen(OC, g, A.forma) * (1 + 1e-9))) return null;
      return r.caras.every((c) => c.de.size) && Object.keys(p.aristas).every((k) => r.caras.some((c) => c.de.has(`${p.id}.${k}`))) ? { dim: 3, marcas: r.marcas, forma: r.forma, caras: r.caras } : null;
    } catch (e) { if (e instanceof WebAssembly.RuntimeError) throw e; return null; }
  }

  // Un relleno en el espacio. p.grupos, en orden: { punto: [x, y, z] } o { lineas: [[a, b, m?], …], cerrada } (m: un punto de un arco) o { circulo: [c, r, n, x] }.
  // Son un solo contorno: lo que no se toca se une con una recta, y adentro va una cara plana, la reglada si hay cuatro lados y dos opuestos son rectos, o la más lisa que pase por
  // todos. Con p.entre son varios contornos, y la superficie va de uno al siguiente con rectas; con p.solido, tapada. Caras: t1, t2…, base y top; bordes libres: b1, b2…
  // También { arista: id, de }: una arista de la pieza «de», con su curva exacta: en un tramo [a, b, m], m es { e }
  function tiende(p) {
    const no = (m) => { throw Error(m); }, gs = p.grupos.map((q) => (q.arista ? deArista(q) : q));
    const recta = ([a, b, m]) => !m, arista = ([a, b, m]) => { if (m?.e) return lejos(puntas(m.e)[0], a) <= lejos(puntas(m.e)[0], b) ? m.e : g(OC.TopoDS.Edge(g(m.e.Reversed()))); const mk = g(m ? new OC.BRepBuilderAPI_MakeEdge(g(g(new OC.GC_MakeArcOfCircle(P(a), P(m), P(b))).Value())) : new OC.BRepBuilderAPI_MakeEdge(P(a), P(b))); return mk.IsDone() ? g(mk.Edge()) : no('Uno de los bordes de la superficie no se pudo construir.'); };
    const hilo = (es) => { const w = g(new OC.BRepBuilderAPI_MakeWire()); for (const e of es) { w.Add(e); if (!w.IsDone()) no('Los bordes de la superficie no forman una cadena.'); } return g(w.Wire()); };
    const hiloDe = (q) => (q.circulo ? hilo([g(g(new OC.BRepBuilderAPI_MakeEdge(g(new OC.gp_Circ(g(new OC.gp_Ax2(P(q.circulo[0]), D(q.circulo[2]), D(q.circulo[3]))), q.circulo[1])))).Edge())]) : hilo(q.lineas.map(arista)));
    const plana = (w) => { const mf = g(new OC.BRepBuilderAPI_MakeFace(w, true)); if (!mf.IsDone()) return null; return sano(g(mf.Face())) ? g(mf.Face()) : no('Los bordes de la superficie se cruzan. Tócalos en orden, uno tras otro.'); };
    // Los bordes de una sola cara se llaman por su puesto en el contorno, no por el orden en que los da el núcleo: así el nombre sigue siendo de la misma línea aunque desaparezca un lado de
    // largo cero. lados: [a, b, m?] o null, en orden. null si alguno no se reconoce
    const puestos = (es, lados) => {
      if (!lados) return null; const dos = lados.map((l) => l && (() => { const f = pareja(arista(l)); return [f(0), f(0.5), f(1)]; })()), out = [];
      for (const e of es) { const f = pareja(g(OC.TopoDS.Edge(e))), [a, m, b] = [f(0), f(0.5), f(1)], i = dos.findIndex((q, k) => q && !out.includes(k) && lejos(q[1], m) < 1e-3 && ((lejos(q[0], a) < 1e-4 && lejos(q[2], b) < 1e-4) || (lejos(q[0], b) < 1e-4 && lejos(q[2], a) < 1e-4))); if (i < 0) return null; out.push(i); }
      return out;
    };
    const fin = (forma, pares, dim, lados = null) => {
      if (!sano(forma) || !(dim === 3 ? volumen(OC, g, forma) > 0 : area(OC, g, forma) > 1e-9)) no('Con estos bordes no sale una superficie válida.');
      const r = reune(forma, pares), veces = [], marcas = []; for (const c of r.caras) for (const e of sub(c.f, 'EDGE')) { const q = veces.find((x) => x.e.IsSame(e)); if (q) q.n++; else veces.push({ e, n: 1 }); }
      if (dim === 2) { const l = veces.filter((q) => q.n === 1 && largoDe(q.e) > MIN), q = r.caras.length === 1 ? puestos(l.map((x) => x.e), lados) : null; l.forEach(({ e }, i) => marcas.push([e, `${p.id}.b${(q ? q[i] : i) + 1}`])); } return { dim, marcas, paso: p, ...r };
    };
    const pega = malBordes(gs, p.entre, p.solido); if (pega) no(pega); if (p.cerrado && gs.length > 1 && puentes(gs).length) no('El contorno de este relleno se abrió: sus líneas ya no se tocan. Corrige los croquis o elige el contorno otra vez.');
    const entero = !p.entre && esCerrada(gs[0]); if (entero) { const f = plana(hiloDe(gs[0])); if (f) return fin(f, [[f, [`${p.id}.t1`]]], 2); if (!gs[0].lineas) no('Este contorno no se puede rellenar.'); }
    if (p.entre) {
      const ts = g(new OC.BRepOffsetAPI_ThruSections(!!p.solido, true, 1e-6));
      let A = null; gs.forEach((q, i) => { if (q.punto || esCerrada(q)) return; const l = A ? aLaPar(A, q.lineas) : q.lineas; gs[i] = { lineas: l }; A = l; });
      // de un tramo a otro: el primero, el puente entre sus finales, el segundo y el puente entre sus comienzos
      const tira = gs.length === 2 && !gs.some(esCerrada) ? (([a, b]) => { const L = (q) => q.lineas ?? [], ini = (q) => q.punto ?? q.lineas[0][0], ult = (q) => q.punto ?? q.lineas.at(-1)[1], pu = (x, y) => (lejos(x, y) < 1e-5 ? null : [x, y]); return [...L(a), pu(ult(a), ult(b)), ...L(b), pu(ini(a), ini(b))]; })(gs) : null;
      for (const q of gs) if (q.punto) ts.AddVertex(g(g(new OC.BRepBuilderAPI_MakeVertex(P(q.punto))).Vertex())); else ts.AddWire(hiloDe(q));
      ts.CheckCompatibility(true); try { ts.Build(g(new OC.Message_ProgressRange())); } catch (e) { if (e instanceof WebAssembly.RuntimeError) throw e; no('Estos contornos no se pudieron unir.'); } if (!ts.IsDone()) no('Estos contornos no se pudieron unir.');
      let forma = g(ts.Shape()); if (p.solido && volumen(OC, g, forma) < 0) forma = g(forma.Reversed());
      const tapas = p.solido ? [['base', ts.FirstShape()], ['top', ts.LastShape()]].flatMap(([n, f]) => { g(f); return f.IsNull() || f.ShapeType() !== OC.TopAbs_ShapeEnum.TopAbs_FACE ? [] : [[f, [`${p.id}.${n}`]]]; }) : [];
      let n = 0; const pares = [...tapas, ...caras(forma).filter((f) => !tapas.some(([t]) => t.IsSame(f))).map((f) => [f, [`${p.id}.t${++n}`]])];
      // una cara plana entre una recta y un arco sale como superficie libre: se cambia por el plano, para poder unirla o dibujar en ella
      // si todo cae en un plano, es una sola cara
      const llana = p.solido ? null : unPlano(puntosDe(forma));
      const igualA = (f) => sano(f) && Math.abs(area(OC, g, f) / area(OC, g, forma) - 1) < 1e-6;
      if (llana && tira) { const mk = g(new OC.BRepBuilderAPI_MakeFace(llana, hilo(tira.filter(Boolean).map((l) => arista(l.slice(0, 3)))), true)), f = mk.IsDone() && g(mk.Face()); if (f && igualA(f)) return fin(f, [[f, [`${p.id}.t1`]]], 2, tira); }
      if (llana) {
        const cose = g(new OC.BRepBuilderAPI_Sewing(1e-5, true, true, true, false)); for (const [f] of pares) { const mk = g(new OC.BRepBuilderAPI_MakeFace(llana, g(OC.TopoDS.Wire(sub(f, 'WIRE')[0])), true)); if (mk.IsDone()) cose.Add(g(mk.Face())); }
        cose.Perform(g(new OC.Message_ProgressRange())); const u = g(new OC.ShapeUpgrade_UnifySameDomain(g(cose.SewedShape()), true, true, true)); u.Build(); const [f, ...mas] = caras(g(u.Shape()));
        if (f && !mas.length && igualA(f)) return fin(f, [[f, [`${p.id}.t1`]]], 2, tira);
      }
      const planas = pares.map(([f]) => { if (g(new OC.BRepAdaptor_Surface(g(OC.TopoDS.Face(f)), true)).GetType() === OC.GeomAbs_SurfaceType.GeomAbs_Plane) return null; const w = sub(f, 'WIRE'), pl = w.length === 1 && unPlano(puntosDe(f)), mk = pl && g(new OC.BRepBuilderAPI_MakeFace(pl, g(OC.TopoDS.Wire(w[0])), true)), c = mk && mk.IsDone() && g(mk.Face()); return c && sano(c) && Math.abs(area(OC, g, c) / area(OC, g, f) - 1) < 1e-6 ? c : null; });
      if (planas.some(Boolean)) {
        const cose = g(new OC.BRepBuilderAPI_Sewing(1e-5, true, true, true, false)), fs = pares.map(([f], i) => planas[i] ?? f); for (const f of fs) cose.Add(f); cose.Perform(g(new OC.Message_ProgressRange()));
        let t = g(cose.SewedShape()); if (p.solido) { const cs = sub(t, 'SHELL'); t = cs.length === 1 ? g(g(new OC.BRepBuilderAPI_MakeSolid(g(OC.TopoDS.Shell(cs[0])))).Solid()) : null; if (t && volumen(OC, g, t) < 0) t = g(t.Reversed()); }
        if (t && sano(t) && caras(t).length === fs.length) { forma = t; fs.forEach((f, i) => { pares[i][0] = cose.IsModifiedSubShape(f) ? g(cose.ModifiedSubShape(f)) : f; }); }
      }
      return fin(forma, pares, p.solido ? 3 : 2, tira);
    }
    // un solo contorno
    const lados = (entero ? gs[0].lineas : recorrido(gs)).map((l) => l.slice(0, 3)).map(([a, b, m]) => (m ? [a, b, m] : [a, b]));
    const N = lados.length; let cara = entero ? null : plana(hilo(lados.map(arista)));
    const M = !cara && (N === 3 || N === 4) ? malla(lados.map(arista).map(pareja)) : null, lisa = M && !M.pliegue; // con tres o cuatro lados
    if (lisa && N === 4) for (const k of [0, 1]) if (!cara && recta(lados[k + 1]) && recta(lados[(k + 3) % 4])) { // la reglada entre los otros dos
      const ts = g(new OC.BRepOffsetAPI_ThruSections(false, true, 1e-6)); ts.AddWire(hilo([arista(lados[k])])); ts.AddWire(hilo([arista(vuelta(lados[k + 2]))])); ts.CheckCompatibility(false); ts.Build(g(new OC.Message_ProgressRange())); if (ts.IsDone()) cara = caras(g(ts.Shape()))[0];
    }
    if (!cara && lisa) {
      const n = M.g.length, ps = g(new OC.NCollection_Array2_gp_Pnt(1, n, 1, n)), q = g(new OC.GeomAPI_PointsToBSplineSurface()); M.g.forEach((l, i) => l.forEach((p, j) => ps.SetValue(i + 1, j + 1, P(p))));
      q.Interpolate(ps, false); const mk = q.IsDone() && g(new OC.BRepBuilderAPI_MakeFace(g(q.Surface()), hilo(lados.map(arista)), true));
      if (mk && mk.IsDone()) { const x = g(new OC.ShapeFix_Face(g(mk.Face()))); x.SetPrecision(1e-5); x.Perform(g(new OC.Message_ProgressRange())); cara = g(x.Face()); if (!sano(cara)) cara = null; } // con sus bordes exactos, no los de la malla: así coincide con las caras vecinas
    }
    if (!cara) {
      const mf = g(new OC.BRepOffsetAPI_MakeFilling(3, 15, 2, false, 1e-5, 1e-4, 1e-2, 0.1, 8, 9)); for (const x of lados) mf.Add(arista(x), OC.GeomAbs_Shape.GeomAbs_C0, true);
      try { mf.Build(g(new OC.Message_ProgressRange())); } catch (e) { if (e instanceof WebAssembly.RuntimeError) throw e; no('No se pudo tender una superficie entre estos bordes.'); } if (!mf.IsDone()) no('No se pudo tender una superficie entre estos bordes.'); cara = caras(g(mf.Shape()))[0];
      // el núcleo a veces da por buena una superficie deforme: se nota en que no pasa por sus bordes
      const holgura = Math.max(...sub(cara, 'EDGE').map((e) => g(OC.BRep_Tool.Tolerance(g(OC.TopoDS.Edge(e)))))); if (holgura > 1e-3 * Math.max(...lados.map(([a, b]) => lejos(a, b)))) no('No se pudo tender una superficie lisa entre estos bordes. Agrega un borde intermedio y haz dos rellenos.');
    }
    return fin(cara, [[cara, [`${p.id}.t1`]]], 2, entero ? null : recorrido(gs, true).reverse());
  }

  // Los extremos de una arista, en su sentido
  function puntas(e) { const c = g(new OC.BRepAdaptor_Curve(e)), P3 = (t) => { const q = g(c.Value(t)); return [q.X(), q.Y(), q.Z()]; }, l = [P3(c.FirstParameter()), P3(c.LastParameter())]; return e.Orientation() === OC.TopAbs_Orientation.TopAbs_REVERSED ? l.reverse() : l; }
  // Una arista como función de 0 a 1, a paso parejo
  function pareja(e) {
    const c = g(new OC.BRepAdaptor_Curve(e)), a = c.FirstParameter(), b = c.LastParameter(), rev = e.Orientation() === OC.TopAbs_Orientation.TopAbs_REVERSED, en = (t) => { const q = c.Value(a + (b - a) * (rev ? 1 - t : t)), p = [q.X(), q.Y(), q.Z()]; q.delete(); return p; };
    const m = 200, L = [0]; let x = en(0); for (let i = 1; i <= m; i++) { const y = en(i / m); L.push(L[i - 1] + lejos(x, y)); x = y; }
    return (s) => { if (s <= 0 || s >= 1) return en(s <= 0 ? 0 : 1); const q = s * L[m]; let i = 1; while (L[i] < q) i++; return en((i - 1 + (q - L[i - 1]) / (L[i] - L[i - 1])) / m); };
  }
  const puntosDe = (s) => sub(s, 'EDGE').filter((e) => largoDe(e) > MIN).flatMap((e) => [0, 0.25, 0.5, 0.75, 1].map(pareja(g(OC.TopoDS.Edge(e)))));
  // El plano donde están todos esos puntos, o null
  function unPlano(ps) {
    const a = ps[0], mas = (f) => ps.reduce((m, p) => (f(p) > f(m) ? p : m)), u = mas((p) => lejos(p, a)).map((x, i) => x - a[i]), cr = (p) => cruz(u, p.map((x, i) => x - a[i])), n = cr(mas((p) => Math.hypot(...cr(p)))), l = Math.hypot(...n); if (!(l > 1e-9)) return null;
    return ps.every((p) => Math.abs(p.reduce((s, x, i) => s + (x - a[i]) * n[i] / l, 0)) < 1e-6) ? g(new OC.gp_Pln(P(a), D(n))) : null;
  }
  function deArista({ arista: id, de }) {
    const c = dame(de), ids = censo(OC, g, c).de, clave = (s) => OC.ReplicadShapeHasher.HashCode(s, HASH), es = []; for (const { f } of c.caras) for (const e of sub(f, 'EDGE')) if (ids.get(clave(e)) === id && !es.some((x) => x.IsSame(e))) es.push(g(OC.TopoDS.Edge(e)));
    if (!es.length) throw Error('Una arista de este contorno ya no está en su pieza. Elige los bordes otra vez.');
    const ls = es.map((e) => { const k = g(new OC.BRepAdaptor_Curve(e)), [a, b] = puntas(e); return [a, b, ...(k.GetType() === OC.GeomAbs_CurveType.GeomAbs_Line ? [] : [{ e }])]; }), l = encadena(ls); if (!l) throw Error('Una arista de este contorno está en varias partes separadas. Elige otro borde.');
    return { lineas: l, ...(lejos(l[0][0], l.at(-1)[1]) < 1e-5 ? { cerrada: true } : {}) };
  }

  function juntaCaras(p) {
    const A = dame(p.a), son = (c) => p.caras.some((id) => c.de.has(id)); if (p.caras.some((id) => !A.caras.some((c) => c.de.has(id)))) throw Error('Una de las caras que se unen ya no está en la pieza.');
    const r = juntas(A, A.caras.map((c, j) => [c.f, c.de, `0 ${j}`]), ([i, j]) => !(son(A.caras[i]) && son(A.caras[j])));
    const no = () => { throw Error('Estas caras no se pueden unir: deben tocarse y estar en la misma superficie.'); }; if (!r) no();
    const grupo = new Set([p.caras[0]]); for (let hay = true; hay;) { hay = false; for (const c of r.caras) { const q = p.caras.filter((id) => c.de.has(id)); if (q.some((id) => grupo.has(id))) for (const id of q) if (!grupo.has(id)) { grupo.add(id); hay = true; } } } // todas, unidas entre sí
    if (grupo.size < new Set(p.caras).size) no();
    const paso = (id) => +/^s(\d+)/.exec(id)[1]; for (const c of r.caras) if (son(c)) c.de = new Set([...c.de].sort((x, y) => paso(x) - paso(y))); // responde por el nombre de la más antigua
    return { ...r, ...(A.regiones ? { regiones: A.regiones.map((x) => ({ ...x, f: sub(r.forma, 'SOLID').find((s) => contiene(s, x.en)) ?? no() })) } : {}) };
  }

  // Dos caras en la misma superficie que esta operación puso una junto a la otra pasan a ser una, con las procedencias de las dos. Las que ya estaban separadas
  // dentro de un mismo cuerpo siguen así: las separó quien dibujó. El núcleo no deja leer en qué quedó cada cara (su historia no está en esta versión), y se
  // deduce: las aristas que no se quitan siguen siendo las mismas. Devuelve null si no hay nada que juntar o si no se puede saber qué cara es cada una.
  // separa([i, j]): si no se deben juntar dos caras vecinas
  function juntas({ dim, marcas, forma, caras: cs }, pares, separa = null) {
    const mapa = () => { const m = new Map(); return { de: (s) => m.get(clave(s))?.find(([q]) => q.IsSame(s))?.[1], pon: (s, v) => { const k = clave(s); m.set(k, [...(m.get(k) ?? []), [s, v]]); } }; };
    const viene = cs.map(() => new Map()), nc = mapa(); cs.forEach((c, i) => nc.pon(c.f, i));
    for (const [f, , t] of pares) { const i = nc.de(f); if (i === undefined) continue; const [k, j] = t.split(' '); viene[i].set(k, new Set([...(viene[i].get(k) ?? []), j])); }
    // las aristas, con las caras a cada lado. Una costura está dos veces en la misma cara: no cuenta
    const aristasDe = (fs) => { const m = mapa(), out = []; fs.forEach((f, i) => { for (const e of sub(f, 'EDGE')) { let a = m.de(e); if (!a) m.pon(e, a = { e, en: [] }), out.push(a); a.en.push(i); } }); return { de: m.de, l: out.filter((a) => new Set(a.en).size === a.en.length) }; };
    const antes = aristasDe(cs.map((c) => c.f));
    const separadas = separa ?? (([i, j]) => [...viene[i]].some(([k, a]) => { const b = viene[j].get(k); return b && ![...a].some((x) => b.has(x)); }) && ![...cs[i].de].some((x) => cs[j].de.has(x)));
    const une = (s, aristas) => { const u = g(new OC.ShapeUpgrade_UnifySameDomain(s, aristas, !aristas, false)); return u; };
    const u = une(forma, false); for (const a of antes.l) if (a.en.length > 2 || (a.en.length === 2 && separadas(a.en))) u.KeepShape(a.e);
    u.Build(); let nueva = g(u.Shape()), fs = caras(nueva); if (fs.length === cs.length) return null;
    // los grupos: caras unidas por una arista que ya no está
    const padre = cs.map((_, i) => i), raiz = (i) => (padre[i] === i ? i : raiz(padre[i])), luego = aristasDe(fs), fijas = [];
    for (const a of antes.l) if (luego.de(a.e)) fijas.push(a); else a.en.forEach((i) => { padre[raiz(i)] = raiz(a.en[0]); });
    const firma = (l) => [...l].sort((a, b) => a - b).join(), lado = cs.map(() => []), lado2 = fs.map(() => []);
    fijas.forEach((a, n) => { for (const i of a.en) lado[raiz(i)].push(n); for (const i of luego.de(a.e).en) lado2[i].push(n); });
    const grupos = cs.map((_, i) => i).filter((i) => raiz(i) === i), de = fs.map((_, i) => { const q = grupos.filter((r) => firma(lado[r]) === firma(lado2[i])); return q.length === 1 && lado2[i].length ? q[0] : null; });
    if (de.includes(null) || new Set(de).size !== grupos.length) return null;
    const nombres = de.map((r) => new Set(pares.filter(([f]) => { const i = nc.de(f); return i !== undefined && raiz(i) === r; }).flatMap(([, q]) => [...q])));
    let m2 = marcas;
    // y las aristas que quedaron partidas por un vértice que ya no separa nada, entre las mismas dos caras
    const v = une(nueva, true); for (const a of luego.l) if (a.en.length > 2) v.KeepShape(a.e); v.Build(); const otra = g(v.Shape()), fo = caras(otra);
    if (fo.length === fs.length) { const ne = aristasDe(fo), c = (x) => sub(x, 'EDGE').length; if (ne.l.length < luego.l.length && c(otra) < c(nueva)) {
      const q = empareja(luego.l, ne.l, fs.length); if (q) { nueva = otra; fs = q.caras.map((i) => fo[i]); m2 = marcas.flatMap(([e, n]) => { const i = luego.l.findIndex((a) => a.e.IsSame(e)); return i < 0 ? [[e, n]] : [[ne.l[q.aristas[i]].e, n]]; }); }
    } }
    if (!sano(nueva) || Math.abs((dim === 3 ? volumen : area)(OC, g, nueva) / (dim === 3 ? volumen : area)(OC, g, forma) - 1) > 1e-7) return null;
    return { dim, marcas: m2, ...reune(nueva, fs.map((f, i) => [f, nombres[i]])) };
  }
  // Las aristas de antes y las de después de juntar tramos: { aristas: [cuál es ahora cada una], caras: [cuál es ahora cada una] }, o null si no es seguro
  function empareja(l, n, nCaras) {
    const pv = (v) => { const q = g(OC.BRep_Tool.Pnt(g(OC.TopoDS.Vertex(v)))); return [q.X(), q.Y(), q.Z()].map((x) => Math.round(x * 1e5) / 1e5 + 0).join(); };
    const largo = (e) => { const q = g(new OC.GProp_GProps()); OC.BRepGProp.LinearProperties(e, q, false, false); return q.Mass(); };
    const dat = (a) => ({ L: largo(a.e), p: sub(a.e, 'VERTEX').map(pv) }), A = l.map(dat), B = n.map(dat), libre = new Set(l.map((_, i) => i)), aristas = [];
    const enc = (q, b) => q.length === b.p.length && [...q].sort().join(' ') === [...b.p].sort().join(' ');
    B.forEach((b, j) => { const i = [...libre].filter((k) => enc(A[k].p, b) && Math.abs(A[k].L - b.L) < 1e-6 * (1 + b.L) && (l[k].e.IsSame(n[j].e) || B.filter((c) => enc(A[k].p, c) && Math.abs(c.L - b.L) < 1e-6 * (1 + b.L)).length === 1)); if (i.length === 1) { aristas[i[0]] = j; libre.delete(i[0]); } });
    const faltan = B.map((_, j) => j).filter((j) => !aristas.includes(j));
    while (libre.size) { // un tramo, y los que le siguen entre las mismas caras
      const [i] = libre, t = [i], caras = [...l[i].en].sort().join(); libre.delete(i);
      for (let hay = true; hay;) { hay = false; for (const k of libre) if ([...l[k].en].sort().join() === caras && t.some((h) => A[h].p.some((x) => A[k].p.includes(x)))) { t.push(k); libre.delete(k); hay = true; } }
      const L = t.reduce((s, k) => s + A[k].L, 0), j = faltan.filter((k) => Math.abs(B[k].L - L) < 1e-6 * (1 + L) && B[k].p.every((x) => t.some((h) => A[h].p.includes(x)))); if (j.length !== 1) return null;
      faltan.splice(faltan.indexOf(j[0]), 1); for (const k of t) aristas[k] = j[0];
    }
    if (faltan.length) return null;
    const firma = (s) => [...s].sort((a, b) => a - b).join(), antes = Array.from({ length: nCaras }, () => new Set()), luego = Array.from({ length: nCaras }, () => new Set());
    l.forEach((a, i) => a.en.forEach((c) => antes[c].add(aristas[i]))); n.forEach((a, j) => a.en.forEach((c) => luego[c].add(j)));
    const caras = antes.map((s) => { const q = luego.flatMap((w, j) => (firma(w) === firma(s) ? [j] : [])); return s.size && q.length === 1 ? q[0] : null; });
    return caras.includes(null) || new Set(caras).size !== nCaras ? null : { aristas, caras };
  }

  for (const p of receta.pasos) {
    try {
      if (cuerpos.has(p.id)) throw Error(`El paso «${p.id}» está repetido.`);
      cuerpos.set(p.id, p.op === 'extruir' || p.op === 'girar' ? barre(p) : p.op === 'dividir' ? divide(p) : p.op === 'juntar' ? juntaCaras(p) : p.op === 'redondear' || p.op === 'achaflanar' ? suaviza(p) : p.op === 'superficie' ? tiende(p) : p.op === 'cerrar' ? macizo(dame(p.a)) : p.op === 'recortar' ? recorta(p) : booleana(p));
    } catch (e) {
      if (e instanceof WebAssembly.RuntimeError || e instanceof RangeError) throw e; // el núcleo quedó dañado: no es culpa de la pieza
      throw Object.assign(Error(e instanceof Error ? e.message : 'El núcleo no pudo con este paso.'), { paso: p.id }); // lo que no es Error viene de C++
    }
  }
  return cuerpos;
}

// ---- la superficie lisa entre tres o cuatro bordes seguidos, cada uno una función de 0 a 1. Da una malla cuadrada de puntos, g. Con tres, un lado de la malla es el punto donde se tocan el primero y
// el último, y cuenta como un triángulo: así no importa por cuál se empieza. Es la de Coons, que reparte entre los bordes lo que se separan: un cilindro sale exacto. Si con ella se dobla, la armónica,
// donde cada punto equilibra a sus vecinos, como una película de jabón: nunca se infla, pero es más plana. pliegue: también se dobla.
// El MakeFilling del núcleo proyecta los bordes en un plano: falla si ahí se cruzan o dejan un ángulo de cero, y suele inflarse
export function malla(bs) {
  const tri = bs.length === 3, K = tri ? Math.tan(Math.PI / 6) : 0, it = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  // tantos puntos como pidan los bordes para quedar a menos de una cienmilésima
  let N = 32; const falta = (f) => { let e = 0; const p = [...Array(N + 1)].map((_, i) => f(i / N)); for (let i = 1; i < N - 1; i++) e = Math.max(e, lejos(f((i + 0.5) / N), p[i].map((x, c) => (9 * (x + p[i + 1][c]) - p[i - 1][c] - p[i + 2][c]) / 16))); return e > 3e-5; }; while (N < 128 && bs.some(falta)) N *= 2;
  const R = [...Array(N + 1).keys()], B = bs.map((f) => R.map((i) => f(i / N)));
  // desde el punto A: el lado que sale de él (k), el que llega y el opuesto. b y c: el peso de los otros dos puntos
  const cono = (k, b, c) => { const r = b + c, u = r ? c / r : 0, o = bs[(k + 1) % 3], l = it(o(0), o(1), u), m = it(bs[k](r), bs[(k + 2) % 3](1 - r), u); return o(u).map((x, i) => m[i] + r * (x - l[i])); };
  const punto = (i, j) => {
    const u = i / N, r = j / N; if (tri) { const c = u * r, b = r - c, a = 1 - r, p = [cono(0, b, c), cono(1, c, a), cono(2, a, b)]; return p[0].map((x, q) => (x + p[1][q] + p[2][q]) / 3); }
    const a = it(B[0][j], B[2][N - j], u), b = it(B[3][N - i], B[1][i], r), c = it(it(B[0][0], B[3][0], u), it(B[1][0], B[1][N], u), r); return a.map((x, q) => x + b[q] - c[q]);
  };
  const g = R.map((i) => R.map((j) => (!j ? (tri ? B[0][0] : B[3][N - i]) : j === N ? B[1][i] : !i ? B[0][j] : i === N ? B[2][N - j] : punto(i, j))));
  // dos cuadros vecinos no pueden quedar casi de canto
  const dobla = () => {
    const nor = (i, j) => { const a = g[i + 1][j + 1].map((x, c) => x - g[i][j][c]), b = g[i + 1][j].map((x, c) => x - g[i][j + 1][c]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); return n.map((x) => x / l); };
    const S = R.slice(0, N), n = S.map((i) => S.map((j) => nor(i, j))), mal = (a, b) => !(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.7); return S.some((i) => S.some((j) => (i + 1 < N && mal(n[i][j], n[i + 1][j])) || (j + 1 < N && mal(n[i][j], n[i][j + 1]))));
  };
  if (!dobla()) return { g, pliegue: false };
  const tam = Math.max(...B.flat().map((p) => lejos(p, B[0][0]))), w = 1.94 / (1 + Math.sin(Math.PI / N)); let d = Infinity; for (let v = 0; v < 2000 && d > 1e-8 * tam; v++) {
    d = 0; for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { // la suma de las segundas derivadas, cero: en el triángulo, con y/x y x como coordenadas
      const s = (2 * i / N - 1) * K, H = tri ? 2 * K / N : 1, b = tri ? (1 + s * s) / (j * j * H * H) : 1, e = tri ? s / (j * j * H) : 0, m = tri ? -s / (2 * j * H) : 0, o = g[i], p = g[i + 1], q = g[i - 1];
      for (let c = 0; c < 3; c++) { const x = ((o[j + 1][c] + o[j - 1][c] + b * (p[j][c] + q[j][c]) + e * (p[j][c] - q[j][c]) + m * (p[j + 1][c] - q[j + 1][c] - p[j - 1][c] + q[j - 1][c])) / (2 + 2 * b) - o[j][c]) * w; o[j][c] += x; d = Math.max(d, Math.abs(x)); }
    }
  }
  return { g, pliegue: dobla() };
}

// ---- los bordes de una superficie, sin el núcleo: también los usa la vista, para mostrar por dónde va el contorno
const lejos = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), vuelta = ([a, b, ...m]) => [b, a, ...m], alReves = (l) => [...l].reverse().map(vuelta);
// La segunda de dos cadenas abiertas, recorrida hacia el mismo lado que la primera
function aLaPar(A, B) { const i = (l) => l[0][0], f = (l) => l.at(-1)[1]; return lejos(i(A), i(B)) + lejos(f(A), f(B)) <= lejos(i(A), f(B)) + lejos(f(A), i(B)) + 1e-9 ? B : alReves(B); }
const esCerrada = (q) => !!(q.cerrada || q.circulo);
// Si cada cadena empieza donde termina otra, el orden en que se tocaron no importa
function enOrden(gs) {
  if (gs.length < 3 || gs.some((q) => !q.lineas)) return gs; const [a, ...queda] = gs, out = [a]; let x = a.lineas.at(-1)[1];
  while (queda.length) { const i = queda.findIndex((q) => lejos(q.lineas[0][0], x) < 1e-5 || lejos(q.lineas.at(-1)[1], x) < 1e-5); if (i < 0) return gs; const [q] = queda.splice(i, 1); out.push(q); x = lejos(q.lineas[0][0], x) < 1e-5 ? q.lineas.at(-1)[1] : q.lineas[0][0]; }
  return lejos(x, a.lineas[0][0]) < 1e-5 ? out : gs;
}
// Puntos y cadenas abiertas como un solo contorno: cada una se recorre hacia la que sigue, y lo que no se toca se une con una recta: [a, b, m, true]
// huecos: donde dos se tocan, null en vez de nada
export function recorrido(gs, huecos = false) {
  gs = enOrden(gs);
  const ini = (q) => q.punto ?? q.lineas[0][0], ult = (q) => q.punto ?? q.lineas.at(-1)[1], gira = (q) => (q.punto ? q : { lineas: alReves(q.lineas) }), cerca = (x, q) => Math.min(lejos(x, ini(q)), lejos(x, ult(q))), sig = gs[1 % gs.length];
  const l = [cerca(ult(gs[0]), sig) <= cerca(ini(gs[0]), sig) + 1e-9 ? gs[0] : gira(gs[0])]; for (const q of gs.slice(1)) { const x = ult(l.at(-1)); l.push(lejos(x, ini(q)) <= lejos(x, ult(q)) ? q : gira(q)); }
  return l.flatMap((q, i) => { const a = ult(q), b = ini(l[(i + 1) % l.length]); return [...(q.lineas ?? []), ...(lejos(a, b) < 1e-5 ? (huecos ? [null] : []) : [[a, b, undefined, true]])]; });
}
// Unos tramos [a, b, m?] sueltos, uno tras otro. null si no son una sola cadena
export function encadena(ls) {
  const [x, ...queda] = ls, out = [x]; while (queda.length) { const a = out[0][0], b = out.at(-1)[1], i = queda.findIndex(([p, q]) => [p, q].some((r) => lejos(r, a) < 1e-5 || lejos(r, b) < 1e-5)); if (i < 0) return null; const [l] = queda.splice(i, 1); if (lejos(l[0], b) < 1e-5) out.push(l); else if (lejos(l[1], b) < 1e-5) out.push(vuelta(l)); else if (lejos(l[1], a) < 1e-5) out.unshift(l); else out.unshift(vuelta(l)); }
  return out;
}
// Por qué unos bordes no pueden dar una superficie, o null
export function malBordes(gs, entre = false, solido = false) {
  const nc = gs.filter(esCerrada).length;
  if (solido && !(entre && nc)) return 'Para un sólido, une contornos cerrados.';
  if (!entre) { if (nc) return gs.length > 1 ? 'El contorno ya está cerrado. Para llegar de un contorno a otro, elige «Entre contornos».' : null; const l = gs.length ? recorrido(gs) : []; return l.length > 2 || (l.length === 2 && l.some((x) => x[2])) ? null : 'El relleno necesita un contorno de al menos tres lados.'; }
  if (gs.length < 2) return 'Elige al menos dos contornos.'; if (gs.some((q, i) => q.punto && i > 0 && i < gs.length - 1) || gs.every((q) => q.punto)) return 'Un punto solo puede ser el primero o el último.';
  return nc && nc < gs.filter((q) => !q.punto).length ? 'Un contorno cerrado no se une con uno abierto.' : null;
}
// Las rectas que pone la superficie entre esos bordes, para mostrarlas
export function puentes(gs, entre = false) {
  if (!entre) return !gs.length || gs.some(esCerrada) ? [] : recorrido(gs).filter((l) => l[3]).map(([a, b]) => [a, b]);
  const out = []; let A = null; for (const q of gs) { if (esCerrada(q)) return []; const B = q.punto ? [[q.punto, q.punto]] : A ? aLaPar(A, q.lineas) : q.lineas; if (A) out.push([A[0][0], B[0][0]], [A.at(-1)[1], B.at(-1)[1]]); A = B; } return out;
}
// Las puntas que casi se tocan: [de, a]. Suelen ser dos croquis que debían coincidir
export function casiTocan(gs, entre = false) {
  const ps = gs.flatMap((q) => (q.punto ? [q.punto] : q.lineas ? q.lineas.flatMap(([a, b]) => [a, b]) : [])), tam = Math.max(0, ...ps.map((p) => lejos(p, ps[0]))); return puentes(gs, entre).filter(([a, b]) => { const d = lejos(a, b); return d > 1e-5 && d < 5e-3 * tam; });
}

export function area(OC, g, forma) { const q = g(new OC.GProp_GProps()); OC.BRepGProp.SurfaceProperties(forma, q, false, false); return q.Mass(); }
export function volumen(OC, g, forma) { const q = g(new OC.GProp_GProps()); OC.BRepGProp.VolumeProperties(forma, q, false, false, false); return q.Mass(); }

// Las caras con nombre: { area, partes }. partes 0: la cara desapareció. area suma todas las partes, también las de cavidades en el caso del cuerpo.
export function mideCaras(OC, g, cuerpo, nombres = {}) {
  return Object.fromEntries(Object.entries(nombres).map(([n, de]) => { const c = cuerpo.caras.filter((x) => x.de.has(de)); return [n, { area: c.reduce((s, x) => s + area(OC, g, x.f), 0), partes: c.length }]; }));
}

// Todas las caras y aristas, por su procedencia: caras { id: [área, cuántas, principal] }, aristas { id: [largo, cuántas, caras si no las dice el id] }. La costura de un cilindro no es
// una arista de la pieza (principal: la primera procedencia de esa cara, si esta es otra: dos caras que se juntaron responden a los dos nombres). La pone el núcleo donde la cara se cierra, y se reconoce porque está dos veces en la misma cara
function censo(OC, g, { caras, marcas }) {
  const sub = partes(OC, g), clave = (s) => OC.ReplicadShapeHasher.HashCode(s, HASH), por = new Map(), cs = {}, as = {}, de = new Map(), libres = new Set(), R = (x) => +x.toPrecision(12);
  const busca = (e) => por.get(clave(e))?.find((q) => q.e.IsSame(e));
  for (const { f, de: ids } of caras) {
    const [id] = ids; if (!id) continue;
    const S = area(OC, g, f); for (const q of ids) { const c = cs[q] ??= [0, 0, id]; c[0] += S; c[1]++; if (q === id) c[2] = q; }
    for (const e of sub(f, 'EDGE')) {
      let a = busca(e); if (!a) { a = { e, caras: new Map(), marca: null }; por.set(clave(e), [...(por.get(clave(e)) ?? []), a]); }
      a.caras.set(f, { id, n: (a.caras.get(f)?.n ?? 0) + 1 });
    }
  }
  for (const [e, n] of marcas) { const a = busca(e); if (a) a.marca ??= n; }
  for (const l of por.values()) for (const a of l) {
    const q = g(new OC.GProp_GProps()); OC.BRepGProp.LinearProperties(a.e, q, false, false); const L = q.Mass(), fs = [...a.caras.values()], ids = [...new Set(fs.map((x) => x.id))].sort();
    if (!(L > MIN) || fs.some((x) => x.n > 1)) continue;
    const id = a.marca ?? (ids.length === 1 && fs.length > 1 ? `${ids[0]}|${ids[0]}` : ids.join('|')), o = as[id] ??= [0, 0, []]; o[0] += L; o[1]++; o[2] = [...new Set([...o[2], ...ids])].sort(); de.set(clave(a.e), id); if (fs.length < 2) libres.add(clave(a.e));
  }
  for (const [k, o] of Object.entries(cs)) if (o[2] === k) o.length = 2;
  for (const [k, o] of Object.entries(as)) if (o[2].join('|') === k) o.length = 2; // sus caras ya están en el id
  for (const o of [cs, as]) for (const k of Object.keys(o)) o[k][0] = R(o[k][0]);
  return { caras: cs, aristas: as, de, libres };
}

// Los triángulos para mostrar el sólido. No sirven para calcular: son muy alargados
// grupos: [primer índice, cuántos, procedencias, el trozo, al recortar] de cada cara. lineas: { v, grupos: [primer punto, cuántos, id, si es un borde libre] }, las aristas en tramos de dos puntos
export function triangulos(OC, g, { forma, caras, trozos }, aristas = new Map(), libres = new Set(), tol = 0.05, ang = 0.2) {
  const m = g(OC.ReplicadMeshExtractor.extract(forma, tol, ang, false)), b = OC.wasmMemory.buffer; // se pide después de extraer: la memoria pudo crecer
  const copia = (T, p, n) => new T(b, p, n).slice();
  const por = new Map(caras.map((c, i) => [OC.ReplicadShapeHasher.HashCode(c.f, HASH), [[...c.de], trozos?.[i]]])), q = copia(Int32Array, m.getFaceGroupsPtr(), m.getFaceGroupsSize()), grupos = [];
  const puestas = new Set(); // la pared entre dos regiones es de las dos, y puede venir dos veces
  for (let i = 0; i < q.length; i += 3) { const [de, t] = por.get(q[i + 2]) ?? [[]]; if (!Array.isArray(t?.[0])) { grupos.push([q[i], q[i + 1], de, ...(t ? [t] : [])]); continue; } if (!puestas.has(q[i + 2])) for (const z of t) grupos.push([q[i], q[i + 1], de, z]); puestas.add(q[i + 2]); }
  const l = g(OC.ReplicadEdgeMeshExtractor.extract(forma, tol, ang)), b2 = OC.wasmMemory.buffer, lg = new Int32Array(b2, l.getEdgeGroupsPtr(), l.getEdgeGroupsSize()), lineas = { v: new Float32Array(b2, l.getLinesPtr(), l.getLinesSize()).slice(), grupos: [] };
  for (let i = 0; i < lg.length; i += 3) { const id = aristas.get(lg[i + 2]); if (id) lineas.grupos.push([lg[i], lg[i + 1], id, libres.has(lg[i + 2])]); }
  return { grupos, lineas, v: copia(Float32Array, m.getVerticesPtr(), m.getVerticesSize()), n: copia(Float32Array, m.getNormalsPtr(), m.getNormalsSize()), t: copia(Uint32Array, m.getTrianglesPtr(), m.getTrianglesSize()) };
}

// Qué caras vecinas están en la misma superficie: las que «Unir caras» puede juntar. Pares de ids. En una alabeada, solo los trozos que hizo una división de la misma cara
function gemelasDe(OC, g, { caras }) {
  const sub = partes(OC, g), clave = (s) => OC.ReplicadShapeHasher.HashCode(s, HASH), T = OC.GeomAbs_SurfaceType, xyz = (p) => { g(p); return [p.X(), p.Y(), p.Z()]; }, punto = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), por = new Map(), out = new Map();
  const sup = (f) => {
    const s = g(new OC.BRepAdaptor_Surface(g(OC.TopoDS.Face(f)), true)), t = s.GetType(), q = t === T.GeomAbs_Plane ? g(s.Plane()) : t === T.GeomAbs_Cylinder ? g(s.Cylinder()) : null; if (!q) return null;
    const eje = g(q.Axis()); return { t, r: t === T.GeomAbs_Cylinder ? q.Radius() : 0, n: xyz(eje.Direction()), p: xyz(q.Location()) };
  }, sups = caras.map((c) => c.de.size ? sup(c.f) : null);
  const entera = (id) => { for (let m; (m = /^[^.]+\.(s\d+)-(.+)$/.exec(id));) id = `${m[1]}.${m[2]}`; return id; }, hermanas = (i, j) => { const [a, b] = [i, j].map((k) => new Set([...caras[k].de].map(entera))); return [...a].some((x) => b.has(x)); };
  const igual = (a, b) => { if (!a || !b || a.t !== b.t || Math.abs(a.r - b.r) > 1e-7 || Math.hypot(...cruz(a.n, b.n)) > 1e-9) return false; const d = b.p.map((x, i) => x - a.p[i]), w = punto(d, a.n); return (a.t === T.GeomAbs_Plane ? Math.abs(w) : Math.hypot(...d.map((x, i) => x - w * a.n[i]))) < 1e-6; };
  caras.forEach((c, i) => { for (const e of sub(c.f, 'EDGE')) { const k = clave(e), l = por.get(k) ?? [], q = l.find((x) => x.e.IsSame(e)); if (q) q.en.add(i); else por.set(k, [...l, { e, en: new Set([i]) }]); } });
  for (const { en } of [...por.values()].flat()) if (en.size === 2) { const [i, j] = en; if (igual(sups[i], sups[j]) || (!sups[i] && !sups[j] && hermanas(i, j))) { const q = [[...caras[i].de][0], [...caras[j].de][0]].sort(); if (q[0] !== q[1]) out.set(q.join('|'), q); } }
  return [...out.values()].sort();
}
export function resuelve(OC, receta) {
  return conNucleo(OC, (g) => {
    const cs = construye(OC, g, receta), id = receta.ver ?? receta.pasos.at(-1).id, c = cs.get(id);
    if (!c) throw Error(`No hay un cuerpo «${id}».`);
    const { caras, aristas, de, libres } = censo(OC, g, c), veces = (f) => c.todas.filter((q) => q.IsSame(f)).length; if (c.regiones) c.todas = partes(OC, g)(c.forma, 'FACE');
    const gemelas = gemelasDe(OC, g, c), regiones = {}; for (const r of c.regiones ?? []) { const fs = partes(OC, g)(r.f, 'FACE'), suyas = c.caras.filter((x) => fs.some((f) => f.IsSame(x.f))).map((x) => [...x.de][0]), v = volumen(OC, g, r.f); for (const id of r.de) { const q = regiones[id] ??= [0, 0, []]; q[0] += v; q[1]++; q[2] = [...new Set([...q[2], ...suyas])].sort(); } }
    for (const q of Object.values(regiones)) q[0] = +q[0].toPrecision(12);
    // vol solo si hay material: OpenCascade da un número, incluso negativo, para una superficie abierta
    return { dim: c.dim, ...(c.dim === 3 ? { vol: volumen(OC, g, c.forma) } : {}), area: c.regiones ? c.caras.reduce((s, x) => s + (veces(x.f) > 1 ? 0 : area(OC, g, x.f)), 0) : area(OC, g, c.forma), caras: mideCaras(OC, g, c, receta.caras), nCaras: c.caras.length, sinOrigen: c.caras.filter((x) => !x.de.size).length, partes: { caras, aristas, ...(c.regiones ? { regiones } : {}), ...(gemelas.length ? { gemelas } : {}) }, ...(receta.vista === false ? {} : { tri: triangulos(OC, g, c, de, libres) }) };
  });
}

// La pieza como estaba antes de la operación que falló, para mostrarla junto al aviso. null si falla desde el primer paso
export function antesDe(OC, receta, paso) {
  const pasos = receta.pasos.slice(0, receta.pasos.findIndex((p) => p.id === paso.replace('+', ''))); while (pasos.at(-1)?.ajeno) pasos.pop(); // los de otra pieza no son parte de esta
  if (!pasos.length) return null;
  try { return resuelve(OC, { pasos, ver: pasos.at(-1).id }).tri; } catch (e) { return null; }
}
