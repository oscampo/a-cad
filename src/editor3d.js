// Una receta de ensayo usa los mismos evaluadores que Aplicar y una copia
// del modelo. No escribe nombres ni medidas en el documento.
import { agregaExtrusion, agregaRedondeo, cambiaOp3d, ponAristas3d, receta3d, largo, angulo } from './modelo3d.js';
import { lenUnit } from './lenui.js';
import { encuadra } from './vista3d.js';
import { tr } from './i18n.js';

export function recetaEnsayo(d, m, vars, q) {
  const modelo = structuredClone(d.models3d[m]);
  let id = q.pid;
  const p = q.pid && modelo.steps.find(x=>x.id===q.pid);
  if (q.pid && !p) throw Error('La pieza de esta operación ya no está.');
  const nueva = q.op==='new';
  let body = q.body;
  if (nueva) {
    if (p?.op==='new') body = p.body;
    else {
      body = 'PiezaNueva0';
      while (modelo.steps.some(x=>x.body===body)) body += '0';
    }
  }
  if (q.ids) {
    if (!q.ids.length) throw Error('Elige al menos una arista.');
    if (p) {
      if (p.op!==q.op) cambiaOp3d(modelo,p,q.op,body);
      p.r = q.r;
      ponAristas3d(p,q.ids);
    } else id = agregaRedondeo(modelo,body,q.op,q.ids,q.r);
  } else {
    if (q.dat.region===undefined) throw Error('Elige al menos un perfil.');
    if (p) {
      if (p.op!==q.op || p.body!==body) cambiaOp3d(modelo,p,q.op,body);
      Object.assign(p,q.dat);
    } else id = agregaExtrusion(modelo,{body,op:q.op,...q.dat});
  }
  return { receta: receta3d({...d,models3d:{...d.models3d,[m]:modelo}},modelo,body,vars), id };
}

export function simetrica(desde,hasta) {
  if (desde==='-('+hasta+')' || (desde==='-'+hasta && (literal(hasta) || /^\(.*\)\/2$/.test(hasta)))) return [desde,hasta];
  const ancho = /^0+$/.test(desde) ? hasta : '('+hasta+')-('+desde+')';
  const mitad = '('+ancho+')/2';
  return ['-'+mitad,mitad];
}
export const literal = s => /^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s.trim());

export function editor3d(motor, contexto, datos, gira=false, decimal='.') {
  const $ = id=>document.getElementById(id);
  const red = !!datos().ids, form = $(red?'opRed':'opExt'), campo = $(red?'rdR':'x3To');
  const aplicar=$(red?'rdOk':'x3Ok');
  const caja = $('ensayo'), cv = $('giraEnsayo'), estado = $('estadoEnsayo'), dato = $('datoEnsayo');
  const eventos = new AbortController(), escucha = (el,t,fn)=>el.addEventListener(t,fn,{signal:eventos.signal});
  let reloj, revision = 0, cam, dedo, unidad, activo, moviendo = false;
  const num = n=>String(+n.toPrecision(7)).replace('.',decimal);
  const texto = (s,mal=false)=>{
    estado.textContent = tr(s);
    caja.classList.toggle('fallo',mal);
    if (mal) dato.textContent = cam ? tr('Último resultado válido') : '';
  };
  function pinta() {
    if (!cam || !cv.clientWidth || !cv.clientHeight) return;
    const k = Math.min(2,devicePixelRatio);
    const img = motor.imagenEnsayo(cam,Math.round(cv.clientWidth*k),Math.round(cv.clientHeight*k),k,activo,red);
    if (!img) return;
    cv.width = img.width; cv.height = img.height;
    cv.getContext('2d').drawImage(img,0,0);
  }
  // El tirador del visor y el control de teclado comparten escala y valor.
  const tirador = $('tirador3');
  tirador.textContent = gira ? '↻' : '↕';
  const obs = new ResizeObserver(pinta);
  obs.observe(cv);
  escucha(cv,'pointerdown',e=>{
    if (!cam || dedo) return;
    cv.setPointerCapture(e.pointerId);
    dedo = {id:e.pointerId,x:e.clientX,y:e.clientY,g:cam.g,a:cam.a};
  });
  escucha(cv,'pointermove',e=>{
    if (dedo?.id!==e.pointerId) return;
    cam.g = dedo.g + (e.clientX-dedo.x)*0.015;
    cam.a = Math.max(-1.57,Math.min(1.57,dedo.a+(e.clientY-dedo.y)*0.015));
    pinta();
  });
  escucha(cv,'lostpointercapture',()=>{ dedo=null; });
  function pliega(si) {
    caja.classList.toggle('plegado',si);
    $('plegar3').setAttribute('aria-expanded',String(!si));
    $('plegar3').textContent = tr(si?'Mostrar':'Ocultar');
  }
  caja.hidden=false;
  document.body.classList.add('conEnsayo');
  pliega(innerWidth<=580 || innerHeight<500);
  escucha($('plegar3'),'click',()=>pliega(!caja.classList.contains('plegado')));
  cv.width=1;
  dato.textContent='';
  $('sentido3').hidden=red;
  $('angulos3').hidden=!gira;
  const desliza=document.createElement('input');
  desliza.type='range'; desliza.className='ajuste3'; desliza.hidden=true;
  desliza.setAttribute('aria-label',tr(red?'Ajustar medida':gira?'Ajustar ángulo':'Ajustar distancia'));
  $(campo.id+'Valor').after(desliza);
  tirador.setAttribute('aria-label',desliza.getAttribute('aria-label'));
  let inicio;
  escucha(tirador,'pointerdown',e=>{
    if (inicio || desliza.hidden) return;
    tirador.setPointerCapture(e.pointerId);
    inicio={id:e.pointerId,y:e.clientY,v:+desliza.value};
  });
  escucha(tirador,'pointermove',e=>{
    if (inicio?.id!==e.pointerId || !literal(campo.value)) return;
    const delta=(inicio.y-e.clientY)*(+desliza.max-desliza.min)/Math.max(180,cv.clientHeight);
    desliza.value=inicio.v+delta;
    desliza.dispatchEvent(new Event('input'));
  });
  escucha(tirador,'lostpointercapture',()=>{ inicio=null; });
  escucha(tirador,'click',e=>{ if (!e.detail) desliza.focus(); });

  function ajusta() {
    // Una fórmula o una medida con unidad nunca se reemplaza al arrastrar.
    const s=campo.value.trim(), valor=Number(s.replace(',','.'));
    if (!red) {
      $('sim3').disabled = $('inv3').disabled = !s;
      for (const b of $('angulos3').children) b.disabled = !literal($('x3From').value||'0') || (!!s && !literal(s));
    }
    desliza.hidden=!literal(s) || !Number.isFinite(valor);
    tirador.hidden=desliza.hidden;
    if (desliza.hidden || moviendo) return;
    const max=gira?Math.max(360,Math.abs(valor)):Math.max(1,Math.abs(valor)*2);
    desliza.min=red?0:-max;
    desliza.max=max;
    desliza.step=gira?1:10**(Math.floor(Math.log10(max))-2);
    desliza.value=valor;
  }
  escucha(desliza,'input',()=>{
    if (!literal(campo.value)) return;
    moviendo=true;
    campo.value=String(+desliza.value).replace('.',decimal);
    actualiza();
    dato.textContent=campo.value+(gira?'°':'');
    moviendo=false;
  });
  function modifica(a,b) {
    $('x3From').value=a; campo.value=b; actualiza();
  }
  if (!red) {
    const desde=()=>$('x3From').value.trim()||'0';
    function opuesto(s) {
      if (s==='0') return s;
      if (literal(s)) return s.startsWith('-')?s.slice(1):'-'+s.replace(/^\+/,'');
      const simple=/^-\(([^()]+)\)$/.exec(s);
      return simple ? simple[1] : '-('+s+')';
    }
    escucha($('inv3'),'click',()=>modifica(opuesto(desde()),opuesto(campo.value.trim())));
    escucha($('sim3'),'click',()=>modifica(...simetrica(desde(),campo.value.trim())));
    for (const b of $('angulos3').children) escucha(b,'click',()=>modifica('0',b.textContent.slice(0,-1)));
  }
  function calcula(turno) {
    try {
      const borrador = contexto((d,m,vars)=>{
        unidad=lenUnit(d);
        let mal=false;
        for (const id of red?['rdR']:['x3From','x3To']) {
          const out=$(id+'Valor'), expr=$(id).value.trim()||(id==='x3From'?'0':'');
          try {
            out.textContent=expr?'= '+(gira?num(angulo(expr,vars)*180/Math.PI)+'°':num(largo(expr,vars,d)/unidad.f)+' '+unidad.n):'';
            out.classList.remove('fallo');
          } catch (e) { out.textContent=tr(e.message); out.classList.add('fallo'); mal=true; }
        }
        return mal||!campo.value.trim()?null:recetaEnsayo(d,m,vars,datos());
      });
      if (!borrador) { texto('Revisa la medida.',true); return; }
      motor.ensaya(borrador.receta,({res,error})=>{
        if (turno!==revision) return;
        if (error) { texto(error,true); return; }
        aplicar.disabled=false;
        cam=encuadra(res.tri,cam);
        activo=borrador.id;
        const volumen=res.dim===3;
        dato.textContent=(volumen?'V':'A')+' = '+num(volumen?res.vol/unidad.f**3:res.area/unidad.f**2)+' '+unidad.n+(volumen?'³':'²');
        texto('Arrastra para girar');
        pinta();
      });
    } catch (e) { texto(e.message,true); }
  }
  function actualiza() {
    clearTimeout(reloj);
    motor.cancelaEnsayo();
    aplicar.disabled=true;
    const turno=++revision;
    ajusta();
    dato.textContent='';
    texto('Calculando…');
    reloj=setTimeout(()=>calcula(turno),160);
  }
  escucha(form,'input',e=>{ if (e.target!==desliza) actualiza(); });
  actualiza();
  return {actualiza, cierra() {
    revision++; clearTimeout(reloj); eventos.abort(); obs.disconnect(); motor.finEnsayo();
    aplicar.disabled=false;
    desliza.remove(); caja.hidden=true; $('sentido3').hidden=true;
    for (const id of ['rdR','x3From','x3To']) $(id+'Valor').textContent='';
    document.body.classList.remove('conEnsayo');
  }};
}
