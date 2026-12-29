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

Abre http://127.0.0.1:8215/ en un origen dedicado. En **Archivo → Resultados FEM…**
elige **Abrir ejemplo de placa**. El dibujo ejecuta el cálculo al abrirse.
Comprueba el esfuerzo y el factor de concentración. Edita el índice `i:1` a
`i:2` para usar 75 MPa del rango `P:100..-25..50'MPa`. Al confirmar el cambio,
el esfuerzo en T debe pasar de 317,21 a 237,91 MPa y el factor debe mantenerse en
3,1721. El ejemplo también está en `ejemplos/placa-fem.acad`.

En un dibujo propio escribe `S:femsolve(m)=` después del único `FEModel`
estacionario. El signo final solo muestra el valor. Puedes omitirlo y consultar
`S` en otra expresión. Esta primera versión reconoce la llamada como definición
directa en un texto. Aún no se ejecuta dentro de bucles ni de funciones.

- Mientras calcula aparece `…`. Al terminar correctamente, `S` vale 1.
- Si falla o lo cancelas, `S` vale 0 y `S.error` explica el motivo.
  Una definición inválida muestra una advertencia. Usa **Archivo → Resultados FEM…**
  para detener el proceso o forzar otro intento.
- Las nuevas corridas incluyen `S.time` en segundos (carga, mallado y solución),
  `S.nodes` para los nodos de Gmsh y `S.elements` para los elementos de la dimensión
  del modelo. Para obtenerlas en un dibujo resuelto con la versión anterior,
  fuerza el cálculo una vez.
- Escribe `S.` en una fórmula para explorar sus atributos. `typeof(S)=` devuelve
  `"FEMResult"` y `fieldnames(S)=` enumera los atributos disponibles.
  `S.results=` muestra los nombres de las salidas en el orden de FEModel.
- Cada resultado se lee por el nombre de su fórmula. Con `σ_{T}::σ(T)` y
  `vm_{max}::max(vm)` en la lista de FEModel, `S.σ_{T}` es un vector columna en MPa,
  `S.σ_{T}_(1)` su primera componente y `S.vm_{max}` el máximo. El orden de la lista
  no importa. `S.vm_{max}_x` y `S.vm_{max}_y` dicen dónde está ese máximo.
- Un resultado escrito sin nombre, como `max(vm)` dentro de la lista, sale en ONELAB
  pero no en `S`. Los mapas todavía no se representan en el lienzo.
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
