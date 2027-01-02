// El borrador acepta las expresiones del dibujo y nunca modifica el modelo original.
import assert from 'node:assert/strict';
import iniciar from 'replicad-opencascadejs';
import { initSolver } from '../src/solver.js';
import { newDoc, addPoint, nextId } from '../src/model.js';
import { agregaVentana3d, agregaExtrusion } from '../src/modelo3d.js';
import { agregaCroquis } from '../src/croquis3d.js';
import { resuelve } from '../src/solido.js';
import { recetaEnsayo, simetrica, literal } from '../src/editor3d.js';

await initSolver();
const OC = await iniciar(), d = newDoc(), w = agregaVentana3d(d,{x:0,y:0,w:100,h:80});
const m = d.windows3d[w].model, modelo = d.models3d[m], sketch = agregaCroquis(d,modelo,'frontal','0');
const c = modelo.steps[0].doc;
const puntos = [[0,0],[40,0],[40,20],[0,20]].map(([x,y])=>addPoint(c,x,y));
const ids = puntos.map((a,i)=>{
  const id = nextId(c,'l');
  c.lines[id] = {a,b:puntos[(i+1)%4]};
  return id;
});
const region = nextId(c,'h');
c.hatches[region] = {ids,kind:'solid'};
function mide(q) {
  const copia = structuredClone(d);
  const { receta, id } = recetaEnsayo(d,m,{},q);
  assert.ok(receta.pasos.some(p=>p.id===id));
  const r = resuelve(OC,receta);
  assert.deepEqual(d,copia);
  return r.vol;
}
const dat = {sketch,region,from:'0',to:'10'};
assert.equal(Math.round(mide({op:'new',dat})),8000);
const [from,to] = simetrica('0',"2*5'mm");
assert.equal(Math.round(mide({op:'new',dat:{...dat,from,to}})),8000);
for (const [axis,esperado] of [['x',8000*Math.PI],['y',16000*Math.PI]]) {
  assert.ok(Math.abs(mide({op:'new',dat:{...dat,axis,to:'180'}})-esperado)<1e-5);
}
const body='Caja', pid=agregaExtrusion(modelo,{...dat,body});
const aristas=[pid+'.'+ids[0]+'|'+pid+'.top'];
assert.equal(Math.round(mide({body,op:'chamfer',ids:aristas,r:'2'})),7920);
assert.ok(Math.abs(mide({body,op:'fillet',ids:aristas,r:'10'})-(4000+1000*Math.PI))<1e-6);
assert.throws(()=>mide({body,op:'fillet',ids:aristas,r:'11'}),/no cabe/);
assert.equal(Math.round(mide({body,pid,op:'new',dat:{...dat,to:'20'}})),16000);
for (const e of ["10'mm",'R','2*t','pi/2','360/n']) assert.ok(!literal(e));
for (const e of ['-2','2,5','0.25']) assert.ok(literal(e));
console.log('editor3d: ok');
