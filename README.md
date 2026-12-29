# A-CAD

A-CAD es un editor de dibujo 2D **paramétrico** para iOS, Android y el navegador. Sirve para croquis, geometría descriptiva, estática gráfica, mecanismos, piezas para corte láser, cálculos y simulaciones matemáticas.

[Abrir A-CAD en el navegador](https://oscampo.github.io/a-cad/)

## Cómo funciona

1. **Dibujas** puntos, líneas, círculos, arcos, elipses y splines.
2. **Los relacionas** con restricciones (horizontal, paralela, tangente...) y con cotas.
3. **Un solver geométrico mantiene todo consistente.** Si mueves un punto o cambias una medida, el resto del dibujo se reacomoda.

Los textos del dibujo también **calculan**: tienen variables, fórmulas, vectores y matrices, y pueden gobernar las cotas. Los mecanismos se mueven a mano o con **simulaciones gráficas** en el tiempo, con actuadores y gráficas.

A-CAD es una aplicación web instalable (PWA). No necesita tienda de aplicaciones ni servidor propio. Funciona sin conexión una vez abierta y guarda el dibujo en el dispositivo.

- **Entrada:** Apple Pencil o dedo en tableta y teléfono; ratón y teclado en el computador.
- **Solver:** **PlaneGCS**, el solver geométrico del Sketcher de FreeCAD, compilado a WebAssembly.

## Instalar

- **iPad o iPhone:** abre [A-CAD](https://oscampo.github.io/a-cad/) en **Safari**, toca **Compartir** y luego **Añadir a pantalla de inicio**.
- **Android:** abre [A-CAD](https://oscampo.github.io/a-cad/) en **Chrome**, toca el menú **⋮** y luego **Instalar app** (o **Añadir a pantalla de inicio**).
- **Computador:** abre [A-CAD](https://oscampo.github.io/a-cad/) en el navegador. Chrome y Edge también ofrecen instalarla desde la barra de direcciones.

La app se actualiza sola cuando hay una versión nueva. La versión y la compilación que corre aparecen abajo a la izquierda del dibujo, por ejemplo *v2.9.0 a1b2c3d*.

## Qué puedes hacer

- **Dibujar:** puntos, líneas, vectores, líneas constructivas, círculos, arcos, elipses, arcos elípticos, splines, rectángulos y polígonos. La app bloquea suavemente a horizontal, vertical, paralela, perpendicular y tangente, y tiene imán a intersecciones y puntos medios.
- **Editar:** selecciona (también con cuadro y con filtro), cambia propiedades con doble toque, copia, pega, recorta, extiende y divide. Hay redondeo, chaflán, matrices lineal y circular, y copia espejo vinculada al original.
- **Restringir y acotar:** hay restricciones horizontal, vertical, paralela, perpendicular, coincidente, punto medio, concéntrica, igual, tangente, fijar y marca de referencia. Las cotas son de distancia, ángulo, radio y diámetro. Admiten fórmulas, nombres (D1, A1, R1, O1), escala (`4[*10]`) y modo de solo lectura para alimentar otras cotas.
- **Calcular en el dibujo:** escribe textos con fórmulas en AsciiMath, variables, vectores y matrices (inversa, determinante, índices), funciones propias y salidas `expresión=`. La app los lee de arriba a abajo y de izquierda a derecha, como una hoja de cálculo matemática.
- **Trazar splines y trayectorias:** crea B-splines cúbicos que pasan por puntos del dibujo, con intersecciones y tangencias. Traza la trayectoria de un punto y conviértela en spline. Genera la curva equidistante para levas.
- **Simular:** usa actuadores rotacionales y lineales con una expresión o una tabla en el tiempo. Hay un reproductor de la simulación y gráficas de cualquier medida contra el tiempo o contra otra medida. Incluye engranajes, rueda y cremallera, y relaciones que valen solo mientras los elementos se tocan (topes, levas).
- **Organizar:** usa capas, estilos de línea (propios incluidos), colores, grosores y rellenos. El árbol de elementos tiene vista por tipo o por capa, agrupa las relaciones por su origen y muestra cada contorno con su abertura.
- **Guardar y exportar:** guarda un archivo `.acad` (por dentro es JSON) o usa el administrador de archivos en un repositorio de GitHub (papelera, renombrar, duplicar, proteger). Exporta a PNG, SVG, DXF, SVG para corte láser a escala real y ONELAB (elementos finitos).

## Ejemplos

En la carpeta [`ejemplos/`](ejemplos/) hay dibujos listos para abrir. Descárgalos y usa **Archivo → Abrir**.

| Archivo | Qué muestra |
|---|---|
| [`cicloide.acad`](ejemplos/cicloide.acad) | La cicloide `x = r(θ − sen θ)`, `y = r(1 − cos θ)` con la rueda en cinco posiciones, por capas, y su trazado convertido a spline. |
| [`cicloide-rodando.acad`](ejemplos/cicloide-rodando.acad) | Una rueda que rueda sin deslizar (`A1 = D1/r`). Al arrastrar el punto de contacto, un punto del borde traza la cicloide. |
| [`rueda-rodando.acad`](ejemplos/rueda-rodando.acad) | Rueda y cremallera: la rodadura con la relación mecánica y la trayectoria de un punto. |
| [`marca-de-referencia.acad`](ejemplos/marca-de-referencia.acad) | Marca de referencia frente a punto fijo sobre un riel. La marca recuerda el camino recorrido y el punto fijo no. Trae una guía paso a paso dentro del dibujo. |
| [`marca-de-referencia-2.acad`](ejemplos/marca-de-referencia-2.acad) | Prueba de memoria con giro: marca de referencia frente a punto coincidente en dos rieles. |
| [`engrane_recto_giro.acad`](ejemplos/engrane_recto_giro.acad) | Engrane recto paramétrico (módulo `m` y número de dientes `z`) hecho con matrices circulares, con dos ruedas. Tiene dos variantes: [`_ligero`](ejemplos/engrane_recto_giro_ligero.acad) y [`_relacion`](ejemplos/engrane_recto_giro_relacion.acad) (con relación de engranaje). |
| [`bioimpedancia.acad`](ejemplos/bioimpedancia.acad) | Qué es la bioimpedancia, en cuatro hojas carta: esquemas, el circuito equivalente, la ecuación de Cole y tres ejemplos. Los datos del segundo se editan y sus tres gráficas se recalculan. |
| [`grua-onelab.acad`](ejemplos/grua-onelab.acad) | Una grúa de pared con dos barras y su ecuación escrita en el dibujo, lista para **Exportar → ONELAB** (elementos finitos). |
| [`placa-onelab.acad`](ejemplos/placa-onelab.acad) | Una placa con un agujero, halada por un lado: el esfuerzo junto al agujero, con **Exportar → ONELAB**, frente a la fórmula de Heywood. |
| [`microcinta-onelab.acad`](ejemplos/microcinta-onelab.acad) | Una línea de cobre sobre un sustrato: dos regiones con distinto material y la capacitancia por metro, con **Exportar → ONELAB**, frente a la fórmula de Hammerstad. |

## Documentación

- **[Manual](docs/README.md):** un capítulo por tema, con cada herramienta y concepto en detalle. Es la referencia para empezar o para entender cómo funciona algo.
- **Ayuda dentro de la app:** el botón **?** abre la misma información, compacta y con buscador.
- **[Historial de cambios](CHANGELOG.md) y [Releases](https://github.com/oscampo/a-cad/releases):** qué trae cada versión.
- **[Manifiesto de diseño](MANIFIESTO.md):** los principios con los que se decide cada función nueva.
- **Límites conocidos:** están al final del manual y de la ayuda.

## Desarrollo

Necesitas Node.js. Estos comandos instalan, prueban y compilan la app:

```bash
npm install
npm run dev      # servidor local (también en la red, para probar en el iPad)
npm test         # pruebas: solver, matemática, matrices, orden de lectura, árbol, GitHub simulado...
npm run build    # compilación en dist/
```

**Editar el manual (`docs/`).** La ayuda de la app se genera desde `docs/` y la versión en inglés (`docs/en/`) debe seguir al español. Para no romper el despliegue, `npm install` activa un hook de git (`.githooks/pre-commit`) que, al confirmar un cambio en la documentación, regenera la ayuda, la agrega al commit y corre las pruebas de la documentación. Si algo falla, cancela el commit y dice qué hacer (un título renombrado con enlaces que apuntaban a él, una traducción sin seguir, etc.). Lo mismo se puede correr a mano con `node tools/docs-guard.mjs --explain`. Si el hook no está activo: `git config core.hooksPath .githooks`.

**Cómo se llega a `main`.** `main` está protegido (`.github/rulesets/proteger-main.json`): no se empuja directo. Se abre una rama, se edita, se hace commit, se abre un PR y, cuando el chequeo `Check` (job `test`) pasa en verde, se fusiona (con auto-merge, solo). Esto vale para todos, administradores incluidos. Para activar o restaurar la regla: Settings → Rules → Rulesets → New ruleset → Import a ruleset, y elegir ese archivo. En Settings → General → Pull Requests conviene marcar «Allow auto-merge» y «Automatically delete head branches».

La carpeta `src/` contiene la app, sin framework:

- `main.js`: interfaz y herramientas.
- `model.js`: documento y elementos.
- `solver.js`: puente con PlaneGCS.
- `dims.js` y `params.js`: cotas y fórmulas.
- `tvars.js` y `expr.js`: cálculo en textos.
- `tree.js`: árbol de elementos.
- `help.js`: ayuda.

Otras carpetas y publicación:

- `test/`: pruebas en Node. Ejecuta una con `node test/<archivo>.test.mjs`.
- **Publicación de la app:** cada push a `main` se publica en GitHub Pages (`.github/workflows/pages.yml`).
- **Vista previa de una rama** (para probarla, por ejemplo en el iPad, antes de fusionar): Actions → *Preview* → *Run workflow* con el nombre de la rama (`remove` la quita). La publica en `https://<usuario>.github.io/<repo>/preview/<rama>/` unos minutos después (`.github/workflows/preview.yml` guarda la compilación en la rama `previews` y `pages.yml` la publica junto a `main`; se conservan las 5 más recientes). La vista previa tiene un almacenamiento propio (el autoguardado, los ajustes y la sesión de GitHub de la versión de uso no se ven ni se tocan: hay que abrir los dibujos desde archivo), no registra el service worker y muestra «PREVIEW <rama>» en el título y en una franja roja.
- **Publicación de un Release:** una etiqueta `vX.Y.Z` crea el Release con las notas de su sección en `CHANGELOG.md` (`.github/workflows/release.yml`).

## Créditos

- [PlaneGCS](https://github.com/FreeCAD/FreeCAD): solver geométrico 2D del Sketcher de FreeCAD, mediante el paquete [@salusoft89/planegcs](https://github.com/Salusoft89/planegcs) (WebAssembly).
- [Lucide](https://lucide.dev): íconos, con licencia ISC.
- [Vite](https://vite.dev): empaquetado, con licencia MIT.
- Inspirado en Updraw.

## Licencia

- **Código:** [MIT](LICENSE). Puedes usarlo, modificarlo y redistribuirlo si conservas el aviso de copyright.
- **Bibliotecas incluidas:** cada una conserva su licencia. Los textos están en [`public/licencias.txt`](public/licencias.txt), que se arma con `npm run licencias`.
- **Documentación** (`docs/`, este README y el CHANGELOG): [CC BY 4.0](docs/LICENSE.md). Puedes reutilizarla y adaptarla, también en cursos, si das el crédito correspondiente.

© 2026 Oscar Campo
