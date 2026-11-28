// El editor de matrices de la ventana de Propiedades de un texto: una rejilla de celdas para el literal «[...]» sobre el que se hizo doble toque. Cada celda es el TEXTO FUENTE de su
// elemento (un numero, una expresion, una cadena), no su valor: asi no se pierden expresiones como «sin(π/4)» o «T». Las celdas vacias se ven sombreadas y se «encienden» al tener
// dato. El texto se reescribe (alineado) solo cuando no falta ninguna celda y ninguna tiene problemas; mientras tanto el texto queda como estaba y se dice por que.
// La parte que no toca el DOM esta en matrixgrid.js (con sus pruebas).
import { matrixAtPos, parseMatrix, emptyCells, gridProblem, insertRow, deleteRow, insertCol, deleteCol, pasteInto, writeMatrix } from './matrixgrid.js';

const MAX_CELLS = 4000; // mas que esto se edita como texto: una rejilla de miles de campos tarda en dibujarse y en el iPad pesa

// ctx: { get: () => ({ src, whole }), set: (src) => boolean, elemCh, rowCh, decimalCh, tr: (texto) => texto traducido }, open: el indice de la «[» del literal. Devuelve { el, reload } o null.
export function createMatrixEditor(ctx, open) {
  const tr = ctx.tr || ((s) => s);
  let { src, whole } = ctx.get();
  let m = matrixAtPos(src, open + 1, whole);
  if (!m || m.open !== open) m = matrixAtPos(src, open, whole);
  if (!m) return null;
  let rows = parseMatrix(src, m, ctx.elemCh, ctx.rowCh).rows;
  let cur = { r: 0, c: 0 };
  const box = document.createElement('div');
  box.style.cssText = 'flex:1 1 100%;width:100%;border:1px solid var(--line);border-radius:8px;background:var(--btn);padding:6px;box-sizing:border-box';
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px';
  const title = document.createElement('b'); title.style.cssText = 'margin-right:6px';
  const status = document.createElement('div');
  status.style.cssText = 'font-size:14px;margin-top:6px;min-height:18px;color:var(--muted)';
  const scroll = document.createElement('div');
  scroll.style.cssText = 'width:100%;max-height:42vh;overflow:auto;border:1px solid var(--line);border-radius:6px;background:var(--bg)';
  const btn = (label, hint, fn) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = hint;
    b.style.cssText = 'min-height:34px;padding:2px 10px;font-size:14px';
    b.addEventListener('mousedown', (e) => e.preventDefault()); // no quita el foco de la celda
    b.addEventListener('click', fn); return b;
  };
  const cells = []; // cells[r][c] = <input>
  const isEmpty = (v) => v.trim() === '';
  const problem = () => gridProblem(rows, ctx.elemCh, ctx.rowCh);

  const styleCell = (inp, r, c) => {
    const v = rows[r][c], bad = !isEmpty(v) && gridProblem([[v]], ctx.elemCh, ctx.rowCh);
    inp.style.background = bad ? 'color-mix(in srgb, var(--warn) 16%, var(--btn))' : isEmpty(v) ? 'color-mix(in srgb, var(--muted) 22%, transparent)' : 'color-mix(in srgb, var(--accent) 12%, var(--btn))';
    inp.style.outlineStyle = bad ? 'solid' : 'none'; inp.style.outlineWidth = '2px'; inp.style.outlineColor = 'var(--warn)';
    inp.style.fontWeight = isEmpty(v) ? '400' : '600';
  };
  const refreshStatus = (msg) => {
    const empt = emptyCells(rows), pr = problem();
    title.textContent = `${tr('Matriz')} ${rows.length}×${rows[0].length}`;
    fill0.style.display = empt === 0 ? 'none' : '';
    if (msg) { status.textContent = msg; status.style.color = 'var(--muted)'; return; }
    if (pr) { status.textContent = `⚠ ${tr('Celda')} (${pr.r + 1}, ${pr.c + 1}): ${tr(pr.msg)}`; status.style.color = 'var(--warn)'; }
    else if (empt) { status.textContent = `${tr('Sin aplicar: faltan')} ${empt} ${tr(empt === 1 ? 'celda (sombreada)' : 'celdas (sombreadas)')}`; status.style.color = 'var(--muted)'; }
    else { status.textContent = tr('Aplicado al texto'); status.style.color = 'var(--muted)'; }
  };
  // Escribe la rejilla en el texto si esta completa y sin problemas. true si se escribio.
  const commit = () => {
    if (emptyCells(rows) || problem()) { refreshStatus(); return false; }
    const cur0 = ctx.get(); src = cur0.src; whole = cur0.whole;
    const w = writeMatrix(src, m, rows, ctx.elemCh, ctx.rowCh, whole);
    if (w.src === src) { refreshStatus(); return true; }
    if (!ctx.set(w.src)) { refreshStatus(tr('El texto da un error con este cambio: se deshizo')); return false; }
    src = w.src; m = w.m; refreshStatus(); return true;
  };

  const focusCell = (r, c) => { const row = cells[Math.max(0, Math.min(rows.length - 1, r))]; const inp = row && row[Math.max(0, Math.min(rows[0].length - 1, c))]; if (inp) { inp.focus(); inp.select(); } };
  const render = (focus) => {
    scroll.textContent = '';
    cells.length = 0;
    if (rows.length * rows[0].length > MAX_CELLS) {
      scroll.textContent = `${rows.length}×${rows[0].length}: ${tr('demasiado grande para la rejilla; edítala como texto')}`; scroll.style.padding = '8px';
      refreshStatus(); return;
    }
    scroll.style.padding = '0';
    const table = document.createElement('table');
    table.style.cssText = 'border-collapse:separate;border-spacing:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px';
    const th = (txt, extra) => { const e = document.createElement('th'); e.textContent = txt; e.style.cssText = 'position:sticky;background:var(--btn);color:var(--muted);font-weight:500;padding:2px 6px;text-align:center;border-right:1px solid var(--line);border-bottom:1px solid var(--line);z-index:1;' + extra; return e; };
    const head = document.createElement('tr');
    head.appendChild(th('', 'top:0;left:0;z-index:3'));
    rows[0].forEach((_, c) => head.appendChild(th(String(c + 1), 'top:0')));
    table.appendChild(head);
    const wd = rows[0].map((_, c) => Math.max(5, ...rows.map((r) => r[c].length + 1)));
    rows.forEach((row, r) => {
      const tr0 = document.createElement('tr');
      tr0.appendChild(th(String(r + 1), 'left:0'));
      const line = [];
      row.forEach((v, c) => {
        const td = document.createElement('td'); td.style.cssText = 'width:auto;padding:0;border-right:1px solid var(--line);border-bottom:1px solid var(--line)';
        const inp = document.createElement('input');
        inp.type = 'text'; inp.value = v; inp.autocomplete = 'off'; inp.spellcheck = false; inp.autocapitalize = 'off'; inp.setAttribute('enterkeyhint', 'next'); inp.setAttribute('aria-label', `${r + 1},${c + 1}`);
        inp.style.cssText = `box-sizing:border-box;width:${Math.min(wd[c], 24) + 1}ch;min-width:6ch;border:0;border-radius:0;margin:0;padding:6px 6px;font:inherit;color:var(--fg);text-align:right`;
        styleCell(inp, r, c);
        inp.addEventListener('focus', () => { cur = { r, c }; });
        inp.addEventListener('input', () => { rows[r][c] = inp.value; styleCell(inp, r, c); refreshStatus(); });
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
    refreshStatus();
    if (focus) focusCell(focus.r, focus.c);
  };

  const fill0 = btn(tr('Vacías = 0'), tr('Rellena con 0 las celdas vacías'), () => { rows = rows.map((r) => r.map((v) => (isEmpty(v) ? '0' : v))); render(cur); commit(); });
  fill0.style.display = 'none';
  bar.append(title,
    btn(tr('+ Fila'), tr('Inserta una fila debajo de la celda actual'), () => { rows = insertRow(rows, cur.r + 1); render({ r: cur.r + 1, c: cur.c }); commit(); }),
    btn(tr('− Fila'), tr('Quita la fila de la celda actual'), () => { rows = deleteRow(rows, cur.r); render({ r: Math.min(cur.r, rows.length - 1), c: cur.c }); commit(); }),
    btn(tr('+ Col'), tr('Inserta una columna a la derecha de la celda actual'), () => { rows = insertCol(rows, cur.c + 1); render({ r: cur.r, c: cur.c + 1 }); commit(); }),
    btn(tr('− Col'), tr('Quita la columna de la celda actual'), () => { rows = deleteCol(rows, cur.c); render({ r: cur.r, c: Math.min(cur.c, rows[0].length - 1) }); commit(); }),
    fill0);
  box.append(bar, scroll, status);
  render(null);

  // El texto cambio por otro lado (el campo «Texto»): se vuelve a leer la rejilla; si el literal ya no esta, la rejilla se oculta.
  const reload = () => {
    const c0 = ctx.get(); src = c0.src; whole = c0.whole;
    const mm = matrixAtPos(src, m.open + 1, whole) || matrixAtPos(src, m.open, whole);
    if (!mm) { box.hidden = true; return; }
    box.hidden = false; m = mm; rows = parseMatrix(src, m, ctx.elemCh, ctx.rowCh).rows; cur = { r: 0, c: 0 }; render(null);
  };
  return { el: box, reload };
}
