var e={intro:`<p>A-CAD es un editor de dibujo 2D <b>paramétrico</b> para iOS, Android y el navegador. Dibujas puntos, líneas, círculos, arcos, elipses y splines, los relacionas con <b>restricciones</b> (horizontal, paralela, tangente...) y <b>cotas</b>, y un solver geométrico mantiene todo consistente: si mueves un punto o cambias una medida, el resto del dibujo se reacomoda. Los textos del dibujo <b>calculan</b> (variables, fórmulas, vectores y matrices) y pueden gobernar las cotas, y los mecanismos se mueven a mano o con <b>simulaciones gráficas</b> en el tiempo, con actuadores y gráficas. Sirve para croquis, geometría descriptiva, estática gráfica, mecanismos y piezas para corte láser.</p>`,chapters:{conceptos:`<details data-ch="conceptos"><summary>Conceptos básicos</summary>
<p>Las ideas que hay detrás de A-CAD. Si nunca has usado un CAD paramétrico (un programa de diseño asistido por computadora cuyas medidas mandan sobre el dibujo), empieza aquí. Con estas ideas claras, el resto del manual se entiende solo.</p>
<details><summary>Dibujo paramétrico</summary>
<p>En un dibujo <b>paramétrico</b>, cada elemento guarda sus relaciones con los demás, no solo su posición.</p>
<p><b>Dibujo común.</b> Una línea es un trazo que queda donde la dejaste.</p>
<p><b>Dibujo paramétrico.</b> Cada elemento guarda además sus <b>relaciones</b> con los demás: esta línea es horizontal, aquel círculo es tangente a ella, este punto está sobre ese arco, esta distancia mide 40.</p>
<p><b>Qué pasa al cambiar algo.</b> Cuando mueves algo o cambias una medida, la app recoloca todo lo demás para que esas relaciones se sigan cumpliendo.</p>
<h4>Dos tiempos</h4>
<p>En A-CAD trabajas en dos tiempos:</p>
<ol><li><b>Dibujas la forma aproximada</b>, sin preocuparte por medidas exactas.</li><li><b>Le pones restricciones y cotas</b> hasta que la forma queda como la quieres. Las medidas exactas salen de las cotas, no de la mano.</li></ol>
<p><b>La ventaja</b> aparece después. Para cambiar el diseño basta con cambiar una cota, y todo lo que depende de ella se ajusta.</p>
</details>
<details><summary>Restricciones</summary>
<p>Una <b>restricción</b> es una relación geométrica que se mantiene siempre: horizontal, vertical, paralela, perpendicular, coincidente, punto medio, concéntrica, igual, tangente o fija.</p>
<p><b>Cómo se ponen.</b> Selecciona los elementos y toca el botón de la restricción (ver <a href="#" data-help="restricciones">Restricciones</a>).</p>
<p><b>Automáticas.</b> Muchas se crean solas al dibujar. Si una línea queda horizontal o tangente porque aceptaste el bloqueo suave, la restricción queda puesta (ver <a href="#" data-help="dibujar">Dibujar</a>).</p>
<p><b>Numeración.</b> Cada restricción lleva un número por tipo (H1, ∥2, T1...). El número aparece rotulado junto a sus elementos y en el <a href="#" data-help="estilo" data-topic="árbol-de-elementos">árbol de elementos</a>. Solo los puntos que quedan sobre un elemento al dibujar (●) no se rotulan.</p>
</details>
<details><summary>Grados de libertad</summary>
<p>Los <b>grados de libertad</b> son las formas independientes en que un elemento se puede mover.</p>
<ul><li><b>Un punto libre</b> tiene dos (puede moverse en x y en y).</li><li><b>Una línea</b> tiene los de sus dos extremos.</li><li><b>Cada restricción y cada cota</b> quitan grados de libertad. Una línea horizontal ya no puede inclinarse. Si además fijas su longitud con una cota, solo puede trasladarse.</li></ul>
<h4>Totalmente definido</h4>
<p>Un dibujo en el que nada puede moverse sin romper una relación está <b>totalmente definido</b>. No necesitas llegar ahí. En un mecanismo, justamente, dejas libres los movimientos que te interesan. Para ver qué queda libre, <b>arrastra</b>: lo que se mueve todavía tiene libertad.</p>
<h4>Errores típicos</h4>
<p>Hay dos:</p>
<ul><li><b>Restricciones en conflicto</b>: dos relaciones que no se pueden cumplir a la vez, como una línea horizontal y vertical al mismo tiempo. La app avisa y deshace la acción.</li><li><b>Restricciones redundantes</b>: una relación que otras ya implican. No rompe nada, pero hace más lento cada cálculo. El botón <span class="hi" data-icon="redundant" title="Redundantes"></span> <b>Redundantes</b> las encuentra (ver <a href="#" data-help="restricciones" data-topic="restricciones-redundantes">Restricciones redundantes</a>).</li></ul>
</details>
<details><summary>El solver</summary>
<p>El <b>solver</b> es el motor que, después de cada cambio, busca posiciones para todos los puntos que cumplan a la vez todas las restricciones y cotas.</p>
<p><b>Cuál usa.</b> A-CAD usa <b>PlaneGCS</b>, el solver del Sketcher de FreeCAD (ver <a href="#" data-help="acerca">Acerca de</a>).</p>
<p><b>Por qué importa la forma aproximada.</b> El solver parte de dónde están las cosas y busca la solución más cercana. Por eso <b>la forma aproximada importa</b>: si una tangencia puede ocurrir por dentro o por fuera, el solver elige la que está más cerca de lo que dibujaste.</p>
<p><b>Si no converge.</b> Si el solver no encuentra solución para una restricción (no converge), acerca un poco los elementos a la posición que quieres y vuelve a intentarlo.</p>
</details>
<details><summary>Cotas conductoras y de referencia</summary>
<p>Una <b>cota</b> es una medida en el dibujo: distancia, ángulo, radio o diámetro (ver <a href="#" data-help="cotas">Cotas</a>).</p>
<h4>Dos tipos</h4>
<ul><li><b>Conductora</b>: manda sobre la geometría. Si escribes 40, el dibujo se ajusta para que esa distancia mida 40. Quita grados de libertad, como una restricción.</li><li><b>De referencia</b> (solo lectura, en cursiva): solo mide. Muestra el valor actual sin obligar a nada, así que nunca entra en conflicto. Sirve para leer resultados, por ejemplo cuánto recorre un punto de un mecanismo.</li></ul>
<h4>Nombres y fórmulas</h4>
<p>Las cotas tienen nombre: D1 para distancias, A1 para ángulos, R1 para radios, O1 para diámetros.</p>
<p><b>Fórmulas.</b> Una cota puede depender de otra con una fórmula: <code>D2 = D1/2</code>. Una cota de referencia también puede alimentar una fórmula, y así una medida del dibujo puede gobernar otra.</p>
</details>
<details><summary>Calcular en el dibujo</summary>
<p>Los textos del dibujo pueden calcular (ver <a href="#" data-help="calc">Texto y cálculo</a>).</p>
<p><b>Variables y resultados.</b> <code>k:25</code> define una variable y <code>2*k=</code> muestra un resultado. Las fórmulas de las cotas pueden usar esas variables. También hay vectores, matrices y funciones propias.</p>
<h4>Orden de lectura</h4>
<p>La página se lee como una hoja de cálculo matemática: <b>de arriba a abajo y, en una misma fila, de izquierda a derecha</b>. Una variable vale lo de su última definición antes del punto donde se usa. Puedes redefinirla más abajo.</p>
<p><b>Uso antes de definir.</b> Si usas una variable antes de definirla, la app avisa que está definida más abajo.</p>
</details>
<details><summary>Simulaciones gráficas</summary>
<p>Un mecanismo es un dibujo con grados de libertad a propósito: al arrastrar un eslabón, el solver recoloca los demás. Una <b>simulación</b> hace lo mismo a lo largo del tiempo (ver <a href="#" data-help="simulaciones">Simulaciones gráficas</a>).</p>
<h4>Cómo funciona</h4>
<ol><li>Un <span class="hi" data-icon="act-r" title="Actuador rotacional"></span> <span class="hi" data-icon="act-l" title="Actuador lineal"></span> <b>actuador</b> dice cómo se mueve una parte: un giro (rotacional) o un desplazamiento (lineal). Se define con una expresión del tiempo <code>t</code>, como <code>90*t</code>, o con una tabla.</li><li>En cada instante, el solver resuelve el dibujo con el actuador en su posición.</li><li>Las <b>gráficas</b> registran cualquier medida (una cota, la coordenada de un punto) contra el tiempo o contra otra medida. Los <b>trazados</b> dejan la trayectoria de un punto.</li></ol>
<p><b>Qué más se puede simular.</b> También se pueden simular los engranajes, la rueda y cremallera, y las relaciones que valen solo mientras dos elementos se tocan (topes, levas).</p>
</details>
<details><summary>Glosario</summary>
<table class="fref"><thead><tr><th>Término</th><th>Significado</th></tr></thead><tbody><tr><td>Actuador</td><td>Elemento que mueve una parte del dibujo en el tiempo: rotacional (MR) o lineal (ML).</td></tr><tr><td>Capa</td><td>Grupo de elementos que se muestran u ocultan juntos.</td></tr><tr><td>Constructiva</td><td>Línea, círculo o arco de apoyo: se dibuja gris y no sale en el corte láser.</td></tr><tr><td>Contorno</td><td>Cadena de líneas, arcos y splines unidos por sus extremos; cerrado si vuelve a su inicio.</td></tr><tr><td>Cota conductora</td><td>Medida que obliga a la geometría a tener ese valor.</td></tr><tr><td>Cota de referencia</td><td>Medida que solo lee el valor actual (en cursiva).</td></tr><tr><td>Grado de libertad</td><td>Forma independiente en que un elemento puede moverse.</td></tr><tr><td>Matriz</td><td>Copias repetidas de una selección, en línea o alrededor de un centro.</td></tr><tr><td>Restricción</td><td>Relación geométrica que el solver mantiene siempre.</td></tr><tr><td>Solver</td><td>Motor que recoloca la geometría para cumplir todas las restricciones y cotas.</td></tr><tr><td>Spline</td><td>Curva suave que pasa por puntos del dibujo.</td></tr><tr><td>Vinculada</td><td>Copia que sigue al original al cambiarlo.</td></tr></tbody></table>
</details>
</details>`,empezar:`<details data-ch="empezar"><summary>Empezar</summary>
<p>Aprende a manejar la app: los gestos con el lápiz, el dedo y el ratón, las partes de la pantalla y cómo seleccionar.</p>
<details><summary>Apple Pencil o ratón</summary>
<p>El Apple Pencil (el lápiz) y el ratón dibujan y seleccionan.</p>
</details>
<details><summary>Dedo</summary>
<p>El dedo mueve el lienzo.</p>
<ul><li><b>Desplazar</b>: usa un dedo.</li><li><b>Zoom</b>: usa dos dedos y haz un pellizco.</li><li><b>Dibujar con el dedo</b>: activa <span class="hi" data-icon="hand" title="Dedo dibuja"></span> <b>Dedo dibuja</b> en el panel <a href="#" data-help="estilo" data-topic="vista">Vista</a>. Entonces el dedo también dibuja.</li></ul>
</details>
<details><summary>Ratón</summary>
<ul><li><b>Zoom</b>: gira la rueda.</li><li><b>Desplazar</b>: arrastra con el botón central o con el botón derecho. También puedes mantener Espacio y arrastrar.</li></ul>
</details>
<details><summary>Menú (☰)</summary>
<p><span class="hi" data-icon="menu" title="Menú"></span> <b>Menú (☰)</b> muestra u oculta el panel de herramientas de la derecha. El primer botón de la barra abre el <span class="hi" data-icon="list-tree" title="Árbol de elementos"></span> <a href="#" data-help="estilo" data-topic="árbol-de-elementos"><b>árbol de elementos</b></a>.</p>
<ul><li><b>Barra inferior</b>: explica la herramienta activa y muestra los datos del elemento seleccionado.</li><li><b>Botones de la barra</b>: a la derecha están deshacer, rehacer, borrar selección y ajustar vista.</li><li><b>Para seleccionar</b>: toca un elemento, o toca varios para sumarlos. Cada botón del panel se activa solo si la selección le sirve.</li></ul>
</details>
<details><summary>Lupa del dedo</summary>
<p>La lupa es un círculo con <b>zoom 2x</b>. Te deja apuntar con precisión con el dedo.</p>
<h4>Cómo se usa</h4>
<ol><li>Toca y <b>sostén</b> el dedo un cuarto de segundo, sin moverlo. Aparece un círculo con un <b>zoom 2x</b> de lo que hay bajo el dedo. El círculo queda desplazado hacia arriba para que el dedo no lo tape. La mira del centro marca el punto exacto.</li><li>Sin soltar, desliza el dedo para afinar.</li></ol>
<p>Si mueves el dedo antes de que aparezca el círculo, el gesto es un desplazamiento normal.</p>
<h4>Cuándo funciona</h4>
<ul><li><b>Con Dedo dibuja activo</b>: la lupa funciona con cualquier herramienta.</li><li><b>Con Dedo dibuja apagado</b>: la lupa funciona en <a href="#" data-help="seleccionar" data-topic="seleccionar-v"><b>Seleccionar</b></a>. Al soltar, se selecciona lo que quedó bajo la mira.</li></ul>
<p>Con <b>Dedo dibuja</b> activo y la herramienta Seleccionar, sostener es apuntar. Al soltar, se selecciona lo que quedó bajo la mira. No se mueve nada y no se hace cuadro. Para hacer un cuadro, arrastra de inmediato desde un lugar vacío.</p>
</details>
<details><summary>Aro del cursor</summary>
<p>El aro es el circulito que acompaña al lápiz (sobre la pantalla) o al ratón. También aparece con la herramienta <span class="hi" data-icon="select" title="Seleccionar"></span> <b>Seleccionar</b>, en la posición real del cursor.</p>
</details>
<details><summary>Ayuda y búsqueda</summary>
<p>El botón <span class="hi" data-icon="help" title="Ayuda y documentación"></span> <b>?</b> de la barra abre este manual. El índice de capítulos y temas queda a la izquierda, y el capítulo a la derecha.</p>
<ul><li><b>Buscador</b>: escribe una o más palabras. Las tildes y las mayúsculas no importan. Verás una lista de resultados con su capítulo y su tema. Toca uno para ir a él.</li><li><b>Ayuda de la herramienta activa</b>: el botón <b>?</b> de la barra inferior abre el tema de la herramienta que usas.</li><li><b>Ayuda de una ventana</b>: las ventanas de Datos, Archivos de GitHub, Insertar biblioteca, Gráfica y Actuador tienen su propio <b>?</b>. Ese botón abre el tema que explica la ventana.</li><li><b>¿Dónde está ese botón?</b>: toca el ícono de una herramienta en la ayuda. La ayuda se cierra y el botón se resalta en la pantalla. Si el botón está en un desplegable, el desplegable se abre. También aparece <b>Volver a la ayuda</b>.</li><li><b>Enlaces</b>: una referencia a otro capítulo o tema abre ese lugar. Una franja arriba te lleva de vuelta a donde estabas.</li></ul>
</details>
</details>`,guias:`<details data-ch="guias"><summary>Guías por tarea</summary>
<p>Cada guía resuelve una tarea concreta, paso a paso, con un dibujo de ejemplo que se abre en la app. Para el detalle de cada herramienta, sigue los enlaces al capítulo que la explica.</p>
<p>Al abrir un ejemplo, la app <b>enciende en <a href="#" data-help="estilo" data-topic="vista">Vista</a></b> lo que ese dibujo necesita mostrar (cotas, restricciones, textos o puntos) y te avisa. Si más adelante apagas una de esas opciones, las cotas, las etiquetas o los textos de las guías dejarán de verse: vuelve a encenderla en Vista.</p>
<details><summary>Dibujar una pieza que se adapta a sus medidas</summary>
<p>Una placa con un agujero centrado: al cambiar el largo o el alto, la placa se ajusta y el agujero se mantiene en el centro con un diámetro proporcional.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="pieza-parametrica">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Dibuja la placa con <span class="hi" data-icon="rect" title="Rectángulo"></span> <a href="#" data-help="dibujar" data-topic="rectángulo-b">Rectángulo</a>: toca dos esquinas opuestas. Queda con restricciones horizontal y vertical.</li><li>Selecciona una esquina y toca <span class="hi" data-icon="lock" title="Fijar / soltar"></span> <a href="#" data-help="restricciones" data-topic="fijar--soltar">Fijar / soltar</a>: así la placa no se desplaza al cambiar sus medidas.</li><li>Dibuja el agujero con <span class="hi" data-icon="circle" title="Círculo"></span> <a href="#" data-help="dibujar" data-topic="círculo-c">Círculo</a>, y una diagonal con <span class="hi" data-icon="cline" title="Línea constructiva"></span> <a href="#" data-help="dibujar" data-topic="línea-constructiva-k">Línea constructiva</a> entre esquinas opuestas.</li><li>Selecciona el centro del círculo y la diagonal, y aplica <span class="hi" data-icon="con-mid" title="Punto medio"></span> <a href="#" data-help="restricciones" data-topic="punto-medio">Punto medio</a>: el agujero queda en el centro de la placa.</li><li>Con <span class="hi" data-icon="dim-dist" title="Acotar"></span> <a href="#" data-help="cotas" data-topic="acotar-d">Acotar (D)</a>, toca los dos extremos de un lado para acotar el largo, y los de otro para el alto. Toca el círculo para acotar su diámetro.</li><li>Toca dos veces la cota del diámetro y escribe una fórmula con otra cota, por ejemplo <code>D2/3</code> (el diámetro es un tercio del alto). Ver <a href="#" data-help="cotas" data-topic="fórmulas">Fórmulas</a>.</li></ol>
<h4>Qué verás</h4>
<p>Si no ves las cotas (D1, D2, O1) o las etiquetas de las restricciones, enciende <b>Cotas</b> y <b>Restricciones</b> en <a href="#" data-help="estilo" data-topic="vista">Vista</a>. Toca dos veces la cota del largo o la del alto y cambia su valor: la placa se ajusta, el agujero sigue en el centro y su diámetro se recalcula.</p>
<h4>Para seguir</h4>
<ul><li>Qué hace cada tipo de cota: <a href="#" data-help="cotas">Cotas</a>.</li><li>Todas las relaciones geométricas: <a href="#" data-help="restricciones">Restricciones</a>.</li></ul>
</details>
<details><summary>Calcular con textos y gobernar una cota</summary>
<p>Un texto puede guardar un valor y hacer cuentas, y una cota puede leer ese valor: cambias un número y el dibujo se recalcula.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="calculo-y-cotas">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Con <span class="hi" data-icon="text" title="Texto"></span> <a href="#" data-help="calc" data-topic="escribir-un-texto-t">Texto (T)</a>, toca arriba del dibujo y escribe <code>ancho:120</code>; Enter. Lo que escribes es una ecuación: <code>ancho:120</code> define la variable.</li><li>En la entrada de abajo escribe <code>alto:ancho/2</code> y Enter, y después <code>area:ancho*alto=</code> y Enter: el <code>=</code> al final muestra el resultado (7200).</li><li>Dibuja un rectángulo y acota un lado horizontal y uno vertical (ver <a href="#" data-help="cotas" data-topic="acotar-d">Acotar (D)</a>).</li><li>Toca dos veces cada cota y, en lugar de un número, escribe <code>ancho</code> en la primera y <code>alto</code> en la segunda.</li><li>Para cambiar el dibujo, toca el texto <code>ancho:120</code>, escribe otro valor y Enter.</li></ol>
<h4>Qué verás</h4>
<p>Todo lo que depende de <code>ancho</code> se recalcula: el alto, el área y las dos cotas del rectángulo.</p>
<h4>Importante: el orden de lectura</h4>
<p>Una variable vale desde el lugar de la página donde se define, leyendo de arriba a abajo. Por eso los textos que definen variables van <b>arriba</b> de lo que las usa. Ver <a href="#" data-help="calc" data-topic="orden-de-lectura">Orden de lectura</a>.</p>
<h4>Para seguir</h4>
<ul><li>Todo lo que se puede escribir en un texto: <a href="#" data-help="calc">Texto y cálculo</a>.</li><li>Las funciones disponibles: <a href="#" data-help="funcs">Funciones y operadores</a>.</li></ul>
</details>
<details><summary>Resolver ecuaciones</summary>
<p>Un sistema de ecuaciones se resuelve en un texto, sin salir del dibujo.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="ecuaciones">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Con <span class="hi" data-icon="text" title="Texto"></span> Texto (T), define cada incógnita con un valor inicial: <code>x:1</code> y <code>y:1</code>.</li><li>Escribe <code>solve(x+y==10; x-y==2; x; y)=</code> y Enter. Las ecuaciones llevan <code>==</code>; los nombres sueltos son las incógnitas.</li><li>El texto muestra la solución: <code>x=6; y=4</code>.</li><li>Prueba un sistema que no es lineal: <code>a:2</code>, <code>b:2</code> y <code>solve(a*b==12; a+b==7; a; b)=</code>.</li></ol>
<h4>Qué verás</h4>
<p>El segundo sistema tiene dos soluciones (3 y 4, o 4 y 3): la que aparece depende del valor inicial que le diste a <code>a</code> y <code>b</code>.</p>
<h4>Para seguir</h4>
<ul><li>Todas las formas de <code>solve</code>: <a href="#" data-help="funcs" data-topic="ecuaciones">Ecuaciones</a>.</li></ul>
</details>
<details><summary>Dibujar un polígono de fuerzas con vectores</summary>
<p>Tres fuerzas puestas punta con cola y su resultante: al mover un punto, las magnitudes se actualizan.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="poligono-de-fuerzas">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Dibuja con <span class="hi" data-icon="line" title="Línea"></span> Línea (L) tres líneas encadenadas (el final de una es el inicio de la siguiente) y una cuarta del primer punto al último.</li><li>Convierte cada línea en vector: selecciona la línea y <b>uno de sus extremos</b>, que será la <b>cabeza</b> (el extremo hacia donde apunta la fuerza), y elige <span class="hi" data-icon="vector" title="Vector"></span> <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a> en el desplegable de Línea. Es el mismo gesto de la <a href="#" data-help="dibujar" data-topic="cabeza-y-cola">línea indicativa y el actuador lineal</a>.</li><li>Cada vector muestra su magnitud como texto en el punto medio. El cuarto, de la cola del primero a la cabeza del último, es la resultante.</li><li>Arrastra un punto: las magnitudes se actualizan solas.</li></ol>
<h4>Qué verás</h4>
<p>Las magnitudes (D1, D2…) son cotas de referencia con nombre, así que puedes usarlas en fórmulas y en textos.</p>
<h4>Para seguir</h4>
<ul><li>Unidad y escala de un vector (por ejemplo, kN): <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a>.</li></ul>
</details>
<details><summary>Mover un mecanismo y graficar su movimiento</summary>
<p>Una manivela que gira con un actuador, y una gráfica de la altura y la posición horizontal de su extremo.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="manivela-y-grafica">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Dibuja una línea desde un punto (O) hasta otro (A), fija O con <span class="hi" data-icon="lock" title="Fijar / soltar"></span> <a href="#" data-help="restricciones" data-topic="fijar--soltar">Fijar / soltar</a> y acota la longitud (ver <a href="#" data-help="cotas" data-topic="acotar-d">Acotar (D)</a>).</li><li>Con <span class="hi" data-icon="act-r" title="Actuador rotacional"></span> <a href="#" data-help="simulaciones" data-topic="actuadores">Actuador MR</a>, toca la línea y su extremo O, que será el centro de giro.</li><li>En su ventana escribe el desplazamiento respecto al tiempo: <code>90*t</code> (grados; un cuarto de vuelta por segundo).</li><li>Con <span class="hi" data-icon="graph" title="Gráfica"></span> <a href="#" data-help="simulaciones" data-topic="gráficas">Gráficas</a>, toca donde va la esquina de la gráfica y escribe una relación por línea: <code>p2.y vs t</code> y <code>p2.x vs t</code> (<code>p2</code> es el nombre de A, que ves en el <a href="#" data-help="estilo" data-topic="árbol-de-elementos">árbol de elementos</a>).</li><li>Toca <span class="hi" data-icon="play" title="Simulación"></span> Simulación y ▶ para reproducir.</li></ol>
<h4>Qué verás</h4>
<p>A da vueltas alrededor de O, y la gráfica traza dos ondas desfasadas: altura y posición horizontal contra el tiempo. Al detener, el dibujo vuelve a como estaba.</p>
<h4>Para seguir</h4>
<ul><li>Rodadura, engranajes y cremallera: <a href="#" data-help="simulaciones">Simulaciones gráficas</a>.</li><li>Una rueda que rueda sin deslizar: <a href="#" data-example="cicloide-rodando">Abrir el ejemplo de la cicloide</a>.</li></ul>
</details>
<details><summary>Preparar una pieza para corte láser</summary>
<p>Las líneas de corte y las de marcado (un pliegue, por ejemplo) se separan por color y tipo de línea.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="corte-laser">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Dibuja la pieza: el contorno, los agujeros y la línea de pliegue.</li><li>Selecciona las líneas de corte y dales un estilo (por ejemplo, rojo y continua) en el panel <a href="#" data-help="estilo" data-topic="estilo">Estilo</a>.</li><li>Selecciona la línea de pliegue y dale otro estilo (por ejemplo, azul y discontinua).</li><li>En el <a href="#" data-help="archivo" data-topic="botón-archivo">botón Archivo</a> elige <span class="hi" data-icon="export" title="Exportar"></span> <b>Exportar…</b> y luego <span class="hi" data-icon="laser" title="SVG para corte láser"></span> <b>SVG para corte láser</b>.</li><li>Cada clase de línea (tipo, color y grosor) se manda a <b>Corte</b>, <b>Marcado</b> u <b>Omitir</b>: asigna Corte a las rojas y Marcado a la azul.</li></ol>
<h4>Qué verás</h4>
<p>Un SVG a escala real en milímetros, con dos grupos, «corte» y «marcado». No salen cotas, textos, puntos ni rellenos. Más detalle en <a href="#" data-help="archivo" data-topic="svg-cut">SVG CUT</a>.</p>
</details>
<details><summary>Hacer una consola de texto</summary>
<p>Un texto que muestra varias líneas calculadas, como el estado de un juego o un panel de datos.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="consola-de-texto">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Define las variables que quieres mostrar, cada una en su texto: <code>$$n:3$$</code>.</li><li>En otro texto, define un vector de cadenas: <code>$$consola:["ESTADO", "Vidas: "+num2str(n), "Puntos: "+num2str(n*100)]$$</code>. Cada cadena será una línea (ver <a href="#" data-help="funcs">Funciones y operadores</a>).</li><li>Crea un tercer texto que sea solo <code>$$consola=$$</code>.</li><li>Dale doble toque, activa <i>Mostrar solo el resultado</i> y elige una fuente monoespaciada y los colores de fuente y de fondo (ver <a href="#" data-help="calc" data-topic="fuente-y-formato-del-texto">Fuente y formato del texto</a>).</li></ol>
<h4>Qué verás</h4>
<p>Tres líneas de texto normal: «ESTADO», «Vidas: 3» y «Puntos: 300», sobre el fondo que elegiste. Cambia <code>n</code> y la consola se actualiza sola.</p>
<h4>Para seguir</h4>
<ul><li>Un vector de cadenas que empieza y termina con tres comillas invertidas se dibuja como bloque de código.</li><li>Para que la consola reaccione a lo que escribes, ver <a href="#" data-help="funcs" data-topic="datos-entre-dibujos">Datos entre dibujos</a>.</li></ul>
</details>
<details><summary>Recordar un valor entre cambios y reproducir un sonido</summary>
<p>Un contador que no se pierde al cerrar el dibujo, y un sonido que suena cuando algo cambia.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="contador-y-sonido">Abrir el ejemplo</a>. Al abrirlo escribe el dato <code>contador</code> y copia el sonido <code>ding</code> a este dispositivo (si ya tienes otro <code>ding</code>, se queda el tuyo).</p>
<h4>Pasos</h4>
<ol><li>Escribe <code>$$c:rfile(contador; 0)$$</code>: lee el dato «contador», o vale 0 si todavía no existe.</li><li>Escribe <code>$$wfile(c+1; contador)=$$</code>: guarda ese valor más 1. El resultado es 1 y solo importa que se ejecute.</li><li>Escribe <code>$$c=$$</code> para ver el valor que se leyó.</li><li>Abre <span class="hi" data-icon="folder-open" title="Datos"></span> <b>Archivo → Datos…</b>: ya aparece <code>contador</code> (ver <a href="#" data-help="archivo" data-topic="datos-del-dispositivo">Datos del dispositivo</a>).</li><li>Un audio se agrega con <b>Importar…</b> y se le da un nombre; el ejemplo ya trae uno llamado <code>ding</code>. Escribe <code>$$play("ding")=$$</code> para reproducirlo (ver <a href="#" data-help="funcs" data-topic="sonidos">Sonidos</a>).</li></ol>
<h4>Qué verás</h4>
<p><code>c</code> sube de uno en uno cada vez que confirmas un cambio en el dibujo, y el dato sobrevive aunque cierres la app. Arrastrar o simular no escribe el dato: solo los cambios confirmados.</p>
<h4>Para seguir</h4>
<ul><li>Los datos son comunes a todos los dibujos del dispositivo: dos dibujos pueden compartir un valor.</li><li>Un nombre armado con una variable, como <code>play(n)</code>, no viaja con el dibujo.</li></ul>
</details>
<details><summary>Repetir un agujero alrededor de un centro</summary>
<p>Seis agujeros iguales en una brida, que cambian todos juntos al modificar uno.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="patron-circular">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Dibuja con <span class="hi" data-icon="circle" title="Círculo"></span> el contorno de la brida y fija su centro O con <span class="hi" data-icon="lock" title="Fijar / soltar"></span> <a href="#" data-help="restricciones" data-topic="fijar--soltar">Fijar / soltar</a>.</li><li>Dibuja un círculo pequeño (el agujero) y acota su distancia a O y su radio (ver <a href="#" data-help="cotas" data-topic="acotar-d">Acotar (D)</a>).</li><li>Selecciona el agujero y elige <span class="hi" data-icon="array-circ" title="Matriz circular"></span> <a href="#" data-help="dividir" data-topic="matriz-circular">Matriz circular</a>.</li><li>Toca O como <b>Centro</b>, deja <b>Ángulo total</b> en 360° y escribe <b>Número total</b> 6.</li><li>Deja activas las <a href="#" data-help="dividir" data-topic="copias-vinculadas">copias vinculadas</a>.</li></ol>
<h4>Qué verás</h4>
<p>Seis agujeros a 60° uno del otro. Cambia la cota de distancia o el radio de uno y los seis lo siguen.</p>
<h4>Para seguir</h4>
<ul><li>Para una fila en vez de un círculo: <a href="#" data-help="dividir" data-topic="matriz-lineal">Matriz lineal</a>.</li><li>Para quitar la relación entre copias: <a href="#" data-help="dividir" data-topic="sin-vincular">Sin vincular</a>.</li></ul>
</details>
<details><summary>Redondear las esquinas de una placa</summary>
<p>Una placa rectangular con las cuatro esquinas redondeadas, cuyo radio se gobierna desde una sola cota.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="placa-redondeada">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Dibuja la placa con <span class="hi" data-icon="rect" title="Rectángulo"></span> y acota su largo y su alto (ver <a href="#" data-help="cotas" data-topic="acotar-d">Acotar (D)</a>). Fija una esquina para que no se mueva.</li><li>Selecciona las cuatro esquinas (sus puntos) y elige <span class="hi" data-icon="fillet" title="Redondeo"></span> <a href="#" data-help="seleccionar" data-topic="redondeo-f-y-chaflán">Redondeo (F)</a>.</li><li>Escribe el radio, por ejemplo <code>8</code>. Cada esquina queda con un arco tangente y su propia cota de radio (R1 a R4).</li><li>Para que las cuatro valgan lo mismo, da doble toque a R2, R3 y R4 y escribe la fórmula <code>R1'mm</code> (con la unidad, sus etiquetas dicen «R8 mm»).</li></ol>
<h4>Qué verás</h4>
<p>Cuatro arcos de radio 8. Cambia R1 y las cuatro esquinas lo siguen; cambia el largo o el alto y la placa sigue redondeada.</p>
<h4>Para seguir</h4>
<ul><li>Si el radio no cabe en la esquina, la app avisa y te dice el máximo.</li><li>Para unir con una línea en vez de un arco, usa el chaflán (mismo botón, <a href="#" data-help="seleccionar" data-topic="redondeo-f-y-chaflán">Redondeo y Chaflán</a>).</li><li>Un círculo o una elipse completa no se redondean.</li></ul>
</details>
<details><summary>Dibujar una curva suave por puntos</summary>
<p>Un spline que pasa por puntos reales del dibujo y que se deforma al arrastrarlos.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="curva-suave">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Elige <span class="hi" data-icon="spline" title="Spline"></span> <a href="#" data-help="dibujar" data-topic="spline-s">Spline (S)</a> y toca los puntos por donde debe pasar la curva.</li><li>Para terminar, toca otra vez el último punto (o Esc). Tocar el primero la cierra.</li><li>Fija los dos extremos con <span class="hi" data-icon="lock" title="Fijar / soltar"></span> <a href="#" data-help="restricciones" data-topic="fijar--soltar">Fijar / soltar</a> si quieres que no se muevan.</li><li>Arrastra un punto del medio: la curva se deforma y el resto del dibujo sigue.</li><li>Con el spline seleccionado, abre el desplegable de Spline y elige <b>Cerrar / abrir</b> (ver <a href="#" data-help="splines" data-topic="cerrar--abrir">Cerrar / abrir</a>).</li></ol>
<h4>Qué verás</h4>
<p>Una curva suave que pasa exactamente por cada punto. Abierta, no se curva en los extremos; cerrada, es suave en toda la vuelta, sin esquina en la unión.</p>
<h4>Para seguir</h4>
<ul><li>Una curva paralela a distancia fija (el rodillo de una leva): <a href="#" data-help="splines" data-topic="equidistante">Equidistante</a>.</li><li>La trayectoria de un punto que se mueve, convertida en spline: <a href="#" data-help="splines" data-topic="trazar-punto">Trazar punto</a>.</li></ul>
</details>
<details><summary>Acotar en pulgadas y ver el dibujo más pequeño</summary>
<p>Cotas que dicen una unidad (pulgadas) mientras el dibujo mide lo real, y una cota que se dibuja a escala.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="cotas-en-pulgadas">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>Dibuja la placa y fija una esquina. Da doble toque a la cota del largo y escribe el valor con su unidad: <code>4'in</code> (el apóstrofo une el valor y la unidad). Haz lo mismo con el alto: <code>2'in</code>.</li><li>Dibuja una línea larga y acótala con <code>126'in</code>. A tamaño real (3200,4 mm) no cabe en una hoja carta, que deja 165,9 mm útiles con márgenes de 25 mm.</li><li>Edita esa cota y añade la escala entre corchetes: <code>126'in[*0.05]</code> (ver <a href="#" data-help="cotas" data-topic="cota-a-escala">Cota a escala</a>).</li><li>Para cambiar solo la unidad con la que se lee una cota, usa <b>Unidad de la cota</b> en su ventana (ver <a href="#" data-help="cotas" data-topic="cota-con-unidad">Cota con unidad</a>).</li></ol>
<h4>Qué verás</h4>
<p>La placa dice «4 in» y «2 in», y el dibujo (en mm) mide 101,6 por 50,8. La línea larga se dibuja a 1:20: mide 160,02, cabe en la hoja y su cota sigue diciendo «126 in», <u>subrayada</u> para avisar que no está a escala real.</p>
<h4>Para seguir</h4>
<ul><li>Una cota sin unidad entra a las fórmulas como número; para sumarla a una con unidad, dale la unidad en la fórmula (<code>D1'mm+D2</code>). Ver <a href="#" data-help="cotas" data-topic="cotas-con-unidad-en-fórmulas">Cotas con unidad en fórmulas</a>.</li><li>En una cota de solo lectura, la unidad solo cambia la etiqueta.</li></ul>
</details>
<details><summary>Dibujar fuerzas a escala</summary>
<p>Dos fuerzas en kN dibujadas con una escala de representación que se cambia en un solo lugar.</p>
<p><b>Ejemplo:</b> <a href="#" data-example="escala-de-fuerzas">Abrir el ejemplo</a>.</p>
<h4>Pasos</h4>
<ol><li>En un texto, define la escala como variable: <code>$$eF:1'mm/kN$$</code> (cada kN se dibuja con 1 mm).</li><li>Dibuja una línea horizontal y acótala con la fuerza y la escala: <code>30'kN[*eF]</code>.</li><li>Haz lo mismo con otra línea: <code>45'kN[*eF]</code>.</li><li>Cambia <code>eF</code> a <code>2'mm/kN</code>: las dos líneas se alargan al doble.</li></ol>
<h4>Qué verás</h4>
<p>Las cotas dicen «30 kN» y «45 kN», y las líneas miden 30 y 45 mm. A diferencia de una escala de reducción, la cota <b>no</b> se subraya: está a la escala que declaraste.</p>
<h4>Para seguir</h4>
<ul><li><code>eF</code> se lee en el <a href="#" data-help="calc" data-topic="orden-de-lectura">orden de lectura</a>: si la redefines más abajo, las cotas que están antes siguen usando la anterior.</li><li>Sin escala, <code>30'kN</code> mediría 30000 (en el SI) y la app lo avisa con ⚠. Ver <a href="#" data-help="cotas" data-topic="escala-con-unidades">Escala con unidades</a>.</li><li>Los vectores usan la misma escala: <a href="#" data-help="guias" data-topic="dibujar-un-polígono-de-fuerzas-con-vectores">Polígono de fuerzas</a>.</li></ul>
</details>
<details><summary>Crear una biblioteca de funciones y usarla en otro dibujo</summary>
<p>Funciones que defines una vez y reutilizas en cualquier dibujo, con un prefijo corto (el alias).</p>
<p><b>Ejemplos:</b> <a href="#" data-example="biblioteca-geometria">la biblioteca</a> y <a href="#" data-example="usar-biblioteca">un dibujo que la usa</a>. El segundo lleva una copia ya insertada; no viene de GitHub.</p>
<h4>Pasos</h4>
<ol><li>En un dibujo nuevo, define tus funciones en textos: <code>$$AreaCirculo(Dext):pi*Dext^2/4$$</code> y <code>$$AreaAnillo(Dext; Dint):AreaCirculo(Dext)-AreaCirculo(Dint)$$</code>. Puedes dejar una prueba, <code>$$ejemplo:AreaAnillo(50; 30)=$$</code>: los ejemplos no viajan con la biblioteca.</li><li>En <b>Configuración → Biblioteca</b> marca «Es una biblioteca» y llena la ficha: nombre, <b>alias</b> (<code>GEO</code>), autor y descripción (ver <a href="#" data-help="simulaciones" data-topic="crear-una-biblioteca">Crear una biblioteca</a>).</li><li>Revisa lo <b>público</b>: por defecto, las funciones y scripts. Lo que esas necesitan viaja también, como privado.</li><li>Elige <b>Guardar en GitHub</b>: queda en la carpeta <code>MyLibrary/</code> con una versión que sube sola (v1, v2…). Antes tienes que <a href="#" data-help="archivo" data-topic="github">configurar GitHub</a>.</li><li>En otro dibujo, elige <b><a href="#" data-help="archivo" data-topic="botón-archivo">Archivo</a> → Insertar biblioteca…</b>, escógela y confirma el alias.</li><li>Usa sus nombres con el alias: <code>$$GEO.AreaAnillo(50; 30)=$$</code>.</li></ol>
<h4>Qué verás</h4>
<p>Un bloque <code>▸ Geometría básica (GEO) · v1</code> con una copia de las definiciones, que funciona sin red. El prefijo <code>GEO.</code> se dibuja en gris y el cálculo da 1256,6 para el anillo y 78,54 para el círculo de diámetro 10.</p>
<h4>Para seguir</h4>
<ul><li>Si cambias la biblioteca y la guardas de nuevo, los dibujos que la usan muestran <code>⟳ v2</code>. En las propiedades del bloque, «Actualizar» trae la versión nueva y antes avisa qué nombres cambian (ver <a href="#" data-help="simulaciones" data-topic="actualizar">Actualizar</a>).</li><li>Una biblioteca no debería depender de las cotas ni de las medidas de su dibujo: la revisión antes de guardar te lo avisa.</li><li>Para escribir el nombre sin acordarte de él, usa las sugerencias <code>ƒx</code> (<a href="#" data-help="calc">Texto y cálculo</a>).</li></ul>
</details>
<details><summary>Guardar, abrir y compartir tus dibujos</summary>
<p>Tus dibujos se guardan como archivos <code>.json</code>, y puedes llevarlos a otro dispositivo con GitHub.</p>
<h4>Pasos</h4>
<ol><li>Abre el <span class="hi" data-icon="save" title="Archivo"></span> <a href="#" data-help="archivo" data-topic="botón-archivo">botón Archivo</a> y elige <b>Guardar (.json)</b>: te pide un nombre y descarga el archivo.</li><li>Para abrirlo, elige <b>Abrir…</b> y selecciona el archivo.</li><li>Para tenerlo en otro dispositivo y con historial, configura <a href="#" data-help="archivo" data-topic="github">GitHub</a> una vez (repositorio, rama, carpeta y un token) y usa <b>Guardar en GitHub</b> y <b>Abrir de GitHub</b>.</li><li>Los datos que guardan <code>wfile</code> y <code>rfile</code>, y los audios, están en <a href="#" data-help="archivo" data-topic="datos-del-dispositivo">Datos del dispositivo</a>.</li></ol>
<h4>Qué verás</h4>
<p>La app también recuerda el último dibujo en este navegador, pero ese guardado es solo local: guarda un archivo para tener un respaldo.</p>
</details>
</details>`,desplegables:`<details data-ch="desplegables"><summary>Botones desplegables</summary>
<p>Todos los grupos de herramientas de la barra, con lo que trae cada uno y dónde se explica cada herramienta.</p>
<details><summary>Cómo funcionan</summary>
<p>Los botones con una esquina marcada son <b>desplegables</b>: muestran la última herramienta usada del grupo.</p>
<p>Toca la esquina, vuelve a tocar el botón cuando ya está activo, o mantenlo presionado para ver las demás.</p>
<p>Algunos elementos de un desplegable no son herramientas sino <b>acciones</b>: se ejecutan al tocarlos y no quedan activos (por ejemplo, Filtrar, Guardar o Cerrar / abrir el spline).</p>
<p>En el grupo <b>Spline</b>, la última acción usada también queda en el botón: al tocarlo se ejecuta de nuevo, y si en ese momento no aplica, se abre la lista.</p>
<p>Si no encuentras un botón, toca su ícono en la ayuda. La ayuda se cierra, el desplegable se abre y el botón se resalta (ver <a href="#" data-help="empezar" data-topic="ayuda-y-búsqueda">Ayuda y búsqueda</a>).</p>
</details>
<details><summary>Los grupos de un vistazo</summary>
<table class="fref"><thead><tr><th>Grupo</th><th>Contiene</th></tr></thead><tbody><tr><td><a href="#" data-help="desplegables" data-topic="seleccionar">Seleccionar</a></td><td>Seleccionar y Filtrar</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="línea">Línea</a></td><td>Línea, Vector, Línea de punto medio y Línea constructiva</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="círculo">Círculo</a></td><td>Círculo, Círculo perimetral y Círculo constructivo</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="arco">Arco</a></td><td>Arco por centro y extremos, Arco por 3 puntos y los dos constructivos</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="elipse">Elipse</a></td><td>Elipse y Elipse parcial</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="rectángulo">Rectángulo</a></td><td>Rectángulo por diagonal y Rectángulo de centro</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="spline-y-trazados">Spline y trazados</a></td><td>Spline, trayectorias de un punto, cerrar o abrir y equidistante</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="redondeo-y-chaflán">Redondeo y chaflán</a></td><td>Redondeo y Chaflán</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="copiar-y-pegar">Copiar y pegar</a></td><td>Copiar y Pegar</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="actuadores-y-simulación">Actuadores y simulación</a></td><td>Actuador MR, Actuador ML, Gráfica y Simulación</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="archivo">Archivo</a></td><td>Guardar, abrir, GitHub, insertar, datos y exportar</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="3d">3D</a></td><td>Ventana 3D y Extrusión</td></tr></tbody></table>
</details>
<details><summary>Seleccionar</summary>
<ul><li><span class="hi" data-icon="select" title="Seleccionar"></span> <b>Seleccionar y arrastrar (V)</b>: ver <a href="#" data-help="seleccionar" data-topic="seleccionar-v">Seleccionar (V)</a>.</li><li><span class="hi" data-icon="filter" title="Filtrar"></span> <b>Filtrar la selección…</b>: elige qué se puede seleccionar. Es una acción. Ver <a href="#" data-help="seleccionar" data-topic="filtrar">Filtrar</a>.</li></ul>
</details>
<details><summary>Línea</summary>
<ul><li><span class="hi" data-icon="line" title="Línea"></span> <b>Línea (L)</b>: ver <a href="#" data-help="dibujar" data-topic="línea-l">Línea (L)</a>.</li><li><span class="hi" data-icon="vector" title="Vector"></span> <b>Vector (W)</b>: una línea con cabeza de flecha y magnitud. Con una línea seleccionada, la convierte en vector. Ver <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a>.</li><li><span class="hi" data-icon="mline" title="Línea de punto medio"></span> <b>Línea de punto medio (M)</b>: ver <a href="#" data-help="dibujar" data-topic="línea-de-punto-medio-m">Línea de punto medio (M)</a>.</li><li><span class="hi" data-icon="cline" title="Línea constructiva"></span> <b>Línea constructiva (K)</b>: ver <a href="#" data-help="dibujar" data-topic="línea-constructiva-k">Línea constructiva (K)</a>.</li></ul>
</details>
<details><summary>Círculo</summary>
<ul><li><span class="hi" data-icon="circle" title="Círculo"></span> <b>Círculo (C)</b>: ver <a href="#" data-help="dibujar" data-topic="círculo-c">Círculo (C)</a>.</li><li><span class="hi" data-icon="circle3" title="Círculo perimetral"></span> <b>Círculo perimetral (3 puntos)</b>: ver <a href="#" data-help="dibujar" data-topic="círculo-perimetral">Círculo perimetral</a>.</li><li><span class="hi" data-icon="ccircle" title="Círculo constructivo"></span> <b>Círculo constructivo</b>: ver <a href="#" data-help="dibujar" data-topic="círculo-y-arcos-constructivos">Círculo y arcos constructivos</a>.</li></ul>
</details>
<details><summary>Arco</summary>
<ul><li><span class="hi" data-icon="arc-c" title="Arco por centro y extremos"></span> <b>Arco por centro y extremos (R)</b>: ver <a href="#" data-help="dibujar" data-topic="arco-por-centro-y-extremos-r">Arco por centro y extremos (R)</a>.</li><li><span class="hi" data-icon="arc-3" title="Arco por 3 puntos"></span> <b>Arco por 3 puntos (A)</b>: ver <a href="#" data-help="dibujar" data-topic="arco-por-3-puntos-a">Arco por 3 puntos (A)</a>.</li><li><span class="hi" data-icon="carcc" title="Arco constructivo por centro y extremos"></span> <b>Arco constructivo por centro y extremos</b> y <span class="hi" data-icon="carc3" title="Arco constructivo por 3 puntos"></span> <b>Arco constructivo por 3 puntos</b>: ver <a href="#" data-help="dibujar" data-topic="círculo-y-arcos-constructivos">Círculo y arcos constructivos</a>.</li></ul>
</details>
<details><summary>Elipse</summary>
<ul><li><span class="hi" data-icon="ellipse" title="Elipse"></span> <b>Elipse: centro y dos ejes (O)</b>: ver <a href="#" data-help="dibujar" data-topic="elipse-o">Elipse (O)</a>.</li><li><span class="hi" data-icon="earc" title="Elipse parcial"></span> <b>Elipse parcial (arco elíptico)</b>: ver <a href="#" data-help="dibujar" data-topic="elipse-parcial">Elipse parcial</a>.</li></ul>
</details>
<details><summary>Rectángulo</summary>
<ul><li><span class="hi" data-icon="rect" title="Rectángulo"></span> <b>Rectángulo por diagonal (B)</b>: ver <a href="#" data-help="dibujar" data-topic="rectángulo-b">Rectángulo (B)</a>.</li><li><span class="hi" data-icon="rect-c" title="Rectángulo de centro"></span> <b>Rectángulo de centro</b>: ver <a href="#" data-help="dibujar" data-topic="rectángulo-de-centro">Rectángulo de centro</a>.</li></ul>
</details>
<details><summary>Spline y trazados</summary>
<ul><li><span class="hi" data-icon="spline" title="Spline"></span> <b>Spline por puntos (S)</b>: ver <a href="#" data-help="dibujar" data-topic="spline-s">Spline (S)</a>.</li><li><span class="hi" data-icon="trace" title="Trazar punto"></span> <b>Trazar punto (activar o quitar)</b>: ver <a href="#" data-help="splines" data-topic="trazar-punto">Trazar punto</a>.</li><li><span class="hi" data-icon="trash" title="Borrar trayectoria"></span> <b>Borrar trayectoria</b>: ver <a href="#" data-help="splines" data-topic="botón-spline">Botón Spline</a>.</li><li><span class="hi" data-icon="mark-reset" title="Reiniciar marcas"></span> <b>Reiniciar marcas</b>: ver <a href="#" data-help="restricciones" data-topic="reiniciar-marcas">Reiniciar marcas</a>.</li><li><span class="hi" data-icon="spline" title="Trazado a spline"></span> <b>Trazado a spline…</b>: convierte una trayectoria en un spline. Ver <a href="#" data-help="splines" data-topic="trazar-punto">Trazar punto</a>.</li><li><span class="hi" data-icon="spline-closed" title="Cerrar o abrir el spline"></span> <b>Cerrar o abrir el spline</b>: ver <a href="#" data-help="splines" data-topic="cerrar--abrir">Cerrar / abrir</a>.</li><li><span class="hi" data-icon="offset" title="Equidistante"></span> <b>Equidistante…</b>: ver <a href="#" data-help="splines" data-topic="equidistante">Equidistante</a>.</li></ul>
</details>
<details><summary>Redondeo y chaflán</summary>
<ul><li><span class="hi" data-icon="fillet" title="Redondeo"></span> <b>Redondeo (F)</b>: toca una esquina, o dos elementos, y teclea el radio.</li><li><span class="hi" data-icon="chamfer" title="Chaflán"></span> <b>Chaflán</b>: toca una esquina y teclea la distancia.</li></ul>
<p>Los dos se explican en <a href="#" data-help="seleccionar" data-topic="redondeo-f-y-chaflán">Redondeo (F) y Chaflán</a>.</p>
</details>
<details><summary>Copiar y pegar</summary>
<ul><li><span class="hi" data-icon="copy" title="Copiar"></span> <b>Copiar la selección (Ctrl+C)</b>. Es una acción.</li><li><span class="hi" data-icon="paste" title="Pegar"></span> <b>Pegar (Ctrl+V)</b>: toca el punto donde va el centro de lo copiado.</li><li><span class="hi" data-icon="copy-uni" title="Copiar legible"></span> <b>Copiar como texto legible</b>: copia al portapapeles los textos seleccionados, con sus resultados, con símbolos comunes (x⁵ − 10x³ + 15x, √2, ≤). Sirve para pegarlos en un correo o un post. Es una acción.</li><li><span class="hi" data-icon="copy-tex" title="Copiar LaTeX"></span> <b>Copiar en LaTeX</b>: copia lo mismo, en LaTeX ($x^{5} - 10x^{3} + 15x$). Sirve para Overleaf, GitHub o foros con fórmulas.</li><li><span class="hi" data-icon="copy-acad" title="Copiar A-CAD"></span> <b>Copiar en la escritura de A-CAD</b>: copia lo mismo, tal como se escribe en A-CAD (x^5-10*x^3+15*x). Sirve para pegarlo en otro dibujo.</li></ul>
<p>Ver <a href="#" data-help="seleccionar" data-topic="copiar--pegar">Copiar / Pegar</a>.</p>
</details>
<details><summary>Actuadores y simulación</summary>
<ul><li><span class="hi" data-icon="act-r" title="Actuador rotacional"></span> <b>Actuador MR</b>: ver <a href="#" data-help="simulaciones" data-topic="mr-rotacional">MR (rotacional)</a>.</li><li><span class="hi" data-icon="act-l" title="Actuador lineal"></span> <b>Actuador ML</b>: ver <a href="#" data-help="simulaciones" data-topic="ml-lineal">ML (lineal)</a>.</li><li><span class="hi" data-icon="graph" title="Gráfica"></span> <b>Gráfica</b>: ver <a href="#" data-help="simulaciones" data-topic="gráficas">Gráficas</a>.</li><li><span class="hi" data-icon="table" title="Tabla"></span> <b>Tabla</b>: toca donde va su esquina superior izquierda y escribe la expresión de los datos (por ejemplo <code>calendar(2026)</code>); la cabecera, las columnas de etiquetas y el pie son entradas aparte y opcionales. Una celda que guarda una matriz se dibuja como sub-tabla con el estilo de su celda.</li><li><span class="hi" data-icon="play" title="Simulación"></span> <b>Simulación</b>: ver <a href="#" data-help="simulaciones" data-topic="simulación">Simulación</a>.</li></ul>
</details>
<details><summary>Archivo</summary>
<p>El botón <b>Archivo</b> solo abre el desplegable: no ejecuta nada por sí mismo. Todo lo que trae es una acción.</p>
<p>El desplegable está ordenado en secciones:</p>
<ul><li><span class="hi" data-icon="file-plus" title="Nuevo dibujo"></span> <b>Nuevo dibujo</b>, <span class="hi" data-icon="folder-open" title="Abrir"></span> <b>Abrir…</b> y <span class="hi" data-icon="save" title="Guardar"></span> <b>Guardar (.acad)</b>: ver <a href="#" data-help="archivo" data-topic="guardar--abrir">Guardar / Abrir</a>.</li><li><b>GitHub</b>: <span class="hi" data-icon="gh-open" title="Abrir de GitHub"></span> <b>Abrir de GitHub…</b>, <span class="hi" data-icon="gh-save" title="Guardar en GitHub"></span> <b>Guardar en GitHub…</b> y <span class="hi" data-icon="props" title="Configurar GitHub"></span> <b>Configurar GitHub…</b>: ver <a href="#" data-help="archivo" data-topic="github">GitHub</a>.</li><li><b>Insertar</b>: <span class="hi" data-icon="image-plus" title="Insertar imagen"></span> <b>Insertar imagen…</b> (ver <a href="#" data-help="seleccionar" data-topic="imágenes">Imágenes</a>) e <span class="hi" data-icon="library" title="Insertar biblioteca"></span> <b>Insertar biblioteca…</b> (ver <a href="#" data-help="simulaciones" data-topic="bibliotecas">Bibliotecas</a>).</li><li><span class="hi" data-icon="database" title="Datos"></span> <b>Datos…</b>: ver <a href="#" data-help="archivo" data-topic="datos-del-dispositivo">Datos del dispositivo</a>.</li><li><span class="hi" data-icon="export" title="Exportar"></span> <b>Exportar…</b>: abre un cuadro con estos formatos: <span class="hi" data-icon="pdf" title="PDF"></span> PDF, <span class="hi" data-icon="png" title="PNG"></span> PNG, <span class="hi" data-icon="svg" title="SVG"></span> SVG, <span class="hi" data-icon="laser" title="SVG para corte láser"></span> SVG para corte láser, <span class="hi" data-icon="dxf" title="DXF"></span> DXF y <span class="hi" data-icon="onelab" title="ONELAB"></span> ONELAB. Ver <a href="#" data-help="archivo" data-topic="exportar">Exportar</a>.</li></ul>
</details>
<details><summary>3D</summary>
<ul><li><span class="hi" data-icon="win3d" title="Ventana 3D"></span> <b>Ventana 3D</b>: toca donde va su esquina superior izquierda. Luego toca uno de sus tres planos para dibujar en él. Ver <a href="#" data-help="simulaciones" data-topic="ventana-3d">Ventana 3D</a>.</li><li><span class="hi" data-icon="extrude" title="Extrusión"></span> <b>Extrusión…</b>: da altura a los perfiles que toques en un croquis de la ventana 3D. Con relleno sale un sólido y con líneas, una superficie. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="extrusión">Extrusión</a>.</li><li><span class="hi" data-icon="revolve" title="Revolución"></span> <b>Revolución…</b>: gira los perfiles que toques alrededor de una línea o de un eje del croquis. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="revolución">Revolución</a>.</li><li><span class="hi" data-icon="surface3d" title="Relleno 3D"></span> <b>Relleno 3D…</b>: hace una superficie, plana o alabeada, en un contorno cerrado que puede pasar por varios croquis. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="relleno-3d">Relleno 3D</a>.</li><li><span class="hi" data-icon="split3d" title="Dividir 3D"></span> <b>Dividir 3D…</b>: parte una pieza o una superficie con las líneas de un croquis, sin quitarle nada. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="dividir-una-pieza">Dividir una pieza</a>.</li><li><span class="hi" data-icon="trim3d" title="Recortar 3D"></span> <b>Recortar 3D…</b>: quita los trozos que sobran de superficies que se cruzan o de una pieza dividida. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="recortar-superficies">Recortar superficies</a>.</li><li><span class="hi" data-icon="merge3d" title="Unir caras"></span> <b>Unir caras…</b>: hace una sola de varias caras vecinas que están en la misma superficie. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="unir-caras">Unir caras</a>.</li><li><span class="hi" data-icon="solid3d" title="Crear sólido"></span> <b>Crear sólido…</b>: cierra un volumen con superficies que ya hiciste y muestra en rojo los bordes abiertos. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="crear-un-sólido-con-superficies">Crear un sólido con superficies</a>.</li><li><span class="hi" data-icon="fillet3d" title="Redondeo 3D"></span> <b>Redondeo 3D…</b>: redondea las aristas que toques en la ventana 3D. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="redondeos-y-chaflanes">Redondeos y chaflanes</a>.</li><li><span class="hi" data-icon="chamfer3d" title="Chaflán 3D"></span> <b>Chaflán 3D…</b>: corta en bisel las aristas que toques en la ventana 3D. Es una acción. Ver <a href="#" data-help="simulaciones" data-topic="redondeos-y-chaflanes">Redondeos y chaflanes</a>.</li></ul>
</details>
</details>`,dibujar:`<details data-ch="dibujar"><summary>Dibujar</summary>
<p>Herramientas básicas que crean geometría (puntos, líneas, círculos, arcos, elipses, splines, rectángulos y polígonos) y las ayudas al dibujar: el bloqueo suave y el imán a intersecciones.</p>
<details><summary>Botones desplegables</summary>
<p>Los botones con una esquina marcada en la parte inferior derecha son <b>desplegables</b>: muestran la última herramienta usada del grupo. Todos los grupos, con lo que trae cada uno, están reunidos en <a href="#" data-help="desplegables">Botones desplegables</a>.</p>
</details>
<details><summary>Punto (P)</summary>
<p><span class="hi" data-icon="point" title="Punto"></span> <b>Punto (P)</b>: permite crear un punto en el espacio gráfico, si se coloca sobre una línea, un arco o un círculo queda restringido a él.</p>
</details>
<details><summary>Línea (L)</summary>
<p><span class="hi" data-icon="line" title="Línea"></span> <b>Línea (L)</b>: para crearla, toca inicio y fin (en cadena) o arrastra un segmento.</p>
<p>Esc o <a href="#" data-help="seleccionar" data-topic="seleccionar-v">Seleccionar</a> termina.</p>
</details>
<details><summary>Vector (W)</summary>
<p><span class="hi" data-icon="vector" title="Vector"></span> <b>Vector (W)</b> (en el <a href="#" data-help="desplegables" data-topic="línea">desplegable de Línea</a>): se dibuja igual que una línea, pero lleva una <b>cabeza de flecha en el punto final</b> (la cola es el inicio) y su <b>magnitud</b> escrita como texto en el punto medio.</p>
<h4>Texto de la magnitud</h4>
<p><b>Posición.</b> El punto de inserción por defecto es la mitad del lado superior de la caja, así queda centrada, y por defecto está <b>alineado con la línea</b> del vector: gira con ella y se lee de izquierda a derecha.</p>
<p><b>Texto normal.</b> El texto de la magnitud es un texto normal: se puede mover, cambiar de tamaño o de fuente, o soltar la alineación (Texto → Soltar).</p>
<h4>Magnitud</h4>
<p><b>Cota con nombre.</b> La magnitud es una cota con nombre (D1, D2...), de solo lectura al principio, así que puedes usarla en fórmulas y en textos.</p>
<p><b>Cambiarla.</b> Para cambiarla, <b>toca dos veces el vector</b>. En sus propiedades están:</p>
<ul><li><b>Magnitud</b>: un valor o una fórmula con otras cotas, como <code>2*D1</code>; escribirlo fija la longitud.</li><li><b>Magnitud fija</b>: desmárcalo para que vuelva a solo medir.</li><li><b>Nombre</b>.</li></ul>
<h4>Unidad y escala</h4>
<p><b>Unidad y escala.</b> Las propiedades del vector también tienen <b>Unidad</b> y <b>Escala</b>. Por ejemplo, con Magnitud 30, Unidad kN y Escala <code>1'mm/kN</code> (o una variable de texto, <code>eF</code>), el vector mide 30 mm y su texto dice «30 kN». En fórmulas y textos, la magnitud vale 30 kN.</p>
<p><b>Magnitud no fija.</b> Si la magnitud no está fija, la unidad y la escala dicen cuánto vale lo que mide el vector: la resultante de un polígono de fuerzas se lee del dibujo en kN (ver <a href="#" data-help="cotas" data-topic="cota-con-unidad">Cota con unidad</a>).</p>
<h4>Convertir entre línea y vector</h4>
<p><b>Línea a vector.</b> Con una línea seleccionada, y uno de sus extremos (será la <b>cabeza</b>; si no eliges ninguno, la cabeza es el final), elige Vector en el desplegable y la línea pasa a ser vector. Es el mismo gesto de la <a href="#" data-help="dibujar" data-topic="cabeza-y-cola">línea indicativa y el actuador lineal</a>.</p>
<p><b>Vector a línea.</b> Con un vector seleccionado, elige Línea y deja de serlo (se quitan la flecha, el texto y la cota).</p>
<h4>Borrar, copiar y exportar</h4>
<p><b>Borrar y copiar.</b> Borrar el vector borra también su texto; copiar y matrices lo copian con su propio texto y su propia magnitud.</p>
<p><b>Exportar.</b> La flecha sale en el SVG y el DXF (no en el SVG de corte láser, que lo trata como una línea).</p>
</details>
<details><summary>Cabeza y cola</summary>
<p>El <b>vector</b>, la <b>línea indicativa</b> y el <b>actuador lineal</b> se definen igual: eliges <b>una línea y uno de sus extremos</b>, y ese extremo es la <b>cabeza</b> (donde va la punta de la flecha); el otro extremo es la cola.</p>
<ul><li><span class="hi" data-icon="vector" title="Vector"></span> <b>Vector</b>: la línea pasa a ser vector (ver <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a>).</li><li><b>Línea indicativa</b>: la flecha va en el extremo elegido (ver <a href="#" data-help="cotas" data-topic="líneas-indicativas">Líneas indicativas</a>).</li><li><span class="hi" data-icon="act-l" title="Actuador lineal"></span> <b>Actuador lineal (ML)</b>: el desplazamiento se mide de la cola a la cabeza; también se define con dos puntos, la cola y la cabeza (ver <a href="#" data-help="simulaciones" data-topic="actuadores">Actuadores</a>).</li></ul>
<p>El texto de cada uno (la magnitud del vector, la etiqueta de la línea indicativa y el nombre del actuador) queda, por defecto, en el <b>punto medio</b> de la línea; después puedes cambiarlo en sus propiedades.</p>
<p>Puedes elegir la línea y el extremo en cualquier orden, o seleccionarlos antes de elegir la herramienta.</p>
</details>
<details><summary>Línea de punto medio (M)</summary>
<p><span class="hi" data-icon="mline" title="Línea de punto medio"></span> <b>Línea de punto medio (M)</b> (en el <a href="#" data-help="desplegables" data-topic="línea">desplegable de Línea</a>): toca el punto inicial, que será el <i>punto medio</i>, y luego un extremo (o arrastra); la línea crece igual hacia el otro lado.</p>
<p>Queda con una restricción de <a href="#" data-help="restricciones" data-topic="punto-medio">punto medio</a> (M) y el bloqueo suave funciona como en las líneas.</p>
</details>
<details><summary>Línea constructiva (K)</summary>
<p><span class="hi" data-icon="cline" title="Línea constructiva"></span> <b>Línea constructiva (K)</b> (en el <a href="#" data-help="desplegables" data-topic="línea">desplegable de Línea</a>): es gris (#C3C3C3) y de grosor «fino». Lleva un trazo continuo en el medio y un punto en cada extremo, separados por un hueco. Los puntos se ven como los del tipo «traza y punto».</p>
<p>Se dibuja como una línea normal, con bloqueo suave.</p>
<p>No sale en el SVG de corte láser salvo que cambies su clase a Corte o Marcado.</p>
</details>
<details><summary>Círculo (C)</summary>
<p><span class="hi" data-icon="circle" title="Círculo"></span> <b>Círculo (C)</b>: centro y un punto del borde.</p>
</details>
<details><summary>Círculo perimetral</summary>
<p><span class="hi" data-icon="circle3" title="Círculo perimetral"></span> <b>Círculo perimetral</b> (en el <a href="#" data-help="desplegables" data-topic="círculo">desplegable de Círculo</a>): toca 3 puntos no colineales; los puntos quedan sobre la circunferencia.</p>
</details>
<details><summary>Elipse (O)</summary>
<p><span class="hi" data-icon="ellipse" title="Elipse"></span> <b>Elipse (O)</b>: toca el centro. Luego toca (o arrastra hasta) el extremo del primer eje. Por último, toca un punto del segundo eje: la elipse pasa por la proyección de ese punto sobre la perpendicular al primer eje.</p>
<p>También puedes arrastrar desde el centro hasta el extremo del primer eje.</p>
<ul><li>Una elipse no admite intersecciones.</li></ul>
</details>
<details><summary>Elipse parcial</summary>
<p><span class="hi" data-icon="earc" title="Elipse parcial"></span> <b>Elipse parcial</b> (en el <a href="#" data-help="desplegables" data-topic="elipse">desplegable de Elipse</a>): crea un arco elíptico.</p>
<p><b>Primeros pasos.</b> Los tres primeros pasos son los de la elipse (centro, extremo del primer eje y punto del segundo eje); queda una elipse punteada de referencia.</p>
<p><b>Tramo.</b> Después <i>arrastra sobre ella</i> desde donde empieza el tramo hasta donde termina: el tramo sigue el sentido de tu movimiento (↻ o ↺). También puedes tocar el inicio y luego el fin (con dos toques se toma el tramo corto).</p>
<p><b>Extremos.</b> Los extremos son puntos que se deslizan sobre la elipse.</p>
</details>
<details><summary>Arco por centro y extremos (R)</summary>
<p><span class="hi" data-icon="arc-c" title="Arco por centro y extremos"></span> <b>Arco por centro y extremos (R)</b>: centro, inicio y fin.</p>
<p><b>Sentido.</b> Sale de <i>hacia dónde mueves</i>: tras tocar el inicio, lleva el cursor (o arrastra con el dedo o el lápiz) hacia el lado que quieres y suelta en el fin; la vista previa muestra ↻ (horario) o ↺ (antihorario).</p>
<p><b>Arco corto.</b> Con un toque directo en el fin, se crea el arco corto.</p>
</details>
<details><summary>Círculo y arcos constructivos</summary>
<p><span class="hi" data-icon="ccircle" title="Círculo constructivo"></span> <b>Círculo y arcos constructivos</b> (en los <a href="#" data-help="desplegables">desplegables</a> de Círculo y Arco): usan el color y el grosor de la línea constructiva.</p>
<p>El círculo se ve en «traza y punto»; los arcos llevan un punto en cada extremo.</p>
<p>También puedes <i>convertir</i> cualquier elemento en constructivo: elígelo y cambia su tipo a «Constructiva» en el <a href="#" data-help="estilo" data-topic="estilo">panel de Estilo</a>. El elemento toma el color y el grosor de la línea constructiva.</p>
</details>
<details><summary>Arco por 3 puntos (A)</summary>
<p><span class="hi" data-icon="arc-3" title="Arco por 3 puntos"></span> <b>Arco por 3 puntos (A)</b> (en el <a href="#" data-help="desplegables" data-topic="arco">desplegable de Arco</a>): inicio, punto intermedio y fin.</p>
</details>
<details><summary>Spline (S)</summary>
<p><span class="hi" data-icon="spline" title="Spline"></span> <b>Spline (S)</b>: toca los puntos por donde pasa la curva.</p>
<p>Tocar de nuevo el último (o Esc) termina, tocar el primero la cierra.</p>
</details>
<details><summary>Rectángulo (B)</summary>
<p><span class="hi" data-icon="rect" title="Rectángulo"></span> <b>Rectángulo (B)</b>: toca (o arrastra entre) dos esquinas opuestas.</p>
<p>Queda con restricciones horizontal y vertical, así que sigue siendo rectángulo al mover una esquina.</p>
</details>
<details><summary>Rectángulo de centro</summary>
<p><span class="hi" data-icon="rect-c" title="Rectángulo de centro"></span> <b>Rectángulo de centro</b> (en el <a href="#" data-help="desplegables" data-topic="rectángulo">desplegable de Rectángulo</a>): toca el centro y una esquina (o arrastra del centro a la esquina).</p>
<p>El centro queda como punto medio de la diagonal.</p>
</details>
<details><summary>Polígono (G)</summary>
<p><span class="hi" data-icon="polygon" title="Polígono"></span> <b>Polígono (G)</b>: toca el centro y el radio; luego eliges el número de lados (3 a 64) y si es <i>inscrito</i> (el radio llega a un vértice) o <i>circunscrito</i> (el radio llega al medio de un lado).</p>
<p><b>Orientación.</b> El ángulo del radio con la horizontal da la orientación, con los mismos bloqueos suaves de las líneas.</p>
<p><b>Regularidad.</b> Queda regular al mover un vértice (vértices equidistantes del centro y lados iguales, restricciones ocultas).</p>
</details>
<details><summary>Intersección</summary>
<p><span class="hi" data-icon="intersect" title="Intersección"></span> <b>Intersección</b>: ya no tiene botón en la barra; sigue disponible en el panel (selecciona 2 elementos y pulsa Intersección) y con la tecla I.</p>
</details>
<details><summary>Bloqueo suave e imán a intersecciones al dibujar líneas</summary>
<p><span class="hi" data-icon="soft-lock" title="Bloqueo suave"></span> <b>Bloqueo suave</b>: al dibujar una línea, si el cursor queda cerca de una dirección notable, la línea se ajusta y se ve una guía punteada con una etiqueta.</p>
<h4>Horizontal, vertical y 45°</h4>
<p><b>Horizontal, vertical y 45°</b> (cada 45°; el paso se puede cambiar en el <a href="#" data-help="estilo" data-topic="vista">panel Vista</a>, por ejemplo a 15°): la etiqueta muestra H, V o el ángulo.</p>
<p>H y V agregan su restricción; los demás ángulos no agregan ninguna.</p>
<h4>Cerca de una línea existente</h4>
<p><b>Cerca de una línea existente</b> (a menos de unos 36 px del cursor): <b>paralela (∥)</b> o <b>perpendicular (⟂)</b> a ella, con la restricción correspondiente.</p>
<p>Si la dirección bloqueada cruza una línea, un arco o un círculo cerca del cursor, la nueva línea <b>termina en ese cruce</b>, sobre ese elemento (la perpendicular termina en el pie de la perpendicular).</p>
<h4>Cerca de un arco o círculo</h4>
<p>La línea se vuelve <b>tangente (T)</b>, con el extremo sobre la curva. También se vuelve tangente si empiezas en una curva.</p>
<ul><li>Si empiezas en una línea o en su extremo, también da paralela y perpendicular a ella.</li></ul>
<h4>Restricciones automáticas</h4>
<p>Si la línea queda horizontal, vertical, perpendicular, paralela o tangente por haber aceptado el bloqueo, se crea la restricción correspondiente con los elementos involucrados (el final que cae sobre una línea o curva queda sobre ella).</p>
<p>Los 45° y demás ángulos intermedios no agregan restricción.</p>
<ul><li>Un <b>punto existente</b>, una <b>intersección</b> o el <b>punto medio de una línea</b> (se marca con una M) cerca del cursor mandan sobre el bloqueo. El punto medio crea el punto con una restricción oculta de punto medio, así que sigue en el medio si la línea cambia. En líneas muy cortas en pantalla no se ofrece.</li></ul>
<h4>Imán a intersecciones</h4>
<p><span class="hi" data-icon="magnet" title="Imán"></span> <b>Imán a intersecciones</b>: si el inicio o el final de la línea está cerca de la intersección de dos elementos (líneas, arcos, círculos o splines), la línea empieza o termina ahí (∩) y el punto queda sobre ambos.</p>
<p>Con el cursor, hay que quedarse cerca unos milisegundos (por defecto 80, configurable en Vista; 0 = al instante). Un toque o el inicio de un arrastre la toman al instante.</p>
<p>Si la restricción choca con las existentes, se quita y la línea queda tal cual.</p>
<p>El bloqueo se apaga con <i>Bloqueo suave</i> en el panel Vista.</p>
</details>
</details>`,seleccionar:`<details data-ch="seleccionar"><summary>Seleccionar y editar</summary>
<p>Aprende a seleccionar (con toque, cuadro o filtro), a ver y cambiar las propiedades de un elemento, y a usar las herramientas que modifican lo dibujado: copiar, recortar, extender, redondeo y chaflán.</p>
<details><summary>Seleccionar (V)</summary>
<p><span class="hi" data-icon="select" title="Seleccionar"></span> <b>Seleccionar (V)</b> selecciona y arrastra puntos, líneas o el borde de un círculo. El mecanismo se mueve según las restricciones.</p>
<p><b>Cuadro de selección.</b> Arrastra desde un lugar vacío para seleccionar con un cuadro. El cuadro de izquierda a derecha toma lo que queda entero dentro. El cuadro de derecha a izquierda toma también lo que toca.</p>
<p><b>Gráficas.</b> Las <b>gráficas</b> entran en la selección. Una sola queda como al tocarla. Varias, o una con otros elementos, se resaltan, se borran y se mueven junto con ellos.</p>
<h4>Varios elementos seleccionados</h4>
<p>Con <b>varios elementos seleccionados</b>, arrastrar cualquiera de ellos mueve todos juntos. Se mueven sus puntos libres (extremos, centros, puntos de control y el punto de inserción de los textos).</p>
<p><b>Qué no se mueve.</b> Los puntos fijos y las marcas de referencia se quedan donde están. Las restricciones siguen valiendo, así que lo que está ligado a algo fijo se acomoda en vez de trasladarse.</p>
<p><b>Un solo elemento.</b> Con un solo elemento seleccionado, arrastrar funciona como siempre (el borde de un círculo cambia su radio).</p>
</details>
<details><summary>Filtrar</summary>
<p><span class="hi" data-icon="filter" title="Filtrar"></span> <b>Filtrar</b> (en el <a href="#" data-help="desplegables" data-topic="seleccionar">desplegable</a> de Seleccionar) elige qué se puede seleccionar.</p>
<ul><li><b>Por entidades:</b> puntos, líneas, círculos, arcos, elipses, splines, textos, rellenos, cotas.</li><li><b>Por tipo de línea:</b> si no marcas <b>ningún</b> tipo de línea, no se filtra por tipo. Así puedes quedarte solo con líneas, o solo con cotas, sin elegir un tipo. Si no marcas <b>ninguna entidad</b> y eliges un tipo de línea, se toman las líneas, círculos, arcos, elipses y splines de ese tipo.</li></ul>
<p><b>Alcance.</b> Vale para tocar y para el cuadro de selección. Con un filtro activo que deja pasar las cotas y restricciones, el cuadro también las toma (por su etiqueta). Sin filtro, el cuadro sigue tomando solo elementos.</p>
<p><b>Indicador.</b> Un punto rojo en el botón indica que hay un filtro activo.</p>
</details>
<details><summary>Selección con cuadro</summary>
<p>Con la herramienta Seleccionar, arrastra desde un lugar vacío.</p>
<ul><li><b>De izquierda a derecha</b> (cuadro azul, línea continua): se seleccionan los elementos que quedan <b>completamente dentro</b>.</li><li><b>De derecha a izquierda</b> (cuadro naranja, línea discontinua): se seleccionan también los que el cuadro <b>toca</b>.</li></ul>
<p><b>Mayús.</b> Con Mayús se suma a la selección.</p>
<p><b>Alcance.</b> Alcanza puntos, líneas, círculos, arcos, splines y textos (un texto, por su punto de inserción).</p>
<p><b>Con el dedo.</b> Con el dedo, activa <i>Dedo dibuja</i>. Si no, el dedo desplaza el lienzo.</p>
</details>
<details><summary>Elementos superpuestos</summary>
<p><b>Elementos superpuestos</b> (herramienta Seleccionar) sirve cuando varios elementos comparten lugar o quedan casi encima (puntos coincidentes, centros de círculos o arcos concéntricos, líneas colineales).</p>
<h4>Abrir la lista</h4>
<p><b>Toca y mantén</b> unos 0,7 s sobre ellos. Se abre una ventana flotante con la lista de todos los que están cerca del toque, del más cercano al más lejano. Marca los que quieras: se resaltan en naranja en el dibujo para identificarlos.</p>
<h4>Botones de la ventana</h4>
<ul><li><b>Confirmar:</b> deja seleccionados los elementos marcados (los que ya tenías seleccionados fuera de esa lista se conservan).</li><li><b>Cancelar</b> (o Esc): cierra sin cambiar nada.</li><li><b>Todos</b> / <b>Ninguno:</b> marcan o desmarcan la lista entera.</li><li><b>Propiedades</b> (activo cuando hay un solo elemento marcado): deja el elemento seleccionado y abre su ventana de propiedades sin cerrar la lista. Es la forma de editarlo sin que un toque extra deshaga la selección.</li></ul>
<h4>Detalles</h4>
<p><b>Mover la ventana.</b> Arrastra su barra de título para despejar la zona de trabajo. La ventana queda donde la dejes.</p>
<p><b>Un solo elemento.</b> Con un solo elemento bajo el dedo, la ventana no aparece: sigue la lupa de siempre.</p>
<p><b>Filtro.</b> La lista respeta el filtro de selección.</p>
</details>
<details><summary>Propiedades</summary>
<p><b>Propiedades:</b> toca <b>dos veces</b> un punto, línea, círculo, arco, elipse, spline, texto o relleno y se abre su ventana de propiedades. Sobre una cota, el doble toque sigue editando su valor.</p>
<h4>Qué muestra según el elemento</h4>
<ul><li><b>Cualquier elemento:</b> <b>capa</b>, <b>color</b>, <b>tipo de línea</b>, <b>grosor</b> y <b>escala del patrón</b>. Un <b>punto</b>, una <b>línea</b>, un <b>círculo</b>, un <b>arco</b>, una <b>elipse</b>, un <b>spline</b>, un <b>grupo</b>, un <b>contorno</b> y un <b>relleno</b> tienen también <b>Nombre</b>, para llamarlos en las fórmulas (<code>eje.L</code>, <code>rueda.r</code>).</li><li><b>Texto:</b> todas sus opciones: el contenido, el <b>color de fuente</b> o <b>de fondo</b>, la <b>fuente</b>, la <b>altura</b>, el ángulo, <b>alinear con</b> una línea, <b>legible</b> y el <b>punto de inserción</b>. Los dos colores usan las mismas muestras, y dos botones de radio eligen cuál cambias. Si hay más textos seleccionados, el cambio se aplica a todos.</li><li><b>Punto:</b> su <b>color</b>, su <b>nombre</b> (para llamarlo en las fórmulas: <code>ini.x</code>, <code>p_(fin).y</code>; ver <a href="#" data-help="calc">Propiedades con «.»</a>), sus coordenadas X e Y, si está fijo y su <b><a href="#" data-help="restricciones" data-topic="marca-de-referencia">marca de referencia</a></b>.</li><li><b><a href="#" data-help="dibujar" data-topic="vector-w">Vector</a>:</b> su <b>magnitud</b> (un valor o una fórmula; al escribirla, la fija), si está fija o es de solo lectura, y su nombre.</li></ul>
<h4>Restricciones y cotas</h4>
<p>La ventana también lista las <b>restricciones y cotas</b> del elemento, cada una con <b>Quitar</b>. Además ofrece las que se pueden agregar a ese elemento solo:</p>
<ul><li><b>Línea:</b> horizontal, vertical, longitud y fijar.</li><li><b>Círculo:</b> diámetro y fijar.</li><li><b>Arco:</b> radio.</li></ul>
<p>Los cambios se aplican al momento y se pueden deshacer.</p>
</details>
<details><summary>Borrar (Supr)</summary>
<p>Borra lo seleccionado. Al borrar una línea, un círculo, un arco, una elipse o un spline, también se van <b>sus puntos que ya no usa nada</b>: ni otro elemento, ni un texto, ni una relación o una cota. Da igual que «Puntos» esté visible o no. Lo que genera un script no se borra a mano.</p>
</details>
<details><summary>Copiar / Pegar</summary>
<p><span class="hi" data-icon="copy" title="Copiar"></span> <span class="hi" data-icon="paste" title="Pegar"></span> <b>Copiar / Pegar</b> (en el <a href="#" data-help="desplegables" data-topic="copiar-y-pegar">desplegable</a>; Ctrl+C y Ctrl+V): el botón muestra Copiar. Después de copiar, pasa a mostrar Pegar. Para copiar de nuevo, usa Ctrl+C o el desplegable.</p>
<p><b>Copiar</b> guarda la selección con sus restricciones internas.</p>
<p><b>Pegar</b> pide un punto y deja en ese punto el centro del cuadro que encierra lo copiado (ves el cuadro mientras mueves). Puedes pegar varias veces. Esc o Seleccionar termina.</p>
<p><b>Conservación.</b> Lo copiado se conserva aunque borres el original, pero se pierde al cerrar la app.</p>
<p><b>Nombres.</b> Una copia es un objeto nuevo: no hereda el nombre del original, porque un nombre llama a un solo objeto. La copia se ve por su id, y le pones el nombre que necesites.</p>
</details>
<details><summary>Recortar (X)</summary>
<p><span class="hi" data-icon="trim" title="Recortar"></span> <b>Recortar (X)</b>: mantén presionado y arrastra sobre los tramos que quieres quitar (entre los cruces con otros elementos).</p>
<p><b>Un tramo.</b> Un toque recorta un tramo. Solo se quita ese tramo: el resto del elemento no se divide en los demás cruces. Si no hay cruces, borra el elemento completo.</p>
<h4>Elipses y splines</h4>
<p>También recorta <b>elipses</b> y <b>splines</b>:</p>
<ul><li><b>Elipse completa:</b> necesita 2 cruces y queda como arco elíptico.</li><li><b>Arco elíptico:</b> se acorta o se parte en dos arcos que comparten centro y ejes.</li><li><b>Spline:</b> cada trozo es un spline nuevo. Pasa por el corte, por los puntos originales y por puntos extra tomados de la curva para conservar la forma. Es una aproximación muy cercana, no exacta.</li></ul>
</details>
<details><summary>Extender (E)</summary>
<p><span class="hi" data-icon="extend" title="Extender"></span> <b>Extender (E)</b>: toca un segmento o arco cerca del extremo que quieres alargar. Llega hasta el primer elemento que encuentre, incluidas elipses, arcos elípticos y splines.</p>
<p><b>Spline abierto.</b> Un spline abierto también se extiende. Se alarga en línea recta, en la dirección de su tangente en ese extremo, y el nuevo punto final queda sobre el elemento que encuentra. Un spline con relaciones no se extiende.</p>
<p><b>Extender de nuevo.</b> Al extender de nuevo, el mismo extremo se desplaza al siguiente cruce. No deja puntos en los cruces anteriores.</p>
</details>
<details><summary>Redondeo (F) y Chaflán</summary>
<p><span class="hi" data-icon="fillet" title="Redondeo"></span> <span class="hi" data-icon="chamfer" title="Chaflán"></span> <b>Redondeo (F) y Chaflán</b> (botón después de <a href="#" data-help="dibujar" data-topic="polígono-g">Polígono</a>; toca de nuevo o mantén presionado para elegir) une <b>dos elementos de trazo</b> con un arco tangente (redondeo) o con una línea (chaflán).</p>
<p><b>Qué se une.</b> Segmentos, arcos y arcos elípticos, en cualquier combinación. Las líneas constructivas no cuentan.</p>
<h4>Tres formas de elegirlos</h4>
<ol><li>Toca el punto de una <b>esquina</b> (donde terminan dos elementos, o dos puntos unidos por una restricción de coincidencia) y teclea el <b>radio</b> o la <b>distancia</b> del chaflán.</li><li>Toca un elemento y luego el otro, <b>del lado que quieres conservar</b>, aunque no se junten en una esquina. Si se cruzan o ni se tocan, el redondeo alarga o recorta cada uno hasta su punto de tangencia. El chaflán necesita que se corten, ellos o sus prolongaciones.</li><li><b>Selecciona antes de elegir la herramienta</b> uno o varios puntos de esquina (el mismo valor para todas, por ejemplo las cuatro de un rectángulo), o exactamente dos elementos (se conserva la parte hacia el extremo más lejano del vértice).</li></ol>
<h4>El valor</h4>
<p>El valor puede ser una fórmula (<code>R1/2</code>, <code>m*0.3</code>). De las soluciones posibles gana el arco menor que media vuelta más cercano al vértice. Da igual el orden en que eliges los elementos.</p>
<h4>Cotas que quedan</h4>
<ul><li><b>Redondeo:</b> es un arco con su <b>cota de radio</b>. La cota es editable: cambiarla mueve el arco. En las propiedades del arco, el botón <b>Radio</b> edita esa misma cota.</li><li><b>Chaflán:</b> lleva una <b>cota por tramo</b> (D1, D2...; pueden ser distintas), medida en recta desde el vértice.</li></ul>
<h4>El vértice</h4>
<p>En una esquina de dos líneas que comparten el punto, <b>el punto no se borra</b>. Queda como vértice virtual sobre las dos rectas, y valen las cotas y restricciones que lo usaban. Entre otros elementos, el vértice (si se cortan) queda como punto virtual oculto.</p>
<p><b>Recorte de segmentos.</b> Al recortar un segmento por esa vía, se quitan sus cotas de longitud y su igualdad de longitud, porque ya no valen. La app lo avisa.</p>
<h4>Avisos y límites</h4>
<ul><li><b>Elementos sueltos:</b> al cambiar el radio, el solver puede deformarlos. Conviene fijar o acotar lo que no debe moverse.</li><li><b>Valor que no cabe:</b> si el valor no cabe, la app avisa.</li><li><b>Rellenos:</b> un relleno que usaba los dos elementos incluye el arco o el chaflán.</li><li><b>Lo que no se redondea:</b> los círculos, las elipses completas (recorta antes la elipse) y los vectores.</li></ul>
</details>
<details><summary>Textos e imágenes bloqueadas</summary>
<p><b>Textos e imágenes bloqueadas</b>: un toque <b>no selecciona un texto</b>, porque en documentos con muchos textos se agarraban y movían sin querer.</p>
<h4>Editar un texto en el lugar</h4>
<p>Un toque <b>edita el texto en el lugar</b>. La entrada es la misma de la herramienta <a href="#" data-help="calc" data-topic="escribir-un-texto-t">Texto</a> y aparece encima del texto, con el cursor donde tocaste. Muestra una ecuación sin sus <code>$$</code>, un texto normal tal cual y un script con su código.</p>
<ul><li><b>Enter</b> guarda el texto. En un script, hace otra línea.</li><li><b>Shift+Enter</b> hace otra línea. En un script, guarda (también con Ctrl/Cmd+Enter).</li><li><b>Tocar fuera</b> también guarda.</li><li><b>Esc</b> lo deja como estaba.</li></ul>
<p>Si lo escrito da un error, la app avisa y la entrada sigue abierta para corregirlo.</p>
<p><b>Objeto de código colapsado.</b> Un objeto de código colapsado (una biblioteca insertada, o un script sin «Mostrar el código en el dibujo») no se edita así. El toque pasa a lo que haya debajo (una línea, un punto). Ábrelo con doble toque, en sus propiedades.</p>
<h4>Seleccionar un texto</h4>
<p>Para seleccionar un texto, <b>enciérralo con un cuadro</b>. Arrastra desde el texto o desde un lugar vacío. De izquierda a derecha, el texto debe quedar entero dentro. De derecha a izquierda, basta con tocarlo. Ya seleccionado, arrástralo para moverlo.</p>
<p><b>Doble toque y enlaces.</b> El <b>doble toque</b> sigue abriendo sus propiedades. Un toque sobre un <b>enlace</b> selecciona el texto y muestra la pastilla con su destino, sin abrirlo.</p>
<h4>Imágenes</h4>
<p>Una imagen tiene un <b>punto de inserción</b>, como un texto. Es un punto real que se ve al seleccionarla, admite restricciones y se lee en las fórmulas (<code>p12.x</code>). En sus propiedades eliges su anclaje (9 posiciones). Al agrandarla o achicarla, ese punto queda fijo.</p>
<p><b>Imagen bloqueada.</b> Una <b>imagen bloqueada</b> (casilla «Bloqueada» en sus propiedades) sigue la misma regla: el toque y el arrastre la ignoran. El doble toque abre sus propiedades para desbloquearla.</p>
</details>
</details>`,dividir:`<details data-ch="dividir"><summary>Dividir, copiar y repetir</summary>
<p>Aprende a partir un elemento en tramos y a repetir geometría con matrices lineales, matrices circulares y copias espejo, vinculadas o no al original.</p>
<details><summary>Dividir</summary>
<p><span class="hi" data-icon="split" title="Dividir"></span> <b>Dividir</b> (en el panel, sección Cotas...) parte un elemento en tramos. Selecciona 1 segmento, arco o círculo, más los puntos que están sobre él. Dividir lo parte en esos puntos.</p>
<p>Si no seleccionas puntos, lo divide en <b>n partes iguales</b>:</p>
<ul><li>En líneas, cada parte queda con restricción de igual longitud. El paralelismo, la perpendicularidad y la cota de ángulo de la línea original se quedan solo en el primer trozo (los trozos siguen la misma recta).</li><li>En arcos y círculos no queda restricción de igual ángulo.</li></ul>
</details>
<details><summary>Fusionar y disolver puntos</summary>
<p><b>Fusionar puntos</b> (junto a Dividir) une en <b>uno solo</b> 2 o más puntos seleccionados.</p>
<p><b>Qué punto queda.</b> Se queda el que más pesa (fijo, generado, con más relaciones, visible). Todo lo que usaba los otros puntos pasa a usarlo a él.</p>
<p><b>Para qué sirve.</b> Arregla dos puntos distintos que están en el mismo lugar y no deberían (los elementos no se encadenan).</p>
<p><b>Cuándo se niega.</b> Se niega si una línea, un arco o un spline usa los dos puntos.</p>
<p><b>Cuándo pide confirmación.</b> Si los puntos no están en el mismo lugar, o si se perderían relaciones entre ellos (una cota entre los dos, por ejemplo), la app avisa y <b>pide confirmación</b> antes de tocar nada.</p>
<p><b>Disolver punto</b> es lo contrario de Dividir. Funciona con 1 punto seleccionado que sea el extremo común de uno de estos pares:</p>
<ul><li><b>Dos líneas alineadas.</b></li><li><b>Dos arcos del mismo círculo</b> que se continúan.</li><li><b>Dos arcos elípticos de la misma elipse.</b> Cada arco puede tener sus propios puntos de eje, como los que deja un script <code>earc</code> ejecutado a mano, con diferencias de ruido.</li></ul>
<p>Las dos partes pasan a ser <b>un solo elemento</b> y el punto desaparece.</p>
<p><b>Qué se conserva.</b> Se queda el estilo del primer elemento. El relleno y el grupo de contorno siguen pasando por él.</p>
<p><b>Cuándo no lo hace.</b> Si las partes no están alineadas, si son de círculos distintos o si algo más usa el punto, la app no lo hace y dice por qué.</p>
<p><b>Relaciones.</b> Las relaciones del punto y de la parte que se absorbe <b>se pierden</b>. Si hay alguna, la app lo avisa y <b>pide confirmación</b> antes de proceder. Los arcos elípticos son la excepción: lo que se decía del arco absorbido pasa al arco que queda. Solo se pierden las relaciones que unían los dos arcos entre sí, como una tangencia.</p>
<p>Fusionar y disolver se pueden deshacer.</p>
<p><b>Separar punto</b> es lo contrario de Fusionar. Sirve para un punto que usan varios elementos (dos splines unidos por su extremo, una línea y un arco…).</p>
<p><b>Con el punto y los elementos que se separan seleccionados</b>, esos elementos pasan a un punto <b>nuevo en el mismo lugar</b> y dejan de estar unidos al resto.</p>
<p><b>Con solo el punto seleccionado</b>, cada elemento, menos el primero, recibe su propio punto.</p>
<p><b>Relaciones.</b> Las relaciones que tocaban el punto y solo lo que se separa se van con el punto nuevo. Las que unían las dos partes (una tangencia entre los dos, un punto medio…) <b>se pierden</b>. En ese caso, la app lo avisa y <b>pide confirmación</b>.</p>
<p><b>Cuándo se niega.</b> Se niega si un solo elemento usa el punto, si un script genera el punto, o si lo usa un texto o un vector. Separar punto se puede deshacer.</p>
</details>
<details><summary>Matriz lineal</summary>
<p><span class="hi" data-icon="array" title="Matriz lineal"></span> <b>Matriz lineal</b>: selecciona lo que quieres copiar.</p>
<p><b>Dirección 1.</b> Si eliges una línea, la dirección va de su inicio a su fin. Sin línea, es horizontal.</p>
<p><b>Espaciado y número.</b> Define el espaciado y el <i>número total</i>. El número total incluye el original. Si solo das el espaciado, el total es 2.</p>
<p><b>Dirección 2.</b> Es opcional y llena una cuadrícula. Sin línea, es perpendicular a la dirección 1.</p>
<p><b>Resaltado.</b> Una flecha en el lienzo resalta las direcciones elegidas.</p>
</details>
<details><summary>Matriz circular</summary>
<p><span class="hi" data-icon="array-circ" title="Matriz circular"></span> <b>Matriz circular</b>: defínela con estos datos:</p>
<ul><li><b>Centro</b>: el origen o un punto que toques.</li><li><b>Ángulo total</b>: 360° por defecto.</li><li><b>Número total</b>.</li><li><b>Separación igual</b> o <b>ángulo entre instancias</b>.</li><li><b>Sentido invertido</b>.</li><li><i>Omitir instancias</i>: por ejemplo 3, 5.</li></ul>
</details>
<details><summary>Variables en Dividir y en las matrices</summary>
<p>Los campos de esas herramientas (número de partes, espaciado, número total, ángulos y omitir instancias) aceptan números y fórmulas. También aceptan las cotas y las variables <code>x:valor</code> definidas en los textos.</p>
<h4>Campos de números enteros</h4>
<p>Algunos campos piden un <b>entero</b> (número de partes, número total, instancias omitidas). En ellos, una variable o fórmula se redondea al entero más cercano, como <code>round(variable;0)</code>. Un número simple sí debe ser entero.</p>
<h4>Menú de variables</h4>
<p>Los diálogos tienen un <b>menú de variables</b> con un filtro (todas, dimensiones, ángulos, variables de texto). Al elegir una variable, su nombre se inserta en el campo donde escribías, en la posición del cursor.</p>
</details>
<details><summary>Copia espejo</summary>
<p><span class="hi" data-icon="mirror" title="Copia espejo"></span> <b>Copia espejo</b>: selecciona lo que quieres reflejar, pulsa el botón y toca la línea que hace de eje.</p>
<p>Los puntos sobre el eje se comparten.</p>
</details>
<details><summary>Copias vinculadas</summary>
<p><b>Copias vinculadas</b> (opción "Vincular las copias al original", activa por defecto): cada punto de la copia queda atado a su original con restricciones automáticas. Así la copia es una réplica rígida que <b>sigue al original</b> si lo mueves, lo giras o cambias su tamaño.</p>
<h4>Restricciones según la herramienta</h4>
<ul><li><b>Matriz lineal</b>: la distancia y la dirección (el ángulo respecto de la línea elegida, o absoluta si no hay línea).</li><li><b>Matriz circular</b>: igual distancia al centro y el ángulo en el centro.</li><li><b>Copia espejo</b>: simetría respecto del eje y, en los círculos, igual radio.</li></ul>
<p>El eje de una simetría lleva una <b>marca de dos rayitas</b> (se ve cuando se ven las relaciones). Al tocarla se resaltan los originales y las copias; borrarla quita la simetría completa de ese eje, sin borrar elementos. Hay una sola marca por eje, aunque hayas hecho varias copias espejo sobre él.</p>
<h4>Cotas de la matriz</h4>
<p><b>Las cotas de la matriz son opcionales</b> ("Mostrar las cotas"):</p>
<ul><li>En la lineal, la distancia entre el original y la primera copia.</li><li>En la circular, la cota angular.</li></ul>
<h4>Sin vincular</h4>
<p>Con la opción desactivada, las copias son independientes y llevan solo sus restricciones internas.</p>
</details>
</details>`,restricciones:`<details data-ch="restricciones"><summary>Restricciones</summary>
<p>Las relaciones geométricas que el solver mantiene siempre: horizontal, paralela, tangente, coincidente y las demás, con su numeración en el dibujo.</p>
<p>Selecciona los elementos y pulsa el botón. Cada botón indica qué selección necesita.</p>
<details><summary>Horizontal / Vertical</summary>
<p><span class="hi" data-icon="con-h" title="Horizontal"></span> <b>Horizontal</b> y <span class="hi" data-icon="con-v" title="Vertical"></span> <b>Vertical</b> se aplican a líneas, o a 2 puntos.</p>
</details>
<details><summary>Distribuir ↔ / Distribuir ↕</summary>
<p><span class="hi" data-icon="con-dsh" title="Distribuir ↔"></span> <span class="hi" data-icon="con-dsv" title="Distribuir ↕"></span> <b>Distribuir ↔ / Distribuir ↕</b> se aplican a 3 o más puntos o textos (un texto, por su punto de inserción).</p>
<p><b>Resultado.</b> Los puntos quedan <b>igualmente espaciados</b> en horizontal (x) o en vertical (y). Los dos de los extremos (el de más a la izquierda y el de más a la derecha, o el de más abajo y el de más arriba) no se mueven al aplicarla.</p>
<p><b>La otra coordenada.</b> Queda libre: para alinearlos además, usa Horizontal o Vertical.</p>
<p><b>Comportamiento.</b> Es una restricción como las demás: la separación es una incógnita. Si arrastras un extremo, los de en medio se reparten de nuevo. Si arrastras uno de en medio, se mueven todos.</p>
<p><b>Rótulo.</b> Cada punto lleva el rótulo ↔1 o ↕1.</p>
</details>
<details><summary>Paralela / Perpendicular</summary>
<p><span class="hi" data-icon="con-par" title="Paralela"></span> <b>Paralela</b> y <span class="hi" data-icon="con-perp" title="Perpendicular"></span> <b>Perpendicular</b> se aplican a 2 o más líneas.</p>
</details>
<details><summary>Coincidente</summary>
<p><span class="hi" data-icon="con-coi" title="Coincidente"></span> <b>Coincidente</b> admite tres selecciones:</p>
<ul><li><b>2 o más puntos:</b> quedan en el mismo lugar.</li><li><b>Punto(s) y 1 línea, arco, círculo, elipse o spline:</b> los puntos quedan sobre el elemento.</li><li><b>Líneas o arcos y 1 elipse o spline:</b> el extremo más cercano de cada línea o arco queda sobre la curva.</li></ul>
<p><span class="hi" data-icon="con-col" title="Colineal"></span> <b>Colineal</b>: 2 o más líneas.</p>
</details>
<details><summary>Punto medio</summary>
<p><span class="hi" data-icon="con-mid" title="Punto medio"></span> <b>Punto medio</b> se aplica a 1 punto + 1 línea.</p>
</details>
<details><summary>Concéntrica (◎)</summary>
<p><span class="hi" data-icon="con-conc" title="Concéntrica"></span> <b>Concéntrica</b> se aplica a 2 o más círculos o arcos.</p>
<p><b>Cuál manda.</b> El centro del primero manda y los demás centros coinciden con él.</p>
<p><b>Si ya coinciden.</b> Si ya comparten el centro, la app avisa y no agrega nada.</p>
</details>
<details><summary>Igual</summary>
<p><span class="hi" data-icon="equal" title="Igual"></span> <b>Igual</b> se aplica a 2 líneas (igual longitud) o a 2 círculos/arcos (igual radio).</p>
<p><b>Redondeo y chaflán.</b> Al redondear o achaflanar una esquina, las líneas se acortan. Entonces la igualdad de sus longitudes pasa a ser una igualdad de distancias, entre el otro extremo de cada línea y el vértice virtual de la esquina. Se ve como «=» junto a esos puntos.</p>
</details>
<details><summary>Tangente</summary>
<p><span class="hi" data-icon="con-tan" title="Tangente"></span> <b>Tangente</b> admite estas selecciones:</p>
<ul><li>Línea + círculo/arco.</li><li>2 círculos/arcos.</li><li>Un spline con una línea, círculo o arco.</li><li>Una <b>elipse</b> (o arco elíptico) con una línea, círculo o arco.</li><li>2 elipses.</li></ul>
<p>Con elipses y splines aparece el punto de contacto.</p>
</details>
<details><summary>Fijar / soltar</summary>
<p><span class="hi" data-icon="lock" title="Fijar / soltar"></span> <b>Fijar / soltar</b> se aplica a puntos, líneas o círculos.</p>
<p><b>Efecto.</b> Un punto fijo no se mueve al arrastrar.</p>
</details>
<details><summary>Marca de referencia</summary>
<p><b>Marca de referencia</b> se pone en las propiedades de un punto, con <b>Marca de referencia en</b> y la línea. Una marca <b>no es un punto fijo</b>.</p>
<h4>Cómo funciona</h4>
<p>El solver no la mueve mientras resuelve. Después de cada cambio, la marca se <b>proyecta sobre su línea</b>, que ya está en su nueva posición y orientación. Así se desliza sola a lo largo de la línea, arrastrada por ella, y <b>recuerda lo recorrido</b>: la distancia entre la marca y otro punto de la línea acumula el camino.</p>
<p><b>Frente a una cota de posición.</b> Una cota de posición no puede recordar lo recorrido, porque vuelve al mismo valor al cerrar un recorrido. La marca sí puede.</p>
<p><b>Aspecto.</b> Se dibuja como una <b>x</b>.</p>
<h4>Reiniciar marcas</h4>
<p><span class="hi" data-icon="mark-reset" title="Reiniciar marcas"></span> <b>Reiniciar marcas</b> (botón del grupo Spline, o <b>Reiniciar</b> en las propiedades del punto) devuelve cada marca a su <i>referencia</i>. La referencia es la distancia sobre la línea, desde su primer extremo, que tenía la marca al asignarla.</p>
<p><b>Para qué sirve.</b> Sirve para colocar el mecanismo en otro lugar y empezar la lectura de nuevo desde cero.</p>
<p><b>Tomar la actual.</b> <b>Tomar la actual</b> cambia la referencia.</p>
<h4>Usos</h4>
<p>Úsala en rieles, en ruedas que ruedan sobre una línea que gira y en planímetros.</p>
<p><b>Ejemplo, el planímetro polar.</b> El polo y el brazo con el trazador P siguen el contorno de una figura. El riel (perpendicular al brazo) pasa por P y lleva una marca.</p>
<ul><li>D = distancia de la marca a P (solo lectura).</li><li>El giro de la rueda es <code>(D-D0)/(O1/2)</code>.</li><li>El área es <code>longitud del brazo × radio × giro</code>.</li></ul>
<h4>Reglas y límite</h4>
<ul><li><b>Una sola línea:</b> una marca pertenece a una sola línea y no puede ser extremo de ella.</li><li><b>Borrar la línea:</b> si se borra la línea, la marca deja de serlo.</li><li><b>Copias y matrices:</b> las copias y las matrices reasignan la marca a la copia de su línea.</li></ul>
<p><b>Límite.</b> La marca avanza por pasos (cada resolución), así que el recorrido acumulado tiene un error. El error baja con arrastres más finos (en el planímetro, 2 a 4 % con arrastre normal).</p>
</details>
<details><summary>Indicadores</summary>
<p>Cada relación se rotula con su letra y número junto a los elementos que involucra. Todos llevan la misma letra y el mismo número.</p>
<ul><li><b>Un punto con una línea, un círculo o un arco:</b> junto al punto y al elemento.</li><li><b>Una horizontal o vertical entre 2 puntos:</b> junto a los dos.</li><li><b>Engranaje:</b> las relaciones de engranaje se marcan con <b>G</b>.</li><li><span class="hi" data-icon="rack" title="Cremallera"></span> <b><a href="#" data-help="simulaciones" data-topic="cremallera">Cremallera</a>:</b> las relaciones de rueda y cremallera se marcan con <b>Cr</b>.</li></ul>
</details>
<details><summary>Restricciones redundantes</summary>
<p><span class="hi" data-icon="redundant" title="Redundantes"></span> Una restricción redundante no agrega información, porque otras ya implican lo mismo. Hace más lento cada cálculo, porque el solver resuelve dos veces y las diagnostica.</p>
<p><b>Quitarlas.</b> El botón <b>Redundantes</b> (grupo Restricciones) las lista y ofrece quitarlas. Al abrir un archivo que las tenga, aparece un aviso.</p>
<p><b>Cotas con nombre.</b> Las cotas con nombre no se quitan solas, porque pueden alimentar fórmulas.</p>
<p><b>Si algo no se deja mover.</b> Si arrastras algo y no se mueve nada, porque el solver no encuentra solución con las relaciones actuales, un aviso lo dice. El aviso nombra las relaciones cuya eliminación lo destraba (con quitar una basta). Un caso típico: una tangencia entre dos piezas de una misma elipse, que son casi la misma curva.</p>
</details>
<details><summary>Líneas que quedarían en cero</summary>
<p>Si al aplicar una cota o una restricción (o al arrastrar) una <b>línea quedaría con longitud cero</b>, o un <b>círculo o arco con radio cero</b>, la acción <b>se deshace</b> y el aviso dice qué elemento sería: una línea sin longitud pierde su dirección y las restricciones que la leen (paralela, perpendicular, ángulo, punto sobre ella…) dejan de tener sentido, sin que se note. Una línea cuyos extremos pides expresamente que coincidan (restricción Coincidente o cota 0) no cuenta. Si pides una dirección (horizontal, vertical, paralela o perpendicular) a una línea que apunta en la dirección contraria, la app la <b>gira</b> y busca la posición que menos mueva el dibujo; solo se deshace si sus otras relaciones no la dejan girar. Una línea que ya estaba en cero al abrir el dibujo no se corrige sola: sepárale los extremos.</p>
</details>
<details><summary>¿Qué lo impide?</summary>
<p>Cuando una cota o una restricción <b>no cabe</b>, aparece la ventana <b>No cabe</b>. <b>¿Qué lo impide?</b> busca un conjunto pequeño de restricciones que, quitadas, la dejan caber, y marca las <b>ocultas</b> (las que crea el imán al enganchar, que no se dibujan). Toca un renglón para ver sus elementos. No se quita nada hasta que tocas <b>Quitar estas y aplicar</b>, y se puede deshacer. El conjunto no es único y puede incluir cotas tuyas: revísalo antes.</p>
<h4>Al arrastrar algo que no se mueve</h4>
<p>Al soltar, la app dice por qué no se movió:</p>
<ul><li><b>Es un punto fijo</b>: suéltalo con <a href="#" data-help="restricciones" data-topic="fijar--soltar">Fijar / soltar</a>.</li><li><b>Lo sujetan puntos fijos</b>: nombra los que, sueltos de uno en uno, lo dejan mover.</li><li><b>Sus relaciones y cotas lo definen por completo</b>: no le queda ningún movimiento.</li></ul>
<p>No avisa si puede moverse en otra dirección, ni en los dibujos que tardan en resolver.</p>
<h4>Guardar un fallo</h4>
<p>Si crees que el rechazo no tiene sentido, <b>Guardar fallo</b> crea un archivo <code>.json</code> con el dibujo de antes, lo que intentaste y el motivo que dio el solver. Sirve para repetir el caso y encontrar el error. En <b>Diagnóstico</b>, <b>Guardar fallos</b> reúne los 10 rechazos más recientes, incluidos los de arrastre.</p>
<p>El registro solo existe mientras la app está abierta: si la cierras o la recargas, se pierde. El archivo contiene tu dibujo completo (sin las imágenes) y no se envía a ninguna parte.</p>
</details>
<details><summary>Diagnóstico del dibujo</summary>
<p><span class="hi" data-icon="diagnose" title="Diagnóstico"></span> El botón <b>Diagnóstico</b> (grupo Restricciones) abre una lista de cosas que probablemente sobran o están mal, por categoría:</p>
<ul><li><b>Restricciones y cotas repetidas</b>: mismo tipo, mismas referencias y mismo valor.</li><li><b>Aristas dibujadas dos veces</b>: el mismo trazo repetido.</li><li><b>Puntos coincidentes</b>: dos puntos distintos en la misma posición, que impiden que las aristas se encadenen.</li><li><b>Puntos que nadie usa</b> y <b>líneas de longitud cero</b> (de cada una se listan las restricciones que dependen de ella; quitarla se las lleva).</li><li><b>Direcciones sobrantes</b>: paralela, perpendicular, colineal, horizontal o vertical que ya se deduce de las otras (por ejemplo, las cuatro perpendiculares de un rectángulo cuando ya hay dos paralelas y una perpendicular). El solver las reporta como conflicto y el dibujo se vuelve lento, y el solver no las encuentra como redundantes. Se calculan al abrir el Diagnóstico, sin solver, y quitarlas es seguro. Las <b>direcciones contradictorias</b> (paralela y perpendicular a la vez) son un conflicto real y no se reparan solas.</li><li><b>Restricciones redundantes</b> y <b>Restricciones que no caben con el resto</b>: se buscan aparte con <b>Buscar redundantes</b>, porque usan el solver y en un dibujo grande pueden tardar unos segundos (más si el dibujo no resuelve). Las segundas son la causa real de un «hay conflicto»: cuando el dibujo no resuelve, el solver culpa a decenas de restricciones, pero casi todas solo dependen de unas pocas. Se detectan quitando las señaladas, resolviendo el resto y devolviéndolas una a una; la que rompe el dibujo es la culpable. <b>Quitar y resolver</b> las quita y deja el dibujo en la geometría que sí resuelve (quitarlas a mano no basta si la geometría guardada ya quedó desajustada).</li><li><b>Puntos libres del contorno</b>: se buscan con <b>Buscar puntos libres</b>. Son los que pueden moverse sin romper ninguna relación ni cota, así que se deforman al cambiar una variable. No cuentan los textos, ejes, marcas de centro ni líneas constructivas. Las <b>partes sin fijar</b> se listan aparte, porque se mueven enteras sin deformarse. Que no haya puntos libres no asegura que otro valor de una variable tenga solución: eso se ve probándolo.</li><li><b>Puntos huérfanos</b>: salen con la misma búsqueda. No son de ningún elemento y no sujetan nada, aunque conserven relaciones o cotas. <b>Quitar</b> se las lleva también, sin mover el resto. No se listan los que llevan una cota de referencia o una que usa alguna fórmula.</li></ul>
<p><b>Ver</b> selecciona y centra cada hallazgo; <b>Seleccionar todo</b> selecciona los de la categoría. Cada hallazgo tiene su propio botón de reparación (<b>Fusionar</b>, <b>Quitar</b>) y cada categoría uno para todos a la vez (<b>Fusionar todos</b>, <b>Quitar todas…</b>); se puede deshacer. Son avisos: no se corrige nada solo. Las cotas repetidas no se quitan con la reparación, porque pueden tener nombre y alimentar fórmulas: se seleccionan y se borran a mano. De los puntos sin uso solo se quitan los automáticos.</p>
</details>
<details><summary>Numeración</summary>
<p>Cada restricción lleva un número por tipo (H1, H2, ⟂1, ∥1, =1, ●1, T1...).</p>
<p><b>Varios elementos.</b> Las que involucran varios elementos comparten un solo número y se rotulan junto a cada elemento (por ejemplo, dos líneas perpendiculares muestran ⟂1 cada una).</p>
<p><b>Reutilización.</b> El número no se reutiliza si borras la restricción.</p>
<p><b>Árbol de elementos.</b> En el <a href="#" data-help="estilo" data-topic="árbol-de-elementos">árbol de elementos</a> cada restricción aparece con su número. Tócala para seleccionarla junto con sus elementos y llevar el lienzo hasta ahí.</p>
<p><b>Automáticas.</b> Las restricciones automáticas que ponen un punto sobre un elemento al dibujar (●) no se rotulan.</p>
<p><b>Contradicciones.</b> Si una restricción contradice a las demás, la app avisa y deshace la acción.</p>
</details>
</details>`,cotas:`<details data-ch="cotas"><summary>Cotas</summary>
<p>Las cotas: medidas que conducen la geometría o solo la leen, con fórmulas, nombres, escala y unidades.</p>
<p>La lista completa de funciones y operadores, con ejemplos, está en <a href="#" data-help="funcs">Funciones y operadores</a>.</p>
<details><summary>Acotar (D)</summary>
<p><span class="hi" data-icon="dim-dist" title="Acotar"></span> <b>Acotar (D)</b> (después de Texto): una sola herramienta para todas las cotas.</p>
<p>Toca los elementos y la cota se crea sola cuando la selección está completa:</p>
<ul><li><b>2 puntos</b> o <b>punto y línea</b>: la distancia.</li><li><b>2 líneas paralelas</b> (menos de 1° de diferencia): la distancia entre ellas.</li><li><b>2 líneas no paralelas</b>: el ángulo. Valen también los ejes, las líneas de centro y los brazos de una marca de centro. Si se cruzan en el punto medio de una de ellas, sale el ángulo de 90° o menos; arrastra el texto para acotar otro.</li><li><b>Un arco</b>: el radio.</li><li><b>Un círculo</b>: el diámetro.</li><li><b>Un arco o círculo con otro elemento</b> (punto, línea, otro arco o círculo, o una elipse): la distancia desde ese elemento hasta el centro.</li></ul>
<p><b>Arco o círculo contra otro elemento.</b> Toca primero el otro elemento y después el arco o círculo (un arco solo, tocado primero, da su radio), o selecciónalos antes de elegir la herramienta.</p>
<p><b>Con una selección previa.</b> Si ya había una selección al elegir Acotar, acota esa selección (una sola línea da su longitud).</p>
<p><b>Quitar de la selección.</b> Toca de nuevo un elemento para quitarlo; Esc la borra.</p>
</details>
<details><summary>Distancia</summary>
<p><span class="hi" data-icon="dim-dist" title="Distancia"></span> <b>Distancia</b> acota estos casos:</p>
<ul><li>2 puntos.</li><li>1 línea.</li><li>Punto + línea.</li><li><b>Arco o círculo + otro elemento</b>: distancia desde ese elemento hasta el centro.</li><li><b>2 líneas paralelas</b>: distancia perpendicular entre ellas.</li><li><b>2 arcos o círculos concéntricos</b>: distancia entre ellos, sobre un radio. Cambiar su valor cambia la diferencia de radios. Arrastra la etiqueta para girar la línea de cota. Si los centros coincidían sin ninguna restricción, se agrega <a href="#" data-help="restricciones">Concéntrica</a>. Si no son concéntricos, se acota la distancia entre centros.</li></ul>
<p><b>Líneas paralelas.</b> Si no tenían la restricción <a href="#" data-help="restricciones" data-topic="paralela--perpendicular">Paralela</a>, se agrega, salvo que la cota sea de referencia. Se pide que estén paralelas con menos de 1° de diferencia.</p>
<ul><li><b>Cota pequeña.</b> Si no caben dos flechas, estas van por fuera y el valor sale a un tramo horizontal. Puedes arrastrar el valor entre las líneas de extensión y se queda ahí; arrástralo fuera para volver al tramo horizontal.</li></ul>
</details>
<details><summary>Ángulo</summary>
<p><span class="hi" data-icon="dim-ang" title="Ángulo"></span> <b>Ángulo</b> acota 2 líneas.</p>
<p><b>Valor sin límite.</b> 250° o 400° (una vuelta y 40°) valen; ver <a href="#" data-help="cotas" data-topic="ángulos-sin-límite">Ángulos sin límite</a> más abajo.</p>
<p><b>Sector.</b> El lugar donde coloques la cota decide el sector que se acota (por ejemplo 20° o 160°). Arrastra la cota para reubicarla.</p>
</details>
<details><summary>Radio / ⌀</summary>
<p><span class="hi" data-icon="dim-rad" title="Radio / ⌀"></span> <b>Radio / ⌀</b> acota un arco (R) o un círculo (diámetro con el símbolo ⌀).</p>
<p>Siguen la norma ANSI:</p>
<ul><li><b>Texto dentro:</b> la línea de cota va por el interior.</li><li><b>Texto fuera:</b> una llamada radial con la flecha tocando desde afuera.</li><li><b>Llamada por el centro</b> (solo arcos): arrastra el texto <b>hacia el lado donde no hay arco</b>, dentro o fuera del círculo. La flecha se queda en el arco, la línea pasa por el centro y sigue tan lejos como quieras hasta un tramo horizontal con el texto, como en SolidWorks.</li><li><b>Arco punteado</b> (solo arcos): si el texto queda fuera del tramo del arco, a 30° o menos de un extremo, la flecha sigue de ese lado y el arco se prolonga con un tramo punteado hasta ella. Más lejos, la llamada pasa por el centro si por ese lado la flecha queda más cerca del arco.</li></ul>
<p>La cota de radio de un arco marca siempre el <b>centro</b> con un «+», esté donde esté el texto. Si el arco ya tiene su <a href="#" data-help="cotas" data-topic="marca-de-centro">marca de centro</a>, se ve solo esa.</p>
</details>
<details><summary>Cota a escala</summary>
<p><b>Cota a escala</b> (distancias, radios y diámetros): escribe <code>valor[*k]</code> en el valor de la cota, p. ej. <code>4[*10]</code>.</p>
<p><b>Qué mide y qué dice.</b> El <b>dibujo mide valor × k</b> (aquí 40 unidades) y la <b>cota dice el valor</b> («4»), <u>subrayada</u> como en ISO 129 / UNE 1-039. Con <code>4[*0.1]</code> el dibujo mide 0,4 y la cota sigue diciendo «4».</p>
<p><b>Fórmulas.</b> El valor puede ser una fórmula (<code>D1/2[*10]</code>) y <b>la escala también</b>. La escala puede ser un número, una variable de texto (<code>30[*k]</code> con <code>k:25</code> en un texto) o una fórmula con cotas (<code>4[*2*D1]</code>). Si cambia la variable, el dibujo se recalcula y la cota sigue diciendo 30.</p>
<p><b>Cotas de solo lectura.</b> Al marcar «Solo lectura» aparece el campo <b>Escala (×)</b> (vacío = sin escala) y la cota dice la <b>medida ÷ escala</b>, subrayada y en cursiva (medida 13,333 con escala 10 dice «1,333»).</p>
<p><b>Dónde se ve.</b> La escala se muestra al editar la cota (<code>valor[*k]</code>, o en su campo) y desaparece al borrarla.</p>
<p><b>Límite.</b> No vale en ángulos.</p>
</details>
<details><summary>Cota con unidad</summary>
<p><b>Cota con unidad</b> (distancias, radios y diámetros): escribe el valor con su unidad, <code>126'in</code>.</p>
<p><b>Qué mide y qué dice.</b> El <b>dibujo mide lo real</b> y la <b>cota lo dice en su unidad</b>: «126 in».</p>
<ul><li>Una longitud se mide en mm: <code>126'in</code> mide 3200,4.</li><li>Otra magnitud en el SI: <code>5'kN</code> mide 5000, <code>12'V</code> mide 12.</li></ul>
<p><b>Cambiar la unidad.</b> En la ventana de la cota, <b>Unidad de la cota</b> muestra y cambia la unidad:</p>
<ul><li>Con un número lo convierte: <code>126'in</code> pasa a <code>3200,4'mm</code>.</li><li>Con una fórmula solo cambia la unidad del final: <code>D2*2'ft</code>.</li></ul>
<p><b>Fórmula sin unidad al final.</b> La cota dice la unidad de una cota de la fórmula que tenga la misma magnitud (<code>D2*2</code> con D2 en in dice in). Si no hay ninguna, dice la unidad del SI.</p>
<p><b>Verla más pequeña o más grande.</b> Usa la escala: <code>126'in[*0.1]</code> dibuja 320,04 y la cota sigue diciendo «126 in», subrayada.</p>
<p><b>Solo lectura.</b> En una cota de <b>solo lectura</b>, la unidad solo cambia la etiqueta (una medida de 254 mm, con la unidad in, dice «10 in»).</p>
<p><b>Fracciones.</b> En pulgadas se puede teclear <code>5/8</code> o, con entero, <code>1+5/8</code>. La cota los dibuja como en AsciiMath (el entero y la fracción apilada) mientras sigan valiendo lo que mide la cota, y <code>.875</code> tecleado sin cero inicial se muestra <code>.875</code>. Un valor calculado se muestra en decimal: no se redondea a fracciones. Las cotas de referencia y las de escala siempre van en decimal. En SVG y DXF la fracción sale como texto plano (<code>1 5/8</code>).</p>
<h4>Escala con unidades</h4>
<p><b>Escala con unidades</b> (escala de representación): para una magnitud que no es una longitud, la escala lleva unidades y la magnitud por la escala da la longitud del dibujo.</p>
<p><b>Ejemplo.</b> <code>30'kN[*1'mm/kN]</code> mide 30 mm y la cota dice «30 kN», <b>sin subrayar</b> (no está fuera de escala, está a la escala que declaraste).</p>
<p><b>Escala como variable.</b> La escala puede ser una variable de texto, <code>eF:1'mm/kN</code>, y cada cota o vector la usa con <code>[*eF]</code>. Cada uno lee la <code>eF</code> definida antes, según el <a href="#" data-help="calc" data-topic="orden-de-lectura">orden de lectura</a>. Si la redefines más abajo (<code>eF:10'mm/kN</code>), cambia la escala de lo que queda debajo.</p>
<p><b>Avisos.</b> Si la escala por la magnitud no da una longitud (<code>30'kN[*2'mm]</code>), la app avisa con ⚠. Sin escala, <code>30'kN</code> mide 30000 (en el SI), y la app también lo avisa.</p>
<p><b>Solo lectura con otra magnitud.</b> Una cota de <b>solo lectura</b> con unidad de otra magnitud (kN) necesita una escala con unidades para leer la medida. Hasta tenerla, dice «⚠ kN». Con la escala, dice la medida entre la escala (45 mm con <code>1'mm/kN</code> dicen «45 kN»).</p>
<h4>Cotas con unidad en fórmulas</h4>
<p>En las fórmulas y en los textos de cálculo una cota con unidad entra como <b>cantidad</b>: lo que dice su etiqueta, con su magnitud y sin la escala.</p>
<p><b>Ejemplo.</b> Con D2 = 126 in y D4 = 20 in, <code>A:D2*D4=</code> da el área (en m²; <code>A='ft^2</code> la pide en ft²).</p>
<p><b>Cota sin unidad.</b> Sigue entrando como número: para sumarla a una con unidad, dale la unidad en la fórmula, <code>D1'mm+D2</code> (<code>D1+D2</code> da ⚠).</p>
</details>
<details><summary>Solo lectura (referencia)</summary>
<p>Mide y muestra el valor en cursiva sin restringir la geometría.</p>
<ul><li>Toca una cota una vez para <b>seleccionarla</b> (por ejemplo para borrarla), <b>arrástrala</b> para reposicionarla, y <b>toca dos veces</b> para editar su valor.</li></ul>
</details>
<details><summary>Fórmulas</summary>
<p>En cualquier cota se puede escribir una expresión: <code>3π/4</code>, <code>2π*5</code>, <code>10*sin(30)</code>, <code>10+1/3</code>, <code>√2</code>, <code>2^3</code>. Lo mismo vale dentro de las salidas <code>expr=</code> y de las asignaciones <code>x:...</code> de los <a href="#" data-help="calc" data-topic="asignar-y-mostrar-valores">textos</a>.</p>
<h4>Rangos</h4>
<p>Los <b>rangos</b> son vectores de números igualmente espaciados:</p>
<ul><li><code>x:inicio..fin;n</code> define <code>x</code> con <code>n</code> elementos entre <code>inicio</code> y <code>fin</code> (ambos incluidos).</li><li><code>x:inicio..paso..fin</code> define <code>inicio</code>, <code>inicio+paso</code>... sin pasar de <code>fin</code> (el paso puede ser negativo).</li></ul>
<p>Cada parte puede ser una fórmula. <code>x=</code> muestra los elementos; un vector no se puede usar todavía dentro de una fórmula numérica (avisa).</p>
<h4>Operadores y constantes</h4>
<ul><li><b>Operadores</b>: <code>+ - * / ^</code> (también <code>×</code>, <code>÷</code>, <code>**</code>) y la multiplicación implícita (<code>2π</code>, <code>3(4+1)</code>).</li><li><b>Constantes</b>: <code>π</code> (o <code>pi</code>) y <code>e</code>.</li></ul>
<h4>Funciones de un valor</h4>
<ul><li><code>sin</code> (o <code>sen</code>), <code>cos</code>, <code>tan</code>, <code>sec</code>, <code>csc</code>, <code>cot</code>: en grados, o en radianes si el argumento lleva π o es un ángulo.</li><li><code>asin</code>, <code>acos</code>, <code>atan</code>: devuelven grados.</li><li><code>sinh</code>, <code>cosh</code>, <code>tanh</code>, <code>asinh</code>, <code>acosh</code>, <code>atanh</code>.</li><li><code>sqrt</code> (o <code>raiz</code>, <code>√</code>), <code>abs</code>, <code>exp</code>, <code>ln</code>, <code>log</code> (o <code>log10</code>).</li><li><code>deg(x)</code> (de radianes a grados) y <code>rad(x)</code> (de grados a radianes).</li><li><code>floor</code> (<code>piso</code>), <code>ceil</code> (<code>techo</code>), <code>trunc</code> y <code>sign</code> (<code>signo</code>).</li></ul>
<h4>Funciones de varios valores</h4>
<p>Los valores se separan con <code>;</code> (o con una coma seguida de espacio o tras una variable; <code>2,5</code> es el número 2,5):</p>
<ul><li><code>round(x; n)</code> (<code>redondear</code>): <code>n</code> decimales, 0 si se omite; la mitad se aleja del cero.</li><li><code>min(a; b; ...)</code>, <code>max(a; b; ...)</code>.</li><li><code>clamp(x; mínimo; máximo)</code>.</li><li><code>mod(a; b)</code>: el resultado lleva el signo de <code>b</code>.</li><li><code>hypot(a; b; ...)</code>.</li><li><code>atan2(y; x)</code>: grados.</li></ul>
<h4>Comparaciones</h4>
<p><code>&lt; &gt; &lt;= &gt;= == !=</code> (también <code>≤ ≥ ≠</code>) dan 1 si se cumplen y 0 si no (<code>==</code> y <code>!=</code> toleran el redondeo).</p>
<p><code>if(condición; si_verdadero; si_falso)</code> (o <code>si</code>) elige entre dos valores: solo calcula la rama elegida, así que <code>if(D1==0; 0; 10/D1)</code> no falla.</p>
<h4>Nombres reservados</h4>
<p>Los nombres de estas funciones no se pueden usar como nombre de cota o de variable, y tampoco <code>j</code> (la unidad imaginaria, solo en minúscula). <code>t</code>, <code>ω</code>, <code>θ</code> y <code>α</code> son nombres libres, como <code>x</code> e <code>y</code>; dentro de un actuador y de una gráfica que simula, <code>t</code> es siempre el tiempo y manda sobre una <code>t</code> definida en un texto.</p>
</details>
<details><summary>Nombres de cotas y fórmulas entre cotas</summary>
<p>Cada cota tiene un nombre automático por tipo:</p>
<ul><li><b>D</b>: distancia.</li><li><b>A</b>: ángulo.</li><li><b>R</b>: radio de arco.</li><li><b>O</b>: diámetro de círculo.</li></ul>
<p>Así salen D1, D2, A1, R1, O1...; el número no se reutiliza.</p>
<p><b>Dónde verlo y cambiarlo.</b> Lo ves en el <a href="#" data-help="estilo" data-topic="árbol-de-elementos">árbol de elementos</a> y al tocar dos veces la cota, donde también puedes <b>cambiarlo</b> (letras, números y _; el nuevo nombre se actualiza en las fórmulas que lo usan).</p>
<p><b>Usarlo en fórmulas.</b> El nombre de una cota entra en la fórmula de otra: <code>D1*sin(3π/4)</code>, <code>D1/2+1</code>, <code>2*O1</code>.</p>
<p><b>Recalcular.</b> Al cambiar el valor de una cota, las que dependen de ella se recalculan solas y la geometría se vuelve a resolver. Si el resultado es imposible, la app deshace todo y avisa. Es imposible si hay un conflicto, o si una distancia o radio quedaría en cero o negativo.</p>
<h4>Reglas</h4>
<ul><li>Un <b>ángulo</b> entra en la fórmula como su medida en radianes (igual que π): <code>sin(A1)</code> funciona y <code>R1*A1</code> es la longitud de arco.</li><li>Las cotas de <b>solo lectura</b> (referencia) sí se pueden leer, ver <a href="#" data-help="cotas" data-topic="cotas-de-solo-lectura-como-entradas">más abajo</a>.</li><li>No puede haber ciclos entre cotas conductoras (D1 depende de D2 y D2 de D1).</li><li>Un diámetro (O) vale el diámetro, no el radio.</li><li>Si se borra una cota de la que dependía otra, esa queda con su valor actual y la app avisa.</li></ul>
</details>
<details><summary>Cotas de solo lectura como entradas</summary>
<p>La fórmula de una cota conductora puede leer una cota de referencia, es decir una medida de la geometría (la longitud de una línea, un ángulo, un radio). Ver <a href="#" data-help="conceptos" data-topic="cotas-conductoras-y-de-referencia">Cotas conductoras y de referencia</a>.</p>
<h4>Cómo se resuelve</h4>
<p>La medida depende de la geometría, y la geometría depende de la cota. Por eso la app <b>resuelve y recalcula en vueltas</b> hasta que la fórmula concuerde con lo medido. Usa el método de la secante y, si no cierra, una repetición amortiguada.</p>
<p>Esto ocurre al editar una cota, al crear una y <b>mientras arrastras</b>, así que la cota de salida se mueve con el dibujo.</p>
<p><b>Puntos fijos.</b> Para que la salida no empuje a la entrada, la app <b>deja fijos los puntos que miden las cotas de solo lectura que leen las fórmulas</b> mientras resuelve. En una evolvente, por ejemplo, la cuerda D1 = R·A1 se alarga sin mover el punto tangente que mide A1. Si el dibujo necesita que esos puntos se muevan, la app lo reintenta sin fijarlos.</p>
<p><b>Al arrastrar.</b> En un mecanismo con fórmulas que leen medidas, un punto sobre un círculo que el mouse no puede alcanzar exactamente se atrae solo en la primera vuelta de cálculo.</p>
<p><b>Si no se estabiliza.</b> Por ejemplo, una cota que se define como su propia medida + 1: se deshace y se avisa.</p>
<h4>Ejemplo: la rueda que rueda sin deslizar</h4>
<p><b>Gobierna el punto de tangencia T</b> (la entrada): D1 (solo lectura) mide la distancia del origen a T y A1 (conductora, en radianes) vale <code>D1/(O1/2)</code>.</p>
<p>Al arrastrar T por el suelo, la rueda gira lo que avanza y el punto marcado P, que queda como salida, traza la cicloide, con varias vueltas.</p>
<p><b>Qué conviene.</b> Que la entrada sea la medida más estable (la posición de T) y la salida la que se calcula. Hacerlo al revés (arrastrar P y que la distancia lea el ángulo) funciona, pero es mal condicionado cerca del suelo.</p>
<h4>Límite</h4>
<p>Un arrastre muy rápido puede dejar de converger en algún paso (se conserva el último estado bueno).</p>
</details>
<details><summary>Ángulos sin límite</summary>
<p>Una cota angular ya no se queda entre 0° y 180°.</p>
<ul><li>Escribe 250° y la geometría queda a 250° (el arco se dibuja más allá de 180°).</li><li>400° es una vuelta y 40° (el arco muestra los 40°).</li></ul>
<p><b>Sentido.</b> Se mide en el sentido (antihorario u horario) en que se creó la cota.</p>
<p><b>Solo lectura.</b> Una cota angular de <b>solo lectura</b> sigue la geometría sin saltar: al pasar de 180° a 190°, a 360° y a 400° va creciendo, y al volver baja de nuevo. Para eso toma el equivalente más cercano al último valor, así que sigue bien mientras cada cambio sea de menos de media vuelta.</p>
<p><b>Dibujos viejos.</b> Conservan su valor de 0° a 180° hasta que editas esa cota (tocándola dos veces) o la arrastras a otro sector, y de ahí en adelante es continua.</p>
</details>
<details><summary>Posición del texto de la cota angular</summary>
<p>La cota angular se mueve como una cota lineal: arrastra su texto.</p>
<ul><li><b>Entre las rectas.</b> El texto se desliza a lo largo del arco y su distancia al vértice sigue al dedo.</li><li><b>Fuera de las líneas de extensión.</b> Suéltalo un poco más allá de una de las rectas y el texto queda fuera del ángulo, con el arco prolongado hasta él. El margen es de hasta 30° (menos si el ángulo es chico, o un cuarto del sector vecino si este es angosto); más lejos, en otro sector, cambia el ángulo acotado (20° o 160°) y el texto vuelve al centro del arco.</li><li><b>Arco corto.</b> Si el arco no deja sitio para dos flechas, estas van por fuera apuntando hacia dentro, el arco sigue más allá de ellas y gira a un tramo horizontal con el texto (sistema unidireccional), como en una cota lineal pequeña.</li></ul>
</details>
<details><summary>Grados o radianes</summary>
<p>En cotas angulares hay un selector de unidad.</p>
<ul><li><b>Grados:</b> sin/cos/tan usan grados (radianes si el argumento lleva π).</li><li><b>Radianes:</b> todo va en radianes.</li></ul>
<p>Las fórmulas de las cotas siempre leen grados; los <b>textos de cálculo</b> y las gráficas siguen la opción <b>Configuración → Ángulos en</b> (radianes en los dibujos nuevos, grados en los anteriores).</p>
</details>
<details><summary>Color de los puntos</summary>
<p>Toca dos veces un punto y elige su color en la ventana de <a href="#" data-help="seleccionar" data-topic="propiedades">propiedades</a> (paleta o color libre; «auto» vuelve al color normal).</p>
<p>El color solo se ve en pantalla: los puntos no salen en las exportaciones.</p>
</details>
<details><summary>Etiqueta libre</summary>
<p><b>Etiqueta libre</b>: al final del valor de una cota, <code>["texto"]</code> cambia lo que dice: <code>50["D"]</code> mide 50 y gobierna el dibujo, pero se lee «D».</p>
<p><b>Con fórmula.</b> Con <code>[$fórmula$]</code> o <code>[$$fórmula$$]</code> la etiqueta se dibuja con el motor de los textos (subíndices, griegas, fracciones): <code>50[$D/2$]</code>, <code>8[$r_1$]</code>.</p>
<p><b>Con el valor.</b> Dentro de una etiqueta entre comillas, <code>&lt;&gt;</code> es el valor de la cota (el número con su unidad, sin el símbolo ⌀ ni R). Por ejemplo, <code>["Diámetro del acetábulo : &lt;&gt;"]</code> se lee «Diámetro del acetábulo : 40.052 mm» y sigue a la cota si cambia. El <code>&lt;&gt;</code> puede ir al principio, al final o en medio (<code>["&lt;&gt; (nominal)"]</code>), y se puede repetir. Si quieres el símbolo, escríbelo: <code>["⌀&lt;&gt; H7"]</code>. También sirve en una cota de referencia, que no tiene valor que escribir. En una etiqueta con fórmula (<code>$…$</code>) y en las líneas indicativas, <code>&lt;&gt;</code> no se sustituye.</p>
<p><b>Con escala.</b> Se combina con la escala, en ese orden: <code>30[*1'mm/kN]["F"]</code>.</p>
<p><b>Editar y quitar.</b> Al editar la cota se ve completa; para quitarla, borra el corchete.</p>
<p><b>Exportación.</b> En el SVG y el DXF una etiqueta con fórmula sale como texto plano.</p>
</details>
<details><summary>Símbolos de taladro</summary>
<p>En la <b>etiqueta libre de una cota</b>, en una <b>línea indicativa</b> y en un <b>texto</b> se pueden escribir los símbolos de taladro: <b>⌀</b> diámetro, <b>↧</b> profundidad, <b>⌴</b> abocardado y <b>⌵</b> avellanado. Se escriben con la barra, como las letras griegas: <code>\\diam</code> se vuelve ⌀, <code>\\depth</code> ↧, <code>\\cbore</code> (o <code>\\counterbore</code>) ⌴ y <code>\\csink</code> (o <code>\\countersink</code>) ⌵ al teclear un espacio u otro carácter que no sea letra. Los campos de texto traen además una barra con los últimos símbolos usados y un botón <b>Símbolos</b> que abre un panel por familias, con el nombre de cada uno; insertan el símbolo donde está el cursor. Una nota típica de taladro: <code>M8 \\depth 16 \\csink 20</code>. Con <code>\\\\</code> delante (<code>\\\\cbore</code>) la palabra no se convierte.</p>
<p><b>En una cota</b> los símbolos van en el campo <b>Texto de la cota</b> del cuadro, no en el valor (ahí solo hay fórmula, unidad y escala). Vacío, la cota dice su valor; escribe ahí el texto que quieras y usa <code>&lt;&gt;</code> (botón <b>Valor</b>) donde deba ir el valor con su unidad: <code>⌀&lt;&gt;</code> se lee «⌀8 mm», <code>M&lt;&gt; ⌵ 16</code> se lee «M8 ⌵ 16». Sus botones traen los símbolos de taladro, ° y ±. Funciona con la escala y la unidad (<code>8'mm[*2]</code> con el texto <code>⌀&lt;&gt;</code>). Si escribes un símbolo en el valor, el cuadro te dice dónde va. Una etiqueta con fórmula (<code>$…$</code>) no admite estos símbolos. Escrita a mano al final del valor, <code>8["⌀&lt;&gt;"]</code> sigue valiendo y el cuadro la separa al abrirse.</p>
<p>Los símbolos no salen de la fuente: se dibujan con trazos, con las proporciones de <b>ISO 7083:2021</b> (tabla 6, de ISO 129-1) y de la altura de las cifras del texto. Por eso se ven igual en cualquier fuente y en cualquier dispositivo, y en el SVG y el DXF salen como líneas, no como letras. En el campo donde escribes, en cambio, el símbolo se ve con la fuente del sistema (en un iPad, un ⌴ o ⌵ puede verse como un cuadro vacío), pero el dibujo es el correcto.</p>
<h4>Límites y desviaciones apilados</h4>
<p>No hay campos de tolerancia: se escriben como fórmula en <b>Texto de la cota</b>.</p>
<table class="fref"><thead><tr><th>Para</th><th>Con punto decimal</th><th>Con coma decimal</th></tr></thead><tbody><tr><td>Límites</td><td><code>$\${:(1.257),(1.250):}$$</code></td><td><code>$\${:(1,257),(1,250):}$$</code></td></tr><tr><td>Nominal y desviaciones</td><td><code>$1.250 {:(+0.007),(-0.000):}$</code></td><td><code>$1,250 {:(+0,007),(-0,000):}$</code></td></tr><tr><td>Con cantidad y diámetro</td><td><code>$"2x ⌀" {:(0.6257),(0.6250):}$</code></td><td><code>$"2x ⌀" {:(0,6257),(0,6250):}$</code></td></tr></tbody></table>
<ul><li>El campo debe <b>empezar con <code>$</code></b>. Si hay texto delante, se ve tal cual lo escribiste.</li><li>El texto que acompaña va entre <b>comillas rectas</b> (<code>"2x ⌀"</code>). Las tipográficas (<code>“ ”</code>) no sirven: en el iPad se evitan desactivando <b>Ajustes → General → Teclado → Puntuación inteligente</b>.</li><li>Entre los dos paréntesis va una <b>coma</b>. El primero queda arriba.</li><li>Escribe los ceros finales (<code>0.6250</code>): se muestran tal como los escribes.</li><li>Los números son texto fijo: <b>no cambian con la medida</b>, y <code>&lt;&gt;</code> no vale dentro de una fórmula.</li><li>La fórmula sale con la fuente de la cota.</li><li>En la exportación a <b>SVG y DXF</b> la fórmula sale como texto sin apilar; en pantalla, PNG y PDF sale apilada.</li></ul>
<h4>Tolerancias geométricas</h4>
<p>Los 14 símbolos de característica de <b>ISO 1101</b> se escriben igual, con la barra, y se dibujan con trazos: <code>\\straightness</code> ⏤ rectitud, <code>\\flatness</code> ⏥ planitud, <code>\\circularity</code> circularidad, <code>\\cylindricity</code> ⌭ cilindricidad, <code>\\profileline</code> ⌒ perfil de línea, <code>\\profilesurface</code> ⌓ perfil de superficie, <code>\\parallelism</code> ⫽ paralelismo, <code>\\perpendicularity</code> ⟂ perpendicularidad, <code>\\angularity</code> angularidad, <code>\\position</code> ⌖ posición, <code>\\concentricity</code> (o <code>\\coaxiality</code>) ◎ concentricidad y coaxialidad, <code>\\symmetry</code> ⌯ simetría, <code>\\runout</code> alabeo circular y <code>\\totalrunout</code> ⌰ alabeo total. Los que no tienen un carácter propio (circularidad, angularidad y alabeo circular, para no confundirlos con el círculo, el ángulo y la flecha de siempre) se quedan como <code>\\nombre</code> en el texto y se ven como símbolo en el dibujo. El botón <b>Símbolos</b> de los campos de texto los inserta. Las proporciones salen de la tabla 1 de ISO 1101:1983; el marco de tolerancia (el recuadro con el valor y las referencias) aún no está.</p>
<h4>Marco de tolerancia</h4>
<p><code>\\frame{celda | celda | ...}</code> dibuja un <b>marco de tolerancia</b> (ISO 1101) en una <b>etiqueta de cota</b>, una <b>línea indicativa</b> o un <b>texto</b>: un rectángulo de alto 2H (H es la altura de las cifras) dividido en celdas por las barras <code>|</code>. Cada celda lleva texto y símbolos (<code>\\nombre</code> o su carácter): <code>\\frame{\\position | ⌀0,1 \\mmc | A | B}</code> es una tolerancia de posición de ⌀0,1 en máximo material respecto a los datums A y B. Una celda sola, <code>\\frame{25}</code>, es una cota teóricamente exacta y <code>\\frame{A}</code>, un datum. El marco es una caja en línea: puede ir entre texto (<code>Posición \\frame{...} en 4 agujeros</code>), en una etiqueta de cota junto a <code>&lt;&gt;</code>, y se dibuja con trazos igual en pantalla, SVG y DXF. Un <code>\\frame{</code> sin su <code>}</code> queda como texto.</p>
<p>El botón <b>Tolerancia</b> de la barra de símbolos (en el campo de texto de una cota, de una línea indicativa y de un texto) abre un cuadro que arma el marco: elige la característica, activa <b>⌀</b> si la zona es cilíndrica, escribe el valor, el modificador (Ⓜ, Ⓛ o Ⓟ) y hasta tres datums con el suyo. Una vista previa lo dibuja, y <b>Insertar</b> lo escribe en el cursor. Con el cursor dentro de un marco ya escrito, el mismo botón lo abre para <b>cambiarlo</b>. También hay <b>Datum (letra)</b> y <b>Cota teóricamente exacta</b> para los marcos de una celda.</p>
<p><b>Datum con triángulo.</b> En una <b>línea indicativa</b> (sin cuerpo), el campo <b>Remate</b> cambia la flecha por el <b>triángulo de datum</b> (ISO 5459), vacío o relleno: su base queda sobre el elemento (en una recta o un círculo, perpendicular a él) y su punta hacia la etiqueta, de donde sale la línea. Con la etiqueta <code>\\frame{A}</code> es el datum A. El triángulo sale también en el SVG y el DXF. Su lado es de 16 px de la letra de las cotas (proporción mía, no de la norma).</p>
<p>Los modificadores de <b>ISO 2692</b> son símbolos más: <code>\\mmc</code> Ⓜ máximo material, <code>\\lmc</code> Ⓛ mínimo material y <code>\\proj</code> Ⓟ zona proyectada.</p>
</details>
<details><summary>Tamaño de letra de las cotas</summary>
<p><b>Tamaño de letra de las cotas</b>: con <b>Configuración → Cotas con la letra de los textos</b> (activada en los documentos nuevos), la letra de las cotas se mide como la de los textos.</p>
<ul><li><b>Activada:</b> en <b>puntos</b> con página y en unidades del dibujo sin ella; las cotas crecen y se achican con el zoom junto con el dibujo, también al exportar.</li><li><b>Desmarcada</b> (los dibujos anteriores): la letra va en píxeles de pantalla y no cambia con el zoom.</li></ul>
<h4>Dónde se elige</h4>
<ul><li>En el panel <a href="#" data-help="estilo" data-topic="estilo">Estilo</a>, en <b>Letra de cotas</b>: sin cotas seleccionadas cambia la del documento, que siguen todas las que no tienen una propia; con cotas seleccionadas, la suya.</li><li>En la ventana de cada cota (doble toque), en <b>Letra de la cota</b>, junto al tamaño: la <b>fuente</b> de esa cota (la de la interfaz si no eliges ninguna). Vale con la opción de la letra de los textos activada o desmarcada, y sale también en el SVG.</li><li>Varias a la vez: en el panel <a href="#" data-help="estilo" data-topic="estilo">Estilo</a>, la fila <b>Fuente</b> también cambia la de las cotas de medida y las líneas indicativas seleccionadas. Para tomarlas con un cuadro de selección, el filtro de selección debe dejar elegir <b>cotas y restricciones</b>; sin ese filtro, el cuadro solo toma elementos.</li></ul>
<h4>Flechas</h4>
<p>Las flechas y las separaciones crecen con la letra. Las cabezas de flecha siguen la norma ASME Y14.2: su largo es la altura de las cifras y su base, un tercio del largo (3:1), rellenas. Las líneas indicativas usan la misma flecha que las cotas del documento; con un trazo más grueso que el normal (grosor 2), la flecha crece con el grosor para que no quede tapada por la línea.</p>
</details>
<details><summary>Marca de centro</summary>
<p><span class="hi" data-icon="centermark" title="Marca de centro"></span> Selecciona uno o varios <b>círculos o arcos</b> y toca <b>Marca de centro</b> (grupo Cotas, intersección, división y copias): se dibuja una cruz de eje fino en su centro, con el cruce en un trazo largo y cada brazo sobresaliendo <b>3 mm</b> del contorno. El botón solo pone la marca. Para quitarla, toca la cruz y bórrala: se va entera y el círculo o arco se conserva.</p>
<p><b>Orientación</b>: no siempre debe ir alineada con los ejes del dibujo (una pieza girada, por ejemplo). Elige los círculos o arcos <b>y una línea</b> (el borde de la pieza) y toca <b>Marca de centro</b>: las cruces quedan alineadas con esa línea y la <b>siguen</b> si la línea gira (por una restricción o al arrastrarla). Una copia se alinea con su propia línea si esta también se copia; si solo copias el círculo, sigue con la original. En las propiedades del círculo o arco puedes escribir un <b>ángulo fijo</b> en grados, o <b>soltarla de la línea</b> (se queda con el ángulo que tiene). Si borras la línea, la marca vuelve a los ejes del dibujo.</p>
<p><b>Radial a un arco</b>: para los agujeros repartidos sobre un arco, toca los círculos <b>y el arco</b> y luego <b>Marca de centro</b>: en cada cruz un brazo queda radial (apunta al centro del arco) y el otro tangente, dibujado como un tramo de arco concéntrico con el de referencia, y lo siguen si algo se mueve. Si el círculo es muy grande para ese arco, el brazo tangente se dibuja recto. Al relacionar o acotar la marca, su eje tangente cuenta como una <b>recta</b>. El arco solo sirve de referencia, no recibe marca. Con dos arcos, la referencia es el último que tocaste. Si eliges tres o más elementos con varios arcos, el último es la referencia solo si los centros de los demás están sobre él; si no, se marcan todos. Para soltarla, usa <b>Soltar del arco</b> en las propiedades.</p>
<p>No es geometría propia: es una propiedad del círculo o del arco. La marca sigue al elemento si lo mueves o cambias su radio, no añade restricciones propias, viaja con las copias y sale en SVG y DXF. Un círculo en una capa apagada oculta también su marca. Su color y escala de patrón son los del elemento; el grosor es siempre fino.</p>
<p><b>Relaciones con la marca</b>: cada marca tiene dos <b>ejes</b> (el de su primer brazo y el perpendicular, o alineados con su línea de referencia) que se pueden <b>elegir tocándolos</b>, como una línea, y entrar en relaciones: un punto sobre el eje (<b>Coincidente</b>), paralela, perpendicular, colineal, una cota punto-eje. El eje pasa por el centro y sigue la orientación de la marca, así que la relación se cumple sobre el eje dibujado. Los ejes no se dibujan ni se exportan (la marca ya lo hace); si borras un eje vuelve a crearse, y si quitas la marca se van con sus relaciones.</p>
</details>
<details><summary>Línea de centro</summary>
<p><span class="hi" data-icon="centerline" title="Línea de centro"></span> Selecciona las <b>dos aristas</b> de un cilindro (el agujero o el vástago visto de lado: dos líneas casi paralelas) y toca <b>Línea de centro</b>: se crea su eje, una línea de tipo «eje» fino a media distancia entre las dos, que sobresale <b>3 mm</b> por cada extremo. Si las aristas se dibujaron en sentido contrario, da igual.</p>
<p><b>Alargar y acortar</b>: selecciona la línea y arrastra cualquiera de sus extremos a lo largo del eje; el extremo se queda donde lo sueltes (aunque te salgas un poco de lado, vuelve al eje) y esa longitud <b>se recuerda</b>: si luego mueves las aristas o cambias el diámetro, cada extremo conserva su distancia respecto de la arista. Se puede dejar más corta que el cilindro, pero no casi sin largo. Arrastrar el eje entero de lado lo devuelve a su sitio.</p>
<p>Es una línea normal (se selecciona, se borra, cambia de capa o de estilo, sale en SVG y DXF) con una diferencia: <b>sigue a las dos aristas</b>. Si las mueves, las giras o cambias el diámetro, el eje se recalcula solo; no añade restricciones propias. <b>Se puede relacionar</b> con otros elementos como con cualquier línea (punto sobre el eje con <b>Coincidente</b>, vertical u horizontal, paralela, perpendicular, una cota de un punto al eje): el eje es la recta que une los puntos medios de las dos aristas, así que la relación se cumple sobre el eje dibujado y, si las aristas no están fijas, se acomodan. Si borras una de las aristas, queda como línea ordinaria. Una copia o matriz que incluya las dos aristas y el eje lleva un eje atado a sus copias; si solo copias una de las aristas, la copia del eje queda ordinaria.</p>
<p>Se rechaza si las líneas se separan más de 15° entre sí (no son un cilindro) o si ya hay una línea de centro entre esas dos. Partir una arista con Dividir la suelta (el eje queda ordinario), porque la arista original deja de existir.</p>
</details>
<details><summary>Líneas indicativas</summary>
<p><b>Líneas indicativas</b> (anotaciones): con la herramienta de cota (o el botón <span class="hi" data-icon="dim-dist" title="Distancia"></span> Distancia), elige <b>un punto y el elemento al que pertenece</b>; se abre su ventana. Con una línea, es el mismo gesto del vector y del actuador lineal: el extremo elegido es la <b>cabeza</b> (ver <a href="#" data-help="dibujar" data-topic="cabeza-y-cola">Cabeza y cola</a>).</p>
<h4>Según el punto elegido</h4>
<ul><li><b>Extremo</b> de una línea, un arco, un arco elíptico o un spline abierto: <b>el elemento mismo pasa a ser la línea indicativa</b>. La flecha va en ese extremo, en la dirección de la curva. El color, el tipo de línea y el grosor son los del elemento. Cámbialos en el panel <a href="#" data-help="estilo" data-topic="estilo">Estilo</a>, con la línea indicativa o el elemento seleccionado. El elemento no sale en el SVG de corte láser.</li><li><b>Centro</b> de un círculo o arco, o <b>punto intermedio</b>: se dibuja una línea recta propia con la flecha en el punto y el estilo del panel.</li></ul>
<h4>La etiqueta</h4>
<p>La <b>etiqueta es un texto del dibujo</b>: su altura va en unidades del dibujo, como la de los textos, y su flecha es la misma de las cotas del documento.</p>
<p>En su ventana (al crearla y con doble toque) eliges:</p>
<ul><li>La etiqueta (texto suelto, <code>"texto"</code>, <code>$fórmula$</code> o <code>$$fórmula$$</code>).</li><li><b>Dónde va</b>: en una recta, un arco o un arco elíptico, un extremo o el punto medio (por defecto, el punto medio, al lado de la línea); en un spline, cualquiera de sus puntos.</li><li>El <b>punto de inserción</b> de su caja (esquinas, medios o centro, como en los textos; queda separada del punto un cuarto de altura).</li><li>La <b>fuente</b> y la <b>altura</b> (con hoja, en puntos, como los textos; nace con la fuente y la altura de los textos nuevos).</li><li><b>Mostrar solo el resultado</b>: como en los textos, <code>$$x=$$</code> se dibuja solo con su valor (<code>7.25</code>) y no como <code>x = 7.25</code>; una cadena sale sin comillas.</li></ul>
<p>Una etiqueta con fórmula <b>lee las variables</b> del dibujo (las de los textos y las de las cotas), igual que un texto: <code>$$des=$$</code> muestra el valor de <code>des</code>.</p>
<p><b>Arrastrar.</b> También puedes arrastrar la etiqueta: salta al lugar permitido más cercano. Si la geometría se mueve, la acompaña.</p>
<p><b>Qué no hace.</b> No restringe nada: el solver no la ve, y se borra con su punto o su elemento (borrarla deja el elemento).</p>
<p><b>Exportación.</b> Sale en el SVG y en el DXF, con la fórmula dibujada.</p>
</details>
</details>`,splines:`<details data-ch="splines"><summary>Splines y trazados (levas y trayectorias)</summary>
<p>Curvas libres que pasan por puntos del dibujo, la trayectoria de un punto que se mueve y las curvas equidistantes, base de levas y trayectorias.</p>
<p>Un spline es un <b>B-spline cúbico</b> que pasa por puntos reales del dibujo.</p>
<ul><li><b>Abierto:</b> curvatura nula en los extremos.</li><li><b>Cerrado:</b> periódico, suave en toda la vuelta, sin esquina en la unión.</li></ul>
<p>Esos puntos se comportan como puntos libres hasta que los restrinjas.</p>
<details><summary>Es un elemento de primera clase</summary>
<p>Un spline puede tener puntos sobre él, intersecciones y tangencias con líneas, círculos y arcos.</p>
<p>El solver resuelve estas relaciones de forma exacta, no aproximada, junto con el resto del dibujo.</p>
</details>
<details><summary>Deformación</summary>
<p>Arrastra un punto del spline, o un punto ligado a él. La curva se deforma y el resto del dibujo sigue.</p>
<p><b>Seguidor.</b> Un seguidor (por ejemplo, un punto sobre el spline y sobre una recta) recorre el perfil mientras mueves la recta.</p>
<ul><li><b>Spline abierto:</b> un punto ligado a un spline abierto no puede salirse de sus extremos. Si lo intentas, la app avisa de un conflicto y deshace.</li><li><b>Al soltar un arrastre:</b> un spline con relaciones recalcula sus parámetros internos, para que no ondule si los puntos se movieron mucho. Su forma puede cambiar ligeramente.</li></ul>
</details>
<details><summary>Botón Spline</summary>
<p><span class="hi" data-icon="spline" title="Spline"></span> <b>Botón Spline</b> (barra): toca para dibujar un spline.</p>
<p><b>Desplegable.</b> Toca de nuevo o mantén presionado el botón para abrir el <a href="#" data-help="desplegables" data-topic="spline-y-trazados">desplegable</a>, que trae:</p>
<ul><li>Trazar punto</li><li>Borrar trayectoria</li><li>Trazado a spline</li><li>Cerrar o abrir</li><li>Equidistante</li></ul>
<p><b>Datos que pide.</b> Trazado a spline y Equidistante te piden el número de puntos o la distancia al usarlos.</p>
</details>
<details><summary>Trazar punto</summary>
<p><span class="hi" data-icon="trace" title="Trazar punto"></span> <b>Trazar punto</b> hace que un punto dibuje su trayectoria cuando mueves el mecanismo.</p>
<p><b>Trazado a spline.</b> <span class="hi" data-icon="spline" title="Trazado a spline"></span> <b>Trazado a spline</b> convierte la trayectoria (la primera vuelta) en un spline editable.</p>
</details>
<details><summary>Equidistante</summary>
<p><span class="hi" data-icon="offset" title="Equidistante"></span> <b>Equidistante</b> crea una copia paralela a una distancia dada (por ejemplo, el radio del rodillo de una leva). Sirve para líneas, arcos, círculos, elipses, arcos elípticos y splines. Selecciona los elementos y elígela en el desplegable de Spline.</p>
<p><b>Sentido.</b> En círculos, arcos y contornos cerrados, una distancia positiva va hacia afuera. En una línea o un contorno abierto, va a la izquierda del recorrido (que empieza en el elemento más antiguo). Con signo negativo va al otro lado.</p>
<p><b>A los dos lados a la vez.</b> Escribe un valor positivo y otro negativo, separados por el separador de argumentos del dibujo: <code>3,-2</code> si el indicador decimal es el punto, y <code>3;-2</code> si es la coma. Se crean las dos copias, cada una con su propia cota.</p>
<p><b>Líneas, arcos y círculos.</b> La copia queda <b>atada al original</b> con <b>una sola cota</b>: cámbiala y se actualiza todo. Si la borras, las curvas quedan libres.</p>
<p><b>Contornos.</b> Si eliges varias líneas y arcos unidos por sus extremos, las esquinas se cortan o se prolongan solas. En las uniones tangentes (un redondeo, una ranura) el original necesita su relación <b>Tangente</b>; sin ella, al deformarlo la distancia deja de ser exacta y la app te avisa.</p>
<p><b>Dividir y recortar.</b> Los tramos resultantes siguen atados a la cota. La excepción: recortar el original justo donde era tangente a un arco rompe esa unión y la app te avisa.</p>
<p><b>Elipses, arcos elípticos y splines.</b> Su curva paralela no es una elipse: sale un <b>spline suelto</b> que la aproxima. No sigue al original.</p>
<p>La app avisa si la distancia supera el radio de curvatura, y no crea nada si algún tramo se invierte.</p>
</details>
<details><summary>Cerrar / abrir</summary>
<p><span class="hi" data-icon="spline-closed" title="Cerrar o abrir el spline"></span> <b>Cerrar / abrir</b> cierra o abre el spline seleccionado.</p>
<p>En el SVG de corte y en el DXF, los splines salen como curvas exactas.</p>
</details>
<details><summary>Forma fija de un spline</summary>
<p><b>Forma fija de un spline</b> (en las propiedades del spline) amarra sus puntos de control entre sí con distancias ocultas.</p>
<p><b>Efecto.</b> La curva se mueve y gira como un cuerpo rígido. <b>No se deforma</b> cuando algo arrastra uno de sus puntos (por ejemplo, el perfil de un diente de engranaje que gira con su rueda).</p>
<p><b>Desmarcar.</b> Desmarca la opción para volver a editar la curva punto por punto.</p>
<p><b>Con matrices.</b> Márcala antes de copiar el spline en una matriz.</p>
</details>
</details>`,simulaciones:`<details data-ch="simulaciones"><summary>Simulaciones gráficas</summary>
<p>Mover el dibujo en el tiempo: actuadores rotacionales y lineales, el reproductor de la simulación, gráficas de medidas, engranajes, cremallera y relaciones que solo valen mientras los elementos se tocan.</p>
<details><summary>Actuadores</summary>
<p>Los <b>Actuadores</b> (grupo después de <a href="#" data-help="seleccionar" data-topic="redondeo-f-y-chaflán">Redondeo</a>) mueven el dibujo según el tiempo <code>t</code>: <span class="hi" data-icon="act-r" title="Actuador rotacional"></span> <b>MR</b> (rotacional) y <span class="hi" data-icon="act-l" title="Actuador lineal"></span> <b>ML</b> (lineal). La <b>Simulación</b> <span class="hi" data-icon="play" title="Simulación"></span> los reproduce.</p>
<h4>MR (rotacional)</h4>
<p>Se define eligiendo la línea y su extremo que será el centro de giro.</p>
<ul><li>Tócalos en cualquier orden, o selecciónalos antes de elegir la herramienta.</li><li>Gira en sentido antihorario por defecto, u horario; el sentido se ve en la flecha circular.</li></ul>
<h4>ML (lineal)</h4>
<p>Se define con <b>una línea y uno de sus extremos</b>: toca la línea y el extremo que será la <b>cabeza</b> (en cualquier orden), o selecciónalos antes de elegir la herramienta. La cola es el otro extremo, y el nombre del actuador queda en el punto medio de la línea (ver <a href="#" data-help="dibujar" data-topic="cabeza-y-cola">Cabeza y cola</a>).</p>
<p>También puedes definirlo con <b>dos puntos</b>: toca (o selecciona) primero el de la <b>cola</b> y luego el de la <b>cabeza</b>. Un toque en un lugar vacío crea el punto.</p>
<h4>Valor del movimiento</h4>
<p>A cada actuador se le da un <b>desplazamiento</b> o una <b>velocidad</b> respecto al tiempo <code>t</code>, de una de estas formas:</p>
<ul><li>Una expresión: <code>90*t</code>, <code>30*sin(2π*t)</code>.</li><li>Una tabla «tiempo; valor».</li></ul>
<h4>Editar y eliminar</h4>
<p>Toca su etiqueta, o su nombre en el <a href="#" data-help="estilo" data-topic="árbol-de-elementos">árbol de elementos</a> (grupo «Actuadores»), para editarlos o eliminarlos. El <a href="#" data-help="seleccionar" data-topic="filtrar">filtro de selección</a> puede apagar «Actuadores y gráficas».</p>
<p>Un actuador también puede estar en una <a href="#" data-help="estilo" data-topic="capas">capa</a>. Al crearlo lleva la capa actual, y la cambias en su ventana (campo <b>Capa</b>). Con la capa apagada no se ve ni se puede tocar, pero <b>sigue funcionando</b>: mueve el dibujo en la simulación y sus valores siguen disponibles para las fórmulas y las gráficas.</p>
<h4>Simulación</h4>
<p><b>Simulación</b> abre la barra de tiempo: reproduce y mueve el dibujo resolviendo las restricciones. La línea del MR no puede estar fijada en horizontal o vertical, ni su longitud cambiar en el ML.</p>
<p>El reproductor tiene:</p>
<ul><li>Paso atrás y paso adelante.</li><li>Repetición en ciclo (↻).</li><li>Vaivén (⇄).</li><li>Velocidad de 0.5x a 2.0x.</li></ul>
<p>Al detener, el dibujo vuelve a como estaba.</p>
<h4>Controlador de simulación</h4>
<p>Un <b>controlador de simulación</b> es una pastilla <span class="hi" data-icon="play" title="Simulación"></span> <code>▶ nombre</code> en el dibujo que guarda <b>qué actuadores mueve</b> y su propio <b>tiempo final</b>. Sirve para tener varios mecanismos en un archivo y reproducir cada uno por separado.</p>
<ul><li><b>Crear.</b> En el grupo de Actuadores, <b>Controlador</b>: toca donde va. Los actuadores que estén en la selección (su línea, o sus dos puntos) quedan elegidos de entrada; en la ventana puedes marcar o quitar otros. Elige un nombre (letras, números y <code>_</code>) y el tiempo final.</li><li><b>Reproducir.</b> Toca el <code>▶</code> de la pastilla: abre la barra de tiempo y mueve solo sus actuadores. El resto de los mecanismos queda quieto. Tocar el nombre abre sus propiedades (también desde el árbol, en Actuadores).</li><li><b>Sin controladores</b>, la simulación de siempre mueve todos los actuadores. Con al menos un controlador, el botón <b>Simulación</b> pide tocar el <code>▶</code> de uno.</li><li><b>Qué mueve.</b> Solo recibe la restricción que lo conduce lo que está en su lista. Lo que está unido a un actuador en movimiento (una cota, un punto compartido) se mueve con él, como siempre; si está en otro mecanismo sin conexión, no.</li><li><b>Al terminar.</b> <code>simend("nombre")</code> vale 1 solo en el paso en que ese controlador llega a su tiempo final; <code>simend()</code> sin nombre, para cualquiera. Ejemplo: <code>if(simend("reloj"); play("alarma"); 0)</code>. Ver <a href="#" data-help="funcs">simend</a>.</li></ul>
<p>Límites de esta versión: corre un controlador a la vez; las gráficas siguen usando todos los actuadores y el tiempo final del dibujo; la pastilla no se arrastra (para cambiar de lugar, bórrala y crea otra).</p>
<h4>Depurar un error</h4>
<p>Si la simulación se pausa con un aviso, o una gráfica dice «Se detuvo en t = X», el mecanismo no pudo resolver ese instante: lo que pide el actuador no cabe con las restricciones, las cotas y la geometría. El dibujo se queda en el último estado que se resolvió, y casi siempre la causa se ve mirándolo.</p>
<p><b>Acercarte al fallo con el reproductor</b></p>
<ol><li>Anota el tiempo del aviso. En una gráfica, X es la primera muestra que falló: el límite real está entre la muestra anterior y X.</li><li>Escribe ese tiempo en «hasta». El paso del reproductor es 1/100 del rango, así que avanzas hacia el fallo en pasos 100 veces más finos. Si aún es grueso, baja «hasta» otra vez.</li><li>Avanza con el paso adelante hasta que se pause. Mira el último cuadro: qué elemento llegó a su límite.</li><li>El aviso dice cuánto pide el actuador y hasta dónde llega: «ML1 pide -11.347 y llega hasta ≈ -11.272». Esa diferencia es lo que falta de recorrido: o pides menos, o el dibujo debe permitir más.</li><li>Al terminar, devuelve «hasta» a su valor. Es también el tiempo final de todas las gráficas y se conserva al detener: si lo dejas corto, las gráficas quedan cortas.</li></ol>
<p><b>Causas frecuentes de una simulación que se detiene</b></p>
<table class="fref"><thead><tr><th>Qué ves</th><th>Causa probable</th><th>Cómo comprobarlo</th><th>Qué hacer</th></tr></thead><tbody><tr><td>Se detiene a mitad del movimiento</td><td>Un elemento llegó a su extremo: un resorte o una barra totalmente estirada, una longitud que llega a cero, brazos alineados</td><td>El último cuadro: ¿hay algo recto, a tope o sin espacio?</td><td>Pedir menos movimiento (por ejemplo, un factor menor en la expresión del actuador), alargar el elemento o alejar el punto de anclaje</td></tr><tr><td>Falla desde t = 0 o enseguida</td><td>Una restricción impide el movimiento: la línea del MR fijada en horizontal o vertical, o la longitud del ML fijada por otra relación</td><td>Quitar las restricciones de esa línea una por una, en una copia del dibujo</td><td>Quitar o cambiar esa restricción</td></tr><tr><td>«Las cotas con fórmulas … no se estabilizan»</td><td>Dos cotas con fórmulas se leen una a la otra</td><td>Seguir las fórmulas que usan medidas de otras cotas</td><td>Romper el ciclo: una de las dos pasa a ser dato</td></tr><tr><td>«El resultado no es un número»</td><td>La expresión del actuador falla en ese t (división entre cero, tabla fuera de rango)</td><td>Evaluar la expresión en ese t</td><td>Corregir la expresión o la tabla</td></tr></tbody></table>
<p>Un aviso de restricción redundante justo al llegar al tope suele ser la misma causa: el elemento quedó recto o a tope y una relación ya no aporta nada.</p>
<p><b>Cuando el fallo es de las restricciones</b></p>
<ul><li>Al arrastrar un punto, «No se puede mover: el solver no converge» lista las relaciones que lo traban. Quitar cualquiera de ellas, o todas a la vez si el aviso lo dice, lo destraba.</li><li>«No se pudo: entra en conflicto con otras restricciones» significa que la relación nueva contradice las que ya existen: el dibujo se queda como estaba. Si solo quieres medir, usa una cota de solo lectura.</li><li>El botón <b>Redundantes</b> de Restricciones revisa las que no aportan nada y hacen más lento el solver.</li></ul>
<p><b>Cuando el fallo es del cálculo de textos</b></p>
<ul><li>Las fórmulas leen en el <a href="#" data-help="calc" data-topic="orden-de-lectura">orden de lectura</a>: una variable definida más abajo no existe todavía. El aviso lo dice: «se define después».</li><li>Los errores de cálculo (división entre cero, logaritmo de cero, raíz de un número negativo, una integral que no converge) nombran la operación. Prueba el texto aparte con ese valor de <code>t</code>.</li><li>Una gráfica que no calcula ningún punto lo dice con el nombre de la relación.</li></ul>
<p><b>Un caso resuelto</b>: un resorte movido por un ML con <code>(y(t)-xo)*5</code> se detenía en t = 0.202. Al recorrer el movimiento hasta ese punto, el resorte llegaba a quedar recto: el factor 5 pedía más estiramiento del que el dibujo permitía. Se resuelve con un factor menor o un resorte más largo.</p>
</details>
<details><summary>Gráficas</summary>
<p>La herramienta <b>Gráficas</b> <span class="hi" data-icon="graph" title="Gráfica"></span> (grupo de actuadores) dibuja relaciones entre variables. Toca donde va la esquina inferior izquierda y escribe las relaciones.</p>
<h4>Relaciones</h4>
<p>Se escriben «variable1 vs variable2», una por línea. La primera va en el eje vertical.</p>
<ul><li>Con actuadores y tiempo: <code>MR1 vs t</code>, <code>MR1.v vs t</code>, <code>D1 vs t</code>.</li><li>Con dos vectores del mismo tamaño, por su nombre o con una expresión (con <code>x:0..1;10</code> y <code>f(x):x.^2</code>): <code>f(x) vs x</code>, <code>x.^2 vs x</code>, <code>sin(x) vs x</code>.</li></ul>
<p><b>Variables.</b> Se pueden usar:</p>
<ul><li><code>t</code>.</li><li>Los actuadores (<code>MR1</code>, <code>ML1</code>); su velocidad con <code>.v</code>, por ejemplo <code>ML1.v</code>.</li><li>Las cotas con nombre.</li><li>Las variables de los textos.</li><li>Los vectores.</li></ul>
<p><b>Operaciones.</b> Cada lado admite operaciones y funciones con esas variables: <code>p1.x/p1.y vs t</code>, <code>ML1.d-p1.x vs t</code>.</p>
<p><b>Orden de lectura.</b> La gráfica se lee en su lugar de la página, como una cota con fórmula, según el <a href="#" data-help="calc" data-topic="orden-de-lectura">orden de lectura</a>: de arriba a abajo y, en una fila, de izquierda a derecha, por su esquina superior izquierda. Ve las variables y funciones definidas <b>antes</b> de ella. Lo que se define o redefine más abajo no la afecta.</p>
<p><b>El tiempo.</b> El tiempo <code>t</code> lo define solo el reproductor de la simulación (su «hasta»): la gráfica ya no tiene tiempo final.</p>
<h4>La variable x</h4>
<p>La <b>x</b> es propia de cada gráfica.</p>
<ul><li>Si el dibujo ya define <code>x</code> antes de la gráfica (un rango o un vector), se usan esos valores uno por uno.</li><li>Si no, la gráfica usa un vector genérico de <i>Muestras</i> valores entre los límites de su eje <b>x1</b> (de −10 a 10 si no los pones), así <code>sin(x)/x vs x</code> se dibuja sin definir nada.</li></ul>
<p>Se muestrea lo que se ve: con <code>x'cm</code> y el eje de 0 a 900 mm, la x va de 0 a 90 cm.</p>
<h4>Funciones de x e y: curvas de nivel</h4>
<p>Una relación <b>sin «vs»</b> que usa <code>x</code> e <code>y</code> (sin definirlas) dibuja las <b>curvas de nivel</b> de esa función: <code>h(x,y)</code>, o <code>phi(x,y)</code> con una función definida en el dibujo.</p>
<ul><li><b>Ventana.</b> La de x son los límites del eje <b>x1</b> y la de y, los del eje <b>y1</b> (de −10 a 10 si no los pones). Con la función ya dibujada, mover o acercar la ventana la vuelve a calcular.</li><li><b>Niveles automáticos.</b> Unos 8, con valores «redondos», sin contar los valores atípicos (cerca de una singularidad la función se desborda y aplastaría al resto). Cada curva lleva su valor y su color, del azul al rojo.</li><li><b>Niveles elegidos.</b> Con <code>=</code>: <code>h(x,y)=2</code>, <code>h(x,y)=[1,2,5]</code>, <code>h(x,y)=0..0.5..3</code> o <code>h(x,y)=0..3;7</code> (como un rango de una definición). Los niveles son números fijos: no ven <code>x</code> ni <code>y</code>.</li><li><b>Estilo.</b> Un estilo entre comillas elige un solo color y la línea: <code>h(x,y)=[1,2] "r--"</code>.</li><li><b>Resolución.</b> Se adapta a lo que cuesta calcular la función. Empieza con una rejilla gruesa y después parte por la mitad, varias veces, solo las celdas que cruzan un nivel o están en el borde de donde existe la función (como <code>ln(0)</code>). <i>Muestras</i> escala la resolución en proporción (100 es lo automático, 300 da el triple de puntos por lado). El cálculo se reparte entre los núcleos del equipo (Web Workers), así la pantalla no se congela. Un dibujo que lee datos guardados (<code>rfile</code>, <code>importData</code>) se calcula en la página.</li><li><b>Huecos.</b> Donde la función falla (un <code>ln</code> de un número negativo) no se dibuja nada; el resto sigue.</li></ul>
<p>Una relación de x e y puede ir junto a otras relaciones «y vs x» en la misma gráfica. No se combina con <code>t</code> ni con actuadores, y <code>x</code> e <code>y</code> no pueden estar definidas en el dibujo.</p>
<h4>Mapas de color y flechas</h4>
<p><code>Map</code> y <code>Arrows</code> dibujan un campo, es decir, algo que tiene un valor en cada punto. Sirven para tus fórmulas y para los <a href="#" data-help="archivo" data-topic="calcular-sin-salir-de-a-cad">resultados de femsolve</a>.</p>
<table class="fref"><thead><tr><th>Se escribe</th><th>Se ve</th></tr></thead><tbody><tr><td><code>Map(x^2+y^2)</code></td><td>Colores según el valor, con su escala al lado.</td></tr><tr><td><code>Arrows([-y; x])</code></td><td>Una flecha en cada punto, con la dirección y la magnitud del vector.</td></tr><tr><td><code>Map(S.vm)</code></td><td>El mismo mapa, con un resultado de femsolve: esfuerzo, temperatura, voltaje…</td></tr><tr><td><code>Arrows(S.E_{c})</code></td><td>Un campo eléctrico, una corriente o un flujo de calor.</td></tr><tr><td><code>Map(S.vm; 50*S.u)</code></td><td>El mapa sobre la pieza deformada. El factor, aquí 50, lo eliges tú. A trazos queda la forma original.</td></tr><tr><td><code>S.v=[0.2, 0.5, 0.8]</code></td><td>Curvas de nivel, como con cualquier función.</td></tr></tbody></table>
<ul><li><b>Varias capas.</b> Pon una por línea en la misma gráfica. El color queda siempre debajo.</li><li><b>Colores elegidos.</b> Con <code>=</code> escribes los límites entre un color y el siguiente: <code>Map(S.vm)=0..50..300</code>. Lo que se sale toma el color del extremo. Sirve para comparar dos mapas con la misma escala.</li><li><b>Paleta del mapa.</b> Elígela en la lista de estilos o escribe su nombre entre comillas al final. <code>Map(S.vm)</code> usa <code>viridis</code> (morado a amarillo). Prueba <code>Map(S.vm) "jet"</code> (azul, verde, amarillo y rojo), <code>Map(S.T) "hot"</code> (negro, rojo, amarillo y blanco) o <code>Map(S.vm) "gray"</code> para imprimir en grises.</li><li><b>Valores con signo.</b> En <code>Map(S.σ_(1)) "coolwarm"</code> el azul indica valores negativos, el rojo positivos y el blanco marca el cero, aunque los límites sean asimétricos. Puedes combinar niveles y paleta, por ejemplo <code>Map(S.σ_(1))=-50..10..100 "coolwarm"</code>.</li><li><b>Escala de color.</b> Arriba y abajo dice el máximo y el mínimo exactos del campo. Son los mismos de <code>max(vm)</code> y <code>min(vm)</code>.</li><li><b>Flechas.</b> La leyenda dice cuánto vale la más larga. Si termina en «o más», las pocas que la superan se dibujan con ese mismo largo: junto a una esquina el campo crece mucho y dejaría a las demás sin verse. <i>Muestras</i> cambia cuántas hay, y un estilo elige el color: <code>Arrows(S.E_{c}) "r"</code>.</li><li><b>Un vector no tiene un solo color.</b> Usa su tamaño, <code>Map(norm(S.u))</code>, o una componente: <code>Map(S.u_x)</code>, <code>Map((S.u_{1})_y)</code>, <code>Map(S.σ_(1))</code>.</li><li><b>Operaciones.</b> Se combinan con fórmulas de <code>x</code> e <code>y</code>, por ejemplo para ver cuánto se aparta un resultado de la solución exacta. Ahí <code>x</code> e <code>y</code> son los números de los ejes.</li><li><b>Misma escala en x e y.</b> Con un resultado de femsolve la pieza nunca se deforma, y sus ejes van en milímetros reales, desde la esquina inferior izquierda de la pieza o desde <a href="#" data-help="archivo" data-topic="el-origen-del-modelo">el origen que elijas</a>. En las demás gráficas se elige en sus propiedades.</li></ul>
<p>Los mapas de femsolve admiten líneas y superficies, incluso en una misma malla, para <code>Steady</code>, <code>Iterate</code> y el último instante de <code>Transient</code>. Los de <code>Harmonic</code> y <code>Modes</code> se ven en ONELAB.</p>
<h4>Mapas y diagramas en líneas</h4>
<p>En la <a href="#" data-example="grua-1d">grúa de dos barras</a>, <code>Map(S.N) "coolwarm 9px"</code> muestra la fuerza axial. Las barras comparten un nodo y cada una conserva su fuerza en ese punto. La barra roja trabaja a tracción y la azul a compresión.</p>
<ul><li><b>Grosor.</b> En los estilos de la gráfica puedes elegir entre 1 y 40 píxeles. El valor inicial es 6 y se mantiene al hacer zoom. Solo afecta a las líneas. Un contorno fino las separa del fondo, así que un color blanco también se ve.</li><li><b>Color y deformación.</b> El color cambia por bandas interpolando linealmente entre muestras consecutivas. <code>Map(norm(S.u); 100*S.u) "jet"</code> amplifica el desplazamiento 100 veces. La forma original queda a trazos. <code>Arrows(S.u)</code> coloca flechas a lo largo de los elementos.</li><li><b>Diagrama.</b> <code>Diagram(S.N)</code> dibuja el valor de un campo escalar perpendicularmente a cada elemento. Los valores positivos van hacia arriba, a la izquierda en una línea vertical y hacia afuera en un aro suave o en un contorno cerrado que coincide con el borde de una superficie de la malla. En una armadura triangular o un marco cuadrado sin superficie, cada barra conserva su lado y su signo aunque cierres la figura. Cada barra o arco del dibujo conserva su identidad aunque Gmsh lo divida en varios elementos. Dos rectas distintas se diagraman por separado. Cuando una curva se une tangencialmente a otra curva o a una recta, el diagrama continúa por el mismo lado. Al abrir un dibujo con mapas lineales antiguos, A-CAD los recalcula una vez. Se marca cada zona positiva o negativa con <code>+</code> o <code>-</code> y se escriben el mayor y el menor valor del conjunto. Solo en el diagrama, los valores cuya magnitud no supera 10⁻¹² del máximo absoluto de la serie se representan como cero, sin signo. La altura máxima automática es el 15 % del tamaño del modelo. <code>Diagram(S.N; 120) "r"</code> fija esa altura en 120 mm y usa rojo. Una altura negativa invierte el lado.</li><li><b>Niveles.</b> <code>S.T=[50, 70]</code> marca con un círculo los puntos de la línea que tienen esos valores.</li><li><b>Otros campos.</b> También puedes representar la temperatura de un conductor con <code>Map(S.T) "hot"</code> o <code>Diagram(S.T)</code> si has pedido el campo <code>T</code> en el modelo. Una lista de resultados puede contener únicamente mapas.</li></ul>
<h4>Ejes y ventana</h4>
<p><b>Sin límites en x1 y con una x con unidades</b>, la gráfica se <b>enfoca sola</b>: la ventana va de 0 a la mayor de las medidas con esa magnitud que lee la relación, también dentro de sus funciones (con una viga de L = 900 mm, de 0 a 900 mm).</p>
<p><b>Si no hay esas medidas</b> (una x sin unidades, o cortes escritos como números, <code>fsn(x, 0.5, 0)</code>), la ventana es el tramo donde la curva hace algo (saltos, quiebres o curvatura): fuera de él es constante o recta.</p>
<p><b>Una curva que hace algo en todo el rango</b> (<code>sin(x)/x</code>, <code>x^2</code>) sigue de −10 a 10.</p>
<p><b>Sin límites en y</b>, la ventana de y es la de lo que se ve en la de x.</p>
<h4>Controles de la gráfica</h4>
<p>Con la gráfica seleccionada (un toque, o al arrastrarla) aparecen controles en sus lados; sin seleccionar se ve limpia, solo la gráfica. Son cuatro deslizadores elásticos:</p>
<ul><li>Arriba: paneo horizontal (⇆).</li><li>A la derecha: paneo vertical (⇅).</li><li>Abajo: zoom horizontal (↔).</li><li>A la izquierda: zoom vertical (↕).</li></ul>
<p>Mientras mantienes un deslizador desplazado del centro, la ventana cambia: se mueve (hacia la derecha o hacia arriba, o al revés) o se acerca (derecha o arriba) o se aleja. Cambia más rápido cuanto más desplazas el deslizador. El paneo va lento cerca del centro, para afinar. Al soltar el deslizador, vuelve al centro.</p>
<p>El botón <b>⤢ Ajustar</b> de la esquina superior derecha pone todos los ejes en límites automáticos de un toque (la vista guardada no cambia).</p>
<p>Mover o acercar la ventana cambia los límites del eje (también en las propiedades de la gráfica) y una x genérica se vuelve a calcular dentro de ellos.</p>
<h4>Vista guardada</h4>
<p>Un doble toque en un deslizador vuelve ese eje a la <b>vista guardada</b>.</p>
<ul><li><b>Guardarla:</b> deja la gráfica en la posición y el acercamiento que quieres y toca el botón redondo de la esquina, entre los deslizadores de zoom (queda relleno y guarda los límites de x1 e y1). Después puedes mover y acercar libremente y el doble toque la recupera.</li><li><b>Borrarla:</b> un doble toque en ese botón borra la vista guardada.</li><li><b>Sin vista guardada,</b> el doble toque en un deslizador vuelve el eje a límites automáticos.</li></ul>
<h4>Ejes secundarios</h4>
<p>Al final de la línea, <code>@y2</code>, <code>@x2</code> o <code>@x2 y2</code> dibujan la relación en los ejes secundarios: x1 inferior, x2 superior, y1 izquierdo, y2 derecho.</p>
<h4>Estilo de cada relación</h4>
<p>Va entre comillas al final de la relación, y combina:</p>
<ul><li><b>Color:</b> <code>r g b c m y k w</code> o <code>#rrggbb</code>; <code>k</code> es el color del texto.</li><li><b>Línea:</b> <code>-</code> continua, <code>--</code> discontinua, <code>:</code> punteada, <code>-.</code> raya y punto.</li><li><b>Símbolo:</b> <code>o + * . x s d ^ v &gt; &lt; p h</code> (círculo, más, asterisco, punto, equis, cuadrado, rombo, triángulos, estrella y hexágono).</li></ul>
<p>Ejemplos:</p>
<ul><li><code>σ vs N "rx"</code>: una equis roja sin línea.</li><li><code>y vs x "k--d"</code>: negra discontinua con rombos.</li><li><code>Y vs X "o"</code>: solo círculos, una <b>nube de puntos</b>, para ver cómo se distribuyen datos (por ejemplo, de <code>randn</code>).</li></ul>
<p>Con símbolo y sin línea no se dibuja la línea. Sin comillas, línea continua del color que le toca por orden. Una relación de un solo punto sin símbolo se marca con un círculo.</p>
<p>En las propiedades de la gráfica, debajo de las relaciones, cada una tiene sus listas de color, línea y símbolo, que escriben ese estilo.</p>
<h4>Propiedades</h4>
<p>Toca una gráfica para seleccionarla (se resalta): arrástrala para moverla y arrastra sus bordes o esquinas para cambiar su tamaño.</p>
<p>Un doble toque abre sus <a href="#" data-help="seleccionar" data-topic="propiedades">propiedades</a>:</p>
<ul><li>Título.</li><li>Relaciones.</li><li>Muestras.</li><li>Posición.</li><li>Tamaño.</li><li>Por cada eje: su nombre libre (por ejemplo <code>p12.x [cm]</code>, que sirve de documentación porque los ejes no muestran unidades), escala lineal o logarítmica, mínimo y máximo, y divisiones mayores y menores.</li></ul>
<h4>Puntos con trayectoria</h4>
<p>Los puntos con <a href="#" data-help="splines" data-topic="trazar-punto">«Trazar punto»</a> dibujan su trayectoria al correr la simulación y la conservan al detenerla.</p>
</details>
<details><summary>Tablas</summary>
<p>La herramienta <b>Tabla</b> <span class="hi" data-icon="table" title="Tabla"></span> (grupo de actuadores, junto a la gráfica) dibuja el resultado de una expresión como una tabla. Toca donde va su <b>esquina superior izquierda</b>; se abre el cuadro de propiedades. Doble toque para editarla después; se mueve arrastrándola y se borra con la papelera. El tamaño sale del contenido.</p>
<h4>Datos</h4>
<p>Cada entrada es una <b>expresión que se calcula en el lugar de la tabla</b>, como una cota con fórmula: ve las variables definidas antes en el <a href="#" data-help="calc">orden de lectura</a>. Si la tabla queda más arriba que la definición que usa, avisa «No reconozco…».</p>
<ul><li><b>Datos</b> (obligatorio): una matriz, por ejemplo <code>calendar(2026)</code>. Una celda que guarda otra matriz se dibuja como <b>sub-tabla</b>, con el estilo de su celda.</li><li><b>Cabecera</b>, <b>Col. izquierda</b>, <b>Col. derecha</b> y <b>Pie</b> (opcionales y separadas: una tabla no siempre las lleva). Una cabecera o un pie con más columnas que los datos, o una columna con más filas, da error.</li><li><b>Título</b> y <b>Nota</b>: texto libre con las claves <code>%T</code> (la expresión de los datos), <code>%S</code> (tamaño, <code>3×4</code>), <code>%R</code> (filas) y <code>%C</code> (columnas).</li><li><b>Máx. filas</b> y <b>Máx. columnas</b>: cortan una matriz grande; una fila «… R×C» lo indica.</li><li>La lista <b>Variables</b> inserta el nombre de una variable o función en la entrada donde estabas escribiendo.</li></ul>
<h4>Estilo por zona</h4>
<p>Elige la zona (datos, cabecera, columna izquierda, columna derecha, pie) y fija su <b>fuente</b> (vacía: la de la tabla), alineación, negrita, <b>decimales</b>, <b>tamaño</b> de letra (múltiplo del de la tabla: 2 la duplica), color de texto y fondo. En los datos, <b>Fondo 2</b> pinta las filas alternas. Un fondo sin color de texto propio usa negro o blanco, el que se lea mejor.</p>
<h4>Marco y márgenes</h4>
<ul><li><b>Borde exterior</b> y <b>separadores</b> (de filas, de columnas o ambos) con su grosor, y el color de las líneas.</li><li><b>Margen horizontal</b> y <b>vertical</b> de las celdas, la <b>fuente de la tabla</b> y el tamaño de letra en px.</li><li><b>Estilo por defecto</b> guarda el estilo de esta tabla para las nuevas (se guarda en el navegador, no en el dibujo).</li></ul>
<h4>Resaltado</h4>
<p>Una <b>regla</b> pinta las celdas de datos donde su condición se cumple. Se escribe con la sintaxis de los textos de cálculo:</p>
<ul><li><code>v</code> es <b>toda la tabla</b> (el valor de los datos), así que <code>v_(i,j)</code> es la celda en la posición <code>(i,j)</code>. En la regla, <code>i</code> y <code>j</code> son la fila y la columna (desde 1) de la celda que se está probando: <code>v_(i,j)&gt;100</code> pinta las celdas cuyo contenido supera 100.</li><li>Una celda que guarda una sub-tabla se alcanza como siempre: <code>(v_(i,j))_(m,n)</code>. Aquí <code>(m,n)</code> es la posición dentro de esa sub-tabla (y <code>(p,q)</code> una más adentro). Por ejemplo, <code>strcmp((v_(i,j))_(m,n); "[Vie]")==1</code> pinta las celdas «[Vie]» de todas las sub-tablas; con <code>i==2 and j==2 and …</code> solo las de la sub-tabla de la posición (2,2).</li><li>Los argumentos de las funciones van separados por <code>;</code>, como en el resto de la app.</li><li>Un índice escrito con <b>números</b> fija la celda: <code>(v_(2,2))_(m,n)=="[Vie]"</code> pinta solo dentro de la sub-tabla de la posición (2,2) (sin él, pintaría esa posición en todas), y <code>(v_(2,2))_(4,3)=="[Vie]"</code> solo esa celda. Vale mientras la regla no use <code>i</code>, <code>j</code> (para el primer índice) ni <code>m</code>, <code>n</code> (para el segundo).</li><li>La regla se calcula <b>celda por celda</b>, así que debe depender de la posición. Una condición que da una matriz entera, como <code>calendar(2026)_(2,2)=="[Vie]"</code> (una matriz de 0 y 1), no pinta nada: escribe <code>i==2 and j==2 and (v_(i,j))_(m,n)=="[Vie]"</code>, o sin <code>i==2 and j==2</code> para todas las sub-tablas.</li><li><code>i</code>, <code>j</code>, <code>m</code>, <code>n</code>, <code>p</code> y <code>q</code> valen solo dentro de la regla; las funciones del dibujo que llames desde ella siguen viendo sus propias variables.</li><li>Si varias reglas se cumplen, manda la última. Una regla que no se puede calcular en una celda (un texto contra un número, <code>m</code> y <code>n</code> en una celda sin sub-tabla) no aplica a esa celda; una regla mal escrita avisa como error de la tabla.</li><li>Cada regla puede fijar también el <b>tamaño</b> de la letra, como múltiplo del de la zona.</li></ul>
<p>Una <b>celda con estilo propio</b> (fila y columna de los datos) manda sobre las reglas.</p>
<h4>Qué falta</h4>
<p>La tabla no se exporta a SVG ni PDF (sale en PNG), y no hay edición de una celda suelta: todo sale de las expresiones.</p>
</details>
<details><summary>Ventana 3D</summary>
<p>La herramienta <b>Ventana 3D</b> <span class="hi" data-icon="win3d" title="Ventana 3D"></span> está en el botón <b>3D</b>, al final de la barra. Pone en la hoja una ventana vacía con tres planos. En ellos dibujas croquis, y de los croquis salen las piezas.</p>
<h4>Hacer una pieza</h4>
<ol><li>Inserta la ventana: toca donde va su esquina superior izquierda.</li><li>Toca un plano para elegirlo. Tócalo otra vez para dibujar en él.</li><li>Dibuja el croquis con las herramientas de la hoja y ponle un relleno.</li><li>En el botón <b>3D</b>, toca <b>Extrusión…</b>. Escribe hasta dónde llega y pulsa <b>Aplicar</b>.</li></ol>
<p>El eje y va hacia arriba. El plano frontal es (x, y), el superior es (x, z) y el lateral es (z, y). Al girar, los planos cambian de lado para quedar detrás de la pieza.</p>
<h4>Mover y mirar</h4>
<p>Primero selecciona la ventana, con un toque.</p>
<ul><li><b>Girar</b>: arrastra dentro de ella, con un dedo o con el ratón.</li><li><b>Acercar</b>: con dos dedos dentro de la ventana, o con la rueda. Con dos dedos también se corre la pieza.</li><li><b>Mover</b>: arrastra la tira de arriba.</li><li><b>Cambiar el tamaño</b>: arrastra una esquina o un lado.</li><li><b>Elegir</b>: toca un plano, un croquis, una cara o una arista. Otro toque lo abre. La pieza completa se elige en el árbol. Lo elegido se ve en naranja, y con el trazo «Oculta» lo que queda detrás de la pieza. <b>Borrar</b> quita el croquis o la pieza elegidos.</li><li><b>Propiedades</b>: con doble toque en la tira ves todo lo que contiene, empiezas un croquis en un plano paralelo, ajustas la vista o eliminas la ventana.</li></ul>
<p>Los planos se ven cuando la ventana está seleccionada o vacía. <b>Mostrar siempre los planos</b> los deja fijos, también al imprimir.</p>
<p>El grupo <b>3D</b> del <a href="#" data-help="estilo" data-topic="árbol-de-elementos">árbol de elementos</a> tiene cada ventana con sus croquis y sus piezas, y cada pieza con sus caras y aristas. Desde ahí también se eligen y editan.</p>
<h4>Croquis</h4>
<p>Un croquis es un dibujo 2D aparte, visto de frente.</p>
<ul><li>Se dibuja con las mismas herramientas de la hoja: líneas, círculos, restricciones y cotas.</li><li>Los ejes de color dicen hacia dónde está cada dirección. Lo que ya hay en la ventana se ve tenue detrás.</li><li><b>Aceptar</b> vuelve a la hoja y guarda los cambios. <b>Cancelar</b> lo deja como estaba.</li><li>Dentro del croquis, Deshacer actúa solo en él. Ya en la hoja, un solo Deshacer quita toda la edición.</li><li>Un croquis que todavía no tiene pieza se ve en naranja en la ventana.</li></ul>
<p>Las cotas del croquis aceptan variables de la hoja, como <code>2*D</code>, si están antes de la ventana. Al cambiar <code>D</code> en la hoja cambia la pieza. Si el croquis tiene una cota con el mismo nombre, usa la suya.</p>
<p>Cada plano se puede correr: <code>y = 20</code> pone el croquis del plano superior a esa altura. También acepta fórmulas.</p>
<h4>Croquis sobre una cara</h4>
<p>Una cara plana también sirve de plano: tócala dos veces y pulsa <b>Dibujar aquí</b>. La cara se ve al fondo del croquis, con las aristas de la pieza.</p>
<ul><li>El croquis va con su cara. Si cambia la altura de la pieza, el croquis sube o baja con ella, y también lo que salga de él.</li><li>El punto (0, 0) es el origen del modelo proyectado sobre la cara, no una esquina. Por eso el dibujo no salta cuando cambia el perfil.</li><li>Una extrusión hacia un valor positivo sale de la pieza y una hacia uno negativo entra en ella. Con ella puedes agregar material o abrir un agujero: mira <a href="#" data-help="simulaciones" data-topic="unir-restar-e-intersecar">Unir, restar e intersecar</a>.</li><li>En el cuadro del plano, <b>Separación</b> aleja el croquis de la cara. Acepta fórmulas.</li><li>Una cara curva no sirve. Si borras la línea de la que sale la cara, el croquis avisa. Si borras la pieza, se borran también los croquis de sus caras y lo que salga de ellos.</li></ul>
<h4>Aristas de otras piezas</h4>
<p>Al dibujar un croquis, las aristas, los vértices y los centros de las piezas anteriores ya están en él como líneas y puntos fijos. Se usan como cualquier otra línea: tócala para acotar hasta ella, o elígela con lo que dibujas y pon una relación, como tangente o perpendicular.</p>
<ul><li>Las de la cara en la que dibujas se ven en verde azulado, con línea llena. Las que están detrás se ven tenues y con el trazo «Oculta», y un toque prefiere las de la cara.</li><li>Las que usas se ven en violeta. Solo esas quedan en el croquis.</li><li>No se pueden mover, borrar ni cambiar de tamaño: siempre se mueve lo que dibujas. Se cambian en su pieza, y el croquis las sigue.</li><li>Un croquis ve las piezas que se hicieron antes que él.</li><li>Un relleno puede usarlas como borde. Como líneas sueltas no sirven de perfil.</li><li>Si una arista que usas deja de existir, el croquis conserva su último lugar, la muestra en rojo y la ventana avisa.</li></ul>
<p>Un círculo o un arco visto desde un plano inclinado sería una elipse, y por ahora no aparece. Tampoco un arco visto de canto. Su centro sí, siempre.</p>
<h4>Extrusión</h4>
<p><b>Extrusión…</b> <span class="hi" data-icon="extrude" title="Extrusión"></span> da altura a un croquis, en la dirección del eje que atraviesa su plano.</p>
<p>El botón abre un panel al lado del dibujo, o debajo en el celular. El panel muestra el croquis de frente para que toques ahí lo que quieres usar. Cada perfil queda resaltado y en la lista <b>Perfil</b>. Otro toque, o su ×, lo quita. Si solo hay un perfil posible, ya aparece elegido. <b>Aplicar</b> crea la operación y <b>Cancelar</b> la descarta.</p>
<ul><li>Con un <b>relleno</b> sale un sólido. Un contorno dentro del relleno es un agujero. El contorno puede tocarse a sí mismo en un punto, como un arco tangente al lado de enfrente, pero no cruzarse. Si borras el relleno de una pieza y creas otro en la misma edición, la pieza lo sigue. Si hay duda, la pieza avisa y eliges su perfil en el panel.</li><li>Con <b>líneas, arcos o círculos</b> sale una superficie, sin volumen. Un toque toma toda la cadena de la que forma parte la línea. Para tomar solo un tramo, quita la marca de <b>Extender selección automáticamente</b>.</li><li><b>Crear sólido</b> les pone tapas a las líneas, si cierran. Si no cierran, la casilla está apagada y el panel dice por qué.</li><li>Puedes elegir varios perfiles a la vez, pero todos rellenos o todos líneas. Forman una sola pieza, aunque queden separados. El área de <code>base</code> y de <code>top</code> es la suma de todos.</li></ul>
<p><b>Desde</b> y <b>Hasta</b> aceptan fórmulas, como <code>2*D</code> o <code>8'cm</code>. Un número sin unidad está en la unidad del dibujo. Un valor negativo va hacia el otro lado del plano.</p>
<p>Una ventana puede tener varias piezas, cada una con su nombre.</p>
<p>Para cambiar una extrusión, ábrela en el árbol. <b>Elegir en el croquis</b> vuelve al croquis para cambiar sus perfiles.</p>
<h4>Revolución</h4>
<p><b>Revolución…</b> <span class="hi" data-icon="revolve" title="Revolución"></span> gira un croquis alrededor de un eje, para ejes, poleas, frascos y otras piezas torneadas. Dibuja solo la mitad: el perfil no puede cruzar el eje, pero sí apoyarse en él.</p>
<ul><li>El perfil se elige igual que en una extrusión.</li><li>El <b>eje</b> es una línea del croquis, normal o constructiva, o uno de los dos ejes del croquis. Lo más práctico es una línea constructiva: el panel la propone sola, y para elegir otra basta con tocarla. Para una línea normal, pulsa antes <b>Tocar</b>. El eje se ve en naranja oscuro. Una arista de otra pieza no sirve: dibuja una constructiva encima.</li><li><b>Desde</b> y <b>Hasta</b> son ángulos. Un número sin unidad está en grados, y también aceptan fórmulas, como <code>360/n</code> o <code>pi/2'rad</code>. De 0 a 360 da la vuelta completa.</li><li>El giro va según la mano derecha, con el pulgar en la dirección de la línea, de su primer punto al segundo. Un valor negativo va hacia el otro lado. Los ejes del croquis apuntan hacia arriba y hacia la derecha.</li><li>La línea del eje no cuenta como parte del perfil. Con <b>Crear sólido</b>, una línea abierta también sirve si sus dos extremos están en el eje.</li></ul>
<p>Une, resta, interseca y divide como una extrusión, por ejemplo para tornear una garganta. Las caras que barre una línea perpendicular al eje son planas y sirven para dibujar. En una vuelta parcial también lo son <code>base</code> y <code>top</code>; en la completa no existen.</p>
<p>En un croquis posterior, visto de lado, aparece el contorno de la pieza, y de frente, sus aros. El contorno de una parte curva del perfil, como un arco, por ahora no aparece.</p>
<h4>Relleno 3D</h4>
<p><b>Relleno 3D…</b> <span class="hi" data-icon="surface3d" title="Relleno 3D"></span> hace una superficie en un contorno cerrado. El contorno puede ser plano, inclinado o alabeado, y sus líneas pueden estar en croquis de planos distintos.</p>
<ol><li>Dibuja los bordes en uno o más croquis. Sus puntas deben tocarse en el espacio.</li><li>En el botón <b>3D</b>, toca <b>Relleno 3D…</b>. La ventana muestra todos los croquis con sus puntos.</li><li>Toca una línea. El contorno se sigue solo por los croquis. Si en una punta hay más de un camino, toca también las líneas que faltan.</li><li>Pulsa <b>Aplicar</b>.</li></ol>
<p><b>Extender selección automáticamente</b> es lo que hace que un toque encuentre todo el contorno. Quita la marca para elegir línea por línea.</p>
<p>También puedes tocar las esquinas una por una, o mezclar puntos y líneas. Entre dos que no se tocan, el relleno pone un lado recto, que se ve punteado. Así, con cuatro puntos de dos croquis ya hay una superficie alabeada. Con puntos, tócalos en el orden del contorno.</p>
<ul><li>Un contorno plano da una cara plana. Con cuatro lados, dos opuestos rectos, da la superficie reglada entre los otros dos. En los demás casos, una superficie lisa que pasa por todos los bordes. Unos bordes curvos admiten muchas superficies: si la que sale no es la que buscas, agrega un borde intermedio y haz dos rellenos.</li><li>La superficie sigue a sus croquis y a las medidas de la hoja. Si un contorno cerrado se abre al cambiar una medida, la ventana avisa.</li><li>En el árbol queda como <code>Sup1</code>. Sus caras y sus bordes tienen nombre, como <code>$Superficie.Sup1.C1.area=$</code>.</li><li>Las <b>aristas de las piezas</b> también sirven de borde, incluso las que hizo un corte y no están en ningún croquis. Si falta una cara entre varias superficies, un toque en un borde del hueco encuentra el contorno completo.</li><li>El relleno guarda cuál arista es, no una copia: si la pieza cambia, la superficie la sigue. Si la arista deja de existir, la ventana avisa y eliges los bordes otra vez. Si borras la operación que la hizo, el relleno se va con ella.</li><li>De los croquis sirven líneas, arcos y círculos. De las piezas, cualquier arista.</li></ul>
<p><b>Entre contornos</b> hace la superficie que va de un contorno a otro con rectas, como una tolva o la transición de un ducto cuadrado a uno redondo. Toca los contornos en orden. El primero o el último puede ser un punto, para una pirámide o un cono. Si son cerrados, <b>Crear sólido</b> les pone tapas. Si los dos contornos son abiertos y todo cae en un plano, sale una sola cara plana.</p>
<p>Si dos puntas quedan muy cerca sin tocarse, el panel dice a qué distancia están y la ventana las rodea en rojo. Casi siempre falta una restricción en un croquis, como <b>Horizontal</b>. Corrígelo antes de crear un sólido.</p>
<h4>Recortar superficies</h4>
<p><b>Recortar 3D…</b> <span class="hi" data-icon="trim3d" title="Recortar 3D"></span>, en el botón <b>3D</b>, quita los trozos que sobran, como <b>Recortar</b> en el dibujo. Las superficies que se cruzan se parten entre sí: no hace falta dividirlas antes. Los trozos de una <a href="#" data-help="simulaciones" data-topic="dividir-una-pieza">división</a> también se pueden quitar.</p>
<p>El panel empieza con todas las superficies. Quita de la lista las que no quieras recortar.</p>
<ul><li><b>Se quita:</b> toca los trozos que sobran. Quedan transparentes y en rojo, y el siguiente toque alcanza lo que hay detrás. Si no hay nada detrás, el toque recupera el trozo.</li><li><b>Se conserva:</b> toca solo los que se quedan.</li><li><b>Elegir lo que sobresale</b> marca de una vez los trozos con un borde libre y los que quedan libres sin ellos. Si haces un cubo con seis cuadrados grandes que se cruzan, deja el cubo.</li></ul>
<p>Las superficies pasan a ser una sola pieza, y luego <b>Crear sólido…</b> la puede cerrar. Toca <b>Recortar</b> en el árbol para cambiar los trozos, o bórralo para recuperarlos.</p>
<ul><li>El recorte sigue a las medidas mientras las superficies se crucen igual. Si dejan de cruzarse o aparecen trozos nuevos en lugar de los elegidos, la ventana avisa: edita el recorte y elige otra vez.</li></ul>
<p><b>En un sólido dividido</b> se quitan regiones completas. Divídelo con <a href="#" data-help="simulaciones" data-topic="dividir-una-pieza">Dividir 3D…</a> y toca las regiones que sobran.</p>
<ul><li>Si queda una sola región, es una pieza como cualquier otra: puedes redondear las aristas del corte, unirle material o volver a dividirla.</li><li>Si quedan varias, las operaciones que agregues después se hacen antes de la división, como siempre.</li><li>No se quita una sola cara de un sólido.</li></ul>
<h4>Crear un sólido con superficies</h4>
<p><b>Crear sólido…</b> <span class="hi" data-icon="solid3d" title="Crear sólido"></span>, en el botón <b>3D</b>, cierra un volumen con superficies que ya hiciste. Para un tetraedro, dibuja sus lados en dos croquis, haz sus cuatro caras con <b>Relleno 3D…</b> y toca <b>Crear sólido…</b>.</p>
<p>El panel empieza con todas las superficies. Toca una en la ventana o en el árbol para quitarla o agregarla. Los bordes abiertos se ven en rojo: ahí falta una cara o dos bordes no coinciden. Cuando no queda ninguno, ponle nombre y pulsa <b>Aplicar</b>.</p>
<ul><li>Las superficies pasan a ser partes de una sola pieza. En el árbol están debajo de ella y se pueden seguir editando: el sólido las sigue.</li><li>Las fórmulas también. El área de una superficie de una cara, como <code>$Superficie2.area=$</code>, pasa a ser la de esa cara, como <code>$Tetraedro.Sup2.C1.area=$</code>.</li><li>Para quitar el volumen, borra <b>Crear sólido</b> en el árbol. Las superficies quedan unidas en una pieza abierta.</li><li>Cada superficie conserva sus recortes y divisiones, y se hacen sobre ella sola, antes de unirla a las demás.</li></ul>
<h4>Unir, restar e intersecar</h4>
<p>En el panel de la extrusión o de la revolución, <b>Operación</b> aparece cuando ya hay una pieza y dice qué hacer:</p>
<ul><li><b>Pieza nueva</b>: queda aparte, con su nombre.</li><li><b>Unir a una pieza</b>: le agrega material. Es lo que se propone cuando el croquis está en una cara.</li><li><b>Restar de una pieza</b>: le quita material, para un agujero, una ranura o un vaciado. En un croquis sobre una cara, un valor negativo en <b>Hasta</b> entra en la pieza.</li><li><b>Intersecar con una pieza</b>: deja solo lo que las dos tienen en común.</li></ul>
<p>La pieza conserva su nombre, y <code>$Pieza.vol=$</code> da el volumen del resultado. En el árbol, cada operación está debajo de su pieza, en el orden en que se hizo. Se puede elegir, para ver qué parte de la pieza salió de ella, editar y borrar. También puedes cambiar la operación de una extrusión que ya hiciste, por ejemplo para unir dos piezas. Una pieza que ya tiene operaciones no puede pasar a ser parte de otra.</p>
<ul><li>Una cara conserva su nombre aunque se le abra un agujero o quede partida en dos. En ese caso, su área es la suma de los pedazos.</li><li>Las caras de una operación también se pueden nombrar y sirven para dibujar, como el fondo de un vaciado. Sin un nombre, se muestran con el automático, como <code>Ext2.C1</code>.</li><li>Si la operación no toca la pieza o no le quita nada, la ventana avisa, el árbol marca cuál es y se sigue viendo la pieza de antes. Casi siempre va hacia el lado contrario.</li><li>Las caras que quedan al mismo nivel se juntan en una. Se muestra con el nombre de la más antigua y, en las fórmulas, responde a los dos, con el área completa. También se juntan dos cilindros iguales, uno a continuación del otro.</li><li>Si dibujaste un lado en dos tramos, sus dos caras siguen separadas. Ver <a href="#" data-help="simulaciones" data-topic="unir-caras">Unir caras</a>.</li><li>En un croquis, las aristas de referencia son las de cada extrusión completa, también donde otra operación quitó material.</li></ul>
<h4>Redondeos y chaflanes</h4>
<p>En el botón <b>3D</b> están <b>Redondeo 3D…</b> <span class="hi" data-icon="fillet3d" title="Redondeo 3D"></span> y <b>Chaflán 3D…</b> <span class="hi" data-icon="chamfer3d" title="Chaflán 3D"></span>. Toca las aristas en la ventana o en el árbol, escribe el radio o la distancia y pulsa <b>Aplicar</b>. Otro toque quita una arista. La medida puede ser una fórmula, como <code>R</code> o <code>t/2</code>, y vale para todas. También puedes tocar dos veces una arista y pulsar <b>Redondear</b> o <b>Chaflán</b>.</p>
<ul><li>Las aristas que siguen a una sin formar esquina se incluyen solas, como todo el borde de una placa con las puntas redondas.</li><li>El chaflán quita la misma distancia en las dos caras.</li><li>En el árbol queda como <code>Red1</code> o <code>Cha1</code>, debajo de su pieza. Ahí se cambia su medida, sus aristas o su tipo, y se borra. Cada cara nueva tiene nombre, como <code>$Pieza.Red1.C1.area=$</code>.</li><li>Va en su lugar entre las operaciones: lo que agregues después no se redondea. Las divisiones van siempre al final, y por ahora no se pueden redondear las aristas que ellas hacen.</li><li>Si la medida no cabe, la ventana avisa y se sigue viendo la pieza de antes. El radio puede ser igual al espesor, o a la mitad del ancho para una punta redonda completa: la cara que desaparece deja de estar en la lista.</li><li>Si otra operación quita una de sus aristas, la ventana dice cuál falta. Quítala en el panel del redondeo.</li><li>Un croquis posterior ve las aristas originales, sin redondear. En la cara de un chaflán todavía no se puede dibujar.</li></ul>
<h4>Dividir una pieza</h4>
<p><b>Dividir 3D…</b> <span class="hi" data-icon="split3d" title="Dividir 3D"></span>, en el botón <b>3D</b>, parte una pieza con las líneas de un croquis, sin quitarle material. Dibuja el croquis en un plano o en una cara. Un sólido queda separado en regiones y una superficie, en trozos que luego puedes <a href="#" data-help="simulaciones" data-topic="recortar-superficies">recortar</a>. Sirve para dar a cada parte un material distinto, o para marcar en una cara el área donde va una carga.</p>
<ul><li>En <b>Alcance</b>, <b>Atraviesa la pieza</b> la corta por completo hacia los dos lados del croquis. <b>Entre dos distancias</b> usa <b>Desde</b> y <b>Hasta</b>, por ejemplo para dividir solo una cara de un sólido. En una superficie las distancias no cambian el resultado mientras el corte la alcance.</li><li>Si el corte atraviesa un sólido, quedan dos regiones que comparten la pared. En el árbol son <code>Div1.R1</code>, la de adentro del perfil, y <code>Div1.R2</code>, la de afuera. Con una línea abierta, <code>R1</code> es la que queda a la izquierda al recorrerla.</li><li>Si solo toca una cara, o entra sin llegar al otro lado, se divide esa cara y el volumen sigue siendo uno. Con un relleno sí quedan dos regiones, porque también separa el fondo.</li><li>Una línea abierta tiene que cruzar la pieza de lado a lado. Si termina adentro, la ventana avisa: alárgala.</li></ul>
<p><code>$Pieza.Div1.R1.vol=$</code> da el volumen de una región. El de la pieza y su área de afuera no cambian. La parte de una cara que queda afuera conserva su nombre, y la de adentro recibe uno nuevo.</p>
<p>En una superficie, la división va en su lugar, y su línea debe cruzarla de borde a borde. En un sólido, las divisiones se hacen al final, sobre la pieza con todas sus otras operaciones, aunque estén antes en el árbol. Si después le agregas material, puede que la extrusión ya no la atraviese: cambia <b>Hasta</b>.</p>
<h4>Unir caras</h4>
<p><b>Unir caras…</b> <span class="hi" data-icon="merge3d" title="Unir caras"></span>, en el botón <b>3D</b>, hace una sola de varias caras vecinas que están en la misma superficie. Toca una y el panel dice con cuáles se puede unir. <b>Agregar las vecinas</b> las toma todas.</p>
<p>Sirve con caras planas y cilíndricas, y con los trozos de una superficie alabeada que se dividió. Dos superficies alabeadas distintas no se unen aunque se toquen: haz un relleno nuevo con el contorno de las dos.</p>
<p>También puedes empezar por una cara. Cuando una cara tiene vecinas en su misma superficie, su cuadro las muestra. Marca las que quieras y toca <b>Unir caras</b>: pasan a ser una, con el nombre de la más antigua, y las fórmulas que usan el otro siguen sirviendo. Por ejemplo, las dos caras de un lado dibujado en dos tramos.</p>
<p>Queda en el árbol como una operación. Para separarlas otra vez, bórrala. Dos caras separadas por la pared de una división no se pueden unir: borra la división.</p>
<h4>Caras y aristas</h4>
<p>Las caras y las aristas salen de la pieza: se miran, se nombran y se usan en las fórmulas, pero no se mueven ni se borran. Un toque elige la que está bajo el dedo y otro abre su cuadro, con su área o su longitud, su nombre, <b>Editar pieza</b> y, en una cara plana, <b>Dibujar aquí</b>.</p>
<p>Cada cara y cada arista tiene un nombre automático, formado por la operación que la hizo y un número: <code>Ext1.C3</code> es la cara 3 de la primera extrusión y <code>Ext2.A1</code>, una arista de la segunda. <code>Ext</code> es una extrusión, también la que quita material, <code>Rev</code>, una revolución, <code>Sup</code>, un relleno, <code>Div</code>, una división, <code>Red</code>, un redondeo, y <code>Cha</code>, un chaflán. Sirven en las fórmulas, después del nombre de la pieza:</p>
<table class="fref"><thead><tr><th>Fórmula</th><th>Qué da</th></tr></thead><tbody><tr><td><code>$Pieza.Ext1.C3.area=$</code></td><td>El área de una cara</td></tr><tr><td><code>$Pieza.Ext2.top.area=$</code></td><td>El área de un extremo</td></tr><tr><td><code>$Pieza.Ext2.A1.L=$</code></td><td>La longitud de una arista</td></tr><tr><td><code>$Pieza.Div1.R1.vol=$</code></td><td>El volumen de una región</td></tr></tbody></table>
<p>Los números no cambian al borrar otras caras u operaciones, y no se vuelven a usar. En el panel de la extrusión, <b>Nombre de la operación</b> cambia <code>Ext2</code> por otro, como <code>Soporte</code>, y las fórmulas lo siguen. Una arista entre dos operaciones es de la más reciente.</p>
<p>Para un nombre más corto, ponle uno. Viene del croquis:</p>
<table class="fref"><thead><tr><th>En el croquis</th><th>En la pieza</th><th>Ejemplo</th></tr></thead><tbody><tr><td>Una línea llamada <code>Tejido</code></td><td>La cara que esa línea recorre</td><td><code>$Pieza.Tejido.area=$</code></td></tr><tr><td>Un punto llamado <code>Filo</code></td><td>La arista que ese punto recorre</td><td><code>$Pieza.Filo.L=$</code></td></tr><tr><td>El relleno</td><td>Las caras de los extremos, <code>base</code> y <code>top</code>. Las de una operación necesitan también el nombre de ella, como <code>Pieza.Ext2.top</code></td><td><code>$Pieza.top.area=$</code></td></tr></tbody></table>
<p><code>base</code> es la cara en <b>Desde</b> y <code>top</code>, la cara en <b>Hasta</b>. Puedes cambiarles el nombre, y también ponerle uno a la arista entre dos caras. Cambiar el nombre en el cuadro cambia el de la línea o el punto del croquis, y las fórmulas lo siguen. Dos de la misma pieza no pueden llamarse igual.</p>
<p>El nombre se conserva al cambiar las medidas. Si borras la línea y dibujas otra, la cara nueva no lo tiene, y su número automático también es otro. Una fórmula que usaba la anterior avisa.</p>
<h4>El volumen en la hoja</h4>
<p>Cada pieza es una variable con su nombre. <code>$Cilindro.vol=$</code> muestra su volumen y <code>$Cilindro.area=$</code>, el área de todas sus caras. Sirven en cualquier fórmula, por ejemplo <code>$m:ρ*Cilindro.vol$</code>.</p>
<p>El orden de lectura cuenta: lo que usa la ventana va antes de ella, y lo que usa la pieza, después. Mientras la pieza se calcula se ve «…».</p>
<p>El programa que hace los sólidos se descarga la primera vez, unos 7 MB. Después funciona sin conexión. Si falla la descarga, toca la ventana para intentarlo otra vez.</p>
</details>
<details><summary>Engranaje</summary>
<p><b>Engranaje</b> (grupo Restricciones) liga el giro de dos engranajes con una razón de giro.</p>
<h4>Crear la relación</h4>
<ol><li>Posiciona primero los engranes a mano, sin que los dientes interfieran.</li><li>Selecciona 2 líneas, una rígida con cada engranaje (por ejemplo el radio de cada uno que parte del centro fijo).</li><li>Teclea la razón de giro y crea la relación.</li></ol>
<p>La postura de ese momento es el punto de partida y de ahí en adelante el giro de ambos lo gobierna la razón.</p>
<h4>La razón de giro</h4>
<ul><li>Es negativa si giran en sentido contrario.</li><li>Admite fórmula, p. ej. <code>-17/34</code>. Si la fórmula usa <b>variables del dibujo</b> (<code>-L/r</code>), la razón las sigue: al cambiar <code>r</code> o <code>L</code> se recalcula sola, y la postura de ese momento pasa a ser el punto de partida (el engrane no salta). Una variable que no existe da un error claro.</li><li>Con módulos iguales es −z1/z2, o la razón de los diámetros primitivos o de base, no la de los exteriores.</li><li><b>Para corregirla</b>, haz doble clic (o doble toque) sobre la etiqueta de la relación (<code>G1</code>, <code>G2</code>…). Se abre la razón con su valor actual (<code>7/3</code> si es una fracción sencilla). Al aceptar, la postura de ese momento pasa a ser el punto de partida, como al crearla. Se puede deshacer.</li></ul>
<h4>Uso y condiciones</h4>
<p>Arrastra cualquier punto de uno de los engranes y el otro gira con la razón, varias vueltas.</p>
<p>Si un punto fijo impide girar a uno, no gira ninguno: la app avisa qué punto hay que soltar. Lo mismo con una cremallera.</p>
<p>Condiciones: cada engranaje gira alrededor de un punto fijo (el extremo de la línea que coincide con él) y sus puntos están amarrados al centro, como los de una <a href="#" data-help="dividir" data-topic="matriz-circular">matriz circular</a>.</p>
<p>No modela el contacto de los dientes. Si la razón es una fórmula de variables (<code>-z1/z2</code>), cambiar <code>z</code> o <code>m</code> la actualiza sola. Si es un número fijo, vuelve a posicionar y a crear la relación.</p>
</details>
<details><summary>Cremallera</summary>
<p><b>Cremallera</b> <span class="hi" data-icon="rack" title="Cremallera"></span> (rueda y cremallera, grupo Restricciones) liga el giro de una rueda con el avance de un punto.</p>
<h4>Crear la relación</h4>
<p>Selecciona, en este orden:</p>
<ol><li>La línea radial de la rueda.</li><li>La línea de la cremallera (o el suelo).</li><li>El punto que avanza.</li></ol>
<p>Luego teclea la razón.</p>
<h4>La razón</h4>
<p>Es cuánto avanza el punto por cada radián que gira la rueda (con signo; el radio de la rueda). Una rueda que rueda hacia la derecha por el suelo gira en sentido horario, así que la razón es −radio.</p>
<p>La razón también puede ser una fórmula de variables (<code>-R</code>): se recalcula al cambiar <code>R</code>. Para corregirla, haz doble clic (o doble toque) sobre la etiqueta de la relación (<code>Cr1</code>, <code>Cr2</code>…). Con la razón nueva el punto que avanza tiene que seguir siendo el centro de la rueda (a |razón| de la línea de la cremallera); si no, la app lo avisa y no cambia nada.</p>
<h4>Qué punto elegir</h4>
<ul><li>Para una rueda que rueda sin deslizar, el punto es su <b>centro</b>, no un punto del borde. La app lo comprueba: si elegiste el extremo del borde de la línea de la rueda, usa el otro extremo.</li><li>Para un piñón con su cremallera, un punto de la cremallera.</li></ul>
<h4>Uso y condiciones</h4>
<p>Arrastra la rueda o el punto y el otro se mueve con la razón.</p>
<ul><li>El piñón debe girar alrededor de un punto fijo (o ligado a uno con <a href="#" data-help="restricciones" data-topic="coincidente">«Coincidente»</a>).</li><li>La línea de la cremallera da la dirección del avance.</li><li>No modela el contacto de los dientes.</li></ul>
</details>
<details><summary>Relaciones finitas</summary>
<p><b>Relaciones finitas</b> («Solo en los límites», en las <a href="#" data-help="seleccionar" data-topic="propiedades">propiedades</a> de un elemento, en la lista de sus restricciones) hacen que una relación valga solo mientras los elementos se tocan.</p>
<h4>Por defecto y con la casilla</h4>
<ul><li><b>Por defecto,</b> una tangencia, un punto sobre una línea o un arco valen aunque los elementos no se vean en contacto (para el solver las líneas y los círculos son infinitos).</li><li><b>Con la casilla encendida,</b> la relación solo vale mientras los elementos <b>se tocan gráficamente</b>: su punto de contacto cae dentro de los límites (el segmento entre sus extremos, el barrido del arco) y la separación es casi cero. Fuera de eso, los elementos quedan libres.</li></ul>
<p>Si en un paso se atraviesan, se capturan.</p>
<h4>Tope en bordes</h4>
<p>Con <b>Tope en bordes</b> (aparece al marcar «Solo en los límites») el elemento no queda libre al salirse por un borde: se detiene ahí y la relación se retoma al volver hacia dentro.</p>
<ul><li>El punto queda en el extremo del segmento o del arco.</li><li>En una tangencia, el extremo del segmento o del arco se apoya en el otro elemento.</li></ul>
<h4>Ejemplo: cruz de malta</h4>
<p>Sirve para ranuras y contactos que empiezan y terminan. Una cruz de malta se arma con una relación «punto sobre línea» finita entre el perno y cada ranura (la cruz avanza una ranura por vuelta del impulsor).</p>
<p>Con geometría ideal (a/d = sen(π/n)) el perno entra de frente por la boca; con otra, entra de lado y la cruz da un salto al capturarlo.</p>
<h4>Dónde está disponible</h4>
<ul><li>Punto sobre línea.</li><li>Punto sobre círculo o arco.</li><li>Tangente línea-círculo o arco.</li><li>Tangente entre arcos.</li></ul>
</details>
<details><summary>Bibliotecas</summary>
<p>Una <b>Biblioteca</b> es un documento con funciones, scripts y tablas que quieres usar en otros.</p>
<h4>Crear una biblioteca</h4>
<p>En <b>Configuración → Biblioteca</b> marca «Es una biblioteca» y llena su ficha:</p>
<ul><li>Nombre.</li><li><b>Alias</b> (un prefijo corto, p. ej. <code>UF</code>).</li><li><b>Unidad</b>: <b>mm</b> o <b>in</b>, la unidad en que están escritos los números sin unidad de la biblioteca (8 son 8 mm o 8 in). Se declara de forma explícita al marcar «Es una biblioteca». Al insertarla en un dibujo con otra unidad se avisa y no se cambia ningún número: para que funcione en cualquiera, escribe las longitudes con unidad (<code>8'mm</code>).</li><li>Autor.</li><li>Descripción.</li><li>Lo <b>público</b>: por defecto, sus funciones y scripts. Lo que esos necesitan viaja también, como privado, y los ejemplos no viajan.</li></ul>
<h4>Guardar</h4>
<p>«Guardar en <a href="#" data-help="archivo" data-topic="github">GitHub</a>» la deja en la carpeta <code>MyLibrary/</code> del repositorio, con la extensión <code>.acad.lib</code> (antes <code>.alib.json</code>, que se sigue abriendo y se reemplaza al guardar) y una versión que sube sola (v1, v2…). Si se había abierto desde otra carpeta, ofrece mandar el original a la papelera.</p>
<p>«Abrir de GitHub» tiene la pestaña <b>Bibliotecas</b> para reabrirla.</p>
<h4>Usarla en otro documento</h4>
<ol><li>Elige <b><a href="#" data-help="archivo" data-topic="botón-archivo">Archivo</a> → Insertar biblioteca…</b>.</li><li>Elígela y confirma el alias.</li></ol>
<p>Queda un bloque <code>▸ UtilidadesFatiga (UF) · v3</code> con una copia de sus definiciones (funciona sin red).</p>
<p>Sus nombres se usan con el alias: <code>UF.C_(surf)(520'MPa, "machined")=</code>, <code>UF.Neuber_(steels)_(1,1)=</code>. El prefijo se dibuja en gris.</p>
<p>Vale desde su lugar en la página, como cualquier definición, y sus funciones usan siempre sus propias tablas aunque tu documento tenga otras con el mismo nombre.</p>
<h4>Actualizar</h4>
<p>Si la biblioteca cambia en GitHub, el bloque muestra <code>⟳ v4</code>. En sus propiedades (doble toque), «Actualizar» trae la versión nueva y antes avisa qué nombres se agregan o desaparecen.</p>
<h4>Indicador decimal y modo de ángulos</h4>
<ul><li>Si la biblioteca usa otro indicador decimal, se convierte al insertarla.</li><li>Si usa otro modo de ángulos, el bloque lo advierte.</li></ul>
</details>
</details>`,estilo:`<details data-ch="estilo"><summary>Estilo, capas y vista</summary>
<p>Color, tipo de línea, grosor y rellenos; capas; lo que muestra la vista; y el árbol de elementos.</p>
<details><summary>Estilo</summary>
<p><span class="hi" data-icon="palette" title="Estilo"></span> <b>Estilo</b> define el color, el tipo de línea y el grosor. Aplica a la selección y a lo nuevo.</p>
<ul><li><b>Color.</b></li><li><b>Tipo de línea:</b> continua, oculta, eje, fantasma, discontinua, punteada, traza y punto, o uno nuevo con su patrón.</li><li><b>Grosor:</b> fino, normal, grueso.</li><li><b>Capa:</b> asigna la selección a una capa (o a «Ninguna»). Aparece cuando lo seleccionado puede llevar capa (líneas, círculos, arcos, elipses, splines, rellenos, textos, cotas y líneas indicativas). Si los elementos están en capas distintas, dice «(varios)». No cambia la capa actual, que es la de lo nuevo. Si eliges una capa apagada, lo asignado se oculta. Se puede deshacer.</li></ul>
<p><b>Selección mixta.</b> Cada propiedad cambia solo los elementos a los que aplica:</p>
<ul><li><b>Color:</b> llega a líneas, textos y rellenos.</li><li><b>Tipo de línea y grosor:</b> llegan a los gráficos (líneas, círculos, arcos, elipses, splines, líneas indicativas y trazados). No llegan al texto ni al relleno.</li><li><b>Fuente y altura:</b> llegan solo a los textos. Sus filas aparecen cuando hay un texto seleccionado.</li><li><b>Punto de inserción:</b> es la rejilla de nueve puntos, como en la ventana de propiedades. También aparece con textos seleccionados y cambia el de todos a la vez. El punto queda fijo y cada texto se acomoda a su alrededor.</li></ul>
<p>Las filas que no sirven a lo seleccionado se ven atenuadas. Si los elementos tienen valores distintos, el control dice «(varios)» y solo cambia lo que tú elijas.</p>
<h4>Fuente y altura predeterminadas del archivo</h4>
<p>En <b>Configuración → Documento</b>:</p>
<ul><li><b>Fuente predeterminada:</b> la de los textos, líneas indicativas y cotas nuevos.</li><li><b>Altura de texto:</b> la de los textos y líneas indicativas nuevos. En puntos con página; si no, en unidades del dibujo.</li></ul>
<p>Se guardan en el archivo y <b>no cambian lo ya dibujado</b>. Con «La última usada» y la altura vacía, lo nuevo toma lo último que elegiste.</p>
<p>Con un predeterminado, cambiar la fuente o la altura de un elemento seleccionado solo cambia ese elemento. Si la cambias en el panel Estilo <b>sin nada seleccionado</b>, lo nuevo usa esa hasta que abras el archivo de nuevo o cambies el predeterminado.</p>
<p>La <b>letra de las cotas</b> se ajusta aparte: ver <a href="#" data-help="cotas" data-topic="tamaño-de-letra-de-las-cotas">Tamaño de letra de las cotas</a>.</p>
</details>
<details><summary>Acomodar textos</summary>
<p>Con textos seleccionados aparece <b>Acomodar textos</b>: acciones que mueven los textos <b>una sola vez</b>, sin crear restricciones entre ellos (a diferencia de Alinear y Distribuir de Restricciones). Sirven para ir armando un documento: escribir encima, correr hacia abajo, reorganizar ecuaciones o pasarlas a otra hoja. Todo se puede deshacer.</p>
<ul><li><b>Izquierda, Derecha, Centro:</b> alinea los bordes izquierdos (con el de más a la izquierda), los derechos (con el de más a la derecha) o los centros (con el centro del conjunto). Solo actúa en horizontal.</li><li><b>Arriba, Medio, Abajo:</b> alinea los bordes de arriba (con el de más arriba), las mitades en altura (con la mitad del conjunto) o los bordes de abajo (con el de más abajo). Sirve, por ejemplo, para ecuaciones de una misma fila. Solo actúa en vertical.</li><li><b>Apilar:</b> sigue el orden de lectura (de arriba hacia abajo y, a la misma altura, de izquierda a derecha). Cada texto queda debajo del anterior, con la <b>Separación</b> indicada. El primero no se mueve.</li><li><b>Distribuir vertical / horizontal:</b> el de más arriba y el de más abajo (o el de más a la izquierda y el de más a la derecha) no se mueven. Los de en medio quedan con el mismo espacio entre uno y otro. Pide 3 o más textos.</li><li><b>Abrir espacio:</b> baja lo seleccionado, y todo lo que está a su altura o más abajo (textos, gráficas e imágenes), en la <b>Separación</b> indicada. Deja un hueco encima.</li><li><b>Página anterior / siguiente</b> (con página): lleva el texto al mismo lugar dentro de la hoja, una hoja más arriba o más abajo.</li></ul>
<p>Con página, la separación va en milímetros. Un texto atado a una restricción o a la geometría no se mueve. Está atado si su punto tiene una restricción, o si es el de una línea, un arco o un círculo. El aviso dice cuántos quedaron.</p>
</details>
<details><summary>Relleno / achurado</summary>
<p><span class="hi" data-icon="hatch" title="Relleno / achurado"></span> <b>Relleno / achurado</b> se aplica sobre un contorno cerrado (líneas, arcos o círculo).</p>
<p>Puede ser de líneas, cruzado o sólido, con ángulo, separación y opacidad.</p>
<p>Si seleccionas también un contorno de adentro, queda como agujero. Un relleno puede llevar <b>Nombre</b> (toca dos veces el relleno): así es la región de una placa al <a href="#" data-help="archivo" data-topic="placas">exportar a ONELAB</a>.</p>
</details>
<details><summary>Página</summary>
<p>En Configuración → Página eliges el formato (Carta, A4 o medidas propias), el ancho, el alto y los márgenes. Las hojas se repiten <b>hacia abajo</b> desde el borde superior de la primera. Lo que se dibuja <b>por encima</b> de ese borde queda fuera de la página (por ejemplo, un script que dibuja hacia arriba desde el origen).</p>
<p><b>Ajustar la página a lo dibujado</b> mueve la primera hoja. Su borde superior queda un margen por encima de lo más alto. Su borde izquierdo se mueve solo si lo dibujado se sale por los lados. No toca lo dibujado, cuenta solo lo visible (una capa apagada no) y se puede deshacer. Si lo dibujado no cabe en una hoja, el aviso dice cuántas ocupa.</p>
<p>Con el sistema <b>anglosajón</b> (Configuración → Unidades) <b>1 unidad del dibujo es 1 in</b>: una cota «1» sin unidad mide 1 in (con SI, 1 mm), y la página, los márgenes, la separación de «Acomodar textos» y la escala y el grosor del SVG para corte láser se muestran y se teclean en pulgadas. Al cambiar de sistema con un dibujo con contenido se pide confirmación: lo dibujado <b>conserva sus números</b> (una línea de 100 pasa de 100 mm a 100 in), mientras la página y el tamaño de letra de cotas y textos con página conservan su tamaño físico. Las bibliotecas y clases guardadas en mm (p. ej. tornillos) se interpretan en la unidad del dibujo: en pulgadas, «8» sería 8 in.</p>
</details>
<details><summary>Capas</summary>
<p><span class="hi" data-icon="layers" title="Capas"></span> <b>Capas</b> (esquina superior izquierda del dibujo) abre la lista de capas.</p>
<p>Al principio no hay ninguna, y lo que dibujas no pertenece a ninguna capa.</p>
<h4>Crear, elegir y borrar</h4>
<ul><li><b>Crear capa:</b> la hace la <b>capa actual</b> (círculo marcado). Lo que dibujes después, incluidos puntos, textos y rellenos, queda en ella.</li><li><b>Ninguna:</b> la fila «Ninguna» vuelve a dibujar sin capa.</li><li><b>Borrar:</b> el bote <b>borra</b> la capa, y sus elementos pasan a «ninguna».</li><li><b>Renombrar:</b> puedes renombrarla en su fila.</li><li><b>Nombre en pantalla:</b> cuando hay una <b>capa actual</b>, su nombre aparece bajo el botón Capas.</li></ul>
<h4>Apagar y encender</h4>
<p>El ojo <b>apaga o enciende</b> la capa.</p>
<p>Con la capa apagada, esto pasa con sus elementos, con los puntos que solo ellos usan y con sus restricciones y cotas:</p>
<ul><li>No se ven ni se seleccionan.</li><li>No cortan al <a href="#" data-help="seleccionar" data-topic="recortar-x">recortar o extender</a>.</li><li>No se exportan.</li></ul>
<p>Siguen existiendo y el solver los respeta.</p>
<p>Apagar la capa actual la deja sin capa actual.</p>
<h4>Bloquear</h4>
<p>El candado <span class="hi" data-icon="lock" title="Bloquear"></span> <b>bloquea o desbloquea</b> la capa. Sus elementos se <b>siguen viendo</b>, pero no se pueden elegir, ni tocándolos ni con un cuadro de selección. Tampoco se editan por accidente (ni al recortar o extender). Sirve para que, al trabajar en otra capa, el cuadro de selección no tome lo de la que ya terminaste. Se sigue pudiendo <b>imantar</b> a lo bloqueado.</p>
<p>Bloquear la capa actual la deja sin capa actual. Una capa bloqueada no puede ser la actual hasta que la desbloquees. Desde el árbol agrupado por capa también se bloquea.</p>
<h4>Cambiar la capa de un elemento</h4>
<p>Para cambiar la capa de un elemento, toca dos veces sobre él.</p>
<p>Copiar y pegar, dividir y recortar conservan la capa del original.</p>
<h4>Cotas y líneas indicativas</h4>
<p>Las <b>cotas</b> y las <b>líneas indicativas</b> también tienen capa. Al crearlas llevan la capa actual, y la cambias en su ventana, con doble toque.</p>
<p>Con la capa apagada no se ven ni se exportan. Una cota sigue midiendo o mandando con su fórmula, por ejemplo la que mueve una pieza desde un cálculo.</p>
<p>Los <b>actuadores</b> también tienen capa: la cambias en su ventana (campo <b>Capa</b>). Con la capa apagada no se ven, pero siguen moviendo el dibujo en la simulación.</p>
</details>
<details><summary>Apariencia</summary>
<p><b>Configuración → Apariencia</b> cambia los colores de toda la app y del lienzo:</p>
<ul><li><b>Sistema</b> (por defecto): sigue al dispositivo, claro u oscuro.</li><li><b>Claro</b> y <b>Oscuro</b>: los fijas tú, sin importar el dispositivo.</li><li><b>Plano (blueprint):</b> papel azul de cianotipo, trazo blanco azulado y una rejilla de líneas más claras, como los planos técnicos antiguos. Las curvas de las gráficas que no tienen un color propio usan una paleta clara para verse sobre el azul.</li></ul>
<p>Se guarda <b>en este dispositivo</b>, como el idioma, y no en el archivo. Dos personas pueden ver el mismo dibujo con apariencias distintas. Tampoco cambia lo que exportas: el SVG, el PDF y las imágenes usan su propio fondo.</p>
<p>Un color que elegiste a mano para un elemento no cambia con la apariencia. Un trazo negro fijo se perderá sobre el fondo oscuro o azul; con el color <b>automático</b> el trazo siempre contrasta.</p>
</details>
<details><summary>Vista</summary>
<p><span class="hi" data-icon="eye" title="Vista"></span> <b>Vista</b> reúne estas opciones:</p>
<ul><li><b>Cuadrícula.</b></li><li><b>Imán</b> (a la cuadrícula).</li><li><b>Bloqueo suave</b> (y cada cuántos grados).</li><li><b>Snap al mover:</b> al arrastrar, el puntero se pega a otros puntos, a puntos medios y al borde de líneas, círculos y arcos que no se mueven. El puntero es el punto que agarras, o el lugar donde agarraste una línea. Un anillo marca dónde se pega. Una línea o un círculo que mueves enteros quedan exactamente tangentes a un círculo, arco o línea cercanos que no se mueven. Con el dedo (modo «Dedo dibuja») aparece además la lupa circular 2x sobre el dedo mientras arrastras, para ver dónde cae la mira. Sin objeto cerca, con el <b>Imán</b> activo, caen en la cuadrícula. El snap no crea restricciones.</li><li><b>Tiempo del imán</b> a intersecciones.</li><li><b>Mostrar u ocultar</b> restricciones, puntos, cotas y textos.</li><li><b><a href="#" data-help="estilo" data-topic="puntos-libres">Puntos libres</a>:</b> marca los puntos que nada sujeta.</li><li><b>Dedo dibuja.</b></li><li><b>Etiquetas del panel.</b></li><li><b>Escala de los trazos.</b></li></ul>
<h4>Puntos libres</h4>
<p><span class="hi" data-icon="free-pts" title="Puntos libres"></span> <b>Puntos libres</b> marca en el dibujo los puntos del contorno que ninguna relación ni cota sujeta: los que se deforman al cambiar una variable. Sirve sobre todo en un dibujo paramétrico. Viene apagado, se guarda con cada dibujo y no sale al exportar.</p>
<ul><li><b>Punto hueco de color:</b> está libre. En un círculo, la marca en el borde indica que su radio está libre.</li><li><b>Punto gris:</b> sin comprobar, o sin actualizar desde el último cambio.</li><li><b>Punto normal:</b> está sujeto.</li></ul>
<p>El botón de la barra de estado dice los <b>grados de libertad</b> y cuántos puntos libres hay («1 grado de libertad · 3 de 40 puntos libres»), o <b>Contorno definido</b>. Las <b>partes sin fijar</b> (se mueven enteras sin deformarse) se cuentan ahí y no se marcan.</p>
<p>También cuenta los <b>puntos huérfanos</b> («Contorno definido · 2 puntos huérfanos»): los que no son de ningún elemento y no sujetan nada. Suelen quedar al borrar una línea que tenía relaciones o cotas, y pueden deslizarse muy lejos. Un punto suelto que sí hace falta, como un punto medio que centra algo, no se cuenta. Al tocar el botón se listan en Diagnóstico y se pueden quitar.</p>
<p>Se actualiza solo, un momento después de cada cambio. En los dibujos en que eso pararía la app más de unos 0,3 s seguidos (o al abrir uno con más de 100 relaciones) no se repite solo: el contorno queda en gris, el botón dice <b>sin actualizar</b> y al tocarlo se recalcula. Al día, el botón abre el detalle en <a href="#" data-help="restricciones">Diagnóstico</a>.</p>
<p>Los <b>grados de libertad</b> son los movimientos independientes que le quedan al contorno: dicen cuánto falta por controlar; los puntos, dónde. Compáralos con lo que esperas:</p>
<ul><li><b>Pieza paramétrica:</b> 0. Si sale más, falta una relación o una cota.</li><li><b>Mecanismo:</b> los movimientos que debe tener. Un par de engranes ligados con <b>Engranaje</b> tiene 1, aunque casi todos sus puntos salgan libres porque se mueven con el giro. Un péndulo doble tiene 2.</li><li><b>Dibujo libre:</b> el número no importa.</li></ul>
<p>Una parte sin fijar suma 3 (dos traslaciones y un giro). Se actualizan solos tras cada cambio, también cuando los puntos quedan <b>sin actualizar</b>. Valen para la postura actual: si el botón dice <b>revisar: no coinciden</b>, puede ser una tangencia o alineación exacta; mueve un poco el dibujo y repite. El número correcto tampoco asegura que no falte una relación en un lado y sobre otra en otro: busca también las redundantes en <a href="#" data-help="restricciones">Diagnóstico</a>.</p>
<p><b>Contorno definido</b> no asegura que otro valor de una variable tenga solución ni que la forma se conserve: eso se ve probándolo.</p>
<p><b>Versión y build.</b> En la esquina inferior izquierda del dibujo ves en cursiva la <b>versión de la app y su build</b>. El build es el commit desde el que se compiló (por ejemplo <i>v1.6.1 7bc0108</i>; con «+» si tenía cambios sin commitear). Sirve para saber exactamente qué compilación corre cada dispositivo.</p>
<p><b>Archivo actual.</b> En la esquina superior derecha ves el <b>nombre del archivo actual</b> (o «sin nombre»).</p>
</details>
<details><summary>Árbol de elementos</summary>
<p><span class="hi" data-icon="list-tree" title="Árbol de elementos"></span> <b>Árbol de elementos</b> (primer botón de la barra) lista líneas, círculos, arcos, splines, textos, rellenos, puntos y relaciones.</p>
<p>Toca un elemento para seleccionarlo y ver sus puntos y restricciones.</p>
<h4>Un solo lugar para cada cosa</h4>
<p>Cada cosa tiene un solo lugar propio.</p>
<p><b>Puntos.</b> Un punto vive en el primer elemento que lo usa (los centros, en su círculo). En los demás aparece como enlace <i>↗</i> («↗ Punto p1 (en Círculo c2)»). En «Puntos sueltos» solo quedan los que no son de ningún elemento.</p>
<p><b>Enlaces.</b> Tocar un enlace selecciona el elemento y abre su lugar propio.</p>
<h4>Relaciones y cotas</h4>
<p>Las relaciones viven en «Relaciones y cotas», separadas en Cotas, Geométricas, Mecánicas y Automáticas.</p>
<p><b>Automáticas.</b> Se agrupan por la operación que las creó, numerada en el orden en que se hizo («Matriz circular 2», «Redondeo 1», «Copia espejo 1», «Chaflán», «División», «Polígono»). Las de formas fijas y vectores se agrupan por su elemento.</p>
<p><b>Sin origen.</b> Las que no tienen origen se agrupan por tipo. Son las de dibujos hechos antes de esta versión, y las que pone el imán al dibujar sobre un elemento.</p>
<p><b>Por elemento.</b> Bajo cada elemento hay una sola fila «Relaciones (n)». Tiene enlaces a las suyas y a las de sus puntos, y cuenta además las automáticas.</p>
<h4>Agrupar por capa</h4>
<p>Si el dibujo tiene capas, el botón de capas del encabezado agrupa el árbol <b>por capa</b>.</p>
<p>Primero va cada capa (también las vacías), con su ojo para encenderla o apagarla, y dentro de ella los mismos grupos por tipo. Luego van «Sin capa» y las relaciones, actuadores, gráficas y trazados, que no tienen capa.</p>
<p>Un punto sigue a su elemento aunque esté en otra capa.</p>
<h4>Contornos</h4>
<p>El grupo <b>Contornos</b> junta las líneas y arcos de trazo (no constructivos), los arcos elípticos y las splines abiertas, encadenados por sus extremos. Una fila se ve así: «Contorno 2 · cerrado · 4 líneas, 2 arcos». El contorno puede ser cerrado, abierto o ramificado (si en un nudo se juntan tres o más).</p>
<p><b>Cuándo se tocan dos extremos.</b> Dos extremos se tocan en tres casos: son el mismo punto, los ata una <a href="#" data-help="restricciones" data-topic="coincidente">coincidencia</a>, o están en el mismo lugar sin nada que los ate. En el último caso la app avisa («1 unión sin restricción»), porque al mover el dibujo la unión se puede abrir. Para atarla, pon una coincidencia.</p>
<p><b>Seleccionar.</b> Tocar un contorno selecciona todos sus elementos. Dentro van como enlaces, en el orden en que se recorren.</p>
<p><b>Abertura.</b> Si un extremo libre queda cerca de otro (hasta el 1 % del tamaño del dibujo), el contorno dice cuánto mide esa <b>abertura</b> y con qué contorno («abertura 0.0143 con el 2»). Si el contorno casi se cierra solo, dice «entre sus extremos». Es la razón típica de que un perfil que debería ser cerrado salga abierto.</p>
<h4>Agrupar un contorno</h4>
<p>Un contorno detectado se puede <b>agrupar</b>. El botón <i>Crear un contorno con estos elementos</i> de su fila crea un <b>grupo de contorno</b> (<code>k1</code>, <code>k2</code>…) con sus elementos. También puedes seleccionar elementos de trazo y usar el botón <i>Crear un contorno con la selección</i> del encabezado del árbol.</p>
<p>Un grupo es una declaración tuya. Sus líneas y arcos pasan a vivir <b>bajo él</b>, en «Contornos» (y salen de «Líneas» y «Arcos»), con todo lo suyo. La fila dice su estado, que se mide cada vez: «cerrado», «abierto · abertura 0.05 entre sus extremos», o «desconectado (2 partes)» si los miembros no forman una cadena. Puedes agrupar elementos aunque no estén conectados y mirar luego el estado.</p>
<ul><li><b>Seleccionar:</b> tocar el grupo selecciona todos sus elementos.</li><li><b>Propiedades</b> (el botón de la fila): muestran el <b>nombre</b> del grupo, que es el que muestra el árbol (sin nombre, su id), su estado y sus elementos. Desde ahí también puedes seleccionar, disolver o borrar.</li><li><b>Disolver</b> (<i>Disolver el contorno</i>): los elementos se quedan donde estaban, sin grupo, y vuelven a «Líneas» y «Arcos».</li><li><b>Borrar</b> (la papelera): borra el grupo <b>y</b> sus elementos.</li><li><b>Un solo grupo:</b> un elemento está en un solo grupo. Un círculo, un vector, un elemento constructivo o una spline cerrada no entran.</li><li><b>Reparar</b> (en las propiedades del grupo, solo si hace falta): el estado avisa de las <b>aristas repetidas</b> (el mismo elemento dibujado dos veces, que deja el contorno «ramificado») y de las <b>uniones sin restricción</b> (dos puntos distintos en el mismo lugar). <i>Quitar repetidas</i> deja uno de cada, el que más relaciones tiene. <i>Unir puntos coincidentes</i> une cada par en uno solo, y lo que usaba uno pasa a usar el otro. Las relaciones entre los dos puntos desaparecen, y la app se niega si una línea, un arco o un spline usa los dos. Ambos se pueden deshacer.</li><li><b>Copiar:</b> copiar un grupo <b>completo</b> (pegar, matrices, copia espejo) forma un grupo nuevo <b>sin nombre</b> por cada copia. Si copias solo una parte de sus elementos, la copia no hereda nada. Dividir un elemento deja los trozos en el grupo. El redondeo y el chaflán entre dos elementos del mismo grupo suman lo nuevo al grupo. Si un grupo se queda con menos de dos elementos, desaparece solo.</li></ul>
<h4>Grupos</h4>
<p>Un <b>grupo</b> (<code>g1</code>, <code>g2</code>…) reúne <b>de todo</b> lo que quieras tratar como una unidad: elementos, textos, cotas, rellenos, puntos sueltos, contornos y otros grupos, aunque no estén conectados. Un ejemplo es la vista frontal de una pieza: su contorno, un círculo, sus cotas y su título. Lo crea el botón <i>Agrupar la selección</i> del encabezado del árbol. El que crea un contorno es <i>Crear un contorno con la selección</i>.</p>
<ul><li><b>Jerarquía:</b> cada objeto tiene <b>un solo grupo</b>. Un grupo puede estar dentro de otro. Si agrupas objetos que ya están en un mismo grupo, el grupo nuevo queda ahí. Si vienen de sitios distintos, queda en la raíz.</li><li><b>En el árbol:</b> los hijos del grupo <b>cuelgan de él</b> (en «Grupos») y salen de su lista por tipo. Tocar el grupo selecciona todo lo que contiene.</li><li><b>Qué entra:</b> un elemento de un contorno entra con su <b>contorno entero</b>. Un punto que usa un elemento sigue a su elemento (solo los sueltos son miembros). De las relaciones solo entran las cotas.</li><li><b>Propiedades</b> (el botón de la fila): muestran el nombre y cuántos objetos contiene, y permiten seleccionar, disolver o borrar. Pulsa <b>Adicionar elemento</b> y toca el objeto en el dibujo. Toca un lugar vacío o pulsa Esc para cancelar. Si eliges parte de un contorno, se pide confirmación para añadirlo entero. Los objetos de otros grupos conservan su grupo.</li><li><b>Disolver</b> (<i>Disolver el grupo</i>): lo que contiene sube un nivel (al grupo de arriba, o a la raíz). <b>Borrar</b> (la papelera): borra el grupo y todo lo que contiene.</li><li><b>Copiar y dividir:</b> un grupo sin nada desaparece solo. Copiar un grupo completo (pegar, matrices y espejo) da un <b>grupo nuevo</b> con el mismo nombre, su jerarquía y sus contornos propios. Si copias solo una parte, la copia no entra al grupo del original. Dividir un grupo deja los trozos en su grupo.</li><li><b>Árbol por capas:</b> los grupos listan sus hijos como enlaces, y cada hijo sigue en su capa.</li></ul>
</details>
</details>`,archivo:`<details data-ch="archivo"><summary>Archivo y exportación</summary>
<p>Aprende a guardar y abrir dibujos (también en un repositorio de GitHub) y a exportar a PNG, PDF, SVG, DXF, SVG para corte láser y ONELAB.</p>
<details><summary>Botón Archivo</summary>
<p><span class="hi" data-icon="save" title="Archivo"></span> <b>Botón Archivo</b> (barra, entre el menú y la ayuda) abre el <a href="#" data-help="desplegables" data-topic="archivo">desplegable</a> con:</p>
<ul><li><span class="hi" data-icon="file-plus" title="Nuevo dibujo"></span> <b>Nuevo</b>, <span class="hi" data-icon="folder-open" title="Abrir"></span> <b>Abrir</b> y <span class="hi" data-icon="save" title="Guardar"></span> <b>Guardar</b></li><li><span class="hi" data-icon="folder-open" title="Recientes"></span> <b>Recientes…</b>: saltar a un dibujo que dejaste (ver <a href="#" data-help="archivo" data-topic="recientes">Recientes</a>)</li><li><b>GitHub</b>: abrir, guardar y configurar</li><li><b>Insertar</b>: imagen y biblioteca</li><li><span class="hi" data-icon="database" title="Datos"></span> <b>Datos</b></li><li><span class="hi" data-icon="export" title="Exportar"></span> <b>Exportar…</b></li></ul>
</details>
<details><summary>Cambios sin guardar</summary>
<p>El nombre del archivo (arriba a la derecha del dibujo) lleva un <b>&#42;</b> cuando hay cambios sin guardar: <code>pendulo.acad*</code>. Se quita al <b>Guardar</b> (cuando el archivo sale de verdad: si cierras la hoja de Compartir o cancelas el diálogo, sigue el &#42;), al <b>Guardar en GitHub</b>, y al volver con Deshacer al estado guardado. Abrir un archivo o empezar un dibujo nuevo parten sin &#42;. Un dibujo con contenido y sin nombre muestra <code>sin nombre*</code>.</p>
<ul><li>El &#42; solo dice que el dibujo difiere de la última vez que lo guardaste <b>en un archivo o en GitHub</b>. No distingue a dónde: si lo descargaste pero querías subirlo a GitHub, no avisa.</li><li>En una descarga normal del navegador (sin diálogo de guardar) la app no puede saber si llegó a guardarse: se da por guardada al descargar.</li><li>En <b>Recientes</b>, un dibujo con cambios sin guardar lleva también el &#42;.</li></ul>
</details>
<details><summary>Pestañas</summary>
<p>Cuando hay más de un dibujo (el actual y al menos una copia de <a href="#" data-help="archivo" data-topic="recientes">Recientes</a>), aparece una <b>barra de pestañas</b> bajo la barra de herramientas. Cada pestaña es un dibujo; toca una para saltar a ella, <b>+</b> empieza un dibujo nuevo y <b>×</b> cierra la pestaña.</p>
<ul><li>El <b>orden es fijo</b>: cada dibujo ocupa su lugar cuando se abre, y saltar entre pestañas no las reordena. Los dibujos sin nombre se numeran (<code>sin nombre</code>, <code>sin nombre 2</code>).</li><li>Las pestañas son las mismas copias de Recientes: <b>solo la activa está “viva”</b>. Al saltar, el dibujo que dejas se guarda como copia y se pierde su historial de deshacer.</li><li><b>Cerrar</b> una pestaña descarta ese dibujo (su copia puede ser el único lugar donde están sus cambios): si lleva <code>*</code>, pide confirmación. Cerrar la activa abre la siguiente (o la anterior).</li><li>Un dibujo vacío no se guarda al dejarlo: su pestaña desaparece al saltar a otra.</li><li>Mientras se cambia de pestaña, los toques siguientes se ignoran.</li><li><b>Archivo → Recientes…</b> sigue mostrando la lista completa.</li></ul>
</details>
<details><summary>Recientes</summary>
<p>Al empezar un dibujo nuevo, abrir otro archivo, un ejemplo o uno de GitHub, el dibujo que dejas queda guardado como <b>copia en este dispositivo</b>. <b>Archivo → Recientes…</b> (o un toque en el nombre del archivo, arriba a la derecha del dibujo) lista las últimas 10 copias con su fecha: <b>Abrir</b> guarda el dibujo actual y trae esa copia; <b>Quitar</b> la saca de la lista sin borrar ningún archivo.</p>
<ul><li>Son copias, <b>no los archivos</b>: la app no tiene acceso a la carpeta de donde abriste el archivo. Si cambias el original en otro lugar (Drive, tu PC), la copia sigue siendo la de cuando lo dejaste.</li><li>Dos dibujos con el mismo nombre ocupan un solo lugar: la copia más nueva reemplaza a la anterior. Un dibujo sin nombre nunca reemplaza a otro.</li><li>Un dibujo vacío no se guarda. Empezar uno nuevo ya no pregunta «¿se pierde lo no guardado?»: el anterior queda en Recientes (si el dispositivo no puede guardarlo, sí pregunta).</li><li>Al volver a una copia se pierde el historial de deshacer.</li></ul>
</details>
<details><summary>Exportar</summary>
<p><span class="hi" data-icon="export" title="Exportar"></span> <b>Exportar…</b> abre un cuadro con todos los formatos. Cada formato lleva una línea que dice para qué sirve:</p>
<ul><li><span class="hi" data-icon="pdf" title="PDF"></span> <b>PDF</b>: hojas vectoriales, para imprimir o compartir.</li><li><span class="hi" data-icon="png" title="PNG"></span> <b>PNG</b>: imagen del dibujo.</li><li><span class="hi" data-icon="svg" title="SVG"></span> <b>SVG</b>: vectorial, para editar en otro programa.</li><li><span class="hi" data-icon="laser" title="SVG para corte láser"></span> <b>SVG para corte láser</b>: a escala real en mm, con corte y marcado (abre sus opciones).</li><li><span class="hi" data-icon="dxf" title="DXF"></span> <b>DXF</b>: para AutoCAD y otros programas CAD.</li><li><span class="hi" data-icon="onelab" title="ONELAB"></span> <b>ONELAB (.zip)</b>: elementos finitos, la forma para Gmsh y la ecuación para GetDP (ver <a href="#" data-help="archivo" data-topic="exportar-a-onelab">Exportar a ONELAB</a>).</li></ul>
<p>El último formato que usaste queda resaltado. El orden no cambia.</p>
</details>
<details><summary>GitHub</summary>
<p><span class="hi" data-icon="folder-open" title="Abrir de GitHub"></span> <b>GitHub</b> (Archivo → Guardar en GitHub / Abrir de GitHub / <span class="hi" data-icon="props" title="Configurar GitHub"></span> Configurar GitHub) guarda y abre los dibujos (.acad, y los .json de antes) en un <b>repositorio privado</b>.</p>
<p>Te deja seguir un dibujo en otro dispositivo y tener el historial de versiones. Cada guardado es un commit (un registro de cambios en git).</p>
<h4>Configuración</h4>
<p>Se hace una vez por dispositivo. La app te pide:</p>
<ul><li>Repositorio (<code>usuario/repositorio</code>).</li><li>Rama.</li><li>Carpeta.</li><li>Un <b>token de acceso personal de grano fino</b> (GitHub → Settings → Developer settings → Fine-grained tokens) limitado a ese único repositorio con el permiso «Contents: Read and write».</li></ul>
<h4>Seguridad del token</h4>
<p>El token queda solo en el almacenamiento de este navegador. No entra en los archivos ni en el .acad.</p>
<p>Quien tenga acceso a tu navegador podría usarlo. Por eso conviene dar el permiso mínimo y usar un repositorio solo para dibujos.</p>
<h4>Conflictos y conexión</h4>
<p>Guardar en GitHub nunca borra lo que tienes en pantalla. Si GitHub rechaza la escritura por un conflicto, la app lo distingue:</p>
<ul><li><b>Conflicto pasajero</b> (la rama se movió mientras se escribía, o GitHub aún no ve el último cambio): la app reintenta sola, hasta tres veces y con pausa creciente. Si entra, solo avisa que hubo que reintentar.</li><li><b>Otro cambió el archivo</b> (por ejemplo, lo editaste en otro dispositivo o en otra pestaña): la app no lo pisa. Abre la ventana <b>Conflicto con GitHub</b>, que dice qué pasó y lo que respondió GitHub, con tres salidas:</li><li><b>Sobrescribir GitHub con esta versión.</b> Si GitHub rechaza el sha del archivo aunque no cambió, la app arma un commit nuevo sin usar ese sha. Lo anterior sigue en el historial de git.</li><li><b>Guardar como copia nueva en GitHub.</b> Crea «nombre copia.acad» y el dibujo sigue desde esa copia. El original no se toca.</li><li><b>Descargar una copia local.</b> Entrega el archivo por la hoja de compartir (o «Guardar como») y no toca GitHub.</li><li><b>Otro error</b> (sin conexión, permisos, límite de uso): el aviso dice la causa y ofrece descargar una copia local.</li></ul>
<p>Un segundo toque en «Guardar en GitHub» mientras el primero espera la red no hace nada. No hay fusión automática: gana una versión.</p>
<h4>Aviso de versión nueva</h4>
<p>Si abres el mismo dibujo en varios dispositivos, el de este navegador puede quedar viejo: la app lo reabre del autoguardado sin mirar GitHub. Por eso, al arrancar y al volver a la app, compara la versión que este navegador conoce con la actual de GitHub (como mucho una vez por minuto, y nunca con una ventana abierta o escribiendo un texto). Solo lo hace con un dibujo que abriste desde GitHub o guardaste allí.</p>
<ul><li><b>Solo cambió GitHub:</b> sale un aviso con la fecha de esa versión y dos botones, <b>Actualizar</b> y <b>Ahora no</b>. Actualizar abre la de GitHub; Ahora no lo cierra y no vuelve a avisar de esa misma versión mientras la app siga abierta.</li><li><b>Cambiaron los dos lados</b> (GitHub y cambios sin guardar aquí): el aviso lo dice y ofrece <b>Abrir la de GitHub y descargar la mía</b> o <b>Seguir con la mía</b>. La primera descarga antes tu versión como «nombre (este dispositivo).acad». Nada se pisa. Si sigues con la tuya, al guardar actúa la ventana de conflicto.</li><li>Si no hay red, falta el permiso o se llegó al límite de uso, no avisa nada.</li><li>Si un navegador nunca abrió ni guardó ese archivo, no tiene con qué comparar y tampoco avisa.</li><li>Solo ve lo que llegó a GitHub: lo que quedó sin guardar en el otro dispositivo no se puede detectar desde aquí.</li></ul>
<p>Sin conexión, GitHub no funciona. El guardado local sigue disponible.</p>
<h4>Historial</h4>
<p>El historial se ve en GitHub, en la pestaña del archivo → History.</p>
</details>
<details><summary>Administrar los archivos de GitHub</summary>
<p><b>Administrar los archivos de GitHub</b> (Archivo → <a href="#" data-help="archivo" data-topic="github">Abrir de GitHub</a>) es la lista de los dibujos del repositorio. Toca un nombre para abrirlo.</p>
<h4>Seleccionar y actuar sobre varios</h4>
<p>Cada fila tiene una casilla para <b>seleccionar varios</b> («Todos» / «Ninguno»). Con la selección puedes:</p>
<ul><li><b>Papelera:</b> mueve los archivos a la subcarpeta <code>_papelera</code> del repositorio. No los borra.</li><li><b>Renombrar:</b> uno a la vez.</li><li><b>Duplicar:</b> crea «nombre copia.acad».</li><li><b>Proteger</b> / «Quitar protección».</li></ul>
<h4>Papelera</h4>
<p>La pestaña <b>Papelera</b> permite <b>Restaurar</b> o <b>Eliminar definitivamente</b>.</p>
<p>Eliminar definitivamente es irreversible desde la app. El archivo sigue en el historial de git de GitHub.</p>
<h4>Proteger</h4>
<p>Un archivo <b>protegido</b> (🔒) pide una segunda confirmación para ir a la papelera y otra para eliminarse del todo.</p>
<p>La marca se guarda en el repositorio (<code>_ipad-cad.json</code>, dentro de la carpeta configurada). Por eso vale en todos tus dispositivos y viaja con el archivo al renombrarlo o moverlo.</p>
<h4>Mover, renombrar y lotes</h4>
<p>Mover y renombrar crean el destino y luego borran el original. Si algo falla a medias, queda una copia de más, pero nunca se pierde el archivo.</p>
<p>Cada operación es un commit. En lotes grandes, GitHub puede frenar las escrituras seguidas. El aviso lista lo que no se pudo hacer.</p>
<h4>Dibujo actual</h4>
<p>Arriba de la lista aparece <b>Dibujo actual</b>: el guardado automático de este dispositivo. Muestra la hora del último guardado y cuántos elementos tiene, con «Guardar en GitHub» y «Descartar y empezar nuevo».</p>
<p>Solo existe en este dispositivo y se reabre solo al iniciar la app.</p>
<h4>Fecha, búsqueda y orden</h4>
<ul><li><b>Fecha:</b> cada archivo muestra la <b>fecha de su último cambio</b>. La app la pide a GitHub en segundo plano, una por archivo. Un archivo renombrado o restaurado cuenta desde ese movimiento.</li><li><b>Buscador:</b> filtra por nombre, sin distinguir mayúsculas ni acentos. Lo que el filtro oculta no se selecciona ni recibe acciones.</li><li><b>Orden:</b> el botón alterna nombre / fecha (la más reciente primero).</li></ul>
</details>
<details><summary>Guardar / Abrir</summary>
<p>La app guarda el dibujo en un archivo <b>.acad</b> y te pide el nombre. Por dentro es JSON, así que cualquier editor de texto lo abre, pero la extensión propia permite reconocerlo. Los dibujos guardados antes como .json se siguen abriendo igual, y también puedes enlazarlos o listarlos en GitHub.</p>
<p>Además, la app recuerda el último dibujo <b>solo en este navegador</b>. Guarda un .acad para respaldarlo.</p>
<h4>Google Drive, iCloud y otras carpetas</h4>
<p><b>En iPad, iPhone y Android</b>, <b>Guardar</b> (y también las exportaciones PNG, PDF, SVG y DXF) abre la hoja de <b>Compartir</b> del sistema. <b>Guardar en Archivos</b> deja elegir la carpeta: Google Drive (con la app de Google Drive instalada), iCloud o el dispositivo. <b>Abrir</b> usa el selector de archivos del sistema, que también muestra Google Drive.</p>
<p><b>En el PC</b>, con Chrome o Edge se abre el diálogo <b>Guardar como</b> del sistema para elegir la carpeta. Con <b>Google Drive para escritorio</b> instalado, puedes elegir la carpeta de Google Drive (la unidad G: en Windows). En otros navegadores, el archivo se descarga. Para abrir, el selector de archivos también llega a esa carpeta.</p>
<p>Si el archivo tarda en generarse (un PDF grande), aparece «… está listo» con el botón <b>Guardar o compartir…</b> (en el PC, <b>Guardar…</b>). El sistema pide un toque o clic nuevo para abrir la hoja o el diálogo.</p>
</details>
<details><summary>Datos del dispositivo</summary>
<p><span class="hi" data-icon="folder-open" title="Datos"></span> <b>Archivo → Datos…</b> muestra la carpeta de datos de este dispositivo, común a todos los dibujos. Contiene los textos que guarda <code>wfile(valor, Nombre)</code> y lee <code>rfile(Nombre)</code> (ver <a href="#" data-help="funcs" data-topic="datos-entre-dibujos">Datos entre dibujos</a>), y los archivos de audio.</p>
<h4>Importar y administrar</h4>
<p><b>Importar…</b> agrega un archivo. Para un audio, la app te pide un nombre. Luego lo reduce a un canal, 16 kHz y 8 bits (unos 16 KB por segundo). El audio suena con <code>play("nombre")</code> (ver <a href="#" data-help="funcs" data-topic="sonidos">Sonidos</a>).</p>
<p>Cada dato se puede <b>probar</b> (audio), <b>exportar</b> y <b>borrar</b>.</p>
<h4>Qué viaja con el dibujo</h4>
<ul><li><b>Al guardar:</b> un dibujo lleva consigo los audios que nombra entre comillas (también dentro de una biblioteca).</li><li><b>Al abrir:</b> la app restaura los audios si faltan en el dispositivo. No pisa uno que ya exista con ese nombre: si es distinto, avisa y usa el del dispositivo.</li><li><b>Nombres con variable:</b> un nombre armado con una variable, como <code>play(n)</code>, no se detecta y no viaja con el dibujo.</li><li><b>Textos de <code>wfile</code>:</b> no viajan con el dibujo.</li></ul>
</details>
<details><summary>PNG</summary>
<p><span class="hi" data-icon="png" title="PNG"></span> <b>PNG</b> es una imagen del dibujo.</p>
<p><span class="hi" data-icon="svg" title="SVG"></span> <b>SVG</b>: vectorial.</p>
</details>
<details><summary>PDF</summary>
<p><span class="hi" data-icon="pdf" title="PDF"></span> <b>PDF</b> genera un archivo PDF con una hoja por cada página del dibujo y lo guarda como cualquier otro archivo (en el iPad: Descargas, o Compartir → Guardar en Archivos).</p>
<ul><li><b>Vectorial</b>: líneas, rellenos, gráficas y ecuaciones se ven nítidos con cualquier aumento. El texto se puede seleccionar y buscar.</li><li><b>Tamaño de hoja</b>: cada hoja tiene el tamaño exacto de la página (carta o A4), sin márgenes ni encabezados agregados. Lo que se sale de la hoja no aparece. Sin página, sale una sola hoja del tamaño de lo dibujado.</li><li><b>Fuentes</b>: van incrustadas en el PDF. TeX Gyre Termes reemplaza a Times (el mismo diseño y los mismos anchos; es la fuente de las ecuaciones). Liberation reemplaza a Helvetica/Arial y a Courier New (solo las letras que se usan). Ambas miden igual que las fuentes de la pantalla, así que el texto queda en el mismo lugar. Los símbolos matemáticos que no tienen (∇, ∈, ⇒, ℝ…) salen de STIX Two Math, en un solo estilo (sin negrita ni cursiva). Las demás fuentes (Palatino, Optima, las manuscritas…) salen en la Liberation más parecida, ajustada al mismo ancho. Una letra que ninguna tiene se reemplaza por la más parecida (por ejemplo <code>⋅</code> por <code>·</code>). Si no hay reemplazo, el aviso final la nombra.</li><li><b>Grosores y letras</b>: los grosores de línea y las letras de cotas y gráficas salen como se ven en la pantalla a tamaño real.</li><li><b>Gráficas en cálculo</b>: si una gráfica todavía se está calculando, el PDF espera a que termine.</li><li><b>Primera vez</b>: la app descarga las fuentes (entre 140 y 400 KB por estilo). Después funciona sin conexión. La de símbolos se descarga con el primer PDF que los use; si ese día no hay conexión, el PDF sale sin ellos y el aviso final los nombra.</li></ul>
</details>
<details><summary>SVG CUT</summary>
<p><span class="hi" data-icon="laser" title="SVG para corte láser"></span> <b>SVG CUT</b> (corte láser): SVG a escala real en mm.</p>
<p>Cada <i>clase de línea</i> (tipo, color y grosor) se manda a:</p>
<ul><li><b>Corte</b> (color de corte, rojo por defecto).</li><li><b>Marcado</b> (otro color, por ejemplo pliegues).</li><li><b>Omitir.</b></li></ul>
<p>El archivo sale en dos grupos, "corte" y "marcado". No salen cotas, textos, puntos ni rellenos.</p>
</details>
<details><summary>Exportar a ONELAB</summary>
<p><span class="hi" data-icon="onelab" title="ONELAB"></span> <b>ONELAB (.zip)</b> pasa un dibujo y su ecuación a <a href="https://onelab.info" target="_blank" rel="noopener">ONELAB</a>, un programa libre de elementos finitos. El <code>.zip</code> trae dos archivos: el <code>.geo</code> (la forma, para Gmsh) y el <code>.pro</code> (la ecuación, para GetDP). Trabaja en 2D. La ecuación la escribes tú, así que sirve para barras, placas, calor, electricidad, magnetismo o varias a la vez.</p>
<p><b>Ejemplos:</b></p>
<ul><li>Barras: <a href="#" data-example="grua-onelab">Abrir el ejemplo</a>, una grúa de pared con dos barras.</li><li>Placa: <a href="#" data-example="placa-onelab">Abrir el ejemplo</a>, una placa con un agujero.</li><li>Dos materiales: <a href="#" data-example="microcinta-onelab">Abrir el ejemplo</a>, la capacitancia de una línea de cobre sobre un sustrato.</li></ul>
<h4>Cómo se abre</h4>
<ul><li><b>Web app de ONELAB</b> (en el navegador, también en el iPad): abre <code>onelab.info/webapp/onelab.html</code>, usa «Open model» y elige el <code>.zip</code>.</li><li><b>ONELAB instalado</b>: descomprime el <code>.zip</code> y abre el <code>.pro</code>.</li></ul>
<h4>Calcular sin salir de A-CAD</h4>
<p>Es experimental. Debajo del modelo escribe <code>S:femsolve(m)=</code>, donde <code>m</code> es tu <code>FEModel</code>. A-CAD lo resuelve con Gmsh y GetDP, los mismos programas de ONELAB, y vuelve a calcular cuando cambias el modelo.</p>
<ul><li><code>S</code> vale 1 al terminar. Si falla vale 0, y <code>S.error=</code> dice el motivo.</li><li>Los resultados se leen como los pediste en la lista de <code>FEModel</code>: <code>S.u(B)=</code>, <code>S.N_{BA}=</code> o <code>S.max(vm)=</code>. <code>S.time=</code> da los segundos que tardó.</li><li>La primera vez descarga el motor, unos 8 MB. Después funciona sin conexión.</li><li>Los mapas se ven en una gráfica: <code>Map(S.vm)</code> para colores y <code>Arrows(S.u)</code> para flechas. Lee <a href="#" data-help="simulaciones" data-topic="mapas-de-color-y-flechas">Mapas de color y flechas</a>. Se guardan con el dibujo.</li><li>Puedes resolver varios modelos en el mismo dibujo con nombres distintos, por ejemplo <code>S1:femsolve(m1)=</code> y <code>S2:femsolve(m2)=</code>. A-CAD calcula uno por vez. Las llamadas idénticas comparten el resultado. Al quitar la última llamada que lo usa, el resultado deja de guardarse. <a href="#" data-example="placa-fem">Abrir el ejemplo</a>.</li><li>Un cálculo de más de 5 minutos se detiene. Para detenerlo antes, borra esa línea.</li></ul>
<h4>Comparar varios casos</h4>
<p>Para ver cómo cambia un resultado con el área y con la fuerza, arma los modelos en un bloque <code>%</code>. Con <code>Areas:[100, 200, 300]'mm^2</code> y <code>Fuerza:[10, 20, 30]'kN</code>, y una ecuación que use <code>A_{b}</code> y <code>F</code>:</p>
<pre>%
for i in 1..3:
  A_{b}: Areas_(i)
  for j in 1..3:
    F: Fuerza_(j)
    m_(i; j): FEModel(Steady(Ec); [c1; c2]; [u(B); σ(A); W]; 1/10)
    S_(i; j): femsolve(m_(i; j))</pre>
<ul><li><code>S_(2; 3).W=</code> lee un caso: la segunda área con la tercera fuerza. <code>S.W=</code> los reúne en una matriz, con una fila por área. Con un solo índice, <code>S_(k)</code>, da una columna. Si lo pedido es un vector, como <code>u(B)</code>, sale una fila por caso. Con dos índices, cada posición guarda su vector: <code>S.u(B)=</code> los muestra todos y <code>(S.u(B)_(2,3))_(1)=</code> lee una componente. Para una tabla de una sola componente, pide <code>u_x(B)</code> en <code>FEModel</code> y lee <code>S.u_x(B)=</code>.</li><li>También sirve en una gráfica: <code>Diagram(S_(2; 3).M)</code>.</li><li><code>S_1</code> es lo mismo que <code>S_(1)</code>, así que puedes escribir los casos uno por uno en la hoja y leer <code>S.W=</code>.</li><li>El bloque sigue los pasos en orden, como si los escribieras en la hoja. Debajo de él, <code>A_{b}</code> y <code>F</code> quedan con su último valor.</li><li>Admite <code>for</code>, <code>if</code> y asignaciones. <code>FEModel</code> y <code>femsolve</code> no van dentro de una función.</li><li>Una cota no se puede cambiar en el bloque. Si la carga es una flecha llamada <code>P</code>, multiplícala en la ecuación, <code>λ*P*w(B)</code>, y cambia <code>λ</code>.</li><li>Cada bloque resuelve hasta 100 casos, uno por vez. Cada mapa ocupa espacio en el dibujo: si comparas muchos casos, pide números.</li></ul>
<h4>Elegir y ver la malla</h4>
<p>Con <code>S:femsolve(m)=</code> se usa la malla automática. Para comparar dos mallas del mismo modelo, conserva esa línea y añade debajo</p>
<pre>M1:Mesh([Placa; T]; [5'mm; 0.2'mm])
S2:femsolve(m; M1)=</pre>
<p>Cada zona lleva su tamaño objetivo con unidad. Aquí se piden 5 mm en la placa y un refinamiento local de 0.2 mm cerca del punto T. Gmsh adapta el tamaño a las curvas y las zonas vecinas. Para una sola zona basta <code>M1:Mesh(Placa; 5'mm)</code>.</p>
<p>Para pedir exactamente 20 elementos en una línea sin cortes interiores escribe <code>M1:Mesh(Viga; Divisions(20))</code>. En un grupo se aplica a cada línea. En un par de bordes periódicos basta pedirlo en uno: los dos llevan la misma malla. Un número solo, como <code>20</code>, da error. Una barra que solo resiste esfuerzo axial necesita un único elemento porque los nodos intermedios quedarían libres de lado. Si está pegada a una placa con la misma incógnita, la placa sostiene esos nodos y puede llevar varios.</p>
<p>En una gráfica escribe <code>MeshPlot(S2.mesh)</code> para ver las aristas que usó Gmsh. Puedes añadir <code>Map(S2.vm)</code> en la misma gráfica. Usa otra gráfica para la malla de S. La malla solo se dibuja. Para consultar cantidades usa <code>S2.nodes=</code> y <code>S2.elements=</code>.</p>
<p>Si se estiman más de 30 000 elementos se pide confirmación antes de mallar. Si se supera ese límite sin aviso previo se pregunta antes de ejecutar GetDP. Si cancelas, pulsa <b>Reintentar FEM</b> en la barra de estado para volver a pedir el cálculo con los mismos datos.</p>
<p>Si al abrir el dibujo faltan mapas o mallas por falta de espacio, <b>Reintentar FEM</b> vuelve a calcular las soluciones afectadas una por una. Los números siguen disponibles. Al guardar se vuelve a aplicar el límite de espacio.</p>
<p>Los mapas y las mallas de todas las soluciones comparten un límite de dos millones de caracteres por dibujo. Si se supera, A-CAD omite primero las mallas y después los mapas, empezando por las soluciones más antiguas. La gráfica avisa de lo que falta. Los valores numéricos se conservan. Si queda menos espacio en el navegador, el autoguardado puede omitir más gráficos en la copia de recuperación.</p>
<p>Las soluciones antiguas se abren sin volver a calcular. Si no guardaron las aristas, resuelve con otra malla para verla.</p>
<h4>Qué lleva el dibujo</h4>
<p>Esta sección y la siguiente explican las barras. Lo que cambia en una placa está en <a href="#" data-help="archivo" data-topic="placas">Placas</a>, lo de una viga en <a href="#" data-help="archivo" data-topic="vigas">Vigas</a>, y lo demás en <a href="#" data-help="archivo" data-topic="otras-ecuaciones">Otras ecuaciones</a>.</p>
<ul><li><b>Barras</b>: líneas dentro de un grupo con nombre, por ejemplo <code>Barras</code>. Una línea es una barra; donde se unen, comparten el punto.</li><li><b>Puntos con nombre</b>: los que llevan un apoyo, una carga o un resultado, por ejemplo <code>A</code>, <code>B</code> y <code>C</code>.</li><li><b>Datos</b>: variables normales con su unidad, por ejemplo <code>$A_{b}:1'cm^2$</code>.</li><li><b>Carga</b>: un vector con su magnitud, que toca el punto donde actúa.</li><li><b>Modelo</b>: unas pocas fórmulas, en el texto que quieras y entre <code>$</code>, como cualquier cálculo.</li></ul>
<h4>Cómo se escribe el modelo</h4>
<table class="fref"><thead><tr><th>Parte</th><th>Ejemplo</th><th>Regla</th></tr></thead><tbody><tr><td>Incógnita</td><td><code>u:UnknownFun(Barras; [1'mm; 1'mm])</code></td><td>El desplazamiento de cada punto del grupo <code>Barras</code>: dos componentes, x y y, cada una con su unidad. También vale <code>[1; 1]'mm</code>.</td></tr><tr><td>Prueba</td><td><code>w:TestFun(u)</code></td><td>El desplazamiento imaginario que multiplica cada término de la ecuación.</td></tr><tr><td>Ecuación</td><td><code>Ec::int_(Barras) (E_{al}*A_{b}*ε(u)*ε(w)) == F*w(B)</code></td><td>Lo que va dentro de la integral lleva paréntesis.</td></tr><tr><td>Apoyos</td><td><code>c1::u(A) == 0</code></td><td>En un punto o en un borde. También <code>c2::u_y(C) == 0</code> (rodillo) o <code>c3::u_y(B) == -2'mm</code>. Si el nombre lleva llaves, la componente va con paréntesis: <code>(u_{1})_y(C) == 0</code>.</td></tr><tr><td>Resultados</td><td><code>N::E_{al}*A_{b}*ε(u)</code></td><td>Opcionales. La unidad se elige al final: <code>σ::E_{al}*ε(u)'MPa</code>.</td></tr><tr><td>Modelo</td><td><code>m:FEModel(Steady(Ec); [c1; c2]; [u; N; σ; u(B)]; 1/10)</code></td><td>Junta todo: cómo se resuelve la ecuación, apoyos, resultados, escala y, si hace falta, <a href="#" data-help="archivo" data-topic="el-origen-del-modelo">origen</a>. Sin escala, vale 1.</td></tr></tbody></table>
<ul><li>Los nombres (<code>u</code>, <code>w</code>, <code>Ec</code>, <code>c1</code>, <code>N</code>, <code>m</code>) los eliges tú. <code>UnknownFun</code>, <code>TestFun</code> y <code>FEModel</code> se escriben así, con sus mayúsculas. Cada parte se define antes de usarla, en el orden de lectura.</li><li><code>u</code>, <code>w</code> y <code>m</code> se definen con un <code>:</code>. La ecuación, los apoyos y los resultados son fórmulas y llevan dos, <code>::</code>.</li><li>Un apoyo solo cuenta si está en la lista de <code>FEModel</code>. Si defines uno y no lo pones, la app avisa al exportar.</li><li>La escala se compara con las cotas. Si no coinciden, no exporta.</li><li><code>ε(u)</code> es el estiramiento de la barra por unidad de longitud. La ecuación también acepta temperatura (<code>ε(u)-α*ΔT</code>), resortes (<code>k*u(B)*w(B)</code>), peso repartido (<code>int_(Barras) (-q*w_y)</code>) y apoyo elástico (<code>int_(Barras) (c*u*w)</code>).</li><li>Los datos valen lo que valían donde se definió <code>FEModel</code>. Para exportar un ZIP de ONELAB se necesita un único modelo.</li></ul>
<h4>El origen del modelo</h4>
<p>El origen (0; 0) es la <b>esquina inferior izquierda</b> del modelo, no la de la hoja. Desde ahí miden los ejes de sus <a href="#" data-help="simulaciones" data-topic="mapas-de-color-y-flechas">mapas</a>, el lugar de un máximo (<code>S.vmax_x</code>) y los archivos para ONELAB. Así, los ejes muestran las dimensiones de la pieza, y moverla en la hoja no cambia el resultado.</p>
<p><b>Si el modelo usa <code>x</code> o <code>y</code>, tienes que decir desde dónde se miden.</b> Ponle nombre a un punto del dibujo, por ejemplo <code>O</code>, y escríbelo al final, después de la escala:</p>
<p><code>m:FEModel(Steady(Ec); [c1; c2]; [T; q]; 1/2; O)</code></p>
<ul><li>En una pieza de revolución <code>x</code> es el radio, así que <code>O</code> va en el eje: <code>Ec::int_(Tubo) (k*grad(T)·grad(w)*x) == 0</code>.</li><li>El punto no tiene que tocar la pieza. También sirve cuando quieres otro origen, como el centro de un disco.</li></ul>
<h4>Vigas</h4>
<p>Una barra solo se estira. Una viga también se dobla, y para eso la ecuación necesita otra incógnita: el giro de la sección, <code>θ</code>. El tipo de pieza sale de la ecuación, no del nombre del grupo.</p>
<table class="fref"><thead><tr><th>Parte</th><th>Ejemplo</th><th>Regla</th></tr></thead><tbody><tr><td>Desplazamiento</td><td><code>u:UnknownFun(Barras; [1'mm; 1'mm])</code></td><td>En todas las líneas, sean barras o vigas.</td></tr><tr><td>Giro</td><td><code>θ:UnknownFun(CB; 1)</code>, <code>ψ:TestFun(θ)</code></td><td>Solo en las vigas, aquí la línea <code>CB</code>. Positivo en sentido antihorario.</td></tr><tr><td>Estirarse</td><td><code>int_(Barras) (E_{a}*A_{b}*ε(u)*ε(w))</code></td><td>Igual que en las barras.</td></tr><tr><td>Doblarse</td><td><code>int_(CB) (E_{a}*I_{z}*κ(θ)*κ(ψ))</code></td><td><code>κ(θ)</code> es la curvatura e <code>I_{z}</code>, el momento de inercia de la sección.</td></tr><tr><td>Cortante</td><td><code>int_(CB) (5/6*G_{a}*A_{b}*γ(u; θ)*γ(w; ψ))</code></td><td><code>γ(u; θ)</code> es la pendiente de la viga menos su giro. <code>5/6</code> es el de una sección rectangular.</td></tr><tr><td>Empotramiento</td><td><code>c1::u(C) == 0</code>, <code>c2::θ(C) == 0</code></td><td>Sin <code>c2</code>, la viga puede girar en <code>C</code>: es un pasador.</td></tr><tr><td>Momento en el apoyo</td><td><code>M_{C}::reaction(θ; C)</code></td><td>Es exacto con cualquier malla.</td></tr></tbody></table>
<p>La ecuación es la suma de los tres términos y al otro lado va la carga, por ejemplo <code>== F*w(B)</code>, o <code>== int_(CB) (-q*w_y)</code> si está repartida. Un momento en un punto se escribe <code>M_{o}*ψ(B)</code>.</p>
<ul><li><b>Viga inclinada, vertical o en marco</b>: la ecuación no cambia. <code>κ</code> y <code>γ</code> siguen la línea.</li><li><b>Unir una viga con una barra</b>: comparten el punto. Como la barra no tiene <code>θ</code>, la unión es articulada.</li><li><b>Unir dos vigas</b>: con la misma <code>θ</code> la unión es rígida. Para una articulación entre ellas, usa dos giros, <code>θ_{1}</code> en una y <code>θ_{2}</code> en la otra.</li><li><b>Viga sin fuerza a lo largo</b>: basta el desplazamiento de lado, <code>v:UnknownFun(CB; 1'mm)</code>, y sobra el término de estirarse.</li><li><b>Exactitud</b>: con 4 elementos la flecha de un voladizo queda 1.6 % corta; con 8, 0.4 %. Se elige con <code>Mesh(CB; Divisions(8))</code>.</li><li><b>Momento y cortante a lo largo de la viga</b>: <code>M::E_{a}*I_{z}*κ(θ)'(N*m)</code> y <code>V::5/6*G_{a}*A_{b}*γ(u; θ)</code>. Pídelos en el modelo y dibújalos con <code>Diagram(S.M)</code>. También puedes pedir <code>M(C)</code>, <code>max(M)</code> y <code>min(M)</code>.</li><li><b>Signos</b>: siguen el sentido en que <code>Diagram</code> recorre la línea: de izquierda a derecha, de abajo hacia arriba en una vertical, y como las agujas del reloj en un aro. En una viga horizontal, <code>M</code> es positivo si se dobla como una U. No importa por qué extremo empezaste a dibujarla. En una esquina el signo puede cambiar de una línea a la otra, porque cada una tiene su propio sentido, y <code>M(C)</code> da el valor de una sola de ellas. El diagrama muestra las dos.</li><li><b>Precisión del momento</b>: A-CAD lo saca del equilibrio de cada elemento, con la misma ecuación que resolvió GetDP. Sale sin escalones y en un apoyo da el mismo valor que <code>reaction</code>, también si la sección cambia a lo largo de la viga. Si la carga cambia mucho dentro de un elemento, A-CAD avisa que uses más elementos. El aviso mira solo el momento entre los nudos, no el error de toda la solución: para eso compara con una malla más fina. Una carga muy angosta puede quedar entre los puntos que mira: ponle una malla con varios elementos dentro de ella.</li><li><b><code>max</code> y <code>min</code> en una línea</b>: se buscan también dentro de cada elemento, con la fórmula, y <code>S.max_x</code> da su lugar. En una barra, <code>min(norm(u))</code> encuentra el punto que casi no se mueve aunque la barra sea un solo elemento. Una fórmula que sube y baja varias veces dentro de un elemento necesita más elementos. <code>Map</code> y <code>Diagram</code> dibujan ese mismo pico. Solo en una esquina, como el cero de <code>abs(S.M)</code>, su mayor o su menor valor puede diferir un poco. Una incógnita solo existe en su región y donde la lleva su ecuación: pedir <code>v(Q)</code> en otra parte, o poner ahí un apoyo o una carga, da un aviso. Esto solo se hace con <code>Steady</code> y una ecuación lineal, en líneas sin una condición en toda su longitud, como <code>θ(Viga) == const</code>. En los demás casos la curvatura es constante en cada elemento, y el momento sale en escalones.</li><li><b>También con <code>grad</code></b>: la curvatura de una viga horizontal es <code>grad(θ)·[1;0]</code>, y su cortante, <code>grad(u_y)·[1;0]-θ</code>.</li></ul>
<p>Tres dibujos para empezar:</p>
<ul><li><a href="#" data-example="portico">Pórtico empotrado</a>: dos columnas y una viga con esquinas rígidas, carga repartida y empuje. Compara con la solución a mano y comprueba el equilibrio.</li><li><a href="#" data-example="viga-y-tirante">Viga con tirante</a>: una viga y una barra en la misma ecuación, con la viga articulada o empotrada en la pared.</li><li><a href="#" data-example="convergencia-viga">Convergencia</a>: un voladizo con 1, 2, 4, 8 y 16 elementos frente a la solución exacta.</li></ul>
<h4>Placas</h4>
<p>La región del modelo es un <b>relleno con nombre</b>. Lo rellenado es material, y un contorno de adentro es un agujero.</p>
<ol><li>Selecciona el borde de la pieza y sus agujeros, y crea el relleno.</li><li>Toca dos veces el relleno y escribe su <b>Nombre</b>, por ejemplo <code>Placa</code>.</li><li>Ponles nombre a los bordes que llevan apoyo o carga, por ejemplo <code>Izq</code> y <code>Der</code>. Un borde puede ser una línea, un arco, un círculo, una elipse, un spline o un grupo de ellos.</li></ol>
<table class="fref"><thead><tr><th>Parte</th><th>Ejemplo</th><th>Regla</th></tr></thead><tbody><tr><td>Incógnita</td><td><code>u:UnknownFun(Placa; [1'mm; 1'mm])</code></td><td>El desplazamiento de cada punto de la placa.</td></tr><tr><td>Material</td><td><code>D::E_{al}/(1-ν^2)*[1, ν, 0; ν, 1, 0; 0, 0, (1-ν)/2]</code></td><td>La matriz que pasa de deformaciones a esfuerzos. Esta vale para una placa delgada; la escribes tú, así que puede ser otra.</td></tr><tr><td>Ecuación</td><td><code>Ec::int_(Placa) (ε(w)^T*D*ε(u)*t) == int_(Der) (p^T*w*t)</code></td><td><code>t</code> es el espesor y va en los dos lados. <code>p</code> es la carga por área, un vector: <code>p:[100; 0]'MPa</code>.</td></tr><tr><td>Apoyos</td><td><code>c1::u_x(Izq) == 0</code></td><td>En un borde o en un punto.</td></tr><tr><td>Esfuerzos</td><td><code>σ::D*ε(u)'MPa</code></td><td><code>σ_1</code> va en x, <code>σ_2</code> en y, y <code>σ_3</code> es la cortante.</td></tr><tr><td>Modelo</td><td><code>m:FEModel(Steady(Ec); [c1; c2]; [σ; vm; σ(T); max(vm); u]; 1/2)</code></td><td>Igual que en las barras.</td></tr></tbody></table>
<ul><li><code>ε(u)</code> es el vector <code>[ε_x; ε_y; γ_xy]</code>. La cortante es el ángulo completo.</li><li>El vector de la izquierda de un producto se escribe transpuesto, <code>ε(w)^T*D*ε(u)</code>, o con el producto punto.</li><li>Qué se puede pedir: <code>σ</code> o <code>vm</code> dan un mapa, <code>σ(T)</code> da el valor en el punto <code>T</code>, <code>max(vm)</code> da el mayor valor y su lugar, y <code>u</code> da la placa deformada. También valen <code>min( )</code>, <code>abs( )</code> y <code>sqrt( )</code>.</li><li>Al terminar, ONELAB muestra el primer mapa. Los demás se encienden en su panel, en <b>Post-processing</b>. Las líneas de la malla quedan ocultas para que se vea el color: vuelven con <b>Options → Mesh → 2D element edges</b>.</li><li>El esfuerzo de von Mises es una fórmula más: <code>vm::sqrt(σ_1^2-σ_1*σ_2+σ_2^2+3*σ_3^2)</code>.</li><li>La ecuación también acepta peso (<code>int_(Placa) (b^T*w*t)</code>), temperatura (<code>D*(ε(u)-ε_{0})</code>), una fuerza en un punto (<code>F*w(B)</code>) y un borde sobre resortes (<code>int_(Izq) (k*u_x*w_x*t)</code>).</li></ul>
<p><b>Qué tan exacto es.</b> Depende de la malla. En el panel de ONELAB, <b>Malla</b> tiene dos datos: el tamaño de los elementos y cuántos caben en una vuelta de un arco. En el ejemplo, el esfuerzo junto al agujero queda a cerca de 1 % de la fórmula de manual. Para otra pieza, repite el cálculo con elementos más pequeños: si el valor casi no cambia, sirve. Si sigue subiendo, está en una esquina que entra en el material, en el extremo de un borde fijo o en una fuerza aplicada en un punto. Ahí el esfuerzo no tiene un valor. Una esquina se resuelve redondeándola con un arco; en los otros dos casos, lee el esfuerzo lejos de ese sitio.</p>
<p><b>Qué no hace todavía:</b> una presión perpendicular a un borde curvo, una placa que se dobla fuera de su plano y piezas en 3D.</p>
<h4>Otras ecuaciones</h4>
<p>Nada está atado a una física: cambian las regiones, la unidad de la incógnita y la ecuación. Estas son las piezas que se agregan a las anteriores.</p>
<table class="fref"><thead><tr><th>Parte</th><th>Ejemplo</th><th>Regla</th></tr></thead><tbody><tr><td>Varias regiones</td><td><code>v:UnknownFun([Aire; Sustrato]; 1'V)</code></td><td>Cada región es un relleno con nombre. Dos regiones vecinas comparten el borde y ninguna se encima en otra: si una va dentro de otra, el relleno de afuera la lleva como agujero.</td></tr><tr><td>Material por región</td><td><code>k:RegionFun([Aire; Sustrato]; [ε_{0}; 9.8*ε_{0}])</code></td><td>Un valor por región, en el mismo orden.</td></tr><tr><td>Incógnita</td><td><code>T:UnknownFun(Pieza; 1'K)</code></td><td>Un número, o un vector como <code>[0; 0; 1'Wb/m]</code>. Un 0 quita esa componente.</td></tr><tr><td>Operadores</td><td><code>grad(v)</code>, <code>curl(a)</code>, <code>ε(u)</code>, <code>deriv(T; t)</code>, <code>norm(…)</code></td><td><code>·</code> es el producto punto y <code>×</code> el producto cruz. <code>grad(v)</code> se dibuja ∇v.</td></tr><tr><td>Condiciones</td><td><code>v(Der) == 1'V</code>, <code>v(Der) == const</code></td><td><code>const</code> es un valor igual en todo el borde, que se calcula. <code>v(Arriba) == v(Abajo)</code> repite un borde en el otro. <code>T(Pieza; 0) == 293'K</code> es el valor inicial.</td></tr><tr><td>Hasta el infinito</td><td><code>Inf:InfiniteShell(Aro; 4'cm; 6'cm)</code></td><td>Un relleno entre dos círculos con el mismo centro. Se usa como una región más. Los radios se comparan con el dibujo.</td></tr><tr><td>Resultados</td><td><code>v</code>, <code>T(Q)</code>, <code>max(T)</code>, <code>reaction(v; Der)</code>, <code>int_(Pieza) (q)</code></td><td><code>reaction</code> da el total que entra por un borde con valor fijo: la corriente, la carga, el calor o la fuerza. En una línea, <code>int_(Der) (v)</code> suma el valor de <code>v</code>. De <code>grad(v)</code> solo se conoce ahí la parte a lo largo de la línea: si la fórmula usa la que la atraviesa, da un error. Para el flujo por un borde con valor fijo usa <code>reaction</code>. Si <code>v</code> se declara también en la línea, como <code>UnknownFun([Placa; Der]; 1)</code>, en <code>Der</code> su <code>grad</code> es solo lo que cambia a lo largo de ella.</td></tr></tbody></table>
<p>El primer dato de <code>FEModel</code> dice cómo se resuelve. Siempre se escribe:</p>
<table class="fref"><thead><tr><th>Paso</th><th>Qué hace</th></tr></thead><tbody><tr><td><code>Steady(Ec)</code></td><td>Sin cambios en el tiempo.</td></tr><tr><td><code>Harmonic(Ec; 50'Hz)</code></td><td>A una frecuencia. La unidad imaginaria es <code>1i</code>, y un valor sale con su parte real y su parte imaginaria.</td></tr><tr><td><code>Transient(Ec; [0; 10's]; 1's)</code></td><td>Paso a paso en el tiempo: el intervalo y lo que dura cada paso.</td></tr><tr><td><code>Modes(Ec; 6)</code></td><td>Los primeros modos propios y su frecuencia. La ecuación lleva <code>deriv(u; t; 2)</code>.</td></tr><tr><td><code>Iterate(Steady(Ec); 1e-6; 30)</code></td><td>Repite hasta que el resultado se estabiliza. Hace falta si el material depende de la incógnita.</td></tr></tbody></table>
<p>Varias ecuaciones en una lista se resuelven juntas: <code>Steady([E1; E2])</code>. Varios pasos en una lista van uno después del otro: <code>[Steady(E1); Steady(E2)]</code>.</p>
<ul><li>Antes de confiar en un modelo propio, pruébalo con un caso que tenga fórmula conocida. La app revisa las unidades y la forma, no si la ecuación describe lo que quieres.</li><li>En el borde entre dos materiales, un esfuerzo o un campo puede tener dos valores. Si pides el valor en un punto de ese borde, sale el de uno de los lados.</li><li>En <code>Modes</code>, los modos de una pieza sin apoyos y las frecuencias muy altas pueden necesitar otros datos de búsqueda: se cambian en el archivo <code>eigen.par</code> del <code>.zip</code>.</li></ul>
<h4>Cómo se ve cada resultado</h4>
<p>La lista de resultados de <code>FEModel</code> dice qué mostrar. La forma de mostrarlo la elige la app, según lo que da cada resultado:</p>
<table class="fref"><thead><tr><th>Resultado</th><th>Ejemplo</th><th>Cómo se ve</th></tr></thead><tbody><tr><td>Un número en cada punto</td><td><code>v</code>, <code>T</code>, <code>norm(E_{c})</code></td><td>Un mapa de colores.</td></tr><tr><td>Un vector</td><td><code>grad(v)</code>, <code>curl(a)</code>, <code>-k*grad(T)</code></td><td>Flechas. Para ver su tamaño en colores, pide también <code>norm( )</code>.</td></tr><tr><td>Una incógnita que es un vector de longitudes</td><td><code>u</code></td><td>La pieza deformada, exagerada para que se note. El color y la escala dan el valor real.</td></tr><tr><td>Esfuerzos y deformaciones</td><td><code>σ</code>, <code>ε(u)</code></td><td>Un mapa por componente.</td></tr><tr><td>Un valor</td><td><code>T(Q)</code>, <code>max(vm)</code>, <code>reaction(v; Der)</code></td><td>Un número en el panel.</td></tr></tbody></table>
<p>Al abrir se ve el primer mapa de la lista. Los demás se encienden en <b>Post-processing</b>. Si cambias el estilo en ONELAB, no queda guardado en el dibujo.</p>
<p><b>Solo sale lo que pides.</b> La app no agrega resultados por su cuenta. Estos se escriben igual en cualquier modelo:</p>
<ul><li><b>El valor medio en una parte</b>: <code>N_{BA}::(int_(BA) (N))/(int_(BA) (1))</code>. En una barra es su fuerza, como número en el panel.</li><li><b>Una comprobación de energía</b>: <code>W_{i}::int_(Barras) (N*ε(u))</code> y <code>W_{e}::F*u(B)</code>. Son el trabajo que guarda la estructura y el de la carga, y tienen que dar lo mismo si los apoyos no se mueven.</li></ul>
<h4>Código de GetDP</h4>
<p>Es opcional. Lo que la ecuación y los resultados no alcanzan a decir se escribe como código de GetDP: un renglón <b>GetDP Operation:</b> y debajo un bloque de código. Pasa tal cual al <code>.pro</code>. Las partes son Group, Function, Constraint, Equation, Quantity y Operation; con <b>GetDP:</b> a secas, va al final del archivo. La app no revisa ese código.</p>
<h4>Qué se cambia en ONELAB</h4>
<p>Los datos aparecen en el panel de ONELAB y se pueden cambiar ahí. La forma y la dirección de la carga se cambian en el dibujo, y se exporta otra vez.</p>
<h4>Mensajes</h4>
<p>Lo que está mal escrito se marca con ⚠ junto a la fórmula, y el motivo sale en la barra de estado al editar el texto. Al exportar se revisa la forma: una estructura que se mueve, un borde que no cierra, un apoyo que falta, una escala que no cuadra. Si algo está mal, no exporta y dice qué corregir. Si solo es dudoso, lo muestra y deja exportar.</p>
<ul><li>En las barras no calcula flexión ni revisa el pandeo de las comprimidas.</li><li>La comprobación de energía detecta un sistema mal resuelto, <b>no</b> una ecuación mal escrita.</li></ul>
</details>
</details>`,atajos:`<details data-ch="atajos"><summary>Atajos de teclado</summary>
<p>Trabaja con el teclado: cada herramienta tiene su tecla.</p>
<details><summary>Herramientas</summary>
<p>Pulsa la letra sola, sin Ctrl.</p>
<table class="fref"><thead><tr><th>Tecla</th><th>Herramienta</th></tr></thead><tbody><tr><td><b>V</b></td><td><span class="hi" data-icon="select" title="Seleccionar"></span> Seleccionar</td></tr><tr><td><b>P</b></td><td><span class="hi" data-icon="point" title="Punto"></span> Punto</td></tr><tr><td><b>I</b></td><td><span class="hi" data-icon="intersect" title="Intersección"></span> Intersección</td></tr><tr><td><b>L</b></td><td><span class="hi" data-icon="line" title="Línea"></span> Línea</td></tr><tr><td><b>K</b></td><td><span class="hi" data-icon="cline" title="Línea constructiva"></span> Línea constructiva</td></tr><tr><td><b>M</b></td><td><span class="hi" data-icon="mline" title="Línea de punto medio"></span> Línea de punto medio</td></tr><tr><td><b>W</b></td><td><span class="hi" data-icon="vector" title="Vector"></span> Vector</td></tr><tr><td><b>C</b></td><td><span class="hi" data-icon="circle" title="Círculo"></span> Círculo</td></tr><tr><td><b>O</b></td><td><span class="hi" data-icon="ellipse" title="Elipse"></span> Elipse</td></tr><tr><td><b>R</b></td><td><span class="hi" data-icon="arc-c" title="Arco por centro"></span> Arco por centro</td></tr><tr><td><b>A</b></td><td><span class="hi" data-icon="arc-3" title="Arco por 3 puntos"></span> Arco por 3 puntos</td></tr><tr><td><b>S</b></td><td><span class="hi" data-icon="spline" title="Spline"></span> Spline</td></tr><tr><td><b>B</b></td><td><span class="hi" data-icon="rect" title="Rectángulo"></span> Rectángulo</td></tr><tr><td><b>G</b></td><td><span class="hi" data-icon="polygon" title="Polígono"></span> Polígono</td></tr><tr><td><b>T</b></td><td><span class="hi" data-icon="text" title="Texto"></span> Texto</td></tr><tr><td><b>D</b></td><td><span class="hi" data-icon="dim-dist" title="Acotar"></span> Acotar</td></tr><tr><td><b>X</b></td><td><span class="hi" data-icon="trim" title="Recortar"></span> Recortar</td></tr><tr><td><b>E</b></td><td><span class="hi" data-icon="extend" title="Extender"></span> Extender</td></tr><tr><td><b>F</b></td><td><span class="hi" data-icon="fillet" title="Redondeo"></span> Redondeo</td></tr></tbody></table>
</details>
<details><summary>Edición</summary>
<p><b>Ctrl/Cmd</b> significa la tecla Ctrl o la tecla Cmd, la que tenga tu teclado.</p>
<table class="fref"><thead><tr><th>Tecla</th><th>Acción</th></tr></thead><tbody><tr><td><b>Ctrl/Cmd+C</b></td><td>Copiar</td></tr><tr><td><b>Ctrl/Cmd+V</b></td><td>Pegar</td></tr><tr><td><b>Ctrl/Cmd+Z</b></td><td>Deshacer</td></tr><tr><td><b>Ctrl/Cmd+Y</b> o <b>Ctrl/Cmd+Mayús+Z</b></td><td>Rehacer</td></tr><tr><td><b>Supr</b> o <b>Retroceso</b></td><td>Borrar la selección</td></tr><tr><td><b>Esc</b></td><td>Cancelar o terminar lo que estás haciendo</td></tr></tbody></table>
</details>
</details>`,limites:`<details data-ch="limites"><summary>Límites conocidos</summary>
<p>Aquí está lo que la app todavía no hace o hace solo con condiciones. Léelo antes de un trabajo grande.</p>
<details><summary>Elipses y splines</summary>
<ul><li><b>Elipse</b>: la <span class="hi" data-icon="ellipse" title="Elipse"></span> elipse no admite intersecciones ni tangencia con splines. Al recortar o extender, los cruces de una elipse con un spline u otra elipse se calculan sobre la curva dibujada. Es una aproximación muy cercana, no exacta.</li><li><b>Tangencia con un spline</b>: puede no converger si el punto de contacto empieza muy lejos de la solución. La app lo empieza en el punto más cercano.</li></ul>
<h4>Spline recortado</h4>
<p>Un spline recortado conserva su número de puntos. Los reparte a distancias iguales sobre lo que queda. Si el corte lo parte en dos, los reparte según la longitud de cada trozo. Se parece mucho al original, pero no es idéntico.</p>
<ul><li><b>Pocos puntos</b>: si el spline tiene pocos puntos y con ellos se apartaría de la curva (más de 0,1 % de su tamaño), la app agrega los necesarios.</li><li><b>Relaciones o puntos fijos</b>: si el spline tiene relaciones, o alguno de sus puntos está fijo o lo usa otro elemento, los puntos no se mueven. La app solo agrega unos pocos junto al corte.</li></ul>
</details>
<details><summary>Solver y restricciones</summary>
<ul><li><b>Copias</b>: las copias de una matriz circular y las simetrías no cargan al solver. Un punto que solo es copia de otro se calcula de su fuente después de resolver. El solver tiene memoria fija: 128 MB, o menos si el dispositivo no puede reservarlos. Un dibujo muy grande puede agotarla, y antes de llegar a eso cada resolución puede tardar varios segundos. Si le pones otra restricción a un punto copia, o lo usas en una curva con relaciones (punto sobre spline, tangencia), vuelve a ser incógnita y cuenta contra ese tope.</li><li><b>Sin solución</b>: si el solver no converge o hay restricciones en conflicto, la app deshace la acción y muestra un aviso.</li></ul>
</details>
<details><summary>Dibujo, acotar y copias</summary>
<ul><li><b>Punto medio como imán</b>: solo se ofrece en líneas, no en arcos, elipses ni splines. Tampoco se ofrece en líneas muy cortas en pantalla.</li><li><b>Acotar</b>: no puedes acotar un spline contra un arco o círculo, porque el spline no tiene centro. La distancia entre dos líneas paralelas no lleva signo.</li><li><b>División en partes iguales</b>: en arcos y círculos, no deja restricción de igual ángulo.</li><li><b>Matrices</b>: las cotas angulares de una matriz circular no se editan a mano, y hay que rehacer la matriz. La distancia de una matriz lineal sí se edita.</li></ul>
</details>
<details><summary>Capas</summary>
<p>Las <span class="hi" data-icon="layers" title="Capas"></span> <a href="#" data-help="estilo" data-topic="capas">capas</a> solo agrupan elementos (visibilidad y capa actual). No tienen color ni tipo de línea propios.</p>
<p>Un punto que forma parte de un elemento sigue la capa de ese elemento. Para cambiar la capa de una selección completa, hazlo elemento por elemento desde su ventana de propiedades.</p>
<p>Una restricción o cota que une un elemento visible con uno oculto también se oculta mientras la capa esté apagada.</p>
</details>
<details><summary>Gráficas con simulación en Chrome del iPad</summary>
<p>Calcular una gráfica que simula el mecanismo (por ejemplo <code>p41.y vs p41.x</code> con actuadores) puede cerrar la página en Chrome del iPad. En Safari, en PC y en el celular funciona.</p>
<p><b>Lo observado.</b> Con el dibujo de prueba <code>prueba-simulaciones.json</code>, si la página se cerró mientras calculaba, al reabrirla las gráficas quedan «en pausa», con un aviso del avance alcanzado. Volver a calcular (un toque sobre la gráfica) puede fallar otra vez, cada vez, con el dibujo guardado automáticamente. El mismo archivo abierto desde <a href="#" data-help="archivo" data-topic="github">GitHub</a> (<a href="#" data-help="archivo" data-topic="guardar--abrir">Abrir</a>) carga sin problema.</p>
<p><b>Lo que no falla.</b> Mover o redimensionar la gráfica, y hacer pan o zoom, no fallan, porque no recalculan.</p>
<p><b>Causa.</b> Aún no está confirmada.</p>
<p><b>Mientras tanto.</b> Abre el archivo desde GitHub en lugar de reabrir el guardado automático, o usa Safari.</p>
</details>
</details>`,acerca:`<details data-ch="acerca"><summary>Acerca de</summary>
<p>Qué solver resuelve las restricciones, qué bibliotecas usa la app y dónde está el historial de versiones.</p>
<details><summary>Solver y bibliotecas</summary>
<p><b>Solver.</b> <b>PlaneGCS</b> resuelve las restricciones. Es el solver geométrico 2D (el programa que calcula las restricciones) del módulo <i>Sketcher</i> de <b>FreeCAD</b>. Su código original es de <b>Konstantinos Poulios</b> (© 2011, parte del proyecto FreeCAD, licencia LGPL).</p>
<p><b>Paquete.</b> La app usa PlaneGCS compilado a WebAssembly mediante el paquete <b>@salusoft89/planegcs</b> (v1.3.0). Es un build wasm y un envoltorio JavaScript de <b>Salusoft89</b>, con licencia LGPL-2.0-or-later.</p>
<p><b>Enlaces.</b></p>
<ul><li>PlaneGCS: <a href="https://github.com/Salusoft89/planegcs" target="_blank" rel="noopener">github.com/Salusoft89/planegcs</a></li><li>FreeCAD: <a href="https://www.freecad.org" target="_blank" rel="noopener">freecad.org</a></li></ul>
<p><b>Otros componentes.</b> Íconos <b>Lucide</b> (licencia ISC) y empaquetado con <b>Vite</b> (licencia MIT).</p>
<p><b>Licencias.</b> El código de A-CAD tiene licencia MIT. El texto de la licencia de cada biblioteca incluida está en <a href="./licencias.txt" target="_blank" rel="noopener">licencias de terceros</a>.</p>
</details>
<details><summary>Splines en PlaneGCS</summary>
<p>Los splines son <b>B-splines cúbicos nativos de PlaneGCS</b>. Cada punto del spline queda sobre su nudo. Los polos (los puntos de control de la curva) son incógnitas auxiliares del solver. La curva dibujada es la misma que resuelve el solver.</p>
<p><b>Relaciones exactas.</b> El solver resuelve de forma exacta el punto sobre spline (<code>point_on_bspline</code>) y las tangencias con líneas, círculos y arcos (<code>angle_via_point_and_param</code>).</p>
<p><b>Splines abiertos.</b> En un spline abierto, una restricción de punto medio entre polos expresa la curvatura nula en los extremos.</p>
</details>
<details><summary>Historial de versiones</summary>
<p>El detalle de cada versión está en <a href="https://github.com/oscampo/a-cad/blob/main/CHANGELOG.md" target="_blank" rel="noopener">CHANGELOG.md, el historial de cambios</a>. El manual completo está en <a href="https://github.com/oscampo/a-cad/tree/main/docs" target="_blank" rel="noopener">la carpeta docs/ del repositorio</a>.</p>
</details>
</details>`}};export{e as default};