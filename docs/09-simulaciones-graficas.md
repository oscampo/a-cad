# 9. Simulaciones gráficas

Mover el dibujo en el tiempo: actuadores rotacionales y lineales, el reproductor de la simulación, gráficas de medidas, engranajes, cremallera y relaciones que solo valen mientras los elementos se tocan.

[← 8. Splines y trazados (levas y trayectorias)](08-splines-y-trazados.md) · [Índice](README.md) · [10. Estilo, capas y vista →](10-estilo-capas-y-vista.md)

---

## Actuadores

Los **Actuadores** (grupo después de [Redondeo](03-seleccionar-y-editar.md#redondeo-f-y-chaflán)) mueven el dibujo según el tiempo `t`: ![Actuador rotacional](icons/act-r.svg) **MR** (rotacional) y ![Actuador lineal](icons/act-l.svg) **ML** (lineal). La **Simulación** ![Simulación](icons/play.svg) los reproduce.

### MR (rotacional)

Se define eligiendo la línea y su extremo que será el centro de giro.

- Tócalos en cualquier orden, o selecciónalos antes de elegir la herramienta.
- Gira en sentido antihorario por defecto, u horario; el sentido se ve en la flecha circular.

### ML (lineal)

Se define con **una línea y uno de sus extremos**: toca la línea y el extremo que será la **cabeza** (en cualquier orden), o selecciónalos antes de elegir la herramienta. La cola es el otro extremo, y el nombre del actuador queda en el punto medio de la línea (ver [Cabeza y cola](02-dibujar.md#cabeza-y-cola)).

También puedes definirlo con **dos puntos**: toca (o selecciona) primero el de la **cola** y luego el de la **cabeza**. Un toque en un lugar vacío crea el punto.

### Valor del movimiento

A cada actuador se le da un **desplazamiento** o una **velocidad** respecto al tiempo `t`, de una de estas formas:

- Una expresión: `90*t`, `30*sin(2π*t)`.
- Una tabla «tiempo; valor».

### Editar y eliminar

Toca su etiqueta, o su nombre en el [árbol de elementos](10-estilo-capas-y-vista.md#árbol-de-elementos) (grupo «Actuadores»), para editarlos o eliminarlos. El [filtro de selección](03-seleccionar-y-editar.md#filtrar) puede apagar «Actuadores y gráficas».

Un actuador también puede estar en una [capa](10-estilo-capas-y-vista.md#capas). Al crearlo lleva la capa actual, y la cambias en su ventana (campo **Capa**). Con la capa apagada no se ve ni se puede tocar, pero **sigue funcionando**: mueve el dibujo en la simulación y sus valores siguen disponibles para las fórmulas y las gráficas.

### Simulación

**Simulación** abre la barra de tiempo: reproduce y mueve el dibujo resolviendo las restricciones. La línea del MR no puede estar fijada en horizontal o vertical, ni su longitud cambiar en el ML.

El reproductor tiene:

- Paso atrás y paso adelante.
- Repetición en ciclo (↻).
- Vaivén (⇄).
- Velocidad de 0.5x a 2.0x.

Al detener, el dibujo vuelve a como estaba.

### Controlador de simulación

Un **controlador de simulación** es una pastilla ![Simulación](icons/play.svg) `▶ nombre` en el dibujo que guarda **qué actuadores mueve** y su propio **tiempo final**. Sirve para tener varios mecanismos en un archivo y reproducir cada uno por separado.

- **Crear.** En el grupo de Actuadores, **Controlador**: toca donde va. Los actuadores que estén en la selección (su línea, o sus dos puntos) quedan elegidos de entrada; en la ventana puedes marcar o quitar otros. Elige un nombre (letras, números y `_`) y el tiempo final.
- **Reproducir.** Toca el `▶` de la pastilla: abre la barra de tiempo y mueve solo sus actuadores. El resto de los mecanismos queda quieto. Tocar el nombre abre sus propiedades (también desde el árbol, en Actuadores).
- **Sin controladores**, la simulación de siempre mueve todos los actuadores. Con al menos un controlador, el botón **Simulación** pide tocar el `▶` de uno.
- **Qué mueve.** Solo recibe la restricción que lo conduce lo que está en su lista. Lo que está unido a un actuador en movimiento (una cota, un punto compartido) se mueve con él, como siempre; si está en otro mecanismo sin conexión, no.
- **Al terminar.** `simend("nombre")` vale 1 solo en el paso en que ese controlador llega a su tiempo final; `simend()` sin nombre, para cualquiera. Ejemplo: `if(simend("reloj"); play("alarma"); 0)`. Ver [simend](funciones.md).

Límites de esta versión: corre un controlador a la vez; las gráficas siguen usando todos los actuadores y el tiempo final del dibujo; la pastilla no se arrastra (para cambiar de lugar, bórrala y crea otra).

### Depurar un error

Si la simulación se pausa con un aviso, o una gráfica dice «Se detuvo en t = X», el mecanismo no pudo resolver ese instante: lo que pide el actuador no cabe con las restricciones, las cotas y la geometría. El dibujo se queda en el último estado que se resolvió, y casi siempre la causa se ve mirándolo.

**Acercarte al fallo con el reproductor**

1. Anota el tiempo del aviso. En una gráfica, X es la primera muestra que falló: el límite real está entre la muestra anterior y X.
2. Escribe ese tiempo en «hasta». El paso del reproductor es 1/100 del rango, así que avanzas hacia el fallo en pasos 100 veces más finos. Si aún es grueso, baja «hasta» otra vez.
3. Avanza con el paso adelante hasta que se pause. Mira el último cuadro: qué elemento llegó a su límite.
4. El aviso dice cuánto pide el actuador y hasta dónde llega: «ML1 pide -11.347 y llega hasta ≈ -11.272». Esa diferencia es lo que falta de recorrido: o pides menos, o el dibujo debe permitir más.
5. Al terminar, devuelve «hasta» a su valor. Es también el tiempo final de todas las gráficas y se conserva al detener: si lo dejas corto, las gráficas quedan cortas.

**Causas frecuentes de una simulación que se detiene**

| Qué ves | Causa probable | Cómo comprobarlo | Qué hacer |
|---|---|---|---|
| Se detiene a mitad del movimiento | Un elemento llegó a su extremo: un resorte o una barra totalmente estirada, una longitud que llega a cero, brazos alineados | El último cuadro: ¿hay algo recto, a tope o sin espacio? | Pedir menos movimiento (por ejemplo, un factor menor en la expresión del actuador), alargar el elemento o alejar el punto de anclaje |
| Falla desde t = 0 o enseguida | Una restricción impide el movimiento: la línea del MR fijada en horizontal o vertical, o la longitud del ML fijada por otra relación | Quitar las restricciones de esa línea una por una, en una copia del dibujo | Quitar o cambiar esa restricción |
| «Las cotas con fórmulas … no se estabilizan» | Dos cotas con fórmulas se leen una a la otra | Seguir las fórmulas que usan medidas de otras cotas | Romper el ciclo: una de las dos pasa a ser dato |
| «El resultado no es un número» | La expresión del actuador falla en ese t (división entre cero, tabla fuera de rango) | Evaluar la expresión en ese t | Corregir la expresión o la tabla |

Un aviso de restricción redundante justo al llegar al tope suele ser la misma causa: el elemento quedó recto o a tope y una relación ya no aporta nada.

**Cuando el fallo es de las restricciones**

- Al arrastrar un punto, «No se puede mover: el solver no converge» lista las relaciones que lo traban. Quitar cualquiera de ellas, o todas a la vez si el aviso lo dice, lo destraba.
- «No se pudo: entra en conflicto con otras restricciones» significa que la relación nueva contradice las que ya existen: el dibujo se queda como estaba. Si solo quieres medir, usa una cota de solo lectura.
- El botón **Redundantes** de Restricciones revisa las que no aportan nada y hacen más lento el solver.

**Cuando el fallo es del cálculo de textos**

- Las fórmulas leen en el [orden de lectura](07-texto-y-calculo.md#orden-de-lectura): una variable definida más abajo no existe todavía. El aviso lo dice: «se define después».
- Los errores de cálculo (división entre cero, logaritmo de cero, raíz de un número negativo, una integral que no converge) nombran la operación. Prueba el texto aparte con ese valor de `t`.
- Una gráfica que no calcula ningún punto lo dice con el nombre de la relación.

**Un caso resuelto**: un resorte movido por un ML con `(y(t)-xo)*5` se detenía en t = 0.202. Al recorrer el movimiento hasta ese punto, el resorte llegaba a quedar recto: el factor 5 pedía más estiramiento del que el dibujo permitía. Se resuelve con un factor menor o un resorte más largo.

## Gráficas

La herramienta **Gráficas** ![Gráfica](icons/graph.svg) (grupo de actuadores) dibuja relaciones entre variables. Toca donde va la esquina inferior izquierda y escribe las relaciones.

### Relaciones

Se escriben «variable1 vs variable2», una por línea. La primera va en el eje vertical.

- Con actuadores y tiempo: `MR1 vs t`, `MR1.v vs t`, `D1 vs t`.
- Con dos vectores del mismo tamaño, por su nombre o con una expresión (con `x:0..1;10` y `f(x):x.^2`): `f(x) vs x`, `x.^2 vs x`, `sin(x) vs x`.

**Variables.** Se pueden usar:

- `t`.
- Los actuadores (`MR1`, `ML1`); su velocidad con `.v`, por ejemplo `ML1.v`.
- Las cotas con nombre.
- Las variables de los textos.
- Los vectores.

**Operaciones.** Cada lado admite operaciones y funciones con esas variables: `p1.x/p1.y vs t`, `ML1.d-p1.x vs t`.

**Orden de lectura.** La gráfica se lee en su lugar de la página, como una cota con fórmula, según el [orden de lectura](07-texto-y-calculo.md#orden-de-lectura): de arriba a abajo y, en una fila, de izquierda a derecha, por su esquina superior izquierda. Ve las variables y funciones definidas **antes** de ella. Lo que se define o redefine más abajo no la afecta.

**El tiempo.** El tiempo `t` lo define solo el reproductor de la simulación (su «hasta»): la gráfica ya no tiene tiempo final.

### La variable x

La **x** es propia de cada gráfica.

- Si el dibujo ya define `x` antes de la gráfica (un rango o un vector), se usan esos valores uno por uno.
- Si no, la gráfica usa un vector genérico de *Muestras* valores entre los límites de su eje **x1** (de −10 a 10 si no los pones), así `sin(x)/x vs x` se dibuja sin definir nada.

Se muestrea lo que se ve: con `x'cm` y el eje de 0 a 900 mm, la x va de 0 a 90 cm.

### Funciones de x e y: curvas de nivel

Una relación **sin «vs»** que usa `x` e `y` (sin definirlas) dibuja las **curvas de nivel** de esa función: `h(x,y)`, o `phi(x,y)` con una función definida en el dibujo.

- **Ventana.** La de x son los límites del eje **x1** y la de y, los del eje **y1** (de −10 a 10 si no los pones). Con la función ya dibujada, mover o acercar la ventana la vuelve a calcular.
- **Niveles automáticos.** Unos 8, con valores «redondos», sin contar los valores atípicos (cerca de una singularidad la función se desborda y aplastaría al resto). Cada curva lleva su valor y su color, del azul al rojo.
- **Niveles elegidos.** Con `=`: `h(x,y)=2`, `h(x,y)=[1,2,5]`, `h(x,y)=0..0.5..3` o `h(x,y)=0..3;7` (como un rango de una definición). Los niveles son números fijos: no ven `x` ni `y`.
- **Estilo.** Un estilo entre comillas elige un solo color y la línea: `h(x,y)=[1,2] "r--"`.
- **Resolución.** Se adapta a lo que cuesta calcular la función. Empieza con una rejilla gruesa y después parte por la mitad, varias veces, solo las celdas que cruzan un nivel o están en el borde de donde existe la función (como `ln(0)`). *Muestras* escala la resolución en proporción (100 es lo automático, 300 da el triple de puntos por lado). El cálculo se reparte entre los núcleos del equipo (Web Workers), así la pantalla no se congela. Un dibujo que lee datos guardados (`rfile`, `importData`) se calcula en la página.
- **Huecos.** Donde la función falla (un `ln` de un número negativo) no se dibuja nada; el resto sigue.

Una relación de x e y puede ir junto a otras relaciones «y vs x» en la misma gráfica. No se combina con `t` ni con actuadores, y `x` e `y` no pueden estar definidas en el dibujo.

### Mapas de color y flechas

`Map` y `Arrows` dibujan un campo, es decir, algo que tiene un valor en cada punto. Sirven para tus fórmulas y para los [resultados de femsolve](11-archivo-y-exportacion.md#calcular-sin-salir-de-a-cad).

| Se escribe | Se ve |
|---|---|
| `Map(x^2+y^2)` | Colores según el valor, con su escala al lado. |
| `Arrows([-y; x])` | Una flecha en cada punto, con la dirección y la magnitud del vector. |
| `Map(S.vm)` | El mismo mapa, con un resultado de femsolve: esfuerzo, temperatura, voltaje… |
| `Arrows(S.E_{c})` | Un campo eléctrico, una corriente o un flujo de calor. |
| `Map(S.vm; 50*S.u)` | El mapa sobre la pieza deformada. El factor, aquí 50, lo eliges tú. A trazos queda la forma original. |
| `S.v=[0.2, 0.5, 0.8]` | Curvas de nivel, como con cualquier función. |

- **Varias capas.** Pon una por línea en la misma gráfica. El color queda siempre debajo.
- **Colores elegidos.** Con `=` escribes los límites entre un color y el siguiente: `Map(S.vm)=0..50..300`. Lo que se sale toma el color del extremo. Sirve para comparar dos mapas con la misma escala.
- **Paleta del mapa.** Elígela en la lista de estilos o escribe su nombre entre comillas al final. `Map(S.vm)` usa `viridis` (morado a amarillo). Prueba `Map(S.vm) "jet"` (azul, verde, amarillo y rojo), `Map(S.T) "hot"` (negro, rojo, amarillo y blanco) o `Map(S.vm) "gray"` para imprimir en grises.
- **Valores con signo.** En `Map(S.σ_(1)) "coolwarm"` el azul indica valores negativos, el rojo positivos y el blanco marca el cero, aunque los límites sean asimétricos. Puedes combinar niveles y paleta, por ejemplo `Map(S.σ_(1))=-50..10..100 "coolwarm"`.
- **Escala de color.** Arriba y abajo dice el máximo y el mínimo exactos del campo. Son los mismos de `max(vm)` y `min(vm)`.
- **Flechas.** La leyenda dice cuánto vale la más larga. Si termina en «o más», las pocas que la superan se dibujan con ese mismo largo: junto a una esquina el campo crece mucho y dejaría a las demás sin verse. *Muestras* cambia cuántas hay, y un estilo elige el color: `Arrows(S.E_{c}) "r"`.
- **Un vector no tiene un solo color.** Usa su tamaño, `Map(norm(S.u))`, o una componente: `Map(S.u_x)`, `Map((S.u_{1})_y)`, `Map(S.σ_(1))`.
- **Operaciones.** Se combinan con fórmulas de `x` e `y`, por ejemplo para ver cuánto se aparta un resultado de la solución exacta. Ahí `x` e `y` son los números de los ejes.
- **Misma escala en x e y.** Con un resultado de femsolve la pieza nunca se deforma, y sus ejes van en milímetros reales, desde la esquina inferior izquierda de la pieza o desde [el origen que elijas](11-archivo-y-exportacion.md#el-origen-del-modelo). En las demás gráficas se elige en sus propiedades.

Los mapas de femsolve admiten líneas y superficies, incluso en una misma malla, para `Steady`, `Iterate` y el último instante de `Transient`. Los de `Harmonic` y `Modes` se ven en ONELAB.

#### Mapas y diagramas en líneas

En la [grúa de dos barras](../ejemplos/grua-1d.acad), `Map(S.N) "coolwarm 9px"` muestra la fuerza axial. Las barras comparten un nodo y cada una conserva su fuerza en ese punto. La barra roja trabaja a tracción y la azul a compresión.

- **Grosor.** En los estilos de la gráfica puedes elegir entre 1 y 40 píxeles. El valor inicial es 6 y se mantiene al hacer zoom. Solo afecta a las líneas. Un contorno fino las separa del fondo, así que un color blanco también se ve.
- **Color y deformación.** El color cambia por bandas interpolando linealmente entre muestras consecutivas. `Map(norm(S.u); 100*S.u) "jet"` amplifica el desplazamiento 100 veces. La forma original queda a trazos. `Arrows(S.u)` coloca flechas a lo largo de los elementos.
- **Diagrama.** `Diagram(S.N)` dibuja el valor de un campo escalar perpendicularmente a cada elemento. Los valores positivos van hacia arriba, a la izquierda en una línea vertical y hacia afuera en un aro suave o en un contorno cerrado que coincide con el borde de una superficie de la malla. En una armadura triangular o un marco cuadrado sin superficie, cada barra conserva su lado y su signo aunque cierres la figura. Cada barra o arco del dibujo conserva su identidad aunque Gmsh lo divida en varios elementos. Dos rectas distintas se diagraman por separado. Cuando una curva se une tangencialmente a otra curva o a una recta, el diagrama continúa por el mismo lado. Al abrir un dibujo con mapas lineales antiguos, A-CAD los recalcula una vez. Se marca cada zona positiva o negativa con `+` o `-` y se escriben el mayor y el menor valor del conjunto. Solo en el diagrama, los valores cuya magnitud no supera 10⁻¹² del máximo absoluto de la serie se representan como cero, sin signo. La altura máxima automática es el 15 % del tamaño del modelo. `Diagram(S.N; 120) "r"` fija esa altura en 120 mm y usa rojo. Una altura negativa invierte el lado.
- **Niveles.** `S.T=[50, 70]` marca con un círculo los puntos de la línea que tienen esos valores.
- **Otros campos.** También puedes representar la temperatura de un conductor con `Map(S.T) "hot"` o `Diagram(S.T)` si has pedido el campo `T` en el modelo. Una lista de resultados puede contener únicamente mapas.

### Ejes y ventana

**Sin límites en x1 y con una x con unidades**, la gráfica se **enfoca sola**: la ventana va de 0 a la mayor de las medidas con esa magnitud que lee la relación, también dentro de sus funciones (con una viga de L = 900 mm, de 0 a 900 mm).

**Si no hay esas medidas** (una x sin unidades, o cortes escritos como números, `fsn(x, 0.5, 0)`), la ventana es el tramo donde la curva hace algo (saltos, quiebres o curvatura): fuera de él es constante o recta.

**Una curva que hace algo en todo el rango** (`sin(x)/x`, `x^2`) sigue de −10 a 10.

**Sin límites en y**, la ventana de y es la de lo que se ve en la de x.

### Controles de la gráfica

Con la gráfica seleccionada (un toque, o al arrastrarla) aparecen controles en sus lados; sin seleccionar se ve limpia, solo la gráfica. Son cuatro deslizadores elásticos:

- Arriba: paneo horizontal (⇆).
- A la derecha: paneo vertical (⇅).
- Abajo: zoom horizontal (↔).
- A la izquierda: zoom vertical (↕).

Mientras mantienes un deslizador desplazado del centro, la ventana cambia: se mueve (hacia la derecha o hacia arriba, o al revés) o se acerca (derecha o arriba) o se aleja. Cambia más rápido cuanto más desplazas el deslizador. El paneo va lento cerca del centro, para afinar. Al soltar el deslizador, vuelve al centro.

El botón **⤢ Ajustar** de la esquina superior derecha pone todos los ejes en límites automáticos de un toque (la vista guardada no cambia).

Mover o acercar la ventana cambia los límites del eje (también en las propiedades de la gráfica) y una x genérica se vuelve a calcular dentro de ellos.

### Vista guardada

Un doble toque en un deslizador vuelve ese eje a la **vista guardada**.

- **Guardarla:** deja la gráfica en la posición y el acercamiento que quieres y toca el botón redondo de la esquina, entre los deslizadores de zoom (queda relleno y guarda los límites de x1 e y1). Después puedes mover y acercar libremente y el doble toque la recupera.
- **Borrarla:** un doble toque en ese botón borra la vista guardada.
- **Sin vista guardada,** el doble toque en un deslizador vuelve el eje a límites automáticos.

### Ejes secundarios

Al final de la línea, `@y2`, `@x2` o `@x2 y2` dibujan la relación en los ejes secundarios: x1 inferior, x2 superior, y1 izquierdo, y2 derecho.

### Estilo de cada relación

Va entre comillas al final de la relación, y combina:

- **Color:** `r g b c m y k w` o `#rrggbb`; `k` es el color del texto.
- **Línea:** `-` continua, `--` discontinua, `:` punteada, `-.` raya y punto.
- **Símbolo:** `o + * . x s d ^ v > < p h` (círculo, más, asterisco, punto, equis, cuadrado, rombo, triángulos, estrella y hexágono).

Ejemplos:

- `σ vs N "rx"`: una equis roja sin línea.
- `y vs x "k--d"`: negra discontinua con rombos.
- `Y vs X "o"`: solo círculos, una **nube de puntos**, para ver cómo se distribuyen datos (por ejemplo, de `randn`).

Con símbolo y sin línea no se dibuja la línea. Sin comillas, línea continua del color que le toca por orden. Una relación de un solo punto sin símbolo se marca con un círculo.

En las propiedades de la gráfica, debajo de las relaciones, cada una tiene sus listas de color, línea y símbolo, que escriben ese estilo.

### Propiedades

Toca una gráfica para seleccionarla (se resalta): arrástrala para moverla y arrastra sus bordes o esquinas para cambiar su tamaño.

Un doble toque abre sus [propiedades](03-seleccionar-y-editar.md#propiedades):

- Título.
- Relaciones.
- Muestras.
- Posición.
- Tamaño.
- Por cada eje: su nombre libre (por ejemplo `p12.x [cm]`, que sirve de documentación porque los ejes no muestran unidades), escala lineal o logarítmica, mínimo y máximo, y divisiones mayores y menores.

### Puntos con trayectoria

Los puntos con [«Trazar punto»](08-splines-y-trazados.md#trazar-punto) dibujan su trayectoria al correr la simulación y la conservan al detenerla.

## Tablas

La herramienta **Tabla** ![Tabla](icons/table.svg) (grupo de actuadores, junto a la gráfica) dibuja el resultado de una expresión como una tabla. Toca donde va su **esquina superior izquierda**; se abre el cuadro de propiedades. Doble toque para editarla después; se mueve arrastrándola y se borra con la papelera. El tamaño sale del contenido.

### Datos

Cada entrada es una **expresión que se calcula en el lugar de la tabla**, como una cota con fórmula: ve las variables definidas antes en el [orden de lectura](07-texto-y-calculo.md). Si la tabla queda más arriba que la definición que usa, avisa «No reconozco…».

- **Datos** (obligatorio): una matriz, por ejemplo `calendar(2026)`. Una celda que guarda otra matriz se dibuja como **sub-tabla**, con el estilo de su celda.
- **Cabecera**, **Col. izquierda**, **Col. derecha** y **Pie** (opcionales y separadas: una tabla no siempre las lleva). Una cabecera o un pie con más columnas que los datos, o una columna con más filas, da error.
- **Título** y **Nota**: texto libre con las claves `%T` (la expresión de los datos), `%S` (tamaño, `3×4`), `%R` (filas) y `%C` (columnas).
- **Máx. filas** y **Máx. columnas**: cortan una matriz grande; una fila «… R×C» lo indica.
- La lista **Variables** inserta el nombre de una variable o función en la entrada donde estabas escribiendo.

### Estilo por zona

Elige la zona (datos, cabecera, columna izquierda, columna derecha, pie) y fija su **fuente** (vacía: la de la tabla), alineación, negrita, **decimales**, **tamaño** de letra (múltiplo del de la tabla: 2 la duplica), color de texto y fondo. En los datos, **Fondo 2** pinta las filas alternas. Un fondo sin color de texto propio usa negro o blanco, el que se lea mejor.

### Marco y márgenes

- **Borde exterior** y **separadores** (de filas, de columnas o ambos) con su grosor, y el color de las líneas.
- **Margen horizontal** y **vertical** de las celdas, la **fuente de la tabla** y el tamaño de letra en px.
- **Estilo por defecto** guarda el estilo de esta tabla para las nuevas (se guarda en el navegador, no en el dibujo).

### Resaltado

Una **regla** pinta las celdas de datos donde su condición se cumple. Se escribe con la sintaxis de los textos de cálculo:

- `v` es **toda la tabla** (el valor de los datos), así que `v_(i,j)` es la celda en la posición `(i,j)`. En la regla, `i` y `j` son la fila y la columna (desde 1) de la celda que se está probando: `v_(i,j)>100` pinta las celdas cuyo contenido supera 100.
- Una celda que guarda una sub-tabla se alcanza como siempre: `(v_(i,j))_(m,n)`. Aquí `(m,n)` es la posición dentro de esa sub-tabla (y `(p,q)` una más adentro). Por ejemplo, `strcmp((v_(i,j))_(m,n); "[Vie]")==1` pinta las celdas «[Vie]» de todas las sub-tablas; con `i==2 and j==2 and …` solo las de la sub-tabla de la posición (2,2).
- Los argumentos de las funciones van separados por `;`, como en el resto de la app.
- Un índice escrito con **números** fija la celda: `(v_(2,2))_(m,n)=="[Vie]"` pinta solo dentro de la sub-tabla de la posición (2,2) (sin él, pintaría esa posición en todas), y `(v_(2,2))_(4,3)=="[Vie]"` solo esa celda. Vale mientras la regla no use `i`, `j` (para el primer índice) ni `m`, `n` (para el segundo).
- La regla se calcula **celda por celda**, así que debe depender de la posición. Una condición que da una matriz entera, como `calendar(2026)_(2,2)=="[Vie]"` (una matriz de 0 y 1), no pinta nada: escribe `i==2 and j==2 and (v_(i,j))_(m,n)=="[Vie]"`, o sin `i==2 and j==2` para todas las sub-tablas.
- `i`, `j`, `m`, `n`, `p` y `q` valen solo dentro de la regla; las funciones del dibujo que llames desde ella siguen viendo sus propias variables.
- Si varias reglas se cumplen, manda la última. Una regla que no se puede calcular en una celda (un texto contra un número, `m` y `n` en una celda sin sub-tabla) no aplica a esa celda; una regla mal escrita avisa como error de la tabla.
- Cada regla puede fijar también el **tamaño** de la letra, como múltiplo del de la zona.

Una **celda con estilo propio** (fila y columna de los datos) manda sobre las reglas.

### Qué falta

La tabla no se exporta a SVG ni PDF (sale en PNG), y no hay edición de una celda suelta: todo sale de las expresiones.

## Ventana 3D

La herramienta **Ventana 3D** ![Ventana 3D](icons/win3d.svg) está en el botón **3D**, al final de la barra. Pone en la hoja una ventana vacía con tres planos. En ellos dibujas croquis, y de los croquis salen las piezas.

### Hacer una pieza

1. Inserta la ventana: toca donde va su esquina superior izquierda.
2. Toca un plano para elegirlo. Tócalo otra vez para dibujar en él.
3. Dibuja el croquis con las herramientas de la hoja y ponle un relleno.
4. En el botón **3D**, toca **Extrusión…**. Escribe hasta dónde llega y pulsa **Aplicar**.

El eje y va hacia arriba. El plano frontal es (x, y), el superior es (x, z) y el lateral es (z, y). Al girar, los planos cambian de lado para quedar detrás de la pieza.

### Mover y mirar

Primero selecciona la ventana, con un toque.

- **Girar**: arrastra dentro de ella, con un dedo o con el ratón.
- **Acercar**: con dos dedos dentro de la ventana, o con la rueda. Con dos dedos también se corre la pieza.
- **Mover**: arrastra la tira de arriba.
- **Cambiar el tamaño**: arrastra una esquina o un lado.
- **Elegir**: toca un plano, un croquis, una cara o una arista. Otro toque lo abre. La pieza completa se elige en el árbol. Lo elegido se ve en naranja, y con el trazo «Oculta» lo que queda detrás de la pieza. **Borrar** quita el croquis o la pieza elegidos.
- **Propiedades**: con doble toque en la tira ves todo lo que contiene, empiezas un croquis en un plano paralelo, ajustas la vista o eliminas la ventana.

Los planos se ven cuando la ventana está seleccionada o vacía. **Mostrar siempre los planos** los deja fijos, también al imprimir.

El grupo **3D** del [árbol de elementos](10-estilo-capas-y-vista.md#árbol-de-elementos) tiene cada ventana con sus croquis y sus piezas, y cada pieza con sus caras y aristas. Desde ahí también se eligen y editan.

### Croquis

Un croquis es un dibujo 2D aparte, visto de frente.

- Se dibuja con las mismas herramientas de la hoja: líneas, círculos, restricciones y cotas.
- Los ejes de color dicen hacia dónde está cada dirección. Lo que ya hay en la ventana se ve tenue detrás.
- **Aceptar** vuelve a la hoja y guarda los cambios. **Cancelar** lo deja como estaba.
- Dentro del croquis, Deshacer actúa solo en él. Ya en la hoja, un solo Deshacer quita toda la edición.
- Un croquis que todavía no tiene pieza se ve en naranja en la ventana.

Las cotas del croquis aceptan variables de la hoja, como `2*D`, si están antes de la ventana. Al cambiar `D` en la hoja cambia la pieza. Si el croquis tiene una cota con el mismo nombre, usa la suya.

Cada plano se puede correr: `y = 20` pone el croquis del plano superior a esa altura. También acepta fórmulas.

### Croquis sobre una cara

Una cara plana también sirve de plano: tócala dos veces y pulsa **Dibujar aquí**. La cara se ve al fondo del croquis, con las aristas de la pieza.

- El croquis va con su cara. Si cambia la altura de la pieza, el croquis sube o baja con ella, y también lo que salga de él.
- El punto (0, 0) es el origen del modelo proyectado sobre la cara, no una esquina. Por eso el dibujo no salta cuando cambia el perfil.
- Una extrusión hacia un valor positivo sale de la pieza y una hacia uno negativo entra en ella. Con ella puedes agregar material o abrir un agujero: mira [Unir, restar e intersecar](#unir-restar-e-intersecar).
- En el cuadro del plano, **Separación** aleja el croquis de la cara. Acepta fórmulas.
- Una cara curva no sirve. Si borras la línea de la que sale la cara, el croquis avisa. Si borras la pieza, se borran también los croquis de sus caras y lo que salga de ellos.

### Aristas de otras piezas

Al dibujar un croquis, las aristas, los vértices y los centros de las piezas anteriores ya están en él como líneas y puntos fijos. Se usan como cualquier otra línea: tócala para acotar hasta ella, o elígela con lo que dibujas y pon una relación, como tangente o perpendicular.

- Las de la cara en la que dibujas se ven en verde azulado, con línea llena. Las que están detrás se ven tenues y con el trazo «Oculta», y un toque prefiere las de la cara.
- Las que usas se ven en violeta. Solo esas quedan en el croquis.
- No se pueden mover, borrar ni cambiar de tamaño: siempre se mueve lo que dibujas. Se cambian en su pieza, y el croquis las sigue.
- Un croquis ve las piezas que se hicieron antes que él.
- Un relleno puede usarlas como borde. Como líneas sueltas no sirven de perfil.
- Si una arista que usas deja de existir, el croquis conserva su último lugar, la muestra en rojo y la ventana avisa.

Un círculo o un arco visto desde un plano inclinado sería una elipse, y por ahora no aparece. Tampoco un arco visto de canto. Su centro sí, siempre.

### Extrusión

**Extrusión…** ![Extrusión](icons/extrude.svg) da altura a un croquis, en la dirección del eje que atraviesa su plano.

El panel se abre al lado del dibujo o debajo en orientación vertical. **Vista previa** muestra cómo queda la pieza en Extrusión, Revolución, Redondeo y Chaflán. Arrastra la vista para girarla. Debajo de cada expresión aparece su valor en la unidad del dibujo o en grados. La hoja conserva sus valores hasta pulsar **Aplicar**. Si la operación falla, se atenúa la última vista válida. **Cancelar** descarta el ensayo.

Con un número sin unidad puedes arrastrar el deslizador o mover el botón azul hacia arriba o abajo. Para una fórmula como `2*t`, edita la expresión. **Invertir** cambia el signo de ambos límites. **Simétrica** centra el intervalo en cero. En revolución, los botones de ángulo fijan el inicio en cero y el final en el ángulo elegido.

El panel muestra el croquis de frente para que toques ahí lo que quieres usar. Cada perfil queda resaltado y en la lista **Perfil**. Otro toque, o su ×, lo quita. Si solo hay un perfil posible, ya aparece elegido. **Aplicar** crea la operación y **Cancelar** la descarta.

- Con un **relleno** sale un sólido. Un contorno dentro del relleno es un agujero. El contorno puede tocarse a sí mismo en un punto, como un arco tangente al lado de enfrente, pero no cruzarse. Si borras el relleno de una pieza y creas otro en la misma edición, la pieza lo sigue. Si hay duda, la pieza avisa y eliges su perfil en el panel.
- Con **líneas, arcos o círculos** sale una superficie, sin volumen. Un toque toma toda la cadena de la que forma parte la línea. Para tomar solo un tramo, quita la marca de **Extender selección automáticamente**.
- **Crear sólido** les pone tapas a las líneas, si cierran. Si no cierran, la casilla está apagada y el panel dice por qué.
- Puedes elegir varios perfiles a la vez, pero todos rellenos o todos líneas. Forman una sola pieza, aunque queden separados. El área de `base` y de `top` es la suma de todos.

**Desde** y **Hasta** aceptan fórmulas, como `2*D` o `8'cm`. Un número sin unidad está en la unidad del dibujo. Un valor negativo va hacia el otro lado del plano.

Una ventana puede tener varias piezas, cada una con su nombre.

Para cambiar una extrusión, ábrela en el árbol. **Elegir en el croquis** vuelve al croquis para cambiar sus perfiles.

### Revolución

**Revolución…** ![Revolución](icons/revolve.svg) gira un croquis alrededor de un eje, para ejes, poleas, frascos y otras piezas torneadas. Dibuja solo la mitad: el perfil no puede cruzar el eje, pero sí apoyarse en él.

- El perfil se elige igual que en una extrusión.
- El **eje** es una línea del croquis, normal o constructiva, o uno de los dos ejes del croquis. Lo más práctico es una línea constructiva: el panel la propone sola, y para elegir otra basta con tocarla. Para una línea normal, pulsa antes **Seleccionar eje**. El eje se ve en naranja oscuro. Una arista de otra pieza no sirve: dibuja una constructiva encima.
- **Desde** y **Hasta** son ángulos. Un número sin unidad está en grados, y también aceptan fórmulas, como `360/n` o `pi/2'rad`. De 0 a 360 da la vuelta completa.
- El giro va según la mano derecha, con el pulgar en la dirección de la línea, de su primer punto al segundo. Un valor negativo va hacia el otro lado. Los ejes del croquis apuntan hacia arriba y hacia la derecha.
- La línea del eje no cuenta como parte del perfil. Con **Crear sólido**, una línea abierta también sirve si sus dos extremos están en el eje.

Une, resta, interseca y divide como una extrusión, por ejemplo para tornear una garganta. Las caras que barre una línea perpendicular al eje son planas y sirven para dibujar. En una vuelta parcial también lo son `base` y `top`; en la completa no existen.

En un croquis posterior, visto de lado, aparece el contorno de la pieza, y de frente, sus aros. El contorno de una parte curva del perfil, como un arco, por ahora no aparece.

### Relleno 3D

**Relleno 3D…** ![Relleno 3D](icons/surface3d.svg) hace una superficie en un contorno cerrado. El contorno puede ser plano, inclinado o alabeado, y sus líneas pueden estar en croquis de planos distintos.

1. Dibuja los bordes en uno o más croquis. Sus puntas deben tocarse en el espacio.
2. En el botón **3D**, toca **Relleno 3D…**. La ventana muestra todos los croquis con sus puntos.
3. Toca una línea. El contorno se sigue solo por los croquis. Si en una punta hay más de un camino, toca también las líneas que faltan.
4. Pulsa **Aplicar**.

**Extender selección automáticamente** es lo que hace que un toque encuentre todo el contorno. Quita la marca para elegir línea por línea.

También puedes tocar las esquinas una por una, o mezclar puntos y líneas. Entre dos que no se tocan, el relleno pone un lado recto, que se ve punteado. Así, con cuatro puntos de dos croquis ya hay una superficie alabeada. Con puntos, tócalos en el orden del contorno.

- Un contorno plano da una cara plana. Con cuatro lados, dos opuestos rectos, da la superficie reglada entre los otros dos. En los demás casos, una superficie lisa que pasa por todos los bordes. Unos bordes curvos admiten muchas superficies: si la que sale no es la que buscas, agrega un borde intermedio y haz dos rellenos.
- La superficie sigue a sus croquis y a las medidas de la hoja. Si un contorno cerrado se abre al cambiar una medida, la ventana avisa.
- En el árbol queda como `Sup1`. Sus caras y sus bordes tienen nombre, como `$Superficie.Sup1.C1.area=$`.
- Las **aristas de las piezas** también sirven de borde, incluso las que hizo un corte y no están en ningún croquis. Si falta una cara entre varias superficies, un toque en un borde del hueco encuentra el contorno completo.
- El relleno guarda cuál arista es, no una copia: si la pieza cambia, la superficie la sigue. Si la arista deja de existir, la ventana avisa y eliges los bordes otra vez. Si borras la operación que la hizo, el relleno se va con ella.
- De los croquis sirven líneas, arcos y círculos. De las piezas, cualquier arista.

**Entre contornos** hace la superficie que va de un contorno a otro con rectas, como una tolva o la transición de un ducto cuadrado a uno redondo. Toca los contornos en orden. El primero o el último puede ser un punto, para una pirámide o un cono. Si son cerrados, **Crear sólido** les pone tapas.

### Recortar superficies

**Recortar 3D…** ![Recortar 3D](icons/trim3d.svg), en el botón **3D**, quita los trozos que sobran, como **Recortar** en el dibujo. Las superficies que se cruzan se parten entre sí: no hace falta dividirlas antes. Los trozos de una [división](#dividir-una-pieza) también se pueden quitar.

El panel empieza con todas las superficies. Quita de la lista las que no quieras recortar.

- **Se quita:** toca los trozos que sobran. Quedan transparentes y en rojo, y el siguiente toque alcanza lo que hay detrás. Si no hay nada detrás, el toque recupera el trozo.
- **Se conserva:** toca solo los que se quedan.
- **Elegir lo que sobresale** marca de una vez los trozos con un borde libre y los que quedan libres sin ellos. Si haces un cubo con seis cuadrados grandes que se cruzan, deja el cubo.

Las superficies pasan a ser una sola pieza, y luego **Crear sólido…** la puede cerrar. Toca **Recortar** en el árbol para cambiar los trozos, o bórralo para recuperarlos.

- El recorte sigue a las medidas mientras las superficies se crucen igual. Si dejan de cruzarse o aparecen trozos nuevos en lugar de los elegidos, la ventana avisa: edita el recorte y elige otra vez.

**En un sólido dividido** se quitan regiones completas. Divídelo con [Dividir 3D…](#dividir-una-pieza) y toca las regiones que sobran.

- Si queda una sola región, es una pieza como cualquier otra: puedes redondear las aristas del corte, unirle material o volver a dividirla.
- Si quedan varias, las operaciones que agregues después se hacen antes de la división, como siempre.
- No se quita una sola cara de un sólido.

### Crear un sólido con superficies

**Crear sólido…** ![Crear sólido](icons/solid3d.svg), en el botón **3D**, cierra un volumen con superficies que ya hiciste. Para un tetraedro, dibuja sus lados en dos croquis, haz sus cuatro caras con **Relleno 3D…** y toca **Crear sólido…**.

El panel empieza con todas las superficies. Toca una en la ventana o en el árbol para quitarla o agregarla. Los bordes abiertos se ven en rojo: ahí falta una cara o dos bordes no coinciden. Cuando no queda ninguno, ponle nombre y pulsa **Aplicar**.

- Las superficies pasan a ser partes de una sola pieza. En el árbol están debajo de ella y se pueden seguir editando: el sólido las sigue.
- Las fórmulas también. El área de una superficie de una cara, como `$Superficie2.area=$`, pasa a ser la de esa cara, como `$Tetraedro.Sup2.C1.area=$`.
- Para quitar el volumen, borra **Crear sólido** en el árbol. Las superficies quedan unidas en una pieza abierta.
- Cada superficie conserva sus recortes y divisiones, y se hacen sobre ella sola, antes de unirla a las demás.

### Unir, restar e intersecar

En el panel de la extrusión o de la revolución, **Operación** aparece cuando ya hay una pieza y dice qué hacer:

- **Pieza nueva**: queda aparte, con su nombre.
- **Unir a una pieza**: le agrega material. Es lo que se propone cuando el croquis está en una cara.
- **Restar de una pieza**: le quita material, para un agujero, una ranura o un vaciado. En un croquis sobre una cara, un valor negativo en **Hasta** entra en la pieza.
- **Intersecar con una pieza**: deja solo lo que las dos tienen en común.

La pieza conserva su nombre, y `$Pieza.vol=$` da el volumen del resultado. En el árbol, cada operación está debajo de su pieza, en el orden en que se hizo. Se puede elegir, para ver qué parte de la pieza salió de ella, editar y borrar. También puedes cambiar la operación de una extrusión que ya hiciste, por ejemplo para unir dos piezas. Una pieza que ya tiene operaciones no puede pasar a ser parte de otra.

- Una cara conserva su nombre aunque se le abra un agujero o quede partida en dos. En ese caso, su área es la suma de los pedazos.
- Las caras de una operación también se pueden nombrar y sirven para dibujar, como el fondo de un vaciado. Sin un nombre, se muestran con el automático, como `Ext2.C1`.
- Si la operación no toca la pieza o no le quita nada, la ventana avisa, el árbol marca cuál es y se sigue viendo la pieza de antes. Casi siempre va hacia el lado contrario.
- Las caras que quedan al mismo nivel se juntan en una. Se muestra con el nombre de la más antigua y, en las fórmulas, responde a los dos, con el área completa. También se juntan dos cilindros iguales, uno a continuación del otro.
- Si dibujaste un lado en dos tramos, sus dos caras siguen separadas. Ver [Unir caras](#unir-caras).
- En un croquis, las aristas de referencia son las de cada extrusión completa, también donde otra operación quitó material.

### Redondeos y chaflanes

En el botón **3D** están **Redondeo 3D…** ![Redondeo 3D](icons/fillet3d.svg) y **Chaflán 3D…** ![Chaflán 3D](icons/chamfer3d.svg). Toca las aristas en la ventana o en el árbol, escribe el radio o la distancia y pulsa **Aplicar**. Otro toque quita una arista. La medida puede ser una fórmula, como `R` o `t/2`, y vale para todas. También puedes tocar dos veces una arista y pulsar **Redondear** o **Chaflán**.

- Las aristas que siguen a una sin formar esquina se incluyen solas, como todo el borde de una placa con las puntas redondas.
- El chaflán quita la misma distancia en las dos caras.
- En el árbol queda como `Red1` o `Cha1`, debajo de su pieza. Ahí se cambia su medida, sus aristas o su tipo, y se borra. Cada cara nueva tiene nombre, como `$Pieza.Red1.C1.area=$`.
- Va en su lugar entre las operaciones: lo que agregues después no se redondea. Las divisiones van siempre al final, y por ahora no se pueden redondear las aristas que ellas hacen.
- Si la medida no cabe, la ventana avisa y se sigue viendo la pieza de antes. El radio puede ser igual al espesor, o a la mitad del ancho para una punta redonda completa: la cara que desaparece deja de estar en la lista.
- Si otra operación quita una de sus aristas, la ventana dice cuál falta. Quítala en el panel del redondeo.
- Un croquis posterior ve las aristas originales, sin redondear. En la cara de un chaflán todavía no se puede dibujar.

### Dividir una pieza

**Dividir 3D…** ![Dividir 3D](icons/split3d.svg), en el botón **3D**, parte una pieza con las líneas de un croquis, sin quitarle material. Dibuja el croquis en un plano o en una cara. Un sólido queda separado en regiones y una superficie, en trozos que luego puedes [recortar](#recortar-superficies). Sirve para dar a cada parte un material distinto, o para marcar en una cara el área donde va una carga.

- En **Alcance**, **Atraviesa la pieza** la corta por completo hacia los dos lados del croquis. **Entre dos distancias** usa **Desde** y **Hasta**, por ejemplo para dividir solo una cara de un sólido. En una superficie las distancias no cambian el resultado mientras el corte la alcance.
- Si el corte atraviesa un sólido, quedan dos regiones que comparten la pared. En el árbol son `Div1.R1`, la de adentro del perfil, y `Div1.R2`, la de afuera. Con una línea abierta, `R1` es la que queda a la izquierda al recorrerla.
- Si solo toca una cara, o entra sin llegar al otro lado, se divide esa cara y el volumen sigue siendo uno. Con un relleno sí quedan dos regiones, porque también separa el fondo.
- Una línea abierta tiene que cruzar la pieza de lado a lado. Si termina adentro, la ventana avisa: alárgala.

`$Pieza.Div1.R1.vol=$` da el volumen de una región. El de la pieza y su área de afuera no cambian. La parte de una cara que queda afuera conserva su nombre, y la de adentro recibe uno nuevo.

En una superficie, la división va en su lugar, y su línea debe cruzarla de borde a borde. En un sólido, las divisiones se hacen al final, sobre la pieza con todas sus otras operaciones, aunque estén antes en el árbol. Si después le agregas material, puede que la extrusión ya no la atraviese: cambia **Hasta**.

### Unir caras

**Unir caras…** ![Unir caras](icons/merge3d.svg), en el botón **3D**, hace una sola de varias caras vecinas que están en la misma superficie. Toca una y el panel dice con cuáles se puede unir. **Agregar las vecinas** las toma todas.

Sirve con caras planas y cilíndricas, y con los trozos de una superficie alabeada que se dividió. Dos superficies alabeadas distintas no se unen aunque se toquen: haz un relleno nuevo con el contorno de las dos.

También puedes empezar por una cara. Cuando una cara tiene vecinas en su misma superficie, su cuadro las muestra. Marca las que quieras y toca **Unir caras**: pasan a ser una, con el nombre de la más antigua, y las fórmulas que usan el otro siguen sirviendo. Por ejemplo, las dos caras de un lado dibujado en dos tramos.

Queda en el árbol como una operación. Para separarlas otra vez, bórrala. Dos caras separadas por la pared de una división no se pueden unir: borra la división.

### Caras y aristas

Las caras y las aristas salen de la pieza: se miran, se nombran y se usan en las fórmulas, pero no se mueven ni se borran. Un toque elige la que está bajo el dedo y otro abre su cuadro, con su área o su longitud, su nombre, **Editar pieza** y, en una cara plana, **Dibujar aquí**.

Cada cara y cada arista tiene un nombre automático, formado por la operación que la hizo y un número: `Ext1.C3` es la cara 3 de la primera extrusión y `Ext2.A1`, una arista de la segunda. `Ext` es una extrusión, también la que quita material, `Rev`, una revolución, `Sup`, un relleno, `Div`, una división, `Red`, un redondeo, y `Cha`, un chaflán. Sirven en las fórmulas, después del nombre de la pieza:

| Fórmula | Qué da |
|---|---|
| `$Pieza.Ext1.C3.area=$` | El área de una cara |
| `$Pieza.Ext2.top.area=$` | El área de un extremo |
| `$Pieza.Ext2.A1.L=$` | La longitud de una arista |
| `$Pieza.Div1.R1.vol=$` | El volumen de una región |

Los números no cambian al borrar otras caras u operaciones, y no se vuelven a usar. En el panel de la extrusión, **Nombre de la operación** cambia `Ext2` por otro, como `Soporte`, y las fórmulas lo siguen. Una arista entre dos operaciones es de la más reciente.

Para un nombre más corto, ponle uno. Viene del croquis:

| En el croquis | En la pieza | Ejemplo |
|---|---|---|
| Una línea llamada `Tejido` | La cara que esa línea recorre | `$Pieza.Tejido.area=$` |
| Un punto llamado `Filo` | La arista que ese punto recorre | `$Pieza.Filo.L=$` |
| El relleno | Las caras de los extremos, `base` y `top`. Las de una operación necesitan también el nombre de ella, como `Pieza.Ext2.top` | `$Pieza.top.area=$` |

`base` es la cara en **Desde** y `top`, la cara en **Hasta**. Puedes cambiarles el nombre, y también ponerle uno a la arista entre dos caras. Cambiar el nombre en el cuadro cambia el de la línea o el punto del croquis, y las fórmulas lo siguen. Dos de la misma pieza no pueden llamarse igual.

El nombre se conserva al cambiar las medidas. Si borras la línea y dibujas otra, la cara nueva no lo tiene, y su número automático también es otro. Una fórmula que usaba la anterior avisa.

### El volumen en la hoja

Cada pieza es una variable con su nombre. `$Cilindro.vol=$` muestra su volumen y `$Cilindro.area=$`, el área de todas sus caras. Sirven en cualquier fórmula, por ejemplo `$m:ρ*Cilindro.vol$`.

El orden de lectura cuenta: lo que usa la ventana va antes de ella, y lo que usa la pieza, después. Mientras la pieza se calcula se ve «…».

El programa que hace los sólidos se descarga la primera vez, unos 7 MB. Después funciona sin conexión. Si falla la descarga, toca la ventana para intentarlo otra vez.

## Engranaje

**Engranaje** (grupo Restricciones) liga el giro de dos engranajes con una razón de giro.

### Crear la relación

1. Posiciona primero los engranes a mano, sin que los dientes interfieran.
2. Selecciona 2 líneas, una rígida con cada engranaje (por ejemplo el radio de cada uno que parte del centro fijo).
3. Teclea la razón de giro y crea la relación.

La postura de ese momento es el punto de partida y de ahí en adelante el giro de ambos lo gobierna la razón.

### La razón de giro

- Es negativa si giran en sentido contrario.
- Admite fórmula, p. ej. `-17/34`. Si la fórmula usa **variables del dibujo** (`-L/r`), la razón las sigue: al cambiar `r` o `L` se recalcula sola, y la postura de ese momento pasa a ser el punto de partida (el engrane no salta). Una variable que no existe da un error claro.
- Con módulos iguales es −z1/z2, o la razón de los diámetros primitivos o de base, no la de los exteriores.
- **Para corregirla**, haz doble clic (o doble toque) sobre la etiqueta de la relación (`G1`, `G2`…). Se abre la razón con su valor actual (`7/3` si es una fracción sencilla). Al aceptar, la postura de ese momento pasa a ser el punto de partida, como al crearla. Se puede deshacer.

### Uso y condiciones

Arrastra cualquier punto de uno de los engranes y el otro gira con la razón, varias vueltas.

Si un punto fijo impide girar a uno, no gira ninguno: la app avisa qué punto hay que soltar. Lo mismo con una cremallera.

Condiciones: cada engranaje gira alrededor de un punto fijo (el extremo de la línea que coincide con él) y sus puntos están amarrados al centro, como los de una [matriz circular](04-dividir-copiar-y-repetir.md#matriz-circular).

No modela el contacto de los dientes. Si la razón es una fórmula de variables (`-z1/z2`), cambiar `z` o `m` la actualiza sola. Si es un número fijo, vuelve a posicionar y a crear la relación.

## Cremallera

**Cremallera** ![Cremallera](icons/rack.svg) (rueda y cremallera, grupo Restricciones) liga el giro de una rueda con el avance de un punto.

### Crear la relación

Selecciona, en este orden:

1. La línea radial de la rueda.
2. La línea de la cremallera (o el suelo).
3. El punto que avanza.

Luego teclea la razón.

### La razón

Es cuánto avanza el punto por cada radián que gira la rueda (con signo; el radio de la rueda). Una rueda que rueda hacia la derecha por el suelo gira en sentido horario, así que la razón es −radio.

La razón también puede ser una fórmula de variables (`-R`): se recalcula al cambiar `R`. Para corregirla, haz doble clic (o doble toque) sobre la etiqueta de la relación (`Cr1`, `Cr2`…). Con la razón nueva el punto que avanza tiene que seguir siendo el centro de la rueda (a |razón| de la línea de la cremallera); si no, la app lo avisa y no cambia nada.

### Qué punto elegir

- Para una rueda que rueda sin deslizar, el punto es su **centro**, no un punto del borde. La app lo comprueba: si elegiste el extremo del borde de la línea de la rueda, usa el otro extremo.
- Para un piñón con su cremallera, un punto de la cremallera.

### Uso y condiciones

Arrastra la rueda o el punto y el otro se mueve con la razón.

- El piñón debe girar alrededor de un punto fijo (o ligado a uno con [«Coincidente»](05-restricciones.md#coincidente)).
- La línea de la cremallera da la dirección del avance.
- No modela el contacto de los dientes.

## Relaciones finitas

**Relaciones finitas** («Solo en los límites», en las [propiedades](03-seleccionar-y-editar.md#propiedades) de un elemento, en la lista de sus restricciones) hacen que una relación valga solo mientras los elementos se tocan.

### Por defecto y con la casilla

- **Por defecto,** una tangencia, un punto sobre una línea o un arco valen aunque los elementos no se vean en contacto (para el solver las líneas y los círculos son infinitos).
- **Con la casilla encendida,** la relación solo vale mientras los elementos **se tocan gráficamente**: su punto de contacto cae dentro de los límites (el segmento entre sus extremos, el barrido del arco) y la separación es casi cero. Fuera de eso, los elementos quedan libres.

Si en un paso se atraviesan, se capturan.

### Tope en bordes

Con **Tope en bordes** (aparece al marcar «Solo en los límites») el elemento no queda libre al salirse por un borde: se detiene ahí y la relación se retoma al volver hacia dentro.

- El punto queda en el extremo del segmento o del arco.
- En una tangencia, el extremo del segmento o del arco se apoya en el otro elemento.

### Ejemplo: cruz de malta

Sirve para ranuras y contactos que empiezan y terminan. Una cruz de malta se arma con una relación «punto sobre línea» finita entre el perno y cada ranura (la cruz avanza una ranura por vuelta del impulsor).

Con geometría ideal (a/d = sen(π/n)) el perno entra de frente por la boca; con otra, entra de lado y la cruz da un salto al capturarlo.

### Dónde está disponible

- Punto sobre línea.
- Punto sobre círculo o arco.
- Tangente línea-círculo o arco.
- Tangente entre arcos.

## Bibliotecas

Una **Biblioteca** es un documento con funciones, scripts y tablas que quieres usar en otros.

### Crear una biblioteca

En **Configuración → Biblioteca** marca «Es una biblioteca» y llena su ficha:

- Nombre.
- **Alias** (un prefijo corto, p. ej. `UF`).
- **Unidad**: **mm** o **in**, la unidad en que están escritos los números sin unidad de la biblioteca (8 son 8 mm o 8 in). Se declara de forma explícita al marcar «Es una biblioteca». Al insertarla en un dibujo con otra unidad se avisa y no se cambia ningún número: para que funcione en cualquiera, escribe las longitudes con unidad (`8'mm`).
- Autor.
- Descripción.
- Lo **público**: por defecto, sus funciones y scripts. Lo que esos necesitan viaja también, como privado, y los ejemplos no viajan.

### Guardar

«Guardar en [GitHub](11-archivo-y-exportacion.md#github)» la deja en la carpeta `MyLibrary/` del repositorio, con la extensión `.acad.lib` (antes `.alib.json`, que se sigue abriendo y se reemplaza al guardar) y una versión que sube sola (v1, v2…). Si se había abierto desde otra carpeta, ofrece mandar el original a la papelera.

«Abrir de GitHub» tiene la pestaña **Bibliotecas** para reabrirla.

### Usarla en otro documento

1. Elige **[Archivo](11-archivo-y-exportacion.md#botón-archivo) → Insertar biblioteca…**.
2. Elígela y confirma el alias.

Queda un bloque `▸ UtilidadesFatiga (UF) · v3` con una copia de sus definiciones (funciona sin red).

Sus nombres se usan con el alias: `UF.C_(surf)(520'MPa, "machined")=`, `UF.Neuber_(steels)_(1,1)=`. El prefijo se dibuja en gris.

Vale desde su lugar en la página, como cualquier definición, y sus funciones usan siempre sus propias tablas aunque tu documento tenga otras con el mismo nombre.

### Actualizar

Si la biblioteca cambia en GitHub, el bloque muestra `⟳ v4`. En sus propiedades (doble toque), «Actualizar» trae la versión nueva y antes avisa qué nombres se agregan o desaparecen.

### Indicador decimal y modo de ángulos

- Si la biblioteca usa otro indicador decimal, se convierte al insertarla.
- Si usa otro modo de ángulos, el bloque lo advierte.

---

[← 8. Splines y trazados (levas y trayectorias)](08-splines-y-trazados.md) · [Índice](README.md) · [10. Estilo, capas y vista →](10-estilo-capas-y-vista.md)
