// Mismo solape que en test/solido.test.mjs. Dos tapas de 400 mm², con 100 comunes.
import { load } from 'geonel';
import assert from 'node:assert/strict';
const g=await load({threads:1});
try {
  const cad=g.cad;
  const caja=async x=>(await cad.box({corner:[x,0,0],width:20,depth:20,height:10})).shapes[0];
  const a=await caja(0),b=await caja(15);
  const resumen=s=>{
    assert.ok(Math.abs(s.volume-7000)<1e-6);
    return {vol:s.volume,caras:s.faceCount,tapas:s.faces().filter(f=>f.normal[2]>.99).map(f=>f.area)};
  };
  const u=await cad.booleanUnion({shapes:[a,b]});
  const casos={cad:resumen(u.shapes[0]),notas:u.notes};
  for(const merge of ['none','planes','all']) {
    const r=await g.boolean(a.toStep(),b.toStep(),'union',{merge});
    casos[merge]=r.ok?resumen((await cad.open(r.step)).shapes[0]):r.why;
  }
  console.log(JSON.stringify(casos,null,2));
} finally {g.close();}
