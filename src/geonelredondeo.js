// Geonel no devuelve el historial de las caras. Reconocer las superficies
// anteriores por distancia a la cara recortada y las nuevas por sus vecinas.
import { EPS } from './geonelperfil.js';
import { incidencias, identifica } from './geonelaristas.js';

const ambiguo = () => { throw Error('Cara sin procedencia verificable.'); };
export async function anterior(caras, punto, uno, cad) {
  let padre;
  for (const c of caras) {
    c.hoja ??= await uno('extractSrf',{faces:{shape:c.forma,face:c.indice},copy:true});
    const r = await cad.closestPt({shapes:c.hoja,to:punto});
    for (const q of r.shapes) q.delete();
    if (!r.ok || !Number.isFinite(r.values?.distance)) ambiguo();
    if (r.values.distance <= EPS) {
      if (padre) ambiguo();
      padre = c;
    }
  }
  return padre;
}

const vecinas = c => [...new Set(c.bordes.flatMap(e=>e.caras))].filter(v=>v!==c);
function nombra(nuevas, elegidas, id) {
  // En el límite puede desaparecer una cara lateral completa.
  if (elegidas.length===1 && nuevas.length===1) nuevas[0].clave = elegidas[0].clave;
  for (const c of nuevas) {
    const padres = vecinas(c).map(v=>v.padre).filter(Boolean);
    const posibles = elegidas.filter(e=>e.caras.every(f=>padres.includes(f)));
    if (posibles.length === 1) c.clave = posibles[0].clave;
  }
  // El parche de esquina limita con las bandas generadas por sus aristas.
  // Una continuación tangente pertenece a la misma banda.
  let pendientes = nuevas.filter(c=>!c.clave);
  while (pendientes.length) {
    const cambios = [];
    for (const c of pendientes) {
      const vs = vecinas(c), claves = [...new Set(vs.map(v=>v.clave).filter(Boolean))];
      if (!claves.length) continue;
      if (claves.length === 1 && (!vs.some(v=>!v.padre && !v.clave) || elegidas.length===1))
        cambios.push([c,claves[0]]);
      else if (claves.length >= 3 && vs.every(v=>v.clave))
        cambios.push([c,claves.sort((a,b)=>a.slice(1)-b.slice(1)).join('_')]);
    }
    if (!cambios.length) ambiguo();
    for (const [c,k] of cambios) c.clave = k;
    pendientes = pendientes.filter(c=>!c.clave);
  }
  for (const c of nuevas) c.de = [id+'.'+c.clave];
}

export async function suaviza(a, previas, p, pasos, uno, cad) {
  if (a.dim!==3) throw Error('Solo se redondean las aristas de una pieza con volumen.');
  if (!(p.r>EPS)) throw Error('La medida debe ser mayor que cero.');
  const red = p.op==='redondear', formas = [], caras = [];
  const fallo = () => { throw Error(red ? 'Este redondeo no cabe en la pieza. Prueba con un radio menor o con menos aristas.' : 'Este chaflán no cabe en la pieza. Prueba con una distancia menor o con menos aristas.'); };
  const todas = [];
  for (const shape of a.formas) {
    const es = await incidencias([shape],previas,uno);
    for (const e of es) if (e.caras.length===2) {
      e.id = identifica(e,pasos);
      todas.push(e);
    }
  }
  for (const [clave,id] of Object.entries(p.aristas)) {
    const grupo = todas.filter(e=>e.id===id.split('|').sort().join('|'));
    if (!grupo.length) throw Error('La arista «'+id+'» ya no está en la pieza.');
    for (const e of grupo) e.clave = clave;
  }
  for (const shape of a.formas) {
    const padres = previas.filter(c=>c.forma===shape);
    const elegidas = todas.filter(e=>e.shape===shape && e.clave);
    if (!elegidas.length) { formas.push(shape); caras.push(...padres); continue; }
    const edges = elegidas.map(({edge})=>({shape,edge}));
    let forma;
    try {
      forma = red ? await uno('filletEdge',{edges,radius:p.r}) : await uno('chamferEdge',{edges,distance:p.r});
    } catch (e) {
      if (e instanceof WebAssembly.RuntimeError || e instanceof RangeError) throw e;
      fallo();
    }
    if (forma.kind!=='solid' || !(forma.volume>0)) fallo();
    const resultado = [];
    for (const f of forma.faces()) {
      const padre = await anterior(padres,f.point,uno,cad);
      resultado.push({forma,indice:f.face,area:f.area,point:f.point,normal:f.normal,padre,de:padre?.de.slice() ?? []});
    }
    const nuevas = resultado.filter(c=>!c.padre);
    if (!nuevas.length) fallo();
    await incidencias([forma],resultado,uno);
    nombra(nuevas,elegidas,p.id);
    formas.push(forma);
    caras.push(...resultado);
  }
  return {dim:3,formas,caras};
}
