var e={intro:`<p>A-CAD is a <b>parametric</b> 2D drawing editor for iOS, Android and the browser. You draw points, lines, circles, arcs, ellipses and splines, relate them with <b>constraints</b> (horizontal, parallel, tangent...) and <b>dimensions</b>, and a geometric solver keeps everything consistent: if you move a point or change a measurement, the rest of the drawing rearranges itself. The texts in the drawing <b>calculate</b> (variables, formulas, vectors and matrices) and can drive the dimensions, and mechanisms move by hand or with <b>graphical simulations</b> over time, with actuators and graphs. It is useful for sketches, descriptive geometry, graphic statics, mechanisms and laser-cut parts.</p>`,chapters:{conceptos:`<details data-ch="conceptos"><summary>Basic concepts</summary>
<p>The ideas behind A-CAD. If you have never used a parametric CAD (a computer-aided design program whose measurements control the drawing), start here. With these ideas clear, the rest of the manual explains itself.</p>
<p>Index · <a href="#" data-help="empezar">1. Getting started →</a></p>
<details><summary>Parametric drawing</summary>
<p>In a <b>parametric</b> drawing, each element keeps its relationships with the others, not just its position.</p>
<p><b>Ordinary drawing.</b> A line is a stroke that stays where you left it.</p>
<p><b>Parametric drawing.</b> Each element also keeps its <b>relationships</b> with the others: this line is horizontal, that circle is tangent to it, this point lies on that arc, this distance measures 40.</p>
<p><b>What happens when you change something.</b> When you move something or change a measurement, the app repositions everything else so those relationships still hold.</p>
<h4>Two steps</h4>
<p>In A-CAD you work in two steps:</p>
<ol><li><b>Draw the approximate shape</b>, without worrying about exact measurements.</li><li><b>Add constraints and dimensions</b> until the shape is the way you want it. Exact measurements come from the dimensions, not from the hand.</li></ol>
<p><b>The advantage</b> shows up later. To change the design, it is enough to change one dimension, and everything that depends on it adjusts.</p>
</details>
<details><summary>Constraints</summary>
<p>A <b>constraint</b> is a geometric relationship that is always maintained: horizontal, vertical, parallel, perpendicular, coincident, midpoint, concentric, equal, tangent or fixed.</p>
<p><b>How to add them.</b> Select the elements and tap the constraint's button (see <a href="#" data-help="restricciones">Constraints</a>).</p>
<p><b>Automatic ones.</b> Many are created on their own while drawing. If a line ends up horizontal or tangent because you accepted the soft lock, the constraint is added (see <a href="#" data-help="dibujar">Drawing</a>).</p>
<p><b>Numbering.</b> Each constraint carries a number per type (H1, ∥2, T1...). The number is labeled next to its elements and shown in the <a href="#" data-help="estilo" data-topic="element-tree">element tree</a>. Only the points that end up on an element while drawing (●) are not labeled.</p>
</details>
<details><summary>Degrees of freedom</summary>
<p><b>Degrees of freedom</b> are the independent ways in which an element can move.</p>
<ul><li><b>A free point</b> has two (it can move in x and in y).</li><li><b>A line</b> has those of its two endpoints.</li><li><b>Each constraint and each dimension</b> removes degrees of freedom. A horizontal line can no longer tilt. If you also fix its length with a dimension, it can only translate.</li></ul>
<h4>Fully defined</h4>
<p>A drawing in which nothing can move without breaking a relationship is <b>fully defined</b>. You do not need to get there. In a mechanism, in fact, you deliberately leave free the movements you care about. To see what is still free, <b>drag</b>: whatever moves still has freedom.</p>
<h4>Typical errors</h4>
<p>There are two:</p>
<ul><li><b>Conflicting constraints</b>: two relationships that cannot both be satisfied, such as a line that is horizontal and vertical at the same time. The app warns you and undoes the action.</li><li><b>Redundant constraints</b>: a relationship that others already imply. It breaks nothing, but it makes every calculation slower. The <span class="hi" data-icon="redundant" title="Redundant"></span> <b>Redundant</b> button finds them (see <a href="#" data-help="restricciones" data-topic="redundant-constraints">Redundant constraints</a>).</li></ul>
</details>
<details><summary>The solver</summary>
<p>The <b>solver</b> is the engine that, after each change, looks for positions for all the points that satisfy all the constraints and dimensions at once.</p>
<p><b>Which one it uses.</b> A-CAD uses <b>PlaneGCS</b>, the solver of FreeCAD's Sketcher (see <a href="#" data-help="acerca">About</a>).</p>
<p><b>Why the approximate shape matters.</b> The solver starts from where things are and looks for the closest solution. That is why <b>the approximate shape matters</b>: if a tangency can occur on the inside or the outside, the solver picks the one closest to what you drew.</p>
<p><b>If it does not converge.</b> If the solver finds no solution for a constraint (it does not converge), move the elements a little closer to the position you want and try again.</p>
</details>
<details><summary>Driving and reference dimensions</summary>
<p>A <b>dimension</b> is a measurement in the drawing: distance, angle, radius or diameter (see <a href="#" data-help="cotas">Dimensions</a>).</p>
<h4>Two types</h4>
<ul><li><b>Driving</b>: it controls the geometry. If you type 40, the drawing adjusts so that distance measures 40. It removes degrees of freedom, like a constraint.</li><li><b>Reference</b> (read-only, in italics): it only measures. It shows the current value without forcing anything, so it never conflicts. It is useful for reading results, for example how far a point of a mechanism travels.</li></ul>
<h4>Names and formulas</h4>
<p>Dimensions have names: D1 for distances, A1 for angles, R1 for radii, O1 for diameters.</p>
<p><b>Formulas.</b> A dimension can depend on another through a formula: <code>D2 = D1/2</code>. A reference dimension can also feed a formula, so one measurement in the drawing can govern another.</p>
</details>
<details><summary>Calculating in the drawing</summary>
<p>Texts in the drawing can calculate (see <a href="#" data-help="calc">Text and calculation</a>).</p>
<p><b>Variables and results.</b> <code>k:25</code> defines a variable and <code>2*k=</code> shows a result. Dimension formulas can use those variables. There are also vectors, matrices and built-in functions.</p>
<h4>Reading order</h4>
<p>The page reads like a mathematical spreadsheet: <b>from top to bottom and, within the same row, from left to right</b>. A variable has the value of its last definition before the point where it is used. You can redefine it further down.</p>
<p><b>Use before defining.</b> If you use a variable before defining it, the app warns you that it is defined further down.</p>
</details>
<details><summary>Graphical simulations</summary>
<p>A mechanism is a drawing with degrees of freedom on purpose: when you drag a link, the solver repositions the others. A <b>simulation</b> does the same over time (see <a href="#" data-help="simulaciones">Graphical simulations</a>).</p>
<h4>How it works</h4>
<ol><li>A <span class="hi" data-icon="act-r" title="Rotational actuator"></span> <span class="hi" data-icon="act-l" title="Linear actuator"></span> <b>actuator</b> says how a part moves: a rotation (rotational) or a displacement (linear). It is defined with an expression of time <code>t</code>, such as <code>90*t</code>, or with a table.</li><li>At each instant, the solver solves the drawing with the actuator in its position.</li><li><b>Graphs</b> record any measurement (a dimension, a point's coordinate) against time or against another measurement. <b>Traces</b> leave the trajectory of a point.</li></ol>
<p><b>What else can be simulated.</b> You can also simulate gears, rack and pinion, and relationships that hold only while two elements touch (stops, cams).</p>
</details>
<details><summary>Glossary</summary>
<table class="fref"><thead><tr><th>Term</th><th>Meaning</th></tr></thead><tbody><tr><td>Actuator</td><td>Element that moves a part of the drawing over time: rotational (MR) or linear (ML).</td></tr><tr><td>Layer</td><td>Group of elements that are shown or hidden together.</td></tr><tr><td>Construction</td><td>Helper line, circle or arc: drawn in gray and not included in laser cutting.</td></tr><tr><td>Outline</td><td>Chain of lines, arcs and splines joined at their endpoints; closed if it returns to its start.</td></tr><tr><td>Driving dimension</td><td>Measurement that forces the geometry to have that value.</td></tr><tr><td>Reference dimension</td><td>Measurement that only reads the current value (in italics).</td></tr><tr><td>Degree of freedom</td><td>Independent way in which an element can move.</td></tr><tr><td>Array</td><td>Repeated copies of a selection, in a line or around a center.</td></tr><tr><td>Constraint</td><td>Geometric relationship that the solver always maintains.</td></tr><tr><td>Solver</td><td>Engine that repositions the geometry to satisfy all constraints and dimensions.</td></tr><tr><td>Spline</td><td>Smooth curve that passes through points of the drawing.</td></tr><tr><td>Linked</td><td>Copy that follows the original when it changes.</td></tr></tbody></table>
<p>Index · <a href="#" data-help="empezar">1. Getting started →</a></p>
</details>
</details>`,empezar:`<details data-ch="empezar"><summary>Getting started</summary>
<p>Learn to use the app: gestures with the pencil, finger and mouse, the parts of the screen, and how to select.</p>
<details><summary>Apple Pencil or mouse</summary>
<p>The Apple Pencil (the pencil) and the mouse draw and select.</p>
</details>
<details><summary>Finger</summary>
<p>The finger moves the canvas.</p>
<ul><li><b>Pan</b>: use one finger.</li><li><b>Zoom</b>: use two fingers and pinch.</li><li><b>Drawing with the finger</b>: turn on <span class="hi" data-icon="hand" title="Finger draws"></span> <b>Finger draws</b> in the <a href="#" data-help="estilo" data-topic="view">View</a> panel. Then the finger draws too.</li></ul>
</details>
<details><summary>Mouse</summary>
<ul><li><b>Zoom</b>: turn the wheel.</li><li><b>Pan</b>: drag with the middle button or the right button. You can also hold Space and drag.</li></ul>
</details>
<details><summary>Menu (☰)</summary>
<p><span class="hi" data-icon="menu" title="Menu"></span> <b>Menu (☰)</b> shows or hides the tools panel on the right. The first button on the bar opens the <span class="hi" data-icon="list-tree" title="Element tree"></span> <a href="#" data-help="estilo" data-topic="element-tree"><b>element tree</b></a>.</p>
<ul><li><b>Bottom bar</b>: explains the active tool and shows the data of the selected element.</li><li><b>Bar buttons</b>: on the right are undo, redo, delete selection and fit view.</li><li><b>To select</b>: tap an element, or tap several to add them. Each panel button is enabled only if the selection suits it.</li></ul>
</details>
<details><summary>Finger magnifier</summary>
<p>The magnifier is a circle with <b>2x zoom</b>. It lets you aim precisely with your finger.</p>
<h4>How to use it</h4>
<ol><li>Touch and <b>hold</b> your finger for a quarter of a second, without moving it. A circle appears with a <b>2x zoom</b> of what is under your finger. The circle is offset upward so your finger does not cover it. The crosshair in the center marks the exact point.</li><li>Without lifting, slide your finger to fine-tune.</li></ol>
<p>If you move your finger before the circle appears, the gesture is a normal pan.</p>
<h4>When it works</h4>
<ul><li><b>With Finger draws on</b>: the magnifier works with any tool.</li><li><b>With Finger draws off</b>: the magnifier works in <a href="#" data-help="seleccionar" data-topic="select-v"><b>Select</b></a>. On release, whatever is under the crosshair gets selected.</li></ul>
<p>With <b>Finger draws</b> on and the Select tool, holding means aiming. On release, whatever is under the crosshair gets selected. Nothing moves and no box is made. To make a box, drag right away from an empty spot.</p>
</details>
<details><summary>Cursor ring</summary>
<p>The ring is the small circle that accompanies the pencil (hovering over the screen) or the mouse. It also appears with the <span class="hi" data-icon="select" title="Select"></span> <b>Select</b> tool, at the cursor's real position.</p>
</details>
<details><summary>Help and search</summary>
<p>The <span class="hi" data-icon="help" title="Help and documentation"></span> <b>?</b> button in the bar opens this manual. The index of chapters and topics is on the left, and the chapter is on the right.</p>
<ul><li><b>Search</b>: type one or more words. Accents and capitals do not matter. You get a list of results with their chapter and topic. Tap one to go there.</li><li><b>Help for the active tool</b>: the <b>?</b> button in the bottom bar opens the topic of the tool you are using.</li><li><b>Help for a window</b>: the Data, GitHub files, Insert library, Graph and Actuator windows have their own <b>?</b>. That button opens the topic that explains the window.</li><li><b>Where is that button?</b>: tap a tool icon in the help. The help closes and the button is highlighted on the screen. If the button is in a dropdown, the dropdown opens. <b>Back to the help</b> also appears.</li><li><b>Links</b>: a reference to another chapter or topic opens that place. A strip at the top takes you back to where you were.</li></ul>
</details>
</details>`,guias:`<details data-ch="guias"><summary>Task guides</summary>
<p>Each guide solves a concrete task, step by step, with an example drawing that opens in the app. For the detail of each tool, follow the links to the chapter that explains it.</p>
<p>When you open an example, the app <b>turns on in <a href="#" data-help="estilo" data-topic="view">View</a></b> what that drawing needs to show (dimensions, constraints, texts or points) and tells you. If you later turn one of those options off, the dimensions, labels or texts of the guides will stop showing: turn it on again in View.</p>
<details><summary>Draw a part that adapts to its measurements</summary>
<p>A plate with a centered hole: when you change the length or the height, the plate adjusts and the hole stays at the center with a proportional diameter.</p>
<p><b>Example:</b> <a href="#" data-example="pieza-parametrica">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>Draw the plate with <span class="hi" data-icon="rect" title="Rectangle"></span> <a href="#" data-help="dibujar" data-topic="rectangle-b">Rectangle</a>: tap two opposite corners. It gets horizontal and vertical constraints.</li><li>Select a corner and tap <span class="hi" data-icon="lock" title="Fix / release"></span> <a href="#" data-help="restricciones" data-topic="fix--release">Fix / release</a>: this way the plate does not move when its measurements change.</li><li>Draw the hole with <span class="hi" data-icon="circle" title="Circle"></span> <a href="#" data-help="dibujar" data-topic="circle-c">Circle</a>, and a diagonal with <span class="hi" data-icon="cline" title="Construction line"></span> <a href="#" data-help="dibujar" data-topic="construction-line-k">Construction line</a> between opposite corners.</li><li>Select the center of the circle and the diagonal, and apply <span class="hi" data-icon="con-mid" title="Midpoint"></span> <a href="#" data-help="restricciones" data-topic="midpoint">Midpoint</a>: the hole ends up at the center of the plate.</li><li>With <span class="hi" data-icon="dim-dist" title="Dimension"></span> <a href="#" data-help="cotas" data-topic="dimension-d">Dimension (D)</a>, tap the two ends of one side to dimension the length, and those of another for the height. Tap the circle to dimension its diameter.</li><li>Double tap the diameter dimension and type a formula with another dimension, for example <code>D2/3</code> (the diameter is a third of the height). See <a href="#" data-help="cotas" data-topic="formulas">Formulas</a>.</li></ol>
<h4>What you will see</h4>
<p>If you do not see the dimensions (D1, D2, O1) or the constraint labels, turn on <b>Dimensions</b> and <b>Constraints</b> in <a href="#" data-help="estilo" data-topic="view">View</a>. Double tap the length dimension or the height dimension and change its value: the plate adjusts, the hole stays at the center and its diameter is recalculated.</p>
<h4>To continue</h4>
<ul><li>What each type of dimension does: <a href="#" data-help="cotas">Dimensions</a>.</li><li>All the geometric relations: <a href="#" data-help="restricciones">Constraints</a>.</li></ul>
</details>
<details><summary>Calculate with texts and drive a dimension</summary>
<p>A text can store a value and do calculations, and a dimension can read that value: you change a number and the drawing is recalculated.</p>
<p><b>Example:</b> <a href="#" data-example="calculo-y-cotas">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>With <span class="hi" data-icon="text" title="Text"></span> <a href="#" data-help="calc" data-topic="write-a-text-t">Text (T)</a>, tap above the drawing and type <code>ancho:120</code>; Enter. What you type is an equation: <code>ancho:120</code> defines the variable.</li><li>In the entry below type <code>alto:ancho/2</code> and Enter, and then <code>area:ancho*alto=</code> and Enter: the <code>=</code> at the end shows the result (7200).</li><li>Draw a rectangle and dimension a horizontal side and a vertical one (see <a href="#" data-help="cotas" data-topic="dimension-d">Dimension (D)</a>).</li><li>Double tap each dimension and, instead of a number, type <code>ancho</code> in the first and <code>alto</code> in the second.</li><li>To change the drawing, tap the <code>ancho:120</code> text, type another value and Enter.</li></ol>
<h4>What you will see</h4>
<p>Everything that depends on <code>ancho</code> is recalculated: the height, the area and the two dimensions of the rectangle.</p>
<h4>Important: the reading order</h4>
<p>A variable is valid from the place on the page where it is defined, reading from top to bottom. That is why the texts that define variables go <b>above</b> what uses them. See <a href="#" data-help="calc" data-topic="reading-order">Reading order</a>.</p>
<h4>To continue</h4>
<ul><li>Everything you can write in a text: <a href="#" data-help="calc">Text and calculation</a>.</li><li>The available functions: <a href="#" data-help="funcs">Functions and operators</a>.</li></ul>
</details>
<details><summary>Solve equations</summary>
<p>A system of equations is solved in a text, without leaving the drawing.</p>
<p><b>Example:</b> <a href="#" data-example="ecuaciones">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>With <span class="hi" data-icon="text" title="Text"></span> Text (T), define each unknown with an initial value: <code>x:1</code> and <code>y:1</code>.</li><li>Type <code>solve(x+y==10; x-y==2; x; y)=</code> and Enter. The equations use <code>==</code>; the loose names are the unknowns.</li><li>The text shows the solution: <code>x=6; y=4</code>.</li><li>Try a system that is not linear: <code>a:2</code>, <code>b:2</code> and <code>solve(a*b==12; a+b==7; a; b)=</code>.</li></ol>
<h4>What you will see</h4>
<p>The second system has two solutions (3 and 4, or 4 and 3): the one that appears depends on the initial value you gave <code>a</code> and <code>b</code>.</p>
<h4>To continue</h4>
<ul><li>All the forms of <code>solve</code>: <a href="#" data-help="funcs" data-topic="equations">Equations</a>.</li></ul>
</details>
<details><summary>Draw a force polygon with vectors</summary>
<p>Three forces placed head to tail and their resultant: when you move a point, the magnitudes update.</p>
<p><b>Example:</b> <a href="#" data-example="poligono-de-fuerzas">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>With <span class="hi" data-icon="line" title="Line"></span> Line (L), draw three chained lines (the end of one is the start of the next) and a fourth from the first point to the last.</li><li>Convert each line into a vector: select the line and <b>one of its ends</b>, which will be the <b>head</b> (the end the force points to), and choose <span class="hi" data-icon="vector" title="Vector"></span> <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a> in the Line dropdown. It is the same gesture as for the <a href="#" data-help="dibujar" data-topic="head-and-tail">leader and the linear actuator</a>.</li><li>Each vector shows its magnitude as text at the midpoint. The fourth, from the tail of the first to the head of the last, is the resultant.</li><li>Drag a point: the magnitudes update by themselves.</li></ol>
<h4>What you will see</h4>
<p>The magnitudes (D1, D2…) are named reference dimensions, so you can use them in formulas and in texts.</p>
<h4>To continue</h4>
<ul><li>Unit and scale of a vector (for example, kN): <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a>.</li></ul>
</details>
<details><summary>Move a mechanism and graph its motion</summary>
<p>A crank that turns with an actuator, and a graph of the height and the horizontal position of its end.</p>
<p><b>Example:</b> <a href="#" data-example="manivela-y-grafica">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>Draw a line from one point (O) to another (A), fix O with <span class="hi" data-icon="lock" title="Fix / release"></span> <a href="#" data-help="restricciones" data-topic="fix--release">Fix / release</a> and dimension the length (see <a href="#" data-help="cotas" data-topic="dimension-d">Dimension (D)</a>).</li><li>With <span class="hi" data-icon="act-r" title="Rotary actuator"></span> <a href="#" data-help="simulaciones" data-topic="actuators">MR actuator</a>, tap the line and its end O, which will be the center of rotation.</li><li>In its window type the displacement with respect to time: <code>90*t</code> (degrees; a quarter turn per second).</li><li>With <span class="hi" data-icon="graph" title="Graph"></span> <a href="#" data-help="simulaciones" data-topic="graphs">Graphs</a>, tap where the corner of the graph goes and type one relation per line: <code>p2.y vs t</code> and <code>p2.x vs t</code> (<code>p2</code> is the name of A, which you see in the <a href="#" data-help="estilo" data-topic="element-tree">element tree</a>).</li><li>Tap <span class="hi" data-icon="play" title="Simulation"></span> Simulation and ▶ to play.</li></ol>
<h4>What you will see</h4>
<p>A goes around O, and the graph draws two shifted waves: height and horizontal position against time. When you stop, the drawing goes back to how it was.</p>
<h4>To continue</h4>
<ul><li>Rolling, gears and rack: <a href="#" data-help="simulaciones">Graphical simulations</a>.</li><li>A wheel rolling without slipping: <a href="#" data-example="cicloide-rodando">Open the cycloid example</a>.</li></ul>
</details>
<details><summary>Prepare a part for laser cutting</summary>
<p>The cut lines and the marking lines (a fold, for example) are separated by color and line type.</p>
<p><b>Example:</b> <a href="#" data-example="corte-laser">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>Draw the part: the outline, the holes and the fold line.</li><li>Select the cut lines and give them a style (for example, red and continuous) in the <a href="#" data-help="estilo" data-topic="style">Style</a> panel.</li><li>Select the fold line and give it another style (for example, blue and dashed).</li><li>In the <a href="#" data-help="archivo" data-topic="file-button">File button</a> choose <span class="hi" data-icon="export" title="Export"></span> <b>Export…</b> and then <span class="hi" data-icon="laser" title="SVG for laser cutting"></span> <b>SVG for laser cutting</b>.</li><li>Each line class (type, color and width) is assigned to <b>Cut</b>, <b>Mark</b> or <b>Skip</b>: assign Cut to the red ones and Mark to the blue one.</li></ol>
<h4>What you will see</h4>
<p>A real-scale SVG in millimeters, with two groups, "cut" and "mark". Dimensions, texts, points and fills are not included. More detail in <a href="#" data-help="archivo" data-topic="svg-cut">SVG CUT</a>.</p>
</details>
<details><summary>Make a text console</summary>
<p>A text that shows several calculated lines, like a game status or a data panel.</p>
<p><b>Example:</b> <a href="#" data-example="consola-de-texto">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>Define the variables you want to show, each in its own text: <code>$$n:3$$</code>.</li><li>In another text, define a vector of strings: <code>$$consola:["ESTADO", "Vidas: "+num2str(n), "Puntos: "+num2str(n*100)]$$</code>. Each string will be one line (see <a href="#" data-help="funcs">Functions and operators</a>).</li><li>Create a third text that is just <code>$$consola=$$</code>.</li><li>Double tap it, turn on <i>Show only the result</i> and choose a monospaced font and the font and background colors (see <a href="#" data-help="calc" data-topic="font-and-text-format">Font and text format</a>).</li></ol>
<h4>What you will see</h4>
<p>Three lines of normal text: "ESTADO", "Vidas: 3" and "Puntos: 300", on the background you chose. Change <code>n</code> and the console updates by itself.</p>
<h4>To continue</h4>
<ul><li>A vector of strings that starts and ends with three backticks is drawn as a code block.</li><li>To make the console react to what you type, see <a href="#" data-help="funcs" data-topic="data-between-drawings">Data between drawings</a>.</li></ul>
</details>
<details><summary>Remember a value between changes and play a sound</summary>
<p>A counter that is not lost when you close the drawing, and a sound that plays when something changes.</p>
<p><b>Example:</b> <a href="#" data-example="contador-y-sonido">Open the example</a>. When opened it writes the <code>contador</code> data and copies the <code>ding</code> sound to this device (if you already have a different <code>ding</code>, yours stays).</p>
<h4>Steps</h4>
<ol><li>Type <code>$$c:rfile(contador; 0)$$</code>: it reads the data "contador", or is 0 if it does not exist yet.</li><li>Type <code>$$wfile(c+1; contador)=$$</code>: it stores that value plus 1. The result is 1 and all that matters is that it runs.</li><li>Type <code>$$c=$$</code> to see the value that was read.</li><li>Open <span class="hi" data-icon="folder-open" title="Data"></span> <b>File → Data…</b>: <code>contador</code> is already there (see <a href="#" data-help="archivo" data-topic="device-data">Device data</a>).</li><li>An audio file is added with <b>Import…</b> and given a name; the example already includes one called <code>ding</code>. Type <code>$$play("ding")=$$</code> to play it (see <a href="#" data-help="funcs" data-topic="sounds">Sounds</a>).</li></ol>
<h4>What you will see</h4>
<p><code>c</code> goes up by one each time you confirm a change in the drawing, and the data survives even if you close the app. Dragging or simulating does not write the data: only confirmed changes do.</p>
<h4>To continue</h4>
<ul><li>The data is shared by all the drawings on the device: two drawings can share a value.</li><li>A name built from a variable, like <code>play(n)</code>, does not travel with the drawing.</li></ul>
</details>
<details><summary>Repeat a hole around a center</summary>
<p>Six equal holes on a flange, which all change together when you modify one.</p>
<p><b>Example:</b> <a href="#" data-example="patron-circular">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>With <span class="hi" data-icon="circle" title="Circle"></span> draw the outline of the flange and fix its center O with <span class="hi" data-icon="lock" title="Fix / release"></span> <a href="#" data-help="restricciones" data-topic="fix--release">Fix / release</a>.</li><li>Draw a small circle (the hole) and dimension its distance to O and its radius (see <a href="#" data-help="cotas" data-topic="dimension-d">Dimension (D)</a>).</li><li>Select the hole and choose <span class="hi" data-icon="array-circ" title="Circular array"></span> <a href="#" data-help="dividir" data-topic="circular-array">Circular array</a>.</li><li>Tap O as the <b>Center</b>, leave <b>Total angle</b> at 360° and type <b>Total number</b> 6.</li><li>Leave <a href="#" data-help="dividir" data-topic="linked-copies">linked copies</a> on.</li></ol>
<h4>What you will see</h4>
<p>Six holes 60° apart. Change the distance dimension or the radius of one and all six follow.</p>
<h4>To continue</h4>
<ul><li>For a row instead of a circle: <a href="#" data-help="dividir" data-topic="linear-array">Linear array</a>.</li><li>To remove the relation between copies: <a href="#" data-help="dividir" data-topic="without-linking">Without linking</a>.</li></ul>
</details>
<details><summary>Round the corners of a plate</summary>
<p>A rectangular plate with its four corners rounded, whose radius is driven from a single dimension.</p>
<p><b>Example:</b> <a href="#" data-example="placa-redondeada">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>Draw the plate with <span class="hi" data-icon="rect" title="Rectangle"></span> and dimension its length and height (see <a href="#" data-help="cotas" data-topic="dimension-d">Dimension (D)</a>). Fix one corner so it does not move.</li><li>Select the four corners (their points) and choose <span class="hi" data-icon="fillet" title="Fillet"></span> <a href="#" data-help="seleccionar" data-topic="fillet-f-and-chamfer">Fillet (F)</a>.</li><li>Type the radius, for example <code>8</code>. Each corner gets a tangent arc and its own radius dimension (R1 to R4).</li><li>To make the four equal, double tap R2, R3 and R4 and type the formula <code>R1'mm</code> (with the unit, their labels say "R8 mm").</li></ol>
<h4>What you will see</h4>
<p>Four arcs of radius 8. Change R1 and the four corners follow; change the length or the height and the plate stays rounded.</p>
<h4>To continue</h4>
<ul><li>If the radius does not fit in the corner, the app warns you and tells you the maximum.</li><li>To join with a line instead of an arc, use the chamfer (same button, <a href="#" data-help="seleccionar" data-topic="fillet-f-and-chamfer">Fillet and Chamfer</a>).</li><li>A full circle or ellipse cannot be rounded.</li></ul>
</details>
<details><summary>Draw a smooth curve through points</summary>
<p>A spline that passes through real points of the drawing and deforms when you drag them.</p>
<p><b>Example:</b> <a href="#" data-example="curva-suave">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>Choose <span class="hi" data-icon="spline" title="Spline"></span> <a href="#" data-help="dibujar" data-topic="spline-s">Spline (S)</a> and tap the points the curve must pass through.</li><li>To finish, tap the last point again (or Esc). Tapping the first one closes it.</li><li>Fix the two ends with <span class="hi" data-icon="lock" title="Fix / release"></span> <a href="#" data-help="restricciones" data-topic="fix--release">Fix / release</a> if you want them not to move.</li><li>Drag a middle point: the curve deforms and the rest of the drawing follows.</li><li>With the spline selected, open the Spline dropdown and choose <b>Close / open</b> (see <a href="#" data-help="splines" data-topic="close--open">Close / open</a>).</li></ol>
<h4>What you will see</h4>
<p>A smooth curve that passes exactly through every point. Open, it has no curvature at the ends; closed, it is smooth all the way around, with no corner at the join.</p>
<h4>To continue</h4>
<ul><li>A parallel curve at a fixed distance (the roller of a cam): <a href="#" data-help="splines" data-topic="offset">Offset</a>.</li><li>The path of a moving point, turned into a spline: <a href="#" data-help="splines" data-topic="trace-point">Trace point</a>.</li></ul>
</details>
<details><summary>Dimension in inches and see the drawing smaller</summary>
<p>Dimensions that say a unit (inches) while the drawing measures the real thing, and a dimension drawn to scale.</p>
<p><b>Example:</b> <a href="#" data-example="cotas-en-pulgadas">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>Draw the plate and fix one corner. Double tap the length dimension and type the value with its unit: <code>4'in</code> (the apostrophe joins the value and the unit). Do the same with the height: <code>2'in</code>.</li><li>Draw a long line and dimension it with <code>126'in</code>. At real size (3200.4 mm) it does not fit on a letter sheet, which leaves 165.9 mm usable with 25 mm margins.</li><li>Edit that dimension and add the scale in brackets: <code>126'in[*0.05]</code> (see <a href="#" data-help="cotas" data-topic="scaled-dimension">Scaled dimension</a>).</li><li>To change only the unit a dimension is read in, use <b>Dimension unit</b> in its window (see <a href="#" data-help="cotas" data-topic="dimension-with-unit">Dimension with unit</a>).</li></ol>
<h4>What you will see</h4>
<p>The plate says "4 in" and "2 in", and the drawing (in mm) measures 101.6 by 50.8. The long line is drawn at 1:20: it measures 160.02, fits on the sheet and its dimension still says "126 in", <u>underlined</u> to warn that it is not at real scale.</p>
<h4>To continue</h4>
<ul><li>A dimension without a unit enters formulas as a number; to add it to one with a unit, give it the unit in the formula (<code>D1'mm+D2</code>). See <a href="#" data-help="cotas" data-topic="dimensions-with-unit-in-formulas">Dimensions with unit in formulas</a>.</li><li>In a read-only dimension, the unit only changes the label.</li></ul>
</details>
<details><summary>Draw forces to scale</summary>
<p>Two forces in kN drawn with a representation scale that you change in a single place.</p>
<p><b>Example:</b> <a href="#" data-example="escala-de-fuerzas">Open the example</a>.</p>
<h4>Steps</h4>
<ol><li>In a text, define the scale as a variable: <code>$$eF:1'mm/kN$$</code> (each kN is drawn with 1 mm).</li><li>Draw a horizontal line and dimension it with the force and the scale: <code>30'kN[*eF]</code>.</li><li>Do the same with another line: <code>45'kN[*eF]</code>.</li><li>Change <code>eF</code> to <code>2'mm/kN</code>: both lines double in length.</li></ol>
<h4>What you will see</h4>
<p>The dimensions say "30 kN" and "45 kN", and the lines measure 30 and 45 mm. Unlike a reduction scale, the dimension is <b>not</b> underlined: it is at the scale you declared.</p>
<h4>To continue</h4>
<ul><li><code>eF</code> is read in the <a href="#" data-help="calc" data-topic="reading-order">reading order</a>: if you redefine it further down, the dimensions above it keep using the previous one.</li><li>Without a scale, <code>30'kN</code> would measure 30000 (in SI) and the app warns you with ⚠. See <a href="#" data-help="cotas" data-topic="scale-with-units">Scale with units</a>.</li><li>Vectors use the same scale: <a href="#" data-help="guias" data-topic="draw-a-force-polygon-with-vectors">Force polygon</a>.</li></ul>
</details>
<details><summary>Create a function library and use it in another drawing</summary>
<p>Functions you define once and reuse in any drawing, with a short prefix (the alias).</p>
<p><b>Examples:</b> <a href="#" data-example="biblioteca-geometria">the library</a> and <a href="#" data-example="usar-biblioteca">a drawing that uses it</a>. The second one carries an already inserted copy; it does not come from GitHub.</p>
<h4>Steps</h4>
<ol><li>In a new drawing, define your functions in texts: <code>$$AreaCirculo(Dext):pi*Dext^2/4$$</code> and <code>$$AreaAnillo(Dext; Dint):AreaCirculo(Dext)-AreaCirculo(Dint)$$</code>. You can leave a test, <code>$$ejemplo:AreaAnillo(50; 30)=$$</code>: examples do not travel with the library.</li><li>In <b>Settings → Library</b> check "It is a library" and fill in the card: name, <b>alias</b> (<code>GEO</code>), author and description (see <a href="#" data-help="simulaciones" data-topic="creating-a-library">Create a library</a>).</li><li>Review what is <b>public</b>: by default, the functions and scripts. What those need travels too, as private.</li><li>Choose <b>Save to GitHub</b>: it goes in the <code>MyLibrary/</code> folder with a version that goes up by itself (v1, v2…). First you have to <a href="#" data-help="archivo" data-topic="github">set up GitHub</a>.</li><li>In another drawing, choose <b><a href="#" data-help="archivo" data-topic="file-button">File</a> → Insert library…</b>, pick it and confirm the alias.</li><li>Use its names with the alias: <code>$$GEO.AreaAnillo(50; 30)=$$</code>.</li></ol>
<h4>What you will see</h4>
<p>A block <code>▸ Basic geometry (GEO) · v1</code> with a copy of the definitions, which works offline. The <code>GEO.</code> prefix is drawn in gray and the calculation gives 1256.6 for the ring and 78.54 for the circle of diameter 10.</p>
<h4>To continue</h4>
<ul><li>If you change the library and save it again, the drawings that use it show <code>⟳ v2</code>. In the block's properties, "Update" brings the new version and first warns you which names change (see <a href="#" data-help="simulaciones" data-topic="updating">Update</a>).</li><li>A library should not depend on the dimensions or measurements of its drawing: the check before saving warns you.</li><li>To type a name without remembering it, use the <code>ƒx</code> suggestions (<a href="#" data-help="calc">Text and calculation</a>).</li></ul>
</details>
<details><summary>Save, open and share your drawings</summary>
<p>Your drawings are saved as <code>.json</code> files, and you can take them to another device with GitHub.</p>
<h4>Steps</h4>
<ol><li>Open the <span class="hi" data-icon="save" title="File"></span> <a href="#" data-help="archivo" data-topic="file-button">File button</a> and choose <b>Save (.json)</b>: it asks for a name and downloads the file.</li><li>To open it, choose <b>Open…</b> and select the file.</li><li>To have it on another device and with history, set up <a href="#" data-help="archivo" data-topic="github">GitHub</a> once (repository, branch, folder and a token) and use <b>Save to GitHub</b> and <b>Open from GitHub</b>.</li><li>The data saved by <code>wfile</code> and <code>rfile</code>, and the audio files, are in <a href="#" data-help="archivo" data-topic="device-data">Device data</a>.</li></ol>
<h4>What you will see</h4>
<p>The app also remembers the last drawing in this browser, but that save is local only: save a file to have a backup.</p>
</details>
</details>`,desplegables:`<details data-ch="desplegables"><summary>Dropdown buttons</summary>
<p>Every tool group in the toolbar, with what each one contains and where each tool is explained.</p>
<details><summary>How they work</summary>
<p>Buttons with a marked corner are <b>dropdowns</b>: they show the last tool used from the group.</p>
<p>Tap the corner, tap the button again when it is already active, or press and hold it to see the others.</p>
<p>Some items in a dropdown are not tools but <b>actions</b>: they run when you tap them and do not stay active (for example, Filter, Save or Close / open the spline).</p>
<p>In the <b>Spline</b> group, the last action used also stays on the button: tapping it runs it again, and if it does not apply right now, the list opens.</p>
<p>If you cannot find a button, tap its icon in the help. The help closes, the dropdown opens and the button is highlighted (see <a href="#" data-help="empezar" data-topic="help-and-search">Help and search</a>).</p>
</details>
<details><summary>The groups at a glance</summary>
<table class="fref"><thead><tr><th>Group</th><th>Contains</th></tr></thead><tbody><tr><td><a href="#" data-help="desplegables" data-topic="select">Select</a></td><td>Select and Filter</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="line">Line</a></td><td>Line, Vector, Midpoint line and Construction line</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="circle">Circle</a></td><td>Circle, Circle through 3 points and Construction circle</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="arc">Arc</a></td><td>Arc by center and ends, Arc by 3 points and the two construction ones</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="ellipse">Ellipse</a></td><td>Ellipse and Partial ellipse</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="rectangle">Rectangle</a></td><td>Rectangle by diagonal and Center rectangle</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="spline-and-paths">Spline and paths</a></td><td>Spline, traces of a point, close or open and offset</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="fillet-and-chamfer">Fillet and chamfer</a></td><td>Fillet and Chamfer</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="copy-and-paste">Copy and paste</a></td><td>Copy and Paste</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="actuators-and-simulation">Actuators and simulation</a></td><td>MR actuator, ML actuator, Graph and Simulation</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="file">File</a></td><td>Save, open, GitHub, insert, data and export</td></tr><tr><td><a href="#" data-help="desplegables" data-topic="3d">3D</a></td><td>3D window and Extrusion</td></tr></tbody></table>
</details>
<details><summary>Select</summary>
<ul><li><span class="hi" data-icon="select" title="Select"></span> <b>Select and drag (V)</b>: see <a href="#" data-help="seleccionar" data-topic="select-v">Select (V)</a>.</li><li><span class="hi" data-icon="filter" title="Filter"></span> <b>Filter the selection…</b>: chooses what can be selected. It is an action. See <a href="#" data-help="seleccionar" data-topic="filter">Filter</a>.</li></ul>
</details>
<details><summary>Line</summary>
<ul><li><span class="hi" data-icon="line" title="Line"></span> <b>Line (L)</b>: see <a href="#" data-help="dibujar" data-topic="line-l">Line (L)</a>.</li><li><span class="hi" data-icon="vector" title="Vector"></span> <b>Vector (W)</b>: a line with an arrowhead and a magnitude. With a line selected, it turns it into a vector. See <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a>.</li><li><span class="hi" data-icon="mline" title="Midpoint line"></span> <b>Midpoint line (M)</b>: see <a href="#" data-help="dibujar" data-topic="midpoint-line-m">Midpoint line (M)</a>.</li><li><span class="hi" data-icon="cline" title="Construction line"></span> <b>Construction line (K)</b>: see <a href="#" data-help="dibujar" data-topic="construction-line-k">Construction line (K)</a>.</li></ul>
</details>
<details><summary>Circle</summary>
<ul><li><span class="hi" data-icon="circle" title="Circle"></span> <b>Circle (C)</b>: see <a href="#" data-help="dibujar" data-topic="circle-c">Circle (C)</a>.</li><li><span class="hi" data-icon="circle3" title="Circle through 3 points"></span> <b>Circle through 3 points</b>: see <a href="#" data-help="dibujar" data-topic="circle-through-3-points">Circle through 3 points</a>.</li><li><span class="hi" data-icon="ccircle" title="Construction circle"></span> <b>Construction circle</b>: see <a href="#" data-help="dibujar" data-topic="construction-circle-and-arcs">Construction circle and arcs</a>.</li></ul>
</details>
<details><summary>Arc</summary>
<ul><li><span class="hi" data-icon="arc-c" title="Arc by center and ends"></span> <b>Arc by center and ends (R)</b>: see <a href="#" data-help="dibujar" data-topic="arc-by-center-and-ends-r">Arc by center and ends (R)</a>.</li><li><span class="hi" data-icon="arc-3" title="Arc by 3 points"></span> <b>Arc by 3 points (A)</b>: see <a href="#" data-help="dibujar" data-topic="arc-by-3-points-a">Arc by 3 points (A)</a>.</li><li><span class="hi" data-icon="carcc" title="Construction arc by center and ends"></span> <b>Construction arc by center and ends</b> and <span class="hi" data-icon="carc3" title="Construction arc by 3 points"></span> <b>Construction arc by 3 points</b>: see <a href="#" data-help="dibujar" data-topic="construction-circle-and-arcs">Construction circle and arcs</a>.</li></ul>
</details>
<details><summary>Ellipse</summary>
<ul><li><span class="hi" data-icon="ellipse" title="Ellipse"></span> <b>Ellipse: center and two axes (O)</b>: see <a href="#" data-help="dibujar" data-topic="ellipse-o">Ellipse (O)</a>.</li><li><span class="hi" data-icon="earc" title="Partial ellipse"></span> <b>Partial ellipse (elliptical arc)</b>: see <a href="#" data-help="dibujar" data-topic="partial-ellipse">Partial ellipse</a>.</li></ul>
</details>
<details><summary>Rectangle</summary>
<ul><li><span class="hi" data-icon="rect" title="Rectangle"></span> <b>Rectangle by diagonal (B)</b>: see <a href="#" data-help="dibujar" data-topic="rectangle-b">Rectangle (B)</a>.</li><li><span class="hi" data-icon="rect-c" title="Center rectangle"></span> <b>Center rectangle</b>: see <a href="#" data-help="dibujar" data-topic="center-rectangle">Center rectangle</a>.</li></ul>
</details>
<details><summary>Spline and paths</summary>
<ul><li><span class="hi" data-icon="spline" title="Spline"></span> <b>Spline through points (S)</b>: see <a href="#" data-help="dibujar" data-topic="spline-s">Spline (S)</a>.</li><li><span class="hi" data-icon="trace" title="Trace point"></span> <b>Trace point (turn on or remove)</b>: see <a href="#" data-help="splines" data-topic="trace-point">Trace point</a>.</li><li><span class="hi" data-icon="trash" title="Clear trace"></span> <b>Clear trace</b>: see <a href="#" data-help="splines" data-topic="spline-button">Spline button</a>.</li><li><span class="hi" data-icon="mark-reset" title="Reset marks"></span> <b>Reset marks</b>: see <a href="#" data-help="restricciones" data-topic="reset-marks">Reset marks</a>.</li><li><span class="hi" data-icon="spline" title="Trace to spline"></span> <b>Trace to spline…</b>: turns a trace into a spline. See <a href="#" data-help="splines" data-topic="trace-point">Trace point</a>.</li><li><span class="hi" data-icon="spline-closed" title="Close or open the spline"></span> <b>Close or open the spline</b>: see <a href="#" data-help="splines" data-topic="close--open">Close / open</a>.</li><li><span class="hi" data-icon="offset" title="Offset"></span> <b>Offset…</b>: see <a href="#" data-help="splines" data-topic="offset">Offset</a>.</li></ul>
</details>
<details><summary>Fillet and chamfer</summary>
<ul><li><span class="hi" data-icon="fillet" title="Fillet"></span> <b>Fillet (F)</b>: tap a corner, or two elements, and type the radius.</li><li><span class="hi" data-icon="chamfer" title="Chamfer"></span> <b>Chamfer</b>: tap a corner and type the distance.</li></ul>
<p>Both are explained in <a href="#" data-help="seleccionar" data-topic="fillet-f-and-chamfer">Fillet (F) and Chamfer</a>.</p>
</details>
<details><summary>Copy and paste</summary>
<ul><li><span class="hi" data-icon="copy" title="Copy"></span> <b>Copy the selection (Ctrl+C)</b>. It is an action.</li><li><span class="hi" data-icon="paste" title="Paste"></span> <b>Paste (Ctrl+V)</b>: tap the point where the center of what you copied goes.</li><li><span class="hi" data-icon="copy-uni" title="Copy readable"></span> <b>Copy as readable text</b>: copies the selected texts, with their results, to the clipboard with common symbols (x⁵ − 10x³ + 15x, √2, ≤). It is useful for pasting them into an email or a post. It is an action.</li><li><span class="hi" data-icon="copy-tex" title="Copy LaTeX"></span> <b>Copy as LaTeX</b>: copies the same, in LaTeX ($x^{5} - 10x^{3} + 15x$). It is useful for Overleaf, GitHub or forums with formulas.</li><li><span class="hi" data-icon="copy-acad" title="Copy A-CAD"></span> <b>Copy in A-CAD notation</b>: copies the same, as written in A-CAD (x^5-10*x^3+15*x). It is useful for pasting it into another drawing.</li></ul>
<p>See <a href="#" data-help="seleccionar" data-topic="copy--paste">Copy / Paste</a>.</p>
</details>
<details><summary>Actuators and simulation</summary>
<ul><li><span class="hi" data-icon="act-r" title="Rotary actuator"></span> <b>MR actuator</b>: see <a href="#" data-help="simulaciones" data-topic="mr-rotary">MR (rotary)</a>.</li><li><span class="hi" data-icon="act-l" title="Linear actuator"></span> <b>ML actuator</b>: see <a href="#" data-help="simulaciones" data-topic="ml-linear">ML (linear)</a>.</li><li><span class="hi" data-icon="graph" title="Graph"></span> <b>Graph</b>: see <a href="#" data-help="simulaciones" data-topic="graphs">Graphs</a>.</li><li><span class="hi" data-icon="table" title="Table"></span> <b>Table</b>: tap where its top-left corner goes and type the data expression (for example <code>calendar(2026)</code>); the header, the label columns and the footer are separate, optional entries. A cell that holds a matrix is drawn as a sub-table with its cell's style.</li><li><span class="hi" data-icon="play" title="Simulation"></span> <b>Simulation</b>: see <a href="#" data-help="simulaciones" data-topic="simulation">Simulation</a>.</li></ul>
</details>
<details><summary>File</summary>
<p>The <b>File</b> button only opens the dropdown: it does not run anything by itself. Everything in it is an action.</p>
<p>The dropdown is arranged in sections:</p>
<ul><li><span class="hi" data-icon="file-plus" title="New drawing"></span> <b>New drawing</b>, <span class="hi" data-icon="folder-open" title="Open"></span> <b>Open…</b> and <span class="hi" data-icon="save" title="Save"></span> <b>Save (.acad)</b>: see <a href="#" data-help="archivo" data-topic="save--open">Save / Open</a>.</li><li><b>GitHub</b>: <span class="hi" data-icon="gh-open" title="Open from GitHub"></span> <b>Open from GitHub…</b>, <span class="hi" data-icon="gh-save" title="Save to GitHub"></span> <b>Save to GitHub…</b> and <span class="hi" data-icon="props" title="Set up GitHub"></span> <b>Set up GitHub…</b>: see <a href="#" data-help="archivo" data-topic="github">GitHub</a>.</li><li><b>Insert</b>: <span class="hi" data-icon="image-plus" title="Insert image"></span> <b>Insert image…</b> (see <a href="#" data-help="seleccionar" data-topic="images">Images</a>) and <span class="hi" data-icon="library" title="Insert library"></span> <b>Insert library…</b> (see <a href="#" data-help="simulaciones" data-topic="libraries">Libraries</a>).</li><li><span class="hi" data-icon="database" title="Data"></span> <b>Data…</b>: see <a href="#" data-help="archivo" data-topic="device-data">Device data</a>.</li><li><span class="hi" data-icon="export" title="Export"></span> <b>Export…</b>: opens a box with these formats: <span class="hi" data-icon="pdf" title="PDF"></span> PDF, <span class="hi" data-icon="png" title="PNG"></span> PNG, <span class="hi" data-icon="svg" title="SVG"></span> SVG, <span class="hi" data-icon="laser" title="SVG for laser cutting"></span> SVG for laser cutting, <span class="hi" data-icon="dxf" title="DXF"></span> DXF and <span class="hi" data-icon="onelab" title="ONELAB"></span> ONELAB. See <a href="#" data-help="archivo" data-topic="export">Export</a>.</li></ul>
</details>
<details><summary>3D</summary>
<ul><li><span class="hi" data-icon="win3d" title="3D window"></span> <b>3D window</b>: tap where its top-left corner goes. Then tap one of its three planes to draw on it. See <a href="#" data-help="simulaciones" data-topic="3d-window">3D window</a>.</li><li><span class="hi" data-icon="extrude" title="Extrusion"></span> <b>Extrusion…</b>: gives height to the profiles you tap in a sketch of the 3D window. With a fill it makes a solid and with lines, a surface. It is an action. See <a href="#" data-help="simulaciones" data-topic="extrusion">Extrusion</a>.</li><li><span class="hi" data-icon="revolve" title="Revolution"></span> <b>Revolution…</b>: revolves the profiles you tap about a line or an axis of the sketch. It is an action. See <a href="#" data-help="simulaciones" data-topic="revolution">Revolution</a>.</li><li><span class="hi" data-icon="surface3d" title="3D fill"></span> <b>3D fill…</b>: makes a surface, flat or warped, in a closed outline that can go through several sketches. It is an action. See <a href="#" data-help="simulaciones" data-topic="3d-fill">3D fill</a>.</li><li><span class="hi" data-icon="split3d" title="Split 3D"></span> <b>Split 3D…</b>: splits a part or a surface with the lines of a sketch, without removing anything. It is an action. See <a href="#" data-help="simulaciones" data-topic="split-a-part">Split a part</a>.</li><li><span class="hi" data-icon="trim3d" title="Trim 3D"></span> <b>Trim 3D…</b>: removes the leftover pieces of surfaces that cross or of a split part. It is an action. See <a href="#" data-help="simulaciones" data-topic="trim-surfaces">Trim surfaces</a>.</li><li><span class="hi" data-icon="merge3d" title="Merge faces"></span> <b>Merge faces…</b>: makes one out of several neighbouring faces on the same surface. It is an action. See <a href="#" data-help="simulaciones" data-topic="merge-faces">Merge faces</a>.</li><li><span class="hi" data-icon="solid3d" title="Create solid"></span> <b>Create solid…</b>: closes a volume with surfaces you already made and shows the open borders in red. It is an action. See <a href="#" data-help="simulaciones" data-topic="create-a-solid-from-surfaces">Create a solid from surfaces</a>.</li><li><span class="hi" data-icon="fillet3d" title="3D fillet"></span> <b>3D fillet…</b>: rounds the edges you tap in the 3D window. It is an action. See <a href="#" data-help="simulaciones" data-topic="fillets-and-chamfers">Fillets and chamfers</a>.</li><li><span class="hi" data-icon="chamfer3d" title="3D chamfer"></span> <b>3D chamfer…</b>: bevels the edges you tap in the 3D window. It is an action. See <a href="#" data-help="simulaciones" data-topic="fillets-and-chamfers">Fillets and chamfers</a>.</li></ul>
</details>
</details>`,dibujar:`<details data-ch="dibujar"><summary>Drawing</summary>
<p>Basic tools that create geometry (points, lines, circles, arcs, ellipses, splines, rectangles and polygons) and the drawing aids: the soft lock and the intersection magnet.</p>
<details><summary>Dropdown buttons</summary>
<p>Buttons with a marked corner at the bottom right are <b>dropdowns</b>: they show the last tool used from the group. All the groups, with what each one contains, are gathered in <a href="#" data-help="desplegables">Dropdown buttons</a>.</p>
</details>
<details><summary>Point (P)</summary>
<p><span class="hi" data-icon="point" title="Point"></span> <b>Point (P)</b>: lets you create a point in the drawing space; if you place it on a line, an arc or a circle, it is constrained to it.</p>
</details>
<details><summary>Line (L)</summary>
<p><span class="hi" data-icon="line" title="Line"></span> <b>Line (L)</b>: to create it, tap the start and the end (in a chain) or drag a segment.</p>
<p>Esc or <a href="#" data-help="seleccionar" data-topic="select-v">Select</a> ends it.</p>
</details>
<details><summary>Vector (W)</summary>
<p><span class="hi" data-icon="vector" title="Vector"></span> <b>Vector (W)</b> (in the <a href="#" data-help="desplegables" data-topic="line">Line dropdown</a>): drawn like a line, but it has an <b>arrowhead at the end point</b> (the tail is the start) and its <b>magnitude</b> written as text at the midpoint.</p>
<h4>Magnitude text</h4>
<p><b>Position.</b> The default insertion point is the middle of the top side of the box, so it stays centered, and by default it is <b>aligned with the line</b> of the vector: it turns with it and reads from left to right.</p>
<p><b>Normal text.</b> The magnitude text is a normal text: it can be moved, resized or given another font, or you can release the alignment (Text → Release).</p>
<h4>Magnitude</h4>
<p><b>Named dimension.</b> The magnitude is a named dimension (D1, D2...), read-only at first, so you can use it in formulas and texts.</p>
<p><b>Changing it.</b> To change it, <b>double-tap the vector</b>. Its properties include:</p>
<ul><li><b>Magnitude</b>: a value or a formula with other dimensions, such as <code>2*D1</code>; typing it fixes the length.</li><li><b>Fixed magnitude</b>: clear it to go back to measuring only.</li><li><b>Name</b>.</li></ul>
<h4>Unit and scale</h4>
<p><b>Unit and scale.</b> The vector's properties also have <b>Unit</b> and <b>Scale</b>. For example, with Magnitude 30, Unit kN and Scale <code>1'mm/kN</code> (or a text variable, <code>eF</code>), the vector measures 30 mm and its text says "30 kN". In formulas and texts, the magnitude is worth 30 kN.</p>
<p><b>Magnitude not fixed.</b> If the magnitude is not fixed, the unit and the scale say how much the vector's measured length is worth: the resultant of a force polygon is read from the drawing in kN (see <a href="#" data-help="cotas" data-topic="dimension-with-unit">Dimension with unit</a>).</p>
<h4>Converting between line and vector</h4>
<p><b>Line to vector.</b> With a line selected, and one of its ends (it will be the <b>head</b>; if you choose none, the head is the end), choose Vector in the dropdown and the line becomes a vector. It is the same gesture as for the <a href="#" data-help="dibujar" data-topic="head-and-tail">leader and the linear actuator</a>.</p>
<p><b>Vector to line.</b> With a vector selected, choose Line and it stops being one (the arrow, the text and the dimension are removed).</p>
<h4>Deleting, copying and exporting</h4>
<p><b>Deleting and copying.</b> Deleting the vector also deletes its text; copies and arrays copy it with its own text and its own magnitude.</p>
<p><b>Exporting.</b> The arrow appears in the SVG and the DXF (not in the laser-cut SVG, which treats it as a line).</p>
</details>
<details><summary>Head and tail</summary>
<p>The <b>vector</b>, the <b>leader</b> and the <b>linear actuator</b> are defined the same way: you choose <b>a line and one of its ends</b>, and that end is the <b>head</b> (where the arrow tip goes); the other end is the tail.</p>
<ul><li><span class="hi" data-icon="vector" title="Vector"></span> <b>Vector</b>: the line becomes a vector (see <a href="#" data-help="dibujar" data-topic="vector-w">Vector (W)</a>).</li><li><b>Leader</b>: the arrow goes at the chosen end (see <a href="#" data-help="cotas" data-topic="leaders">Leaders</a>).</li><li><span class="hi" data-icon="act-l" title="Linear actuator"></span> <b>Linear actuator (ML)</b>: the displacement is measured from the tail to the head; it can also be defined with two points, the tail and the head (see <a href="#" data-help="simulaciones" data-topic="actuators">Actuators</a>).</li></ul>
<p>The text of each one (the vector magnitude, the leader label and the actuator name) goes, by default, at the <b>midpoint</b> of the line; afterwards you can change it in its properties.</p>
<p>You can choose the line and the end in any order, or select them before choosing the tool.</p>
</details>
<details><summary>Midpoint line (M)</summary>
<p><span class="hi" data-icon="mline" title="Midpoint line"></span> <b>Midpoint line (M)</b> (in the <a href="#" data-help="desplegables" data-topic="line">Line dropdown</a>): tap the start point, which will be the <i>midpoint</i>, and then an end (or drag); the line extends equally to the other side.</p>
<p>It gets a <a href="#" data-help="restricciones" data-topic="midpoint">midpoint</a> (M) constraint and the soft lock works as it does for lines.</p>
</details>
<details><summary>Construction line (K)</summary>
<p><span class="hi" data-icon="cline" title="Construction line"></span> <b>Construction line (K)</b> (in the <a href="#" data-help="desplegables" data-topic="line">Line dropdown</a>): it is gray (#C3C3C3) with "thin" weight. It has a continuous stroke in the middle and a point at each end, separated by a gap. The points look like those of the "dash-dot" type.</p>
<p>It is drawn like a normal line, with soft lock.</p>
<p>It does not appear in the laser-cut SVG unless you change its class to Cut or Mark.</p>
</details>
<details><summary>Circle (C)</summary>
<p><span class="hi" data-icon="circle" title="Circle"></span> <b>Circle (C)</b>: center and a point on the edge.</p>
</details>
<details><summary>Circle through 3 points</summary>
<p><span class="hi" data-icon="circle3" title="Circle through 3 points"></span> <b>Circle through 3 points</b> (in the <a href="#" data-help="desplegables" data-topic="circle">Circle dropdown</a>): tap 3 non-collinear points; the points end up on the circumference.</p>
</details>
<details><summary>Ellipse (O)</summary>
<p><span class="hi" data-icon="ellipse" title="Ellipse"></span> <b>Ellipse (O)</b>: tap the center. Then tap (or drag to) the end of the first axis. Finally, tap a point of the second axis: the ellipse passes through the projection of that point onto the perpendicular to the first axis.</p>
<p>You can also drag from the center to the end of the first axis.</p>
<ul><li>An ellipse does not support intersections.</li></ul>
</details>
<details><summary>Partial ellipse</summary>
<p><span class="hi" data-icon="earc" title="Partial ellipse"></span> <b>Partial ellipse</b> (in the <a href="#" data-help="desplegables" data-topic="ellipse">Ellipse dropdown</a>): creates an elliptical arc.</p>
<p><b>First steps.</b> The first three steps are those of the ellipse (center, end of the first axis and point of the second axis); a dotted reference ellipse remains.</p>
<p><b>Section.</b> Then <i>drag over it</i> from where the section starts to where it ends: the section follows the direction of your movement (↻ or ↺). You can also tap the start and then the end (with two taps the short section is taken).</p>
<p><b>Ends.</b> The ends are points that slide over the ellipse.</p>
</details>
<details><summary>Arc by center and ends (R)</summary>
<p><span class="hi" data-icon="arc-c" title="Arc by center and ends"></span> <b>Arc by center and ends (R)</b>: center, start and end.</p>
<p><b>Direction.</b> It comes from <i>where you move</i>: after tapping the start, move the cursor (or drag with your finger or the pencil) to the side you want and release at the end; the preview shows ↻ (clockwise) or ↺ (counterclockwise).</p>
<p><b>Short arc.</b> With a direct tap at the end, the short arc is created.</p>
</details>
<details><summary>Construction circle and arcs</summary>
<p><span class="hi" data-icon="ccircle" title="Construction circle"></span> <b>Construction circle and arcs</b> (in the <a href="#" data-help="desplegables">Circle and Arc dropdowns</a>): they use the color and weight of the construction line.</p>
<p>The circle looks "dash-dot"; the arcs have a point at each end.</p>
<p>You can also <i>convert</i> any element to construction: choose it and change its type to "Construction" in the <a href="#" data-help="estilo" data-topic="style">Style panel</a>. The element takes the color and weight of the construction line.</p>
</details>
<details><summary>Arc by 3 points (A)</summary>
<p><span class="hi" data-icon="arc-3" title="Arc by 3 points"></span> <b>Arc by 3 points (A)</b> (in the <a href="#" data-help="desplegables" data-topic="arc">Arc dropdown</a>): start, intermediate point and end.</p>
</details>
<details><summary>Spline (S)</summary>
<p><span class="hi" data-icon="spline" title="Spline"></span> <b>Spline (S)</b>: tap the points the curve passes through.</p>
<p>Tapping the last one again (or Esc) ends it, tapping the first one closes it.</p>
</details>
<details><summary>Rectangle (B)</summary>
<p><span class="hi" data-icon="rect" title="Rectangle"></span> <b>Rectangle (B)</b>: tap (or drag between) two opposite corners.</p>
<p>It gets horizontal and vertical constraints, so it stays a rectangle when you move a corner.</p>
</details>
<details><summary>Center rectangle</summary>
<p><span class="hi" data-icon="rect-c" title="Center rectangle"></span> <b>Center rectangle</b> (in the <a href="#" data-help="desplegables" data-topic="rectangle">Rectangle dropdown</a>): tap the center and a corner (or drag from the center to the corner).</p>
<p>The center is the midpoint of the diagonal.</p>
</details>
<details><summary>Polygon (G)</summary>
<p><span class="hi" data-icon="polygon" title="Polygon"></span> <b>Polygon (G)</b>: tap the center and the radius; then choose the number of sides (3 to 64) and whether it is <i>inscribed</i> (the radius reaches a vertex) or <i>circumscribed</i> (the radius reaches the middle of a side).</p>
<p><b>Orientation.</b> The angle of the radius with the horizontal gives the orientation, with the same soft locks as lines.</p>
<p><b>Regularity.</b> It stays regular when you move a vertex (vertices equidistant from the center and equal sides, hidden constraints).</p>
</details>
<details><summary>Intersection</summary>
<p><span class="hi" data-icon="intersect" title="Intersection"></span> <b>Intersection</b>: it no longer has a button in the toolbar; it is still available in the panel (select 2 elements and press Intersection) and with the I key.</p>
</details>
<details><summary>Soft lock and intersection magnet when drawing lines</summary>
<p><span class="hi" data-icon="soft-lock" title="Soft lock"></span> <b>Soft lock</b>: when drawing a line, if the cursor is near a significant direction, the line snaps to it and a dotted guide appears with a label.</p>
<h4>Horizontal, vertical and 45°</h4>
<p><b>Horizontal, vertical and 45°</b> (every 45°; the step can be changed in the <a href="#" data-help="estilo" data-topic="view">View panel</a>, for example to 15°): the label shows H, V or the angle.</p>
<p>H and V add their constraint; the other angles add none.</p>
<h4>Near an existing line</h4>
<p><b>Near an existing line</b> (within about 36 px of the cursor): <b>parallel (∥)</b> or <b>perpendicular (⟂)</b> to it, with the corresponding constraint.</p>
<p>If the locked direction crosses a line, an arc or a circle near the cursor, the new line <b>ends at that crossing</b>, on that element (the perpendicular ends at the foot of the perpendicular).</p>
<h4>Near an arc or circle</h4>
<p>The line becomes <b>tangent (T)</b>, with the end on the curve. It also becomes tangent if you start on a curve.</p>
<ul><li>If you start on a line or at its end, it also gives parallel and perpendicular to it.</li></ul>
<h4>Automatic constraints</h4>
<p>If the line ends up horizontal, vertical, perpendicular, parallel or tangent because you accepted the lock, the corresponding constraint is created with the elements involved (the end that falls on a line or curve stays on it).</p>
<p>45° and the other intermediate angles add no constraint.</p>
<ul><li>An <b>existing point</b>, an <b>intersection</b> or the <b>midpoint of a line</b> (marked with an M) near the cursor take priority over the lock. The midpoint creates the point with a hidden midpoint constraint, so it stays in the middle if the line changes. It is not offered on lines that are very short on screen.</li></ul>
<h4>Intersection magnet</h4>
<p><span class="hi" data-icon="magnet" title="Magnet"></span> <b>Intersection magnet</b>: if the start or the end of the line is near the intersection of two elements (lines, arcs, circles or splines), the line starts or ends there (∩) and the point stays on both.</p>
<p>With the cursor, you have to stay close for a few milliseconds (80 by default, configurable in View; 0 = instantly). A tap or the start of a drag takes it instantly.</p>
<p>If the constraint conflicts with the existing ones, it is removed and the line is left as is.</p>
<p>The lock is turned off with <i>Soft lock</i> in the View panel.</p>
</details>
</details>`,seleccionar:`<details data-ch="seleccionar"><summary>Selecting and editing</summary>
<p>Learn to select (by tap, box or filter), to view and change an element's properties, and to use the tools that modify what you drew: copy, trim, extend, fillet and chamfer.</p>
<details><summary>Select (V)</summary>
<p><span class="hi" data-icon="select" title="Select"></span> <b>Select (V)</b> selects and drags points, lines or the edge of a circle. The mechanism moves according to the constraints.</p>
<p><b>Selection box.</b> Drag from an empty spot to select with a box. A box drawn from left to right takes what ends up entirely inside. A box drawn from right to left also takes what it touches.</p>
<p><b>Graphs.</b> <b>Graphs</b> are part of the selection. A single one behaves as if you tapped it. Several, or one together with other elements, are highlighted, deleted and moved along with them.</p>
<h4>Several elements selected</h4>
<p>With <b>several elements selected</b>, dragging any one of them moves all of them together. Their free points move (endpoints, centers, control points and the insertion point of texts).</p>
<p><b>What does not move.</b> Fixed points and reference marks stay where they are. The constraints still hold, so whatever is tied to something fixed adjusts instead of moving as a whole.</p>
<p><b>A single element.</b> With a single element selected, dragging works as usual (the edge of a circle changes its radius).</p>
</details>
<details><summary>Filter</summary>
<p><span class="hi" data-icon="filter" title="Filter"></span> <b>Filter</b> (in the Select <a href="#" data-help="desplegables" data-topic="select">dropdown</a>) chooses what can be selected.</p>
<ul><li><b>By entity:</b> points, lines, circles, arcs, ellipses, splines, texts, fills, dimensions.</li><li><b>By line type:</b> if you check <b>no</b> line type, nothing is filtered by type. So you can keep only lines, or only dimensions, without picking a type. If you check <b>no entity</b> and choose a line type, the lines, circles, arcs, ellipses and splines of that type are taken.</li></ul>
<p><b>Scope.</b> It applies to tapping and to the selection box. With an active filter that lets dimensions and constraints through, the box also takes them (by their label). With no filter, the box still takes only elements.</p>
<p><b>Indicator.</b> A red dot on the button shows that a filter is active.</p>
</details>
<details><summary>Box selection</summary>
<p>With the Select tool, drag from an empty spot.</p>
<ul><li><b>From left to right</b> (blue box, solid line): the elements that end up <b>completely inside</b> are selected.</li><li><b>From right to left</b> (orange box, dashed line): the ones the box <b>touches</b> are selected too.</li></ul>
<p><b>Shift.</b> With Shift it adds to the selection.</p>
<p><b>Scope.</b> It reaches points, lines, circles, arcs, splines and texts (a text by its insertion point).</p>
<p><b>With a finger.</b> With a finger, turn on <i>Finger draws</i>. Otherwise the finger pans the canvas.</p>
</details>
<details><summary>Overlapping elements</summary>
<p><b>Overlapping elements</b> (Select tool) is for when several elements share a spot or sit almost on top of each other (coincident points, centers of concentric circles or arcs, collinear lines).</p>
<h4>Opening the list</h4>
<p><b>Tap and hold</b> on them for about 0.7 s. A floating window opens with a list of all the elements near the tap, from the nearest to the farthest. Check the ones you want: they are highlighted in orange in the drawing so you can identify them.</p>
<h4>Window buttons</h4>
<ul><li><b>Confirm:</b> leaves the checked elements selected (anything you already had selected outside that list is kept).</li><li><b>Cancel</b> (or Esc): closes without changing anything.</li><li><b>All</b> / <b>None:</b> check or uncheck the whole list.</li><li><b>Properties</b> (active when only one element is checked): leaves the element selected and opens its properties window without closing the list. It is the way to edit it without an extra tap undoing the selection.</li></ul>
<h4>Details</h4>
<p><b>Moving the window.</b> Drag its title bar to clear the work area. The window stays where you leave it.</p>
<p><b>A single element.</b> With a single element under your finger, the window does not appear: the usual magnifier follows.</p>
<p><b>Filter.</b> The list respects the selection filter.</p>
</details>
<details><summary>Properties</summary>
<p><b>Properties:</b> <b>double-tap</b> a point, line, circle, arc, ellipse, spline, text or fill and its properties window opens. On a dimension, the double tap still edits its value.</p>
<h4>What it shows depending on the element</h4>
<ul><li><b>Any element:</b> <b>layer</b>, <b>color</b>, <b>line type</b>, <b>width</b> and <b>pattern scale</b>. A <b>point</b>, a <b>line</b>, a <b>circle</b>, an <b>arc</b>, an <b>ellipse</b>, a <b>spline</b>, a <b>group</b>, a <b>contour</b> and a <b>fill</b> also have a <b>Name</b>, to call them in formulas (<code>eje.L</code>, <code>rueda.r</code>).</li><li><b>Text:</b> all its options: the content, the <b>font color</b> or <b>background color</b>, the <b>font</b>, the <b>height</b>, the angle, <b>align with</b> a line, <b>readable</b> and the <b>insertion point</b>. The two colors use the same swatches, and two radio buttons choose which one you change. If more texts are selected, the change applies to all of them.</li><li><b>Point:</b> its <b>color</b>, its <b>name</b> (to call it in formulas: <code>ini.x</code>, <code>p_(fin).y</code>; see <a href="#" data-help="calc">Properties with "."</a>), its X and Y coordinates, whether it is fixed and its <b><a href="#" data-help="restricciones" data-topic="reference-mark">reference mark</a></b>.</li><li><b><a href="#" data-help="dibujar" data-topic="vector-w">Vector</a>:</b> its <b>magnitude</b> (a value or a formula; typing it fixes it), whether it is fixed or read-only, and its name.</li></ul>
<h4>Constraints and dimensions</h4>
<p>The window also lists the element's <b>constraints and dimensions</b>, each with <b>Remove</b>. It also offers the ones that can be added to that element alone:</p>
<ul><li><b>Line:</b> horizontal, vertical, length and fix.</li><li><b>Circle:</b> diameter and fix.</li><li><b>Arc:</b> radius.</li></ul>
<p>Changes apply immediately and can be undone.</p>
</details>
<details><summary>Delete (Del)</summary>
<p>Deletes the selection. When you delete a line, circle, arc, ellipse or spline, <b>its points that nothing else uses</b> go too: no other element, no text, no relation or dimension. It makes no difference whether "Points" is visible or not. What a script generates is not deleted by hand.</p>
</details>
<details><summary>Copy / Paste</summary>
<p><span class="hi" data-icon="copy" title="Copy"></span> <span class="hi" data-icon="paste" title="Paste"></span> <b>Copy / Paste</b> (in the <a href="#" data-help="desplegables" data-topic="copy-and-paste">dropdown</a>; Ctrl+C and Ctrl+V): the button shows Copy. After copying, it switches to showing Paste. To copy again, use Ctrl+C or the dropdown.</p>
<p><b>Copy</b> stores the selection with its internal constraints.</p>
<p><b>Paste</b> asks for a point and places the center of the box that encloses what you copied at that point (you see the box as you move). You can paste several times. Esc or Select ends it.</p>
<p><b>Retention.</b> What you copied is kept even if you delete the original, but it is lost when you close the app.</p>
<p><b>Names.</b> A copy is a new object: it does not inherit the original's name, because a name calls a single object. The copy is seen by its id, and you give it the name you need.</p>
</details>
<details><summary>Trim (X)</summary>
<p><span class="hi" data-icon="trim" title="Trim"></span> <b>Trim (X)</b>: press and hold, then drag over the sections you want to remove (between crossings with other elements).</p>
<p><b>One section.</b> A tap trims one section. Only that section is removed: the rest of the element is not split at the other crossings. If there are no crossings, it deletes the whole element.</p>
<h4>Ellipses and splines</h4>
<p>It also trims <b>ellipses</b> and <b>splines</b>:</p>
<ul><li><b>Full ellipse:</b> it needs 2 crossings and becomes an elliptical arc.</li><li><b>Elliptical arc:</b> it is shortened or split into two arcs that share center and axes.</li><li><b>Spline:</b> each piece is a new spline. It passes through the cut, through the original points and through extra points taken from the curve to keep the shape. It is a very close approximation, not an exact one.</li></ul>
</details>
<details><summary>Extend (E)</summary>
<p><span class="hi" data-icon="extend" title="Extend"></span> <b>Extend (E)</b>: tap a segment or arc near the end you want to lengthen. It reaches the first element it finds, including ellipses, elliptical arcs and splines.</p>
<p><b>Open spline.</b> An open spline can also be extended. It is lengthened in a straight line, in the direction of its tangent at that end, and the new end point lands on the element it finds. A spline with relations is not extended.</p>
<p><b>Extending again.</b> When you extend again, the same end moves on to the next crossing. It leaves no points at the previous crossings.</p>
</details>
<details><summary>Fillet (F) and Chamfer</summary>
<p><span class="hi" data-icon="fillet" title="Fillet"></span> <span class="hi" data-icon="chamfer" title="Chamfer"></span> <b>Fillet (F) and Chamfer</b> (button after <a href="#" data-help="dibujar" data-topic="polygon-g">Polygon</a>; tap again or press and hold to choose) joins <b>two drawn elements</b> with a tangent arc (fillet) or with a line (chamfer).</p>
<p><b>What can be joined.</b> Segments, arcs and elliptical arcs, in any combination. Construction lines do not count.</p>
<h4>Three ways to choose them</h4>
<ol><li>Tap the point of a <b>corner</b> (where two elements end, or two points joined by a coincidence constraint) and type the <b>radius</b> or the chamfer <b>distance</b>.</li><li>Tap one element and then the other, <b>on the side you want to keep</b>, even if they do not meet at a corner. If they cross or do not even touch, the fillet lengthens or trims each one up to its tangent point. The chamfer needs them to intersect, either themselves or their extensions.</li><li><b>Select before choosing the tool</b> one or several corner points (the same value for all of them, for example the four of a rectangle), or exactly two elements (the part toward the end farthest from the vertex is kept).</li></ol>
<h4>The value</h4>
<p>The value can be a formula (<code>R1/2</code>, <code>m*0.3</code>). Of the possible solutions, the arc smaller than a half turn and closest to the vertex wins. The order in which you choose the elements makes no difference.</p>
<h4>Dimensions that remain</h4>
<ul><li><b>Fillet:</b> it is an arc with its <b>radius dimension</b>. The dimension is editable: changing it moves the arc. In the arc's properties, the <b>Radius</b> button edits that same dimension.</li><li><b>Chamfer:</b> it carries one <b>dimension per leg</b> (D1, D2...; they can be different), measured in a straight line from the vertex.</li></ul>
<h4>The vertex</h4>
<p>At a corner of two lines that share the point, <b>the point is not deleted</b>. It stays as a virtual vertex on the two straight lines, and the dimensions and constraints that used it still hold. Between other elements, the vertex (if they intersect) stays as a hidden virtual point.</p>
<p><b>Trimming segments.</b> When a segment is trimmed this way, its length dimensions and its length equality are removed, because they no longer hold. The app notifies you.</p>
<h4>Warnings and limits</h4>
<ul><li><b>Loose elements:</b> when you change the radius, the solver may deform them. It is best to fix or dimension whatever must not move.</li><li><b>Value that does not fit:</b> if the value does not fit, the app warns you.</li><li><b>Fills:</b> a fill that used the two elements includes the arc or the chamfer.</li><li><b>What cannot be filleted:</b> circles, full ellipses (trim the ellipse first) and vectors.</li></ul>
</details>
<details><summary>Locked texts and images</summary>
<p><b>Locked texts and images</b>: a tap <b>does not select a text</b>, because in documents with many texts they were grabbed and moved by accident.</p>
<h4>Editing a text in place</h4>
<p>A tap <b>edits the text in place</b>. The input is the same as the <a href="#" data-help="calc" data-topic="write-a-text-t">Text</a> tool and appears over the text, with the cursor where you tapped. It shows an equation without its <code>$$</code>, a normal text as it is, and a script with its code.</p>
<ul><li><b>Enter</b> saves the text. In a script, it makes a new line.</li><li><b>Shift+Enter</b> makes a new line. In a script, it saves (so does Ctrl/Cmd+Enter).</li><li><b>Tapping outside</b> also saves.</li><li><b>Esc</b> leaves it as it was.</li></ul>
<p>If what you typed gives an error, the app warns you and the input stays open so you can fix it.</p>
<p><b>Collapsed code object.</b> A collapsed code object (an inserted library, or a script without "Show the code in the drawing") is not edited this way. The tap passes through to whatever is underneath (a line, a point). Open it with a double tap, in its properties.</p>
<h4>Selecting a text</h4>
<p>To select a text, <b>enclose it with a box</b>. Drag from the text or from an empty spot. From left to right, the text must end up entirely inside. From right to left, touching it is enough. Once selected, drag it to move it.</p>
<p><b>Double tap and links.</b> The <b>double tap</b> still opens its properties. A tap on a <b>link</b> selects the text and shows the pill with its destination, without opening it.</p>
<h4>Images</h4>
<p>An image has an <b>insertion point</b>, like a text. It is a real point that shows when you select the image, accepts constraints and can be read in formulas (<code>p12.x</code>). In its properties you choose its anchor (9 positions). When you enlarge or shrink the image, that point stays fixed.</p>
<p><b>Locked image.</b> A <b>locked image</b> ("Locked" checkbox in its properties) follows the same rule: tapping and dragging ignore it. The double tap opens its properties so you can unlock it.</p>
</details>
</details>`,dividir:`<details data-ch="dividir"><summary>Splitting, copying and repeating</summary>
<p>Learn to split an element into sections and to repeat geometry with linear arrays, circular arrays and mirror copies, linked to the original or not.</p>
<details><summary>Split</summary>
<p><span class="hi" data-icon="split" title="Split"></span> <b>Split</b> (in the panel, Dimensions section...) cuts an element into sections. Select 1 segment, arc or circle, plus the points that are on it. Split cuts it at those points.</p>
<p>If you select no points, it divides the element into <b>n equal parts</b>:</p>
<ul><li>On lines, each part gets an equal-length constraint. The parallel, perpendicular and angle constraints of the original line stay only on the first piece (the pieces follow the same line).</li><li>On arcs and circles there is no equal-angle constraint.</li></ul>
</details>
<details><summary>Merge and dissolve points</summary>
<p><b>Merge points</b> (next to Split) joins 2 or more selected points into <b>a single one</b>.</p>
<p><b>Which point stays.</b> The one that weighs most stays (fixed, generated, with more relations, visible). Whatever used the other points now uses it.</p>
<p><b>What it is for.</b> It fixes two different points that sit in the same place and should not (elements do not chain).</p>
<p><b>When it refuses.</b> It refuses if a line, an arc or a spline uses both points.</p>
<p><b>When it asks for confirmation.</b> If the points are not in the same place, or if relations between them would be lost (a dimension between the two, for example), the app warns and <b>asks for confirmation</b> before touching anything.</p>
<p><b>Dissolve point</b> is the opposite of Split. It works with 1 selected point that is the common end of one of these pairs:</p>
<ul><li><b>Two aligned lines.</b></li><li><b>Two arcs of the same circle</b> that continue each other.</li><li><b>Two elliptical arcs of the same ellipse.</b> Each arc may have its own axis points, like those a script <code>earc</code> run by hand leaves, differing only by noise.</li></ul>
<p>The two parts become <b>a single element</b> and the point disappears.</p>
<p><b>What is kept.</b> The style of the first element stays. The fill and the contour group keep passing through it.</p>
<p><b>When it does nothing.</b> If the parts are not aligned, if they belong to different circles, or if anything else uses the point, the app does nothing and says why.</p>
<p><b>Relations.</b> The relations of the point and of the absorbed part <b>are lost</b>. If there are any, the app warns and <b>asks for confirmation</b> before proceeding. Elliptical arcs are the exception: what was said of the absorbed arc passes to the arc that stays. Only the relations that tied the two arcs together, like a tangency, are lost.</p>
<p>Merge and dissolve can be undone.</p>
<p><b>Separate point</b> is the opposite of Merge. It is for a point used by several elements (two splines joined at their end, a line and an arc…).</p>
<p><b>With the point and the elements to separate selected</b>, those elements move to a <b>new point in the same place</b> and are no longer joined to the rest.</p>
<p><b>With only the point selected</b>, each element except the first gets its own point.</p>
<p><b>Relations.</b> Relations that touched the point and only what is separating go with the new point. The ones that joined the two parts (a tangency between them, a midpoint…) <b>are lost</b>. In that case, the app warns and <b>asks for confirmation</b>.</p>
<p><b>When it refuses.</b> It refuses if only one element uses the point, if a script generates the point, or if a text or a vector uses it. Separate point can be undone.</p>
</details>
<details><summary>Linear array</summary>
<p><span class="hi" data-icon="array" title="Linear array"></span> <b>Linear array</b>: select what you want to copy.</p>
<p><b>Direction 1.</b> If you choose a line, the direction goes from its start to its end. With no line, it is horizontal.</p>
<p><b>Spacing and number.</b> Define the spacing and the <i>total number</i>. The total number includes the original. If you only give the spacing, the total is 2.</p>
<p><b>Direction 2.</b> It is optional and fills a grid. With no line, it is perpendicular to direction 1.</p>
<p><b>Highlighting.</b> An arrow on the canvas highlights the chosen directions.</p>
</details>
<details><summary>Circular array</summary>
<p><span class="hi" data-icon="array-circ" title="Circular array"></span> <b>Circular array</b>: define it with this data:</p>
<ul><li><b>Center</b>: the origin or a point you tap.</li><li><b>Total angle</b>: 360° by default.</li><li><b>Total number</b>.</li><li><b>Equal spacing</b> or <b>angle between instances</b>.</li><li><b>Reversed direction</b>.</li><li><i>Skip instances</i>: for example 3, 5.</li></ul>
</details>
<details><summary>Variables in Split and in the arrays</summary>
<p>The fields of these tools (number of parts, spacing, total number, angles and skipped instances) accept numbers and formulas. They also accept dimensions and the <code>x:value</code> variables defined in the texts.</p>
<h4>Integer fields</h4>
<p>Some fields ask for an <b>integer</b> (number of parts, total number, skipped instances). In them, a variable or formula is rounded to the nearest integer, like <code>round(variable;0)</code>. A plain number must be an integer.</p>
<h4>Variables menu</h4>
<p>The dialogs have a <b>variables menu</b> with a filter (all, dimensions, angles, text variables). When you choose a variable, its name is inserted into the field where you were typing, at the cursor position.</p>
</details>
<details><summary>Mirror copy</summary>
<p><span class="hi" data-icon="mirror" title="Mirror copy"></span> <b>Mirror copy</b>: select what you want to reflect, press the button and tap the line that acts as the axis.</p>
<p>Points on the axis are shared.</p>
</details>
<details><summary>Linked copies</summary>
<p><b>Linked copies</b> (option "Link the copies to the original", on by default): each point of the copy is tied to its original with automatic constraints. So the copy is a rigid replica that <b>follows the original</b> if you move it, rotate it or change its size.</p>
<h4>Constraints by tool</h4>
<ul><li><b>Linear array</b>: the distance and the direction (the angle relative to the chosen line, or absolute if there is no line).</li><li><b>Circular array</b>: equal distance to the center and the angle at the center.</li><li><b>Mirror copy</b>: symmetry about the axis and, for circles, equal radius.</li></ul>
<p>The axis of a symmetry carries a <b>mark of two short strokes</b> (visible when relations are shown). Tap it to highlight the originals and copies; deleting it removes the whole symmetry of that axis without deleting elements. There is a single mark per axis, even if you made several mirror copies about it.</p>
<h4>Array dimensions</h4>
<p><b>The array dimensions are optional</b> ("Show the array dimensions"):</p>
<ul><li>In the linear array, the distance between the original and the first copy.</li><li>In the circular one, the angular dimension.</li></ul>
<h4>Without linking</h4>
<p>With the option off, the copies are independent and carry only their internal constraints.</p>
</details>
</details>`,restricciones:`<details data-ch="restricciones"><summary>Constraints</summary>
<p>The geometric relations the solver always maintains: horizontal, parallel, tangent, coincident and the rest, with their numbering in the drawing.</p>
<p>Select the elements and press the button. Each button states what selection it needs.</p>
<details><summary>Horizontal / Vertical</summary>
<p><span class="hi" data-icon="con-h" title="Horizontal"></span> <b>Horizontal</b> and <span class="hi" data-icon="con-v" title="Vertical"></span> <b>Vertical</b> apply to lines, or to 2 points.</p>
</details>
<details><summary>Distribute ↔ / Distribute ↕</summary>
<p><span class="hi" data-icon="con-dsh" title="Distribute ↔"></span> <span class="hi" data-icon="con-dsv" title="Distribute ↕"></span> <b>Distribute ↔ / Distribute ↕</b> apply to 3 or more points or texts (a text, by its insertion point).</p>
<p><b>Result.</b> The points end up <b>evenly spaced</b> horizontally (x) or vertically (y). The two at the ends (the leftmost and the rightmost, or the lowest and the highest) do not move when you apply it.</p>
<p><b>The other coordinate.</b> It stays free: to align them as well, use Horizontal or Vertical.</p>
<p><b>Behavior.</b> It is a constraint like the others: the spacing is an unknown. If you drag an end point, the ones in between are spread out again. If you drag one in between, they all move.</p>
<p><b>Label.</b> Each point carries the label ↔1 or ↕1.</p>
</details>
<details><summary>Parallel / Perpendicular</summary>
<p><span class="hi" data-icon="con-par" title="Parallel"></span> <b>Parallel</b> and <span class="hi" data-icon="con-perp" title="Perpendicular"></span> <b>Perpendicular</b> apply to 2 or more lines.</p>
</details>
<details><summary>Coincident</summary>
<p><span class="hi" data-icon="con-coi" title="Coincident"></span> <b>Coincident</b> accepts three selections:</p>
<ul><li><b>2 or more points:</b> they end up in the same place.</li><li><b>Point(s) and 1 line, arc, circle, ellipse or spline:</b> the points end up on the element.</li><li><b>Lines or arcs and 1 ellipse or spline:</b> the nearest end of each line or arc ends up on the curve.</li></ul>
<p><span class="hi" data-icon="con-col" title="Collinear"></span> <b>Collinear</b>: 2 or more lines.</p>
</details>
<details><summary>Midpoint</summary>
<p><span class="hi" data-icon="con-mid" title="Midpoint"></span> <b>Midpoint</b> applies to 1 point + 1 line.</p>
</details>
<details><summary>Concentric (◎)</summary>
<p><span class="hi" data-icon="con-conc" title="Concentric"></span> <b>Concentric</b> applies to 2 or more circles or arcs.</p>
<p><b>Which one governs.</b> The center of the first one governs and the other centers coincide with it.</p>
<p><b>If they already coincide.</b> If they already share the center, the app warns you and adds nothing.</p>
</details>
<details><summary>Equal</summary>
<p><span class="hi" data-icon="equal" title="Equal"></span> <b>Equal</b> applies to 2 lines (equal length) or to 2 circles/arcs (equal radius).</p>
<p><b>Fillet and chamfer.</b> When you fillet or chamfer a corner, the lines get shorter. Then the equality of their lengths becomes an equality of distances, between the other end of each line and the virtual vertex of the corner. It shows as "=" next to those points.</p>
</details>
<details><summary>Tangent</summary>
<p><span class="hi" data-icon="con-tan" title="Tangent"></span> <b>Tangent</b> accepts these selections:</p>
<ul><li>Line + circle/arc.</li><li>2 circles/arcs.</li><li>A spline with a line, circle or arc.</li><li>An <b>ellipse</b> (or elliptical arc) with a line, circle or arc.</li><li>2 ellipses.</li></ul>
<p>With ellipses and splines the contact point appears.</p>
</details>
<details><summary>Fix / release</summary>
<p><span class="hi" data-icon="lock" title="Fix / release"></span> <b>Fix / release</b> applies to points, lines or circles.</p>
<p><b>Effect.</b> A fixed point does not move when you drag.</p>
</details>
<details><summary>Reference mark</summary>
<p><b>Reference mark</b> is set in the properties of a point, with <b>Reference mark at</b> and the line. A mark <b>is not a fixed point</b>.</p>
<h4>How it works</h4>
<p>The solver does not move it while solving. After each change, the mark is <b>projected onto its line</b>, which is already in its new position and orientation. This way it slides along the line by itself, carried by it, and <b>remembers the distance traveled</b>: the distance between the mark and another point on the line accumulates the path.</p>
<p><b>Versus a position dimension.</b> A position dimension cannot remember the distance traveled, because it returns to the same value when a trip is closed. The mark can.</p>
<p><b>Appearance.</b> It is drawn as an <b>x</b>.</p>
<h4>Reset marks</h4>
<p><span class="hi" data-icon="mark-reset" title="Reset marks"></span> <b>Reset marks</b> (button in the Spline group, or <b>Reset</b> in the point's properties) returns each mark to its <i>reference</i>. The reference is the distance along the line, from its first end, that the mark had when it was assigned.</p>
<p><b>What it is for.</b> It is useful for placing the mechanism somewhere else and starting the reading again from zero.</p>
<p><b>Take the current one.</b> <b>Take the current one</b> changes the reference.</p>
<h4>Uses</h4>
<p>Use it for rails, wheels that roll on a rotating line and planimeters.</p>
<p><b>Example, the polar planimeter.</b> The pole and the arm with the tracer P follow the outline of a figure. The rail (perpendicular to the arm) passes through P and carries a mark.</p>
<ul><li>D = distance from the mark to P (read-only).</li><li>The wheel's rotation is <code>(D-D0)/(O1/2)</code>.</li><li>The area is <code>arm length × radius × rotation</code>.</li></ul>
<h4>Rules and limit</h4>
<ul><li><b>A single line:</b> a mark belongs to a single line and cannot be an end of it.</li><li><b>Deleting the line:</b> if the line is deleted, the mark stops being a mark.</li><li><b>Copies and arrays:</b> copies and arrays reassign the mark to the copy of its line.</li></ul>
<p><b>Limit.</b> The mark advances in steps (each solve), so the accumulated travel has an error. The error decreases with finer drags (in the planimeter, 2 to 4 % with a normal drag).</p>
</details>
<details><summary>Indicators</summary>
<p>Each relation is labeled with its letter and number next to the elements it involves. All of them carry the same letter and number.</p>
<ul><li><b>A point with a line, circle or arc:</b> next to the point and the element.</li><li><b>A horizontal or vertical between 2 points:</b> next to both.</li><li><b>Gear:</b> gear relations are marked with <b>G</b>.</li><li><span class="hi" data-icon="rack" title="Rack"></span> <b><a href="#" data-help="simulaciones" data-topic="rack">Rack</a>:</b> wheel-and-rack relations are marked with <b>Cr</b>.</li></ul>
</details>
<details><summary>Redundant constraints</summary>
<p><span class="hi" data-icon="redundant" title="Redundant"></span> A redundant constraint adds no information, because others already imply the same thing. It slows down every calculation, because the solver solves twice and diagnoses them.</p>
<p><b>Removing them.</b> The <b>Redundant</b> button (Constraints group) lists them and offers to remove them. When you open a file that has them, a notice appears.</p>
<p><b>Named dimensions.</b> Named dimensions are not removed automatically, because they may feed formulas.</p>
<p><b>If something will not move.</b> If you drag something and nothing moves, because the solver finds no solution with the current relations, a notice says so. The notice names the relations whose removal unblocks it (removing one is enough). A typical case: a tangency between two pieces of the same ellipse, which are almost the same curve.</p>
</details>
<details><summary>Lines that would collapse to zero</summary>
<p>If applying a dimension or constraint (or dragging) would leave a <b>line with zero length</b>, or a <b>circle or arc with zero radius</b>, the action is <b>undone</b> and the message says which element it would be: a line with no length loses its direction, and the constraints that read it (parallel, perpendicular, angle, point on it…) silently stop making sense. A line whose endpoints you explicitly ask to coincide (Coincident constraint or a 0 dimension) does not count. If you ask for a direction (horizontal, vertical, parallel or perpendicular) on a line that points the opposite way, the app <b>turns</b> it and looks for the position that moves the drawing least; it is only undone if its other constraints do not let it turn. A line that was already zero when the drawing was opened is not fixed automatically: separate its endpoints.</p>
</details>
<details><summary>What is blocking it?</summary>
<p>When a dimension or constraint <b>does not fit</b>, the <b>It does not fit</b> window appears. <b>What is blocking it?</b> searches for a small set of constraints that, once removed, let it fit, and marks the <b>hidden</b> ones (created by snapping and not drawn). Tap a row to see its elements. Nothing is removed until you tap <b>Remove these and apply</b>, and it can be undone. The set is not unique and may include dimensions of yours: check it first.</p>
<h4>Dragging something that does not move</h4>
<p>On release, the app says why it did not move:</p>
<ul><li><b>It is a fixed point</b>: release it with <a href="#" data-help="restricciones" data-topic="fix--release">Fix / release</a>.</li><li><b>Fixed points are holding it</b>: it names the ones that, released one at a time, let it move.</li><li><b>Its relations and dimensions fully define it</b>: it has no movement left.</li></ul>
<p>It says nothing if it can move in another direction, nor in drawings that are slow to solve.</p>
<h4>Saving a failure</h4>
<p>If you think a rejection makes no sense, <b>Save failure</b> creates a <code>.json</code> file with the drawing before the attempt, what you attempted and the reason the solver gave. It makes it possible to repeat the case and find the error. In <b>Diagnostics</b>, <b>Save failures</b> gathers the 10 most recent rejections, including those from dragging.</p>
<p>The record only exists while the app is open: if you close or reload it, it is lost. The file contains your whole drawing (without the images) and is not sent anywhere.</p>
</details>
<details><summary>Drawing diagnostics</summary>
<p><span class="hi" data-icon="diagnose" title="Diagnostics"></span> The <b>Diagnostics</b> button (Constraints group) opens a list of things that probably should not be there or are wrong, by category:</p>
<ul><li><b>Repeated constraints and dimensions</b>: same type, same references and same value.</li><li><b>Edges drawn twice</b>: the same stroke repeated.</li><li><b>Coincident points</b>: two different points at the same position, which stop edges from chaining.</li><li><b>Points nobody uses</b> and <b>zero-length lines</b> (each one lists the constraints that depend on it; removing it removes them too).</li><li><b>Surplus directions</b>: parallel, perpendicular, collinear, horizontal or vertical that already follows from the others (for example, the four perpendiculars of a rectangle when two parallels and one perpendicular already exist). The solver reports them as a conflict and the drawing gets slow, and the solver does not find them as redundant. They are computed when you open Diagnostics, without the solver, and removing them is safe. <b>Contradictory directions</b> (parallel and perpendicular at once) are a real conflict and are not repaired automatically.</li><li><b>Redundant constraints</b> and <b>Constraints that do not fit with the rest</b>: searched separately with <b>Find redundant</b>, because they use the solver and on a large drawing they can take a few seconds (more if the drawing does not solve). The second ones are the real cause of a "there is a conflict" message: when the drawing does not solve, the solver blames dozens of constraints, but almost all of them only depend on a few. They are found by removing the blamed ones, solving the rest and putting them back one by one; the one that breaks the drawing is the culprit. <b>Remove and solve</b> removes them and leaves the drawing in the geometry that does solve (removing them by hand is not enough if the saved geometry is already out of adjustment).</li><li><b>Free outline points</b>: found with <b>Find free points</b>. They can move without breaking any relation or dimension, so they get distorted when a variable changes. Texts, axes, center marks and construction lines do not count. <b>Unanchored parts</b> are listed separately, because they move as a whole without distortion. Having no free points does not guarantee that another value of a variable has a solution: you find that out by trying it.</li><li><b>Orphan points</b>: they come out of the same search. They belong to no element and hold nothing, even if they still have relations or dimensions. <b>Remove</b> takes those along too, without moving the rest. Points with a reference dimension, or with one that a formula uses, are not listed.</li></ul>
<p><b>View</b> selects and centers each finding; <b>Select all</b> selects the ones in the category. Each finding has its own repair button (<b>Merge</b>, <b>Remove</b>) and each category one for all of them at once (<b>Merge all</b>, <b>Remove all…</b>); it can be undone. They are warnings: nothing is fixed on its own. Repeated dimensions are not removed by the repair, because they may have a name and feed formulas: select and delete them by hand. Of the unused points only the automatic ones are removed.</p>
</details>
<details><summary>Numbering</summary>
<p>Each constraint carries a number per type (H1, H2, ⟂1, ∥1, =1, ●1, T1...).</p>
<p><b>Several elements.</b> Those that involve several elements share a single number and are labeled next to each element (for example, two perpendicular lines each show ⟂1).</p>
<p><b>Reuse.</b> The number is not reused if you delete the constraint.</p>
<p><b>Element tree.</b> In the <a href="#" data-help="estilo" data-topic="element-tree">element tree</a> each constraint appears with its number. Tap it to select it together with its elements and bring the canvas to it.</p>
<p><b>Automatic ones.</b> The automatic constraints that place a point on an element while drawing (●) are not labeled.</p>
<p><b>Contradictions.</b> If a constraint contradicts the others, the app warns you and undoes the action.</p>
</details>
</details>`,cotas:`<details data-ch="cotas"><summary>Dimensions</summary>
<p>Dimensions: measurements that drive the geometry or only read it, with formulas, names, scale and units.</p>
<p>The full list of functions and operators, with examples, is in <a href="#" data-help="funcs">Functions and operators</a>.</p>
<details><summary>Dimension (D)</summary>
<p><span class="hi" data-icon="dim-dist" title="Dimension"></span> <b>Dimension (D)</b> (after Text): a single tool for all dimensions.</p>
<p>Tap the elements and the dimension is created automatically once the selection is complete:</p>
<ul><li><b>2 points</b> or <b>a point and a line</b>: the distance.</li><li><b>2 parallel lines</b> (less than 1° apart): the distance between them.</li><li><b>2 non-parallel lines</b>: the angle. Axis lines, centerlines and the arms of a center mark also work. If they cross at the midpoint of one of them, you get the angle of 90° or less; drag the text to dimension another one.</li><li><b>An arc</b>: the radius.</li><li><b>A circle</b>: the diameter.</li><li><b>An arc or circle with another element</b> (a point, a line, another arc or circle, or an ellipse): the distance from that element to the center.</li></ul>
<p><b>Arc or circle against another element.</b> Tap the other element first and then the arc or circle (an arc alone, tapped first, gives its radius), or select them before choosing the tool.</p>
<p><b>With a previous selection.</b> If something was already selected when you chose Dimension, it dimensions that selection (a single line gives its length).</p>
<p><b>Removing from the selection.</b> Tap an element again to remove it; Esc clears the selection.</p>
</details>
<details><summary>Distance</summary>
<p><span class="hi" data-icon="dim-dist" title="Distance"></span> <b>Distance</b> dimensions these cases:</p>
<ul><li>2 points.</li><li>1 line.</li><li>Point + line.</li><li><b>Arc or circle + another element</b>: distance from that element to the center.</li><li><b>2 parallel lines</b>: perpendicular distance between them.</li><li><b>2 concentric arcs or circles</b>: the distance between them, along a radius. Changing its value changes the difference of radii. Drag the label to rotate the dimension line. If the centers coincided without any constraint, <a href="#" data-help="restricciones">Concentric</a> is added. If they are not concentric, the distance between centers is dimensioned.</li></ul>
<p><b>Parallel lines.</b> If they did not have the <a href="#" data-help="restricciones" data-topic="parallel--perpendicular">Parallel</a> constraint, it is added, unless the dimension is a reference one. The lines must be parallel within 1°.</p>
<ul><li><b>Small dimension.</b> If two arrows do not fit, they go outside and the value moves to a horizontal leg. You can drag the value between the extension lines and it stays there; drag it outside to get the leg back.</li></ul>
</details>
<details><summary>Angle</summary>
<p><span class="hi" data-icon="dim-ang" title="Angle"></span> <b>Angle</b> dimensions 2 lines.</p>
<p><b>Value with no limit.</b> 250° or 400° (one full turn and 40°) are valid; see <a href="#" data-help="cotas" data-topic="angles-without-limit">Angles without limit</a> below.</p>
<p><b>Sector.</b> Where you place the dimension decides which sector is dimensioned (for example 20° or 160°). Drag the dimension to reposition it.</p>
</details>
<details><summary>Radius / ⌀</summary>
<p><span class="hi" data-icon="dim-rad" title="Radius / ⌀"></span> <b>Radius / ⌀</b> dimensions an arc (R) or a circle (diameter, with the ⌀ symbol).</p>
<p>They follow the ANSI standard:</p>
<ul><li><b>Text inside:</b> the dimension line runs through the interior.</li><li><b>Text outside:</b> a radial leader with the arrow touching from outside.</li><li><b>Leader through the center</b> (arcs only): drag the text <b>toward the side where there is no arc</b>, inside or outside the circle. The arrow stays on the arc, the line runs through the center and continues as far as you want to a horizontal landing with the text, as in SolidWorks.</li><li><b>Dashed arc</b> (arcs only): if the text is off the arc but within 30° of one of its ends, the arrow stays on that side and a dashed stretch extends the arc to it. Farther away, the leader runs through the center if the arrow lands closer to the arc on that side.</li></ul>
<p>The radius dimension of an arc always marks the <b>center</b> with a "+", wherever the text is. If the arc already has its <a href="#" data-help="cotas" data-topic="center-mark">center mark</a>, only that one is shown.</p>
</details>
<details><summary>Scaled dimension</summary>
<p><b>Scaled dimension</b> (distances, radii and diameters): type <code>value[*k]</code> in the dimension's value, e.g. <code>4[*10]</code>.</p>
<p><b>What it measures and what it says.</b> The <b>drawing measures value × k</b> (here 40 units) and the <b>dimension says the value</b> ("4"), <u>underlined</u> as in ISO 129 / UNE 1-039. With <code>4[*0.1]</code> the drawing measures 0.4 and the dimension still says "4".</p>
<p><b>Formulas.</b> The value can be a formula (<code>D1/2[*10]</code>) and <b>so can the scale</b>. The scale can be a number, a text variable (<code>30[*k]</code> with <code>k:25</code> in a text) or a formula with dimensions (<code>4[*2*D1]</code>). If the variable changes, the drawing is recalculated and the dimension still says 30.</p>
<p><b>Read-only dimensions.</b> When you check "Read-only" the <b>Scale (×)</b> field appears (empty = no scale) and the dimension says the <b>measurement ÷ scale</b>, underlined and in italics (a measurement of 13.333 with scale 10 says "1.333").</p>
<p><b>Where it shows.</b> The scale is shown when you edit the dimension (<code>value[*k]</code>, or in its field) and disappears when you delete it.</p>
<p><b>Limit.</b> It does not apply to angles.</p>
</details>
<details><summary>Dimension with unit</summary>
<p><b>Dimension with unit</b> (distances, radii and diameters): type the value with its unit, <code>126'in</code>.</p>
<p><b>What it measures and what it says.</b> The <b>drawing measures the real thing</b> and the <b>dimension says it in its unit</b>: "126 in".</p>
<ul><li>A length is measured in mm: <code>126'in</code> measures 3200.4.</li><li>Another SI quantity: <code>5'kN</code> measures 5000, <code>12'V</code> measures 12.</li></ul>
<p><b>Changing the unit.</b> In the dimension's window, <b>Dimension unit</b> shows and changes the unit:</p>
<ul><li>With a number it converts it: <code>126'in</code> becomes <code>3200.4'mm</code>.</li><li>With a formula it only changes the unit at the end: <code>D2*2'ft</code>.</li></ul>
<p><b>Formula with no unit at the end.</b> The dimension says the unit of a dimension in the formula that has the same quantity (<code>D2*2</code> with D2 in inches says in). If there is none, it says the SI unit.</p>
<p><b>Seeing it smaller or larger.</b> Use the scale: <code>126'in[*0.1]</code> draws 320.04 and the dimension still says "126 in", underlined.</p>
<p><b>Read-only.</b> In a <b>read-only</b> dimension, the unit only changes the label (a measurement of 254 mm, with the unit in, says "10 in").</p>
<p><b>Fractions.</b> In inches you can type <code>5/8</code> or, with a whole part, <code>1+5/8</code>. The dimension draws them as in AsciiMath (the whole part and the stacked fraction) while they still equal what the dimension measures, and <code>.875</code> typed without a leading zero is shown as <code>.875</code>. A computed value is shown in decimal: it is never rounded to fractions. Reference and scaled dimensions are always in decimal. In SVG and DXF the fraction is written as plain text (<code>1 5/8</code>).</p>
<h4>Scale with units</h4>
<p><b>Scale with units</b> (representation scale): for a quantity that is not a length, the scale carries units and the quantity times the scale gives the drawing length.</p>
<p><b>Example.</b> <code>30'kN[*1'mm/kN]</code> measures 30 mm and the dimension says "30 kN", <b>not underlined</b> (it is not out of scale, it is at the scale you declared).</p>
<p><b>Scale as a variable.</b> The scale can be a text variable, <code>eF:1'mm/kN</code>, and each dimension or vector uses it with <code>[*eF]</code>. Each one reads the <code>eF</code> defined earlier, following the <a href="#" data-help="calc" data-topic="reading-order">reading order</a>. If you redefine it further down (<code>eF:10'mm/kN</code>), the scale of everything below changes.</p>
<p><b>Warnings.</b> If the quantity times the scale does not give a length (<code>30'kN[*2'mm]</code>), the app warns with ⚠. Without a scale, <code>30'kN</code> measures 30000 (in SI), and the app warns you too.</p>
<p><b>Read-only with another quantity.</b> A <b>read-only</b> dimension with a unit of another quantity (kN) needs a scale with units to read the measurement. Until it has one, it says "⚠ kN". With the scale, it says the measurement divided by the scale (45 mm with <code>1'mm/kN</code> says "45 kN").</p>
<h4>Dimensions with unit in formulas</h4>
<p>In formulas and calculation texts a dimension with a unit enters as a <b>quantity</b>: what its label says, with its quantity and without the scale.</p>
<p><b>Example.</b> With D2 = 126 in and D4 = 20 in, <code>A:D2*D4=</code> gives the area (in m²; <code>A='ft^2</code> asks for it in ft²).</p>
<p><b>Dimension without a unit.</b> It still enters as a number: to add it to one with a unit, give it the unit in the formula, <code>D1'mm+D2</code> (<code>D1+D2</code> gives ⚠).</p>
</details>
<details><summary>Read-only (reference)</summary>
<p>It measures and shows the value in italics without constraining the geometry.</p>
<ul><li>Tap a dimension once to <b>select</b> it (for example to delete it), <b>drag</b> it to reposition it, and <b>tap twice</b> to edit its value.</li></ul>
</details>
<details><summary>Formulas</summary>
<p>Any dimension can take an expression: <code>3π/4</code>, <code>2π*5</code>, <code>10*sin(30)</code>, <code>10+1/3</code>, <code>√2</code>, <code>2^3</code>. The same applies inside the <code>expr=</code> outputs and the <code>x:...</code> assignments of the <a href="#" data-help="calc" data-topic="assign-and-show-values">texts</a>.</p>
<h4>Ranges</h4>
<p><b>Ranges</b> are vectors of evenly spaced numbers:</p>
<ul><li><code>x:start..end;n</code> defines <code>x</code> with <code>n</code> elements between <code>start</code> and <code>end</code> (both included).</li><li><code>x:start..step..end</code> defines <code>start</code>, <code>start+step</code>... without going past <code>end</code> (the step can be negative).</li></ul>
<p>Each part can be a formula. <code>x=</code> shows the elements; a vector cannot yet be used inside a numeric formula (it warns).</p>
<h4>Operators and constants</h4>
<ul><li><b>Operators</b>: <code>+ - * / ^</code> (also <code>×</code>, <code>÷</code>, <code>**</code>) and implicit multiplication (<code>2π</code>, <code>3(4+1)</code>).</li><li><b>Constants</b>: <code>π</code> (or <code>pi</code>) and <code>e</code>.</li></ul>
<h4>Single-value functions</h4>
<ul><li><code>sin</code> (or <code>sen</code>), <code>cos</code>, <code>tan</code>, <code>sec</code>, <code>csc</code>, <code>cot</code>: in degrees, or in radians if the argument contains π or is an angle.</li><li><code>asin</code>, <code>acos</code>, <code>atan</code>: return degrees.</li><li><code>sinh</code>, <code>cosh</code>, <code>tanh</code>, <code>asinh</code>, <code>acosh</code>, <code>atanh</code>.</li><li><code>sqrt</code> (or <code>raiz</code>, <code>√</code>), <code>abs</code>, <code>exp</code>, <code>ln</code>, <code>log</code> (or <code>log10</code>).</li><li><code>deg(x)</code> (radians to degrees) and <code>rad(x)</code> (degrees to radians).</li><li><code>floor</code> (<code>piso</code>), <code>ceil</code> (<code>techo</code>), <code>trunc</code> and <code>sign</code> (<code>signo</code>).</li></ul>
<h4>Multi-value functions</h4>
<p>The values are separated with <code>;</code> (or with a comma followed by a space or after a variable; <code>2,5</code> is the number 2.5):</p>
<ul><li><code>round(x; n)</code> (<code>redondear</code>): <code>n</code> decimals, 0 if omitted; halves round away from zero.</li><li><code>min(a; b; ...)</code>, <code>max(a; b; ...)</code>.</li><li><code>clamp(x; mínimo; máximo)</code>.</li><li><code>mod(a; b)</code>: the result takes the sign of <code>b</code>.</li><li><code>hypot(a; b; ...)</code>.</li><li><code>atan2(y; x)</code>: degrees.</li></ul>
<h4>Comparisons</h4>
<p><code>&lt; &gt; &lt;= &gt;= == !=</code> (also <code>≤ ≥ ≠</code>) give 1 if true and 0 if not (<code>==</code> and <code>!=</code> tolerate rounding).</p>
<p><code>if(condición; si_verdadero; si_falso)</code> (or <code>si</code>) chooses between two values: it only calculates the chosen branch, so <code>if(D1==0; 0; 10/D1)</code> does not fail.</p>
<h4>Reserved names</h4>
<p>The names of these functions cannot be used as a dimension or variable name, nor can <code>j</code> (the imaginary unit, lowercase only). <code>t</code>, <code>ω</code>, <code>θ</code> and <code>α</code> are free names, like <code>x</code> and <code>y</code>; inside an actuator and a graph that simulates, <code>t</code> is always time and takes precedence over a <code>t</code> defined in a text.</p>
</details>
<details><summary>Dimension names and formulas between dimensions</summary>
<p>Each dimension has an automatic name by type:</p>
<ul><li><b>D</b>: distance.</li><li><b>A</b>: angle.</li><li><b>R</b>: arc radius.</li><li><b>O</b>: circle diameter.</li></ul>
<p>This gives D1, D2, A1, R1, O1...; the number is not reused.</p>
<p><b>Where to see and change it.</b> You see it in the <a href="#" data-help="estilo" data-topic="element-tree">element tree</a> and when you tap the dimension twice, where you can also <b>change it</b> (letters, numbers and _; the new name is updated in the formulas that use it).</p>
<p><b>Using it in formulas.</b> A dimension's name can be used in another's formula: <code>D1*sin(3π/4)</code>, <code>D1/2+1</code>, <code>2*O1</code>.</p>
<p><b>Recalculation.</b> When you change a dimension's value, the ones that depend on it are recalculated automatically and the geometry is solved again. If the result is impossible, the app undoes everything and warns you. A result is impossible if there is a conflict, or if a distance or radius would end up zero or negative.</p>
<h4>Rules</h4>
<ul><li>An <b>angle</b> enters the formula as its measure in radians (like π): <code>sin(A1)</code> works and <code>R1*A1</code> is the arc length.</li><li><b>Read-only</b> (reference) dimensions can be read, see <a href="#" data-help="cotas" data-topic="read-only-dimensions-as-inputs">below</a>.</li><li>There can be no cycles between driving dimensions (D1 depends on D2 and D2 on D1).</li><li>A diameter (O) is worth the diameter, not the radius.</li><li>If a dimension that another depended on is deleted, the latter keeps its current value and the app warns you.</li></ul>
</details>
<details><summary>Read-only dimensions as inputs</summary>
<p>The formula of a driving dimension can read a reference dimension, that is, a measurement of the geometry (the length of a line, an angle, a radius). See <a href="#" data-help="conceptos" data-topic="driving-and-reference-dimensions">Driving and reference dimensions</a>.</p>
<h4>How it is solved</h4>
<p>The measurement depends on the geometry, and the geometry depends on the dimension. So the app <b>solves and recalculates in rounds</b> until the formula matches the measurement. It uses the secant method and, if that does not converge, damped iteration.</p>
<p>This happens when editing a dimension, when creating one and <b>while you drag</b>, so the output dimension moves with the drawing.</p>
<p><b>Fixed points.</b> So that the output does not push the input, the app <b>keeps fixed the points measured by the read-only dimensions that the formulas read</b> while solving. In an involute, for example, the chord D1 = R·A1 gets longer without moving the tangent point that A1 measures. If the drawing needs those points to move, the app retries without fixing them.</p>
<p><b>While dragging.</b> When you drag a mechanism with formulas that read measurements, a point on a circle that the mouse cannot reach exactly is pulled in on its own in the first calculation pass.</p>
<p><b>If it does not stabilize.</b> For example, a dimension defined as its own measurement + 1: it is undone and you are warned.</p>
<h4>Example: the wheel that rolls without slipping</h4>
<p><b>The tangent point T governs</b> (the input): D1 (read-only) measures the distance from the origin to T and A1 (driving, in radians) is worth <code>D1/(O1/2)</code>.</p>
<p>When you drag T along the ground, the wheel turns as much as it advances and the marked point P, which stays as the output, traces the cycloid, over several turns.</p>
<p><b>What is best.</b> It is best for the input to be the most stable measurement (the position of T) and the output the calculated one. Doing it the other way round (dragging P and having the distance read the angle) works, but is ill-conditioned near the ground.</p>
<h4>Limit</h4>
<p>A very fast drag may stop converging at some step (the last good state is kept).</p>
</details>
<details><summary>Angles without limit</summary>
<p>An angular dimension no longer stays between 0° and 180°.</p>
<ul><li>Type 250° and the geometry ends up at 250° (the arc is drawn beyond 180°).</li><li>400° is one full turn and 40° (the arc shows the 40°).</li></ul>
<p><b>Direction.</b> It is measured in the direction (counterclockwise or clockwise) in which the dimension was created.</p>
<p><b>Read-only.</b> A <b>read-only</b> angular dimension follows the geometry without jumping: going from 180° to 190°, to 360° and to 400° it keeps growing, and on the way back it goes down again. To do this it takes the equivalent closest to the last value, so it stays correct as long as each change is less than half a turn.</p>
<p><b>Old drawings.</b> They keep their 0° to 180° value until you edit that dimension (by tapping it twice) or drag it to another sector, and from then on it is continuous.</p>
</details>
<details><summary>Position of the angular dimension text</summary>
<p>The angular dimension moves like a linear one: drag its text.</p>
<ul><li><b>Between the lines.</b> The text slides along the arc and its distance to the vertex follows your finger.</li><li><b>Outside the extension lines.</b> Drop it a little beyond one of the lines and the text stays outside the angle, with the arc extended up to it. The margin is up to 30° (less if the angle is small, or a quarter of the neighbouring sector if that one is narrow); farther, in another sector, it changes the dimensioned angle (20° or 160°) and the text goes back to the middle of the arc.</li><li><b>Short arc.</b> If the arc leaves no room for two arrows, they go outside pointing inwards, the arc continues beyond them and turns into a horizontal stub with the text (unidirectional system), like a small linear dimension.</li></ul>
</details>
<details><summary>Degrees or radians</summary>
<p>Angular dimensions have a unit selector.</p>
<ul><li><b>Degrees:</b> sin/cos/tan use degrees (radians if the argument contains π).</li><li><b>Radians:</b> everything is in radians.</li></ul>
<p>Dimension formulas always read degrees; the <b>calculation texts</b> and the graphs follow the <b>Settings → Angles in</b> option (radians in new drawings, degrees in earlier ones).</p>
</details>
<details><summary>Point color</summary>
<p>Tap a point twice and choose its color in the <a href="#" data-help="seleccionar" data-topic="properties">properties</a> window (palette or free color; "auto" goes back to the normal color).</p>
<p>The color is only visible on screen: points do not appear in exports.</p>
</details>
<details><summary>Free label</summary>
<p><b>Free label</b>: at the end of a dimension's value, <code>["texto"]</code> changes what it says: <code>50["D"]</code> measures 50 and drives the drawing, but reads "D".</p>
<p><b>With a formula.</b> With <code>[$fórmula$]</code> or <code>[$$fórmula$$]</code> the label is drawn with the text engine (subscripts, Greek letters, fractions): <code>50[$D/2$]</code>, <code>8[$r_1$]</code>.</p>
<p><b>With the value.</b> Inside a quoted label, <code>&lt;&gt;</code> is the dimension's value (the number with its unit, without the ⌀ or R symbol). For example, <code>["Acetabulum diameter : &lt;&gt;"]</code> reads "Acetabulum diameter : 40.052 mm" and follows the dimension if it changes. The <code>&lt;&gt;</code> can go at the start, at the end or in the middle (<code>["&lt;&gt; (nominal)"]</code>), and can be repeated. If you want the symbol, type it: <code>["⌀&lt;&gt; H7"]</code>. It also works on a reference dimension, which has no value to type. In a label with a formula (<code>$…$</code>) and in leader lines, <code>&lt;&gt;</code> is not replaced.</p>
<p><b>With a scale.</b> It combines with the scale, in that order: <code>30[*1'mm/kN]["F"]</code>.</p>
<p><b>Editing and removing.</b> When you edit the dimension it is shown in full; to remove it, delete the bracket.</p>
<p><b>Export.</b> In the SVG and the DXF a label with a formula comes out as plain text.</p>
</details>
<details><summary>Drilling symbols</summary>
<p>In the <b>free label of a dimension</b>, a <b>leader line</b> and a <b>text</b> you can type the drilling symbols: <b>⌀</b> diameter, <b>↧</b> depth, <b>⌴</b> counterbore and <b>⌵</b> countersink. They are typed with the backslash, like Greek letters: <code>\\diam</code> becomes ⌀, <code>\\depth</code> ↧, <code>\\cbore</code> (or <code>\\counterbore</code>) ⌴ and <code>\\csink</code> (or <code>\\countersink</code>) ⌵ when you type a space or any other non-letter. The text fields also have a bar with the most recently used symbols and a <b>Symbols</b> button that opens a panel by families, with each one's name; they insert the symbol at the cursor. A typical drilling note: <code>M8 \\depth 16 \\csink 20</code>. With <code>\\\\</code> in front (<code>\\\\cbore</code>) the word is not converted.</p>
<p><b>In a dimension</b> the symbols go in the dialog's <b>Dimension text</b> field, not in the value (which only takes a formula, unit and scale). Empty, the dimension says its value; type the text you want there and use <code>&lt;&gt;</code> (the <b>Value</b> button) where the value with its unit goes: <code>⌀&lt;&gt;</code> reads «⌀8 mm», <code>M&lt;&gt; ⌵ 16</code> reads «M8 ⌵ 16». Its buttons bring the drilling symbols, ° and ±. It works with the scale and the unit (<code>8'mm[*2]</code> with the text <code>⌀&lt;&gt;</code>). If you type a symbol in the value, the dialog tells you where it goes. A formula label (<code>$…$</code>) does not accept these symbols. Typed by hand at the end of the value, <code>8["⌀&lt;&gt;"]</code> still works and the dialog splits it when it opens.</p>
<p>The symbols do not come from the font: they are drawn with strokes, with the proportions of <b>ISO 7083:2021</b> (table 6, from ISO 129-1) and the height of the text digits. So they look the same in any font and on any device, and in the SVG and DXF they come out as lines, not letters. In the field where you type, the symbol is shown with the system font (on an iPad, a ⌴ or ⌵ may look like an empty box), but the drawing is correct.</p>
<h4>Stacked limits and deviations</h4>
<p>There are no tolerance fields: they are written as a formula in <b>Dimension text</b>.</p>
<table class="fref"><thead><tr><th>For</th><th>With a decimal point</th><th>With a decimal comma</th></tr></thead><tbody><tr><td>Limits</td><td><code>$\${:(1.257),(1.250):}$$</code></td><td><code>$\${:(1,257),(1,250):}$$</code></td></tr><tr><td>Nominal and deviations</td><td><code>$1.250 {:(+0.007),(-0.000):}$</code></td><td><code>$1,250 {:(+0,007),(-0,000):}$</code></td></tr><tr><td>With count and diameter</td><td><code>$"2x ⌀" {:(0.6257),(0.6250):}$</code></td><td><code>$"2x ⌀" {:(0,6257),(0,6250):}$</code></td></tr></tbody></table>
<ul><li>The field must <b>start with <code>$</code></b>. With text in front of it, you see exactly what you typed.</li><li>Accompanying text goes in <b>straight quotes</b> (<code>"2x ⌀"</code>). Curly quotes (<code>“ ”</code>) do not work: on the iPad, turn off <b>Settings → General → Keyboard → Smart Punctuation</b>.</li><li>A <b>comma</b> goes between the two parentheses. The first one is on top.</li><li>Type the trailing zeros (<code>0.6250</code>): they are shown as typed.</li><li>The numbers are fixed text: <b>they do not follow the measurement</b>, and <code>&lt;&gt;</code> does not work inside a formula.</li><li>The formula uses the dimension's font.</li><li><b>SVG and DXF</b> exports write the formula as unstacked text; on screen, PNG and PDF it is stacked.</li></ul>
<h4>Geometric tolerances</h4>
<p>The 14 characteristic symbols of <b>ISO 1101</b> are typed the same way, with the backslash, and drawn with strokes: <code>\\straightness</code> ⏤, <code>\\flatness</code> ⏥, <code>\\circularity</code>, <code>\\cylindricity</code> ⌭, <code>\\profileline</code> ⌒, <code>\\profilesurface</code> ⌓, <code>\\parallelism</code> ⫽, <code>\\perpendicularity</code> ⟂, <code>\\angularity</code>, <code>\\position</code> ⌖, <code>\\concentricity</code> (or <code>\\coaxiality</code>) ◎, <code>\\symmetry</code> ⌯, <code>\\runout</code> and <code>\\totalrunout</code> ⌰. Those without a character of their own (circularity, angularity and circular run-out, so they are not mixed up with the ordinary circle, angle and arrow) stay as <code>\\name</code> in the text and show as the symbol in the drawing. The <b>Symbols</b> button of the text fields inserts them. The proportions come from table 1 of ISO 1101:1983; the tolerance frame (the box with the value and datums) is not there yet.</p>
<h4>Tolerance frame</h4>
<p><code>\\frame{cell | cell | ...}</code> draws a <b>tolerance frame</b> (ISO 1101) in a <b>dimension label</b>, a <b>leader line</b> or a <b>text</b>: a rectangle 2H high (H is the digit height) divided into cells by the <code>|</code> bars. Each cell holds text and symbols (<code>\\name</code> or its character): <code>\\frame{\\position | ⌀0,1 \\mmc | A | B}</code> is a position tolerance of ⌀0.1 at maximum material with respect to datums A and B. A single cell, <code>\\frame{25}</code>, is a theoretically exact dimension and <code>\\frame{A}</code> a datum. The frame is an inline box: it can sit among text (<code>Position \\frame{...} on 4 holes</code>), in a dimension label next to <code>&lt;&gt;</code>, and it is drawn with strokes the same on screen, in SVG and in DXF. A <code>\\frame{</code> without its <code>}</code> stays as text.</p>
<p>The <b>Tolerance</b> button on the symbol bar (in the text field of a dimension, a leader line and a text) opens a box that builds the frame: pick the characteristic, turn on <b>⌀</b> if the zone is cylindrical, type the value, the modifier (Ⓜ, Ⓛ or Ⓟ) and up to three datums, each with its own. A preview draws it and <b>Insert</b> writes it at the cursor. With the cursor inside a frame already written, the same button opens it to <b>change</b> it. There are also <b>Datum (letter)</b> and <b>Theoretically exact dimension</b> for the single-cell frames.</p>
<p><b>Datum triangle.</b> On a <b>leader line</b> (without a body), the <b>End</b> field swaps the arrow for the <b>datum triangle</b> (ISO 5459), empty or filled: its base sits on the element (on a line or a circle, perpendicular to it) and its apex points to the label, where the line starts. With the label <code>\\frame{A}</code> it is datum A. The triangle also comes out in the SVG and the DXF. Its side is 16 px of the dimension font (my proportion, not the standard's).</p>
<p>The <b>ISO 2692</b> modifiers are more symbols: <code>\\mmc</code> Ⓜ maximum material, <code>\\lmc</code> Ⓛ least material and <code>\\proj</code> Ⓟ projected zone.</p>
</details>
<details><summary>Dimension font size</summary>
<p><b>Dimension font size</b>: with <b>Settings → Dimensions use the text font size</b> (on in new documents), the dimension font is measured like that of the texts.</p>
<ul><li><b>On:</b> in <b>points</b> with a page and in drawing units without one; dimensions grow and shrink with the zoom along with the drawing, also when exporting.</li><li><b>Unchecked</b> (earlier drawings): the font is in screen pixels and does not change with the zoom.</li></ul>
<h4>Where to choose it</h4>
<ul><li>In the <a href="#" data-help="estilo" data-topic="style">Style</a> panel, under <b>Dimension text</b>: with no dimensions selected it changes the document's, which all dimensions without their own follow; with dimensions selected, theirs.</li><li>In each dimension's window (double tap), under <b>Dimension text</b>, next to the size: the <b>font</b> of that dimension (the interface font if you choose none). It works with the text-font option on or off, and it also comes out in the SVG.</li><li>Several at once: in the <a href="#" data-help="estilo" data-topic="style">Style</a> panel, the <b>Font</b> row also changes the font of the selected measurement dimensions and leader lines. To pick them with a selection box, the selection filter must allow <b>dimensions and constraints</b>; without that filter, the box only takes elements.</li></ul>
<h4>Arrows</h4>
<p>Arrows and spacing grow with the font. Arrowheads follow the ASME Y14.2 standard: their length is the height of the digits and their base is a third of the length (3:1), filled. Leaders use the same arrow as the document's dimensions; with a line thicker than normal (weight 2), the arrow grows with the weight so the line does not hide it.</p>
</details>
<details><summary>Center mark</summary>
<p><span class="hi" data-icon="centermark" title="Center mark"></span> Select one or more <b>circles or arcs</b> and tap <b>Center mark</b> (group Dimensions, intersection, split and copies): a thin center-line cross is drawn at their center, with the crossing on a long dash and each arm extending <b>3 mm</b> past the outline. The button only adds the mark. To remove it, tap the cross and delete it: the whole mark goes and the circle or arc stays.</p>
<p><b>Orientation</b>: it does not always have to line up with the drawing axes (a rotated part, for example). Select the circles or arcs <b>and a line</b> (the part's edge) and tap <b>Center mark</b>: the crosses align with that line and <b>follow it</b> if the line turns (by a constraint or by dragging it). A copy aligns with its own line if that is copied too; if you only copy the circle, it keeps following the original. In the properties of the circle or arc you can type a <b>fixed angle</b> in degrees, or <b>release it from the line</b> (it keeps its current angle). If you delete the line, the mark goes back to the drawing axes.</p>
<p><b>Radial to an arc</b>: for holes laid out on an arc, tap the circles <b>and the arc</b>, then <b>Center mark</b>: in each cross one arm is radial (it points at the arc's center) and the other is tangent, drawn as a stretch of arc concentric with the reference, and they follow if something moves. If the circle is too large for that arc, the tangent arm is drawn straight. When you relate or dimension the mark, its tangent axis counts as a <b>straight line</b>. The arc is only a reference and gets no mark. With two arcs, the reference is the last one you tapped. If you pick three or more elements with several arcs, the last one is the reference only if the others are centered on it; otherwise all of them are marked. To release it, use <b>Release from arc</b> in the properties.</p>
<p>It is not geometry of its own: it is a property of the circle or arc. The mark follows the element when you move it or change its radius, adds no constraints of its own, travels with copies and is exported to SVG and DXF. A circle on a hidden layer hides its mark too. Its color and pattern scale are the element's; the weight is always thin.</p>
<p><b>Relations with the mark</b>: each mark has two <b>axes</b> (that of its first arm and the perpendicular one, or aligned with its reference line) that you can <b>pick by tapping them</b>, like a line, and use in relations: a point on the axis (<b>Coincident</b>), parallel, perpendicular, collinear, a point-to-axis dimension. The axis goes through the center and follows the mark's orientation, so the relation holds on the drawn axis. The axes are neither drawn nor exported (the mark already is); if you delete an axis it is created again, and if you remove the mark they go away with their relations.</p>
</details>
<details><summary>Center line</summary>
<p><span class="hi" data-icon="centerline" title="Center line"></span> Select the <b>two edges</b> of a cylinder (a hole or a shank seen from the side: two nearly parallel lines) and tap <b>Center line</b>: its axis is created, a thin «axis» linetype line halfway between the two, sticking out <b>3 mm</b> at each end. It does not matter if the edges were drawn in opposite directions.</p>
<p><b>Lengthen and shorten</b>: select the line and drag either end along the axis; the end stays where you drop it (if you drift sideways it snaps back to the axis) and that length is <b>remembered</b>: if you later move the edges or change the diameter, each end keeps its distance from the edge. It can be made shorter than the cylinder, but not almost zero-length. Dragging the whole axis sideways puts it back in place.</p>
<p>It is an ordinary line (you can select it, delete it, change its layer or style, and it goes out in SVG and DXF) with one difference: it <b>follows the two edges</b>. If you move them, rotate them or change the diameter, the axis recalculates itself; it adds no constraints of its own. <b>It can be related</b> to other elements like any line (a point on the axis with <b>Coincident</b>, vertical or horizontal, parallel, perpendicular, a dimension from a point to the axis): the axis is the line joining the midpoints of the two edges, so the relation holds on the drawn axis and, if the edges are not fixed, they adjust. If you delete one of the edges, it stays as an ordinary line. A copy or array that includes both edges and the axis carries an axis tied to its copies; if you only copy one of the edges, the copy of the axis stays ordinary.</p>
<p>It is refused if the lines differ by more than 15° (they are not a cylinder) or if there is already a center line between those two. Splitting an edge with Divide releases it (the axis stays ordinary), because the original edge no longer exists.</p>
</details>
<details><summary>Leaders</summary>
<p><b>Leaders</b> (annotations): with the dimension tool (or the <span class="hi" data-icon="dim-dist" title="Distance"></span> Distance button), choose <b>a point and the element it belongs to</b>; its window opens. With a line, it is the same gesture as for the vector and the linear actuator: the chosen end is the <b>head</b> (see <a href="#" data-help="dibujar" data-topic="head-and-tail">Head and tail</a>).</p>
<h4>Depending on the chosen point</h4>
<ul><li><b>Endpoint</b> of a line, an arc, an elliptical arc or an open spline: <b>the element itself becomes the leader</b>. The arrow goes at that endpoint, in the direction of the curve. The color, line type and width are the element's. Change them in the <a href="#" data-help="estilo" data-topic="style">Style</a> panel, with the leader or the element selected. The element does not appear in the laser-cut SVG.</li><li><b>Center</b> of a circle or arc, or an <b>intermediate point</b>: a straight line of its own is drawn with the arrow at the point and the panel's style.</li></ul>
<h4>The label</h4>
<p>The <b>label is a text of the drawing</b>: its height is in drawing units, like that of the texts, and its arrow is the same as the document's dimensions.</p>
<p>In its window (when creating it and with a double tap) you choose:</p>
<ul><li>The label (plain text, <code>"texto"</code>, <code>$fórmula$</code> or <code>$$fórmula$$</code>).</li><li><b>Placement</b>: on a line, an arc or an elliptical arc, an endpoint or the midpoint (by default, the midpoint, beside the line); on a spline, any of its points.</li><li>The <b>insertion point</b> of its box (corners, midpoints or center, as in the texts; it is kept a quarter of its height away from the point).</li><li>The <b>font</b> and the <b>height</b> (with a page, in points, like the texts; it starts with the font and height of new texts).</li><li><b>Show only the result</b>: as in the texts, <code>$$x=$$</code> is drawn with its value only (<code>7.25</code>), not as <code>x = 7.25</code>; a string comes out without quotes.</li></ul>
<p>A label with a formula <b>reads the drawing's variables</b> (those of the texts and of the dimensions), like a text: <code>$$des=$$</code> shows the value of <code>des</code>.</p>
<p><b>Dragging.</b> You can also drag the label: it jumps to the nearest allowed place. If the geometry moves, it goes with it.</p>
<p><b>What it does not do.</b> It constrains nothing: the solver does not see it, and it is deleted with its point or its element (deleting it leaves the element).</p>
<p><b>Export.</b> It appears in the SVG and the DXF, with the formula drawn.</p>
</details>
</details>`,splines:`<details data-ch="splines"><summary>Splines and paths (cams and trajectories)</summary>
<p>Free curves that pass through points of the drawing, the path of a moving point and offset curves, the basis of cams and trajectories.</p>
<p>A spline is a <b>cubic B-spline</b> that passes through real points of the drawing.</p>
<ul><li><b>Open:</b> zero curvature at the ends.</li><li><b>Closed:</b> periodic, smooth all the way around, with no corner at the joint.</li></ul>
<p>Those points behave as free points until you constrain them.</p>
<details><summary>It is a first-class element</summary>
<p>A spline can have points on it, intersections and tangencies with lines, circles and arcs.</p>
<p>The solver solves these relationships exactly, not approximately, together with the rest of the drawing.</p>
</details>
<details><summary>Deformation</summary>
<p>Drag a point of the spline, or a point attached to it. The curve deforms and the rest of the drawing follows.</p>
<p><b>Follower.</b> A follower (for example, a point on the spline and on a straight line) runs along the profile while you move the line.</p>
<ul><li><b>Open spline:</b> a point attached to an open spline cannot go beyond its ends. If you try, the app warns of a conflict and undoes the move.</li><li><b>When you release a drag:</b> a spline with relations recalculates its internal parameters, so that it does not ripple if the points moved a lot. Its shape may change slightly.</li></ul>
</details>
<details><summary>Spline button</summary>
<p><span class="hi" data-icon="spline" title="Spline"></span> <b>Spline button</b> (toolbar): tap to draw a spline.</p>
<p><b>Dropdown.</b> Tap the button again or press and hold it to open the <a href="#" data-help="desplegables" data-topic="spline-and-paths">dropdown</a>, which contains:</p>
<ul><li>Trace point</li><li>Clear trace</li><li>Trace to spline</li><li>Close or open</li><li>Offset</li></ul>
<p><b>What it asks for.</b> Trace to spline and Offset ask you for the number of points or the distance when you use them.</p>
</details>
<details><summary>Trace point</summary>
<p><span class="hi" data-icon="trace" title="Trace point"></span> <b>Trace point</b> makes a point draw its path when you move the mechanism.</p>
<p><b>Trace to spline.</b> <span class="hi" data-icon="spline" title="Trace to spline"></span> <b>Trace to spline</b> converts the path (the first turn) into an editable spline.</p>
</details>
<details><summary>Offset</summary>
<p><span class="hi" data-icon="offset" title="Offset"></span> <b>Offset</b> creates a parallel copy at a given distance (for example, the roller radius of a cam). It works with lines, arcs, circles, ellipses, elliptical arcs and splines. Select the elements and pick it in the Spline dropdown.</p>
<p><b>Direction.</b> For circles, arcs and closed contours, a positive distance goes outward. For a line or an open contour it goes to the left of the path (which starts at the oldest element). A negative value goes to the other side.</p>
<p><b>Both sides at once.</b> Enter a positive and a negative value, separated by the drawing's argument separator: <code>3,-2</code> if the decimal mark is a point, and <code>3;-2</code> if it is a comma. Both copies are created, each with its own dimension.</p>
<p><b>Lines, arcs and circles.</b> The copy stays <b>tied to the original</b> with <b>a single dimension</b>: change it and everything updates. Delete it and the curves become free.</p>
<p><b>Contours.</b> If you select several lines and arcs joined at their ends, corners are trimmed or extended. At tangent joints (a fillet, a slot) the original needs its <b>Tangent</b> relation; without it the distance stops being exact when you deform it, and the app warns you.</p>
<p><b>Split and trim.</b> The resulting pieces stay tied to the dimension. The exception: trimming the original where it was tangent to an arc breaks that joint, and the app warns you.</p>
<p><b>Ellipses, elliptical arcs and splines.</b> Their parallel curve is not an ellipse: you get a <b>free spline</b> that approximates it. It does not follow the original.</p>
<p>The app warns if the distance exceeds the curvature radius, and creates nothing if a segment would flip.</p>
</details>
<details><summary>Close / open</summary>
<p><span class="hi" data-icon="spline-closed" title="Close or open the spline"></span> <b>Close / open</b> closes or opens the selected spline.</p>
<p>In the SVG for laser cutting and in the DXF, splines are exported as exact curves.</p>
</details>
<details><summary>Fixed shape of a spline</summary>
<p><b>Fixed shape of a spline</b> (in the spline properties) ties its control points to each other with hidden distances.</p>
<p><b>Effect.</b> The curve moves and turns like a rigid body. It <b>does not deform</b> when something drags one of its points (for example, the profile of a gear tooth that turns with its wheel).</p>
<p><b>Clearing it.</b> Clear the option to edit the curve point by point again.</p>
<p><b>With arrays.</b> Turn it on before copying the spline in an array.</p>
</details>
</details>`,simulaciones:`<details data-ch="simulaciones"><summary>Graphical simulations</summary>
<p>Moving the drawing over time: rotary and linear actuators, the simulation player, graphs of measurements, gears, rack and pinion, and relations that only hold while the elements touch.</p>
<details><summary>Actuators</summary>
<p>The <b>Actuators</b> (group after <a href="#" data-help="seleccionar" data-topic="fillet-f-and-chamfer">Fillet</a>) move the drawing according to time <code>t</code>: <span class="hi" data-icon="act-r" title="Rotary actuator"></span> <b>MR</b> (rotary) and <span class="hi" data-icon="act-l" title="Linear actuator"></span> <b>ML</b> (linear). The <b>Simulation</b> <span class="hi" data-icon="play" title="Simulation"></span> plays them.</p>
<h4>MR (rotary)</h4>
<p>It is defined by choosing the line and the end of it that will be the center of rotation.</p>
<ul><li>Tap them in any order, or select them before choosing the tool.</li><li>It turns counterclockwise by default, or clockwise; the direction is shown by the circular arrow.</li></ul>
<h4>ML (linear)</h4>
<p>It is defined with <b>a line and one of its ends</b>: tap the line and the end that will be the <b>head</b> (in any order), or select them before choosing the tool. The tail is the other end, and the actuator name stays at the midpoint of the line (see <a href="#" data-help="dibujar" data-topic="head-and-tail">Head and tail</a>).</p>
<p>You can also define it with <b>two points</b>: tap (or select) first the <b>tail</b> point and then the <b>head</b> point. A tap on an empty place creates the point.</p>
<h4>Value of the motion</h4>
<p>Each actuator is given a <b>displacement</b> or a <b>speed</b> with respect to time <code>t</code>, in one of these ways:</p>
<ul><li>An expression: <code>90*t</code>, <code>30*sin(2π*t)</code>.</li><li>A "time; value" table.</li></ul>
<h4>Edit and delete</h4>
<p>Tap their label, or their name in the <a href="#" data-help="estilo" data-topic="element-tree">element tree</a> (group "Actuators"), to edit or delete them. The <a href="#" data-help="seleccionar" data-topic="filter">selection filter</a> can turn off "Actuators and graphs".</p>
<p>An actuator can also be on a <a href="#" data-help="estilo" data-topic="layers">layer</a>. When you create it, it takes the current layer, and you change it in its window (<b>Layer</b> field). With the layer hidden, it cannot be seen or touched, but it <b>keeps working</b>: it moves the drawing in the simulation and its values stay available to formulas and graphs.</p>
<h4>Simulation</h4>
<p><b>Simulation</b> opens the time bar: it plays and moves the drawing by solving the constraints. The MR line cannot be fixed horizontal or vertical, and the ML line cannot have its length changed.</p>
<p>The player has:</p>
<ul><li>Step back and step forward.</li><li>Loop (↻).</li><li>Back-and-forth (⇄).</li><li>Speed from 0.5x to 2.0x.</li></ul>
<p>When you stop, the drawing returns to how it was.</p>
<h4>Simulation controller</h4>
<p>A <b>simulation controller</b> is a pill <span class="hi" data-icon="play" title="Simulation"></span> <code>▶ name</code> in the drawing that keeps <b>which actuators it moves</b> and its own <b>end time</b>. Use it to have several mechanisms in one file and play each one separately.</p>
<ul><li><b>Create.</b> In the Actuators group, <b>Controller</b>: tap where it goes. The actuators in the selection (their line, or both their points) are chosen from the start; in the window you can tick or untick others. Pick a name (letters, numbers and <code>_</code>) and the end time.</li><li><b>Play.</b> Tap the <code>▶</code> of the pill: it opens the time bar and moves only its actuators. The other mechanisms stay still. Tapping the name opens its properties (also from the tree, under Actuators).</li><li><b>With no controllers</b>, the usual simulation moves all the actuators. With at least one controller, the <b>Simulation</b> button asks you to tap the <code>▶</code> of one.</li><li><b>What moves.</b> Only what is on its list receives the driving constraint. What is attached to a moving actuator (a dimension, a shared point) moves with it, as always; what is in another unconnected mechanism does not.</li><li><b>When it ends.</b> <code>simend("name")</code> is 1 only in the step in which that controller reaches its end time; <code>simend()</code> without a name, for any. Example: <code>if(simend("clock"); play("alarm"); 0)</code>. See <a href="#" data-help="funcs">simend</a>.</li></ul>
<p>Limits of this version: one controller runs at a time; graphs still use all the actuators and the drawing's end time; the pill cannot be dragged (to move it, delete it and create another).</p>
<h4>Debugging an error</h4>
<p>If the simulation pauses with a notice, or a graph says "Stopped at t = X", the mechanism could not solve that instant: what the actuator asks for does not fit with the constraints, the dimensions and the geometry. The drawing stays at the last state that was solved, and the cause can almost always be seen by looking at it.</p>
<p><b>Getting close to the failure with the player</b></p>
<ol><li>Note the time in the notice. In a graph, X is the first sample that failed: the real limit lies between the previous sample and X.</li><li>Type that time in "to". The player step is 1/100 of the range, so you approach the failure in steps 100 times finer. If it is still coarse, lower "to" again.</li><li>Use step forward until it pauses. Look at the last frame: which element reached its limit.</li><li>The notice says how much the actuator asks for and how far it gets: "ML1 asks for -11.347 and gets as far as ≈ -11.272". That difference is the travel that is missing: either you ask for less, or the drawing must allow more.</li><li>When you finish, put "to" back to its value. It is also the end time of all the graphs and it is kept when you stop: if you leave it short, the graphs stay short.</li></ol>
<p><b>Frequent causes of a simulation that stops</b></p>
<table class="fref"><thead><tr><th>What you see</th><th>Probable cause</th><th>How to check</th><th>What to do</th></tr></thead><tbody><tr><td>It stops halfway through the movement</td><td>An element reached its end: a spring or bar fully stretched, a length that reaches zero, arms lined up</td><td>The last frame: is anything straight, at its stop or with no room left?</td><td>Ask for less movement (for example, a smaller factor in the actuator expression), lengthen the element or move the anchor point away</td></tr><tr><td>It fails from t = 0 or right away</td><td>A constraint prevents the movement: the MR line fixed horizontal or vertical, or the ML length fixed by another relation</td><td>Remove that line's constraints one by one, in a copy of the drawing</td><td>Remove or change that constraint</td></tr><tr><td>"Dimensions with formulas … do not settle"</td><td>Two dimensions with formulas read each other</td><td>Follow the formulas that use measurements of other dimensions</td><td>Break the cycle: one of the two becomes data</td></tr><tr><td>"The result is not a number"</td><td>The actuator expression fails at that t (division by zero, table out of range)</td><td>Evaluate the expression at that t</td><td>Fix the expression or the table</td></tr></tbody></table>
<p>A redundant-constraint notice right when it reaches the stop is usually the same cause: the element ended up straight or at its stop and one relation no longer adds anything.</p>
<p><b>When the failure is in the constraints</b></p>
<ul><li>When dragging a point, "Can't move: the solver doesn't converge" lists the relations that block it. Removing any of them, or all together if the notice says so, unblocks it.</li><li>"Could not do it: it conflicts with other constraints" means the new relation contradicts the existing ones: the drawing stays as it was. If you only want to measure, use a read-only dimension.</li><li>The <b>Redundant</b> button in Constraints checks the ones that add nothing and slow the solver down.</li></ul>
<p><b>When the failure is in the text calculation</b></p>
<ul><li>Formulas read in the <a href="#" data-help="calc" data-topic="reading-order">reading order</a>: a variable defined further down does not exist yet. The notice says so: "is defined after".</li><li>Calculation errors (division by zero, logarithm of zero, root of a negative number, an integral that does not converge) name the operation. Try the text on its own with that value of <code>t</code>.</li><li>A graph that computes no point says so with the name of the relation.</li></ul>
<p><b>A solved case</b>: a spring moved by an ML with <code>(y(t)-xo)*5</code> stopped at t = 0.202. Going through the movement up to that point, the spring ended up straight: the factor 5 asked for more stretch than the drawing allowed. It is solved with a smaller factor or a longer spring.</p>
</details>
<details><summary>Graphs</summary>
<p>The <b>Graphs</b> tool <span class="hi" data-icon="graph" title="Graph"></span> (actuator group) draws relations between variables. Tap where the lower left corner goes and type the relations.</p>
<h4>Relations</h4>
<p>They are written "variable1 vs variable2", one per line. The first goes on the vertical axis.</p>
<ul><li>With actuators and time: <code>MR1 vs t</code>, <code>MR1.v vs t</code>, <code>D1 vs t</code>.</li><li>With two vectors of the same size, by name or with an expression (with <code>x:0..1;10</code> and <code>f(x):x.^2</code>): <code>f(x) vs x</code>, <code>x.^2 vs x</code>, <code>sin(x) vs x</code>.</li></ul>
<p><b>Variables.</b> You can use:</p>
<ul><li><code>t</code>.</li><li>The actuators (<code>MR1</code>, <code>ML1</code>); their speed with <code>.v</code>, for example <code>ML1.v</code>.</li><li>The named dimensions.</li><li>The variables of the texts.</li><li>The vectors.</li></ul>
<p><b>Operations.</b> Each side accepts operations and functions with those variables: <code>p1.x/p1.y vs t</code>, <code>ML1.d-p1.x vs t</code>.</p>
<p><b>Reading order.</b> The graph is read at its place on the page, like a dimension with a formula, following the <a href="#" data-help="calc" data-topic="reading-order">reading order</a>: from top to bottom and, within a row, from left to right, by its upper left corner. It sees the variables and functions defined <b>before</b> it. What is defined or redefined further down does not affect it.</p>
<p><b>Time.</b> The time <code>t</code> is defined only by the simulation player (its "to"): the graph no longer has an end time.</p>
<h4>The x variable</h4>
<p>The <b>x</b> belongs to each graph.</p>
<ul><li>If the drawing already defines <code>x</code> before the graph (a range or a vector), those values are used one by one.</li><li>If not, the graph uses a generic vector of <i>Samples</i> values between the limits of its <b>x1</b> axis (from −10 to 10 if you do not set them), so <code>sin(x)/x vs x</code> is drawn without defining anything.</li></ul>
<p>What you see is what gets sampled: with <code>x'cm</code> and the axis from 0 to 900 mm, x goes from 0 to 90 cm.</p>
<h4>Functions of x and y: contour lines</h4>
<p>A relation <b>without «vs»</b> that uses <code>x</code> and <code>y</code> (undefined) draws the <b>contour lines</b> of that function: <code>h(x,y)</code>, or <code>phi(x,y)</code> with a function defined in the drawing.</p>
<ul><li><b>Window.</b> The x window is the limits of the <b>x1</b> axis and the y window, those of the <b>y1</b> axis (from −10 to 10 if you set none). With the function already drawn, moving or zooming the window computes it again.</li><li><b>Automatic levels.</b> About 8, with "round" values, ignoring outliers (near a singularity the function overflows and would flatten the rest). Each curve carries its value and a color, from blue to red.</li><li><b>Chosen levels.</b> With <code>=</code>: <code>h(x,y)=2</code>, <code>h(x,y)=[1,2,5]</code>, <code>h(x,y)=0..0.5..3</code> or <code>h(x,y)=0..3;7</code> (like a range in a definition). The levels are fixed numbers: they do not see <code>x</code> or <code>y</code>.</li><li><b>Style.</b> A style in quotes chooses a single color and the line: <code>h(x,y)=[1,2] "r--"</code>.</li><li><b>Resolution.</b> It adapts to how costly the function is to compute. It starts with a coarse grid and then, repeatedly, halves only the cells that cross a level or sit at the edge of where the function exists (like <code>ln(0)</code>). <i>Samples</i> scales the resolution in proportion (100 is automatic, 300 gives three times the points per side). The computation is split among the device's cores (Web Workers), so the screen does not freeze. A drawing that reads saved data (<code>rfile</code>, <code>importData</code>) is computed in the page.</li><li><b>Gaps.</b> Where the function fails (an <code>ln</code> of a negative number) nothing is drawn; the rest continues.</li></ul>
<p>A relation of x and y can go next to other «y vs x» relations in the same graph. It cannot be combined with <code>t</code> or actuators, and <code>x</code> and <code>y</code> must not be defined in the drawing.</p>
<h4>Color maps and arrows</h4>
<p><code>Map</code> and <code>Arrows</code> draw a field: something that has a value at every point. They work with your formulas and with the <a href="#" data-help="archivo" data-topic="solving-without-leaving-a-cad">results of femsolve</a>.</p>
<table class="fref"><thead><tr><th>You type</th><th>You see</th></tr></thead><tbody><tr><td><code>Map(x^2+y^2)</code></td><td>Colors by value, with their scale next to them.</td></tr><tr><td><code>Arrows([-y; x])</code></td><td>An arrow at each point, with the direction and magnitude of the vector.</td></tr><tr><td><code>Map(S.vm)</code></td><td>The same map, with a femsolve result: stress, temperature, voltage…</td></tr><tr><td><code>Arrows(S.E_{c})</code></td><td>An electric field, a current or a heat flux.</td></tr><tr><td><code>Map(S.vm; 50*S.u)</code></td><td>The map on the deformed part. You choose the factor, here 50. The original shape stays dashed.</td></tr><tr><td><code>S.v=[0.2, 0.5, 0.8]</code></td><td>Contour lines, as with any function.</td></tr></tbody></table>
<ul><li><b>Several layers.</b> Put one per line in the same graph. The color always stays at the bottom.</li><li><b>Chosen colors.</b> With <code>=</code> you type the limits between one color and the next: <code>Map(S.vm)=0..50..300</code>. What falls outside takes the end color. Use it to compare two maps on the same scale.</li><li><b>Map palette.</b> Pick one in the style list or type its name in quotes at the end. <code>Map(S.vm)</code> uses <code>viridis</code> (purple to yellow). Try <code>Map(S.vm) "jet"</code> (blue, green, yellow and red), <code>Map(S.T) "hot"</code> (black, red, yellow and white) or <code>Map(S.vm) "gray"</code> for grayscale printing.</li><li><b>Signed values.</b> In <code>Map(S.σ_(1)) "coolwarm"</code>, blue indicates negative values, red positive values and white marks zero even with asymmetric limits. You can combine levels and a palette, for example <code>Map(S.σ_(1))=-50..10..100 "coolwarm"</code>.</li><li><b>Color scale.</b> Above and below it shows the exact maximum and minimum of the field. They are the same as <code>max(vm)</code> and <code>min(vm)</code>.</li><li><b>Arrows.</b> The legend says how much the longest one is worth. If it ends in «or more», the few that exceed it are drawn at that same length: next to a corner the field grows a lot and would leave the others invisible. <i>Samples</i> changes how many there are, and a style picks the color: <code>Arrows(S.E_{c}) "r"</code>.</li><li><b>A vector has no single color.</b> Use its size, <code>Map(norm(S.u))</code>, or a component: <code>Map(S.u_x)</code>, <code>Map((S.u_{1})_y)</code>, <code>Map(S.σ_(1))</code>.</li><li><b>Operations.</b> They combine with formulas of <code>x</code> and <code>y</code>, for example to see how far a result is from the exact solution. There, <code>x</code> and <code>y</code> are the numbers on the axes.</li><li><b>Same scale in x and y.</b> With a femsolve result the part is never distorted, and its axes are in real millimeters, from the lower left corner of the part or from <a href="#" data-help="archivo" data-topic="the-origin-of-the-model">the origin you choose</a>. In other graphs you choose it in their properties.</li></ul>
<p>femsolve maps support lines and surfaces, including mixed meshes, for <code>Steady</code>, <code>Iterate</code> and the final step of <code>Transient</code>. View <code>Harmonic</code> and <code>Modes</code> maps in ONELAB.</p>
<h4>Maps and diagrams on lines</h4>
<p>In the <a href="#" data-example="grua-1d">two-bar crane</a>, <code>Map(S.N) "coolwarm 9px"</code> shows axial force. The bars share a node and each retains its own force there. The red bar is in tension and the blue bar in compression.</p>
<ul><li><b>Width.</b> Choose between 1 and 40 pixels in the graph styles. The default is 6 and stays fixed while zooming. This setting only affects lines. A thin outline separates them from the background, so a white color is also visible.</li><li><b>Color and deformation.</b> Color bands use linear interpolation between consecutive samples. <code>Map(norm(S.u); 100*S.u) "jet"</code> magnifies displacement by a factor of 100. The original shape is dashed. <code>Arrows(S.u)</code> places arrows along the elements.</li><li><b>Diagram.</b> <code>Diagram(S.N)</code> plots a scalar field perpendicular to each element. Positive values go up, to the left on a vertical line and outward on a smooth loop or a closed outline that follows a surface boundary in the mesh. In a triangular truss or a square frame without a surface, each bar keeps its own side and sign even when you close the shape. Each bar or arc in the drawing retains its identity even when Gmsh splits it into several elements. Two distinct straight bars get separate diagrams. Where a curve meets another curve or a straight bar tangentially, the diagram continues on the same side. When you open a drawing with older line maps, A-CAD recomputes them once. Each positive or negative zone gets a <code>+</code> or <code>-</code> sign. The diagram labels the overall maximum and minimum. The diagram displays magnitudes up to 10⁻¹² of the maximum absolute value in the series as zero, without a sign. The automatic maximum height is 15% of the model size. <code>Diagram(S.N; 120) "r"</code> sets this height to 120 mm and uses red. A negative height flips the side.</li><li><b>Levels.</b> <code>S.T=[50, 70]</code> marks with a circle the points of the line that have those values.</li><li><b>Other fields.</b> You can also plot the temperature along a conductor with <code>Map(S.T) "hot"</code> or <code>Diagram(S.T)</code> if the model requests the field <code>T</code>. The results list may contain maps alone.</li></ul>
<h4>Axes and window</h4>
<p><b>With no limits on x1 and an x with units</b>, the graph <b>fits itself automatically</b>: the window goes from 0 to the largest of the measurements with that magnitude that the relation reads, also inside its functions (with a beam of L = 900 mm, from 0 to 900 mm).</p>
<p><b>If there are no such measurements</b> (an x without units, or cuts written as numbers, <code>fsn(x, 0.5, 0)</code>), the window is the part of the range where the curve does something (jumps, kinks or curvature): outside it, the curve is constant or straight.</p>
<p><b>A curve that does something over the whole range</b> (<code>sin(x)/x</code>, <code>x^2</code>) stays from −10 to 10.</p>
<p><b>With no limits on y</b>, the y window is that of what is seen in the x window.</p>
<h4>Graph controls</h4>
<p>With the graph selected (a tap, or when dragging it), controls appear on its sides; unselected, it looks clean, only the graph. There are four elastic sliders:</p>
<ul><li>Top: horizontal pan (⇆).</li><li>Right: vertical pan (⇅).</li><li>Bottom: horizontal zoom (↔).</li><li>Left: vertical zoom (↕).</li></ul>
<p>While you hold a slider away from the center, the window changes: it moves (to the right or upward, or the opposite) or zooms in (right or up) or out. It changes faster the further you move the slider. The pan is slow near the center, for fine adjustment. When you release the slider, it returns to the center.</p>
<p>The <b>⤢ Fit</b> button in the upper right corner puts all the axes in automatic limits with one tap (the saved view does not change).</p>
<p>Moving or zooming the window changes the axis limits (also in the graph's properties) and a generic x is recalculated within them.</p>
<h4>Saved view</h4>
<p>A double tap on a slider returns that axis to the <b>saved view</b>.</p>
<ul><li><b>Saving it:</b> leave the graph at the position and zoom you want and tap the round button in the corner, between the zoom sliders (it fills in and saves the limits of x1 and y1). Afterwards you can move and zoom freely and the double tap recovers it.</li><li><b>Deleting it:</b> a double tap on that button deletes the saved view.</li><li><b>Without a saved view,</b> the double tap on a slider returns the axis to automatic limits.</li></ul>
<h4>Secondary axes</h4>
<p>At the end of the line, <code>@y2</code>, <code>@x2</code> or <code>@x2 y2</code> draw the relation on the secondary axes: x1 bottom, x2 top, y1 left, y2 right.</p>
<h4>Style of each relation</h4>
<p>It goes in quotes at the end of the relation, and combines:</p>
<ul><li><b>Color:</b> <code>r g b c m y k w</code> or <code>#rrggbb</code>; <code>k</code> is the text color.</li><li><b>Line:</b> <code>-</code> solid, <code>--</code> dashed, <code>:</code> dotted, <code>-.</code> dash-dot.</li><li><b>Symbol:</b> <code>o + * . x s d ^ v &gt; &lt; p h</code> (circle, plus, asterisk, point, cross, square, diamond, triangles, star and hexagon).</li></ul>
<p>Examples:</p>
<ul><li><code>σ vs N "rx"</code>: a red cross with no line.</li><li><code>y vs x "k--d"</code>: black dashed with diamonds.</li><li><code>Y vs X "o"</code>: only circles, a <b>scatter plot</b>, to see how data are distributed (for example, from <code>randn</code>).</li></ul>
<p>With a symbol and no line, the line is not drawn. Without quotes, a solid line in the color that comes next in order. A relation of a single point without a symbol is marked with a circle.</p>
<p>In the graph's properties, below the relations, each one has its lists of color, line and symbol, which write that style.</p>
<h4>Properties</h4>
<p>Tap a graph to select it (it is highlighted): drag it to move it and drag its edges or corners to resize it.</p>
<p>A double tap opens its <a href="#" data-help="seleccionar" data-topic="properties">properties</a>:</p>
<ul><li>Title.</li><li>Relations.</li><li>Samples.</li><li>Position.</li><li>Size.</li><li>For each axis: its free name (for example <code>p12.x [cm]</code>, which serves as documentation because the axes do not show units), linear or logarithmic scale, minimum and maximum, and major and minor divisions.</li></ul>
<h4>Points with a trajectory</h4>
<p>Points with <a href="#" data-help="splines" data-topic="trace-point">"Trace point"</a> draw their trajectory when the simulation runs and keep it when you stop it.</p>
</details>
<details><summary>Tables</summary>
<p>The <b>Table</b> tool <span class="hi" data-icon="table" title="Table"></span> (actuators group, next to the graph) draws the result of an expression as a table. Tap where its <b>top-left corner</b> goes; the properties box opens. Double tap to edit it later; drag to move it and use the trash to delete it. Its size comes from the content.</p>
<h4>Data</h4>
<p>Each entry is an <b>expression evaluated where the table sits</b>, like a dimension with a formula: it sees the variables defined before it in the <a href="#" data-help="calc">reading order</a>. If the table is above the definition it uses, it warns "I don't recognize…".</p>
<ul><li><b>Data</b> (required): a matrix, for example <code>calendar(2026)</code>. A cell that holds another matrix is drawn as a <b>sub-table</b>, with its cell's style.</li><li><b>Header</b>, <b>Left column</b>, <b>Right column</b> and <b>Footer</b> (optional and separate: a table does not always have them). A header or footer with more columns than the data, or a column with more rows, is an error.</li><li><b>Title</b> and <b>Note</b>: free text with the keys <code>%T</code> (the data expression), <code>%S</code> (size, <code>3×4</code>), <code>%R</code> (rows) and <code>%C</code> (columns).</li><li><b>Max. rows</b> and <b>Max. columns</b>: cut a large matrix; a "… R×C" row says so.</li><li>The <b>Variables</b> list inserts the name of a variable or function into the field you were typing in.</li></ul>
<h4>Style by zone</h4>
<p>Pick the zone (data, header, left column, right column, footer) and set its <b>font</b> (empty: the table's), alignment, bold, <b>decimals</b>, font <b>size</b> (a multiple of the table's: 2 doubles it), text color and background. In the data, <b>Background 2</b> paints alternate rows. A background without its own text color uses black or white, whichever reads better.</p>
<h4>Frame and margins</h4>
<ul><li><b>Outer border</b> and <b>separators</b> (of rows, of columns or both) with their weight, and the line color.</li><li>Horizontal and vertical <b>margin</b> of the cells, the <b>table font</b> and the font size in px.</li><li><b>Default style</b> saves this table's style for new ones (saved in the browser, not in the drawing).</li></ul>
<h4>Highlighting</h4>
<p>A <b>rule</b> paints the data cells where its condition holds. It is written with the calculation texts' syntax:</p>
<ul><li><code>v</code> is <b>the whole table</b> (the data value), so <code>v_(i,j)</code> is the cell at position <code>(i,j)</code>. In a rule, <code>i</code> and <code>j</code> are the row and column (from 1) of the cell being tested: <code>v_(i,j)&gt;100</code> paints the cells whose content exceeds 100.</li><li>A cell holding a sub-table is reached as usual: <code>(v_(i,j))_(m,n)</code>. Here <code>(m,n)</code> is the position inside that sub-table (and <code>(p,q)</code> one level deeper). For example, <code>strcmp((v_(i,j))_(m,n); "[Vie]")==1</code> paints the «[Vie]» cells of every sub-table; with <code>i==2 and j==2 and …</code> only those of the sub-table at position (2,2).</li><li>Function arguments are separated by <code>;</code>, as everywhere in the app.</li><li>An index written with <b>numbers</b> pins the cell: <code>(v_(2,2))_(m,n)=="[Vie]"</code> paints only inside the sub-table at position (2,2) (without it, it would paint that position in every one), and <code>(v_(2,2))_(4,3)=="[Vie]"</code> only that cell. It holds while the rule does not use <code>i</code>, <code>j</code> (for the first index) or <code>m</code>, <code>n</code> (for the second).</li><li>The rule is computed <b>cell by cell</b>, so it must depend on the position. A condition that gives a whole matrix, like <code>calendar(2026)_(2,2)=="[Vie]"</code> (a matrix of 0 and 1), paints nothing: write <code>i==2 and j==2 and (v_(i,j))_(m,n)=="[Vie]"</code>, or without <code>i==2 and j==2</code> for every sub-table.</li><li><code>i</code>, <code>j</code>, <code>m</code>, <code>n</code>, <code>p</code> and <code>q</code> only hold inside the rule; the drawing's functions you call from it still see their own variables.</li><li>If several rules apply, the last one wins. A rule that cannot be computed in a cell (a text against a number, <code>m</code> and <code>n</code> in a cell without a sub-table) does not apply to that cell; a badly written rule is reported as the table's error.</li><li>Each rule can also set the font <b>size</b>, as a multiple of the zone's.</li></ul>
<p>A <b>cell with its own style</b> (row and column of the data) wins over the rules.</p>
<h4>What is missing</h4>
<p>The table is not exported to SVG or PDF (it comes out in PNG), and a single cell cannot be edited: everything comes from the expressions.</p>
</details>
<details><summary>3D window</summary>
<p>The <b>3D window</b> tool <span class="hi" data-icon="win3d" title="3D window"></span> is in the <b>3D</b> button, at the end of the toolbar. It puts an empty window with three planes on the sheet. You draw sketches on them, and the parts come from the sketches.</p>
<h4>Making a part</h4>
<ol><li>Insert the window: tap where its top-left corner goes.</li><li>Tap a plane to choose it. Tap it again to draw on it.</li><li>Draw the sketch with the tools of the sheet and add a fill.</li><li>On the <b>3D</b> button, tap <b>Extrusion…</b>. Enter how far it goes and press <b>Apply</b>.</li></ol>
<p>The y axis points up. The front plane is (x, y), the top plane is (x, z) and the side plane is (z, y). As you rotate, the planes change sides to stay behind the part.</p>
<h4>Moving and looking</h4>
<p>First select the window, with a tap.</p>
<ul><li><b>Rotate</b>: drag inside it, with one finger or the mouse.</li><li><b>Zoom</b>: with two fingers inside the window, or with the wheel. Two fingers also shift the part.</li><li><b>Move</b>: drag the top strip.</li><li><b>Resize</b>: drag a corner or a side.</li><li><b>Choose</b>: tap a plane, a sketch, a face or an edge. Another tap opens it. Choose the whole part in the tree. What you choose shows in orange, with the Hidden linetype where it is behind the part. <b>Delete</b> removes the chosen sketch or part.</li><li><b>Properties</b>: double-tap the strip to see everything it contains, start a sketch on a parallel plane, fit the view or delete the window.</li></ul>
<p>The planes show when the window is selected or empty. <b>Always show the planes</b> keeps them, also when printing.</p>
<p>The <b>3D</b> group of the <a href="#" data-help="estilo" data-topic="element-tree">element tree</a> has each window with its sketches and its parts. You can also choose, edit and delete them there.</p>
<h4>Sketches</h4>
<p>A sketch is a separate 2D drawing, seen from the front.</p>
<ul><li>You draw with the same tools as on the sheet: lines, circles, constraints and dimensions.</li><li>The coloured axes show where each direction points. What the window already has is shown faintly behind.</li><li><b>Accept</b> returns to the sheet and keeps the changes. <b>Cancel</b> leaves it as it was.</li><li>Inside the sketch, Undo acts only on it. Back on the sheet, a single Undo removes the whole edit.</li><li>A sketch that has no part yet is shown in orange in the window.</li></ul>
<p>The dimensions of the sketch accept variables from the sheet, such as <code>2*D</code>, if they come before the window. Changing <code>D</code> on the sheet changes the part. If the sketch has a dimension with the same name, it uses its own.</p>
<p>Each plane can be shifted: <code>y = 20</code> places a top-plane sketch at that height. It also accepts formulas.</p>
<h4>Sketch on a face</h4>
<p>A flat face also works as a plane: tap it twice and press <b>Draw here</b>. The face shows behind the sketch, with the edges of the part.</p>
<ul><li>The sketch goes with its face. If the height of the part changes, the sketch moves with it, and so does whatever comes from it.</li><li>The point (0, 0) is the origin of the model projected onto the face, not a corner. That keeps the drawing from jumping when the profile changes.</li><li>An extrusion to a positive value comes out of the part and one to a negative value goes into it. Use it to add material or open a hole: see <a href="#" data-help="simulaciones" data-topic="join-subtract-and-intersect">Join, subtract and intersect</a>.</li><li>In the plane dialog, <b>Spacing</b> moves the sketch away from the face. It accepts formulas.</li><li>A curved face does not work. If you delete the line the face comes from, the sketch warns you. If you delete the part, the sketches on its faces and whatever comes from them are deleted too.</li></ul>
<h4>Edges of other parts</h4>
<p>When you draw a sketch, the edges, corners and centers of earlier parts are already in it as fixed lines and points. Use them like any other line: tap one to dimension to it, or choose it together with what you draw and add a constraint, such as tangent or perpendicular.</p>
<ul><li>The ones on the face you draw on show as solid teal lines. The ones behind it are faint and use the Hidden linetype, and a tap prefers those on the face.</li><li>The ones you use show in violet. Only those stay in the sketch.</li><li>They cannot be moved, deleted or resized: what you draw is always what moves. Change them in their part, and the sketch follows.</li><li>A sketch sees the parts made before it.</li><li>A fill can use them as its border. They cannot be a profile as loose lines.</li><li>If an edge you use no longer exists, the sketch keeps its last position, shows it in red and the window warns you.</li></ul>
<p>A circle or an arc seen from an inclined plane would be an ellipse, and for now it does not appear. Neither does an arc seen edge-on. Its center always does.</p>
<h4>Extrusion</h4>
<p><b>Extrusion…</b> <span class="hi" data-icon="extrude" title="Extrusion"></span> gives height to a sketch, along the axis that crosses its plane.</p>
<p>The button opens a panel beside the drawing, or below it on a phone. The panel shows the sketch head-on, so that you can tap what you want to use. Each profile is highlighted and listed under <b>Profile</b>. Another tap, or its ×, removes it. If there is only one possible profile, it is already chosen. <b>Apply</b> creates the operation and <b>Cancel</b> discards it.</p>
<ul><li>With a <b>fill</b> it makes a solid. An outline inside the fill is a hole. The outline may touch itself at a point, such as an arc tangent to the opposite side, but not cross itself. If you delete the fill of a part and create another in the same edit, the part follows it. If there is any doubt, the part warns you and you choose its profile in the panel.</li><li>With <b>lines, arcs or circles</b> it makes a surface, with no volume. One tap takes the whole chain that the line belongs to. To take only one piece, uncheck <b>Extend selection automatically</b>.</li><li><b>Create solid</b> caps the lines, if they close. If they do not, the box is off and the panel says why.</li><li>You can choose several profiles at once, but all fills or all lines. They make a single part, even if they are apart. The area of <code>base</code> and of <code>top</code> is the sum of all of them.</li></ul>
<p><b>From</b> and <b>To</b> accept formulas, such as <code>2*D</code> or <code>8'cm</code>. A number without a unit is in the unit of the drawing. A negative value goes to the other side of the plane.</p>
<p>A window can have several parts, each with its own name.</p>
<p>To change an extrusion, open it in the tree. <b>Choose in the sketch</b> goes back to the sketch to change its profiles.</p>
<h4>Revolution</h4>
<p><b>Revolution…</b> <span class="hi" data-icon="revolve" title="Revolution"></span> revolves a sketch about an axis, for shafts, pulleys, jars and other turned parts. Draw only half: the profile cannot cross the axis, but it can rest on it.</p>
<ul><li>The profile is chosen as in an extrusion.</li><li>The <b>axis</b> is a line of the sketch, normal or construction, or one of the two axes of the sketch. The handiest is a construction line: the panel suggests it by itself, and to choose another you just tap it. For a normal line, press <b>Tap</b> first. The axis is shown in dark orange. An edge of another part does not work: draw a construction line over it.</li><li><b>From</b> and <b>To</b> are angles. A number without a unit is in degrees, and they also accept formulas, such as <code>360/n</code> or <code>pi/2'rad</code>. From 0 to 360 makes the full turn.</li><li>It turns by the right-hand rule, with the thumb along the line, from its first point to the second. A negative value goes the other way. The axes of the sketch point up and to the right.</li><li>The axis line does not count as part of the profile. With <b>Create solid</b>, an open line also works if both its ends are on the axis.</li></ul>
<p>It joins, subtracts, intersects and splits like an extrusion, for example to turn a groove. The faces swept by a line perpendicular to the axis are flat, and you can draw on them. In a partial turn so are <code>base</code> and <code>top</code>; in a full turn they do not exist.</p>
<p>A later sketch shows the outline of the part seen from the side, and its circles seen from the front. The outline of a curved piece of the profile, such as an arc, does not appear for now.</p>
<h4>3D fill</h4>
<p><b>3D fill…</b> <span class="hi" data-icon="surface3d" title="3D fill"></span> makes a surface in a closed outline. The outline can be flat, tilted or warped, and its lines can be in sketches on different planes.</p>
<ol><li>Draw the borders in one or more sketches. Their ends must touch in space.</li><li>In the <b>3D</b> button, tap <b>3D fill…</b>. The window shows every sketch with its points.</li><li>Tap a line. The outline follows itself through the sketches. If an end has more than one way to go, tap the missing lines too.</li><li>Press <b>Apply</b>.</li></ol>
<p><b>Extend selection automatically</b> is what makes one tap find the whole outline. Uncheck it to choose line by line.</p>
<p>You can also tap the corners one by one, or mix points and lines. Between two that do not touch, the fill adds a straight side, shown dashed. So four points of two sketches already give a warped surface. With points, tap them in the order of the outline.</p>
<ul><li>A flat outline gives a flat face. With four sides, two opposite ones straight, it gives the ruled surface between the other two. Otherwise, a smooth surface through all the borders. Curved borders allow many surfaces: if the one you get is not what you want, add a border in between and make two fills.</li><li>The surface follows its sketches and the dimensions of the sheet. If a closed outline opens when a dimension changes, the window warns you.</li><li>In the tree it appears as <code>Sup1</code>. Its faces and borders have names, such as <code>$Superficie.Sup1.C1.area=$</code>.</li><li>The <b>edges of parts</b> also work as borders, even those made by a cut that are not in any sketch. If one face is missing among several surfaces, one tap on a border of the gap finds the whole outline.</li><li>The fill stores which edge it is, not a copy: if the part changes, the surface follows it. If the edge stops existing, the window warns you and you choose the borders again. If you delete the operation that made it, the fill goes with it.</li><li>From sketches you can use lines, arcs and circles. From parts, any edge.</li></ul>
<p><b>Between outlines</b> makes the surface that goes from one outline to another with straight lines, such as a hopper or the transition from a square duct to a round one. Tap the outlines in order. The first or the last can be a point, for a pyramid or a cone. If they are closed, <b>Create solid</b> caps them. If both outlines are open and everything lies in one plane, you get a single flat face.</p>
<p>If two ends are very close but do not touch, the panel tells you how far apart they are and the window circles them in red. Usually a sketch is missing a constraint, such as <b>Horizontal</b>. Fix it before creating a solid.</p>
<h4>Trim surfaces</h4>
<p><b>Trim 3D…</b> <span class="hi" data-icon="trim3d" title="Trim 3D"></span>, in the <b>3D</b> button, removes the leftover pieces, like <b>Trim</b> in the drawing. Surfaces that cross split each other: you do not have to split them first. The pieces of a <a href="#" data-help="simulaciones" data-topic="split-a-part">split part</a> can also be removed.</p>
<p>The panel starts with every surface. Remove from the list the ones you do not want to trim.</p>
<ul><li><b>Is removed:</b> tap the leftover pieces. They turn transparent and red, and the next tap reaches what is behind. If there is nothing behind, the tap brings the piece back.</li><li><b>Is kept:</b> tap only the ones that stay.</li><li><b>Select what sticks out</b> marks at once the pieces with a free border and the ones left free without them. If you make a cube with six large squares that cross, it leaves the cube.</li></ul>
<p>The surfaces become a single part, which <b>Create solid…</b> can then close. Tap <b>Trim</b> in the tree to change the pieces, or delete it to get them back.</p>
<ul><li>The trim follows the dimensions while the surfaces cross in the same way. If they stop crossing, or new pieces appear in place of the chosen ones, the window warns you: edit the trim and choose again.</li></ul>
<p><b>In a split solid</b>, whole regions are removed. Split it with <a href="#" data-help="simulaciones" data-topic="split-a-part">Split 3D…</a> and tap the leftover regions.</p>
<ul><li>If a single region is left, it is a part like any other: you can round the edges of the cut, add material to it or split it again.</li><li>If several are left, the operations you add later are done before the split, as always.</li><li>You cannot remove a single face of a solid.</li></ul>
<h4>Create a solid from surfaces</h4>
<p><b>Create solid…</b> <span class="hi" data-icon="solid3d" title="Create solid"></span>, in the <b>3D</b> button, closes a volume with surfaces you already made. For a tetrahedron, draw its sides in two sketches, make its four faces with <b>3D fill…</b> and tap <b>Create solid…</b>.</p>
<p>The panel starts with every surface. Tap one in the window or in the tree to remove it or add it. Open borders are shown in red: a face is missing there, or two borders do not match. When none is left, give it a name and press <b>Apply</b>.</p>
<ul><li>The surfaces become parts of a single part. In the tree they are under it and can still be edited: the solid follows them.</li><li>So do the formulas. The area of a surface with one face, such as <code>$Superficie2.area=$</code>, becomes the area of that face, such as <code>$Tetraedro.Sup2.C1.area=$</code>.</li><li>To remove the volume, delete <b>Create solid</b> in the tree. The surfaces stay joined as one open part.</li><li>Each surface keeps its trims and splits, and they are done on it alone, before joining it to the others.</li></ul>
<h4>Join, subtract and intersect</h4>
<p>In the extrusion or revolution panel, <b>Operation</b> appears once there is a part and says what to do:</p>
<ul><li><b>New part</b>: it stays separate, with its own name.</li><li><b>Join to a part</b>: adds material to it. This is what is suggested when the sketch is on a face.</li><li><b>Subtract from a part</b>: removes material, for a hole, a slot or a pocket. In a sketch on a face, a negative value in <b>To</b> goes into the part.</li><li><b>Intersect with a part</b>: keeps only what the two share.</li></ul>
<p>The part keeps its name, and <code>$Part.vol=$</code> gives the volume of the result. In the tree, each operation is under its part, in the order it was made. You can choose it, to see which region of the part came from it, edit it and delete it. You can also change the operation of an extrusion you already made, for example to join two parts. A part that already has operations cannot become a piece of another.</p>
<ul><li>A face keeps its name even if a hole is opened in it or it is split in two. In that case its area is the sum of the pieces.</li><li>The faces of an operation can also be named and drawn on, such as the floor of a pocket. Without a name, they show the automatic one, such as <code>Ext2.C1</code>.</li><li>If the operation does not touch the part or removes nothing from it, the window warns you, the tree marks which one it is and you still see the part as it was before. It is almost always going the wrong way.</li><li>Faces that end up at the same level merge into one. It shows the name of the oldest one and, in formulas, answers to both, with the whole area. Two equal cylinders, one after the other, merge too.</li><li>If you drew a side as two segments, its two faces stay separate. See <a href="#" data-help="simulaciones" data-topic="merge-faces">Merge faces</a>.</li><li>In a sketch, the reference edges are those of each whole extrusion, even where another operation removed material.</li></ul>
<h4>Fillets and chamfers</h4>
<p>The <b>3D</b> button has <b>3D fillet…</b> <span class="hi" data-icon="fillet3d" title="3D fillet"></span> and <b>3D chamfer…</b> <span class="hi" data-icon="chamfer3d" title="3D chamfer"></span>. Tap the edges in the window or in the tree, enter the radius or the distance and press <b>Apply</b>. Another tap removes an edge. The value can be a formula, such as <code>R</code> or <code>t/2</code>, and applies to all of them. You can also tap an edge twice and press <b>Round</b> or <b>Chamfer</b>.</p>
<ul><li>Edges that continue one without a corner are included automatically, such as the whole rim of a plate with rounded corners.</li><li>The chamfer removes the same distance on both faces.</li><li>In the tree it appears as <code>Red1</code> or <code>Cha1</code>, under its part. There you can change its value, its edges or its type, and delete it. Each new face has a name, such as <code>$Pieza.Red1.C1.area=$</code>.</li><li>It takes its place among the features: what you add later is not rounded. Splits always go last, and the edges they make cannot be rounded for now.</li><li>If the value does not fit, the window warns you and still shows the previous part. The radius can be equal to the thickness, or to half the width for a fully rounded end: the face that disappears is no longer in the list.</li><li>If another feature removes one of its edges, the window says which one is missing. Remove it in the fillet panel.</li><li>A later sketch sees the original edges, without rounding. You cannot draw on the face of a chamfer yet.</li></ul>
<h4>Split a part</h4>
<p><b>Split 3D…</b> <span class="hi" data-icon="split3d" title="Split 3D"></span>, in the <b>3D</b> button, splits a part with the lines of a sketch, without removing material. Draw the sketch on a plane or on a face. A solid is separated into regions and a surface, into pieces you can then <a href="#" data-help="simulaciones" data-topic="trim-surfaces">trim</a>. Use it to give each region a different material, or to mark on a face the area where a load goes.</p>
<ul><li>In <b>Reach</b>, <b>Goes through the part</b> cuts it completely to both sides of the sketch. <b>Between two distances</b> uses <b>From</b> and <b>To</b>, for example to split only one face of a solid. On a surface the distances do not change the result as long as the cut reaches it.</li><li>If the cut goes through a solid, there are two regions that share the wall. In the tree they are <code>Div1.R1</code>, the one inside the profile, and <code>Div1.R2</code>, the one outside. With an open line, <code>R1</code> is the one on the left as you follow it.</li><li>If it only touches a face, or goes in without reaching the other side, that face is divided and there is still one volume. With a fill you do get two regions, because it also separates the bottom.</li><li>An open line has to cross the part from side to side. If it ends inside, the window warns you: extend it.</li></ul>
<p><code>$Part.Div1.R1.vol=$</code> gives the volume of a region. The volume of the part and its outer area do not change. The piece of a face that stays outside keeps its name, and the one inside gets a new one.</p>
<p>On a surface, the split is done in its place, and its line must cross it from edge to edge. On a solid, splits are done at the end, on the part with all its other operations, even if they come earlier in the tree. If you add material later, the extrusion may no longer go through: change <b>To</b>.</p>
<h4>Merge faces</h4>
<p><b>Merge faces…</b> <span class="hi" data-icon="merge3d" title="Merge faces"></span>, in the <b>3D</b> button, makes one out of several neighbouring faces on the same surface. Tap one and the panel says which ones it can be merged with. <b>Add the neighbours</b> takes them all.</p>
<p>It works with flat and cylindrical faces, and with the pieces of a warped surface that was split. Two different warped surfaces do not merge even if they touch: make a new fill with the outline of both.</p>
<p>You can also start from a face. When a face has neighbours on its same surface, its box shows them. Tick the ones you want and tap <b>Merge faces</b>: they become one, with the name of the oldest, and formulas that use the other still work. For example, the two faces of a side drawn as two segments.</p>
<p>It stays in the tree as an operation. To separate them again, delete it. Two faces separated by the wall of a split cannot be merged: delete the split.</p>
<h4>Faces and edges</h4>
<p>Faces and edges come from the part: you can look at them, name them and use them in formulas, but not move or delete them. One tap chooses the one under your finger and another opens its box, with its area or length, its name, <b>Edit part</b> and, on a flat face, <b>Draw here</b>.</p>
<p>Every face and edge has an automatic name, made of the operation that created it and a number: <code>Ext1.C3</code> is face 3 of the first extrusion and <code>Ext2.A1</code>, an edge of the second. The letters are the same in both languages: <code>C</code> for a face, <code>A</code> for an edge and <code>R</code> for a region. <code>Ext</code> is an extrusion, also one that removes material, <code>Rev</code>, a revolution, <code>Sup</code>, a fill, <code>Div</code>, a split, <code>Red</code>, a fillet, and <code>Cha</code>, a chamfer. They work in formulas, after the name of the part:</p>
<table class="fref"><thead><tr><th>Formula</th><th>What it gives</th></tr></thead><tbody><tr><td><code>$Part.Ext1.C3.area=$</code></td><td>The area of a face</td></tr><tr><td><code>$Part.Ext2.top.area=$</code></td><td>The area of an end</td></tr><tr><td><code>$Part.Ext2.A1.L=$</code></td><td>The length of an edge</td></tr><tr><td><code>$Part.Div1.R1.vol=$</code></td><td>The volume of a region</td></tr></tbody></table>
<p>The numbers do not change when you delete other faces or operations, and they are not used again. In the extrusion panel, <b>Operation name</b> changes <code>Ext2</code> to another, such as <code>Support</code>, and formulas follow. An edge between two operations belongs to the most recent one.</p>
<p>For a shorter name, give it one. It comes from the sketch:</p>
<table class="fref"><thead><tr><th>In the sketch</th><th>In the part</th><th>Example</th></tr></thead><tbody><tr><td>A line named <code>Tissue</code></td><td>The face that line sweeps</td><td><code>$Part.Tissue.area=$</code></td></tr><tr><td>A point named <code>Rim</code></td><td>The edge that point sweeps</td><td><code>$Part.Rim.L=$</code></td></tr><tr><td>The fill</td><td>The end faces, <code>base</code> and <code>top</code>. Those of an operation also need its name, as in <code>Part.Ext2.top</code></td><td><code>$Part.top.area=$</code></td></tr></tbody></table>
<p><code>base</code> is the face at <b>From</b> and <code>top</code>, the face at <b>To</b>. You can rename them, and also name the edge between two faces. Changing the name in the box changes the one of the line or point in the sketch, and formulas follow. Two in the same part cannot share a name.</p>
<p>The name survives changes in size. If you delete the line and draw another, the new face does not have it, and its automatic number is different too. A formula that used the previous one warns you.</p>
<h4>The volume on the sheet</h4>
<p>Each part is a variable with its name. <code>$Cilindro.vol=$</code> shows its volume and <code>$Cilindro.area=$</code>, the area of all its faces. They work in any formula, for example <code>$m:ρ*Cilindro.vol$</code>.</p>
<p>Reading order matters: what the window uses goes before it, and what uses the part goes after it. While the part is being calculated you see “…”.</p>
<p>The program that makes the solids downloads the first time, about 7 MB. After that it works offline. If the download fails, tap the window to try again.</p>
</details>
<details><summary>Gear</summary>
<p><b>Gear</b> (Constraints group) links the rotation of two gears with a rotation ratio.</p>
<h4>Creating the relation</h4>
<ol><li>First position the gears by hand, with the teeth not interfering.</li><li>Select 2 lines, one rigid with each gear (for example the radius of each one that starts at the fixed center).</li><li>Type the rotation ratio and create the relation.</li></ol>
<p>The pose at that moment is the starting point and from then on the rotation of both is governed by the ratio.</p>
<h4>The rotation ratio</h4>
<ul><li>It is negative if they turn in opposite directions.</li><li>It accepts a formula, e.g. <code>-17/34</code>. If the formula uses <b>drawing variables</b> (<code>-L/r</code>), the ratio follows them: changing <code>r</code> or <code>L</code> recalculates it, and the current pose becomes the starting point (the gear does not jump). A variable that does not exist gives a clear error.</li><li>With equal modules it is −z1/z2, or the ratio of the pitch or base diameters, not of the outside ones.</li><li><b>To correct it</b>, double-click (or double-tap) the label of the relation (<code>G1</code>, <code>G2</code>…). The ratio opens with its current value (<code>7/3</code> if it is a simple fraction). On accepting, the pose at that moment becomes the starting point, as when it was created. It can be undone.</li></ul>
<h4>Use and conditions</h4>
<p>Drag any point of one of the gears and the other turns with the ratio, for several turns.</p>
<p>If a fixed point keeps one from turning, neither turns: the app tells you which point to release. The same with a rack.</p>
<p>Conditions: each gear turns around a fixed point (the end of the line that coincides with it) and its points are tied to the center, like those of a <a href="#" data-help="dividir" data-topic="circular-array">circular array</a>.</p>
<p>It does not model tooth contact. If the ratio is a formula of variables (<code>-z1/z2</code>), changing <code>z</code> or <code>m</code> updates it automatically. If it is a fixed number, position again and create the relation again.</p>
</details>
<details><summary>Rack</summary>
<p><b>Rack</b> <span class="hi" data-icon="rack" title="Rack"></span> (wheel and rack, Constraints group) links the rotation of a wheel with the advance of a point.</p>
<h4>Creating the relation</h4>
<p>Select, in this order:</p>
<ol><li>The radial line of the wheel.</li><li>The line of the rack (or the ground).</li><li>The point that advances.</li></ol>
<p>Then type the ratio.</p>
<h4>The ratio</h4>
<p>It is how far the point advances for each radian the wheel turns (signed; the radius of the wheel). A wheel rolling to the right on the ground turns clockwise, so the ratio is −radius.</p>
<p>The ratio can also be a formula of variables (<code>-R</code>): it is recalculated when <code>R</code> changes. To correct it, double-click (or double-tap) the label of the relation (<code>Cr1</code>, <code>Cr2</code>…). With the new ratio the point that advances must still be the center of the wheel (at |ratio| from the rack line); if not, the app says so and changes nothing.</p>
<h4>Which point to choose</h4>
<ul><li>For a wheel rolling without slipping, the point is its <b>center</b>, not a point on the rim. The app checks this: if you chose the end of the wheel line at the rim, it uses the other end.</li><li>For a pinion with its rack, a point of the rack.</li></ul>
<h4>Use and conditions</h4>
<p>Drag the wheel or the point and the other moves with the ratio.</p>
<ul><li>The pinion must turn around a fixed point (or one tied to a fixed point with <a href="#" data-help="restricciones" data-topic="coincident">"Coincident"</a>).</li><li>The rack line gives the direction of advance.</li><li>It does not model tooth contact.</li></ul>
</details>
<details><summary>Finite relations</summary>
<p><b>Finite relations</b> ("Only within limits", in the <a href="#" data-help="seleccionar" data-topic="properties">properties</a> of an element, in the list of its constraints) make a relation hold only while the elements touch.</p>
<h4>By default and with the box checked</h4>
<ul><li><b>By default,</b> a tangency, a point on a line or on an arc holds even if the elements are not seen in contact (for the solver, lines and circles are infinite).</li><li><b>With the box checked,</b> the relation only holds while the elements <b>touch graphically</b>: their contact point falls within the limits (the segment between its ends, the sweep of the arc) and the separation is almost zero. Outside that, the elements are left free.</li></ul>
<p>If they cross within a single step, the contact is still captured.</p>
<h4>Stop at edges</h4>
<p>With <b>Stop at edges</b> (it appears when you check "Only within limits") the element is not left free when it goes out through an edge: it stops there and the relation resumes when it goes back inside.</p>
<ul><li>The point stays at the end of the segment or of the arc.</li><li>In a tangency, the end of the segment or of the arc rests on the other element.</li></ul>
<h4>Example: Geneva drive</h4>
<p>It is useful for slots and contacts that begin and end. A Geneva drive is built with a finite "point on line" relation between the pin and each slot (the drive advances one slot per turn of the driver).</p>
<p>With ideal geometry (a/d = sin(π/n)) the pin enters head-on through the mouth; with any other, it enters from the side and the drive makes a jump when capturing it.</p>
<h4>Where it is available</h4>
<ul><li>Point on line.</li><li>Point on circle or arc.</li><li>Line-circle or arc tangent.</li><li>Tangent between arcs.</li></ul>
</details>
<details><summary>Libraries</summary>
<p>A <b>Library</b> is a document with functions, scripts and tables that you want to use in others.</p>
<h4>Creating a library</h4>
<p>In <b>Settings → Library</b> check "It is a library" and fill in its card:</p>
<ul><li>Name.</li><li><b>Alias</b> (a short prefix, e.g. <code>UF</code>).</li><li><b>Unit</b>: <b>mm</b> or <b>in</b>, the unit the library's unitless numbers are written in (8 is 8 mm or 8 in). It is declared explicitly when you tick "Es una biblioteca". Inserting it into a drawing with another unit gives a warning and changes no number: to make it work in any, write lengths with a unit (<code>8'mm</code>).</li><li>Author.</li><li>Description.</li><li>What is <b>public</b>: by default, its functions and scripts. What those need travels too, as private, and the examples do not travel.</li></ul>
<h4>Saving</h4>
<p>"Save to <a href="#" data-help="archivo" data-topic="github">GitHub</a>" leaves it in the <code>MyLibrary/</code> folder of the repository, with the extension <code>.acad.lib</code> (before, <code>.alib.json</code>, which still opens and is replaced when saving) and a version that goes up by itself (v1, v2…). If it had been opened from another folder, it offers to send the original to the trash.</p>
<p>"Open from GitHub" has the <b>Libraries</b> tab to reopen it.</p>
<h4>Using it in another document</h4>
<ol><li>Choose <b><a href="#" data-help="archivo" data-topic="file-button">File</a> → Insert library…</b>.</li><li>Choose it and confirm the alias.</li></ol>
<p>A block <code>▸ UtilidadesFatiga (UF) · v3</code> is added, with a copy of its definitions (it works offline).</p>
<p>Its names are used with the alias: <code>UF.C_(surf)(520'MPa, "machined")=</code>, <code>UF.Neuber_(steels)_(1,1)=</code>. The prefix is drawn in gray.</p>
<p>It applies from its place on the page, like any definition, and its functions always use their own tables even if your document has others with the same name.</p>
<h4>Updating</h4>
<p>If the library changes on GitHub, the block shows <code>⟳ v4</code>. In its properties (double tap), "Update" brings in the new version and first tells you which names are added or disappear.</p>
<h4>Decimal separator and angle mode</h4>
<ul><li>If the library uses another decimal separator, it is converted when inserted.</li><li>If it uses another angle mode, the block warns you.</li></ul>
</details>
</details>`,estilo:`<details data-ch="estilo"><summary>Style, layers and view</summary>
<p>Color, line type, width and fills; layers; what the view shows; and the element tree.</p>
<details><summary>Style</summary>
<p><span class="hi" data-icon="palette" title="Style"></span> <b>Style</b> sets the color, the line type and the width. It applies to the selection and to new elements.</p>
<ul><li><b>Color.</b></li><li><b>Line type:</b> continuous, hidden, axis, phantom, dashed, dotted, dash-dot, or a new one with its own pattern.</li><li><b>Width:</b> thin, normal, thick.</li><li><b>Layer:</b> assigns the selection to a layer (or to "None"). It appears when what is selected can carry a layer (lines, circles, arcs, ellipses, splines, fills, texts, dimensions and leader lines). If the elements are on different layers, it says "(various)". It does not change the current layer, which is the one for new things. If you pick a hidden layer, what was assigned gets hidden. It can be undone.</li></ul>
<p><b>Mixed selection.</b> Each property changes only the elements it applies to:</p>
<ul><li><b>Color:</b> it reaches lines, texts and hatches.</li><li><b>Line type and width:</b> they reach the graphics (lines, circles, arcs, ellipses, splines, leader lines and traces). They do not reach the text or the hatch.</li><li><b>Font and height:</b> they reach only the texts. Their rows appear when a text is selected.</li><li><b>Insertion point:</b> it is the nine-point grid, as in the properties window. It also appears with texts selected and changes it for all of them at once. The point stays and each text arranges itself around it.</li></ul>
<p>Rows that do not apply to the selection are dimmed. If the elements have different values, the control says "(various)" and only changes what you choose.</p>
<h4>Default font and height of the file</h4>
<p>In <b>Settings → Document</b>:</p>
<ul><li><b>Default font:</b> for new texts, leader lines and dimensions.</li><li><b>Text height:</b> for new texts and leader lines. In points with a page; otherwise in drawing units.</li></ul>
<p>Both are saved in the file and <b>do not change what is already drawn</b>. With “Last used” and an empty height, new items take the last thing you chose.</p>
<p>With a default set, changing the font or height of a selected item only changes that item. If you change it in the Style panel <b>with nothing selected</b>, new items use it until you reopen the file or change the default.</p>
<p>The <b>dimension font size</b> is set separately: see <a href="#" data-help="cotas" data-topic="dimension-font-size">Dimension font size</a>.</p>
</details>
<details><summary>Arrange texts</summary>
<p>With texts selected, <b>Arrange texts</b> appears: actions that move the texts <b>once</b>, without creating constraints between them (unlike Align and Distribute in Constraints). They help build a document: write above, push down, reorganize equations or move them to another sheet. Everything can be undone.</p>
<ul><li><b>Left, Right, Center:</b> aligns the left edges (with the leftmost), the right edges (with the rightmost) or the centers (with the center of the group). It acts horizontally only.</li><li><b>Top, Middle, Bottom:</b> aligns the top edges (with the highest), the vertical middles (with the middle of the group) or the bottom edges (with the lowest). It is useful, for example, for equations in the same row. It acts vertically only.</li><li><b>Stack:</b> it follows reading order (top to bottom and, at the same height, left to right). Each text goes below the previous one, with the given <b>Spacing</b>. The first one does not move.</li><li><b>Distribute vertically / horizontally:</b> the top and bottom ones (or the leftmost and rightmost) do not move. The ones in between get equal spacing. It needs 3 or more texts.</li><li><b>Open space:</b> moves the selection, and everything at its height or below (texts, graphs and images), down by the given <b>Spacing</b>. It leaves a gap above.</li><li><b>Previous / next page</b> (with a page): takes the text to the same place within the sheet, one sheet up or down.</li></ul>
<p>With a page, the spacing is in millimeters. A text tied to a constraint or to the geometry does not move. It is tied if its point has a constraint, or if it is the point of a line, an arc or a circle. The message says how many stayed.</p>
</details>
<details><summary>Fill / hatch</summary>
<p><span class="hi" data-icon="hatch" title="Fill / hatch"></span> <b>Fill / hatch</b> applies to a closed outline (lines, arcs or a circle).</p>
<p>It can be hatching, cross-hatching or solid, with angle, spacing and opacity.</p>
<p>If you also select an outline inside it, it becomes a hole. A fill can have a <b>Name</b> (double-tap the fill): that makes it the region of a plate when you <a href="#" data-help="archivo" data-topic="plates">export to ONELAB</a>.</p>
</details>
<details><summary>Page</summary>
<p>In Settings → Page you choose the format (Letter, A4 or custom sizes), the width, the height and the margins. Sheets repeat <b>downward</b> from the top edge of the first one. Whatever is drawn <b>above</b> that edge falls outside the page (for example, a script that draws upward from the origin).</p>
<p><b>Fit the page to what is drawn</b> moves the first sheet. Its top edge ends up a margin above the highest thing. Its left edge moves only if what is drawn goes past the sides. It does not touch what is drawn, counts only what is visible (a hidden layer does not) and can be undone. If what is drawn does not fit on one sheet, the notice says how many it takes.</p>
<p>With the <b>imperial</b> system (Settings → Units) <b>1 drawing unit is 1 in</b>: a dimension of "1" without a unit measures 1 in (with SI, 1 mm), and the page, margins, the spacing of "Arrange texts" and the scale and line width of the laser-cut SVG are shown and typed in inches. Switching systems on a drawing with content asks for confirmation: what is drawn <b>keeps its numbers</b> (a line of 100 goes from 100 mm to 100 in), while the page and the text size of dimensions and texts with a page keep their physical size. Libraries and classes saved in mm (e.g. screws) are read in the drawing unit: in inches, "8" would be 8 in.</p>
</details>
<details><summary>Layers</summary>
<p><span class="hi" data-icon="layers" title="Layers"></span> <b>Layers</b> (top left corner of the drawing) opens the list of layers.</p>
<p>At first there are none, and what you draw belongs to no layer.</p>
<h4>Create, choose and delete</h4>
<ul><li><b>Create layer:</b> makes the new layer the <b>current layer</b> (checked circle). Whatever you draw afterwards, including points, texts and fills, goes on it.</li><li><b>None:</b> the "None" row goes back to drawing with no layer.</li><li><b>Delete:</b> the trash can <b>deletes</b> the layer, and its elements become "none".</li><li><b>Rename:</b> you can rename a layer in its row.</li><li><b>Name on screen:</b> when there is a <b>current layer</b>, its name appears under the Layers button.</li></ul>
<h4>Turn off and on</h4>
<p>The eye <b>turns the layer off or on</b>.</p>
<p>When the layer is off, this happens with its elements, with the points used only by them, and with their constraints and dimensions:</p>
<ul><li>They are not visible and cannot be selected.</li><li>They do not cut when <a href="#" data-help="seleccionar" data-topic="trim-x">trimming or extending</a>.</li><li>They are not exported.</li></ul>
<p>They still exist and the solver respects them.</p>
<p>Turning off the current layer leaves you with no current layer.</p>
<h4>Lock</h4>
<p>The padlock <span class="hi" data-icon="lock" title="Lock"></span> <b>locks or unlocks</b> the layer. Its elements are <b>still visible</b>, but they cannot be selected, either by tapping or with a selection box. They are also not edited by accident (not when trimming or extending either). It is useful so that, when you work on another layer, the selection box does not take what is on the layer you already finished. You can still <b>snap</b> to locked elements.</p>
<p>Locking the current layer leaves you with no current layer. A locked layer cannot be the current one until you unlock it. From the tree grouped by layer you can lock it too.</p>
<h4>Change the layer of an element</h4>
<p>To change the layer of an element, double-tap it.</p>
<p>Copy and paste, split and trim keep the layer of the original.</p>
<h4>Dimensions and leaders</h4>
<p><b>Dimensions</b> and <b>leaders</b> also have a layer. When you create them they get the current one, and you change it in their window, with a double tap.</p>
<p>With the layer off they are not visible and are not exported. A dimension still measures or drives through its formula, for example one that moves a part from a calculation.</p>
<p><b>Actuators</b> also have a layer: you change it in their window (<b>Layer</b> field). With the layer off they are not visible, but they keep moving the drawing in the simulation.</p>
</details>
<details><summary>Appearance</summary>
<p><b>Settings → Appearance</b> changes the colors of the whole app and the canvas:</p>
<ul><li><b>System</b> (default): follows the device, light or dark.</li><li><b>Light</b> and <b>Dark</b>: you set them, whatever the device uses.</li><li><b>Blueprint:</b> cyanotype-blue paper, bluish-white strokes and a grid of lighter lines, like old technical drawings. The curves of graphs that have no color of their own use a light palette so they stand out on the blue.</li></ul>
<p>It is saved <b>on this device</b>, like the language, and not in the file. Two people can see the same drawing with different appearances. It does not change what you export either: SVG, PDF and images use their own background.</p>
<p>A color you picked by hand for an element does not change with the appearance. A fixed black stroke will get lost on the dark or blue background; with the <b>automatic</b> color the stroke always contrasts.</p>
</details>
<details><summary>View</summary>
<p><span class="hi" data-icon="eye" title="View"></span> <b>View</b> gathers these options:</p>
<ul><li><b>Grid.</b></li><li><b>Magnet</b> (to the grid).</li><li><b>Soft lock</b> (and every how many degrees).</li><li><b>Snap when moving:</b> when dragging, the pointer snaps to other points, midpoints and the edge of lines, circles and arcs that do not move. The pointer is the point you grab, or the place where you grabbed a line. A ring shows where it snaps. A whole line or circle that you move ends up exactly tangent to a nearby circle, arc or line that does not move. With a finger ("Finger draws" mode) the 2x circular loupe also appears above the finger while you drag, so you can see where the crosshair lands. With no object nearby, and the <b>Magnet</b> on, they fall on the grid. The snap creates no constraints.</li><li><b>Time for the snap</b> to intersections.</li><li><b>Show or hide</b> constraints, points, dimensions and texts.</li><li><b><a href="#" data-help="estilo" data-topic="free-points">Free points</a>:</b> marks the points that nothing holds.</li><li><b>Finger draws.</b></li><li><b>Panel labels.</b></li><li><b>Dash scale.</b></li></ul>
<h4>Free points</h4>
<p><span class="hi" data-icon="free-pts" title="Free points"></span> <b>Free points</b> marks in the drawing the outline points that no relation or dimension holds: the ones that deform when a variable changes. It is most useful in a parametric drawing. It starts off, is saved with each drawing and is not exported.</p>
<ul><li><b>Hollow colored point:</b> it is free. On a circle, the mark on the edge means its radius is free.</li><li><b>Gray point:</b> not checked, or not updated since the last change.</li><li><b>Normal point:</b> it is held.</li></ul>
<p>The button in the status bar shows the <b>degrees of freedom</b> and how many points are free ("1 degree of freedom · 3 of 40 points free"), or <b>Outline defined</b>. <b>Parts not fixed</b> (they move as a whole without deforming) are counted there and not marked.</p>
<p>It also counts the <b>orphan points</b> ("Outline defined · 2 orphan points"): the ones that belong to no element and hold nothing. They are usually left behind when a line with relations or dimensions is deleted, and they can drift very far away. A loose point that is needed, such as a midpoint that centers something, is not counted. Tapping the button lists them in Diagnostics, where they can be removed.</p>
<p>It updates by itself, a moment after each change. In drawings where that would stop the app for more than about 0.3 s at a time (or when opening one with more than 100 relations) it does not repeat by itself: the outline turns gray, the button says <b>not updated</b> and tapping it recalculates. When up to date, the button opens the details in <a href="#" data-help="restricciones">Diagnostics</a>.</p>
<p>The <b>degrees of freedom</b> are the independent movements the outline still has: they tell how much is left to control; the points tell where. Compare them with what you expect:</p>
<ul><li><b>Parametric part:</b> 0. If there are more, a relation or a dimension is missing.</li><li><b>Mechanism:</b> the movements it should have. A pair of gears linked with <b>Gear</b> has 1, even though almost all its points show as free because they move with the rotation. A double pendulum has 2.</li><li><b>Free drawing:</b> the number does not matter.</li></ul>
<p>A part not fixed adds 3 (two shifts and one rotation). They update by themselves after each change, even when the points are <b>not updated</b>. They apply to the current position: if the button says <b>check: they disagree</b>, it may be an exact tangency or alignment; move the drawing slightly and repeat. The right number does not guarantee that a relation is not missing on one side while another is extra elsewhere: also look for the redundant ones in <a href="#" data-help="restricciones">Diagnostics</a>.</p>
<p><b>Outline defined</b> does not guarantee that another value of a variable has a solution or that the shape is kept: you see that by trying it.</p>
<p><b>Version and build.</b> In the bottom left corner of the drawing you see in italics the <b>app version and its build</b>. The build is the commit the app was compiled from (for example <i>v1.6.1 7bc0108</i>; with "+" if it had uncommitted changes). It tells you exactly which build each device is running.</p>
<p><b>Current file.</b> In the top right corner you see the <b>name of the current file</b> (or "unnamed").</p>
</details>
<details><summary>Element tree</summary>
<p><span class="hi" data-icon="list-tree" title="Element tree"></span> <b>Element tree</b> (first button of the bar) lists lines, circles, arcs, splines, texts, fills, points and relations.</p>
<p>Tap an element to select it and see its points and constraints.</p>
<h4>One place for each thing</h4>
<p>Each thing has a single place of its own.</p>
<p><b>Points.</b> A point lives in the first element that uses it (centers, in their circle). In the others it appears as a link <i>↗</i> ("↗ Point p1 (in Circle c2)"). Under "Loose points" you only find those that belong to no element.</p>
<p><b>Links.</b> Tapping a link selects the element and opens its own place.</p>
<h4>Relations and dimensions</h4>
<p>Relations live in "Relations and dimensions", separated into Dimensions, Geometric, Mechanical and Automatic.</p>
<p><b>Automatic.</b> They are grouped by the operation that created them, numbered in the order it was done ("Circular array 2", "Fillet 1", "Mirror copy 1", "Chamfer", "Split", "Polygon"). Those of fixed shapes and vectors are grouped by their element.</p>
<p><b>No origin.</b> Those with no origin are grouped by type. They are the ones from drawings made before this version, and the ones the magnet adds when drawing on an element.</p>
<p><b>Per element.</b> Under each element there is a single "Relations (n)" row. It has links to its own relations and to those of its points, and it also counts the automatic ones.</p>
<h4>Group by layer</h4>
<p>If the drawing has layers, the layers button in the header groups the tree <b>by layer</b>.</p>
<p>First comes each layer (empty ones too), with its eye to turn it on or off, and inside it the same groups by type. Then come "No layer" and the relations, actuators, graphs and paths, which have no layer.</p>
<p>A point follows its element even if it is on another layer.</p>
<h4>Outlines</h4>
<p>The <b>Outlines</b> group joins the lines and arcs with stroke (not construction), elliptical arcs and open splines, chained by their ends. A row looks like this: "Outline 2 · closed · 4 lines, 2 arcs". The outline can be closed, open or branched (if three or more meet at a node).</p>
<p><b>When two ends touch.</b> Two ends touch in three cases: they are the same point, a <a href="#" data-help="restricciones" data-topic="coincident">coincidence</a> ties them, or they are in the same place with nothing tying them. In the last case the app flags it ("1 join without constraint"), because the join can open when the drawing is moved. To tie it, add a coincidence.</p>
<p><b>Selecting.</b> Tapping an outline selects all its elements. Inside it they appear as links, in the order they are traversed.</p>
<p><b>Gap.</b> If a free end is near another (within 1 % of the drawing size), the outline says how large that <b>gap</b> is and with which outline ("gap 0.0143 with 2"). If the outline almost closes by itself, it says "between its ends". This is the typical reason a profile that should be closed comes out open.</p>
<h4>Grouping an outline</h4>
<p>A detected outline can be <b>grouped</b>. The <i>Create a contour from these elements</i> button on its row creates an <b>outline group</b> (<code>k1</code>, <code>k2</code>…) with its elements. You can also select stroke elements and use the <i>Create a contour from the selection</i> button in the tree header.</p>
<p>A group is a declaration of yours. Its lines and arcs now live <b>under it</b>, in "Outlines" (and leave "Lines" and "Arcs"), with everything that belongs to them. The row shows its state, measured every time: "closed", "open · gap 0.05 between its ends", or "disconnected (2 parts)" if the members do not form a chain. You can group elements even if they are not connected and look at the state afterwards.</p>
<ul><li><b>Select:</b> tapping the group selects all its elements.</li><li><b>Properties</b> (the row button): they show the group's <b>name</b>, which is what the tree shows (without a name, its id), its state and its elements. From there you can also select, dissolve or delete.</li><li><b>Dissolve</b> (<i>Dissolve the contour</i>): the elements stay where they were, without a group, and go back to "Lines" and "Arcs".</li><li><b>Delete</b> (the trash can): deletes the group <b>and</b> its elements.</li><li><b>A single group:</b> an element is in only one group. A circle, a vector, a construction element or a closed spline cannot join.</li><li><b>Repair</b> (in the group properties, only when needed): the state warns about <b>repeated edges</b> (the same element drawn twice, which leaves the contour "branched") and <b>unconstrained joints</b> (two different points in the same place). <i>Remove repeated</i> keeps one of each, the one with the most relations. <i>Join coincident points</i> joins each pair into one, and whatever used one now uses the other. Relations between the two points disappear, and the app refuses if a line, an arc or a spline uses both. Both can be undone.</li><li><b>Copying:</b> copying a <b>complete</b> group (paste, arrays, mirror copy) forms a new group <b>without a name</b> for each copy. If you copy only some of its elements, the copy inherits nothing. Splitting an element leaves the pieces in the group. A fillet or chamfer between two elements of the same group adds the new piece to the group. If a group is left with fewer than two elements, it disappears on its own.</li></ul>
<h4>Groups</h4>
<p>A <b>group</b> (<code>g1</code>, <code>g2</code>…) gathers <b>anything</b> you want to treat as one unit: elements, texts, dimensions, fills, loose points, outlines and other groups, even if they are not connected. One example is the front view of a part: its outline, a circle, its dimensions and its title. The <i>Group the selection</i> button in the tree header creates it. The one that creates an outline is <i>Create a contour from the selection</i>.</p>
<ul><li><b>Hierarchy:</b> every object has <b>a single group</b>. A group can be inside another. If you group objects that are already in the same group, the new group stays there. If they come from different places, it stays at the root.</li><li><b>In the tree:</b> the group's children <b>hang from it</b> (under "Groups") and leave their by-type list. Tapping the group selects everything it contains.</li><li><b>What goes in:</b> an element of an outline goes in with its <b>whole outline</b>. A point used by an element follows its element (only loose points are members). Of the relations only dimensions go in.</li><li><b>Properties</b> (the row button): they show the name and how many objects it contains, and let you select, dissolve or delete. Choose <b>Add element</b> and tap the object in the drawing. Tap an empty spot or press Esc to cancel. If you pick part of a contour, confirm to add the entire contour. Objects in other groups stay in their groups.</li><li><b>Dissolve</b> (<i>Dissolve the group</i>): what it contains moves up one level (to the group above, or to the root). <b>Delete</b> (the trash can): deletes the group and everything it contains.</li><li><b>Copying and splitting:</b> a group with nothing left disappears on its own. Copying a whole group (paste, arrays and mirror) gives a <b>new group</b> with the same name, its hierarchy and its own outlines. If you copy only a part, the copy does not enter the original's group. Splitting a group leaves the pieces in their group.</li><li><b>Tree by layers:</b> groups list their children as links, and each child stays in its layer.</li></ul>
</details>
</details>`,archivo:`<details data-ch="archivo"><summary>File and export</summary>
<p>Learn to save and open drawings (also in a GitHub repository) and to export to PNG, PDF, SVG, DXF, SVG for laser cutting and ONELAB.</p>
<details><summary>File button</summary>
<p><span class="hi" data-icon="save" title="File"></span> <b>File button</b> (bar, between the menu and help) opens the <a href="#" data-help="desplegables" data-topic="file">dropdown</a> with:</p>
<ul><li><span class="hi" data-icon="file-plus" title="New drawing"></span> <b>New</b>, <span class="hi" data-icon="folder-open" title="Open"></span> <b>Open</b> and <span class="hi" data-icon="save" title="Save"></span> <b>Save</b></li><li><span class="hi" data-icon="folder-open" title="Recent"></span> <b>Recent…</b>: jump to a drawing you left (see <a href="#" data-help="archivo" data-topic="recent">Recent</a>)</li><li><b>GitHub</b>: open, save and set up</li><li><b>Insert</b>: image and library</li><li><span class="hi" data-icon="database" title="Data"></span> <b>Data</b></li><li><span class="hi" data-icon="export" title="Export"></span> <b>Export…</b></li></ul>
</details>
<details><summary>Unsaved changes</summary>
<p>The file name (top right of the drawing) carries a <b>&#42;</b> when there are unsaved changes: <code>pendulo.acad*</code>. It goes away on <b>Save</b> (when the file really goes out: if you close the Share sheet or cancel the dialog, the &#42; stays), on <b>Save to GitHub</b>, and when Undo takes the drawing back to the saved state. Opening a file or starting a new drawing begins without &#42;. A drawing with content and no name shows <code>sin nombre*</code>.</p>
<ul><li>The &#42; only says the drawing differs from the last time you saved it <b>to a file or to GitHub</b>. It does not tell where: if you downloaded it but meant to push it to GitHub, it does not warn.</li><li>With a normal browser download (no save dialog) the app cannot know whether it was actually saved: it is considered saved when downloaded.</li><li>In <b>Recent</b>, a drawing with unsaved changes also carries the &#42;.</li></ul>
</details>
<details><summary>Tabs</summary>
<p>When there is more than one drawing (the current one and at least one copy from <a href="#" data-help="archivo" data-topic="recent">Recent</a>), a <b>tab bar</b> appears under the toolbar. Each tab is a drawing; tap one to jump to it, <b>+</b> starts a new drawing and <b>×</b> closes the tab.</p>
<ul><li>The <b>order is fixed</b>: each drawing takes its place when opened, and jumping between tabs does not reorder them. Drawings with no name are numbered (<code>sin nombre</code>, <code>sin nombre 2</code>).</li><li>The tabs are the same copies as Recent: <b>only the active one is “live”</b>. When you jump, the drawing you leave is kept as a copy and its undo history is lost.</li><li><b>Closing</b> a tab discards that drawing (its copy may be the only place its changes are): if it carries <code>*</code>, it asks first. Closing the active one opens the next (or the previous).</li><li>An empty drawing is not kept when you leave it: its tab disappears when you jump to another.</li><li>While switching tabs, further taps are ignored.</li><li><b>File → Recent…</b> still shows the full list.</li></ul>
</details>
<details><summary>Recent</summary>
<p>When you start a new drawing or open another file, an example or one from GitHub, the drawing you leave is kept as a <b>copy on this device</b>. <b>File → Recent…</b> (or a tap on the file name, top right of the drawing) lists the last 10 copies with their date: <b>Open</b> saves the current drawing and brings that copy; <b>Remove</b> takes it off the list without deleting any file.</p>
<ul><li>They are copies, <b>not the files</b>: the app has no access to the folder you opened the file from. If you change the original elsewhere (Drive, your PC), the copy remains the one from when you left it.</li><li>Two drawings with the same name take a single place: the newer copy replaces the older one. A drawing with no name never replaces another.</li><li>An empty drawing is not kept. Starting a new one no longer asks «is what is not saved lost?»: the previous one stays in Recent (if the device cannot keep it, it does ask).</li><li>Going back to a copy loses the undo history.</li></ul>
</details>
<details><summary>Export</summary>
<p><span class="hi" data-icon="export" title="Export"></span> <b>Export…</b> opens a box with all the formats. Each format has a line saying what it is for:</p>
<ul><li><span class="hi" data-icon="pdf" title="PDF"></span> <b>PDF</b>: vector sheets, to print or share.</li><li><span class="hi" data-icon="png" title="PNG"></span> <b>PNG</b>: image of the drawing.</li><li><span class="hi" data-icon="svg" title="SVG"></span> <b>SVG</b>: vector, to edit in another program.</li><li><span class="hi" data-icon="laser" title="SVG for laser cutting"></span> <b>SVG for laser cutting</b>: real scale in mm, with cut and mark (opens its options).</li><li><span class="hi" data-icon="dxf" title="DXF"></span> <b>DXF</b>: for AutoCAD and other CAD programs.</li><li><span class="hi" data-icon="onelab" title="ONELAB"></span> <b>ONELAB (.zip)</b>: finite elements, the shape for Gmsh and the equation for GetDP (see <a href="#" data-help="archivo" data-topic="export-to-onelab">Export to ONELAB</a>).</li></ul>
<p>The last format you used is highlighted. The order does not change.</p>
</details>
<details><summary>GitHub</summary>
<p><span class="hi" data-icon="folder-open" title="Open from GitHub"></span> <b>GitHub</b> (File → Save to GitHub / Open from GitHub / <span class="hi" data-icon="props" title="Set up GitHub"></span> Set up GitHub) saves and opens drawings (.acad, and the older .json) in a <b>private repository</b>.</p>
<p>It lets you continue a drawing on another device and keep the version history. Each save is a commit (a record of changes in git).</p>
<h4>Setup</h4>
<p>Done once per device. The app asks you for:</p>
<ul><li>Repository (<code>user/repository</code>).</li><li>Branch.</li><li>Folder.</li><li>A <b>fine-grained personal access token</b> (GitHub → Settings → Developer settings → Fine-grained tokens) limited to that single repository with the "Contents: Read and write" permission.</li></ul>
<h4>Token security</h4>
<p>The token stays only in this browser's storage. It is not included in the files or the .acad.</p>
<p>Anyone with access to your browser could use it. That is why you should give the minimum permission and use a repository only for drawings.</p>
<h4>Conflicts and connection</h4>
<p>Saving to GitHub never deletes what is on your screen. If GitHub rejects the write because of a conflict, the app tells the cases apart:</p>
<ul><li><b>Temporary conflict</b> (the branch moved while writing, or GitHub does not see the latest change yet): the app retries by itself, up to three times with a growing pause. If it goes through, it only says it had to retry.</li><li><b>Someone else changed the file</b> (for example, you edited it on another device or tab): the app does not overwrite it. It opens the <b>GitHub conflict</b> window, which says what happened and what GitHub answered, with three ways out:</li><li><b>Overwrite GitHub with this version.</b> If GitHub rejects the file's sha even though it did not change, the app builds a new commit without using that sha. The previous version stays in git history.</li><li><b>Save as a new copy on GitHub.</b> It creates "name copy.acad" and the drawing continues from that copy. The original is not touched.</li><li><b>Download a local copy.</b> It delivers the file through the share sheet (or "Save as") and does not touch GitHub.</li><li><b>Any other error</b> (no connection, permissions, rate limit): the message gives the cause and offers to download a local copy.</li></ul>
<p>A second tap on "Save to GitHub" while the first one waits for the network does nothing. There is no automatic merge: one version wins.</p>
<h4>New-version notice</h4>
<p>If you open the same drawing on several devices, the one in this browser can go stale: the app reopens it from the autosave without looking at GitHub. So, on startup and when you come back to the app, it compares the version this browser knows with the current one on GitHub (at most once a minute, and never with a window open or while you are typing a text). It only does this for a drawing you opened from GitHub or saved there.</p>
<ul><li><b>Only GitHub changed:</b> a notice appears with that version's date and two buttons, <b>Update</b> and <b>Not now</b>. Update opens the GitHub one; Not now closes it and does not warn about that same version again while the app stays open.</li><li><b>Both sides changed</b> (GitHub, and unsaved changes here): the notice says so and offers <b>Open the GitHub one and download mine</b> or <b>Keep mine</b>. The first one downloads your version first as "name (this device).acad". Nothing is overwritten. If you keep yours, the conflict window acts when you save.</li><li>With no network, no permission or a reached usage limit, it says nothing.</li><li>If a browser never opened or saved that file, it has nothing to compare with and does not warn either.</li><li>It only sees what reached GitHub: what stayed unsaved on the other device cannot be detected from here.</li></ul>
<p>Without a connection, GitHub does not work. Local saving is still available.</p>
<h4>History</h4>
<p>The history is visible on GitHub, in the file's tab → History.</p>
</details>
<details><summary>Managing GitHub files</summary>
<p><b>GitHub files</b> (File → <a href="#" data-help="archivo" data-topic="github">Open from GitHub</a>) is the list of the drawings in the repository. Tap a name to open it.</p>
<h4>Select and act on several</h4>
<p>Each row has a checkbox to <b>select several</b> ("All" / "None"). With the selection you can:</p>
<ul><li><b>Trash:</b> moves the files to the repository's <code>_papelera</code> subfolder. It does not delete them.</li><li><b>Rename:</b> one at a time.</li><li><b>Duplicate:</b> creates "name copia.acad".</li><li><b>Protect</b> / "Remove protection".</li></ul>
<h4>Trash</h4>
<p>The <b>Trash</b> tab lets you <b>Restore</b> or <b>Delete permanently</b>.</p>
<p>Delete permanently is irreversible from the app. The file remains in GitHub's git history.</p>
<h4>Protect</h4>
<p>A <b>protected</b> file (🔒) asks for a second confirmation to go to the trash and another to be deleted completely.</p>
<p>The mark is saved in the repository (<code>_ipad-cad.json</code>, inside the configured folder). That is why it applies on all your devices and travels with the file when it is renamed or moved.</p>
<h4>Move, rename and batches</h4>
<p>Moving and renaming create the destination and then delete the original. If something fails halfway, you are left with an extra copy, but the file is never lost.</p>
<p>Each operation is a commit. In large batches, GitHub may throttle consecutive writes. The notice lists what could not be done.</p>
<h4>Current drawing</h4>
<p>Above the list appears <b>Current drawing</b>: the automatic save of this device. It shows the time of the last save and how many elements it has, with "Save to GitHub" and "Discard and start new".</p>
<p>It exists only on this device and reopens by itself when the app starts.</p>
<h4>Date, search and sort</h4>
<ul><li><b>Date:</b> each file shows the <b>date of its last change</b>. The app requests it from GitHub in the background, one per file. A renamed or restored file counts from that move.</li><li><b>Search box:</b> filters by name, ignoring case and accents. What the filter hides is not selected and does not receive actions.</li><li><b>Sort:</b> the button toggles name / date (most recent first).</li></ul>
</details>
<details><summary>Save / Open</summary>
<p>The app saves the drawing to an <b>.acad</b> file and asks you for the name. Inside it is JSON, so any text editor opens it, but the own extension lets you recognize it. Drawings saved earlier as .json still open the same way, and you can also link or list them in GitHub.</p>
<p>In addition, the app remembers the last drawing <b>only in this browser</b>. Save an .acad to back it up.</p>
<h4>Google Drive, iCloud and other folders</h4>
<p><b>On iPad, iPhone and Android</b>, <b>Save</b> (and also the PNG, PDF, SVG and DXF exports) opens the system <b>Share</b> sheet. <b>Save to Files</b> lets you choose the folder: Google Drive (with the Google Drive app installed), iCloud or the device. <b>Open</b> uses the system file picker, which also shows Google Drive.</p>
<p><b>On a PC</b>, Chrome and Edge open the system <b>Save as</b> dialog to choose the folder. With <b>Google Drive for desktop</b> installed, you can choose the Google Drive folder (drive G: on Windows). In other browsers the file is downloaded. To open, the file picker also reaches that folder.</p>
<p>If the file takes a while to generate (a large PDF), «… is ready» appears with the <b>Save or share…</b> button (on a PC, <b>Save…</b>). The system asks for a new tap or click to open the sheet or the dialog.</p>
</details>
<details><summary>Device data</summary>
<p><span class="hi" data-icon="folder-open" title="Data"></span> <b>File → Data…</b> shows the data folder of this device, shared by all drawings. It holds the texts saved by <code>wfile(valor, Nombre)</code> and read by <code>rfile(Nombre)</code> (see <a href="#" data-help="funcs" data-topic="data-between-drawings">Data between drawings</a>), and the audio files.</p>
<h4>Import and manage</h4>
<p><b>Import…</b> adds a file. For an audio file, the app asks you for a name. Then it reduces the audio to one channel, 16 kHz and 8 bits (about 16 KB per second). The audio plays with <code>play("nombre")</code> (see <a href="#" data-help="funcs" data-topic="sounds">Sounds</a>).</p>
<p>Each item can be <b>tested</b> (audio), <b>exported</b> and <b>deleted</b>.</p>
<h4>What travels with the drawing</h4>
<ul><li><b>When saving:</b> a drawing carries the audio files it names in quotes (also inside a library).</li><li><b>When opening:</b> the app restores the audio files if they are missing on the device. It does not overwrite one that already exists with that name: if it is different, it warns and uses the one on the device.</li><li><b>Names built from a variable:</b> a name built from a variable, such as <code>play(n)</code>, is not detected and does not travel with the drawing.</li><li><b><code>wfile</code> texts:</b> they do not travel with the drawing.</li></ul>
</details>
<details><summary>PNG</summary>
<p><span class="hi" data-icon="png" title="PNG"></span> <b>PNG</b> is an image of the drawing.</p>
<p><span class="hi" data-icon="svg" title="SVG"></span> <b>SVG</b>: vector.</p>
</details>
<details><summary>PDF</summary>
<p><span class="hi" data-icon="pdf" title="PDF"></span> <b>PDF</b> creates a PDF file with one sheet per page of the drawing and saves it like any other file (on iPad: Downloads, or Share → Save to Files).</p>
<ul><li><b>Vector</b>: lines, fills, graphs and equations stay sharp at any zoom. The text can be selected and searched.</li><li><b>Sheet size</b>: each sheet has the exact page size (letter or A4), with no added margins or headers. Whatever falls outside the sheet does not appear. Without a page, a single sheet the size of the drawing comes out.</li><li><b>Fonts</b>: they are embedded in the PDF. TeX Gyre Termes replaces Times (the same design and the same widths; it is the one used for equations). Liberation replaces Helvetica/Arial and Courier New (only the letters used). Both measure the same as the screen fonts, so the text sits in the same place. The math symbols they lack (∇, ∈, ⇒, ℝ…) come from STIX Two Math, in a single style (no bold or italic). Other fonts (Palatino, Optima, the handwritten ones…) come out in the closest Liberation, fitted to the same width. A letter that none of them has is replaced by the closest one (for example <code>⋅</code> by <code>·</code>). If there is no replacement, the final message names it.</li><li><b>Line widths and lettering</b>: line widths and the lettering of dimensions and graphs come out as they look on screen at actual size.</li><li><b>Graphs being calculated</b>: if a graph is still being calculated, the PDF waits until it finishes.</li><li><b>First time</b>: the app downloads the fonts (between 140 and 400 KB per style). After that it works offline. The symbol font is downloaded with the first PDF that needs it; if there is no connection that day, the PDF comes out without those symbols and the final message names them.</li></ul>
</details>
<details><summary>SVG CUT</summary>
<p><span class="hi" data-icon="laser" title="SVG for laser cutting"></span> <b>SVG CUT</b> (laser cutting): SVG at real scale in mm.</p>
<p>Each <i>line class</i> (type, color and width) is assigned to:</p>
<ul><li><b>Cut</b> (cut color, red by default).</li><li><b>Mark</b> (another color, for example folds).</li><li><b>Skip.</b></li></ul>
<p>The file has two groups, "cut" and "mark". Dimensions, texts, points and fills are not exported.</p>
</details>
<details><summary>Export to ONELAB</summary>
<p><span class="hi" data-icon="onelab" title="ONELAB"></span> <b>ONELAB (.zip)</b> takes a drawing and its equation to <a href="https://onelab.info" target="_blank" rel="noopener">ONELAB</a>, a free finite element program. The <code>.zip</code> holds two files: the <code>.geo</code> (the shape, for Gmsh) and the <code>.pro</code> (the equation, for GetDP). It works in 2D. You write the equation, so it serves for bars, plates, heat, electricity, magnetism or several at once.</p>
<p><b>Examples</b> (in Spanish):</p>
<ul><li>Bars: <a href="#" data-example="grua-onelab">Open the example</a>, a wall crane with two bars.</li><li>Plate: <a href="#" data-example="placa-onelab">Open the example</a>, a plate with a hole.</li><li>Two materials: <a href="#" data-example="microcinta-onelab">Open the example</a>, the capacitance of a copper line on a substrate.</li></ul>
<h4>How to open it</h4>
<ul><li><b>ONELAB web app</b> (in the browser, also on the iPad): open <code>onelab.info/webapp/onelab.html</code>, use «Open model» and choose the <code>.zip</code>.</li><li><b>ONELAB installed</b>: unzip the <code>.zip</code> and open the <code>.pro</code>.</li></ul>
<h4>Solving without leaving A-CAD</h4>
<p>This is experimental. Below the model write <code>S:femsolve(m)=</code>, where <code>m</code> is your <code>FEModel</code>. A-CAD solves it with Gmsh and GetDP, the same programs ONELAB uses, and solves it again when you change the model.</p>
<ul><li><code>S</code> is 1 when it finishes. If it fails it is 0, and <code>S.error=</code> gives the reason.</li><li>Read the results as you asked for them in the <code>FEModel</code> list: <code>S.u(B)=</code>, <code>S.N_{BA}=</code> or <code>S.max(vm)=</code>. <code>S.time=</code> gives the seconds it took.</li><li>The first time it downloads the engine, about 8 MB. After that it works offline.</li><li>Maps are shown in a graph: <code>Map(S.vm)</code> for colors and <code>Arrows(S.u)</code> for arrows. Read <a href="#" data-help="simulaciones" data-topic="color-maps-and-arrows">Color maps and arrows</a>. They are saved with the drawing.</li><li>You can solve several models in a drawing with distinct names, for example <code>S1:femsolve(m1)=</code> and <code>S2:femsolve(m2)=</code>. A-CAD solves one at a time. Identical calls share a result. Removing its last call removes that result from the saved drawing. <a href="#" data-example="placa-fem">Open the example</a>.</li><li>A calculation longer than 5 minutes is stopped. To stop it earlier, delete that line.</li></ul>
<h4>Comparing several cases</h4>
<p>To see how a result changes with the area and the force, build the models in a <code>%</code> block. With <code>Areas:[100, 200, 300]'mm^2</code> and <code>Fuerza:[10, 20, 30]'kN</code>, and an equation that uses <code>A_{b}</code> and <code>F</code>:</p>
<pre>%
for i in 1..3:
  A_{b}: Areas_(i)
  for j in 1..3:
    F: Fuerza_(j)
    m_(i; j): FEModel(Steady(Ec); [c1; c2]; [u(B); σ(A); W]; 1/10)
    S_(i; j): femsolve(m_(i; j))</pre>
<ul><li><code>S_(2; 3).W=</code> reads one case: the second area with the third force. <code>S.W=</code> gathers them in a matrix, with one row per area. With a single index, <code>S_(k)</code>, it gives a column. If the result is a vector, such as <code>u(B)</code>, there is one row per case. With two indices, each position holds its vector: <code>S.u(B)=</code> shows them all and <code>(S.u(B)_(2,3))_(1)=</code> reads one component. For a table of a single component, ask for <code>u_x(B)</code> in <code>FEModel</code> and read <code>S.u_x(B)=</code>.</li><li>It also works in a graph: <code>Diagram(S_(2; 3).M)</code>.</li><li><code>S_1</code> is the same as <code>S_(1)</code>, so you can write the cases one by one on the sheet and read <code>S.W=</code>.</li><li>The block follows its steps in order, as if you wrote them on the sheet. Below it, <code>A_{b}</code> and <code>F</code> keep their last value.</li><li>It accepts <code>for</code>, <code>if</code> and assignments. <code>FEModel</code> and <code>femsolve</code> do not go inside a function.</li><li>A dimension cannot be changed in the block. If the load is an arrow called <code>P</code>, multiply it in the equation, <code>λ*P*w(B)</code>, and change <code>λ</code>.</li><li>Each block solves up to 100 cases, one at a time. Each map takes space in the drawing: if you compare many cases, ask for numbers.</li></ul>
<h4>Choosing and viewing a mesh</h4>
<p><code>S:femsolve(m)=</code> uses automatic meshing. To compare two meshes of the same model, keep that line and add</p>
<pre>M1:Mesh([Placa; T]; [5'mm; 0.2'mm])
S2:femsolve(m; M1)=</pre>
<p>Give each region a target size with units. This requests 5 mm on the plate and local refinement to 0.2 mm near point T. Gmsh adjusts the size to curves and neighboring regions. For one region use <code>M1:Mesh(Placa; 5'mm)</code>.</p>
<p>To request exactly 20 elements on a line with no internal splits, write <code>M1:Mesh(Viga; Divisions(20))</code>. In a group the count applies to each line. In a pair of periodic edges it is enough to ask for it on one: both take the same mesh. A bare number such as <code>20</code> raises an error. An axial-only bar needs a single element because intermediate nodes would be free to move sideways. If it is attached to a plate with the same unknown, the plate holds those nodes and it can take several.</p>
<p>Enter <code>MeshPlot(S2.mesh)</code> in a graph to see the actual mesh edges. You can add <code>Map(S2.vm)</code> in the same graph. Use another graph for the mesh of S. The mesh is for plotting only. Read counts with <code>S2.nodes=</code> and <code>S2.elements=</code>.</p>
<p>If the estimate exceeds 30,000 elements, A-CAD asks for confirmation before meshing. If the actual count exceeds this limit without a prior warning, it asks before running GetDP. If you cancel, press <b>Retry FEM</b> in the status bar to request the calculation again with the same inputs.</p>
<p>If saved maps or meshes were omitted due to limited space, <b>Retry FEM</b> recalculates the affected solutions one at a time. Numerical results remain available. The size limit applies again when saving.</p>
<p>Maps and meshes across all solutions share a limit of two million characters per drawing. If they exceed this limit, A-CAD omits meshes first and then maps, starting with the oldest solutions. The graph identifies missing data. Numerical results are preserved. If the browser has less space available, autosave may omit additional graphics from the recovery copy.</p>
<p>Older results open without recomputing. If they lack mesh edges, solve with a different mesh to see it.</p>
<h4>What the drawing needs</h4>
<p>This section and the next one explain bars. What changes for a plate is in <a href="#" data-help="archivo" data-topic="plates">Plates</a>, for a beam in <a href="#" data-help="archivo" data-topic="beams">Beams</a>, and the rest in <a href="#" data-help="archivo" data-topic="other-equations">Other equations</a>.</p>
<ul><li><b>Bars</b>: lines inside a named group, for example <code>Barras</code>. One line is one bar; where bars meet, they share the point.</li><li><b>Named points</b>: those with a support, a load or a result, for example <code>A</code>, <code>B</code> and <code>C</code>.</li><li><b>Data</b>: ordinary variables with their unit, for example <code>$A_{b}:1'cm^2$</code>.</li><li><b>Load</b>: a vector with its magnitude, touching the point where it acts.</li><li><b>Model</b>: a few formulas, in any text you like and between <code>$</code>, like any calculation.</li></ul>
<h4>How to write the model</h4>
<table class="fref"><thead><tr><th>Part</th><th>Example</th><th>Rule</th></tr></thead><tbody><tr><td>Unknown</td><td><code>u:UnknownFun(Barras; [1'mm; 1'mm])</code></td><td>The displacement of each point of the group <code>Barras</code>: two components, x and y, each with its unit. <code>[1; 1]'mm</code> also works.</td></tr><tr><td>Test function</td><td><code>w:TestFun(u)</code></td><td>The imaginary displacement that multiplies each term of the equation.</td></tr><tr><td>Equation</td><td><code>Ec::int_(Barras) (E_{al}*A_{b}*ε(u)*ε(w)) == F*w(B)</code></td><td>What goes inside the integral needs parentheses.</td></tr><tr><td>Supports</td><td><code>c1::u(A) == 0</code></td><td>At a point or on an edge. Also <code>c2::u_y(C) == 0</code> (roller) or <code>c3::u_y(B) == -2'mm</code>. If the name has braces, the component goes with parentheses: <code>(u_{1})_y(C) == 0</code>.</td></tr><tr><td>Results</td><td><code>N::E_{al}*A_{b}*ε(u)</code></td><td>Optional. The unit is chosen at the end: <code>σ::E_{al}*ε(u)'MPa</code>.</td></tr><tr><td>Model</td><td><code>m:FEModel(Steady(Ec); [c1; c2]; [u; N; σ; u(B)]; 1/10)</code></td><td>Puts it all together: how the equation is solved, supports, results, scale and, if needed, <a href="#" data-help="archivo" data-topic="the-origin-of-the-model">origin</a>. Without a scale, it is 1.</td></tr></tbody></table>
<ul><li>You choose the names (<code>u</code>, <code>w</code>, <code>Ec</code>, <code>c1</code>, <code>N</code>, <code>m</code>). <code>UnknownFun</code>, <code>TestFun</code> and <code>FEModel</code> are written like this, with their capital letters. Each part is defined before it is used, in reading order.</li><li><code>u</code>, <code>w</code> and <code>m</code> are defined with one <code>:</code>. The equation, the supports and the results are formulas and take two, <code>::</code>.</li><li>A support only counts if it is in the list of <code>FEModel</code>. If you define one and leave it out, the app warns you when exporting.</li><li>The scale is compared with the dimensions. If they disagree, nothing is exported.</li><li><code>ε(u)</code> is the stretch of the bar per unit length. The equation also accepts temperature (<code>ε(u)-α*ΔT</code>), springs (<code>k*u(B)*w(B)</code>), distributed weight (<code>int_(Barras) (-q*w_y)</code>) and elastic support (<code>int_(Barras) (c*u*w)</code>).</li><li>The data have the values they had where <code>FEModel</code> was defined. Exporting an ONELAB ZIP still requires a single model.</li></ul>
<h4>The origin of the model</h4>
<p>The origin (0; 0) is the <b>lower left corner</b> of the model, not that of the sheet. The axes of its <a href="#" data-help="simulaciones" data-topic="color-maps-and-arrows">maps</a>, the place of a maximum (<code>S.vmax_x</code>) and the files for ONELAB are measured from there. This way the axes show the dimensions of the part, and moving it on the sheet does not change the result.</p>
<p><b>If the model uses <code>x</code> or <code>y</code>, you have to say where they are measured from.</b> Name a point of the drawing, for example <code>O</code>, and type it at the end, after the scale:</p>
<p><code>m:FEModel(Steady(Ec); [c1; c2]; [T; q]; 1/2; O)</code></p>
<ul><li>In a part of revolution <code>x</code> is the radius, so <code>O</code> goes on the axis: <code>Ec::int_(Tubo) (k*grad(T)·grad(w)*x) == 0</code>.</li><li>The point does not have to touch the part. It also works when you want another origin, such as the center of a disk.</li></ul>
<h4>Beams</h4>
<p>A bar only stretches. A beam also bends, and for that the equation needs another unknown: the rotation of the section, <code>θ</code>. The kind of part comes from the equation, not from the name of the group.</p>
<table class="fref"><thead><tr><th>Part</th><th>Example</th><th>Rule</th></tr></thead><tbody><tr><td>Displacement</td><td><code>u:UnknownFun(Barras; [1'mm; 1'mm])</code></td><td>On every line, whether bar or beam.</td></tr><tr><td>Rotation</td><td><code>θ:UnknownFun(CB; 1)</code>, <code>ψ:TestFun(θ)</code></td><td>Only on the beams, here the line <code>CB</code>. Positive counterclockwise.</td></tr><tr><td>Stretching</td><td><code>int_(Barras) (E_{a}*A_{b}*ε(u)*ε(w))</code></td><td>Same as in bars.</td></tr><tr><td>Bending</td><td><code>int_(CB) (E_{a}*I_{z}*κ(θ)*κ(ψ))</code></td><td><code>κ(θ)</code> is the curvature and <code>I_{z}</code> is the second moment of area of the section.</td></tr><tr><td>Shear</td><td><code>int_(CB) (5/6*G_{a}*A_{b}*γ(u; θ)*γ(w; ψ))</code></td><td><code>γ(u; θ)</code> is the slope of the beam minus its rotation. <code>5/6</code> is the factor of a rectangular section.</td></tr><tr><td>Fixed end</td><td><code>c1::u(C) == 0</code>, <code>c2::θ(C) == 0</code></td><td>Without <code>c2</code>, the beam can rotate at <code>C</code>: it is a pin.</td></tr><tr><td>Moment at the support</td><td><code>M_{C}::reaction(θ; C)</code></td><td>It is exact with any mesh.</td></tr></tbody></table>
<p>The equation is the sum of the three terms, and the load goes on the other side, for example <code>== F*w(B)</code>, or <code>== int_(CB) (-q*w_y)</code> if it is distributed. A moment at a point is written <code>M_{o}*ψ(B)</code>.</p>
<ul><li><b>Sloping or vertical beam, or a frame</b>: the equation does not change. <code>κ</code> and <code>γ</code> follow the line.</li><li><b>Joining a beam and a bar</b>: they share the point. Since the bar has no <code>θ</code>, the joint is a pin.</li><li><b>Joining two beams</b>: with the same <code>θ</code> the joint is rigid. For a pin between them, use two rotations, <code>θ_{1}</code> on one and <code>θ_{2}</code> on the other.</li><li><b>Beam with no force along it</b>: the sideways displacement is enough, <code>v:UnknownFun(CB; 1'mm)</code>, and the stretching term is not needed.</li><li><b>Accuracy</b>: with 4 elements the deflection of a cantilever comes out 1.6 % short; with 8, 0.4 %. You choose it with <code>Mesh(CB; Divisions(8))</code>.</li><li><b>Moment and shear along the beam</b>: <code>M::E_{a}*I_{z}*κ(θ)'(N*m)</code> and <code>V::5/6*G_{a}*A_{b}*γ(u; θ)</code>. Ask for them in the model and draw them with <code>Diagram(S.M)</code>. You can also ask for <code>M(C)</code>, <code>max(M)</code> and <code>min(M)</code>.</li><li><b>Signs</b>: they follow the direction in which <code>Diagram</code> travels along the line: left to right, bottom to top in a vertical one, and clockwise in a ring. In a horizontal beam, <code>M</code> is positive if it bends like a U. It does not matter which end you started drawing from. At a corner the sign can change from one line to the other, because each has its own direction, and <code>M(C)</code> gives the value of only one of them. The diagram shows both.</li><li><b>Accuracy of the moment</b>: A-CAD takes it from the equilibrium of each element, with the same equation that GetDP solved. It comes out without steps, and at a support it gives the same value as <code>reaction</code>, also if the section changes along the beam. If the load changes a lot inside an element, A-CAD tells you to use more elements. The warning only looks at the moment between nodes, not at the error of the whole solution: for that, compare with a finer mesh. A very narrow load can fall between the points it looks at: give it a mesh with several elements inside it.</li><li><b><code>max</code> and <code>min</code> on a line</b>: they are also searched inside each element, with the formula, and <code>S.max_x</code> gives the place. In a bar, <code>min(norm(u))</code> finds the point that barely moves even if the bar is a single element. A formula that goes up and down several times inside an element needs more elements. <code>Map</code> and <code>Diagram</code> draw that same peak. Only at a corner, such as the zero of <code>abs(S.M)</code>, can their largest or smallest value differ a little. An unknown only exists on its region and where its equation takes it: asking for <code>v(Q)</code> elsewhere, or placing a support or a load there, gives a warning. This is only done with <code>Steady</code> and a linear equation, on lines without a condition along their whole length, such as <code>θ(Viga) == const</code>. In the other cases the curvature is constant in each element, and the moment comes out in steps.</li><li><b>With <code>grad</code> too</b>: the curvature of a horizontal beam is <code>grad(θ)·[1;0]</code>, and its shear is <code>grad(u_y)·[1;0]-θ</code>.</li></ul>
<p>Three drawings to start from (their text is in Spanish):</p>
<ul><li><a href="#" data-example="portico">Fixed portal frame</a>: two columns and a beam with rigid corners, a distributed load and a push. It compares with the hand solution and checks equilibrium.</li><li><a href="#" data-example="viga-y-tirante">Beam with a tie</a>: a beam and a bar in the same equation, with the beam pinned or fixed at the wall.</li><li><a href="#" data-example="convergencia-viga">Convergence</a>: a cantilever with 1, 2, 4, 8 and 16 elements against the exact solution.</li></ul>
<h4>Plates</h4>
<p>The region of the model is a <b>named fill</b>. What is filled is material, and an outline inside it is a hole.</p>
<ol><li>Select the edge of the part and its holes, and create the fill.</li><li>Double-tap the fill and type its <b>Name</b>, for example <code>Placa</code>.</li><li>Name the edges that carry a support or a load, for example <code>Izq</code> and <code>Der</code>. An edge can be a line, an arc, a circle, an ellipse, a spline or a group of them.</li></ol>
<table class="fref"><thead><tr><th>Part</th><th>Example</th><th>Rule</th></tr></thead><tbody><tr><td>Unknown</td><td><code>u:UnknownFun(Placa; [1'mm; 1'mm])</code></td><td>The displacement of each point of the plate.</td></tr><tr><td>Material</td><td><code>D::E_{al}/(1-ν^2)*[1, ν, 0; ν, 1, 0; 0, 0, (1-ν)/2]</code></td><td>The matrix that turns strains into stresses. This one is for a thin plate; you write it, so it can be another one.</td></tr><tr><td>Equation</td><td><code>Ec::int_(Placa) (ε(w)^T*D*ε(u)*t) == int_(Der) (p^T*w*t)</code></td><td><code>t</code> is the thickness and goes on both sides. <code>p</code> is the load per area, a vector: <code>p:[100; 0]'MPa</code>.</td></tr><tr><td>Supports</td><td><code>c1::u_x(Izq) == 0</code></td><td>On an edge or at a point.</td></tr><tr><td>Stresses</td><td><code>σ::D*ε(u)'MPa</code></td><td><code>σ_1</code> goes in x, <code>σ_2</code> in y, and <code>σ_3</code> is the shear.</td></tr><tr><td>Model</td><td><code>m:FEModel(Steady(Ec); [c1; c2]; [σ; vm; σ(T); max(vm); u]; 1/2)</code></td><td>Same as with bars.</td></tr></tbody></table>
<ul><li><code>ε(u)</code> is the vector <code>[ε_x; ε_y; γ_xy]</code>. The shear is the full angle.</li><li>The vector on the left of a product is written transposed, <code>ε(w)^T*D*ε(u)</code>, or with the dot product.</li><li>What you can ask for: <code>σ</code> or <code>vm</code> give a map, <code>σ(T)</code> gives the value at point <code>T</code>, <code>max(vm)</code> gives the largest value and its place, and <code>u</code> gives the deformed plate. <code>min( )</code>, <code>abs( )</code> and <code>sqrt( )</code> also work.</li><li>When it finishes, ONELAB shows the first map. The others are turned on in its panel, under <b>Post-processing</b>. The mesh lines are hidden so the color can be seen: they come back with <b>Options → Mesh → 2D element edges</b>.</li><li>The von Mises stress is one more formula: <code>vm::sqrt(σ_1^2-σ_1*σ_2+σ_2^2+3*σ_3^2)</code>.</li><li>The equation also accepts weight (<code>int_(Placa) (b^T*w*t)</code>), temperature (<code>D*(ε(u)-ε_{0})</code>), a force at a point (<code>F*w(B)</code>) and an edge on springs (<code>int_(Izq) (k*u_x*w_x*t)</code>).</li></ul>
<p><b>How accurate it is.</b> It depends on the mesh. In the ONELAB panel, <b>Mesh</b> has two values: the size of the elements and how many fit in one turn of an arc. In the example, the stress next to the hole is about 1 % off the handbook formula. For another part, repeat the calculation with smaller elements: if the value barely changes, it is good. If it keeps growing, it is at a corner that goes into the material, at the end of a fixed edge or at a force applied at a point. There the stress has no value. A corner is solved by rounding it with an arc; in the other two cases, read the stress away from that spot.</p>
<p><b>What it does not do yet:</b> a pressure perpendicular to a curved edge, a plate that bends out of its plane and 3D parts.</p>
<h4>Other equations</h4>
<p>Nothing is tied to one kind of physics: the regions, the unit of the unknown and the equation change. These are the pieces added to the previous ones.</p>
<table class="fref"><thead><tr><th>Part</th><th>Example</th><th>Rule</th></tr></thead><tbody><tr><td>Several regions</td><td><code>v:UnknownFun([Aire; Sustrato]; 1'V)</code></td><td>Each region is a named fill. Two neighboring regions share the edge and none overlaps another: if one goes inside another, the outer fill has it as a hole.</td></tr><tr><td>Material per region</td><td><code>k:RegionFun([Aire; Sustrato]; [ε_{0}; 9.8*ε_{0}])</code></td><td>One value per region, in the same order.</td></tr><tr><td>Unknown</td><td><code>T:UnknownFun(Pieza; 1'K)</code></td><td>A number, or a vector such as <code>[0; 0; 1'Wb/m]</code>. A 0 removes that component.</td></tr><tr><td>Operators</td><td><code>grad(v)</code>, <code>curl(a)</code>, <code>ε(u)</code>, <code>deriv(T; t)</code>, <code>norm(…)</code></td><td><code>·</code> is the dot product and <code>×</code> the cross product. <code>grad(v)</code> is drawn ∇v.</td></tr><tr><td>Conditions</td><td><code>v(Der) == 1'V</code>, <code>v(Der) == const</code></td><td><code>const</code> is a value equal along the whole edge, which is calculated. <code>v(Arriba) == v(Abajo)</code> repeats one edge on the other. <code>T(Pieza; 0) == 293'K</code> is the initial value.</td></tr><tr><td>To infinity</td><td><code>Inf:InfiniteShell(Aro; 4'cm; 6'cm)</code></td><td>A fill between two circles with the same center. It is used as one more region. The radii are compared with the drawing.</td></tr><tr><td>Results</td><td><code>v</code>, <code>T(Q)</code>, <code>max(T)</code>, <code>reaction(v; Der)</code>, <code>int_(Pieza) (q)</code></td><td><code>reaction</code> gives the total that enters through an edge with a fixed value: the current, the charge, the heat or the force. On a line, <code>int_(Der) (v)</code> adds up the value of <code>v</code>. Of <code>grad(v)</code> only the part along the line is known there: if the formula uses the part across it, it gives an error. For the flux through an edge with a fixed value use <code>reaction</code>. If <code>v</code> is also declared on the line, as in <code>UnknownFun([Placa; Der]; 1)</code>, on <code>Der</code> its <code>grad</code> is only the change along it.</td></tr></tbody></table>
<p>The first argument of <code>FEModel</code> says how it is solved. It is always written:</p>
<table class="fref"><thead><tr><th>Step</th><th>What it does</th></tr></thead><tbody><tr><td><code>Steady(Ec)</code></td><td>No changes in time.</td></tr><tr><td><code>Harmonic(Ec; 50'Hz)</code></td><td>At one frequency. The imaginary unit is <code>1i</code>, and a value comes out with its real and imaginary parts.</td></tr><tr><td><code>Transient(Ec; [0; 10's]; 1's)</code></td><td>Step by step in time: the interval and how long each step lasts.</td></tr><tr><td><code>Modes(Ec; 6)</code></td><td>The first natural modes and their frequency. The equation has <code>deriv(u; t; 2)</code>.</td></tr><tr><td><code>Iterate(Steady(Ec); 1e-6; 30)</code></td><td>Repeats until the result settles. It is needed if the material depends on the unknown.</td></tr></tbody></table>
<p>Several equations in a list are solved together: <code>Steady([E1; E2])</code>. Several steps in a list go one after the other: <code>[Steady(E1); Steady(E2)]</code>.</p>
<ul><li>Before you trust a model of your own, try it on a case with a known formula. The app checks the units and the shape, not whether the equation describes what you want.</li><li>On the edge between two materials, a stress or a field can have two values. If you ask for the value at a point of that edge, you get the one from one of the sides.</li><li>In <code>Modes</code>, the modes of a part without supports and very high frequencies may need other search data: change them in the <code>eigen.par</code> file of the <code>.zip</code>.</li></ul>
<h4>How each result is shown</h4>
<p>The list of results in <code>FEModel</code> says what to show. The app chooses how to show it, from what each result gives:</p>
<table class="fref"><thead><tr><th>Result</th><th>Example</th><th>How it is shown</th></tr></thead><tbody><tr><td>A number at each point</td><td><code>v</code>, <code>T</code>, <code>norm(E_{c})</code></td><td>A color map.</td></tr><tr><td>A vector</td><td><code>grad(v)</code>, <code>curl(a)</code>, <code>-k*grad(T)</code></td><td>Arrows. To see its size in colors, ask for <code>norm( )</code> too.</td></tr><tr><td>An unknown that is a vector of lengths</td><td><code>u</code></td><td>The deformed part, exaggerated so that it can be seen. The color and the scale give the real value.</td></tr><tr><td>Stresses and strains</td><td><code>σ</code>, <code>ε(u)</code></td><td>One map per component.</td></tr><tr><td>A value</td><td><code>T(Q)</code>, <code>max(vm)</code>, <code>reaction(v; Der)</code></td><td>A number in the panel.</td></tr></tbody></table>
<p>On opening you see the first map of the list. Turn the others on in <b>Post-processing</b>. If you change the style in ONELAB, it isn't saved in the drawing.</p>
<p><b>You get only what you ask for.</b> The app adds no results of its own. These are written the same way in any model:</p>
<ul><li><b>The mean value over a part</b>: <code>N_{BA}::(int_(BA) (N))/(int_(BA) (1))</code>. In a bar it is its force, as a number in the panel.</li><li><b>An energy check</b>: <code>W_{i}::int_(Barras) (N*ε(u))</code> and <code>W_{e}::F*u(B)</code>. They are the work stored by the structure and the work of the load, and they must be equal if the supports don't move.</li></ul>
<h4>GetDP code</h4>
<p>It is optional. What the equation and the results cannot say is written as GetDP code: a line <b>GetDP Operation:</b> with a code block below it. It goes to the <code>.pro</code> as is. The parts are Group, Function, Constraint, Equation, Quantity and Operation; with just <b>GetDP:</b>, it goes at the end of the file. The app does not check that code.</p>
<h4>What you change in ONELAB</h4>
<p>The data appear in the ONELAB panel and can be changed there. The shape and the direction of the load are changed in the drawing, and you export again.</p>
<h4>Messages</h4>
<p>What is badly written is marked with ⚠ next to the formula, and the reason appears in the status bar when you edit the text. When exporting, the shape is checked: a structure that moves, an edge that does not close, a missing support, a scale that does not match. If something is wrong, the app does not export and says what to correct. If something is only doubtful, it shows it and lets you export.</p>
<ul><li>With bars it does not compute bending or check buckling of the compressed ones.</li><li>The energy check detects a badly solved system, <b>not</b> a badly written equation.</li></ul>
</details>
</details>`,atajos:`<details data-ch="atajos"><summary>Keyboard shortcuts</summary>
<p>Work with the keyboard: each tool has its own key.</p>
<details><summary>Tools</summary>
<p>Press the letter alone, without Ctrl.</p>
<table class="fref"><thead><tr><th>Key</th><th>Tool</th></tr></thead><tbody><tr><td><b>V</b></td><td><span class="hi" data-icon="select" title="Select"></span> Select</td></tr><tr><td><b>P</b></td><td><span class="hi" data-icon="point" title="Point"></span> Point</td></tr><tr><td><b>I</b></td><td><span class="hi" data-icon="intersect" title="Intersection"></span> Intersection</td></tr><tr><td><b>L</b></td><td><span class="hi" data-icon="line" title="Line"></span> Line</td></tr><tr><td><b>K</b></td><td><span class="hi" data-icon="cline" title="Construction line"></span> Construction line</td></tr><tr><td><b>M</b></td><td><span class="hi" data-icon="mline" title="Midpoint line"></span> Midpoint line</td></tr><tr><td><b>W</b></td><td><span class="hi" data-icon="vector" title="Vector"></span> Vector</td></tr><tr><td><b>C</b></td><td><span class="hi" data-icon="circle" title="Circle"></span> Circle</td></tr><tr><td><b>O</b></td><td><span class="hi" data-icon="ellipse" title="Ellipse"></span> Ellipse</td></tr><tr><td><b>R</b></td><td><span class="hi" data-icon="arc-c" title="Arc by center"></span> Arc by center</td></tr><tr><td><b>A</b></td><td><span class="hi" data-icon="arc-3" title="Arc by 3 points"></span> Arc by 3 points</td></tr><tr><td><b>S</b></td><td><span class="hi" data-icon="spline" title="Spline"></span> Spline</td></tr><tr><td><b>B</b></td><td><span class="hi" data-icon="rect" title="Rectangle"></span> Rectangle</td></tr><tr><td><b>G</b></td><td><span class="hi" data-icon="polygon" title="Polygon"></span> Polygon</td></tr><tr><td><b>T</b></td><td><span class="hi" data-icon="text" title="Text"></span> Text</td></tr><tr><td><b>D</b></td><td><span class="hi" data-icon="dim-dist" title="Dimension"></span> Dimension</td></tr><tr><td><b>X</b></td><td><span class="hi" data-icon="trim" title="Trim"></span> Trim</td></tr><tr><td><b>E</b></td><td><span class="hi" data-icon="extend" title="Extend"></span> Extend</td></tr><tr><td><b>F</b></td><td><span class="hi" data-icon="fillet" title="Fillet"></span> Fillet</td></tr></tbody></table>
</details>
<details><summary>Editing</summary>
<p><b>Ctrl/Cmd</b> means the Ctrl key or the Cmd key, whichever your keyboard has.</p>
<table class="fref"><thead><tr><th>Key</th><th>Action</th></tr></thead><tbody><tr><td><b>Ctrl/Cmd+C</b></td><td>Copy</td></tr><tr><td><b>Ctrl/Cmd+V</b></td><td>Paste</td></tr><tr><td><b>Ctrl/Cmd+Z</b></td><td>Undo</td></tr><tr><td><b>Ctrl/Cmd+Y</b> or <b>Ctrl/Cmd+Shift+Z</b></td><td>Redo</td></tr><tr><td><b>Del</b> or <b>Backspace</b></td><td>Delete the selection</td></tr><tr><td><b>Esc</b></td><td>Cancel or finish what you are doing</td></tr></tbody></table>
</details>
</details>`,limites:`<details data-ch="limites"><summary>Known limits</summary>
<p>Here is what the app does not do yet, or does only under certain conditions. Read it before a big job.</p>
<details><summary>Ellipses and splines</summary>
<ul><li><b>Ellipse</b>: the <span class="hi" data-icon="ellipse" title="Ellipse"></span> ellipse does not support intersections or tangency with splines. When you trim or extend, the crossings of an ellipse with a spline or another ellipse are computed on the drawn curve. It is a very close approximation, not exact.</li><li><b>Tangency with a spline</b>: it may fail to converge if the contact point starts very far from the solution. The app starts it at the closest point.</li></ul>
<h4>Trimmed spline</h4>
<p>A trimmed spline keeps its number of points. It spaces them at equal distances over what remains. If the cut splits it in two, it spaces them according to the length of each piece. It looks very much like the original, but it is not identical.</p>
<ul><li><b>Few points</b>: if the spline has few points and, keeping only those, it would drift from the original curve (by more than 0.1% of its size), the app adds the necessary ones.</li><li><b>Relationships or fixed points</b>: if the spline has relationships, or any of its points is fixed or used by another element, the points do not move. The app only adds a few next to the cut.</li></ul>
</details>
<details><summary>Solver and constraints</summary>
<ul><li><b>Copies</b>: copies in a circular array and symmetries do not load the solver. A point that is only a copy of another is computed from its source after solving. The solver has fixed memory: 128 MB, or less if the device cannot reserve that much. A very large drawing can exhaust it, and before that each solve can take several seconds. If you add another constraint to a copy point, or use it in a curve with relationships (point on spline, tangency), it becomes an unknown again and counts against that limit.</li><li><b>No solution</b>: if the solver does not converge or there are conflicting constraints, the app undoes the action and shows a warning.</li></ul>
</details>
<details><summary>Drawing, dimensioning and copies</summary>
<ul><li><b>Midpoint as a snap</b>: it is only offered on lines, not on arcs, ellipses or splines. It is also not offered on lines that are very short on screen.</li><li><b>Dimensioning</b>: you cannot dimension a spline against an arc or circle, because the spline has no center. The distance between two parallel lines carries no sign.</li><li><b>Splitting into equal parts</b>: on arcs and circles, it does not leave an equal-angle constraint.</li><li><b>Arrays</b>: the angular dimensions of a circular array cannot be edited by hand, and you have to redo the array. The distance of a linear array can be edited.</li></ul>
</details>
<details><summary>Layers</summary>
<p>The <span class="hi" data-icon="layers" title="Layers"></span> <a href="#" data-help="estilo" data-topic="layers">layers</a> only group elements (visibility and current layer). They have no color or line type of their own.</p>
<p>A point that is part of an element follows that element's layer. To change the layer of a whole selection, do it element by element from its properties window.</p>
<p>A constraint or dimension that joins a visible element with a hidden one is also hidden while the layer is off.</p>
</details>
<details><summary>Graphs with simulation in Chrome on iPad</summary>
<p>Computing a graph that simulates the mechanism (for example <code>p41.y vs p41.x</code> with actuators) can close the page in Chrome on iPad. In Safari, on PC and on the phone it works.</p>
<p><b>What was observed.</b> With the test drawing <code>prueba-simulaciones.json</code>, if the page closed while computing, on reopening the graphs are left "paused", with a notice of the progress reached. Computing again (one tap on the graph) can fail again, each time, with the drawing saved automatically. The same file opened from <a href="#" data-help="archivo" data-topic="github">GitHub</a> (<a href="#" data-help="archivo" data-topic="save--open">Open</a>) loads without problems.</p>
<p><b>What does not fail.</b> Moving or resizing the graph, and panning or zooming, do not fail, because they do not recompute.</p>
<p><b>Cause.</b> It is not yet confirmed.</p>
<p><b>In the meantime.</b> Open the file from GitHub instead of reopening the automatic save, or use Safari.</p>
</details>
</details>`,acerca:`<details data-ch="acerca"><summary>About</summary>
<p>Which solver solves the constraints, which libraries the app uses, and where the version history is.</p>
<details><summary>Solver and libraries</summary>
<p><b>Solver.</b> <b>PlaneGCS</b> solves the constraints. It is the 2D geometric solver (the program that computes the constraints) of the <i>Sketcher</i> module of <b>FreeCAD</b>. Its original code is by <b>Konstantinos Poulios</b> (© 2011, part of the FreeCAD project, LGPL license).</p>
<p><b>Package.</b> The app uses PlaneGCS compiled to WebAssembly through the <b>@salusoft89/planegcs</b> package (v1.3.0). It is a wasm build and a JavaScript wrapper by <b>Salusoft89</b>, licensed LGPL-2.0-or-later.</p>
<p><b>Links.</b></p>
<ul><li>PlaneGCS: <a href="https://github.com/Salusoft89/planegcs" target="_blank" rel="noopener">github.com/Salusoft89/planegcs</a></li><li>FreeCAD: <a href="https://www.freecad.org" target="_blank" rel="noopener">freecad.org</a></li></ul>
<p><b>Other components.</b> <b>Lucide</b> icons (ISC license) and bundling with <b>Vite</b> (MIT license).</p>
<p><b>Licenses.</b> The A-CAD code is under the MIT license. The license text of each included library is in <a href="./licencias.txt" target="_blank" rel="noopener">third-party licenses</a>.</p>
</details>
<details><summary>Splines in PlaneGCS</summary>
<p>Splines are <b>native cubic B-splines of PlaneGCS</b>. Each spline point lies on its knot. The poles (the control points of the curve) are auxiliary unknowns of the solver. The drawn curve is the same one the solver solves.</p>
<p><b>Exact relationships.</b> The solver solves the point on spline (<code>point_on_bspline</code>) and the tangencies with lines, circles and arcs (<code>angle_via_point_and_param</code>) exactly.</p>
<p><b>Open splines.</b> In an open spline, a midpoint constraint between poles expresses zero curvature at the ends.</p>
</details>
<details><summary>Version history</summary>
<p>The detail of each version is in <a href="https://github.com/oscampo/a-cad/blob/main/CHANGELOG.md" target="_blank" rel="noopener">CHANGELOG.md, the change history</a>. The full manual is in <a href="https://github.com/oscampo/a-cad/tree/main/docs" target="_blank" rel="noopener">the docs/ folder of the repository</a>.</p>
</details>
</details>`}};export{e as default};