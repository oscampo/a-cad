// Memoria del solver. planegcs viene compilado con memoria fija (21 MB, minimo = maximo) y un dibujo grande la agota. El tamaño solo esta en la
// seccion de memoria del binario: se cambia ahi al cargarlo, sin tocar el codigo del modulo ni guardar un binario modificado.
const PAGE = 65536; // bytes por pagina de WebAssembly
export const MEM_MB = [128, 64]; // tamaños que se intentan, en orden; si ninguno se puede reservar, el original

function readLeb(b, i) { let r = 0, s = 0, c; do { c = b[i++]; r += (c & 127) * 2 ** s; s += 7; } while (c >= 128); return [r, i]; }
function leb(v) { const o = []; do { const c = v & 127; v = Math.floor(v / 128); o.push(v ? c | 128 : c); } while (v); return o; }

// Copia del binario con mb megabytes de memoria, o null si no es como se espera (otra version del paquete, memoria ya mayor): entonces se usa el original.
export function withMemory(bytes, mb) {
  if (bytes.length < 8 || bytes[0] !== 0 || bytes[1] !== 0x61 || bytes[2] !== 0x73 || bytes[3] !== 0x6d) return null;
  for (let i = 8; i < bytes.length;) {
    const start = i, id = bytes[i], [n, body] = readLeb(bytes, i + 1);
    if (id === 5) { // seccion de memoria: numero de memorias, indicador (1 = con maximo), minimo, maximo
      const [count, p] = readLeb(bytes, body);
      if (count !== 1 || bytes[p] !== 1) return null;
      const [min, q] = readLeb(bytes, p + 1), [max, end] = readLeb(bytes, q), pages = (mb * 1048576) / PAGE;
      if (end !== body + n || min !== max || min >= pages) return null;
      const lim = [1, 1, ...leb(pages), ...leb(pages)], sec = [5, ...leb(lim.length), ...lim];
      const out = new Uint8Array(start + sec.length + bytes.length - end);
      out.set(bytes.subarray(0, start)); out.set(sec, start); out.set(bytes.subarray(end), start + sec.length);
      return out;
    }
    i = body + n;
  }
  return null;
}
