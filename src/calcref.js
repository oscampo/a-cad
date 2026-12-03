// Referencia de «Texto y cálculo»: la misma fuente arma la sección de la ayuda (HTML) y el capítulo
// docs/07-texto-y-calculo.md. test/calcref.test.mjs comprueba que cada ejemplo da lo anotado y que el manual está al día.
//
// Cada grupo: { title, note?, head?, rows, rules? }. Una fila: [escribes, qué hace, ejemplo, se ve, modo] (HTML en las
// dos primeras columnas, texto plano en las otras dos). El modo dice cómo se comprueba el ejemplo:
//   't'   lo que se teclea en una ecuación (bloque $$…$$); «se ve» es el texto dibujado, línea por línea;
//   'p'   un texto normal (lo que se teclea tras el «"»); «se ve» es el texto dibujado sin los «$»;
//   'mig' un texto de un dibujo anterior a la v2.0; «se ve» es como queda al abrirlo;
//   ''    no se comprueba (depende del dibujo o de cómo se ve en pantalla).
// head: los títulos de las columnas, si no son los de siempre (una tabla sin ejemplos tiene solo dos).

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const c = (...xs) => xs.map((x) => `<code>${esc(x)}</code>`).join(', ');

export const CALC_GROUPS = [
  {
    title: 'Escribir un texto (T)',
    note: 'Toca donde va el punto de inserción y escribe ahí mismo, sin ventana. Lo que escribes es una <b>ecuación</b>: se guarda como bloque ' + c('$$…$$') + ', así que los delimitadores no se teclean (se ven en las propiedades del texto, doble toque).',
    head: ['Tecla', 'Qué hace'],
    rows: [
      ['<b>Enter</b>', 'Dibuja lo escrito y abre otra entrada justo debajo.'],
      ['<b>Shift+Enter</b>', 'Otra línea en el mismo bloque (otra ecuación).'],
      ['<b>Esc</b>', 'Descarta lo que escribes.'],
      ['<b>Enter</b> en una entrada vacía', 'Termina. Cambiar de herramienta también termina, y dibuja lo escrito.'],
      ['Tocar en otro sitio', 'Dibuja lo escrito y mueve la entrada allí.'],
      [c('"') + ' o un espacio al empezar', 'Texto normal en vez de ecuación (sirven también las comillas ' + c('“') + ' del teclado del iPad; la comilla o el espacio no se guardan). Ver «Texto normal, fórmulas y literales».'],
      [c('%') + ' al empezar', '<b>Script</b>: una función escrita como programa, con sangría (ver <a href="funciones.md#programas" data-help="funcs" data-topic="Programas">Programas</a> en Funciones). La primera línea es la firma (' + c('%suma2(n):') + ') y debajo, con sangría: ' + c('s:0') + ' asigna una variable local, ' + c('for i in 1..n:') + ', ' + c('while condición:') + ' e ' + c('if c:') + ' / ' + c('elif c:') + ' / ' + c('else:') + ' abren un bloque con más sangría, ' + c('g(x): …') + ' define una función local, que ve los parámetros y las variables del script (con el valor que tengan al llamarla), y ' + c('#') + ' comenta; ' + c('break') + ' sale del for o while, ' + c('continue') + ' pasa a la vuelta siguiente y ' + c('return x') + ' termina con el valor x; si no, la última línea es el valor. Enter mantiene la sangría (y la aumenta tras ' + c(':') + '), Tab sangra y Shift+Enter lo dibuja. Se dibuja colapsado, como un cuadro con su nombre; la casilla <b>Mostrar el código</b> de sus propiedades lo expande: la sangría y las palabras del programa quedan como código y cada expresión se dibuja como fórmula (' + c('s:s+i^2') + ' se ve «s := s + i²», con subíndices, fracciones y la notación de la derivada), para leerlo y revisarlo como en papel. Al editarlo se ve tal como se escribió. Los errores dicen su línea.'],
      [c('%') + ' solo', '<b>Bloque</b>: un script sin firma (la primera línea es solo ' + c('%') + ', o ' + c('% # …') + ', con un comentario). Se ejecuta en su lugar del orden de lectura, como un script de Python, y lo que asigna pasa a ser variable del dibujo: ' + c('m_(j,k):…') + ' crea la variable ' + c('m') + ', y una ' + c('g(x): …') + ' es una función del dibujo. Una variable que ya tenía valor sigue con él: un segundo bloque con ' + c('B_(n+1):…') + ' agrega a la ' + c('B') + ' del primero. El subíndice entre paréntesis es una posición (también con variables del dibujo: ' + c('f_(n)') + '); sin paréntesis, ' + c('f_n') + ' es otra variable, salvo que ' + c('n') + ' sea un contador de ' + c('for') + '. Los contadores de ' + c('for') + ' quedan dentro. Si con números no se puede (deriva una fórmula ' + c('f::…') + ' o usa ' + c('x_k') + ' como símbolo), cada variable queda como fórmula: ' + c('m==') + ' la da exacta y ' + c('m=') + ' la calcula con los valores de ese punto. Se dibuja colapsado con los nombres que crea (' + c('▸ m') + ').'],
      ['<b>Sugerencias</b> (botón ' + c('ƒx') + ' o Ctrl+Espacio)', 'Una lista bajo el cursor con lo que existe <b>en ese lugar de la página</b>: variables y funciones definidas antes, cotas, bibliotecas insertadas antes (tras ' + c('UF.') + ', sus nombres públicos) y las funciones de A-CAD. Lo que se define más abajo no aparece: ahí todavía no existe. No distingue mayúsculas (' + c('kt') + ' encuentra ' + c('Kt_(C2)') + ') y las letras en orden bastan (' + c('csu') + ' encuentra ' + c('C_(surf)') + '). Al lado, el detalle: la definición dibujada, el valor en ese lugar, o la ayuda y un ejemplo; la ayuda de un script son las líneas ' + c('#') + ' que siguen a su firma. Con la lista abierta, Enter o Tab aceptan, las flechas eligen y Esc la cierra sin borrar lo escrito. Mientras escribes los valores de una función, una pastilla sobre la entrada muestra su firma con el argumento actual resaltado. En <b>Configuración → Sugerencias al escribir</b>: automáticas (aparecen con 2 letras; por defecto en el PC y el iPad) o a pedido (por defecto en el celular).'],
      ['Insignia azul', 'Junto a la esquina de la entrada: ' + c('α') + ' es una ecuación, ' + c('A') + ' es texto normal y ' + c('{}') + ' un script.'],
      [c('[', '(', '{', '$', '<', '`'), '<b>Se cierran solos</b>: aparece el cierre y el cursor queda en medio (' + c('[|]') + '). Teclear el cierre cuando ya está delante solo avanza; borrar en un par vacío borra los dos; con texto seleccionado, lo encierra. ' + c('$') + ' dentro de ' + c('$|$') + ' da ' + c('$$|$$') + '. No se cierran delante de una letra o un número, ni ' + c('<') + ' dentro de una fórmula (es «menor que»), ni el ' + c('$') + ' o la ' + c('`') + ' que cierran algo ya abierto. Vale también en el campo Texto de las propiedades.'],
      [c('\\') + ' y una letra, o Ctrl+G', '<b>Letras griegas</b> sin teclado griego. ' + c('\\a') + ' se vuelve α al teclear la letra (Retroceso justo después deja ' + c('\\a') + '). Ctrl+G convierte la letra antes del cursor (otra vez la devuelve) o todo lo seleccionado; en el Mac también es Ctrl, no Cmd. Tabla: ' + c('a') + ' α, ' + c('b') + ' β, ' + c('c') + ' χ, ' + c('d') + ' δ, ' + c('e') + ' ε, ' + c('f') + ' φ, ' + c('g') + ' γ, ' + c('h') + ' η, ' + c('i') + ' ι, ' + c('j') + ' ϕ, ' + c('k') + ' κ, ' + c('l') + ' λ, ' + c('m') + ' μ, ' + c('n') + ' ν, ' + c('p') + ' π, ' + c('q') + ' θ, ' + c('r') + ' ρ, ' + c('s') + ' σ, ' + c('t') + ' τ, ' + c('u') + ' υ, ' + c('v') + ' ϖ, ' + c('w') + ' ω, ' + c('x') + ' ξ, ' + c('y') + ' ψ, ' + c('z') + ' ζ; ' + c('D') + ' Δ, ' + c('F') + ' Φ, ' + c('G') + ' Γ, ' + c('J') + ' ϑ, ' + c('L') + ' Λ, ' + c('P') + ' Π, ' + c('Q') + ' Θ, ' + c('S') + ' Σ, ' + c('V') + ' ς, ' + c('W') + ' Ω, ' + c('X') + ' Ξ, ' + c('Y') + ' Ψ. Las mayúsculas que se ven igual que una latina (Α, Β, Ε…) y la ο no se convierten. Si la letra siguiente puede comenzar un símbolo o el nombre de una griega (' + c('\\in') + ', ' + c('\\to') + ', ' + c('\\al') + '…), vuelve a ' + c('\\i') + ' y la palabra se escribe tal cual; al terminarla, un símbolo se queda (' + c('\\in') + ' se dibuja ∈), el nombre de una griega se vuelve la letra (' + c('\\alpha') + ' α) y lo demás es la griega más el resto, como antes (' + c('\\an') + ' αn).'],
    ],
  },
  {
    title: 'Asignar y mostrar valores',
    note: 'Cada línea de una ecuación es un enunciado. El valor se actualiza solo cuando el dibujo cambia.',
    rows: [
      [c('x:valor'), 'Asigna a <b>x</b> el valor de una expresión. Se dibuja ' + c('x:=valor') + ', tal como lo escribiste.', 'x:2*3', 'x:=2*3', 't'],
      [c('x:=valor'), 'Lo mismo, tecleando ' + c(':=') + '.', 'k:=4', 'k:=4', 't'],
      [c('expr='), 'Un <b>=</b> al final de la línea muestra el valor, con hasta 3 decimales. Desde 1e6 se muestra en notación científica (<code>2.569e6</code>, 4 cifras significativas); el umbral se cambia en <b>Configuración → Notación científica desde</b>.', '2/3=', '2/3=0.667', 't'],
      [c('x:expr='), 'Asigna y muestra el valor en la misma línea.', 'x:2*3=\ny:x+1=', 'x:=2*3=6\ny:=x+1=7', 't'],
      [c('expr=='), 'Dos <b>=</b> al final: el resultado <b>simbólico</b>, una fórmula en vez de un número; se dibuja con <b>≡</b>. Derivadas, integrales, despejes, expandir y factorizar: ver <a href="funciones.md#cálculo-simbólico" data-help="funcs" data-topic="Cálculo simbólico">Cálculo simbólico</a> en Funciones y operadores.', '(x^2-1)/(x-1)==', '(x^2-1)/(x-1)-=x+1', 't'],
      [c('f::expr'), 'Dos <b>:</b>: asignación <b>simbólica</b>. f es la fórmula (sus letras son símbolos), no un número; se dibuja <b>f :≡ expr</b>. Se usa sin paréntesis: <code>deriv(f; x)==</code> deriva la fórmula y <code>f=</code> la calcula con los valores de ese punto. Con <code>f::expr==</code> se simplifica primero y la fórmula pasa a ser el resultado.', 'f::x^2*y\nderiv(f; x)==', 'f:-=x^2*y\n(d)/(dx)\\ f-=2*x*y', 't'],
      ['Notación científica', c('2.5e6') + ' es 2.5·10⁶ y ' + c('3e-4') + ' es 0.0003 (también con ' + c('E') + '). Un número muy pequeño se muestra con 4 cifras significativas en vez de 0.', 'p:2.5e6\nq:3e-4=', 'p:=2.5e6\nq:=3e-4=0.0003', 't'],
      [c("x:valor'unidad"), '<b>Unidad</b>: el valor va en esa unidad. Las unidades se convierten y se propagan: ' + c('F*2') + ' sigue en N. Hay unidades del SI con prefijo (m, g, s, A, K, mol, N, Pa, J, W, V, Ω, Hz, L, bar; k, M, G, c, m, µ, n...) y otras usuales (min, h, rpm, atm, psi con prefijo como kpsi, ksi, kgf, lbf, kip, in, ft, lb, hp, gal, deg, rad, %). Si el valor ya trae unidades, solo dice en qué unidad mostrarlo.', "F:250'N\nF=\nF*2=", 'F:=250 N\nF=250 N\nF*2=500 N', 't'],
      [c("x:expr'unidad="), 'Con ' + c('=') + ' el valor calculado se muestra en esa unidad.', "a:2*3'm/s^2=", 'a:=2*3=6 m/s²', 't'],
      [c("valor'unidad"), 'Unidades dentro de una expresión. Una unidad compuesta va entre paréntesis: ' + c("3'(m/s)") + '.', "L:2'm+30'cm\nL=", 'L:=2 m+30 cm\nL=2.3 m', 't'],
      [c("expr='unidad"), 'Muestra el valor en la unidad pedida (de la misma magnitud; si no, ⚠).', "F:2'kN\nF='N", 'F:=2 kN\nF=2000 N', 't'],
      ['Unidad automática', 'Sin unidad pedida, el resultado sale en la unidad de una variable de texto de la expresión o en la habitual del sistema de unidades del documento (<b>Configuración → Unidades</b>): en el SI mm o m, mm² o m², N o kN, N·mm, N·m o kN·m, MPa; en anglosajón in o ft, in² o ft², lbf o kip, lbf·in, kip·in o kip·ft, psi o ksi. Se pasa a la unidad mayor cuando el número llega a 1000 y en ella queda en 1 o más (3200 mm es 3,2 m; 1963,5 mm² sigue en mm²). Una cota con unidad no decide la unidad del resultado: D2 de «126 in» da <code>D2=3,2004 m</code> en el SI. El momento y la energía se muestran como momento (N·m); <code>=\'J</code> pide joules.', "F:5000'N\nA:2'cm^2\nF/A=", 'F:=5000 N\nA:=2 cm²\nF/A=25 MPa', 't'],
      ['Unidades que no cuadran', 'Sumar, restar o comparar magnitudes distintas da ⚠, igual que un número sin unidades sumado a uno con unidades. La excepción es el <b>0</b>: vale con cualquier unidad (0 m = 0 kN), así que <code>x>0</code> con x en in, <code>x+0</code> o <code>[0, x]</code> funcionan, y una función como <code>if(x>a; x-a; 0)</code> sirve con o sin unidades. Las funciones (sin, ln...) piden números sin unidades; sqrt, abs y round las conservan.', "2'N+3=", '2 N+3=⚠', 't'],
      ['Ángulo con unidad', c("deg") + ', ' + c('°') + ' y ' + c('rad') + ' hacen un ángulo. En una cota, una longitud con unidades se convierte a mm.', "sin(30'deg)=", 'sin(30 deg)=0.5', 't'],
      [c('x:a..b;n'), '<b>Rango</b>: n valores de a hasta b, un vector columna. Con punto decimal también se escribe ' + c('x:a..b,n') + '; con coma decimal, siempre con ' + c(';') + '. <b>Dentro de una expresión</b> (o de una gráfica) el rango va entre paréntesis: ' + c('(1..10,10)^T') + ', ' + c('(0..0.5..2)') + '.', 'x:1..5;5', 'x:=[1; 2; 3; 4; 5]', 't'],
      [c('x:a..paso..b'), 'Rango con paso. Para que baje, el paso es negativo: ' + c('x:n-1..-1..1') + ' da n-1, n-2, …, 1 (' + c('n-1..1') + ' sin paso solo sube, y no dice cuántos valores son).', 'x:0..0.5..2', 'x:=[0; 0.5; 1; 1.5; 2]', 't'],
      ['Vector con unidades', 'Una unidad para todos los elementos: ' + c("[1,2,3]'mm") + ', ' + c("[1'm, 20'cm]") + ' o un rango ' + c("0..10;5'mm") + '. Se muestran todos en la misma unidad, y una gráfica los usa en esa unidad (la leyenda la dice). Mezclar magnitudes en un vector da ⚠.', "v:[1,2,3]'mm\nv*2=\nsum(v)=", 'v:=[1, 2, 3] mm\nv*2=[2, 4, 6] mm\nsum(v)=6 mm', 't'],
      ['Unidades propias', 'Una línea <code>cantidad:cantidad</code> con exactamente una unidad nueva, en cualquiera de los dos lados, define esa unidad: ' + c("1'vuelta:2π'rad") + ', ' + c("1.70'm:1'persona") + ', o ' + c("1'persona:'persona") + ' (la misma unidad en los dos lados) para una magnitud nueva que no se mezcla con ninguna otra. Vale en todo el dibujo, esté donde esté (no sigue el orden de lectura), con letras, _ y números (sin empezar por número) y sin prefijos. No puede redefinir una unidad que ya existe, con o sin prefijo: ' + c("1'in:30'mm") + ' o ' + c("1'mm:'mm") + ' dan ⚠, y definir la misma unidad dos veces también. Solo unidades proporcionales (sin cero desplazado: °C y °F no valen).', "1'vuelta:2π'rad\na:0.25'vuelta\na='deg", "1'vuelta:2π'rad\na:=0.25 vuelta\na=90 deg", 't'],
      ['Temperatura', 'K y °R son absolutas (y sirven también para una diferencia). <code>°C</code> y <code>°F</code> (o <code>degC</code> y <code>degF</code>, sin el símbolo) llevan su cero: ' + c("30'K") + ' en °C es -243.15, no 30. Una temperatura sin unidad pedida sale en K (°R en el sistema anglosajón). Restar dos temperaturas da una diferencia; multiplicar o dividir una en °C o °F, o sumar dos, da ⚠: para el número en °C escribe ' + c("(T-0'°C)/1'K") + '. Dentro de una unidad compuesta (' + c("W/(m^2*K)") + ') el grado es solo un tamaño.', "T:30'K\nT='°C", "T:=30 K\nT=-243.15 °C", 't'],
      ['Editor de matrices', 'Con un <b>doble toque</b> (o doble clic) sobre una matriz del texto, en las <b>Propiedades</b> se abre su editor: una rejilla con los números de fila y de columna, donde cada celda es el texto del elemento (un número, una expresión como <code>sin(π/4)</code>, una cadena). Las celdas vacías se ven sombreadas y se encienden al tener dato; una celda vacía queda en la matriz como <code>0</code>, para poder calcular con ella. La casilla <b>Celdas vacías como texto vacío</b> la deja como la cadena vacía <code>""</code>: es una opción del dibujo, que vale también para las posiciones que no se definieron al asignar un elemento (<code>v_k:valor</code> más allá del final o en un vector que no existía). Unos <b>+</b> grandes en los bordes de la fila y la columna de la celda activa añaden filas y columnas; tocar el <b>número</b> de una fila o columna abre un menú para insertar o eliminar. Enter baja a la celda de abajo, y se puede pegar una tabla de una hoja de cálculo (columnas con tabulador). Si el texto es solo la matriz, no se muestra el campo «Texto». El texto se reescribe, alineado, cuando ninguna celda tiene problemas y el dibujo lo admite (si no, queda sin aplicar y la rejilla dice el motivo).', '', '', 't'],
      ['Ángulos', 'Según <b>Configuración → Ángulos en</b>. En grados (los dibujos anteriores), un valor con π es un ángulo en radianes y uno sin π es un número a secas: <code>sin(30)</code> va en grados. En radianes (los dibujos nuevos), todo va en radianes: <code>sin(π/6)=0.5</code>. El ejemplo, en un dibujo en grados.', 'a:30\nsin(a)=', 'a:=30\nsin(a)=0.5', 't'],
      ['Indicador decimal', 'Según <b>Configuración → Indicador decimal</b>. Con <b>punto</b> (' + c('1.5') + ') los argumentos de una función van con coma, ' + c('max(2.5, 3)') + ', y en una matriz los elementos con coma y las filas con ' + c(';') + ': ' + c('[1, 2; 3, 4]') + '. Con <b>coma</b> (' + c('1,5') + ') los argumentos van con ' + c(';') + ', ' + c('max(2,5; 3)') + ', y en una matriz los elementos con ' + c(';') + ' y las filas con ' + c('|') + ': ' + c('[1; 2 | 3; 4]') + '; los índices también, ' + c('A_(1;2)') + ', y los rangos, ' + c('x:0,5..2;10') + ' (con punto: ' + c('x:0.5..2,10') + '). Al cambiarlo se reescriben las fórmulas que ya tiene el dibujo; los dibujos anteriores, sin la opción, aceptan las dos formas.', '', '', 't'],
      [c('...'), '<b>Sigue en la línea siguiente</b>, como en Python: ' + c('...') + ' al final de una línea y, si quieres, al comienzo de la siguiente. Las dos líneas son un solo enunciado y se ven así, partidas. Sirve para una ecuación que se sale del margen de la página.', 'F:1+2+...\n...3=', 'F:=1+2+...\n...3=6', 't'],
      [c('(') + ' o ' + c('[') + ' abiertos', '<b>Sigue sin</b> ' + c('...') + ' mientras un paréntesis o un corchete esté abierto (también como en Python): la sangría no cuenta y se ve como si estuviera en una sola línea. Sirve para escribir una matriz o un ' + c('solve([ecuaciones], [incógnitas])') + ' en columnas, con una ecuación por línea. El texto se guarda como lo escribiste.', 'A:[\n  1, 2;\n  3, 4\n]\nA=', 'A:=[1, 2; 3, 4]\nA=[1, 2; 3, 4]', 't'],
      ['Error', 'Si la expresión no se puede calcular, en lugar del valor aparece ⚠.', '1/0=', '1/0=⚠', 't'],
      ['Complejos', 'Un resultado complejo se muestra como ' + c('3+4j') + ' (' + c('j') + ' es la unidad imaginaria; ver <a href="funciones.md#números-complejos" data-help="funcs" data-topic="Números complejos">Números complejos</a> en Funciones). La raíz de un negativo es un complejo.', 'sqrt(-4)=', 'sqrt(-4)=2j', 't'],
    ],
    rules: [
      '<b>Un enunciado por línea</b>: lo que sobra en la línea se marca con ⚠ (' + c('x:2  y:3') + '). Para poner dos, Shift+Enter.',
      'No es salida si la línea termina en ' + c('==', '<=', '>=', '!=') + ' o ' + c(':=') + ': ahí el <b>=</b> es parte del operador.',
      'Un vector o una matriz asignado ya muestra su valor: en ' + c('v:1..3;3=') + ' el <b>=</b> final no añade nada.',
      'Una salida puede leer las cotas (también las de solo lectura y las magnitudes de los vectores), las variables y las funciones y constantes de «Funciones y operadores». Un ángulo de una cota vale su medida en radianes.',
      'Al editar ves ' + c('expr=') + '; el dibujo y las exportaciones (SVG, DXF) muestran ' + c('expr=valor') + '. La magnitud de un vector muestra solo el valor.',
    ],
  },
  {
    title: 'Texto normal, fórmulas y literales',
    note: 'Un texto que empieza con ' + c('"') + ' (o con un espacio) se dibuja tal cual, salvo lo que va entre signos de pesos, que es matemático y calcula igual que una ecuación.',
    rows: [
      [c('$…$'), 'Fórmula en línea con el texto.', '"Vale $2*3=$ mm', 'Vale 2*3=6 mm', 'p'],
      [c('$$…$$'), 'Fórmula en bloque: cada línea de dentro es una ecuación, centrada y a tamaño pleno.', '', '', ''],
      [c('`…`'), '<b>Literal</b>: se dibuja pero nunca se calcula ni se lee como asignación o salida. Sin las comillas, ' + c('f:\\RR->\\RR') + ' sería una asignación.', '`f:\\RR->\\RR`\n`x =` 3', 'f:\\RR->\\RR\nx = 3', 't'],
      [c('`…') + ' sin cerrar', 'Se marca con ⚠.', '`abierto', '`abierto ⚠', 't'],
      [c('\\$'), 'Un signo de pesos que no abre una fórmula.', '', '', ''],
      [c('$') + ' suelto', 'No es fórmula: ' + c('$5 y $6') + ' se dibuja tal cual. Un ' + c('$$') + ' sin cierre también, con ⚠.', '', '', ''],
    ],
  },
  {
    title: 'Markdown en el texto normal',
    note: 'En un texto normal (el que empieza con ' + c('"') + ' o un espacio), lo que va fuera de las fórmulas admite Markdown. Las marcas no cruzan una fórmula: ' + c('**a $x$ b**') + ' no es negrita; se escribe ' + c('**a** $x$ **b**') + '.',
    head: ['Escribes', 'Qué hace'],
    rows: [
      [c('**negrita**', '__negrita__'), '<b>Negrita</b>.'],
      [c('*cursiva*', '_cursiva_'), '<i>Cursiva</i>. El ' + c('_') + ' dentro de una palabra no cuenta (' + c('mi_archivo') + ').'],
      [c('***ambas***'), '<b><i>Negrita y cursiva</i></b>.'],
      [c('~~tachado~~'), 'Tachado.'],
      [c('`código`'), 'Letra monoespaciada. En una ecuación, en cambio, las comillas invertidas hacen un literal.'],
      [c('# ', '## ', '### ', '#### ', '##### ', '###### ') + ' al empezar la línea', 'Título, en negrita y más grande (1.6, 1.35, 1.15, 1.05, 1 y 0.9 veces la altura del texto).'],
      ['Una línea y debajo ' + c('==='), 'También es un título de nivel 1. En cambio ' + c('---') + ' debajo de un texto es siempre una raya, no un título.'],
      [c('- ', '* ', '+ ') + ' al empezar la línea', 'Viñeta. Dos espacios antes por cada nivel de sangría.'],
      [c('- [ ] ', '- [x] ') + ' al empezar la línea', 'Tarea: ☐ pendiente, ☑ hecha.'],
      [c('1. ', '1) ') + ' al empezar la línea', 'Lista numerada (el número se dibuja tal como se escribe).'],
      [c('> ') + ' al empezar la línea', 'Cita, con una raya a la izquierda; ' + c('>> ') + ' es una cita dentro de otra.'],
      [c('> [!note] Título'), '<b>Aviso</b> (callout), con la raya y el título en color; las líneas ' + c('> ') + ' que siguen son su cuerpo. Sin título se ve el tipo: ' + c('note', 'info', 'tip', 'important', 'warning', 'caution', 'danger', 'example', 'question', 'success', 'quote') + '…'],
      [c('---') + ' sola en la línea', 'Raya horizontal del ancho del texto (sirven también ' + c('***') + ' y ' + c('___') + ').'],
      [c('```') + ' antes y después', '<b>Bloque de código</b>: monoespaciado, en un recuadro, sin Markdown ni fórmulas dentro (sirve también ' + c('~~~') + '). Cuatro espacios al comienzo de las líneas, tras una línea en blanco, hacen lo mismo.'],
      [c('| a | b |') + ' y debajo ' + c('|---|:-:|'), '<b>Tabla</b>: la primera fila es el encabezado (en negrita); la segunda dice la alineación de cada columna (' + c(':--') + ' izquierda, ' + c(':-:') + ' centro, ' + c('--:') + ' derecha). Las celdas admiten fórmulas; ' + c('\\|') + ' es una barra dentro de una celda.'],
      [c('[texto](url)'), 'Enlace, en azul y subrayado. También ' + c('[texto][ref]') + ' con ' + c('[ref]: url') + ' en otra línea (esa línea no se dibuja) y ' + c('<https://…>') + ' o ' + c('<correo@dominio>') + '. <b>Para abrirlo</b>: un toque selecciona el texto y muestra encima una pastilla con el destino real de cada enlace; toca la pastilla, o el enlace con el texto ya seleccionado. Ctrl o Cmd + clic lo abre de una vez. Arrastrar sigue moviendo el texto y el doble toque abre sus propiedades.'],
      [c('[texto](https://…)', '(mailto:…)', '(tel:…)'), 'Página web (en otra pestaña), correo o llamada. ' + c('www.algo.com') + ' se toma como ' + c('https://') + '. No se abren ' + c('javascript:') + ', ' + c('data:') + ' ni otros destinos: la pastilla los muestra tachados.'],
      [c('[texto](#graficas)'), 'Un lugar del dibujo: la vista va a él y lo selecciona. Vale el título de un texto (' + c('## Gráficas !!!') + ' se alcanza con ' + c('#graficas') + ', sin tildes, mayúsculas, espacios ni signos), la primera línea de un texto o el identificador de un elemento (' + c('#t17') + ', ' + c('#g94') + ', ' + c('#p5') + ').'],
      [c('[texto](cicloide.json)'), 'Otro dibujo del repositorio de GitHub configurado (Archivo → GitHub), con la ruta relativa a su carpeta (' + c('sub/a.json') + ', ' + c('../otra/b.json') + ', ' + c('/raiz.json') + ' desde la raíz). Pregunta antes, porque se pierde lo no guardado. Con ' + c('#lugar') + ' al final (' + c('cicloide.json#rueda') + '), además va a ese lugar.'],
      [c('![texto](imagen.png)'), 'Imagen: el dibujo no carga imágenes, muestra ▣ y su texto alternativo.'],
      [c('![Línea](icon:line)'), '<b>Ícono de una herramienta</b> de la app, dentro de la línea, a la altura de la letra y con el color del texto. Los nombres están en la ayuda, sección «Íconos en los textos» (toca una fila para copiarla). Si el nombre no existe se ve como una imagen: ▣ y el texto alternativo.'],
      [c('texto[^1]') + ' y ' + c('[^1]: la nota'), '<b>Nota al pie</b>: la llamada va en superíndice, numerada en orden, y las notas se juntan al final del texto en letra más pequeña.'],
      [c('<!-- … -->'), 'Comentario: no se dibuja (puede abarcar varias líneas).'],
      [c('\\*'), 'Deja el signo tal cual (sirve con cualquier signo de puntuación): ' + c('\\*') + ', ' + c('\\_') + ', ' + c('\\#') + ', ' + c('\\[') + '… Un ' + c('*') + ' entre espacios (' + c('2 * 3') + ') ya va tal cual, pero ' + c('2*3*4') + ' pone el 3 en cursiva.'],
      ['Saltos de línea', 'Cada salto de línea es un salto de línea, con página o sin ella (a diferencia de Markdown, las líneas seguidas no se unen). Con la página (Configuración → Página), una línea que no cabe se parte en el margen, y el margen izquierdo es un límite duro: un texto horizontal no empieza a su izquierda ni se arrastra más allá (los gráficos sí pueden cruzarlo). Una ' + c('\\') + ' al final de una línea no se dibuja.'],
    ],
  },
  {
    title: 'Escritura matemática (AsciiMath)',
    note: 'Las fórmulas siguen la sintaxis de <a href="https://asciimath.org/" target="_blank" rel="noopener">asciimath.org</a>. Se dibujan con fracciones, raíces, índices y símbolos matemáticos, giran y se exportan (SVG, DXF) como cualquier texto. Los paréntesis crecen con lo que encierran.',
    head: ['Escribes', 'Se dibuja'],
    rows: [
      [c('a/b'), 'Fracción (los paréntesis de a y b no se ven).'],
      [c('x^2', 'x_1'), 'Superíndice y subíndice.'],
      [c('sqrt(x)', 'root 3 x'), 'Raíces.'],
      [c('alpha', 'beta', 'pi', 'Delta') + '…', 'Letras griegas.'],
      [c('\\sum_(i=1)^n', '\\prod', '\\int_0^1', '\\lim_(x->0)'), 'Sumatoria, productoria, integral y límite (con ' + c('\\') + '; ' + c('sum(v)') + ' sin ella es la función del cálculo).'],
      [c('sin', 'cos', 'ln', 'mean', 'cumsum') + '…', 'Nombres de funciones (las de AsciiMath y las del cálculo), en letra recta.'],
      [c('<=', '>=', '!=', '->', '=>', '+-', '-:', '!in'), '≤ ≥ ≠ → ⇒ ± ÷ ∉ (con signos, sin ' + c('\\') + ').'],
      [c('\\in', '\\to', '\\angle', '\\xx', '\\oo', '\\ll', '\\ne', '\\le', '\\AA', '\\RR') + '…', '<b>Símbolos con nombre</b>: ∈ → ∠ × ∞ ≪ ≠ ≤ ∀ ℝ. Llevan ' + c('\\') + ' delante, como en LaTeX; sin ella son letras (' + c('total') + ', ' + c('line') + ' y ' + c('gain') + ' no tienen → ni ∈ dentro). Al teclear ' + c('\\in') + ' la ' + c('\\i') + ' no se vuelve ι: el editor espera a ver si sigue un símbolo. Son para <b>dibujar</b>: en una fórmula se calculan solo ' + c('\\cdot') + ', ' + c('\\times') + ', ' + c('\\det') + ' y los operadores lógicos (' + c('\\and') + ' ' + c('\\or') + ' ' + c('\\not') + ' ' + c('\\xor') + '). Para lo demás se escribe el operador (' + c('<=') + ' ' + c('>=') + ' ' + c('!=') + ' ' + c('*') + ' ' + c('/') + ') o su carácter (' + c('≤') + ' ' + c('≥') + ' ' + c('≠') + ' ' + c('≈') + ' ' + c('×') + ' ' + c('÷') + '): ' + c('\\le') + ', ' + c('\\ne') + ', ' + c('\\xx') + ' o ' + c('\\div') + ' se ven pero dan «Carácter no válido» al calcular.'],
      [c('abs(x)', 'floor(x)', 'ceil(x)', 'norm(x)', '\\det(A)'), 'Valor absoluto, piso, techo, norma y determinante, con sus barras: ' + c('\\det(A)') + ' se dibuja con A entre barras verticales (con una matriz escrita, la matriz entre barras) y calcula igual que ' + c('det(A)') + ', que se dibuja «det(A)».'],
      [c('\\hat x', '\\bar x', '\\vec v', '\\tilde', '\\dot', '\\ddot', '\\ul', '\\cancel', '\\overarc'), 'Acentos, subrayado y tachado.'],
      [c('[a, b; c, d]', '[a; b]', '[[a,b],[c,d]]', '((a),(b))'), 'Matrices y vectores columna dibujados (sin calcular). Entre corchetes, ' + c(';') + ' separa filas y ' + c(',') + ' columnas.'],
      [c('[[a,b,|,c],[d,e,|,f]]'), 'Matriz aumentada.'],
      [c('{(2x,+,y,=,3),(x,-,y,=,1):}'), 'Sistema de ecuaciones.'],
      [c('\\ubrace(…)_("texto")', '\\obrace', '\\overset(x)(=)', '\\underset'), 'Llaves y signos con algo encima o debajo.'],
      [c('color(red)(x)'), 'Color.'],
      [c('\\bb', '\\bbb', '\\cc', '\\tt', '\\fr', '\\sf'), 'Fuentes: negrita, pizarra, caligráfica, máquina, fraktur, sin serifa.'],
      [c('"texto"', 'text(hola)'), 'Texto recto dentro de la fórmula.'],
      [c('dy/dx', "f'(x)"), 'Derivadas.'],
    ],
    rules: [
      'A diferencia de AsciiMath, sin ' + c('\\') + ' una palabra solo se convierte si es <b>entera</b> una letra griega, una función, ' + c('if') + '/' + c('and') + '/' + c('or') + ' o ' + c('sqrt') + ', ' + c('abs') + ', ' + c('norm') + ', ' + c('floor') + ', ' + c('ceil') + ', ' + c('root') + ', ' + c('frac') + ', ' + c('text') + ', ' + c('color') + '; si no, se dibuja letra por letra: ' + c('pi r') + ' es π r, pero ' + c('pir') + ' son tres letras, y ' + c('sinx') + ' también (escribe ' + c('sin x') + ' o ' + c('sin(x)') + ').',
      'Aún no hay alineación por <b>=</b> entre líneas.',
    ],
  },
  {
    title: 'Nombres de variables',
    note: 'Siguen las reglas de los nombres de las cotas: letras, números y _, empiezan con una letra.',
    rows: [
      [c('masa_{total}', 'σ_{max}'), 'Nombre con <b>subíndice entre llaves</b>: <b>siempre</b> es parte del nombre (la variable «masa sub total»), nunca una posición; el subíndice puede ser texto libre sin paréntesis ni llaves. La posición es la del paréntesis (o sin nada, con un entero): ' + c('x_(2)') + ' y ' + c('x_2') + ' son el elemento 2 del vector x, y ' + c('x_{2}') + ' es otra variable, que nunca se confunde con el elemento. Se dibuja con el subíndice en letra recta.', 'total:2\nmasa:[10;20;30]\nmasa_{total}:5\nmasa_{total}=\nmasa_(total)=', 'total:=2\nmasa:=[10; 20; 30]\nmasa_{total}:=5\nmasa_{total}=5\nmasa_(total)=20', 't'],
      [c('masa_(total):3'), 'Con paréntesis es la <b>posición</b>: lo de adentro debe ser un número o una variable numérica con valor. Si «total» no es una variable, da un aviso que pide escribir <code>masa_{total}</code>. Los dibujos anteriores que usaban <code>nombre_(texto)</code> como nombre se actualizan solos al abrirlos (excepto las bibliotecas).', '', '', 't'],
      [c("Se'"), 'Nombre con <b>prima</b> al final (' + c("Se'") + ', ' + c("Se''") + ', ' + c("σ'_(a)") + ', y funciones como ' + c("f'(x)") + '). La comilla es una prima si lo que sigue no puede empezar una unidad (' + c("Se'=") + ', ' + c("Se'*2") + '); pegada a una unidad sigue siendo unidad: ' + c("x'm") + ' es x en metros. Si <code>f</code> es una función tuya y no definiste ' + c("f'") + ', ' + c("f'(x)") + ' es su <b>derivada</b> (ver Funciones, Cálculo simbólico).', "Se':210'MPa\nSe'*2=", "Se':=210 MPa\nSe'*2=420 MPa", 't'],
      ['Letras griegas', 'Se escriben con la letra o con su nombre de AsciiMath, y es la <b>misma variable</b>: ' + c('beta') + ' es ' + c('β') + ', ' + c('Delta_1') + ' es ' + c('Δ_1') + ' (' + c('phi') + ' es ϕ y ' + c('varphi') + ' es φ, como se dibujan). ' + c('pi') + ' sigue siendo la constante. Para teclear la letra: ' + c('\\') + ' y la letra (' + c('\\b') + ' → β) o Ctrl+G (ver <a href="07-texto-y-calculo.md#escribir-un-texto-t" data-help="calc" data-topic="Escribir un texto (T)">Escribir un texto</a>).', 'beta:2\nβ*3=', 'β:=2\nβ*3=6', 't'],
      ['Reservados', 'Un nombre no puede ser una función o constante del programa (' + c('sin', 'pi') + '…) ni coincidir con el de una cota. ' + c('j') + ' es la unidad imaginaria. ' + c('t', 'α', 'θ', 'ω') + ' (también escritas ' + c('alpha', 'theta', 'omega') + ') son nombres libres, como ' + c('x') + ' e ' + c('y') + '; en un actuador y en una gráfica que simula, ' + c('t') + ' es siempre el tiempo (manda sobre una ' + c('t') + ' de los textos).', 'sin:2', 'sin:=2 ⚠', 't'],
    ],
    rules: [
      'Un texto con un nombre no válido, o que usa una variable que aún no existe, se rechaza al escribirlo («se deshizo»). Si llega de otra forma (al pegar un texto, por ejemplo), esa definición queda con ⚠ y la variable sin definir desde ahí.',
      'Los nombres se actualizan solos si renombras una cota que usan.',
    ],
  },
  {
    title: 'Orden de lectura',
    note: 'La página se lee <b>de arriba a abajo</b> y, en una misma fila, <b>de izquierda a derecha</b>: dentro de un texto, línea por línea; los textos, por su esquina superior izquierda. Una variable vale lo de la <b>última definición leída antes</b>.',
    rows: [
      ['Redefinir', 'Una variable puede cambiar de valor más abajo.', 'k:1\nk=\nk:2\nk=', 'k:=1\nk=1\nk:=2\nk=2', 't'],
      ['Usarse a sí misma', 'Una redefinición puede leer el valor anterior.', 'n:1\nn:n+1\nn=', 'n:=1\nn:=n+1\nn=2', 't'],
      ['Borrar: <code>clear()</code>', '<code>clear(k)=</code> borra la variable de texto k desde ese punto de la lectura (más abajo o más a la derecha ya no existe, salvo que se vuelva a definir); <code>clear(a, b)=</code> borra varias (con coma decimal, <code>clear(a; b)=</code>) y <code>clear(all)=</code> todas las variables y funciones de los textos definidas antes. Muestra 1 si todas las que nombra existían ahí y 0 si alguna no (las que existían se borran igual). También borra una <b>cota</b> o una <b>medida del dibujo</b> (<code>clear(D1)=</code>, <code>clear(l3.len)=</code>): desde ese punto ya no se leen (una fórmula o una salida que las lea más abajo da ⚠), pero siguen gobernando el dibujo, y el nombre queda libre para una variable de texto (<code>D1:7</code>). Si hay una variable de texto con ese nombre, el primer <code>clear</code> borra la variable y otro después la cota; una cota borrada no vuelve a leerse más abajo. Si la variable de texto se llamaba como una cota, al borrarla el nombre queda vacío (⚠) hasta el lugar de la página donde está la etiqueta de la cota: desde ahí vale la cota. <code>clear(all)=</code> (o <code>clear()=</code>) borra <b>todo</b>: variables y funciones de texto, cotas y medidas del dibujo. Es reversible por posición: si más abajo algo se rompe, quita el <code>clear(all)</code> y borra solo lo que corresponda. La página funciona como una cronología: <code>clear</code> borra lo que existe hasta ese punto, y una cota cuya etiqueta está más abajo vuelve a valer desde su etiqueta. Las medidas del dibujo (<code>l3.len</code>, <code>p1.x</code>) no tienen lugar en la página: una vez borradas no vuelven. Sirve para cerrar el alcance de una variable, como una escala eF: una cota o un vector que la lea más abajo da ⚠ en vez de usar un valor viejo. <code>clear</code> y <code>all</code> no se pueden usar como nombres.', 'k:1\nclear(k)=\nk=', 'k:=1\nclear(k)=1\nk=⚠', 't'],
      ['Sistema en columnas: <code>solve([…], […])</code>', 'La misma resolución con dos vectores: <code>solve([ec1; ec2; ec3], [x; y; z])=</code>, las ecuaciones y los nombres de las incógnitas, cada uno en una columna. Sirve cuando el sistema es grande y no cabe en una línea de la página. La respuesta es un vector columna <code>[x=…; y=…; z=…]</code>. Con coma decimal, las filas se separan con <code>|</code> y los dos vectores con <code>;</code>: <code>solve([ec1 | ec2]; [x | y])=</code>. Valen las mismas reglas de la fila anterior (valor inicial, unidades, metas sobre el dibujo).', "x:1\ny:1\nsolve([x+y==3; x-y==1], [x; y])=", "x:=1\ny:=1\nsolve([x+y==3; x-y==1], [x; y])=[x=2; y=1]", 't'],
      ['Resolver: <code>solve()</code>', '<code>solve(ec1; ec2; x; y)=</code> resuelve un sistema de ecuaciones: las que llevan <code>==</code> son las ecuaciones y los nombres sueltos, las incógnitas. Cada incógnita debe estar definida antes con su <b>valor inicial</b>, que fija su unidad (<code>x:1\'m</code>); desde ese punto de la lectura vale la solución, y la salida la muestra. Se resuelve numéricamente desde los valores iniciales: con varias soluciones da la más cercana; si no encuentra una, da ⚠ y avisa (prueba otros valores iniciales). Hacen falta al menos tantas ecuaciones como incógnitas. Para una sola ecuación dentro de una fórmula está <code>fzero(ecuación; x; inicial)</code>. <b>Metas sobre el dibujo</b>: si las incógnitas son cotas, la app mueve esas cotas hasta que se cumplan las ecuaciones, que pueden leer medidas del dibujo (cotas de solo lectura, <code>l3.len</code>, <code>p1.x</code>) y variables de texto. Con el alto D5 de un rectángulo fijo, <code>solve(D4*D5 == 1200\'mm^2; D4)=</code> ajusta el ancho D4 para que el área sea 1200 mm², también si después cambias D5. El valor inicial es el que tiene cada cota, y la meta se vuelve a cumplir con cada cambio (al arrastrar, al editar otra cota). Sirve para lo que no es una medida que se pueda restringir: un área, un producto o un cociente de cotas, una fórmula física. Si la meta es una distancia o un ángulo del dibujo (que una diagonal mida 50 mm), es mejor hacer esa cota motriz: el solver geométrico lo resuelve directo y más rápido. Las incógnitas deben mover el dibujo: ni de solo lectura ni con fórmula, y todas cotas o todas variables de texto. Si no hay solución, el cambio no se hace. <code>solve</code> no se puede usar como nombre.', "x:1'm\ny:1'm\nsolve(x^2+y^2==25'm^2; y==x+1'm; x; y)=\nx*y=", "x:=1 m\ny:=1 m\nsolve(x^2+y^2==25 m^2; y==x+1 m; x; y)=x=3 m; y=4 m\nx*y=12 m²", 't'],
      ['Usar antes de definir', 'Todavía no existe: avisa de que «se define más abajo o más a la derecha».', 'y=\ny:2', 'y=⚠\ny:=2', 't'],
      ['Leer cotas', 'Una definición puede usar las cotas y variables leídas antes, y se recalcula cuando cambian.', 'k:D1/2', '', ''],
    ],
    rules: [
      'Las <b>cotas con fórmula</b> (' + c('D2 = k*2') + ') se leen en el lugar de su <b>etiqueta</b>: si ' + c('k:1') + ' está arriba de la cota y ' + c('k:7') + ' más abajo, ' + c('D2') + ' vale 2.',
      'Mover un texto o la etiqueta de una cota (en Seleccionar) recalcula las cotas que leen variables de texto.',
      'Mientras se simula o se arrastra, el orden de lectura de las cotas queda <b>congelado</b>: una etiqueta que cruza un texto no cambia su valor ni detiene la simulación. Al soltar o terminar se vuelve al orden normal.',
      'Si se borra el texto con la definición, las cotas que la leían conservan su valor y pierden la fórmula.',
    ],
  },
  {
    title: 'Vectores y matrices',
    note: 'Se escriben entre corchetes: la coma separa los elementos de una fila, el punto y coma empieza otra fila, y los decimales llevan punto. Se dibujan con corchetes de verdad y sin comas; aquí se escriben con comas, como en «Funciones y operadores», donde está la lista completa de operaciones.',
    rows: [
      [c('[1, 2; 3, 4]'), 'Matriz. ' + c('[1, 2, 3]') + ' es un vector fila y ' + c('[1; 2; 3]') + ' uno columna.', 'A:[1,2;3,4]\nA=', 'A:=[1, 2; 3, 4]\nA=[1, 2; 3, 4]', 't'],
      [c('[V; M]', '[A, b]'), 'Matriz <b>por bloques</b>: los elementos pueden ser vectores o matrices ya definidos. ' + c(',') + ' los pone lado a lado (mismo número de filas) y ' + c(';') + ' uno debajo del otro (mismo número de columnas). Con dos filas V y M, ' + c('[V; M]') + ' es la matriz del sistema.', 'V:[2,1]\nM:[1,3]\nF:[5;10]\n[V;M]^(-1)*F=', 'V:=[2, 1]\nM:=[1, 3]\nF:=[5; 10]\n[V;M]^(-1)*F=[1; 3]', 't'],
      [c('x^T'), 'Transpuesta: de un vector columna, el fila.', 'x:1..3;3\nx^T=', 'x:=[1; 2; 3]\nx^T=[1, 2, 3]', 't'],
      [c('v_i:valor'), 'Define la posición i de v, con i una variable que vale un número o un vector de posiciones (desde 1). Si v no existía, se crea como un <b>vector columna</b> hasta esa posición y las demás valen 0 (o "" con la casilla del editor de matrices); si existía, se asigna dentro. Si ya hay una variable llamada así (v_i), es esa variable.', 'i:2\nk:4\nv_i:10\nv_k:20\nv=', 'i:=2\nk:=4\nv_i:=10\nv_k:=20\nv=[0; 10; 0; 20]', 't'],
      [c('v_(2):valor', 'v_(m+1):valor', 'A_(2,3):valor'), 'Con paréntesis es <b>siempre la posición</b>: define esa posición de v (o de la matriz A), como dentro de un programa; si v no existía, se crea. Lo de adentro son números o variables numéricas con valor (' + c('v_(2)') + ', ' + c('v_(m+1)') + '); si alguna no existe, avisa. Para un nombre con subíndice de texto se escribe ' + c('masa_{total}') + '. <b>Sin paréntesis</b>, con cifras, es lo mismo: ' + c('v_2:valor') + ' define el elemento 2 de v, igual que ' + c('v_(2):valor') + ' (también dentro de un programa). Solo si v ya es un escalar o una función, v_2 es una variable aparte. Se puede derivar respecto de un elemento: ' + c('deriv(f; x_1)') + '.', 'm:3\nv:[1;2;3]\nv_(m+1):9\nv=', 'm:=3\nv:=[1; 2; 3]\nv_(m+1):=9\nv=[1; 2; 3; 9]', 't'],
      [c('x_2', 'x_i', 'x_(i+1)'), 'Elemento de un vector, contando desde 1. Al leer, ' + c('x_2') + ' es el elemento 2 de x si no hay una variable llamada x_2, y ' + c('x_(2)') + ' es lo mismo: <b>x_(i) = x_i siempre que i sea un entero positivo</b> (un número, o una variable que vale uno). Con ' + c('==') + ' son el mismo símbolo (' + c('x_(1)-x_1==') + ' da 0), y en un programa ' + c('x_(k)') + ' y ' + c('x_k') + ' con k un contador son ' + c('x_2') + '. En cambio ' + c('x_{i}') + ' es <b>siempre otro nombre</b>, distinto de ' + c('x_i') + ' y de ' + c('x_(i)') + ' valga lo que valga i, aunque se dibujen igual (x₂).', 'x:1..3;3\nx_2=', 'x:=[1; 2; 3]\nx_2=2', 't'],
      [c('B_n:matriz'), 'Un <b>almacén de objetos</b>: un vector o una matriz guardado entero en una sola posición, como las matrices anidadas de SMath (' + c('B_(n-1)') + ' es la matriz guardada y se opera normal). Asignar a un rango reparte los valores, como siempre. Un elemento de lo guardado se toma con paréntesis: ' + c('(B_(2))_(1,2)') + ' (también caben un vector de cadenas o una matriz con texto). El almacén entero solo se consulta (' + c('size') + ', ' + c('rows') + ', ' + c('cols') + ' o una posición): operarlo da un error que dice qué celda guarda una matriz.', 'B_(2):[1,2;3,4]\nB_(2)*2=\nsize(B)=', 'B_(2):=[1, 2; 3, 4]\nB_(2)*2=[2, 4; 6, 8]\nsize(B)=[2, 1]', 't'],
      [c('A_(i,j)'), 'Elemento de una matriz (fila, columna).', 'A:[1,2;3,4]\nA_(2,1)=', 'A:=[1, 2; 3, 4]\nA_(2,1)=3', 't'],
      [c('A_(2..3,1)', 'A_(:,1..2)', 'A_(2..end,2)'), 'Una <b>parte</b> de una matriz: un rango de filas y de columnas (de menor a mayor, desde 1). ' + c('end') + ' es el último de esa dirección: ' + c('A_(end,1)') + '. También sirve en un vector (' + c('v_(2..end)') + ') y en uno de cadenas. La parte se opera como cualquier matriz, con sus unidades.', 'A:[1,2,3;4,5,6;7,8,9]\nA_(2..3,1)=', 'A:=[1, 2, 3; 4, 5, 6; 7, 8, 9]\nA_(2..3,1)=[4; 7]', 't'],
      [c('["Datos", "col1"; "fil1", 1]'), 'Una <b>matriz con celdas de distinto tipo</b>: texto y números (cada número con su unidad) en la misma matriz. Por convención la primera fila y la primera columna llevan los nombres. Se corta como cualquier matriz (' + c('C_(2,2)') + ', ' + c('C_(2..4,2)') + ') y, si lo cortado es de un solo tipo, vuelve a ser una matriz numérica o un vector de cadenas. Operar una matriz mezclada da un error que dice qué celda estorba.', 'C:["Datos","nota";"a",4.5;"b",3.5]\nC_(2..3,2)=', 'C:=["“Datos”","“nota”";"“a”",4.5;"“b”",3.5]\nC_(2..3,2)=[4.5; 3.5]', 't'],
      [c('A_(2,:)', 'A_(:,2)'), 'Una fila o una columna entera.', 'A:[1,2;3,4]\nA_(:,2)=', 'A:=[1, 2; 3, 4]\nA_(:,2)=[2; 4]', 't'],
      [c('A^(-1)*b'), 'Resolver el sistema A·x = b.', 'A:[1,1;10,1]\nb:[-25;250]\nx:A^(-1)*b=', 'A:=[1, 1; 10, 1]\nb:=[-25; 250]\nx:=A^(-1)*b=[30.556; -55.556]', 't'],
    ],
    rules: [
      'Un rango de más de 8 elementos se abrevia con «⋮».',
      c('*') + ' es el producto matricial: dos vectores columna dan error (usa ' + c('.*') + ' o ' + c('x^T*y') + ').',
      'Un nombre que ya existe como variable (' + c('x_1', 'k_(total)') + ') es esa variable, no un índice.',
      'Una cota puede leer un elemento o un resumen (' + c('D1 = x_2') + '), pero no un vector o una matriz entero: avisa con un mensaje. Lo mismo en las gráficas.',
      'Una matriz escrita en varias líneas de un bloque ' + c('$$') + ' se parte por líneas: escríbela en una sola.',
    ],
  },
  {
    title: 'Funciones propias',
    rows: [
      [c('f(x):…'), 'Define una función. Se dibuja ' + c('f(x):=…') + ' y se usa en las salidas, las variables y las cotas (' + c('D1 = f(3)') + ').', 'f(x):x^2+1\nf(3)=', 'f(x):=x^2+1\nf(3)=10', 't'],
      [c('g(a; b):…'), 'Varios parámetros, separados por ' + c(';') + ' o ' + c(',') + '.', 'g(a; b):a*b+1\ng(2; 5)=', 'g(a; b):=a*b+1\ng(2; 5)=11', 't'],
      [c('if(c; a; b)'), 'Recursión: solo se calcula la rama elegida (hasta 200 niveles).', 'fact(n):if(n<=1; 1; n*fact(n-1))\nfact(5)=', 'fact(n):=if(n<=1; 1; n*fact(n-1))\nfact(5)=120', 't'],
      [c('f(x):…='), 'Define la función y muestra ahí mismo ' + c('f(x)') + ', con las variables que valen en ese punto (si un parámetro no es una variable en ese punto, no muestra nada).', 'x:3\nf(x):x^2+1=', 'x:=3\nf(x):=x^2+1=10', 't'],
      [c('f(l5)'), 'Un <b>objeto del dibujo</b> llega a una función propia por su nombre (' + c('f(l5)') + ', ' + c('f(a8)') + ', ' + c('f(k1)') + ') y ' + c('typeof(x)') + ' dice qué es. Sus puntos se leen por su papel, los mismos que muestra el árbol de elementos: ' + c('o.a') + ' y ' + c('o.b') + ' en una línea; ' + c('o.c') + ' (centro), ' + c('o.a') + ' (inicio) y ' + c('o.b') + ' (fin) en un arco; ' + c('o.c') + ' en un círculo. Cada punto tiene ' + c('o.a.x') + ' y ' + c('o.a.y') + ', y el elemento sus propiedades (' + c('o.len') + ', ' + c('o.ang') + ', ' + c('o.r') + '). Un spline tiene ' + c('s.n') + ' puntos y ' + c('s_i') + ' es el i-ésimo; un grupo de contorno tiene ' + c('k1.n') + ' elementos, y ' + c('k1_i') + ' es el i-ésimo (' + c('k1_i.len') + ', o guardado: ' + c('o:k1_i') + ' y luego ' + c('o.a.x') + '). Un grupo (' + c('g1') + ') tiene ' + c('g1.n') + ' objetos y ' + c('g1_i') + ' es el i-ésimo; su caja envolvente, y la de un contorno, es ' + c('g1.xmin') + ', ' + c('g1.xmax') + ', ' + c('g1.ymin') + ', ' + c('g1.ymax') + ', ' + c('g1.w') + ' (ancho) y ' + c('g1.h') + ' (alto). Un texto tiene ' + c('t3.x') + ' y ' + c('t3.y') + '. Con ' + c('varargin') + ' llegan de cualquier tipo. Lo que una rama de un ' + c('if') + ' no usa no falla al leerse (' + c('k.n') + ' en una rama y ' + c('o.c.x') + ' en otra): solo falla si esa rama se ejecuta con un objeto que no lo tiene. Ojo: ' + c('e') + ' es la constante de Euler, no sirve de nombre.', 'typeof(3)=', 'typeof(3)="“number”"', 't'],
      [c('f(a; varargin):…'), 'Valores opcionales: ' + c('varargin') + ' (el último parámetro) recibe los que sobran, de cualquier tipo, y se leen con ' + c('varargin_1') + ' o ' + c('varargin_(k)') + '; ' + c('nargin') + ' es cuántos valores recibió la función (en cualquier función, <b>contando también los parámetros fijos</b>: con ' + c('f(a; varargin)') + ', ' + c('nargin-1') + ' son los de ' + c('varargin') + '). Con ' + c('if(nargin==1; …; …)') + ' se da un valor por defecto. Si lo que llega es un <b>punto del dibujo</b> (' + c('p5') + '), se leen sus coordenadas con ' + c('varargin_1.x') + ' y ' + c('varargin_k.y') + ' (o se guarda en un nombre sin guion bajo, ' + c('q:varargin_1') + ', y se lee ' + c('q.x') + '; un nombre con guion bajo es un índice y no lleva «.x»).', 'd(b; varargin):if(nargin==1; 2*b; b+varargin_1)\nd(5)=\nd(5; 1)=', 'd(b; varargin):=if(nargin==1; 2*b; b+varargin_1)\nd(5)=10\nd(5; 1)=6', 't'],
      [c('suma(g; x):…'), 'Una <b>función como argumento</b>: se pasa su nombre, sin paréntesis (' + c('suma(h; 3)') + '), y dentro se llama como cualquier otra (' + c('g(x)') + '). Solo se pasa así, como argumento de una función propia. En la firma de un script se declara con su variable, ' + c('%bode(G(s)):') + ', y entonces el argumento es una <b>expresión de s</b>: ' + c('bode(H(s))') + ' o ' + c('bode(10/(s+2))') + ' (el nombre suelto ' + c('bode(H)') + ' no vale). Dentro, ' + c('G(w)') + ' es esa expresión con s = w.', 'h(x):x^2\nsuma(g; x):g(x)+1\nsuma(h; 3)=', 'h(x):=x^2\nsuma(g; x):=g(x)+1\nsuma(h; 3)=10', 't'],
      ['Variables de fuera', 'Lee las variables que valen donde se la llama, no donde se definió.', 'k:2\nf(x):x*k\nf(3)=\nk:5\nf(3)=', 'k:=2\nf(x):=x*k\nf(3)=6\nk:=5\nf(3)=15', 't'],
    ],
    rules: [
      'Los parámetros valen lo que se les pasa (números, vectores o matrices) y ocultan a las variables del mismo nombre.',
      'Los nombres de la función y de sus parámetros siguen las reglas de las variables, y no pueden ser funciones del programa (' + c('sin', 'sum') + '…).',
    ],
  },
  {
    title: 'Propiedades con «.»',
    note: 'Se usan en cualquier fórmula: cotas, textos (' + c('p12.x=') + '), actuadores y gráficas. Las medidas que leen se actualizan con el dibujo.',
    head: ['Escribes', 'Qué es'],
    rows: [
      [c('p12.x', 'p12.y'), 'Coordenadas de un punto.'],
      [c('l3.len') + ' (' + c('l3.L') + '), ' + c('l3.ang'), 'Longitud de una línea y su ángulo, en radianes.'],
      [c('c1.r', 'c1.d', 'c1.x', 'c1.y'), 'Radio, diámetro y centro de un círculo.'],
      [c('a2.r', 'a2.x', 'a2.y'), 'Radio y centro de un arco.'],
      [c('e1.x', 'e1.y') + ', ' + c('e1.ra', 'e1.rb') + ', ' + c('e1.ang'), 'Una elipse: su centro, sus semiejes (el 1 es el del punto a y el 2 lo da la distancia de b al eje 1; no siempre el 1 es el mayor) y el ángulo del eje 1, en radianes. También valen sobre una elipse que llega a una función propia (' + c('k.ra') + ') o es miembro de un grupo (' + c('k_i.rb') + ').'],
      [c('e1.sweep'), 'Un arco elíptico: lo que barre de su inicio a su fin en sentido antihorario, como ángulo paramétrico de la elipse (una elipse completa no lo tiene).'],
      [c('k1.L') + ' (' + c('k1.len') + '), ' + c('k1.area'), 'Perímetro de un grupo de contorno (la suma de sus elementos) y su área, que solo existe si los elementos forman una cadena cerrada.'],
      [c('g1.n', 'g1.w', 'g1.h') + ', ' + c('g1.xmin', 'g1.xmax', 'g1.ymin', 'g1.ymax'), 'Un grupo: cuántos objetos tiene y su caja envolvente (ancho, alto y extremos).'],
      [c('ini.x', 'Brida.L', 'p_(fin).y'), '<b>Por su nombre</b>: un punto, una línea, un círculo, un arco, una elipse, un spline, un grupo o un contorno se llama en las fórmulas por el nombre que le pones en <b>Propiedades → Nombre</b>, igual que por su id (' + c('ini.x') + ' es ' + c('p12.x') + '), y también llega por su nombre a una función propia (' + c('f(ini)') + ', ' + c('typeof(Brida)') + '). El nombre lleva letras y números, empieza con una letra y puede llevar un subíndice (' + c('iso_1') + ', ' + c('p_(ini)') + '); no puede parecer un id (' + c('p12') + '), ni repetirse, ni ser una cota, una variable o función de texto o una palabra reservada, y al revés: definir una variable o función con el nombre de un elemento da ⚠ (dice de qué elemento es ya el nombre); nada comparte nombre. Al cambiar el nombre de un elemento, las fórmulas que lo usaban se actualizan (cotas, textos, actuadores y gráficas; los programas con ' + c('%') + ' no se cambian solos y la app avisa). Las variables locales y los parámetros de un programa no cuentan. Un grupo o contorno con un nombre de otra forma (' + c('Vista frontal') + ') solo lo usa el árbol. Cada «Ejecución manual» nombra su grupo con la función que llama y un número (' + c('ort2iso_1') + ', ' + c('ort2iso_2') + '; ' + c('script_1') + ' si dibuja directo). Una copia (pegar, espejo, matrices) es un objeto nuevo: no hereda el nombre y se ve por su id. Si dos elementos acaban con el mismo nombre (solo editando el archivo a mano), ninguno se puede llamar por él.'],
    ],
  },
  {
    title: 'Fuente y formato del texto',
    head: ['Propiedad', 'Qué hace'],
    rows: [
      ['Fuente', 'Se elige al crear el texto o en sus propiedades (doble toque sobre el texto): sistema, Helvetica/Arial, Times/Georgia, Courier/Menlo, Verdana, Palatino, Optima, Futura, American Typewriter y tres manuscritas. Si el dispositivo no tiene una, se usa una genérica parecida.'],
      ['Propiedades', 'Todo lo del texto se cambia con <b>doble toque</b> sobre él: contenido, color, fuente, altura, ángulo, alineación con una línea, <i>Legible</i> y punto de inserción. Si hay otros textos seleccionados, el cambio (salvo el contenido) se aplica también a ellos, y la altura, el ángulo, la fuente, <i>Legible</i> y el punto de inserción quedan para los textos nuevos.'],
      ['Punto de inserción', 'Es un punto real: se puede acotar, fijar o relacionar. Se elige su lugar en la caja del texto.'],
      ['Ángulo y altura', 'Gira y escala el texto. <b>Alinear con</b> lo alinea con una línea (el ángulo pasa a ser un desfase); «Ninguna» lo suelta y conserva la orientación.'],
      ['<i>Legible</i>', 'Gira 180° el texto que quedaría boca abajo.'],
      ['Mostrar solo el resultado', 'En un texto que es solo <code>expr=</code>, dibuja el valor sin la fórmula: un número, una tabla o un mensaje. Si el resultado es una cadena o un vector de cadenas, sale como texto normal, una línea por cadena y con sus espacios, en la fuente del texto: sirve para una consola o un tablero. Un vector de cadenas que empieza y termina con <code>"```"</code> se dibuja como un bloque de código (en la fuente elegida, o monoespaciada si no se eligió ninguna). Solo vale si el texto no lleva nada más que esa salida.'],
      ['Color y fondo', 'Las mismas muestras sirven para la fuente o para el fondo: se elige con <b>Color de fuente</b> o <b>Color de fondo</b>. El fondo pinta la caja del texto (con un pequeño margen) y tapa lo que quede debajo; en el fondo, <i>Auto</i> es el color del papel y <b>Sin fondo</b> lo quita. Se ve en el dibujo y en el SVG; el DXF no lo lleva.'],
    ],
  },
  {
    title: 'Dibujos anteriores a la v2.0',
    note: 'Al abrirlos, la sintaxis vieja pasa a la nueva una sola vez, con un aviso.',
    head: ['Antes', 'Qué pasa', 'Ejemplo', 'Queda'],
    rows: [
      [c('x{=v}'), 'Definición: pasa a fórmula con asignación.', 'A{=b*h}', '$A:b*h$', 'mig'],
      [c('[=e]'), 'Salida: pasa a fórmula con <b>=</b> al final.', '[=A]', '$A=$', 'mig'],
      ['Fórmula vieja', 'Lo que ahora se leería como asignación o salida queda como literal.', '$$a:b$$', '$$`a:b`$$', 'mig'],
    ],
  },
];

const exampleHtml = (ex) => ex.split('\n').map((l) => `<code>${esc(l)}</code>`).join('<br>');
const HEAD = ['Escribes', 'Qué hace', 'Ejemplo', 'Se ve'];

// Los textos fijos del capitulo del manual (titulo, presentacion y navegacion)
const FIXED = {
  title: '7. Texto y cálculo',
  intro: 'Textos que calculan: asignaciones, salidas, fórmulas con AsciiMath, vectores y matrices, funciones propias y el orden de lectura de la página. Los ejemplos con resultado se comprueban con el motor de la app en las pruebas automáticas (`test/calcref.test.mjs`).',
  funcs: 'La lista completa de funciones y operadores, con ejemplos, está en [Funciones y operadores](funciones.md).',
  nav: '[← 6. Cotas](06-cotas.md) · [Índice](README.md) · [8. Splines y trazados (levas y trayectorias) →](08-splines-y-trazados.md)',
};
const hasText = (s) => /[A-Za-zÁÉÍÓÚáéíóúñÑ]{3,}/.test(String(s).replace(/<code>[^<]*<\/code>/g, '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/`[^`]*`/g, ' '));
// Todos los textos que se traducen (para el catalogo en ingles y su prueba), sin repetir
export const calcRefStrings = () => {
  const out = new Set([...HEAD, ...Object.values(FIXED)]);
  for (const g of CALC_GROUPS) for (const s of [g.title, g.note, ...(g.head || []), ...(g.rules || []), ...g.rows.flatMap((r) => [r[0], r[1]])]) if (s && hasText(s)) out.add(s);
  return [...out];
};

const id = (s) => s;
// Seccion de la ayuda (HTML): por grupo, una nota, una tabla y, si hay, una lista de reglas. T traduce un texto (en español, la identidad).
export function calcRefHtml(T = id) {
  return CALC_GROUPS.map((g) => {
    const head = g.head || HEAD;
    const rows = g.rows.map((r) => '<tr>' + head.map((_, i) => `<td>${i < 2 ? T(r[i]) : r[i] ? exampleHtml(r[i]) : ''}</td>`).join('') + '</tr>').join('');
    const rules = g.rules ? `<ul>${g.rules.map((x) => `<li>${T(x)}</li>`).join('')}</ul>` : '';
    return `<h4>${T(g.title)}</h4>${g.note ? `<p>${T(g.note)}</p>` : ''}<table class="fref"><thead><tr>${head.map((h) => `<th>${T(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${rules}`;
  }).join('\n');
}

// Capitulo del manual (Markdown: docs/07-texto-y-calculo.md y docs/en/07-texto-y-calculo.md). Se regenera con «npm run docs»; test/calcref.test.mjs avisa si quedo viejo.
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const mdCode = (s, cell) => {
  const t = cell ? s.replace(/\|/g, '\\|') : s;
  return t.includes('`') ? '`` ' + t + ' ``' : '`' + t + '`';
};
const md = (h, cell) => h.replace(/<code>([^<]*)<\/code>/g, (_, x) => mdCode(unesc(x), cell))
  .replace(/<b>([^<]*)<\/b>/g, '**$1**').replace(/<i>([^<]*)<\/i>/g, '*$1*')
  .replace(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g, '[$2]($1)');
const mdExample = (ex) => ex.split('\n').map((l) => mdCode(l, true)).join('<br>');
export function calcRefMarkdown(T = id) {
  const head = `# ${T(FIXED.title)}\n\n${T(FIXED.intro)}\n\n${T(FIXED.funcs)}\n\n${T(FIXED.nav)}\n`;
  const body = CALC_GROUPS.map((g) => {
    const h = (g.head || HEAD).map(T);
    const rows = g.rows.map((r) => '| ' + h.map((_, i) => (i < 2 ? md(T(r[i]), true) : r[i] ? mdExample(r[i]) : '')).join(' | ') + ' |').join('\n');
    const rules = g.rules ? '\n\n' + g.rules.map((x) => '- ' + md(T(x))).join('\n') : '';
    return `## ${T(g.title)}\n\n${g.note ? md(T(g.note)) + '\n\n' : ''}| ${h.join(' | ')} |\n|${h.map(() => '---').join('|')}|\n${rows}${rules}`;
  }).join('\n\n');
  return `${head}\n---\n\n${body}\n\n---\n\n${T(FIXED.nav)}\n`;
}
