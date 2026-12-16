// PseudoClasses (alias PC): clases, instancias, herencia y métodos con texto de cálculo. Fuente de la biblioteca MyLibrary/PseudoClasses.acad.lib.
// Se arma con tools/pseudoclasses/build.mjs; test/pseudoclasses.test.mjs la prueba insertada en un dibujo.
// Una clase es una matriz [atributo, valor] (o una función que la devuelve). inst() la convierte en variables del dibujo: n_{atributo}.
// Filas especiales: name, class, project, init, bases. Valores de texto: «=expr» se calcula al crear (vectores), «~expr» se calcula cada vez que se lee con get().
import { newDoc, addPoint, addText } from '../../src/model.js';
import { libPayload } from '../../src/library.js';
import { readFileSync } from 'node:fs';

export const VERSION = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;

export const SCRIPTS = {
  chk: `%chk(n):
  # Valida el nombre de una instancia (un texto sin «_»)
  if typeof(n)!="string":
    error("PC: el nombre de la instancia va entre comillas, p. ej. ""f1""")
  if n=="":
    error("PC: el nombre de la instancia está vacío")
  if contains(n; "_"):
    error(strcat("PC: el nombre «"; n; "» no puede llevar «_»: A-CAD lo leería como subíndice"))
  n`,
  raw: `%raw(n; k):
  # El valor guardado del atributo k (sin calcular los derivados)
  str2num(strcat(n; "_{"; k; "}"))`,
  attrs: `%attrs(n):
  # Atributos de la instancia n, separados por coma
  str2num(strcat(n; "_{attrs}"))`,
  has: `%has(n; k):
  # 1 si la instancia n tiene el atributo k
  if(contains(strcat(","; attrs(n)); strcat(","; k; ",")); 1; 0)`,
  islazy: `%islazy(n; k):
  if(contains(raw(n; "lazy"); strcat(","; k; ",")); 1; 0)`,
  fname: `%fname(n; suffix):
  # Nombre del archivo de datos de n: lleva el proyecto, para no chocar con otros dibujos
  if has(n; "project")==0:
    error(strcat("PC: «"; n; "» necesita la fila «project» en su clase para guardar datos (evita choques entre dibujos)"))
  strcat("PC_"; raw(n; "project"); "_"; n; suffix; ".txt")`,
  regname: `%regname(project; cls):
  strcat("PC_"; project; "_"; cls; "_reg.txt")`,
  rd: `%rd(file; default):
  # Lee un archivo de datos de nombre calculado (rfile no evalúa el nombre, por eso va en un eval)
  q:""""
  eval(strcat("rfile("; q; file; q; "; "; q; default; q; ")"))`,
  wr: `%wr(file; text):
  # Guarda un texto en un archivo de datos de nombre calculado
  q:""""
  eval(strcat("wfile("; q; strrep(text; q; strcat(q; q)); q; "; "; q; file; q; ")"))`,
  chkc: `%chkc(c):
  # Valida que la clase sea una matriz [atributo, valor]. Va aparte: el motor analiza el cuerpo entero de una función antes de correrla,
  # y un c_(i;1) con c texto fallaría antes que este aviso.
  if typeof(c)=="string":
    error("PC: la clase es una matriz [atributo, valor] (o una función que la devuelve)")
  if typeof(c)=="number":
    error("PC: la clase es una matriz [atributo, valor] (o una función que la devuelve)")
  c`,
  inst: `%inst(c; n):
  # Crea la instancia n de la clase c: cada fila [atributo, valor] queda como la variable n_{atributo}
  # Un valor de texto «=expr» se calcula al crear (vectores, fórmulas): "=[0;10]". «~expr» se calcula cada vez que se lee con PC.get.
  # «self» en los textos pasa a ser n. Filas especiales: name, class, project (guardar datos y registro), init (instrucciones al crear).
  chk(n)
  chkc(c)
  mkinst(c; n)`,
  bindparams: `%bindparams(k; v):
  # Fila «nombre(a; b)»: los parámetros a, b se ligan a arg, arg2 (y arg3) al llamar. Con una expresión sola (sin «:») queda «@a:arg; expr»: se evalúa aparte y no deja
  # variables en el dibujo; con instrucciones, «a:arg; …» (a y b quedan como variables del dibujo cuando se ejecuta con PC.send en una definición).
  if typeof(v)!="string":
    error(strcat("PC: «"; k; "» lleva parámetros: su definición va en un texto"))
  ps:strsplit(strrep(strrep(extractAfter(k; "("); ")"; ""); ";"; ","); ",")
  an:["arg", "arg2", "arg3"]
  if numel(ps)>3:
    error(strcat("PC: «"; k; "» tiene más de 3 parámetros"))
  b:""
  for j in 1..numel(ps):
    if strrep(ps_j; " "; "")!="":
      b:strcat(b; strrep(ps_j; " "; ""); ":"; an_j; ";")
  if b=="":
    v
  elif contains(v; ":"):
    strcat(b; v)
  else:
    strcat("@"; b; v)`,
  mkinst: `%mkinst(c; n):
  code:""
  keys:""
  lazy:","
  init:""
  proj:""
  cls:""
  for i in 1..rows(c):
    k:c_(i;1)
    v:c_(i;2)
    isx:0
    isl:0
    if k=="name":
      v:n
    if contains(k; "("):
      v:bindparams(k; v)
      k:extractBefore(k; "(")
    if typeof(v)=="string":
      v:strrep(v; "self"; n)
      if startsWith(v; "="):
        isx:1
        v:extractAfter(v; 1)
      elif startsWith(v; "~"):
        isl:1
        v:extractAfter(v; 1)
    if k=="project":
      proj:v
    if k=="class":
      cls:v
    if k=="init":
      init:v
    else:
      if isx==1:
        code:strcat(code; n; "_{"; k; "}:"; v; ";")
      else:
        code:strcat(code; n; "_{"; k; "}:"; num2str(v; "exacto"); ";")
      if isl==1:
        lazy:strcat(lazy; k; ",")
      keys:strcat(keys; k; ",")
  code:strcat(code; n; "_{attrs}:"; num2str(keys; "exacto"); ";"; n; "_{lazy}:"; num2str(lazy; "exacto"))
  if init!="":
    code:strcat(code; ";"; init)
  if proj!="":
    if cls=="":
      error("PC: una clase con «project» necesita también la fila «class»")
    regf:regname(proj; cls)
    reg:rd(regf; "")
    if contains(reg; strcat(","; n; ","))==0:
      wr(regf; strcat(if(reg==""; ","; reg); n; ","))
  eval(code; 1)
  n`,
  get: `%get(n; k):
  # Valor del atributo k de la instancia n (un atributo «~» se calcula ahora)
  if has(n; k)==0:
    error(strcat("PC: «"; n; "» no tiene el atributo «"; k; "»"))
  v:raw(n; k)
  if islazy(n; k)==1:
    v:str2num(v)
  v`,
  set: `%set(n; k; v):
  # Cambia el atributo k de n. Se usa en una definición: x:PC.set("f1"; "num"; 3)
  if has(n; k)==0:
    error(strcat("PC: «"; n; "» no tiene el atributo «"; k; "»: usa PC.addattr para agregarlo"))
  if islazy(n; k)==1:
    error(strcat("PC: «"; k; "» es un atributo derivado («~»): se calcula, no se asigna"))
  eval(strcat(n; "_{"; k; "}:"; num2str(v; "exacto")); 1)
  v`,
  addattr: `%addattr(n; k; v):
  # Agrega un atributo nuevo (o cambia uno) a la instancia n
  if typeof(k)!="string":
    error("PC: el nombre del atributo va entre comillas")
  old:attrs(n)
  if contains(strcat(","; old); strcat(","; k; ",")):
    new:old
  else:
    new:strcat(old; k; ",")
  eval(strcat(n; "_{"; k; "}:"; num2str(v; "exacto"); ";"; n; "_{attrs}:"; num2str(new; "exacto")); 1)
  v`,
  send: `%send(n; m; varargin):
  # Ejecuta el método m de la instancia n (instrucciones con «;» o una expresión). Argumentos: arg, arg2, arg3.
  # Lo que asigna queda en el dibujo si se usa en una definición: r:PC.send("f1"; "on")
  arg:if(nargin>2; varargin_1; 0)
  arg2:if(nargin>3; varargin_2; 0)
  arg3:if(nargin>4; varargin_3; 0)
  if has(n; m)==0:
    error(strcat("PC: «"; n; "» no tiene el método «"; m; "»"))
  txt:raw(n; m)
  if startsWith(txt; "@"):
    eval(extractAfter(txt; 1))
  else:
    eval(txt; 1)`,
  call: `%call(m; varargin):
  # Evalúa una expresión guardada en texto. Argumentos: arg, arg2, arg3.
  arg:if(nargin>1; varargin_1; 0)
  arg2:if(nargin>2; varargin_2; 0)
  arg3:if(nargin>3; varargin_3; 0)
  if startsWith(m; "@"):
    eval(extractAfter(m; 1))
  else:
    str2num(m)`,
  rowof: `%rowof(c; k):
  r:0
  for i in 1..rows(c):
    if c_(i;1)==k:
      r:i
  r`,
  extend: `%extend(p; c):
  # Clase hija: las filas de p y luego las de c. Si c redefine un atributo, el de p se guarda como Clase_atributo
  # (p. ej. Animal_speak) y el método hijo puede llamarlo. «bases» lleva la lista de clases de las que se hereda.
  chkc(p)
  chkc(c)
  extcls(p; c)`,
  extcls: `%extcls(p; c):
  pc:"base"
  fp:rowof(p; "class")
  if fp>0:
    pc:p_(fp;2)
  out:p
  fb:rowof(out; "bases")
  if fb==0:
    out:[out; [["bases", strcat(","; pc; ",")]]]
  else:
    out_(fb;2):strcat(out_(fb;2); pc; ",")
  for j in 1..rows(c):
    k:c_(j;1)
    v:c_(j;2)
    f:rowof(out; k)
    if f==0:
      out:[out; [[k, v]]]
    elif k=="init":
      out_(f;2):strcat(out_(f;2); ";"; v)
    elif k=="name":
      out_(f;2):out_(f;2)
    elif k=="class":
      out_(f;2):v
    else:
      out_(f;1):strcat(pc; "_"; k)
      out:[out; [[k, v]]]
  out`,
  add: `%add(c; k; v):
  # Agrega (o redefine) un atributo a la clase c
  extend(c; [[k, v]])`,
  instof: `%instof(n; cls):
  # 1 si n es de la clase cls o de una de la que hereda
  r:0
  if has(n; "class"):
    if raw(n; "class")==cls:
      r:1
  if has(n; "bases"):
    if contains(raw(n; "bases"); strcat(","; cls; ",")):
      r:1
  r`,
  implements: `%implements(n; list):
  # 1 si n tiene todos los atributos de la lista, separados por coma: "speak,area"
  ks:strsplit(list; ",")
  r:1
  for i in 1..numel(ks):
    if ks_i!="":
      if has(n; ks_i)==0:
        r:0
  r`,
  copy: `%copy(src; dst; varargin):
  # Clona la instancia src como dst. Con copy(src; dst; k; v), cambia el atributo k (actualización sin tocar src).
  # En los textos, las referencias src_{…} pasan a dst_{…}.
  chk(dst)
  ko:if(nargin>2; varargin_1; "")
  vo:if(nargin>3; varargin_2; 0)
  if ko!="":
    if has(src; ko)==0:
      error(strcat("PC: «"; src; "» no tiene el atributo «"; ko; "»"))
  ks:strsplit(attrs(src); ",")
  out:[["name", dst]]
  for i in 1..numel(ks):
    k:ks_i
    if k!="":
      if k!="name":
        v:raw(src; k)
        lz:islazy(src; k)
        if k==ko:
          v:vo
          lz:0
        if typeof(v)=="string":
          v:strrep(v; strcat(src; "_{"); strcat(dst; "_{"))
          if lz==1:
            v:strcat("~"; v)
        else:
          v:strcat("="; num2str(v; "exacto"))
        out:[out; [[k, v]]]
  inst(out; dst)`,
  with: `%with(n; dst; k; v):
  # Una copia de n, llamada dst, con el atributo k cambiado (n no cambia)
  copy(n; dst; k; v)`,
  equal: `%equal(a; b):
  # 1 si a y b tienen los mismos atributos y valores (sin contar el nombre; en los textos, a_{…} y b_{…} cuentan igual)
  ka:strsplit(attrs(a); ",")
  r:if(numel(ka)==numel(strsplit(attrs(b); ",")); 1; 0)
  for i in 1..numel(ka):
    k:ka_i
    if k!="":
      if k!="name":
        if has(b; k)==0:
          r:0
        else:
          x:raw(a; k)
          y:raw(b; k)
          if typeof(x)=="string":
            x:strrep(x; strcat(a; "_{"); "@_{")
          if typeof(y)=="string":
            y:strrep(y; strcat(b; "_{"); "@_{")
          if num2str(x; "exacto")!=num2str(y; "exacto"):
            r:0
  r`,
  values: `%values(names; k):
  # Vector columna con el atributo numérico k de cada instancia de la lista "a,b,c"
  ns:strsplit(names; ",")
  first:1
  out:0
  for i in 1..numel(ns):
    if ns_i!="":
      x:get(ns_i; k)
      if first==1:
        out:[x]
        first:0
      else:
        out:[out; x]
  if first==1:
    error("PC: la lista de instancias está vacía")
  out`,
  sumof: `%sumof(names; k):
  # Suma del atributo numérico k de las instancias de la lista "a,b,c"
  ns:strsplit(names; ",")
  tot:0
  for i in 1..numel(ns):
    if ns_i!="":
      tot:tot+get(ns_i; k)
  tot`,
  where: `%where(names; k; v):
  # Las instancias de la lista cuyo atributo k vale v (otra lista "a,b,")
  ns:strsplit(names; ",")
  out:""
  for i in 1..numel(ns):
    if ns_i!="":
      if num2str(get(ns_i; k); "exacto")==num2str(v; "exacto"):
        out:strcat(out; ns_i; ",")
  out`,
  map: `%map(names; m; varargin):
  # Vector columna con lo que da el método m (una expresión) de cada instancia; arg es el argumento
  ns:strsplit(names; ",")
  first:1
  out:0
  for i in 1..numel(ns):
    if ns_i!="":
      x:call(raw(ns_i; m); if(nargin>2; varargin_1; 0))
      if first==1:
        out:[x]
        first:0
      else:
        out:[out; x]
  out`,
  spre: `%spre(n; arg):
  # Texto que asigna a variables locales todos los atributos de n (la copia con la que se calcula un paso)
  ks:strsplit(attrs(n); ",")
  pre:""
  for i in 1..numel(ks):
    if ks_i!="":
      pre:strcat(pre; n; "_{"; ks_i; "}:"; num2str(raw(n; ks_i); "exacto"); ";")
  strcat(pre; "arg:"; num2str(arg; "exacto"); ";")`,
  stail: `%stail(n; vars):
  # Expresión que devuelve el estado (los atributos de vars) como texto de asignaciones
  q:""""
  vs:strsplit(vars; ",")
  tail:""
  for i in 1..numel(vs):
    tail:strcat(tail; if(i>1; ";"; ""); q; if(i>1; ";"; ""); n; "_{"; vs_i; "}:"; q; "; num2str("; n; "_{"; vs_i; "}; "; q; "exacto"; q; ")")
  strcat("strcat("; tail; ")")`,
  onestep: `%onestep(n; m; pre; tail; st):
  # Un paso del método m sobre la copia local: devuelve el estado nuevo (texto)
  tstep(pre; raw(n; m); tail; st)`,
  tstep: `%tstep(pre; mt; tail; st):
  # Un paso del método (su texto mt) sobre el estado pre+st: devuelve el estado nuevo (texto)
  eval(strcat(pre; st; if(st!=""; ";"; ""); mt; ";"; tail))`,
  tailn: `%tailn(names):
  # Como stail, pero con los nombres completos de las variables: "o_{p},o_{v}"
  q:""""
  vs:strsplit(names; ",")
  tail:""
  for i in 1..numel(vs):
    tail:strcat(tail; if(i>1; ";"; ""); q; if(i>1; ";"; ""); vs_i; ":"; q; "; num2str("; vs_i; "; "; q; "exacto"; q; ")")
  strcat("strcat("; tail; ")")`,
  iter: `%iter(mt; dt; steps; names; consts; varargin):
  # Itera el método mt (su texto, p. ej. self_{update}) steps veces con paso dt. names: las variables que cambian ("self_{p},self_{v}");
  # consts: las que el método solo lee ("self_{masa},self_{cr}", o "" si no hay). Los valores van después, en ese orden: primero los de names y luego los de consts.
  # Devuelve la tabla [t, names…] (una fila por paso; la primera es el estado inicial). Sirve en una fila «=» de la clase, que se calcula UNA vez:
  # ["traj", "=PC.iter(self_{update}; 0.01; 300; ""self_{p},self_{v}""; ""self_{masa}""; self_{p}; self_{v}; self_{masa})"]
  vs:strsplit(names; ",")
  pre:strcat("arg:"; num2str(dt; "exacto"); ";")
  cols:""
  for i in 1..numel(vs):
    pre:strcat(pre; vs_i; ":"; num2str(varargin_i; "exacto"); ";")
    cols:strcat(cols; ", transpose("; vs_i; ")")
  if consts!="":
    cs:strsplit(consts; ",")
    for j in 1..numel(cs):
      pre:strcat(pre; cs_j; ":"; num2str(varargin_(numel(vs)+j); "exacto"); ";")
  tail:tailn(names)
  hist:eval(strcat(pre; "[[0"; cols; "]]"))
  st:""
  for s in 1..steps:
    st:tstep(pre; mt; tail; st)
    hist:[hist; eval(strcat(pre; st; ";[["; num2str(s*dt; "exacto"); cols; "]]"))]
  hist`,
  lerp: `%lerp(tab; t; col):
  # La columna col de la tabla tab (primera columna: el tiempo) en el instante t, interpolada. Fuera de la tabla toma el extremo.
  ts:tab_(:; 1)
  interp1(ts; tab_(:; col); max(ts_(1); min(t; ts_(rows(tab)))))`,
  run: `%run(n; m; arg; steps; vars; k):
  # Ejecuta steps veces el método m de n sobre una COPIA local: la instancia no cambia.
  # arg: el argumento del método (p. ej. dt). vars: atributos que cambian, "p,v". Devuelve una fila [t, k] por paso.
  pre:spre(n; arg)
  tail:stail(n; vars)
  st:""
  for s in 1..steps:
    st:onestep(n; m; pre; tail; st)
    row:transpose(eval(strcat(st; ";"; n; "_{"; k; "}")))
    if s==1:
      hist:[[s*arg, row]]
    else:
      hist:[hist; [[s*arg, row]]]
  hist`,
  final: `%final(n; m; arg; steps; vars):
  # Como run, pero devuelve el estado final como texto: c:eval(PC.final(…); 1) deja ese estado en la instancia
  pre:spre(n; arg)
  tail:stail(n; vars)
  st:""
  for s in 1..steps:
    st:onestep(n; m; pre; tail; st)
  st`,
  step: `%step(n; m; arg; vars):
  # Un paso por cada cambio confirmado del dibujo: lee el estado guardado (wfile), aplica el método y lo guarda.
  # Se usa: c:eval(PC.step("o"; "update"; 0.1; "p,v"); 1). Pide la fila «project» en la clase.
  file:fname(n; "")
  new:onestep(n; m; spre(n; arg); stail(n; vars); rd(file; ""))
  wr(file; new)
  new`,
  state: `%state(n):
  # El estado guardado por step (texto vacío si no hay)
  rd(fname(n; ""); "")`,
  reset: `%reset(n):
  # Borra el estado guardado por step: el siguiente paso parte de los valores de la clase.
  # Es una línea temporal: se pone, se confirma un cambio y se quita (junto a step, los dos escribirían el mismo archivo).
  wr(fname(n; ""); "")`,
  dump: `%dump(n):
  # Las asignaciones que dejan a n como está ahora
  ks:strsplit(attrs(n); ",")
  out:""
  for i in 1..numel(ks):
    if ks_i!="":
      out:strcat(out; n; "_{"; ks_i; "}:"; num2str(raw(n; ks_i); "exacto"); ";")
  strcat(out; n; "_{attrs}:"; num2str(attrs(n); "exacto"); ";"; n; "_{lazy}:"; num2str(raw(n; "lazy"); "exacto"))`,
  save: `%save(n):
  # Guarda la instancia entera en un archivo de datos (del dispositivo, común a los dibujos): vale 1
  wr(fname(n; "_obj"); dump(n))`,
  load: `%load(n; varargin):
  # El texto que restaura la instancia guardada: x:eval(PC.load("o"); 1). Si no hay nada guardado, deja n como está.
  # load(n; dst): la restaura con otro nombre.
  s:rd(fname(n; "_obj"); "")
  if s=="":
    s:dump(n)
  if nargin>1:
    s:strrep(s; strcat(n; "_{"); strcat(varargin_1; "_{"))
  s`,
  members: `%members(project; cls):
  # Las instancias registradas de la clase cls en el proyecto, "a,b,": el registro lo hace inst si la clase tiene «project».
  # Se lee de lo guardado (un paso de retraso) y dos instancias nuevas en el mismo paso se pisan: entran una por cambio confirmado.
  rd(regname(project; cls); "")`,
  count: `%count(project; cls):
  # Cuántas instancias registradas tiene la clase cls en el proyecto
  ns:strsplit(members(project; cls); ",")
  c:0
  for i in 1..numel(ns):
    if ns_i!="":
      c:c+1
  c`,
  forget: `%forget(project; cls; n):
  # Quita n del registro de la clase (no hay destructor: se usa cuando la instancia ya no existe)
  reg:members(project; cls)
  wr(regname(project; cls); strrep(reg; strcat(","; n; ","); ","))`,
  show: `%show(n):
  # Texto con los atributos de n (los métodos, como texto)
  ks:strsplit(attrs(n); ",")
  out:""
  for i in 1..numel(ks):
    if ks_i!="":
      out:strcat(out; ks_i; "="; num2str(get(n; ks_i)); "  ")
  out`,
};

// Lo que se publica: lo demás (chk, raw, rd, wr, spre…) viaja como dependencia
export const EXPORTS = ['inst', 'get', 'set', 'has', 'attrs', 'addattr', 'send', 'call', 'extend', 'add', 'instof', 'implements', 'copy', 'with', 'equal',
  'values', 'sumof', 'where', 'map', 'run', 'final', 'iter', 'lerp', 'step', 'state', 'reset', 'save', 'load', 'members', 'count', 'forget', 'show'];

// Un documento con esas líneas (un texto por línea, de arriba abajo)
export function fill(lines, { x = 20, y0 = -16.35, step = 12.763, h = 4.2333333333333325 } = {}) {
  const d = newDoc(); d.decimal = '.';
  lines.forEach((text, i) => { const id = addText(d, addPoint(d, x, y0 - i * step), text, { h, anchor: 'tl' }); d.texts[id].color = 'auto'; });
  return d;
}

export const DOC_LINES = [
  '## PseudoClasses (PC): clases y objetos con texto de cálculo',
  'Una clase es una matriz [atributo, valor] (o una función que la devuelve). PC.inst(C; "f1") la convierte en variables del dibujo: f1_{atributo}.',
  'En los textos de la clase, «self» pasa a ser el nombre de la instancia. Filas especiales: name, class, project, init y bases (la pone extend).',
  'Valores de texto: «=expr» se calcula al crear (vectores y fórmulas, "=[0;10]"); «~expr» es un atributo derivado: PC.get lo calcula cada vez que se lee.',
  'Una fila «nombre(a; b)» define un método con parámetros: PC.send(n; "nombre"; x; y) liga a=x y b=y (hasta 3). Con una expresión sola no deja variables en el dibujo, y sirve dentro de una gráfica. PC.iter(método; dt; pasos; nombres; constantes; valores…) itera un método y devuelve la tabla [t, nombres…]; PC.lerp(tabla; t; columna) la interpola. Con ellos el usuario define su propia dinámica (rebotes, colisiones…).',
  'Los métodos son texto: PC.send(n; m; arg; arg2; arg3) ejecuta el método m (instrucciones con «;» o una expresión). Para que lo que asigna quede en el dibujo, va en una definición: r:PC.send("f1"; "on").',
  'Con la fila «project» en la clase, la instancia puede guardar estado (PC.step, PC.save, PC.load) y se registra (PC.members, PC.count). Los datos viven en el dispositivo y son comunes a todos los dibujos: el proyecto evita choques.',
  '## Funciones',
];

export function libDoc() {
  const L = fill([...DOC_LINES, ...Object.values(SCRIPTS)]);
  L.lib = { on: true, name: 'PseudoClasses', alias: 'PC', version: 3, author: 'Oscar Campo', desc: 'Clases, instancias, herencia, métodos y estado con texto de cálculo (eval, str2num, wfile y rfile)', exports: EXPORTS, decimal: '.', angles: 'deg' };
  return L;
}

// El dibujo de demostración: la biblioteca insertada y ejemplos
export function demoDoc(L = libDoc()) {
  const D = fill(DEMO_LINES);
  const bid = Object.keys(D.texts).find((k) => D.texts[k].text === '▸ PseudoClasses');
  D.texts[bid].lib = libPayload(L);
  return D;
}
export const asFile = (d) => ({ app: 'a-cad', version: VERSION, doc: d });

const METHOD_FN = (n, a, b) => `%Fraction_{${n}}(a; b):\n  nNum:${a}\n  nDen:${b}\n  g:gcd(nNum; nDen)\n  [nNum/g; nDen/g]`;
export const DEMO_LINES = [
  '## Pseudo clases como biblioteca (PC)',
  'Insertada con «Insertar → Biblioteca». Aquí se ve como un bloque; sus nombres son PC.inst, PC.send, PC.extend, …',
  '▸ PseudoClasses',
  '## 1. Clase simple con métodos',
  '$$Droid:[["name","self"];["class","Droid"];["PowerOn",0];["msgOn","Hi! I\'m self. Can I help you?"];["msgOff","Bye! I\'m going to sleep"];["SwitchOn","self_{PowerOn}:1;self_{msgOn}"];["SwitchOff","self_{PowerOn}:0;self_{msgOff}"]]$$',
  '$$R2D2:PC.inst(Droid; "R2D2")$$',
  '$$a:PC.send("R2D2"; "SwitchOn")$$',
  '$$a=$$',
  '$$R2D2_{PowerOn}=$$',
  '$$b:PC.send("R2D2"; "SwitchOff")$$',
  '$$b=$$',
  '$$R2D2_{PowerOn}=$$',
  '## 2. Herencia con extend; el método del padre se llama como Clase_método',
  '$$Animal:[["name","self"];["class","Animal"];["sound","generic"];["speak","strcat(self_{name}; "" says ""; self_{sound})"];["init","self_{tag}:strcat(""#""; self_{name})"]]$$',
  '$$Dog:PC.extend(Animal; [["class","Dog"];["sound","woof"];["speak","strcat(str2num(self_{Animal_speak}); ""!"")"]])$$',
  '$$Pup:PC.extend(Dog; [["class","Pup"];["sound","yip"];["speak","strcat(str2num(self_{Dog_speak}); ""?"")"]])$$',
  '$$rex:PC.inst(Dog; "rex")$$',
  '$$p:PC.inst(Pup; "p")$$',
  '$$PC.send("rex"; "speak")=$$',
  '$$PC.send("p"; "speak")=$$',
  '$$PC.instof("p"; "Animal")=$$',
  '$$PC.instof("rex"; "Pup")=$$',
  '$$PC.implements("p"; "speak,sound")=$$',
  '## 3. Atributos nuevos, derivados, copias y comparación',
  '$$Rect:[["name","self"];["class","Rect"];["b",2];["h",3];["area","~self_{b}*self_{h}"]]$$',
  '$$r:PC.inst(Rect; "r")$$',
  '$$PC.get("r"; "area")=$$',
  '$$rb:PC.set("r"; "b"; 10)$$',
  '$$PC.get("r"; "area")=$$',
  '$$x2:PC.addattr("r"; "color"; "gris")$$',
  '$$PC.attrs("r")=$$',
  '$$r2:PC.with("r"; "r2"; "h"; 5)$$',
  '$$PC.get("r2"; "area")=$$',
  '$$PC.equal("r"; "r2")=$$',
  '$$PC.equal("r"; "r")=$$',
  '## 4. Colecciones: listas de nombres',
  '$$s:PC.inst(Rect; "s")$$',
  '$$PC.sumof("r,r2,s"; "b")=$$',
  '$$PC.values("r,r2,s"; "area")=$$',
  '$$PC.where("r,r2,s"; "h"; 3)=$$',
  '## 5. Objeto2D con vectores y trayectoria con rebote (PC.run)',
  'Una copia local avanza N pasos: la instancia no cambia. PC.final deja el estado final en la instancia con eval(…; 1).',
  '%Rebote(t; p0; v0; g; cr):\n  # Estado [x; y; vx; vy] de una partícula lanzada desde p0 con v0 bajo la gravedad g, que rebota en y=0: cr_(1) frena vx y cr_(2) invierte vy en cada rebote (fórmula, sin iterar en t)\n  x:p0_(1)\n  y:p0_(2)\n  vx:v0_(1)\n  vy:v0_(2)\n  r:t\n  while 1:\n    tf:(vy+sqrt(vy^2+2*g*y))/g\n    if r<=tf:\n      return [x+vx*r; y+vy*r-g*r^2/2; vx; vy-g*r]\n    x:x+vx*tf\n    vy:cr_(2)*(vy-g*tf)\n    y:0\n    vx:vx*cr_(1)\n    r:r-tf\n    if vy<0.000001:\n      return [x; 0; 0; 0]\n  [x; y; vx; vy]',
  '%Objeto2D(masa; p0; v0; cr):\n  [["name","self"];["class","Objeto2D"];["masa",masa];["g",9.81];["fneta","=[0;-self_{g}*self_{masa}]"];["p",strcat("=";num2str(p0;"exacto"))];["v",strcat("=";num2str(v0;"exacto"))];["cr",strcat("=";num2str(cr;"exacto"))];["update(dt)","a:self_{fneta}/self_{masa};self_{v}:a*dt+self_{v};self_{p}:self_{v}*dt+self_{p};if(self_{p}_(2)<=0; seq(self_{p}:[self_{p}_(1);0]; self_{v}:self_{v}.*self_{cr}); 0)"];["posX(t)","Rebote(t; self_{p}; self_{v}; self_{g}; self_{cr})_(1)"];["posY(t)","Rebote(t; self_{p}; self_{v}; self_{g}; self_{cr})_(2)"];["velX(t)","Rebote(t; self_{p}; self_{v}; self_{g}; self_{cr})_(3)"];["velY(t)","Rebote(t; self_{p}; self_{v}; self_{g}; self_{cr})_(4)"]]',
  '$$objeto:PC.inst(Objeto2D(1; [0;10]; [1;2]; [0.9;-0.9]); "objeto")$$',
  '$$H:PC.run("objeto"; "update"; 0.01; 300; "p,v"; "p")$$',
  '$$rows(H)=$$',
  '$$H_(180;1..3)=$$',
  '$$H_(300;1..3)=$$',
  '$$min(H_(1..300;3))=$$',
  'Un atributo puede ser una función: la fila «posY(t)» define el método posY con el parámetro t, y su definición es una fórmula (aquí la función Rebote del dibujo, sin tabla ni iteración). En una gráfica: PC.send("objeto"; "posY"; x) vs PC.send("objeto"; "posX"; x).',
  '$$PC.send("objeto"; "posY"; 0.5)=$$',
  '$$PC.send("objeto"; "velY"; 0.5)=$$',
  '## 6. Clase con parámetros: Fraction(x; y)',
  '%Fraction(x; y):\n  [["name","self"];["class","Fraction"];["num",x];["den",y];["value","[self_{num};self_{den}]"];["add","Fraction_{add}(str2num(self_{value}); str2num(PC.get(arg; ""value"")))"];["mul","Fraction_{mul}(str2num(self_{value}); str2num(PC.get(arg; ""value"")))"]]',
  METHOD_FN('add', 'a_(1)*b_(2)+a_(2)*b_(1)', 'a_(2)*b_(2)'),
  METHOD_FN('mul', 'a_(1)*b_(1)', 'a_(2)*b_(2)'),
  '$$f1:PC.inst(Fraction(25; 30); "f1")$$',
  '$$f2:PC.inst(Fraction(40; 45); "f2")$$',
  '$$PC.send("f1"; "add"; "f2")=$$',
  '$$PC.send("f1"; "mul"; "f2")=$$',
  '## 7. Estado que persiste (wfile y rfile): un paso por cada cambio confirmado',
  'La fila «project» da nombre a los archivos de datos y registra las instancias. El estado avanza cuando confirmas un cambio del dibujo, no mientras corre una simulación.',
  '$$Ball:[["name","self"];["class","Ball"];["project","demoPC"];["p","=[0;10]"];["v","=[1;2]"];["update","self_{v}:self_{v}+[0;-9.81]*arg;self_{p}:self_{v}*arg+self_{p}"]]$$',
  '$$o:PC.inst(Ball; "o")$$',
  '$$c:eval(PC.step("o"; "update"; 0.1; "p,v"); 1)$$',
  '$$o_{p}=$$',
  '$$PC.count("demoPC"; "Ball")=$$',
  '$$PC.members("demoPC"; "Ball")=$$',
  '$$sv:PC.save("o")$$',
  'Para volver al estado inicial: PC.reset("o"). Para restaurar lo guardado: x:eval(PC.load("o"); 1).',
];
