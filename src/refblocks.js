// Piezas comunes de las referencias que arma el codigo (funcref.js y calcref.js): cada funcion o tecla es un elemento de una lista, con su
// nombre en negrita, lo que hace y, si hay, un ejemplo y lo que da. Un texto puede tener varios bloques, separados por una linea en blanco
// («\n\n»): un bloque cuyas lineas empiezan con «- » es una lista y cualquier otro, un parrafo.
export const refBlocks = (s) => String(s).split('\n\n').map((b) => (b.startsWith('- ') ? { t: 'ul', items: b.split('\n').map((l) => l.replace(/^- /, '')) } : { t: 'p', s: b }));

// Une en una sola entrada las filas que continuan a la anterior (nombre vacio: otro ejemplo o una aclaracion de la misma funcion)
export function groupRows(rows) {
  const out = [];
  for (const r of rows) { if (r[0] === '' && out.length) out.at(-1).push(r); else out.push([r]); }
  return out;
}

const stripBold = (h) => h.replace(/<\/?b>/g, ''); // el nombre ya va en negrita
const indent2 = (s) => s.replace(/^(?=.)/gm, '  ');

// Las piezas de un ejemplo: [etiqueta, texto]. Una linea va en el parrafo («Ejemplo: `x`. Da: `y`.»); varias, en su bloque de codigo.
const pieces = (ex, res, labels) => [ex && [labels[0], ex, 'ex'], res && [labels[1], res, 'res']].filter(Boolean);

// Una entrada en Markdown. group: las filas de la funcion; T traduce; md convierte el HTML de una linea; mdCode escribe un texto como codigo.
export function entryMd(group, T, md, mdCode, labels) {
  const blocks = [];
  for (const [, what, ex, res] of group) {
    if (what) for (const b of refBlocks(T(what))) blocks.push(b.t === 'ul' ? { t: 'ul', s: b.items.map((x) => '- ' + md(x)).join('\n') } : { t: 'p', s: md(b.s) });
    let inline = '';
    const flush = () => { if (inline) { const last = blocks.at(-1); if (last && last.t === 'p' && last.fresh) last.s += ' ' + inline; else blocks.push({ t: 'p', s: inline }); inline = ''; } };
    if (blocks.length) blocks.at(-1).fresh = what !== '' && blocks.at(-1).t === 'p'; // solo se pega a la ultima aclaracion de esta misma fila
    for (const [label, text] of pieces(ex, res, labels)) {
      if (text.includes('\n')) { flush(); blocks.push({ t: 'p', s: label + ':' }, { t: 'code', s: '```\n' + text + '\n```' }); } else inline += (inline ? ' ' : '') + `${label}: ${mdCode(text)}.`;
    }
    flush();
    for (const b of blocks) b.fresh = false;
  }
  const n = `**${md(stripBold(T(group[0][0])))}**`, [b0, ...rest] = blocks, para = b0 && b0.t === 'p';
  return '- ' + [para ? `${n}: ${b0.s}` : n, ...(para ? rest : blocks).map((b) => indent2(b.s))].join('\n\n');
}

// Lo mismo en HTML (la ayuda): <li> con el nombre, lo que hace y el ejemplo. exHtml escribe un ejemplo (lineas separadas con <br>); resHtml, lo que da.
export function entryHtml(group, T, labels, exHtml, resHtml) {
  const blocks = [];
  for (const [, what, ex, res] of group) {
    if (what) for (const b of refBlocks(T(what))) blocks.push(b.t === 'ul' ? `<ul>${b.items.map((x) => `<li>${x}</li>`).join('')}</ul>` : `<p>${b.s}</p>`);
    const tail = pieces(ex, res, labels).map(([label, text, kind]) => `${label}: ${kind === 'ex' ? exHtml(text) : resHtml(text)}.`).join(' ');
    if (tail) { const last = blocks.at(-1); if (what && last && last.startsWith('<p>')) blocks[blocks.length - 1] = last.replace(/<\/p>$/, ' ' + tail + '</p>'); else blocks.push(`<p>${tail}</p>`); }
  }
  const n = `<b>${stripBold(T(group[0][0]))}</b>`, [b0, ...rest] = blocks, para = b0 && b0.startsWith('<p>');
  return `<li>${para ? `${n}: ${b0.slice(3, -4)}` : n}${(para ? rest : blocks).join('')}</li>`;
}

// La nota de un grupo (uno o varios bloques), en Markdown y en HTML. Sus listas llevan «*» y las de funciones «-»: asi la lista de la nota y la que sigue no se funden en una.
export const notesMd = (s, md) => refBlocks(s).map((b) => (b.t === 'ul' ? b.items.map((x) => '* ' + md(x)).join('\n') : md(b.s))).join('\n\n');
export const notesHtml = (s) => refBlocks(s).map((b) => (b.t === 'ul' ? `<ul>${b.items.map((x) => `<li>${x}</li>`).join('')}</ul>` : `<p>${b.s}</p>`)).join('');
