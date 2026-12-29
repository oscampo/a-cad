# Placa con agujero en el navegador

Prueba de concepto independiente del editor, solo para medir el motor de onelab.info. El editor usa otro, el de [`tools/motor`](../motor/README.md). Desde la raíz del repositorio, con Node y Python 3:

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

`preparar.mjs` lo descarga para usarlo en tu equipo. **No lo publiques** sin cumplir antes con la AGPL: entregar su texto, los avisos de las demás
bibliotecas y, junto al motor, un enlace a su código fuente exacto:

- Gmsh 5.0.0, commit [`af186b72b`](https://gitlab.onelab.info/gmsh/gmsh/-/tree/af186b72b),
  con el script de compilación en `contrib/webapp/build.sh`.
- GetDP 4.0.0, commit [`ae72e96c`](https://gitlab.onelab.info/getdp/getdp/-/tree/ae72e96c).

El archivo `onelab-source.zip` de onelab.info no corresponde: trae Gmsh 4.15.2, sin la app web.
