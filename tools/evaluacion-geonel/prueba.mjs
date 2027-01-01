// Prueba aislada. El mismo archivo se ejecuta en Node y en un Worker de módulo.
import { resuelve } from '../../src/solido.js';
const pi = Math.PI;
const rect = (w,h,x=0,y=0) => {
  const p = [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  return { relleno:true, lineas:p.map((a,i)=>['l'+i,a,p[(i+1)%4]]) };
};
const circ = (r,x=0,y=0,relleno=true) => ({ relleno, circulo:['c',[x,y],r] });
const ex = (perfil,a,de=0,id='s') => ({id,op:'extruir',perfil,a,de});
const op = tipo => ({id:'resultado',op:tipo,a:'s',b:['t']});
const placa = (r,x=50) => [ex(rect(100,60),10),ex(circ(r,x,30),12,-2,'t'),op('restar')];
const cubos = tipo => [ex(rect(10,10),10),ex(rect(10,10,5),10,0,'t'),op(tipo)];
const casos = [
  ['dosHuecos',[ex({...rect(20,10),huecos:[circ(1,5,5),circ(2,15,5)]},5)],1000-25*pi,700+20*pi],
  ['giro90',[{id:'s',op:'girar',perfil:rect(10,10,10),eje:[[0,0],[0,1]],ang:pi/2}],750*pi,300*pi+200],
  ['huecoFuera',[ex({...circ(5),huecos:[circ(1,9,0)]},5)],'rechazo',null],
  ['alturaNula',[ex(rect(10,10),0)],'rechazo',null],

  ['prisma',[ex(rect(100,60),10)],60000,15200],
  ['cilindro',[ex(circ(20),80)],32000*pi,4000*pi],
  ['pared',[ex(circ(20,0,0,false),80)],null,3200*pi],
  ['negativa',[ex(rect(10,20),-2,5)],1400,820],
  ['anillo',[ex({...circ(20),huecos:[circ(10)]},10)],3000*pi,1200*pi],
  ['taladro',placa(10),60000-1000*pi,15200],
  ['microtaladro',placa(.05),60000-.025*pi,15200+.995*pi],
  ['borde',placa(10,10.001),60000-1000*pi,15200],
  ['union',cubos('unir'),1500,800],
  ['interseccion',cubos('cortar'),500,400],
  ['diferencia',cubos('restar'),500,400],
  ['giro',[{id:'s',op:'girar',perfil:rect(10,10,10),eje:[[0,0],[0,1]]}],3000*pi,1200*pi],
  ['abierto',[ex({relleno:false,lineas:[['l',[0,0],[10,0]]]},10)],null,100],
  ['particion',[ex(rect(100,60),10),ex(rect(10,70,45,-5),12,-2,'t'),op('restar')],54000,15000]
];
async function geonel(cad,pasos,step) {
  const vivos=[], mapa={};
  try {
    async function haz(m,a) {
      const r=await cad[m](a);
      vivos.push(...r.shapes);
      if(!r.ok || !r.shapes.length) throw Error(m+' '+r.kind+' '+r.why);
      return r.shapes;
    }
    const puntos = (p,z) => p.lineas.map(l=>[...l[1],z]);
    for(const p of pasos) {
      const f=p.perfil;
      let formas;
      if(p.op==='extruir') {
        const curves=[];
        for(const c of [f,...(f.huecos||[])]) {
          if(c.circulo) curves.push(...await haz('circle',{center:[...c.circulo[1],p.de],radius:c.circulo[2]}));
          else if(c.lineas.length===1) curves.push(...await haz('line',{from:[...c.lineas[0][1],p.de],to:[...c.lineas[0][2],p.de]}));
          else curves.push(...await haz('polyline',{points:puntos(c,p.de),closed:true}));
        }
        formas=await haz('extrudeCrv',{curves,height:Math.abs(p.a-p.de),direction:p.a<p.de?'back':'front',cap:f.relleno,closed:f.relleno});
      } else if(p.op==='girar') {
        formas=await haz('revolve',{profile:puntos(f,0),axisStart:[...p.eje[0],0],axisEnd:[...p.eje[1],0],angle:(p.ang??2*pi)*180/pi});
      } else {
        const a=mapa.s,b=mapa.t;
        formas=await haz({unir:'booleanUnion',cortar:'booleanIntersection',restar:'booleanDifference'}[p.op],
          p.op==='restar'?{shapes:a,tools:b}:{shapes:[...a,...b]});
      }
      mapa[p.id]=formas;
    }
    const bodies=mapa[pasos.at(-1).id];
    let area=0,vol=0,tri=0,faces=0;
    for(const b of bodies) {
      if(b.kind==='solid') vol+=b.volume;
      else vol=null;
      area+=b.area();faces+=b.faceCount;tri+=b.mesh().triangles.length/3;
    }
    const out={area,vol,tri,faces,bodies:bodies.length};
    if(step) {
      try {
        const r=await cad.open(cad.toStep(bodies));
        vivos.push(...r.shapes);
        out.step=r.ok?r.shapes.map(x=>x.kind==='solid'?x.volume:x.kind):r.why;
      } catch(e) {out.step=String(e).slice(0,150);}
    }
    return out;
  } finally { for(const x of vivos.reverse()) x.delete(); }
}
const now=()=>performance.now();
const med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
async function ejecutar(motor,n) {
  const ini=now(), geo=motor==='geonel';
  const engine=geo?await (await import('../../node_modules/geonel/dist/index.mjs')).load({threads:1}):
    await (await import('../../node_modules/replicad-opencascadejs/dist/replicad_single.js')).default();
  const initMs=now()-ini;
  const run=(pasos,step)=>{
    if(geo) return geonel(engine.cad,pasos,step);
    const r=resuelve(engine,{pasos,caras:{base:'s.base'}});
    return {vol:r.vol??null,area:r.area,tri:r.tri.t.length/3,faces:r.nCaras,base:r.caras.base};
  };
  const resultados={};
  for(const [name,pasos,V,A] of casos) {
    try {
      const r=await run(pasos,true), ts=[];
      for(let j=0;j<n;j++){const t=now();await run(pasos,false);ts.push(now()-t);}
      const cerca=(x,y)=>y===null?x===null:x!==null&&Math.abs(x-y)<=1e-8*Math.max(1,y);
      resultados[name]={...r,V,A,ok:cerca(r.vol,V)&&cerca(r.area,A)&&r.tri>0,ms:med(ts)};
    }catch(e){resultados[name]={error:String(e).slice(0,200),V,A,ok:V==="rechazo"};}
  }
  if(geo) engine.close();
  return {motor,initMs,n,resultados};
}
if(typeof self!=='undefined') self.onmessage=async({data})=>{
  try {self.postMessage(await ejecutar(data,11));} catch(e){self.postMessage({error:String(e)});}
};
else console.log(JSON.stringify(await ejecutar(process.argv[2],3),null,2));
