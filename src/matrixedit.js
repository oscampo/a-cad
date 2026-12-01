// El editor de matrices de la ventana de Propiedades de un texto: una rejilla de celdas para el literal «[...]» sobre el que se hizo doble toque. Cada celda es el TEXTO FUENTE de su
// elemento (un numero, una expresion, una cadena), no su valor: asi no se pierden expresiones como «sin(π/4)» o «T». Las celdas vacias se ven sombreadas y se «encienden» al tener
// dato; al escribir, una celda vacia es 0, o la cadena vacia ("") si esta marcada la casilla (una opcion del dibujo, doc.emptyCells). El texto se reescribe (alineado) cuando ninguna celda tiene problemas; si alguna los tiene, queda como estaba y se dice cual.
// Agregar filas y columnas: unos «+» grandes en los bordes de la fila y la columna de la celda activa. Insertar o eliminar: un menu al tocar el numero de la fila o la columna
// (borrar solo desde ahi: un toque suelto nunca destruye datos). La parte que no toca el DOM esta en matrixgrid.js (con sus pruebas).
import { matrixAtPos, parseMatrix, emptyCells, gridProblem, insertRow, deleteRow, insertCol, deleteCol, pasteInto, writeMatrix, EMPTY_CELL } from './matrixgrid.js';

const MAX_CELLS = 4000; // mas que esto se edita como texto: una rejilla de miles de campos tarda en dibujarse y en el iPad pesa
const CTRL = 30; // lado de los botones «+» y de la franja de controles (px)

// ctx: { get: () => ({ src, whole }), set: (src) => boolean, elemCh, rowCh, decimalCh, tr: (texto) => texto traducido }, open: el indice de la «[» del literal. Devuelve { el, reload } o null.
export function createMatrixEditor(ctx, open) {
  const tr = ctx.tr || ((s) => s);
  let { src, whole } = ctx.get();
  let m = matrixAtPos(src, open + 1, whole);
  if (!m || m.open !== open) m = matrixAtPos(src, open, whole);
  if (!m) return null;
  let rows = parseMatrix(src, m, ctx.elemCh, ctx.rowCh).rows;
  let cur = { r: 0, c: 0 }; // la celda activa: la (1,1) al abrir, para que los «+» siempre se vean
  const box = document.createElement('div');
  box.style.cssText = 'position:relative;flex:1 1 100%;width:100%;border:1px solid var(--line);border-radius:8px;background:var(--btn);padding:6px;box-sizing:border-box';
  const title = document.createElement('b'); title.style.cssText = 'display:block;margin:0 0 6px 2px';
  const status = document.createElement('div');
  status.style.cssText = 'display:block;font-size:14px;margin-top:6px;min-height:18px;color:var(--muted)';
  const scroll = document.createElement('div');
  scroll.style.cssText = 'position:relative;width:100%;max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:6px;background:var(--bg)';
  const menu = document.createElement('div');
  menu.style.cssText = 'position:absolute;display:none;min-width:190px;z-index:20;background:var(--bg);border:1px solid var(--line);border-radius:8px;overflow:hidden';
  const cells = [], ctrlCols = [], ctrlRows = []; // cells[r][c] = <input>; los «+» de la fila y la columna activas
  let flag = null; // la celda que, al rechazar el dibujo el cambio, se vio que da el problema: { r, c }
  const det = document.createElement('details'); det.style.cssText = 'display:none;margin-top:6px;font-size:13px';
  const detSum = document.createElement('summary'); detSum.textContent = tr('Ver el texto que no se pudo aplicar');
  const detPre = document.createElement('pre'); detPre.style.cssText = 'position:relative;max-height:30vh;overflow:auto;margin:4px 0 0;padding:6px;border:1px solid var(--line);border-radius:6px;background:var(--bg);font-size:12px;white-space:pre';
  det.append(detSum, detPre);
  const isEmpty = (v) => v.trim() === '';
  let synced = false; // la rejilla ya se escribio en el texto con la opcion de celdas vacias de ahora
  // Las celdas vacias (y, en el calculo, las posiciones que el usuario no definio al asignar un elemento): 0 por defecto, "" con la casilla. Es una opcion del dibujo.
  const emptyStr = () => !!(ctx.emptyStr && ctx.emptyStr());
  const optRow = document.createElement('label');
  optRow.style.cssText = 'display:flex;gap:8px;align-items:center;font-size:14px;margin-top:6px;cursor:pointer';
  optRow.title = tr('Opción del dibujo: vale para todas sus matrices y vectores, también al asignar un elemento más allá del final (v_5:1) o a un vector que no existía. Sin marcar, las posiciones vacías valen 0 y se puede calcular con ellas.');
  const optCb = document.createElement('input'); optCb.type = 'checkbox'; optCb.style.cssText = 'width:20px;height:20px;min-height:20px;margin:0;flex:none';
  optCb.checked = emptyStr();
  optCb.addEventListener('change', () => {
    if (ctx.setEmptyStr) ctx.setEmptyStr(optCb.checked);
    optCb.checked = emptyStr();
    commit(); // la matriz abierta se reescribe con el valor nuevo de sus celdas vacias
  });
  optRow.append(optCb, document.createTextNode(tr('Celdas vacías como texto vacío ("") en vez de 0')));
  const problem = () => gridProblem(rows, ctx.elemCh, ctx.rowCh);

  const styleCell = (inp, r, c) => {
    const v = rows[r][c], bad = (!isEmpty(v) && gridProblem([[v]], ctx.elemCh, ctx.rowCh)) || (flag && flag.r === r && flag.c === c);
    inp.style.background = bad ? 'color-mix(in srgb, var(--warn) 16%, var(--btn))' : isEmpty(v) ? 'color-mix(in srgb, var(--muted) 22%, transparent)' : 'color-mix(in srgb, var(--accent) 12%, var(--btn))';
    inp.style.outlineStyle = bad ? 'solid' : 'none'; inp.style.outlineWidth = '2px'; inp.style.outlineColor = 'var(--warn)';
    inp.style.fontWeight = isEmpty(v) ? '400' : '600';
  };
  const restyle = () => cells.forEach((line, r) => line.forEach((inp, c) => styleCell(inp, r, c)));
  const refreshStatus = (msg) => {
    const empt = emptyCells(rows), pr = problem();
    title.textContent = `${tr('Matriz')} ${rows.length}×${rows[0].length}`;
    if (msg) { status.textContent = msg; status.style.color = 'var(--muted)'; return; }
    if (pr) { status.textContent = `⚠ ${tr('Celda')} (${pr.r + 1}, ${pr.c + 1}): ${tr(pr.msg)}`; status.style.color = 'var(--warn)'; }
    else {
      // al abrir, una celda vacia viene de un «""» del texto: vale "" hasta que se aplique un cambio (entonces se escribe 0, salvo con la casilla)
      const asStr = emptyStr() || !synced, later = !synced && !emptyStr() && empt;
      status.textContent = tr('Aplicado al texto') + (empt ? ` · ${empt} ${tr(empt === 1 ? (asStr ? 'celda vacía (vale "")' : 'celda vacía (vale 0)') : (asStr ? 'celdas vacías (valen "")' : 'celdas vacías (valen 0)'))}` : '') + (later ? ` · ${tr('al aplicar un cambio pasan a 0')}` : ''); status.style.color = 'var(--muted)';
    }
  };
  // Escribe la rejilla en el texto si ninguna celda tiene problemas (una celda vacia vale 0, o "" si el dibujo lo pide). true si se escribio.
  const commit = () => {
    if (problem()) { refreshStatus(); return false; }
    const cur0 = ctx.get(); src = cur0.src; whole = cur0.whole; const mm = matrixAtPos(src, m.open + 1, whole) || matrixAtPos(src, m.open, whole); if (!mm) { refreshStatus(); return false; } m = mm; // el literal en el texto de ahora (el indice de antes puede haber quedado desfasado)
    const w = writeMatrix(src, m, rows, ctx.elemCh, ctx.rowCh, whole, emptyStr() ? EMPTY_CELL : '0');
    if (w.src === src) { synced = true; refreshStatus(); return true; }
    if (!ctx.set(w.src)) {
      const dg = ctx.diagnose ? ctx.diagnose(rows) : null; // se evalua cada celda con las variables del dibujo: la que da varios valores o un error
      flag = dg ? { r: dg.r, c: dg.c } : null; restyle();
      const why = `${tr('Sin aplicar')}: ${tr((ctx.lastError && ctx.lastError()) || 'el dibujo da un error con este cambio')}. ${tr('La rejilla conserva lo que escribiste; se aplica al corregirlo.')}`;
      refreshStatus(dg ? `⚠ ${tr('Celda')} (${dg.r + 1}, ${dg.c + 1}): ${tr(dg.msg)}. ${why}` : why);
      detPre.textContent = w.src; det.style.display = '';
      return false;
    }
    flag = null; restyle(); det.style.display = 'none';
    src = w.src; m = w.m; synced = true; refreshStatus(); return true;
  };

  const focusCell = (r, c) => { const row = cells[Math.max(0, Math.min(rows.length - 1, r))]; const inp = row && row[Math.max(0, Math.min(rows[0].length - 1, c))]; if (inp) { inp.focus(); inp.select(); } };
  // Insertar y eliminar filas y columnas (la celda activa se mueve a lo nuevo o al vecino).
  const insRow = (i) => { rows = insertRow(rows, i); render({ r: i, c: cur.c }); commit(); };
  const insCol = (j) => { rows = insertCol(rows, j); render({ r: cur.r, c: j }); commit(); };
  const delRow = (i) => { rows = deleteRow(rows, i); render({ r: Math.min(i, rows.length - 1), c: cur.c }); commit(); };
  const delCol = (j) => { rows = deleteCol(rows, j); render({ r: cur.r, c: Math.min(j, rows[0].length - 1) }); commit(); };

  const hbtn = (label, hint, side, fn) => { // un «+» grande en el borde de la fila o la columna activa
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '+'; b.title = hint; b.setAttribute('aria-label', hint);
    b.style.cssText = `position:absolute;width:${CTRL}px;height:${CTRL}px;min-height:${CTRL}px;padding:0;border-radius:6px;font-size:18px;line-height:1;z-index:6;border:1px solid var(--accent);background:var(--bg);color:var(--accent);` + side;
    b.addEventListener('mousedown', (e) => e.preventDefault()); // no quita el foco de la celda
    b.addEventListener('click', fn); return b;
  };
  const placeHandles = () => {
    ctrlCols.forEach((td, c) => {
      td.textContent = ''; td.style.zIndex = c === cur.c ? '9' : '5'; // la celda activa por encima de sus vecinas: sus «+» sobresalen
      if (c === cur.c) td.append(hbtn('+', tr('Insertar una columna a la izquierda'), 'left:-' + CTRL / 2 + 'px;top:0', () => insCol(cur.c)), hbtn('+', tr('Insertar una columna a la derecha'), 'right:-' + CTRL / 2 + 'px;top:0', () => insCol(cur.c + 1)));
    });
    ctrlRows.forEach((td, r) => {
      td.textContent = ''; td.style.zIndex = r === cur.r ? '9' : '4';
      if (r === cur.r) td.append(hbtn('+', tr('Insertar una fila arriba'), 'left:2px;top:-' + CTRL / 2 + 'px', () => insRow(cur.r)), hbtn('+', tr('Insertar una fila debajo'), 'left:2px;bottom:-' + CTRL / 2 + 'px', () => insRow(cur.r + 1)));
    });
  };

  // El menu al tocar el numero de una fila o una columna.
  const closeMenu = () => { menu.style.display = 'none'; menu.textContent = ''; document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', escKey, true); };
  const outside = (e) => { if (!menu.contains(e.target)) closeMenu(); };
  const escKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } };
  const openMenu = (kind, idx, anchor) => {
    closeMenu();
    const col = kind === 'col', many = col ? rows[0].length > 1 : rows.length > 1;
    const items = [
      [col ? tr('Insertar a la izquierda') : tr('Insertar arriba'), () => (col ? insCol(idx) : insRow(idx)), false],
      [col ? tr('Insertar a la derecha') : tr('Insertar debajo'), () => (col ? insCol(idx + 1) : insRow(idx + 1)), false],
    ];
    if (many) items.push([col ? tr('Eliminar columna') : tr('Eliminar fila'), () => (col ? delCol(idx) : delRow(idx)), true]);
    items.forEach(([label, fn, danger], k) => {
      const it = document.createElement('div'); it.textContent = label; it.setAttribute('role', 'button');
      it.style.cssText = `display:block;padding:12px 14px;font-size:15px;cursor:pointer;color:${danger ? 'var(--warn)' : 'var(--fg)'};` + (k ? 'width:auto;border-top:1px solid var(--line)' : '');
      it.addEventListener('click', () => { closeMenu(); fn(); });
      menu.appendChild(it);
    });
    const a = anchor.getBoundingClientRect(), b = box.getBoundingClientRect();
    menu.style.display = 'block';
    menu.style.left = Math.max(4, Math.min(a.left - b.left, box.clientWidth - 200)) + 'px';
    menu.style.top = a.bottom - b.top + 2 + 'px';
    setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', escKey, true); }, 0);
  };

  const render = (focus) => {
    closeMenu();
    scroll.textContent = '';
    cells.length = 0; ctrlCols.length = 0; ctrlRows.length = 0;
    if (focus) cur = { r: Math.max(0, Math.min(rows.length - 1, focus.r)), c: Math.max(0, Math.min(rows[0].length - 1, focus.c)) };
    if (rows.length * rows[0].length > MAX_CELLS) {
      scroll.textContent = `${rows.length}×${rows[0].length}: ${tr('demasiado grande para la rejilla; edítala como texto')}`; scroll.style.padding = '8px';
      refreshStatus(); return;
    }
    scroll.style.padding = '0';
    const table = document.createElement('table');
    table.style.cssText = 'display:table;border-collapse:separate;border-spacing:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px';
    const th = (txt, extra) => { const e = document.createElement('th'); e.textContent = txt; e.style.cssText = 'position:sticky;background:var(--btn);color:var(--muted);font-weight:500;padding:2px 6px;text-align:center;border-right:1px solid var(--line);border-bottom:1px solid var(--line);z-index:3;' + extra; return e; };
    const ctrlTd = (extra) => { const e = document.createElement('td'); e.style.cssText = 'position:sticky;padding:0;background:var(--bg);z-index:4;' + extra; return e; };
    // fila de controles (los «+» de la columna activa), fila de numeros de columna y una fila por cada fila de la matriz
    const r0 = document.createElement('tr');
    r0.appendChild(ctrlTd(`top:0;left:0;width:${CTRL + 4}px;height:${CTRL}px;z-index:7`));
    r0.appendChild(ctrlTd(`top:0;left:${CTRL + 4}px;height:${CTRL}px;z-index:7`));
    rows[0].forEach(() => { const td = ctrlTd(`top:0;height:${CTRL}px;z-index:5`); ctrlCols.push(td); r0.appendChild(td); });
    table.appendChild(r0);
    const head = document.createElement('tr');
    head.appendChild(th('', `top:${CTRL}px;left:0;z-index:7`));
    head.appendChild(th('', `top:${CTRL}px;left:${CTRL + 4}px;z-index:7`));
    rows[0].forEach((_, c) => { const h = th(String(c + 1), `top:${CTRL}px;cursor:pointer;min-height:34px`); h.title = tr('Toca el número para insertar o eliminar'); h.addEventListener('click', () => { cur = { r: cur.r, c }; placeHandles(); openMenu('col', c, h); }); head.appendChild(h); });
    table.appendChild(head);
    const wd = rows[0].map((_, c) => Math.max(5, ...rows.map((r) => r[c].length + 1)));
    rows.forEach((row, r) => {
      const tr0 = document.createElement('tr');
      const cr = ctrlTd(`left:0;width:${CTRL + 4}px`); ctrlRows.push(cr); tr0.appendChild(cr);
      const rh = th(String(r + 1), `left:${CTRL + 4}px;cursor:pointer;min-width:30px`); rh.title = tr('Toca el número para insertar o eliminar');
      rh.addEventListener('click', () => { cur = { r, c: cur.c }; placeHandles(); openMenu('row', r, rh); });
      tr0.appendChild(rh);
      const line = [];
      row.forEach((v, c) => {
        const td = document.createElement('td'); td.style.cssText = 'width:auto;padding:0;border-right:1px solid var(--line);border-bottom:1px solid var(--line)';
        const inp = document.createElement('input');
        inp.type = 'text'; inp.value = v; inp.autocomplete = 'off'; inp.spellcheck = false; inp.autocapitalize = 'off'; inp.setAttribute('enterkeyhint', 'next'); inp.setAttribute('aria-label', `${r + 1},${c + 1}`);
        inp.style.cssText = `box-sizing:border-box;width:${Math.min(wd[c], 24) + 1}ch;min-width:7ch;min-height:${CTRL + 6}px;border:0;border-radius:0;margin:0;padding:6px 6px;font:inherit;color:var(--fg);text-align:right`;
        styleCell(inp, r, c);
        inp.addEventListener('focus', () => { cur = { r, c }; placeHandles(); });
        inp.addEventListener('input', () => {
          if (/[“”]/.test(inp.value)) { const p = inp.selectionStart; inp.value = inp.value.replace(/[“”]/g, '"'); inp.setSelectionRange(p, p); } // el teclado del iPad pone comillas tipograficas: aqui van rectas
          rows[r][c] = inp.value; if (flag) { flag = null; restyle(); } else styleCell(inp, r, c); refreshStatus();
        });
        inp.addEventListener('change', () => { rows[r][c] = inp.value; commit(); });
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); rows[r][c] = inp.value; commit(); focusCell(r + (e.shiftKey ? -1 : 1), c); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); focusCell(r + 1, c); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); focusCell(r - 1, c); }
        });
        inp.addEventListener('paste', (e) => {
          const g = pasteInto(rows, r, c, e.clipboardData ? e.clipboardData.getData('text') : '', ctx.decimalCh);
          if (!g) return;
          e.preventDefault(); rows = g; render({ r, c }); commit();
        });
        td.appendChild(inp); tr0.appendChild(td); line.push(inp);
      });
      cells.push(line); table.appendChild(tr0);
    });
    scroll.appendChild(table);
    placeHandles();
    refreshStatus();
    if (focus) focusCell(cur.r, cur.c);
  };

  box.append(title, scroll, status, optRow, det, menu);
  render(null);

  // El texto cambio por otro lado (el campo «Texto»): se vuelve a leer la rejilla; si el literal ya no esta, la rejilla se oculta.
  const reload = () => {
    const c0 = ctx.get(); src = c0.src; whole = c0.whole;
    const mm = matrixAtPos(src, m.open + 1, whole) || matrixAtPos(src, m.open, whole);
    if (!mm) { box.hidden = true; return; }
    box.hidden = false; m = mm; rows = parseMatrix(src, m, ctx.elemCh, ctx.rowCh).rows; cur = { r: 0, c: 0 }; synced = false; render(null);
  };
  return { el: box, reload };
}
