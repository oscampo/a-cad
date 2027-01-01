import assert from 'node:assert/strict';
import { calcula } from './compara3d.mjs';
import { caja,circ } from './piezas3d.mjs';
import { vertices3d,tocaVertice } from '../src/vista3d.js';

const ex = (id,perfil,a=10,de=0) => ({id,op:'extruir',perfil,a,de});
const cajaConPuntos = {...caja(40,20),puntas:['p1','p2','p3','p4']};
const base = ex('s',cajaConPuntos);
const vista = async pasos => {
  const {tri:{lineas}} = await calcula({pasos});
  lineas.grupos = lineas.grupos.map(([i,n,id])=>[i,n,0,id]);
  return lineas;
};
const v = await vista([base]);
assert.equal(vertices3d(v).length,8);
const toca = (x,y,z) => tocaVertice(v,p=>p,(_,__,h)=>h,()=>({z}),x,y,50);
assert.deepEqual(toca(1,1,10).p,[0,0,10]);
assert.equal(toca(0,0,15),null);
assert.equal(toca(20,0,10),null);
for(const relleno of [true,false]) assert.equal(vertices3d(await vista([ex('s',circ(20,[0,0],relleno))])).length,0);
for(const r of [ex('r',caja(4,30,8,-5),15,-1),ex('r',caja(9,9,35,-4),15,6)])
  await vista([base,r,{id:'x',op:'restar',a:'s',b:'r'}]);
await vista([ex('s',{lineas:[['l',[0,0],[9,0]]],puntas:['p1','p2']})]);
await vista([ex('s',{relleno:true,lineas:[['l',[-5,0],[5,0]],['a',[5,0],[-5,0],[0,5]]],puntas:['p1','p2']})]);
console.log('ok  selección de vértices, cortes y aristas con las mismas caras');
