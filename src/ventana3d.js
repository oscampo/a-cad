// La 3D Window en la hoja: pide los cuerpos al núcleo, guarda lo que llega y dibuja las ventanas. Los gestos y el cuadro de propiedades van en main.js.
import { textVars } from './params.js';
import { curvasDe } from './croquis3d.js';
import { cuerpos3d, guarda3d, falla3d, fallo3d, firma3d, salida3d, conSalida3d } from './modelo3d.js';
import { nucleo3d } from './nucleo3d.js';
import { pintor3d, encuadra, ejesDe, proyecta } from './vista3d.js';

export const TIRA = 22; // alto de la tira de arriba, en píxeles: por ahí se mueve la ventana
export const LAZO3D = 'La pieza depende de su propio resultado: una de sus medidas usa su volumen o su área. Deja esa medida con un número.';

// documento(): el dibujo abierto. ocupado(): hay una simulación o un arrastre. llego(): hay números nuevos. acomodar(): mueve las cotas que los leen y
// devuelve cómo deshacerlo (o null)
export function ventanas3d({ documento, ocupado, crear, llego, redibuja, acomodar = () => null }) {
  const piezas = new Map(); // cuerpo -> { firma, tri }: lo último que se pudo mostrar
  const copias = new Map(); // ventana -> { clave, lienzo }: para no usar WebGL si solo se mueve la hoja
  const graves = new Set(); // piezas que no se hicieron porque falló el núcleo (sin red, sin memoria), no por su forma
  let pintor = null, sinVista = null, avisa = 0, vueltas = 0;
  const nucleo = nucleo3d({ crear, llega });

  function llega(n, { res, error, firma, vigente, grave }) {
    const f = firma3d(firma);
    if (res) {
      if (res.tri) { const p = piezas.get(n); if (p) pintor?.suelta(p.tri); piezas.set(n, { firma: f, tri: res.tri }); }
      guarda3d(f, res);
    } else if (vigente) { falla3d(f, error); if (grave) graves.add(f); }
    if (vigente) avisa = avisa || setTimeout(aplica, 0);
    redibuja();
  }
  // Los números entran a la hoja. Una cota que lee un volumen puede cambiar otra pieza; si las medidas no dejan de cambiar,
  // alguna depende de sí misma y se corta: no terminaría nunca
  function aplica() {
    avisa = 0;
    if (ocupado()) { avisa = setTimeout(aplica, 200); return; }
    const firmas = () => new Set([...textVars(documento()).cuerpos?.values() ?? []].map((c) => c.firma).filter(Boolean));
    const antes = firmas(), deshacer = acomodar();
    if (deshacer) { const ahora = firmas(), perdidas = [...antes].filter((f) => !ahora.has(f)); vueltas = perdidas.length ? vueltas + 1 : 0; if (vueltas > 4) { deshacer(); vueltas = 0; for (const f of perdidas) falla3d(f, LAZO3D); } }
    const d = documento(), s = conSalida3d(d, firmas()).salida3d;
    if (s) d.salida3d = s; else delete d.salida3d;
    llego();
  }

  // Pide lo que falte. Con la misma pieza no hace nada, así que se llama en cada dibujo de la hoja: mientras se arrastra una medida la pieza la sigue
  function pide(st) {
    const hay = new Set(), d = documento();
    for (const [n, c] of st.cuerpos ?? []) {
      hay.add(n);
      if (c.firma && !avisa && !d.salida3d?.[c.firma] && salida3d(d, c.firma)) avisa = setTimeout(aplica, 0); // los números siguen en memoria y el dibujo no los tiene
      if (!c.receta) { nucleo.olvida(n); continue; }
      if (fallo3d(c.firma) || (piezas.get(n)?.firma === c.firma && salida3d(d, c.firma))) continue;
      nucleo.reintenta(n, c.receta); // si ya la está haciendo, solo la espera
    }
    for (const n of piezas.keys()) if (!hay.has(n)) { pintor?.suelta(piezas.get(n).tri); piezas.delete(n); nucleo.olvida(n); }
  }

  const cuerpoDe = (d, v) => cuerpos3d(d.models3d?.[v.model]).at(-1)?.body;
  const camara = (v, tri) => (v.camera?.r > 0 && v.camera.c?.length === 3 && [v.camera.g, v.camera.a, ...v.camera.c].every(Number.isFinite) ? v.camera : encuadra(tri, v.camera));
  function imagen(id, tri, cam, W, H) {
    const clave = [W, H, cam.g, cam.a, cam.r, cam.c].join(), h = copias.get(id);
    if (h?.clave === clave && h.tri === tri) return h.lienzo;
    try { pintor ??= pintor3d({ alVolver: () => { copias.clear(); redibuja(); } }); } catch (e) { sinVista = e.message; return null; }
    const de = pintor.pinta(tri, cam, W, H); if (!de) return null;
    const lienzo = h?.lienzo ?? document.createElement('canvas'); lienzo.width = de.width; lienzo.height = de.height;
    lienzo.getContext('2d').drawImage(de, 0, 0);
    copias.set(id, { clave, tri, lienzo });
    return lienzo;
  }

  // Los croquis sueltos de un modelo, en el espacio, y lo que hay que encuadrar: la pieza y ellos
  const croquisDe = (st, m) => (st.croquis ?? []).filter((c) => c.m === m && c.doc).flatMap((c) => curvasDe(c.doc, c.plano));
  const todo = (tri, lineas) => (lineas.length ? { v: [...tri.v, ...lineas.flat(2)] } : tri);

  return {
    // ¿Falta algo para mostrar el dibujo completo? (antes de exportarlo)
    falta() { return [...textVars(documento()).cuerpos?.entries() ?? []].some(([n, c]) => c.espera || (c.firma && !fallo3d(c.firma) && piezas.get(n)?.firma !== c.firma)); },
    // Solo lo que falló por el núcleo: un error de la pieza se repetiría igual. Devuelve si había algo
    reintenta() { const hay = [...graves].filter((f) => fallo3d(f)); graves.clear(); for (const f of hay) falla3d(f, null); if (hay.length) redibuja(); return hay.length > 0; },
    camara(v) { const d = documento(), p = piezas.get(cuerpoDe(d, v)); return p ? camara(v, todo(p.tri, croquisDe(textVars(d), v.model))) : null; },
    ajustada(v) { const d = documento(), p = piezas.get(cuerpoDe(d, v)); return p ? encuadra(todo(p.tri, croquisDe(textVars(d), v.model)), v.camera) : null; },
    // La pieza de fondo mientras se edita un croquis, tenue y a la misma escala. hoja: el dibujo que la tiene; cam: la cámara de frente al plano
    fondo(c, hoja, v, cam, W, H) {
      const p = piezas.get(cuerpoDe(hoja, v)), im = p && W >= 1 && H >= 1 ? imagen('croquis', p.tri, cam, Math.round(W), Math.round(H)) : null;
      if (im) { c.save(); c.globalAlpha = 0.22; c.drawImage(im, 0, 0, W, H); c.restore(); }
    },
    // c: el lienzo de la hoja; x, y, W, H: la ventana, en píxeles de ese lienzo; k: píxeles del lienzo por píxel de pantalla
    dibuja(c, id, v, { x, y, W, H, k, fg, bg, tr = (s) => s }) {
      const d = documento(), st = textVars(d); pide(st);
      const n = cuerpoDe(d, v), cu = st.cuerpos?.get(n), p = piezas.get(n), T = Math.min(TIRA * k, H / 2), mal = cu?.error && !cu.espera ? cu.error : cu?.firma ? fallo3d(cu.firma) : null;
      c.save(); c.setLineDash([]); c.beginPath(); c.rect(x, y, W, H); c.clip();
      c.fillStyle = bg; c.fillRect(x, y, W, H);
      const alto = H - T, lineas = croquisDe(st, v.model), cam = p && !mal ? camara(v, todo(p.tri, lineas)) : null, im = cam && W >= 1 && alto >= 1 ? imagen(id, p.tri, cam, Math.round(W), Math.round(alto)) : null;
      if (im) {
        c.drawImage(im, x, y + T, W, alto);
        const ve = proyecta(cam, W, alto); c.strokeStyle = '#ea580c'; c.lineWidth = 2 * k; c.lineJoin = 'round'; // los croquis que todavía no usa la pieza
        for (const l of lineas) { c.beginPath(); l.forEach((q, i) => { const [a, b] = ve(q); if (i) c.lineTo(x + a, y + T + b); else c.moveTo(x + a, y + T + b); }); c.stroke(); }
        const R = ejesDe(cam), L = Math.min(22 * k, W / 6, alto / 6), ox = x + L * 1.6, oy = y + H - L * 1.6; // los ejes, para saber hacia dónde se mira
        c.lineWidth = 1.5 * k; c.font = `${10 * k}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        [['x', '#dc2626'], ['y', '#16a34a'], ['z', '#2563eb']].map(([q, col], i) => [q, col, R[0][i], -R[1][i], R[2][i]]).sort((a, b) => a[4] - b[4]).forEach(([q, col, dx, dy]) => {
          c.strokeStyle = c.fillStyle = col; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + dx * L, oy + dy * L); c.stroke(); if (Math.hypot(dx, dy) > 0.25) c.fillText(q, ox + dx * L * 1.35, oy + dy * L * 1.35);
        });
      }
      const cro = (st.croquis ?? []).find((q) => q.m === v.model && q.error), msg = mal ? '⚠ ' + tr(mal) : cro ? '⚠ ' + tr(cro.error) : sinVista ? '⚠ ' + tr(sinVista) : !im ? tr('Preparando la pieza…') : null;
      if (msg) {
        c.fillStyle = mal || cro || sinVista ? '#dc2626' : fg; c.font = `${12 * k}px system-ui, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'top';
        let fila = '', yy = y + T + 8 * k; const ancho = W - 16 * k;
        for (const w of msg.split(' ')) { const q = fila ? fila + ' ' + w : w; if (fila && c.measureText(q).width > ancho) { c.fillText(fila, x + 8 * k, yy); yy += 16 * k; fila = w; } else fila = q; }
        c.fillText(fila, x + 8 * k, yy);
      }
      c.fillStyle = fg + '14'; c.fillRect(x, y, W, T);
      c.fillStyle = fg; c.font = `600 ${12 * k}px system-ui, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText((n ?? '') + (cu?.firma && !mal && p?.firma !== cu.firma ? ' …' : ''), x + 8 * k, y + T / 2);
      c.restore();
      c.save(); c.setLineDash([]); c.strokeStyle = fg + '55'; c.lineWidth = k; c.strokeRect(x, y, W, H); c.restore();
    },
    olvida(id) { copias.delete(id); },
  };
}
