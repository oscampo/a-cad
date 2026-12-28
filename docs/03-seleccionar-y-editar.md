# 3. Seleccionar y editar

Aprende a seleccionar (con toque, cuadro o filtro), a ver y cambiar las propiedades de un elemento, y a usar las herramientas que modifican lo dibujado: copiar, recortar, extender, redondeo y chaflán.

[← 2. Dibujar](02-dibujar.md) · [Índice](README.md) · [4. Dividir, copiar y repetir →](04-dividir-copiar-y-repetir.md)

---

## Seleccionar (V)

![Seleccionar](icons/select.svg) **Seleccionar (V)** selecciona y arrastra puntos, líneas o el borde de un círculo. El mecanismo se mueve según las restricciones.

**Cuadro de selección.** Arrastra desde un lugar vacío para seleccionar con un cuadro. El cuadro de izquierda a derecha toma lo que queda entero dentro. El cuadro de derecha a izquierda toma también lo que toca.

**Gráficas.** Las **gráficas** entran en la selección. Una sola queda como al tocarla. Varias, o una con otros elementos, se resaltan, se borran y se mueven junto con ellos.

### Varios elementos seleccionados

Con **varios elementos seleccionados**, arrastrar cualquiera de ellos mueve todos juntos. Se mueven sus puntos libres (extremos, centros, puntos de control y el punto de inserción de los textos).

**Qué no se mueve.** Los puntos fijos y las marcas de referencia se quedan donde están. Las restricciones siguen valiendo, así que lo que está ligado a algo fijo se acomoda en vez de trasladarse.

**Un solo elemento.** Con un solo elemento seleccionado, arrastrar funciona como siempre (el borde de un círculo cambia su radio).

## Filtrar

![Filtrar](icons/filter.svg) **Filtrar** (en el [desplegable](desplegables.md#seleccionar) de Seleccionar) elige qué se puede seleccionar.

- **Por entidades:** puntos, líneas, círculos, arcos, elipses, splines, textos, rellenos, cotas.
- **Por tipo de línea:** si no marcas **ningún** tipo de línea, no se filtra por tipo. Así puedes quedarte solo con líneas, o solo con cotas, sin elegir un tipo. Si no marcas **ninguna entidad** y eliges un tipo de línea, se toman las líneas, círculos, arcos, elipses y splines de ese tipo.

**Alcance.** Vale para tocar y para el cuadro de selección. Con un filtro activo que deja pasar las cotas y restricciones, el cuadro también las toma (por su etiqueta). Sin filtro, el cuadro sigue tomando solo elementos.

**Indicador.** Un punto rojo en el botón indica que hay un filtro activo.

## Selección con cuadro

Con la herramienta Seleccionar, arrastra desde un lugar vacío.

- **De izquierda a derecha** (cuadro azul, línea continua): se seleccionan los elementos que quedan **completamente dentro**.
- **De derecha a izquierda** (cuadro naranja, línea discontinua): se seleccionan también los que el cuadro **toca**.

**Mayús.** Con Mayús se suma a la selección.

**Alcance.** Alcanza puntos, líneas, círculos, arcos, splines y textos (un texto, por su punto de inserción).

**Con el dedo.** Con el dedo, activa *Dedo dibuja*. Si no, el dedo desplaza el lienzo.

## Elementos superpuestos

**Elementos superpuestos** (herramienta Seleccionar) sirve cuando varios elementos comparten lugar o quedan casi encima (puntos coincidentes, centros de círculos o arcos concéntricos, líneas colineales).

### Abrir la lista

**Toca y mantén** unos 0,7 s sobre ellos. Se abre una ventana flotante con la lista de todos los que están cerca del toque, del más cercano al más lejano. Marca los que quieras: se resaltan en naranja en el dibujo para identificarlos.

### Botones de la ventana

- **Confirmar:** deja seleccionados los elementos marcados (los que ya tenías seleccionados fuera de esa lista se conservan).
- **Cancelar** (o Esc): cierra sin cambiar nada.
- **Todos** / **Ninguno:** marcan o desmarcan la lista entera.
- **Propiedades** (activo cuando hay un solo elemento marcado): deja el elemento seleccionado y abre su ventana de propiedades sin cerrar la lista. Es la forma de editarlo sin que un toque extra deshaga la selección.

### Detalles

**Mover la ventana.** Arrastra su barra de título para despejar la zona de trabajo. La ventana queda donde la dejes.

**Un solo elemento.** Con un solo elemento bajo el dedo, la ventana no aparece: sigue la lupa de siempre.

**Filtro.** La lista respeta el filtro de selección.

## Propiedades

**Propiedades:** toca **dos veces** un punto, línea, círculo, arco, elipse, spline, texto o relleno y se abre su ventana de propiedades. Sobre una cota, el doble toque sigue editando su valor.

### Qué muestra según el elemento

- **Cualquier elemento:** **capa**, **color**, **tipo de línea**, **grosor** y **escala del patrón**. Un **punto**, una **línea**, un **círculo**, un **arco**, una **elipse**, un **spline**, un **grupo**, un **contorno** y un **relleno** tienen también **Nombre**, para llamarlos en las fórmulas (`eje.L`, `rueda.r`).
- **Texto:** todas sus opciones: el contenido, el **color de fuente** o **de fondo**, la **fuente**, la **altura**, el ángulo, **alinear con** una línea, **legible** y el **punto de inserción**. Los dos colores usan las mismas muestras, y dos botones de radio eligen cuál cambias. Si hay más textos seleccionados, el cambio se aplica a todos.
- **Punto:** su **color**, su **nombre** (para llamarlo en las fórmulas: `ini.x`, `p_(fin).y`; ver [Propiedades con «.»](07-texto-y-calculo.md)), sus coordenadas X e Y, si está fijo y su **[marca de referencia](05-restricciones.md#marca-de-referencia)**.
- **[Vector](02-dibujar.md#vector-w):** su **magnitud** (un valor o una fórmula; al escribirla, la fija), si está fija o es de solo lectura, y su nombre.

### Restricciones y cotas

La ventana también lista las **restricciones y cotas** del elemento, cada una con **Quitar**. Además ofrece las que se pueden agregar a ese elemento solo:

- **Línea:** horizontal, vertical, longitud y fijar.
- **Círculo:** diámetro y fijar.
- **Arco:** radio.

Los cambios se aplican al momento y se pueden deshacer.

## Borrar (Supr)

Borra lo seleccionado. Al borrar una línea, un círculo, un arco, una elipse o un spline, también se van **sus puntos que ya no usa nada**: ni otro elemento, ni un texto, ni una relación o una cota. Da igual que «Puntos» esté visible o no. Lo que genera un script no se borra a mano.

## Copiar / Pegar

![Copiar](icons/copy.svg) ![Pegar](icons/paste.svg) **Copiar / Pegar** (en el [desplegable](desplegables.md#copiar-y-pegar); Ctrl+C y Ctrl+V): el botón muestra Copiar. Después de copiar, pasa a mostrar Pegar. Para copiar de nuevo, usa Ctrl+C o el desplegable.

**Copiar** guarda la selección con sus restricciones internas.

**Pegar** pide un punto y deja en ese punto el centro del cuadro que encierra lo copiado (ves el cuadro mientras mueves). Puedes pegar varias veces. Esc o Seleccionar termina.

**Conservación.** Lo copiado se conserva aunque borres el original, pero se pierde al cerrar la app.

**Nombres.** Una copia es un objeto nuevo: no hereda el nombre del original, porque un nombre llama a un solo objeto. La copia se ve por su id, y le pones el nombre que necesites.

## Recortar (X)

![Recortar](icons/trim.svg) **Recortar (X)**: mantén presionado y arrastra sobre los tramos que quieres quitar (entre los cruces con otros elementos).

**Un tramo.** Un toque recorta un tramo. Solo se quita ese tramo: el resto del elemento no se divide en los demás cruces. Si no hay cruces, borra el elemento completo.

### Elipses y splines

También recorta **elipses** y **splines**:

- **Elipse completa:** necesita 2 cruces y queda como arco elíptico.
- **Arco elíptico:** se acorta o se parte en dos arcos que comparten centro y ejes.
- **Spline:** cada trozo es un spline nuevo. Pasa por el corte, por los puntos originales y por puntos extra tomados de la curva para conservar la forma. Es una aproximación muy cercana, no exacta.

## Extender (E)

![Extender](icons/extend.svg) **Extender (E)**: toca un segmento o arco cerca del extremo que quieres alargar. Llega hasta el primer elemento que encuentre, incluidas elipses, arcos elípticos y splines.

**Spline abierto.** Un spline abierto también se extiende. Se alarga en línea recta, en la dirección de su tangente en ese extremo, y el nuevo punto final queda sobre el elemento que encuentra. Un spline con relaciones no se extiende.

**Extender de nuevo.** Al extender de nuevo, el mismo extremo se desplaza al siguiente cruce. No deja puntos en los cruces anteriores.

## Redondeo (F) y Chaflán

![Redondeo](icons/fillet.svg) ![Chaflán](icons/chamfer.svg) **Redondeo (F) y Chaflán** (botón después de [Polígono](02-dibujar.md#polígono-g); toca de nuevo o mantén presionado para elegir) une **dos elementos de trazo** con un arco tangente (redondeo) o con una línea (chaflán).

**Qué se une.** Segmentos, arcos y arcos elípticos, en cualquier combinación. Las líneas constructivas no cuentan.

### Tres formas de elegirlos

1. Toca el punto de una **esquina** (donde terminan dos elementos, o dos puntos unidos por una restricción de coincidencia) y teclea el **radio** o la **distancia** del chaflán.
2. Toca un elemento y luego el otro, **del lado que quieres conservar**, aunque no se junten en una esquina. Si se cruzan o ni se tocan, el redondeo alarga o recorta cada uno hasta su punto de tangencia. El chaflán necesita que se corten, ellos o sus prolongaciones.
3. **Selecciona antes de elegir la herramienta** uno o varios puntos de esquina (el mismo valor para todas, por ejemplo las cuatro de un rectángulo), o exactamente dos elementos (se conserva la parte hacia el extremo más lejano del vértice).

### El valor

El valor puede ser una fórmula (`R1/2`, `m*0.3`). De las soluciones posibles gana el arco menor que media vuelta más cercano al vértice. Da igual el orden en que eliges los elementos.

### Cotas que quedan

- **Redondeo:** es un arco con su **cota de radio**. La cota es editable: cambiarla mueve el arco. En las propiedades del arco, el botón **Radio** edita esa misma cota.
- **Chaflán:** lleva una **cota por tramo** (D1, D2...; pueden ser distintas), medida en recta desde el vértice.

### El vértice

En una esquina de dos líneas que comparten el punto, **el punto no se borra**. Queda como vértice virtual sobre las dos rectas, y valen las cotas y restricciones que lo usaban. Entre otros elementos, el vértice (si se cortan) queda como punto virtual oculto.

**Recorte de segmentos.** Al recortar un segmento por esa vía, se quitan sus cotas de longitud y su igualdad de longitud, porque ya no valen. La app lo avisa.

### Avisos y límites

- **Elementos sueltos:** al cambiar el radio, el solver puede deformarlos. Conviene fijar o acotar lo que no debe moverse.
- **Valor que no cabe:** si el valor no cabe, la app avisa.
- **Rellenos:** un relleno que usaba los dos elementos incluye el arco o el chaflán.
- **Lo que no se redondea:** los círculos, las elipses completas (recorta antes la elipse) y los vectores.

## Textos e imágenes bloqueadas

**Textos e imágenes bloqueadas**: un toque **no selecciona un texto**, porque en documentos con muchos textos se agarraban y movían sin querer.

### Editar un texto en el lugar

Un toque **edita el texto en el lugar**. La entrada es la misma de la herramienta [Texto](07-texto-y-calculo.md#escribir-un-texto-t) y aparece encima del texto, con el cursor donde tocaste. Muestra una ecuación sin sus `$$`, un texto normal tal cual y un script con su código.

- **Enter** guarda el texto. En un script, hace otra línea.
- **Shift+Enter** hace otra línea. En un script, guarda (también con Ctrl/Cmd+Enter).
- **Tocar fuera** también guarda.
- **Esc** lo deja como estaba.

Si lo escrito da un error, la app avisa y la entrada sigue abierta para corregirlo.

**Objeto de código colapsado.** Un objeto de código colapsado (una biblioteca insertada, o un script sin «Mostrar el código en el dibujo») no se edita así. El toque pasa a lo que haya debajo (una línea, un punto). Ábrelo con doble toque, en sus propiedades.

### Seleccionar un texto

Para seleccionar un texto, **enciérralo con un cuadro**. Arrastra desde el texto o desde un lugar vacío. De izquierda a derecha, el texto debe quedar entero dentro. De derecha a izquierda, basta con tocarlo. Ya seleccionado, arrástralo para moverlo.

**Doble toque y enlaces.** El **doble toque** sigue abriendo sus propiedades. Un toque sobre un **enlace** selecciona el texto y muestra la pastilla con su destino, sin abrirlo.

### Imágenes

Una imagen tiene un **punto de inserción**, como un texto. Es un punto real que se ve al seleccionarla, admite restricciones y se lee en las fórmulas (`p12.x`). En sus propiedades eliges su anclaje (9 posiciones). Al agrandarla o achicarla, ese punto queda fijo.

**Imagen bloqueada.** Una **imagen bloqueada** (casilla «Bloqueada» en sus propiedades) sigue la misma regla: el toque y el arrastre la ignoran. El doble toque abre sus propiedades para desbloquearla.

---

[← 2. Dibujar](02-dibujar.md) · [Índice](README.md) · [4. Dividir, copiar y repetir →](04-dividir-copiar-y-repetir.md)
