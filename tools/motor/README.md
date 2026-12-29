# Motor propio: Gmsh y GetDP para el navegador

Experimental. Es el motor de `femsolve`: dos programas separados, Gmsh hace la malla y GetDP resuelve. A-CAD solo les pasa
archivos y argumentos. No está en el repositorio: se descarga de un release, y no hace falta compilarlo para usarlo.

## Compilarlo

```sh
tools/motor/compilar.sh ~/motor-acad
node tools/motor/probar.mjs ~/motor-acad/salida
```

Pide Linux (en Windows, WSL), Python 3, CMake, make, curl y unos 4 GB de disco. Las versiones están fijas en el script.

## Diferencias con el motor de onelab.info

| | onelab.info | propio |
| --- | --- | --- |
| Licencia del conjunto | AGPL 3 o posterior | GPL 3 o posterior |
| Tamaño | 57 MB (17.8 comprimido) | 25 MB (8.1 comprimido) |
| Cómo se llama | función interna de su app web | línea de comandos |

- GetDP va sin la biblioteca de Gmsh. Por eso la malla se entrega en el formato 2.2 (`-format msh2`), y no funcionan
  `GmshRead`, `Field[]` ni las demás operaciones de GetDP que la necesitan. A-CAD no las escribe.
- Gmsh va sin OpenCASCADE, sin gráficos y sin Blossom: no hay sólidos ni mallas de solo cuadriláteros.

## Licencia

Los programas compilados **no** tienen la licencia MIT de A-CAD. Gmsh, GetDP y UMFPACK (de SuiteSparse) son GPL 2 o posterior, y
hay partes con licencia Apache 2.0, que solo es compatible con la versión 3: el conjunto se distribuye con la **GPL 3 o posterior**.
El script se detiene si encuentra código AGPL. `salida/licencias/` reúne los avisos de cada componente y viaja siempre con el motor.

## Publicar una versión

El motor se publica en un release de este repositorio (`motor-1`, `motor-2`…), junto con su código fuente exacto: la GPL lo exige
mientras se ofrezca el motor. **No borres un release** que use una app publicada.

En GitHub: **Actions → Motor → Run workflow**, rama `main`, y el número. Tarda unos minutos: compila, comprueba los ejemplos y crea el
release. Si el número ya existe, se detiene. Un PR que cambie la receta también la compila y la comprueba, sin publicar.

La app no cambia hasta que otro PR ponga en `motor.json` la dirección de `motor-N.tar.gz` y su sha256, que sale en `SHA256SUMS`.

## En el editor

`femsolve(m)` resuelve cualquier modelo que A-CAD sepa exportar a ONELAB, con los
mismos archivos. La app publicada ya lo trae. Para probarlo en tu equipo, desde la raíz:

```sh
npm run build:fem
npm run preview
```

La primera vez descarga el motor a `tools/motor/local/`. Para usar uno compilado por ti, pon ahí el contenido de `salida/`:
mientras no haya un archivo `version`, se respeta el tuyo.

Abre la dirección que muestra. En cualquier dibujo con un `FEModel`, escribe
`S:femsolve(m)=` debajo. Se calcula al confirmar el texto y cada vez que cambia el modelo.
Para detenerlo, cambia el modelo o borra la línea.

- Mientras calcula aparece `…`. Al terminar, `S` vale 1. Si falla, `S` vale 0 y
  `S.error` dice el motivo.
- Los resultados se leen como los pediste en la lista de FEModel: con `[N_{BA}; u(B)]`,
  `S.N_{BA}` y `S.u(B)`. `S.u(B)` es un vector y `S.u(B)_(1)` su primera componente.
  El orden de la lista no importa. `S.max(vm)_x` y `S.max(vm)_y` dicen dónde está un máximo.
- `S.` abre la lista de atributos, y `fieldnames(S)=` los muestra.
- Según el paso: con `Harmonic` los valores pueden ser complejos, con `Transient` son los
  del instante final, con `Modes` están las frecuencias en `S.freq`, y con `Iterate`,
  las vueltas en `S.iterations`. Si `Iterate` no converge, es un error.
- `S.time`, `S.nodes` y `S.elements` dan el tiempo de cálculo y el tamaño de la malla.
- Límites de hoy: un modelo por dibujo, la llamada va sola en su definición (no dentro de
  un bucle o una función), y los mapas solo se ven en ONELAB. Con `Transient` no se
  guarda la historia, y con `Modes` no se leen los demás números de la lista.
- Una cota puede usar un resultado, por ejemplo `10*Kt`, y se mueve al terminar el
  cálculo. Si esa cota cambia la pieza que se calcula, `S` vale 0 y `S.error` lo dice.
- Mientras arrastras se ve el último resultado. Al soltar se calcula otra vez.

Al guardar, el .acad conserva la última salida numérica y una firma del modelo.
Mover una nota o reabrir el archivo reutiliza los resultados. Si cambian las entradas
de Gmsh o GetDP, se recalcula al confirmar la edición o soltar el elemento.
`npm run build` y las vistas previas no traen el motor: ahí `femsolve` da ⚠ con el motivo, salvo
que el dibujo ya guarde un resultado que corresponda al modelo.
Las fórmulas siguen el orden de lectura. Mantén los datos antes del modelo y los
resultados después.

El cálculo puede incluir instrucciones de GetDP escritas en el dibujo, también en uno ajeno. Corren
dentro del navegador, sin acceso a los archivos del equipo, y se detienen a los 5 minutos.
