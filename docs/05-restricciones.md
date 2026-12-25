# 5. Restricciones

Las relaciones geométricas que el solver mantiene siempre: horizontal, paralela, tangente, coincidente y las demás, con su numeración en el dibujo.

[← 4. Dividir, copiar y repetir](04-dividir-copiar-y-repetir.md) · [Índice](README.md) · [6. Cotas →](06-cotas.md)

---

Selecciona los elementos y pulsa el botón. Cada botón indica qué selección necesita.

## Horizontal / Vertical

![Horizontal](icons/con-h.svg) **Horizontal** y ![Vertical](icons/con-v.svg) **Vertical** se aplican a líneas, o a 2 puntos.

## Distribuir ↔ / Distribuir ↕

![Distribuir ↔](icons/con-dsh.svg) ![Distribuir ↕](icons/con-dsv.svg) **Distribuir ↔ / Distribuir ↕** se aplican a 3 o más puntos o textos (un texto, por su punto de inserción).

**Resultado.** Los puntos quedan **igualmente espaciados** en horizontal (x) o en vertical (y). Los dos de los extremos (el de más a la izquierda y el de más a la derecha, o el de más abajo y el de más arriba) no se mueven al aplicarla.

**La otra coordenada.** Queda libre: para alinearlos además, usa Horizontal o Vertical.

**Comportamiento.** Es una restricción como las demás: la separación es una incógnita. Si arrastras un extremo, los de en medio se reparten de nuevo. Si arrastras uno de en medio, se mueven todos.

**Rótulo.** Cada punto lleva el rótulo ↔1 o ↕1.

## Paralela / Perpendicular

![Paralela](icons/con-par.svg) **Paralela** y ![Perpendicular](icons/con-perp.svg) **Perpendicular** se aplican a 2 o más líneas.

## Coincidente

![Coincidente](icons/con-coi.svg) **Coincidente** admite tres selecciones:

- **2 o más puntos:** quedan en el mismo lugar.
- **Punto(s) y 1 línea, arco, círculo, elipse o spline:** los puntos quedan sobre el elemento.
- **Líneas o arcos y 1 elipse o spline:** el extremo más cercano de cada línea o arco queda sobre la curva.

![Colineal](icons/con-col.svg) **Colineal**: 2 o más líneas.

## Punto medio

![Punto medio](icons/con-mid.svg) **Punto medio** se aplica a 1 punto + 1 línea.

## Concéntrica (◎)

![Concéntrica](icons/con-conc.svg) **Concéntrica** se aplica a 2 o más círculos o arcos.

**Cuál manda.** El centro del primero manda y los demás centros coinciden con él.

**Si ya coinciden.** Si ya comparten el centro, la app avisa y no agrega nada.

## Igual

![Igual](icons/equal.svg) **Igual** se aplica a 2 líneas (igual longitud) o a 2 círculos/arcos (igual radio).

**Redondeo y chaflán.** Al redondear o achaflanar una esquina, las líneas se acortan. Entonces la igualdad de sus longitudes pasa a ser una igualdad de distancias, entre el otro extremo de cada línea y el vértice virtual de la esquina. Se ve como «=» junto a esos puntos.

## Tangente

![Tangente](icons/con-tan.svg) **Tangente** admite estas selecciones:

- Línea + círculo/arco.
- 2 círculos/arcos.
- Un spline con una línea, círculo o arco.
- Una **elipse** (o arco elíptico) con una línea, círculo o arco.
- 2 elipses.

Con elipses y splines aparece el punto de contacto.

## Fijar / soltar

![Fijar / soltar](icons/lock.svg) **Fijar / soltar** se aplica a puntos, líneas o círculos.

**Efecto.** Un punto fijo no se mueve al arrastrar.

## Marca de referencia

**Marca de referencia** se pone en las propiedades de un punto, con **Marca de referencia en** y la línea. Una marca **no es un punto fijo**.

### Cómo funciona

El solver no la mueve mientras resuelve. Después de cada cambio, la marca se **proyecta sobre su línea**, que ya está en su nueva posición y orientación. Así se desliza sola a lo largo de la línea, arrastrada por ella, y **recuerda lo recorrido**: la distancia entre la marca y otro punto de la línea acumula el camino.

**Frente a una cota de posición.** Una cota de posición no puede recordar lo recorrido, porque vuelve al mismo valor al cerrar un recorrido. La marca sí puede.

**Aspecto.** Se dibuja como una **x**.

### Reiniciar marcas

![Reiniciar marcas](icons/mark-reset.svg) **Reiniciar marcas** (botón del grupo Spline, o **Reiniciar** en las propiedades del punto) devuelve cada marca a su *referencia*. La referencia es la distancia sobre la línea, desde su primer extremo, que tenía la marca al asignarla.

**Para qué sirve.** Sirve para colocar el mecanismo en otro lugar y empezar la lectura de nuevo desde cero.

**Tomar la actual.** **Tomar la actual** cambia la referencia.

### Usos

Úsala en rieles, en ruedas que ruedan sobre una línea que gira y en planímetros.

**Ejemplo, el planímetro polar.** El polo y el brazo con el trazador P siguen el contorno de una figura. El riel (perpendicular al brazo) pasa por P y lleva una marca.

- D = distancia de la marca a P (solo lectura).
- El giro de la rueda es `(D-D0)/(O1/2)`.
- El área es `longitud del brazo × radio × giro`.

### Reglas y límite

- **Una sola línea:** una marca pertenece a una sola línea y no puede ser extremo de ella.
- **Borrar la línea:** si se borra la línea, la marca deja de serlo.
- **Copias y matrices:** las copias y las matrices reasignan la marca a la copia de su línea.

**Límite.** La marca avanza por pasos (cada resolución), así que el recorrido acumulado tiene un error. El error baja con arrastres más finos (en el planímetro, 2 a 4 % con arrastre normal).

## Indicadores

Cada relación se rotula con su letra y número junto a los elementos que involucra. Todos llevan la misma letra y el mismo número.

- **Un punto con una línea, un círculo o un arco:** junto al punto y al elemento.
- **Una horizontal o vertical entre 2 puntos:** junto a los dos.
- **Engranaje:** las relaciones de engranaje se marcan con **G**.
- ![Cremallera](icons/rack.svg) **[Cremallera](09-simulaciones-graficas.md#cremallera):** las relaciones de rueda y cremallera se marcan con **Cr**.

## Restricciones redundantes

![Redundantes](icons/redundant.svg) Una restricción redundante no agrega información, porque otras ya implican lo mismo. Hace más lento cada cálculo, porque el solver resuelve dos veces y las diagnostica.

**Quitarlas.** El botón **Redundantes** (grupo Restricciones) las lista y ofrece quitarlas. Al abrir un archivo que las tenga, aparece un aviso.

**Cotas con nombre.** Las cotas con nombre no se quitan solas, porque pueden alimentar fórmulas.

**Si algo no se deja mover.** Si arrastras algo y no se mueve nada, porque el solver no encuentra solución con las relaciones actuales, un aviso lo dice. El aviso nombra las relaciones cuya eliminación lo destraba (con quitar una basta). Un caso típico: una tangencia entre dos piezas de una misma elipse, que son casi la misma curva.

## Líneas que quedarían en cero

Si al aplicar una cota o una restricción (o al arrastrar) una **línea quedaría con longitud cero**, o un **círculo o arco con radio cero**, la acción **se deshace** y el aviso dice qué elemento sería: una línea sin longitud pierde su dirección y las restricciones que la leen (paralela, perpendicular, ángulo, punto sobre ella…) dejan de tener sentido, sin que se note. Una línea cuyos extremos pides expresamente que coincidan (restricción Coincidente o cota 0) no cuenta. Si pides una dirección (horizontal, vertical, paralela o perpendicular) a una línea que apunta en la dirección contraria, la app la **gira** y busca la posición que menos mueva el dibujo; solo se deshace si sus otras relaciones no la dejan girar. Una línea que ya estaba en cero al abrir el dibujo no se corrige sola: sepárale los extremos.

## ¿Qué lo impide?

Cuando una cota o una restricción **no cabe**, aparece la ventana **No cabe**. **¿Qué lo impide?** busca un conjunto pequeño de restricciones que, quitadas, la dejan caber, y marca las **ocultas** (las que crea el imán al enganchar, que no se dibujan). Toca un renglón para ver sus elementos. No se quita nada hasta que tocas **Quitar estas y aplicar**, y se puede deshacer. El conjunto no es único y puede incluir cotas tuyas: revísalo antes.

### Al arrastrar algo que no se mueve

Al soltar, la app dice por qué no se movió:

- **Es un punto fijo**: suéltalo con [Fijar / soltar](#fijar--soltar).
- **Lo sujetan puntos fijos**: nombra los que, sueltos de uno en uno, lo dejan mover.
- **Sus relaciones y cotas lo definen por completo**: no le queda ningún movimiento.

No avisa si puede moverse en otra dirección, ni en los dibujos que tardan en resolver.

### Guardar un fallo

Si crees que el rechazo no tiene sentido, **Guardar fallo** crea un archivo `.json` con el dibujo de antes, lo que intentaste y el motivo que dio el solver. Sirve para repetir el caso y encontrar el error. En **Diagnóstico**, **Guardar fallos** reúne los 10 rechazos más recientes, incluidos los de arrastre.

El registro solo existe mientras la app está abierta: si la cierras o la recargas, se pierde. El archivo contiene tu dibujo completo (sin las imágenes) y no se envía a ninguna parte.

## Diagnóstico del dibujo

![Diagnóstico](icons/diagnose.svg) El botón **Diagnóstico** (grupo Restricciones) abre una lista de cosas que probablemente sobran o están mal, por categoría:

- **Restricciones y cotas repetidas**: mismo tipo, mismas referencias y mismo valor.
- **Aristas dibujadas dos veces**: el mismo trazo repetido.
- **Puntos coincidentes**: dos puntos distintos en la misma posición, que impiden que las aristas se encadenen.
- **Puntos que nadie usa** y **líneas de longitud cero** (de cada una se listan las restricciones que dependen de ella; quitarla se las lleva).
- **Direcciones sobrantes**: paralela, perpendicular, colineal, horizontal o vertical que ya se deduce de las otras (por ejemplo, las cuatro perpendiculares de un rectángulo cuando ya hay dos paralelas y una perpendicular). El solver las reporta como conflicto y el dibujo se vuelve lento, y el solver no las encuentra como redundantes. Se calculan al abrir el Diagnóstico, sin solver, y quitarlas es seguro. Las **direcciones contradictorias** (paralela y perpendicular a la vez) son un conflicto real y no se reparan solas.
- **Restricciones redundantes** y **Restricciones que no caben con el resto**: se buscan aparte con **Buscar redundantes**, porque usan el solver y en un dibujo grande pueden tardar unos segundos (más si el dibujo no resuelve). Las segundas son la causa real de un «hay conflicto»: cuando el dibujo no resuelve, el solver culpa a decenas de restricciones, pero casi todas solo dependen de unas pocas. Se detectan quitando las señaladas, resolviendo el resto y devolviéndolas una a una; la que rompe el dibujo es la culpable. **Quitar y resolver** las quita y deja el dibujo en la geometría que sí resuelve (quitarlas a mano no basta si la geometría guardada ya quedó desajustada).
- **Puntos libres del contorno**: se buscan con **Buscar puntos libres**. Son los que pueden moverse sin romper ninguna relación ni cota, así que se deforman al cambiar una variable. No cuentan los textos, ejes, marcas de centro ni líneas constructivas. Las **partes sin fijar** se listan aparte, porque se mueven enteras sin deformarse. Que no haya puntos libres no asegura que otro valor de una variable tenga solución: eso se ve probándolo.
- **Puntos huérfanos**: salen con la misma búsqueda. No son de ningún elemento y no sujetan nada, aunque conserven relaciones o cotas. **Quitar** se las lleva también, sin mover el resto. No se listan los que llevan una cota de referencia o una que usa alguna fórmula.

**Ver** selecciona y centra cada hallazgo; **Seleccionar todo** selecciona los de la categoría. Cada hallazgo tiene su propio botón de reparación (**Fusionar**, **Quitar**) y cada categoría uno para todos a la vez (**Fusionar todos**, **Quitar todas…**); se puede deshacer. Son avisos: no se corrige nada solo. Las cotas repetidas no se quitan con la reparación, porque pueden tener nombre y alimentar fórmulas: se seleccionan y se borran a mano. De los puntos sin uso solo se quitan los automáticos.

## Numeración

Cada restricción lleva un número por tipo (H1, H2, ⟂1, ∥1, =1, ●1, T1...).

**Varios elementos.** Las que involucran varios elementos comparten un solo número y se rotulan junto a cada elemento (por ejemplo, dos líneas perpendiculares muestran ⟂1 cada una).

**Reutilización.** El número no se reutiliza si borras la restricción.

**Árbol de elementos.** En el [árbol de elementos](10-estilo-capas-y-vista.md#árbol-de-elementos) cada restricción aparece con su número. Tócala para seleccionarla junto con sus elementos y llevar el lienzo hasta ahí.

**Automáticas.** Las restricciones automáticas que ponen un punto sobre un elemento al dibujar (●) no se rotulan.

**Contradicciones.** Si una restricción contradice a las demás, la app avisa y deshace la acción.

---

[← 4. Dividir, copiar y repetir](04-dividir-copiar-y-repetir.md) · [Índice](README.md) · [6. Cotas →](06-cotas.md)
