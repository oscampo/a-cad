// Ventana de propiedades: dos fallas que solo se veian en el navegador y que esta prueba vigila en el codigo (la comprobacion visual se hizo con Chromium).
//  1. El boton «Cerrar» era `sticky` sin z-index: el editor de un script (con hijos absolutos) pintaba encima y se llevaba el toque.
//  2. «Altura (pt)» tiene step 0.5: un texto de 11.99 pt volvia invalido el formulario y la validacion nativa bloqueaba «Cerrar» sin explicar.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

t('el boton de acciones de un dialogo queda por encima de su contenido', () => {
  const m = /dialog \.actions \{([^}]*)\}/.exec(html);
  assert.ok(m, 'regla de dialog .actions');
  assert.match(m[1], /position:\s*sticky/);
  assert.match(m[1], /z-index:\s*[1-9]/, 'sin z-index un campo con hijos absolutos se lleva el toque');
});

t('el formulario de propiedades no usa la validacion nativa', () => {
  assert.match(html, /<dialog id="dlgR"><form method="dialog" novalidate>/);
});

t('el editor de un texto tiene altura propia, y la columna de numeros no lo estira', () => {
  assert.match(main, /max-height:calc\(var\(--vvh, 100dvh\) \* \.6\)/, 'tope de altura del campo');
  assert.match(main, /overscroll-behavior:contain/, 'el gesto no se encadena al desplazamiento de la ventana');
  assert.match(main, /gut\.style\.height = ta\.offsetHeight/, 'la columna toma la altura del campo');
});

console.log(`\n${passed} pruebas ok`);
