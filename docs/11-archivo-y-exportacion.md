# 11. Archivo y exportación

Aprende a guardar y abrir dibujos (también en un repositorio de GitHub) y a exportar a PNG, PDF, SVG, DXF, SVG para corte láser y ONELAB.

[← 10. Estilo, capas y vista](10-estilo-capas-y-vista.md) · [Índice](README.md) · [12. Atajos de teclado →](12-atajos-de-teclado.md)

---

## Botón Archivo

![Archivo](icons/save.svg) **Botón Archivo** (barra, entre el menú y la ayuda) abre el [desplegable](desplegables.md#archivo) con:

- ![Nuevo dibujo](icons/file-plus.svg) **Nuevo**, ![Abrir](icons/folder-open.svg) **Abrir** y ![Guardar](icons/save.svg) **Guardar**
- ![Recientes](icons/folder-open.svg) **Recientes…**: saltar a un dibujo que dejaste (ver [Recientes](#recientes))
- **GitHub**: abrir, guardar y configurar
- **Insertar**: imagen y biblioteca
- ![Datos](icons/database.svg) **Datos**
- ![Exportar](icons/export.svg) **Exportar…**

## Cambios sin guardar

El nombre del archivo (arriba a la derecha del dibujo) lleva un **\*** cuando hay cambios sin guardar: `pendulo.acad*`. Se quita al **Guardar** (cuando el archivo sale de verdad: si cierras la hoja de Compartir o cancelas el diálogo, sigue el \*), al **Guardar en GitHub**, y al volver con Deshacer al estado guardado. Abrir un archivo o empezar un dibujo nuevo parten sin \*. Un dibujo con contenido y sin nombre muestra `sin nombre*`.

- El \* solo dice que el dibujo difiere de la última vez que lo guardaste **en un archivo o en GitHub**. No distingue a dónde: si lo descargaste pero querías subirlo a GitHub, no avisa.
- En una descarga normal del navegador (sin diálogo de guardar) la app no puede saber si llegó a guardarse: se da por guardada al descargar.
- En **Recientes**, un dibujo con cambios sin guardar lleva también el \*.

## Pestañas

Cuando hay más de un dibujo (el actual y al menos una copia de [Recientes](#recientes)), aparece una **barra de pestañas** bajo la barra de herramientas. Cada pestaña es un dibujo; toca una para saltar a ella, **+** empieza un dibujo nuevo y **×** cierra la pestaña.

- El **orden es fijo**: cada dibujo ocupa su lugar cuando se abre, y saltar entre pestañas no las reordena. Los dibujos sin nombre se numeran (`sin nombre`, `sin nombre 2`).
- Las pestañas son las mismas copias de Recientes: **solo la activa está “viva”**. Al saltar, el dibujo que dejas se guarda como copia y se pierde su historial de deshacer.
- **Cerrar** una pestaña descarta ese dibujo (su copia puede ser el único lugar donde están sus cambios): si lleva `*`, pide confirmación. Cerrar la activa abre la siguiente (o la anterior).
- Un dibujo vacío no se guarda al dejarlo: su pestaña desaparece al saltar a otra.
- Mientras se cambia de pestaña, los toques siguientes se ignoran.
- **Archivo → Recientes…** sigue mostrando la lista completa.

## Recientes

Al empezar un dibujo nuevo, abrir otro archivo, un ejemplo o uno de GitHub, el dibujo que dejas queda guardado como **copia en este dispositivo**. **Archivo → Recientes…** (o un toque en el nombre del archivo, arriba a la derecha del dibujo) lista las últimas 10 copias con su fecha: **Abrir** guarda el dibujo actual y trae esa copia; **Quitar** la saca de la lista sin borrar ningún archivo.

- Son copias, **no los archivos**: la app no tiene acceso a la carpeta de donde abriste el archivo. Si cambias el original en otro lugar (Drive, tu PC), la copia sigue siendo la de cuando lo dejaste.
- Dos dibujos con el mismo nombre ocupan un solo lugar: la copia más nueva reemplaza a la anterior. Un dibujo sin nombre nunca reemplaza a otro.
- Un dibujo vacío no se guarda. Empezar uno nuevo ya no pregunta «¿se pierde lo no guardado?»: el anterior queda en Recientes (si el dispositivo no puede guardarlo, sí pregunta).
- Al volver a una copia se pierde el historial de deshacer.

## Exportar

![Exportar](icons/export.svg) **Exportar…** abre un cuadro con todos los formatos. Cada formato lleva una línea que dice para qué sirve:

- ![PDF](icons/pdf.svg) **PDF**: hojas vectoriales, para imprimir o compartir.
- ![PNG](icons/png.svg) **PNG**: imagen del dibujo.
- ![SVG](icons/svg.svg) **SVG**: vectorial, para editar en otro programa.
- ![SVG para corte láser](icons/laser.svg) **SVG para corte láser**: a escala real en mm, con corte y marcado (abre sus opciones).
- ![DXF](icons/dxf.svg) **DXF**: para AutoCAD y otros programas CAD.
- ![ONELAB](icons/onelab.svg) **ONELAB (.zip)**: elementos finitos, la forma para Gmsh y la ecuación para GetDP (ver [Exportar a ONELAB](#exportar-a-onelab)).

El último formato que usaste queda resaltado. El orden no cambia.

## GitHub

![Abrir de GitHub](icons/folder-open.svg) **GitHub** (Archivo → Guardar en GitHub / Abrir de GitHub / ![Configurar GitHub](icons/props.svg) Configurar GitHub) guarda y abre los dibujos (.acad, y los .json de antes) en un **repositorio privado**.

Te deja seguir un dibujo en otro dispositivo y tener el historial de versiones. Cada guardado es un commit (un registro de cambios en git).

### Configuración

Se hace una vez por dispositivo. La app te pide:

- Repositorio (`usuario/repositorio`).
- Rama.
- Carpeta.
- Un **token de acceso personal de grano fino** (GitHub → Settings → Developer settings → Fine-grained tokens) limitado a ese único repositorio con el permiso «Contents: Read and write».

### Seguridad del token

El token queda solo en el almacenamiento de este navegador. No entra en los archivos ni en el .acad.

Quien tenga acceso a tu navegador podría usarlo. Por eso conviene dar el permiso mínimo y usar un repositorio solo para dibujos.

### Conflictos y conexión

Guardar en GitHub nunca borra lo que tienes en pantalla. Si GitHub rechaza la escritura por un conflicto, la app lo distingue:

- **Conflicto pasajero** (la rama se movió mientras se escribía, o GitHub aún no ve el último cambio): la app reintenta sola, hasta tres veces y con pausa creciente. Si entra, solo avisa que hubo que reintentar.
- **Otro cambió el archivo** (por ejemplo, lo editaste en otro dispositivo o en otra pestaña): la app no lo pisa. Abre la ventana **Conflicto con GitHub**, que dice qué pasó y lo que respondió GitHub, con tres salidas:
  - **Sobrescribir GitHub con esta versión.** Si GitHub rechaza el sha del archivo aunque no cambió, la app arma un commit nuevo sin usar ese sha. Lo anterior sigue en el historial de git.
  - **Guardar como copia nueva en GitHub.** Crea «nombre copia.acad» y el dibujo sigue desde esa copia. El original no se toca.
  - **Descargar una copia local.** Entrega el archivo por la hoja de compartir (o «Guardar como») y no toca GitHub.
- **Otro error** (sin conexión, permisos, límite de uso): el aviso dice la causa y ofrece descargar una copia local.

Un segundo toque en «Guardar en GitHub» mientras el primero espera la red no hace nada. No hay fusión automática: gana una versión.

### Aviso de versión nueva

Si abres el mismo dibujo en varios dispositivos, el de este navegador puede quedar viejo: la app lo reabre del autoguardado sin mirar GitHub. Por eso, al arrancar y al volver a la app, compara la versión que este navegador conoce con la actual de GitHub (como mucho una vez por minuto, y nunca con una ventana abierta o escribiendo un texto). Solo lo hace con un dibujo que abriste desde GitHub o guardaste allí.

- **Solo cambió GitHub:** sale un aviso con la fecha de esa versión y dos botones, **Actualizar** y **Ahora no**. Actualizar abre la de GitHub; Ahora no lo cierra y no vuelve a avisar de esa misma versión mientras la app siga abierta.
- **Cambiaron los dos lados** (GitHub y cambios sin guardar aquí): el aviso lo dice y ofrece **Abrir la de GitHub y descargar la mía** o **Seguir con la mía**. La primera descarga antes tu versión como «nombre (este dispositivo).acad». Nada se pisa. Si sigues con la tuya, al guardar actúa la ventana de conflicto.
- Si no hay red, falta el permiso o se llegó al límite de uso, no avisa nada.
- Si un navegador nunca abrió ni guardó ese archivo, no tiene con qué comparar y tampoco avisa.
- Solo ve lo que llegó a GitHub: lo que quedó sin guardar en el otro dispositivo no se puede detectar desde aquí.

Sin conexión, GitHub no funciona. El guardado local sigue disponible.

### Historial

El historial se ve en GitHub, en la pestaña del archivo → History.

## Administrar los archivos de GitHub

**Administrar los archivos de GitHub** (Archivo → [Abrir de GitHub](#github)) es la lista de los dibujos del repositorio. Toca un nombre para abrirlo.

### Seleccionar y actuar sobre varios

Cada fila tiene una casilla para **seleccionar varios** («Todos» / «Ninguno»). Con la selección puedes:

- **Papelera:** mueve los archivos a la subcarpeta `_papelera` del repositorio. No los borra.
- **Renombrar:** uno a la vez.
- **Duplicar:** crea «nombre copia.acad».
- **Proteger** / «Quitar protección».

### Papelera

La pestaña **Papelera** permite **Restaurar** o **Eliminar definitivamente**.

Eliminar definitivamente es irreversible desde la app. El archivo sigue en el historial de git de GitHub.

### Proteger

Un archivo **protegido** (🔒) pide una segunda confirmación para ir a la papelera y otra para eliminarse del todo.

La marca se guarda en el repositorio (`_ipad-cad.json`, dentro de la carpeta configurada). Por eso vale en todos tus dispositivos y viaja con el archivo al renombrarlo o moverlo.

### Mover, renombrar y lotes

Mover y renombrar crean el destino y luego borran el original. Si algo falla a medias, queda una copia de más, pero nunca se pierde el archivo.

Cada operación es un commit. En lotes grandes, GitHub puede frenar las escrituras seguidas. El aviso lista lo que no se pudo hacer.

### Dibujo actual

Arriba de la lista aparece **Dibujo actual**: el guardado automático de este dispositivo. Muestra la hora del último guardado y cuántos elementos tiene, con «Guardar en GitHub» y «Descartar y empezar nuevo».

Solo existe en este dispositivo y se reabre solo al iniciar la app.

### Fecha, búsqueda y orden

- **Fecha:** cada archivo muestra la **fecha de su último cambio**. La app la pide a GitHub en segundo plano, una por archivo. Un archivo renombrado o restaurado cuenta desde ese movimiento.
- **Buscador:** filtra por nombre, sin distinguir mayúsculas ni acentos. Lo que el filtro oculta no se selecciona ni recibe acciones.
- **Orden:** el botón alterna nombre / fecha (la más reciente primero).

## Guardar / Abrir

La app guarda el dibujo en un archivo **.acad** y te pide el nombre. Por dentro es JSON, así que cualquier editor de texto lo abre, pero la extensión propia permite reconocerlo. Los dibujos guardados antes como .json se siguen abriendo igual, y también puedes enlazarlos o listarlos en GitHub.

Además, la app recuerda el último dibujo **solo en este navegador**. Guarda un .acad para respaldarlo.

### Google Drive, iCloud y otras carpetas

**En iPad, iPhone y Android**, **Guardar** (y también las exportaciones PNG, PDF, SVG y DXF) abre la hoja de **Compartir** del sistema. **Guardar en Archivos** deja elegir la carpeta: Google Drive (con la app de Google Drive instalada), iCloud o el dispositivo. **Abrir** usa el selector de archivos del sistema, que también muestra Google Drive.

**En el PC**, con Chrome o Edge se abre el diálogo **Guardar como** del sistema para elegir la carpeta. Con **Google Drive para escritorio** instalado, puedes elegir la carpeta de Google Drive (la unidad G: en Windows). En otros navegadores, el archivo se descarga. Para abrir, el selector de archivos también llega a esa carpeta.

Si el archivo tarda en generarse (un PDF grande), aparece «… está listo» con el botón **Guardar o compartir…** (en el PC, **Guardar…**). El sistema pide un toque o clic nuevo para abrir la hoja o el diálogo.

## Datos del dispositivo

![Datos](icons/folder-open.svg) **Archivo → Datos…** muestra la carpeta de datos de este dispositivo, común a todos los dibujos. Contiene los textos que guarda `wfile(valor, Nombre)` y lee `rfile(Nombre)` (ver [Datos entre dibujos](funciones.md#datos-entre-dibujos)), y los archivos de audio.

### Importar y administrar

**Importar…** agrega un archivo. Para un audio, la app te pide un nombre. Luego lo reduce a un canal, 16 kHz y 8 bits (unos 16 KB por segundo). El audio suena con `play("nombre")` (ver [Sonidos](funciones.md#sonidos)).

Cada dato se puede **probar** (audio), **exportar** y **borrar**.

### Qué viaja con el dibujo

- **Al guardar:** un dibujo lleva consigo los audios que nombra entre comillas (también dentro de una biblioteca).
- **Al abrir:** la app restaura los audios si faltan en el dispositivo. No pisa uno que ya exista con ese nombre: si es distinto, avisa y usa el del dispositivo.
- **Nombres con variable:** un nombre armado con una variable, como `play(n)`, no se detecta y no viaja con el dibujo.
- **Textos de `wfile`:** no viajan con el dibujo.

## PNG

![PNG](icons/png.svg) **PNG** es una imagen del dibujo.

![SVG](icons/svg.svg) **SVG**: vectorial.

## PDF

![PDF](icons/pdf.svg) **PDF** genera un archivo PDF con una hoja por cada página del dibujo y lo guarda como cualquier otro archivo (en el iPad: Descargas, o Compartir → Guardar en Archivos).

- **Vectorial**: líneas, rellenos, gráficas y ecuaciones se ven nítidos con cualquier aumento. El texto se puede seleccionar y buscar.
- **Tamaño de hoja**: cada hoja tiene el tamaño exacto de la página (carta o A4), sin márgenes ni encabezados agregados. Lo que se sale de la hoja no aparece. Sin página, sale una sola hoja del tamaño de lo dibujado.
- **Fuentes**: van incrustadas en el PDF. TeX Gyre Termes reemplaza a Times (el mismo diseño y los mismos anchos; es la fuente de las ecuaciones). Liberation reemplaza a Helvetica/Arial y a Courier New (solo las letras que se usan). Ambas miden igual que las fuentes de la pantalla, así que el texto queda en el mismo lugar. Los símbolos matemáticos que no tienen (∇, ∈, ⇒, ℝ…) salen de STIX Two Math, en un solo estilo (sin negrita ni cursiva). Las demás fuentes (Palatino, Optima, las manuscritas…) salen en la Liberation más parecida, ajustada al mismo ancho. Una letra que ninguna tiene se reemplaza por la más parecida (por ejemplo `⋅` por `·`). Si no hay reemplazo, el aviso final la nombra.
- **Grosores y letras**: los grosores de línea y las letras de cotas y gráficas salen como se ven en la pantalla a tamaño real.
- **Gráficas en cálculo**: si una gráfica todavía se está calculando, el PDF espera a que termine.
- **Primera vez**: la app descarga las fuentes (entre 140 y 400 KB por estilo). Después funciona sin conexión. La de símbolos se descarga con el primer PDF que los use; si ese día no hay conexión, el PDF sale sin ellos y el aviso final los nombra.

## SVG CUT

![SVG para corte láser](icons/laser.svg) **SVG CUT** (corte láser): SVG a escala real en mm.

Cada *clase de línea* (tipo, color y grosor) se manda a:

- **Corte** (color de corte, rojo por defecto).
- **Marcado** (otro color, por ejemplo pliegues).
- **Omitir.**

El archivo sale en dos grupos, "corte" y "marcado". No salen cotas, textos, puntos ni rellenos.

## Exportar a ONELAB

![ONELAB](icons/onelab.svg) **ONELAB (.zip)** pasa un dibujo y su ecuación a [ONELAB](https://onelab.info), un programa libre de elementos finitos. El `.zip` trae dos archivos: el `.geo` (la forma, para Gmsh) y el `.pro` (la ecuación, para GetDP). Trabaja en 2D. La ecuación la escribes tú, así que sirve para barras, placas, calor, electricidad, magnetismo o varias a la vez.

**Ejemplos:**

- Barras: [Abrir el ejemplo](../ejemplos/grua-onelab.acad), una grúa de pared con dos barras.
- Placa: [Abrir el ejemplo](../ejemplos/placa-onelab.acad), una placa con un agujero.
- Dos materiales: [Abrir el ejemplo](../ejemplos/microcinta-onelab.acad), la capacitancia de una línea de cobre sobre un sustrato.

### Cómo se abre

- **Web app de ONELAB** (en el navegador, también en el iPad): abre `onelab.info/webapp/onelab.html`, usa «Open model» y elige el `.zip`.
- **ONELAB instalado**: descomprime el `.zip` y abre el `.pro`.

### Calcular sin salir de A-CAD

Es experimental. Debajo del modelo escribe `S:femsolve(m)=`, donde `m` es tu `FEModel`. A-CAD lo resuelve con Gmsh y GetDP, los mismos programas de ONELAB, y vuelve a calcular cuando cambias el modelo.

- `S` vale 1 al terminar. Si falla vale 0, y `S.error=` dice el motivo.
- Los resultados se leen como los pediste en la lista de `FEModel`: `S.u(B)=`, `S.N_{BA}=` o `S.max(vm)=`. `S.time=` da los segundos que tardó.
- La primera vez descarga el motor, unos 8 MB. Después funciona sin conexión.
- Los mapas se ven en una gráfica: `Map(S.vm)` para colores y `Arrows(S.u)` para flechas. Lee [Mapas de color y flechas](09-simulaciones-graficas.md#mapas-de-color-y-flechas). Se guardan con el dibujo.
- Puedes resolver varios modelos en el mismo dibujo con nombres distintos, por ejemplo `S1:femsolve(m1)=` y `S2:femsolve(m2)=`. A-CAD calcula uno por vez. Las llamadas idénticas comparten el resultado. Al quitar la última llamada que lo usa, el resultado deja de guardarse. [Abrir el ejemplo](../ejemplos/placa-fem.acad).
- Un cálculo de más de 5 minutos se detiene. Para detenerlo antes, borra esa línea.

### Comparar varios casos

Para ver cómo cambia un resultado con el área y con la fuerza, arma los modelos en un bloque `%`. Con `Areas:[100, 200, 300]'mm^2` y `Fuerza:[10, 20, 30]'kN`, y una ecuación que use `A_{b}` y `F`:

```
%
for i in 1..3:
  A_{b}: Areas_(i)
  for j in 1..3:
    F: Fuerza_(j)
    m_(i; j): FEModel(Steady(Ec); [c1; c2]; [u(B); σ(A); W]; 1/10)
    S_(i; j): femsolve(m_(i; j))
```

- `S_(2; 3).W=` lee un caso: la segunda área con la tercera fuerza. `S.W=` los reúne en una matriz, con una fila por área. Con un solo índice, `S_(k)`, da una columna. Si lo pedido es un vector, como `u(B)`, sale una fila por caso. Con dos índices, cada posición guarda su vector: `S.u(B)=` los muestra todos y `(S.u(B)_(2,3))_(1)=` lee una componente. Para una tabla de una sola componente, pide `u_x(B)` en `FEModel` y lee `S.u_x(B)=`.
- También sirve en una gráfica: `Diagram(S_(2; 3).M)`.
- `S_1` es lo mismo que `S_(1)`, así que puedes escribir los casos uno por uno en la hoja y leer `S.W=`.
- El bloque sigue los pasos en orden, como si los escribieras en la hoja. Debajo de él, `A_{b}` y `F` quedan con su último valor.
- Admite `for`, `if` y asignaciones. `FEModel` y `femsolve` no van dentro de una función.
- Una cota no se puede cambiar en el bloque. Si la carga es una flecha llamada `P`, multiplícala en la ecuación, `λ*P*w(B)`, y cambia `λ`.
- Cada bloque resuelve hasta 100 casos, uno por vez. Cada mapa ocupa espacio en el dibujo: si comparas muchos casos, pide números.

### Elegir y ver la malla

Con `S:femsolve(m)=` se usa la malla automática. Para comparar dos mallas del mismo modelo, conserva esa línea y añade debajo

```
M1:Mesh([Placa; T]; [5'mm; 0.2'mm])
S2:femsolve(m; M1)=
```

Cada zona lleva su tamaño objetivo con unidad. Aquí se piden 5 mm en la placa y un refinamiento local de 0.2 mm cerca del punto T. Gmsh adapta el tamaño a las curvas y las zonas vecinas. Para una sola zona basta `M1:Mesh(Placa; 5'mm)`.

Para pedir exactamente 20 elementos en una línea sin cortes interiores escribe `M1:Mesh(Viga; Divisions(20))`. En un grupo se aplica a cada línea. En un par de bordes periódicos basta pedirlo en uno: los dos llevan la misma malla. Un número solo, como `20`, da error. Una barra que solo resiste esfuerzo axial necesita un único elemento porque los nodos intermedios quedarían libres de lado. Si está pegada a una placa con la misma incógnita, la placa sostiene esos nodos y puede llevar varios.

En una gráfica escribe `MeshPlot(S2.mesh)` para ver las aristas que usó Gmsh. Puedes añadir `Map(S2.vm)` en la misma gráfica. Usa otra gráfica para la malla de S. La malla solo se dibuja. Para consultar cantidades usa `S2.nodes=` y `S2.elements=`.

Si se estiman más de 30 000 elementos se pide confirmación antes de mallar. Si se supera ese límite sin aviso previo se pregunta antes de ejecutar GetDP. Si cancelas, pulsa **Reintentar FEM** en la barra de estado para volver a pedir el cálculo con los mismos datos.

Si al abrir el dibujo faltan mapas o mallas por falta de espacio, **Reintentar FEM** vuelve a calcular las soluciones afectadas una por una. Los números siguen disponibles. Al guardar se vuelve a aplicar el límite de espacio.

Los mapas y las mallas de todas las soluciones comparten un límite de dos millones de caracteres por dibujo. Si se supera, A-CAD omite primero las mallas y después los mapas, empezando por las soluciones más antiguas. La gráfica avisa de lo que falta. Los valores numéricos se conservan. Si queda menos espacio en el navegador, el autoguardado puede omitir más gráficos en la copia de recuperación.

Las soluciones antiguas se abren sin volver a calcular. Si no guardaron las aristas, resuelve con otra malla para verla.

### Qué lleva el dibujo

Esta sección y la siguiente explican las barras. Lo que cambia en una placa está en [Placas](#placas), lo de una viga en [Vigas](#vigas), y lo demás en [Otras ecuaciones](#otras-ecuaciones).

- **Barras**: líneas dentro de un grupo con nombre, por ejemplo `Barras`. Una línea es una barra; donde se unen, comparten el punto.
- **Puntos con nombre**: los que llevan un apoyo, una carga o un resultado, por ejemplo `A`, `B` y `C`.
- **Datos**: variables normales con su unidad, por ejemplo `$A_{b}:1'cm^2$`.
- **Carga**: un vector con su magnitud, que toca el punto donde actúa.
- **Modelo**: unas pocas fórmulas, en el texto que quieras y entre `$`, como cualquier cálculo.

### Cómo se escribe el modelo

| Parte | Ejemplo | Regla |
|---|---|---|
| Incógnita | `u:UnknownFun(Barras; [1'mm; 1'mm])` | El desplazamiento de cada punto del grupo `Barras`: dos componentes, x y y, cada una con su unidad. También vale `[1; 1]'mm`. |
| Prueba | `w:TestFun(u)` | El desplazamiento imaginario que multiplica cada término de la ecuación. |
| Ecuación | `Ec::int_(Barras) (E_{al}*A_{b}*ε(u)*ε(w)) == F*w(B)` | Lo que va dentro de la integral lleva paréntesis. |
| Apoyos | `c1::u(A) == 0` | En un punto o en un borde. También `c2::u_y(C) == 0` (rodillo) o `c3::u_y(B) == -2'mm`. Si el nombre lleva llaves, la componente va con paréntesis: `(u_{1})_y(C) == 0`. |
| Resultados | `N::E_{al}*A_{b}*ε(u)` | Opcionales. La unidad se elige al final: `σ::E_{al}*ε(u)'MPa`. |
| Modelo | `m:FEModel(Steady(Ec); [c1; c2]; [u; N; σ; u(B)]; 1/10)` | Junta todo: cómo se resuelve la ecuación, apoyos, resultados, escala y, si hace falta, [origen](#el-origen-del-modelo). Sin escala, vale 1. |

- Los nombres (`u`, `w`, `Ec`, `c1`, `N`, `m`) los eliges tú. `UnknownFun`, `TestFun` y `FEModel` se escriben así, con sus mayúsculas. Cada parte se define antes de usarla, en el orden de lectura.
- `u`, `w` y `m` se definen con un `:`. La ecuación, los apoyos y los resultados son fórmulas y llevan dos, `::`.
- Un apoyo solo cuenta si está en la lista de `FEModel`. Si defines uno y no lo pones, la app avisa al exportar.
- La escala se compara con las cotas. Si no coinciden, no exporta.
- `ε(u)` es el estiramiento de la barra por unidad de longitud. La ecuación también acepta temperatura (`ε(u)-α*ΔT`), resortes (`k*u(B)*w(B)`), peso repartido (`int_(Barras) (-q*w_y)`) y apoyo elástico (`int_(Barras) (c*u*w)`).
- Los datos valen lo que valían donde se definió `FEModel`. Para exportar un ZIP de ONELAB se necesita un único modelo.

### El origen del modelo

El origen (0; 0) es la **esquina inferior izquierda** del modelo, no la de la hoja. Desde ahí miden los ejes de sus [mapas](09-simulaciones-graficas.md#mapas-de-color-y-flechas), el lugar de un máximo (`S.vmax_x`) y los archivos para ONELAB. Así, los ejes muestran las dimensiones de la pieza, y moverla en la hoja no cambia el resultado.

**Si el modelo usa `x` o `y`, tienes que decir desde dónde se miden.** Ponle nombre a un punto del dibujo, por ejemplo `O`, y escríbelo al final, después de la escala:

`m:FEModel(Steady(Ec); [c1; c2]; [T; q]; 1/2; O)`

- En una pieza de revolución `x` es el radio, así que `O` va en el eje: `Ec::int_(Tubo) (k*grad(T)·grad(w)*x) == 0`.
- El punto no tiene que tocar la pieza. También sirve cuando quieres otro origen, como el centro de un disco.

### Vigas

Una barra solo se estira. Una viga también se dobla, y para eso la ecuación necesita otra incógnita: el giro de la sección, `θ`. El tipo de pieza sale de la ecuación, no del nombre del grupo.

| Parte | Ejemplo | Regla |
|---|---|---|
| Desplazamiento | `u:UnknownFun(Barras; [1'mm; 1'mm])` | En todas las líneas, sean barras o vigas. |
| Giro | `θ:UnknownFun(CB; 1)`, `ψ:TestFun(θ)` | Solo en las vigas, aquí la línea `CB`. Positivo en sentido antihorario. |
| Estirarse | `int_(Barras) (E_{a}*A_{b}*ε(u)*ε(w))` | Igual que en las barras. |
| Doblarse | `int_(CB) (E_{a}*I_{z}*κ(θ)*κ(ψ))` | `κ(θ)` es la curvatura e `I_{z}`, el momento de inercia de la sección. |
| Cortante | `int_(CB) (5/6*G_{a}*A_{b}*γ(u; θ)*γ(w; ψ))` | `γ(u; θ)` es la pendiente de la viga menos su giro. `5/6` es el de una sección rectangular. |
| Empotramiento | `c1::u(C) == 0`, `c2::θ(C) == 0` | Sin `c2`, la viga puede girar en `C`: es un pasador. |
| Momento en el apoyo | `M_{C}::reaction(θ; C)` | Es exacto con cualquier malla. |

La ecuación es la suma de los tres términos y al otro lado va la carga, por ejemplo `== F*w(B)`, o `== int_(CB) (-q*w_y)` si está repartida. Un momento en un punto se escribe `M_{o}*ψ(B)`.

- **Viga inclinada, vertical o en marco**: la ecuación no cambia. `κ` y `γ` siguen la línea.
- **Unir una viga con una barra**: comparten el punto. Como la barra no tiene `θ`, la unión es articulada.
- **Unir dos vigas**: con la misma `θ` la unión es rígida. Para una articulación entre ellas, usa dos giros, `θ_{1}` en una y `θ_{2}` en la otra.
- **Viga sin fuerza a lo largo**: basta el desplazamiento de lado, `v:UnknownFun(CB; 1'mm)`, y sobra el término de estirarse.
- **Exactitud**: con 4 elementos la flecha de un voladizo queda 1.6 % corta; con 8, 0.4 %. Se elige con `Mesh(CB; Divisions(8))`.
- **Momento y cortante a lo largo de la viga**: `M::E_{a}*I_{z}*κ(θ)'(N*m)` y `V::5/6*G_{a}*A_{b}*γ(u; θ)`. Pídelos en el modelo y dibújalos con `Diagram(S.M)`. También puedes pedir `M(C)`, `max(M)` y `min(M)`.
- **Signos**: siguen el sentido en que `Diagram` recorre la línea: de izquierda a derecha, de abajo hacia arriba en una vertical, y como las agujas del reloj en un aro. En una viga horizontal, `M` es positivo si se dobla como una U. No importa por qué extremo empezaste a dibujarla. En una esquina el signo puede cambiar de una línea a la otra, porque cada una tiene su propio sentido, y `M(C)` da el valor de una sola de ellas. El diagrama muestra las dos.
- **Precisión del momento**: A-CAD lo saca del equilibrio de cada elemento, con la misma ecuación que resolvió GetDP. Sale sin escalones y en un apoyo da el mismo valor que `reaction`, también si la sección cambia a lo largo de la viga. Si la carga cambia mucho dentro de un elemento, A-CAD avisa que uses más elementos. El aviso mira solo el momento entre los nudos, no el error de toda la solución: para eso compara con una malla más fina. Una carga muy angosta puede quedar entre los puntos que mira: ponle una malla con varios elementos dentro de ella.
- **`max` y `min` en una línea**: se buscan también dentro de cada elemento, con la fórmula, y `S.max_x` da su lugar. En una barra, `min(norm(u))` encuentra el punto que casi no se mueve aunque la barra sea un solo elemento. Una fórmula que sube y baja varias veces dentro de un elemento necesita más elementos. `Map` y `Diagram` dibujan ese mismo pico. Solo en una esquina, como el cero de `abs(S.M)`, su mayor o su menor valor puede diferir un poco. Una incógnita solo existe en su región y donde la lleva su ecuación: pedir `v(Q)` en otra parte, o poner ahí un apoyo o una carga, da un aviso. Esto solo se hace con `Steady` y una ecuación lineal, en líneas sin una condición en toda su longitud, como `θ(Viga) == const`. En los demás casos la curvatura es constante en cada elemento, y el momento sale en escalones.
- **También con `grad`**: la curvatura de una viga horizontal es `grad(θ)·[1;0]`, y su cortante, `grad(u_y)·[1;0]-θ`.

Tres dibujos para empezar:

- [Pórtico empotrado](../ejemplos/portico.acad): dos columnas y una viga con esquinas rígidas, carga repartida y empuje. Compara con la solución a mano y comprueba el equilibrio.
- [Viga con tirante](../ejemplos/viga-y-tirante.acad): una viga y una barra en la misma ecuación, con la viga articulada o empotrada en la pared.
- [Convergencia](../ejemplos/convergencia-viga.acad): un voladizo con 1, 2, 4, 8 y 16 elementos frente a la solución exacta.

### Placas

La región del modelo es un **relleno con nombre**. Lo rellenado es material, y un contorno de adentro es un agujero.

1. Selecciona el borde de la pieza y sus agujeros, y crea el relleno.
2. Toca dos veces el relleno y escribe su **Nombre**, por ejemplo `Placa`.
3. Ponles nombre a los bordes que llevan apoyo o carga, por ejemplo `Izq` y `Der`. Un borde puede ser una línea, un arco, un círculo, una elipse, un spline o un grupo de ellos.

| Parte | Ejemplo | Regla |
|---|---|---|
| Incógnita | `u:UnknownFun(Placa; [1'mm; 1'mm])` | El desplazamiento de cada punto de la placa. |
| Material | `D::E_{al}/(1-ν^2)*[1, ν, 0; ν, 1, 0; 0, 0, (1-ν)/2]` | La matriz que pasa de deformaciones a esfuerzos. Esta vale para una placa delgada; la escribes tú, así que puede ser otra. |
| Ecuación | `Ec::int_(Placa) (ε(w)^T*D*ε(u)*t) == int_(Der) (p^T*w*t)` | `t` es el espesor y va en los dos lados. `p` es la carga por área, un vector: `p:[100; 0]'MPa`. |
| Apoyos | `c1::u_x(Izq) == 0` | En un borde o en un punto. |
| Esfuerzos | `σ::D*ε(u)'MPa` | `σ_1` va en x, `σ_2` en y, y `σ_3` es la cortante. |
| Modelo | `m:FEModel(Steady(Ec); [c1; c2]; [σ; vm; σ(T); max(vm); u]; 1/2)` | Igual que en las barras. |

- `ε(u)` es el vector `[ε_x; ε_y; γ_xy]`. La cortante es el ángulo completo.
- El vector de la izquierda de un producto se escribe transpuesto, `ε(w)^T*D*ε(u)`, o con el producto punto.
- Qué se puede pedir: `σ` o `vm` dan un mapa, `σ(T)` da el valor en el punto `T`, `max(vm)` da el mayor valor y su lugar, y `u` da la placa deformada. También valen `min( )`, `abs( )` y `sqrt( )`.
- Al terminar, ONELAB muestra el primer mapa. Los demás se encienden en su panel, en **Post-processing**. Las líneas de la malla quedan ocultas para que se vea el color: vuelven con **Options → Mesh → 2D element edges**.
- El esfuerzo de von Mises es una fórmula más: `vm::sqrt(σ_1^2-σ_1*σ_2+σ_2^2+3*σ_3^2)`.
- La ecuación también acepta peso (`int_(Placa) (b^T*w*t)`), temperatura (`D*(ε(u)-ε_{0})`), una fuerza en un punto (`F*w(B)`) y un borde sobre resortes (`int_(Izq) (k*u_x*w_x*t)`).

**Qué tan exacto es.** Depende de la malla. En el panel de ONELAB, **Malla** tiene dos datos: el tamaño de los elementos y cuántos caben en una vuelta de un arco. En el ejemplo, el esfuerzo junto al agujero queda a cerca de 1 % de la fórmula de manual. Para otra pieza, repite el cálculo con elementos más pequeños: si el valor casi no cambia, sirve. Si sigue subiendo, está en una esquina que entra en el material, en el extremo de un borde fijo o en una fuerza aplicada en un punto. Ahí el esfuerzo no tiene un valor. Una esquina se resuelve redondeándola con un arco; en los otros dos casos, lee el esfuerzo lejos de ese sitio.

**Qué no hace todavía:** una presión perpendicular a un borde curvo, una placa que se dobla fuera de su plano y piezas en 3D.

### Otras ecuaciones

Nada está atado a una física: cambian las regiones, la unidad de la incógnita y la ecuación. Estas son las piezas que se agregan a las anteriores.

| Parte | Ejemplo | Regla |
|---|---|---|
| Varias regiones | `v:UnknownFun([Aire; Sustrato]; 1'V)` | Cada región es un relleno con nombre. Dos regiones vecinas comparten el borde y ninguna se encima en otra: si una va dentro de otra, el relleno de afuera la lleva como agujero. |
| Material por región | `k:RegionFun([Aire; Sustrato]; [ε_{0}; 9.8*ε_{0}])` | Un valor por región, en el mismo orden. |
| Incógnita | `T:UnknownFun(Pieza; 1'K)` | Un número, o un vector como `[0; 0; 1'Wb/m]`. Un 0 quita esa componente. |
| Operadores | `grad(v)`, `curl(a)`, `ε(u)`, `deriv(T; t)`, `norm(…)` | `·` es el producto punto y `×` el producto cruz. `grad(v)` se dibuja ∇v. |
| Condiciones | `v(Der) == 1'V`, `v(Der) == const` | `const` es un valor igual en todo el borde, que se calcula. `v(Arriba) == v(Abajo)` repite un borde en el otro. `T(Pieza; 0) == 293'K` es el valor inicial. |
| Hasta el infinito | `Inf:InfiniteShell(Aro; 4'cm; 6'cm)` | Un relleno entre dos círculos con el mismo centro. Se usa como una región más. Los radios se comparan con el dibujo. |
| Resultados | `v`, `T(Q)`, `max(T)`, `reaction(v; Der)`, `int_(Pieza) (q)` | `reaction` da el total que entra por un borde con valor fijo: la corriente, la carga, el calor o la fuerza. En una línea, `int_(Der) (v)` suma el valor de `v`. De `grad(v)` solo se conoce ahí la parte a lo largo de la línea: si la fórmula usa la que la atraviesa, da un error. Para el flujo por un borde con valor fijo usa `reaction`. Si `v` se declara también en la línea, como `UnknownFun([Placa; Der]; 1)`, en `Der` su `grad` es solo lo que cambia a lo largo de ella. |

El primer dato de `FEModel` dice cómo se resuelve. Siempre se escribe:

| Paso | Qué hace |
|---|---|
| `Steady(Ec)` | Sin cambios en el tiempo. |
| `Harmonic(Ec; 50'Hz)` | A una frecuencia. La unidad imaginaria es `1i`, y un valor sale con su parte real y su parte imaginaria. |
| `Transient(Ec; [0; 10's]; 1's)` | Paso a paso en el tiempo: el intervalo y lo que dura cada paso. |
| `Modes(Ec; 6)` | Los primeros modos propios y su frecuencia. La ecuación lleva `deriv(u; t; 2)`. |
| `Iterate(Steady(Ec); 1e-6; 30)` | Repite hasta que el resultado se estabiliza. Hace falta si el material depende de la incógnita. |

Varias ecuaciones en una lista se resuelven juntas: `Steady([E1; E2])`. Varios pasos en una lista van uno después del otro: `[Steady(E1); Steady(E2)]`.

- Antes de confiar en un modelo propio, pruébalo con un caso que tenga fórmula conocida. La app revisa las unidades y la forma, no si la ecuación describe lo que quieres.
- En el borde entre dos materiales, un esfuerzo o un campo puede tener dos valores. Si pides el valor en un punto de ese borde, sale el de uno de los lados.
- En `Modes`, los modos de una pieza sin apoyos y las frecuencias muy altas pueden necesitar otros datos de búsqueda: se cambian en el archivo `eigen.par` del `.zip`.

### Cómo se ve cada resultado

La lista de resultados de `FEModel` dice qué mostrar. La forma de mostrarlo la elige la app, según lo que da cada resultado:

| Resultado | Ejemplo | Cómo se ve |
|---|---|---|
| Un número en cada punto | `v`, `T`, `norm(E_{c})` | Un mapa de colores. |
| Un vector | `grad(v)`, `curl(a)`, `-k*grad(T)` | Flechas. Para ver su tamaño en colores, pide también `norm( )`. |
| Una incógnita que es un vector de longitudes | `u` | La pieza deformada, exagerada para que se note. El color y la escala dan el valor real. |
| Esfuerzos y deformaciones | `σ`, `ε(u)` | Un mapa por componente. |
| Un valor | `T(Q)`, `max(vm)`, `reaction(v; Der)` | Un número en el panel. |

Al abrir se ve el primer mapa de la lista. Los demás se encienden en **Post-processing**. Si cambias el estilo en ONELAB, no queda guardado en el dibujo.

**Solo sale lo que pides.** La app no agrega resultados por su cuenta. Estos se escriben igual en cualquier modelo:

- **El valor medio en una parte**: `N_{BA}::(int_(BA) (N))/(int_(BA) (1))`. En una barra es su fuerza, como número en el panel.
- **Una comprobación de energía**: `W_{i}::int_(Barras) (N*ε(u))` y `W_{e}::F*u(B)`. Son el trabajo que guarda la estructura y el de la carga, y tienen que dar lo mismo si los apoyos no se mueven.

### Código de GetDP

Es opcional. Lo que la ecuación y los resultados no alcanzan a decir se escribe como código de GetDP: un renglón **GetDP Operation:** y debajo un bloque de código. Pasa tal cual al `.pro`. Las partes son Group, Function, Constraint, Equation, Quantity y Operation; con **GetDP:** a secas, va al final del archivo. La app no revisa ese código.

### Qué se cambia en ONELAB

Los datos aparecen en el panel de ONELAB y se pueden cambiar ahí. La forma y la dirección de la carga se cambian en el dibujo, y se exporta otra vez.

### Mensajes

Lo que está mal escrito se marca con ⚠ junto a la fórmula, y el motivo sale en la barra de estado al editar el texto. Al exportar se revisa la forma: una estructura que se mueve, un borde que no cierra, un apoyo que falta, una escala que no cuadra. Si algo está mal, no exporta y dice qué corregir. Si solo es dudoso, lo muestra y deja exportar.

- En las barras no calcula flexión ni revisa el pandeo de las comprimidas.
- La comprobación de energía detecta un sistema mal resuelto, **no** una ecuación mal escrita.

---

[← 10. Estilo, capas y vista](10-estilo-capas-y-vista.md) · [Índice](README.md) · [12. Atajos de teclado →](12-atajos-de-teclado.md)
