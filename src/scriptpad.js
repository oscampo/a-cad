// Ayudas visuales del campo «Texto» de un script en las propiedades (con DOM): lista de sugerencias bajo el cursor (completado de scriptcomplete.js).
// Una sola lista en toda la pagina: se reasigna al campo que se esta editando.
import { scriptSuggest } from './scriptcomplete.js';
import { tr as t } from './i18n.js';
import { guideLevels } from './codeedit.js';

const K = { local: 'v', var: 'x', fn: 'ƒ', lib: 'B', dim: 'D', el: 'p', builtin: 'ƒ', kw: '¶' };
let pop = null, cur = null; // cur: { ta, deps, items, ctx, hot, forced }

const mk = () => {
  const d = document.createElement('div');
  d.className = 'spPop'; d.hidden = true; d.setAttribute('role', 'listbox');
  d.innerHTML = '<ul class="spList"></ul><div class="spDet"></div>';
  d.addEventListener('pointerdown', (e) => e.preventDefault()); // no quita el foco del campo (ni cierra el teclado del iPad)
  return d;
};

// Posicion en pantalla del cursor del campo (monoespaciado, sin partir lineas): { x, y, h } con y al pie de la linea del cursor
function caretXY(ta) {
  const cs = getComputedStyle(ta), r = ta.getBoundingClientRect();
  const probe = document.createElement('div');
  probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.font};letter-spacing:${cs.letterSpacing};tab-size:${cs.tabSize}`;
  probe.textContent = 'M'.repeat(20) + '\nM';
  document.body.appendChild(probe);
  const w = probe.getBoundingClientRect().width / 20, h = probe.getBoundingClientRect().height / 2;
  probe.remove();
  const before = ta.value.slice(0, ta.selectionStart), line = before.split('\n').length - 1, col = before.length - before.lastIndexOf('\n') - 1;
  return {
    x: r.left + parseFloat(cs.paddingLeft) + col * w - ta.scrollLeft + ta.clientLeft,
    y: r.top + parseFloat(cs.paddingTop) + (line + 1) * h - ta.scrollTop + ta.clientTop, h,
  };
}

function hide() { if (pop) pop.hidden = true; if (cur) { cur.items = []; } }
function close() { hide(); if (cur) cur.forced = false; }

function render() {
  const ul = pop.querySelector('.spList'), det = pop.querySelector('.spDet');
  ul.textContent = '';
  const shown = cur.items.slice(0, 30);
  shown.forEach((it, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === cur.hot));
    const k = document.createElement('span'); k.className = 'k k-' + it.kind; k.textContent = K[it.kind] || '·';
    li.append(k, it.isAlias ? it.insert : it.name);
    li.onclick = () => accept(it);
    ul.appendChild(li);
  });
  const it = shown[cur.hot];
  det.textContent = !it ? '' : it.kind === 'kw' ? `${it.sig}  ${t(it.help)}` : it.kind === 'local' ? t(it.what) + (it.params ? ` (${it.params.join(', ')})` : '') : it.sig || (it.params ? `${it.name}(${it.params.join(', ')})` : it.help ? t(it.help) : '');
  pop.hidden = false;
  const c = caretXY(cur.ta), W = window.innerWidth, H = window.innerHeight, pw = pop.offsetWidth, ph = pop.offsetHeight;
  pop.style.left = Math.max(4, Math.min(c.x - 8, W - pw - 4)) + 'px';
  pop.style.top = (c.y + 4 + ph > H - 4 ? Math.max(4, c.y - c.h - ph - 4) : c.y + 4) + 'px'; // si no cabe debajo, encima de la linea
  ul.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  cur.snap = cur.ta.value + '\u0000' + cur.ta.selectionStart;
}

function update(forced = cur?.forced) {
  if (!cur) return;
  const { ta, deps } = cur, auto = deps.mode() === 'auto';
  if (!deps.active()) { hide(); return; }
  const w = deps.where(), pos = ta.selectionStart;
  const r = scriptSuggest(deps.doc(), ta.value, pos, w.top, w.left, { min: forced ? 0 : 2 });
  const want = r.items.length && ta.selectionStart === ta.selectionEnd && (forced || (auto && (r.ctx.scope === 'member' || r.ctx.q.length >= 2)));
  cur.forced = !!forced;
  if (!want) { hide(); return; }
  cur.items = r.items; cur.ctx = r.ctx; cur.hot = 0;
  render();
}

function accept(it) {
  if (!it || !cur) return;
  const { ta } = cur, v = ta.value, pos = ta.selectionStart, start = cur.ctx.start;
  const call = !it.isAlias && it.kind !== 'kw' && (it.kind === 'builtin' || (it.params && it.params.length)) && v[pos] !== '(';
  const ins = it.insert + (call ? '()' : ''), caret = start + it.insert.length + (call ? 1 : 0);
  ta.value = v.slice(0, start) + ins + v.slice(pos);
  ta.focus(); ta.setSelectionRange(caret, caret);
  hide(); cur.forced = false;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  if (it.isAlias) { cur.forced = true; update(true); } // «UF.» o «p1.»: sigue con sus miembros
}

function onKey(e) {
  if (!cur || e.isComposing) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); e.stopImmediatePropagation(); update(true); return; }
  if (!pop || pop.hidden || !cur.items.length) return;
  if (cur.snap !== cur.ta.value + '\u0000' + cur.ta.selectionStart) update(); // la lista es la del texto actual
  if (!cur.items.length) return;
  const n = Math.min(30, cur.items.length);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); cur.hot = (cur.hot + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; render(); }
  else if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); accept(cur.items[cur.hot]); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } // cierra la lista, no la ventana
}

// ta: el campo del script. deps: { doc(), where(): { top, left }, active(): ¿es un script?, mode(): 'auto' | 'demand', host: donde colgar la lista (el dialogo) }.
// Hay que llamarlo ANTES de engancharle codeKeyEvent: con la lista abierta, Enter y Tab aceptan en vez de sangrar.
export function attachScriptComplete(ta, deps) {
  pop = pop || mk();
  deps.host.appendChild(pop);
  const me = { ta, deps, items: [], hot: 0, forced: false };
  const mine = () => { cur = me; };
  ta.addEventListener('focus', mine);
  ta.addEventListener('keydown', (e) => { mine(); onKey(e); });
  ta.addEventListener('input', () => { mine(); update(me.forced); });
  ta.addEventListener('keyup', (e) => { mine(); if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) update(me.forced); });
  ta.addEventListener('click', () => { mine(); if (pop && !pop.hidden) update(me.forced); });
  ta.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== ta) { cur = me; close(); } }, 120));
  ta.addEventListener('scroll', () => { if (cur === me && pop && !pop.hidden) render(); });
  return { show: () => { mine(); update(true); }, close: () => { cur = me; close(); } };
}

// ---- Guias de indentacion: una linea vertical tenue por cada nivel de sangria (2 espacios), en una capa detras del campo (que es transparente).
// Monoespaciado y sin partir lineas (el campo de un script ya es asi): el ancho de un caracter y la altura de una linea se miden una vez por cambio.
// Las lineas en blanco heredan los niveles de las vecinas (el menor de la anterior y la siguiente con texto), para que la guia no se corte.
export function attachIndentGuides(ta, box, { active }) {
  const layer = document.createElement('div'), inner = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none;z-index:0';
  inner.style.cssText = 'position:absolute;left:0;top:0;will-change:transform';
  layer.appendChild(inner); box.appendChild(layer);
  ta.style.position = 'relative'; ta.style.zIndex = '1';
  let last = '';
  const metrics = () => {
    const cs = getComputedStyle(ta), probe = document.createElement('div');
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.font};letter-spacing:${cs.letterSpacing}`;
    probe.textContent = 'M'.repeat(20) + '\nM'; document.body.appendChild(probe);
    const r = probe.getBoundingClientRect(), m = { w: r.width / 20, h: r.height / 2 };
    probe.remove(); return m;
  };
  const place = () => {
    layer.style.left = ta.offsetLeft + ta.clientLeft + 'px'; layer.style.top = ta.offsetTop + ta.clientTop + 'px';
    layer.style.width = ta.clientWidth + 'px'; layer.style.height = ta.clientHeight + 'px';
    inner.style.transform = `translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`;
  };
  const build = () => {
    layer.hidden = !active();
    if (layer.hidden) { last = ''; return; }
    const cs = getComputedStyle(ta), key = ta.value + '|' + cs.font + '|' + ta.clientWidth;
    place();
    if (key === last) return;
    last = key;
    const m = metrics(), step = m.w * 2, lv = guideLevels(ta.value);
    inner.style.padding = `${parseFloat(cs.paddingTop)}px 0 0 ${parseFloat(cs.paddingLeft)}px`;
    inner.textContent = '';
    const line = 'color-mix(in srgb, var(--muted) 38%, transparent)';
    const frag = document.createDocumentFragment();
    for (const n of lv) {
      const row = document.createElement('div');
      row.style.cssText = `height:${m.h}px;width:${Math.max(1, n) * step}px;` + (n > 0 ? `background:repeating-linear-gradient(90deg,${line} 0 1px,transparent 1px ${step}px)` : '');
      frag.appendChild(row);
    }
    inner.appendChild(frag);
  };
  ta.addEventListener('input', build);
  ta.addEventListener('scroll', place);
  ta.addEventListener('focus', build);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(build).observe(ta);
  build();
  return { refresh: () => { last = ''; build(); } };
}
