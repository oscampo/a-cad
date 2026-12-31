// De una receta a sólidos con OpenCascade. Sin DOM y sin worker: recibe el núcleo ya cargado (lo prueban test/solido.test.mjs y nucleo3dworker.js).
//
// receta = { pasos: [...], ver: 'Pieza', caras: { Tejido: 's1.l1' } }, todo en milímetros y radianes, ya sin fórmulas:
//   { id, op: 'extruir', perfil, plano, de, a }      perfil sin relleno: superficie; con relleno: volumen
//   { id, op: 'girar', perfil, plano, eje: [[x, y], [x, y]], ang }   ang: una vuelta si no está
//   { id, op: 'unir' | 'restar' | 'cortar', a: 'id', b: ['id', …] }  cortar: lo que tienen en común
// perfil = { relleno: true, lineas: [['l1', [x, y], [x, y]], …] } o { relleno, circulo: ['c1', [x, y], r] }
// plano = { o: [x, y, z], x: [..], y: [..] }: un origen y dos direcciones perpendiculares de largo 1
//
// El número de una cara cambia al rehacer el sólido. Por eso cada una lleva de dónde salió: «s1.l1» es la que barre la línea l1 en el paso s1,
// «s1.base» y «s1.tapa» son las de los extremos. Una booleana dice en qué quedó cada cara (Modified, IsDeleted) y la procedencia pasa a esas.
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const PLANOS = { frontal: { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1] }, superior: { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0] }, lateral: { o: [0, 0, 0], x: [0, 1, 0], y: [0, 0, 1] } };
const HASH = 2147483647;

// Lo que crea el núcleo vive en la memoria de WebAssembly: no la limpia el navegador. Todo pasa por «g» y se suelta junto al terminar.
export function conNucleo(OC, haz) {
  const vivos = [], g = (x) => { if (x?.delete) vivos.push(x); return x; };
  try { return haz(g); } finally { for (const x of vivos.reverse()) if (!x.isDeleted?.()) x.delete(); }
}

export function construye(OC, g, receta) {
  const P = (p) => g(new OC.gp_Pnt(...p)), D = (d) => g(new OC.gp_Dir(...d));
  const lista = (l) => { g(l); const c = g(new OC.NCollection_List_TopoDS_Shape(l)), out = []; while (c.Size() > 0) { out.push(g(c.First())); c.RemoveFirst(); } return out; };
  const clave = (s) => OC.ReplicadShapeHasher.HashCode(s, HASH);
  const caras = (s) => { const out = [], e = g(new OC.TopExp_Explorer(s, OC.TopAbs_ShapeEnum.TopAbs_FACE, OC.TopAbs_ShapeEnum.TopAbs_SHAPE)), ya = new Map(); for (; e.More(); e.Next()) { const f = g(e.Current()), k = clave(f); if (ya.get(k)?.some((x) => x.IsSame(f))) continue; ya.set(k, [...(ya.get(k) ?? []), f]); out.push(f); } return out; };
  // [cara, procedencia] sueltas -> las caras del sólido, cada una con todas sus procedencias
  const reune = (forma, pares) => {
    const cs = caras(forma).map((f) => ({ f, de: new Set() })), por = new Map();
    for (const c of cs) { const k = clave(c.f); por.set(k, [...(por.get(k) ?? []), c]); }
    for (const [f, de] of pares) for (const c of por.get(clave(f)) ?? []) if (c.f.IsSame(f)) for (const q of de) c.de.add(q);
    return { forma, caras: cs };
  };
  const cuerpos = new Map();
  const dame = (id) => cuerpos.get(id) ?? (() => { throw Error(`El paso «${id}» no existe o va después.`); })();

  function barre(p) {
    const { o, x, y } = p.plano ?? PLANOS.superior, n = cruz(x, y), de = p.op === 'extruir' ? p.de ?? 0 : 0;
    const en = ([u, v]) => o.map((c, i) => c + u * x[i] + v * y[i] + de * n[i]);
    const w = g(new OC.BRepBuilderAPI_MakeWire()), bordes = [];
    const pon = (nombre, mk, medio) => { g(mk); if (!mk.IsDone()) throw Error(`«${nombre}» no se pudo construir.`); const e = g(mk.Edge()); w.Add(e); bordes.push([nombre, g(w.Edge()), medio]); };
    if (p.perfil.circulo) {
      const [nombre, c, r] = p.perfil.circulo;
      if (!(r > 0)) throw Error(`El radio de «${nombre}» debe ser mayor que cero.`);
      pon(nombre, new OC.BRepBuilderAPI_MakeEdge(g(new OC.gp_Circ(g(new OC.gp_Ax2(P(en(c)), D(n), D(x))), r))));
    } else for (const [nombre, a, b] of p.perfil.lineas) if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-7) pon(nombre, new OC.BRepBuilderAPI_MakeEdge(P(en(a)), P(en(b))), en([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])); // una línea que se cerró no barre nada
    if (!w.IsDone()) throw Error('Las líneas del perfil no forman una cadena.');
    let base = g(w.Wire());
    if (p.perfil.relleno) { const mf = g(new OC.BRepBuilderAPI_MakeFace(base, true)); if (!mf.IsDone()) throw Error('El relleno necesita un contorno cerrado.'); base = g(mf.Face()); }
    let mk;
    if (p.op === 'extruir') {
      const h = p.a - de; if (!(Math.abs(h) > 1e-7)) throw Error('La altura de la extrusión no puede ser cero.');
      mk = g(new OC.BRepPrimAPI_MakePrism(base, g(new OC.gp_Vec(...n.map((c) => c * h))), false, true));
    } else {
      const [a, b] = p.eje.map(en), ax = g(new OC.gp_Ax1(P(a), D(b.map((c, i) => c - a[i]))));
      mk = p.ang == null ? g(new OC.BRepPrimAPI_MakeRevol(base, ax, false)) : g(new OC.BRepPrimAPI_MakeRevol(base, ax, p.ang, false));
    }
    if (!mk.IsDone()) throw Error('No se pudo construir el sólido de este paso.');
    const mudas = [], pares = bordes.flatMap(([nombre, e, medio]) => { const fs = lista(mk.Generated(e)); if (!fs.length && medio) mudas.push([nombre, medio]); return fs.map((f) => [f, [`${p.id}.${nombre}`]]); });
    // En una vuelta completa el núcleo no dice de qué línea sale cada disco plano. El punto medio de la línea solo está en la cara que ella barre
    if (p.op === 'girar' && mudas.length) for (const f of caras(mk.Shape())) if (!pares.some(([q]) => q.IsSame(f))) for (const [nombre, medio] of mudas) {
      const d = g(new OC.BRepExtrema_DistShapeShape(g(g(new OC.BRepBuilderAPI_MakeVertex(P(medio))).Vertex()), f));
      if (d.IsDone() && d.Value() < 1e-6) pares.push([f, [`${p.id}.${nombre}`]]);
    }
    if (p.perfil.relleno && (p.op === 'extruir' || p.ang != null)) pares.push([g(mk.FirstShape()), [`${p.id}.base`]], [g(mk.LastShape()), [`${p.id}.tapa`]]);
    return reune(g(mk.Shape()), pares);
  }

  function booleana(p) {
    const A = dame(p.a), Bs = [p.b].flat().map(dame);
    const op = g(new OC[{ unir: 'BRepAlgoAPI_Fuse', restar: 'BRepAlgoAPI_Cut', cortar: 'BRepAlgoAPI_Common' }[p.op]]());
    const la = g(new OC.NCollection_List_TopoDS_Shape()), lb = g(new OC.NCollection_List_TopoDS_Shape());
    g(la.Append(A.forma)); for (const b of Bs) g(lb.Append(b.forma));
    op.SetArguments(la); op.SetTools(lb); op.SetNonDestructive(true); // los cuerpos de antes siguen existiendo
    op.Build(g(new OC.Message_ProgressRange()));
    if (op.HasErrors()) throw Error('La operación entre estos cuerpos falló.');
    // Sin SimplifyResult: juntaría dos caras al mismo nivel en una, y una cara con nombre crecería sin aviso
    const pares = [A, ...Bs].flatMap((c) => c.caras).flatMap(({ f, de }) => { if (!de.size) return []; const m = lista(op.Modified(f)); return (m.length ? m : op.IsDeleted(f) ? [] : [f]).map((q) => [q, de]); });
    return reune(g(op.Shape()), pares);
  }

  for (const p of receta.pasos) {
    try {
      if (cuerpos.has(p.id)) throw Error(`El paso «${p.id}» está repetido.`);
      cuerpos.set(p.id, p.op === 'extruir' || p.op === 'girar' ? barre(p) : booleana(p));
    } catch (e) { throw Object.assign(Error(typeof e === 'number' || e instanceof (globalThis.WebAssembly?.Exception ?? Array) ? 'El núcleo no pudo con este paso.' : e.message), { paso: p.id }); }
  }
  return cuerpos;
}

export function area(OC, g, forma) { const q = g(new OC.GProp_GProps()); OC.BRepGProp.SurfaceProperties(forma, q, false, false); return q.Mass(); }
export function volumen(OC, g, forma) { const q = g(new OC.GProp_GProps()); OC.BRepGProp.VolumeProperties(forma, q, false, false, false); return q.Mass(); }

// Las caras con nombre: { area, partes }. partes 0: la cara desapareció. area suma todas las partes, también las de cavidades en el caso del cuerpo.
export function mideCaras(OC, g, cuerpo, nombres = {}) {
  return Object.fromEntries(Object.entries(nombres).map(([n, de]) => { const c = cuerpo.caras.filter((x) => x.de.has(de)); return [n, { area: c.reduce((s, x) => s + area(OC, g, x.f), 0), partes: c.length }]; }));
}

// Los triángulos para mostrar el sólido. No sirven para calcular: son muy alargados
// grupos: [primer índice, cuántos, procedencias] de cada cara
export function triangulos(OC, g, { forma, caras }, tol = 0.05, ang = 0.2) {
  const m = g(OC.ReplicadMeshExtractor.extract(forma, tol, ang, false)), b = OC.wasmMemory.buffer; // se pide después de extraer: la memoria pudo crecer
  const copia = (T, p, n) => new T(b, p, n).slice();
  const por = new Map(caras.map((c) => [OC.ReplicadShapeHasher.HashCode(c.f, HASH), [...c.de]])), q = copia(Int32Array, m.getFaceGroupsPtr(), m.getFaceGroupsSize()), grupos = [];
  for (let i = 0; i < q.length; i += 3) grupos.push([q[i], q[i + 1], por.get(q[i + 2]) ?? []]);
  return { grupos, v: copia(Float32Array, m.getVerticesPtr(), m.getVerticesSize()), n: copia(Float32Array, m.getNormalsPtr(), m.getNormalsSize()), t: copia(Uint32Array, m.getTrianglesPtr(), m.getTrianglesSize()) };
}

export function resuelve(OC, receta) {
  return conNucleo(OC, (g) => {
    const cs = construye(OC, g, receta), id = receta.ver ?? receta.pasos.at(-1).id, c = cs.get(id);
    if (!c) throw Error(`No hay un cuerpo «${id}».`);
    return { vol: volumen(OC, g, c.forma), area: area(OC, g, c.forma), caras: mideCaras(OC, g, c, receta.caras), nCaras: c.caras.length, sinOrigen: c.caras.filter((x) => !x.de.size).length, ...(receta.vista === false ? {} : { tri: triangulos(OC, g, c) }) };
  });
}
