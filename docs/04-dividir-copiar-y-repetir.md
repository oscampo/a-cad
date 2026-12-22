# 4. Dividir, copiar y repetir

Aprende a partir un elemento en tramos y a repetir geometría con matrices lineales, matrices circulares y copias espejo, vinculadas o no al original.

[← 3. Seleccionar y editar](03-seleccionar-y-editar.md) · [Índice](README.md) · [5. Restricciones →](05-restricciones.md)

---

## Dividir

![Dividir](icons/split.svg) **Dividir** (en el panel, sección Cotas...) parte un elemento en tramos. Selecciona 1 segmento, arco o círculo, más los puntos que están sobre él. Dividir lo parte en esos puntos.

Si no seleccionas puntos, lo divide en **n partes iguales**:

- En líneas, cada parte queda con restricción de igual longitud. El paralelismo, la perpendicularidad y la cota de ángulo de la línea original se quedan solo en el primer trozo (los trozos siguen la misma recta).
- En arcos y círculos no queda restricción de igual ángulo.

## Fusionar y disolver puntos

**Fusionar puntos** (junto a Dividir) une en **uno solo** 2 o más puntos seleccionados.

**Qué punto queda.** Se queda el que más pesa (fijo, generado, con más relaciones, visible). Todo lo que usaba los otros puntos pasa a usarlo a él.

**Para qué sirve.** Arregla dos puntos distintos que están en el mismo lugar y no deberían (los elementos no se encadenan).

**Cuándo se niega.** Se niega si una línea, un arco o un spline usa los dos puntos.

**Cuándo pide confirmación.** Si los puntos no están en el mismo lugar, o si se perderían relaciones entre ellos (una cota entre los dos, por ejemplo), la app avisa y **pide confirmación** antes de tocar nada.

**Disolver punto** es lo contrario de Dividir. Funciona con 1 punto seleccionado que sea el extremo común de uno de estos pares:

- **Dos líneas alineadas.**
- **Dos arcos del mismo círculo** que se continúan.
- **Dos arcos elípticos de la misma elipse.** Cada arco puede tener sus propios puntos de eje, como los que deja un script `earc` ejecutado a mano, con diferencias de ruido.

Las dos partes pasan a ser **un solo elemento** y el punto desaparece.

**Qué se conserva.** Se queda el estilo del primer elemento. El relleno y el grupo de contorno siguen pasando por él.

**Cuándo no lo hace.** Si las partes no están alineadas, si son de círculos distintos o si algo más usa el punto, la app no lo hace y dice por qué.

**Relaciones.** Las relaciones del punto y de la parte que se absorbe **se pierden**. Si hay alguna, la app lo avisa y **pide confirmación** antes de proceder. Los arcos elípticos son la excepción: lo que se decía del arco absorbido pasa al arco que queda. Solo se pierden las relaciones que unían los dos arcos entre sí, como una tangencia.

Fusionar y disolver se pueden deshacer.

**Separar punto** es lo contrario de Fusionar. Sirve para un punto que usan varios elementos (dos splines unidos por su extremo, una línea y un arco…).

**Con el punto y los elementos que se separan seleccionados**, esos elementos pasan a un punto **nuevo en el mismo lugar** y dejan de estar unidos al resto.

**Con solo el punto seleccionado**, cada elemento, menos el primero, recibe su propio punto.

**Relaciones.** Las relaciones que tocaban el punto y solo lo que se separa se van con el punto nuevo. Las que unían las dos partes (una tangencia entre los dos, un punto medio…) **se pierden**. En ese caso, la app lo avisa y **pide confirmación**.

**Cuándo se niega.** Se niega si un solo elemento usa el punto, si un script genera el punto, o si lo usa un texto o un vector. Separar punto se puede deshacer.

## Matriz lineal

![Matriz lineal](icons/array.svg) **Matriz lineal**: selecciona lo que quieres copiar.

**Dirección 1.** Si eliges una línea, la dirección va de su inicio a su fin. Sin línea, es horizontal.

**Espaciado y número.** Define el espaciado y el *número total*. El número total incluye el original. Si solo das el espaciado, el total es 2.

**Dirección 2.** Es opcional y llena una cuadrícula. Sin línea, es perpendicular a la dirección 1.

**Resaltado.** Una flecha en el lienzo resalta las direcciones elegidas.

## Matriz circular

![Matriz circular](icons/array-circ.svg) **Matriz circular**: defínela con estos datos:

- **Centro**: el origen o un punto que toques.
- **Ángulo total**: 360° por defecto.
- **Número total**.
- **Separación igual** o **ángulo entre instancias**.
- **Sentido invertido**.
- *Omitir instancias*: por ejemplo 3, 5.

## Variables en Dividir y en las matrices

Los campos de esas herramientas (número de partes, espaciado, número total, ángulos y omitir instancias) aceptan números y fórmulas. También aceptan las cotas y las variables `x:valor` definidas en los textos.

### Campos de números enteros

Algunos campos piden un **entero** (número de partes, número total, instancias omitidas). En ellos, una variable o fórmula se redondea al entero más cercano, como `round(variable;0)`. Un número simple sí debe ser entero.

### Menú de variables

Los diálogos tienen un **menú de variables** con un filtro (todas, dimensiones, ángulos, variables de texto). Al elegir una variable, su nombre se inserta en el campo donde escribías, en la posición del cursor.

## Copia espejo

![Copia espejo](icons/mirror.svg) **Copia espejo**: selecciona lo que quieres reflejar, pulsa el botón y toca la línea que hace de eje.

Los puntos sobre el eje se comparten.

## Copias vinculadas

**Copias vinculadas** (opción "Vincular las copias al original", activa por defecto): cada punto de la copia queda atado a su original con restricciones automáticas. Así la copia es una réplica rígida que **sigue al original** si lo mueves, lo giras o cambias su tamaño.

### Restricciones según la herramienta

- **Matriz lineal**: la distancia y la dirección (el ángulo respecto de la línea elegida, o absoluta si no hay línea).
- **Matriz circular**: igual distancia al centro y el ángulo en el centro.
- **Copia espejo**: simetría respecto del eje y, en los círculos, igual radio.

El eje de una simetría lleva una **marca de dos rayitas** (se ve cuando se ven las relaciones). Al tocarla se resaltan los originales y las copias; borrarla quita la simetría completa de ese eje, sin borrar elementos. Hay una sola marca por eje, aunque hayas hecho varias copias espejo sobre él.

### Cotas de la matriz

**Las cotas de la matriz son opcionales** ("Mostrar las cotas"):

- En la lineal, la distancia entre el original y la primera copia.
- En la circular, la cota angular.

### Sin vincular

Con la opción desactivada, las copias son independientes y llevan solo sus restricciones internas.

---

[← 3. Seleccionar y editar](03-seleccionar-y-editar.md) · [Índice](README.md) · [5. Restricciones →](05-restricciones.md)
