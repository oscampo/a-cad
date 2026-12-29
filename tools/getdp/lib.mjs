// Lee un modelo escrito en renglones «nombre:valor», lo pasa por fem.js y lo corre en GetDP. Solo para desarrollo: pide getdp instalado.
import * as X from '../../src/expr.js';
import { leeFem, proDe } from '../../src/fem.js';
import { splitArgs } from '../../src/tvars.js';
const {normName}=X;
import { writeFileSync, existsSync, readFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const OBJ=/^(UnknownFun|TestFun|RegionFun|InfiniteShell|Steady|Harmonic|Transient|Modes|Iterate|FEModel)\s*\(([\s\S]*)\)$/;
export function curDe(txt){const cur={};let args=null;for(const l0 of txt.trim().split('\n')){const l=l0.trim();if(!l)continue;const m=/^(.+?)(::|:)(.*)$/.exec(l),n=normName(m[1].trim()),e=m[3].trim();
 if(m[2]==='::'){cur[n]={formula:true,fn:{params:[],body:e}};continue;}
 const o=OBJ.exec(e);if(o){const a=splitArgs(o[2]).map(x=>x.trim());if(o[1]==='FEModel')args=a;else cur[n]={gen:{nat:true,cls:o[1],arg:a}};continue;}
 const r=X.evalExpr(e,{vars:cur,allowMat:true});cur[n]={v:r.value,d:r.dim,...(r.mat?{mat:r.mat}:{}),...(r.vec?{vec:r.vec}:{})};}
 return{cur,args};}
export function hacer(txt,regs,o={}){const {cur,args}=curDe(txt);const M=leeFem({cur,args,esp:o.esp??2,region:(n)=>regs[n]??null,traslado:o.traslado});return proDe(M,o);}
export function correr(n,txt,regs,msh,espera,o={}){const t0=Date.now();let r;try{r=hacer(txt,regs,o);}catch(e){console.log('MAL ',n,'no se escribe:',e.message);if(process.env.V)console.log(e.stack);return;}
 writeFileSync(n+'.pro',r.pro);for(const a of r.archivos)if(existsSync(a))unlinkSync(a);
 const p=spawnSync('getdp',[n+'.pro','-msh',msh,'-solve','Resolver',...(r.ver.length?['-pos',...r.ver]:[]),'-v','3'],{encoding:'utf8',timeout:o.ms??50000,input:'\n'.repeat(40)});const t=(p.stdout??'')+(p.stderr??''),err=t.split('\n').filter(l=>/rror|arning|onverg/.test(l)&&!/Using PETSc in real|only store the real/.test(l));
 for(const [a,x,tol] of espera){let v=NaN;try{const c=readFileSync(a,'utf8').trim().split('\n').at(-1).trim().split(/\s+/).map(Number);v=Array.isArray(x)?c.slice(-2-(o.cola??0)).slice(0,2):c[1];}catch{}
  const X_=[].concat(x),V=[].concat(v),e=Math.hypot(...X_.map((y,i)=>y-V[i]))/(Math.hypot(...X_)||1);console.log(e<=(tol??1e-3)?'bien':'MAL ',n,a,V.join(' '),'exacto',X_.join(' '),'error',e.toExponential(1));}
 if(err.length||p.status!==0)console.log('     ',n,'estado',p.status,err.slice(0,4).join(' | '));}
