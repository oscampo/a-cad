# Placa con agujero en el navegador

Prueba de concepto independiente del editor. Desde la raíz del repositorio, con Node y Python 3:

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
Los archivos locales se excluyen de Git. Antes de distribuir el motor hay que revisar
las licencias de Gmsh, GetDP y sus dependencias. No se modifica la PWA de producción.

## Integración en el editor

Con Node y las dependencias instaladas, ejecuta desde la raíz:

```sh
npm run build:fem
python3 -m http.server 8215 --bind 127.0.0.1 --directory dist
```

Abre http://127.0.0.1:8215/ en un origen dedicado. En **Archivo → Resolver FEM…**
elige **Abrir ejemplo de placa**. Vuelve a **Archivo → Resolver FEM… → Resolver**.
Al cerrar el cuadro, comprueba en el dibujo el esfuerzo y el factor de concentración.
Edita el índice `i:1` a `i:2` para usar 75 MPa del rango `P:100..-25..50'MPa`.
Vuelve a resolver. El esfuerzo en T debe cambiar de 317,21 a 237,91 MPa y el factor
debe mantenerse en 3,1721. El ejemplo también está en `ejemplos/placa-fem.acad`.

En un dibujo propio escribe `S:femsolve(m)` como definición después del único
`FEModel` estacionario. La orden del menú realiza el cálculo. La definición lee
los resultados guardados en el dibujo y las expresiones posteriores pueden usar sus unidades.
El diálogo enumera las propiedades disponibles. En la placa, la tercera salida
es σ(T) y `S.r3_1` es su primera componente. La cuarta es `max(vm)` y se lee con
`S.r4`. Si reordenas las salidas, revisa las referencias. Los mapas conservan su
posición en la lista pero todavía no se representan en el lienzo.

Tras resolver, guarda el dibujo. El .acad conserva la última salida numérica
de los archivos de GetDP y una firma del modelo, sin la malla ni los mapas.
Mover una nota, cambiar un color o reabrir el archivo conserva los resultados.
Las fórmulas siguen el orden de lectura del dibujo. Mantén las entradas antes
del modelo y los resultados después. Si cambian las entradas que se enviarían
a Gmsh o GetDP, vuelve a resolver. Mientras tanto se avisa en las fórmulas
dependientes.

Usa solo modelos de confianza, pues pueden incluir
instrucciones de GetDP. La compilación normal no instala los binarios ni activa
el menú. Mantén la compilación experimental en un entorno privado.
