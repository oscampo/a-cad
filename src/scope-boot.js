// Se importa primero en main.js: en una vista previa (compilada con PREVIEW_NAME, ver .github/workflows/preview.yml) aisla el almacenamiento antes de que
// cualquier otro modulo lo lea, avisa en el titulo y con una franja fija, y main.js no registra el service worker. En la version de uso no hace nada.
import { installScope } from './storagescope.js';

export const PREVIEW = typeof __PREVIEW__ !== 'undefined' ? __PREVIEW__ : '';
if (PREVIEW) {
  installScope(PREVIEW);
  document.title = '[PREVIEW ' + PREVIEW + '] ' + document.title;
  const tag = document.createElement('div');
  tag.textContent = 'PREVIEW ' + PREVIEW;
  tag.setAttribute('role', 'status');
  tag.style.cssText = 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:2147483000;background:#b91c1c;color:#fff;font:600 11px system-ui,sans-serif;padding:1px 10px;border-radius:0 0 6px 6px;pointer-events:none;letter-spacing:.04em';
  document.body.appendChild(tag);
}
