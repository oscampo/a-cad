// Referencia de funciones y operadores de las formulas (cotas, textos, actuadores y graficas). Sin DOM.
// Es la fuente de la seccion «Funciones y operadores» de la ayuda y del capitulo del manual. Cada fila con ejemplo se comprueba
// en test/funcref.test.mjs evaluandolo con el motor real: si una funcion cambia y el ejemplo deja de dar el resultado anotado,
// la prueba falla. Fila: [nombre, que hace, ejemplo, resultado, modo]. Modo: 'n' numero (grados), 'm' admite vectores y
// matrices, 't' texto matematico tal como se teclea (las lineas se separan con «\n»; el resultado es el valor de la ultima salida «expr=»). Sin ejemplo: ''.

export const FUNC_GROUPS = [
  {
    title: 'Operadores',
    note: 'Sirven en cotas, textos (<code>x:…</code> y <code>expr=</code>), actuadores y gráficas.',
    rows: [
      ['<code>+ - * /</code>', 'Suma, resta, multiplicación y división. También <code>÷</code>; entre dos vectores, <code>·</code> es <code>dot</code> y <code>×</code> es <code>cross</code> (ver abajo).', '2+3*4', '14', 'n'],
      ['<code>^</code> (<code>**</code>)', 'Potencia.', '2^10', '1024', 'n'],
      ['Implícita', 'Un número pegado a un paréntesis, a π o a un nombre multiplica.', '3(4+1)', '15', 'n'],
      ['<code>√</code>', 'Raíz cuadrada de lo que sigue.', '√16', '4', 'n'],
      ['<code>;</code> y <code>, </code>', 'Separan los valores de una función de varios. <code>2,5</code> sin espacio es el número 2,5.', 'max(3; 8)', '8', 'n'],
      ['<code>&lt; &gt; &lt;= &gt;= == !=</code>', 'Comparan: dan 1 si se cumple y 0 si no. También <code>≤ ≥ ≠</code>. <code>==</code> y <code>!=</code> toleran el redondeo. Con un vector o una matriz comparan <b>elemento a elemento</b> (contra un número, o contra otra del mismo tamaño) y dan otra de 0 y 1: <code>[1, 5, 9] &gt; 4</code> es <code>[0, 1, 1]</code>.', '0.1+0.2==0.3', '1', 'n'],
      ['<code>a and b</code>, <code>a or b</code>, <code>not a</code>, <code>a xor b</code>', 'Operadores lógicos. Con barra se dibujan como símbolo y se calculan igual: <code>\\and</code> ∧, <code>\\or</code> ∨, <code>\\not</code> ¬, <code>\\xor</code> ⊕ (también <code>\\land \\lor \\lnot \\wedge \\vee \\neg \\oplus</code> y los caracteres <code>∧ ∨ ¬ ⊕</code>); sin barra se dibujan como palabra. Un valor es verdadero si no es 0; dan 1 o 0. Orden: primero la comparación, luego <code>not</code>, <code>and</code> y al final <code>or</code> y <code>xor</code>. <code>and</code> y <code>or</code> no calculan el segundo lado si el primero ya decide (como la rama que <code>if</code> no elige), así que <code>n &gt; 0 and f(n-1) &gt; 0</code> puede llamarse a sí misma. Son palabras reservadas.', '2>1 and not 3<2', '1', 'n'],
      ['<code>if(c; a; b)</code> (<code>si</code>)', 'Si la condición <code>c</code> no es 0 vale <code>a</code>, si no <code>b</code>. Solo calcula la rama elegida.', 'if(0==0; 0; 1/0)', '0', 'n'],
      ['<code>if(v>2; a; b)</code>', 'Con una condición vector o matriz elige <b>elemento a elemento</b> y da un vector del mismo tamaño. Cada rama es un número o un vector de ese tamaño, y solo se calcula si algún elemento la elige. Así una función propia con <code>if</code> recibe una columna: <code>s(h):if(h&gt;3000; 0.3; 20)</code> y <code>s(S_(:,2))</code>.', 'if([1,5,3]>2; 10; 20)', '[20, 10, 10]', 'm'],
      ['<code>a ≈ b</code> (<code>a ~~ b</code>)', 'Casi igual: 1 si |a − b| ≤ tolerancia × máx(1, |a|, |b|), si no 0. La tolerancia (1e-12 por defecto) se cambia en <b>Configuración</b>. Sirve para comparar resultados con redondeo; <code>==</code> sigue siendo la igualdad de la app. Con la misma tolerancia, un resultado sin unidades (o cada elemento de un vector o una matriz) distinto de 0 y con |x| ≤ tolerancia se muestra <code>≈0</code> (ruido de redondeo, no un cero exacto).', '0.1+0.2 ~~ 0.3', '1', 'n'],
    ],
  },
  {
    title: 'Constantes',
    rows: [
      ['<code>π</code> (<code>pi</code>)', 'Pi. Un valor que lleva π está en radianes.', 'π', '3.1416', 'n'],
      ['<code>e</code>', 'Número de Euler.', 'e', '2.7183', 'n'],
    ],
  },
  {
    title: 'Trigonometría',
    note: 'Los ángulos de los <b>textos de cálculo y las gráficas</b> van según la opción del dibujo <b>Configuración → Ángulos en</b>: en <b>radianes</b> (los dibujos nuevos: <code>sin(π/2)</code> da 1) o en <b>grados</b> (los dibujos anteriores, que no tienen la opción: <code>sin(30)</code> da 0.5). En grados, si el argumento lleva π o es un ángulo del dibujo (una cota angular como <code>A1</code> o <code>l3.ang</code>) va en radianes. Las <b>cotas</b> y los actuadores siempre van en grados; en una cota angular en radianes, todo va en radianes.',
    rows: [
      ['<code>sin</code> (<code>sen</code>), <code>cos</code>, <code>tan</code>', 'Seno, coseno y tangente.', 'sin(30)', '0.5', 'n'],
      ['', 'Con π, en radianes.', 'cos(π/3)', '0.5', 'n'],
      ['<code>sec</code>, <code>csc</code>, <code>cot</code>', 'Secante, cosecante y cotangente, con la misma regla.', 'sec(60)', '2', 'n'],
      ['<code>asin</code>, <code>acos</code>, <code>atan</code>', 'Inversas: devuelven grados (radianes si el dibujo está en radianes).', 'asin(0.5)', '30', 'n'],
      ['<code>atan2(y; x)</code>', 'Ángulo del punto (x, y) en grados, de −180 a 180.', 'atan2(1; -1)', '135', 'n'],
      ['<code>sinh</code>, <code>cosh</code>, <code>tanh</code>, <code>asinh</code>, <code>acosh</code>, <code>atanh</code>', 'Hiperbólicas (no usan ángulos).', 'cosh(0)', '1', 'n'],
      ['<code>deg(x)</code>', 'De radianes a grados.', 'deg(π)', '180', 'n'],
      ['<code>rad(x)</code>', 'De grados a radianes.', 'rad(180)', '3.1416', 'n'],
      ['<code>sind</code>, <code>cosd</code>, <code>tand</code>', 'Como sin, cos y tan, pero el ángulo siempre en grados (sin importar el modo del dibujo).', 'sind(30)', '0.5', 'n'],
      ['<code>asind</code>, <code>acosd</code>, <code>atand</code>', 'Inversas, con el resultado siempre en grados.', 'atand(1)', '45', 'n'],
    ],
  },
  {
    title: 'Raíces, potencias y logaritmos',
    rows: [
      ['<code>sqrt</code> (<code>raiz</code>, <code>√</code>)', 'Raíz cuadrada.', 'sqrt(2)', '1.4142', 'n'],
      ['<code>exp</code>', 'e elevado a x.', 'exp(1)', '2.7183', 'n'],
      ['<code>ln</code>', 'Logaritmo natural.', 'ln(e^2)', '2', 'n'],
      ['<code>log</code> (<code>log10</code>)', 'Logaritmo en base 10.', 'log(1000)', '3', 'n'],
      ['<code>abs</code>', 'Valor absoluto.', 'abs(-7)', '7', 'n'],
      ['<code>sign</code> (<code>signo</code>)', 'Signo: −1, 0 o 1.', 'sign(-3)', '-1', 'n'],
      ['<code>hypot(a; b; …)</code>', 'Raíz de la suma de los cuadrados.', 'hypot(3; 4)', '5', 'n'],
      ['<code>nthroot(x; n)</code>', 'Raíz n-ésima real: con x negativo y n impar da un negativo (x^(1/n) daría un complejo). Con unidades: nthroot(27\'m^3; 3) = 3 m.', 'nthroot(-27; 3)', '-3', 'n'],
      ['<code>log2</code>', 'Logaritmo en base 2.', 'log2(8)', '3', 'n'],
    ],
  },
  {
    title: 'Redondeo, mínimos y máximos',
    rows: [
      ['<code>round(x; n)</code> (<code>redondear</code>)', 'Redondea a <code>n</code> decimales (0 si se omite). La mitad se aleja del cero.', 'round(2.675; 2)', '2.68', 'n'],
      ['<code>floor</code> (<code>piso</code>)', 'Entero hacia abajo.', 'floor(-2.5)', '-3', 'n'],
      ['<code>ceil</code> (<code>techo</code>)', 'Entero hacia arriba.', 'ceil(2.1)', '3', 'n'],
      ['<code>trunc</code>', 'Quita los decimales.', 'trunc(-2.7)', '-2', 'n'],
      ['<code>mod(a; b)</code>', 'Resto de a entre b, con el signo de b.', 'mod(-7; 3)', '2', 'n'],
      ['<code>min(a; b; …)</code>, <code>max(a; b; …)</code>', 'El menor y el mayor de varios valores.', 'min(4; 1; 9)', '1', 'n'],
      ['<code>clamp(x; mín; máx)</code>', 'Recorta x al intervalo.', 'clamp(15; 0; 10)', '10', 'n'],
      ['<code>fix</code>', 'Hacia el cero (como trunc).', 'fix(-2.7)', '-2', 'n'],
      ['<code>rem(a; b)</code>', 'Resto de a entre b, con el signo de a (mod lleva el de b).', 'rem(-7; 3)', '-1', 'n'],
      ['<code>gcd(a; b)</code>, <code>lcm(a; b)</code>', 'Máximo común divisor y mínimo común múltiplo (enteros).', 'gcd(12; 18)+lcm(4; 6)', '18', 'n'],
      ['<code>factorial(n)</code>', 'n! (n entero de 0 a 170).', 'factorial(5)', '120', 'n'],
      ['<code>n!</code>', 'El factorial con su notación: <code>5!</code>, <code>(n+1)!</code>, <code>x^n/n!</code>. Se aplica antes que la potencia (<code>3!^2</code> es 36), y <code>!=</code> sigue siendo «distinto de».', '4!', '24', 'n'],
      ['<code>nchoosek(n; k)</code>', 'Combinaciones de n en k.', 'nchoosek(5; 2)', '10', 'n'],
      ['<code>rand()</code>, <code>rand(n)</code>, <code>rand(n; m)</code>', 'Números aleatorios uniformes en [0, 1): uno, una matriz de n×n o de n×m (<code>rand(1; 200)</code>, una fila). La secuencia es <b>reproducible</b>: cada cálculo del dibujo empieza en la misma semilla, para que una salida y su gráfica muestren los mismos valores.', 'size(rand(2; 3))', '[2, 3]', 'm'],
      ['<code>randn(…)</code>', 'Como rand, con distribución normal estándar (media 0, desviación 1). Para media μ y desviación s: <code>μ + s*randn(1; n)</code>.', 'numel(randn(1; 5))', '5', 'n'],
      ['<code>randi(imax; …)</code>, <code>randi([a, b]; …)</code>', 'Enteros aleatorios de 1 a imax, o de a a b; con n y m, una matriz.', 'min(randi([4, 4]; 1; 3))', '4', 'n'],
      ['<code>rng(semilla)</code>, <code>rng("shuffle")</code>', 'Cambia la semilla de rand, randn y randi desde ese punto de la lectura: otra secuencia, también reproducible. Con <code>"shuffle"</code>, una semilla nueva con cada cambio del dibujo (y con cada paso de <code>wfile</code>): para un juego o una simulación que no deba repetirse. Entre cambios se mantiene: la pantalla se redibuja con la misma tirada. Vale la semilla.', 'rng(7)', '7', 'n'],
    ],
  },
  {
    title: 'Vectores y matrices',
    note: 'Se escriben entre corchetes: la coma separa los elementos de una fila, el punto y coma empieza otra fila, y los decimales llevan punto. Se usan en los textos (<code>A:[1,2;3,4]</code>, <code>A=</code>); una cota puede leer un elemento (<code>D1 = x_2</code>).',
    rows: [
      ['<code>[1, 2, 3]</code>, <code>[1; 2; 3]</code>', 'Vector fila y vector columna.', '[1,2,3]^T', '[1; 2; 3]', 'm'],
      ['<code>[V; M]</code>, <code>[A, b]</code>', 'Por bloques: los elementos pueden ser vectores o matrices. La coma los pone lado a lado (mismo número de filas) y el punto y coma uno debajo del otro (mismo número de columnas).', 'V:[2,1]\nM:[1,3]\nF:[5;10]\n[V;M]^(-1)*F=', '[1; 3]', 't'],
      ['<code>a..b;n</code>', 'Rango: <code>n</code> valores de a hasta b, ambos incluidos, en un vector columna.', 'x:0..1;5\nx=', '[0; 0.25; 0.5; 0.75; 1]', 't'],
      ['<code>a..paso..b</code>', 'Rango con paso, sin pasar de b (el paso puede ser negativo).', 'x:10..-3..1\nx=', '[10; 7; 4; 1]', 't'],
      ['<code>x_i</code>, <code>A_(i,j)</code>', 'Elemento, contando desde 1. Los índices pueden ser fórmulas: <code>x_(i+1)</code>.', 'A:[1,2;3,4]\nA_(2,1)=', '3', 't'],
      ['<code>A_(i,:)</code>, <code>A_(:,j)</code>', 'Fila i y columna j.', 'A:[1,2;3,4]\nA_(:,2)=', '[2; 4]', 't'],
      ['<code>f(…)_(i,j)</code>, <code>[…]_(i,j)</code>', 'El índice también va detrás de una llamada o de una matriz escrita: el elemento (o la fila, la columna, la parte) del resultado, sin guardarlo antes en un nombre.', 'H(x,y):[2*x, y; y, 2]\nH(3,1)_(1,1)=', '6', 't'],
      ['<code>^T</code>', 'Transpuesta.', '[1,2;3,4]^T', '[1, 3; 2, 4]', 'm'],
      ['<code>+ -</code>', 'Entre matrices del mismo tamaño, o un número con cada elemento.', '[1,2]+10', '[11, 12]', 'm'],
      ['<code>*</code>', 'Producto matricial (o número por matriz).', '[1,2;3,4]*[5;6]', '[17; 39]', 'm'],
      ['<code>.* ./ .^</code>', 'Elemento a elemento.', '[1,2,3].^2', '[1, 4, 9]', 'm'],
      ['Funciones de un valor', 'Sobre una matriz, se aplican a cada elemento.', 'sqrt([4,9])', '[2, 3]', 'm'],
      ['<code>inv(A)</code>, <code>A^(-1)</code>', 'Inversa (avisa si es singular o no es cuadrada).', 'inv([2,0;0,4])', '[0.5, 0; 0, 0.25]', 'm'],
      ['<code>A^n</code>', 'Potencia entera de una matriz cuadrada.', '[1,1;0,1]^3', '[1, 3; 0, 1]', 'm'],
      ['<code>det</code>', 'Determinante.', 'det([1,2;3,4])', '-2', 'm'],
      ['<code>trace</code>', 'Traza: suma de la diagonal.', 'trace([1,2;3,4])', '5', 'm'],
      ['<code>diag</code>', 'De un vector, la matriz diagonal; de una matriz, su diagonal.', 'diag([1,2])', '[1, 0; 0, 2]', 'm'],
      ['<code>eye(n)</code>', 'Matriz identidad de n×n.', 'eye(2)', '[1, 0; 0, 1]', 'm'],
      ['<code>rows</code>, <code>cols</code>, <code>len</code>', 'Filas, columnas y número de elementos.', 'len([1,2;3,4])', '4', 'm'],
      ['<code>sum</code>, <code>prod</code>', 'Suma y producto de todos los elementos.', 'sum([1,2;3,4])', '10', 'm'],
      ['<code>mean</code>, <code>median</code>', 'Media y mediana.', 'median([4,1,3,2])', '2.5', 'm'],
      ['<code>std</code>, <code>variance</code>', 'Desviación estándar y varianza muestrales (entre n−1).', 'variance([2,4,4,4,5,5,7,9])', '4.5714', 'm'],
      ['<code>norm</code>', 'Norma euclidiana (de Frobenius en una matriz).', 'norm([3,4])', '5', 'm'],
      ['<code>min(x)</code>, <code>max(x)</code>', 'Con un solo vector: su menor y su mayor elemento.', 'max([4,1,9])', '9', 'm'],
      ['<code>cumsum</code>, <code>cumprod</code>', 'Suma y producto acumulados.', 'cumsum([1,2,3])', '[1, 3, 6]', 'm'],
      ['<code>dot(a; b)</code>', 'Producto punto. También se escribe <code>a · b</code> (o <code>a ⋅ b</code>), en cualquier orientación salvo columna por fila (<code>a · bᵀ</code>), que es el producto exterior, una matriz.', 'dot([1,2,3]; [4,5,6])', '32', 'm'],
      ['<code>cross(a; b)</code>', 'Producto cruz de vectores de 3 elementos. También se escribe <code>a × b</code>. Con tres vectores, <code>a×b×c</code> y <code>a·b×c</code> son ambiguos y dan error: usa paréntesis.', 'cross([1,0,0]; [0,1,0])', '[0, 0, 1]', 'm'],
      ['<code>dist(p; q)</code>', 'Distancia entre dos puntos (vectores del mismo tamaño, con sus unidades).', 'dist([0,0]; [3,4])', '5', 'n'],
    ],
  },
  {
    title: 'Construir y reordenar matrices',
    note: 'Las que reordenan conservan las unidades y los complejos.',
    rows: [
      ['<code>zeros(n; m)</code>, <code>ones(n; m)</code>', 'Matriz de ceros o de unos (de n×n con un solo valor).', 'zeros(2; 3)', '[0, 0, 0; 0, 0, 0]', 'm'],
      ['<code>linspace(a; b; n)</code>', 'n valores igualmente espaciados de a a b (100 si se omite n). <b>Da un vector fila</b>, como en MATLAB, a diferencia del rango <code>a..b;n</code>, que da uno columna: para una columna usa <code>linspace(a; b; n)^T</code> o el rango.', 'linspace(0; 1; 5)', '[0, 0.25, 0.5, 0.75, 1]', 'm'],
      ['<code>logspace(a; b; n)</code>', 'n valores de 10^a a 10^b en escala logarítmica (50 si se omite n).', 'logspace(0; 2; 3)', '[1, 10, 100]', 'm'],
      ['<code>numel(A)</code>, <code>size(A)</code>', 'Número de elementos (también de un vector de cadenas); [filas, columnas].', 'size([1,2,3;4,5,6])', '[2, 3]', 'm'],
      ['<code>transpose(A)</code>', 'Transpuesta (como A^T).', 'transpose([1,2;3,4])', '[1, 3; 2, 4]', 'm'],
      ['<code>sort(v)</code>', 'Ordena un vector de menor a mayor.', 'sort([3,1,2])', '[1, 2, 3]', 'm'],
      ['<code>flip(v)</code>, <code>fliplr(A)</code>, <code>flipud(A)</code>', 'Invierte el orden: un vector; las columnas (izquierda-derecha); las filas (arriba-abajo).', 'fliplr([1,2;3,4])', '[2, 1; 4, 3]', 'm'],
      ['<code>repmat(A; n; m)</code>', 'Repite A n veces hacia abajo y m hacia la derecha. Con una cadena o un vector de cadenas (un vector de cadenas es una lista, sin filas ni columnas) da n·m copias en una lista: <code>repmat(""; 1; 24)</code> son 24 cadenas vacías.', 'repmat([1,2]; 2; 2)', '[1, 2, 1, 2; 1, 2, 1, 2]', 'm'],
      ['<code>reshape(A; n; m)</code>', 'Los mismos elementos en n×m, tomados por columnas.', 'reshape([1,2,3,4,5,6]; 3; 2)', '[1, 4; 2, 5; 3, 6]', 'm'],
      ['<code>horzcat(A; B; …)</code>, <code>vertcat(A; B; …)</code>', 'Lado a lado y uno debajo del otro (como [A, B] y [A; B]). Con cadenas y vectores de cadenas los une en un solo vector de cadenas: <code>nm:horzcat(nm; "x")</code> lo agranda.', 'vertcat([1,2]; [3,4])', '[1, 2; 3, 4]', 'm'],
      ['<code>kron(A; B)</code>', 'Producto de Kronecker.', 'kron([1,2]; [1;1])', '[1, 2; 1, 2]', 'm'],
      ['<code>any(v)</code>', '1 si algún elemento no es 0.', 'any([0,0,3])', '1', 'n'],
      ['<code>find(v)</code>', 'Las posiciones (desde 1; en una matriz, por columnas) de los elementos que no son 0; 0 si no hay ninguno. Con una comparación, qué elementos cumplen: <code>find(v > 100)</code> da las posiciones, y <code>v_(find(v > 100))</code> los valores.', 'find([4,120,7,300] > 100)', '[2, 4]', 'm'],
    ],
  },
  {
    title: 'Álgebra lineal',
    note: 'Con números reales (inv, det, linsolve y eig también con complejos). eig admite hasta 12×12.',
    rows: [
      ['<code>linsolve(A; b)</code>', 'x tal que A·x = b. Si A no es cuadrada, por mínimos cuadrados.', 'linsolve([2,1;1,3]; [3;5])', '[0.8; 1.4]', 'm'],
      ['<code>rank(A)</code>', 'Rango.', 'rank([1,2;2,4])', '1', 'n'],
      ['<code>cond(A)</code>', 'Número de condición (con valores singulares).', 'cond([1,0;0,2])', '2', 'n'],
      ['<code>pinv(A)</code>', 'Pseudoinversa (vale con matrices singulares o no cuadradas).', 'pinv([1,2;2,4])', '[0.04, 0.08; 0.08, 0.16]', 'm'],
      ['<code>eig(A)</code>', 'Valores propios, en una columna; complejos si los hay.', 'eig([2,1;1,2])', '[1; 3]', 'm'],
      ['', '', 'eig([0,1;-1,0])=', '[-1j; 1j]', 't'],
    ],
  },
  {
    title: 'Diferencias, acumulados e integrales',
    rows: [
      ['<code>diff(v)</code>', 'Diferencias entre elementos seguidos.', 'diff([1,4,9,16])', '[3, 5, 7]', 'm'],
      ['<code>cummax(v)</code>, <code>cummin(v)</code>', 'Máximo y mínimo acumulados.', 'cummax([1,3,2,5,4])', '[1, 3, 3, 5, 5]', 'm'],
      ['<code>mode(v)</code>', 'El valor más repetido (con empate, el menor).', 'mode([1,2,2,3,3])', '2', 'n'],
      ['<code>trapz(x; y)</code>, <code>cumtrapz(x; y)</code>', 'Integral por trapecios de datos (y acumulada). Con un solo vector, paso 1.', 'trapz([0,1,2]; [0,1,4])', '3', 'n'],
      ['<code>integral(expr; x; a; b)</code>', 'Integral de una expresión con la variable x, entre a y b (numérica, adaptativa). Como en fzero, la variable se nombra. También con la notación <code>int_0^3 x^2 dx</code> (se dibuja ∫): el diferencial cierra el integrando y dice la variable, y se anidan (<code>int_0^2 int_0^x y dy dx</code>). Con unidades: las de expr por las de x.', 'integral(x^2; x; 0; 3)', '9', 'n'],
      ['<code>sumatoria(expr; k; a; b)</code>, <code>productoria(expr; k; a; b)</code>', 'La suma (o el producto) de expr con k = a, a+1, …, b (enteros, sin unidades); vacía vale 0 (1). Se escribe también con la notación <code>sum_(k=1)^8(k^2)</code> y <code>prod_(k=1)^n(k)</code> (se dibujan Σ y Π; el sumando va entre paréntesis). Dentro, k sirve también de índice: <code>sum_(i=1)^3(v_i)</code>. Los términos pueden ser <b>vectores o matrices</b>: la suma es la de matrices y el producto, el de matrices en el orden de k (por ejemplo, la fórmula de Sylvester con <code>\\sum</code> y <code>\\prod</code>). El índice puede llamarse <code>j</code>.', 'sum_(k=1)^8(k^2)', '204', 'n'],
    ],
  },
  {
    title: 'Interpolación y polinomios',
    note: 'Un polinomio es el vector de sus coeficientes, del mayor grado al menor: [1, 0, -2] es x² − 2.',
    rows: [
      ['<code>interp1(xs; ys; x)</code>', 'Interpolación lineal en una tabla (x un número o un vector; conserva las unidades de ys). Fuera de la tabla da ⚠; con <code>interp1(xs; ys; x; "extrap")</code> extrapola con el primer o el último tramo.', 'interp1([0,1,2]; [0,10,40]; 1.5)', '25', 'n'],
      ['<code>interp1</code> con <code>"spline"</code>', 'Interpolación <b>cúbica</b> (spline, como en MATLAB): una curva suave que pasa por todos los puntos de la tabla, con primera y segunda derivada continuas. Con 3 puntos es la parábola que pasa por ellos. Para graficarla, un vector de x denso: <code>tt:0..0.01..6</code> y la serie <code>interp1(xs; ys; tt; "spline") vs tt</code>. También admite <code>"extrap"</code>.', 'interp1([0,1,2,3]; [0,1,8,27]; 1.5; "spline")', '3.375', 'n'],
      ['<code>polyval(p; x)</code>', 'Valor del polinomio en x.', 'polyval([1,0,-2]; 3)', '7', 'n'],
      ['<code>roots(p)</code>', 'Raíces (columna); complejas si las hay. Los coeficientes van <b>del mayor grado al menor</b>, como en MATLAB; <code>polyroots</code> de SMath los toma al revés (del término independiente al mayor grado): con un vector escrito así, usa <code>roots(flip(p))</code>.', 'roots([1,-6,11,-6])', '[3; 2; 1]', 'm'],
      ['', '', 'roots([1,0,1])=', '[1j; -1j]', 't'],
      ['<code>polyfit(x; y; n)</code>', 'Polinomio de grado n por mínimos cuadrados.', 'polyfit([0,1,2]; [1,3,5]; 1)', '[2, 1]', 'm'],
      ['<code>conv(p; q)</code>', 'Producto de polinomios.', 'conv([1,1]; [1,-1])', '[1, 0, -1]', 'm'],
      ['<code>polyder(p)</code>, <code>polyint(p)</code>', 'Derivada e integral (con constante 0).', 'polyder([1,2,3])', '[2, 2]', 'm'],
    ],
  },
  {
    title: 'Funciones propias',
    note: 'Se definen en un texto y se usan en las salidas, en las variables y en las cotas. Pueden llamar a otras funciones y a sí mismas.',
    rows: [
      ['<code>f(x):…</code>', 'Función de un parámetro.', 'f(x):x^2+1\nf(3)=', '10', 't'],
      ['<code>g(a; b):…</code>', 'Varios parámetros, separados por <code>;</code> o <code>,</code>.', 'g(a; b):a*b+1\ng(2; 5)=', '11', 't'],
    ],
  },
  {
    title: 'Números complejos',
    note: '<code>j</code> es la unidad imaginaria (<code>3+4j</code>); un número también lleva el sufijo: <code>2.5j</code> o <code>2.5i</code> (la letra <code>i</code> sola sigue siendo una variable). La raíz de un negativo da un complejo: <code>sqrt(-4)</code> es <code>2j</code>, <code>ln(-1)</code> es <code>πj</code> y una base negativa con exponente no entero da un complejo. Valen las operaciones, las potencias, las funciones (sin, exp, ln, sqrt…), las matrices (inv, det, producto) y las unidades (una impedancia en Ω). Con complejos solo se compara con <code>==</code> y <code>!=</code>. Una cota, una gráfica o la condición de un if necesitan un real: abs, angle, real o imag lo dan.',
    rows: [
      ['<code>abs(z)</code>', 'Módulo.', 'abs(3+4j)', '5', 'n'],
      ['<code>angle(z)</code>', 'Argumento (en grados o radianes, según el dibujo).', 'angle(1+1j)', '45', 'n'],
      ['<code>real(z)</code>, <code>imag(z)</code>', 'Parte real e imaginaria.', 'real((1+2j)*(3-1j))', '5', 'n'],
      ['', '', 'imag((1+2j)*(3-1j))', '5', 'n'],
      ['<code>conj(z)</code>', 'Conjugado: z·conj(z) = |z|².', 'real((3+4j)*conj(3+4j))', '25', 'n'],
    ],
  },
  {
    title: 'Cadenas',
    note: 'Una cadena va entre comillas: <code>"Cumple"</code> (sirven las “ ” del iPad; <code>""</code> dentro es una comilla). Se unen con <code>+</code> y se comparan con <code>==</code> y <code>!=</code>; un número se convierte con <code>num2str</code> (con su unidad). <code>["a", "b"]</code> es un vector de cadenas (<code>v_2</code> es la segunda). En el resultado se muestran entre comillas tipográficas. Para un mensaje de verificación: <code>if(σ&lt;Sy, "Cumple", "No cumple")</code>.',
    rows: [
      ['<code>num2str(x; n)</code>, <code>string(x)</code>', 'Un número como texto, con su unidad y como lo muestra la app (n decimales fijos si se da).', '"Tensión: " + num2str(210.254\'MPa)=', '“Tensión: 210.254 MPa”', 't'],
      ['<code>sprintf(formato; …)</code>', 'Formato: %d, %f, %.2f, %e, %g, %s, %%. Sin unidades: divide por la unidad que quieres (F/1\'kN).', 'sprintf("%.1f kN"; 12.345)=', '“12.3 kN”', 't'],
      ['<code>str2double(s)</code>', 'El número escrito en una cadena (solo un número: <code>"3.25"</code>, <code>"-2e3"</code>).', 'str2double("3.25")*2', '6.5', 'n'],
      ['<code>str2num(s)</code>', 'Calcula la cadena como una expresión, como en MATLAB: puede ser un número, una cuenta, una matriz, una cantidad con unidades o usar variables definidas <b>antes</b> en el dibujo (y funciones). Si no se entiende, da ⚠ con el motivo. Para leer solo un número, <code>str2double</code>.', 'str2num("2+3")*2', '10', 'n'],
      ['<code>eval(s)</code>', 'Ejecuta la cadena como instrucciones (como <code>seq</code>: pasos separados por <code>;</code>, con <code>a:2</code> para variables locales) y vale el último paso. Sirve para una cadena que es una definición: <code>eval("q:[1,2;3,4]")</code> da la matriz, pero <code>q</code> no queda definida en el dibujo (para guardarla, <code>M:eval(s)</code>). Un <code>=</code> al final pide el valor, como en un texto: <code>eval("q_(2,2)=")</code> es <code>q_(2,2)</code>. Ve las variables definidas <b>antes</b>. Puede usar <code>wfile</code>, <code>rfile</code> y <code>play</code> (<code>str2num</code>, que es solo de expresiones, no).', 'eval("a:2; a*3")', '6', 'n'],
      ['<code>strcat(a; b; …)</code>', 'Une cadenas (como +).', 'strcat("A"; "-"; "CAD")=', '“A-CAD”', 't'],
      ['<code>typeof(x)</code>, <code>isa(x; "tipo")</code>', 'Qué es lo que llegó a una función: <code>"number"</code>, <code>"string"</code>, <code>"strings"</code>, <code>"matrix"</code>, <code>"complex"</code>, o un objeto del dibujo (<code>"point"</code>, <code>"line"</code>, <code>"circle"</code>, <code>"arc"</code>, <code>"ellipse"</code>, <code>"spline"</code>, <code>"contour"</code>, <code>"group"</code>), un texto (<code>"text"</code>) o una cota (<code>"dimension"</code>). <code>isa</code> da 1 si es de ese tipo y 0 si no; <code>isa(x; "earc")</code> da 1 solo para un arco elíptico (que <code>typeof</code> también llama <code>"ellipse"</code>, como a la elipse completa: pregunta primero por <code>"earc"</code>). Sirven con <code>varargin</code>: <code>if isa(varargin_1; "line"): …</code>.', 'typeof("a")=', '“string”', 't'],
      ['<code>error("mensaje")</code>', 'Detiene el cálculo con ese mensaje, para validar lo que recibe una función: <code>else: error("solo se admite T, L o R")</code>. El mensaje sale marcado en el texto, con el nombre de la función.'],
      ['<code>upper</code>, <code>lower</code>, <code>strtrim</code>, <code>reverse</code>', 'Mayúsculas, minúsculas, sin espacios en los extremos, al revés.', 'upper("abc")=', '“ABC”', 't'],
      ['<code>strrep(s; viejo; nuevo)</code>, <code>replace(s; viejo; nuevo)</code>', 'Reemplaza todas las apariciones.', 'strrep("a-b-c"; "-"; "+")=', '“a+b+c”', 't'],
      ['<code>isempty(s)</code>', '1 si la cadena está vacía (o todas las de un vector de cadenas); un número o un vector nunca lo están.', 'isempty("")', '1', 'n'],
      ['<code>strsplit(s; sep)</code>, <code>strjoin(v; sep)</code>', 'Parte una cadena en un vector de cadenas (por espacios si no se da sep) y las vuelve a unir.', 'strjoin(strsplit("a,b,c"; ","); " | ")=', '“a | b | c”', 't'],
      ['<code>strlength(s)</code>', 'Número de caracteres.', 'strlength("hola")', '4', 'n'],
      ['<code>contains</code>, <code>startsWith</code>, <code>endsWith</code>', '1 si la cadena contiene, empieza o termina con el patrón.', 'contains("hola mundo"; "mun")', '1', 'n'],
      ['<code>strfind(s; patrón)</code>', 'Posiciones (desde 1) donde aparece el patrón; 0 si no aparece.', 'strfind("abcabc"; "bc")', '[2, 5]', 'm'],
      ['<code>strcmp(a; b)</code>, <code>strcmpi(a; b)</code>', '1 si son iguales (strcmpi, sin distinguir mayúsculas).', 'strcmpi("Abc"; "aBC")', '1', 'n'],
      ['<code>extractBefore</code>, <code>extractAfter</code>, <code>extractBetween</code>', 'Lo que hay antes o después de un patrón (o de una posición), o entre dos; con dos números, entre esas posiciones (incluidas).', 'extractAfter("x=10"; "=")=', '“10”', 't'],
      ['', 'Entre dos posiciones.', 'extractBetween("abcdef"; 2; 4)=', '“bcd”', 't'],
    ],
  },
  {
    title: 'Programas',
    note: 'Pasos en orden y ciclos dentro de una fórmula. Dentro, <code>s:valor</code> asigna una variable <b>local</b>: vale solo en esa fórmula (no crea variables del documento ni cambia las de afuera). Se pueden escribir en varias líneas, con sangría, y se dibujan como se escribieron. Un ciclo tiene un tope de 100 000 vueltas y 1,5 s: si lo pasa, avisa en vez de congelar la app.',
    rows: [
      ['<code>seq(a; b; …; r)</code>', 'Hace los pasos en orden y vale el último.', 'seq(a:2; b:a^2; a+b)', '6', 'n'],
      ['<code>for(i; inicio..fin; cuerpo)</code>', 'Repite el cuerpo con i = inicio, inicio+1, … hasta fin (si fin < inicio, ninguna vez). Con paso, <code>inicio..paso..fin</code> (<code>0..0.1..1</code>; con paso negativo baja: <code>10..-1..1</code>). Con un vector en lugar del rango, i toma cada elemento. Vale lo que dio la última vuelta (0 si no hubo ninguna). Es una pieza de una expresión: lo que asigna dentro es local a ella y no crea variables del dibujo. Para llevarlo afuera, entrégalo con <code>seq(…; resultado)</code> (<code>a:seq(for(i; 2..n; a_i:A_(i,i-1)); a)</code>) o escribe un bloque <code>%</code> con <code>for i in …:</code>.', 'suma2(n):seq(s:0; for(i; 1..n; s:s+i^2); s)\nsuma2(10)=', '385', 't'],
      ['<code>while(condición; cuerpo)</code>', 'Repite el cuerpo mientras la condición se cumpla. Para varios pasos en el cuerpo, <code>seq(…)</code>.', 'seq(k:0; while(k^2<50; k:k+1); k)', '8', 'n'],
      ['<code>break()</code>, <code>continue()</code>', 'Dentro de un for o un while: <code>break()</code> sale del ciclo; <code>continue()</code> pasa a la vuelta siguiente. En un script se escriben solos en su línea: <code>break</code>, <code>continue</code>.', 'seq(s:0; for(i; 1..10; seq(if(i > 3; break(); 0); s:s + i)); s)', '6', 'n'],
      ['<code>return(x)</code>', 'Termina la función (o el script) con el valor x, sin seguir. En un script, <code>return x</code>.', 'seq(return(5); 7)', '5', 'n'],
      ['<code>v_i:valor</code>, <code>A_(i,j):valor</code>, <code>A_(2..3,1):valor</code>, <code>A_(:,2):[…]</code>', 'Asigna un elemento, o un rango de filas y columnas (<code>:</code> es todo, <code>end</code> el último), de un vector o de una matriz (también de cadenas o con celdas de distinto tipo) dentro de un programa, sobre una copia local: la variable del documento no cambia afuera. Un valor para todas las celdas del rango, o uno de la misma forma (un vector sirve en una fila o una columna). Un índice más allá del final agranda la matriz (<code>A_(end+1,1):x</code> agrega una fila): con ceros (con cadenas vacías en un vector de cadenas, o si el dibujo lo pide con la casilla del editor de matrices) (sirve para armar un vector en un <code>for</code>: si la variable no existía o tiene un solo elemento, crece como columna). Un texto en una matriz numérica la deja con celdas de distinto tipo. Un destino numérico con unidades no recibe otra magnitud; un vector de ceros sin unidades toma la del primer valor.', 'seq(p:[1,2,3]; p_2:7; sum(p))', '11', 'n'],
    ],
  },
  {
    title: 'Dibujar desde un script',
    note: 'Un texto de cálculo puede <b>dibujar</b>: <code>point</code>, <code>line</code> y <code>circle</code> crean puntos, líneas y círculos y devuelven su <b>nombre</b> (una cadena), con el que los demás se refieren a ellos. Lo generado lo gobierna el script: sus puntos son fijos, se identifican por su nombre (local al texto que los dibuja; desde otro texto se usa la <b>variable</b> que lo guarda, sin comillas: <code>s1:line(p5, pto2)</code>, y se sabe de qué texto viene; en un spline y entre comillas el nombre sigue siendo local al texto) y se actualizan solos cuando cambian las variables que el script lee. Puedes ponerles cotas y relaciones, pero no moverlos, recortarlos ni borrarlos a mano: se cambia la llamada, o se pasa el texto a <b>Ejecución manual</b> (casilla en sus propiedades): el texto queda en un marco con un botón ▶, solo dibuja al pulsarlo y lo dibujado es <b>libre</b> (elementos normales, en un grupo nuevo, sin ligas con el script: se pueden mover, borrar y restringir, y no se regeneran). Cada pulsación suma otro grupo, no reemplaza al anterior. Al marcar la casilla, lo que el texto ya dibujaba en vivo se libera tal cual (mismos elementos, con sus cotas y restricciones). Una <b>función tuya</b> también puede dibujar: se llama asignando el resultado, <code>r:f(x)</code> (un enunciado con «=» solo muestra y no dibuja); <code>r</code> es lo que la función devuelve y lo que crea por dentro se llama como <code>r.pa</code>, <code>r.pb</code>…, con el nombre de su variable local. Un punto del dibujo (<code>p5</code>) o uno generado se pasa como argumento, y dentro la función lee <code>p.x</code> y <code>p.y</code>. Lo que la función dibujó en sus variables locales se lee desde fuera como parte de <code>r</code>: <code>r.pa</code> es el punto y <code>r.pa.x</code> su coordenada (también sirve como argumento: <code>line(r.pa; q)</code>); los números locales (<code>w</code>) no salen, siguen siendo locales. Un punto que dibujaste tú (<code>p5</code>) también sirve como extremo de una línea, de un arco o de un spline, o como centro de un círculo: <code>line(p5; pto2)</code>; si lo mueves, lo que se dibuja lo sigue (con un arco, sus dos extremos deben seguir a la misma distancia del centro). Una cota entre dos cosas generadas pasa a ser de referencia. Si quitas una llamada, lo que dibujaba desaparece. La variable que guarda lo que dibujas tiene las mismas propiedades que los elementos del dibujo: <code>p.x</code>, <code>p.y</code> en un punto; <code>l.L</code> (o <code>l.len</code>) y <code>l.ang</code> en una línea; <code>c.r</code>, <code>c.d</code>, <code>c.x</code>, <code>c.y</code> en un círculo; <code>r</code>, <code>x</code>, <code>y</code> en un arco. Se calculan de lo que pidió el script (no se leen del dibujo), valen más abajo en el orden de lectura y, si una variable se llama como un elemento del dibujo (<code>p1</code>), la variable manda. Si el texto lee una cota de referencia que mide lo que él mismo dibuja, es un lazo: la app avisa y deja lo generado como estaba. Al seleccionar algo generado, la barra de estado dice de qué texto viene (tócala para verlo) y el texto se resalta. Como siempre en el orden de lectura, el script va arriba o a la izquierda de lo que lo lee.',
    rows: [
      ['<code>point(x; y)</code>, <code>point("A"; x; y)</code>', 'Crea un punto en (x, y), en unidades del dibujo, y devuelve su nombre. Es fijo. Sin etiqueta se llama como la variable a la que lo asignas (<code>a:point(10; 5)</code> es el punto «a»); si un enunciado crea varios (un for, una función), el primero lleva ese nombre y los demás «a#2», «a#3»… Con la etiqueta, el nombre es el que escribes. El nombre es local al texto.', 'a:point(10; 5)\na=', '“a”', 't'],
      ['<code>line(a; b)</code>, <code>line(a; b; "eje")</code>', 'Una línea entre dos puntos ya creados con point (por su nombre o por la variable que lo guarda). El tipo de línea es opcional ("eje", "oculta"…); sin él, continua.', 'line("A"; "B")=', '“A-B”', 't'],
      ['<code>circle(c; r)</code>, <code>circle(c; r; "oculta")</code>', 'Un círculo con centro en el punto c (creado con point) y radio r. El tipo de línea es opcional.', 'circle("A"; 4)=', '“o(A)”', 't'],
      ['<code>arc(c; a; b)</code>', 'Un arco con centro en el punto c y extremos a y b (creados con point), de a a b en sentido antihorario. a y b deben estar a la misma distancia de c, que es el radio. Con tipo de línea opcional.', 'arc("O"; "A"; "B")=', '“arc(O,A-B)”', 't'],
      ['<code>ellipse(c; a; b)</code>', 'Una elipse de centro c, con a en el extremo del eje 1 y b en un punto del eje 2 (su distancia al eje 1 es el semieje menor); los tres son puntos creados con point. Con tipo de línea opcional.', 'ellipse("C"; "A"; "B")=', '“ellipse(C,A,B)”', 't'],
      ['<code>earc(c; a; b; p1; p2)</code>', 'El arco elíptico de esa elipse que va de p1 a p2 en sentido antihorario; p1 y p2 deben estar sobre la elipse (si no, la app avisa). Con tipo de línea opcional.', 'earc("C"; "A"; "B"; "P"; "Q")=', '“earc(C,A,B,P,Q)”', 't'],
      ['<code>spline(["A", "B", "C"])</code>', 'Un spline por los puntos nombrados (al menos 2), creados con point. Un segundo texto "cerrado" lo cierra (al menos 3 puntos); otro, el tipo de línea: <code>spline(["A", "B", "C"]; "cerrado"; "eje")</code>.', 'spline(["A", "B", "C"])=', '“spline(A,B,C)”', 't'],
      ['<code>contour(l1; a1; l2)</code>', 'Agrupa como un <b>contorno</b> los elementos que se dan: variables que guardan una línea, un arco, una elipse o un spline dibujados por el script (al menos 2). Un texto suelto es el nombre del grupo: <code>k:contour(ab; bc; cd; da; "perfil")</code>. Se define por los <b>elementos</b> y no por los puntos, porque entre dos puntos pueden pasar varios (una línea y un arco) y un mismo punto estar en más de un contorno. El grupo es generado como lo que agrupa: cambia los elementos de la llamada y cambian sus miembros; si quitas la llamada, se disuelve y sus elementos quedan sueltos. Si un elemento no se dibujó, o ya está en otro grupo, la app avisa. Se asigna como las demás (<code>k:contour(…)</code>).', 'ab:line("A"; "B")\nbc:line("B"; "C")\ncontour(ab; bc)=', '“contour(2)”', 't'],
      ['', 'Un rectángulo que depende de w y h: cámbialos y se redibuja.', 'w:40\nh:30\np1:point(0; 0)\np2:point(w; 0)\np3:point(w; h)\np4:point(0; h)\ns1:line(p1; p2)\ns2:line(p2; p3)\ns3:line(p3; p4)\ns4:line(p4; p1)=', '“p4-p1”', 't'],
    ],
  },
  {
    title: 'Ecuaciones',
    note: 'Se resuelven numéricamente (Levenberg-Marquardt): desde un valor inicial se busca el valor que cumple la ecuación. Con varias raíces da la más cercana al valor inicial; si no encuentra una, avisa. <code>fzero</code> resuelve una ecuación dentro de cualquier fórmula; <code>solve</code>, un sistema, y va sola en una línea de un texto terminada en <code>=</code> (sus reglas completas, metas sobre el dibujo incluidas, en <a href="07-texto-y-calculo.md#orden-de-lectura" data-help="calc" data-topic="Orden de lectura">Orden de lectura</a> en Texto y cálculo).',
    rows: [
      ['<code>fzero(ecuación; x; inicial)</code>', 'El valor de x que cumple la ecuación, escrita con <code>==</code> (<code>x^2 == 2</code>) o como una expresión que vale 0 (<code>x^2-2</code>). El valor inicial lleva las unidades de x; sin él usa el valor de x en ese punto, o 1.', 'fzero(x^2 == 2; x; 1)', '1.4142', 'm'],
      ['', 'Con unidades: la fuerza que da un momento de 30 kN·m con un brazo de 2 m (en kN).', "fzero(F*2'm == 30'kN*'m; F; 1'kN)/(1'kN)", '15', 'm'],
      ['<code>ode(derivadas; t; [estados]; [iniciales]; a; b)</code>', 'Resuelve un sistema de <b>ecuaciones diferenciales</b> y′ = f(t, y) de a hasta b (numérico, paso adaptativo, tolerancia relativa 10⁻⁶). Las derivadas son un vector con una expresión por estado, escritas con la variable independiente y los nombres de los estados, como en <code>fzero</code>; usan las variables y las funciones del dibujo. La salida es una matriz con una fila <code>[t, y₁, y₂, …]</code> por instante (201 filas por defecto). Una ecuación de orden mayor se escribe como sistema: <code>x″ = −x</code> son los estados <code>[x; v]</code> con las derivadas <code>[v; -x]</code>. Sin unidades por ahora.', 'ode(-y; t; y; 1; 0; 1; 2)', '[0, 1; 0.5, 0.6065; 1, 0.3679]', 'm'],
      ['<code>ode(…; n)</code>, <code>ode(…; n; parada)</code>', 'n es el número de tramos iguales de la salida (n + 1 filas) y parada una condición, como <code>h&lt;=0</code>: la integración termina donde se cumple y la última fila es ese instante. Si la derivada no se puede calcular en un punto (por ejemplo, fuera de una tabla), el paso se achica; si no hay forma de seguir, avisa en qué t. Las filas se grafican como columnas: <code>S_(:,2) vs S_(:,1)</code>.', '', '', ''],
      ["<code>odesolve([ecuaciones]; [condiciones]; [y(t); …]; a; b)</code>", "Lo mismo que <code>ode</code>, con las ecuaciones <b>escritas como en el papel</b>: <code>m*v'(t) == …</code>, <code>v(t) == h'(t)</code> (o <code>deriv(v(t), t)</code>); las condiciones iniciales <code>h(0) == h_{0}</code> (y <code>v'(0) == …</code> en las de orden mayor); y las funciones desconocidas con su variable, <code>[h(t); v(t)]</code>, que dan el orden de las columnas de la salida <code>[t, h, v]</code>. Cada ecuación lleva un solo <code>==</code> y puede mezclar las derivadas (son lineales en ellas: se despejan numéricamente en cada paso, así valen tus funciones y tablas). Una ecuación de orden mayor pasa sola a primer orden: <code>x''(t) == -x(t)</code> da las columnas <code>[t, x, x']</code>. Como en <code>ode</code>, después puedes dar los tramos y una condición de parada con las incógnitas (<code>h(t)&lt;=0</code>). Las condiciones son en el instante donde empieza el intervalo, una por estado. Una ecuación o una condición puede ser el <b>nombre de una fórmula</b> definida antes: con <code>Ec1::m*v'(t) == …</code> y <code>C1::h(0) == h_{0}</code>, vale <code>odesolve([Ec1; Ec2]; [C1; C2]; …)</code>, y se mezclan con las escritas ahí. Sin unidades por ahora. Tarda casi lo mismo que <code>ode</code>, que sigue siendo la forma explícita.", "odesolve([y'(t) == -y(t)]; [y(0)==1]; [y(t)]; 0; 1; 2)", '[0, 1; 0.5, 0.6065; 1, 0.3679]', 'm'],
      ['<code>solve(ec1; ec2; x; y)=</code>', 'Resuelve un sistema: las expresiones con <code>==</code> son las ecuaciones y los nombres sueltos, las incógnitas (al menos tantas ecuaciones como incógnitas). Cada incógnita se define antes con su valor inicial, que fija su unidad; la salida muestra la solución y, desde esa línea, cada incógnita vale su solución. Si no la encuentra, da ⚠: prueba otros valores iniciales.', 'x:1\ny:1\nsolve(x+y==10; x-y==2; x; y)=\nx*y=', '24', 't'],
      ['', 'Un sistema no lineal: dos números con producto 12 y suma 7. Con otros valores iniciales puede dar la otra solución (a = 3, b = 4).', 'a:2\nb:2\nsolve(a*b==12; a+b==7; a; b)=\na=', '4', 't'],
      ['', 'Con unidades: una fuerza por un brazo dan 30 kN·m, y la fuerza es 3 kN por cada metro del brazo.', "F:1'kN\nL:1'm\nsolve(F*L==30'kN*'m; F==3*L*'kN/'m; F; L)=\nL/(1'm)=", '3.162', 't'],
      ['<code>solve([ec1; ec2], [x; y])=</code>', 'Lo mismo con dos vectores columna, las ecuaciones y las incógnitas: para un sistema grande que no cabe en una línea. La salida es un vector <code>[x=…; y=…]</code>. Con coma decimal: <code>solve([ec1 | ec2]; [x | y])=</code>.', 'x:1\ny:1\nsolve([x+y==3; x-y==1], [x; y])=\nx=', '2', 't'],
    ],
  },
  {
    title: 'Cálculo simbólico',
    note: 'Una línea que termina en <code>==</code> se calcula de forma <b>simbólica</b> y se dibuja con <b>≡</b>: el resultado es una fórmula, no un número (<code>=</code> sigue dando el número, con los valores de ese punto). Las variables que ya tienen valor siguen como símbolos (<code>a*x^2</code> da <code>a·x²</code>), así el resultado vale aunque cambien. Antes de mostrarse, cada resultado se <b>comprueba con números</b> en varios puntos; si no coincide con la expresión, sale ⚠ en vez de un resultado dudoso. El motor (Compute Engine) se descarga la primera vez que se usa (unos 2 MB; mientras llega, la salida muestra «…»); después funciona sin conexión. Con «Ángulos en grados», sin, cos y tan reciben grados también aquí (la derivada de sin(x) lleva π/180).',
    rows: [
      ['<code>expr==</code>', 'Simplifica: el resultado simbólico de la expresión.', '(x^2-1)/(x-1)==', 'x+1', 't'],
      ['<code>deriv(expr; x)</code>, <code>deriv(expr; x; n)</code>', 'Derivada respecto de x (de orden n, de 0 a 50; el orden 0 es la expresión misma, y n puede ser una variable del dibujo). Se dibuja d/dx. Con <code>==</code>, la fórmula; con <code>=</code>, su valor en el valor que x tiene en ese punto, con las unidades de la expresión divididas por las de x: hasta el orden 4 con diferencias finitas (numérica) y, de ahí en adelante, con la derivada simbólica exacta evaluada en el punto (las diferencias finitas pierden una o dos cifras por orden).', 'deriv(x^2*y; x)==', '2*x*y', 't'],
      ["<code>f'(x)</code>, <code>f''(x)</code>", "La derivada de una función tuya <code>f</code> de un parámetro, cuando no definiste una <code>f'</code> propia (si la defines, manda la tuya, como siempre con las primas). <code>f'(2)=</code> es su valor en 2 y <code>f'(x)==</code> la fórmula; <code>f''</code>, <code>f'''</code>… son las derivadas de orden 2, 3… Equivale a <code>deriv(f(x); x; n)</code>, y el argumento puede ser una expresión (<code>f'(2*x)==</code> deriva f y la evalúa en 2x). Con varios parámetros usa <code>deriv</code>.", "f(x):x^3\nf'(2)=", '12', 't'],
      ['', 'El valor de la derivada en x = 3.', 'x:3\nderiv(x^2; x)=', '6', 't'],
      ['', 'Segunda derivada.', 'deriv(x^3; x; 2)==', '6*x', 't'],
      ['', 'De una función del documento: se usa su fórmula. Con <code>g(x):deriv(f(x); x)==</code> la fórmula de g es la derivada (exacta, y se calcula una sola vez).', 'f(x):x^3\ng(x):deriv(f(x); x)==\ng(2)=', '12', 't'],
      ['<code>integral(expr; x)</code>, <code>int(expr)dx</code>', 'Integral indefinida (sin la constante). Se dibuja ∫ … dx. Solo con <code>==</code>: no tiene un valor numérico. Si no tiene forma simbólica (como ∫ sin(x)/x), da ⚠: usa la integral con límites, que es numérica.', 'int(x*e^x)dx==', 'x*e^x-e^x', 't'],
      ['', 'Con límites y <code>==</code>: el valor exacto (con <code>=</code>, el numérico).', 'int_0^1(x^2)dx==', '1/3', 't'],
      ['<code>expand(expr)</code>, <code>factor(expr)</code>', 'Expandir y factorizar (solo con <code>==</code>).', 'factor(x^2-5*x+6)==', '(x-3)*(x-2)', 't'],
      ['', '', 'expand((x+1)^2)==', 'x^2+2*x+1', 't'],
      ['<code>[…]==</code>', 'Vectores y matrices: cada elemento por separado (y cada uno se comprueba, además del resultado entero). Sirve para el gradiente o el hessiano. Valen las operaciones de matrices (<code>+ - *</code>, <code>.* ./ .^</code>, <code>^T</code>, <code>A^n</code> con n entero, por bloques), las funciones de un valor sobre una matriz (<code>sin([x, y])</code>), <code>deriv</code>, <code>integral</code>, <code>expand</code> y <code>factor</code>, y las de reordenar, sumar o multiplicar: <code>transpose</code>, <code>diag</code>, <code>trace</code>, <code>sum</code>, <code>prod</code>, <code>mean</code>, <code>cumsum</code>, <code>dot</code>, <code>cross</code>, <code>kron</code>, <code>reshape</code>, <code>repmat</code>, <code>fliplr</code>, <code>horzcat</code>, <code>polyval</code>, <code>conv</code>, <code>polyder</code>, <code>polyint</code>, <code>size</code>… También <code>det</code> (hasta 6×6), <code>inv</code> y <code>A^(-n)</code> (hasta 4×4), <code>linsolve</code> con A cuadrada, <code>norm</code>, <code>dist</code>, <code>variance</code>, <code>std</code>, <code>eig</code> (hasta 2×2) y <code>roots</code> (hasta grado 2). Las que ordenan o comparan (<code>max</code>, <code>sort</code>, <code>rank</code>…) y las que crean (<code>eye</code>, <code>zeros</code>, <code>linspace</code>) solo con números. Con <code>H(x; y):[…]==</code> la fórmula de H es la matriz exacta, y <code>H(x; y)_(1; 2)==</code> es uno de sus elementos.', 'f(x;y):x^2*y\n[deriv(f(x;y); x), deriv(f(x;y); y)]==', '[2*x*y, x^2]', 't'],
      ['<code>"texto"==</code>', 'Una cadena es un <b>símbolo opaco</b>: se opera como una letra y no como el número que parezca (<code>"1"</code> no es 1, así que <code>a*"1"</code> no se simplifica a a). Sirve para llevar celdas de texto de una matriz por el cálculo simbólico. Con una cadena en la expresión, las unidades se tratan como símbolos (la cadena podría llevar cualquier unidad); sin cadenas, sumar magnitudes distintas da el motivo (<code>a\'m+2*b</code>).', '[a,"2";3,4]*["1";b]==', '[a*“1”+“2”*b; 3*“1”+4*b]', 't'],
      ['Programas', 'Un programa (<code>seq</code>, <code>for</code>, <code>while</code>, <code>if</code>, o una función escrita con %) también se calcula con <code>==</code>: sus variables guardan fórmulas, no números. <code>x_k</code> con k = 2 es el símbolo x_2, y <code>m_(j,k):…</code> llena una matriz. Una función que es un programa recibe sus valores como fórmulas: <code>Hesse(f(x))==</code> deriva la fórmula de f. Los límites de <code>for</code> y las condiciones de <code>if</code> y <code>while</code> deben poder calcularse con números; las condiciones admiten <code>and</code>, <code>or</code>, <code>not</code> y <code>xor</code>. Con <code>f::…</code> (asignación simbólica) se escribe <code>Hesse(f)==</code>.', 'n:2\nf(x):x_1^2*x_2\ngrad(f):seq(for(k; 1..n; g_k:deriv(f; x_k)); g)\ngrad(f(x))==', '[2*x_1*x_2; x_1^2]', 't'],
      ['<code>solve(ec; x)==</code>', 'Despeje simbólico: las soluciones como fórmulas (sin asignar nada; con <code>=</code> es el <code>solve</code> numérico). También sistemas: <code>solve(ec1; ec2; x; y)==</code>.', 'solve(sigma==M*c/I; I)==', 'M*c/σ', 't'],
    ],
  },
  {
    title: 'Datos entre dibujos',
    note: 'Guardan un valor para leerlo después o desde otro dibujo. Los datos viven en este navegador, en este dispositivo (Archivo → Datos los muestra, exporta e importa). Se escriben al confirmar un cambio del dibujo, no al arrastrar ni en la simulación; rfile lee siempre lo guardado, así con <code>c:rfile(n)</code> y <code>wfile(c+1; n)</code> cada cambio suma 1 y se ve lo último guardado.',
    rows: [
      ['<code>wfile(valor; Nombre)</code>', 'Guarda el valor (un número con su unidad, un vector, una matriz, una matriz con celdas de distinto tipo o una cadena) en el archivo de datos <i>Nombre</i> y vale 1. El nombre no se evalúa: es el de una variable (no importa su valor, ni si existe) o una cadena con extensión, <code>"datos.txt"</code>. El archivo es texto con la sintaxis de A-CAD y punto decimal: <code>12\'kN</code>, <code>[1, 2; 3, 4]\'mm</code>, <code>"texto"</code>, <code>["id", "L"; 1, 5\'mm]</code> (cada celda con su unidad).', "a:12'kN\nwfile(a; MiVariable)=", '1', 't'],
      ['<code>rfile(Nombre)</code>', 'El valor guardado con <code>wfile</code>, con sus unidades: <code>q:rfile(MiVariable)</code> da 12 kN. Si no hay datos con ese nombre, da ⚠.', '', '', ''],
      ['<code>rfile(Nombre; inicial)</code>', 'Lo guardado o, si todavía no hay datos con ese nombre, <i>inicial</i> (que solo se calcula entonces): sirve para empezar, <code>c:rfile(n; 0)</code>. Es una extensión de A-CAD.', 'rfile(NoExiste; 42)', '42', 'n'],
      ['<code>importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f)</code>', 'Lee un archivo de la carpeta <b>Datos</b> (un CSV, un PRN, texto con columnas; se importa en Archivo → Datos) como una matriz, un vector (una fila o una columna) o un número (una celda). <i>nombre</i>: el archivo, una cadena. <i>d_dec</i>: <code>"."</code> o <code>","</code> (0: el del dibujo). <i>d_arg</i>: <code>";"</code> o <code>","</code>, el de las expresiones del archivo (0: el del dibujo; no puede ser el decimal). <i>d_col</i>: lo que separa las columnas (0: espacios; <code>"\t"</code> es el tabulador; una celda entre comillas o entre <code>$</code> no se parte). <i>r_1</i>, <i>r_2</i>, <i>c_1</i>, <i>c_2</i>: primera y última fila y columna que se leen, desde 1 (0: desde la primera o hasta la última); así se salta un encabezado. <i>f</i>: 0 números; 1 expresiones (<code>"texto"</code>, <code>$matemáticas$</code>, una cuenta como <code>2*3</code>, con unidades); 2 mixto (un número es un número, <code>"texto"</code> y <code>$…$</code> como en 1, y otro texto va tal cual). Si hay texto y números (o unidades distintas) el resultado es una matriz con celdas, que se corta como cualquier matriz (<code>M_(2..end;2)</code>); si todo es texto en una fila o columna, un vector de cadenas. Las expresiones se calculan solas, sin las variables del dibujo. Se pueden dejar al final los parámetros que valen 0. Los datos cambian con Archivo → Datos.', '', '', ''],
      ['<code>entered(nombre)</code>', 'Vale 1 en el paso que inició un Enter sobre el texto que define <i>nombre</i> (en la edición en el lugar, también sin cambiarlo) y 0 en cualquier otro paso: abrir el dibujo, mover algo, editar otro texto. Para ejecutar una orden al confirmarla: <code>wfile(si(entered(orden); hacer(x; orden); x); Estado)</code>.', 'entered(x)', '0', 'n'],
    ],
  },
  {
    title: 'Sonidos',
    note: 'Archivos de audio de la carpeta de datos del dispositivo (Archivo → Datos…: se importan con un nombre, se prueban, exportan y borran). Al importarlos se reducen (un canal, 16 kHz, 8 bits): unos 16 KB por segundo. El dibujo lleva incrustados los que nombra entre comillas, <code>play("nombre")</code>, y los restaura al abrirse si faltan; un nombre armado con una variable no viaja con el dibujo.',
    rows: [
      ['<code>play("nombre")</code>', 'Hace sonar el sonido del dibujo con ese nombre, una vez, en el paso que confirma un cambio del dibujo (un Enter en un texto: el mismo paso en que se ejecuta <code>wfile</code>). No suena al redibujar, al arrastrar, al abrir el dibujo ni en la simulación. Vale 1 si el dibujo tiene ese sonido y 0 si no (sin error), y se puede usar dentro de una función o de una biblioteca: <code>if(choca; play("explosion"); 0)</code>. Los navegadores solo dejan sonar después de un toque o una tecla.', '', '', ''],
    ],
  },
  {
    title: 'Valores del dibujo',
    note: 'Nombres que una fórmula puede leer. Siempre valen lo que tiene el dibujo en ese momento.',
    rows: [
      ['<code>D1</code>, <code>A1</code>, <code>R1</code>, <code>O1</code>', 'Cotas con nombre: distancia, ángulo (vale en radianes), radio y diámetro. El nombre se puede cambiar.', '', '', ''],
      ['<code>p12.x</code>, <code>p12.y</code>', 'Coordenadas de un punto.', '', '', ''],
      ['<code>l3.len</code> (<code>l3.L</code>), <code>l3.ang</code>', 'Longitud de una línea y su ángulo (de su inicio a su fin, en radianes).', '', '', ''],
      ['<code>c1.r</code>, <code>c1.d</code>, <code>c1.x</code>, <code>c1.y</code>', 'Radio, diámetro y centro de un círculo.', '', '', ''],
      ['<code>a2.r</code>, <code>a2.x</code>, <code>a2.y</code>', 'Radio y centro de un arco.', '', '', ''],
      ['<code>k1.L</code> (<code>k1.len</code>), <code>k1.area</code>', 'Perímetro de un grupo de contorno (la suma de sus elementos) y su área, que solo existe si los elementos forman una cadena cerrada.', '', '', ''],
      ['<code>x:…</code>', 'Variables de los textos, leídas de arriba a abajo y de izquierda a derecha.', '', '', ''],
      ['<code>t</code>', 'El tiempo, en los actuadores y las gráficas.', '', '', ''],
      ['<code>MR1</code>, <code>ML1</code>, <code>MR1.v</code>', 'En las gráficas: el desplazamiento de un actuador (también <code>.d</code>) y su velocidad.', '', '', ''],
      ['Reservados', 'No se pueden usar como nombre de cota ni de variable: las funciones y constantes de esta lista y <code>j</code> (la unidad imaginaria). <code>t</code>, <code>ω</code>, <code>θ</code> y <code>α</code> son nombres libres; en un actuador y en una gráfica que simula, <code>t</code> es el tiempo.', '', '', ''],
    ],
  },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const exampleHtml = (ex) => ex.split('\n').map((l) => `<code>${esc(l)}</code>`).join('<br>');

// Los textos fijos de la referencia (columnas, titulo, presentacion y navegacion del capitulo del manual); se traducen igual que los de los grupos.
const FIXED = {
  cols: ['Función', 'Qué hace', 'Ejemplo', 'Da'],
  title: 'Funciones y operadores',
  intro: 'Todo lo que acepta una fórmula, en las cotas, los textos (`x:…` y `expr=`), los actuadores y las gráficas. Cada ejemplo muestra lo que da; todos se comprueban con el motor de la app en las pruebas automáticas (`test/funcref.test.mjs`). Cómo se usan las fórmulas, las variables y el orden de lectura se explica en [6. Cotas](06-cotas.md) y [7. Texto y cálculo](07-texto-y-calculo.md).',
  nav: '[Índice](README.md) · [7. Texto y cálculo](07-texto-y-calculo.md)',
};
// Un texto tiene algo que traducir si, quitado el codigo y las marcas, le quedan palabras
const hasText = (s) => /[A-Za-zÁÉÍÓÚáéíóúñÑ]{3,}/.test(String(s).replace(/<code>[^<]*<\/code>/g, '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/`[^`]*`/g, ' '));
// Todos los textos que se traducen (para el catalogo en ingles y su prueba), sin repetir
export const funcRefStrings = () => {
  const out = new Set([...FIXED.cols, FIXED.title, FIXED.intro, FIXED.nav]);
  for (const g of FUNC_GROUPS) for (const s of [g.title, g.note, ...g.rows.flatMap((r) => [r[0], r[1]])]) if (s && hasText(s)) out.add(s);
  return [...out];
};

const id = (s) => s;
// Seccion de la ayuda (HTML): una tabla por grupo. T traduce un texto (en español, la identidad).
export function funcRefHtml(T = id) {
  const th = FIXED.cols.map((h) => `<th>${T(h)}</th>`).join('');
  return FUNC_GROUPS.map((g) => {
    const rows = g.rows.map(([name, what, ex, res]) => `<tr><td>${T(name)}</td><td>${T(what)}</td><td>${ex ? exampleHtml(ex) : ''}</td><td>${res ? `<code>${esc(res)}</code>` : ''}</td></tr>`).join('');
    return `<h4>${T(g.title)}</h4>${g.note ? `<p>${T(g.note)}</p>` : ''}<table class="fref"><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table>`;
  }).join('\n');
}

// Capitulo del manual (Markdown, docs/funciones.md y docs/en/funciones.md). Se regenera con «npm run docs»; test/funcref.test.mjs avisa si quedo viejo.
const md = (h) => h.replace(/<code>([^<]*)<\/code>/g, (_, c) => '`' + c.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') + '`')
  .replace(/<b>([^<]*)<\/b>/g, '**$1**').replace(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g, '[$2]($1)').replace(/\|/g, '\|');
const mdExample = (ex) => ex.split('\n').map((l) => '`' + l + '`').join('<br>');
export function funcRefMarkdown(T = id) {
  const head = `# ${T(FIXED.title)}\n\n${T(FIXED.intro)}\n\n${T(FIXED.nav)}\n`;
  const cols = FIXED.cols.map(T), hdr = `| ${cols.join(' | ')} |\n|---|---|---|---|`;
  const body = FUNC_GROUPS.map((g) => {
    const rows = g.rows.map(([name, what, ex, res]) => `| ${md(T(name))} | ${md(T(what))} | ${ex ? mdExample(ex) : ''} | ${res ? '`' + res + '`' : ''} |`).join('\n');
    return `## ${T(g.title)}\n\n${g.note ? md(T(g.note)) + '\n\n' : ''}${hdr}\n${rows}`;
  }).join('\n\n');
  return `${head}\n---\n\n${body}\n\n---\n\n${T(FIXED.nav)}\n`;
}
