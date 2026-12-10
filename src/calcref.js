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

import { groupRows, entryMd, entryHtml, notesMd, notesHtml } from './refblocks.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const c = (...xs) => xs.map((x) => `<code>${esc(x)}</code>`).join(', ');

export const CALC_GROUPS = [
  {
    title: 'Escribir un texto (T)',
    note: 'Toca donde va el punto de inserción y escribe ahí mismo, sin ventana. Lo que escribes es una <b>ecuación</b>: se guarda como bloque ' + c('$$…$$') + ', así que los delimitadores no se teclean (se ven en las propiedades del texto, doble toque). Mientras escribes, <b>encima de la entrada se ve la ecuación dibujada</b> tal como está escrita, aunque esté incompleta (' + c('a/') + ' se ve como <i>a</i> sobre una raya, como en asciimath.org); un script (' + c('%') + ') se ve abierto, con sus líneas como fórmula, desde su segunda línea.',
    head: ['Tecla', 'Qué hace'],
    rows: [
      ['<b>Enter</b>', 'Dibuja lo escrito y abre otra entrada justo debajo.'],
      ['<b>Shift+Enter</b>', 'Otra línea en el mismo bloque (otra ecuación).'],
      ['<b>Esc</b>', 'Descarta lo que escribes.'],
      ['<b>Enter</b> en una entrada vacía', 'Termina. Cambiar de herramienta también termina, y dibuja lo escrito.'],
      ['Tocar en otro sitio', 'Dibuja lo escrito y mueve la entrada allí.'],
      [c('"') + ' o un espacio al empezar', 'Texto normal en vez de ecuación (sirven también las comillas ' + c('“') + ' del teclado del iPad; la comilla o el espacio no se guardan). Ver «Texto normal, fórmulas y literales».'],
      ['<code>%</code> al empezar', '<b>Script</b>: una función escrita como programa, con sangría. Ver <a href="funciones.md#programas" data-help="funcs" data-topic="Programas">Programas</a> en Funciones.\n\n- <b>Firma.</b> La primera línea es la firma: <code>%suma2(n):</code>.\n- <b>Cuerpo.</b> Debajo, con sangría: <code>s:0</code> asigna una variable local. <code>for i in 1..n:</code>, <code>while condición:</code> e <code>if c:</code> / <code>elif c:</code> / <code>else:</code> abren un bloque con más sangría. <code>g(x): …</code> define una función local, que ve los parámetros y las variables del script (con el valor que tengan al llamarla). <code>#</code> comenta.\n- <b>Control.</b> <code>break</code> sale del for o while, <code>continue</code> pasa a la vuelta siguiente y <code>return x</code> termina con el valor x. Si no hay <code>return</code>, la última línea es el valor.\n- <b>Teclas.</b> Enter mantiene la sangría (y la aumenta tras <code>:</code>), Tab sangra y Shift+Enter dibuja el script.\n- <b>Cómo se ve.</b> Se dibuja colapsado, como un cuadro con su nombre. La casilla <b>Mostrar el código</b> de sus propiedades lo expande: la sangría y las palabras del programa quedan como código y cada expresión se dibuja como fórmula (<code>s:s+i^2</code> se ve «s := s + i²», con subíndices, fracciones y la notación de la derivada), para leerlo y revisarlo como en papel. Al editarlo se ve tal como se escribió.\n- <b>Errores.</b> Los errores dicen su línea.'],
      ['<code>%</code> solo', '<b>Bloque</b>: un script sin firma. La primera línea es solo <code>%</code>, o <code>% # …</code> con un comentario. Se ejecuta en su lugar del orden de lectura, como un script de Python.\n\n- <b>Variables.</b> Lo que asigna pasa a ser variable del dibujo: <code>m_(j,k):…</code> crea la variable <code>m</code>, y una <code>g(x): …</code> es una función del dibujo. Una variable que ya tenía valor sigue con él: un segundo bloque con <code>B_(n+1):…</code> agrega a la <code>B</code> del primero.\n- <b>Subíndices.</b> El subíndice entre paréntesis es una posición (también con variables del dibujo: <code>f_(n)</code>). Sin paréntesis, <code>f_n</code> es otra variable, salvo que <code>n</code> sea un contador de <code>for</code>. Los contadores de <code>for</code> quedan dentro.\n- <b>Fórmulas.</b> Si con números no se puede (deriva una fórmula <code>f::…</code> o usa <code>x_k</code> como símbolo), cada variable queda como fórmula: <code>m==</code> la da exacta y <code>m=</code> la calcula con los valores de ese punto.\n- <b>Cómo se ve.</b> Se dibuja colapsado con los nombres que crea (<code>▸ m</code>).'],
      ['<b>Sugerencias</b> (botón <code>ƒx</code> o Ctrl+Espacio)', 'Una lista bajo el cursor con lo que existe <b>en ese lugar de la página</b>. Lo que se define más abajo no aparece, porque ahí todavía no existe.\n\n- <b>Qué incluye.</b> Variables y funciones definidas antes, cotas, bibliotecas insertadas antes (tras <code>UF.</code>, sus nombres públicos) y las funciones de A-CAD.\n- <b>Cómo busca.</b> No distingue mayúsculas (<code>kt</code> encuentra <code>Kt_(C2)</code>) y las letras en orden bastan (<code>csu</code> encuentra <code>C_(surf)</code>).\n- <b>Detalle.</b> Al lado se ve el detalle: la definición dibujada, el valor en ese lugar, o la ayuda y un ejemplo. La ayuda de un script son las líneas <code>#</code> que siguen a su firma.\n- <b>Teclas.</b> Con la lista abierta, Enter o Tab aceptan, las flechas eligen y Esc la cierra sin borrar lo escrito.\n- <b>Firma.</b> Mientras escribes los valores de una función, una pastilla sobre la entrada muestra su firma con el argumento actual resaltado.\n- <b>Modo.</b> En <b>Configuración → Sugerencias al escribir</b> se elige: automáticas (aparecen con 2 letras; por defecto en el PC y el iPad) o a pedido (por defecto en el celular).'],
      ['Insignia azul', 'Junto a la esquina de la entrada: ' + c('α') + ' es una ecuación, ' + c('A') + ' es texto normal y ' + c('{}') + ' un script.'],
      ['<code>[</code>, <code>(</code>, <code>{</code>, <code>$</code>, <code>&lt;</code>, <code>`</code>', '<b>Se cierran solos</b>: aparece el cierre y el cursor queda en medio (<code>[|]</code>). Vale también en el campo Texto de las propiedades.\n\n- <b>Cierre.</b> Teclear el cierre cuando ya está delante solo avanza. Borrar en un par vacío borra los dos. Con texto seleccionado, lo encierra.\n- <b>Dólares.</b> <code>$</code> dentro de <code>$|$</code> da <code>$$|$$</code>.\n- <b>Cuándo no.</b> No se cierran delante de una letra o un número, ni <code>&lt;</code> dentro de una fórmula (es «menor que»), ni el <code>$</code> o la <code>`</code> que cierran algo ya abierto.'],
      ['<code>\\</code> y una letra, o Ctrl+G', '<b>Letras griegas</b> sin teclado griego. <code>\\a</code> se vuelve α al teclear la letra (Retroceso justo después deja <code>\\a</code>). Ctrl+G convierte la letra antes del cursor (otra vez la devuelve) o todo lo seleccionado. En el Mac también es Ctrl, no Cmd.\n\n- <b>Minúsculas.</b> <code>a</code> α, <code>b</code> β, <code>c</code> χ, <code>d</code> δ, <code>e</code> ε, <code>f</code> φ, <code>g</code> γ, <code>h</code> η, <code>i</code> ι, <code>j</code> ϕ, <code>k</code> κ, <code>l</code> λ, <code>m</code> μ, <code>n</code> ν, <code>p</code> π, <code>q</code> θ, <code>r</code> ρ, <code>s</code> σ, <code>t</code> τ, <code>u</code> υ, <code>v</code> ϖ, <code>w</code> ω, <code>x</code> ξ, <code>y</code> ψ, <code>z</code> ζ.\n- <b>Mayúsculas.</b> <code>D</code> Δ, <code>F</code> Φ, <code>G</code> Γ, <code>J</code> ϑ, <code>L</code> Λ, <code>P</code> Π, <code>Q</code> Θ, <code>S</code> Σ, <code>V</code> ς, <code>W</code> Ω, <code>X</code> Ξ, <code>Y</code> Ψ.\n- <b>Sin conversión.</b> Las mayúsculas que se ven igual que una latina (Α, Β, Ε…) y la ο no se convierten.\n- <b>Símbolos y nombres.</b> Si la letra siguiente puede comenzar un símbolo o el nombre de una griega (<code>\\in</code>, <code>\\to</code>, <code>\\al</code>…), vuelve a <code>\\i</code> y la palabra se escribe tal cual. Al terminarla, un símbolo se queda (<code>\\in</code> se dibuja ∈), el nombre de una griega se vuelve la letra (<code>\\alpha</code> α) y lo demás es la griega más el resto, como antes (<code>\\an</code> αn).'],
    ],
  },
  {
    title: 'Asignar y mostrar valores',
    note: 'Cada línea de una ecuación es un enunciado. El valor se actualiza solo cuando el dibujo cambia.',
    rows: [
      [c('x:valor'), 'Asigna a <b>x</b> el valor de una expresión. Se dibuja ' + c('x:=valor') + ', tal como lo escribiste.', 'x:2*3', 'x:=2*3', 't'],
      [c('x:=valor'), 'Lo mismo, tecleando ' + c(':=') + '.', 'k:=4', 'k:=4', 't'],
      [c('[a, b, c]:[1, 2, 3]'), '<b>Asignación múltiple</b>: cada nombre toma, en orden, un elemento del vector de la derecha (fila o columna, o cualquier expresión que dé un vector). Se dibuja tal como se escribe. Las dos partes deben tener el mismo número de elementos. La expresión se calcula una vez, con lo que valían las variables antes: ' + c('[a, b]:[b, a]') + ' las intercambia. Con ' + c('=') + ' al final, muestra también el vector. Vale también dentro de un script (' + c('%') + ').', '[a, b]:[1, 2]', '[a, b]:=[1, 2]', 't'],
      ['<code>expr=</code>', 'Un <b>=</b> al final de la línea muestra el valor, con hasta 3 decimales. Desde 1e6 el valor se muestra en notación científica (<code>2.569e6</code>, con 4 cifras significativas). El umbral se cambia en <b>Configuración → Notación científica desde</b>.', '2/3=', '2/3=0.667', 't'],
      [c('x:expr='), 'Asigna y muestra el valor en la misma línea.', 'x:2*3=\ny:x+1=', 'x:=2*3=6\ny:=x+1=7', 't'],
      [c('expr=='), 'Dos <b>=</b> al final: el resultado <b>simbólico</b>, una fórmula en vez de un número; se dibuja con <b>≡</b>. Derivadas, integrales, despejes, expandir y factorizar: ver <a href="funciones.md#cálculo-simbólico" data-help="funcs" data-topic="Cálculo simbólico">Cálculo simbólico</a> en Funciones y operadores.', '(x^2-1)/(x-1)==', '(x^2-1)/(x-1)-=x+1', 't'],
      ['<code>f::expr</code>', 'Dos <b>:</b> hacen una asignación <b>simbólica</b>: f es la fórmula (sus letras son símbolos), no un número. Se dibuja <b>f :≡ expr</b>. Se usa sin paréntesis: <code>deriv(f; x)==</code> deriva la fórmula, y <code>f=</code> la calcula con los valores de ese punto. Con <code>f::expr==</code> se simplifica primero y la fórmula pasa a ser el resultado.', 'f::x^2*y\nderiv(f; x)==', 'f:-=x^2*y\n(d)/(dx)\\ f-=2*x*y', 't'],
      ['Notación científica', c('2.5e6') + ' es 2.5·10⁶ y ' + c('3e-4') + ' es 0.0003 (también con ' + c('E') + '). Un número muy pequeño se muestra con 4 cifras significativas en vez de 0.', 'p:2.5e6\nq:3e-4=', 'p:=2.5e6\nq:=3e-4=0.0003', 't'],
      ['<code>x:valor\'unidad</code>', '<b>Unidad</b>: el valor va en esa unidad. Las unidades se convierten y se propagan: <code>F*2</code> sigue en N. Si el valor ya trae unidades, solo dice en qué unidad mostrarlo.\n\nUnidades disponibles:\n\n- <b>SI con prefijo.</b> m, g, s, A, K, mol, N, Pa, J, W, V, Ω, Hz, L, bar. Los prefijos son k, M, G, c, m, µ, n...\n- <b>Otras usuales.</b> min, h, rpm, atm, psi (con prefijo, como kpsi), ksi, kgf, lbf, kip, in, ft, lb, hp, gal, deg, rad, %.', 'F:250\'N\nF=\nF*2=', 'F:=250 N\nF=250 N\nF*2=500 N', 't'],
      [c("x:expr'unidad="), 'Con ' + c('=') + ' el valor calculado se muestra en esa unidad.', "a:2*3'm/s^2=", 'a:=2*3=6 m/s²', 't'],
      [c("valor'unidad"), 'Unidades dentro de una expresión. Una unidad compuesta va entre paréntesis: ' + c("3'(m/s)") + '.', "L:2'm+30'cm\nL=", 'L:=2 m+30 cm\nL=2.3 m', 't'],
      [c("expr='unidad"), 'Muestra el valor en la unidad pedida (de la misma magnitud; si no, ⚠).', "F:2'kN\nF='N", 'F:=2 kN\nF=2000 N', 't'],
      ['Unidad automática', 'Sin unidad pedida, el resultado sale en la unidad de una variable de texto de la expresión, o en la habitual del sistema de unidades del documento (<b>Configuración → Unidades</b>):\n\n- <b>SI.</b> mm o m, mm² o m², N o kN, N·mm, N·m o kN·m, MPa.\n- <b>Anglosajón.</b> in o ft, in² o ft², lbf o kip, lbf·in, kip·in o kip·ft, psi o ksi.\n\nSe pasa a la unidad mayor cuando el número llega a 1000, y en ella queda en 1 o más (3200 mm es 3,2 m; 1963,5 mm² sigue en mm²). Una cota con unidad no decide la unidad del resultado: D2 de «126 in» da <code>D2=3,2004 m</code> en el SI. El momento y la energía se muestran como momento (N·m); <code>=\'J</code> pide joules.', 'F:5000\'N\nA:2\'cm^2\nF/A=', 'F:=5000 N\nA:=2 cm²\nF/A=25 MPa', 't'],
      ['Unidades que no cuadran', 'Sumar, restar o comparar magnitudes distintas da ⚠, igual que sumar un número sin unidades a uno con unidades.\n\n- <b>La excepción es el 0.</b> Vale con cualquier unidad (0 m = 0 kN). Por eso <code>x&gt;0</code> con x en in y <code>x+0</code> o <code>[0, x]</code> funcionan, y una función como <code>if(x&gt;a; x-a; 0)</code> sirve con o sin unidades.\n- <b>Funciones.</b> Las funciones (sin, ln...) piden números sin unidades. sqrt, abs y round conservan las unidades.', '2\'N+3=', '2 N+3=⚠', 't'],
      ['Ángulo con unidad', c("deg") + ', ' + c('°') + ' y ' + c('rad') + ' hacen un ángulo. En una cota, una longitud con unidades se convierte a mm.', "sin(30'deg)=", 'sin(30 deg)=0.5', 't'],
      ['<code>x:a..b;n</code>', 'Rango de n valores de a hasta b, en un vector columna.\n\n- <b>Separador.</b> Con punto decimal también se escribe <code>x:a..b,n</code>. Con coma decimal se escribe siempre con <code>;</code>.\n- <b>En una expresión.</b> Dentro de una expresión (o de una gráfica) el rango va entre paréntesis: <code>(1..10,10)^T</code>, <code>(0..0.5..2)</code>.', 'x:1..5;5', 'x:=[1; 2; 3; 4; 5]', 't'],
      ['<code>x:a..paso..b</code>', 'Rango con paso. Para que baje, el paso es negativo: <code>x:n-1..-1..1</code> da n-1, n-2, …, 1. Sin paso, <code>n-1..1</code> solo sube y no dice cuántos valores son.', 'x:0..0.5..2', 'x:=[0; 0.5; 1; 1.5; 2]', 't'],
      ['Vector con unidades', 'Una unidad para todos los elementos: ' + c("[1,2,3]'mm") + ', ' + c("[1'm, 20'cm]") + ' o un rango ' + c("0..10;5'mm") + '. Se muestran todos en la misma unidad, y una gráfica los usa en esa unidad (la leyenda la dice). Mezclar magnitudes en un vector da ⚠.', "v:[1,2,3]'mm\nv*2=\nsum(v)=", 'v:=[1, 2, 3] mm\nv*2=[2, 4, 6] mm\nsum(v)=6 mm', 't'],
      ['Unidades propias', 'Una línea <code>cantidad:cantidad</code> con exactamente una unidad nueva, en cualquiera de los dos lados, define esa unidad: <code>1\'vuelta:2π\'rad</code>, <code>1.70\'m:1\'persona</code>. Para una magnitud nueva que no se mezcla con ninguna otra, se escribe la misma unidad en los dos lados: <code>1\'persona:\'persona</code>.\n\n- <b>Alcance.</b> Vale en todo el dibujo, esté donde esté: no sigue el orden de lectura.\n- <b>Nombre.</b> Lleva letras, _ y números, sin empezar por número, y no lleva prefijos.\n- <b>Límite.</b> No puede redefinir una unidad que ya existe, con o sin prefijo: <code>1\'in:30\'mm</code> o <code>1\'mm:\'mm</code> dan ⚠. Definir la misma unidad dos veces también da ⚠.\n- <b>Tipo.</b> Solo unidades proporcionales, sin cero desplazado: °C y °F no valen.', '1\'vuelta:2π\'rad\na:0.25\'vuelta\na=\'deg', '1\'vuelta:2π\'rad\na:=0.25 vuelta\na=90 deg', 't'],
      ['Temperatura', 'K y °R son temperaturas absolutas, y sirven también para una diferencia. <code>°C</code> y <code>°F</code> (o <code>degC</code> y <code>degF</code>, sin el símbolo) llevan su cero: <code>30\'K</code> en °C es -243.15, no 30.\n\n- <b>Unidad por defecto.</b> Una temperatura sin unidad pedida sale en K (°R en el sistema anglosajón).\n- <b>Operaciones.</b> Restar dos temperaturas da una diferencia. Multiplicar o dividir una temperatura en °C o °F, o sumar dos, da ⚠. Para el número en °C escribe <code>(T-0\'°C)/1\'K</code>.\n- <b>Unidades compuestas.</b> Dentro de una unidad compuesta (<code>W/(m^2*K)</code>) el grado es solo un tamaño.', 'T:30\'K\nT=\'°C', 'T:=30 K\nT=-243.15 °C', 't'],
      ['Editor de matrices', 'Con un <b>doble toque</b> (o doble clic) sobre una matriz del texto, se abre su editor en las <b>Propiedades</b>: una rejilla con los números de fila y de columna. Cada celda es el texto del elemento: un número, una expresión como <code>sin(π/4)</code> o una cadena.\n\n- <b>Celdas vacías.</b> Se ven sombreadas y se encienden al tener dato. Una celda vacía queda en la matriz como <code>0</code>, para poder calcular con ella. La casilla <b>Celdas vacías como texto vacío</b> la deja como la cadena vacía <code>""</code>. Es una opción del dibujo, y vale también para las posiciones que no se definieron al asignar un elemento (<code>v_k:valor</code> más allá del final o en un vector que no existía).\n- <b>Filas y columnas.</b> Unos <b>+</b> grandes en los bordes de la fila y la columna de la celda activa añaden filas y columnas. Al tocar el <b>número</b> de una fila o columna se abre un menú para insertar o eliminar.\n- <b>Teclado y pegado.</b> Enter baja a la celda de abajo. Se puede pegar una tabla de una hoja de cálculo (columnas con tabulador).\n- <b>Campo Texto.</b> Si el texto es solo la matriz, no se muestra el campo «Texto». El texto se reescribe, alineado, cuando ninguna celda tiene problemas y el dibujo lo admite. Si no, queda sin aplicar y la rejilla dice el motivo.', '', '', 't'],
      ['Ángulos', 'Dependen de <b>Configuración → Ángulos en</b>.\n\n- <b>Grados</b> (los dibujos anteriores): un valor con π es un ángulo en radianes y uno sin π es un número a secas. <code>sin(30)</code> va en grados.\n- <b>Radianes</b> (los dibujos nuevos): todo va en radianes: <code>sin(π/6)=0.5</code>.\n\nEl ejemplo está en un dibujo en grados.', 'a:30\nsin(a)=', 'a:=30\nsin(a)=0.5', 't'],
      ['Indicador decimal', 'Depende de <b>Configuración → Indicador decimal</b>.\n\n- <b>Punto</b> (<code>1.5</code>): los argumentos de una función van con coma, <code>max(2.5, 3)</code>. En una matriz, los elementos van con coma y las filas con <code>;</code>: <code>[1, 2; 3, 4]</code>.\n- <b>Coma</b> (<code>1,5</code>): los argumentos van con <code>;</code>, <code>max(2,5; 3)</code>. En una matriz, los elementos van con <code>;</code> y las filas con <code>|</code>: <code>[1; 2 | 3; 4]</code>. Los índices también, <code>A_(1;2)</code>, y los rangos, <code>x:0,5..2;10</code> (con punto: <code>x:0.5..2,10</code>).\n\nAl cambiarlo se reescriben las fórmulas que ya tiene el dibujo. Los dibujos anteriores, sin la opción, aceptan las dos formas.', '', '', 't'],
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
      ['<code>[texto](url)</code>', 'Enlace, en azul y subrayado. También se escribe <code>[texto][ref]</code> con <code>[ref]: url</code> en otra línea (esa línea no se dibuja), y <code>&lt;https://…&gt;</code> o <code>&lt;correo@dominio&gt;</code>.\n\nPara abrirlo: un toque selecciona el texto y muestra encima una pastilla con el destino real de cada enlace. Toca la pastilla, o el enlace con el texto ya seleccionado. Ctrl o Cmd + clic lo abre de una vez. Arrastrar sigue moviendo el texto y el doble toque abre sus propiedades.'],
      [c('[texto](https://…)', '(mailto:…)', '(tel:…)'), 'Página web (en otra pestaña), correo o llamada. ' + c('www.algo.com') + ' se toma como ' + c('https://') + '. No se abren ' + c('javascript:') + ', ' + c('data:') + ' ni otros destinos: la pastilla los muestra tachados.'],
      [c('[texto](#graficas)'), 'Un lugar del dibujo: la vista va a él y lo selecciona. Vale el título de un texto (' + c('## Gráficas !!!') + ' se alcanza con ' + c('#graficas') + ', sin tildes, mayúsculas, espacios ni signos), la primera línea de un texto o el identificador de un elemento (' + c('#t17') + ', ' + c('#g94') + ', ' + c('#p5') + ').'],
      [c('[texto](cicloide.json)'), 'Otro dibujo del repositorio de GitHub configurado (Archivo → GitHub), con la ruta relativa a su carpeta (' + c('sub/a.json') + ', ' + c('../otra/b.json') + ', ' + c('/raiz.json') + ' desde la raíz). Pregunta antes, porque se pierde lo no guardado. Con ' + c('#lugar') + ' al final (' + c('cicloide.json#rueda') + '), además va a ese lugar.'],
      [c('![texto](imagen.png)'), 'Imagen: el dibujo no carga imágenes, muestra ▣ y su texto alternativo.'],
      [c('![Línea](icon:line)'), '<b>Ícono de una herramienta</b> de la app, dentro de la línea, a la altura de la letra y con el color del texto. Los nombres están en la ayuda, sección «Íconos en los textos» (toca una fila para copiarla). Si el nombre no existe se ve como una imagen: ▣ y el texto alternativo.'],
      [c('texto[^1]') + ' y ' + c('[^1]: la nota'), '<b>Nota al pie</b>: la llamada va en superíndice, numerada en orden, y las notas se juntan al final del texto en letra más pequeña.'],
      [c('<!-- … -->'), 'Comentario: no se dibuja (puede abarcar varias líneas).'],
      [c('\\*'), 'Deja el signo tal cual (sirve con cualquier signo de puntuación): ' + c('\\*') + ', ' + c('\\_') + ', ' + c('\\#') + ', ' + c('\\[') + '… Un ' + c('*') + ' entre espacios (' + c('2 * 3') + ') ya va tal cual, pero ' + c('2*3*4') + ' pone el 3 en cursiva.'],
      ['Saltos de línea', 'Cada salto de línea es un salto de línea, con página o sin ella. A diferencia de Markdown, las líneas seguidas no se unen.\n\n- <b>Con página.</b> Con la página (Configuración → Página), una línea que no cabe se parte en el margen. El margen izquierdo es un límite duro: un texto horizontal no empieza a su izquierda ni se arrastra más allá (los gráficos sí pueden cruzarlo).\n- <b>Barra final.</b> Una <code>\\</code> al final de una línea no se dibuja.'],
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
      ['<code>\\in</code>, <code>\\to</code>, <code>\\angle</code>, <code>\\xx</code>, <code>\\oo</code>, <code>\\ll</code>, <code>\\ne</code>, <code>\\le</code>, <code>\\AA</code>, <code>\\RR</code>…', '<b>Símbolos con nombre</b>: ∈ → ∠ × ∞ ≪ ≠ ≤ ∀ ℝ. Llevan <code>\\</code> delante, como en LaTeX. Sin ella son letras: <code>total</code>, <code>line</code> y <code>gain</code> no tienen → ni ∈ dentro. Al teclear <code>\\in</code>, la <code>\\i</code> no se vuelve ι: el editor espera a ver si sigue un símbolo.\n\nSon para <b>dibujar</b>. En una fórmula se calculan solo <code>\\cdot</code>, <code>\\times</code>, <code>\\det</code> y los operadores lógicos (<code>\\and</code> <code>\\or</code> <code>\\not</code> <code>\\xor</code>).\n\nPara lo demás se escribe el operador (<code>&lt;=</code> <code>&gt;=</code> <code>!=</code> <code>*</code> <code>/</code>) o su carácter (<code>≤</code> <code>≥</code> <code>≠</code> <code>≈</code> <code>×</code> <code>÷</code>). <code>\\le</code>, <code>\\ne</code>, <code>\\xx</code> o <code>\\div</code> se ven, pero dan «Carácter no válido» al calcular.'],
      ['<code>abs(x)</code>, <code>floor(x)</code>, <code>ceil(x)</code>, <code>norm(x)</code>, <code>\\det(A)</code>', 'Valor absoluto, piso, techo, norma y determinante, con sus barras. <code>\\det(A)</code> se dibuja con A entre barras verticales (con una matriz escrita, la matriz entre barras) y calcula igual que <code>det(A)</code>, que se dibuja «det(A)».'],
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
      'A diferencia de AsciiMath, sin <code>\\</code> una palabra solo se convierte si es <b>entera</b> una letra griega, una función, <code>if</code>/<code>and</code>/<code>or</code> o <code>sqrt</code>, <code>abs</code>, <code>norm</code>, <code>floor</code>, <code>ceil</code>, <code>root</code>, <code>frac</code>, <code>text</code>, <code>color</code>. Si no, se dibuja letra por letra: <code>pi r</code> es π r, pero <code>pir</code> son tres letras, y <code>sinx</code> también (escribe <code>sin x</code> o <code>sin(x)</code>).',
      'Aún no hay alineación por <b>=</b> entre líneas.',
    ],
  },
  {
    title: 'Nombres de variables',
    note: 'Siguen las reglas de los nombres de las cotas: letras, números y _, empiezan con una letra.',
    rows: [
      ['<code>masa_{total}</code>, <code>σ_{max}</code>', 'Nombre con <b>subíndice entre llaves</b>: <b>siempre</b> es parte del nombre (la variable «masa sub total»), nunca una posición. El subíndice puede ser texto libre sin paréntesis ni llaves. Se dibuja con el subíndice en letra recta.\n\nLa posición es la del paréntesis (o sin nada, con un entero): <code>x_(2)</code> y <code>x_2</code> son el elemento 2 del vector x, y <code>x_{2}</code> es otra variable, que nunca se confunde con el elemento.', 'total:2\nmasa:[10;20;30]\nmasa_{total}:5\nmasa_{total}=\nmasa_(total)=', 'total:=2\nmasa:=[10; 20; 30]\nmasa_{total}:=5\nmasa_{total}=5\nmasa_(total)=20', 't'],
      [c('masa_(total):3'), 'Con paréntesis es la <b>posición</b>: lo de adentro debe ser un número o una variable numérica con valor. Si «total» no es una variable, da un aviso que pide escribir <code>masa_{total}</code>. Los dibujos anteriores que usaban <code>nombre_(texto)</code> como nombre se actualizan solos al abrirlos (excepto las bibliotecas).', '', '', 't'],
      ['<code>Se\'</code>', 'Nombre con <b>prima</b> al final (<code>Se\'</code>, <code>Se\'\'</code>, <code>σ\'_(a)</code>, y funciones como <code>f\'(x)</code>).\n\n- <b>Prima o unidad.</b> La comilla es una prima si lo que sigue no puede empezar una unidad (<code>Se\'=</code>, <code>Se\'*2</code>). Pegada a una unidad sigue siendo unidad: <code>x\'m</code> es x en metros.\n- <b>Derivada.</b> Si <code>f</code> es una función tuya y no definiste <code>f\'</code>, <code>f\'(x)</code> es su <b>derivada</b> (ver Funciones, Cálculo simbólico).', 'Se\':210\'MPa\nSe\'*2=', 'Se\':=210 MPa\nSe\'*2=420 MPa', 't'],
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
      ['Borrar: <code>clear()</code>', '<code>clear(k)=</code> borra la variable de texto k desde ese punto de la lectura: más abajo o más a la derecha ya no existe, salvo que se vuelva a definir.\n\n- <b>Varias.</b> <code>clear(a, b)=</code> borra varias (con coma decimal, <code>clear(a; b)=</code>). <code>clear(all)=</code> borra todas las variables y funciones de los textos definidas antes.\n- <b>Resultado.</b> Muestra 1 si todas las que nombra existían ahí, y 0 si alguna no. Las que existían se borran igual.\n- <b>Cotas y medidas.</b> También borra una <b>cota</b> o una <b>medida del dibujo</b> (<code>clear(D1)=</code>, <code>clear(l3.len)=</code>). Desde ese punto ya no se leen: una fórmula o una salida que las lea más abajo da ⚠. Siguen gobernando el dibujo, y el nombre queda libre para una variable de texto (<code>D1:7</code>).\n- <b>Mismo nombre.</b> Si hay una variable de texto con el nombre de una cota, el primer <code>clear</code> borra la variable y otro después borra la cota. Una cota borrada no vuelve a leerse más abajo. Si la variable de texto se llamaba como una cota, al borrarla el nombre queda vacío (⚠) hasta el lugar de la página donde está la etiqueta de la cota: desde ahí vale la cota.\n- <b>Todo.</b> <code>clear(all)=</code> (o <code>clear()=</code>) borra <b>todo</b>: variables y funciones de texto, cotas y medidas del dibujo. Es reversible por posición: si más abajo algo se rompe, quita el <code>clear(all)</code> y borra solo lo que corresponda.\n- <b>Cronología.</b> La página funciona como una cronología: <code>clear</code> borra lo que existe hasta ese punto, y una cota cuya etiqueta está más abajo vuelve a valer desde su etiqueta. Las medidas del dibujo (<code>l3.len</code>, <code>p1.x</code>) no tienen lugar en la página: una vez borradas no vuelven.\n- <b>Para qué sirve.</b> Para cerrar el alcance de una variable, como una escala eF: una cota o un vector que la lea más abajo da ⚠ en vez de usar un valor viejo.\n- <b>Nombres.</b> <code>clear</code> y <code>all</code> no se pueden usar como nombres.', 'k:1\nclear(k)=\nk=', 'k:=1\nclear(k)=1\nk=⚠', 't'],
      ['Sistema en columnas: <code>solve([…], […])</code>', 'La misma resolución con dos vectores: <code>solve([ec1; ec2; ec3], [x; y; z])=</code>. Uno lleva las ecuaciones y el otro los nombres de las incógnitas, cada uno en una columna. Sirve cuando el sistema es grande y no cabe en una línea de la página.\n\nLa respuesta es un vector columna <code>[x=…; y=…; z=…]</code>. Con coma decimal, las filas se separan con <code>|</code> y los dos vectores con <code>;</code>: <code>solve([ec1 | ec2]; [x | y])=</code>. Valen las mismas reglas que en «Resolver» (valor inicial, unidades, metas sobre el dibujo).\n\nEl despeje simbólico acepta la misma forma: <code>solve([ec1; ec2; ec3], [x; y; z])==</code> da <code>x==…; y==…; z==…</code>.', 'x:1\ny:1\nsolve([x+y==3; x-y==1], [x; y])=', 'x:=1\ny:=1\nsolve([x+y==3; x-y==1], [x; y])=[x=2; y=1]', 't'],
      ['Resolver: <code>solve()</code>', '<code>solve(ec1; ec2; x; y)=</code> resuelve un sistema de ecuaciones. Las expresiones con <code>==</code> son las ecuaciones y los nombres sueltos son las incógnitas. Hacen falta al menos tantas ecuaciones como incógnitas. Para una sola ecuación dentro de una fórmula está <code>fzero(ecuación; x; inicial)</code>.\n\n- <b>Valor inicial.</b> Cada incógnita debe estar definida antes con su <b>valor inicial</b>, que fija su unidad (<code>x:1\'m</code>). Desde ese punto de la lectura vale la solución, y la salida la muestra.\n- <b>Método.</b> Se resuelve numéricamente desde los valores iniciales. Con varias soluciones da la más cercana. Si no encuentra una, da ⚠ y avisa: prueba otros valores iniciales.\n- <b>Metas sobre el dibujo.</b> Si las incógnitas son cotas, la app mueve esas cotas hasta que se cumplan las ecuaciones. Las ecuaciones pueden leer medidas del dibujo (cotas de solo lectura, <code>l3.len</code>, <code>p1.x</code>) y variables de texto. Con el alto D5 de un rectángulo fijo, <code>solve(D4*D5 == 1200\'mm^2; D4)=</code> ajusta el ancho D4 para que el área sea 1200 mm², también si después cambias D5. El valor inicial es el que tiene cada cota, y la meta se vuelve a cumplir con cada cambio (al arrastrar, al editar otra cota).\n- <b>Cuándo usarlas.</b> Sirven para lo que no es una medida que se pueda restringir: un área, un producto o un cociente de cotas, una fórmula física. Si la meta es una distancia o un ángulo del dibujo (que una diagonal mida 50 mm), es mejor hacer esa cota motriz: el solver geométrico la resuelve directo y más rápido.\n- <b>Condiciones.</b> Las incógnitas deben mover el dibujo: ni de solo lectura ni con fórmula, y todas cotas o todas variables de texto. Si no hay solución, el cambio no se hace.\n- <b>Nombre.</b> <code>solve</code> no se puede usar como nombre.', 'x:1\'m\ny:1\'m\nsolve(x^2+y^2==25\'m^2; y==x+1\'m; x; y)=\nx*y=', 'x:=1 m\ny:=1 m\nsolve(x^2+y^2==25 m^2; y==x+1 m; x; y)=x=3 m; y=4 m\nx*y=12 m²', 't'],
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
      ['<code>v_i:valor</code>', 'Define la posición i de v, con i una variable que vale un número o un vector de posiciones (desde 1).\n\n- <b>Si v no existía.</b> Se crea como un <b>vector columna</b> hasta esa posición, y las demás valen 0 (o "" con la casilla del editor de matrices).\n- <b>Si existía.</b> Se asigna dentro.\n- <b>Variable con ese nombre.</b> Si ya hay una variable llamada así (v_i), es esa variable.', 'i:2\nk:4\nv_i:10\nv_k:20\nv=', 'i:=2\nk:=4\nv_i:=10\nv_k:=20\nv=[0; 10; 0; 20]', 't'],
      ['<code>v_(2):valor</code>, <code>v_(m+1):valor</code>, <code>A_(2,3):valor</code>', 'Con paréntesis es <b>siempre la posición</b>: define esa posición de v (o de la matriz A), como dentro de un programa. Si v no existía, se crea.\n\n- <b>Índices.</b> Lo de adentro son números o variables numéricas con valor (<code>v_(2)</code>, <code>v_(m+1)</code>). Si alguna no existe, avisa. Para un nombre con subíndice de texto se escribe <code>masa_{total}</code>.\n- <b>Sin paréntesis.</b> Con cifras es lo mismo: <code>v_2:valor</code> define el elemento 2 de v, igual que <code>v_(2):valor</code> (también dentro de un programa). Solo si v ya es un escalar o una función, v_2 es una variable aparte.\n- <b>Derivar.</b> Se puede derivar respecto de un elemento: <code>deriv(f; x_1)</code>.', 'm:3\nv:[1;2;3]\nv_(m+1):9\nv=', 'm:=3\nv:=[1; 2; 3]\nv_(m+1):=9\nv=[1; 2; 3; 9]', 't'],
      ['<code>σ^{2}</code>, <code>T_{a}^{max}</code>', 'Nombre con <b>superíndice entre llaves</b>, con la misma regla que el subíndice: lo de las llaves es <b>texto</b> y es parte del nombre (la variable «sigma al cuadrado»), nunca una potencia. Se dibuja con el superíndice en letra recta. Puede ir solo (<code>σ^{2}</code>) o tras un subíndice (<code>T_{a}^{max}</code>).\n\nLa <b>potencia</b> es la de siempre, sin llaves: <code>x^(2)</code> y <code>x^2</code> son x elevado a 2, y <code>x^{2}</code> es otra variable, que nunca se confunde con la potencia (si no está definida, el error dice cómo escribir la potencia).', 'sigma^{2}:4\nx:3\nsigma^{2}*x^(2)=', 'σ^{2}:=4\nx:=3\nσ^{2}*x^(2)=36', 't'],
      ['<code>x_2</code>, <code>x_i</code>, <code>x_(i+1)</code>', 'Elemento de un vector, contando desde 1. Al leer, <code>x_2</code> es el elemento 2 de x si no hay una variable llamada x_2, y <code>x_(2)</code> es lo mismo: <b>x_(i) = x_i siempre que i sea un entero positivo</b> (un número, o una variable que vale uno).\n\n- <b>Simbólico.</b> Con <code>==</code> son el mismo símbolo (<code>x_(1)-x_1==</code> da 0). En un programa, <code>x_(k)</code> y <code>x_k</code> con k un contador son <code>x_2</code>.\n- <b>Llaves.</b> <code>x_{i}</code> es <b>siempre otro nombre</b>, distinto de <code>x_i</code> y de <code>x_(i)</code> valga lo que valga i, aunque se dibujen igual (x₂).', 'x:1..3;3\nx_2=', 'x:=[1; 2; 3]\nx_2=2', 't'],
      ['<code>B_n:matriz</code>', 'Un <b>almacén de objetos</b>: un vector o una matriz guardado entero en una sola posición, como las matrices anidadas de SMath (<code>B_(n-1)</code> es la matriz guardada y se opera normal).\n\n- <b>Rangos.</b> Asignar a un rango reparte los valores, como siempre.\n- <b>Elementos.</b> Un elemento de lo guardado se toma con paréntesis: <code>(B_(2))_(1,2)</code>. También caben un vector de cadenas o una matriz con texto.\n- <b>Consulta.</b> El almacén entero solo se consulta (<code>size</code>, <code>rows</code>, <code>cols</code> o una posición). Operarlo da un error que dice qué celda guarda una matriz.', 'B_(2):[1,2;3,4]\nB_(2)*2=\nsize(B)=', 'B_(2):=[1, 2; 3, 4]\nB_(2)*2=[2, 4; 6, 8]\nsize(B)=[2, 1]', 't'],
      [c('A_(i,j)'), 'Elemento de una matriz (fila, columna).', 'A:[1,2;3,4]\nA_(2,1)=', 'A:=[1, 2; 3, 4]\nA_(2,1)=3', 't'],
      [c('A_(2..3,1)', 'A_(:,1..2)', 'A_(2..end,2)'), 'Una <b>parte</b> de una matriz: un rango de filas y de columnas (de menor a mayor, desde 1). ' + c('end') + ' es el último de esa dirección: ' + c('A_(end,1)') + '. También sirve en un vector (' + c('v_(2..end)') + ') y en uno de cadenas. La parte se opera como cualquier matriz, con sus unidades.', 'A:[1,2,3;4,5,6;7,8,9]\nA_(2..3,1)=', 'A:=[1, 2, 3; 4, 5, 6; 7, 8, 9]\nA_(2..3,1)=[4; 7]', 't'],
      ['<code>["Datos", "col1"; "fil1", 1]</code>', 'Una <b>matriz con celdas de distinto tipo</b>: texto y números (cada número con su unidad) en la misma matriz. Por convención, la primera fila y la primera columna llevan los nombres. Se corta como cualquier matriz (<code>C_(2,2)</code>, <code>C_(2..4,2)</code>). Si lo cortado es de un solo tipo, vuelve a ser una matriz numérica o un vector de cadenas. Operar una matriz mezclada da un error que dice qué celda estorba.', 'C:["Datos","nota";"a",4.5;"b",3.5]\nC_(2..3,2)=', 'C:=["“Datos”","“nota”";"“a”",4.5;"“b”",3.5]\nC_(2..3,2)=[4.5; 3.5]', 't'],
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
      ['<code>f(l5)</code>', 'Un <b>objeto del dibujo</b> llega a una función propia por su nombre (<code>f(l5)</code>, <code>f(a8)</code>, <code>f(k1)</code>), y <code>typeof(x)</code> dice qué es. Con <code>varargin</code> llegan de cualquier tipo.\n\n- <b>Puntos.</b> Sus puntos se leen por su papel, los mismos que muestra el árbol de elementos: <code>o.a</code> y <code>o.b</code> en una línea; <code>o.c</code> (centro), <code>o.a</code> (inicio) y <code>o.b</code> (fin) en un arco; <code>o.c</code> en un círculo. Cada punto tiene <code>o.a.x</code> y <code>o.a.y</code>.\n- <b>Propiedades.</b> El elemento tiene sus propiedades: <code>o.len</code>, <code>o.ang</code>, <code>o.r</code>.\n- <b>Spline.</b> Un spline tiene <code>s.n</code> puntos, y <code>s_i</code> es el i-ésimo.\n- <b>Contorno.</b> Un grupo de contorno tiene <code>k1.n</code> elementos, y <code>k1_i</code> es el i-ésimo (<code>k1_i.len</code>, o guardado: <code>o:k1_i</code> y luego <code>o.a.x</code>).\n- <b>Grupo.</b> Un grupo (<code>g1</code>) tiene <code>g1.n</code> objetos, y <code>g1_i</code> es el i-ésimo. Su caja envolvente, y la de un contorno, es <code>g1.xmin</code>, <code>g1.xmax</code>, <code>g1.ymin</code>, <code>g1.ymax</code>, <code>g1.w</code> (ancho) y <code>g1.h</code> (alto).\n- <b>Texto.</b> Un texto tiene <code>t3.x</code> y <code>t3.y</code>.\n- <b>Ramas.</b> Lo que una rama de un <code>if</code> no usa no falla al leerse (<code>k.n</code> en una rama y <code>o.c.x</code> en otra). Solo falla si esa rama se ejecuta con un objeto que no lo tiene.\n- <b>Ojo.</b> <code>e</code> es la constante de Euler: no sirve de nombre.', 'typeof(3)=', 'typeof(3)="“number”"', 't'],
      ['<code>f(a; varargin):…</code>', 'Valores opcionales: <code>varargin</code> (el último parámetro) recibe los que sobran, de cualquier tipo.\n\n- <b>Leer.</b> Se leen con <code>varargin_1</code> o <code>varargin_(k)</code>.\n- <b>Contar.</b> <code>nargin</code> es cuántos valores recibió la función. En cualquier función cuenta <b>también los parámetros fijos</b>: con <code>f(a; varargin)</code>, <code>nargin-1</code> son los de <code>varargin</code>. Con <code>if(nargin==1; …; …)</code> se da un valor por defecto.\n- <b>Puntos.</b> Si lo que llega es un <b>punto del dibujo</b> (<code>p5</code>), se leen sus coordenadas con <code>varargin_1.x</code> y <code>varargin_k.y</code>. También se guarda en un nombre sin guion bajo, <code>q:varargin_1</code>, y se lee <code>q.x</code>: un nombre con guion bajo es un índice y no lleva «.x».', 'd(b; varargin):if(nargin==1; 2*b; b+varargin_1)\nd(5)=\nd(5; 1)=', 'd(b; varargin):=if(nargin==1; 2*b; b+varargin_1)\nd(5)=10\nd(5; 1)=6', 't'],
      ['<code>suma(g; x):…</code>', 'Una <b>función como argumento</b>: se pasa su nombre, sin paréntesis (<code>suma(h; 3)</code>), y dentro se llama como cualquier otra (<code>g(x)</code>). Solo se pasa así, como argumento de una función propia.\n\nEn la firma de un script se declara con su variable, <code>%bode(G(s)):</code>. Entonces el argumento es una <b>expresión de s</b>: <code>bode(H(s))</code> o <code>bode(10/(s+2))</code> (el nombre suelto <code>bode(H)</code> no vale). Dentro, <code>G(w)</code> es esa expresión con s = w.', 'h(x):x^2\nsuma(g; x):g(x)+1\nsuma(h; 3)=', 'h(x):=x^2\nsuma(g; x):=g(x)+1\nsuma(h; 3)=10', 't'],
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
      ['<code>ini.x</code>, <code>Brida.L</code>, <code>p_(fin).y</code>', '<b>Por su nombre</b>: un punto, una línea, un círculo, un arco, una elipse, un spline, un grupo o un contorno se llama en las fórmulas por el nombre que le pones en <b>Propiedades → Nombre</b>, igual que por su id (<code>ini.x</code> es <code>p12.x</code>). También llega por su nombre a una función propia (<code>f(ini)</code>, <code>typeof(Brida)</code>).\n\n- <b>Forma del nombre.</b> Lleva letras y números, empieza con una letra y puede llevar un subíndice (<code>iso_1</code>, <code>p_(ini)</code>).\n- <b>Qué no puede ser.</b> No puede parecer un id (<code>p12</code>), ni repetirse, ni ser una cota, una variable o función de texto o una palabra reservada. Al revés también: definir una variable o función con el nombre de un elemento da ⚠, y dice de qué elemento es ya el nombre. Nada comparte nombre.\n- <b>Renombrar.</b> Al cambiar el nombre de un elemento, las fórmulas que lo usaban se actualizan (cotas, textos, actuadores y gráficas). Los programas con <code>%</code> no se cambian solos y la app avisa. Las variables locales y los parámetros de un programa no cuentan.\n- <b>Otros nombres.</b> Un grupo o contorno con un nombre de otra forma (<code>Vista frontal</code>) solo lo usa el árbol.\n- <b>Ejecución manual.</b> Cada «Ejecución manual» nombra su grupo con la función que llama y un número (<code>ort2iso_1</code>, <code>ort2iso_2</code>; <code>script_1</code> si dibuja directo).\n- <b>Copias.</b> Una copia (pegar, espejo, matrices) es un objeto nuevo: no hereda el nombre y se ve por su id.\n- <b>Duplicados.</b> Si dos elementos acaban con el mismo nombre (solo editando el archivo a mano), ninguno se puede llamar por él.'],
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
      ['Renombrar variable', 'En las <b>propiedades de un texto</b> que define variables, la fila <b>Renombrar variable</b> cambia el nombre de una de ellas <b>en todo el dibujo a la vez</b>: sus definiciones y usos en los textos y scripts, las fórmulas de las cotas, los actuadores y las gráficas. Hacerlo texto por texto no se puede, porque cada paso deja un texto con un nombre que ya no existe y se rechaza. Es una sola operación (deshacer la revierte entera). Entiende los índices (<code>v_(2)</code>, <code>T_(k)</code>) y las asignaciones múltiples; no cambia el parámetro de una función (<code>g(l1):…</code>) ni lo que un script crea dentro de su función, y avisa de esos programas. Por ahora solo variables, no funciones.'],
      ['Mostrar solo el resultado', 'Dibuja cada salida <code>expr=</code> solo como su valor, sin la fórmula: un número, una tabla o un mensaje. También vale para <code>x:expr=</code>: se dibuja el valor y no la definición (<code>k:3*2=</code> se ve «6»). Una definición sin <code>=</code> se dibuja igual.\n\n- <b>Cadenas.</b> Si el resultado es una cadena o un vector de cadenas, sale como texto normal, una línea por cadena y con sus espacios, en la fuente del texto. Sirve para una consola o un tablero.\n- <b>Código.</b> Un vector de cadenas que empieza y termina con <code>"```"</code> se dibuja como un bloque de código, en la fuente elegida o monoespaciada si no se eligió ninguna.'],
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
// Seccion de la ayuda (HTML): por grupo, una nota y una lista con cada tecla o expresion en negrita, lo que hace y su ejemplo; si hay, una lista de reglas. T traduce un texto (en español, la identidad).
export function calcRefHtml(T = id) {
  return CALC_GROUPS.map((g) => {
    const head = g.head || HEAD, labels = [T(head[2] || ''), T(head[3] || '')];
    const list = groupRows(g.rows).map((grp) => entryHtml(grp, T, labels, exampleHtml, exampleHtml)).join('');
    const rules = g.rules ? `<ul>${g.rules.map((x) => `<li>${T(x)}</li>`).join('')}</ul>` : '';
    return `<h4>${T(g.title)}</h4>${g.note ? notesHtml(T(g.note)) : ''}<ul class="fref">${list}</ul>${rules}`;
  }).join('\n');
}

// Capitulo del manual (Markdown: docs/07-texto-y-calculo.md y docs/en/07-texto-y-calculo.md). Se regenera con «npm run docs»; test/calcref.test.mjs avisa si quedo viejo.
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const mdCode = (s) => (s.includes('`') ? '`` ' + s + ' ``' : '`' + s + '`');
const md = (h) => h.replace(/<code>([^<]*)<\/code>/g, (_, x) => mdCode(unesc(x)))
  .replace(/<b>([^<]*)<\/b>/g, '**$1**').replace(/<i>([^<]*)<\/i>/g, '*$1*')
  .replace(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g, '[$2]($1)');
export function calcRefMarkdown(T = id) {
  const head = `# ${T(FIXED.title)}\n\n${T(FIXED.intro)}\n\n${T(FIXED.funcs)}\n\n${T(FIXED.nav)}\n`;
  const body = CALC_GROUPS.map((g) => {
    const h = g.head || HEAD, labels = [T(h[2] || ''), T(h[3] || '')];
    const list = groupRows(g.rows).map((grp) => entryMd(grp, T, md, mdCode, labels)).join('\n\n');
    const rules = g.rules ? '\n\n' + g.rules.map((x) => '* ' + md(T(x))).join('\n') : '';
    return `## ${T(g.title)}\n\n${g.note ? notesMd(T(g.note), md) + '\n\n' : ''}${list}${rules}`;
  }).join('\n\n');
  return `${head}\n---\n\n${body}\n\n---\n\n${T(FIXED.nav)}\n`;
}
