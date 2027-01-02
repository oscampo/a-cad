<!-- es: 1d493757dd -->
# 9. Graphical simulations

Moving the drawing over time: rotary and linear actuators, the simulation player, graphs of measurements, gears, rack and pinion, and relations that only hold while the elements touch.

[← 8. Splines and paths (cams and trajectories)](08-splines-y-trazados.md) · [Index](README.md) · [10. Style, layers and view →](10-estilo-capas-y-vista.md)

---

## Actuators

The **Actuators** (group after [Fillet](03-seleccionar-y-editar.md#fillet-f-and-chamfer)) move the drawing according to time `t`: ![Rotary actuator](../icons/act-r.svg) **MR** (rotary) and ![Linear actuator](../icons/act-l.svg) **ML** (linear). The **Simulation** ![Simulation](../icons/play.svg) plays them.

### MR (rotary)

It is defined by choosing the line and the end of it that will be the center of rotation.

- Tap them in any order, or select them before choosing the tool.
- It turns counterclockwise by default, or clockwise; the direction is shown by the circular arrow.

### ML (linear)

It is defined with **a line and one of its ends**: tap the line and the end that will be the **head** (in any order), or select them before choosing the tool. The tail is the other end, and the actuator name stays at the midpoint of the line (see [Head and tail](02-dibujar.md#head-and-tail)).

You can also define it with **two points**: tap (or select) first the **tail** point and then the **head** point. A tap on an empty place creates the point.

### Value of the motion

Each actuator is given a **displacement** or a **speed** with respect to time `t`, in one of these ways:

- An expression: `90*t`, `30*sin(2π*t)`.
- A "time; value" table.

### Edit and delete

Tap their label, or their name in the [element tree](10-estilo-capas-y-vista.md#element-tree) (group "Actuators"), to edit or delete them. The [selection filter](03-seleccionar-y-editar.md#filter) can turn off "Actuators and graphs".

An actuator can also be on a [layer](10-estilo-capas-y-vista.md#layers). When you create it, it takes the current layer, and you change it in its window (**Layer** field). With the layer hidden, it cannot be seen or touched, but it **keeps working**: it moves the drawing in the simulation and its values stay available to formulas and graphs.

### Simulation

**Simulation** opens the time bar: it plays and moves the drawing by solving the constraints. The MR line cannot be fixed horizontal or vertical, and the ML line cannot have its length changed.

The player has:

- Step back and step forward.
- Loop (↻).
- Back-and-forth (⇄).
- Speed from 0.5x to 2.0x.

When you stop, the drawing returns to how it was.

### Simulation controller

A **simulation controller** is a pill ![Simulation](../icons/play.svg) `▶ name` in the drawing that keeps **which actuators it moves** and its own **end time**. Use it to have several mechanisms in one file and play each one separately.

- **Create.** In the Actuators group, **Controller**: tap where it goes. The actuators in the selection (their line, or both their points) are chosen from the start; in the window you can tick or untick others. Pick a name (letters, numbers and `_`) and the end time.
- **Play.** Tap the `▶` of the pill: it opens the time bar and moves only its actuators. The other mechanisms stay still. Tapping the name opens its properties (also from the tree, under Actuators).
- **With no controllers**, the usual simulation moves all the actuators. With at least one controller, the **Simulation** button asks you to tap the `▶` of one.
- **What moves.** Only what is on its list receives the driving constraint. What is attached to a moving actuator (a dimension, a shared point) moves with it, as always; what is in another unconnected mechanism does not.
- **When it ends.** `simend("name")` is 1 only in the step in which that controller reaches its end time; `simend()` without a name, for any. Example: `if(simend("clock"); play("alarm"); 0)`. See [simend](funciones.md).

Limits of this version: one controller runs at a time; graphs still use all the actuators and the drawing's end time; the pill cannot be dragged (to move it, delete it and create another).

### Debugging an error

If the simulation pauses with a notice, or a graph says "Stopped at t = X", the mechanism could not solve that instant: what the actuator asks for does not fit with the constraints, the dimensions and the geometry. The drawing stays at the last state that was solved, and the cause can almost always be seen by looking at it.

**Getting close to the failure with the player**

1. Note the time in the notice. In a graph, X is the first sample that failed: the real limit lies between the previous sample and X.
2. Type that time in "to". The player step is 1/100 of the range, so you approach the failure in steps 100 times finer. If it is still coarse, lower "to" again.
3. Use step forward until it pauses. Look at the last frame: which element reached its limit.
4. The notice says how much the actuator asks for and how far it gets: "ML1 asks for -11.347 and gets as far as ≈ -11.272". That difference is the travel that is missing: either you ask for less, or the drawing must allow more.
5. When you finish, put "to" back to its value. It is also the end time of all the graphs and it is kept when you stop: if you leave it short, the graphs stay short.

**Frequent causes of a simulation that stops**

| What you see | Probable cause | How to check | What to do |
|---|---|---|---|
| It stops halfway through the movement | An element reached its end: a spring or bar fully stretched, a length that reaches zero, arms lined up | The last frame: is anything straight, at its stop or with no room left? | Ask for less movement (for example, a smaller factor in the actuator expression), lengthen the element or move the anchor point away |
| It fails from t = 0 or right away | A constraint prevents the movement: the MR line fixed horizontal or vertical, or the ML length fixed by another relation | Remove that line's constraints one by one, in a copy of the drawing | Remove or change that constraint |
| "Dimensions with formulas … do not settle" | Two dimensions with formulas read each other | Follow the formulas that use measurements of other dimensions | Break the cycle: one of the two becomes data |
| "The result is not a number" | The actuator expression fails at that t (division by zero, table out of range) | Evaluate the expression at that t | Fix the expression or the table |

A redundant-constraint notice right when it reaches the stop is usually the same cause: the element ended up straight or at its stop and one relation no longer adds anything.

**When the failure is in the constraints**

- When dragging a point, "Can't move: the solver doesn't converge" lists the relations that block it. Removing any of them, or all together if the notice says so, unblocks it.
- "Could not do it: it conflicts with other constraints" means the new relation contradicts the existing ones: the drawing stays as it was. If you only want to measure, use a read-only dimension.
- The **Redundant** button in Constraints checks the ones that add nothing and slow the solver down.

**When the failure is in the text calculation**

- Formulas read in the [reading order](07-texto-y-calculo.md#reading-order): a variable defined further down does not exist yet. The notice says so: "is defined after".
- Calculation errors (division by zero, logarithm of zero, root of a negative number, an integral that does not converge) name the operation. Try the text on its own with that value of `t`.
- A graph that computes no point says so with the name of the relation.

**A solved case**: a spring moved by an ML with `(y(t)-xo)*5` stopped at t = 0.202. Going through the movement up to that point, the spring ended up straight: the factor 5 asked for more stretch than the drawing allowed. It is solved with a smaller factor or a longer spring.

## Graphs

The **Graphs** tool ![Graph](../icons/graph.svg) (actuator group) draws relations between variables. Tap where the lower left corner goes and type the relations.

### Relations

They are written "variable1 vs variable2", one per line. The first goes on the vertical axis.

- With actuators and time: `MR1 vs t`, `MR1.v vs t`, `D1 vs t`.
- With two vectors of the same size, by name or with an expression (with `x:0..1;10` and `f(x):x.^2`): `f(x) vs x`, `x.^2 vs x`, `sin(x) vs x`.

**Variables.** You can use:

- `t`.
- The actuators (`MR1`, `ML1`); their speed with `.v`, for example `ML1.v`.
- The named dimensions.
- The variables of the texts.
- The vectors.

**Operations.** Each side accepts operations and functions with those variables: `p1.x/p1.y vs t`, `ML1.d-p1.x vs t`.

**Reading order.** The graph is read at its place on the page, like a dimension with a formula, following the [reading order](07-texto-y-calculo.md#reading-order): from top to bottom and, within a row, from left to right, by its upper left corner. It sees the variables and functions defined **before** it. What is defined or redefined further down does not affect it.

**Time.** The time `t` is defined only by the simulation player (its "to"): the graph no longer has an end time.

### The x variable

The **x** belongs to each graph.

- If the drawing already defines `x` before the graph (a range or a vector), those values are used one by one.
- If not, the graph uses a generic vector of *Samples* values between the limits of its **x1** axis (from −10 to 10 if you do not set them), so `sin(x)/x vs x` is drawn without defining anything.

What you see is what gets sampled: with `x'cm` and the axis from 0 to 900 mm, x goes from 0 to 90 cm.

### Functions of x and y: contour lines

A relation **without «vs»** that uses `x` and `y` (undefined) draws the **contour lines** of that function: `h(x,y)`, or `phi(x,y)` with a function defined in the drawing.

- **Window.** The x window is the limits of the **x1** axis and the y window, those of the **y1** axis (from −10 to 10 if you set none). With the function already drawn, moving or zooming the window computes it again.
- **Automatic levels.** About 8, with "round" values, ignoring outliers (near a singularity the function overflows and would flatten the rest). Each curve carries its value and a color, from blue to red.
- **Chosen levels.** With `=`: `h(x,y)=2`, `h(x,y)=[1,2,5]`, `h(x,y)=0..0.5..3` or `h(x,y)=0..3;7` (like a range in a definition). The levels are fixed numbers: they do not see `x` or `y`.
- **Style.** A style in quotes chooses a single color and the line: `h(x,y)=[1,2] "r--"`.
- **Resolution.** It adapts to how costly the function is to compute. It starts with a coarse grid and then, repeatedly, halves only the cells that cross a level or sit at the edge of where the function exists (like `ln(0)`). *Samples* scales the resolution in proportion (100 is automatic, 300 gives three times the points per side). The computation is split among the device's cores (Web Workers), so the screen does not freeze. A drawing that reads saved data (`rfile`, `importData`) is computed in the page.
- **Gaps.** Where the function fails (an `ln` of a negative number) nothing is drawn; the rest continues.

A relation of x and y can go next to other «y vs x» relations in the same graph. It cannot be combined with `t` or actuators, and `x` and `y` must not be defined in the drawing.

### Color maps and arrows

`Map` and `Arrows` draw a field: something that has a value at every point. They work with your formulas and with the [results of femsolve](11-archivo-y-exportacion.md#solving-without-leaving-a-cad).

| You type | You see |
|---|---|
| `Map(x^2+y^2)` | Colors by value, with their scale next to them. |
| `Arrows([-y; x])` | An arrow at each point, with the direction and magnitude of the vector. |
| `Map(S.vm)` | The same map, with a femsolve result: stress, temperature, voltage… |
| `Arrows(S.E_{c})` | An electric field, a current or a heat flux. |
| `Map(S.vm; 50*S.u)` | The map on the deformed part. You choose the factor, here 50. The original shape stays dashed. |
| `S.v=[0.2, 0.5, 0.8]` | Contour lines, as with any function. |

- **Several layers.** Put one per line in the same graph. The color always stays at the bottom.
- **Chosen colors.** With `=` you type the limits between one color and the next: `Map(S.vm)=0..50..300`. What falls outside takes the end color. Use it to compare two maps on the same scale.
- **Map palette.** Pick one in the style list or type its name in quotes at the end. `Map(S.vm)` uses `viridis` (purple to yellow). Try `Map(S.vm) "jet"` (blue, green, yellow and red), `Map(S.T) "hot"` (black, red, yellow and white) or `Map(S.vm) "gray"` for grayscale printing.
- **Signed values.** In `Map(S.σ_(1)) "coolwarm"`, blue indicates negative values, red positive values and white marks zero even with asymmetric limits. You can combine levels and a palette, for example `Map(S.σ_(1))=-50..10..100 "coolwarm"`.
- **Color scale.** Above and below it shows the exact maximum and minimum of the field. They are the same as `max(vm)` and `min(vm)`.
- **Arrows.** The legend says how much the longest one is worth. If it ends in «or more», the few that exceed it are drawn at that same length: next to a corner the field grows a lot and would leave the others invisible. *Samples* changes how many there are, and a style picks the color: `Arrows(S.E_{c}) "r"`.
- **A vector has no single color.** Use its size, `Map(norm(S.u))`, or a component: `Map(S.u_x)`, `Map((S.u_{1})_y)`, `Map(S.σ_(1))`.
- **Operations.** They combine with formulas of `x` and `y`, for example to see how far a result is from the exact solution. There, `x` and `y` are the numbers on the axes.
- **Same scale in x and y.** With a femsolve result the part is never distorted, and its axes are in real millimeters, from the lower left corner of the part or from [the origin you choose](11-archivo-y-exportacion.md#the-origin-of-the-model). In other graphs you choose it in their properties.

femsolve maps support lines and surfaces, including mixed meshes, for `Steady`, `Iterate` and the final step of `Transient`. View `Harmonic` and `Modes` maps in ONELAB.

#### Maps and diagrams on lines

In the [two-bar crane](../../ejemplos/grua-1d.acad), `Map(S.N) "coolwarm 9px"` shows axial force. The bars share a node and each retains its own force there. The red bar is in tension and the blue bar in compression.

- **Width.** Choose between 1 and 40 pixels in the graph styles. The default is 6 and stays fixed while zooming. This setting only affects lines. A thin outline separates them from the background, so a white color is also visible.
- **Color and deformation.** Color bands use linear interpolation between consecutive samples. `Map(norm(S.u); 100*S.u) "jet"` magnifies displacement by a factor of 100. The original shape is dashed. `Arrows(S.u)` places arrows along the elements.
- **Diagram.** `Diagram(S.N)` plots a scalar field perpendicular to each element. Positive values go up, to the left on a vertical line and outward on a smooth loop or a closed outline that follows a surface boundary in the mesh. In a triangular truss or a square frame without a surface, each bar keeps its own side and sign even when you close the shape. Each bar or arc in the drawing retains its identity even when Gmsh splits it into several elements. Two distinct straight bars get separate diagrams. Where a curve meets another curve or a straight bar tangentially, the diagram continues on the same side. When you open a drawing with older line maps, A-CAD recomputes them once. Each positive or negative zone gets a `+` or `-` sign. The diagram labels the overall maximum and minimum. The diagram displays magnitudes up to 10⁻¹² of the maximum absolute value in the series as zero, without a sign. The automatic maximum height is 15% of the model size. `Diagram(S.N; 120) "r"` sets this height to 120 mm and uses red. A negative height flips the side.
- **Levels.** `S.T=[50, 70]` marks with a circle the points of the line that have those values.
- **Other fields.** You can also plot the temperature along a conductor with `Map(S.T) "hot"` or `Diagram(S.T)` if the model requests the field `T`. The results list may contain maps alone.

### Axes and window

**With no limits on x1 and an x with units**, the graph **fits itself automatically**: the window goes from 0 to the largest of the measurements with that magnitude that the relation reads, also inside its functions (with a beam of L = 900 mm, from 0 to 900 mm).

**If there are no such measurements** (an x without units, or cuts written as numbers, `fsn(x, 0.5, 0)`), the window is the part of the range where the curve does something (jumps, kinks or curvature): outside it, the curve is constant or straight.

**A curve that does something over the whole range** (`sin(x)/x`, `x^2`) stays from −10 to 10.

**With no limits on y**, the y window is that of what is seen in the x window.

### Graph controls

With the graph selected (a tap, or when dragging it), controls appear on its sides; unselected, it looks clean, only the graph. There are four elastic sliders:

- Top: horizontal pan (⇆).
- Right: vertical pan (⇅).
- Bottom: horizontal zoom (↔).
- Left: vertical zoom (↕).

While you hold a slider away from the center, the window changes: it moves (to the right or upward, or the opposite) or zooms in (right or up) or out. It changes faster the further you move the slider. The pan is slow near the center, for fine adjustment. When you release the slider, it returns to the center.

The **⤢ Fit** button in the upper right corner puts all the axes in automatic limits with one tap (the saved view does not change).

Moving or zooming the window changes the axis limits (also in the graph's properties) and a generic x is recalculated within them.

### Saved view

A double tap on a slider returns that axis to the **saved view**.

- **Saving it:** leave the graph at the position and zoom you want and tap the round button in the corner, between the zoom sliders (it fills in and saves the limits of x1 and y1). Afterwards you can move and zoom freely and the double tap recovers it.
- **Deleting it:** a double tap on that button deletes the saved view.
- **Without a saved view,** the double tap on a slider returns the axis to automatic limits.

### Secondary axes

At the end of the line, `@y2`, `@x2` or `@x2 y2` draw the relation on the secondary axes: x1 bottom, x2 top, y1 left, y2 right.

### Style of each relation

It goes in quotes at the end of the relation, and combines:

- **Color:** `r g b c m y k w` or `#rrggbb`; `k` is the text color.
- **Line:** `-` solid, `--` dashed, `:` dotted, `-.` dash-dot.
- **Symbol:** `o + * . x s d ^ v > < p h` (circle, plus, asterisk, point, cross, square, diamond, triangles, star and hexagon).

Examples:

- `σ vs N "rx"`: a red cross with no line.
- `y vs x "k--d"`: black dashed with diamonds.
- `Y vs X "o"`: only circles, a **scatter plot**, to see how data are distributed (for example, from `randn`).

With a symbol and no line, the line is not drawn. Without quotes, a solid line in the color that comes next in order. A relation of a single point without a symbol is marked with a circle.

In the graph's properties, below the relations, each one has its lists of color, line and symbol, which write that style.

### Properties

Tap a graph to select it (it is highlighted): drag it to move it and drag its edges or corners to resize it.

A double tap opens its [properties](03-seleccionar-y-editar.md#properties):

- Title.
- Relations.
- Samples.
- Position.
- Size.
- For each axis: its free name (for example `p12.x [cm]`, which serves as documentation because the axes do not show units), linear or logarithmic scale, minimum and maximum, and major and minor divisions.

### Points with a trajectory

Points with ["Trace point"](08-splines-y-trazados.md#trace-point) draw their trajectory when the simulation runs and keep it when you stop it.

## Tables

The **Table** tool ![Table](../icons/table.svg) (actuators group, next to the graph) draws the result of an expression as a table. Tap where its **top-left corner** goes; the properties box opens. Double tap to edit it later; drag to move it and use the trash to delete it. Its size comes from the content.

### Data

Each entry is an **expression evaluated where the table sits**, like a dimension with a formula: it sees the variables defined before it in the [reading order](07-texto-y-calculo.md). If the table is above the definition it uses, it warns "I don't recognize…".

- **Data** (required): a matrix, for example `calendar(2026)`. A cell that holds another matrix is drawn as a **sub-table**, with its cell's style.
- **Header**, **Left column**, **Right column** and **Footer** (optional and separate: a table does not always have them). A header or footer with more columns than the data, or a column with more rows, is an error.
- **Title** and **Note**: free text with the keys `%T` (the data expression), `%S` (size, `3×4`), `%R` (rows) and `%C` (columns).
- **Max. rows** and **Max. columns**: cut a large matrix; a "… R×C" row says so.
- The **Variables** list inserts the name of a variable or function into the field you were typing in.

### Style by zone

Pick the zone (data, header, left column, right column, footer) and set its **font** (empty: the table's), alignment, bold, **decimals**, font **size** (a multiple of the table's: 2 doubles it), text color and background. In the data, **Background 2** paints alternate rows. A background without its own text color uses black or white, whichever reads better.

### Frame and margins

- **Outer border** and **separators** (of rows, of columns or both) with their weight, and the line color.
- Horizontal and vertical **margin** of the cells, the **table font** and the font size in px.
- **Default style** saves this table's style for new ones (saved in the browser, not in the drawing).

### Highlighting

A **rule** paints the data cells where its condition holds. It is written with the calculation texts' syntax:

- `v` is **the whole table** (the data value), so `v_(i,j)` is the cell at position `(i,j)`. In a rule, `i` and `j` are the row and column (from 1) of the cell being tested: `v_(i,j)>100` paints the cells whose content exceeds 100.
- A cell holding a sub-table is reached as usual: `(v_(i,j))_(m,n)`. Here `(m,n)` is the position inside that sub-table (and `(p,q)` one level deeper). For example, `strcmp((v_(i,j))_(m,n); "[Vie]")==1` paints the «[Vie]» cells of every sub-table; with `i==2 and j==2 and …` only those of the sub-table at position (2,2).
- Function arguments are separated by `;`, as everywhere in the app.
- An index written with **numbers** pins the cell: `(v_(2,2))_(m,n)=="[Vie]"` paints only inside the sub-table at position (2,2) (without it, it would paint that position in every one), and `(v_(2,2))_(4,3)=="[Vie]"` only that cell. It holds while the rule does not use `i`, `j` (for the first index) or `m`, `n` (for the second).
- The rule is computed **cell by cell**, so it must depend on the position. A condition that gives a whole matrix, like `calendar(2026)_(2,2)=="[Vie]"` (a matrix of 0 and 1), paints nothing: write `i==2 and j==2 and (v_(i,j))_(m,n)=="[Vie]"`, or without `i==2 and j==2` for every sub-table.
- `i`, `j`, `m`, `n`, `p` and `q` only hold inside the rule; the drawing's functions you call from it still see their own variables.
- If several rules apply, the last one wins. A rule that cannot be computed in a cell (a text against a number, `m` and `n` in a cell without a sub-table) does not apply to that cell; a badly written rule is reported as the table's error.
- Each rule can also set the font **size**, as a multiple of the zone's.

A **cell with its own style** (row and column of the data) wins over the rules.

### What is missing

The table is not exported to SVG or PDF (it comes out in PNG), and a single cell cannot be edited: everything comes from the expressions.

## 3D window

The **3D window** tool ![3D window](../icons/win3d.svg) is in the **3D** button, at the end of the toolbar. It puts an empty window with three planes on the sheet. You draw sketches on them, and the parts come from the sketches.

### Making a part

1. Insert the window: tap where its top-left corner goes.
2. Tap a plane to choose it. Tap it again to draw on it.
3. Draw the sketch with the tools of the sheet and add a fill.
4. On the **3D** button, tap **Extrusion…**. Enter how far it goes and press **Apply**.

The y axis points up. The front plane is (x, y), the top plane is (x, z) and the side plane is (z, y). As you rotate, the planes change sides to stay behind the part.

### Moving and looking

First select the window, with a tap.

- **Rotate**: drag inside it, with one finger or the mouse.
- **Zoom**: with two fingers inside the window, or with the wheel. Two fingers also shift the part.
- **Move**: drag the top strip.
- **Resize**: drag a corner or a side.
- **Choose**: tap a plane, a sketch, a face or an edge. Another tap opens it. Choose the whole part in the tree. What you choose shows in orange, with the Hidden linetype where it is behind the part. **Delete** removes the chosen sketch or part.
- **Properties**: double-tap the strip to see everything it contains, start a sketch on a parallel plane, fit the view or delete the window.

The planes show when the window is selected or empty. **Always show the planes** keeps them, also when printing.

The **3D** group of the [element tree](10-estilo-capas-y-vista.md#element-tree) has each window with its sketches and its parts. You can also choose, edit and delete them there.

### Sketches

A sketch is a separate 2D drawing, seen from the front.

- You draw with the same tools as on the sheet: lines, circles, constraints and dimensions.
- The coloured axes show where each direction points. What the window already has is shown faintly behind.
- **Accept** returns to the sheet and keeps the changes. **Cancel** leaves it as it was.
- Inside the sketch, Undo acts only on it. Back on the sheet, a single Undo removes the whole edit.
- A sketch that has no part yet is shown in orange in the window.

The dimensions of the sketch accept variables from the sheet, such as `2*D`, if they come before the window. Changing `D` on the sheet changes the part. If the sketch has a dimension with the same name, it uses its own.

Each plane can be shifted: `y = 20` places a top-plane sketch at that height. It also accepts formulas.

### Sketch on a face

A flat face also works as a plane: tap it twice and press **Draw here**. The face shows behind the sketch, with the edges of the part.

- The sketch goes with its face. If the height of the part changes, the sketch moves with it, and so does whatever comes from it.
- The point (0, 0) is the origin of the model projected onto the face, not a corner. That keeps the drawing from jumping when the profile changes.
- An extrusion to a positive value comes out of the part and one to a negative value goes into it. Use it to add material or open a hole: see [Join, subtract and intersect](#join-subtract-and-intersect).
- In the plane dialog, **Spacing** moves the sketch away from the face. It accepts formulas.
- A curved face does not work. If you delete the line the face comes from, the sketch warns you. If you delete the part, the sketches on its faces and whatever comes from them are deleted too.

### Edges of other parts

When you draw a sketch, the edges, corners and centers of earlier parts are already in it as fixed lines and points. Use them like any other line: tap one to dimension to it, or choose it together with what you draw and add a constraint, such as tangent or perpendicular.

- The ones on the face you draw on show as solid teal lines. The ones behind it are faint and use the Hidden linetype, and a tap prefers those on the face.
- The ones you use show in violet. Only those stay in the sketch.
- They cannot be moved, deleted or resized: what you draw is always what moves. Change them in their part, and the sketch follows.
- A sketch sees the parts made before it.
- A fill can use them as its border. They cannot be a profile as loose lines.
- If an edge you use no longer exists, the sketch keeps its last position, shows it in red and the window warns you.

A circle or an arc seen from an inclined plane would be an ellipse, and for now it does not appear. Neither does an arc seen edge-on. Its center always does.

### Extrusion

**Extrusion…** ![Extrusion](../icons/extrude.svg) gives height to a sketch, along the axis that crosses its plane.

The panel opens next to the drawing or below it in portrait orientation. **Preview** shows the result for the part in Extrusion, Revolution, Fillet and Chamfer. Drag the preview to turn it. The value below each expression uses the drawing units or degrees. The sheet retains its values until you choose **Apply**. If the operation fails, the last valid preview is dimmed. **Cancel** discards the trial.

For a plain number, drag the slider or move the blue handle up or down. For a formula such as `2*t`, edit the expression itself. **Reverse** changes the sign of both limits. **Symmetric** centers their span on zero. In a revolution, the angle shortcuts set the start to zero and the end to the chosen angle.

The panel shows the sketch head-on, so that you can tap what you want to use. Each profile is highlighted and listed under **Profile**. Another tap, or its ×, removes it. If there is only one possible profile, it is already chosen. **Apply** creates the operation and **Cancel** discards it.

- With a **fill** it makes a solid. An outline inside the fill is a hole. The outline may touch itself at a point, such as an arc tangent to the opposite side, but not cross itself. If you delete the fill of a part and create another in the same edit, the part follows it. If there is any doubt, the part warns you and you choose its profile in the panel.
- With **lines, arcs or circles** it makes a surface, with no volume. One tap takes the whole chain that the line belongs to. To take only one piece, uncheck **Extend selection automatically**.
- **Create solid** caps the lines, if they close. If they do not, the box is off and the panel says why.
- You can choose several profiles at once, but all fills or all lines. They make a single part, even if they are apart. The area of `base` and of `top` is the sum of all of them.

**From** and **To** accept formulas, such as `2*D` or `8'cm`. A number without a unit is in the unit of the drawing. A negative value goes to the other side of the plane.

A window can have several parts, each with its own name.

To change an extrusion, open it in the tree. **Choose in the sketch** goes back to the sketch to change its profiles.

### Revolution

**Revolution…** ![Revolution](../icons/revolve.svg) revolves a sketch about an axis, for shafts, pulleys, jars and other turned parts. Draw only half: the profile cannot cross the axis, but it can rest on it.

- The profile is chosen as in an extrusion.
- The **axis** is a line of the sketch, normal or construction, or one of the two axes of the sketch. The handiest is a construction line: the panel suggests it by itself, and to choose another you just tap it. For a normal line, press **Select axis** first. The axis is shown in dark orange. An edge of another part does not work: draw a construction line over it.
- **From** and **To** are angles. A number without a unit is in degrees, and they also accept formulas, such as `360/n` or `pi/2'rad`. From 0 to 360 makes the full turn.
- It turns by the right-hand rule, with the thumb along the line, from its first point to the second. A negative value goes the other way. The axes of the sketch point up and to the right.
- The axis line does not count as part of the profile. With **Create solid**, an open line also works if both its ends are on the axis.

It joins, subtracts, intersects and splits like an extrusion, for example to turn a groove. The faces swept by a line perpendicular to the axis are flat, and you can draw on them. In a partial turn so are `base` and `top`; in a full turn they do not exist.

A later sketch shows the outline of the part seen from the side, and its circles seen from the front. The outline of a curved piece of the profile, such as an arc, does not appear for now.

### 3D fill

**3D fill…** ![3D fill](../icons/surface3d.svg) makes a surface in a closed outline. The outline can be flat, tilted or warped, and its lines can be in sketches on different planes.

1. Draw the borders in one or more sketches. Their ends must touch in space.
2. In the **3D** button, tap **3D fill…**. The window shows every sketch with its points.
3. Tap a line. The outline follows itself through the sketches. If an end has more than one way to go, tap the missing lines too.
4. Press **Apply**.

**Extend selection automatically** is what makes one tap find the whole outline. Uncheck it to choose line by line.

You can also tap the corners one by one, or mix points and lines. Between two that do not touch, the fill adds a straight side, shown dashed. So four points of two sketches already give a warped surface. With points, tap them in the order of the outline.

- A flat outline gives a flat face. With four sides, two opposite ones straight, it gives the ruled surface between the other two. Otherwise, a smooth surface through all the borders. Curved borders allow many surfaces: if the one you get is not what you want, add a border in between and make two fills.
- The surface follows its sketches and the dimensions of the sheet. If a closed outline opens when a dimension changes, the window warns you.
- In the tree it appears as `Sup1`. Its faces and borders have names, such as `$Superficie.Sup1.C1.area=$`.
- The **edges of parts** also work as borders, even those made by a cut that are not in any sketch. If one face is missing among several surfaces, one tap on a border of the gap finds the whole outline.
- The fill stores which edge it is, not a copy: if the part changes, the surface follows it. If the edge stops existing, the window warns you and you choose the borders again. If you delete the operation that made it, the fill goes with it.
- From sketches you can use lines, arcs and circles. From parts, any edge.

**Between outlines** makes the surface that goes from one outline to another with straight lines, such as a hopper or the transition from a square duct to a round one. Tap the outlines in order. The first or the last can be a point, for a pyramid or a cone. If they are closed, **Create solid** caps them.

### Trim surfaces

**Trim 3D…** ![Trim 3D](../icons/trim3d.svg), in the **3D** button, removes the leftover pieces, like **Trim** in the drawing. Surfaces that cross split each other: you do not have to split them first. The pieces of a [split part](#split-a-part) can also be removed.

The panel starts with every surface. Remove from the list the ones you do not want to trim.

- **Is removed:** tap the leftover pieces. They turn transparent and red, and the next tap reaches what is behind. If there is nothing behind, the tap brings the piece back.
- **Is kept:** tap only the ones that stay.
- **Select what sticks out** marks at once the pieces with a free border and the ones left free without them. If you make a cube with six large squares that cross, it leaves the cube.

The surfaces become a single part, which **Create solid…** can then close. Tap **Trim** in the tree to change the pieces, or delete it to get them back.

- The trim follows the dimensions while the surfaces cross in the same way. If they stop crossing, or new pieces appear in place of the chosen ones, the window warns you: edit the trim and choose again.

**In a split solid**, whole regions are removed. Split it with [Split 3D…](#split-a-part) and tap the leftover regions.

- If a single region is left, it is a part like any other: you can round the edges of the cut, add material to it or split it again.
- If several are left, the operations you add later are done before the split, as always.
- You cannot remove a single face of a solid.

### Create a solid from surfaces

**Create solid…** ![Create solid](../icons/solid3d.svg), in the **3D** button, closes a volume with surfaces you already made. For a tetrahedron, draw its sides in two sketches, make its four faces with **3D fill…** and tap **Create solid…**.

The panel starts with every surface. Tap one in the window or in the tree to remove it or add it. Open borders are shown in red: a face is missing there, or two borders do not match. When none is left, give it a name and press **Apply**.

- The surfaces become parts of a single part. In the tree they are under it and can still be edited: the solid follows them.
- So do the formulas. The area of a surface with one face, such as `$Superficie2.area=$`, becomes the area of that face, such as `$Tetraedro.Sup2.C1.area=$`.
- To remove the volume, delete **Create solid** in the tree. The surfaces stay joined as one open part.
- Each surface keeps its trims and splits, and they are done on it alone, before joining it to the others.

### Join, subtract and intersect

In the extrusion or revolution panel, **Operation** appears once there is a part and says what to do:

- **New part**: it stays separate, with its own name.
- **Join to a part**: adds material to it. This is what is suggested when the sketch is on a face.
- **Subtract from a part**: removes material, for a hole, a slot or a pocket. In a sketch on a face, a negative value in **To** goes into the part.
- **Intersect with a part**: keeps only what the two share.

The part keeps its name, and `$Part.vol=$` gives the volume of the result. In the tree, each operation is under its part, in the order it was made. You can choose it, to see which region of the part came from it, edit it and delete it. You can also change the operation of an extrusion you already made, for example to join two parts. A part that already has operations cannot become a piece of another.

- A face keeps its name even if a hole is opened in it or it is split in two. In that case its area is the sum of the pieces.
- The faces of an operation can also be named and drawn on, such as the floor of a pocket. Without a name, they show the automatic one, such as `Ext2.C1`.
- If the operation does not touch the part or removes nothing from it, the window warns you, the tree marks which one it is and you still see the part as it was before. It is almost always going the wrong way.
- Faces that end up at the same level merge into one. It shows the name of the oldest one and, in formulas, answers to both, with the whole area. Two equal cylinders, one after the other, merge too.
- If you drew a side as two segments, its two faces stay separate. See [Merge faces](#merge-faces).
- In a sketch, the reference edges are those of each whole extrusion, even where another operation removed material.

### Fillets and chamfers

The **3D** button has **3D fillet…** ![3D fillet](../icons/fillet3d.svg) and **3D chamfer…** ![3D chamfer](../icons/chamfer3d.svg). Tap the edges in the window or in the tree, enter the radius or the distance and press **Apply**. Another tap removes an edge. The value can be a formula, such as `R` or `t/2`, and applies to all of them. You can also tap an edge twice and press **Round** or **Chamfer**.

- Edges that continue one without a corner are included automatically, such as the whole rim of a plate with rounded corners.
- The chamfer removes the same distance on both faces.
- In the tree it appears as `Red1` or `Cha1`, under its part. There you can change its value, its edges or its type, and delete it. Each new face has a name, such as `$Pieza.Red1.C1.area=$`.
- It takes its place among the features: what you add later is not rounded. Splits always go last, and the edges they make cannot be rounded for now.
- If the value does not fit, the window warns you and still shows the previous part. The radius can be equal to the thickness, or to half the width for a fully rounded end: the face that disappears is no longer in the list.
- If another feature removes one of its edges, the window says which one is missing. Remove it in the fillet panel.
- A later sketch sees the original edges, without rounding. You cannot draw on the face of a chamfer yet.

### Split a part

**Split 3D…** ![Split 3D](../icons/split3d.svg), in the **3D** button, splits a part with the lines of a sketch, without removing material. Draw the sketch on a plane or on a face. A solid is separated into regions and a surface, into pieces you can then [trim](#trim-surfaces). Use it to give each region a different material, or to mark on a face the area where a load goes.

- In **Reach**, **Goes through the part** cuts it completely to both sides of the sketch. **Between two distances** uses **From** and **To**, for example to split only one face of a solid. On a surface the distances do not change the result as long as the cut reaches it.
- If the cut goes through a solid, there are two regions that share the wall. In the tree they are `Div1.R1`, the one inside the profile, and `Div1.R2`, the one outside. With an open line, `R1` is the one on the left as you follow it.
- If it only touches a face, or goes in without reaching the other side, that face is divided and there is still one volume. With a fill you do get two regions, because it also separates the bottom.
- An open line has to cross the part from side to side. If it ends inside, the window warns you: extend it.

`$Part.Div1.R1.vol=$` gives the volume of a region. The volume of the part and its outer area do not change. The piece of a face that stays outside keeps its name, and the one inside gets a new one.

On a surface, the split is done in its place, and its line must cross it from edge to edge. On a solid, splits are done at the end, on the part with all its other operations, even if they come earlier in the tree. If you add material later, the extrusion may no longer go through: change **To**.

### Merge faces

**Merge faces…** ![Merge faces](../icons/merge3d.svg), in the **3D** button, makes one out of several neighbouring faces on the same surface. Tap one and the panel says which ones it can be merged with. **Add the neighbours** takes them all.

It works with flat and cylindrical faces, and with the pieces of a warped surface that was split. Two different warped surfaces do not merge even if they touch: make a new fill with the outline of both.

You can also start from a face. When a face has neighbours on its same surface, its box shows them. Tick the ones you want and tap **Merge faces**: they become one, with the name of the oldest, and formulas that use the other still work. For example, the two faces of a side drawn as two segments.

It stays in the tree as an operation. To separate them again, delete it. Two faces separated by the wall of a split cannot be merged: delete the split.

### Faces and edges

Faces and edges come from the part: you can look at them, name them and use them in formulas, but not move or delete them. One tap chooses the one under your finger and another opens its box, with its area or length, its name, **Edit part** and, on a flat face, **Draw here**.

Every face and edge has an automatic name, made of the operation that created it and a number: `Ext1.C3` is face 3 of the first extrusion and `Ext2.A1`, an edge of the second. The letters are the same in both languages: `C` for a face, `A` for an edge and `R` for a region. `Ext` is an extrusion, also one that removes material, `Rev`, a revolution, `Sup`, a fill, `Div`, a split, `Red`, a fillet, and `Cha`, a chamfer. They work in formulas, after the name of the part:

| Formula | What it gives |
|---|---|
| `$Part.Ext1.C3.area=$` | The area of a face |
| `$Part.Ext2.top.area=$` | The area of an end |
| `$Part.Ext2.A1.L=$` | The length of an edge |
| `$Part.Div1.R1.vol=$` | The volume of a region |

The numbers do not change when you delete other faces or operations, and they are not used again. In the extrusion panel, **Operation name** changes `Ext2` to another, such as `Support`, and formulas follow. An edge between two operations belongs to the most recent one.

For a shorter name, give it one. It comes from the sketch:

| In the sketch | In the part | Example |
|---|---|---|
| A line named `Tissue` | The face that line sweeps | `$Part.Tissue.area=$` |
| A point named `Rim` | The edge that point sweeps | `$Part.Rim.L=$` |
| The fill | The end faces, `base` and `top`. Those of an operation also need its name, as in `Part.Ext2.top` | `$Part.top.area=$` |

`base` is the face at **From** and `top`, the face at **To**. You can rename them, and also name the edge between two faces. Changing the name in the box changes the one of the line or point in the sketch, and formulas follow. Two in the same part cannot share a name.

The name survives changes in size. If you delete the line and draw another, the new face does not have it, and its automatic number is different too. A formula that used the previous one warns you.

### The volume on the sheet

Each part is a variable with its name. `$Cilindro.vol=$` shows its volume and `$Cilindro.area=$`, the area of all its faces. They work in any formula, for example `$m:ρ*Cilindro.vol$`.

Reading order matters: what the window uses goes before it, and what uses the part goes after it. While the part is being calculated you see “…”.

The program that makes the solids downloads the first time, about 7 MB. After that it works offline. If the download fails, tap the window to try again.

## Gear

**Gear** (Constraints group) links the rotation of two gears with a rotation ratio.

### Creating the relation

1. First position the gears by hand, with the teeth not interfering.
2. Select 2 lines, one rigid with each gear (for example the radius of each one that starts at the fixed center).
3. Type the rotation ratio and create the relation.

The pose at that moment is the starting point and from then on the rotation of both is governed by the ratio.

### The rotation ratio

- It is negative if they turn in opposite directions.
- It accepts a formula, e.g. `-17/34`. If the formula uses **drawing variables** (`-L/r`), the ratio follows them: changing `r` or `L` recalculates it, and the current pose becomes the starting point (the gear does not jump). A variable that does not exist gives a clear error.
- With equal modules it is −z1/z2, or the ratio of the pitch or base diameters, not of the outside ones.
- **To correct it**, double-click (or double-tap) the label of the relation (`G1`, `G2`…). The ratio opens with its current value (`7/3` if it is a simple fraction). On accepting, the pose at that moment becomes the starting point, as when it was created. It can be undone.

### Use and conditions

Drag any point of one of the gears and the other turns with the ratio, for several turns.

If a fixed point keeps one from turning, neither turns: the app tells you which point to release. The same with a rack.

Conditions: each gear turns around a fixed point (the end of the line that coincides with it) and its points are tied to the center, like those of a [circular array](04-dividir-copiar-y-repetir.md#circular-array).

It does not model tooth contact. If the ratio is a formula of variables (`-z1/z2`), changing `z` or `m` updates it automatically. If it is a fixed number, position again and create the relation again.

## Rack

**Rack** ![Rack](../icons/rack.svg) (wheel and rack, Constraints group) links the rotation of a wheel with the advance of a point.

### Creating the relation

Select, in this order:

1. The radial line of the wheel.
2. The line of the rack (or the ground).
3. The point that advances.

Then type the ratio.

### The ratio

It is how far the point advances for each radian the wheel turns (signed; the radius of the wheel). A wheel rolling to the right on the ground turns clockwise, so the ratio is −radius.

The ratio can also be a formula of variables (`-R`): it is recalculated when `R` changes. To correct it, double-click (or double-tap) the label of the relation (`Cr1`, `Cr2`…). With the new ratio the point that advances must still be the center of the wheel (at |ratio| from the rack line); if not, the app says so and changes nothing.

### Which point to choose

- For a wheel rolling without slipping, the point is its **center**, not a point on the rim. The app checks this: if you chose the end of the wheel line at the rim, it uses the other end.
- For a pinion with its rack, a point of the rack.

### Use and conditions

Drag the wheel or the point and the other moves with the ratio.

- The pinion must turn around a fixed point (or one tied to a fixed point with ["Coincident"](05-restricciones.md#coincident)).
- The rack line gives the direction of advance.
- It does not model tooth contact.

## Finite relations

**Finite relations** ("Only within limits", in the [properties](03-seleccionar-y-editar.md#properties) of an element, in the list of its constraints) make a relation hold only while the elements touch.

### By default and with the box checked

- **By default,** a tangency, a point on a line or on an arc holds even if the elements are not seen in contact (for the solver, lines and circles are infinite).
- **With the box checked,** the relation only holds while the elements **touch graphically**: their contact point falls within the limits (the segment between its ends, the sweep of the arc) and the separation is almost zero. Outside that, the elements are left free.

If they cross within a single step, the contact is still captured.

### Stop at edges

With **Stop at edges** (it appears when you check "Only within limits") the element is not left free when it goes out through an edge: it stops there and the relation resumes when it goes back inside.

- The point stays at the end of the segment or of the arc.
- In a tangency, the end of the segment or of the arc rests on the other element.

### Example: Geneva drive

It is useful for slots and contacts that begin and end. A Geneva drive is built with a finite "point on line" relation between the pin and each slot (the drive advances one slot per turn of the driver).

With ideal geometry (a/d = sin(π/n)) the pin enters head-on through the mouth; with any other, it enters from the side and the drive makes a jump when capturing it.

### Where it is available

- Point on line.
- Point on circle or arc.
- Line-circle or arc tangent.
- Tangent between arcs.

## Libraries

A **Library** is a document with functions, scripts and tables that you want to use in others.

### Creating a library

In **Settings → Library** check "It is a library" and fill in its card:

- Name.
- **Alias** (a short prefix, e.g. `UF`).
- **Unit**: **mm** or **in**, the unit the library's unitless numbers are written in (8 is 8 mm or 8 in). It is declared explicitly when you tick "Es una biblioteca". Inserting it into a drawing with another unit gives a warning and changes no number: to make it work in any, write lengths with a unit (`8'mm`).
- Author.
- Description.
- What is **public**: by default, its functions and scripts. What those need travels too, as private, and the examples do not travel.

### Saving

"Save to [GitHub](11-archivo-y-exportacion.md#github)" leaves it in the `MyLibrary/` folder of the repository, with the extension `.acad.lib` (before, `.alib.json`, which still opens and is replaced when saving) and a version that goes up by itself (v1, v2…). If it had been opened from another folder, it offers to send the original to the trash.

"Open from GitHub" has the **Libraries** tab to reopen it.

### Using it in another document

1. Choose **[File](11-archivo-y-exportacion.md#file-button) → Insert library…**.
2. Choose it and confirm the alias.

A block `▸ UtilidadesFatiga (UF) · v3` is added, with a copy of its definitions (it works offline).

Its names are used with the alias: `UF.C_(surf)(520'MPa, "machined")=`, `UF.Neuber_(steels)_(1,1)=`. The prefix is drawn in gray.

It applies from its place on the page, like any definition, and its functions always use their own tables even if your document has others with the same name.

### Updating

If the library changes on GitHub, the block shows `⟳ v4`. In its properties (double tap), "Update" brings in the new version and first tells you which names are added or disappear.

### Decimal separator and angle mode

- If the library uses another decimal separator, it is converted when inserted.
- If it uses another angle mode, the block warns you.

---

[← 8. Splines and paths (cams and trajectories)](08-splines-y-trazados.md) · [Index](README.md) · [10. Style, layers and view →](10-estilo-capas-y-vista.md)
