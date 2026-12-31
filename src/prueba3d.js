// Etapa 0 del 3D: ¿aguanta el núcleo dentro de A-CAD, en el iPad, con un dibujo pesado abierto? Se abre con ?nucleo3d en la dirección.
// Es una página de medida, no la interfaz: se borra cuando exista la «3D Window».
import { nucleo3d } from './nucleo3d.js';
import { vista3d } from './vista3d.js';

const pi = Math.PI, circ = (r, c = [0, 0]) => ({ relleno: true, circulo: ['c', c, r] });
const caja = (w, h, x = 0, y = 0) => ({ relleno: true, lineas: [['ab', [x, y], [x + w, y]], ['de', [x + w, y], [x + w, y + h]], ['ar', [x + w, y + h], [x, y + h]], ['iz', [x, y + h], [x, y]]] });
const camara = (Da) => ({ pasos: [
  { id: 's1', op: 'girar', perfil: { relleno: true, lineas: [['tejido', [0, 0], [0, Da / 2]], ['anillo', [0, Da / 2], [1.5, Da / 2]], ['escalon', [1.5, Da / 2], [1.5, 4]], ['tubo', [1.5, 4], [38.6, 4]], ['fondo', [38.6, 4], [38.6, 0]], ['eje', [38.6, 0], [0, 0]]] }, eje: [[0, 0], [1, 0]] },
  { id: 's2', op: 'extruir', perfil: circ(2.1, [7, 0]), a: -12.5 }, { id: 's3', op: 'unir', a: 's1', b: 's2' },
  { id: 'v', op: 'extruir', perfil: circ(0.5, [10, 0]), de: 1.4, a: 7 }, { id: 'i', op: 'extruir', perfil: circ(0.5, [17, 0]), de: 1.4, a: 7 },
  { id: 's4', op: 'restar', a: 's3', b: ['v', 'i'] }], caras: { Tejido: 's1.tejido', Escalon: 's1.escalon', PuntaV: 'v.base' } });
const placa = (n, r = 2) => { const l = Math.ceil(Math.sqrt(n)), hs = Array.from({ length: n }, (_, i) => ({ id: 'h' + i, op: 'extruir', perfil: circ(r, [6 + 10 * (i % l), 6 + 10 * Math.floor(i / l)]), de: -1, a: 9 })); return { pasos: [{ id: 'p', op: 'extruir', perfil: caja(10 * l + 2, 10 * l + 2), a: 8 }, ...hs, { id: 'x', op: 'restar', a: 'p', b: hs.map((h) => h.id) }], caras: { Tapa: 'p.tapa' } }; };
const DaDe = (firma) => 2 * JSON.parse(firma)[0][0].perfil.lineas[0][2][1];
const VOL7 = 2038.25, SEG = 30, MARCA = 'acad.prueba3d';
const cerca = (a, b, t = 1e-5) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
const ms = (x) => (x >= 1000 ? (x / 1000).toFixed(2) + ' s' : Math.round(x) + ' ms'), mb = (x) => Math.round(x / 1048576) + ' MB';
const cuantil = (a, q) => (a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] : NaN);
const cuadro = () => new Promise((r) => { requestAnimationFrame(r); });

export function prueba({ documento, dibuja }) {
  const caja0 = document.createElement('section');
  caja0.id = 'prueba3d';
  caja0.innerHTML = `<style>
#prueba3d{position:fixed;right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));width:min(400px,calc(100vw - 16px));max-height:min(78vh,700px);overflow:auto;z-index:90;background:var(--panel,#fff);color:var(--ink,#111);border:1px solid #8888;border-radius:10px;padding:10px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px #0004;-webkit-user-select:text;user-select:text}
#prueba3d[data-chico] > :not(header):not(style){display:none!important}#prueba3d header{display:flex;justify-content:space-between;align-items:center;font-weight:600}
#prueba3d canvas{display:block;width:100%;height:200px;margin:8px 0;background:#8882;border-radius:6px}#prueba3d button{min-height:40px;padding:0 12px;margin:3px 4px 3px 0}
#prueba3d pre{white-space:pre-wrap;margin:8px 0 0;font:12px/1.45 ui-monospace,monospace}#prueba3d input{width:100%;min-height:32px}#prueba3d p{margin:6px 0}</style>
<header><span>Prueba del núcleo 3D</span><button data-b="chico">Ocultar</button></header>
<canvas></canvas><label><span data-t="da">Abertura: 7 mm</span><input type="range" min="6" max="9" step="0.05" value="7"></label><p data-t="err"></p>
<p>1. Abre tu dibujo más pesado. 2. Corre la prueba (uno o dos minutos: no cambies de app ni apagues la pantalla, y espera a que diga «Terminó»). 3. Prepara el uso sin conexión.</p>
<button data-b="corre">Correr la prueba</button><button data-b="guarda">Preparar sin conexión</button><button data-b="copia">Copiar resultados</button><button data-b="quita">Borrar lo guardado</button><pre></pre>`;
  document.body.append(caja0);
  const $ = (s) => caja0.querySelector(s), b = (n) => $(`[data-b=${n}]`), pre = $('pre');
  // Lo medido se guarda al instante: si Safari cierra la página, al volver se ve hasta dónde llegó
  let lineas = [], paso = '';
  try { const g = JSON.parse(localStorage.getItem(MARCA) || 'null'); if (g) { lineas = g.lineas; if (g.paso) lineas.push(`✗ La página se cerró en: ${g.paso}`); } } catch { /* sin datos */ }
  const guarda = () => { try { localStorage.setItem(MARCA, JSON.stringify({ lineas, paso })); } catch { /* sin espacio */ } pre.textContent = lineas.join('\n') + (paso ? '\n… ' + paso : ''); };
  const di = (t) => { lineas.push(t); guarda(); }, va = (t) => { paso = t; guarda(); $('header span').textContent = t ? '… ' + t : 'Prueba del núcleo 3D'; };
  guarda();

  let oculta = false; // con la pantalla apagada o en otra app el navegador detiene los cuadros: la medida no sirve
  document.addEventListener('visibilitychange', () => { if (document.hidden) oculta = true; });
  let perdidas = 0, oye = () => {}, encuadra = true;
  const vista = vista3d($('canvas'), { alPerder: () => { perdidas++; di('✗ Se perdió la vista 3D (memoria gráfica)'); } });
  vista.resalta('s1.tejido');
  const nuevo = () => nucleo3d({ crear: () => new Worker(new URL('./nucleo3dworker.js', import.meta.url), { type: 'module' }), llega: (m, r) => { if (r.res?.tri) { vista.pon(r.res.tri, { encuadra }); encuadra = false; } $('[data-t=err]').textContent = r.error ? '⚠ ' + r.error : ''; oye(m, r); } });
  let n = nuevo();
  const una = (receta) => new Promise((si, no) => { const t = performance.now(), tope = setTimeout(() => { oye = () => {}; no(Error('el núcleo no respondió en 60 s')); }, 60000); oye = (_, r) => { if (!r.vigente) return; clearTimeout(tope); oye = () => {}; if (r.error) no(Error(r.error)); else si({ ...r.res, total: performance.now() - t }); }; n.olvida('m'); n.pide('m', receta); });

  $('input').oninput = (e) => { const Da = +e.target.value; $('[data-t=da]').textContent = `Abertura: ${Da} mm`; n.pide('m', camara(Da)); };
  b('chico').onclick = () => { b('chico').textContent = caja0.toggleAttribute('data-chico') ? 'Mostrar' : 'Ocultar'; };
  b('copia').onclick = async () => { const t = (paso ? '(copiado antes de terminar)\n' : '') + pre.textContent; try { await navigator.clipboard.writeText(t); b('copia').textContent = 'Copiado'; } catch { getSelection().selectAllChildren(pre); } };

  async function corre() {
    lineas = []; perdidas = 0; encuadra = true; oculta = false;
    const d = documento();
    di(`Núcleo 3D dentro de A-CAD ${typeof __BUILD__ === 'undefined' ? '' : __BUILD__}`);
    di(navigator.userAgent.replace(/^Mozilla\/5\.0 /, '') + (navigator.standalone || matchMedia('(display-mode: standalone)').matches ? ' · app' : ' · navegador') + (navigator.onLine ? '' : ' · SIN CONEXIÓN'));
    const cuenta = (...ks) => ks.reduce((m, k) => m + Object.keys(d[k] ?? {}).length, 0);
    di(`Dibujo abierto: ${cuenta('pts')} puntos, ${cuenta('lines', 'circles', 'arcs', 'ellipses', 'splines', 'hatches')} figuras, ${cuenta('cons')} restricciones, ${cuenta('texts')} textos, ${mb(JSON.stringify(d).length)}`);
    { let t = performance.now(); for (let i = 0; i < 5; i++) dibuja(); di(`Redibujar la hoja: ${ms((performance.now() - t) / 5)}`); }
    va('cargar el núcleo'); n.cierra(); n = nuevo();
    const c = await una(camara(7));
    di(`Cargar el núcleo: ${ms(c.carga)} · primera pieza: ${ms(c.ms)} · memoria del núcleo: ${mb(c.mem)}`);

    va('nombres de caras');
    const mal = [];
    for (const Da of [6, 7, 8, 9]) { const { caras: k } = await una(camara(Da)); if (!cerca(k.Tejido.area, pi * Da * Da / 4) || k.Tejido.partes !== 1) mal.push('tejido ' + Da); if (k.Escalon.partes !== (Da === 8 ? 0 : 1)) mal.push('escalón ' + Da); if (!cerca(k.PuntaV.area, pi / 4)) mal.push('punta ' + Da); }
    const uni = await una({ pasos: [{ id: 'a', op: 'extruir', perfil: caja(20, 20), a: 10 }, { id: 'b', op: 'extruir', perfil: caja(20, 20, 15), a: 10 }, { id: 'u', op: 'unir', a: 'a', b: 'b' }], caras: { A: 'a.tapa', B: 'b.tapa' } });
    if (!cerca(uni.caras.A.area, 400) || !cerca(uni.caras.B.area, 400)) mal.push('unión');
    di(`Nombres de caras: ${mal.length ? '✗ ' + mal.join(', ') : '✓ 13 de 13'}`);

    va(`cambiar una medida ${SEG} s sin parar`); encuadra = true;
    const pedida = new Map(), tarda = [], huecos = [], cuadros = []; let ult = 0, malas = 0, errores = 0, mem0 = 0, mem = 0, vista0 = 0;
    const antes = { ...n.cuenta };
    oye = (_, r) => {
      const t = performance.now(); if (r.error) { errores++; return; }
      const Da = DaDe(r.firma); if (!cerca(r.res.caras.Tejido.area, pi * Da * Da / 4)) malas++;
      tarda.push(t - pedida.get(r.firma)); if (ult) huecos.push(t - ult); ult = t; mem = r.res.mem; mem0 ||= mem;
    };
    const t0 = performance.now(); let tq = t0, i = 0, seg = 0;
    for (let t = t0; t - t0 < SEG * 1000; t = performance.now()) {
      const Da = Math.round((7.5 + 1.5 * Math.sin((t - t0) / 700)) * 1000) / 1000, f = n.pide('m', camara(Da)); pedida.set(f, t);
      if (i++ % 10 === 0) { const q = performance.now(); dibuja(); vista0 = Math.max(vista0, performance.now() - q); }
      await cuadro(); const q = performance.now(); cuadros.push(q - tq); tq = q;
      if (oculta) throw Error('La app pasó a segundo plano o se apagó la pantalla: repite la prueba.');
      if (q - (ult || t0) > 15000) throw Error(`El núcleo dejó de responder en el segundo ${Math.round((q - t0) / 1000)}, después de ${tarda.length} piezas.`);
      if (Math.floor((q - t0) / 1000) > seg) { seg = Math.floor((q - t0) / 1000); va(`cambiar una medida: ${seg} de ${SEG} s · ${tarda.length} piezas · ${ms(cuantil(tarda, 0.5) || 0)} · ${mb(mem)}`); }
    }
    // al soltar: lo último pedido debe ser lo que queda
    const fin = await una(camara(7)), k = n.cuenta, hechas = k.hechas - antes.hechas;
    di(`Medida cambiando ${SEG} s: ${k.pedidas - antes.pedidas} cambios, ${hechas} piezas, ${k.saltadas - antes.saltadas} saltadas`);
    di(`  de pedir a ver: ${ms(cuantil(tarda, 0.5))} (95 %: ${ms(cuantil(tarda, 0.95))}, peor: ${ms(Math.max(...tarda))})`);
    di(`  entre piezas: ${ms(cuantil(huecos, 0.5))} (peor: ${ms(Math.max(...huecos))}) · cuadros: ${ms(cuantil(cuadros, 0.5))} (peor: ${ms(Math.max(...cuadros))}, hoja: ${ms(vista0)})`);
    di(`  memoria del núcleo: ${mb(mem0)} → ${mb(fin.mem)} · última pieza: ${cerca(fin.vol, VOL7) ? '✓' : '✗ ' + fin.vol} · con área mala: ${malas} · errores: ${errores} · cargas: ${k.cargas}`);
    di(cuantil(tarda, 0.95) < 300 && !malas && !errores && cerca(fin.vol, VOL7) && fin.mem <= mem0 * 1.05 ? '  ✓ cumple (menos de 300 ms, memoria estable)' : '  ✗ NO cumple');

    for (const q of [25, 100, 225]) { va(`placa con ${q} agujeros`); encuadra = true; const r = await una(placa(q)), l = 10 * Math.ceil(Math.sqrt(q)) + 2; di(`Placa con ${q} agujeros: ${ms(r.ms)}, ${mb(r.mem)} ${cerca(r.vol, 8 * (l * l - q * 4 * pi)) ? '✓' : '✗'}`); }
    va('alternar una pieza pesada y una sencilla');
    { const pes = [], sen = [], m = []; let bien = true; for (let q = 0; q < 6; q++) { encuadra = true; const a = await una(placa(100, 2 + q / 100)); encuadra = true; const z = await una(camara(7 + q / 10)); pes.push(a.ms); sen.push(z.ms); m.push(z.mem); bien &&= cerca(z.caras.Tejido.area, pi * (7 + q / 10) ** 2 / 4); }
      di(`Alternar pesada y sencilla, 6 veces: ${ms(cuantil(pes, 0.5))} y ${ms(cuantil(sen, 0.5))} · memoria del núcleo: ${mb(m[0])} → ${mb(m.at(-1))} ${bien && m.at(-1) <= m[0] * 1.05 ? '✓' : '✗'}`); }
    { const cs = []; let z, bien = true; for (let q = 1; q <= 8; q++) { va(`cerrar y volver a cargar el núcleo, ${q} de 8`); n.cierra(); n = nuevo(); encuadra = true; z = await una(camara(7)); cs.push(z.carga); bien &&= cerca(z.vol, VOL7); }
      di(`Cerrar y volver a cargar, 8 veces: ${ms(cuantil(cs, 0.5))} (peor: ${ms(Math.max(...cs))}), ${mb(z.mem)} ${bien ? '✓' : '✗'}`); }
    va(''); di(perdidas ? `✗ Vista 3D perdida ${perdidas} veces` : '✓ Terminó completa');
  }
  b('corre').onclick = async () => { b('corre').disabled = true; let luz; try { luz = await navigator.wakeLock?.request('screen'); } catch { /* sin permiso para mantener la pantalla encendida */ } try { await corre(); } catch (e) { paso = ''; di('✗ ' + e.message); } luz?.release().catch(() => {}); $('header span').textContent = /Terminó/.test(lineas.at(-1)) ? '✓ Terminó: copia los resultados' : '✗ Se detuvo: copia los resultados'; caja0.scrollTop = caja0.scrollHeight; b('corre').disabled = false; };

  // Una vista previa no registra su service worker (scope-boot.js). Aquí sí, para poder medir el uso sin conexión; «Borrar lo guardado» lo quita
  b('guarda').onclick = async () => {
    try {
      va('guardar para usar sin conexión');
      if (!('serviceWorker' in navigator)) throw Error('Este navegador no guarda para usar sin conexión (hace falta https).');
      const reg = await navigator.serviceWorker.register('sw.js');
      await new Promise((si, no) => { const w = reg.active ? null : reg.installing || reg.waiting; if (!w) si(); else { w.onstatechange = () => { if (w.state === 'activated') si(); if (w.state === 'redundant') no(Error('No se pudo instalar.')); }; } });
      for (let i = 0; i < 50 && !navigator.serviceWorker.controller?.scriptURL.startsWith(new URL('.', location.href).href); i++) await new Promise((r) => { setTimeout(r, 100); });
      n.cierra(); n = nuevo(); await una(camara(7)); // el núcleo vuelve a cargarse, ahora por el service worker
      const urls = new Set([location.href.split('#')[0], ...performance.getEntriesByType('resource').map((e) => e.name).filter((x) => x.startsWith(new URL('.', location.href).href) && !/sw\.js|[?&]\w+=\d{6}/.test(x))]);
      const cs = await caches.open('ipad-cad-v2'); let ok = 0;
      for (const x of urls) { if (await cs.match(x)) { ok++; continue; } const r = await fetch(x); if (r.ok) { if (!(await cs.match(x))) await cs.put(x, r); ok++; } }
      const wasm = (await cs.keys()).filter((x) => /replicad_single-[\w-]{8}\.wasm$/.test(x.url) && x.url.startsWith(new URL('.', location.href).href)).length;
      va(''); di(`${wasm === 1 ? '✓' : '✗'} Guardado: ${ok} de ${urls.size} archivos, núcleo ${wasm ? 'incluido' : 'NO incluido'}. Pon el modo avión, cierra Safari, vuelve a abrir esta dirección y corre la prueba.`);
    } catch (e) { paso = ''; di('✗ Sin conexión: ' + e.message); }
  };
  b('quita').onclick = async () => {
    const aqui = new URL('.', location.href).href;
    if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === aqui) await r.unregister();
    if (globalThis.caches) { const cs = await caches.open('ipad-cad-v2'); for (const k of await cs.keys()) if (k.url.startsWith(aqui)) await cs.delete(k); }
    lineas = []; paso = ''; guarda(); try { localStorage.removeItem(MARCA); } catch { /* nada que borrar */ }
  };
  n.pide('m', camara(7));
}
