# 7. Texto y cálculo

Textos que calculan: asignaciones, salidas, fórmulas con AsciiMath, vectores y matrices, funciones propias y el orden de lectura de la página. Los ejemplos con resultado se comprueban con el motor de la app en las pruebas automáticas (`test/calcref.test.mjs`).

La lista completa de funciones y operadores, con ejemplos, está en [Funciones y operadores](funciones.md).

[← 6. Cotas](06-cotas.md) · [Índice](README.md) · [8. Splines y trazados (levas y trayectorias) →](08-splines-y-trazados.md)

---

## Escribir un texto (T)

Toca donde va el punto de inserción y escribe ahí mismo, sin ventana. Lo que escribes es una **ecuación**: se guarda como bloque `$$…$$`, así que los delimitadores no se teclean (se ven en las propiedades del texto, doble toque). Mientras escribes, **encima de la entrada se ve la ecuación dibujada** tal como está escrita, aunque esté incompleta (`a/` se ve como *a* sobre una raya, como en asciimath.org); un script (`%`) se ve abierto, con sus líneas como fórmula, desde su segunda línea.

- **Enter**: Dibuja lo escrito y abre otra entrada justo debajo.

- **Shift+Enter**: Otra línea en el mismo bloque (otra ecuación).

- **Esc**: Descarta lo que escribes.

- **Enter en una entrada vacía**: Termina. Cambiar de herramienta también termina, y dibuja lo escrito.

- **Tocar en otro sitio**: Dibuja lo escrito y mueve la entrada allí.

- **`"` o un espacio al empezar**: Texto normal en vez de ecuación (sirven también las comillas `“` del teclado del iPad; la comilla o el espacio no se guardan). Ver «Texto normal, fórmulas y literales».

- **`%` al empezar**: **Script**: una función escrita como programa, con sangría. Ver [Programas](funciones.md#programas) en Funciones.

  - **Firma.** La primera línea es la firma: `%suma2(n):`.
  - **Cuerpo.** Debajo, con sangría: `s:0` asigna una variable local. `for i in 1..n:`, `while condición:` e `if c:` / `elif c:` / `else:` abren un bloque con más sangría. `g(x): …` define una función local, que ve los parámetros y las variables del script (con el valor que tengan al llamarla). `#` comenta.
  - **Control.** `break` sale del for o while, `continue` pasa a la vuelta siguiente y `return x` termina con el valor x. Si no hay `return`, la última línea es el valor.
  - **Teclas.** Enter mantiene la sangría (y la aumenta tras `:`), Tab sangra y Shift+Enter dibuja el script.
  - **Cómo se ve.** Se dibuja colapsado, como un cuadro con su nombre. La casilla **Mostrar el código** de sus propiedades lo expande: la sangría y las palabras del programa quedan como código y cada expresión se dibuja como fórmula (`s:s+i^2` se ve «s := s + i²», con subíndices, fracciones y la notación de la derivada), para leerlo y revisarlo como en papel. Al editarlo se ve tal como se escribió.
  - **Errores.** Los errores dicen su línea.

- **`%` solo**: **Bloque**: un script sin firma. La primera línea es solo `%`, o `% # …` con un comentario. Se ejecuta en su lugar del orden de lectura, como un script de Python.

  - **Variables.** Lo que asigna pasa a ser variable del dibujo: `m_(j,k):…` crea la variable `m`, y una `g(x): …` es una función del dibujo. Una variable que ya tenía valor sigue con él: un segundo bloque con `B_(n+1):…` agrega a la `B` del primero.
  - **Descripción.** Si la primera línea es `% # Descripción`, el bloque se dibuja colapsado con esa descripción en lugar de la lista de sus variables y funciones (útil con muchas definiciones). Con `%` solo en la primera línea, un `#` debajo es un comentario más y el bloque lista sus nombres, como siempre.
  - **Funciones.** Un bloque puede ser solo un conjunto de funciones, cada una con su cuerpo debajo (con sangría), que se ven entre ellas: `f(x):` y debajo `y:x+1` y `y*2`. Lo que asigna el cuerpo de una función es local de ella: no pasa a ser variable del dibujo.
  - **Subíndices.** El subíndice entre paréntesis es una posición (también con variables del dibujo: `f_(n)`). Sin paréntesis, `f_n` es otra variable, salvo que `n` sea un contador de `for`. Los contadores de `for` quedan dentro.
  - **Fórmulas.** Si con números no se puede (deriva una fórmula `f::…` o usa `x_k` como símbolo), cada variable queda como fórmula: `m==` la da exacta y `m=` la calcula con los valores de ese punto.
  - **Cómo se ve.** Se dibuja colapsado con los nombres que crea (`▸ m`).

- **Sugerencias (botón `ƒx` o Ctrl+Espacio)**: Una lista bajo el cursor con lo que existe **en ese lugar de la página**. Lo que se define más abajo no aparece, porque ahí todavía no existe.

  - **Qué incluye.** Variables y funciones definidas antes, cotas, bibliotecas insertadas antes (tras `UF.`, sus nombres públicos) y las funciones de A-CAD.
  - **Cómo busca.** No distingue mayúsculas (`kt` encuentra `Kt_(C2)`) y las letras en orden bastan (`csu` encuentra `C_(surf)`).
  - **Detalle.** Al lado se ve el detalle: la definición dibujada, el valor en ese lugar, o la ayuda y un ejemplo. La ayuda de un script son las líneas `#` que siguen a su firma.
  - **Teclas.** Con la lista abierta, Enter o Tab aceptan, las flechas eligen y Esc la cierra sin borrar lo escrito.
  - **Firma.** Mientras escribes los valores de una función, una pastilla sobre la entrada muestra su firma con el argumento actual resaltado.
  - **En scripts.** En el campo **Texto** de las propiedades de un script, la lista suma los nombres propios del script (parámetros, variables, contadores de `for` y funciones locales) y las palabras `for`, `while`, `if`, `elif`, `else`, `return`, `break` y `continue`. Con Enter o Tab acepta (no sangra); Esc la cierra sin cerrar la ventana; el botón `ƒx` del campo la abre a pedido. No sugiere en la firma, en comentarios ni en cadenas.
  - **Buscar en un script.** En ese mismo campo, `Ctrl+F` o el botón `⌕` abren una barra para buscar (con `Aa` para distinguir mayúsculas y `ab|` para palabra completa: `x` no coincide dentro de `max`, `x_1` ni `JC_{DN}`) y reemplazar (esta coincidencia o todas). Las coincidencias se resaltan; Enter va a la siguiente y Shift+Enter a la anterior. Busca el texto tal cual, sin expresiones regulares, solo dentro de ese script: para cambiar una variable del dibujo entero, usa **Renombrar variable**. Además, el campo dibuja una guía vertical por cada nivel de sangría.
  - **Modo.** En **Configuración → Sugerencias al escribir** se elige: automáticas (aparecen con 2 letras; por defecto en el PC y el iPad) o a pedido (por defecto en el celular).

- **Insignia azul**: Junto a la esquina de la entrada: `α` es una ecuación, `A` es texto normal y `{}` un script.

- **`[`, `(`, `{`, `$`, `<`, `` ` ``**: **Se cierran solos**: aparece el cierre y el cursor queda en medio (`[|]`). Vale también en el campo Texto de las propiedades.

  - **Cierre.** Teclear el cierre cuando ya está delante solo avanza. Borrar en un par vacío borra los dos. Con texto seleccionado, lo encierra.
  - **Dólares.** `$` dentro de `$|$` da `$$|$$`.
  - **Cuándo no.** No se cierran delante de una letra o un número, ni `<` dentro de una fórmula (es «menor que»), ni el `$` o la `` ` `` que cierran algo ya abierto.

- **`\` y una letra, o Ctrl+G**: **Letras griegas** sin teclado griego. `\a` se vuelve α al teclear la letra (Retroceso justo después deja `\a`). Ctrl+G convierte la letra antes del cursor (otra vez la devuelve) o todo lo seleccionado. En el Mac también es Ctrl, no Cmd.

  - **Minúsculas.** `a` α, `b` β, `c` χ, `d` δ, `e` ε, `f` φ, `g` γ, `h` η, `i` ι, `j` ϕ, `k` κ, `l` λ, `m` μ, `n` ν, `p` π, `q` θ, `r` ρ, `s` σ, `t` τ, `u` υ, `v` ϖ, `w` ω, `x` ξ, `y` ψ, `z` ζ.
  - **Mayúsculas.** `D` Δ, `F` Φ, `G` Γ, `J` ϑ, `L` Λ, `P` Π, `Q` Θ, `S` Σ, `V` ς, `W` Ω, `X` Ξ, `Y` Ψ.
  - **Sin conversión.** Las mayúsculas que se ven igual que una latina (Α, Β, Ε…) y la ο no se convierten.
  - **Símbolos y nombres.** Si la letra siguiente puede comenzar un símbolo o el nombre de una griega (`\in`, `\to`, `\al`…), vuelve a `\i` y la palabra se escribe tal cual. Al terminarla, un símbolo se queda (`\in` se dibuja ∈), el nombre de una griega se vuelve la letra (`\alpha` α) y lo demás es la griega más el resto, como antes (`\an` αn).

## Asignar y mostrar valores

Cada línea de una ecuación es un enunciado. El valor se actualiza solo cuando el dibujo cambia.

- **`x:valor`**: Asigna a **x** el valor de una expresión. Se dibuja `x:=valor`, tal como lo escribiste. Ejemplo: `x:2*3`. Se ve: `x:=2*3`.

- **`x:=valor`**: Lo mismo, tecleando `:=`. Ejemplo: `k:=4`. Se ve: `k:=4`.

- **`[a, b, c]:[1, 2, 3]`**: **Asignación múltiple**: cada nombre toma, en orden, un elemento del vector de la derecha (fila o columna, o cualquier expresión que dé un vector). Se dibuja tal como se escribe. Las dos partes deben tener el mismo número de elementos. La expresión se calcula una vez, con lo que valían las variables antes: `[a, b]:[b, a]` las intercambia. Con `=` al final, muestra también el vector. Vale también dentro de un script (`%`). Los valores pueden mezclar texto y números: `[n, k]:["x", 3]`. Ejemplo: `[a, b]:[1, 2]`. Se ve: `[a, b]:=[1, 2]`.

- **`expr=`**: Un **=** al final de la línea muestra el valor, con hasta 3 decimales. Desde 1e6 el valor se muestra en notación científica (`2.569e6`, con 4 cifras significativas). El umbral se cambia en **Configuración → Notación científica desde**. Ejemplo: `2/3=`. Se ve: `2/3=0.667`.

- **`x:expr=`**: Asigna y muestra el valor en la misma línea.

  Ejemplo:

  ```
  x:2*3=
  y:x+1=
  ```

  Se ve:

  ```
  x:=2*3=6
  y:=x+1=7
  ```

- **`expr==`**: Dos **=** al final: el resultado **simbólico**, una fórmula en vez de un número; se dibuja con **≡**. Derivadas, integrales, despejes, expandir y factorizar: ver [Cálculo simbólico](funciones.md#cálculo-simbólico) en Funciones y operadores. Ejemplo: `(x^2-1)/(x-1)==`. Se ve: `(x^2-1)/(x-1)-=x+1`.

- **`f::expr`**: Dos **:** hacen una asignación **simbólica**: f es la fórmula (sus letras son símbolos), no un número. Se dibuja **f :≡ expr**. Se usa sin paréntesis: `deriv(f; x)==` deriva la fórmula, y `f=` la calcula con los valores de ese punto. Con `f::expr==` se simplifica primero y la fórmula pasa a ser el resultado.

  Ejemplo:

  ```
  f::x^2*y
  deriv(f; x)==
  ```

  Se ve:

  ```
  f:-=x^2*y
  (d)/(dx)\ f-=2*x*y
  ```

- **Notación científica**: `2.5e6` es 2.5·10⁶ y `3e-4` es 0.0003 (también con `E`). Un número muy pequeño se muestra con 4 cifras significativas en vez de 0.

  Ejemplo:

  ```
  p:2.5e6
  q:3e-4=
  ```

  Se ve:

  ```
  p:=2.5e6
  q:=3e-4=0.0003
  ```

- **`x:valor'unidad`**: **Unidad**: el valor va en esa unidad. Las unidades se convierten y se propagan: `F*2` sigue en N. Si el valor ya trae unidades, solo dice en qué unidad mostrarlo.

  Unidades disponibles:

  - **SI con prefijo.** m, g, s, A, K, mol, N, Pa, J, W, V, Ω, Hz, L, bar. Los prefijos son k, M, G, c, m, µ, n...
  - **Otras usuales.** min, h, rpm, atm, psi (con prefijo, como kpsi), ksi, kgf, lbf, kip, in, ft, lb, hp, gal, deg, rad, %.

  Ejemplo:

  ```
  F:250'N
  F=
  F*2=
  ```

  Se ve:

  ```
  F:=250 N
  F=250 N
  F*2=500 N
  ```

- **`x:expr'unidad=`**: Con `=` el valor calculado se muestra en esa unidad. Ejemplo: `a:2*3'm/s^2=`. Se ve: `a:=2*3=6 m/s²`.

- **`valor'unidad`**: Unidades dentro de una expresión. Una unidad compuesta va entre paréntesis: `3'(m/s)`.

  Ejemplo:

  ```
  L:2'm+30'cm
  L=
  ```

  Se ve:

  ```
  L:=2 m+30 cm
  L=2.3 m
  ```

- **`expr='unidad`**: Muestra el valor en la unidad pedida (de la misma magnitud; si no, ⚠).

  Ejemplo:

  ```
  F:2'kN
  F='N
  ```

  Se ve:

  ```
  F:=2 kN
  F=2000 N
  ```

- **Unidad automática**: Sin unidad pedida, el resultado sale en la unidad de una variable de texto de la expresión, o en la habitual del sistema de unidades del documento (**Configuración → Unidades**):

  - **SI.** mm o m, mm² o m², N o kN, N·mm, N·m o kN·m, MPa.
  - **Anglosajón.** in o ft, in² o ft², lbf o kip, lbf·in, kip·in o kip·ft, psi o ksi.

  Se pasa a la unidad mayor cuando el número llega a 1000, y en ella queda en 1 o más (3200 mm es 3,2 m; 1963,5 mm² sigue en mm²). Una cota con unidad no decide la unidad del resultado: D2 de «126 in» da `D2=3,2004 m` en el SI. El momento y la energía se muestran como momento (N·m); `='J` pide joules.

  Ejemplo:

  ```
  F:5000'N
  A:2'cm^2
  F/A=
  ```

  Se ve:

  ```
  F:=5000 N
  A:=2 cm²
  F/A=25 MPa
  ```

- **Unidades que no cuadran**: Sumar, restar o comparar magnitudes distintas da ⚠, igual que sumar un número sin unidades a uno con unidades.

  - **La excepción es el 0.** Vale con cualquier unidad (0 m = 0 kN). Por eso `x>0` con x en in y `x+0` o `[0, x]` funcionan, y una función como `if(x>a; x-a; 0)` sirve con o sin unidades.
  - **Funciones.** Las funciones (sin, ln...) piden números sin unidades. sqrt, abs y round conservan las unidades.

  Ejemplo: `2'N+3=`. Se ve: `2 N+3=⚠`.

- **Ángulo con unidad**: `deg`, `°` y `rad` hacen un ángulo. En una cota, una longitud con unidades se convierte a mm. Ejemplo: `sin(30'deg)=`. Se ve: `sin(30 deg)=0.5`.

- **`x:a..b;n`**: Rango de n valores de a hasta b, en un vector columna.

  - **Separador.** Con punto decimal también se escribe `x:a..b,n`. Con coma decimal se escribe siempre con `;`.
  - **En una expresión.** Dentro de una expresión (o de una gráfica) el rango va entre paréntesis: `(1..10,10)^T`, `(0..0.5..2)`.

  Ejemplo: `x:1..5;5`. Se ve: `x:=[1; 2; 3; 4; 5]`.

- **`x:a..paso..b`**: Rango con paso. Para que baje, el paso es negativo: `x:n-1..-1..1` da n-1, n-2, …, 1. Sin paso, `n-1..1` solo sube y no dice cuántos valores son. Ejemplo: `x:0..0.5..2`. Se ve: `x:=[0; 0.5; 1; 1.5; 2]`.

- **Vector con unidades**: Una unidad para todos los elementos: `[1,2,3]'mm`, `[1'm, 20'cm]` o un rango `0..10;5'mm`. Se muestran todos en la misma unidad, y una gráfica los usa en esa unidad (la leyenda la dice). Mezclar magnitudes en un vector da ⚠.

  Ejemplo:

  ```
  v:[1,2,3]'mm
  v*2=
  sum(v)=
  ```

  Se ve:

  ```
  v:=[1, 2, 3] mm
  v*2=[2, 4, 6] mm
  sum(v)=6 mm
  ```

- **Unidades propias**: Una línea `cantidad:cantidad` con exactamente una unidad nueva, en cualquiera de los dos lados, define esa unidad: `1'vuelta:2π'rad`, `1.70'm:1'persona`. Para una magnitud nueva que no se mezcla con ninguna otra, se escribe la misma unidad en los dos lados: `1'persona:'persona`.

  - **Alcance.** Vale en todo el dibujo, esté donde esté: no sigue el orden de lectura.
  - **Nombre.** Lleva letras, _ y números, sin empezar por número, y no lleva prefijos.
  - **Límite.** No puede redefinir una unidad que ya existe, con o sin prefijo: `1'in:30'mm` o `1'mm:'mm` dan ⚠. Definir la misma unidad dos veces también da ⚠.
  - **Tipo.** Solo unidades proporcionales, sin cero desplazado: °C y °F no valen.

  Ejemplo:

  ```
  1'vuelta:2π'rad
  a:0.25'vuelta
  a='deg
  ```

  Se ve:

  ```
  1'vuelta:2π'rad
  a:=0.25 vuelta
  a=90 deg
  ```

- **Temperatura**: K y °R son temperaturas absolutas, y sirven también para una diferencia. `°C` y `°F` (o `degC` y `degF`, sin el símbolo) llevan su cero: `30'K` en °C es -243.15, no 30.

  - **Unidad por defecto.** Una temperatura sin unidad pedida sale en K (°R en el sistema anglosajón).
  - **Operaciones.** Restar dos temperaturas da una diferencia. Multiplicar o dividir una temperatura en °C o °F, o sumar dos, da ⚠. Para el número en °C escribe `(T-0'°C)/1'K`.
  - **Unidades compuestas.** Dentro de una unidad compuesta (`W/(m^2*K)`) el grado es solo un tamaño.

  Ejemplo:

  ```
  T:30'K
  T='°C
  ```

  Se ve:

  ```
  T:=30 K
  T=-243.15 °C
  ```

- **Editor de matrices**: Con un **doble toque** (o doble clic) sobre una matriz del texto, se abre su editor en las **Propiedades**: una rejilla con los números de fila y de columna. Cada celda es el texto del elemento: un número, una expresión como `sin(π/4)` o una cadena.

  - **Celdas vacías.** Se ven sombreadas y se encienden al tener dato. Una celda vacía queda en la matriz como `0`, para poder calcular con ella. La casilla **Celdas vacías como texto vacío** la deja como la cadena vacía `""`. Es una opción del dibujo, y vale también para las posiciones que no se definieron al asignar un elemento (`v_k:valor` más allá del final o en un vector que no existía).
  - **Filas y columnas.** Unos **+** grandes en los bordes de la fila y la columna de la celda activa añaden filas y columnas. Al tocar el **número** de una fila o columna se abre un menú para insertar o eliminar.
  - **Teclado y pegado.** Enter baja a la celda de abajo. Se puede pegar una tabla de una hoja de cálculo (columnas con tabulador).
  - **Campo Texto.** Si el texto es solo la matriz, no se muestra el campo «Texto». El texto se reescribe, alineado, cuando ninguna celda tiene problemas y el dibujo lo admite. Si no, queda sin aplicar y la rejilla dice el motivo.

- **Ángulos**: Dependen de **Configuración → Ángulos en**.

  - **Grados** (los dibujos anteriores): un valor con π es un ángulo en radianes y uno sin π es un número a secas. `sin(30)` va en grados.
  - **Radianes** (los dibujos nuevos): todo va en radianes: `sin(π/6)=0.5`.

  El ejemplo está en un dibujo en grados.

  Ejemplo:

  ```
  a:30
  sin(a)=
  ```

  Se ve:

  ```
  a:=30
  sin(a)=0.5
  ```

- **Indicador decimal**: Depende de **Configuración → Indicador decimal**.

  - **Punto** (`1.5`): los argumentos de una función van con coma, `max(2.5, 3)`. En una matriz, los elementos van con coma y las filas con `;`: `[1, 2; 3, 4]`.
  - **Coma** (`1,5`): los argumentos van con `;`, `max(2,5; 3)`. En una matriz, los elementos van con `;` y las filas con `|`: `[1; 2 | 3; 4]`. Los índices también, `A_(1;2)`, y los rangos, `x:0,5..2;10` (con punto: `x:0.5..2,10`).

  Al cambiarlo se reescriben las fórmulas que ya tiene el dibujo. Todo dibujo tiene un indicador; por defecto es el punto. Un dibujo anterior que no lo tenía pasa a punto al abrirlo y sus fórmulas se reescriben (la app lo avisa).

- **`...`**: **Sigue en la línea siguiente**, como en Python: `...` al final de una línea y, si quieres, al comienzo de la siguiente. Las dos líneas son un solo enunciado y se ven así, partidas. Sirve para una ecuación que se sale del margen de la página.

  Ejemplo:

  ```
  F:1+2+...
  ...3=
  ```

  Se ve:

  ```
  F:=1+2+...
  ...3=6
  ```

- **`(` o `[` abiertos**: **Sigue sin** `...` mientras un paréntesis o un corchete esté abierto (también como en Python): la sangría no cuenta y se ve como si estuviera en una sola línea. Sirve para escribir una matriz o un `solve([ecuaciones], [incógnitas])` en columnas, con una ecuación por línea. El texto se guarda como lo escribiste.

  Ejemplo:

  ```
  A:[
    1, 2;
    3, 4
  ]
  A=
  ```

  Se ve:

  ```
  A:=[1, 2; 3, 4]
  A=[1, 2; 3, 4]
  ```

- **Error**: Si la expresión no se puede calcular, en lugar del valor aparece ⚠. Ejemplo: `1/0=`. Se ve: `1/0=⚠`.

- **Complejos**: Un resultado complejo se muestra como `3+4j` (`j` es la unidad imaginaria; ver [Números complejos](funciones.md#números-complejos) en Funciones). La raíz de un negativo es un complejo. Ejemplo: `sqrt(-4)=`. Se ve: `sqrt(-4)=2j`.

* **Un enunciado por línea**: lo que sobra en la línea se marca con ⚠ (`x:2  y:3`). Para poner dos, Shift+Enter.
* No es salida si la línea termina en `==`, `<=`, `>=`, `!=` o `:=`: ahí el **=** es parte del operador.
* Un vector o una matriz asignado ya muestra su valor: en `v:1..3;3=` el **=** final no añade nada.
* Una salida puede leer las cotas (también las de solo lectura y las magnitudes de los vectores), las variables y las funciones y constantes de «Funciones y operadores». Un ángulo de una cota vale su medida en radianes.
* Al editar ves `expr=`; el dibujo y las exportaciones (SVG, DXF) muestran `expr=valor`. La magnitud de un vector muestra solo el valor.

## Texto normal, fórmulas y literales

Un texto que empieza con `"` (o con un espacio) se dibuja tal cual, salvo lo que va entre signos de pesos, que es matemático y calcula igual que una ecuación.

- **`$…$`**: Fórmula en línea con el texto. Ejemplo: `"Vale $2*3=$ mm`. Se ve: `Vale 2*3=6 mm`.

- **`$$…$$`**: Fórmula en bloque: cada línea de dentro es una ecuación, centrada y a tamaño pleno.

- **`` `…` ``**: **Literal**: se dibuja pero nunca se calcula ni se lee como asignación o salida. Sin las comillas, `f:\RR->\RR` sería una asignación.

  Ejemplo:

  ```
  `f:\RR->\RR`
  `x =` 3
  ```

  Se ve:

  ```
  f:\RR->\RR
  x = 3
  ```

- **`` `… `` sin cerrar**: Se marca con ⚠. Ejemplo: `` `abierto ``. Se ve: `` `abierto ⚠ ``.

- **`\$`**: Un signo de pesos que no abre una fórmula.

- **`$` suelto**: No es fórmula: `$5 y $6` se dibuja tal cual. Un `$$` sin cierre también, con ⚠.

## Markdown en el texto normal

En un texto normal (el que empieza con `"` o un espacio), lo que va fuera de las fórmulas admite Markdown. Las marcas no cruzan una fórmula: `**a $x$ b**` no es negrita; se escribe `**a** $x$ **b**`.

- **`**negrita**`, `__negrita__`**: **Negrita**.

- **`*cursiva*`, `_cursiva_`**: *Cursiva*. El `_` dentro de una palabra no cuenta (`mi_archivo`).

- **`***ambas***`**: <b>*Negrita y cursiva*</b>.

- **`~~tachado~~`**: Tachado.

- **`` `código` ``**: Letra monoespaciada. En una ecuación, en cambio, las comillas invertidas hacen un literal.

- **`# `, `## `, `### `, `#### `, `##### `, `###### ` al empezar la línea**: Título, en negrita y más grande (1.6, 1.35, 1.15, 1.05, 1 y 0.9 veces la altura del texto).

- **Una línea y debajo `===`**: También es un título de nivel 1. En cambio `---` debajo de un texto es siempre una raya, no un título.

- **`- `, `* `, `+ ` al empezar la línea**: Viñeta. Dos espacios antes por cada nivel de sangría.

- **`- [ ] `, `- [x] ` al empezar la línea**: Tarea: ☐ pendiente, ☑ hecha.

- **`1. `, `1) ` al empezar la línea**: Lista numerada (el número se dibuja tal como se escribe).

- **`> ` al empezar la línea**: Cita, con una raya a la izquierda; `>> ` es una cita dentro de otra.

- **`> [!note] Título`**: **Aviso** (callout), con la raya y el título en color; las líneas `> ` que siguen son su cuerpo. Sin título se ve el tipo: `note`, `info`, `tip`, `important`, `warning`, `caution`, `danger`, `example`, `question`, `success`, `quote`…

- **`---` sola en la línea**: Raya horizontal del ancho del texto (sirven también `***` y `___`).

- **`` ``` `` antes y después**: **Bloque de código**: monoespaciado, en un recuadro, sin Markdown ni fórmulas dentro (sirve también `~~~`). Cuatro espacios al comienzo de las líneas, tras una línea en blanco, hacen lo mismo.

- **`| a | b |` y debajo `|---|:-:|`**: **Tabla**: la primera fila es el encabezado (en negrita); la segunda dice la alineación de cada columna (`:--` izquierda, `:-:` centro, `--:` derecha). Las celdas admiten fórmulas; `\|` es una barra dentro de una celda.

- **`[texto](url)`**: Enlace, en azul y subrayado. También se escribe `[texto][ref]` con `[ref]: url` en otra línea (esa línea no se dibuja), y `<https://…>` o `<correo@dominio>`.

  Para abrirlo: un toque selecciona el texto y muestra encima una pastilla con el destino real de cada enlace. Toca la pastilla, o el enlace con el texto ya seleccionado. Ctrl o Cmd + clic lo abre de una vez. Arrastrar sigue moviendo el texto y el doble toque abre sus propiedades.

- **`[texto](https://…)`, `(mailto:…)`, `(tel:…)`**: Página web (en otra pestaña), correo o llamada. `www.algo.com` se toma como `https://`. No se abren `javascript:`, `data:` ni otros destinos: la pastilla los muestra tachados.

- **`[texto](#graficas)`**: Un lugar del dibujo: la vista va a él y lo selecciona. Vale el título de un texto (`## Gráficas !!!` se alcanza con `#graficas`, sin tildes, mayúsculas, espacios ni signos), la primera línea de un texto o el identificador de un elemento (`#t17`, `#g94`, `#p5`).

- **`[texto](cicloide.json)`**: Otro dibujo del repositorio de GitHub configurado (Archivo → GitHub), con la ruta relativa a su carpeta (`sub/a.json`, `../otra/b.json`, `/raiz.json` desde la raíz). Pregunta antes, porque se pierde lo no guardado. Con `#lugar` al final (`cicloide.json#rueda`), además va a ese lugar.

- **`![texto](imagen.png)`**: Imagen: el dibujo no carga imágenes, muestra ▣ y su texto alternativo.

- **`![Línea](icon:line)`**: **Ícono de una herramienta** de la app, dentro de la línea, a la altura de la letra y con el color del texto. Los nombres están en la ayuda, sección «Íconos en los textos» (toca una fila para copiarla). Si el nombre no existe se ve como una imagen: ▣ y el texto alternativo.

- **`texto[^1]` y `[^1]: la nota`**: **Nota al pie**: la llamada va en superíndice, numerada en orden, y las notas se juntan al final del texto en letra más pequeña.

- **`<!-- … -->`**: Comentario: no se dibuja (puede abarcar varias líneas).

- **`\*`**: Deja el signo tal cual (sirve con cualquier signo de puntuación): `\*`, `\_`, `\#`, `\[`… Un `*` entre espacios (`2 * 3`) ya va tal cual, pero `2*3*4` pone el 3 en cursiva.

- **Saltos de línea**: Cada salto de línea es un salto de línea, con página o sin ella. A diferencia de Markdown, las líneas seguidas no se unen.

  - **Con página.** Con la página (Configuración → Página), una línea que no cabe se parte en el margen. El margen izquierdo es un límite duro: un texto horizontal no empieza a su izquierda ni se arrastra más allá (los gráficos sí pueden cruzarlo).
  - **Barra final.** Una `\` al final de una línea no se dibuja.

## Escritura matemática (AsciiMath)

Las fórmulas siguen la sintaxis de [asciimath.org](https://asciimath.org/). Se dibujan con fracciones, raíces, índices y símbolos matemáticos, giran y se exportan (SVG, DXF) como cualquier texto. Los paréntesis crecen con lo que encierran.

- **`a/b`**: Fracción (los paréntesis de a y b no se ven).

- **`x^2`, `x_1`**: Superíndice y subíndice.

- **`sqrt(x)`, `root 3 x`**: Raíces.

- **`alpha`, `beta`, `pi`, `Delta`…**: Letras griegas.

- **`\sum_(i=1)^n`, `\prod`, `\int_0^1`, `\lim_(x->0)`**: Sumatoria, productoria, integral y límite (con `\`; `sum(v)` sin ella es la función del cálculo).

- **`sin`, `cos`, `ln`, `mean`, `cumsum`…**: Nombres de funciones (las de AsciiMath y las del cálculo), en letra recta.

- **`<=`, `>=`, `!=`, `->`, `=>`, `+-`, `-:`, `!in`**: ≤ ≥ ≠ → ⇒ ± ÷ ∉ (con signos, sin `\`).

- **`\in`, `\to`, `\angle`, `\xx`, `\oo`, `\ll`, `\ne`, `\le`, `\AA`, `\RR`…**: **Símbolos con nombre**: ∈ → ∠ × ∞ ≪ ≠ ≤ ∀ ℝ. Llevan `\` delante, como en LaTeX. Sin ella son letras: `total`, `line` y `gain` no tienen → ni ∈ dentro. Al teclear `\in`, la `\i` no se vuelve ι: el editor espera a ver si sigue un símbolo.

  Son para **dibujar**. En una fórmula se calculan solo `\cdot`, `\times`, `\det` y los operadores lógicos (`\and` `\or` `\not` `\xor`).

  Para lo demás se escribe el operador (`<=` `>=` `!=` `*` `/`) o su carácter (`≤` `≥` `≠` `≈` `×` `÷`). `\le`, `\ne`, `\xx` o `\div` se ven, pero dan «Carácter no válido» al calcular.

- **`abs(x)`, `floor(x)`, `ceil(x)`, `norm(x)`, `\det(A)`**: Valor absoluto, piso, techo, norma y determinante, con sus barras. `\det(A)` se dibuja con A entre barras verticales (con una matriz escrita, la matriz entre barras) y calcula igual que `det(A)`, que se dibuja «det(A)».

- **`\hat x`, `\bar x`, `\vec v`, `\tilde`, `\dot`, `\ddot`, `\ul`, `\cancel`, `\overarc`**: Acentos, subrayado y tachado.

- **`[a, b; c, d]`, `[a; b]`, `[[a,b],[c,d]]`, `((a),(b))`**: Matrices y vectores columna dibujados (sin calcular). Entre corchetes, `;` separa filas y `,` columnas.

- **`[[a,b,|,c],[d,e,|,f]]`**: Matriz aumentada.

- **`{(2x,+,y,=,3),(x,-,y,=,1):}`**: Sistema de ecuaciones.

- **`\ubrace(…)_("texto")`, `\obrace`, `\overset(x)(=)`, `\underset`**: Llaves y signos con algo encima o debajo.

- **`color(red)(x)`**: Color.

- **`\bb`, `\bbb`, `\cc`, `\tt`, `\fr`, `\sf`**: Fuentes: negrita, pizarra, caligráfica, máquina, fraktur, sin serifa.

- **`"texto"`, `text(hola)`**: Texto recto dentro de la fórmula.

- **`dy/dx`, `f'(x)`**: Derivadas.

* A diferencia de AsciiMath, sin `\` una palabra solo se convierte si es **entera** una letra griega, una función, `if`/`and`/`or` o `sqrt`, `abs`, `norm`, `floor`, `ceil`, `root`, `frac`, `text`, `color`. Si no, se dibuja letra por letra: `pi r` es π r, pero `pir` son tres letras, y `sinx` también (escribe `sin x` o `sin(x)`).
* Aún no hay alineación por **=** entre líneas.

## Nombres de variables

Siguen las reglas de los nombres de las cotas: letras, números y _, empiezan con una letra.

- **`masa_{total}`, `σ_{max}`**: Nombre con **subíndice entre llaves**: **siempre** es parte del nombre (la variable «masa sub total»), nunca una posición. El subíndice puede ser texto libre sin paréntesis ni llaves. Se dibuja con el subíndice en letra recta.

  La posición es la del paréntesis (o sin nada, con un entero): `x_(2)` y `x_2` son el elemento 2 del vector x, y `x_{2}` es otra variable, que nunca se confunde con el elemento.

  Ejemplo:

  ```
  total:2
  masa:[10;20;30]
  masa_{total}:5
  masa_{total}=
  masa_(total)=
  ```

  Se ve:

  ```
  total:=2
  masa:=[10; 20; 30]
  masa_{total}:=5
  masa_{total}=5
  masa_(total)=20
  ```

- **`masa_(total):3`**: Con paréntesis es la **posición**: lo de adentro debe ser un número o una variable numérica con valor. Si «total» no es una variable, da un aviso que pide escribir `masa_{total}`. Los dibujos anteriores que usaban `nombre_(texto)` como nombre se actualizan solos al abrirlos (excepto las bibliotecas).

- **`Se'`**: Nombre con **prima** al final (`Se'`, `Se''`, `σ'_(a)`, y funciones como `f'(x)`).

  - **Prima o unidad.** La comilla es una prima si lo que sigue no puede empezar una unidad (`Se'=`, `Se'*2`). Pegada a una unidad sigue siendo unidad: `x'm` es x en metros.
  - **Derivada.** Si `f` es una función tuya y no definiste `f'`, `f'(x)` es su **derivada** (ver Funciones, Cálculo simbólico). También si el nombre de adentro es el de una unidad: `f'(m)` es la derivada en `m`. Para dar un valor en una unidad, la comilla va después del paréntesis: `f(3)'(mm)`.

  Ejemplo:

  ```
  Se':210'MPa
  Se'*2=
  ```

  Se ve:

  ```
  Se':=210 MPa
  Se'*2=420 MPa
  ```

- **Letras griegas**: Se escriben con la letra o con su nombre de AsciiMath, y es la **misma variable**: `beta` es `β`, `Delta_1` es `Δ_1` (`phi` es ϕ y `varphi` es φ, como se dibujan). `pi` sigue siendo la constante. Para teclear la letra: `\` y la letra (`\b` → β) o Ctrl+G (ver [Escribir un texto](07-texto-y-calculo.md#escribir-un-texto-t)).

  Ejemplo:

  ```
  beta:2
  β*3=
  ```

  Se ve:

  ```
  β:=2
  β*3=6
  ```

- **Reservados**: Un nombre no puede ser una función o constante del programa (`sin`, `pi`…) ni coincidir con el de una cota. `j` es la unidad imaginaria. `t`, `α`, `θ`, `ω` (también escritas `alpha`, `theta`, `omega`) son nombres libres, como `x` e `y`; en un actuador y en una gráfica que simula, `t` es siempre el tiempo (manda sobre una `t` de los textos). Ejemplo: `sin:2`. Se ve: `sin:=2 ⚠`.

* Un texto con un nombre no válido, o que usa una variable que aún no existe, se rechaza al escribirlo («se deshizo»). Si llega de otra forma (al pegar un texto, por ejemplo), esa definición queda con ⚠ y la variable sin definir desde ahí.
* Los nombres se actualizan solos si renombras una cota que usan.

## Orden de lectura

La página se lee **de arriba a abajo** y, en una misma fila, **de izquierda a derecha**: dentro de un texto, línea por línea; los textos, por su esquina superior izquierda. Una variable vale lo de la **última definición leída antes**.

- **Redefinir**: Una variable puede cambiar de valor más abajo.

  Ejemplo:

  ```
  k:1
  k=
  k:2
  k=
  ```

  Se ve:

  ```
  k:=1
  k=1
  k:=2
  k=2
  ```

- **Usarse a sí misma**: Una redefinición puede leer el valor anterior.

  Ejemplo:

  ```
  n:1
  n:n+1
  n=
  ```

  Se ve:

  ```
  n:=1
  n:=n+1
  n=2
  ```

- **Borrar: `clear()`**: `clear(k)=` borra la variable de texto k desde ese punto de la lectura: más abajo o más a la derecha ya no existe, salvo que se vuelva a definir.

  - **Varias.** `clear(a, b)=` borra varias (con coma decimal, `clear(a; b)=`). `clear(all)=` borra todas las variables y funciones de los textos definidas antes.
  - **Resultado.** Muestra 1 si todas las que nombra existían ahí, y 0 si alguna no. Las que existían se borran igual.
  - **Cotas y medidas.** También borra una **cota** o una **medida del dibujo** (`clear(D1)=`, `clear(l3.len)=`). Desde ese punto ya no se leen: una fórmula o una salida que las lea más abajo da ⚠. Siguen gobernando el dibujo, y el nombre queda libre para una variable de texto (`D1:7`).
  - **Mismo nombre.** Si hay una variable de texto con el nombre de una cota, el primer `clear` borra la variable y otro después borra la cota. Una cota borrada no vuelve a leerse más abajo. Si la variable de texto se llamaba como una cota, al borrarla el nombre queda vacío (⚠) hasta el lugar de la página donde está la etiqueta de la cota: desde ahí vale la cota.
  - **Todo.** `clear(all)=` (o `clear()=`) borra **todo**: variables y funciones de texto, cotas y medidas del dibujo. Es reversible por posición: si más abajo algo se rompe, quita el `clear(all)` y borra solo lo que corresponda.
  - **Cronología.** La página funciona como una cronología: `clear` borra lo que existe hasta ese punto, y una cota cuya etiqueta está más abajo vuelve a valer desde su etiqueta. Las medidas del dibujo (`l3.len`, `p1.x`) no tienen lugar en la página: una vez borradas no vuelven.
  - **Para qué sirve.** Para cerrar el alcance de una variable, como una escala eF: una cota o un vector que la lea más abajo da ⚠ en vez de usar un valor viejo.
  - **Nombres.** `clear` y `all` no se pueden usar como nombres.

  Ejemplo:

  ```
  k:1
  clear(k)=
  k=
  ```

  Se ve:

  ```
  k:=1
  clear(k)=1
  k=⚠
  ```

- **Sistema en columnas: `solve([…], […])`**: La misma resolución con dos vectores: `solve([ec1; ec2; ec3], [x; y; z])=`. Uno lleva las ecuaciones y el otro los nombres de las incógnitas, cada uno en una columna. Sirve cuando el sistema es grande y no cabe en una línea de la página.

  La respuesta es un vector columna `[x=…; y=…; z=…]`. Con coma decimal, las filas se separan con `|` y los dos vectores con `;`: `solve([ec1 | ec2]; [x | y])=`. Valen las mismas reglas que en «Resolver» (valor inicial, unidades, metas sobre el dibujo).

  El despeje simbólico acepta la misma forma: `solve([ec1; ec2; ec3], [x; y; z])==` da `[x==…; y==…; z==…]`: la respuesta lleva el mismo formato que las incógnitas.

  Ejemplo:

  ```
  x:1
  y:1
  solve([x+y==3; x-y==1], [x; y])=
  ```

  Se ve:

  ```
  x:=1
  y:=1
  solve([x+y==3; x-y==1], [x; y])=[x=2; y=1]
  ```

- **Resolver: `solve()`**: `solve(ec1; ec2; x; y)=` resuelve un sistema de ecuaciones. Las expresiones con `==` son las ecuaciones y los nombres sueltos son las incógnitas. Hacen falta al menos tantas ecuaciones como incógnitas. Para una sola ecuación dentro de una fórmula está `fzero(ecuación; x; inicial)`.

  - **Valor inicial.** Cada incógnita debe estar definida antes con su **valor inicial**, que fija su unidad (`x:1'm`). Desde ese punto de la lectura vale la solución, y la salida la muestra.
  - **Método.** Se resuelve numéricamente desde los valores iniciales. Con varias soluciones da la más cercana. Si no encuentra una, da ⚠ y avisa: prueba otros valores iniciales.
  - **Metas sobre el dibujo.** Si las incógnitas son cotas, la app mueve esas cotas hasta que se cumplan las ecuaciones. Las ecuaciones pueden leer medidas del dibujo (cotas de solo lectura, `l3.len`, `p1.x`) y variables de texto. Con el alto D5 de un rectángulo fijo, `solve(D4*D5 == 1200'mm^2; D4)=` ajusta el ancho D4 para que el área sea 1200 mm², también si después cambias D5. El valor inicial es el que tiene cada cota, y la meta se vuelve a cumplir con cada cambio (al arrastrar, al editar otra cota).
  - **Cuándo usarlas.** Sirven para lo que no es una medida que se pueda restringir: un área, un producto o un cociente de cotas, una fórmula física. Si la meta es una distancia o un ángulo del dibujo (que una diagonal mida 50 mm), es mejor hacer esa cota motriz: el solver geométrico la resuelve directo y más rápido.
  - **Condiciones.** Las incógnitas deben mover el dibujo: ni de solo lectura ni con fórmula, y todas cotas o todas variables de texto. Si no hay solución, el cambio no se hace.
  - **Nombre.** `solve` no se puede usar como nombre.

  Ejemplo:

  ```
  x:1'm
  y:1'm
  solve(x^2+y^2==25'm^2; y==x+1'm; x; y)=
  x*y=
  ```

  Se ve:

  ```
  x:=1 m
  y:=1 m
  solve(x^2+y^2==25 m^2; y==x+1 m; x; y)=x=3 m; y=4 m
  x*y=12 m²
  ```

- **Usar antes de definir**: Todavía no existe: avisa de que «se define más abajo o más a la derecha».

  Ejemplo:

  ```
  y=
  y:2
  ```

  Se ve:

  ```
  y=⚠
  y:=2
  ```

- **Leer cotas**: Una definición puede usar las cotas y variables leídas antes, y se recalcula cuando cambian. Ejemplo: `k:D1/2`.

* Las **cotas con fórmula** (`D2 = k*2`) se leen en el lugar de su **etiqueta**: si `k:1` está arriba de la cota y `k:7` más abajo, `D2` vale 2.
* Mover un texto o la etiqueta de una cota (en Seleccionar) recalcula las cotas que leen variables de texto.
* Mientras se simula o se arrastra, el orden de lectura de las cotas queda **congelado**: una etiqueta que cruza un texto no cambia su valor ni detiene la simulación. Al soltar o terminar se vuelve al orden normal.
* Si se borra el texto con la definición, las cotas que la leían conservan su valor y pierden la fórmula.

## Vectores y matrices

Se escriben entre corchetes: la coma separa los elementos de una fila, el punto y coma empieza otra fila, y los decimales llevan punto. Se dibujan con corchetes de verdad y sin comas; aquí se escriben con comas, como en «Funciones y operadores», donde está la lista completa de operaciones.

- **`[1, 2; 3, 4]`**: Matriz. `[1, 2, 3]` es un vector fila y `[1; 2; 3]` uno columna.

  Ejemplo:

  ```
  A:[1,2;3,4]
  A=
  ```

  Se ve:

  ```
  A:=[1, 2; 3, 4]
  A=[1, 2; 3, 4]
  ```

- **`[V; M]`, `[A, b]`**: Matriz **por bloques**: los elementos pueden ser vectores o matrices ya definidos. `,` los pone lado a lado (mismo número de filas) y `;` uno debajo del otro (mismo número de columnas). Con dos filas V y M, `[V; M]` es la matriz del sistema.

  Ejemplo:

  ```
  V:[2,1]
  M:[1,3]
  F:[5;10]
  [V;M]^(-1)*F=
  ```

  Se ve:

  ```
  V:=[2, 1]
  M:=[1, 3]
  F:=[5; 10]
  [V;M]^(-1)*F=[1; 3]
  ```

- **`x^T`**: Transpuesta: de un vector columna, el fila.

  Ejemplo:

  ```
  x:1..3;3
  x^T=
  ```

  Se ve:

  ```
  x:=[1; 2; 3]
  x^T=[1, 2, 3]
  ```

- **`v_i:valor`**: Define la posición i de v, con i una variable que vale un número o un vector de posiciones (desde 1).

  - **Si v no existía.** Se crea como un **vector columna** hasta esa posición, y las demás valen 0 (o "" con la casilla del editor de matrices).
  - **Si existía.** Se asigna dentro.
  - **Variable con ese nombre.** Si ya hay una variable llamada así (v_i), es esa variable.

  Ejemplo:

  ```
  i:2
  k:4
  v_i:10
  v_k:20
  v=
  ```

  Se ve:

  ```
  i:=2
  k:=4
  v_i:=10
  v_k:=20
  v=[0; 10; 0; 20]
  ```

- **`v_(2):valor`, `v_(m+1):valor`, `A_(2,3):valor`**: Con paréntesis es **siempre la posición**: define esa posición de v (o de la matriz A), como dentro de un programa. Si v no existía, se crea.

  - **Índices.** Lo de adentro son números o variables numéricas con valor (`v_(2)`, `v_(m+1)`). Si alguna no existe, avisa. Para un nombre con subíndice de texto se escribe `masa_{total}`.
  - **Sin paréntesis.** Con cifras es lo mismo: `v_2:valor` define el elemento 2 de v, igual que `v_(2):valor` (también dentro de un programa). Solo si v ya es un escalar o una función, v_2 es una variable aparte.
  - **Derivar.** Se puede derivar respecto de un elemento: `deriv(f; x_1)`.

  Ejemplo:

  ```
  m:3
  v:[1;2;3]
  v_(m+1):9
  v=
  ```

  Se ve:

  ```
  m:=3
  v:=[1; 2; 3]
  v_(m+1):=9
  v=[1; 2; 3; 9]
  ```

- **`σ^{2}`, `T_{a}^{max}`**: Nombre con **superíndice entre llaves**, con la misma regla que el subíndice: lo de las llaves es **texto** y es parte del nombre (la variable «sigma al cuadrado»), nunca una potencia. Se dibuja con el superíndice en letra recta. Puede ir solo (`σ^{2}`) o tras un subíndice (`T_{a}^{max}`).

  La **potencia** es la de siempre, sin llaves: `x^(2)` y `x^2` son x elevado a 2, y `x^{2}` es otra variable, que nunca se confunde con la potencia (si no está definida, el error dice cómo escribir la potencia).

  Ejemplo:

  ```
  sigma^{2}:4
  x:3
  sigma^{2}*x^(2)=
  ```

  Se ve:

  ```
  σ^{2}:=4
  x:=3
  σ^{2}*x^(2)=36
  ```

- **`x_2`, `x_i`, `x_(i+1)`**: Elemento de un vector, contando desde 1. Al leer, `x_2` es el elemento 2 de x si no hay una variable llamada x_2, y `x_(2)` es lo mismo: **x_(i) = x_i siempre que i sea un entero positivo** (un número, o una variable que vale uno).

  - **Simbólico.** Con `==` son el mismo símbolo (`x_(1)-x_1==` da 0). En un programa, `x_(k)` y `x_k` con k un contador son `x_2`.
  - **Llaves.** `x_{i}` es **siempre otro nombre**, distinto de `x_i` y de `x_(i)` valga lo que valga i, aunque se dibujen igual (x₂).

  Ejemplo:

  ```
  x:1..3;3
  x_2=
  ```

  Se ve:

  ```
  x:=[1; 2; 3]
  x_2=2
  ```

- **`B_n:matriz`**: Un **almacén de objetos**: un vector o una matriz guardado entero en una sola posición, como las matrices anidadas de SMath (`B_(n-1)` es la matriz guardada y se opera normal).

  - **Rangos.** Asignar a un rango reparte los valores, como siempre.
  - **Elementos.** Un elemento de lo guardado se toma con paréntesis: `(B_(2))_(1,2)`. También caben un vector de cadenas o una matriz con texto.
  - **Consulta.** El almacén entero solo se consulta (`size`, `rows`, `cols` o una posición). Operarlo da un error que dice qué celda guarda una matriz.

  Ejemplo:

  ```
  B_(2):[1,2;3,4]
  B_(2)*2=
  size(B)=
  ```

  Se ve:

  ```
  B_(2):=[1, 2; 3, 4]
  B_(2)*2=[2, 4; 6, 8]
  size(B)=[2, 1]
  ```

- **`A_(i,j)`**: Elemento de una matriz (fila, columna). Con **un solo índice** en una matriz cuenta por columnas, como `find`: `A_(3)` es el tercer elemento bajando la primera columna y luego la segunda, y `A_(find(A > 3))` da esos valores (en una fila). Así `M_(find(M == "[Vie]"))` devuelve el elemento que `find` encontró.

  Ejemplo:

  ```
  A:[1,2;3,4]
  A_(2,1)=
  ```

  Se ve:

  ```
  A:=[1, 2; 3, 4]
  A_(2,1)=3
  ```

- **`A_(2..3,1)`, `A_(:,1..2)`, `A_(2..end,2)`**: Una **parte** de una matriz: un rango de filas y de columnas (de menor a mayor, desde 1). `end` es el último de esa dirección: `A_(end,1)`. También sirve en un vector (`v_(2..end)`) y en uno de cadenas. La parte se opera como cualquier matriz, con sus unidades.

  Ejemplo:

  ```
  A:[1,2,3;4,5,6;7,8,9]
  A_(2..3,1)=
  ```

  Se ve:

  ```
  A:=[1, 2, 3; 4, 5, 6; 7, 8, 9]
  A_(2..3,1)=[4; 7]
  ```

- **`["Datos", "col1"; "fil1", 1]`**: Una **matriz con celdas de distinto tipo**: texto y números (cada número con su unidad) en la misma matriz. Por convención, la primera fila y la primera columna llevan los nombres. Se corta como cualquier matriz (`C_(2,2)`, `C_(2..4,2)`). Si lo cortado es de un solo tipo, vuelve a ser una matriz numérica o un vector de cadenas. Operar una matriz mezclada da un error que dice qué celda estorba.

  Ejemplo:

  ```
  C:["Datos","nota";"a",4.5;"b",3.5]
  C_(2..3,2)=
  ```

  Se ve:

  ```
  C:=["“Datos”","“nota”";"“a”",4.5;"“b”",3.5]
  C_(2..3,2)=[4.5; 3.5]
  ```

- **`A_(2,:)`, `A_(:,2)`**: Una fila o una columna entera.

  Ejemplo:

  ```
  A:[1,2;3,4]
  A_(:,2)=
  ```

  Se ve:

  ```
  A:=[1, 2; 3, 4]
  A_(:,2)=[2; 4]
  ```

- **`A^(-1)*b`**: Resolver el sistema A·x = b.

  Ejemplo:

  ```
  A:[1,1;10,1]
  b:[-25;250]
  x:A^(-1)*b=
  ```

  Se ve:

  ```
  A:=[1, 1; 10, 1]
  b:=[-25; 250]
  x:=A^(-1)*b=[30.556; -55.556]
  ```

* Un rango de más de 8 elementos se abrevia con «⋮».
* `*` es el producto matricial: dos vectores columna dan error (usa `.*` o `x^T*y`).
* Un nombre que ya existe como variable (`x_1`, `k_(total)`) es esa variable, no un índice.
* Una cota puede leer un elemento o un resumen (`D1 = x_2`), pero no un vector o una matriz entero: avisa con un mensaje. Lo mismo en las gráficas.
* Una matriz escrita en varias líneas de un bloque `$$` se parte por líneas: escríbela en una sola.

## Funciones propias

- **`f(x):…`**: Define una función. Se dibuja `f(x):=…` y se usa en las salidas, las variables y las cotas (`D1 = f(3)`).

  Ejemplo:

  ```
  f(x):x^2+1
  f(3)=
  ```

  Se ve:

  ```
  f(x):=x^2+1
  f(3)=10
  ```

- **`g(a; b):…`**: Varios parámetros, separados por `;` o `,`.

  Ejemplo:

  ```
  g(a; b):a*b+1
  g(2; 5)=
  ```

  Se ve:

  ```
  g(a; b):=a*b+1
  g(2; 5)=11
  ```

- **`if(c; a; b)`**: Recursión: solo se calcula la rama elegida (hasta 200 niveles).

  Ejemplo:

  ```
  fact(n):if(n<=1; 1; n*fact(n-1))
  fact(5)=
  ```

  Se ve:

  ```
  fact(n):=if(n<=1; 1; n*fact(n-1))
  fact(5)=120
  ```

- **`f(x):…=`**: Define la función y muestra ahí mismo `f(x)`, con las variables que valen en ese punto (si un parámetro no es una variable en ese punto, no muestra nada).

  Ejemplo:

  ```
  x:3
  f(x):x^2+1=
  ```

  Se ve:

  ```
  x:=3
  f(x):=x^2+1=10
  ```

- **`f(l5)`**: Un **objeto del dibujo** llega a una función propia por su nombre (`f(l5)`, `f(a8)`, `f(k1)`), y `typeof(x)` dice qué es. Con `varargin` llegan de cualquier tipo.

  - **Puntos.** Sus puntos se leen por su papel, los mismos que muestra el árbol de elementos: `o.a` y `o.b` en una línea; `o.c` (centro), `o.a` (inicio) y `o.b` (fin) en un arco; `o.c` en un círculo. Cada punto tiene `o.a.x` y `o.a.y`.
  - **Propiedades.** El elemento tiene sus propiedades: `o.len`, `o.ang`, `o.r`.
  - **Spline.** Un spline tiene `s.n` puntos, y `s_i` es el i-ésimo.
  - **Contorno.** Un grupo de contorno tiene `k1.n` elementos, y `k1_i` es el i-ésimo (`k1_i.len`, o guardado: `o:k1_i` y luego `o.a.x`).
  - **Grupo.** Un grupo (`g1`) tiene `g1.n` objetos, y `g1_i` es el i-ésimo. Su caja envolvente, y la de un contorno, es `g1.xmin`, `g1.xmax`, `g1.ymin`, `g1.ymax`, `g1.w` (ancho) y `g1.h` (alto).
  - **Texto.** Un texto tiene `t3.x` y `t3.y`.
  - **Ramas.** Lo que una rama de un `if` no usa no falla al leerse (`k.n` en una rama y `o.c.x` en otra). Solo falla si esa rama se ejecuta con un objeto que no lo tiene.
  - **Ojo.** `e` es la constante de Euler: no sirve de nombre.

  Ejemplo: `typeof(3)=`. Se ve: `typeof(3)="“number”"`.

- **`f(a; varargin):…`**: Valores opcionales: `varargin` (el último parámetro) recibe los que sobran, de cualquier tipo.

  - **Leer.** Se leen con `varargin_1` o `varargin_(k)`.
  - **Contar.** `nargin` es cuántos valores recibió la función. En cualquier función cuenta **también los parámetros fijos**: con `f(a; varargin)`, `nargin-1` son los de `varargin`. Con `if(nargin==1; …; …)` se da un valor por defecto.
  - **Puntos.** Si lo que llega es un **punto del dibujo** (`p5`), se leen sus coordenadas con `varargin_1.x` y `varargin_k.y`. También se guarda en un nombre sin guion bajo, `q:varargin_1`, y se lee `q.x`: un nombre con guion bajo es un índice y no lleva «.x».

  Ejemplo:

  ```
  d(b; varargin):if(nargin==1; 2*b; b+varargin_1)
  d(5)=
  d(5; 1)=
  ```

  Se ve:

  ```
  d(b; varargin):=if(nargin==1; 2*b; b+varargin_1)
  d(5)=10
  d(5; 1)=6
  ```

- **`suma(g; x):…`**: Una **función como argumento**: se pasa su nombre, sin paréntesis (`suma(h; 3)`), y dentro se llama como cualquier otra (`g(x)`). Solo se pasa así, como argumento de una función propia.

  En la firma de un script se declara con su variable, `%bode(G(s)):`. Entonces el argumento es una **expresión de s**: `bode(H(s))` o `bode(10/(s+2))` (el nombre suelto `bode(H)` no vale). Dentro, `G(w)` es esa expresión con s = w.

  Ejemplo:

  ```
  h(x):x^2
  suma(g; x):g(x)+1
  suma(h; 3)=
  ```

  Se ve:

  ```
  h(x):=x^2
  suma(g; x):=g(x)+1
  suma(h; 3)=10
  ```

- **Variables de fuera**: Lee las variables que valen donde se la llama, no donde se definió.

  Ejemplo:

  ```
  k:2
  f(x):x*k
  f(3)=
  k:5
  f(3)=
  ```

  Se ve:

  ```
  k:=2
  f(x):=x*k
  f(3)=6
  k:=5
  f(3)=15
  ```

* Los parámetros valen lo que se les pasa (números, vectores o matrices) y ocultan a las variables del mismo nombre.
* Los nombres de la función y de sus parámetros siguen las reglas de las variables, y no pueden ser funciones del programa (`sin`, `sum`…).

## Propiedades con «.»

Se usan en cualquier fórmula: cotas, textos (`p12.x=`), actuadores y gráficas. Las medidas que leen se actualizan con el dibujo.

- **`p12.x`, `p12.y`**: Coordenadas de un punto.

- **`l3.len` (`l3.L`), `l3.ang`**: Longitud de una línea y su ángulo, en radianes.

- **`c1.r`, `c1.d`, `c1.x`, `c1.y`**: Radio, diámetro y centro de un círculo.

- **`a2.r`, `a2.x`, `a2.y`**: Radio y centro de un arco.

- **`e1.x`, `e1.y`, `e1.ra`, `e1.rb`, `e1.ang`**: Una elipse: su centro, sus semiejes (el 1 es el del punto a y el 2 lo da la distancia de b al eje 1; no siempre el 1 es el mayor) y el ángulo del eje 1, en radianes. También valen sobre una elipse que llega a una función propia (`k.ra`) o es miembro de un grupo (`k_i.rb`).

- **`e1.sweep`**: Un arco elíptico: lo que barre de su inicio a su fin en sentido antihorario, como ángulo paramétrico de la elipse (una elipse completa no lo tiene).

- **`k1.L` (`k1.len`), `k1.area`**: Perímetro de un grupo de contorno (la suma de sus elementos) y su área, que solo existe si los elementos forman una cadena cerrada.

- **`g1.n`, `g1.w`, `g1.h`, `g1.xmin`, `g1.xmax`, `g1.ymin`, `g1.ymax`**: Un grupo: cuántos objetos tiene y su caja envolvente (ancho, alto y extremos).

- **`ini.x`, `Brida.L`, `p_(fin).y`**: **Por su nombre**: un punto, una línea, un círculo, un arco, una elipse, un spline, un grupo o un contorno se llama en las fórmulas por el nombre que le pones en **Propiedades → Nombre**, igual que por su id (`ini.x` es `p12.x`). También llega por su nombre a una función propia (`f(ini)`, `typeof(Brida)`).

  - **Forma del nombre.** Lleva letras y números, empieza con una letra y puede llevar un subíndice (`iso_1`, `p_(ini)`).
  - **Qué no puede ser.** No puede parecer un id (`p12`), ni repetirse, ni ser una cota, una variable o función de texto o una palabra reservada. Al revés también: definir una variable o función con el nombre de un elemento da ⚠, y dice de qué elemento es ya el nombre. Nada comparte nombre.
  - **Renombrar.** Al cambiar el nombre de un elemento, las fórmulas que lo usaban se actualizan (cotas, textos, actuadores y gráficas). Los programas con `%` no se cambian solos y la app avisa. Las variables locales y los parámetros de un programa no cuentan.
  - **Otros nombres.** Un grupo o contorno con un nombre de otra forma (`Vista frontal`) solo lo usa el árbol.
  - **Ejecución manual.** Cada «Ejecución manual» nombra su grupo con la función que llama y un número (`ort2iso_1`, `ort2iso_2`; `script_1` si dibuja directo).
  - **Copias.** Una copia (pegar, espejo, matrices) es un objeto nuevo: no hereda el nombre y se ve por su id.
  - **Duplicados.** Si dos elementos acaban con el mismo nombre (solo editando el archivo a mano), ninguno se puede llamar por él.

## Fuente y formato del texto

- **Fuente**: Se elige al crear el texto o en sus propiedades (doble toque sobre el texto): sistema, Helvetica/Arial, Times/Georgia, Courier/Menlo, Verdana, Palatino, Optima, Futura, American Typewriter y tres manuscritas. Si el dispositivo no tiene una, se usa una genérica parecida.

- **Propiedades**: Todo lo del texto se cambia con **doble toque** sobre él: contenido, color, fuente, altura, ángulo, alineación con una línea, *Legible* y punto de inserción. Si hay otros textos seleccionados, el cambio (salvo el contenido) se aplica también a ellos, y la altura, el ángulo, la fuente, *Legible* y el punto de inserción quedan para los textos nuevos.

- **Punto de inserción**: Es un punto real: se puede acotar, fijar o relacionar. Se elige su lugar en la caja del texto.

- **Ángulo y altura**: Gira y escala el texto. **Alinear con** lo alinea con una línea (el ángulo pasa a ser un desfase); «Ninguna» lo suelta y conserva la orientación.

- ***Legible***: Gira 180° el texto que quedaría boca abajo.

- **Renombrar variable**: En las **propiedades de un texto** que define variables, la fila **Renombrar variable** cambia el nombre de una de ellas **en todo el dibujo a la vez**: sus definiciones y usos en los textos y scripts, las fórmulas de las cotas, los actuadores y las gráficas. Hacerlo texto por texto no se puede, porque cada paso deja un texto con un nombre que ya no existe y se rechaza. Es una sola operación (deshacer la revierte entera). Entiende los índices (`v_(2)`, `T_(k)`) y las asignaciones múltiples; no cambia el parámetro de una función (`g(l1):…`) ni lo que un script crea dentro de su función, y avisa de esos programas. Por ahora solo variables, no funciones.

- **Mostrar solo el resultado**: Dibuja cada salida `expr=` solo como su valor, sin la fórmula: un número, una tabla o un mensaje. También vale para `x:expr=`: se dibuja el valor y no la definición (`k:3*2=` se ve «6»). Una definición sin `=` se dibuja igual.

  - **Cadenas.** Si el resultado es una cadena o un vector de cadenas, sale como texto normal, una línea por cadena y con sus espacios, en la fuente del texto. Sirve para una consola o un tablero.
  - **Código.** Un vector de cadenas que empieza y termina con `` "```" `` se dibuja como un bloque de código, en la fuente elegida o monoespaciada si no se eligió ninguna.

- **Color y fondo**: Las mismas muestras sirven para la fuente o para el fondo: se elige con **Color de fuente** o **Color de fondo**. El fondo pinta la caja del texto (con un pequeño margen) y tapa lo que quede debajo; en el fondo, *Auto* es el color del papel y **Sin fondo** lo quita. Se ve en el dibujo y en el SVG; el DXF no lo lleva.

## Dibujos anteriores a la v2.0

Al abrirlos, la sintaxis vieja pasa a la nueva una sola vez, con un aviso.

- **`x{=v}`**: Definición: pasa a fórmula con asignación. Ejemplo: `A{=b*h}`. Queda: `$A:b*h$`.

- **`[=e]`**: Salida: pasa a fórmula con **=** al final. Ejemplo: `[=A]`. Queda: `$A=$`.

- **Fórmula vieja**: Lo que ahora se leería como asignación o salida queda como literal. Ejemplo: `$$a:b$$`. Queda: `` $$`a:b`$$ ``.

---

[← 6. Cotas](06-cotas.md) · [Índice](README.md) · [8. Splines y trazados (levas y trayectorias) →](08-splines-y-trazados.md)
