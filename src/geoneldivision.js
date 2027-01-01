// Cada fragmento es un sólido real de Geonel. Se sigue su filiación de
// división en división, sin depender del orden de los sólidos del STEP.
import { dentroDe, PLANOS } from './solido.js';
import { EPS } from './geonelperfil.js';

const nada = () => { throw Error('Esta operación no divide nada. Revisa hacia qué lado va.'); };
const ambiguo = () => { throw Error('No se pudo saber qué región es cada una.'); };
const volumen = fs => fs.reduce((s,f) => s+f.volume,0);
const dot = (a,b) => a.reduce((s,v,i) => s+v*b[i],0);

// Si la superficie solo toca la pieza, marcar su contorno en el plano
// coincidente sin levantar una pared ni cerrar artificialmente el perfil.
async function huella(shape, herramienta, plano, cad, uno, vivos) {
  const {x,y} = plano, n = x.map((_,i) => x[(i+1)%3]*y[(i+2)%3]-x[(i+2)%3]*y[(i+1)%3]);
  for (const f of shape.faces()) {
    if (Math.abs(dot(f.normal,n)) < 1-EPS) continue;
    const bordes = herramienta.edges().filter(e => [e.begin,e.middle,e.end].every(q => Math.abs(dot(q,n)-dot(f.point,n)) < EPS));
    if (!bordes.length) continue;
    const curvas = [];
    for (const e of bordes) curvas.push(await uno('dupEdge',{edges:{shape:herramienta,edge:e.edge}}));
    const curve = curvas.length === 1 ? curvas[0] : await uno('join',{shapes:curvas});
    const r = await cad.splitFace({face:{shape,face:f.face},curve,closed:curve.closed});
    for (const s of r.shapes) vivos.add(s);
    if (r.ok && r.shapes.length === 1 && r.shapes[0].faceCount > shape.faceCount) return r.shapes;
  }
  return [shape];
}

export async function dividir({a,b,p,g,uno,ejecutar,vivos,clasificar}) {
  const plano = p.plano ?? PLANOS.frontal, dentro = dentroDe({...p,plano});
  const herramienta = b.formas[0], cad = g.cad, corte = cad.toStep(b.formas);
  const formas = [], caras = [], regiones = new Map(), anteriores = await clasificar(a);
  let cambio = false;
  for (const original of a.formas) {
    const step = original.toStep();
    let fs = [];
    const interiores = new Set();
    if (b.dim === 3) {
      for (const op of ['intersection','difference']) {
        const r = await g.many(op,[step],[corte],{merge:'none'});
        if (!r.ok) throw Error('Geonel: '+r.why);
        if (!r.empty) {
          const trozos = await ejecutar('open',r.step);
          fs.push(...trozos);
          if (op === 'intersection') for (const t of trozos) interiores.add(t);
        }
      }
    } else {
      const r = await g.split([step],[corte],{merge:'none'});
      if (r.ok && r.solids > 1) fs = await ejecutar('open',r.step);
      else {
        if (!r.ok && !r.why.includes('ends inside')) throw Error('Geonel: '+r.why);
        fs = await huella(original,herramienta,plano,cad,uno,vivos);
        if (!r.ok && fs[0] === original) throw Error('La superficie termina dentro de la pieza. Alárgala hasta que la atraviese.');
      }
    }
    if (!fs.length || fs.some(f => f.kind !== 'solid') || Math.abs(volumen(fs)-original.volume)>EPS*Math.max(1,original.volume)) ambiguo();
    const padres = anteriores.filter(c => c.forma === original);
    const hijas = new Map(), nuevas = [], lados = new Set();
    for (const forma of fs) {
      const heredadas = a.regiones?.get(original) ?? [];
      let lado;
      for (const f of forma.faces()) {
        const c = {forma,indice:f.face,area:f.area,point:f.point,normal:f.normal};
        // Verificar en la superficie recortada, no en su plano infinito.
        let padre;
        for (const prev of padres) {
          prev.hoja ??= await uno('extractSrf',{faces:{shape:original,face:prev.indice},copy:true});
          const r = await cad.closestPt({shapes:prev.hoja,to:f.point});
          for (const q of r.shapes) q.delete();
          if (!r.ok || !Number.isFinite(r.values?.distance)) ambiguo();
          if (r.values.distance <= EPS) {
            if (padre) ambiguo();
            padre = prev;
          }
        }
        if (padre) {
          c.de = padre.de.slice();
          c.interna = padre.interna;
          c.origen = padre.origen ?? padre.de[0];
          if (!hijas.has(padre)) hijas.set(padre,[]);
          hijas.get(padre).push(c);
        } else {
          const nombres = b.fuentes.get(p.id)(f.point);
          if (nombres.length !== 1 || fs.length === 1) ambiguo();
          c.de = [p.id+'.'+nombres[0]];
          c.interna = true;
          const delta = Math.max(10*EPS,Math.sqrt(f.area)*1e-5);
          const actual = (b.dim === 3 ? interiores.has(forma) : dentro(f.point.map((v,i)=>v-delta*f.normal[i]))) ? 'R1' : 'R2';
          if (lado && lado !== actual) ambiguo();
          lado = actual;
        }
        nuevas.push(c);
      }
      if (fs.length > 1 && !lado) ambiguo();
      if (lado) lados.add(lado);
      regiones.set(forma,lado ? [...heredadas,p.id+'.'+lado] : heredadas);
    }
    if (fs.length > 1 && lados.size !== 2) ambiguo();
    for (const [padre,lista] of hijas) if (lista.length > 1) {
      for (const c of lista) if (dentro(c.point)) c.de = [p.id+'.'+padre.de[0].replace('.','-')];
    }
    cambio ||= fs.length > 1 || nuevas.length > padres.length;
    formas.push(...fs); caras.push(...nuevas);
  }
  if (!cambio) nada();
  return {formas,caras,regiones,dim:3,exterior:a.exterior ?? a.formas.reduce((s,f)=>s+f.area(),0)};
}
