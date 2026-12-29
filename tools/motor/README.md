# Motor propio: Gmsh y GetDP para el navegador

Experimental. Es el motor de `femsolve`: dos programas separados, Gmsh hace la malla y GetDP resuelve. A-CAD solo les pasa
archivos y argumentos. No está en el repositorio ni en la app publicada: hay que compilarlo.

## Compilarlo

```sh
tools/motor/compilar.sh ~/motor-acad
node tools/motor/probar.mjs ~/motor-acad/salida
```

Pide Linux (en Windows, WSL), Python 3, CMake, make, curl y unos 4 GB de disco. Las versiones están fijas en el script.

## Diferencias con el motor de onelab.info

| | onelab.info | propio |
| --- | --- | --- |
| Licencia del conjunto | AGPL 3 o posterior | GPL |
| Tamaño | 57 MB (17.8 comprimido) | 25 MB (8.1 comprimido) |
| Cómo se llama | función interna de su app web | línea de comandos |

- GetDP va sin la biblioteca de Gmsh. Por eso la malla se entrega en el formato 2.2 (`-format msh2`), y no funcionan
  `GmshRead`, `Field[]` ni las demás operaciones de GetDP que la necesitan. A-CAD no las escribe.
- Gmsh va sin OpenCASCADE, sin gráficos y sin Blossom: no hay sólidos ni mallas de solo cuadriláteros.

## Licencia

Los programas compilados **no** tienen la licencia MIT de A-CAD. Gmsh, GetDP y UMFPACK (de SuiteSparse) son GPL 2 o posterior.
El script se detiene si encuentra código AGPL. Los demás componentes (PETSc, SLEPc, Eigen, MathEx…) llevan su propia licencia.
`salida/licencias/` reúne sus textos y dice de dónde sale el código fuente. **No publiques los binarios**, ni la carpeta
`dist/` de `build:fem`, sin esa carpeta y sin una forma segura de obtener el código fuente exacto.

## En el editor

`femsolve(m)` resuelve cualquier modelo que A-CAD sepa exportar a ONELAB, con los
mismos archivos. Pon el motor en `tools/motor/local/` (las carpetas `gmsh/`, `getdp/` y
`licencias/` de `salida/`). Con Node y las dependencias instaladas, desde la raíz:

```sh
npm run build:fem
npm run preview
```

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
La compilación normal no trae el motor: ahí `femsolve` da ⚠ con el motivo, salvo
que el dibujo ya guarde un resultado que corresponda al modelo.
Las fórmulas siguen el orden de lectura. Mantén los datos antes del modelo y los
resultados después.

Abre solo modelos de confianza. El cálculo automático puede incluir instrucciones
de GetDP escritas en el dibujo. La compilación normal no instala los binarios ni
activa el motor. Mantén la compilación experimental en un entorno privado.
