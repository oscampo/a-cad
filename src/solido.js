// De una receta a sólidos con OpenCascade. Sin DOM y sin worker: recibe el núcleo ya cargado (lo prueban test/solido.test.mjs y nucleo3dworker.js).
//
// receta = { pasos: [...], ver: 'Pieza', caras: { Tejido: 's1.l1' } }, todo en milímetros y radianes, ya sin fórmulas:
//   { id, op: 'extruir', perfil, plano, de, a }      perfil sin relleno: superficie; con relleno: volumen
//   { id, op: 'girar', perfil, plano, eje: [[x, y], [x, y]], ang }   ang: una vuelta si no está
//   { id, op: 'unir' | 'restar' | 'cortar', a: 'id', b: ['id', …], junta }  cortar: lo que tienen en común. junta: une las caras que quedan al mismo nivel
// perfil = { relleno: true, lineas: [['l1', [x, y], [x, y]], …], puntas: ['p1', …] (donde empieza cada línea y, si no cierra, donde termina la última) } o { relleno, circulo: ['c1', [x, y], r] }. Un arco lleva un cuarto dato: un punto
// por donde pasa. Un relleno puede traer huecos: [otro perfil, …]
// plano = { o: [x, y, z], x: [..], y: [..] }: un origen y dos direcciones perpendiculares de largo 1
//
// El número de una cara cambia al rehacer el sólido. Por eso cada una lleva de dónde salió: «s1.l1» es la que barre la línea l1 en el paso s1,
// «s1.base» y «s1.top» son las de los extremos. Una booleana dice en qué quedó cada cara (Modified, IsDeleted) y la procedencia pasa a esas.
// Una arista se llama por las dos caras que la comparten, «s1.base|s1.l1», o por el punto del perfil que la barre, «s1.p3»: dos líneas pueden tocarse en
// los dos extremos, y el extremo de una superficie tiene una sola cara. Así la identifica quien la use, también al pasar la pieza a otro programa.
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Los tres planos, con y hacia arriba: el frontal es la hoja 2D. Cada uno se mira desde el lado positivo de su eje, hacia donde crece una extrusión
export const PLANOS = { frontal: { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0] }, superior: { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, -1] }, lateral: { o: [0, 0, 0], x: [0, 0, -1], y: [0, 1, 0] } };
// El nombre del plano al que es paralelo uno guardado, o null
export const baseDe = (plano) => Object.keys(PLANOS).find((b) => String(PLANOS[b].x) === String(plano.x) && String(PLANOS[b].y) === String(plano.y)) ?? null;
const HASH = 2147483647;
const VUELTA = 2 * Math.PI, MIN = 1e-7;

// A qué distancia con signo del eje quedan los puntos del perfil: si hay de los dos lados, el sólido se metería en sí mismo
function lados(perfil, [a, b]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = (p) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l;
  if (perfil.circulo) { const [, c, r] = perfil.circulo; return [d(c) - r, d(c) + r]; }
  return perfil.lineas.flatMap(([, p, q, m]) => [d(p), d(q), ...(m ? topesDeArco(p, m, q, [(a[1] - b[1]) / l, (b[0] - a[0]) / l]).map(d) : [])]);
}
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

  function barre(p) {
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
      const [A, B] = p.eje, fuera = ([u, v]) => Math.abs((B[0] - A[0]) * (v - A[1]) - (B[1] - A[1]) * (u - A[0])) / Math.hypot(B[0] - A[0], B[1] - A[1]) > MIN;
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
      const c = en(lineas[i]?.[1] ?? lineas.at(-1)[2]), v = vs.find(([, q]) => Math.hypot(...q.map((x, j) => x - c[j])) < 1e-6); if (!v) return;
      for (const e of lista(mk.Generated(v[0]))) marcas.push([e, `${p.id}.${n}`]);
    });
    if (!p.perfil.relleno && p.op === 'extruir') for (const [nombre, e] of bordes) marcas.push([g(mk.FirstShape(e)), orden('base', nombre)], [g(mk.LastShape(e)), orden('top', nombre)]);
    const dim = p.perfil.relleno ? 3 : 2, forma = g(mk.Shape());
    if (!tiene(forma, dim === 3 ? 'SOLID' : 'FACE')) throw Error('El perfil está sobre el eje de giro y no genera nada.');
    if (!sano(forma)) throw Error('Este paso da una pieza que se cruza o se toca a sí misma.');
    return { dim, marcas, ...reune(forma, pares) };
  }

  function booleana(p) {
    const A = dame(p.a), Bs = [p.b].flat().map(dame);
    // Un volumen y una superficie no se unen, y a un volumen no se le quita una superficie
    if (p.op === 'unir' && Bs.some((b) => b.dim !== A.dim)) throw Error('No se puede unir un volumen con una superficie.');
    if (p.op === 'restar' && Bs.some((b) => b.dim < A.dim)) throw Error('A un volumen no se le puede restar una superficie.');
    const dim = p.op === 'cortar' ? Math.min(A.dim, ...Bs.map((b) => b.dim)) : A.dim;
    const op = g(new OC[{ unir: 'BRepAlgoAPI_Fuse', restar: 'BRepAlgoAPI_Cut', cortar: 'BRepAlgoAPI_Common' }[p.op]]());
    const la = g(new OC.NCollection_List_TopoDS_Shape()), lb = g(new OC.NCollection_List_TopoDS_Shape());
    g(la.Append(A.forma)); for (const b of Bs) g(lb.Append(b.forma));
    op.SetArguments(la); op.SetTools(lb); op.SetNonDestructive(true); // los cuerpos de antes siguen existiendo
    op.Build(g(new OC.Message_ProgressRange()));
    if (op.HasErrors()) throw Error('La operación entre estos cuerpos falló.');
    const forma = g(op.Shape());
    if (!tiene(forma, dim === 3 ? 'SOLID' : 'FACE')) throw Error('Esta operación no deja nada.'); // un cero pasaría por un resultado
    if (!sano(forma)) throw Error('El resultado de esta operación no es una pieza válida.');
    // Una operación que no cambia nada casi siempre es una extrusión hacia el otro lado: pasaría por un resultado
    if (p.op === 'restar') { const mide = (s) => (dim === 3 ? volumen : area)(OC, g, s), v = mide(A.forma); if (v - mide(forma) < 1e-9 * v) throw Error('Esta operación no le quita nada a la pieza. Revisa hacia qué lado va.'); }
    const trozos = (s) => sub(s, 'SOLID').length;
    if (p.op === 'unir' && dim === 3 && trozos(forma) >= trozos(A.forma) + Bs.reduce((s, b) => s + trozos(b.forma), 0)) throw Error('Esta operación no toca la pieza. Revisa hacia qué lado va.');
    const queda = (s) => { const m = lista(op.Modified(s)); return m.length ? m : op.IsDeleted(s) ? [] : [s]; };
    // viene: de qué cara de cada cuerpo sale, [cuerpo, cara]
    const pares = [A, ...Bs].flatMap((c, i) => c.caras.flatMap(({ f, de }, j) => queda(f).map((q) => [q, de, `${i} ${j}`])));
    const marcas = [A, ...Bs].flatMap((c) => c.marcas).flatMap(([e, n]) => queda(e).map((q) => [q, n])), r = { dim, marcas, ...reune(forma, pares) };
    return (p.junta && juntas(r, pares)) || r;
  }

  // Dos caras en la misma superficie que esta operación puso una junto a la otra pasan a ser una, con las procedencias de las dos. Las que ya estaban separadas
  // dentro de un mismo cuerpo siguen así: las separó quien dibujó. El núcleo no deja leer en qué quedó cada cara (su historia no está en esta versión), y se
  // deduce: las aristas que no se quitan siguen siendo las mismas. Devuelve null si no hay nada que juntar o si no se puede saber qué cara es cada una.
  function juntas({ dim, marcas, forma, caras: cs }, pares) {
    const mapa = () => { const m = new Map(); return { de: (s) => m.get(clave(s))?.find(([q]) => q.IsSame(s))?.[1], pon: (s, v) => { const k = clave(s); m.set(k, [...(m.get(k) ?? []), [s, v]]); } }; };
    const viene = cs.map(() => new Map()), nc = mapa(); cs.forEach((c, i) => nc.pon(c.f, i));
    for (const [f, , t] of pares) { const i = nc.de(f); if (i === undefined) continue; const [k, j] = t.split(' '); viene[i].set(k, new Set([...(viene[i].get(k) ?? []), j])); }
    // las aristas, con las caras a cada lado. Una costura está dos veces en la misma cara: no cuenta
    const aristasDe = (fs) => { const m = mapa(), out = []; fs.forEach((f, i) => { for (const e of sub(f, 'EDGE')) { let a = m.de(e); if (!a) m.pon(e, a = { e, en: [] }), out.push(a); a.en.push(i); } }); return { de: m.de, l: out.filter((a) => new Set(a.en).size === a.en.length) }; };
    const antes = aristasDe(cs.map((c) => c.f));
    const separadas = ([i, j]) => [...viene[i]].some(([k, a]) => { const b = viene[j].get(k); return b && ![...a].some((x) => b.has(x)); });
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
      cuerpos.set(p.id, p.op === 'extruir' || p.op === 'girar' ? barre(p) : booleana(p));
    } catch (e) {
      if (e instanceof WebAssembly.RuntimeError || e instanceof RangeError) throw e; // el núcleo quedó dañado: no es culpa de la pieza
      throw Object.assign(Error(e instanceof Error ? e.message : 'El núcleo no pudo con este paso.'), { paso: p.id }); // lo que no es Error viene de C++
    }
  }
  return cuerpos;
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
  const sub = partes(OC, g), clave = (s) => OC.ReplicadShapeHasher.HashCode(s, HASH), por = new Map(), cs = {}, as = {}, de = new Map(), R = (x) => +x.toPrecision(12);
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
    const id = a.marca ?? ids.join('|'), o = as[id] ??= [0, 0, []]; o[0] += L; o[1]++; o[2] = [...new Set([...o[2], ...ids])].sort(); de.set(clave(a.e), id);
  }
  for (const [k, o] of Object.entries(cs)) if (o[2] === k) o.length = 2;
  for (const [k, o] of Object.entries(as)) if (o[2].join('|') === k) o.length = 2; // sus caras ya están en el id
  for (const o of [cs, as]) for (const k of Object.keys(o)) o[k][0] = R(o[k][0]);
  return { caras: cs, aristas: as, de };
}

// Los triángulos para mostrar el sólido. No sirven para calcular: son muy alargados
// grupos: [primer índice, cuántos, procedencias] de cada cara. lineas: { v, grupos: [primer punto, cuántos, id] }, las aristas en tramos de dos puntos
export function triangulos(OC, g, { forma, caras }, aristas = new Map(), tol = 0.05, ang = 0.2) {
  const m = g(OC.ReplicadMeshExtractor.extract(forma, tol, ang, false)), b = OC.wasmMemory.buffer; // se pide después de extraer: la memoria pudo crecer
  const copia = (T, p, n) => new T(b, p, n).slice();
  const por = new Map(caras.map((c) => [OC.ReplicadShapeHasher.HashCode(c.f, HASH), [...c.de]])), q = copia(Int32Array, m.getFaceGroupsPtr(), m.getFaceGroupsSize()), grupos = [];
  for (let i = 0; i < q.length; i += 3) grupos.push([q[i], q[i + 1], por.get(q[i + 2]) ?? []]);
  const l = g(OC.ReplicadEdgeMeshExtractor.extract(forma, tol, ang)), b2 = OC.wasmMemory.buffer, lg = new Int32Array(b2, l.getEdgeGroupsPtr(), l.getEdgeGroupsSize()), lineas = { v: new Float32Array(b2, l.getLinesPtr(), l.getLinesSize()).slice(), grupos: [] };
  for (let i = 0; i < lg.length; i += 3) { const id = aristas.get(lg[i + 2]); if (id) lineas.grupos.push([lg[i], lg[i + 1], id]); }
  return { grupos, lineas, v: copia(Float32Array, m.getVerticesPtr(), m.getVerticesSize()), n: copia(Float32Array, m.getNormalsPtr(), m.getNormalsSize()), t: copia(Uint32Array, m.getTrianglesPtr(), m.getTrianglesSize()) };
}

export function resuelve(OC, receta) {
  return conNucleo(OC, (g) => {
    const cs = construye(OC, g, receta), id = receta.ver ?? receta.pasos.at(-1).id, c = cs.get(id);
    if (!c) throw Error(`No hay un cuerpo «${id}».`);
    const { caras, aristas, de } = censo(OC, g, c);
    // vol solo si hay material: OpenCascade da un número, incluso negativo, para una superficie abierta
    return { dim: c.dim, ...(c.dim === 3 ? { vol: volumen(OC, g, c.forma) } : {}), area: area(OC, g, c.forma), caras: mideCaras(OC, g, c, receta.caras), nCaras: c.caras.length, sinOrigen: c.caras.filter((x) => !x.de.size).length, partes: { caras, aristas }, ...(receta.vista === false ? {} : { tri: triangulos(OC, g, c, de) }) };
  });
}

// La pieza como estaba antes de la operación que falló, para mostrarla junto al aviso. null si falla desde el primer paso
export function antesDe(OC, receta, paso) {
  const pasos = receta.pasos.slice(0, receta.pasos.findIndex((p) => p.id === paso.replace('+', ''))); if (!pasos.length) return null;
  try { return resuelve(OC, { pasos, ver: pasos.at(-1).id }).tri; } catch (e) { return null; }
}
