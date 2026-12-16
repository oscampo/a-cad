// Ayudas visuales del campo «Texto» de un script en las propiedades (con DOM): lista de sugerencias bajo el cursor (completado de scriptcomplete.js).
// Una sola lista en toda la pagina: se reasigna al campo que se esta editando.
import { scriptSuggest } from './scriptcomplete.js';
import { tr } from './i18n.js';
import { guideLevels } from './codeedit.js';
import { findAll, stepMatch, replaceAll, lineCol } from './findtext.js';

const K = { local: 'v', var: 'x', fn: 'ƒ', lib: 'B', dim: 'D', el: 'p', builtin: 'ƒ', kw: '¶', attr: 'a', method: 'm' };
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
  det.textContent = !it ? '' : it.kind === 'kw' ? `${it.sig}  ${tr(it.help)}` : it.kind === 'local' ? tr(it.what) + (it.params ? ` (${it.params.join(', ')})` : '') : it.sig || (it.params ? `${it.name}(${it.params.join(', ')})` : it.help ? tr(it.help) : '');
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
  const call = !it.isAlias && it.kind !== 'kw' && (it.kind === 'builtin' || it.kind === 'method' || (it.params && it.params.length)) && v[pos] !== '(';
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
  const layer = document.createElement('div'), inner = document.createElement('div'), rowsEl = document.createElement('div'), marksEl = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none;z-index:0';
  inner.style.cssText = 'position:absolute;left:0;top:0;will-change:transform';
  rowsEl.style.cssText = 'position:absolute;left:0;top:0'; marksEl.style.cssText = 'position:absolute;left:0;top:0';
  inner.append(rowsEl, marksEl); layer.appendChild(inner); box.appendChild(layer);
  let M = { w: 8, h: 16 }, PAD = { l: 0, t: 0 }, marks = [];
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
    M = m; PAD = { l: parseFloat(cs.paddingLeft), t: parseFloat(cs.paddingTop) };
    rowsEl.style.padding = `${PAD.t}px 0 0 ${PAD.l}px`;
    rowsEl.textContent = '';
    const line = 'color-mix(in srgb, var(--muted) 38%, transparent)';
    const frag = document.createDocumentFragment();
    for (const n of lv) {
      const row = document.createElement('div');
      row.style.cssText = `height:${m.h}px;width:${Math.max(1, n) * step}px;` + (n > 0 ? `background:repeating-linear-gradient(90deg,${line} 0 1px,transparent 1px ${step}px)` : '');
      frag.appendChild(row);
    }
    rowsEl.appendChild(frag);
    drawMarks();
  };
  // resaltados del buscador: [{ line, col, len, cur }] (una linea cada uno), como rectangulos bajo el texto
  const drawMarks = () => {
    marksEl.textContent = '';
    for (const k of marks) {
      const r = document.createElement('div');
      r.style.cssText = `position:absolute;left:${PAD.l + k.col * M.w}px;top:${PAD.t + k.line * M.h}px;width:${k.len * M.w}px;height:${M.h}px;border-radius:2px;background:${k.cur ? 'color-mix(in srgb, var(--accent) 45%, transparent)' : 'color-mix(in srgb, #f5c518 50%, transparent)'}`;
      marksEl.appendChild(r);
    }
  };
  const api = {
    refresh: () => { last = ''; build(); },
    setMarks: (list) => { marks = list; build(); drawMarks(); },
    // lleva la coincidencia a la vista sin tocar el cursor ni el foco
    reveal: (line, col, len) => {
      const y = PAD.t + line * M.h, x = PAD.l + col * M.w;
      if (y < ta.scrollTop + M.h) ta.scrollTop = Math.max(0, y - ta.clientHeight / 3); else if (y + M.h > ta.scrollTop + ta.clientHeight - M.h) ta.scrollTop = y - ta.clientHeight / 2;
      if (x < ta.scrollLeft) ta.scrollLeft = Math.max(0, x - 24); else if (x + len * M.w > ta.scrollLeft + ta.clientWidth - 8) ta.scrollLeft = x + len * M.w - ta.clientWidth + 24;
      place();
    },
  };
  ta.addEventListener('input', build);
  ta.addEventListener('scroll', place);
  ta.addEventListener('focus', build);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(build).observe(ta);
  build();
  return api;
}

// ---- Buscar y reemplazar en el texto del script (findtext.js): una barra bajo el campo, con las coincidencias resaltadas en la capa de las guias.
// El foco se queda en la barra: la coincidencia actual se resalta y se lleva a la vista sin mover el cursor del campo.
export function attachScriptFind(ta, box, { active, guides }) {
  const bar = document.createElement('div');
  bar.className = 'spFind'; bar.hidden = true;
  const mkIn = (ph, label) => { const i = document.createElement('input'); i.type = 'text'; i.placeholder = tr(ph); i.setAttribute('aria-label', tr(label)); i.autocomplete = 'off'; i.autocapitalize = 'off'; i.spellcheck = false; return i; };
  const mkBtn = (txt, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = tr(title); b.setAttribute('aria-label', tr(title)); b.onpointerdown = (e) => e.preventDefault(); b.onclick = fn; return b; };
  const qIn = mkIn('Buscar', 'Buscar en el script'), rIn = mkIn('Reemplazar por', 'Reemplazar por');
  const count = document.createElement('span'); count.className = 'spCount';
  let word = false, matchCase = false, matches = [], cur = -1;
  const tog = (txt, title, get, set) => { const b = mkBtn(txt, title, () => { set(!get()); b.setAttribute('aria-pressed', String(get())); run(false); }); b.setAttribute('aria-pressed', 'false'); b.className = 'spTog'; return b; };
  const bCase = tog('Aa', 'Distinguir mayúsculas', () => matchCase, (v) => { matchCase = v; });
  const bWord = tog('ab|', 'Palabra completa: «x» no coincide dentro de «max», «x_1» ni «JC_{DN}»', () => word, (v) => { word = v; });
  const opts = () => ({ word, matchCase });
  const refresh = () => { // coincidencias del texto actual y su resaltado
    matches = bar.hidden ? [] : findAll(ta.value, qIn.value, opts());
    if (cur >= matches.length) cur = matches.length - 1;
    guides.setMarks(matches.map((m, i) => { const lc = lineCol(ta.value, m.start); return { line: lc.line, col: lc.col, len: m.end - m.start, cur: i === cur }; }));
    count.textContent = !qIn.value ? '' : matches.length ? `${cur + 1} / ${matches.length}` : tr('Sin resultados');
    count.classList.toggle('none', !!qIn.value && !matches.length);
    const dis = !matches.length; for (const b of [bPrev, bNext, bRep, bAll]) b.disabled = dis;
  };
  const show = () => { if (cur < 0 || cur >= matches.length) return; const m = matches[cur], lc = lineCol(ta.value, m.start); guides.reveal(lc.line, lc.col, m.end - m.start); };
  // run(move): vuelve a buscar; con move, salta a la primera coincidencia desde el cursor del campo
  const run = (move = true) => {
    const keep = cur >= 0 && matches[cur] ? matches[cur].start : -1;
    matches = findAll(ta.value, qIn.value, opts());
    cur = !matches.length ? -1 : move || keep < 0 ? stepMatch(matches, ta.selectionStart, 1) : Math.max(0, matches.findIndex((m) => m.start >= keep));
    refresh(); show();
  };
  const go = (dir) => { if (!matches.length) return; const from = cur >= 0 ? matches[cur].start + (dir > 0 ? 1 : 0) : ta.selectionStart; cur = stepMatch(matches, from, dir); refresh(); show(); };
  // reemplazar dentro del campo como una edicion del usuario (execCommand), para que Deshacer del navegador siga sirviendo; sin eso, setRangeText
  const edit = (from, to, text) => {
    const back = document.activeElement; ta.focus(); ta.setSelectionRange(from, to);
    let ok = false; try { ok = document.execCommand('insertText', false, text); } catch { ok = false; }
    if (!ok) { ta.setRangeText(text, from, to, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); }
    if (back && back !== ta && back.focus) back.focus();
  };
  const replaceOne = () => { if (cur < 0) return; const m = matches[cur]; edit(m.start, m.end, rIn.value); matches = findAll(ta.value, qIn.value, opts()); cur = matches.length ? Math.min(stepMatch(matches, m.start + rIn.value.length, 1), matches.length - 1) : -1; refresh(); show(); };
  const replaceEvery = () => {
    const r = replaceAll(ta.value, qIn.value, rIn.value, opts());
    if (!r.count) return;
    edit(0, ta.value.length, r.text);
    run(true); count.textContent = tr('{0} reemplazos').replace('{0}', r.count);
  };
  const bPrev = mkBtn('↑', 'Anterior (Shift+Enter)', () => go(-1)), bNext = mkBtn('↓', 'Siguiente (Enter)', () => go(1));
  const bRep = mkBtn(tr('Reemplazar'), 'Reemplazar esta coincidencia', replaceOne), bAll = mkBtn(tr('Todos'), 'Reemplazar todas las coincidencias', replaceEvery);
  const bClose = mkBtn('✕', 'Cerrar la búsqueda (Esc)', () => close());
  const row1 = document.createElement('div'), row2 = document.createElement('div'); row1.className = row2.className = 'spRow';
  row1.append(qIn, bPrev, bNext, bCase, bWord, count, bClose); row2.append(rIn, bRep, bAll);
  bar.append(row1, row2);
  const key = (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; } // cierra la barra, no la ventana
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); /* el dialogo quita el foco a un input con Enter */ if (e.target === rIn) replaceOne(); else go(e.shiftKey ? -1 : 1); }
  };
  qIn.addEventListener('keydown', key); rIn.addEventListener('keydown', key);
  qIn.addEventListener('input', () => run(true));
  ta.addEventListener('input', () => { if (!bar.hidden) { matches = findAll(ta.value, qIn.value, opts()); cur = Math.min(cur, matches.length - 1); refresh(); } });
  function open() {
    if (!active()) return;
    if (!bar.isConnected) box.after(bar);
    bar.hidden = false;
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (sel && !/\n/.test(sel)) qIn.value = sel; // lo seleccionado se busca
    qIn.focus(); qIn.select(); run(true);
  }
  function close() { bar.hidden = true; refresh(); ta.focus(); }
  ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'f' || e.key === 'F') && active()) { e.preventDefault(); e.stopImmediatePropagation(); open(); } });
  return { open, close, toggle: () => (bar.hidden ? open() : close()) };
}
