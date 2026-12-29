# Placa con agujero en el navegador

Prueba de concepto independiente del editor, solo para medir el motor. Desde la raíz del repositorio, con Node y Python 3:

```sh
npm ci
node tools/onelab-web/preparar.mjs
python3 -m http.server 8214 --bind 127.0.0.1 --directory tools/onelab-web
```

Abre http://127.0.0.1:8214/ en un origen dedicado. Pulsa **Resolver**.
Para ensayar sin red, pulsa **Guardar para uso sin conexión**, espera la confirmación,
desactiva la red y recarga en la misma dirección. El navegador puede borrar la caché.
Si cambias el prototipo o regeneras el modelo, borra los datos del sitio y vuelve a guardar.

## Qué comprobar

- Con 100, 75 y 50 MPa deben salir aproximadamente 317,21, 237,91 y 158,61 MPa en T.
- Para la prueba de repetición elige de 100 a 1 MPa en 100 casos. Descarga el CSV y comprueba que la razón se mantiene en torno a 3,17. Es una comprobación de regresión y linealidad, no una estimación del error de discretización.
- Detener termina el worker. Se pueden descargar los casos terminados o iniciar otra serie.

El preparador llama a `exportOnelab` sobre `ejemplos/placa-onelab.acad` y verifica
el parámetro, la salida y la operación esperados. El worker genera una única malla 2D
y pasa la tracción a GetDP con `-setnumber` en cada caso. Elimina la salida anterior
antes de leer la segunda columna del archivo de resultados. Para variar la geometría
habría que resolver las cotas y regenerar la malla.

## Dependencias y límites

El preparador descarga unos 54 MiB desde [ONELAB Web](https://onelab.info/webapp/build/gmsh.mjs)
y verifica los tres archivos por SHA-256. Si cambian, se detiene. El punto de entrada
`gmshWebOnelabSolve` es interno de la aplicación web y puede cambiar.
Los archivos locales se excluyen de Git. No se modifica la PWA de producción.

## Licencia del motor

El motor **no** forma parte de A-CAD ni de su licencia MIT. Gmsh y GetDP son GPL 2 o
posterior, y esta compilación incluye la app web de ONELAB (`contrib/webapp` de Gmsh),
que es **AGPL 3 o posterior**. Según su
[LICENSE.txt](https://gitlab.onelab.info/gmsh/gmsh/-/blob/af186b72b/contrib/webapp/LICENSE.txt),
la sección 13 de la AGPL se aplica al conjunto. También trae OpenCASCADE, PETSc, SLEPc,
SuiteSparse y otras bibliotecas, cada una con su licencia.

`npm run build:fem` lo descarga para usarlo en tu equipo o en tu red. **No publiques esa
carpeta `dist/`** sin cumplir antes con la AGPL: entregar su texto, los avisos de las demás
bibliotecas y, junto al motor, un enlace a su código fuente exacto:

- Gmsh 5.0.0, commit [`af186b72b`](https://gitlab.onelab.info/gmsh/gmsh/-/tree/af186b72b),
  con el script de compilación en `contrib/webapp/build.sh`.
- GetDP 4.0.0, commit [`ae72e96c`](https://gitlab.onelab.info/getdp/getdp/-/tree/ae72e96c).

El archivo `onelab-source.zip` de onelab.info no corresponde: trae Gmsh 4.15.2, sin la app web.

## En el editor

`femsolve(m)` resuelve cualquier modelo que A-CAD sepa exportar a ONELAB, con los
mismos archivos. Con Node y las dependencias instaladas, desde la raíz:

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
