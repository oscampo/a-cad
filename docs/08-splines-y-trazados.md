# 8. Splines y trazados (levas y trayectorias)

Curvas libres que pasan por puntos del dibujo, la trayectoria de un punto que se mueve y las curvas equidistantes, base de levas y trayectorias.

[← 7. Texto y cálculo](07-texto-y-calculo.md) · [Índice](README.md) · [9. Simulaciones gráficas →](09-simulaciones-graficas.md)

---

Un spline es un **B-spline cúbico** que pasa por puntos reales del dibujo.

- **Abierto:** curvatura nula en los extremos.
- **Cerrado:** periódico, suave en toda la vuelta, sin esquina en la unión.

Esos puntos se comportan como puntos libres hasta que los restrinjas.

## Es un elemento de primera clase

Un spline puede tener puntos sobre él, intersecciones y tangencias con líneas, círculos y arcos.

El solver resuelve estas relaciones de forma exacta, no aproximada, junto con el resto del dibujo.

## Deformación

Arrastra un punto del spline, o un punto ligado a él. La curva se deforma y el resto del dibujo sigue.

**Seguidor.** Un seguidor (por ejemplo, un punto sobre el spline y sobre una recta) recorre el perfil mientras mueves la recta.

- **Spline abierto:** un punto ligado a un spline abierto no puede salirse de sus extremos. Si lo intentas, la app avisa de un conflicto y deshace.
- **Al soltar un arrastre:** un spline con relaciones recalcula sus parámetros internos, para que no ondule si los puntos se movieron mucho. Su forma puede cambiar ligeramente.

## Botón Spline

![Spline](icons/spline.svg) **Botón Spline** (barra): toca para dibujar un spline.

**Desplegable.** Toca de nuevo o mantén presionado el botón para abrir el [desplegable](desplegables.md#spline-y-trazados), que trae:

- Trazar punto
- Borrar trayectoria
- Trazado a spline
- Cerrar o abrir
- Equidistante

**Datos que pide.** Trazado a spline y Equidistante te piden el número de puntos o la distancia al usarlos.

## Trazar punto

![Trazar punto](icons/trace.svg) **Trazar punto** hace que un punto dibuje su trayectoria cuando mueves el mecanismo.

**Trazado a spline.** ![Trazado a spline](icons/spline.svg) **Trazado a spline** convierte la trayectoria (la primera vuelta) en un spline editable.

## Equidistante

![Equidistante](icons/offset.svg) **Equidistante** crea una copia paralela a una distancia dada (por ejemplo, el radio del rodillo de una leva). Sirve para líneas, arcos, círculos, elipses, arcos elípticos y splines. Selecciona los elementos y elígela en el desplegable de Spline.

**Sentido.** En círculos, arcos y contornos cerrados, una distancia positiva va hacia afuera. En una línea o un contorno abierto, va a la izquierda del recorrido (que empieza en el elemento más antiguo). Con signo negativo va al otro lado.

**A los dos lados a la vez.** Escribe un valor positivo y otro negativo, separados por el separador de argumentos del dibujo: `3,-2` si el indicador decimal es el punto, y `3;-2` si es la coma. Se crean las dos copias, cada una con su propia cota.

**Líneas, arcos y círculos.** La copia queda **atada al original** con **una sola cota**: cámbiala y se actualiza todo. Si la borras, las curvas quedan libres.

**Contornos.** Si eliges varias líneas y arcos unidos por sus extremos, las esquinas se cortan o se prolongan solas. En las uniones tangentes (un redondeo, una ranura) el original necesita su relación **Tangente**; sin ella, al deformarlo la distancia deja de ser exacta y la app te avisa.

**Dividir y recortar.** Los tramos resultantes siguen atados a la cota. La excepción: recortar el original justo donde era tangente a un arco rompe esa unión y la app te avisa.

**Elipses, arcos elípticos y splines.** Su curva paralela no es una elipse: sale un **spline suelto** que la aproxima. No sigue al original.

La app avisa si la distancia supera el radio de curvatura, y no crea nada si algún tramo se invierte.

## Cerrar / abrir

![Cerrar o abrir el spline](icons/spline-closed.svg) **Cerrar / abrir** cierra o abre el spline seleccionado.

En el SVG de corte y en el DXF, los splines salen como curvas exactas.

## Forma fija de un spline

**Forma fija de un spline** (en las propiedades del spline) amarra sus puntos de control entre sí con distancias ocultas.

**Efecto.** La curva se mueve y gira como un cuerpo rígido. **No se deforma** cuando algo arrastra uno de sus puntos (por ejemplo, el perfil de un diente de engranaje que gira con su rueda).

**Desmarcar.** Desmarca la opción para volver a editar la curva punto por punto.

**Con matrices.** Márcala antes de copiar el spline en una matriz.

---

[← 7. Texto y cálculo](07-texto-y-calculo.md) · [Índice](README.md) · [9. Simulaciones gráficas →](09-simulaciones-graficas.md)
