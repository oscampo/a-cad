// Pruebas de contrato sobre el WASM publicado, sin emular el núcleo.
import assert from 'node:assert/strict';
import { load } from 'geonel';
import { PLANOS } from '../src/solido.js';
import { resuelveGeonel } from '../src/geonel.js';
import { caja, circ, camara } from './piezas3d.mjs';

const g = await load({ threads: 1 }), pi = Math.PI;
const cerca = (x, y, tol = 1e-8) => assert.ok(Math.abs(x-y) < tol * Math.max(1,Math.abs(y)), x + ' ≠ ' + y);
const ex = (id, perfil, a = 10, de = 0, plano) => ({ id, perfil, op: 'extruir', a, de, plano });
const op = (id, tipo, a, b) => ({ id, op: tipo, a, b });
const r = (pasos, caras, ver) => resuelveGeonel(g, { pasos, caras, ver });
const xyz = (tri, i) => tri.v.filter((_, k) => k % 3 === i);
function verificaTri(tri) {
  assert.equal(tri.v.length, tri.n.length);
  assert.equal(tri.grupos.reduce((s,[i,n,de]) => {
    assert.equal(i,s); assert.ok(n > 0 && n % 3 === 0 && de.length);
    return s+n;
  },0),tri.t.length);
  assert.ok(tri.t.every(i => i*3 < tri.v.length));
}

try {
  // Dos esquinas que se tocan en el extremo superior del arco de dibujo3.
  const pared = ex('a',caja(100,120,-50),20);
  const perfil = {relleno:true,lineas:[
    ['l1',[-50,70],[-50,120]], ['l2',[-50,120],[50,120]], ['l3',[50,120],[50,70]],
    ['a1',[50,70],[-50,70],[0,70+49.99999999999993]]
  ]};
  const esquinas = ex('b',perfil,20), quita = (5000-1250*pi)*20;
  cerca((await r([esquinas])).vol,quita);
  const punta = await r([pared,esquinas,op('d','restar','a','b')]);
  cerca(punta.vol,240000-quita); cerca(punta.partes.caras['b.a1'][0],1000*pi);
  cerca((await r([pared,esquinas,op('d','cortar','a','b')])).vol,quita);
  const div = await r([pared,esquinas,op('d','dividir','a','b')]);
  cerca(div.partes.regiones['b.R1'][0],quita);
  assert.equal(div.partes.regiones['b.R1'][1],2);

  // redondeos.acad en el límite exacto del espesor, con el chaflán opuesto.
  const limite = await r([ex('s',caja(40,20)),
    {id:'f',op:'redondear',a:'s',aristas:{e1:'s.ab|s.top'},r:10},
    {id:'h',op:'achaflanar',a:'f',aristas:{e1:'s.ar|s.base'},r:1}]);
  cerca(limite.vol,3980+1000*pi);
  cerca(limite.partes.caras['f.e1'][0],200*pi);
  cerca(limite.partes.caras['h.e1'][0],40*Math.sqrt(2));
  assert.equal(limite.partes.caras['s.ab'],undefined);

  // Geonel conserva un sólido aun cuando desaparece el lateral de 10 mm.
  for (const [op,medida,vol] of [['redondear',10,4000+1000*pi],['achaflanar',10,6000],['achaflanar',12,5200]]) {
    const a = await r([ex('s',caja(40,20)),{id:'f',op,a:'s',aristas:{e1:'s.ab|s.top'},r:medida}]);
    cerca(a.vol,vol); verificaTri(a.tri);
    assert.equal(a.nCaras,6);
    assert.ok(a.partes.caras['f.e1'] && !a.partes.caras['s.ab']);
  }
  for (const [plano, eje] of [[PLANOS.frontal,2],[PLANOS.superior,1],[PLANOS.lateral,0]]) {
    const { tri, vol, caras } = await r([ex('s',circ(5),-2,5,plano)],{T:'s.top'});
    cerca(vol,175*pi); cerca(caras.T.area,25*pi); verificaTri(tri);
    const zs = xyz(tri,eje);
    cerca(Math.min(...zs),-2); cerca(Math.max(...zs),5);
    for (const [i,n,de] of tri.grupos) if (de.includes('s.top'))
      for (const k of tri.t.slice(i,i+n)) cerca(tri.v[3*k+eje],-2);
  }
  const h = await r([ex('h',circ(20,[0,0],false),80)]);
  assert.equal(h.dim,2); assert.ok(!('vol' in h)); cerca(h.area,3200*pi);
  const arco = { relleno:true, lineas:[['a',[5,0],[-5,0],[0,5]],['l',[-5,0],[5,0]]] };
  const semi = await r([ex('s',arco)],{S:'s.a'});
  cerca(semi.vol,125*pi); cerca(semi.caras.S.area,50*pi);
  const tubo = await r([ex('s',{...circ(10),huecos:[{circulo:['h',[0,0],5]}]})],{H:'s.h'});
  cerca(tubo.vol,750*pi); cerca(tubo.caras.H.area,100*pi);
  const a = ex('a',caja(20,20)), b = ex('b',caja(20,20,15));
  const union = await r([a,b,op('u','unir','a','b')],{A:'a.top',B:'b.top',Tapada:'a.de'});
  cerca(union.vol,7000); cerca(union.caras.A.area,400); cerca(union.caras.B.area,400);
  assert.equal(union.caras.Tapada.partes,0);
  assert.ok(union.tri.grupos.some(([, ,de]) => de.includes('a.top') && de.includes('b.top')));
  cerca((await r([a,b,op('i','cortar','a','b')])).vol,1000);
  const piezas = [a,ex('t',caja(4,30,8,-5),15,-1),op('x','restar','a','t')];
  const dos = await r(piezas,{T:'a.top'});
  cerca(dos.vol,3200); assert.equal(dos.caras.T.partes,2); cerca(dos.caras.T.area,320); verificaTri(dos.tri);
  cerca((await r(piezas,{},'a')).vol,4000);
  // En el centro de la ranura estaría aislada. En el borde se une al lado izquierdo.
  await assert.rejects(r([...piezas,ex('n',caja(2,2,9,4)),op('u','unir','x','n')]), /no toca/);
  const repuesta = await r([...piezas,ex('n',caja(2,2,8,4)),op('u','unir','x','n')],{T:'a.top',N:'n.top'});
  cerca(repuesta.caras.T.area,320); cerca(repuesta.caras.N.area,4);
  for (const Da of [6,6.5,7,7.9,8,8.1,9]) {
    const c = await resuelveGeonel(g,camara(Da));
    verificaTri(c.tri);
    if (Da === 7) cerca(c.vol,2038.25,5e-6);
    cerca(c.caras.Tejido.area,pi*Da*Da/4); cerca(c.caras.PuntaV.area,pi/4);
    assert.equal(c.caras.Escalon.partes,Da === 8 ? 0 : 1);
  }
  const giro = { id:'g',op:'girar',perfil:caja(10,10,10),eje:[[0,0],[0,1]],ang:pi/2 };
  const cuarto = await r([giro],{A:'g.base',B:'g.top'});
  cerca(cuarto.vol,750*pi); cerca(cuarto.caras.A.area,100); cerca(cuarto.caras.B.area,100);
  await assert.rejects(r([{...giro,perfil:caja(10,10,-5)}]),/cruza/);
  for (const huecos of [[circ(1,[9,0])],[circ(1,[4,0])],[circ(2),circ(1)],[circ(2),circ(2,[2,0])]])
    await assert.rejects(r([ex('m',{...circ(5),huecos})]),e=>e.paso==='m' && /huecos/.test(e.message));
  await assert.rejects(r([ex('m',circ(3),0)]), /altura/);
  await assert.rejects(r([ex('m',{relleno:true,lineas:[['p',[0,0],[1,1]]]})]),/cerrado/);
  await assert.rejects(r([a,op('x','restar','a','a')]),/nada/);
  const cambia = k => resuelveGeonel(g,{ pasos:[ex('p',circ(2+k/100),10)], vista:false });
  for(let i=0;i<20;i++) await cambia(i);
  const mem = g.memory;
  for(let i=0;i<100;i++) {
    const s = await cambia(i);
    assert.ok(!s.tri); cerca(s.vol,10*pi*(2+i/100)**2);
  }
  assert.equal(g.memory,mem);
  console.log('ok  Geonel: perfiles, planos, medidas, procedencia, booleanas, giros y 100 cambios');
} finally { g.close(); }
