// Adaptador experimental de recetas A-CAD. Una llamada posee todos los Shape
// que crea, incluidas las curvas intermedias y las piezas de una partición.
import { lazosDe } from './lazos.js';
import { suaviza, anterior } from './geonelredondeo.js';
import { dividir } from './geoneldivision.js';
import { inventario } from './geonelaristas.js';
import { PLANOS, lados, compruebaResta, compruebaUnion } from './solido.js';
import { EPS, perfilValidado, material, sobre } from './geonelperfil.js';

const vuelta = Math.PI * 2, grados = a => a * 360 / vuelta;
const xyz = (p, z) => [p.x, p.y, z];
const suma = (a, b) => a.map((x, i) => x + b[i]);
const resta = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cruz = (a, b) => a.map((_, i) => a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3]);
const cerca = (a, b) => Math.abs(a - b) <= EPS;
const igual = (a, b) => Math.abs(a - b) <= EPS * Math.max(1, Math.abs(b));
const total = (items, f) => items.reduce((s, x) => s + f(x), 0);
const operaciones = { unir: 'union', restar: 'difference', cortar: 'intersection' };

// Localizar la superficie generadora en el sistema del croquis, nunca por el
// número de cara. Una región coplanaria puede pertenecer a dos pasos.
function procedencia(p, lazos) {
  const { o, x, y } = p.plano ?? PLANOS.frontal, n = cruz(x, y);
  const ladosPerfil = lazos.flat();
  const nombres = q => ladosPerfil.filter(e => sobre(e, q)).map(e => e.nombre);
  const tapada = p.perfil.relleno;
  const [a, b] = p.eje ?? [[0, 0], [1, 0]], dir = resta(b, a), L = Math.hypot(...dir);
  const u = dir.map(k => k / L), v = [-u[1], u[0]];
  const ang = p.ang ?? vuelta;
  return point => {
    const d = resta(point, o), X = dot(d, x), Y = dot(d, y), Z = dot(d, n);
    if (p.op === 'extruir') {
      const de = p.de ?? 0;
      if (Z < Math.min(p.a, de) - EPS || Z > Math.max(p.a, de) + EPS) return [];
      const xy = { x: X, y: Y };
      if (tapada && (cerca(Z, de) || cerca(Z, p.a)) && material(lazos, xy)) return [cerca(Z, de) ? 'base' : 'top'];
      return nombres(xy);
    }
    const w = resta([X, Y], a), t = dot(w, u), h = dot(w, v);
    const perfil = r => ({ x: a[0] + t * u[0] + r * v[0], y: a[1] + t * u[1] + r * v[1] });
    if (tapada && !cerca(Math.abs(ang), vuelta)) {
      if (cerca(Z, 0) && material(lazos, perfil(h))) return ['base'];
      const c = Math.cos(ang), s = Math.sin(ang);
      if (cerca(Z * c, h * s) && material(lazos, perfil(h * c + Z * s))) return ['top'];
    }
    const r = Math.hypot(h, Z);
    return [...new Set([...nombres(perfil(r)), ...nombres(perfil(-r))])];
  };
}

async function clasifica(formas, origenes) {
  const caras = [];
  for (const forma of formas) {
    for (const f of forma.faces()) {
      const de = [];
      for (const [id, buscar] of await origenes(f.point)) {
        const nombres = buscar(f.point);
        if (nombres.length > 1) throw Error('Procedencia ambigua en ' + id);
        if (nombres.length) de.push(id + '.' + nombres[0]);
      }
      if (!de.length || !(f.area > 0 && Number.isFinite(f.area))) throw Error('Cara sin procedencia verificable.');
      caras.push({ forma, point:f.point, normal:f.normal, indice: f.face, area: f.area, de });
    }
  }
  return caras;
}

function triangula(formas, caras) {
  const mallas = formas.map(f => f.mesh());
  const v = new Float32Array(total(mallas, m => m.positions.length)), n = new Float32Array(v.length);
  const t = new Uint32Array(total(mallas, m => m.triangles.length)), grupos = [];
  let pos = 0, it = 0;
  mallas.forEach((m, i) => {
    const porCara = new Map(caras.filter(c => c.forma === formas[i]).map(c => [c.indice, c.omitir ? null : c.de]));
    if (!m.triangles.length || m.triangles.length !== 3 * m.faces.length || m.positions.length !== m.normals.length ||
        !m.positions.every(Number.isFinite) || !m.normals.every(Number.isFinite)) throw Error('Malla 3D inválida.');
    v.set(m.positions, pos); n.set(m.normals, pos);

    m.faces.forEach((id, j) => {
      const de = porCara.get(id);
      if (de === null) return;
      if (!de) throw Error('Triángulo sin cara.');
      if (grupos.at(-1)?.[2] !== de) grupos.push([it, 0, de]);

      grupos.at(-1)[1] += 3;
      for (let k = 0; k < 3; k++) {
        const ix = m.triangles[3 * j + k];
        if (ix >= m.positions.length / 3) throw Error('Índice fuera de la malla.');
        t[it++] = pos / 3 + ix;
      }
    });
    pos += m.positions.length;
  });
  // Los parches de una misma cara pueden venir separados en la malla STEP.
  const porGrupo = new Map(), indices = new Uint32Array(it);
  for (const [i,c,de] of grupos) {
    if (!porGrupo.has(de)) porGrupo.set(de,[]);
    porGrupo.get(de).push(t.subarray(i,i+c));
  }
  grupos.length = 0; it = 0;
  for (const [de,bloques] of porGrupo) {
    const i = it;
    for (const bloque of bloques) { indices.set(bloque,it); it += bloque.length; }
    grupos.push([i,it-i,de]);
  }
  return { v, n, t: indices, grupos };
}

export async function resuelveGeonel(g, receta) {
  const vivos = new Set(), cuerpos = new Map(), cad = g.cad;
  let paso;
  async function ejecutar(cmd, args) {
    const r = await cad[cmd](args);
    for (const f of r.shapes) vivos.add(f);
    if (!r.ok || !r.shapes.length || r.refused) throw Error(cmd + ': ' + (r.why || 'resultado incompleto'));
    return r.shapes;
  }
  async function uno(cmd, args) {
    const fs = await ejecutar(cmd, args);
    if (fs.length !== 1) throw Error('Se esperaba un solo cuerpo en ' + cmd);
    return fs[0];
  }
  async function curva(l, z) {
    if (l[0].circulo) return uno('circle', { center: xyz(l[0].c, z), radius: l[0].r });
    const cerrado = Math.hypot(l[0].a.x - l.at(-1).b.x, l[0].a.y - l.at(-1).b.y) < EPS;
    if (l.length > 1 && l.every(e => !e.c)) {
      const points = l.map(e => xyz(e.a, z));
      if (!cerrado) points.push(xyz(l.at(-1).b, z));
      return uno('polyline', { points, closed: cerrado });
    }
    const shapes = [];
    for (const e of l) shapes.push(e.c
      ? await uno('arc', { center: xyz(e.c, z), start: xyz(e.a, z), angle: grados(e.sweep) * (e.startIsA ? 1 : -1) })
      : await uno('line', { from: xyz(e.a, z), to: xyz(e.b, z) }));
    return shapes.length === 1 ? shapes[0] : uno('join', { shapes });
  }
  async function barrer(p) {
    const lazos = lazosDe(p.perfil);
    if (!lazos) return barrerUno(p);
    const piezas = [];
    for (const perfil of lazos) piezas.push(await barrerUno({...p,perfil}));
    const buscar = punto => [...new Set(piezas.flatMap(c=>c.fuentes.get(p.id)(punto)))];
    return {...piezas[0], formas:piezas.flatMap(c=>c.formas), fuentes:new Map([[p.id,buscar]])};
  }
  async function barrerUno(p) {
    const { lazos, area, largo } = perfilValidado(p.perfil);
    const dim = p.perfil.relleno ? 3 : 2, de = p.de ?? 0;
    let forma;
    if (p.op === 'extruir') {
      const h = p.a - de;
      if (!Number.isFinite(h) || Math.abs(h) <= EPS) throw Error('La altura de la extrusión no puede ser cero.');
      const curves = [];
      for (const l of lazos) curves.push(await curva(l, 0));
      forma = await uno('extrudeCrv', { curves, height: Math.abs(h), direction: 'front', cap: dim === 3, closed: dim === 3 });
      // El sentido de la normal de una curva puede invertir el barrido.
      // Fijar el intervalo en coordenadas locales antes de orientar la pieza.
      const { min, max } = forma.box();
      if (!igual(max[2] - min[2], Math.abs(h))) throw Error('Extensión fuera del plano del croquis.');
      const dz = Math.min(de, p.a) - min[2];
      if (dz) forma = await uno('move', { shapes: forma, from: [0,0,0], to: [0,0,dz] });
      if (!igual(forma.area(), largo * Math.abs(h) + (dim === 3 ? 2 * area : 0)) ||
          (dim === 3 && !igual(forma.volume, area * Math.abs(h)))) throw Error('La extrusión no coincide con el perfil.');
    } else {
      const [a, b] = p.eje, ang = p.ang ?? vuelta;
      if (!(Math.abs(ang) > EPS && Math.abs(ang) <= vuelta)) throw Error('Ángulo de giro inválido.');
      if (Math.hypot(...resta(a, b)) < EPS) throw Error('El eje de giro necesita dos puntos distintos.');
      const d = lados(p.perfil, p.eje);
      if (Math.min(...d) < -EPS && Math.max(...d) > EPS) throw Error('El perfil cruza el eje de giro.');
      if (d.every(k => Math.abs(k) <= EPS)) throw Error('El perfil sobre el eje no genera nada.');
      if (lazos.length > 1) throw Error('Geonel no admite este giro con huecos.');
      forma = await uno('revolve', { profile: await curva(lazos[0], 0), axisStart: [...a, 0], axisEnd: [...b, 0], angle: grados(ang), closed: dim === 3 });
    }
    if (p.plano) {
      const { o, x, y } = p.plano;
      forma = await uno('orient3Pt', { shapes: forma, from: [[0,0,0],[1,0,0],[0,1,0]], to: [o, suma(o,x), suma(o,y)] });
    }
    if (forma.kind !== (dim === 3 ? 'solid' : 'sheet')) throw Error('Dimensión inesperada de la pieza.');
    return { formas: [forma], dim, parcial: p.op === 'girar' && !cerca(Math.abs(p.ang ?? vuelta), vuelta), fuentes: new Map([[p.id, procedencia(p, lazos)]]) };
  }
  function dame(id) {
    if (!cuerpos.has(id)) throw Error('Paso desconocido: ' + id);
    return cuerpos.get(id);
  }
  async function combinar(p) {
    const a = dame(p.a), bs = [p.b].flat().map(dame);
    if (a.dim !== 3 || bs.some(b => b.dim !== 3)) throw Error('Geonel solo admite ' + p.op + ' entre sólidos.');
    // Mantener los parches coplanares separados. No descartar sólidos de una partición.
    const r = await g.many(operaciones[p.op], [cad.toStep(a.formas)], bs.map(b => cad.toStep(b.formas)), { merge: 'none' });
    if (!r.ok) throw Error('Geonel: ' + r.why);
    if (r.empty) throw Error('Esta operación no deja nada.');
    const formas = await ejecutar('open', r.step);
    if (formas.some(f => f.kind !== 'solid') || !igual(total(formas, f => f.volume), r.volume)) throw Error('Resultado STEP incompleto.');
    if (p.op === 'restar') compruebaResta(total(a.formas, f => f.volume), total(formas, f => f.volume));
    if (p.op === 'unir') compruebaUnion(a.formas.length + total(bs, b => b.formas.length), formas.length);
    return { formas, dim: 3, padres: [a, ...bs] };
  }
  // Una unión posterior puede reponer material que un corte había quitado.
  // Seguir únicamente ramas cuya frontera sigue pasando por el punto.
  async function origenes(cuerpo, punto) {
    const fuentes = new Map(), vistos = new Set();
    async function visitar(c) {
      if (vistos.has(c)) return;
      vistos.add(c);
      if (c !== cuerpo && (c.padres || c.parcial)) {
        const r = await cad.closestPt({ shapes: c.formas, to: punto });
        for (const f of r.shapes) f.delete();
        if (!r.ok || !Number.isFinite(r.values?.distance)) throw Error('Cara sin procedencia verificable.');
        if (r.values.distance > EPS) return;
      }
      if (c.caras) {
        const cara = await anterior(c.caras,punto,uno,cad);
        for (const nombre of cara?.de ?? []) {
          const [id,local] = nombre.split('.');
          fuentes.set(id,()=>[local]);
        }
      } else if (c.padres) {
        for (const padre of c.padres) await visitar(padre);
      } else {
        for (const [id, buscar] of c.fuentes) fuentes.set(id, buscar);
      }
    }
    await visitar(cuerpo);
    return fuentes;
  }
  const clasificar = c => c.caras ?? clasifica(c.formas, punto => origenes(c,punto));
  const pasos = new Map(receta.pasos.map(p => [p.id,p]));
  try {
    for (const p of receta.pasos) {
      paso = p.id;
      if (cuerpos.has(paso)) throw Error('Paso repetido: ' + paso);
      if (p.op === 'redondear' || p.op === 'achaflanar') {
        const a = dame(p.a);
        cuerpos.set(paso, await suaviza(a, await clasificar(a), p, pasos, uno, cad));
        continue;
      }
      if (p.op === 'dividir') {
        const a = dame(p.a), b = dame(p.b);
        cuerpos.set(paso, await dividir({a,b,p:pasos.get(p.b),g,uno,ejecutar,vivos,clasificar}));
        continue;
      }
      if (p.op === 'juntar') {
        const a = dame(p.a);
        cuerpos.set(paso,{...a,juntas:[...(a.juntas ?? []),p]});
        continue;
      }
      cuerpos.set(paso, p.op === 'extruir' || p.op === 'girar' ? await barrer(p) : await combinar(p));
    }
    paso = receta.ver ?? paso;
    const cuerpo = dame(paso), { formas, dim } = cuerpo;
    const caras = await clasificar(cuerpo);
    const area = total(formas, f => f.area()), vol = total(formas, f => f.volume);
    if (!caras.length || !igual(total(caras, f => f.area), area) || (dim === 3 && !(vol > 0 && Number.isFinite(vol))))
      throw Error('Medidas incoherentes del cuerpo.');
    const { partes, lineas, finales } = await inventario(formas, caras, receta, uno, cuerpo);
    const medidas = Object.fromEntries(Object.entries(receta.caras ?? {}).map(([k, origen]) => {
      const partes = finales.filter(f => f.de.includes(origen));
      return [k, { area: total(partes, f => f.area), partes: partes.length }];
    }));
    return { partes, dim, area: cuerpo.exterior ?? area, ...(dim === 3 ? { vol } : {}), caras: medidas, nCaras: finales.length, sinOrigen: 0,
      ...(receta.vista === false ? {} : { tri: { ...triangula(formas, caras), lineas } }) };
  } catch (error) {
    if (error instanceof WebAssembly.RuntimeError || error instanceof RangeError) throw error;
    throw Object.assign(Error(error.message || String(error)), { paso: error?.paso ?? paso });
  } finally {
    for (const forma of vivos) forma.delete();
  }
}
