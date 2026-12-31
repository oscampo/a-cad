# Funciones y operadores

Todo lo que acepta una fórmula, en las cotas, los textos (`x:…` y `expr=`), los actuadores y las gráficas. Cada ejemplo muestra lo que da; todos se comprueban con el motor de la app en las pruebas automáticas (`test/funcref.test.mjs`). Cómo se usan las fórmulas, las variables y el orden de lectura se explica en [6. Cotas](06-cotas.md) y [7. Texto y cálculo](07-texto-y-calculo.md).

[Índice](README.md) · [7. Texto y cálculo](07-texto-y-calculo.md)

---

## Operadores

Sirven en cotas, textos (`x:…` y `expr=`), actuadores y gráficas.

- **`+ - * /`**: Suma, resta, multiplicación y división. También se escribe `÷` para dividir. Entre dos vectores, `·` calcula el producto punto (`dot`) y `×` el producto cruz (`cross`); ver más abajo. Ejemplo: `2+3*4`. Da: `14`.

- **`^` (`**`)**: Potencia: `a^b` es a elevado a b. Ejemplo: `2^10`. Da: `1024`.

- **Implícita**: Un número seguido de un paréntesis, de π o de un nombre se multiplica por él, sin escribir el signo. Ejemplo: `3(4+1)`. Da: `15`.

- **`√`**: Raíz cuadrada de lo que sigue. Ejemplo: `√16`. Da: `4`.

- **`;` y `, `**: Separan los argumentos de una función. Con punto decimal sirven las dos: `max(2.5, 3)`. Con coma decimal solo sirve `;`, porque `2,5` es el número 2,5: `max(2,5; 3)`. El indicador decimal se elige en **Configuración**. Ejemplo: `max(3; 8)`. Da: `8`.

- **`< > <= >= == !=`**: Comparan dos valores y dan 1 si se cumple, o 0 si no. También se escriben `≤ ≥ ≠`. `==` y `!=` toleran el redondeo.

  Con un vector o una matriz comparan **elemento a elemento**, contra un número o contra otra matriz del mismo tamaño. El resultado es otra matriz de 0 y 1. Por ejemplo, `[1, 5, 9] > 4` da `[0, 1, 1]`. Ejemplo: `0.1+0.2==0.3`. Da: `1`.

- **`a and b`, `a or b`, `not a`, `a xor b`**: Operadores lógicos. Un valor es verdadero si no es 0, y el resultado es 1 o 0.

  - **Vectores y matrices.** Van elemento a elemento, con otro del mismo tamaño o con un número, y dan un vector o una matriz de 0 y 1: `[1,1,0,1] xor [1,0,1,0]` da `[0, 1, 1, 1]`, y `(v > 1) and (v < 5)` marca cuáles cumplen las dos. Con un vector no hay cálculo corto (se ven los dos lados).
  - **Dibujo.** Con barra se dibujan como símbolo y se calculan igual: `\and` ∧, `\or` ∨, `\not` ¬, `\xor` ⊕. También valen `\land \lor \lnot \wedge \vee \neg \oplus` y los caracteres `∧ ∨ ¬ ⊕`. Sin barra se dibujan como palabra.
  - **Orden.** Primero la comparación, luego `not`, `and` y al final `or` y `xor`.
  - **Cálculo corto.** `and` y `or` no calculan el segundo lado si el primero ya decide el resultado, como la rama que `if` no elige. Por eso `n > 0 and f(n-1) > 0` puede llamarse a sí misma.
  - **Palabras reservadas.** No se pueden usar como nombres.

  Ejemplo: `2>1 and not 3<2`. Da: `1`.

- **`if(c; a; b)` (`si`)**: Si la condición `c` no es 0, da `a`; si es 0, da `b`. Solo calcula la rama elegida, así que la otra no produce errores (en el ejemplo, `1/0`). Ejemplo: `if(0==0; 0; 1/0)`. Da: `0`.

- **`if(v>2; a; b)`**: Con una condición que es un vector o una matriz, elige **elemento a elemento** y da un vector del mismo tamaño. Cada rama es un número o un vector de ese tamaño. Una rama solo se calcula si algún elemento la elige.

  Así una función propia con `if` puede recibir una columna: `s(h):if(h>3000; 0.3; 20)` y después `s(S_(:,2))`. Ejemplo: `if([1,5,3]>2; 10; 20)`. Da: `[20, 10, 10]`.

- **`a ≈ b` (`a ~~ b`)**: Casi igual: da 1 si |a − b| ≤ tolerancia × máx(1, |a|, |b|), y 0 si no. La tolerancia vale 1e-12 por defecto y se cambia en **Configuración**. Sirve para comparar resultados con redondeo; `==` sigue siendo la igualdad de la app.

  Con la misma tolerancia, un resultado sin unidades (o cada elemento de un vector o una matriz) que no es 0 y cumple |x| ≤ tolerancia se muestra como `≈0`. Es ruido de redondeo, no un cero exacto. Ejemplo: `0.1+0.2 ~~ 0.3`. Da: `1`.

## Constantes

- **`π` (`pi`)**: La constante π, 3.14159… Un valor que lleva π está en radianes. Ejemplo: `π`. Da: `3.1416`.

- **`e`**: La constante e (número de Euler), 2.71828… Ejemplo: `e`. Da: `2.7183`.

## Trigonometría

Los ángulos de los **textos de cálculo y las gráficas** dependen de **Configuración → Ángulos en**:

* **Radianes** (los dibujos nuevos): `sin(π/2)` da 1.
* **Grados** (los dibujos anteriores, que no tienen la opción): `sin(30)` da 0.5. En grados, un argumento que lleva π, o que es un ángulo del dibujo (una cota angular como `A1` o `l3.ang`), va en radianes.

Las **cotas** y los actuadores siempre van en grados. En una cota angular en radianes, todo va en radianes.

- **`sin` (`sen`), `cos`, `tan`**: Seno, coseno y tangente de un ángulo. La unidad del ángulo depende de la opción del dibujo (ver arriba). Ejemplo: `sin(30)`. Da: `0.5`.

  Si el ángulo lleva π, va en radianes aunque el dibujo esté en grados. Ejemplo: `cos(π/3)`. Da: `0.5`.

- **`sec`, `csc`, `cot`**: Secante, cosecante y cotangente. El ángulo se interpreta igual que en `sin`, `cos` y `tan`. Ejemplo: `sec(60)`. Da: `2`.

- **`asin`, `acos`, `atan`**: Funciones inversas: dan el ángulo en grados, o en radianes si el dibujo está en radianes. Ejemplo: `asin(0.5)`. Da: `30`.

- **`atan2(y; x)`**: Ángulo del punto (x, y), de −180 a 180 grados. Ojo: el primer argumento es y, no x. Ejemplo: `atan2(1; -1)`. Da: `135`.

- **`sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh`**: Funciones hiperbólicas y sus inversas. No usan ángulos, así que no dependen de grados o radianes. Ejemplo: `cosh(0)`. Da: `1`.

- **`deg(x)`**: Convierte x de radianes a grados. Ejemplo: `deg(π)`. Da: `180`.

- **`rad(x)`**: Convierte x de grados a radianes. Ejemplo: `rad(180)`. Da: `3.1416`.

- **`sind`, `cosd`, `tand`**: Como `sin`, `cos` y `tan`, pero el ángulo siempre va en grados, sea cual sea el modo del dibujo. Ejemplo: `sind(30)`. Da: `0.5`.

- **`asind`, `acosd`, `atand`**: Funciones inversas cuyo resultado siempre está en grados. Ejemplo: `atand(1)`. Da: `45`.

## Raíces, potencias y logaritmos

- **`sqrt` (`raiz`, `√`)**: Raíz cuadrada. Ejemplo: `sqrt(2)`. Da: `1.4142`.

- **`exp`**: La constante e elevada a x. Ejemplo: `exp(1)`. Da: `2.7183`.

- **`ln`**: Logaritmo natural (base e). Ejemplo: `ln(e^2)`. Da: `2`.

- **`log` (`log10`)**: Logaritmo en base 10. Ejemplo: `log(1000)`. Da: `3`.

- **`abs`**: Valor absoluto. Ejemplo: `abs(-7)`. Da: `7`.

- **`sign` (`signo`)**: Signo del número: da −1 si es negativo, 0 si es 0 y 1 si es positivo. Ejemplo: `sign(-3)`. Da: `-1`.

- **`hypot(a; b; …)`**: Raíz cuadrada de la suma de los cuadrados de los argumentos: la longitud de un vector con esas componentes. Ejemplo: `hypot(3; 4)`. Da: `5`.

- **`nthroot(x; n)`**: Raíz n-ésima real de x. Con x negativo y n impar da un número negativo, mientras que x^(1/n) daría un complejo. Con unidades: nthroot(27'm^3; 3) = 3 m. Ejemplo: `nthroot(-27; 3)`. Da: `-3`.

- **`log2`**: Logaritmo en base 2. Ejemplo: `log2(8)`. Da: `3`.

## Redondeo, mínimos y máximos

- **`round(x; n)` (`redondear`)**: Redondea x a `n` decimales (a un entero si omites n). Un valor justo en la mitad se aleja del cero. Ejemplo: `round(2.675; 2)`. Da: `2.68`.

- **`floor` (`piso`)**: El mayor entero menor o igual que x (redondea hacia abajo). Ejemplo: `floor(-2.5)`. Da: `-3`.

- **`ceil` (`techo`)**: El menor entero mayor o igual que x (redondea hacia arriba). Ejemplo: `ceil(2.1)`. Da: `3`.

- **`trunc`**: Quita los decimales: redondea hacia el cero. Ejemplo: `trunc(-2.7)`. Da: `-2`.

- **`mod(a; b)`**: Resto de dividir a entre b. El resultado lleva el signo de b. Ejemplo: `mod(-7; 3)`. Da: `2`.

- **`min(a; b; …)`, `max(a; b; …)`**: El menor y el mayor de varios valores. Ejemplo: `min(4; 1; 9)`. Da: `1`.

- **`clamp(x; mín; máx)`**: Limita x al intervalo de mín a máx: da mín si x es menor, máx si x es mayor, y x si está entre los dos. Ejemplo: `clamp(15; 0; 10)`. Da: `10`.

- **`fix`**: Quita los decimales, igual que `trunc`. Ejemplo: `fix(-2.7)`. Da: `-2`.

- **`rem(a; b)`**: Resto de dividir a entre b. El resultado lleva el signo de a (`mod` lleva el de b). Ejemplo: `rem(-7; 3)`. Da: `-1`.

- **`gcd(a; b)`, `lcm(a; b)`**: Máximo común divisor y mínimo común múltiplo de dos enteros. Ejemplo: `gcd(12; 18)+lcm(4; 6)`. Da: `18`.

- **`factorial(n)`**: El factorial n! = 1·2·…·n, para n entero de 0 a 170. Ejemplo: `factorial(5)`. Da: `120`.

- **`gamma(x)`**: La función Gamma de Euler, Γ(x): el factorial para números reales. En los enteros vale (x−1)!, y `gamma(1/2)` es √π. Sirve para x real, también negativo no entero; no existe en 0 ni en los enteros negativos y da error pasando de 171. Con un vector o una matriz, elemento a elemento. `gamma(…)` con paréntesis es siempre la función; la letra γ sola (`gamma`, `γ`) sigue siendo una variable. Ejemplo: `gamma(5)`. Da: `24`.

- **`n!`**: El factorial con su notación habitual: `5!`, `(n+1)!`, `x^n/n!`. Se aplica antes que la potencia (`3!^2` es 36). `!=` sigue siendo «distinto de». Ejemplo: `4!`. Da: `24`.

- **`nchoosek(n; k)`**: Combinaciones de n elementos tomados de k en k. Ejemplo: `nchoosek(5; 2)`. Da: `10`.

- **`time(x)`**: El reloj: los segundos (con unidad de tiempo) desde el 1 de enero de 1601 a las 0:00 UTC, como `time()` de SMath. El valor `x` no influye (`time(0)`). Con `time(0)/'day` son los días desde esa fecha; restando `109205` es la fecha serial de Excel. Cambia en cada cálculo. No es un nombre reservado: una variable propia llamada `time` gana. Ejemplo: `time(0) > 0`. Da: `1`.

- **`rand()`, `rand(n)`, `rand(n; m)`**: Números aleatorios uniformes en [0, 1).

  - `rand()` da un número.
  - `rand(n)` da una matriz de n×n.
  - `rand(n; m)` da una matriz de n×m (`rand(1; 200)` es una fila).

  La secuencia es **reproducible**: cada cálculo del dibujo empieza en la misma semilla, para que una salida y su gráfica muestren los mismos valores. Ejemplo: `size(rand(2; 3))`. Da: `[2, 3]`.

- **`randn(…)`**: Como `rand`, pero con distribución normal estándar (media 0, desviación 1). Para una media μ y una desviación s: `μ + s*randn(1; n)`. Ejemplo: `numel(randn(1; 5))`. Da: `5`.

- **`randi(imax; …)`, `randi([a, b]; …)`**: Enteros aleatorios de 1 a imax, o de a a b. Con n y m da una matriz de n×m. Ejemplo: `min(randi([4, 4]; 1; 3))`. Da: `4`.

- **`rng(semilla)`, `rng("shuffle")`**: Cambia la semilla de `rand`, `randn` y `randi` desde ese punto de la lectura. La secuencia nueva también es reproducible.

  Con `"shuffle"` la semilla cambia con cada cambio del dibujo (y con cada paso de `wfile`). Sirve para un juego o una simulación que no deba repetirse. Entre cambios la semilla se mantiene, así que la pantalla se redibuja con la misma tirada.

  El valor de `rng` es la semilla. Ejemplo: `rng(7)`. Da: `7`.

## Vectores y matrices

Se escriben entre corchetes. La coma separa los elementos de una fila, el punto y coma empieza otra fila, y los decimales llevan punto. Se usan en los textos (`A:[1,2;3,4]`, `A=`); una cota puede leer un elemento (`D1 = x_2`).

- **`[1, 2, 3]`, `[1; 2; 3]`**: Vector fila y vector columna. Ejemplo: `[1,2,3]^T`. Da: `[1; 2; 3]`.

- **`[V; M]`, `[A, b]`**: Matrices por bloques: los elementos pueden ser vectores o matrices. La coma pone los bloques lado a lado (con el mismo número de filas) y el punto y coma uno debajo del otro (con el mismo número de columnas).

  Ejemplo:

  ```
  V:[2,1]
  M:[1,3]
  F:[5;10]
  [V;M]^(-1)*F=
  ```

  Da: `[1; 3]`.

- **`a..b;n`**: Rango: `n` valores de a hasta b, ambos incluidos, en un vector columna.

  Ejemplo:

  ```
  x:0..1;5
  x=
  ```

  Da: `[0; 0.25; 0.5; 0.75; 1]`.

- **`a..paso..b`**: Rango con paso: va de a hasta b sin pasarse de b. El paso puede ser negativo.

  Ejemplo:

  ```
  x:10..-3..1
  x=
  ```

  Da: `[10; 7; 4; 1]`.

- **`x_i`, `A_(i,j)`**: Elemento de un vector o de una matriz, contando desde 1. Los índices pueden ser fórmulas: `x_(i+1)`.

  Ejemplo:

  ```
  A:[1,2;3,4]
  A_(2,1)=
  ```

  Da: `3`.

- **`A_(i,:)`, `A_(:,j)`**: `A_(i,:)` es la fila i completa y `A_(:,j)` la columna j completa.

  Ejemplo:

  ```
  A:[1,2;3,4]
  A_(:,2)=
  ```

  Da: `[2; 4]`.

- **`f(…)_(i,j)`, `[…]_(i,j)`**: El índice también va detrás de una llamada o de una matriz escrita. Da el elemento (o la fila, la columna o la parte) del resultado, sin guardarlo antes en un nombre.

  Ejemplo:

  ```
  H(x,y):[2*x, y; y, 2]
  H(3,1)_(1,1)=
  ```

  Da: `6`.

- **`^T`**: Transpuesta: cambia las filas por las columnas. Ejemplo: `[1,2;3,4]^T`. Da: `[1, 3; 2, 4]`.

- **`+ -`**: Entre matrices del mismo tamaño, o entre un número y cada elemento de una matriz. Ejemplo: `[1,2]+10`. Da: `[11, 12]`.

- **`*`**: Producto de matrices. Con un número, multiplica cada elemento. Ejemplo: `[1,2;3,4]*[5;6]`. Da: `[17; 39]`.

- **`.* ./ .^`**: Operan elemento a elemento. Ejemplo: `[1,2,3].^2`. Da: `[1, 4, 9]`.

- **Funciones de un valor**: Las funciones de un solo valor (`sqrt`, `sin`…) se aplican a cada elemento de una matriz. Ejemplo: `sqrt([4,9])`. Da: `[2, 3]`.

- **`inv(A)`, `A^(-1)`**: Matriz inversa. Avisa si la matriz es singular o no es cuadrada. Ejemplo: `inv([2,0;0,4])`. Da: `[0.5, 0; 0, 0.25]`.

- **`A^n`**: Potencia entera de una matriz cuadrada. Ejemplo: `[1,1;0,1]^3`. Da: `[1, 3; 0, 1]`.

- **`det`**: Determinante de una matriz cuadrada. Ejemplo: `det([1,2;3,4])`. Da: `-2`.

- **`trace`**: Traza: suma de la diagonal. Ejemplo: `trace([1,2;3,4])`. Da: `5`.

- **`diag`**: De un vector, la matriz diagonal; de una matriz, su diagonal. Ejemplo: `diag([1,2])`. Da: `[1, 0; 0, 2]`.

- **`eye(n)`**: Matriz identidad de n×n. Ejemplo: `eye(2)`. Da: `[1, 0; 0, 1]`.

- **`rows`, `cols`, `len`**: Número de filas, número de columnas y número total de elementos. Ejemplo: `len([1,2;3,4])`. Da: `4`.

- **`sum`, `prod`**: Suma y producto de todos los elementos. Ejemplo: `sum([1,2;3,4])`. Da: `10`.

- **`mean`, `median`**: Media y mediana. Ejemplo: `median([4,1,3,2])`. Da: `2.5`.

- **`std`, `variance`**: Desviación estándar y varianza muestrales (entre n−1). Ejemplo: `variance([2,4,4,4,5,5,7,9])`. Da: `4.5714`.

- **`norm`**: Norma euclidiana de un vector (norma de Frobenius en una matriz). Ejemplo: `norm([3,4])`. Da: `5`.

- **`min(x)`, `max(x)`**: Con un solo vector: su menor y su mayor elemento. Ejemplo: `max([4,1,9])`. Da: `9`.

- **`cumsum`, `cumprod`**: Suma y producto acumulados. Ejemplo: `cumsum([1,2,3])`. Da: `[1, 3, 6]`.

- **`dot(a; b)`**: Producto punto de dos vectores. También se escribe `a · b` (o `a ⋅ b`), en cualquier orientación salvo columna por fila (`a · bᵀ`). Ese caso es el producto exterior y da una matriz. Ejemplo: `dot([1,2,3]; [4,5,6])`. Da: `32`.

- **`cross(a; b)`**: Producto cruz de dos vectores de 3 elementos. También se escribe `a × b`. Con tres vectores, `a×b×c` y `a·b×c` son ambiguos y dan error: usa paréntesis. Ejemplo: `cross([1,0,0]; [0,1,0])`. Da: `[0, 0, 1]`.

- **`dist(p; q)`**: Distancia entre dos puntos (vectores del mismo tamaño, con sus unidades). Ejemplo: `dist([0,0]; [3,4])`. Da: `5`.

## Construir y reordenar matrices

Las funciones que reordenan conservan las unidades y los complejos.

- **`zeros(n; m)`, `ones(n; m)`**: Matriz de ceros o de unos, de n×m (de n×n si das un solo valor). Ejemplo: `zeros(2; 3)`. Da: `[0, 0, 0; 0, 0, 0]`.

- **`linspace(a; b; n)`**: n valores igualmente espaciados de a a b (100 si omites n). **Da un vector fila**, como en MATLAB.

  El rango `a..b;n`, en cambio, da un vector columna. Para obtener una columna con `linspace`, usa `linspace(a; b; n)^T`. Ejemplo: `linspace(0; 1; 5)`. Da: `[0, 0.25, 0.5, 0.75, 1]`.

- **`logspace(a; b; n)`**: n valores de 10^a a 10^b en escala logarítmica (50 si se omite n). Ejemplo: `logspace(0; 2; 3)`. Da: `[1, 10, 100]`.

- **`numel(A)`, `size(A)`**: Número de elementos (también de un vector de cadenas) y tamaño [filas, columnas]. Ejemplo: `size([1,2,3;4,5,6])`. Da: `[2, 3]`.

- **`transpose(A)`**: Transpuesta (como A^T). Ejemplo: `transpose([1,2;3,4])`. Da: `[1, 3; 2, 4]`.

- **`sort(v)`**: Ordena un vector de menor a mayor. Ejemplo: `sort([3,1,2])`. Da: `[1, 2, 3]`.

- **`flip(v)`, `fliplr(A)`, `flipud(A)`**: Invierten el orden: `flip` el de un vector, `fliplr` el de las columnas (izquierda-derecha) y `flipud` el de las filas (arriba-abajo). Ejemplo: `fliplr([1,2;3,4])`. Da: `[2, 1; 4, 3]`.

- **`repmat(A; n; m)`**: Repite A n veces hacia abajo y m veces hacia la derecha.

  Con una cadena o un vector de cadenas (una lista, sin filas ni columnas) da n·m copias en una lista: `repmat(""; 1; 24)` son 24 cadenas vacías. Ejemplo: `repmat([1,2]; 2; 2)`. Da: `[1, 2, 1, 2; 1, 2, 1, 2]`.

- **`reshape(A; n; m)`**: Los mismos elementos con forma de n×m, tomados por columnas. Ejemplo: `reshape([1,2,3,4,5,6]; 3; 2)`. Da: `[1, 4; 2, 5; 3, 6]`.

- **`horzcat(A; B; …)`, `vertcat(A; B; …)`**: Unen lado a lado (`horzcat`) y uno debajo del otro (`vertcat`), como `[A, B]` y `[A; B]`.

  Con cadenas y vectores de cadenas los unen en un solo vector de cadenas: `nm:horzcat(nm; "x")` lo agranda. Ejemplo: `vertcat([1,2]; [3,4])`. Da: `[1, 2; 3, 4]`.

- **`kron(A; B)`**: Producto de Kronecker. Ejemplo: `kron([1,2]; [1;1])`. Da: `[1, 2; 1, 2]`.

- **`any(v)`**: Da 1 si algún elemento no es 0, y 0 si todos son 0. Ejemplo: `any([0,0,3])`. Da: `1`.

- **`find(v)`**: Las posiciones (desde 1; en una matriz, por columnas) de los elementos que no son 0. Si no hay ninguno, da 0.

  Con una comparación, da qué elementos cumplen: `find(v > 100)` da las posiciones y `v_(find(v > 100))` los valores.

  También con texto: `==` y `!=` comparan elemento a elemento una matriz de texto, o de texto y números, y un texto nunca es igual a un número. `find(M == "[Vie]")` da dónde está `[Vie]`. Ejemplo: `find([4,120,7,300] > 100)`. Da: `[2, 4]`.

## Álgebra lineal

Con números reales (inv, det, linsolve y eig también con complejos). eig admite hasta 12×12.

- **`linsolve(A; b)`**: Resuelve el sistema A·x = b y da x. Si A no es cuadrada, lo resuelve por mínimos cuadrados. Ejemplo: `linsolve([2,1;1,3]; [3;5])`. Da: `[0.8; 1.4]`.

- **`rank(A)`**: Rango. Ejemplo: `rank([1,2;2,4])`. Da: `1`.

- **`cond(A)`**: Número de condición: el cociente entre el mayor y el menor valor singular. Ejemplo: `cond([1,0;0,2])`. Da: `2`.

- **`pinv(A)`**: Pseudoinversa (vale con matrices singulares o no cuadradas). Ejemplo: `pinv([1,2;2,4])`. Da: `[0.04, 0.08; 0.08, 0.16]`.

- **`eig(A)`**: Valores propios, en una columna. Son complejos si los hay. Ejemplo: `eig([2,1;1,2])`. Da: `[1; 3]`.

  Ejemplo: `eig([0,1;-1,0])=`. Da: `[-1j; 1j]`.

## Diferencias, acumulados e integrales

- **`diff(v)`**: Diferencias entre elementos consecutivos. Ejemplo: `diff([1,4,9,16])`. Da: `[3, 5, 7]`.

- **`cummax(v)`, `cummin(v)`**: Máximo y mínimo acumulados. Ejemplo: `cummax([1,3,2,5,4])`. Da: `[1, 3, 3, 5, 5]`.

- **`mode(v)`**: El valor más repetido (con empate, el menor). Ejemplo: `mode([1,2,2,3,3])`. Da: `2`.

- **`trapz(x; y)`, `cumtrapz(x; y)`**: Integral de datos por trapecios (`trapz`) y su integral acumulada (`cumtrapz`). Con un solo vector, el paso entre datos es 1. Ejemplo: `trapz([0,1,2]; [0,1,4])`. Da: `3`.

- **`integral(expr; x; a; b)`**: Integral numérica (adaptativa) de una expresión con la variable x, entre a y b. Como en `fzero`, la variable se nombra. Con unidades: las de expr por las de x.

  También se escribe `int_0^3 x^2 dx` (se dibuja ∫). El diferencial cierra el integrando y dice la variable. Se pueden anidar: `int_0^2 int_0^x y dy dx`. Ejemplo: `integral(x^2; x; 0; 3)`. Da: `9`.

- **`sumatoria(expr; k; a; b)`, `productoria(expr; k; a; b)`**: La suma (`sumatoria`) o el producto (`productoria`) de expr con k = a, a+1, …, b. Los límites son enteros sin unidades. Una suma vacía vale 0 y un producto vacío, 1.

  - **Notación.** También se escribe `sum_(k=1)^8(k^2)` y `prod_(k=1)^n(k)`, que se dibujan Σ y Π. El sumando va entre paréntesis.
  - **Índice.** Dentro, k sirve también como índice: `sum_(i=1)^3(v_i)`. El índice puede llamarse `j`.
  - **Matrices.** Los términos pueden ser **vectores o matrices**. La suma es la de matrices y el producto, el de matrices en el orden de k (por ejemplo, la fórmula de Sylvester con `\sum` y `\prod`).

  Ejemplo: `sum_(k=1)^8(k^2)`. Da: `204`.

## Interpolación y polinomios

Un polinomio es el vector de sus coeficientes, del mayor grado al menor: [1, 0, -2] es x² − 2.

- **`interp1(xs; ys; x)`**: Interpolación lineal en una tabla: `xs` son los valores de x, `ys` los de y, y x es un número o un vector. Conserva las unidades de ys.

  Fuera de la tabla da ⚠. Con `interp1(xs; ys; x; "extrap")` extrapola con el primer o el último tramo. Ejemplo: `interp1([0,1,2]; [0,10,40]; 1.5)`. Da: `25`.

- **`interp1` con `"spline"`**: **Interpolación cúbica** (spline, como en MATLAB): una curva suave que pasa por todos los puntos de la tabla, con primera y segunda derivada continuas. Con 3 puntos es la parábola que pasa por ellos. También admite `"extrap"`.

  Para graficarla, usa un vector de x denso: `tt:0..0.01..6` y la serie `interp1(xs; ys; tt; "spline") vs tt`. Ejemplo: `interp1([0,1,2,3]; [0,1,8,27]; 1.5; "spline")`. Da: `3.375`.

- **`polyval(p; x)`**: Valor del polinomio p en x. Ejemplo: `polyval([1,0,-2]; 3)`. Da: `7`.

- **`roots(p)`**: Raíces del polinomio, en una columna. Son complejas si las hay. Los coeficientes van **del mayor grado al menor**, como en MATLAB.

  `polyroots` de SMath los toma al revés (del término independiente al mayor grado). Con un vector escrito así, usa `roots(flip(p))`. Ejemplo: `roots([1,-6,11,-6])`. Da: `[3; 2; 1]`.

  Ejemplo: `roots([1,0,1])=`. Da: `[1j; -1j]`.

- **`polyfit(x; y; n)`**: Polinomio de grado n que mejor se ajusta a los datos, por mínimos cuadrados. Ejemplo: `polyfit([0,1,2]; [1,3,5]; 1)`. Da: `[2, 1]`.

- **`conv(p; q)`**: Producto de dos polinomios. Ejemplo: `conv([1,1]; [1,-1])`. Da: `[1, 0, -1]`.

- **`polyder(p)`, `polyint(p)`**: Derivada e integral del polinomio. La integral lleva constante 0. Ejemplo: `polyder([1,2,3])`. Da: `[2, 2]`.

## Funciones propias

Se definen en un texto y se usan en las salidas, en las variables y en las cotas. Pueden llamar a otras funciones y a sí mismas.

- **`f(x):…`**: Función de un parámetro.

  Ejemplo:

  ```
  f(x):x^2+1
  f(3)=
  ```

  Da: `10`.

- **`g(a; b):…`**: Varios parámetros, separados por `;` o `,`.

  Ejemplo:

  ```
  g(a; b):a*b+1
  g(2; 5)=
  ```

  Da: `11`.

## Números complejos

`j` es la unidad imaginaria: `3+4j`. Un número también lleva el sufijo: `2.5j` o `2.5i` (la letra `i` sola sigue siendo una variable).

* **Raíces y logaritmos.** La raíz de un negativo da un complejo: `sqrt(-4)` es `2j` y `ln(-1)` es `πj`. Una base negativa con exponente no entero también da un complejo.
* **Qué admiten.** Las operaciones, las potencias, las funciones (`sin`, `exp`, `ln`, `sqrt`…), las matrices (`inv`, `det`, producto) y las unidades (una impedancia en Ω).
* **Comparar.** Con complejos solo se compara con `==` y `!=`.
* **Dónde hace falta un real.** Una cota, una gráfica o la condición de un `if` necesitan un real: `abs`, `angle`, `real` o `imag` lo dan.

- **`abs(z)`**: Módulo del número complejo. Ejemplo: `abs(3+4j)`. Da: `5`.

- **`angle(z)`**: Argumento del número complejo, en grados o en radianes según el dibujo. Ejemplo: `angle(1+1j)`. Da: `45`.

- **`real(z)`, `imag(z)`**: Parte real e imaginaria. Ejemplo: `real((1+2j)*(3-1j))`. Da: `5`.

  Ejemplo: `imag((1+2j)*(3-1j))`. Da: `5`.

- **`conj(z)`**: Conjugado: z·conj(z) = |z|². Ejemplo: `real((3+4j)*conj(3+4j))`. Da: `25`.

## Cadenas

Una cadena es un texto entre comillas: `"Cumple"`. Sirven las comillas “ ” del iPad, y `""` dentro de una cadena es una comilla.

* **Unir y comparar.** Las cadenas se unen con `+` y se comparan con `==` y `!=`.
* **Números.** `num2str` convierte un número en cadena, con su unidad.
* **Vectores de cadenas.** `["a", "b"]` es un vector de cadenas, y `v_2` es la segunda.
* **Resultado.** En el resultado se muestran entre comillas tipográficas.

Para un mensaje de verificación: `if(σ<Sy, "Cumple", "No cumple")`.

- **`num2str(x; n)`, `string(x)`**: Un número como texto, con su unidad y tal como lo muestra la app. Si das n, usa n decimales fijos. Con `num2str(x; "exacto")` da el texto que `str2num` lee de vuelta tal cual: 15 cifras, cadenas entre comillas, matrices, unidades (`5'mm`) y radianes (`'rad`). Ejemplo: `"Tensión: " + num2str(210.254'MPa)=`. Da: `“Tensión: 210.254 MPa”`.

- **`sprintf(formato; …)`**: Da una cadena con el formato dado: %d, %f, %.2f, %e, %g, %s y %%. Los números van sin unidades: divide por la unidad que quieras (`F/1'kN`). Ejemplo: `sprintf("%.1f kN"; 12.345)=`. Da: `“12.3 kN”`.

- **`str2double(s)`**: El número escrito en una cadena. Solo admite un número: `"3.25"`, `"-2e3"`. Ejemplo: `str2double("3.25")*2`. Da: `6.5`.

- **`str2num(s)`**: Calcula la cadena como una expresión, como en MATLAB. Puede ser un número, una cuenta, una matriz o una cantidad con unidades, y puede usar variables y funciones definidas **antes** en el dibujo. Si no se entiende, da ⚠ con el motivo. Para leer solo un número, usa `str2double`. Ejemplo: `str2num("2+3")*2`. Da: `10`.

- **`eval(s)`**: Ejecuta la cadena como instrucciones (como `seq`) y da el valor del último paso. Los pasos se separan con `;` y `a:2` define una variable local. Ve las variables definidas **antes**.

  - **Definiciones.** `eval("q:[1,2;3,4]")` da la matriz, pero `q` no queda definida en el dibujo. Para guardarla, usa `M:eval(s)`. Con `eval(s; 1)` las variables que asigna el texto quedan en el dibujo, como miembros de la definición que lo llamó (`test:eval("test_{b}:10"; 1)` deja `test_{b}`): valen desde ahí, también las que ya existían, y se borran si esa definición se redefine. Solo en una definición, no en una salida con `=`.
  - **Valores.** Un `=` al final pide el valor, como en un texto: `eval("q_(2,2)=")` es `q_(2,2)`.
  - **Archivos y sonido.** Puede usar `wfile`, `rfile` y `play`. `str2num`, que es solo de expresiones, no puede.

  Ejemplo: `eval("a:2; a*3")`. Da: `6`.

- **`strcat(a; b; …)`**: Une cadenas, igual que +. Ejemplo: `strcat("A"; "-"; "CAD")=`. Da: `“A-CAD”`.

- **`fieldnames(o)`**: Devuelve los nombres de los atributos de una instancia como un vector columna de textos. Escribe `o.` para elegir un atributo o método.

- **`typeof(x)`, `isa(x; "tipo")`**: `typeof` dice qué es lo que llegó a una función. Da `"number"`, `"string"`, `"strings"`, `"matrix"` o `"complex"`; un objeto del dibujo (`"point"`, `"line"`, `"circle"`, `"arc"`, `"ellipse"`, `"spline"`, `"contour"`, `"group"`); un texto (`"text"`) o una cota (`"dimension"`).

  `isa` da 1 si el valor es de ese tipo y 0 si no. Para un arco elíptico, `typeof` da `"ellipse"`, igual que para la elipse completa. Por eso pregunta primero por `"earc"`: `isa(x; "earc")` da 1 solo para un arco elíptico.

  Sirven con `varargin`: `if isa(varargin_1; "line"): …`. Ejemplo: `typeof("a")=`. Da: `“string”`.

- **`%class Nombre(a; b=0):`, `withattr(o; "a"; v)`, `append(o; "a"; v)`, `obj(…)`, `objprop(…)`, `objcheck(…)`, `objinh(…)`, `objstr(…)`**: Una **clase de valor**: `%class Pelota(p; v; g=9.81):` declara los atributos (los que llevan `=` y un valor son opcionales y van al final) y crea el constructor `Pelota(p; v)`. Debajo, con sangría, van sus **métodos** (`Pelota.update(self; dt):` y su cuerpo) y sus **atributos derivados** (`Pelota.energia:` y su cuerpo, que se calcula al crear la instancia y se lee como `o.energia`). La instancia es **inmutable** (`o0:Pelota(2; 3)`, `o0.p` vale 2, `typeof(o0)` da `"Pelota"`). Un método recibe la instancia (`self.p`) y devuelve otra: se llama `o1:o0.update(0.5)` (o `Pelota.update(o0; 0.5)`) y deja `o0` como estaba; las llamadas se encadenan (`o0.update(1).update(1).p`) y un atributo se lee también del resultado de una llamada: `Pelota.update(o0; x).p` (en una gráfica: `Pelota.update(o0; x).p vs x`). `withattr(o; "p"; 5)` da una copia con ese atributo cambiado (recalcula los derivados). `append(o; "color"; "gris")` da una copia con un atributo **nuevo** que la clase no declara (falla si ya existe: para cambiarlo, `withattr`); viaja con la instancia (`withattr`, herencia, `==`, texto de pantalla). Una clase puede no declarar atributos: `% class Caja:` y se crea con `Caja()`. Dos instancias se comparan con `==` y `!=`: la misma clase y cada atributo igual. Los atributos pueden ser números, matrices, cadenas u otras instancias (`w.q.k`). **Herencia**: `%class Dog(name; sound) extends Animal:` (la hija repite los atributos de la madre y puede agregar otros). Hereda los métodos y los atributos derivados de la madre; `d.speak()` usa `Dog.speak` si existe y, si no, `Animal.speak`; una hija llama al de la madre con `Animal.speak(self)`; `isa(d; "Animal")` es verdadero y `typeof(d)` da `"Dog"`. **Operadores**: `a+b` llama a `Clase.add(a; b)`; igual `sub` (`-`), `mul` (`*`), `div` (`/`), `pow` (`^`) y `neg` (el signo menos); con `2+f` llama a `Clase.radd(2; f)` (también `rsub`, `rmul`, `rdiv`). **Texto propio**: un método `Clase.str(self):` que da una cadena define cómo se muestra la instancia. **En una biblioteca** (alias `UV`), una clase viaja entera con sus métodos y su madre: `UV.Vec(3; 4)`, `a.modulo`, `a.add(a)`; la instancia lleva el nombre completo de su clase (`typeof(a)` da `"UV.Vec"`). `obj`, `objprop`, `objcheck`, `objinh` y `objstr` son lo que arma `%class`; no se usan directamente.

- **`list(a; b; …)`, `push(L; o)`**: Una **lista de instancias** de clases (`%class`), inmutable como ellas. `list()` es una lista vacía y `push(L; o)` da otra con `o` al final (`L` no cambia; con varias: `push(L; a; b)`).

  Se leen con `numel(L)`, `L_(i)` (también `L_(end)`) y `L_(i).atributo`. Dentro de una función, `L_(i):o` cambia una instancia (o agrega una con i = numel+1). **Vectorizado**: `L.x` es el vector columna con el atributo `x` de cada instancia (números con la misma unidad, o cadenas), así que `L.y vs L.x` se grafica; y `L.metodo(args)` llama al método en cada instancia y junta los resultados (instancias en otra lista, números en un vector columna, cadenas en un vector de cadenas). `==` compara listas elemento a elemento y `typeof(L)` da `"list"`.

  **Guardarlas**: `num2str(o; "exacto")` de una instancia o de una lista da el texto de su constructor (con los atributos agregados por `append`); se guarda con `wfile(num2str(L; "exacto"); datos)` y se recupera con `L:str2num(rfile(datos))`, con las clases definidas en el dibujo.

- **`UnknownFun(región; unidad; tipo)`**: La función incógnita de un modelo de elementos finitos, para **Exportar a ONELAB** (capítulo Archivo y exportación): lo que se busca en cada punto de una región con nombre (un relleno o un grupo), o de varias, `[Aire; Sustrato]`. La unidad se escribe con un 1, una por componente. Se define así: `u:UnknownFun(Barras; [1'mm; 1'mm])` o `v:UnknownFun(Aire; 1'V)`. El tipo es opcional: `"edge"` o `"region"`.

- **`TestFun(incógnita)`**: La función de prueba de una incógnita: la función cualquiera que multiplica cada término de la ecuación. Se define así: `w:TestFun(u)`.

- **`κ(θ)`, `γ(u; θ)`**: La curvatura de una viga y su deformación por cortante, dentro de la ecuación o de un resultado de un modelo: `M::E_{a}*I_{z}*κ(θ)'(N*m)`. `θ` es el giro de la sección y `u`, el desplazamiento. Siguen la línea, con cualquier inclinación.

- **`RegionFun([regiones]; [valores])`**: Un dato que cambia de una región a otra, por ejemplo el material: `k:RegionFun([Aire; Sustrato]; [ε_{0}; 9.8*ε_{0}])`. Lleva un valor por región.

- **`InfiniteShell(aro; R1; R2)`**: Un aro que representa todo lo que hay más allá, hasta el infinito. Es un relleno entre dos círculos con el mismo centro, de radios `R1` y `R2`: `Inf:InfiniteShell(Aro; 4'cm; 6'cm)`. Se usa como una región más.

- **`Steady(ec)`, `Harmonic(ec; f)`, `Transient(ec; [t0; t1]; dt)`, `Modes(ec; n)`, `Iterate(paso; tol; máx)`**: Cómo se resuelve la ecuación de un modelo: sin cambios en el tiempo, a una frecuencia, paso a paso en el tiempo, los primeros `n` modos propios, o repitiendo hasta que el resultado cambie menos que `tol` (para ecuaciones no lineales). Una lista de ecuaciones se resuelve junta: `Steady([E1; E2])`. Una lista de pasos, por turnos: `[Steady(E1); Steady(E2)]`.

- **`FEModel(paso; condiciones; resultados; escala; origen)`**: Junta lo que se exporta a ONELAB: `m:FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10)`. El primer dato dice cómo se resuelve la ecuación: `Steady(Ec)` o, por ejemplo, `Transient(Ec; [0; 10's]; 1's)`. La ecuación, las condiciones y los resultados son fórmulas (`c1::u(A) == 0`). Si alguna usa `x` o `y`, al final va el punto desde donde se miden: `FEModel(…; 1/10; O)`. Lo que está mal escrito da ⚠ en la fórmula que lo causa.

  `UnknownFun`, `TestFun`, `FEModel` y los demás objetos de modelos solo valen a la derecha de una definición, no dentro de otra expresión. Si tu dibujo ya tiene una clase, una función o una variable con uno de esos nombres, manda la tuya.

- **`error("mensaje")`**: Detiene el cálculo con ese mensaje. Sirve para validar lo que recibe una función: `else: error("solo se admite T, L o R")`. El mensaje sale marcado en el texto, con el nombre de la función.

- **`traces(valor; "etiqueta")`**: Da el mismo valor y deja una fila en el panel **Rastro** (el botón «Rastro» de la barra de estado) con la etiqueta y el valor. Sirve para ver valores dentro de un script o de una función sin cambiar el resultado: `y:traces(x^2; "y")`. Registra hasta 500 filas del cálculo del dibujo; en gráficas y simulaciones solo da el valor. Ejemplo: `traces(2+3; "suma")+1`. Da: `6`.

- **`upper`, `lower`, `strtrim`, `reverse`**: Pasan la cadena a mayúsculas (`upper`) o a minúsculas (`lower`), le quitan los espacios de los extremos (`strtrim`) o la invierten (`reverse`). Ejemplo: `upper("abc")=`. Da: `“ABC”`.

- **`strrep(s; viejo; nuevo)`, `replace(s; viejo; nuevo)`**: Reemplazan todas las apariciones de «viejo» por «nuevo». Ejemplo: `strrep("a-b-c"; "-"; "+")=`. Da: `“a+b+c”`.

- **`isempty(s)`**: Da 1 si la cadena está vacía, o si lo están todas las de un vector de cadenas. Un número o un vector nunca lo están. Ejemplo: `isempty("")`. Da: `1`.

- **`strsplit(s; sep)`, `strjoin(v; sep)`**: `strsplit` parte una cadena en un vector de cadenas (por espacios si no das sep). `strjoin` vuelve a unir las cadenas de un vector, con sep entre ellas. Ejemplo: `strjoin(strsplit("a,b,c"; ","); " | ")=`. Da: `“a | b | c”`.

- **`strlength(s)`**: Número de caracteres. Ejemplo: `strlength("hola")`. Da: `4`.

- **`contains`, `startsWith`, `endsWith`**: Dan 1 si la cadena contiene el patrón (`contains`), empieza con él (`startsWith`) o termina con él (`endsWith`). Ejemplo: `contains("hola mundo"; "mun")`. Da: `1`.

- **`strfind(s; patrón)`**: Las posiciones (desde 1) donde aparece el patrón. Si no aparece, da 0. Ejemplo: `strfind("abcabc"; "bc")`. Da: `[2, 5]`.

- **`strcmp(a; b)`, `strcmpi(a; b)`**: Dan 1 si las cadenas son iguales. `strcmpi` no distingue mayúsculas de minúsculas. Ejemplo: `strcmpi("Abc"; "aBC")`. Da: `1`.

- **`extractBefore`, `extractAfter`, `extractBetween`**: Dan lo que hay antes (`extractBefore`) o después (`extractAfter`) de un patrón o de una posición, o entre dos (`extractBetween`). Ejemplo: `extractAfter("x=10"; "=")=`. Da: `“10”`.

  Con dos números, `extractBetween` da lo que hay entre esas posiciones, incluidas. Ejemplo: `extractBetween("abcdef"; 2; 4)=`. Da: `“bcd”`.

## Programas

Pasos en orden y ciclos dentro de una fórmula.

* **Variables locales.** Dentro, `s:valor` asigna una variable **local**: vale solo en esa fórmula, no crea variables del documento ni cambia las de afuera.
* **Escritura.** Se pueden escribir en varias líneas, con sangría, y se dibujan como se escribieron.
* **Tope.** Un ciclo tiene un tope de 100 000 vueltas y 1,5 s. Si lo pasa, avisa en vez de congelar la app.

- **`seq(a; b; …; r)`**: Hace los pasos en orden y da el valor del último. Ejemplo: `seq(a:2; b:a^2; a+b)`. Da: `6`.

- **`for(i; inicio..fin; cuerpo)`**: Repite el cuerpo con i = inicio, inicio+1, … hasta fin. Si fin &lt; inicio, no lo repite ninguna vez. Da lo que dio la última vuelta (0 si no hubo ninguna).

  - **Con paso.** Usa `inicio..paso..fin`, por ejemplo `0..0.1..1`. Con paso negativo baja: `10..-1..1`.
  - **Con un vector.** En lugar del rango, i toma cada elemento.
  - **Variables.** Es una pieza de una expresión: lo que asigna dentro es local a ella y no crea variables del dibujo. Para sacarlo, entrégalo con `seq(…; resultado)` (`a:seq(for(i; 2..n; a_i:A_(i,i-1)); a)`) o escribe un bloque `%` con `for i in …:`.

  Ejemplo:

  ```
  suma2(n):seq(s:0; for(i; 1..n; s:s+i^2); s)
  suma2(10)=
  ```

  Da: `385`.

- **`while(condición; cuerpo)`**: Repite el cuerpo mientras la condición se cumpla. Para varios pasos en el cuerpo, usa `seq(…)`. Ejemplo: `seq(k:0; while(k^2<50; k:k+1); k)`. Da: `8`.

- **`break()`, `continue()`**: Dentro de un `for` o un `while`, `break()` sale del ciclo y `continue()` pasa a la vuelta siguiente. En un script se escriben solos en su línea: `break`, `continue`. Ejemplo: `seq(s:0; for(i; 1..10; seq(if(i > 3; break(); 0); s:s + i)); s)`. Da: `6`.

- **`return(x)`**: Termina la función (o el script) con el valor x, sin seguir. En un script, se escribe `return x`. Ejemplo: `seq(return(5); 7)`. Da: `5`.

- **`v_i:valor`, `A_(i,j):valor`, `A_(2..3,1):valor`, `A_(:,2):[…]`**: Asigna un elemento, o un rango de filas y columnas, de un vector o de una matriz dentro de un programa. Trabaja sobre una copia local: la variable del documento no cambia afuera. Vale también con cadenas y con celdas de distinto tipo. Dentro del índice, `:` es todo y `end` es el último.

  - **Valor.** Un valor para todas las celdas del rango, o uno de la misma forma (un vector sirve en una fila o una columna).
  - **Crecer.** Un índice más allá del final agranda la matriz: `A_(end+1,1):x` agrega una fila. Las celdas nuevas valen 0, o son cadenas vacías en un vector de cadenas (o si el dibujo lo pide con la casilla del editor de matrices). Sirve para armar un vector en un `for`: si la variable no existía o tiene un solo elemento, crece como columna.
  - **Texto.** Un texto en una matriz numérica la deja con celdas de distinto tipo.
  - **Unidades.** Un destino numérico con unidades no recibe otra magnitud. Un vector de ceros sin unidades toma la del primer valor.

  Ejemplo: `seq(p:[1,2,3]; p_2:7; sum(p))`. Da: `11`.

## Dibujar desde un script

Un texto de cálculo puede **dibujar**. `point`, `line` y `circle` crean puntos, líneas y círculos, y cada una devuelve el **nombre** de lo que crea (una cadena). Con ese nombre, las demás funciones se refieren a ello.

* **Quién manda.** Lo generado lo gobierna el script. Sus puntos son fijos y se actualizan solos cuando cambian las variables que el script lee. Puedes ponerles cotas y relaciones, pero no moverlos, recortarlos ni borrarlos a mano. Para cambiarlos, cambia la llamada, o pasa el texto a **Ejecución manual**.
* **Nombres.** Un nombre es local al texto que dibuja. Desde otro texto se usa la **variable** que lo guarda, sin comillas: `s1:line(p5, pto2)`. En un spline y entre comillas, el nombre sigue siendo local al texto.
* **Ejecución manual.** Es una casilla en las propiedades de **cualquier** texto, y funciona como un **interruptor de la ejecución automática**: marcada, el texto no se ejecuta solo (no calcula ni define nada), lo que sirve para tener dos versiones de lo mismo, como dos `ec1::…`, y dejar activa la que quieres. El texto queda en un marco con un botón ▶. Si **dibuja**, solo dibuja al pulsarlo (con el ▶ **hueco**). Si **solo calcula o define**, pulsar ▶ lo **deja ejecutado**: el ▶ pasa a ir **relleno** y el marco, continuo, y lo que el texto define y calcula vale en todo el archivo (las gráficas y los resultados que dependen de él se recalculan y se guarda con el archivo). Otro texto manual que defina los mismos nombres, como la otra `ec1::…`, deja de valer. Desmarcar o volver a marcar la casilla lo reinicia. Lo dibujado es **libre**: elementos normales, en un grupo nuevo, sin ligas con el script. Se pueden mover, borrar y restringir, y no se regeneran. Cada pulsación suma otro grupo, no reemplaza al anterior. Al marcar la casilla, lo que el texto ya dibujaba en vivo se libera tal cual, con sus cotas y restricciones.
* **Funciones propias.** Una función tuya también puede dibujar. Se llama asignando el resultado: `r:f(x)` (un enunciado con «=» solo muestra y no dibuja). `r` es lo que la función devuelve, y lo que crea por dentro se lee como `r.pa`, `r.pb`…, con el nombre de su variable local. `r.pa` es el punto y `r.pa.x` su coordenada. También sirve como argumento: `line(r.pa; q)`. Los números locales (`w`) no salen: siguen siendo locales.
* **Puntos tuyos.** Un punto del dibujo (`p5`) o uno generado se pasa como argumento, y dentro la función lee `p.x` y `p.y`. También sirve como extremo de una línea, de un arco o de un spline, o como centro de un círculo: `line(p5; pto2)`. Si lo mueves, lo que se dibuja lo sigue (con un arco, sus dos extremos deben seguir a la misma distancia del centro).
* **Propiedades.** La variable que guarda lo que dibujas tiene las mismas propiedades que los elementos del dibujo: `p.x`, `p.y` en un punto; `l.L` (o `l.len`) y `l.ang` en una línea; `c.r`, `c.d`, `c.x`, `c.y` en un círculo; `r`, `x`, `y` en un arco. Se calculan de lo que pidió el script (no se leen del dibujo) y valen más abajo en el orden de lectura. Si una variable se llama como un elemento del dibujo (`p1`), manda la variable.
* **Cotas.** Una cota entre dos cosas generadas pasa a ser de referencia. Si el texto lee una cota de referencia que mide lo que él mismo dibuja, hay un lazo: la app avisa y deja lo generado como estaba.
* **Quitar.** Si quitas una llamada, lo que dibujaba desaparece.
* **Identificar.** Al seleccionar algo generado, la barra de estado dice de qué texto viene (tócala para verlo) y el texto se resalta.

Como siempre en el orden de lectura, el script va arriba o a la izquierda de lo que lo lee.

- **`point(x; y)`, `point("A"; x; y)`**: Crea un punto en (x, y), en unidades del dibujo, y devuelve su nombre. El punto es fijo.

  - **Sin etiqueta.** El punto se llama como la variable a la que lo asignas: `a:point(10; 5)` es el punto «a». Si un enunciado crea varios (un `for`, una función), el primero lleva ese nombre y los demás «a#2», «a#3»…
  - **Con etiqueta.** El nombre es el que escribes.
  - **Ámbito.** El nombre es local al texto.

  Ejemplo:

  ```
  a:point(10; 5)
  a=
  ```

  Da: `“a”`.

- **`line(a; b)`, `line(a; b; "eje")`**: Una línea entre dos puntos ya creados con `point`, dados por su nombre o por la variable que lo guarda. El tipo de línea es opcional ("eje", "oculta"…); sin él, la línea es continua. El mismo texto también puede llevar un grosor (`fino`, `normal`, `grueso`) y un color (`#rrggbb`), en cualquier orden: `"continua fino"`, `"eje #dc2626"`. Vale igual para `circle`, `arc`, `ellipse`, `earc` y `spline`. Ejemplo: `line("A"; "B")=`. Da: `“A-B”`.

- **`circle(c; r)`, `circle(c; r; "oculta")`**: Un círculo con centro en el punto c (creado con `point`) y radio r. El tipo de línea es opcional. Ejemplo: `circle("A"; 4)=`. Da: `“o(A)”`.

- **`arc(c; a; b)`**: Un arco con centro en el punto c y extremos a y b (creados con `point`), de a a b en sentido antihorario. a y b deben estar a la misma distancia de c, que es el radio. El tipo de línea es opcional. Ejemplo: `arc("O"; "A"; "B")=`. Da: `“arc(O,A-B)”`.

- **`ellipse(c; a; b)`**: Una elipse de centro c. El punto a es el extremo del eje 1 y el punto b está en el eje 2 (su distancia al eje 1 es el semieje menor). Los tres son puntos creados con `point`. El tipo de línea es opcional. Ejemplo: `ellipse("C"; "A"; "B")=`. Da: `“ellipse(C,A,B)”`.

- **`earc(c; a; b; p1; p2)`**: El arco elíptico de esa elipse que va de p1 a p2 en sentido antihorario. p1 y p2 deben estar sobre la elipse; si no, la app avisa. El tipo de línea es opcional. Ejemplo: `earc("C"; "A"; "B"; "P"; "Q")=`. Da: `“earc(C,A,B,P,Q)”`.

- **`spline(["A", "B", "C"])`**: Un spline por los puntos nombrados (al menos 2), creados con `point`. Un segundo texto, "cerrado", lo cierra (al menos 3 puntos); otro texto da el tipo de línea: `spline(["A", "B", "C"]; "cerrado"; "eje")`. Ejemplo: `spline(["A", "B", "C"])=`. Da: `“spline(A,B,C)”`.

- **`contour(l1; a1; l2)`**: Agrupa como un **contorno** los elementos que se dan: variables que guardan una línea, un arco, una elipse o un spline dibujados por el script (al menos 2). Un texto suelto es el nombre del grupo: `k:contour(ab; bc; cd; da; "perfil")`. Se asigna como las demás funciones: `k:contour(…)`.

  - **Por elementos.** Se define por los **elementos** y no por los puntos, porque entre dos puntos pueden pasar varios elementos (una línea y un arco) y un mismo punto puede estar en más de un contorno.
  - **Generado.** El grupo es generado como lo que agrupa. Si cambias los elementos de la llamada, cambian sus miembros. Si quitas la llamada, el grupo se disuelve y sus elementos quedan sueltos.
  - **Avisos.** Si un elemento no se dibujó, o ya está en otro grupo, la app avisa.

  Ejemplo:

  ```
  ab:line("A"; "B")
  bc:line("B"; "C")
  contour(ab; bc)=
  ```

  Da: `“contour(2)”`.

  Un rectángulo que depende de w y h: cámbialos y se redibuja.

  Ejemplo:

  ```
  w:40
  h:30
  p1:point(0; 0)
  p2:point(w; 0)
  p3:point(w; h)
  p4:point(0; h)
  s1:line(p1; p2)
  s2:line(p2; p3)
  s3:line(p3; p4)
  s4:line(p4; p1)=
  ```

  Da: `“p4-p1”`.

## Ecuaciones

Se resuelven numéricamente (Levenberg-Marquardt): desde un valor inicial se busca el valor que cumple la ecuación. Con varias raíces da la más cercana al valor inicial. Si no encuentra una, avisa.

`fzero` resuelve una ecuación dentro de cualquier fórmula. `solve` resuelve un sistema y va sola en una línea de un texto terminada en `=`. Sus reglas completas, con las metas sobre el dibujo, están en [Orden de lectura](07-texto-y-calculo.md#orden-de-lectura) en Texto y cálculo.

- **`fzero(ecuación; x; inicial)`**: El valor de x que cumple la ecuación. La ecuación se escribe con `==` (`x^2 == 2`) o como una expresión que vale 0 (`x^2-2`). El valor inicial lleva las unidades de x; si lo omites, usa el valor de x en ese punto, o 1. Ejemplo: `fzero(x^2 == 2; x; 1)`. Da: `1.4142`.

  Con unidades: la fuerza que da un momento de 30 kN·m con un brazo de 2 m (en kN). Ejemplo: `fzero(F*2'm == 30'kN*'m; F; 1'kN)/(1'kN)`. Da: `15`.

- **`ode(derivadas; t; [estados]; [iniciales]; a; b)`**: Resuelve un sistema de **ecuaciones diferenciales** y′ = f(t, y) entre a y b. Es numérico, de paso adaptativo y con tolerancia relativa 10⁻⁶. Por ahora todos los valores son números reales sin unidades.

  Argumentos, en este orden:

  - **derivadas.** Un vector con una expresión por estado, en el mismo orden que *estados*: `[v; -x]`. Con un solo estado basta una expresión. Se escriben con la variable independiente y los nombres de los estados, como en `fzero`, y pueden usar las variables y las funciones del dibujo. Cada una debe dar un número finito.
  - **t.** El nombre de la variable independiente (por ejemplo, el tiempo), no un valor. Debe ser distinto de los nombres de los estados.
  - **estados.** El nombre del estado, o un vector con los nombres de todos: `[x; v]`. Son las incógnitas.
  - **iniciales.** El valor de cada estado en t = a: un número, o un vector del mismo tamaño y en el mismo orden que *estados*.
  - **a y b.** Los extremos del intervalo, con a menor que b. La integración empieza en a con los valores iniciales.

  La salida es una matriz con una fila `[t, y₁, y₂, …]` por instante: la primera columna es t y las demás son los estados, en su orden. Por defecto tiene 201 filas (200 tramos iguales).

  Una ecuación de orden mayor se escribe como sistema: `x″ = −x` son los estados `[x; v]` con las derivadas `[v; -x]`. Ejemplo: `ode(-y; t; y; 1; 0; 1; 2)`. Da: `[0, 1; 0.5, 0.6065; 1, 0.3679]`.

- **`ode(…; n)`, `ode(…; n; parada)`**: Dos argumentos opcionales que van después de b:

  - **n.** El número de tramos iguales de la salida, un entero de 1 a 100000. La salida tiene n + 1 filas. Si lo omites, n vale 200.
  - **parada.** Una condición con t y los estados, como `h<=0`. La integración termina en el primer instante en que se cumple, y la última fila de la salida es ese instante. Para dar *parada* hay que dar antes n.

  Si la derivada no se puede calcular en un punto (por ejemplo, fuera de una tabla), el paso se achica. Si no hay forma de seguir, avisa en qué t.

  Las filas se grafican como columnas: `S_(:,2) vs S_(:,1)`.

- **`odesolve([ecuaciones]; [condiciones]; [y(t); …]; a; b)`**: Lo mismo que `ode`, con las ecuaciones **escritas como en el papel**. Por ahora todos los valores son números reales sin unidades. Tarda casi lo mismo que `ode`, que sigue siendo la forma explícita.

  Argumentos, en este orden:

  - **ecuaciones.** Un vector con una ecuación por función desconocida: `[x''(t) == -x(t)]`. Cada una lleva un solo `==`. La derivada lleva la prima **antes** del paréntesis: `v'(t)`, y `x''(t)` es la segunda derivada. Es lo mismo que `deriv(v(t), t)`, `deriv(x(t), t, 2)` y `deriv(deriv(x(t), t), t)`. La prima **después** del paréntesis es una unidad: `x(t)'m` es x(t) en metros. Una ecuación puede mezclar las derivadas de varias funciones: son lineales en ellas y se despejan numéricamente en cada paso, así que valen tus funciones y tablas.
  - **condiciones.** Un vector con las condiciones iniciales: `[x(0) == 1; x'(0) == 0]`. Cada una se escribe `y(a) == valor`, o `y'(a) == valor` para una derivada. Todas son en el instante donde empieza el intervalo (a). Hace falta una por cada estado: una ecuación de primer orden necesita el valor de la función, y una de segundo orden necesita también el de su derivada.
  - **incógnitas** (opcional). Las funciones desconocidas, cada una con su variable: `[h(t); v(t)]`. Todas llevan la misma variable, con un nombre distinto del de las funciones. La salida lleva **solo esas incógnitas y en el orden que das**: `[t, h, v]`. También puedes pedir sus derivadas: `[r(t); θ(t); r'(t); θ'(t)]` da `[t, r, θ, r', θ']`. Si no la das, `odesolve(ecuaciones; condiciones; a; b)`, se deducen de las ecuaciones: son los `nombre(variable)` cuyo nombre no existe en el dibujo, en el orden en que aparecen.
  - **a y b.** Los extremos del intervalo, con a menor que b.

  Después de b puedes dar, como en `ode`, el número de tramos n y una condición de parada con las incógnitas (`h(t)<=0`). La salida es una matriz con una fila por instante: `[t, incógnitas…]`. Con la lista de incógnitas, solo las que pediste, en tu orden: `[r(t); θ(t)]` da `[t, r, θ]`. Sin la lista, todos los estados, en el orden en que aparecen las funciones: `[t, r, r', θ, θ']`.

  Una ecuación de orden mayor pasa sola a primer orden (con sus derivadas como estados): `x''(t) == -x(t)` da `[t, x, x']` sin la lista y `[t, x]` con `[x(t)]`.

  Una ecuación o una condición puede ser el **nombre de una fórmula** definida antes. Con `Ec1::m*v'(t) == …` y `C1::h(0) == h_{0}`, vale `odesolve([Ec1; Ec2]; [C1; C2]; …)`. Se pueden mezclar con las escritas ahí. Ejemplo: `odesolve([y'(t) == -y(t)]; [y(0)==1]; [y(t)]; 0; 1; 2)`. Da: `[0, 1; 0.5, 0.6065; 1, 0.3679]`.

- **`solve(ec1; ec2; x; y)=`**: Resuelve un sistema. Las expresiones con `==` son las ecuaciones y los nombres sueltos son las incógnitas (al menos tantas ecuaciones como incógnitas). Cada incógnita se define antes con su valor inicial, que fija su unidad.

  La salida muestra la solución y, desde esa línea, cada incógnita vale su solución. Si no la encuentra, da ⚠: prueba otros valores iniciales.

  Ejemplo:

  ```
  x:1
  y:1
  solve(x+y==10; x-y==2; x; y)=
  x*y=
  ```

  Da: `24`.

  Un sistema no lineal: dos números con producto 12 y suma 7. Con otros valores iniciales puede dar la otra solución (a = 3, b = 4).

  Ejemplo:

  ```
  a:2
  b:2
  solve(a*b==12; a+b==7; a; b)=
  a=
  ```

  Da: `4`.

  Con unidades: una fuerza por un brazo dan 30 kN·m, y la fuerza es 3 kN por cada metro del brazo.

  Ejemplo:

  ```
  F:1'kN
  L:1'm
  solve(F*L==30'kN*'m; F==3*L*'kN/'m; F; L)=
  L/(1'm)=
  ```

  Da: `3.162`.

- **`solve([ec1; ec2], [x; y])=`**: Lo mismo con dos vectores columna, uno con las ecuaciones y otro con las incógnitas. Sirve para un sistema grande que no cabe en una línea. La salida es un vector `[x=…; y=…]`. Con coma decimal: `solve([ec1 | ec2]; [x | y])=`.

  Ejemplo:

  ```
  x:1
  y:1
  solve([x+y==3; x-y==1], [x; y])=
  x=
  ```

  Da: `2`.

## Cálculo simbólico

Una línea que termina en `==` se calcula de forma **simbólica** y se dibuja con **≡**: el resultado es una fórmula, no un número. `=` sigue dando el número, con los valores de ese punto.

* **Variables.** Las variables que ya tienen valor siguen como símbolos (`a*x^2` da `a·x²`), así que el resultado vale aunque cambien.
* **Comprobación.** Antes de mostrarse, cada resultado se **comprueba con números** en varios puntos. Si no coincide con la expresión, sale ⚠ en vez de un resultado dudoso.
* **Motor.** El motor (Compute Engine) se descarga la primera vez que se usa (unos 2 MB; mientras llega, la salida muestra «…»). Después funciona sin conexión.
* **Ángulos.** Con «Ángulos en grados», sin, cos y tan reciben grados también aquí (la derivada de sin(x) lleva π/180).

- **`expr==`**: Simplifica: da el resultado simbólico de la expresión. Ejemplo: `(x^2-1)/(x-1)==`. Da: `x+1`.

- **`deriv(expr; x)`, `deriv(expr; x; n)`**: Derivada respecto de x. Se dibuja d/dx. `n` es el orden, de 0 a 50 (el orden 0 es la expresión misma), y puede ser una variable del dibujo.

  - **Fórmula.** Con `==` da la fórmula de la derivada.
  - **Valor.** Con `=` da su valor con el valor que x tiene en ese punto, y con las unidades de la expresión divididas por las de x. Hasta el orden 4 se calcula con diferencias finitas (numérica). De ahí en adelante se evalúa la derivada simbólica exacta en el punto, porque las diferencias finitas pierden una o dos cifras por orden.

  Ejemplo: `deriv(x^2*y; x)==`. Da: `2*x*y`.

- **`f'(x)`, `f''(x)`**: La derivada de una función tuya `f` de un parámetro, cuando no definiste una `f'` propia (si la defines, manda la tuya, como siempre con las primas).

  - `f'(2)=` es su valor en 2 y `f'(x)==` la fórmula.
  - `f''`, `f'''`… son las derivadas de orden 2, 3…
  - Equivale a `deriv(f(x); x; n)`. El argumento puede ser una expresión: `f'(2*x)==` deriva f y la evalúa en 2x.

  Con varios parámetros usa `deriv`.

  Ejemplo:

  ```
  f(x):x^3
  f'(2)=
  ```

  Da: `12`.

  El valor de la derivada en x = 3.

  Ejemplo:

  ```
  x:3
  deriv(x^2; x)=
  ```

  Da: `6`.

  Segunda derivada. Ejemplo: `deriv(x^3; x; 2)==`. Da: `6*x`.

  De una función del documento: se usa su fórmula. Con `g(x):deriv(f(x); x)==` la fórmula de g es la derivada (exacta, y se calcula una sola vez).

  Ejemplo:

  ```
  f(x):x^3
  g(x):deriv(f(x); x)==
  g(2)=
  ```

  Da: `12`.

- **`integral(expr; x)`, `int(expr)dx`**: Integral indefinida (sin la constante). Se dibuja ∫ … dx. Solo se calcula con `==`, porque no tiene un valor numérico. Si no tiene forma simbólica (como ∫ sin(x)/x), da ⚠: usa entonces la integral con límites, que es numérica. Ejemplo: `int(x*e^x)dx==`. Da: `x*e^x-e^x`.

  Con límites y `==`: el valor exacto (con `=`, el numérico). Ejemplo: `int_0^1(x^2)dx==`. Da: `1/3`.

- **`expand(expr)`, `factor(expr)`**: Expande y factoriza una expresión. Solo valen con `==`. Ejemplo: `factor(x^2-5*x+6)==`. Da: `(x-3)*(x-2)`.

  Ejemplo: `expand((x+1)^2)==`. Da: `x^2+2*x+1`.

- **`[…]==`**: Vectores y matrices: cada elemento se calcula por separado, y se comprueba cada uno además del resultado entero. Sirve para el gradiente o el hessiano. Con `H(x; y):[…]==` la fórmula de H es la matriz exacta, y `H(x; y)_(1; 2)==` es uno de sus elementos.

  - **Operaciones.** Valen las de matrices (`+ - *`, `.* ./ .^`, `^T`, `A^n` con n entero, por bloques) y las funciones de un valor sobre una matriz (`sin([x, y])`).
  - **Cálculo.** Valen `deriv`, `integral`, `expand` y `factor`.
  - **Reordenar, sumar o multiplicar.** Valen `transpose`, `diag`, `trace`, `sum`, `prod`, `mean`, `cumsum`, `dot`, `cross`, `kron`, `reshape`, `repmat`, `fliplr`, `horzcat`, `polyval`, `conv`, `polyder`, `polyint`, `size`…
  - **También valen.** `det` (hasta 6×6), `inv` y `A^(-n)` (hasta 4×4), `linsolve` con A cuadrada, `norm`, `dist`, `variance`, `std`, `eig` (hasta 2×2) y `roots` (hasta grado 2).
  - **Solo con números.** Las que ordenan o comparan (`max`, `sort`, `rank`…) y las que crean (`eye`, `zeros`, `linspace`).

  Ejemplo:

  ```
  f(x;y):x^2*y
  [deriv(f(x;y); x), deriv(f(x;y); y)]==
  ```

  Da: `[2*x*y, x^2]`.

- **`"texto"==`**: Una cadena es un **símbolo opaco**: se opera como una letra y no como el número que parezca (`"1"` no es 1, así que `a*"1"` no se simplifica a a). Sirve para llevar celdas de texto de una matriz por el cálculo simbólico.

  Con una cadena en la expresión, las unidades se tratan como símbolos (la cadena podría llevar cualquier unidad). Sin cadenas, sumar magnitudes distintas da el motivo (`a'm+2*b`). Ejemplo: `[a,"2";3,4]*["1";b]==`. Da: `[a*“1”+“2”*b; 3*“1”+4*b]`.

- **Programas**: Un programa (`seq`, `for`, `while`, `if`, o una función escrita con %) también se calcula con `==`. Sus variables guardan fórmulas, no números.

  - **Índices.** `x_k` con k = 2 es el símbolo x_2, y `m_(j,k):…` llena una matriz.
  - **Funciones.** Una función que es un programa recibe sus valores como fórmulas: `Hesse(f(x))==` deriva la fórmula de f. Con `f::…` (asignación simbólica) se escribe `Hesse(f)==`.
  - **Condiciones.** Los límites de `for` y las condiciones de `if` y `while` deben poder calcularse con números. Las condiciones admiten `and`, `or`, `not` y `xor`.

  Ejemplo:

  ```
  n:2
  f(x):x_1^2*x_2
  grad(f):seq(for(k; 1..n; g_k:deriv(f; x_k)); g)
  grad(f(x))==
  ```

  Da: `[2*x_1*x_2; x_1^2]`.

- **`solve(ec; x)==`**: Despeje simbólico: da las soluciones como fórmulas, sin asignar nada. Con `=`, `solve` es el numérico. También resuelve sistemas: `solve(ec1; ec2; x; y)==`, o con dos vectores: `solve([ec1; ec2], [x; y])==`, que responde con un vector `[x==…; y==…]`. Ejemplo: `solve(sigma==M*c/I; I)==`. Da: `M*c/σ`.

## Datos entre dibujos

Guardan un valor para leerlo después o desde otro dibujo. Los datos viven en este navegador, en este dispositivo: Archivo → Datos los muestra, exporta e importa.

Se escriben al confirmar un cambio del dibujo, no al arrastrar ni en la simulación. `rfile` lee siempre lo guardado. Así, con `c:rfile(n)` y `wfile(c+1; n)`, cada cambio suma 1 y se ve lo último guardado.

- **`wfile(valor; Nombre)`**: Guarda el valor en el archivo de datos *Nombre* y da 1. El valor puede ser un número con su unidad, un vector, una matriz, una matriz con celdas de distinto tipo o una cadena.

  El nombre no se evalúa: es el de una variable (no importa su valor, ni si existe) o una cadena con extensión, `"datos.txt"`. El archivo es texto con la sintaxis de A-CAD y punto decimal: `12'kN`, `[1, 2; 3, 4]'mm`, `"texto"`, `["id", "L"; 1, 5'mm]` (cada celda con su unidad).

  Ejemplo:

  ```
  a:12'kN
  wfile(a; MiVariable)=
  ```

  Da: `1`.

- **`rfile(Nombre)`**: El valor guardado con `wfile`, con sus unidades: `q:rfile(MiVariable)` da 12 kN. Si no hay datos con ese nombre, da ⚠.

- **`rfile(Nombre; inicial)`**: Lo guardado o, si todavía no hay datos con ese nombre, *inicial* (que solo se calcula entonces): sirve para empezar, `c:rfile(n; 0)`. Es una extensión de A-CAD. Ejemplo: `rfile(NoExiste; 42)`. Da: `42`.

- **`importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f)`**: Lee un archivo de la carpeta **Datos** (un CSV, un PRN o texto con columnas; se importa en Archivo → Datos) como una matriz, un vector (una fila o una columna) o un número (una celda).

  Los parámetros van en este orden. Los que valen 0 se pueden dejar al final.

  - *nombre*: el archivo, una cadena.
  - *d_dec*: `"."` o `","` (0: el del dibujo).
  - *d_arg*: `";"` o `","`, el de las expresiones del archivo (0: el del dibujo). No puede ser el decimal.
  - *d_col*: lo que separa las columnas (0: espacios; `"\t"` es el tabulador). Una celda entre comillas o entre `$` no se parte.
  - *r_1*, *r_2*, *c_1*, *c_2*: primera y última fila y columna que se leen, desde 1 (0: desde la primera o hasta la última). Así se salta un encabezado.
  - *f*: 0 números; 1 expresiones (`"texto"`, `$matemáticas$`, una cuenta como `2*3`, con unidades); 2 mixto (un número es un número, `"texto"` y `$…$` como en 1, y otro texto va tal cual).

  Si hay texto y números (o unidades distintas), el resultado es una matriz con celdas, que se corta como cualquier matriz (`M_(2..end;2)`). Si todo es texto en una fila o columna, es un vector de cadenas. Las expresiones se calculan solas, sin las variables del dibujo. Los datos cambian con Archivo → Datos.

- **`entered(nombre)`**: Da 1 en el paso que inició un Enter sobre el texto que define *nombre* (en la edición en el lugar, también si no lo cambiaste) y 0 en cualquier otro paso: abrir el dibujo, mover algo, editar otro texto. Sirve para ejecutar una orden al confirmarla: `wfile(si(entered(orden); hacer(x; orden); x); Estado)`. Ejemplo: `entered(x)`. Da: `0`.

- **`simend()`, `simend("nombre")`**: Da 1 solo en el paso que corre cuando una simulación llega a su tiempo final y 0 en cualquier otro paso. Con un nombre, solo para el controlador de simulación que se llama así; sin nombre, para cualquiera. Sirve para seguir con lo que va después de la simulación: `if(simend("reloj"); play("alarma"); 0)`. Ese paso es como el que confirma un cambio: ejecuta `wfile` y `play`, con el dibujo en su estado final (antes de volver a como estaba).

  No lo activan detener a mano, un aviso del mecanismo, el paso atrás, el ciclo (↻), el vaivén (⇄) ni mover la barra. Ejemplo: `simend()`. Da: `0`.

## Sonidos

Archivos de audio de la carpeta de datos del dispositivo. En Archivo → Datos… se importan con un nombre, se prueban, exportan y borran. Al importarlos se reducen (un canal, 16 kHz, 8 bits): unos 16 KB por segundo.

El dibujo lleva incrustados los sonidos que nombra entre comillas, `play("nombre")`, y los restaura al abrirse si faltan. Un nombre armado con una variable no viaja con el dibujo.

- **`play("nombre")`**: Hace sonar el sonido del dibujo con ese nombre, una vez, en el paso que confirma un cambio del dibujo (un Enter en un texto: el mismo paso en que se ejecuta `wfile`). Da 1 si el dibujo tiene ese sonido y 0 si no, sin error.

  No suena al redibujar, al arrastrar, al abrir el dibujo ni mientras corre la simulación; al terminarla sí, en su paso final, con `if(simend(); play("alarma"); 0)`. Se puede usar dentro de una función o de una biblioteca: `if(choca; play("explosion"); 0)`. Los navegadores solo dejan sonar después de un toque o una tecla.

## Valores del dibujo

Nombres que una fórmula puede leer. Siempre valen lo que tiene el dibujo en ese momento.

- **`D1`, `A1`, `R1`, `O1`**: Cotas con nombre: distancia, ángulo (vale en radianes), radio y diámetro. El nombre se puede cambiar.

- **`p12.x`, `p12.y`**: Coordenadas de un punto.

- **`l3.len` (`l3.L`), `l3.ang`**: Longitud de una línea y su ángulo (de su inicio a su fin, en radianes).

- **`c1.r`, `c1.d`, `c1.x`, `c1.y`**: Radio, diámetro y centro de un círculo.

- **`a2.r`, `a2.x`, `a2.y`**: Radio y centro de un arco.

- **`k1.L` (`k1.len`), `k1.area`**: Perímetro de un grupo de contorno (la suma de sus elementos) y su área, que solo existe si los elementos forman una cadena cerrada.

- **`x:…`**: Variables de los textos, leídas de arriba a abajo y de izquierda a derecha.

- **`t`**: El tiempo, en los actuadores y las gráficas.

- **`MR1`, `ML1`, `MR1.v`**: En las gráficas: el desplazamiento de un actuador (también `.d`) y su velocidad.

- **Reservados**: No se pueden usar como nombre de cota ni de variable: las funciones y constantes de esta lista y `j` (la unidad imaginaria). `t`, `ω`, `θ` y `α` son nombres libres; en un actuador y en una gráfica que simula, `t` es el tiempo.

---

[Índice](README.md) · [7. Texto y cálculo](07-texto-y-calculo.md)
