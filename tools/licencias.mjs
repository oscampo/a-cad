// Arma public/licencias.txt: el aviso de cada biblioteca de terceros que viaja dentro de la app. La lista sale de package-lock.json
// (todo lo que no es de desarrollo, más Lucide, que va copiado en el build), así una dependencia nueva no se queda por fuera.
// Uso: npm run licencias. La prueba test/licencias.test.mjs falla si el archivo quedó viejo.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const lee = (p) => readFileSync(ROOT + p, 'utf8').replace(/\r\n/g, '\n').trim();
const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
const NUCLEO = JSON.parse(lee('tools/nucleo/fuentes.json'));
const NOTA = {
  '@salusoft89/planegcs': `Es una biblioteca LGPL y A-CAD la usa sin modificarla, en un archivo .wasm aparte. Puedes cambiarla por otra versión:
el código de A-CAD es público y se compila con «npm run build» (https://github.com/oscampo/a-cad).
Código fuente de la biblioteca: https://github.com/Salusoft89/planegcs y https://github.com/FreeCAD/FreeCAD (src/Mod/Sketcher/App/planegcs).
PlaneGCS usa además Eigen (licencia MPL 2.0, código en https://eigen.tuxfamily.org) y Boost (licencia BSL 1.0, https://www.boost.org).`,
  'replicad-opencascadejs': `Es Open CASCADE Technology 8.0.1 (© Open Cascade SAS) compilado a WebAssembly, con licencia LGPL 2.1 y la excepción de Open CASCADE 1.0.
La compilación lleva parches de taucad/opencascade.js y funciones añadidas por replicad. A-CAD la usa tal como viene en npm, en un archivo
.wasm aparte. Puedes cambiarla por otra versión: el código de A-CAD es público y se compila con «npm run build» (https://github.com/oscampo/a-cad).
Código fuente exacto, con una copia en https://github.com/oscampo/a-cad/releases/tag/${NUCLEO.release}:
- Open CASCADE: https://github.com/Open-Cascade-SAS/OCCT/tree/${NUCLEO.fuentes.occt.commit}
- Parches y compilación: https://github.com/taucad/opencascade.js/tree/v3.1.0
- Funciones añadidas y receta: https://github.com/sgenoud/replicad/tree/${NUCLEO.fuentes.replicad.commit}/packages/replicad-opencascadejs`,
};

export function licencias() {
  const lock = JSON.parse(lee('package-lock.json')).packages;
  const van = Object.entries(lock).filter(([p, x]) => p && (!x.dev || p === 'node_modules/lucide-static')).sort(([a], [b]) => (a < b ? -1 : 1));
  const partes = van.map(([p, x]) => {
    const nombre = p.replace(/^.*node_modules\//, ''), pkg = JSON.parse(lee(p + '/package.json'));
    const textos = readdirSync(ROOT + p).filter((f) => /^(licen[sc]e|copying|copyright|notice)/i.test(f)).sort().map((f) => lee(p + '/' + f));
    if (!textos.length) { // el paquete declara la licencia pero no trae el texto
      if (x.license !== 'MIT') throw Error(`${nombre} no trae el texto de su licencia (${x.license}).`);
      const a = pkg.author, autor = (typeof a === 'string' ? a.replace(/\s*[<(].*$/, '') : a?.name) || `los autores de ${nombre}`;
      textos.push(`MIT License\n\nCopyright (c) ${autor}\n\n${MIT}`);
    }
    return `${nombre} ${x.version} · ${x.license}\n${'-'.repeat(70)}\n${NOTA[nombre] ? NOTA[nombre] + '\n\n' : ''}${textos.join('\n\n')}`;
  });
  // La marca inicial dice que es UTF-8: un .txt servido sin codificación sale con los acentos dañados
  return `\uFEFFA-CAD · Licencias de terceros / Third-party licenses

A-CAD es software libre con licencia MIT (© 2026 Oscar Campo). Estas son las bibliotecas que incluye, cada una con su licencia.
Las fuentes tipográficas llevan la suya en la carpeta fonts/ (LICENSE-Liberation.txt, LICENSE-STIXTwoMath.txt y LICENSE-TeXGyreTermes.txt).
Este archivo lo genera tools/licencias.mjs.

Motor de elementos finitos (femsolve): son dos programas aparte, Gmsh y GetDP, que A-CAD descarga y usa sin modificar. No tienen
la licencia de A-CAD: se distribuyen con la GPL, versión 3 o posterior. Avisos en motor/licencias/LEEME.txt, y código fuente en
https://github.com/oscampo/a-cad/releases (versiones «motor-…»).

${'='.repeat(70)}
A-CAD
${'-'.repeat(70)}
${lee('LICENSE')}

${partes.map((x) => `${'='.repeat(70)}\n${x}`).join('\n\n')}
`;
}
if (process.argv[1] && process.argv[1].endsWith('licencias.mjs')) writeFileSync(ROOT + 'public/licencias.txt', licencias());
