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

export async function inventario(formas, caras, receta, uno) {
  const cs = {}, aristas = {}, grupos = [], segmentos = [];
  const pasos = new Map(receta.pasos.map(p => [p.id,p]));
  for(const shape of formas) {
    const bordes = shape.edges().filter(e => e.kind !== 'seam' && e.length > EPS).map(e => ({...e,ids:[]}));
    for(const {indice,area,de:[id]} of caras.filter(c => c.forma === shape)) {
      const c = cs[id] ??= [0,0];
      c[0] += area; c[1]++;
      const cara = await uno('extractSrf',{faces:{shape,face:indice},copy:true});
      for(const b of cara.edges()) {
        if(b.kind === 'seam' || b.length <= EPS) continue;
        const candidatos = bordes.filter(e => coincide(e,b));
        if(candidatos.length !== 1) throw Error('Procedencia ambigua en ' + id);
        candidatos[0].ids.push(id);
      }
    }
    for(const e of bordes) {
      const ids = [...new Set(e.ids)].sort();
      if(!ids.length) throw Error('Cara sin procedencia verificable.');
      const padres = [...new Set(ids.map(id => id.split('.')[0]))];
      const id = (padres.length === 1 && marca(pasos.get(padres[0]),e,ids)) || ids.join('|');
      const a = aristas[id] ??= [0,0,[]];
      a[0] += e.length; a[1]++; a[2] = [...new Set([...a[2],...ids])].sort();
      if(receta.vista === false) continue;
      const curva = await uno('dupEdge',{edges:{shape,edge:e.edge}});
      const {lines} = curva.mesh();
      if(!lines.length || lines.length % 6 || !lines.every(Number.isFinite)) throw Error('Malla 3D inválida.');
      grupos.push([segmentos.length/3,lines.length/3,id]);
      for(const v of lines) segmentos.push(v);
    }
  }
  for(const [id,a] of Object.entries(aristas)) if(a[2].join('|') === id) a.length = 2;
  for(const tabla of [cs,aristas]) for(const m of Object.values(tabla)) m[0] = +m[0].toPrecision(12);
  return {partes:{caras:cs,aristas},lineas:{grupos,v:new Float32Array(segmentos)}};
}
