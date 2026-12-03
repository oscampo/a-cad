# Funciones y operadores

Todo lo que acepta una fórmula, en las cotas, los textos (`x:…` y `expr=`), los actuadores y las gráficas. Cada ejemplo muestra lo que da; todos se comprueban con el motor de la app en las pruebas automáticas (`test/funcref.test.mjs`). Cómo se usan las fórmulas, las variables y el orden de lectura se explica en [6. Cotas](06-cotas.md) y [7. Texto y cálculo](07-texto-y-calculo.md).

[Índice](README.md) · [7. Texto y cálculo](07-texto-y-calculo.md)

---

## Operadores

Sirven en cotas, textos (`x:…` y `expr=`), actuadores y gráficas.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `+ - * /` | Suma, resta, multiplicación y división. También `÷`; entre dos vectores, `·` es `dot` y `×` es `cross` (ver abajo). | `2+3*4` | `14` |
| `^` (`**`) | Potencia. | `2^10` | `1024` |
| Implícita | Un número pegado a un paréntesis, a π o a un nombre multiplica. | `3(4+1)` | `15` |
| `√` | Raíz cuadrada de lo que sigue. | `√16` | `4` |
| `;` y `, ` | Separan los valores de una función de varios. `2,5` sin espacio es el número 2,5. | `max(3; 8)` | `8` |
| `< > <= >= == !=` | Comparan: dan 1 si se cumple y 0 si no. También `≤ ≥ ≠`. `==` y `!=` toleran el redondeo. Con un vector o una matriz comparan **elemento a elemento** (contra un número, o contra otra del mismo tamaño) y dan otra de 0 y 1: `[1, 5, 9] > 4` es `[0, 1, 1]`. | `0.1+0.2==0.3` | `1` |
| `a and b`, `a or b`, `not a`, `a xor b` | Operadores lógicos. Con barra se dibujan como símbolo y se calculan igual: `\and` ∧, `\or` ∨, `\not` ¬, `\xor` ⊕ (también `\land \lor \lnot \wedge \vee \neg \oplus` y los caracteres `∧ ∨ ¬ ⊕`); sin barra se dibujan como palabra. Un valor es verdadero si no es 0; dan 1 o 0. Orden: primero la comparación, luego `not`, `and` y al final `or` y `xor`. `and` y `or` no calculan el segundo lado si el primero ya decide (como la rama que `if` no elige), así que `n > 0 and f(n-1) > 0` puede llamarse a sí misma. Son palabras reservadas. | `2>1 and not 3<2` | `1` |
| `if(c; a; b)` (`si`) | Si la condición `c` no es 0 vale `a`, si no `b`. Solo calcula la rama elegida. | `if(0==0; 0; 1/0)` | `0` |
| `if(v>2; a; b)` | Con una condición vector o matriz elige **elemento a elemento** y da un vector del mismo tamaño. Cada rama es un número o un vector de ese tamaño, y solo se calcula si algún elemento la elige. Así una función propia con `if` recibe una columna: `s(h):if(h>3000; 0.3; 20)` y `s(S_(:,2))`. | `if([1,5,3]>2; 10; 20)` | `[20, 10, 10]` |
| `a ≈ b` (`a ~~ b`) | Casi igual: 1 si |a − b| ≤ tolerancia × máx(1, |a|, |b|), si no 0. La tolerancia (1e-12 por defecto) se cambia en **Configuración**. Sirve para comparar resultados con redondeo; `==` sigue siendo la igualdad de la app. Con la misma tolerancia, un resultado sin unidades (o cada elemento de un vector o una matriz) distinto de 0 y con |x| ≤ tolerancia se muestra `≈0` (ruido de redondeo, no un cero exacto). | `0.1+0.2 ~~ 0.3` | `1` |

## Constantes

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `π` (`pi`) | Pi. Un valor que lleva π está en radianes. | `π` | `3.1416` |
| `e` | Número de Euler. | `e` | `2.7183` |

## Trigonometría

Los ángulos de los **textos de cálculo y las gráficas** van según la opción del dibujo **Configuración → Ángulos en**: en **radianes** (los dibujos nuevos: `sin(π/2)` da 1) o en **grados** (los dibujos anteriores, que no tienen la opción: `sin(30)` da 0.5). En grados, si el argumento lleva π o es un ángulo del dibujo (una cota angular como `A1` o `l3.ang`) va en radianes. Las **cotas** y los actuadores siempre van en grados; en una cota angular en radianes, todo va en radianes.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `sin` (`sen`), `cos`, `tan` | Seno, coseno y tangente. | `sin(30)` | `0.5` |
|  | Con π, en radianes. | `cos(π/3)` | `0.5` |
| `sec`, `csc`, `cot` | Secante, cosecante y cotangente, con la misma regla. | `sec(60)` | `2` |
| `asin`, `acos`, `atan` | Inversas: devuelven grados (radianes si el dibujo está en radianes). | `asin(0.5)` | `30` |
| `atan2(y; x)` | Ángulo del punto (x, y) en grados, de −180 a 180. | `atan2(1; -1)` | `135` |
| `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh` | Hiperbólicas (no usan ángulos). | `cosh(0)` | `1` |
| `deg(x)` | De radianes a grados. | `deg(π)` | `180` |
| `rad(x)` | De grados a radianes. | `rad(180)` | `3.1416` |
| `sind`, `cosd`, `tand` | Como sin, cos y tan, pero el ángulo siempre en grados (sin importar el modo del dibujo). | `sind(30)` | `0.5` |
| `asind`, `acosd`, `atand` | Inversas, con el resultado siempre en grados. | `atand(1)` | `45` |

## Raíces, potencias y logaritmos

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `sqrt` (`raiz`, `√`) | Raíz cuadrada. | `sqrt(2)` | `1.4142` |
| `exp` | e elevado a x. | `exp(1)` | `2.7183` |
| `ln` | Logaritmo natural. | `ln(e^2)` | `2` |
| `log` (`log10`) | Logaritmo en base 10. | `log(1000)` | `3` |
| `abs` | Valor absoluto. | `abs(-7)` | `7` |
| `sign` (`signo`) | Signo: −1, 0 o 1. | `sign(-3)` | `-1` |
| `hypot(a; b; …)` | Raíz de la suma de los cuadrados. | `hypot(3; 4)` | `5` |
| `nthroot(x; n)` | Raíz n-ésima real: con x negativo y n impar da un negativo (x^(1/n) daría un complejo). Con unidades: nthroot(27'm^3; 3) = 3 m. | `nthroot(-27; 3)` | `-3` |
| `log2` | Logaritmo en base 2. | `log2(8)` | `3` |

## Redondeo, mínimos y máximos

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `round(x; n)` (`redondear`) | Redondea a `n` decimales (0 si se omite). La mitad se aleja del cero. | `round(2.675; 2)` | `2.68` |
| `floor` (`piso`) | Entero hacia abajo. | `floor(-2.5)` | `-3` |
| `ceil` (`techo`) | Entero hacia arriba. | `ceil(2.1)` | `3` |
| `trunc` | Quita los decimales. | `trunc(-2.7)` | `-2` |
| `mod(a; b)` | Resto de a entre b, con el signo de b. | `mod(-7; 3)` | `2` |
| `min(a; b; …)`, `max(a; b; …)` | El menor y el mayor de varios valores. | `min(4; 1; 9)` | `1` |
| `clamp(x; mín; máx)` | Recorta x al intervalo. | `clamp(15; 0; 10)` | `10` |
| `fix` | Hacia el cero (como trunc). | `fix(-2.7)` | `-2` |
| `rem(a; b)` | Resto de a entre b, con el signo de a (mod lleva el de b). | `rem(-7; 3)` | `-1` |
| `gcd(a; b)`, `lcm(a; b)` | Máximo común divisor y mínimo común múltiplo (enteros). | `gcd(12; 18)+lcm(4; 6)` | `18` |
| `factorial(n)` | n! (n entero de 0 a 170). | `factorial(5)` | `120` |
| `n!` | El factorial con su notación: `5!`, `(n+1)!`, `x^n/n!`. Se aplica antes que la potencia (`3!^2` es 36), y `!=` sigue siendo «distinto de». | `4!` | `24` |
| `nchoosek(n; k)` | Combinaciones de n en k. | `nchoosek(5; 2)` | `10` |
| `rand()`, `rand(n)`, `rand(n; m)` | Números aleatorios uniformes en [0, 1): uno, una matriz de n×n o de n×m (`rand(1; 200)`, una fila). La secuencia es **reproducible**: cada cálculo del dibujo empieza en la misma semilla, para que una salida y su gráfica muestren los mismos valores. | `size(rand(2; 3))` | `[2, 3]` |
| `randn(…)` | Como rand, con distribución normal estándar (media 0, desviación 1). Para media μ y desviación s: `μ + s*randn(1; n)`. | `numel(randn(1; 5))` | `5` |
| `randi(imax; …)`, `randi([a, b]; …)` | Enteros aleatorios de 1 a imax, o de a a b; con n y m, una matriz. | `min(randi([4, 4]; 1; 3))` | `4` |
| `rng(semilla)`, `rng("shuffle")` | Cambia la semilla de rand, randn y randi desde ese punto de la lectura: otra secuencia, también reproducible. Con `"shuffle"`, una semilla nueva con cada cambio del dibujo (y con cada paso de `wfile`): para un juego o una simulación que no deba repetirse. Entre cambios se mantiene: la pantalla se redibuja con la misma tirada. Vale la semilla. | `rng(7)` | `7` |

## Vectores y matrices

Se escriben entre corchetes: la coma separa los elementos de una fila, el punto y coma empieza otra fila, y los decimales llevan punto. Se usan en los textos (`A:[1,2;3,4]`, `A=`); una cota puede leer un elemento (`D1 = x_2`).

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `[1, 2, 3]`, `[1; 2; 3]` | Vector fila y vector columna. | `[1,2,3]^T` | `[1; 2; 3]` |
| `[V; M]`, `[A, b]` | Por bloques: los elementos pueden ser vectores o matrices. La coma los pone lado a lado (mismo número de filas) y el punto y coma uno debajo del otro (mismo número de columnas). | `V:[2,1]`<br>`M:[1,3]`<br>`F:[5;10]`<br>`[V;M]^(-1)*F=` | `[1; 3]` |
| `a..b;n` | Rango: `n` valores de a hasta b, ambos incluidos, en un vector columna. | `x:0..1;5`<br>`x=` | `[0; 0.25; 0.5; 0.75; 1]` |
| `a..paso..b` | Rango con paso, sin pasar de b (el paso puede ser negativo). | `x:10..-3..1`<br>`x=` | `[10; 7; 4; 1]` |
| `x_i`, `A_(i,j)` | Elemento, contando desde 1. Los índices pueden ser fórmulas: `x_(i+1)`. | `A:[1,2;3,4]`<br>`A_(2,1)=` | `3` |
| `A_(i,:)`, `A_(:,j)` | Fila i y columna j. | `A:[1,2;3,4]`<br>`A_(:,2)=` | `[2; 4]` |
| `f(…)_(i,j)`, `[…]_(i,j)` | El índice también va detrás de una llamada o de una matriz escrita: el elemento (o la fila, la columna, la parte) del resultado, sin guardarlo antes en un nombre. | `H(x,y):[2*x, y; y, 2]`<br>`H(3,1)_(1,1)=` | `6` |
| `^T` | Transpuesta. | `[1,2;3,4]^T` | `[1, 3; 2, 4]` |
| `+ -` | Entre matrices del mismo tamaño, o un número con cada elemento. | `[1,2]+10` | `[11, 12]` |
| `*` | Producto matricial (o número por matriz). | `[1,2;3,4]*[5;6]` | `[17; 39]` |
| `.* ./ .^` | Elemento a elemento. | `[1,2,3].^2` | `[1, 4, 9]` |
| Funciones de un valor | Sobre una matriz, se aplican a cada elemento. | `sqrt([4,9])` | `[2, 3]` |
| `inv(A)`, `A^(-1)` | Inversa (avisa si es singular o no es cuadrada). | `inv([2,0;0,4])` | `[0.5, 0; 0, 0.25]` |
| `A^n` | Potencia entera de una matriz cuadrada. | `[1,1;0,1]^3` | `[1, 3; 0, 1]` |
| `det` | Determinante. | `det([1,2;3,4])` | `-2` |
| `trace` | Traza: suma de la diagonal. | `trace([1,2;3,4])` | `5` |
| `diag` | De un vector, la matriz diagonal; de una matriz, su diagonal. | `diag([1,2])` | `[1, 0; 0, 2]` |
| `eye(n)` | Matriz identidad de n×n. | `eye(2)` | `[1, 0; 0, 1]` |
| `rows`, `cols`, `len` | Filas, columnas y número de elementos. | `len([1,2;3,4])` | `4` |
| `sum`, `prod` | Suma y producto de todos los elementos. | `sum([1,2;3,4])` | `10` |
| `mean`, `median` | Media y mediana. | `median([4,1,3,2])` | `2.5` |
| `std`, `variance` | Desviación estándar y varianza muestrales (entre n−1). | `variance([2,4,4,4,5,5,7,9])` | `4.5714` |
| `norm` | Norma euclidiana (de Frobenius en una matriz). | `norm([3,4])` | `5` |
| `min(x)`, `max(x)` | Con un solo vector: su menor y su mayor elemento. | `max([4,1,9])` | `9` |
| `cumsum`, `cumprod` | Suma y producto acumulados. | `cumsum([1,2,3])` | `[1, 3, 6]` |
| `dot(a; b)` | Producto punto. También se escribe `a · b` (o `a ⋅ b`), en cualquier orientación salvo columna por fila (`a · bᵀ`), que es el producto exterior, una matriz. | `dot([1,2,3]; [4,5,6])` | `32` |
| `cross(a; b)` | Producto cruz de vectores de 3 elementos. También se escribe `a × b`. Con tres vectores, `a×b×c` y `a·b×c` son ambiguos y dan error: usa paréntesis. | `cross([1,0,0]; [0,1,0])` | `[0, 0, 1]` |
| `dist(p; q)` | Distancia entre dos puntos (vectores del mismo tamaño, con sus unidades). | `dist([0,0]; [3,4])` | `5` |

## Construir y reordenar matrices

Las que reordenan conservan las unidades y los complejos.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `zeros(n; m)`, `ones(n; m)` | Matriz de ceros o de unos (de n×n con un solo valor). | `zeros(2; 3)` | `[0, 0, 0; 0, 0, 0]` |
| `linspace(a; b; n)` | n valores igualmente espaciados de a a b (100 si se omite n). **Da un vector fila**, como en MATLAB, a diferencia del rango `a..b;n`, que da uno columna: para una columna usa `linspace(a; b; n)^T` o el rango. | `linspace(0; 1; 5)` | `[0, 0.25, 0.5, 0.75, 1]` |
| `logspace(a; b; n)` | n valores de 10^a a 10^b en escala logarítmica (50 si se omite n). | `logspace(0; 2; 3)` | `[1, 10, 100]` |
| `numel(A)`, `size(A)` | Número de elementos (también de un vector de cadenas); [filas, columnas]. | `size([1,2,3;4,5,6])` | `[2, 3]` |
| `transpose(A)` | Transpuesta (como A^T). | `transpose([1,2;3,4])` | `[1, 3; 2, 4]` |
| `sort(v)` | Ordena un vector de menor a mayor. | `sort([3,1,2])` | `[1, 2, 3]` |
| `flip(v)`, `fliplr(A)`, `flipud(A)` | Invierte el orden: un vector; las columnas (izquierda-derecha); las filas (arriba-abajo). | `fliplr([1,2;3,4])` | `[2, 1; 4, 3]` |
| `repmat(A; n; m)` | Repite A n veces hacia abajo y m hacia la derecha. Con una cadena o un vector de cadenas (un vector de cadenas es una lista, sin filas ni columnas) da n·m copias en una lista: `repmat(""; 1; 24)` son 24 cadenas vacías. | `repmat([1,2]; 2; 2)` | `[1, 2, 1, 2; 1, 2, 1, 2]` |
| `reshape(A; n; m)` | Los mismos elementos en n×m, tomados por columnas. | `reshape([1,2,3,4,5,6]; 3; 2)` | `[1, 4; 2, 5; 3, 6]` |
| `horzcat(A; B; …)`, `vertcat(A; B; …)` | Lado a lado y uno debajo del otro (como [A, B] y [A; B]). Con cadenas y vectores de cadenas los une en un solo vector de cadenas: `nm:horzcat(nm; "x")` lo agranda. | `vertcat([1,2]; [3,4])` | `[1, 2; 3, 4]` |
| `kron(A; B)` | Producto de Kronecker. | `kron([1,2]; [1;1])` | `[1, 2; 1, 2]` |
| `any(v)` | 1 si algún elemento no es 0. | `any([0,0,3])` | `1` |
| `find(v)` | Las posiciones (desde 1; en una matriz, por columnas) de los elementos que no son 0; 0 si no hay ninguno. Con una comparación, qué elementos cumplen: `find(v > 100)` da las posiciones, y `v_(find(v > 100))` los valores. | `find([4,120,7,300] > 100)` | `[2, 4]` |

## Álgebra lineal

Con números reales (inv, det, linsolve y eig también con complejos). eig admite hasta 12×12.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `linsolve(A; b)` | x tal que A·x = b. Si A no es cuadrada, por mínimos cuadrados. | `linsolve([2,1;1,3]; [3;5])` | `[0.8; 1.4]` |
| `rank(A)` | Rango. | `rank([1,2;2,4])` | `1` |
| `cond(A)` | Número de condición (con valores singulares). | `cond([1,0;0,2])` | `2` |
| `pinv(A)` | Pseudoinversa (vale con matrices singulares o no cuadradas). | `pinv([1,2;2,4])` | `[0.04, 0.08; 0.08, 0.16]` |
| `eig(A)` | Valores propios, en una columna; complejos si los hay. | `eig([2,1;1,2])` | `[1; 3]` |
|  |  | `eig([0,1;-1,0])=` | `[-1j; 1j]` |

## Diferencias, acumulados e integrales

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `diff(v)` | Diferencias entre elementos seguidos. | `diff([1,4,9,16])` | `[3, 5, 7]` |
| `cummax(v)`, `cummin(v)` | Máximo y mínimo acumulados. | `cummax([1,3,2,5,4])` | `[1, 3, 3, 5, 5]` |
| `mode(v)` | El valor más repetido (con empate, el menor). | `mode([1,2,2,3,3])` | `2` |
| `trapz(x; y)`, `cumtrapz(x; y)` | Integral por trapecios de datos (y acumulada). Con un solo vector, paso 1. | `trapz([0,1,2]; [0,1,4])` | `3` |
| `integral(expr; x; a; b)` | Integral de una expresión con la variable x, entre a y b (numérica, adaptativa). Como en fzero, la variable se nombra. También con la notación `int_0^3 x^2 dx` (se dibuja ∫): el diferencial cierra el integrando y dice la variable, y se anidan (`int_0^2 int_0^x y dy dx`). Con unidades: las de expr por las de x. | `integral(x^2; x; 0; 3)` | `9` |
| `sumatoria(expr; k; a; b)`, `productoria(expr; k; a; b)` | La suma (o el producto) de expr con k = a, a+1, …, b (enteros, sin unidades); vacía vale 0 (1). Se escribe también con la notación `sum_(k=1)^8(k^2)` y `prod_(k=1)^n(k)` (se dibujan Σ y Π; el sumando va entre paréntesis). Dentro, k sirve también de índice: `sum_(i=1)^3(v_i)`. Los términos pueden ser **vectores o matrices**: la suma es la de matrices y el producto, el de matrices en el orden de k (por ejemplo, la fórmula de Sylvester con `\sum` y `\prod`). El índice puede llamarse `j`. | `sum_(k=1)^8(k^2)` | `204` |

## Interpolación y polinomios

Un polinomio es el vector de sus coeficientes, del mayor grado al menor: [1, 0, -2] es x² − 2.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `interp1(xs; ys; x)` | Interpolación lineal en una tabla (x un número o un vector; conserva las unidades de ys). Fuera de la tabla da ⚠; con `interp1(xs; ys; x; "extrap")` extrapola con el primer o el último tramo. | `interp1([0,1,2]; [0,10,40]; 1.5)` | `25` |
| `interp1` con `"spline"` | Interpolación **cúbica** (spline, como en MATLAB): una curva suave que pasa por todos los puntos de la tabla, con primera y segunda derivada continuas. Con 3 puntos es la parábola que pasa por ellos. Para graficarla, un vector de x denso: `tt:0..0.01..6` y la serie `interp1(xs; ys; tt; "spline") vs tt`. También admite `"extrap"`. | `interp1([0,1,2,3]; [0,1,8,27]; 1.5; "spline")` | `3.375` |
| `polyval(p; x)` | Valor del polinomio en x. | `polyval([1,0,-2]; 3)` | `7` |
| `roots(p)` | Raíces (columna); complejas si las hay. Los coeficientes van **del mayor grado al menor**, como en MATLAB; `polyroots` de SMath los toma al revés (del término independiente al mayor grado): con un vector escrito así, usa `roots(flip(p))`. | `roots([1,-6,11,-6])` | `[3; 2; 1]` |
|  |  | `roots([1,0,1])=` | `[1j; -1j]` |
| `polyfit(x; y; n)` | Polinomio de grado n por mínimos cuadrados. | `polyfit([0,1,2]; [1,3,5]; 1)` | `[2, 1]` |
| `conv(p; q)` | Producto de polinomios. | `conv([1,1]; [1,-1])` | `[1, 0, -1]` |
| `polyder(p)`, `polyint(p)` | Derivada e integral (con constante 0). | `polyder([1,2,3])` | `[2, 2]` |

## Funciones propias

Se definen en un texto y se usan en las salidas, en las variables y en las cotas. Pueden llamar a otras funciones y a sí mismas.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `f(x):…` | Función de un parámetro. | `f(x):x^2+1`<br>`f(3)=` | `10` |
| `g(a; b):…` | Varios parámetros, separados por `;` o `,`. | `g(a; b):a*b+1`<br>`g(2; 5)=` | `11` |

## Números complejos

`j` es la unidad imaginaria (`3+4j`); un número también lleva el sufijo: `2.5j` o `2.5i` (la letra `i` sola sigue siendo una variable). La raíz de un negativo da un complejo: `sqrt(-4)` es `2j`, `ln(-1)` es `πj` y una base negativa con exponente no entero da un complejo. Valen las operaciones, las potencias, las funciones (sin, exp, ln, sqrt…), las matrices (inv, det, producto) y las unidades (una impedancia en Ω). Con complejos solo se compara con `==` y `!=`. Una cota, una gráfica o la condición de un if necesitan un real: abs, angle, real o imag lo dan.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `abs(z)` | Módulo. | `abs(3+4j)` | `5` |
| `angle(z)` | Argumento (en grados o radianes, según el dibujo). | `angle(1+1j)` | `45` |
| `real(z)`, `imag(z)` | Parte real e imaginaria. | `real((1+2j)*(3-1j))` | `5` |
|  |  | `imag((1+2j)*(3-1j))` | `5` |
| `conj(z)` | Conjugado: z·conj(z) = |z|². | `real((3+4j)*conj(3+4j))` | `25` |

## Cadenas

Una cadena va entre comillas: `"Cumple"` (sirven las “ ” del iPad; `""` dentro es una comilla). Se unen con `+` y se comparan con `==` y `!=`; un número se convierte con `num2str` (con su unidad). `["a", "b"]` es un vector de cadenas (`v_2` es la segunda). En el resultado se muestran entre comillas tipográficas. Para un mensaje de verificación: `if(σ<Sy, "Cumple", "No cumple")`.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `num2str(x; n)`, `string(x)` | Un número como texto, con su unidad y como lo muestra la app (n decimales fijos si se da). | `"Tensión: " + num2str(210.254'MPa)=` | `“Tensión: 210.254 MPa”` |
| `sprintf(formato; …)` | Formato: %d, %f, %.2f, %e, %g, %s, %%. Sin unidades: divide por la unidad que quieres (F/1'kN). | `sprintf("%.1f kN"; 12.345)=` | `“12.3 kN”` |
| `str2double(s)` | El número escrito en una cadena (solo un número: `"3.25"`, `"-2e3"`). | `str2double("3.25")*2` | `6.5` |
| `str2num(s)` | Calcula la cadena como una expresión, como en MATLAB: puede ser un número, una cuenta, una matriz, una cantidad con unidades o usar variables definidas **antes** en el dibujo (y funciones). Si no se entiende, da ⚠ con el motivo. Para leer solo un número, `str2double`. | `str2num("2+3")*2` | `10` |
| `eval(s)` | Ejecuta la cadena como instrucciones (como `seq`: pasos separados por `;`, con `a:2` para variables locales) y vale el último paso. Sirve para una cadena que es una definición: `eval("q:[1,2;3,4]")` da la matriz, pero `q` no queda definida en el dibujo (para guardarla, `M:eval(s)`). Un `=` al final pide el valor, como en un texto: `eval("q_(2,2)=")` es `q_(2,2)`. Ve las variables definidas **antes**. Puede usar `wfile`, `rfile` y `play` (`str2num`, que es solo de expresiones, no). | `eval("a:2; a*3")` | `6` |
| `strcat(a; b; …)` | Une cadenas (como +). | `strcat("A"; "-"; "CAD")=` | `“A-CAD”` |
| `typeof(x)`, `isa(x; "tipo")` | Qué es lo que llegó a una función: `"number"`, `"string"`, `"strings"`, `"matrix"`, `"complex"`, o un objeto del dibujo (`"point"`, `"line"`, `"circle"`, `"arc"`, `"ellipse"`, `"spline"`, `"contour"`, `"group"`), un texto (`"text"`) o una cota (`"dimension"`). `isa` da 1 si es de ese tipo y 0 si no; `isa(x; "earc")` da 1 solo para un arco elíptico (que `typeof` también llama `"ellipse"`, como a la elipse completa: pregunta primero por `"earc"`). Sirven con `varargin`: `if isa(varargin_1; "line"): …`. | `typeof("a")=` | `“string”` |
| `error("mensaje")` | Detiene el cálculo con ese mensaje, para validar lo que recibe una función: `else: error("solo se admite T, L o R")`. El mensaje sale marcado en el texto, con el nombre de la función. |  |  |
| `upper`, `lower`, `strtrim`, `reverse` | Mayúsculas, minúsculas, sin espacios en los extremos, al revés. | `upper("abc")=` | `“ABC”` |
| `strrep(s; viejo; nuevo)`, `replace(s; viejo; nuevo)` | Reemplaza todas las apariciones. | `strrep("a-b-c"; "-"; "+")=` | `“a+b+c”` |
| `isempty(s)` | 1 si la cadena está vacía (o todas las de un vector de cadenas); un número o un vector nunca lo están. | `isempty("")` | `1` |
| `strsplit(s; sep)`, `strjoin(v; sep)` | Parte una cadena en un vector de cadenas (por espacios si no se da sep) y las vuelve a unir. | `strjoin(strsplit("a,b,c"; ","); " | ")=` | `“a | b | c”` |
| `strlength(s)` | Número de caracteres. | `strlength("hola")` | `4` |
| `contains`, `startsWith`, `endsWith` | 1 si la cadena contiene, empieza o termina con el patrón. | `contains("hola mundo"; "mun")` | `1` |
| `strfind(s; patrón)` | Posiciones (desde 1) donde aparece el patrón; 0 si no aparece. | `strfind("abcabc"; "bc")` | `[2, 5]` |
| `strcmp(a; b)`, `strcmpi(a; b)` | 1 si son iguales (strcmpi, sin distinguir mayúsculas). | `strcmpi("Abc"; "aBC")` | `1` |
| `extractBefore`, `extractAfter`, `extractBetween` | Lo que hay antes o después de un patrón (o de una posición), o entre dos; con dos números, entre esas posiciones (incluidas). | `extractAfter("x=10"; "=")=` | `“10”` |
|  | Entre dos posiciones. | `extractBetween("abcdef"; 2; 4)=` | `“bcd”` |

## Programas

Pasos en orden y ciclos dentro de una fórmula. Dentro, `s:valor` asigna una variable **local**: vale solo en esa fórmula (no crea variables del documento ni cambia las de afuera). Se pueden escribir en varias líneas, con sangría, y se dibujan como se escribieron. Un ciclo tiene un tope de 100 000 vueltas y 1,5 s: si lo pasa, avisa en vez de congelar la app.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `seq(a; b; …; r)` | Hace los pasos en orden y vale el último. | `seq(a:2; b:a^2; a+b)` | `6` |
| `for(i; inicio..fin; cuerpo)` | Repite el cuerpo con i = inicio, inicio+1, … hasta fin (si fin < inicio, ninguna vez). Con paso, `inicio..paso..fin` (`0..0.1..1`; con paso negativo baja: `10..-1..1`). Con un vector en lugar del rango, i toma cada elemento. Vale lo que dio la última vuelta (0 si no hubo ninguna). Es una pieza de una expresión: lo que asigna dentro es local a ella y no crea variables del dibujo. Para llevarlo afuera, entrégalo con `seq(…; resultado)` (`a:seq(for(i; 2..n; a_i:A_(i,i-1)); a)`) o escribe un bloque `%` con `for i in …:`. | `suma2(n):seq(s:0; for(i; 1..n; s:s+i^2); s)`<br>`suma2(10)=` | `385` |
| `while(condición; cuerpo)` | Repite el cuerpo mientras la condición se cumpla. Para varios pasos en el cuerpo, `seq(…)`. | `seq(k:0; while(k^2<50; k:k+1); k)` | `8` |
| `break()`, `continue()` | Dentro de un for o un while: `break()` sale del ciclo; `continue()` pasa a la vuelta siguiente. En un script se escriben solos en su línea: `break`, `continue`. | `seq(s:0; for(i; 1..10; seq(if(i > 3; break(); 0); s:s + i)); s)` | `6` |
| `return(x)` | Termina la función (o el script) con el valor x, sin seguir. En un script, `return x`. | `seq(return(5); 7)` | `5` |
| `v_i:valor`, `A_(i,j):valor`, `A_(2..3,1):valor`, `A_(:,2):[…]` | Asigna un elemento, o un rango de filas y columnas (`:` es todo, `end` el último), de un vector o de una matriz (también de cadenas o con celdas de distinto tipo) dentro de un programa, sobre una copia local: la variable del documento no cambia afuera. Un valor para todas las celdas del rango, o uno de la misma forma (un vector sirve en una fila o una columna). Un índice más allá del final agranda la matriz (`A_(end+1,1):x` agrega una fila): con ceros (con cadenas vacías en un vector de cadenas, o si el dibujo lo pide con la casilla del editor de matrices) (sirve para armar un vector en un `for`: si la variable no existía o tiene un solo elemento, crece como columna). Un texto en una matriz numérica la deja con celdas de distinto tipo. Un destino numérico con unidades no recibe otra magnitud; un vector de ceros sin unidades toma la del primer valor. | `seq(p:[1,2,3]; p_2:7; sum(p))` | `11` |

## Dibujar desde un script

Un texto de cálculo puede **dibujar**: `point`, `line` y `circle` crean puntos, líneas y círculos y devuelven su **nombre** (una cadena), con el que los demás se refieren a ellos. Lo generado lo gobierna el script: sus puntos son fijos, se identifican por su nombre (local al texto que los dibuja; desde otro texto se usa la **variable** que lo guarda, sin comillas: `s1:line(p5, pto2)`, y se sabe de qué texto viene; en un spline y entre comillas el nombre sigue siendo local al texto) y se actualizan solos cuando cambian las variables que el script lee. Puedes ponerles cotas y relaciones, pero no moverlos, recortarlos ni borrarlos a mano: se cambia la llamada, o se pasa el texto a **Ejecución manual** (casilla en sus propiedades): el texto queda en un marco con un botón ▶, solo dibuja al pulsarlo y lo dibujado es **libre** (elementos normales, en un grupo nuevo, sin ligas con el script: se pueden mover, borrar y restringir, y no se regeneran). Cada pulsación suma otro grupo, no reemplaza al anterior. Al marcar la casilla, lo que el texto ya dibujaba en vivo se libera tal cual (mismos elementos, con sus cotas y restricciones). Una **función tuya** también puede dibujar: se llama asignando el resultado, `r:f(x)` (un enunciado con «=» solo muestra y no dibuja); `r` es lo que la función devuelve y lo que crea por dentro se llama como `r.pa`, `r.pb`…, con el nombre de su variable local. Un punto del dibujo (`p5`) o uno generado se pasa como argumento, y dentro la función lee `p.x` y `p.y`. Lo que la función dibujó en sus variables locales se lee desde fuera como parte de `r`: `r.pa` es el punto y `r.pa.x` su coordenada (también sirve como argumento: `line(r.pa; q)`); los números locales (`w`) no salen, siguen siendo locales. Un punto que dibujaste tú (`p5`) también sirve como extremo de una línea, de un arco o de un spline, o como centro de un círculo: `line(p5; pto2)`; si lo mueves, lo que se dibuja lo sigue (con un arco, sus dos extremos deben seguir a la misma distancia del centro). Una cota entre dos cosas generadas pasa a ser de referencia. Si quitas una llamada, lo que dibujaba desaparece. La variable que guarda lo que dibujas tiene las mismas propiedades que los elementos del dibujo: `p.x`, `p.y` en un punto; `l.L` (o `l.len`) y `l.ang` en una línea; `c.r`, `c.d`, `c.x`, `c.y` en un círculo; `r`, `x`, `y` en un arco. Se calculan de lo que pidió el script (no se leen del dibujo), valen más abajo en el orden de lectura y, si una variable se llama como un elemento del dibujo (`p1`), la variable manda. Si el texto lee una cota de referencia que mide lo que él mismo dibuja, es un lazo: la app avisa y deja lo generado como estaba. Al seleccionar algo generado, la barra de estado dice de qué texto viene (tócala para verlo) y el texto se resalta. Como siempre en el orden de lectura, el script va arriba o a la izquierda de lo que lo lee.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `point(x; y)`, `point("A"; x; y)` | Crea un punto en (x, y), en unidades del dibujo, y devuelve su nombre. Es fijo. Sin etiqueta se llama como la variable a la que lo asignas (`a:point(10; 5)` es el punto «a»); si un enunciado crea varios (un for, una función), el primero lleva ese nombre y los demás «a#2», «a#3»… Con la etiqueta, el nombre es el que escribes. El nombre es local al texto. | `a:point(10; 5)`<br>`a=` | `“a”` |
| `line(a; b)`, `line(a; b; "eje")` | Una línea entre dos puntos ya creados con point (por su nombre o por la variable que lo guarda). El tipo de línea es opcional ("eje", "oculta"…); sin él, continua. | `line("A"; "B")=` | `“A-B”` |
| `circle(c; r)`, `circle(c; r; "oculta")` | Un círculo con centro en el punto c (creado con point) y radio r. El tipo de línea es opcional. | `circle("A"; 4)=` | `“o(A)”` |
| `arc(c; a; b)` | Un arco con centro en el punto c y extremos a y b (creados con point), de a a b en sentido antihorario. a y b deben estar a la misma distancia de c, que es el radio. Con tipo de línea opcional. | `arc("O"; "A"; "B")=` | `“arc(O,A-B)”` |
| `ellipse(c; a; b)` | Una elipse de centro c, con a en el extremo del eje 1 y b en un punto del eje 2 (su distancia al eje 1 es el semieje menor); los tres son puntos creados con point. Con tipo de línea opcional. | `ellipse("C"; "A"; "B")=` | `“ellipse(C,A,B)”` |
| `earc(c; a; b; p1; p2)` | El arco elíptico de esa elipse que va de p1 a p2 en sentido antihorario; p1 y p2 deben estar sobre la elipse (si no, la app avisa). Con tipo de línea opcional. | `earc("C"; "A"; "B"; "P"; "Q")=` | `“earc(C,A,B,P,Q)”` |
| `spline(["A", "B", "C"])` | Un spline por los puntos nombrados (al menos 2), creados con point. Un segundo texto "cerrado" lo cierra (al menos 3 puntos); otro, el tipo de línea: `spline(["A", "B", "C"]; "cerrado"; "eje")`. | `spline(["A", "B", "C"])=` | `“spline(A,B,C)”` |
| `contour(l1; a1; l2)` | Agrupa como un **contorno** los elementos que se dan: variables que guardan una línea, un arco, una elipse o un spline dibujados por el script (al menos 2). Un texto suelto es el nombre del grupo: `k:contour(ab; bc; cd; da; "perfil")`. Se define por los **elementos** y no por los puntos, porque entre dos puntos pueden pasar varios (una línea y un arco) y un mismo punto estar en más de un contorno. El grupo es generado como lo que agrupa: cambia los elementos de la llamada y cambian sus miembros; si quitas la llamada, se disuelve y sus elementos quedan sueltos. Si un elemento no se dibujó, o ya está en otro grupo, la app avisa. Se asigna como las demás (`k:contour(…)`). | `ab:line("A"; "B")`<br>`bc:line("B"; "C")`<br>`contour(ab; bc)=` | `“contour(2)”` |
|  | Un rectángulo que depende de w y h: cámbialos y se redibuja. | `w:40`<br>`h:30`<br>`p1:point(0; 0)`<br>`p2:point(w; 0)`<br>`p3:point(w; h)`<br>`p4:point(0; h)`<br>`s1:line(p1; p2)`<br>`s2:line(p2; p3)`<br>`s3:line(p3; p4)`<br>`s4:line(p4; p1)=` | `“p4-p1”` |

## Ecuaciones

Se resuelven numéricamente (Levenberg-Marquardt): desde un valor inicial se busca el valor que cumple la ecuación. Con varias raíces da la más cercana al valor inicial; si no encuentra una, avisa. `fzero` resuelve una ecuación dentro de cualquier fórmula; `solve`, un sistema, y va sola en una línea de un texto terminada en `=` (sus reglas completas, metas sobre el dibujo incluidas, en [Orden de lectura](07-texto-y-calculo.md#orden-de-lectura) en Texto y cálculo).

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `fzero(ecuación; x; inicial)` | El valor de x que cumple la ecuación, escrita con `==` (`x^2 == 2`) o como una expresión que vale 0 (`x^2-2`). El valor inicial lleva las unidades de x; sin él usa el valor de x en ese punto, o 1. | `fzero(x^2 == 2; x; 1)` | `1.4142` |
|  | Con unidades: la fuerza que da un momento de 30 kN·m con un brazo de 2 m (en kN). | `fzero(F*2'm == 30'kN*'m; F; 1'kN)/(1'kN)` | `15` |
| `ode(derivadas; t; [estados]; [iniciales]; a; b)` | Resuelve un sistema de **ecuaciones diferenciales** y′ = f(t, y) de a hasta b (numérico, paso adaptativo, tolerancia relativa 10⁻⁶). Las derivadas son un vector con una expresión por estado, escritas con la variable independiente y los nombres de los estados, como en `fzero`; usan las variables y las funciones del dibujo. La salida es una matriz con una fila `[t, y₁, y₂, …]` por instante (201 filas por defecto). Una ecuación de orden mayor se escribe como sistema: `x″ = −x` son los estados `[x; v]` con las derivadas `[v; -x]`. Sin unidades por ahora. | `ode(-y; t; y; 1; 0; 1; 2)` | `[0, 1; 0.5, 0.6065; 1, 0.3679]` |
| `ode(…; n)`, `ode(…; n; parada)` | n es el número de tramos iguales de la salida (n + 1 filas) y parada una condición, como `h<=0`: la integración termina donde se cumple y la última fila es ese instante. Si la derivada no se puede calcular en un punto (por ejemplo, fuera de una tabla), el paso se achica; si no hay forma de seguir, avisa en qué t. Las filas se grafican como columnas: `S_(:,2) vs S_(:,1)`. |  |  |
| `odesolve([ecuaciones]; [condiciones]; [y(t); …]; a; b)` | Lo mismo que `ode`, con las ecuaciones **escritas como en el papel**: `m*v'(t) == …`, `v(t) == h'(t)` (o `deriv(v(t), t)`); las condiciones iniciales `h(0) == h_{0}` (y `v'(0) == …` en las de orden mayor); y las funciones desconocidas con su variable, `[h(t); v(t)]`, que dan el orden de las columnas de la salida `[t, h, v]`. Cada ecuación lleva un solo `==` y puede mezclar las derivadas (son lineales en ellas: se despejan numéricamente en cada paso, así valen tus funciones y tablas). Una ecuación de orden mayor pasa sola a primer orden: `x''(t) == -x(t)` da las columnas `[t, x, x']`. Como en `ode`, después puedes dar los tramos y una condición de parada con las incógnitas (`h(t)<=0`). Las condiciones son en el instante donde empieza el intervalo, una por estado. Una ecuación o una condición puede ser el **nombre de una fórmula** definida antes: con `Ec1::m*v'(t) == …` y `C1::h(0) == h_{0}`, vale `odesolve([Ec1; Ec2]; [C1; C2]; …)`, y se mezclan con las escritas ahí. Sin unidades por ahora. Tarda casi lo mismo que `ode`, que sigue siendo la forma explícita. | `odesolve([y'(t) == -y(t)]; [y(0)==1]; [y(t)]; 0; 1; 2)` | `[0, 1; 0.5, 0.6065; 1, 0.3679]` |
| `solve(ec1; ec2; x; y)=` | Resuelve un sistema: las expresiones con `==` son las ecuaciones y los nombres sueltos, las incógnitas (al menos tantas ecuaciones como incógnitas). Cada incógnita se define antes con su valor inicial, que fija su unidad; la salida muestra la solución y, desde esa línea, cada incógnita vale su solución. Si no la encuentra, da ⚠: prueba otros valores iniciales. | `x:1`<br>`y:1`<br>`solve(x+y==10; x-y==2; x; y)=`<br>`x*y=` | `24` |
|  | Un sistema no lineal: dos números con producto 12 y suma 7. Con otros valores iniciales puede dar la otra solución (a = 3, b = 4). | `a:2`<br>`b:2`<br>`solve(a*b==12; a+b==7; a; b)=`<br>`a=` | `4` |
|  | Con unidades: una fuerza por un brazo dan 30 kN·m, y la fuerza es 3 kN por cada metro del brazo. | `F:1'kN`<br>`L:1'm`<br>`solve(F*L==30'kN*'m; F==3*L*'kN/'m; F; L)=`<br>`L/(1'm)=` | `3.162` |
| `solve([ec1; ec2], [x; y])=` | Lo mismo con dos vectores columna, las ecuaciones y las incógnitas: para un sistema grande que no cabe en una línea. La salida es un vector `[x=…; y=…]`. Con coma decimal: `solve([ec1 | ec2]; [x | y])=`. | `x:1`<br>`y:1`<br>`solve([x+y==3; x-y==1], [x; y])=`<br>`x=` | `2` |

## Cálculo simbólico

Una línea que termina en `==` se calcula de forma **simbólica** y se dibuja con **≡**: el resultado es una fórmula, no un número (`=` sigue dando el número, con los valores de ese punto). Las variables que ya tienen valor siguen como símbolos (`a*x^2` da `a·x²`), así el resultado vale aunque cambien. Antes de mostrarse, cada resultado se **comprueba con números** en varios puntos; si no coincide con la expresión, sale ⚠ en vez de un resultado dudoso. El motor (Compute Engine) se descarga la primera vez que se usa (unos 2 MB; mientras llega, la salida muestra «…»); después funciona sin conexión. Con «Ángulos en grados», sin, cos y tan reciben grados también aquí (la derivada de sin(x) lleva π/180).

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `expr==` | Simplifica: el resultado simbólico de la expresión. | `(x^2-1)/(x-1)==` | `x+1` |
| `deriv(expr; x)`, `deriv(expr; x; n)` | Derivada respecto de x (de orden n, de 0 a 50; el orden 0 es la expresión misma, y n puede ser una variable del dibujo). Se dibuja d/dx. Con `==`, la fórmula; con `=`, su valor en el valor que x tiene en ese punto, con las unidades de la expresión divididas por las de x: hasta el orden 4 con diferencias finitas (numérica) y, de ahí en adelante, con la derivada simbólica exacta evaluada en el punto (las diferencias finitas pierden una o dos cifras por orden). | `deriv(x^2*y; x)==` | `2*x*y` |
| `f'(x)`, `f''(x)` | La derivada de una función tuya `f` de un parámetro, cuando no definiste una `f'` propia (si la defines, manda la tuya, como siempre con las primas). `f'(2)=` es su valor en 2 y `f'(x)==` la fórmula; `f''`, `f'''`… son las derivadas de orden 2, 3… Equivale a `deriv(f(x); x; n)`, y el argumento puede ser una expresión (`f'(2*x)==` deriva f y la evalúa en 2x). Con varios parámetros usa `deriv`. | `f(x):x^3`<br>`f'(2)=` | `12` |
|  | El valor de la derivada en x = 3. | `x:3`<br>`deriv(x^2; x)=` | `6` |
|  | Segunda derivada. | `deriv(x^3; x; 2)==` | `6*x` |
|  | De una función del documento: se usa su fórmula. Con `g(x):deriv(f(x); x)==` la fórmula de g es la derivada (exacta, y se calcula una sola vez). | `f(x):x^3`<br>`g(x):deriv(f(x); x)==`<br>`g(2)=` | `12` |
| `integral(expr; x)`, `int(expr)dx` | Integral indefinida (sin la constante). Se dibuja ∫ … dx. Solo con `==`: no tiene un valor numérico. Si no tiene forma simbólica (como ∫ sin(x)/x), da ⚠: usa la integral con límites, que es numérica. | `int(x*e^x)dx==` | `x*e^x-e^x` |
|  | Con límites y `==`: el valor exacto (con `=`, el numérico). | `int_0^1(x^2)dx==` | `1/3` |
| `expand(expr)`, `factor(expr)` | Expandir y factorizar (solo con `==`). | `factor(x^2-5*x+6)==` | `(x-3)*(x-2)` |
|  |  | `expand((x+1)^2)==` | `x^2+2*x+1` |
| `[…]==` | Vectores y matrices: cada elemento por separado (y cada uno se comprueba, además del resultado entero). Sirve para el gradiente o el hessiano. Valen las operaciones de matrices (`+ - *`, `.* ./ .^`, `^T`, `A^n` con n entero, por bloques), las funciones de un valor sobre una matriz (`sin([x, y])`), `deriv`, `integral`, `expand` y `factor`, y las de reordenar, sumar o multiplicar: `transpose`, `diag`, `trace`, `sum`, `prod`, `mean`, `cumsum`, `dot`, `cross`, `kron`, `reshape`, `repmat`, `fliplr`, `horzcat`, `polyval`, `conv`, `polyder`, `polyint`, `size`… También `det` (hasta 6×6), `inv` y `A^(-n)` (hasta 4×4), `linsolve` con A cuadrada, `norm`, `dist`, `variance`, `std`, `eig` (hasta 2×2) y `roots` (hasta grado 2). Las que ordenan o comparan (`max`, `sort`, `rank`…) y las que crean (`eye`, `zeros`, `linspace`) solo con números. Con `H(x; y):[…]==` la fórmula de H es la matriz exacta, y `H(x; y)_(1; 2)==` es uno de sus elementos. | `f(x;y):x^2*y`<br>`[deriv(f(x;y); x), deriv(f(x;y); y)]==` | `[2*x*y, x^2]` |
| `"texto"==` | Una cadena es un **símbolo opaco**: se opera como una letra y no como el número que parezca (`"1"` no es 1, así que `a*"1"` no se simplifica a a). Sirve para llevar celdas de texto de una matriz por el cálculo simbólico. Con una cadena en la expresión, las unidades se tratan como símbolos (la cadena podría llevar cualquier unidad); sin cadenas, sumar magnitudes distintas da el motivo (`a'm+2*b`). | `[a,"2";3,4]*["1";b]==` | `[a*“1”+“2”*b; 3*“1”+4*b]` |
| Programas | Un programa (`seq`, `for`, `while`, `if`, o una función escrita con %) también se calcula con `==`: sus variables guardan fórmulas, no números. `x_k` con k = 2 es el símbolo x_2, y `m_(j,k):…` llena una matriz. Una función que es un programa recibe sus valores como fórmulas: `Hesse(f(x))==` deriva la fórmula de f. Los límites de `for` y las condiciones de `if` y `while` deben poder calcularse con números; las condiciones admiten `and`, `or`, `not` y `xor`. Con `f::…` (asignación simbólica) se escribe `Hesse(f)==`. | `n:2`<br>`f(x):x_1^2*x_2`<br>`grad(f):seq(for(k; 1..n; g_k:deriv(f; x_k)); g)`<br>`grad(f(x))==` | `[2*x_1*x_2; x_1^2]` |
| `solve(ec; x)==` | Despeje simbólico: las soluciones como fórmulas (sin asignar nada; con `=` es el `solve` numérico). También sistemas: `solve(ec1; ec2; x; y)==`. | `solve(sigma==M*c/I; I)==` | `M*c/σ` |

## Datos entre dibujos

Guardan un valor para leerlo después o desde otro dibujo. Los datos viven en este navegador, en este dispositivo (Archivo → Datos los muestra, exporta e importa). Se escriben al confirmar un cambio del dibujo, no al arrastrar ni en la simulación; rfile lee siempre lo guardado, así con `c:rfile(n)` y `wfile(c+1; n)` cada cambio suma 1 y se ve lo último guardado.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `wfile(valor; Nombre)` | Guarda el valor (un número con su unidad, un vector, una matriz, una matriz con celdas de distinto tipo o una cadena) en el archivo de datos <i>Nombre</i> y vale 1. El nombre no se evalúa: es el de una variable (no importa su valor, ni si existe) o una cadena con extensión, `"datos.txt"`. El archivo es texto con la sintaxis de A-CAD y punto decimal: `12'kN`, `[1, 2; 3, 4]'mm`, `"texto"`, `["id", "L"; 1, 5'mm]` (cada celda con su unidad). | `a:12'kN`<br>`wfile(a; MiVariable)=` | `1` |
| `rfile(Nombre)` | El valor guardado con `wfile`, con sus unidades: `q:rfile(MiVariable)` da 12 kN. Si no hay datos con ese nombre, da ⚠. |  |  |
| `rfile(Nombre; inicial)` | Lo guardado o, si todavía no hay datos con ese nombre, <i>inicial</i> (que solo se calcula entonces): sirve para empezar, `c:rfile(n; 0)`. Es una extensión de A-CAD. | `rfile(NoExiste; 42)` | `42` |
| `importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f)` | Lee un archivo de la carpeta **Datos** (un CSV, un PRN, texto con columnas; se importa en Archivo → Datos) como una matriz, un vector (una fila o una columna) o un número (una celda). <i>nombre</i>: el archivo, una cadena. <i>d_dec</i>: `"."` o `","` (0: el del dibujo). <i>d_arg</i>: `";"` o `","`, el de las expresiones del archivo (0: el del dibujo; no puede ser el decimal). <i>d_col</i>: lo que separa las columnas (0: espacios; `"	"` es el tabulador; una celda entre comillas o entre `$` no se parte). <i>r_1</i>, <i>r_2</i>, <i>c_1</i>, <i>c_2</i>: primera y última fila y columna que se leen, desde 1 (0: desde la primera o hasta la última); así se salta un encabezado. <i>f</i>: 0 números; 1 expresiones (`"texto"`, `$matemáticas$`, una cuenta como `2*3`, con unidades); 2 mixto (un número es un número, `"texto"` y `$…$` como en 1, y otro texto va tal cual). Si hay texto y números (o unidades distintas) el resultado es una matriz con celdas, que se corta como cualquier matriz (`M_(2..end;2)`); si todo es texto en una fila o columna, un vector de cadenas. Las expresiones se calculan solas, sin las variables del dibujo. Se pueden dejar al final los parámetros que valen 0. Los datos cambian con Archivo → Datos. |  |  |
| `entered(nombre)` | Vale 1 en el paso que inició un Enter sobre el texto que define <i>nombre</i> (en la edición en el lugar, también sin cambiarlo) y 0 en cualquier otro paso: abrir el dibujo, mover algo, editar otro texto. Para ejecutar una orden al confirmarla: `wfile(si(entered(orden); hacer(x; orden); x); Estado)`. | `entered(x)` | `0` |

## Sonidos

Archivos de audio de la carpeta de datos del dispositivo (Archivo → Datos…: se importan con un nombre, se prueban, exportan y borran). Al importarlos se reducen (un canal, 16 kHz, 8 bits): unos 16 KB por segundo. El dibujo lleva incrustados los que nombra entre comillas, `play("nombre")`, y los restaura al abrirse si faltan; un nombre armado con una variable no viaja con el dibujo.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `play("nombre")` | Hace sonar el sonido del dibujo con ese nombre, una vez, en el paso que confirma un cambio del dibujo (un Enter en un texto: el mismo paso en que se ejecuta `wfile`). No suena al redibujar, al arrastrar, al abrir el dibujo ni en la simulación. Vale 1 si el dibujo tiene ese sonido y 0 si no (sin error), y se puede usar dentro de una función o de una biblioteca: `if(choca; play("explosion"); 0)`. Los navegadores solo dejan sonar después de un toque o una tecla. |  |  |

## Valores del dibujo

Nombres que una fórmula puede leer. Siempre valen lo que tiene el dibujo en ese momento.

| Función | Qué hace | Ejemplo | Da |
|---|---|---|---|
| `D1`, `A1`, `R1`, `O1` | Cotas con nombre: distancia, ángulo (vale en radianes), radio y diámetro. El nombre se puede cambiar. |  |  |
| `p12.x`, `p12.y` | Coordenadas de un punto. |  |  |
| `l3.len` (`l3.L`), `l3.ang` | Longitud de una línea y su ángulo (de su inicio a su fin, en radianes). |  |  |
| `c1.r`, `c1.d`, `c1.x`, `c1.y` | Radio, diámetro y centro de un círculo. |  |  |
| `a2.r`, `a2.x`, `a2.y` | Radio y centro de un arco. |  |  |
| `k1.L` (`k1.len`), `k1.area` | Perímetro de un grupo de contorno (la suma de sus elementos) y su área, que solo existe si los elementos forman una cadena cerrada. |  |  |
| `x:…` | Variables de los textos, leídas de arriba a abajo y de izquierda a derecha. |  |  |
| `t` | El tiempo, en los actuadores y las gráficas. |  |  |
| `MR1`, `ML1`, `MR1.v` | En las gráficas: el desplazamiento de un actuador (también `.d`) y su velocidad. |  |  |
| Reservados | No se pueden usar como nombre de cota ni de variable: las funciones y constantes de esta lista y `j` (la unidad imaginaria). `t`, `ω`, `θ` y `α` son nombres libres; en un actuador y en una gráfica que simula, `t` es el tiempo. |  |  |

---

[Índice](README.md) · [7. Texto y cálculo](07-texto-y-calculo.md)
