// Geonel 0.2 no expone la incidencia arista-cara. Identificar el mismo
// borde en cada cara aislada, aun si cambia de sentido al extraerla.
import { EPS } from './geonelperfil.js';
import { PLANOS } from './solido.js';

const cerca = (a,b) => Math.abs(a-b) <= EPS;
const mismo = (a,b) => a.every((v,i) => cerca(v,b[i]));
function coincide(a,b) {
  return cerca(a.length,b.length) && mismo(a.middle,b.middle) &&
    ((mismo(a.begin,b.begin) && mismo(a.end,b.end)) || (mismo(a.begin,b.end) && mismo(a.end,b.begin)));
}

// El punto generador distingue incluso dos aristas con las mismas caras.
// Comprobar también los extremos para distinguir una arista recortada.
function marca(p, e, ids) {
  const {o,x,y} = p.plano ?? PLANOS.frontal;
  const local = q => [x,y].map(v => v.reduce((s,k,i) => s + k*(q[i]-o[i]),0));
  const puntos = [e.begin,e.middle,e.end];
  if(p.op === 'extruir') {
    const n = x.map((_,i) => x[(i+1)%3]*y[(i+2)%3]-x[(i+2)%3]*y[(i+1)%3]);
    const zs = puntos.map(q => n.reduce((s,k,i) => s+k*(q[i]-o[i]),0));
    if(!p.perfil.relleno) {
      for(const [nombre,z] of [['base',p.de ?? 0],['top',p.a]])
        if(zs.every(h => cerca(h,z))) return [...ids,p.id+'.'+nombre].sort().join('|');
    }
    if(zs.some(h => h < Math.min(p.de ?? 0,p.a)-EPS || h > Math.max(p.de ?? 0,p.a)+EPS)) return;
  }
  for(const {lineas,puntas=[]} of [p.perfil,...(p.perfil.huecos ?? [])]) {
    for(const [i,id] of puntas.entries()) {
      const a = lineas[i]?.[1] ?? lineas.at(-1)[2];
      if(p.op === 'extruir') {
        if(puntos.every(q => mismo(local(q),a))) return p.id+'.'+id;
      } else {
        const [b,c] = p.eje, u = c.map((v,j) => v-b[j]), L = Math.hypot(...u);
        const t = q => ((q[0]-b[0])*u[0]+(q[1]-b[1])*u[1])/L;
        const centro = o.map((v,j) => v+x[j]*b[0]+y[j]*b[1]);
        const r = Math.hypot(a[0]-b[0],a[1]-b[1]);
        if(puntos.every(q => cerca(t(local(q)),t(a)) && cerca(Math.hypot(...q.map((v,j)=>v-centro[j])),r))) return p.id+'.'+id;
      }
    }
  }
}

// Una arista compartida por dos regiones tiene dos copias en STEP.
// Conservar sus incidencias y dibujarla una sola vez.
export async function incidencias(formas, caras, uno) {
  const lista = [];
  for (const shape of formas) {
    const bordes = shape.edges().filter(e => e.kind !== 'seam' && e.length > EPS).map(e => ({...e,shape,caras:[]}));
    for (const c of caras.filter(c => c.forma === shape)) {
      const cara = c.hoja ??= await uno('extractSrf',{faces:{shape,face:c.indice},copy:true});
      c.bordes = [];
      for (const b of cara.edges()) {
        if (b.kind === 'seam' || b.length <= EPS) continue;
        const candidatos = bordes.filter(e => coincide(e,b));
        if (candidatos.length !== 1) throw Error('Procedencia ambigua en ' + c.de[0]);
        candidatos[0].caras.push(c);
      }
    }
    for (const e of bordes) {
      const previa = lista.find(q => q.shape !== shape && coincide(q,e));
      if (previa) previa.caras.push(...e.caras);
      else lista.push(e);
      for (const c of e.caras) c.bordes.push(previa ?? e);
    }
  }
  return lista;
}

const punto = (a,b) => a.reduce((s,x,i) => s+x*b[i],0);
function cilindro(c,pasos) {
  const [id,nombre] = (c.origen ?? c.de[0]).split('.');
  const p = pasos.get(id);
  if (p?.op !== 'extruir') return;
  const {o,x,y} = p.plano ?? PLANOS.frontal;
  for (const l of [p.perfil,...(p.perfil.huecos ?? [])]) {
    const e = l.circulo;
    if (e?.[0] === nombre) return {r:e[2],c:o.map((v,i)=>v+x[i]*e[1][0]+y[i]*e[1][1]),x,y};
    if (l.lineas?.some(([n,,,m])=>n===nombre && m)) return null;
  }
}
function compatible(a,b,pasos) {
  const u = cilindro(a,pasos), v = cilindro(b,pasos);
  if (u === null || v === null || !!u !== !!v) return false;
  if (!u) return mismo(a.normal,b.normal) && cerca(punto(a.normal,a.point),punto(a.normal,b.point));
  const d = u.c.map((x,i)=>x-v.c[i]);
  return cerca(u.r,v.r) && [u.x,u.y].every(x=>cerca(punto(x,d),0) && cerca(Math.hypot(punto(x,v.x),punto(x,v.y)),1));
}

// Agrupar parches en la topología de A-CAD. Los parches STEP conservan su
// geometría para la triangulación y las referencias a los nombres originales.
function agrupa(caras,bordes,pasos,juntas) {
  const orden = [...pasos.keys()], rango = id => orden.indexOf(id.split('.')[0]);
  const une = (a,b) => {
    const ids = [...new Set([...a.de,...b.de])].sort((x,y)=>rango(x)-rango(y));
    const A = a.de, B = b.de; for (const c of caras) if (c.de===A || c.de===B) c.de = ids;
  };
  const vecinas = () => bordes.flatMap(e => {
    const cs = [...new Set(e.caras.filter(c=>!c.omitir))];
    if (cs.length !== 2 || cs[0].de===cs[1].de || cs.some(c=>c.interna)) return [];
    return compatible(cs[0],cs[1],pasos) ? [cs] : [];
  });
  for (const c of caras.filter(c=>c.interna && !c.omitir)) {
    if (c.omitir) continue;
    const duplicada = caras.find(q=>q.interna && q.forma!==c.forma && q.de[0]===c.de[0] &&
      cerca(q.area,c.area) && q.bordes.length===c.bordes.length && q.bordes.every(e=>c.bordes.includes(e)));
    if (!duplicada) throw Error('No se pudo saber qué región es cada una.');
    duplicada.omitir = true;
  }
  for (const p of pasos.values()) if (p.junta) {
    const nuevos = new Set([p.b].flat());
    // El solape A+B comparte una cara de origen con A y otra con B.
    // Decidir todas las uniones antes de que une() cambie las procedencias.
    const viene = c => c.de.some(id=>nuevos.has(id.split('.')[0]));
    const pares = vecinas().filter(([a,b]) => {
      if ([a,b].some(c=>c.origen && c.origen!==c.de[0])) return false;
      const va = viene(a), vb = viene(b);
      return va !== vb || (va && a.de.some(id=>b.de.includes(id)));
    });
    for (const [a,b] of pares) if (a.de!==b.de) une(a,b);
  }
  for (const p of juntas) {
    const elegida = c => c.de.some(id=>p.caras.includes(id));
    for (const [a,b] of vecinas()) if (elegida(a) && elegida(b)) une(a,b);
    if (!caras.some(c => p.caras.every(id=>c.de.includes(id)))) throw Object.assign(Error('Estas caras no se pueden unir: deben tocarse y estar en la misma superficie.'),{paso:p.id});
  }
  const gemelas = new Map();
  for (const [a,b] of vecinas()) {
    const q = [a.de[0],b.de[0]].sort();
    if (q[0]!==q[1]) gemelas.set(q.join('|'),q);
  }
  return [...gemelas.values()].sort();
}

export function identifica(e,pasos) {
  const originales = new Set(e.caras.flatMap(c => c.origen ? [c.origen] : c.de));
  for (const [pid,p] of pasos) {
    if (!p.perfil) continue;
    const fuentes = [...originales].filter(id=>id.startsWith(pid+'.'));
    if (!fuentes.length) continue;
    e.marca = marca(p,e,fuentes);
    if (e.marca) return e.marca;
  }
  return e.caras.map(c=>c.de[0]).sort().join("|");
}

export async function inventario(formas, caras, receta, uno, cuerpo) {
  const cs = {}, aristas = {}, grupos = [], segmentos = [];
  const pasos = new Map(receta.pasos.map(p => [p.id,p]));
  const bordes = await incidencias(formas,caras,uno);
  const gemelas = agrupa(caras,bordes,pasos,cuerpo.juntas ?? []);
  const gruposCara = new Map();
  for (const c of caras) if (!c.omitir) gruposCara.set(c.de,(gruposCara.get(c.de) ?? 0)+c.area);
  const finales = [];
  for (const [de,area] of gruposCara) {
    finales.push({de,area});
    for (const id of de) {
      const c = cs[id] ??= [0,0,de[0]];
      c[0]+=area; c[1]++;
      if (id===de[0]) c[2]=id;
    }
  }
  for (const [id,c] of Object.entries(cs)) if (id===c[2]) c.length=2;
  const regiones = {};
  for (const [forma,nombres] of cuerpo.regiones ?? []) {
    const suyas = caras.filter(c=>c.forma===forma).map(c=>c.de[0]);
    for (const id of nombres) {
      const r = regiones[id] ??= [0,0,[]];
      r[0]+=forma.volume; r[1]++; r[2]=[...new Set([...r[2],...suyas])].sort();
    }
  }
  const tramos = new Map();
  for (const e of bordes) {
    if (e.caras.length>1 && new Set(e.caras.map(c=>c.de)).size===1) continue;
    const ids = [...new Set(e.caras.map(c=>c.de[0]))].sort();
    if (!ids.length) throw Error('Cara sin procedencia verificable.');
    identifica(e,pasos);
    if (ids.length===1 && e.caras.length===2) ids.push(ids[0]);
    const clave = ids.join('|');
    const previos = tramos.get(clave) ?? [];
    const toca = q => [q.begin,q.end].some(p=>mismo(p,e.begin)||mismo(p,e.end));
    // Un tramo intermedio puede llegar el último y conectar dos listas.
    const junto = e.caras.some(c=>c.de.length>1) && previos.find(l=>l.some(toca));
    if (junto) {
      for (const otra of previos.filter(l=>l!==junto && l.some(toca))) {
        junto.push(...otra);
        previos.splice(previos.indexOf(otra),1);
      }
      junto.push(e);
    } else previos.push([e]);
    tramos.set(clave,previos);
  }
  for (const [clave,listas] of tramos) for (const lista of listas) {
    const ids = clave.split('|'), id = lista.find(e=>e.marca)?.marca ?? clave;
    const a = aristas[id] ??= [0,0,[]];
    a[0]+=lista.reduce((s,e)=>s+e.length,0); a[1]++; a[2]=[...new Set([...a[2],...ids])].sort();
    if (receta.vista===false) continue;
    const inicio = segmentos.length/3;
    for (const e of lista) {
      const curva = await uno('dupEdge',{edges:{shape:e.shape,edge:e.edge}});
      const {lines} = curva.mesh();
      if (!lines.length || lines.length%6 || !lines.every(Number.isFinite)) throw Error('Malla 3D inválida.');
      for (const v of lines) segmentos.push(v);
    }
    grupos.push([inicio,segmentos.length/3-inicio,id]);
  }
  for (const [id,a] of Object.entries(aristas)) if (a[2].join('|')===id) a.length=2;
  for (const tabla of [cs,aristas,regiones]) for (const m of Object.values(tabla)) m[0]=+m[0].toPrecision(12);
  const partes = {caras:cs,aristas};
  if (gemelas.length) partes.gemelas=gemelas;
  if (Object.keys(regiones).length) partes.regiones=regiones;
  return {partes,lineas:{grupos,v:new Float32Array(segmentos)},finales};
}
