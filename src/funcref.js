// Referencia de funciones y operadores de las formulas (cotas, textos, actuadores y graficas). Sin DOM.
// Es la fuente de la seccion «Funciones y operadores» de la ayuda y del capitulo del manual. Cada fila con ejemplo se comprueba
// en test/funcref.test.mjs evaluandolo con el motor real: si una funcion cambia y el ejemplo deja de dar el resultado anotado,
// la prueba falla. Fila: [nombre, que hace, ejemplo, resultado, modo]. Modo: 'n' numero (grados), 'm' admite vectores y
// matrices, 't' texto matematico tal como se teclea (las lineas se separan con «\n»; el resultado es el valor de la ultima salida «expr=»). Sin ejemplo: ''.

import { groupRows, entryMd, entryHtml, notesMd, notesHtml } from './refblocks.js';

export const FUNC_GROUPS = [
  {
    title: 'Operadores',
    note: 'Sirven en cotas, textos (<code>x:…</code> y <code>expr=</code>), actuadores y gráficas.',
    rows: [
      ['<code>+ - * /</code>', 'Suma, resta, multiplicación y división. También se escribe <code>÷</code> para dividir. Entre dos vectores, <code>·</code> calcula el producto punto (<code>dot</code>) y <code>×</code> el producto cruz (<code>cross</code>); ver más abajo.', '2+3*4', '14', 'n'],
      ['<code>^</code> (<code>**</code>)', 'Potencia: <code>a^b</code> es a elevado a b.', '2^10', '1024', 'n'],
      ['Implícita', 'Un número seguido de un paréntesis, de π o de un nombre se multiplica por él, sin escribir el signo.', '3(4+1)', '15', 'n'],
      ['<code>√</code>', 'Raíz cuadrada de lo que sigue.', '√16', '4', 'n'],
      ['<code>;</code> y <code>, </code>', 'Separan los argumentos de una función. Con punto decimal sirven las dos: <code>max(2.5, 3)</code>. Con coma decimal solo sirve <code>;</code>, porque <code>2,5</code> es el número 2,5: <code>max(2,5; 3)</code>. El indicador decimal se elige en <b>Configuración</b>.', 'max(3; 8)', '8', 'n'],
      ['<code>&lt; &gt; &lt;= &gt;= == !=</code>', 'Comparan dos valores y dan 1 si se cumple, o 0 si no. También se escriben <code>≤ ≥ ≠</code>. <code>==</code> y <code>!=</code> toleran el redondeo.\n\nCon un vector o una matriz comparan <b>elemento a elemento</b>, contra un número o contra otra matriz del mismo tamaño. El resultado es otra matriz de 0 y 1. Por ejemplo, <code>[1, 5, 9] &gt; 4</code> da <code>[0, 1, 1]</code>.', '0.1+0.2==0.3', '1', 'n'],
      ['<code>a and b</code>, <code>a or b</code>, <code>not a</code>, <code>a xor b</code>', 'Operadores lógicos. Un valor es verdadero si no es 0, y el resultado es 1 o 0.\n\n- <b>Vectores y matrices.</b> Van elemento a elemento, con otro del mismo tamaño o con un número, y dan un vector o una matriz de 0 y 1: <code>[1,1,0,1] xor [1,0,1,0]</code> da <code>[0, 1, 1, 1]</code>, y <code>(v &gt; 1) and (v &lt; 5)</code> marca cuáles cumplen las dos. Con un vector no hay cálculo corto (se ven los dos lados).\n- <b>Dibujo.</b> Con barra se dibujan como símbolo y se calculan igual: <code>\\and</code> ∧, <code>\\or</code> ∨, <code>\\not</code> ¬, <code>\\xor</code> ⊕. También valen <code>\\land \\lor \\lnot \\wedge \\vee \\neg \\oplus</code> y los caracteres <code>∧ ∨ ¬ ⊕</code>. Sin barra se dibujan como palabra.\n- <b>Orden.</b> Primero la comparación, luego <code>not</code>, <code>and</code> y al final <code>or</code> y <code>xor</code>.\n- <b>Cálculo corto.</b> <code>and</code> y <code>or</code> no calculan el segundo lado si el primero ya decide el resultado, como la rama que <code>if</code> no elige. Por eso <code>n &gt; 0 and f(n-1) &gt; 0</code> puede llamarse a sí misma.\n- <b>Palabras reservadas.</b> No se pueden usar como nombres.', '2>1 and not 3<2', '1', 'n'],
      ['<code>if(c; a; b)</code> (<code>si</code>)', 'Si la condición <code>c</code> no es 0, da <code>a</code>; si es 0, da <code>b</code>. Solo calcula la rama elegida, así que la otra no produce errores (en el ejemplo, <code>1/0</code>).', 'if(0==0; 0; 1/0)', '0', 'n'],
      ['<code>if(v>2; a; b)</code>', 'Con una condición que es un vector o una matriz, elige <b>elemento a elemento</b> y da un vector del mismo tamaño. Cada rama es un número o un vector de ese tamaño. Una rama solo se calcula si algún elemento la elige.\n\nAsí una función propia con <code>if</code> puede recibir una columna: <code>s(h):if(h&gt;3000; 0.3; 20)</code> y después <code>s(S_(:,2))</code>.', 'if([1,5,3]>2; 10; 20)', '[20, 10, 10]', 'm'],
      ['<code>a ≈ b</code> (<code>a ~~ b</code>)', 'Casi igual: da 1 si |a − b| ≤ tolerancia × máx(1, |a|, |b|), y 0 si no. La tolerancia vale 1e-12 por defecto y se cambia en <b>Configuración</b>. Sirve para comparar resultados con redondeo; <code>==</code> sigue siendo la igualdad de la app.\n\nCon la misma tolerancia, un resultado sin unidades (o cada elemento de un vector o una matriz) que no es 0 y cumple |x| ≤ tolerancia se muestra como <code>≈0</code>. Es ruido de redondeo, no un cero exacto.', '0.1+0.2 ~~ 0.3', '1', 'n'],
    ],
  },
  {
    title: 'Constantes',
    rows: [
      ['<code>π</code> (<code>pi</code>)', 'La constante π, 3.14159… Un valor que lleva π está en radianes.', 'π', '3.1416', 'n'],
      ['<code>e</code>', 'La constante e (número de Euler), 2.71828…', 'e', '2.7183', 'n'],
    ],
  },
  {
    title: 'Trigonometría',
    note: 'Los ángulos de los <b>textos de cálculo y las gráficas</b> dependen de <b>Configuración → Ángulos en</b>:\n\n- <b>Radianes</b> (los dibujos nuevos): <code>sin(π/2)</code> da 1.\n- <b>Grados</b> (los dibujos anteriores, que no tienen la opción): <code>sin(30)</code> da 0.5. En grados, un argumento que lleva π, o que es un ángulo del dibujo (una cota angular como <code>A1</code> o <code>l3.ang</code>), va en radianes.\n\nLas <b>cotas</b> y los actuadores siempre van en grados. En una cota angular en radianes, todo va en radianes.',
    rows: [
      ['<code>sin</code> (<code>sen</code>), <code>cos</code>, <code>tan</code>', 'Seno, coseno y tangente de un ángulo. La unidad del ángulo depende de la opción del dibujo (ver arriba).', 'sin(30)', '0.5', 'n'],
      ['', 'Si el ángulo lleva π, va en radianes aunque el dibujo esté en grados.', 'cos(π/3)', '0.5', 'n'],
      ['<code>sec</code>, <code>csc</code>, <code>cot</code>', 'Secante, cosecante y cotangente. El ángulo se interpreta igual que en <code>sin</code>, <code>cos</code> y <code>tan</code>.', 'sec(60)', '2', 'n'],
      ['<code>asin</code>, <code>acos</code>, <code>atan</code>', 'Funciones inversas: dan el ángulo en grados, o en radianes si el dibujo está en radianes.', 'asin(0.5)', '30', 'n'],
      ['<code>atan2(y; x)</code>', 'Ángulo del punto (x, y), de −180 a 180 grados. Ojo: el primer argumento es y, no x.', 'atan2(1; -1)', '135', 'n'],
      ['<code>sinh</code>, <code>cosh</code>, <code>tanh</code>, <code>asinh</code>, <code>acosh</code>, <code>atanh</code>', 'Funciones hiperbólicas y sus inversas. No usan ángulos, así que no dependen de grados o radianes.', 'cosh(0)', '1', 'n'],
      ['<code>deg(x)</code>', 'Convierte x de radianes a grados.', 'deg(π)', '180', 'n'],
      ['<code>rad(x)</code>', 'Convierte x de grados a radianes.', 'rad(180)', '3.1416', 'n'],
      ['<code>sind</code>, <code>cosd</code>, <code>tand</code>', 'Como <code>sin</code>, <code>cos</code> y <code>tan</code>, pero el ángulo siempre va en grados, sea cual sea el modo del dibujo.', 'sind(30)', '0.5', 'n'],
      ['<code>asind</code>, <code>acosd</code>, <code>atand</code>', 'Funciones inversas cuyo resultado siempre está en grados.', 'atand(1)', '45', 'n'],
    ],
  },
  {
    title: 'Raíces, potencias y logaritmos',
    rows: [
      ['<code>sqrt</code> (<code>raiz</code>, <code>√</code>)', 'Raíz cuadrada.', 'sqrt(2)', '1.4142', 'n'],
      ['<code>exp</code>', 'La constante e elevada a x.', 'exp(1)', '2.7183', 'n'],
      ['<code>ln</code>', 'Logaritmo natural (base e).', 'ln(e^2)', '2', 'n'],
      ['<code>log</code> (<code>log10</code>)', 'Logaritmo en base 10.', 'log(1000)', '3', 'n'],
      ['<code>abs</code>', 'Valor absoluto.', 'abs(-7)', '7', 'n'],
      ['<code>sign</code> (<code>signo</code>)', 'Signo del número: da −1 si es negativo, 0 si es 0 y 1 si es positivo.', 'sign(-3)', '-1', 'n'],
      ['<code>hypot(a; b; …)</code>', 'Raíz cuadrada de la suma de los cuadrados de los argumentos: la longitud de un vector con esas componentes.', 'hypot(3; 4)', '5', 'n'],
      ['<code>nthroot(x; n)</code>', 'Raíz n-ésima real de x. Con x negativo y n impar da un número negativo, mientras que x^(1/n) daría un complejo. Con unidades: nthroot(27\'m^3; 3) = 3 m.', 'nthroot(-27; 3)', '-3', 'n'],
      ['<code>log2</code>', 'Logaritmo en base 2.', 'log2(8)', '3', 'n'],
    ],
  },
  {
    title: 'Redondeo, mínimos y máximos',
    rows: [
      ['<code>round(x; n)</code> (<code>redondear</code>)', 'Redondea x a <code>n</code> decimales (a un entero si omites n). Un valor justo en la mitad se aleja del cero.', 'round(2.675; 2)', '2.68', 'n'],
      ['<code>floor</code> (<code>piso</code>)', 'El mayor entero menor o igual que x (redondea hacia abajo).', 'floor(-2.5)', '-3', 'n'],
      ['<code>ceil</code> (<code>techo</code>)', 'El menor entero mayor o igual que x (redondea hacia arriba).', 'ceil(2.1)', '3', 'n'],
      ['<code>trunc</code>', 'Quita los decimales: redondea hacia el cero.', 'trunc(-2.7)', '-2', 'n'],
      ['<code>mod(a; b)</code>', 'Resto de dividir a entre b. El resultado lleva el signo de b.', 'mod(-7; 3)', '2', 'n'],
      ['<code>min(a; b; …)</code>, <code>max(a; b; …)</code>', 'El menor y el mayor de varios valores.', 'min(4; 1; 9)', '1', 'n'],
      ['<code>clamp(x; mín; máx)</code>', 'Limita x al intervalo de mín a máx: da mín si x es menor, máx si x es mayor, y x si está entre los dos.', 'clamp(15; 0; 10)', '10', 'n'],
      ['<code>fix</code>', 'Quita los decimales, igual que <code>trunc</code>.', 'fix(-2.7)', '-2', 'n'],
      ['<code>rem(a; b)</code>', 'Resto de dividir a entre b. El resultado lleva el signo de a (<code>mod</code> lleva el de b).', 'rem(-7; 3)', '-1', 'n'],
      ['<code>gcd(a; b)</code>, <code>lcm(a; b)</code>', 'Máximo común divisor y mínimo común múltiplo de dos enteros.', 'gcd(12; 18)+lcm(4; 6)', '18', 'n'],
      ['<code>factorial(n)</code>', 'El factorial n! = 1·2·…·n, para n entero de 0 a 170.', 'factorial(5)', '120', 'n'],
      ['<code>gamma(x)</code>', 'La función Gamma de Euler, Γ(x): el factorial para números reales. En los enteros vale (x−1)!, y <code>gamma(1/2)</code> es √π. Sirve para x real, también negativo no entero; no existe en 0 ni en los enteros negativos y da error pasando de 171. Con un vector o una matriz, elemento a elemento. <code>gamma(…)</code> con paréntesis es siempre la función; la letra γ sola (<code>gamma</code>, <code>γ</code>) sigue siendo una variable.', 'gamma(5)', '24', 'n'],
      ['<code>n!</code>', 'El factorial con su notación habitual: <code>5!</code>, <code>(n+1)!</code>, <code>x^n/n!</code>. Se aplica antes que la potencia (<code>3!^2</code> es 36). <code>!=</code> sigue siendo «distinto de».', '4!', '24', 'n'],
      ['<code>nchoosek(n; k)</code>', 'Combinaciones de n elementos tomados de k en k.', 'nchoosek(5; 2)', '10', 'n'],
      ['<code>time(x)</code>', 'El reloj: los segundos (con unidad de tiempo) desde el 1 de enero de 1601 a las 0:00 UTC, como <code>time()</code> de SMath. El valor <code>x</code> no influye (<code>time(0)</code>). Con <code>time(0)/\'day</code> son los días desde esa fecha; restando <code>109205</code> es la fecha serial de Excel. Cambia en cada cálculo. No es un nombre reservado: una variable propia llamada <code>time</code> gana.', 'time(0) > 0', '1', 'n'],
      ['<code>rand()</code>, <code>rand(n)</code>, <code>rand(n; m)</code>', 'Números aleatorios uniformes en [0, 1).\n\n- <code>rand()</code> da un número.\n- <code>rand(n)</code> da una matriz de n×n.\n- <code>rand(n; m)</code> da una matriz de n×m (<code>rand(1; 200)</code> es una fila).\n\nLa secuencia es <b>reproducible</b>: cada cálculo del dibujo empieza en la misma semilla, para que una salida y su gráfica muestren los mismos valores.', 'size(rand(2; 3))', '[2, 3]', 'm'],
      ['<code>randn(…)</code>', 'Como <code>rand</code>, pero con distribución normal estándar (media 0, desviación 1). Para una media μ y una desviación s: <code>μ + s*randn(1; n)</code>.', 'numel(randn(1; 5))', '5', 'n'],
      ['<code>randi(imax; …)</code>, <code>randi([a, b]; …)</code>', 'Enteros aleatorios de 1 a imax, o de a a b. Con n y m da una matriz de n×m.', 'min(randi([4, 4]; 1; 3))', '4', 'n'],
      ['<code>rng(semilla)</code>, <code>rng("shuffle")</code>', 'Cambia la semilla de <code>rand</code>, <code>randn</code> y <code>randi</code> desde ese punto de la lectura. La secuencia nueva también es reproducible.\n\nCon <code>"shuffle"</code> la semilla cambia con cada cambio del dibujo (y con cada paso de <code>wfile</code>). Sirve para un juego o una simulación que no deba repetirse. Entre cambios la semilla se mantiene, así que la pantalla se redibuja con la misma tirada.\n\nEl valor de <code>rng</code> es la semilla.', 'rng(7)', '7', 'n'],
    ],
  },
  {
    title: 'Vectores y matrices',
    note: 'Se escriben entre corchetes. La coma separa los elementos de una fila, el punto y coma empieza otra fila, y los decimales llevan punto. Se usan en los textos (<code>A:[1,2;3,4]</code>, <code>A=</code>); una cota puede leer un elemento (<code>D1 = x_2</code>).',
    rows: [
      ['<code>[1, 2, 3]</code>, <code>[1; 2; 3]</code>', 'Vector fila y vector columna.', '[1,2,3]^T', '[1; 2; 3]', 'm'],
      ['<code>[V; M]</code>, <code>[A, b]</code>', 'Matrices por bloques: los elementos pueden ser vectores o matrices. La coma pone los bloques lado a lado (con el mismo número de filas) y el punto y coma uno debajo del otro (con el mismo número de columnas).', 'V:[2,1]\nM:[1,3]\nF:[5;10]\n[V;M]^(-1)*F=', '[1; 3]', 't'],
      ['<code>a..b;n</code>', 'Rango: <code>n</code> valores de a hasta b, ambos incluidos, en un vector columna.', 'x:0..1;5\nx=', '[0; 0.25; 0.5; 0.75; 1]', 't'],
      ['<code>a..paso..b</code>', 'Rango con paso: va de a hasta b sin pasarse de b. El paso puede ser negativo.', 'x:10..-3..1\nx=', '[10; 7; 4; 1]', 't'],
      ['<code>x_i</code>, <code>A_(i,j)</code>', 'Elemento de un vector o de una matriz, contando desde 1. Los índices pueden ser fórmulas: <code>x_(i+1)</code>.', 'A:[1,2;3,4]\nA_(2,1)=', '3', 't'],
      ['<code>A_(i,:)</code>, <code>A_(:,j)</code>', '<code>A_(i,:)</code> es la fila i completa y <code>A_(:,j)</code> la columna j completa.', 'A:[1,2;3,4]\nA_(:,2)=', '[2; 4]', 't'],
      ['<code>f(…)_(i,j)</code>, <code>[…]_(i,j)</code>', 'El índice también va detrás de una llamada o de una matriz escrita. Da el elemento (o la fila, la columna o la parte) del resultado, sin guardarlo antes en un nombre.', 'H(x,y):[2*x, y; y, 2]\nH(3,1)_(1,1)=', '6', 't'],
      ['<code>^T</code>', 'Transpuesta: cambia las filas por las columnas.', '[1,2;3,4]^T', '[1, 3; 2, 4]', 'm'],
      ['<code>+ -</code>', 'Entre matrices del mismo tamaño, o entre un número y cada elemento de una matriz.', '[1,2]+10', '[11, 12]', 'm'],
      ['<code>*</code>', 'Producto de matrices. Con un número, multiplica cada elemento.', '[1,2;3,4]*[5;6]', '[17; 39]', 'm'],
      ['<code>.* ./ .^</code>', 'Operan elemento a elemento.', '[1,2,3].^2', '[1, 4, 9]', 'm'],
      ['Funciones de un valor', 'Las funciones de un solo valor (<code>sqrt</code>, <code>sin</code>…) se aplican a cada elemento de una matriz.', 'sqrt([4,9])', '[2, 3]', 'm'],
      ['<code>inv(A)</code>, <code>A^(-1)</code>', 'Matriz inversa. Avisa si la matriz es singular o no es cuadrada.', 'inv([2,0;0,4])', '[0.5, 0; 0, 0.25]', 'm'],
      ['<code>A^n</code>', 'Potencia entera de una matriz cuadrada.', '[1,1;0,1]^3', '[1, 3; 0, 1]', 'm'],
      ['<code>det</code>', 'Determinante de una matriz cuadrada.', 'det([1,2;3,4])', '-2', 'm'],
      ['<code>trace</code>', 'Traza: suma de la diagonal.', 'trace([1,2;3,4])', '5', 'm'],
      ['<code>diag</code>', 'De un vector, la matriz diagonal; de una matriz, su diagonal.', 'diag([1,2])', '[1, 0; 0, 2]', 'm'],
      ['<code>eye(n)</code>', 'Matriz identidad de n×n.', 'eye(2)', '[1, 0; 0, 1]', 'm'],
      ['<code>rows</code>, <code>cols</code>, <code>len</code>', 'Número de filas, número de columnas y número total de elementos.', 'len([1,2;3,4])', '4', 'm'],
      ['<code>sum</code>, <code>prod</code>', 'Suma y producto de todos los elementos.', 'sum([1,2;3,4])', '10', 'm'],
      ['<code>mean</code>, <code>median</code>', 'Media y mediana.', 'median([4,1,3,2])', '2.5', 'm'],
      ['<code>std</code>, <code>variance</code>', 'Desviación estándar y varianza muestrales (entre n−1).', 'variance([2,4,4,4,5,5,7,9])', '4.5714', 'm'],
      ['<code>norm</code>', 'Norma euclidiana de un vector (norma de Frobenius en una matriz).', 'norm([3,4])', '5', 'm'],
      ['<code>min(x)</code>, <code>max(x)</code>', 'Con un solo vector: su menor y su mayor elemento.', 'max([4,1,9])', '9', 'm'],
      ['<code>cumsum</code>, <code>cumprod</code>', 'Suma y producto acumulados.', 'cumsum([1,2,3])', '[1, 3, 6]', 'm'],
      ['<code>dot(a; b)</code>', 'Producto punto de dos vectores. También se escribe <code>a · b</code> (o <code>a ⋅ b</code>), en cualquier orientación salvo columna por fila (<code>a · bᵀ</code>). Ese caso es el producto exterior y da una matriz.', 'dot([1,2,3]; [4,5,6])', '32', 'm'],
      ['<code>cross(a; b)</code>', 'Producto cruz de dos vectores de 3 elementos. También se escribe <code>a × b</code>. Con tres vectores, <code>a×b×c</code> y <code>a·b×c</code> son ambiguos y dan error: usa paréntesis.', 'cross([1,0,0]; [0,1,0])', '[0, 0, 1]', 'm'],
      ['<code>dist(p; q)</code>', 'Distancia entre dos puntos (vectores del mismo tamaño, con sus unidades).', 'dist([0,0]; [3,4])', '5', 'n'],
    ],
  },
  {
    title: 'Construir y reordenar matrices',
    note: 'Las funciones que reordenan conservan las unidades y los complejos.',
    rows: [
      ['<code>zeros(n; m)</code>, <code>ones(n; m)</code>', 'Matriz de ceros o de unos, de n×m (de n×n si das un solo valor).', 'zeros(2; 3)', '[0, 0, 0; 0, 0, 0]', 'm'],
      ['<code>linspace(a; b; n)</code>', 'n valores igualmente espaciados de a a b (100 si omites n). <b>Da un vector fila</b>, como en MATLAB.\n\nEl rango <code>a..b;n</code>, en cambio, da un vector columna. Para obtener una columna con <code>linspace</code>, usa <code>linspace(a; b; n)^T</code>.', 'linspace(0; 1; 5)', '[0, 0.25, 0.5, 0.75, 1]', 'm'],
      ['<code>logspace(a; b; n)</code>', 'n valores de 10^a a 10^b en escala logarítmica (50 si se omite n).', 'logspace(0; 2; 3)', '[1, 10, 100]', 'm'],
      ['<code>numel(A)</code>, <code>size(A)</code>', 'Número de elementos (también de un vector de cadenas) y tamaño [filas, columnas].', 'size([1,2,3;4,5,6])', '[2, 3]', 'm'],
      ['<code>transpose(A)</code>', 'Transpuesta (como A^T).', 'transpose([1,2;3,4])', '[1, 3; 2, 4]', 'm'],
      ['<code>sort(v)</code>', 'Ordena un vector de menor a mayor.', 'sort([3,1,2])', '[1, 2, 3]', 'm'],
      ['<code>flip(v)</code>, <code>fliplr(A)</code>, <code>flipud(A)</code>', 'Invierten el orden: <code>flip</code> el de un vector, <code>fliplr</code> el de las columnas (izquierda-derecha) y <code>flipud</code> el de las filas (arriba-abajo).', 'fliplr([1,2;3,4])', '[2, 1; 4, 3]', 'm'],
      ['<code>repmat(A; n; m)</code>', 'Repite A n veces hacia abajo y m veces hacia la derecha.\n\nCon una cadena o un vector de cadenas (una lista, sin filas ni columnas) da n·m copias en una lista: <code>repmat(""; 1; 24)</code> son 24 cadenas vacías.', 'repmat([1,2]; 2; 2)', '[1, 2, 1, 2; 1, 2, 1, 2]', 'm'],
      ['<code>reshape(A; n; m)</code>', 'Los mismos elementos con forma de n×m, tomados por columnas.', 'reshape([1,2,3,4,5,6]; 3; 2)', '[1, 4; 2, 5; 3, 6]', 'm'],
      ['<code>horzcat(A; B; …)</code>, <code>vertcat(A; B; …)</code>', 'Unen lado a lado (<code>horzcat</code>) y uno debajo del otro (<code>vertcat</code>), como <code>[A, B]</code> y <code>[A; B]</code>.\n\nCon cadenas y vectores de cadenas los unen en un solo vector de cadenas: <code>nm:horzcat(nm; "x")</code> lo agranda.', 'vertcat([1,2]; [3,4])', '[1, 2; 3, 4]', 'm'],
      ['<code>kron(A; B)</code>', 'Producto de Kronecker.', 'kron([1,2]; [1;1])', '[1, 2; 1, 2]', 'm'],
      ['<code>any(v)</code>', 'Da 1 si algún elemento no es 0, y 0 si todos son 0.', 'any([0,0,3])', '1', 'n'],
      ['<code>find(v)</code>', 'Las posiciones (desde 1; en una matriz, por columnas) de los elementos que no son 0. Si no hay ninguno, da 0.\n\nCon una comparación, da qué elementos cumplen: <code>find(v &gt; 100)</code> da las posiciones y <code>v_(find(v &gt; 100))</code> los valores.\n\nTambién con texto: <code>==</code> y <code>!=</code> comparan elemento a elemento una matriz de texto, o de texto y números, y un texto nunca es igual a un número. <code>find(M == "[Vie]")</code> da dónde está <code>[Vie]</code>.', 'find([4,120,7,300] > 100)', '[2, 4]', 'm'],
    ],
  },
  {
    title: 'Álgebra lineal',
    note: 'Con números reales (inv, det, linsolve y eig también con complejos). eig admite hasta 12×12.',
    rows: [
      ['<code>linsolve(A; b)</code>', 'Resuelve el sistema A·x = b y da x. Si A no es cuadrada, lo resuelve por mínimos cuadrados.', 'linsolve([2,1;1,3]; [3;5])', '[0.8; 1.4]', 'm'],
      ['<code>rank(A)</code>', 'Rango.', 'rank([1,2;2,4])', '1', 'n'],
      ['<code>cond(A)</code>', 'Número de condición: el cociente entre el mayor y el menor valor singular.', 'cond([1,0;0,2])', '2', 'n'],
      ['<code>pinv(A)</code>', 'Pseudoinversa (vale con matrices singulares o no cuadradas).', 'pinv([1,2;2,4])', '[0.04, 0.08; 0.08, 0.16]', 'm'],
      ['<code>eig(A)</code>', 'Valores propios, en una columna. Son complejos si los hay.', 'eig([2,1;1,2])', '[1; 3]', 'm'],
      ['', '', 'eig([0,1;-1,0])=', '[-1j; 1j]', 't'],
    ],
  },
  {
    title: 'Diferencias, acumulados e integrales',
    rows: [
      ['<code>diff(v)</code>', 'Diferencias entre elementos consecutivos.', 'diff([1,4,9,16])', '[3, 5, 7]', 'm'],
      ['<code>cummax(v)</code>, <code>cummin(v)</code>', 'Máximo y mínimo acumulados.', 'cummax([1,3,2,5,4])', '[1, 3, 3, 5, 5]', 'm'],
      ['<code>mode(v)</code>', 'El valor más repetido (con empate, el menor).', 'mode([1,2,2,3,3])', '2', 'n'],
      ['<code>trapz(x; y)</code>, <code>cumtrapz(x; y)</code>', 'Integral de datos por trapecios (<code>trapz</code>) y su integral acumulada (<code>cumtrapz</code>). Con un solo vector, el paso entre datos es 1.', 'trapz([0,1,2]; [0,1,4])', '3', 'n'],
      ['<code>integral(expr; x; a; b)</code>', 'Integral numérica (adaptativa) de una expresión con la variable x, entre a y b. Como en <code>fzero</code>, la variable se nombra. Con unidades: las de expr por las de x.\n\nTambién se escribe <code>int_0^3 x^2 dx</code> (se dibuja ∫). El diferencial cierra el integrando y dice la variable. Se pueden anidar: <code>int_0^2 int_0^x y dy dx</code>.', 'integral(x^2; x; 0; 3)', '9', 'n'],
      ['<code>sumatoria(expr; k; a; b)</code>, <code>productoria(expr; k; a; b)</code>', 'La suma (<code>sumatoria</code>) o el producto (<code>productoria</code>) de expr con k = a, a+1, …, b. Los límites son enteros sin unidades. Una suma vacía vale 0 y un producto vacío, 1.\n\n- <b>Notación.</b> También se escribe <code>sum_(k=1)^8(k^2)</code> y <code>prod_(k=1)^n(k)</code>, que se dibujan Σ y Π. El sumando va entre paréntesis.\n- <b>Índice.</b> Dentro, k sirve también como índice: <code>sum_(i=1)^3(v_i)</code>. El índice puede llamarse <code>j</code>.\n- <b>Matrices.</b> Los términos pueden ser <b>vectores o matrices</b>. La suma es la de matrices y el producto, el de matrices en el orden de k (por ejemplo, la fórmula de Sylvester con <code>\\sum</code> y <code>\\prod</code>).', 'sum_(k=1)^8(k^2)', '204', 'n'],
    ],
  },
  {
    title: 'Interpolación y polinomios',
    note: 'Un polinomio es el vector de sus coeficientes, del mayor grado al menor: [1, 0, -2] es x² − 2.',
    rows: [
      ['<code>interp1(xs; ys; x)</code>', 'Interpolación lineal en una tabla: <code>xs</code> son los valores de x, <code>ys</code> los de y, y x es un número o un vector. Conserva las unidades de ys.\n\nFuera de la tabla da ⚠. Con <code>interp1(xs; ys; x; "extrap")</code> extrapola con el primer o el último tramo.', 'interp1([0,1,2]; [0,10,40]; 1.5)', '25', 'n'],
      ['<code>interp1</code> con <code>"spline"</code>', '<b>Interpolación cúbica</b> (spline, como en MATLAB): una curva suave que pasa por todos los puntos de la tabla, con primera y segunda derivada continuas. Con 3 puntos es la parábola que pasa por ellos. También admite <code>"extrap"</code>.\n\nPara graficarla, usa un vector de x denso: <code>tt:0..0.01..6</code> y la serie <code>interp1(xs; ys; tt; "spline") vs tt</code>.', 'interp1([0,1,2,3]; [0,1,8,27]; 1.5; "spline")', '3.375', 'n'],
      ['<code>polyval(p; x)</code>', 'Valor del polinomio p en x.', 'polyval([1,0,-2]; 3)', '7', 'n'],
      ['<code>roots(p)</code>', 'Raíces del polinomio, en una columna. Son complejas si las hay. Los coeficientes van <b>del mayor grado al menor</b>, como en MATLAB.\n\n<code>polyroots</code> de SMath los toma al revés (del término independiente al mayor grado). Con un vector escrito así, usa <code>roots(flip(p))</code>.', 'roots([1,-6,11,-6])', '[3; 2; 1]', 'm'],
      ['', '', 'roots([1,0,1])=', '[1j; -1j]', 't'],
      ['<code>polyfit(x; y; n)</code>', 'Polinomio de grado n que mejor se ajusta a los datos, por mínimos cuadrados.', 'polyfit([0,1,2]; [1,3,5]; 1)', '[2, 1]', 'm'],
      ['<code>conv(p; q)</code>', 'Producto de dos polinomios.', 'conv([1,1]; [1,-1])', '[1, 0, -1]', 'm'],
      ['<code>polyder(p)</code>, <code>polyint(p)</code>', 'Derivada e integral del polinomio. La integral lleva constante 0.', 'polyder([1,2,3])', '[2, 2]', 'm'],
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
    note: '<code>j</code> es la unidad imaginaria: <code>3+4j</code>. Un número también lleva el sufijo: <code>2.5j</code> o <code>2.5i</code> (la letra <code>i</code> sola sigue siendo una variable).\n\n- <b>Raíces y logaritmos.</b> La raíz de un negativo da un complejo: <code>sqrt(-4)</code> es <code>2j</code> y <code>ln(-1)</code> es <code>πj</code>. Una base negativa con exponente no entero también da un complejo.\n- <b>Qué admiten.</b> Las operaciones, las potencias, las funciones (<code>sin</code>, <code>exp</code>, <code>ln</code>, <code>sqrt</code>…), las matrices (<code>inv</code>, <code>det</code>, producto) y las unidades (una impedancia en Ω).\n- <b>Comparar.</b> Con complejos solo se compara con <code>==</code> y <code>!=</code>.\n- <b>Dónde hace falta un real.</b> Una cota, una gráfica o la condición de un <code>if</code> necesitan un real: <code>abs</code>, <code>angle</code>, <code>real</code> o <code>imag</code> lo dan.',
    rows: [
      ['<code>abs(z)</code>', 'Módulo del número complejo.', 'abs(3+4j)', '5', 'n'],
      ['<code>angle(z)</code>', 'Argumento del número complejo, en grados o en radianes según el dibujo.', 'angle(1+1j)', '45', 'n'],
      ['<code>real(z)</code>, <code>imag(z)</code>', 'Parte real e imaginaria.', 'real((1+2j)*(3-1j))', '5', 'n'],
      ['', '', 'imag((1+2j)*(3-1j))', '5', 'n'],
      ['<code>conj(z)</code>', 'Conjugado: z·conj(z) = |z|².', 'real((3+4j)*conj(3+4j))', '25', 'n'],
    ],
  },
  {
    title: 'Cadenas',
    note: 'Una cadena es un texto entre comillas: <code>"Cumple"</code>. Sirven las comillas “ ” del iPad, y <code>""</code> dentro de una cadena es una comilla.\n\n- <b>Unir y comparar.</b> Las cadenas se unen con <code>+</code> y se comparan con <code>==</code> y <code>!=</code>.\n- <b>Números.</b> <code>num2str</code> convierte un número en cadena, con su unidad.\n- <b>Vectores de cadenas.</b> <code>["a", "b"]</code> es un vector de cadenas, y <code>v_2</code> es la segunda.\n- <b>Resultado.</b> En el resultado se muestran entre comillas tipográficas.\n\nPara un mensaje de verificación: <code>if(σ&lt;Sy, "Cumple", "No cumple")</code>.',
    rows: [
      ['<code>num2str(x; n)</code>, <code>string(x)</code>', 'Un número como texto, con su unidad y tal como lo muestra la app. Si das n, usa n decimales fijos. Con <code>num2str(x; "exacto")</code> da el texto que <code>str2num</code> lee de vuelta tal cual: 15 cifras, cadenas entre comillas, matrices, unidades (<code>5\'mm</code>) y radianes (<code>\'rad</code>).', '"Tensión: " + num2str(210.254\'MPa)=', '“Tensión: 210.254 MPa”', 't'],
      ['<code>sprintf(formato; …)</code>', 'Da una cadena con el formato dado: %d, %f, %.2f, %e, %g, %s y %%. Los números van sin unidades: divide por la unidad que quieras (<code>F/1\'kN</code>).', 'sprintf("%.1f kN"; 12.345)=', '“12.3 kN”', 't'],
      ['<code>str2double(s)</code>', 'El número escrito en una cadena. Solo admite un número: <code>"3.25"</code>, <code>"-2e3"</code>.', 'str2double("3.25")*2', '6.5', 'n'],
      ['<code>str2num(s)</code>', 'Calcula la cadena como una expresión, como en MATLAB. Puede ser un número, una cuenta, una matriz o una cantidad con unidades, y puede usar variables y funciones definidas <b>antes</b> en el dibujo. Si no se entiende, da ⚠ con el motivo. Para leer solo un número, usa <code>str2double</code>.', 'str2num("2+3")*2', '10', 'n'],
      ['<code>eval(s)</code>', 'Ejecuta la cadena como instrucciones (como <code>seq</code>) y da el valor del último paso. Los pasos se separan con <code>;</code> y <code>a:2</code> define una variable local. Ve las variables definidas <b>antes</b>.\n\n- <b>Definiciones.</b> <code>eval("q:[1,2;3,4]")</code> da la matriz, pero <code>q</code> no queda definida en el dibujo. Para guardarla, usa <code>M:eval(s)</code>. Con <code>eval(s; 1)</code> las variables que asigna el texto quedan en el dibujo, como miembros de la definición que lo llamó (<code>test:eval("test_{b}:10"; 1)</code> deja <code>test_{b}</code>): valen desde ahí, también las que ya existían, y se borran si esa definición se redefine. Solo en una definición, no en una salida con <code>=</code>.\n- <b>Valores.</b> Un <code>=</code> al final pide el valor, como en un texto: <code>eval("q_(2,2)=")</code> es <code>q_(2,2)</code>.\n- <b>Archivos y sonido.</b> Puede usar <code>wfile</code>, <code>rfile</code> y <code>play</code>. <code>str2num</code>, que es solo de expresiones, no puede.', 'eval("a:2; a*3")', '6', 'n'],
      ['<code>strcat(a; b; …)</code>', 'Une cadenas, igual que +.', 'strcat("A"; "-"; "CAD")=', '“A-CAD”', 't'],
      ['<code>typeof(x)</code>, <code>isa(x; "tipo")</code>', '<code>typeof</code> dice qué es lo que llegó a una función. Da <code>"number"</code>, <code>"string"</code>, <code>"strings"</code>, <code>"matrix"</code> o <code>"complex"</code>; un objeto del dibujo (<code>"point"</code>, <code>"line"</code>, <code>"circle"</code>, <code>"arc"</code>, <code>"ellipse"</code>, <code>"spline"</code>, <code>"contour"</code>, <code>"group"</code>); un texto (<code>"text"</code>) o una cota (<code>"dimension"</code>).\n\n<code>isa</code> da 1 si el valor es de ese tipo y 0 si no. Para un arco elíptico, <code>typeof</code> da <code>"ellipse"</code>, igual que para la elipse completa. Por eso pregunta primero por <code>"earc"</code>: <code>isa(x; "earc")</code> da 1 solo para un arco elíptico.\n\nSirven con <code>varargin</code>: <code>if isa(varargin_1; "line"): …</code>.', 'typeof("a")=', '“string”', 't'],
      ['<code>%class Nombre(a; b=0):</code>, <code>withattr(o; "a"; v)</code>, <code>obj(…)</code>, <code>objprop(…)</code>, <code>objcheck(…)</code>', 'Una <b>clase de valor</b>: <code>%class Pelota(p; v; g=9.81):</code> declara los atributos (los que llevan <code>=</code> y un valor son opcionales y van al final) y crea el constructor <code>Pelota(p; v)</code>. Debajo, con sangría, van sus <b>métodos</b> (<code>Pelota.update(self; dt):</code> y su cuerpo) y sus <b>atributos derivados</b> (<code>Pelota.energia:</code> y su cuerpo, que se calcula al crear la instancia y se lee como <code>o.energia</code>). La instancia es <b>inmutable</b> (<code>o0:Pelota(2; 3)</code>, <code>o0.p</code> vale 2, <code>typeof(o0)</code> da <code>"Pelota"</code>). Un método recibe la instancia (<code>self.p</code>) y devuelve otra: se llama <code>o1:o0.update(0.5)</code> (o <code>Pelota.update(o0; 0.5)</code>) y deja <code>o0</code> como estaba; las llamadas se encadenan (<code>o0.update(1).update(1).p</code>) y un atributo se lee también del resultado de una llamada: <code>Pelota.update(o0; x).p</code> (en una gráfica: <code>Pelota.update(o0; x).p vs x</code>). <code>withattr(o; "p"; 5)</code> da una copia con ese atributo cambiado (recalcula los derivados). Dos instancias se comparan con <code>==</code> y <code>!=</code>: la misma clase y cada atributo igual. Los atributos pueden ser números, matrices, cadenas u otras instancias (<code>w.q.k</code>). <code>obj</code>, <code>objprop</code> y <code>objcheck</code> son lo que arma <code>%class</code>; no se usan directamente.'],
      ['<code>error("mensaje")</code>', 'Detiene el cálculo con ese mensaje. Sirve para validar lo que recibe una función: <code>else: error("solo se admite T, L o R")</code>. El mensaje sale marcado en el texto, con el nombre de la función.'],
      ['<code>upper</code>, <code>lower</code>, <code>strtrim</code>, <code>reverse</code>', 'Pasan la cadena a mayúsculas (<code>upper</code>) o a minúsculas (<code>lower</code>), le quitan los espacios de los extremos (<code>strtrim</code>) o la invierten (<code>reverse</code>).', 'upper("abc")=', '“ABC”', 't'],
      ['<code>strrep(s; viejo; nuevo)</code>, <code>replace(s; viejo; nuevo)</code>', 'Reemplazan todas las apariciones de «viejo» por «nuevo».', 'strrep("a-b-c"; "-"; "+")=', '“a+b+c”', 't'],
      ['<code>isempty(s)</code>', 'Da 1 si la cadena está vacía, o si lo están todas las de un vector de cadenas. Un número o un vector nunca lo están.', 'isempty("")', '1', 'n'],
      ['<code>strsplit(s; sep)</code>, <code>strjoin(v; sep)</code>', '<code>strsplit</code> parte una cadena en un vector de cadenas (por espacios si no das sep). <code>strjoin</code> vuelve a unir las cadenas de un vector, con sep entre ellas.', 'strjoin(strsplit("a,b,c"; ","); " | ")=', '“a | b | c”', 't'],
      ['<code>strlength(s)</code>', 'Número de caracteres.', 'strlength("hola")', '4', 'n'],
      ['<code>contains</code>, <code>startsWith</code>, <code>endsWith</code>', 'Dan 1 si la cadena contiene el patrón (<code>contains</code>), empieza con él (<code>startsWith</code>) o termina con él (<code>endsWith</code>).', 'contains("hola mundo"; "mun")', '1', 'n'],
      ['<code>strfind(s; patrón)</code>', 'Las posiciones (desde 1) donde aparece el patrón. Si no aparece, da 0.', 'strfind("abcabc"; "bc")', '[2, 5]', 'm'],
      ['<code>strcmp(a; b)</code>, <code>strcmpi(a; b)</code>', 'Dan 1 si las cadenas son iguales. <code>strcmpi</code> no distingue mayúsculas de minúsculas.', 'strcmpi("Abc"; "aBC")', '1', 'n'],
      ['<code>extractBefore</code>, <code>extractAfter</code>, <code>extractBetween</code>', 'Dan lo que hay antes (<code>extractBefore</code>) o después (<code>extractAfter</code>) de un patrón o de una posición, o entre dos (<code>extractBetween</code>).', 'extractAfter("x=10"; "=")=', '“10”', 't'],
      ['', 'Con dos números, <code>extractBetween</code> da lo que hay entre esas posiciones, incluidas.', 'extractBetween("abcdef"; 2; 4)=', '“bcd”', 't'],
    ],
  },
  {
    title: 'Programas',
    note: 'Pasos en orden y ciclos dentro de una fórmula.\n\n- <b>Variables locales.</b> Dentro, <code>s:valor</code> asigna una variable <b>local</b>: vale solo en esa fórmula, no crea variables del documento ni cambia las de afuera.\n- <b>Escritura.</b> Se pueden escribir en varias líneas, con sangría, y se dibujan como se escribieron.\n- <b>Tope.</b> Un ciclo tiene un tope de 100 000 vueltas y 1,5 s. Si lo pasa, avisa en vez de congelar la app.',
    rows: [
      ['<code>seq(a; b; …; r)</code>', 'Hace los pasos en orden y da el valor del último.', 'seq(a:2; b:a^2; a+b)', '6', 'n'],
      ['<code>for(i; inicio..fin; cuerpo)</code>', 'Repite el cuerpo con i = inicio, inicio+1, … hasta fin. Si fin &lt; inicio, no lo repite ninguna vez. Da lo que dio la última vuelta (0 si no hubo ninguna).\n\n- <b>Con paso.</b> Usa <code>inicio..paso..fin</code>, por ejemplo <code>0..0.1..1</code>. Con paso negativo baja: <code>10..-1..1</code>.\n- <b>Con un vector.</b> En lugar del rango, i toma cada elemento.\n- <b>Variables.</b> Es una pieza de una expresión: lo que asigna dentro es local a ella y no crea variables del dibujo. Para sacarlo, entrégalo con <code>seq(…; resultado)</code> (<code>a:seq(for(i; 2..n; a_i:A_(i,i-1)); a)</code>) o escribe un bloque <code>%</code> con <code>for i in …:</code>.', 'suma2(n):seq(s:0; for(i; 1..n; s:s+i^2); s)\nsuma2(10)=', '385', 't'],
      ['<code>while(condición; cuerpo)</code>', 'Repite el cuerpo mientras la condición se cumpla. Para varios pasos en el cuerpo, usa <code>seq(…)</code>.', 'seq(k:0; while(k^2<50; k:k+1); k)', '8', 'n'],
      ['<code>break()</code>, <code>continue()</code>', 'Dentro de un <code>for</code> o un <code>while</code>, <code>break()</code> sale del ciclo y <code>continue()</code> pasa a la vuelta siguiente. En un script se escriben solos en su línea: <code>break</code>, <code>continue</code>.', 'seq(s:0; for(i; 1..10; seq(if(i > 3; break(); 0); s:s + i)); s)', '6', 'n'],
      ['<code>return(x)</code>', 'Termina la función (o el script) con el valor x, sin seguir. En un script, se escribe <code>return x</code>.', 'seq(return(5); 7)', '5', 'n'],
      ['<code>v_i:valor</code>, <code>A_(i,j):valor</code>, <code>A_(2..3,1):valor</code>, <code>A_(:,2):[…]</code>', 'Asigna un elemento, o un rango de filas y columnas, de un vector o de una matriz dentro de un programa. Trabaja sobre una copia local: la variable del documento no cambia afuera. Vale también con cadenas y con celdas de distinto tipo. Dentro del índice, <code>:</code> es todo y <code>end</code> es el último.\n\n- <b>Valor.</b> Un valor para todas las celdas del rango, o uno de la misma forma (un vector sirve en una fila o una columna).\n- <b>Crecer.</b> Un índice más allá del final agranda la matriz: <code>A_(end+1,1):x</code> agrega una fila. Las celdas nuevas valen 0, o son cadenas vacías en un vector de cadenas (o si el dibujo lo pide con la casilla del editor de matrices). Sirve para armar un vector en un <code>for</code>: si la variable no existía o tiene un solo elemento, crece como columna.\n- <b>Texto.</b> Un texto en una matriz numérica la deja con celdas de distinto tipo.\n- <b>Unidades.</b> Un destino numérico con unidades no recibe otra magnitud. Un vector de ceros sin unidades toma la del primer valor.', 'seq(p:[1,2,3]; p_2:7; sum(p))', '11', 'n'],
    ],
  },
  {
    title: 'Dibujar desde un script',
    note: 'Un texto de cálculo puede <b>dibujar</b>. <code>point</code>, <code>line</code> y <code>circle</code> crean puntos, líneas y círculos, y cada una devuelve el <b>nombre</b> de lo que crea (una cadena). Con ese nombre, las demás funciones se refieren a ello.\n\n- <b>Quién manda.</b> Lo generado lo gobierna el script. Sus puntos son fijos y se actualizan solos cuando cambian las variables que el script lee. Puedes ponerles cotas y relaciones, pero no moverlos, recortarlos ni borrarlos a mano. Para cambiarlos, cambia la llamada, o pasa el texto a <b>Ejecución manual</b>.\n- <b>Nombres.</b> Un nombre es local al texto que dibuja. Desde otro texto se usa la <b>variable</b> que lo guarda, sin comillas: <code>s1:line(p5, pto2)</code>. En un spline y entre comillas, el nombre sigue siendo local al texto.\n- <b>Ejecución manual.</b> Es una casilla en las propiedades de <b>cualquier</b> texto, y funciona como un <b>interruptor de la ejecución automática</b>: marcada, el texto no se ejecuta solo (no calcula ni define nada), lo que sirve para tener dos versiones de lo mismo, como dos <code>ec1::…</code>, y dejar activa la que quieres. El texto queda en un marco con un botón ▶. Si <b>dibuja</b>, solo dibuja al pulsarlo (con el ▶ <b>hueco</b>). Si <b>solo calcula o define</b>, pulsar ▶ lo <b>deja ejecutado</b>: el ▶ pasa a ir <b>relleno</b> y el marco, continuo, y lo que el texto define y calcula vale en todo el archivo (las gráficas y los resultados que dependen de él se recalculan y se guarda con el archivo). Otro texto manual que defina los mismos nombres, como la otra <code>ec1::…</code>, deja de valer. Desmarcar o volver a marcar la casilla lo reinicia. Lo dibujado es <b>libre</b>: elementos normales, en un grupo nuevo, sin ligas con el script. Se pueden mover, borrar y restringir, y no se regeneran. Cada pulsación suma otro grupo, no reemplaza al anterior. Al marcar la casilla, lo que el texto ya dibujaba en vivo se libera tal cual, con sus cotas y restricciones.\n- <b>Funciones propias.</b> Una función tuya también puede dibujar. Se llama asignando el resultado: <code>r:f(x)</code> (un enunciado con «=» solo muestra y no dibuja). <code>r</code> es lo que la función devuelve, y lo que crea por dentro se lee como <code>r.pa</code>, <code>r.pb</code>…, con el nombre de su variable local. <code>r.pa</code> es el punto y <code>r.pa.x</code> su coordenada. También sirve como argumento: <code>line(r.pa; q)</code>. Los números locales (<code>w</code>) no salen: siguen siendo locales.\n- <b>Puntos tuyos.</b> Un punto del dibujo (<code>p5</code>) o uno generado se pasa como argumento, y dentro la función lee <code>p.x</code> y <code>p.y</code>. También sirve como extremo de una línea, de un arco o de un spline, o como centro de un círculo: <code>line(p5; pto2)</code>. Si lo mueves, lo que se dibuja lo sigue (con un arco, sus dos extremos deben seguir a la misma distancia del centro).\n- <b>Propiedades.</b> La variable que guarda lo que dibujas tiene las mismas propiedades que los elementos del dibujo: <code>p.x</code>, <code>p.y</code> en un punto; <code>l.L</code> (o <code>l.len</code>) y <code>l.ang</code> en una línea; <code>c.r</code>, <code>c.d</code>, <code>c.x</code>, <code>c.y</code> en un círculo; <code>r</code>, <code>x</code>, <code>y</code> en un arco. Se calculan de lo que pidió el script (no se leen del dibujo) y valen más abajo en el orden de lectura. Si una variable se llama como un elemento del dibujo (<code>p1</code>), manda la variable.\n- <b>Cotas.</b> Una cota entre dos cosas generadas pasa a ser de referencia. Si el texto lee una cota de referencia que mide lo que él mismo dibuja, hay un lazo: la app avisa y deja lo generado como estaba.\n- <b>Quitar.</b> Si quitas una llamada, lo que dibujaba desaparece.\n- <b>Identificar.</b> Al seleccionar algo generado, la barra de estado dice de qué texto viene (tócala para verlo) y el texto se resalta.\n\nComo siempre en el orden de lectura, el script va arriba o a la izquierda de lo que lo lee.',
    rows: [
      ['<code>point(x; y)</code>, <code>point("A"; x; y)</code>', 'Crea un punto en (x, y), en unidades del dibujo, y devuelve su nombre. El punto es fijo.\n\n- <b>Sin etiqueta.</b> El punto se llama como la variable a la que lo asignas: <code>a:point(10; 5)</code> es el punto «a». Si un enunciado crea varios (un <code>for</code>, una función), el primero lleva ese nombre y los demás «a#2», «a#3»…\n- <b>Con etiqueta.</b> El nombre es el que escribes.\n- <b>Ámbito.</b> El nombre es local al texto.', 'a:point(10; 5)\na=', '“a”', 't'],
      ['<code>line(a; b)</code>, <code>line(a; b; "eje")</code>', 'Una línea entre dos puntos ya creados con <code>point</code>, dados por su nombre o por la variable que lo guarda. El tipo de línea es opcional ("eje", "oculta"…); sin él, la línea es continua.', 'line("A"; "B")=', '“A-B”', 't'],
      ['<code>circle(c; r)</code>, <code>circle(c; r; "oculta")</code>', 'Un círculo con centro en el punto c (creado con <code>point</code>) y radio r. El tipo de línea es opcional.', 'circle("A"; 4)=', '“o(A)”', 't'],
      ['<code>arc(c; a; b)</code>', 'Un arco con centro en el punto c y extremos a y b (creados con <code>point</code>), de a a b en sentido antihorario. a y b deben estar a la misma distancia de c, que es el radio. El tipo de línea es opcional.', 'arc("O"; "A"; "B")=', '“arc(O,A-B)”', 't'],
      ['<code>ellipse(c; a; b)</code>', 'Una elipse de centro c. El punto a es el extremo del eje 1 y el punto b está en el eje 2 (su distancia al eje 1 es el semieje menor). Los tres son puntos creados con <code>point</code>. El tipo de línea es opcional.', 'ellipse("C"; "A"; "B")=', '“ellipse(C,A,B)”', 't'],
      ['<code>earc(c; a; b; p1; p2)</code>', 'El arco elíptico de esa elipse que va de p1 a p2 en sentido antihorario. p1 y p2 deben estar sobre la elipse; si no, la app avisa. El tipo de línea es opcional.', 'earc("C"; "A"; "B"; "P"; "Q")=', '“earc(C,A,B,P,Q)”', 't'],
      ['<code>spline(["A", "B", "C"])</code>', 'Un spline por los puntos nombrados (al menos 2), creados con <code>point</code>. Un segundo texto, "cerrado", lo cierra (al menos 3 puntos); otro texto da el tipo de línea: <code>spline(["A", "B", "C"]; "cerrado"; "eje")</code>.', 'spline(["A", "B", "C"])=', '“spline(A,B,C)”', 't'],
      ['<code>contour(l1; a1; l2)</code>', 'Agrupa como un <b>contorno</b> los elementos que se dan: variables que guardan una línea, un arco, una elipse o un spline dibujados por el script (al menos 2). Un texto suelto es el nombre del grupo: <code>k:contour(ab; bc; cd; da; "perfil")</code>. Se asigna como las demás funciones: <code>k:contour(…)</code>.\n\n- <b>Por elementos.</b> Se define por los <b>elementos</b> y no por los puntos, porque entre dos puntos pueden pasar varios elementos (una línea y un arco) y un mismo punto puede estar en más de un contorno.\n- <b>Generado.</b> El grupo es generado como lo que agrupa. Si cambias los elementos de la llamada, cambian sus miembros. Si quitas la llamada, el grupo se disuelve y sus elementos quedan sueltos.\n- <b>Avisos.</b> Si un elemento no se dibujó, o ya está en otro grupo, la app avisa.', 'ab:line("A"; "B")\nbc:line("B"; "C")\ncontour(ab; bc)=', '“contour(2)”', 't'],
      ['', 'Un rectángulo que depende de w y h: cámbialos y se redibuja.', 'w:40\nh:30\np1:point(0; 0)\np2:point(w; 0)\np3:point(w; h)\np4:point(0; h)\ns1:line(p1; p2)\ns2:line(p2; p3)\ns3:line(p3; p4)\ns4:line(p4; p1)=', '“p4-p1”', 't'],
    ],
  },
  {
    title: 'Ecuaciones',
    note: 'Se resuelven numéricamente (Levenberg-Marquardt): desde un valor inicial se busca el valor que cumple la ecuación. Con varias raíces da la más cercana al valor inicial. Si no encuentra una, avisa.\n\n<code>fzero</code> resuelve una ecuación dentro de cualquier fórmula. <code>solve</code> resuelve un sistema y va sola en una línea de un texto terminada en <code>=</code>. Sus reglas completas, con las metas sobre el dibujo, están en <a href="07-texto-y-calculo.md#orden-de-lectura" data-help="calc" data-topic="Orden de lectura">Orden de lectura</a> en Texto y cálculo.',
    rows: [
      ['<code>fzero(ecuación; x; inicial)</code>', 'El valor de x que cumple la ecuación. La ecuación se escribe con <code>==</code> (<code>x^2 == 2</code>) o como una expresión que vale 0 (<code>x^2-2</code>). El valor inicial lleva las unidades de x; si lo omites, usa el valor de x en ese punto, o 1.', 'fzero(x^2 == 2; x; 1)', '1.4142', 'm'],
      ['', 'Con unidades: la fuerza que da un momento de 30 kN·m con un brazo de 2 m (en kN).', "fzero(F*2'm == 30'kN*'m; F; 1'kN)/(1'kN)", '15', 'm'],
      ['<code>ode(derivadas; t; [estados]; [iniciales]; a; b)</code>', 'Resuelve un sistema de <b>ecuaciones diferenciales</b> y′ = f(t, y) entre a y b. Es numérico, de paso adaptativo y con tolerancia relativa 10⁻⁶. Por ahora todos los valores son números reales sin unidades.\n\nArgumentos, en este orden:\n\n- <b>derivadas.</b> Un vector con una expresión por estado, en el mismo orden que <i>estados</i>: <code>[v; -x]</code>. Con un solo estado basta una expresión. Se escriben con la variable independiente y los nombres de los estados, como en <code>fzero</code>, y pueden usar las variables y las funciones del dibujo. Cada una debe dar un número finito.\n- <b>t.</b> El nombre de la variable independiente (por ejemplo, el tiempo), no un valor. Debe ser distinto de los nombres de los estados.\n- <b>estados.</b> El nombre del estado, o un vector con los nombres de todos: <code>[x; v]</code>. Son las incógnitas.\n- <b>iniciales.</b> El valor de cada estado en t = a: un número, o un vector del mismo tamaño y en el mismo orden que <i>estados</i>.\n- <b>a y b.</b> Los extremos del intervalo, con a menor que b. La integración empieza en a con los valores iniciales.\n\nLa salida es una matriz con una fila <code>[t, y₁, y₂, …]</code> por instante: la primera columna es t y las demás son los estados, en su orden. Por defecto tiene 201 filas (200 tramos iguales).\n\nUna ecuación de orden mayor se escribe como sistema: <code>x″ = −x</code> son los estados <code>[x; v]</code> con las derivadas <code>[v; -x]</code>.', 'ode(-y; t; y; 1; 0; 1; 2)', '[0, 1; 0.5, 0.6065; 1, 0.3679]', 'm'],
      ['<code>ode(…; n)</code>, <code>ode(…; n; parada)</code>', 'Dos argumentos opcionales que van después de b:\n\n- <b>n.</b> El número de tramos iguales de la salida, un entero de 1 a 100000. La salida tiene n + 1 filas. Si lo omites, n vale 200.\n- <b>parada.</b> Una condición con t y los estados, como <code>h&lt;=0</code>. La integración termina en el primer instante en que se cumple, y la última fila de la salida es ese instante. Para dar <i>parada</i> hay que dar antes n.\n\nSi la derivada no se puede calcular en un punto (por ejemplo, fuera de una tabla), el paso se achica. Si no hay forma de seguir, avisa en qué t.\n\nLas filas se grafican como columnas: <code>S_(:,2) vs S_(:,1)</code>.', '', '', ''],
      ['<code>odesolve([ecuaciones]; [condiciones]; [y(t); …]; a; b)</code>', 'Lo mismo que <code>ode</code>, con las ecuaciones <b>escritas como en el papel</b>. Por ahora todos los valores son números reales sin unidades. Tarda casi lo mismo que <code>ode</code>, que sigue siendo la forma explícita.\n\nArgumentos, en este orden:\n\n- <b>ecuaciones.</b> Un vector con una ecuación por función desconocida: <code>[x\'\'(t) == -x(t)]</code>. Cada una lleva un solo <code>==</code>. La derivada lleva la prima <b>antes</b> del paréntesis: <code>v\'(t)</code>, y <code>x\'\'(t)</code> es la segunda derivada. Es lo mismo que <code>deriv(v(t), t)</code>, <code>deriv(x(t), t, 2)</code> y <code>deriv(deriv(x(t), t), t)</code>. La prima <b>después</b> del paréntesis es una unidad: <code>x(t)\'m</code> es x(t) en metros. Una ecuación puede mezclar las derivadas de varias funciones: son lineales en ellas y se despejan numéricamente en cada paso, así que valen tus funciones y tablas.\n- <b>condiciones.</b> Un vector con las condiciones iniciales: <code>[x(0) == 1; x\'(0) == 0]</code>. Cada una se escribe <code>y(a) == valor</code>, o <code>y\'(a) == valor</code> para una derivada. Todas son en el instante donde empieza el intervalo (a). Hace falta una por cada estado: una ecuación de primer orden necesita el valor de la función, y una de segundo orden necesita también el de su derivada.\n- <b>incógnitas</b> (opcional). Las funciones desconocidas, cada una con su variable: <code>[h(t); v(t)]</code>. Todas llevan la misma variable, con un nombre distinto del de las funciones. La salida lleva <b>solo esas incógnitas y en el orden que das</b>: <code>[t, h, v]</code>. También puedes pedir sus derivadas: <code>[r(t); θ(t); r\'(t); θ\'(t)]</code> da <code>[t, r, θ, r\', θ\']</code>. Si no la das, <code>odesolve(ecuaciones; condiciones; a; b)</code>, se deducen de las ecuaciones: son los <code>nombre(variable)</code> cuyo nombre no existe en el dibujo, en el orden en que aparecen.\n- <b>a y b.</b> Los extremos del intervalo, con a menor que b.\n\nDespués de b puedes dar, como en <code>ode</code>, el número de tramos n y una condición de parada con las incógnitas (<code>h(t)&lt;=0</code>). La salida es una matriz con una fila por instante: <code>[t, incógnitas…]</code>. Con la lista de incógnitas, solo las que pediste, en tu orden: <code>[r(t); θ(t)]</code> da <code>[t, r, θ]</code>. Sin la lista, todos los estados, en el orden en que aparecen las funciones: <code>[t, r, r\', θ, θ\']</code>.\n\nUna ecuación de orden mayor pasa sola a primer orden (con sus derivadas como estados): <code>x\'\'(t) == -x(t)</code> da <code>[t, x, x\']</code> sin la lista y <code>[t, x]</code> con <code>[x(t)]</code>.\n\nUna ecuación o una condición puede ser el <b>nombre de una fórmula</b> definida antes. Con <code>Ec1::m*v\'(t) == …</code> y <code>C1::h(0) == h_{0}</code>, vale <code>odesolve([Ec1; Ec2]; [C1; C2]; …)</code>. Se pueden mezclar con las escritas ahí.', 'odesolve([y\'(t) == -y(t)]; [y(0)==1]; [y(t)]; 0; 1; 2)', '[0, 1; 0.5, 0.6065; 1, 0.3679]', 'm'],
      ['<code>solve(ec1; ec2; x; y)=</code>', 'Resuelve un sistema. Las expresiones con <code>==</code> son las ecuaciones y los nombres sueltos son las incógnitas (al menos tantas ecuaciones como incógnitas). Cada incógnita se define antes con su valor inicial, que fija su unidad.\n\nLa salida muestra la solución y, desde esa línea, cada incógnita vale su solución. Si no la encuentra, da ⚠: prueba otros valores iniciales.', 'x:1\ny:1\nsolve(x+y==10; x-y==2; x; y)=\nx*y=', '24', 't'],
      ['', 'Un sistema no lineal: dos números con producto 12 y suma 7. Con otros valores iniciales puede dar la otra solución (a = 3, b = 4).', 'a:2\nb:2\nsolve(a*b==12; a+b==7; a; b)=\na=', '4', 't'],
      ['', 'Con unidades: una fuerza por un brazo dan 30 kN·m, y la fuerza es 3 kN por cada metro del brazo.', "F:1'kN\nL:1'm\nsolve(F*L==30'kN*'m; F==3*L*'kN/'m; F; L)=\nL/(1'm)=", '3.162', 't'],
      ['<code>solve([ec1; ec2], [x; y])=</code>', 'Lo mismo con dos vectores columna, uno con las ecuaciones y otro con las incógnitas. Sirve para un sistema grande que no cabe en una línea. La salida es un vector <code>[x=…; y=…]</code>. Con coma decimal: <code>solve([ec1 | ec2]; [x | y])=</code>.', 'x:1\ny:1\nsolve([x+y==3; x-y==1], [x; y])=\nx=', '2', 't'],
    ],
  },
  {
    title: 'Cálculo simbólico',
    note: 'Una línea que termina en <code>==</code> se calcula de forma <b>simbólica</b> y se dibuja con <b>≡</b>: el resultado es una fórmula, no un número. <code>=</code> sigue dando el número, con los valores de ese punto.\n\n- <b>Variables.</b> Las variables que ya tienen valor siguen como símbolos (<code>a*x^2</code> da <code>a·x²</code>), así que el resultado vale aunque cambien.\n- <b>Comprobación.</b> Antes de mostrarse, cada resultado se <b>comprueba con números</b> en varios puntos. Si no coincide con la expresión, sale ⚠ en vez de un resultado dudoso.\n- <b>Motor.</b> El motor (Compute Engine) se descarga la primera vez que se usa (unos 2 MB; mientras llega, la salida muestra «…»). Después funciona sin conexión.\n- <b>Ángulos.</b> Con «Ángulos en grados», sin, cos y tan reciben grados también aquí (la derivada de sin(x) lleva π/180).',
    rows: [
      ['<code>expr==</code>', 'Simplifica: da el resultado simbólico de la expresión.', '(x^2-1)/(x-1)==', 'x+1', 't'],
      ['<code>deriv(expr; x)</code>, <code>deriv(expr; x; n)</code>', 'Derivada respecto de x. Se dibuja d/dx. <code>n</code> es el orden, de 0 a 50 (el orden 0 es la expresión misma), y puede ser una variable del dibujo.\n\n- <b>Fórmula.</b> Con <code>==</code> da la fórmula de la derivada.\n- <b>Valor.</b> Con <code>=</code> da su valor con el valor que x tiene en ese punto, y con las unidades de la expresión divididas por las de x. Hasta el orden 4 se calcula con diferencias finitas (numérica). De ahí en adelante se evalúa la derivada simbólica exacta en el punto, porque las diferencias finitas pierden una o dos cifras por orden.', 'deriv(x^2*y; x)==', '2*x*y', 't'],
      ['<code>f\'(x)</code>, <code>f\'\'(x)</code>', 'La derivada de una función tuya <code>f</code> de un parámetro, cuando no definiste una <code>f\'</code> propia (si la defines, manda la tuya, como siempre con las primas).\n\n- <code>f\'(2)=</code> es su valor en 2 y <code>f\'(x)==</code> la fórmula.\n- <code>f\'\'</code>, <code>f\'\'\'</code>… son las derivadas de orden 2, 3…\n- Equivale a <code>deriv(f(x); x; n)</code>. El argumento puede ser una expresión: <code>f\'(2*x)==</code> deriva f y la evalúa en 2x.\n\nCon varios parámetros usa <code>deriv</code>.', 'f(x):x^3\nf\'(2)=', '12', 't'],
      ['', 'El valor de la derivada en x = 3.', 'x:3\nderiv(x^2; x)=', '6', 't'],
      ['', 'Segunda derivada.', 'deriv(x^3; x; 2)==', '6*x', 't'],
      ['', 'De una función del documento: se usa su fórmula. Con <code>g(x):deriv(f(x); x)==</code> la fórmula de g es la derivada (exacta, y se calcula una sola vez).', 'f(x):x^3\ng(x):deriv(f(x); x)==\ng(2)=', '12', 't'],
      ['<code>integral(expr; x)</code>, <code>int(expr)dx</code>', 'Integral indefinida (sin la constante). Se dibuja ∫ … dx. Solo se calcula con <code>==</code>, porque no tiene un valor numérico. Si no tiene forma simbólica (como ∫ sin(x)/x), da ⚠: usa entonces la integral con límites, que es numérica.', 'int(x*e^x)dx==', 'x*e^x-e^x', 't'],
      ['', 'Con límites y <code>==</code>: el valor exacto (con <code>=</code>, el numérico).', 'int_0^1(x^2)dx==', '1/3', 't'],
      ['<code>expand(expr)</code>, <code>factor(expr)</code>', 'Expande y factoriza una expresión. Solo valen con <code>==</code>.', 'factor(x^2-5*x+6)==', '(x-3)*(x-2)', 't'],
      ['', '', 'expand((x+1)^2)==', 'x^2+2*x+1', 't'],
      ['<code>[…]==</code>', 'Vectores y matrices: cada elemento se calcula por separado, y se comprueba cada uno además del resultado entero. Sirve para el gradiente o el hessiano. Con <code>H(x; y):[…]==</code> la fórmula de H es la matriz exacta, y <code>H(x; y)_(1; 2)==</code> es uno de sus elementos.\n\n- <b>Operaciones.</b> Valen las de matrices (<code>+ - *</code>, <code>.* ./ .^</code>, <code>^T</code>, <code>A^n</code> con n entero, por bloques) y las funciones de un valor sobre una matriz (<code>sin([x, y])</code>).\n- <b>Cálculo.</b> Valen <code>deriv</code>, <code>integral</code>, <code>expand</code> y <code>factor</code>.\n- <b>Reordenar, sumar o multiplicar.</b> Valen <code>transpose</code>, <code>diag</code>, <code>trace</code>, <code>sum</code>, <code>prod</code>, <code>mean</code>, <code>cumsum</code>, <code>dot</code>, <code>cross</code>, <code>kron</code>, <code>reshape</code>, <code>repmat</code>, <code>fliplr</code>, <code>horzcat</code>, <code>polyval</code>, <code>conv</code>, <code>polyder</code>, <code>polyint</code>, <code>size</code>…\n- <b>También valen.</b> <code>det</code> (hasta 6×6), <code>inv</code> y <code>A^(-n)</code> (hasta 4×4), <code>linsolve</code> con A cuadrada, <code>norm</code>, <code>dist</code>, <code>variance</code>, <code>std</code>, <code>eig</code> (hasta 2×2) y <code>roots</code> (hasta grado 2).\n- <b>Solo con números.</b> Las que ordenan o comparan (<code>max</code>, <code>sort</code>, <code>rank</code>…) y las que crean (<code>eye</code>, <code>zeros</code>, <code>linspace</code>).', 'f(x;y):x^2*y\n[deriv(f(x;y); x), deriv(f(x;y); y)]==', '[2*x*y, x^2]', 't'],
      ['<code>"texto"==</code>', 'Una cadena es un <b>símbolo opaco</b>: se opera como una letra y no como el número que parezca (<code>"1"</code> no es 1, así que <code>a*"1"</code> no se simplifica a a). Sirve para llevar celdas de texto de una matriz por el cálculo simbólico.\n\nCon una cadena en la expresión, las unidades se tratan como símbolos (la cadena podría llevar cualquier unidad). Sin cadenas, sumar magnitudes distintas da el motivo (<code>a\'m+2*b</code>).', '[a,"2";3,4]*["1";b]==', '[a*“1”+“2”*b; 3*“1”+4*b]', 't'],
      ['Programas', 'Un programa (<code>seq</code>, <code>for</code>, <code>while</code>, <code>if</code>, o una función escrita con %) también se calcula con <code>==</code>. Sus variables guardan fórmulas, no números.\n\n- <b>Índices.</b> <code>x_k</code> con k = 2 es el símbolo x_2, y <code>m_(j,k):…</code> llena una matriz.\n- <b>Funciones.</b> Una función que es un programa recibe sus valores como fórmulas: <code>Hesse(f(x))==</code> deriva la fórmula de f. Con <code>f::…</code> (asignación simbólica) se escribe <code>Hesse(f)==</code>.\n- <b>Condiciones.</b> Los límites de <code>for</code> y las condiciones de <code>if</code> y <code>while</code> deben poder calcularse con números. Las condiciones admiten <code>and</code>, <code>or</code>, <code>not</code> y <code>xor</code>.', 'n:2\nf(x):x_1^2*x_2\ngrad(f):seq(for(k; 1..n; g_k:deriv(f; x_k)); g)\ngrad(f(x))==', '[2*x_1*x_2; x_1^2]', 't'],
      ['<code>solve(ec; x)==</code>', 'Despeje simbólico: da las soluciones como fórmulas, sin asignar nada. Con <code>=</code>, <code>solve</code> es el numérico. También resuelve sistemas: <code>solve(ec1; ec2; x; y)==</code>, o con dos vectores: <code>solve([ec1; ec2], [x; y])==</code>, que responde con un vector <code>[x==…; y==…]</code>.', 'solve(sigma==M*c/I; I)==', 'M*c/σ', 't'],
    ],
  },
  {
    title: 'Datos entre dibujos',
    note: 'Guardan un valor para leerlo después o desde otro dibujo. Los datos viven en este navegador, en este dispositivo: Archivo → Datos los muestra, exporta e importa.\n\nSe escriben al confirmar un cambio del dibujo, no al arrastrar ni en la simulación. <code>rfile</code> lee siempre lo guardado. Así, con <code>c:rfile(n)</code> y <code>wfile(c+1; n)</code>, cada cambio suma 1 y se ve lo último guardado.',
    rows: [
      ['<code>wfile(valor; Nombre)</code>', 'Guarda el valor en el archivo de datos <i>Nombre</i> y da 1. El valor puede ser un número con su unidad, un vector, una matriz, una matriz con celdas de distinto tipo o una cadena.\n\nEl nombre no se evalúa: es el de una variable (no importa su valor, ni si existe) o una cadena con extensión, <code>"datos.txt"</code>. El archivo es texto con la sintaxis de A-CAD y punto decimal: <code>12\'kN</code>, <code>[1, 2; 3, 4]\'mm</code>, <code>"texto"</code>, <code>["id", "L"; 1, 5\'mm]</code> (cada celda con su unidad).', 'a:12\'kN\nwfile(a; MiVariable)=', '1', 't'],
      ['<code>rfile(Nombre)</code>', 'El valor guardado con <code>wfile</code>, con sus unidades: <code>q:rfile(MiVariable)</code> da 12 kN. Si no hay datos con ese nombre, da ⚠.', '', '', ''],
      ['<code>rfile(Nombre; inicial)</code>', 'Lo guardado o, si todavía no hay datos con ese nombre, <i>inicial</i> (que solo se calcula entonces): sirve para empezar, <code>c:rfile(n; 0)</code>. Es una extensión de A-CAD.', 'rfile(NoExiste; 42)', '42', 'n'],
      ['<code>importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f)</code>', 'Lee un archivo de la carpeta <b>Datos</b> (un CSV, un PRN o texto con columnas; se importa en Archivo → Datos) como una matriz, un vector (una fila o una columna) o un número (una celda).\n\nLos parámetros van en este orden. Los que valen 0 se pueden dejar al final.\n\n- <i>nombre</i>: el archivo, una cadena.\n- <i>d_dec</i>: <code>"."</code> o <code>","</code> (0: el del dibujo).\n- <i>d_arg</i>: <code>";"</code> o <code>","</code>, el de las expresiones del archivo (0: el del dibujo). No puede ser el decimal.\n- <i>d_col</i>: lo que separa las columnas (0: espacios; <code>"\\t"</code> es el tabulador). Una celda entre comillas o entre <code>$</code> no se parte.\n- <i>r_1</i>, <i>r_2</i>, <i>c_1</i>, <i>c_2</i>: primera y última fila y columna que se leen, desde 1 (0: desde la primera o hasta la última). Así se salta un encabezado.\n- <i>f</i>: 0 números; 1 expresiones (<code>"texto"</code>, <code>$matemáticas$</code>, una cuenta como <code>2*3</code>, con unidades); 2 mixto (un número es un número, <code>"texto"</code> y <code>$…$</code> como en 1, y otro texto va tal cual).\n\nSi hay texto y números (o unidades distintas), el resultado es una matriz con celdas, que se corta como cualquier matriz (<code>M_(2..end;2)</code>). Si todo es texto en una fila o columna, es un vector de cadenas. Las expresiones se calculan solas, sin las variables del dibujo. Los datos cambian con Archivo → Datos.', '', '', ''],
      ['<code>entered(nombre)</code>', 'Da 1 en el paso que inició un Enter sobre el texto que define <i>nombre</i> (en la edición en el lugar, también si no lo cambiaste) y 0 en cualquier otro paso: abrir el dibujo, mover algo, editar otro texto. Sirve para ejecutar una orden al confirmarla: <code>wfile(si(entered(orden); hacer(x; orden); x); Estado)</code>.', 'entered(x)', '0', 'n'],
      ['<code>simend()</code>, <code>simend("nombre")</code>', 'Da 1 solo en el paso que corre cuando una simulación llega a su tiempo final y 0 en cualquier otro paso. Con un nombre, solo para el controlador de simulación que se llama así; sin nombre, para cualquiera. Sirve para seguir con lo que va después de la simulación: <code>if(simend("reloj"); play("alarma"); 0)</code>. Ese paso es como el que confirma un cambio: ejecuta <code>wfile</code> y <code>play</code>, con el dibujo en su estado final (antes de volver a como estaba).\n\nNo lo activan detener a mano, un aviso del mecanismo, el paso atrás, el ciclo (↻), el vaivén (⇄) ni mover la barra.', 'simend()', '0', 'n'],
    ],
  },
  {
    title: 'Sonidos',
    note: 'Archivos de audio de la carpeta de datos del dispositivo. En Archivo → Datos… se importan con un nombre, se prueban, exportan y borran. Al importarlos se reducen (un canal, 16 kHz, 8 bits): unos 16 KB por segundo.\n\nEl dibujo lleva incrustados los sonidos que nombra entre comillas, <code>play("nombre")</code>, y los restaura al abrirse si faltan. Un nombre armado con una variable no viaja con el dibujo.',
    rows: [
      ['<code>play("nombre")</code>', 'Hace sonar el sonido del dibujo con ese nombre, una vez, en el paso que confirma un cambio del dibujo (un Enter en un texto: el mismo paso en que se ejecuta <code>wfile</code>). Da 1 si el dibujo tiene ese sonido y 0 si no, sin error.\n\nNo suena al redibujar, al arrastrar, al abrir el dibujo ni mientras corre la simulación; al terminarla sí, en su paso final, con <code>if(simend(); play("alarma"); 0)</code>. Se puede usar dentro de una función o de una biblioteca: <code>if(choca; play("explosion"); 0)</code>. Los navegadores solo dejan sonar después de un toque o una tecla.', '', '', ''],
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
// Seccion de la ayuda (HTML): una lista por grupo, con cada funcion en negrita, lo que hace y su ejemplo. T traduce un texto (en español, la identidad).
export function funcRefHtml(T = id) {
  const labels = [T(FIXED.cols[2]), T(FIXED.cols[3])];
  const list = (g) => groupRows(g.rows).map((grp) => entryHtml(grp, T, labels, exampleHtml, (r) => `<code>${esc(r)}</code>`)).join('');
  return FUNC_GROUPS.map((g) => `<h4>${T(g.title)}</h4>${g.note ? notesHtml(T(g.note)) : ''}<ul class="fref">${list(g)}</ul>`).join('\n');
}

// Capitulo del manual (Markdown, docs/funciones.md y docs/en/funciones.md). Se regenera con «npm run docs»; test/funcref.test.mjs avisa si quedo viejo.
const unesc = (x) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const mdCode = (x) => (x.includes('`') ? '`` ' + x + ' ``' : '`' + x + '`');
const md = (h) => h.replace(/<code>([^<]*)<\/code>/g, (_, x) => mdCode(unesc(x)))
  .replace(/<b>([^<]*)<\/b>/g, '**$1**').replace(/<i>([^<]*)<\/i>/g, '*$1*').replace(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g, '[$2]($1)');
export function funcRefMarkdown(T = id) {
  const head = `# ${T(FIXED.title)}\n\n${T(FIXED.intro)}\n\n${T(FIXED.nav)}\n`;
  const labels = [T(FIXED.cols[2]), T(FIXED.cols[3])];
  const body = FUNC_GROUPS.map((g) => `## ${T(g.title)}\n\n${g.note ? notesMd(T(g.note), md) + '\n\n' : ''}${groupRows(g.rows).map((grp) => entryMd(grp, T, md, mdCode, labels)).join('\n\n')}`).join('\n\n');
  return `${head}\n---\n\n${body}\n\n---\n\n${T(FIXED.nav)}\n`;
}
