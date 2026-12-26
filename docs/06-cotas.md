# 6. Cotas

Las cotas: medidas que conducen la geometría o solo la leen, con fórmulas, nombres, escala y unidades.

La lista completa de funciones y operadores, con ejemplos, está en [Funciones y operadores](funciones.md).

[← 5. Restricciones](05-restricciones.md) · [Índice](README.md) · [7. Texto y cálculo →](07-texto-y-calculo.md)

---

## Acotar (D)

![Acotar](icons/dim-dist.svg) **Acotar (D)** (después de Texto): una sola herramienta para todas las cotas.

Toca los elementos y la cota se crea sola cuando la selección está completa:

- **2 puntos** o **punto y línea**: la distancia.
- **2 líneas paralelas** (menos de 1° de diferencia): la distancia entre ellas.
- **2 líneas no paralelas**: el ángulo. Valen también los ejes, las líneas de centro y los brazos de una marca de centro. Si se cruzan en el punto medio de una de ellas, sale el ángulo de 90° o menos; arrastra el texto para acotar otro.
- **Un arco**: el radio.
- **Un círculo**: el diámetro.
- **Un arco o círculo con otro elemento** (punto, línea, otro arco o círculo, o una elipse): la distancia desde ese elemento hasta el centro.

**Arco o círculo contra otro elemento.** Toca primero el otro elemento y después el arco o círculo (un arco solo, tocado primero, da su radio), o selecciónalos antes de elegir la herramienta.

**Con una selección previa.** Si ya había una selección al elegir Acotar, acota esa selección (una sola línea da su longitud).

**Quitar de la selección.** Toca de nuevo un elemento para quitarlo; Esc la borra.

## Distancia

![Distancia](icons/dim-dist.svg) **Distancia** acota estos casos:

- 2 puntos.
- 1 línea.
- Punto + línea.
- **Arco o círculo + otro elemento**: distancia desde ese elemento hasta el centro.
- **2 líneas paralelas**: distancia perpendicular entre ellas.
- **2 arcos o círculos concéntricos**: distancia entre ellos, sobre un radio. Cambiar su valor cambia la diferencia de radios. Arrastra la etiqueta para girar la línea de cota. Si los centros coincidían sin ninguna restricción, se agrega [Concéntrica](05-restricciones.md). Si no son concéntricos, se acota la distancia entre centros.

**Líneas paralelas.** Si no tenían la restricción [Paralela](05-restricciones.md#paralela--perpendicular), se agrega, salvo que la cota sea de referencia. Se pide que estén paralelas con menos de 1° de diferencia.

- **Cota pequeña.** Si no caben dos flechas, estas van por fuera y el valor sale a un tramo horizontal. Puedes arrastrar el valor entre las líneas de extensión y se queda ahí; arrástralo fuera para volver al tramo horizontal.

## Ángulo

![Ángulo](icons/dim-ang.svg) **Ángulo** acota 2 líneas.

**Valor sin límite.** 250° o 400° (una vuelta y 40°) valen; ver [Ángulos sin límite](#ángulos-sin-límite) más abajo.

**Sector.** El lugar donde coloques la cota decide el sector que se acota (por ejemplo 20° o 160°). Arrastra la cota para reubicarla.

## Radio / ⌀

![Radio / ⌀](icons/dim-rad.svg) **Radio / ⌀** acota un arco (R) o un círculo (diámetro con el símbolo ⌀).

Siguen la norma ANSI:

- **Texto dentro:** la línea de cota va por el interior.
- **Texto fuera:** una llamada radial con la flecha tocando desde afuera.
- **Llamada por el centro** (solo arcos): arrastra el texto **hacia el lado donde no hay arco**, dentro o fuera del círculo. La flecha se queda en el arco, la línea pasa por el centro y sigue tan lejos como quieras hasta un tramo horizontal con el texto, como en SolidWorks.
- **Arco punteado** (solo arcos): si el texto queda fuera del tramo del arco, a 30° o menos de un extremo, la flecha sigue de ese lado y el arco se prolonga con un tramo punteado hasta ella. Más lejos, la llamada pasa por el centro si por ese lado la flecha queda más cerca del arco.

La cota de radio de un arco marca siempre el **centro** con un «+», esté donde esté el texto. Si el arco ya tiene su [marca de centro](#marca-de-centro), se ve solo esa.

## Cota a escala

**Cota a escala** (distancias, radios y diámetros): escribe `valor[*k]` en el valor de la cota, p. ej. `4[*10]`.

**Qué mide y qué dice.** El **dibujo mide valor × k** (aquí 40 unidades) y la **cota dice el valor** («4»), <u>subrayada</u> como en ISO 129 / UNE 1-039. Con `4[*0.1]` el dibujo mide 0,4 y la cota sigue diciendo «4».

**Fórmulas.** El valor puede ser una fórmula (`D1/2[*10]`) y **la escala también**. La escala puede ser un número, una variable de texto (`30[*k]` con `k:25` en un texto) o una fórmula con cotas (`4[*2*D1]`). Si cambia la variable, el dibujo se recalcula y la cota sigue diciendo 30.

**Cotas de solo lectura.** Al marcar «Solo lectura» aparece el campo **Escala (×)** (vacío = sin escala) y la cota dice la **medida ÷ escala**, subrayada y en cursiva (medida 13,333 con escala 10 dice «1,333»).

**Dónde se ve.** La escala se muestra al editar la cota (`valor[*k]`, o en su campo) y desaparece al borrarla.

**Límite.** No vale en ángulos.

## Cota con unidad

**Cota con unidad** (distancias, radios y diámetros): escribe el valor con su unidad, `126'in`.

**Qué mide y qué dice.** El **dibujo mide lo real** y la **cota lo dice en su unidad**: «126 in».

- Una longitud se mide en mm: `126'in` mide 3200,4.
- Otra magnitud en el SI: `5'kN` mide 5000, `12'V` mide 12.

**Cambiar la unidad.** En la ventana de la cota, **Unidad de la cota** muestra y cambia la unidad:

- Con un número lo convierte: `126'in` pasa a `3200,4'mm`.
- Con una fórmula solo cambia la unidad del final: `D2*2'ft`.

**Fórmula sin unidad al final.** La cota dice la unidad de una cota de la fórmula que tenga la misma magnitud (`D2*2` con D2 en in dice in). Si no hay ninguna, dice la unidad del SI.

**Verla más pequeña o más grande.** Usa la escala: `126'in[*0.1]` dibuja 320,04 y la cota sigue diciendo «126 in», subrayada.

**Solo lectura.** En una cota de **solo lectura**, la unidad solo cambia la etiqueta (una medida de 254 mm, con la unidad in, dice «10 in»).

**Fracciones.** En pulgadas se puede teclear `5/8` o, con entero, `1+5/8`. La cota los dibuja como en AsciiMath (el entero y la fracción apilada) mientras sigan valiendo lo que mide la cota, y `.875` tecleado sin cero inicial se muestra `.875`. Un valor calculado se muestra en decimal: no se redondea a fracciones. Las cotas de referencia y las de escala siempre van en decimal. En SVG y DXF la fracción sale como texto plano (`1 5/8`).

### Escala con unidades

**Escala con unidades** (escala de representación): para una magnitud que no es una longitud, la escala lleva unidades y la magnitud por la escala da la longitud del dibujo.

**Ejemplo.** `30'kN[*1'mm/kN]` mide 30 mm y la cota dice «30 kN», **sin subrayar** (no está fuera de escala, está a la escala que declaraste).

**Escala como variable.** La escala puede ser una variable de texto, `eF:1'mm/kN`, y cada cota o vector la usa con `[*eF]`. Cada uno lee la `eF` definida antes, según el [orden de lectura](07-texto-y-calculo.md#orden-de-lectura). Si la redefines más abajo (`eF:10'mm/kN`), cambia la escala de lo que queda debajo.

**Avisos.** Si la escala por la magnitud no da una longitud (`30'kN[*2'mm]`), la app avisa con ⚠. Sin escala, `30'kN` mide 30000 (en el SI), y la app también lo avisa.

**Solo lectura con otra magnitud.** Una cota de **solo lectura** con unidad de otra magnitud (kN) necesita una escala con unidades para leer la medida. Hasta tenerla, dice «⚠ kN». Con la escala, dice la medida entre la escala (45 mm con `1'mm/kN` dicen «45 kN»).

### Cotas con unidad en fórmulas

En las fórmulas y en los textos de cálculo una cota con unidad entra como **cantidad**: lo que dice su etiqueta, con su magnitud y sin la escala.

**Ejemplo.** Con D2 = 126 in y D4 = 20 in, `A:D2*D4=` da el área (en m²; `A='ft^2` la pide en ft²).

**Cota sin unidad.** Sigue entrando como número: para sumarla a una con unidad, dale la unidad en la fórmula, `D1'mm+D2` (`D1+D2` da ⚠).

## Solo lectura (referencia)

Mide y muestra el valor en cursiva sin restringir la geometría.

- Toca una cota una vez para **seleccionarla** (por ejemplo para borrarla), **arrástrala** para reposicionarla, y **toca dos veces** para editar su valor.

## Fórmulas

En cualquier cota se puede escribir una expresión: `3π/4`, `2π*5`, `10*sin(30)`, `10+1/3`, `√2`, `2^3`. Lo mismo vale dentro de las salidas `expr=` y de las asignaciones `x:...` de los [textos](07-texto-y-calculo.md#asignar-y-mostrar-valores).

### Rangos

Los **rangos** son vectores de números igualmente espaciados:

- `x:inicio..fin;n` define `x` con `n` elementos entre `inicio` y `fin` (ambos incluidos).
- `x:inicio..paso..fin` define `inicio`, `inicio+paso`... sin pasar de `fin` (el paso puede ser negativo).

Cada parte puede ser una fórmula. `x=` muestra los elementos; un vector no se puede usar todavía dentro de una fórmula numérica (avisa).

### Operadores y constantes

- **Operadores**: `+ - * / ^` (también `×`, `÷`, `**`) y la multiplicación implícita (`2π`, `3(4+1)`).
- **Constantes**: `π` (o `pi`) y `e`.

### Funciones de un valor

- `sin` (o `sen`), `cos`, `tan`, `sec`, `csc`, `cot`: en grados, o en radianes si el argumento lleva π o es un ángulo.
- `asin`, `acos`, `atan`: devuelven grados.
- `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh`.
- `sqrt` (o `raiz`, `√`), `abs`, `exp`, `ln`, `log` (o `log10`).
- `deg(x)` (de radianes a grados) y `rad(x)` (de grados a radianes).
- `floor` (`piso`), `ceil` (`techo`), `trunc` y `sign` (`signo`).

### Funciones de varios valores

Los valores se separan con `;` (o con una coma seguida de espacio o tras una variable; `2,5` es el número 2,5):

- `round(x; n)` (`redondear`): `n` decimales, 0 si se omite; la mitad se aleja del cero.
- `min(a; b; ...)`, `max(a; b; ...)`.
- `clamp(x; mínimo; máximo)`.
- `mod(a; b)`: el resultado lleva el signo de `b`.
- `hypot(a; b; ...)`.
- `atan2(y; x)`: grados.

### Comparaciones

`< > <= >= == !=` (también `≤ ≥ ≠`) dan 1 si se cumplen y 0 si no (`==` y `!=` toleran el redondeo).

`if(condición; si_verdadero; si_falso)` (o `si`) elige entre dos valores: solo calcula la rama elegida, así que `if(D1==0; 0; 10/D1)` no falla.

### Nombres reservados

Los nombres de estas funciones no se pueden usar como nombre de cota o de variable, y tampoco `j` (la unidad imaginaria, solo en minúscula). `t`, `ω`, `θ` y `α` son nombres libres, como `x` e `y`; dentro de un actuador y de una gráfica que simula, `t` es siempre el tiempo y manda sobre una `t` definida en un texto.

## Nombres de cotas y fórmulas entre cotas

Cada cota tiene un nombre automático por tipo:

- **D**: distancia.
- **A**: ángulo.
- **R**: radio de arco.
- **O**: diámetro de círculo.

Así salen D1, D2, A1, R1, O1...; el número no se reutiliza.

**Dónde verlo y cambiarlo.** Lo ves en el [árbol de elementos](10-estilo-capas-y-vista.md#árbol-de-elementos) y al tocar dos veces la cota, donde también puedes **cambiarlo** (letras, números y _; el nuevo nombre se actualiza en las fórmulas que lo usan).

**Usarlo en fórmulas.** El nombre de una cota entra en la fórmula de otra: `D1*sin(3π/4)`, `D1/2+1`, `2*O1`.

**Recalcular.** Al cambiar el valor de una cota, las que dependen de ella se recalculan solas y la geometría se vuelve a resolver. Si el resultado es imposible, la app deshace todo y avisa. Es imposible si hay un conflicto, o si una distancia o radio quedaría en cero o negativo.

### Reglas

- Un **ángulo** entra en la fórmula como su medida en radianes (igual que π): `sin(A1)` funciona y `R1*A1` es la longitud de arco.
- Las cotas de **solo lectura** (referencia) sí se pueden leer, ver [más abajo](#cotas-de-solo-lectura-como-entradas).
- No puede haber ciclos entre cotas conductoras (D1 depende de D2 y D2 de D1).
- Un diámetro (O) vale el diámetro, no el radio.
- Si se borra una cota de la que dependía otra, esa queda con su valor actual y la app avisa.

## Cotas de solo lectura como entradas

La fórmula de una cota conductora puede leer una cota de referencia, es decir una medida de la geometría (la longitud de una línea, un ángulo, un radio). Ver [Cotas conductoras y de referencia](conceptos.md#cotas-conductoras-y-de-referencia).

### Cómo se resuelve

La medida depende de la geometría, y la geometría depende de la cota. Por eso la app **resuelve y recalcula en vueltas** hasta que la fórmula concuerde con lo medido. Usa el método de la secante y, si no cierra, una repetición amortiguada.

Esto ocurre al editar una cota, al crear una y **mientras arrastras**, así que la cota de salida se mueve con el dibujo.

**Puntos fijos.** Para que la salida no empuje a la entrada, la app **deja fijos los puntos que miden las cotas de solo lectura que leen las fórmulas** mientras resuelve. En una evolvente, por ejemplo, la cuerda D1 = R·A1 se alarga sin mover el punto tangente que mide A1. Si el dibujo necesita que esos puntos se muevan, la app lo reintenta sin fijarlos.

**Al arrastrar.** En un mecanismo con fórmulas que leen medidas, un punto sobre un círculo que el mouse no puede alcanzar exactamente se atrae solo en la primera vuelta de cálculo.

**Si no se estabiliza.** Por ejemplo, una cota que se define como su propia medida + 1: se deshace y se avisa.

### Ejemplo: la rueda que rueda sin deslizar

**Gobierna el punto de tangencia T** (la entrada): D1 (solo lectura) mide la distancia del origen a T y A1 (conductora, en radianes) vale `D1/(O1/2)`.

Al arrastrar T por el suelo, la rueda gira lo que avanza y el punto marcado P, que queda como salida, traza la cicloide, con varias vueltas.

**Qué conviene.** Que la entrada sea la medida más estable (la posición de T) y la salida la que se calcula. Hacerlo al revés (arrastrar P y que la distancia lea el ángulo) funciona, pero es mal condicionado cerca del suelo.

### Límite

Un arrastre muy rápido puede dejar de converger en algún paso (se conserva el último estado bueno).

## Ángulos sin límite

Una cota angular ya no se queda entre 0° y 180°.

- Escribe 250° y la geometría queda a 250° (el arco se dibuja más allá de 180°).
- 400° es una vuelta y 40° (el arco muestra los 40°).

**Sentido.** Se mide en el sentido (antihorario u horario) en que se creó la cota.

**Solo lectura.** Una cota angular de **solo lectura** sigue la geometría sin saltar: al pasar de 180° a 190°, a 360° y a 400° va creciendo, y al volver baja de nuevo. Para eso toma el equivalente más cercano al último valor, así que sigue bien mientras cada cambio sea de menos de media vuelta.

**Dibujos viejos.** Conservan su valor de 0° a 180° hasta que editas esa cota (tocándola dos veces) o la arrastras a otro sector, y de ahí en adelante es continua.

## Posición del texto de la cota angular

La cota angular se mueve como una cota lineal: arrastra su texto.

- **Entre las rectas.** El texto se desliza a lo largo del arco y su distancia al vértice sigue al dedo.
- **Fuera de las líneas de extensión.** Suéltalo un poco más allá de una de las rectas y el texto queda fuera del ángulo, con el arco prolongado hasta él. El margen es de hasta 30° (menos si el ángulo es chico, o un cuarto del sector vecino si este es angosto); más lejos, en otro sector, cambia el ángulo acotado (20° o 160°) y el texto vuelve al centro del arco.
- **Arco corto.** Si el arco no deja sitio para dos flechas, estas van por fuera apuntando hacia dentro, el arco sigue más allá de ellas y gira a un tramo horizontal con el texto (sistema unidireccional), como en una cota lineal pequeña.

## Grados o radianes

En cotas angulares hay un selector de unidad.

- **Grados:** sin/cos/tan usan grados (radianes si el argumento lleva π).
- **Radianes:** todo va en radianes.

Las fórmulas de las cotas siempre leen grados; los **textos de cálculo** y las gráficas siguen la opción **Configuración → Ángulos en** (radianes en los dibujos nuevos, grados en los anteriores).

## Color de los puntos

Toca dos veces un punto y elige su color en la ventana de [propiedades](03-seleccionar-y-editar.md#propiedades) (paleta o color libre; «auto» vuelve al color normal).

El color solo se ve en pantalla: los puntos no salen en las exportaciones.

## Etiqueta libre

**Etiqueta libre**: al final del valor de una cota, `["texto"]` cambia lo que dice: `50["D"]` mide 50 y gobierna el dibujo, pero se lee «D».

**Con fórmula.** Con `[$fórmula$]` o `[$$fórmula$$]` la etiqueta se dibuja con el motor de los textos (subíndices, griegas, fracciones): `50[$D/2$]`, `8[$r_1$]`.

**Con el valor.** Dentro de una etiqueta entre comillas, `<>` es el valor de la cota (el número con su unidad, sin el símbolo ⌀ ni R). Por ejemplo, `["Diámetro del acetábulo : <>"]` se lee «Diámetro del acetábulo : 40.052 mm» y sigue a la cota si cambia. El `<>` puede ir al principio, al final o en medio (`["<> (nominal)"]`), y se puede repetir. Si quieres el símbolo, escríbelo: `["⌀<> H7"]`. También sirve en una cota de referencia, que no tiene valor que escribir. En una etiqueta con fórmula (`$…$`) y en las líneas indicativas, `<>` no se sustituye.

**Con escala.** Se combina con la escala, en ese orden: `30[*1'mm/kN]["F"]`.

**Editar y quitar.** Al editar la cota se ve completa; para quitarla, borra el corchete.

**Exportación.** En el SVG y el DXF una etiqueta con fórmula sale como texto plano.

## Símbolos de taladro

En la **etiqueta libre de una cota**, en una **línea indicativa** y en un **texto** se pueden escribir los símbolos de taladro: **⌀** diámetro, **↧** profundidad, **⌴** abocardado y **⌵** avellanado. Se escriben con la barra, como las letras griegas: `\diam` se vuelve ⌀, `\depth` ↧, `\cbore` (o `\counterbore`) ⌴ y `\csink` (o `\countersink`) ⌵ al teclear un espacio u otro carácter que no sea letra. Los campos de texto traen además una barra con los últimos símbolos usados y un botón **Símbolos** que abre un panel por familias, con el nombre de cada uno; insertan el símbolo donde está el cursor. Una nota típica de taladro: `M8 \depth 16 \csink 20`. Con `\\` delante (`\\cbore`) la palabra no se convierte.

**En una cota** los símbolos van en el campo **Texto de la cota** del cuadro, no en el valor (ahí solo hay fórmula, unidad y escala). Vacío, la cota dice su valor; escribe ahí el texto que quieras y usa `<>` (botón **Valor**) donde deba ir el valor con su unidad: `⌀<>` se lee «⌀8 mm», `M<> ⌵ 16` se lee «M8 ⌵ 16». Sus botones traen los símbolos de taladro, ° y ±. Funciona con la escala y la unidad (`8'mm[*2]` con el texto `⌀<>`). Si escribes un símbolo en el valor, el cuadro te dice dónde va. Una etiqueta con fórmula (`$…$`) no admite estos símbolos. Escrita a mano al final del valor, `8["⌀<>"]` sigue valiendo y el cuadro la separa al abrirse.

Los símbolos no salen de la fuente: se dibujan con trazos, con las proporciones de **ISO 7083:2021** (tabla 6, de ISO 129-1) y de la altura de las cifras del texto. Por eso se ven igual en cualquier fuente y en cualquier dispositivo, y en el SVG y el DXF salen como líneas, no como letras. En el campo donde escribes, en cambio, el símbolo se ve con la fuente del sistema (en un iPad, un ⌴ o ⌵ puede verse como un cuadro vacío), pero el dibujo es el correcto.

### Límites y desviaciones apilados

No hay campos de tolerancia: se escriben como fórmula en **Texto de la cota**.

| Para | Con punto decimal | Con coma decimal |
|---|---|---|
| Límites | `$${:(1.257),(1.250):}$$` | `$${:(1,257),(1,250):}$$` |
| Nominal y desviaciones | `$1.250 {:(+0.007),(-0.000):}$` | `$1,250 {:(+0,007),(-0,000):}$` |
| Con cantidad y diámetro | `$"2x ⌀" {:(0.6257),(0.6250):}$` | `$"2x ⌀" {:(0,6257),(0,6250):}$` |

- El campo debe **empezar con `$`**. Si hay texto delante, se ve tal cual lo escribiste.
- El texto que acompaña va entre **comillas rectas** (`"2x ⌀"`). Las tipográficas (`“ ”`) no sirven: en el iPad se evitan desactivando **Ajustes → General → Teclado → Puntuación inteligente**.
- Entre los dos paréntesis va una **coma**. El primero queda arriba.
- Escribe los ceros finales (`0.6250`): se muestran tal como los escribes.
- Los números son texto fijo: **no cambian con la medida**, y `<>` no vale dentro de una fórmula.
- La fórmula sale con la fuente de la cota.
- En la exportación a **SVG y DXF** la fórmula sale como texto sin apilar; en pantalla, PNG y PDF sale apilada.

### Tolerancias geométricas

Los 14 símbolos de característica de **ISO 1101** se escriben igual, con la barra, y se dibujan con trazos: `\straightness` ⏤ rectitud, `\flatness` ⏥ planitud, `\circularity` circularidad, `\cylindricity` ⌭ cilindricidad, `\profileline` ⌒ perfil de línea, `\profilesurface` ⌓ perfil de superficie, `\parallelism` ⫽ paralelismo, `\perpendicularity` ⟂ perpendicularidad, `\angularity` angularidad, `\position` ⌖ posición, `\concentricity` (o `\coaxiality`) ◎ concentricidad y coaxialidad, `\symmetry` ⌯ simetría, `\runout` alabeo circular y `\totalrunout` ⌰ alabeo total. Los que no tienen un carácter propio (circularidad, angularidad y alabeo circular, para no confundirlos con el círculo, el ángulo y la flecha de siempre) se quedan como `\nombre` en el texto y se ven como símbolo en el dibujo. El botón **Símbolos** de los campos de texto los inserta. Las proporciones salen de la tabla 1 de ISO 1101:1983; el marco de tolerancia (el recuadro con el valor y las referencias) aún no está.

### Marco de tolerancia

`\frame{celda | celda | ...}` dibuja un **marco de tolerancia** (ISO 1101) en una **etiqueta de cota**, una **línea indicativa** o un **texto**: un rectángulo de alto 2H (H es la altura de las cifras) dividido en celdas por las barras `|`. Cada celda lleva texto y símbolos (`\nombre` o su carácter): `\frame{\position | ⌀0,1 \mmc | A | B}` es una tolerancia de posición de ⌀0,1 en máximo material respecto a los datums A y B. Una celda sola, `\frame{25}`, es una cota teóricamente exacta y `\frame{A}`, un datum. El marco es una caja en línea: puede ir entre texto (`Posición \frame{...} en 4 agujeros`), en una etiqueta de cota junto a `<>`, y se dibuja con trazos igual en pantalla, SVG y DXF. Un `\frame{` sin su `}` queda como texto.

El botón **Tolerancia** de la barra de símbolos (en el campo de texto de una cota, de una línea indicativa y de un texto) abre un cuadro que arma el marco: elige la característica, activa **⌀** si la zona es cilíndrica, escribe el valor, el modificador (Ⓜ, Ⓛ o Ⓟ) y hasta tres datums con el suyo. Una vista previa lo dibuja, y **Insertar** lo escribe en el cursor. Con el cursor dentro de un marco ya escrito, el mismo botón lo abre para **cambiarlo**. También hay **Datum (letra)** y **Cota teóricamente exacta** para los marcos de una celda.

**Datum con triángulo.** En una **línea indicativa** (sin cuerpo), el campo **Remate** cambia la flecha por el **triángulo de datum** (ISO 5459), vacío o relleno: su base queda sobre el elemento (en una recta o un círculo, perpendicular a él) y su punta hacia la etiqueta, de donde sale la línea. Con la etiqueta `\frame{A}` es el datum A. El triángulo sale también en el SVG y el DXF. Su lado es de 16 px de la letra de las cotas (proporción mía, no de la norma).

Los modificadores de **ISO 2692** son símbolos más: `\mmc` Ⓜ máximo material, `\lmc` Ⓛ mínimo material y `\proj` Ⓟ zona proyectada.

## Tamaño de letra de las cotas

**Tamaño de letra de las cotas**: con **Configuración → Cotas con la letra de los textos** (activada en los documentos nuevos), la letra de las cotas se mide como la de los textos.

- **Activada:** en **puntos** con página y en unidades del dibujo sin ella; las cotas crecen y se achican con el zoom junto con el dibujo, también al exportar.
- **Desmarcada** (los dibujos anteriores): la letra va en píxeles de pantalla y no cambia con el zoom.

### Dónde se elige

- En el panel [Estilo](10-estilo-capas-y-vista.md#estilo), en **Letra de cotas**: sin cotas seleccionadas cambia la del documento, que siguen todas las que no tienen una propia; con cotas seleccionadas, la suya.
- En la ventana de cada cota (doble toque), en **Letra de la cota**, junto al tamaño: la **fuente** de esa cota (la de la interfaz si no eliges ninguna). Vale con la opción de la letra de los textos activada o desmarcada, y sale también en el SVG.
- Varias a la vez: en el panel [Estilo](10-estilo-capas-y-vista.md#estilo), la fila **Fuente** también cambia la de las cotas de medida y las líneas indicativas seleccionadas. Para tomarlas con un cuadro de selección, el filtro de selección debe dejar elegir **cotas y restricciones**; sin ese filtro, el cuadro solo toma elementos.

### Flechas

Las flechas y las separaciones crecen con la letra. Las cabezas de flecha siguen la norma ASME Y14.2: su largo es la altura de las cifras y su base, un tercio del largo (3:1), rellenas. Las líneas indicativas usan la misma flecha que las cotas del documento; con un trazo más grueso que el normal (grosor 2), la flecha crece con el grosor para que no quede tapada por la línea.

## Marca de centro

![Marca de centro](icons/centermark.svg) Selecciona uno o varios **círculos o arcos** y toca **Marca de centro** (grupo Cotas, intersección, división y copias): se dibuja una cruz de eje fino en su centro, con el cruce en un trazo largo y cada brazo sobresaliendo **3 mm** del contorno. El botón solo pone la marca. Para quitarla, toca la cruz y bórrala: se va entera y el círculo o arco se conserva.

**Orientación**: no siempre debe ir alineada con los ejes del dibujo (una pieza girada, por ejemplo). Elige los círculos o arcos **y una línea** (el borde de la pieza) y toca **Marca de centro**: las cruces quedan alineadas con esa línea y la **siguen** si la línea gira (por una restricción o al arrastrarla). Una copia se alinea con su propia línea si esta también se copia; si solo copias el círculo, sigue con la original. En las propiedades del círculo o arco puedes escribir un **ángulo fijo** en grados, o **soltarla de la línea** (se queda con el ángulo que tiene). Si borras la línea, la marca vuelve a los ejes del dibujo.

**Radial a un arco**: para los agujeros repartidos sobre un arco, toca los círculos **y el arco** y luego **Marca de centro**: en cada cruz un brazo queda radial (apunta al centro del arco) y el otro tangente, dibujado como un tramo de arco concéntrico con el de referencia, y lo siguen si algo se mueve. Si el círculo es muy grande para ese arco, el brazo tangente se dibuja recto. Al relacionar o acotar la marca, su eje tangente cuenta como una **recta**. El arco solo sirve de referencia, no recibe marca. Con dos arcos, la referencia es el último que tocaste. Si eliges tres o más elementos con varios arcos, el último es la referencia solo si los centros de los demás están sobre él; si no, se marcan todos. Para soltarla, usa **Soltar del arco** en las propiedades.

No es geometría propia: es una propiedad del círculo o del arco. La marca sigue al elemento si lo mueves o cambias su radio, no añade restricciones propias, viaja con las copias y sale en SVG y DXF. Un círculo en una capa apagada oculta también su marca. Su color y escala de patrón son los del elemento; el grosor es siempre fino.

**Relaciones con la marca**: cada marca tiene dos **ejes** (el de su primer brazo y el perpendicular, o alineados con su línea de referencia) que se pueden **elegir tocándolos**, como una línea, y entrar en relaciones: un punto sobre el eje (**Coincidente**), paralela, perpendicular, colineal, una cota punto-eje. El eje pasa por el centro y sigue la orientación de la marca, así que la relación se cumple sobre el eje dibujado. Los ejes no se dibujan ni se exportan (la marca ya lo hace); si borras un eje vuelve a crearse, y si quitas la marca se van con sus relaciones.

## Línea de centro

![Línea de centro](icons/centerline.svg) Selecciona las **dos aristas** de un cilindro (el agujero o el vástago visto de lado: dos líneas casi paralelas) y toca **Línea de centro**: se crea su eje, una línea de tipo «eje» fino a media distancia entre las dos, que sobresale **3 mm** por cada extremo. Si las aristas se dibujaron en sentido contrario, da igual.

**Alargar y acortar**: selecciona la línea y arrastra cualquiera de sus extremos a lo largo del eje; el extremo se queda donde lo sueltes (aunque te salgas un poco de lado, vuelve al eje) y esa longitud **se recuerda**: si luego mueves las aristas o cambias el diámetro, cada extremo conserva su distancia respecto de la arista. Se puede dejar más corta que el cilindro, pero no casi sin largo. Arrastrar el eje entero de lado lo devuelve a su sitio.

Es una línea normal (se selecciona, se borra, cambia de capa o de estilo, sale en SVG y DXF) con una diferencia: **sigue a las dos aristas**. Si las mueves, las giras o cambias el diámetro, el eje se recalcula solo; no añade restricciones propias. **Se puede relacionar** con otros elementos como con cualquier línea (punto sobre el eje con **Coincidente**, vertical u horizontal, paralela, perpendicular, una cota de un punto al eje): el eje es la recta que une los puntos medios de las dos aristas, así que la relación se cumple sobre el eje dibujado y, si las aristas no están fijas, se acomodan. Si borras una de las aristas, queda como línea ordinaria. Una copia o matriz que incluya las dos aristas y el eje lleva un eje atado a sus copias; si solo copias una de las aristas, la copia del eje queda ordinaria.

Se rechaza si las líneas se separan más de 15° entre sí (no son un cilindro) o si ya hay una línea de centro entre esas dos. Partir una arista con Dividir la suelta (el eje queda ordinario), porque la arista original deja de existir.

## Líneas indicativas

**Líneas indicativas** (anotaciones): con la herramienta de cota (o el botón ![Distancia](icons/dim-dist.svg) Distancia), elige **un punto y el elemento al que pertenece**; se abre su ventana. Con una línea, es el mismo gesto del vector y del actuador lineal: el extremo elegido es la **cabeza** (ver [Cabeza y cola](02-dibujar.md#cabeza-y-cola)).

### Según el punto elegido

- **Extremo** de una línea, un arco, un arco elíptico o un spline abierto: **el elemento mismo pasa a ser la línea indicativa**. La flecha va en ese extremo, en la dirección de la curva. El color, el tipo de línea y el grosor son los del elemento. Cámbialos en el panel [Estilo](10-estilo-capas-y-vista.md#estilo), con la línea indicativa o el elemento seleccionado. El elemento no sale en el SVG de corte láser.
- **Centro** de un círculo o arco, o **punto intermedio**: se dibuja una línea recta propia con la flecha en el punto y el estilo del panel.

### La etiqueta

La **etiqueta es un texto del dibujo**: su altura va en unidades del dibujo, como la de los textos, y su flecha es la misma de las cotas del documento.

En su ventana (al crearla y con doble toque) eliges:

- La etiqueta (texto suelto, `"texto"`, `$fórmula$` o `$$fórmula$$`).
- **Dónde va**: en una recta, un arco o un arco elíptico, un extremo o el punto medio (por defecto, el punto medio, al lado de la línea); en un spline, cualquiera de sus puntos.
- El **punto de inserción** de su caja (esquinas, medios o centro, como en los textos; queda separada del punto un cuarto de altura).
- La **fuente** y la **altura** (con hoja, en puntos, como los textos; nace con la fuente y la altura de los textos nuevos).
- **Mostrar solo el resultado**: como en los textos, `$$x=$$` se dibuja solo con su valor (`7.25`) y no como `x = 7.25`; una cadena sale sin comillas.

Una etiqueta con fórmula **lee las variables** del dibujo (las de los textos y las de las cotas), igual que un texto: `$$des=$$` muestra el valor de `des`.

**Arrastrar.** También puedes arrastrar la etiqueta: salta al lugar permitido más cercano. Si la geometría se mueve, la acompaña.

**Qué no hace.** No restringe nada: el solver no la ve, y se borra con su punto o su elemento (borrarla deja el elemento).

**Exportación.** Sale en el SVG y en el DXF, con la fórmula dibujada.

---

[← 5. Restricciones](05-restricciones.md) · [Índice](README.md) · [7. Texto y cálculo →](07-texto-y-calculo.md)
