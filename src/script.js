// Scripts: un texto que empieza con «%» define UNA funcion (o variable) con un programa escrito por sangria, como en Python:
//
//   %suma2(n):
//     s:0
//     for i in 1..n:
//       s:s+i^2
//     s
//
// La primera linea es la firma («%nombre(parametros):», o «%nombre:» para una variable). Dentro: «x:valor» asigna una variable local,
// «for v in a..b:» (o «for v in vector:»), «while condicion:» e «if c: / elif c: / else:» abren un bloque con mas sangria, «g(x): …»
// define una funcion local (solo en el nivel principal), «#» comenta hasta el final de la linea, y la ultima linea es el valor.
// Sin firma (la primera linea es solo «%», o «%» y un comentario «# …») es un BLOQUE: se ejecuta en su lugar del orden de lectura,
// como un script de Python, y lo que asigna pasa a ser variable del dibujo (no los contadores de for). «m_(j,k):…» crea la variable m.
// Si con numeros no se puede (un bloque que deriva una formula «f::…»), cada variable queda como formula (ver tvars.js).
// Se traduce a las funciones del motor (line, for, while, if) y se evalua con ellas: el script no es JavaScript ni se ejecuta como tal.
// Sin DOM.
import { TEXT_NAME_RE, normName, isReservedName, reservedWhy } from './expr.js';

export const isScript = (s) => typeof s === 'string' && s[0] === '%';
const NAME = "[A-Za-zα-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_][A-Za-z0-9α-ωΑ-ΩϑϕϖɛáéíóúüñÁÉÍÓÚÜÑ_]*(?:_\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)|_\\{[^{}()\\n]+\\})?(?:\\^\\{[^{}()\\n]+\\})?'*"; // con superindice de texto «σ^{2}» (llaves = parte del nombre; el exponente es ^(2) o ^2); con subindice de varias letras: «C_(surf)», o entre llaves (siempre parte del nombre): «foo_{SubName}»; o un indice con parentesis dentro (dos niveles): «b_(k + 7*(j - 1))»
const HEAD_RE = new RegExp('^%\\s*(' + NAME + ')(?<!_)\\s*(?:\\(((?:[^()]|\\([^()]*\\))*)\\))?\\s*:=?\\s*(.*)$'); // un parametro puede ser una funcion con sus variables: «bode(G(s))»
const FOR_RE = new RegExp('^for\\s+(' + NAME + ')\\s+in\\s+(.+?)\\s*:$');
const WHILE_RE = /^while\s+(.+?)\s*:$/;
const IF_RE = /^if\s+(.+?)\s*:$/;
const ELIF_RE = /^elif\s+(.+?)\s*:$/;
const FN_RE = new RegExp('^((?:' + NAME + '\\.)?' + NAME + ')(?<!_)\\s*\\(([^()]*)\\)\\s*:=?\\s*(.*)$'); // «k_(x):…» es la variable k_(x), no la funcion k_
const ASG_RE = new RegExp('^(' + NAME + ')\\s*:=?\\s*(.*)$');
const NAME_RE = new RegExp('^' + NAME + '$');
const MULTI_RE = new RegExp('^\\[\\s*((?:' + NAME + ')(?:\\s*[,;]\\s*(?:' + NAME + '))+)\\s*\\]\\s*:=?\\s*(.*)$'); // «[a, b, c]:expr»: asignacion multiple (ver translate)
const S = '; '; // separador de los argumentos que arma la traduccion: «;» separa en cualquier indicador decimal

// los parametros, separados por «,» o «;» fuera de parentesis; «G(s)» declara que G es una funcion (de s): el parametro es G
const FN_PARAM_RE = /^([^()\s]+)\s*\(([^()]*)\)$/;
function splitFields(s) { const out = []; let d = 0, cur = ''; for (const c of String(s)) { if (c === '(') d++; else if (c === ')') d--; if ((c === ',' || c === ';') && !d) { out.push(cur.trim()); cur = ''; } else cur += c; } out.push(cur.trim()); return out; }
const splitParams = (s) => splitFields(s).map((q) => normName(q.replace(FN_PARAM_RE, '$1')));

// { name, params (array o null si es variable), body (formula del motor), lib ({ nombre: { fn } } funciones locales), err, sig }
// «%class Pelota(p; v):» declara una clase de valor: define el constructor Pelota(p; v), que devuelve una instancia INMUTABLE con esos atributos (obj, ver expr.js).
// Debajo, con sangria, van sus metodos: «Pelota.update(self; dt):» y su cuerpo. Un metodo recibe la instancia (self.p) y devuelve otra: nunca cambia la que recibio.
// Es un bloque: el constructor y cada metodo pasan a ser funciones del dibujo (Pelota, Pelota.update).
const CLASS_RE = new RegExp('^%\\s*' + /class\s+/.source + '(' + NAME + ')\\s*(?:\\(((?:[^()]|\\([^()]*\\))*)\\))?\\s*(?:' + /extends\s+/.source + '(' + NAME + ')\\s*)?:\\s*(?:#.*)?$');
// Parentesis, corchetes y llaves de todo el programa (sin cadenas ni comentarios): uno que sobra, que falta o que no cierra al que abrio es un error de
// la linea donde ocurre. Antes pasaba sin aviso y el programa fallaba al llamarlo, mostrando solo ⚠.
function bracketErr(raw) {
  const st = [], pair = { ')': '(', ']': '[', '}': '{' };
  for (let n = 0; n < raw.length; n++) {
    const l = noCom(raw[n]); let q = null;
    for (const c of l) {
      if (q) { if (c === q || (q === '“' && c === '”')) q = null; continue; }
      if (c === '"' || c === '“') q = c;
      else if ('([{'.includes(c)) st.push({ c, n: n + 1 });
      else if (pair[c]) {
        if (!st.length) return `línea ${n + 1}: sobra «${c}» (no hay un «${pair[c]}» que cerrar)`;
        const o = st.pop();
        if (o.c !== pair[c]) return `línea ${n + 1}: «${c}» no cierra el «${o.c}» de la línea ${o.n}`;
      }
    }
  }
  return st.length ? `línea ${st[st.length - 1].n}: falta cerrar «${st[st.length - 1].c}»` : null;
}
export function parseScript(src) {
  const r = parseScriptImpl(src);
  if (r.err) return r;
  const e = bracketErr(String(src ?? '').split('\n').map((l) => l.replace(/\t/g, '  ').replace(/\r$/, '')));
  return e ? { ...r, err: e } : r;
}
function parseScriptImpl(src) {
  const raw = String(src ?? '').split('\n').map((l) => l.replace(/\t/g, '  ').replace(/\r$/, ''));
  const cm = CLASS_RE.exec(raw[0] || '');
  if (cm) {
    const name = normName(cm[1]), parent = cm[3] ? normName(cm[3]) : null, flds = splitFields(cm[2] ?? '').filter(Boolean), sig = 'class ' + name + (cm[2] === undefined ? '' : '(' + flds.join(', ') + ')') + (parent ? ' extends ' + parent : ''); // la coma o el «;» segun el separador decimal se pone al mostrarla (shownSig, tvars.js)
    // los atributos: «p» (obligatorio) o «g=9.81» (con valor por defecto, despues de los obligatorios)
    const fields = flds.map((q) => { const m = /^([^=\s]+)\s*=\s*(.+)$/.exec(q); return m ? { n: normName(m[1]), d: m[2].trim() } : { n: normName(q) }; });
    if (fields.some((q) => !q.n || !TEXT_NAME_RE.test(q.n))) return { err: 'línea 1: los atributos de una clase son nombres separados por «;» o «,»', sig };
    if (fields.some((q, i) => q.d === undefined && i > 0 && fields[i - 1].d !== undefined)) return { err: 'línea 1: los atributos con valor por defecto (g=9.81) van después de los obligatorios', sig };
    const body = [];
    raw.slice(1).forEach((l, n) => { const t = noCom(l); if (t.trim()) body.push({ n: n + 2, ind: /^ */.exec(t)[0].length, s: t.trim() }); });
    const b0 = body.length ? Math.min(...body.map((q) => q.ind)) : 0, props = [];
    const PROP_RE = new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.(' + NAME + ')\\s*:\\s*(.*)$');
    for (const q of body) {
      q.ind -= b0;
      if (q.ind !== 0) continue;
      const pm = PROP_RE.exec(q.s); // «Rect.area:» (con su cuerpo debajo o en la misma linea): un atributo derivado, se calcula al crear la instancia
      if (pm) { props.push(normName(pm[1])); q.s = `${name}.${normName(pm[1])}(self):${pm[2] ? ' ' + pm[2] : ''}`; continue; }
      if (!(q.s.startsWith(name + '.') && FN_RE.test(q.s))) return { err: `línea ${q.n}: dentro de una clase solo van sus métodos: ${name}.metodo(self; x):`, sig };
    }
    const ps = fields.map((q) => q.n), defs = !fields.length || fields.some((q) => q.d !== undefined), // sin atributos declarados: el constructor se llama Clase() y los atributos se agregan con append
       req = fields.filter((q) => q.d === undefined).length;
    const arg = (q, i) => (defs ? (q.d === undefined ? `varargin_${i + 1}` : `if(nargin>=${i + 1}${S}varargin_${i + 1}${S}${q.d})`) : q.n);
    const make = `obj(${[`"${name}"`, ...fields.flatMap((q, i) => [`"${q.n}"`, arg(q, i)])].join(S)})`;
    const hasStr = body.some((q) => q.ind === 0 && q.s.startsWith(name + '.str(')), hid = [];
    if (parent) hid.push({ n: 1, ind: 0, s: `${name}.__ext(z): "${parent}"` }); // la clase madre (el constructor y la busqueda de metodos la siguen)
    if (props.length) hid.push({ n: 1, ind: 0, s: `${name}.__der(z): "${props.join(',')}"` }); // sus atributos derivados (los de la clase madre los calcula tambien el constructor de la hija)
    const ctor = [];
    if (!defs && !props.length && !parent && !hasStr) ctor.push({ n: 1, ind: 0, s: `${name}(${ps.join(S)}): ${make}` });
    else {
      ctor.push({ n: 1, ind: 0, s: `${name}(${defs ? 'varargin' : ps.join(S)}):` });
      if (defs) ctor.push({ n: 1, ind: 1, s: `objcheck("${name}"${S}nargin${S}${req}${S}${ps.length})` }); // cuantos atributos recibio (obligatorios y con valor por defecto)
      ctor.push({ n: 1, ind: 1, s: `self:${make}` });
      if (parent) ctor.push({ n: 1, ind: 1, s: `self:objinh(self${S}"${parent}")` });
      for (const pr of props) ctor.push({ n: 1, ind: 1, s: `self:objprop(self${S}"${pr}"${S}${name}.${pr}(self))` });
      if (parent || hasStr) ctor.push({ n: 1, ind: 1, s: 'self:objstr(self)' }); // el texto con que se muestra: el del metodo str de la clase (o de una madre)
      ctor.push({ n: 1, ind: 1, s: 'self' });
    }
    const out = { name: '', params: null, block: true, clase: true, lib: {}, sig };
    const r = translate([...ctor, ...hid, ...body], out, -1);
    if (r.err) return r;
    return { ...r, names: Object.keys(r.lib), sig };
  }
  if (/^%\s*(#.*)?$/.test(raw[0] || '')) return parseBlock(raw);
  const head = HEAD_RE.exec(raw[0] || '');
  if (!head) return { err: 'línea 1: un script empieza con su firma, p. ej. %f(x): (y debajo, con sangría, el programa)', sig: (raw[0] || '%').slice(1).trim() || '…' };
  const name = normName(head[1]), params = head[2] !== undefined ? splitParams(head[2]) : null;
  const sig = name + (params ? '(' + splitFields(head[2]).join(', ') + ')' : ''); // con «G(s)» tal como se escribio
  const out = { name, params, sig, lib: {} };
  // «G(s)» en la firma: G es una funcion y su argumento una expresion de s (se llama «bode(H(s))»): { G: ['s'] }
  const fvars = {}; if (params) for (const q of splitFields(head[2])) { const m = FN_PARAM_RE.exec(q); if (m) fvars[normName(m[1])] = splitFields(m[2]).map((v) => normName(v)); }
  if (Object.keys(fvars).length) out.fvars = fvars;
  if (params && params.some((q) => !q || !TEXT_NAME_RE.test(q))) return { ...out, err: 'línea 1: los parámetros son nombres separados por «,»' };
  // las lineas del cuerpo: { n (numero de linea), ind (sangria), s (sin comentario ni espacios) }
  const lines = [];
  if (head[3].trim()) lines.push({ n: 1, ind: 1, s: noCom(head[3]).trim() }); // «%f(x): x^2» en una linea
  raw.slice(1).forEach((l, k) => { const s = noCom(l); if (s.trim()) lines.push({ n: k + 2, ind: /^ */.exec(s)[0].length, s: s.trim() }); });
  if (!lines.length) return { ...out, err: 'línea 2: falta el programa (con sangría, debajo de la firma)' };
  if (head[3].trim() && lines.length > 1) return { ...out, err: `línea ${lines[1].n}: con el programa en la misma línea de la firma no puede haber más líneas` };
  return translate(lines, out, 0);
}
// «#» comenta hasta el final de la linea, salvo dentro de una cadena («"#1"»)
const noCom = (l) => { let q = null; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === q || (q === '“' && c === '”')) q = null; } else if (c === '"' || c === '“') q = c; else if (c === '#') return l.slice(0, i); } return l; };
// Un bloque sin firma: { block: true, names (las variables que crea, en orden), body, lib, sig, err }
function parseBlock(raw) {
  const lines = [];
  raw.slice(1).forEach((l, k) => { const s = noCom(l); if (s.trim()) lines.push({ n: k + 2, ind: /^ */.exec(s)[0].length, s: s.trim() }); });
  const out = { name: '', params: null, block: true, lib: {}, sig: 'bloque' };
  const dm = /^%\s*#\s*(\S.*?)\s*$/.exec(raw[0] || ''); // «% # Descripcion»: el comentario de la primera linea es lo que muestra el bloque colapsado (en vez de sus nombres)
  if (dm) out.desc = dm[1];
  if (!lines.length) return { ...out, err: 'línea 2: falta el programa (debajo de «%»)' };
  const r = translate(lines, out, -1);
  if (r.err) return r;
  const counters = new Set(r.counters), names = [];
  for (const a of r.assigned) {
    const m = /^([^.]+?)_(?:\((.+)\)|([A-Za-z]\w*)|([1-9]\d*))$/.exec(a); // «m_(j,k)», «v_i» con i un contador, «v_1» (= v_(1)): la variable es m (o v)
    const n = m && (m[2] !== undefined || m[4] !== undefined || counters.has(m[3])) ? m[1] : a;
    if (!counters.has(n) && !names.includes(n)) names.push(n);
  }
  for (const g of Object.keys(r.lib)) if (!names.includes(g)) names.push(g);
  if (!names.length) return { ...r, err: 'el bloque no asigna ninguna variable: lo que se calcula en él se pierde (asigna con «nombre:valor»)' };
  return { ...r, names, sig: names.join(', ') };
}
// Un bloque que arma o resuelve modelos no se calcula como un programa: cada paso vale como si estuviera escrito en la hoja, uno tras otro (ver «despliega» en tvars.js).
export const CON_MODELOS = /(?:^|[^\p{L}\p{N}_.])(?:FEModel|femsolve)\s*\(/u;
// Las lineas con sangria -> la formula del motor. min: la sangria minima del cuerpo (0 en un script con firma: va con sangria; -1 en un bloque)
function translate(lines, out, min0) {
  const assigned = [], counters = [];
  let hijos = []; // los pasos del último bloque leído, para el que arma modelos (ver PASOS)
  const fail = (ln, msg) => { const e = new Error(`línea ${ln.n}: ${msg}`); e.script = true; throw e; };
  let i = 0;
  // un bloque: las lineas con la sangria de la primera (top: el nivel principal, donde van las funciones locales)
  function block(min, top) {
    const first = lines[i];
    if (!first || first.ind <= min) return null;
    const ind = first.ind, stmts = [], pasos = [];
    const paso = (ln, t, mas) => pasos.push({ t, n: ln.n, ...mas });
    while (i < lines.length && lines[i].ind >= ind) {
      const ln = lines[i];
      if (ln.ind > ind) fail(ln, 'sangría de más: solo después de una línea que termina en «:» (for, while, if)');
      i++;
      let m;
      const sub = (what) => { const b = block(ind, false); if (!b) fail(ln, `falta el cuerpo de ${what} (las líneas de debajo, con más sangría)`); return b; };
      if ((m = FOR_RE.exec(ln.s))) { counters.push(normName(m[1])); const c = sub('for'); stmts.push(`for(${normName(m[1])}${S}${m[2]}${S}${c})`); paso(ln, 'for', { v: normName(m[1]), en: m[2], pasos: hijos }); }
      else if ((m = WHILE_RE.exec(ln.s))) { stmts.push(`while(${m[1]}${S}${sub('while')})`); paso(ln, 'no', { s: 'while' }); }
      else if ((m = IF_RE.exec(ln.s))) {
        const arms = [[m[1], sub('if')]], ramas = [{ si: m[1], pasos: hijos }];
        let other = '0';
        while (i < lines.length && lines[i].ind === ind) {
          const nx = lines[i];
          if ((m = ELIF_RE.exec(nx.s))) { i++; arms.push([m[1], block(ind, false) || fail(nx, 'falta el cuerpo de elif')]); ramas.push({ si: m[1], pasos: hijos }); continue; }
          if (/^else\s*:$/.test(nx.s)) { i++; other = block(ind, false) || fail(nx, 'falta el cuerpo de else'); ramas.push({ si: null, pasos: hijos }); }
          break;
        }
        stmts.push(arms.reduceRight((acc, [c, b]) => `if(${c}${S}${b}${S}${acc})`, other));
        paso(ln, 'if', { ramas });
      } else if (/^(elif\b|else\s*:)/.test(ln.s)) fail(ln, '«elif» y «else» van después de un «if», con la misma sangría');
      else if (/^(for|while|if)(\s|$)/.test(ln.s)) fail(ln, `«${ln.s.split(/\s/)[0]}» lleva la forma ${ln.s.startsWith('for') ? '«for i in 1..n:»' : ln.s.startsWith('while') ? '«while condición:»' : '«if condición:»'}`);
      else if (/^(break|continue)$/.test(ln.s)) { stmts.push(ln.s + '()'); paso(ln, 'no', { s: ln.s }); } // sale del for/while, o pasa a la vuelta siguiente
      else if ((m = /^return(?:\s+(.+))?$/.exec(ln.s))) { stmts.push(`return(${m[1] ?? 0})`); paso(ln, 'no', { s: 'return' }); } // el valor del script, sin seguir
      else if ((m = FN_RE.exec(ln.s)) && !/^\s*=/.test(m[3])) { // funcion local: g(x): expr (o con el cuerpo debajo)
        if (!top) fail(ln, 'las funciones locales van en el nivel principal del script, no dentro de un for, while o if');
        const gn = normName(m[1]), ps = splitParams(m[2]);
        if (isReservedName(gn)) fail(ln, reservedWhy(gn)); // una funcion local tampoco puede llamarse como una funcion de la app
        if (ps.some((q) => !q || !TEXT_NAME_RE.test(q))) fail(ln, `los parámetros de «${gn}» son nombres separados por «,»`);
        const na = assigned.length, nc = counters.length; // lo que asigna el cuerpo de la funcion es local de ella: no son variables del bloque
        const body = m[3].trim() ? m[3].trim() : sub(`«${gn}»`);
        assigned.length = na; counters.length = nc;
        out.lib[gn] = { fn: { params: ps, body } };
      } else if ((m = MULTI_RE.exec(ln.s)) && !/^[=:]/.test(m[2]) && splitFields(m[1]).every((q) => NAME_RE.test(q))) { // «[a, b, c]:expr»: la expresion se calcula una vez (en zzm, antes de asignar: «[a, b]:[b, a]» intercambia) y cada nombre toma su elemento
        const names = splitFields(m[1]).map(normName), n = names.length;
        if (!m[2].trim()) fail(ln, `a «[${names.join(', ')}]» le falta el valor ([${names.join(', ')}]:valor)`);
        const why = `[${names.join(', ')}]: la expresión debe dar ${n} valores (uno por variable)`;
        paso(ln, 'no', { s: `[${names.join(', ')}]:` });
        stmts.push(`zzm:${m[2].trim()}`, 'if(numel(zzm) == ' + n + S + '0' + S + 'error("' + why + '"))');
        names.forEach((nm, j) => { assigned.push(nm); stmts.push(`${nm}:zzm_(${j + 1})`); });
      } else if ((m = ASG_RE.exec(ln.s)) && !/^=/.test(m[2])) {
        if (!m[2].trim()) fail(ln, `a «${normName(m[1])}» le falta el valor (${normName(m[1])}:valor)`);
        assigned.push(normName(m[1]));
        stmts.push(`${normName(m[1])}:${m[2].trim()}`);
        paso(ln, ':', { v: normName(m[1]), e: m[2].trim() });
      } else if (/:\s*$/.test(ln.s)) fail(ln, 'una línea que termina en «:» abre un bloque: for i in …:, while …:, if …: o una función g(x):');
      else stmts.push(ln.s);
    }
    hijos = pasos;
    if (!stmts.length && top && out.block && Object.keys(out.lib).length) return '0'; // un bloque que solo define funciones: no hay pasos que ejecutar, las funciones son lo que crea
    if (!stmts.length) return top ? fail(lines[i - 1] || first, out.block ? 'el bloque no tiene ningún paso' : 'el script no tiene ningún paso que dé un valor (la última línea es el valor)') : null;
    return stmts.length === 1 ? stmts[0] : `seq(${stmts.join(S)})`;
  }
  try {
    const body = block(min0, true);
    if (i < lines.length) fail(lines[i], 'esta línea queda fuera del programa: revisa la sangría (el programa va con sangría, debajo de la firma)');
    if (out.block && !out.clase && CON_MODELOS.test(body)) out.pasos = hijos;
    out.body = body; out.assigned = assigned; out.counters = counters;
    // las funciones locales se ven entre ellas (no enumerable: el estado del dibujo se compara con JSON.stringify y esto haria un ciclo)
    for (const g of Object.values(out.lib)) Object.defineProperty(g.fn, 'lib', { value: out.lib, enumerable: false });
    return out;
  } catch (e) {
    if (!e.script) throw e;
    return { ...out, err: e.message };
  }
}

// Ayuda de un script: las lineas «#» que siguen a la firma (como en MATLAB y Python). '' si no tiene.
export function scriptHelp(src) {
  const lines = String(src ?? '').split('\n'), out = [];
  for (let i = 1; i < lines.length; i++) { const t = lines[i].trim(); if (!t) { if (out.length) break; continue; } if (!t.startsWith('#')) break; out.push(t.replace(/^#+\s?/, '')); }
  return out.join('\n');
}
