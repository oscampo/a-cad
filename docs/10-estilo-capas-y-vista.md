# 10. Estilo, capas y vista

Color, tipo de línea, grosor y rellenos; capas; lo que muestra la vista; y el árbol de elementos.

[← 9. Simulaciones gráficas](09-simulaciones-graficas.md) · [Índice](README.md) · [11. Archivo y exportación →](11-archivo-y-exportacion.md)

---

## Estilo

![Estilo](icons/palette.svg) **Estilo** define el color, el tipo de línea y el grosor. Aplica a la selección y a lo nuevo.

- **Color.**
- **Tipo de línea:** continua, oculta, eje, fantasma, discontinua, punteada, traza y punto, o uno nuevo con su patrón.
- **Grosor:** fino, normal, grueso.
- **Capa:** asigna la selección a una capa (o a «Ninguna»). Aparece cuando lo seleccionado puede llevar capa (líneas, círculos, arcos, elipses, splines, rellenos, textos, cotas y líneas indicativas). Si los elementos están en capas distintas, dice «(varios)». No cambia la capa actual, que es la de lo nuevo. Si eliges una capa apagada, lo asignado se oculta. Se puede deshacer.

**Selección mixta.** Cada propiedad cambia solo los elementos a los que aplica:

- **Color:** llega a líneas, textos y rellenos.
- **Tipo de línea y grosor:** llegan a los gráficos (líneas, círculos, arcos, elipses, splines, líneas indicativas y trazados). No llegan al texto ni al relleno.
- **Fuente y altura:** llegan solo a los textos. Sus filas aparecen cuando hay un texto seleccionado.
- **Punto de inserción:** es la rejilla de nueve puntos, como en la ventana de propiedades. También aparece con textos seleccionados y cambia el de todos a la vez. El punto queda fijo y cada texto se acomoda a su alrededor.

Las filas que no sirven a lo seleccionado se ven atenuadas. Si los elementos tienen valores distintos, el control dice «(varios)» y solo cambia lo que tú elijas.

### Fuente y altura predeterminadas del archivo

En **Configuración → Documento**:

- **Fuente predeterminada:** la de los textos, líneas indicativas y cotas nuevos.
- **Altura de texto:** la de los textos y líneas indicativas nuevos. En puntos con página; si no, en unidades del dibujo.

Se guardan en el archivo y **no cambian lo ya dibujado**. Con «La última usada» y la altura vacía, lo nuevo toma lo último que elegiste.

Con un predeterminado, cambiar la fuente o la altura de un elemento seleccionado solo cambia ese elemento. Si la cambias en el panel Estilo **sin nada seleccionado**, lo nuevo usa esa hasta que abras el archivo de nuevo o cambies el predeterminado.

La **letra de las cotas** se ajusta aparte: ver [Tamaño de letra de las cotas](06-cotas.md#tamaño-de-letra-de-las-cotas).

## Acomodar textos

Con textos seleccionados aparece **Acomodar textos**: acciones que mueven los textos **una sola vez**, sin crear restricciones entre ellos (a diferencia de Alinear y Distribuir de Restricciones). Sirven para ir armando un documento: escribir encima, correr hacia abajo, reorganizar ecuaciones o pasarlas a otra hoja. Todo se puede deshacer.

- **Izquierda, Derecha, Centro:** alinea los bordes izquierdos (con el de más a la izquierda), los derechos (con el de más a la derecha) o los centros (con el centro del conjunto). Solo actúa en horizontal.
- **Arriba, Medio, Abajo:** alinea los bordes de arriba (con el de más arriba), las mitades en altura (con la mitad del conjunto) o los bordes de abajo (con el de más abajo). Sirve, por ejemplo, para ecuaciones de una misma fila. Solo actúa en vertical.
- **Apilar:** sigue el orden de lectura (de arriba hacia abajo y, a la misma altura, de izquierda a derecha). Cada texto queda debajo del anterior, con la **Separación** indicada. El primero no se mueve.
- **Distribuir vertical / horizontal:** el de más arriba y el de más abajo (o el de más a la izquierda y el de más a la derecha) no se mueven. Los de en medio quedan con el mismo espacio entre uno y otro. Pide 3 o más textos.
- **Abrir espacio:** baja lo seleccionado, y todo lo que está a su altura o más abajo (textos, gráficas e imágenes), en la **Separación** indicada. Deja un hueco encima.
- **Página anterior / siguiente** (con página): lleva el texto al mismo lugar dentro de la hoja, una hoja más arriba o más abajo.

Con página, la separación va en milímetros. Un texto atado a una restricción o a la geometría no se mueve. Está atado si su punto tiene una restricción, o si es el de una línea, un arco o un círculo. El aviso dice cuántos quedaron.

## Relleno / achurado

![Relleno / achurado](icons/hatch.svg) **Relleno / achurado** se aplica sobre un contorno cerrado (líneas, arcos o círculo).

Puede ser de líneas, cruzado o sólido, con ángulo, separación y opacidad.

Si seleccionas también un contorno de adentro, queda como agujero. Un relleno puede llevar **Nombre** (toca dos veces el relleno): así es la región de una placa al [exportar a ONELAB](11-archivo-y-exportacion.md#placas).

## Página

En Configuración → Página eliges el formato (Carta, A4 o medidas propias), el ancho, el alto y los márgenes. Las hojas se repiten **hacia abajo** desde el borde superior de la primera. Lo que se dibuja **por encima** de ese borde queda fuera de la página (por ejemplo, un script que dibuja hacia arriba desde el origen).

**Ajustar la página a lo dibujado** mueve la primera hoja. Su borde superior queda un margen por encima de lo más alto. Su borde izquierdo se mueve solo si lo dibujado se sale por los lados. No toca lo dibujado, cuenta solo lo visible (una capa apagada no) y se puede deshacer. Si lo dibujado no cabe en una hoja, el aviso dice cuántas ocupa.

Con el sistema **anglosajón** (Configuración → Unidades) **1 unidad del dibujo es 1 in**: una cota «1» sin unidad mide 1 in (con SI, 1 mm), y la página, los márgenes, la separación de «Acomodar textos» y la escala y el grosor del SVG para corte láser se muestran y se teclean en pulgadas. Al cambiar de sistema con un dibujo con contenido se pide confirmación: lo dibujado **conserva sus números** (una línea de 100 pasa de 100 mm a 100 in), mientras la página y el tamaño de letra de cotas y textos con página conservan su tamaño físico. Las bibliotecas y clases guardadas en mm (p. ej. tornillos) se interpretan en la unidad del dibujo: en pulgadas, «8» sería 8 in.

## Capas

![Capas](icons/layers.svg) **Capas** (esquina superior izquierda del dibujo) abre la lista de capas.

Al principio no hay ninguna, y lo que dibujas no pertenece a ninguna capa.

### Crear, elegir y borrar

- **Crear capa:** la hace la **capa actual** (círculo marcado). Lo que dibujes después, incluidos puntos, textos y rellenos, queda en ella.
- **Ninguna:** la fila «Ninguna» vuelve a dibujar sin capa.
- **Borrar:** el bote **borra** la capa, y sus elementos pasan a «ninguna».
- **Renombrar:** puedes renombrarla en su fila.
- **Nombre en pantalla:** cuando hay una **capa actual**, su nombre aparece bajo el botón Capas.

### Apagar y encender

El ojo **apaga o enciende** la capa.

Con la capa apagada, esto pasa con sus elementos, con los puntos que solo ellos usan y con sus restricciones y cotas:

- No se ven ni se seleccionan.
- No cortan al [recortar o extender](03-seleccionar-y-editar.md#recortar-x).
- No se exportan.

Siguen existiendo y el solver los respeta.

Apagar la capa actual la deja sin capa actual.

### Bloquear

El candado ![Bloquear](icons/lock.svg) **bloquea o desbloquea** la capa. Sus elementos se **siguen viendo**, pero no se pueden elegir, ni tocándolos ni con un cuadro de selección. Tampoco se editan por accidente (ni al recortar o extender). Sirve para que, al trabajar en otra capa, el cuadro de selección no tome lo de la que ya terminaste. Se sigue pudiendo **imantar** a lo bloqueado.

Bloquear la capa actual la deja sin capa actual. Una capa bloqueada no puede ser la actual hasta que la desbloquees. Desde el árbol agrupado por capa también se bloquea.

### Cambiar la capa de un elemento

Para cambiar la capa de un elemento, toca dos veces sobre él.

Copiar y pegar, dividir y recortar conservan la capa del original.

### Cotas y líneas indicativas

Las **cotas** y las **líneas indicativas** también tienen capa. Al crearlas llevan la capa actual, y la cambias en su ventana, con doble toque.

Con la capa apagada no se ven ni se exportan. Una cota sigue midiendo o mandando con su fórmula, por ejemplo la que mueve una pieza desde un cálculo.

Los **actuadores** también tienen capa: la cambias en su ventana (campo **Capa**). Con la capa apagada no se ven, pero siguen moviendo el dibujo en la simulación.

## Apariencia

**Configuración → Apariencia** cambia los colores de toda la app y del lienzo:

- **Sistema** (por defecto): sigue al dispositivo, claro u oscuro.
- **Claro** y **Oscuro**: los fijas tú, sin importar el dispositivo.
- **Plano (blueprint):** papel azul de cianotipo, trazo blanco azulado y una rejilla de líneas más claras, como los planos técnicos antiguos. Las curvas de las gráficas que no tienen un color propio usan una paleta clara para verse sobre el azul.

Se guarda **en este dispositivo**, como el idioma, y no en el archivo. Dos personas pueden ver el mismo dibujo con apariencias distintas. Tampoco cambia lo que exportas: el SVG, el PDF y las imágenes usan su propio fondo.

Un color que elegiste a mano para un elemento no cambia con la apariencia. Un trazo negro fijo se perderá sobre el fondo oscuro o azul; con el color **automático** el trazo siempre contrasta.

## Vista

![Vista](icons/eye.svg) **Vista** reúne estas opciones:

- **Cuadrícula.**
- **Imán** (a la cuadrícula).
- **Bloqueo suave** (y cada cuántos grados).
- **Snap al mover:** al arrastrar, el puntero se pega a otros puntos, a puntos medios y al borde de líneas, círculos y arcos que no se mueven. El puntero es el punto que agarras, o el lugar donde agarraste una línea. Un anillo marca dónde se pega. Una línea o un círculo que mueves enteros quedan exactamente tangentes a un círculo, arco o línea cercanos que no se mueven. Con el dedo (modo «Dedo dibuja») aparece además la lupa circular 2x sobre el dedo mientras arrastras, para ver dónde cae la mira. Sin objeto cerca, con el **Imán** activo, caen en la cuadrícula. El snap no crea restricciones.
- **Tiempo del imán** a intersecciones.
- **Mostrar u ocultar** restricciones, puntos, cotas y textos.
- **[Puntos libres](#puntos-libres):** marca los puntos que nada sujeta.
- **Dedo dibuja.**
- **Etiquetas del panel.**
- **Escala de los trazos.**

### Puntos libres

![Puntos libres](icons/free-pts.svg) **Puntos libres** marca en el dibujo los puntos del contorno que ninguna relación ni cota sujeta: los que se deforman al cambiar una variable. Sirve sobre todo en un dibujo paramétrico. Viene apagado, se guarda con cada dibujo y no sale al exportar.

- **Punto hueco de color:** está libre. En un círculo, la marca en el borde indica que su radio está libre.
- **Punto gris:** sin comprobar, o sin actualizar desde el último cambio.
- **Punto normal:** está sujeto.

El botón de la barra de estado dice los **grados de libertad** y cuántos puntos libres hay («1 grado de libertad · 3 de 40 puntos libres»), o **Contorno definido**. Las **partes sin fijar** (se mueven enteras sin deformarse) se cuentan ahí y no se marcan.

También cuenta los **puntos huérfanos** («Contorno definido · 2 puntos huérfanos»): los que no son de ningún elemento y no sujetan nada. Suelen quedar al borrar una línea que tenía relaciones o cotas, y pueden deslizarse muy lejos. Un punto suelto que sí hace falta, como un punto medio que centra algo, no se cuenta. Al tocar el botón se listan en Diagnóstico y se pueden quitar.

Se actualiza solo, un momento después de cada cambio. En los dibujos en que eso pararía la app más de unos 0,3 s seguidos (o al abrir uno con más de 100 relaciones) no se repite solo: el contorno queda en gris, el botón dice **sin actualizar** y al tocarlo se recalcula. Al día, el botón abre el detalle en [Diagnóstico](05-restricciones.md).

Los **grados de libertad** son los movimientos independientes que le quedan al contorno: dicen cuánto falta por controlar; los puntos, dónde. Compáralos con lo que esperas:

- **Pieza paramétrica:** 0. Si sale más, falta una relación o una cota.
- **Mecanismo:** los movimientos que debe tener. Un par de engranes ligados con **Engranaje** tiene 1, aunque casi todos sus puntos salgan libres porque se mueven con el giro. Un péndulo doble tiene 2.
- **Dibujo libre:** el número no importa.

Una parte sin fijar suma 3 (dos traslaciones y un giro). Se actualizan solos tras cada cambio, también cuando los puntos quedan **sin actualizar**. Valen para la postura actual: si el botón dice **revisar: no coinciden**, puede ser una tangencia o alineación exacta; mueve un poco el dibujo y repite. El número correcto tampoco asegura que no falte una relación en un lado y sobre otra en otro: busca también las redundantes en [Diagnóstico](05-restricciones.md).

**Contorno definido** no asegura que otro valor de una variable tenga solución ni que la forma se conserve: eso se ve probándolo.

**Versión y build.** En la esquina inferior izquierda del dibujo ves en cursiva la **versión de la app y su build**. El build es el commit desde el que se compiló (por ejemplo *v1.6.1 7bc0108*; con «+» si tenía cambios sin commitear). Sirve para saber exactamente qué compilación corre cada dispositivo.

**Archivo actual.** En la esquina superior derecha ves el **nombre del archivo actual** (o «sin nombre»).

## Árbol de elementos

![Árbol de elementos](icons/list-tree.svg) **Árbol de elementos** (primer botón de la barra) lista líneas, círculos, arcos, splines, textos, rellenos, puntos y relaciones.

Toca un elemento para seleccionarlo y ver sus puntos y restricciones.

### Un solo lugar para cada cosa

Cada cosa tiene un solo lugar propio.

**Puntos.** Un punto vive en el primer elemento que lo usa (los centros, en su círculo). En los demás aparece como enlace *↗* («↗ Punto p1 (en Círculo c2)»). En «Puntos sueltos» solo quedan los que no son de ningún elemento.

**Enlaces.** Tocar un enlace selecciona el elemento y abre su lugar propio.

### Relaciones y cotas

Las relaciones viven en «Relaciones y cotas», separadas en Cotas, Geométricas, Mecánicas y Automáticas.

**Automáticas.** Se agrupan por la operación que las creó, numerada en el orden en que se hizo («Matriz circular 2», «Redondeo 1», «Copia espejo 1», «Chaflán», «División», «Polígono»). Las de formas fijas y vectores se agrupan por su elemento.

**Sin origen.** Las que no tienen origen se agrupan por tipo. Son las de dibujos hechos antes de esta versión, y las que pone el imán al dibujar sobre un elemento.

**Por elemento.** Bajo cada elemento hay una sola fila «Relaciones (n)». Tiene enlaces a las suyas y a las de sus puntos, y cuenta además las automáticas.

### Agrupar por capa

Si el dibujo tiene capas, el botón de capas del encabezado agrupa el árbol **por capa**.

Primero va cada capa (también las vacías), con su ojo para encenderla o apagarla, y dentro de ella los mismos grupos por tipo. Luego van «Sin capa» y las relaciones, actuadores, gráficas y trazados, que no tienen capa.

Un punto sigue a su elemento aunque esté en otra capa.

### Contornos

El grupo **Contornos** junta las líneas y arcos de trazo (no constructivos), los arcos elípticos y las splines abiertas, encadenados por sus extremos. Una fila se ve así: «Contorno 2 · cerrado · 4 líneas, 2 arcos». El contorno puede ser cerrado, abierto o ramificado (si en un nudo se juntan tres o más).

**Cuándo se tocan dos extremos.** Dos extremos se tocan en tres casos: son el mismo punto, los ata una [coincidencia](05-restricciones.md#coincidente), o están en el mismo lugar sin nada que los ate. En el último caso la app avisa («1 unión sin restricción»), porque al mover el dibujo la unión se puede abrir. Para atarla, pon una coincidencia.

**Seleccionar.** Tocar un contorno selecciona todos sus elementos. Dentro van como enlaces, en el orden en que se recorren.

**Abertura.** Si un extremo libre queda cerca de otro (hasta el 1 % del tamaño del dibujo), el contorno dice cuánto mide esa **abertura** y con qué contorno («abertura 0.0143 con el 2»). Si el contorno casi se cierra solo, dice «entre sus extremos». Es la razón típica de que un perfil que debería ser cerrado salga abierto.

### Agrupar un contorno

Un contorno detectado se puede **agrupar**. El botón *Crear un contorno con estos elementos* de su fila crea un **grupo de contorno** (`k1`, `k2`…) con sus elementos. También puedes seleccionar elementos de trazo y usar el botón *Crear un contorno con la selección* del encabezado del árbol.

Un grupo es una declaración tuya. Sus líneas y arcos pasan a vivir **bajo él**, en «Contornos» (y salen de «Líneas» y «Arcos»), con todo lo suyo. La fila dice su estado, que se mide cada vez: «cerrado», «abierto · abertura 0.05 entre sus extremos», o «desconectado (2 partes)» si los miembros no forman una cadena. Puedes agrupar elementos aunque no estén conectados y mirar luego el estado.

- **Seleccionar:** tocar el grupo selecciona todos sus elementos.
- **Propiedades** (el botón de la fila): muestran el **nombre** del grupo, que es el que muestra el árbol (sin nombre, su id), su estado y sus elementos. Desde ahí también puedes seleccionar, disolver o borrar.
- **Disolver** (*Disolver el contorno*): los elementos se quedan donde estaban, sin grupo, y vuelven a «Líneas» y «Arcos».
- **Borrar** (la papelera): borra el grupo **y** sus elementos.
- **Un solo grupo:** un elemento está en un solo grupo. Un círculo, un vector, un elemento constructivo o una spline cerrada no entran.
- **Reparar** (en las propiedades del grupo, solo si hace falta): el estado avisa de las **aristas repetidas** (el mismo elemento dibujado dos veces, que deja el contorno «ramificado») y de las **uniones sin restricción** (dos puntos distintos en el mismo lugar). *Quitar repetidas* deja uno de cada, el que más relaciones tiene. *Unir puntos coincidentes* une cada par en uno solo, y lo que usaba uno pasa a usar el otro. Las relaciones entre los dos puntos desaparecen, y la app se niega si una línea, un arco o un spline usa los dos. Ambos se pueden deshacer.
- **Copiar:** copiar un grupo **completo** (pegar, matrices, copia espejo) forma un grupo nuevo **sin nombre** por cada copia. Si copias solo una parte de sus elementos, la copia no hereda nada. Dividir un elemento deja los trozos en el grupo. El redondeo y el chaflán entre dos elementos del mismo grupo suman lo nuevo al grupo. Si un grupo se queda con menos de dos elementos, desaparece solo.

### Grupos

Un **grupo** (`g1`, `g2`…) reúne **de todo** lo que quieras tratar como una unidad: elementos, textos, cotas, rellenos, puntos sueltos, contornos y otros grupos, aunque no estén conectados. Un ejemplo es la vista frontal de una pieza: su contorno, un círculo, sus cotas y su título. Lo crea el botón *Agrupar la selección* del encabezado del árbol. El que crea un contorno es *Crear un contorno con la selección*.

- **Jerarquía:** cada objeto tiene **un solo grupo**. Un grupo puede estar dentro de otro. Si agrupas objetos que ya están en un mismo grupo, el grupo nuevo queda ahí. Si vienen de sitios distintos, queda en la raíz.
- **En el árbol:** los hijos del grupo **cuelgan de él** (en «Grupos») y salen de su lista por tipo. Tocar el grupo selecciona todo lo que contiene.
- **Qué entra:** un elemento de un contorno entra con su **contorno entero**. Un punto que usa un elemento sigue a su elemento (solo los sueltos son miembros). De las relaciones solo entran las cotas.
- **Propiedades** (el botón de la fila): muestran el nombre y cuántos objetos contiene, y permiten seleccionar, disolver o borrar. Pulsa **Adicionar elemento** y toca el objeto en el dibujo. Toca un lugar vacío o pulsa Esc para cancelar. Si eliges parte de un contorno, se pide confirmación para añadirlo entero. Los objetos de otros grupos conservan su grupo.
- **Disolver** (*Disolver el grupo*): lo que contiene sube un nivel (al grupo de arriba, o a la raíz). **Borrar** (la papelera): borra el grupo y todo lo que contiene.
- **Copiar y dividir:** un grupo sin nada desaparece solo. Copiar un grupo completo (pegar, matrices y espejo) da un **grupo nuevo** con el mismo nombre, su jerarquía y sus contornos propios. Si copias solo una parte, la copia no entra al grupo del original. Dividir un grupo deja los trozos en su grupo.
- **Árbol por capas:** los grupos listan sus hijos como enlaces, y cada hijo sigue en su capa.

---

[← 9. Simulaciones gráficas](09-simulaciones-graficas.md) · [Índice](README.md) · [11. Archivo y exportación →](11-archivo-y-exportacion.md)
