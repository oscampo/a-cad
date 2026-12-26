<!-- es: 9c2ea4107a -->
# 6. Dimensions

Dimensions: measurements that drive the geometry or only read it, with formulas, names, scale and units.

The full list of functions and operators, with examples, is in [Functions and operators](funciones.md).

[← 5. Constraints](05-restricciones.md) · [Index](README.md) · [7. Text and calculation →](07-texto-y-calculo.md)

---

## Dimension (D)

![Dimension](../icons/dim-dist.svg) **Dimension (D)** (after Text): a single tool for all dimensions.

Tap the elements and the dimension is created automatically once the selection is complete:

- **2 points** or **a point and a line**: the distance.
- **2 parallel lines** (less than 1° apart): the distance between them.
- **2 non-parallel lines**: the angle. Axis lines, centerlines and the arms of a center mark also work. If they cross at the midpoint of one of them, you get the angle of 90° or less; drag the text to dimension another one.
- **An arc**: the radius.
- **A circle**: the diameter.
- **An arc or circle with another element** (a point, a line, another arc or circle, or an ellipse): the distance from that element to the center.

**Arc or circle against another element.** Tap the other element first and then the arc or circle (an arc alone, tapped first, gives its radius), or select them before choosing the tool.

**With a previous selection.** If something was already selected when you chose Dimension, it dimensions that selection (a single line gives its length).

**Removing from the selection.** Tap an element again to remove it; Esc clears the selection.

## Distance

![Distance](../icons/dim-dist.svg) **Distance** dimensions these cases:

- 2 points.
- 1 line.
- Point + line.
- **Arc or circle + another element**: distance from that element to the center.
- **2 parallel lines**: perpendicular distance between them.
- **2 concentric arcs or circles**: the distance between them, along a radius. Changing its value changes the difference of radii. Drag the label to rotate the dimension line. If the centers coincided without any constraint, [Concentric](05-restricciones.md) is added. If they are not concentric, the distance between centers is dimensioned.

**Parallel lines.** If they did not have the [Parallel](05-restricciones.md#parallel--perpendicular) constraint, it is added, unless the dimension is a reference one. The lines must be parallel within 1°.

- **Small dimension.** If two arrows do not fit, they go outside and the value moves to a horizontal leg. You can drag the value between the extension lines and it stays there; drag it outside to get the leg back.

## Angle

![Angle](../icons/dim-ang.svg) **Angle** dimensions 2 lines.

**Value with no limit.** 250° or 400° (one full turn and 40°) are valid; see [Angles without limit](#angles-without-limit) below.

**Sector.** Where you place the dimension decides which sector is dimensioned (for example 20° or 160°). Drag the dimension to reposition it.

## Radius / ⌀

![Radius / ⌀](../icons/dim-rad.svg) **Radius / ⌀** dimensions an arc (R) or a circle (diameter, with the ⌀ symbol).

They follow the ANSI standard:

- **Text inside:** the dimension line runs through the interior.
- **Text outside:** a radial leader with the arrow touching from outside.
- **Leader through the center** (arcs only): drag the text **toward the side where there is no arc**, inside or outside the circle. The arrow stays on the arc, the line runs through the center and continues as far as you want to a horizontal landing with the text, as in SolidWorks.
- **Dashed arc** (arcs only): if the text is off the arc but within 30° of one of its ends, the arrow stays on that side and a dashed stretch extends the arc to it. Farther away, the leader runs through the center if the arrow lands closer to the arc on that side.

The radius dimension of an arc always marks the **center** with a "+", wherever the text is. If the arc already has its [center mark](#center-mark), only that one is shown.

## Scaled dimension

**Scaled dimension** (distances, radii and diameters): type `value[*k]` in the dimension's value, e.g. `4[*10]`.

**What it measures and what it says.** The **drawing measures value × k** (here 40 units) and the **dimension says the value** ("4"), <u>underlined</u> as in ISO 129 / UNE 1-039. With `4[*0.1]` the drawing measures 0.4 and the dimension still says "4".

**Formulas.** The value can be a formula (`D1/2[*10]`) and **so can the scale**. The scale can be a number, a text variable (`30[*k]` with `k:25` in a text) or a formula with dimensions (`4[*2*D1]`). If the variable changes, the drawing is recalculated and the dimension still says 30.

**Read-only dimensions.** When you check "Read-only" the **Scale (×)** field appears (empty = no scale) and the dimension says the **measurement ÷ scale**, underlined and in italics (a measurement of 13.333 with scale 10 says "1.333").

**Where it shows.** The scale is shown when you edit the dimension (`value[*k]`, or in its field) and disappears when you delete it.

**Limit.** It does not apply to angles.

## Dimension with unit

**Dimension with unit** (distances, radii and diameters): type the value with its unit, `126'in`.

**What it measures and what it says.** The **drawing measures the real thing** and the **dimension says it in its unit**: "126 in".

- A length is measured in mm: `126'in` measures 3200.4.
- Another SI quantity: `5'kN` measures 5000, `12'V` measures 12.

**Changing the unit.** In the dimension's window, **Dimension unit** shows and changes the unit:

- With a number it converts it: `126'in` becomes `3200.4'mm`.
- With a formula it only changes the unit at the end: `D2*2'ft`.

**Formula with no unit at the end.** The dimension says the unit of a dimension in the formula that has the same quantity (`D2*2` with D2 in inches says in). If there is none, it says the SI unit.

**Seeing it smaller or larger.** Use the scale: `126'in[*0.1]` draws 320.04 and the dimension still says "126 in", underlined.

**Read-only.** In a **read-only** dimension, the unit only changes the label (a measurement of 254 mm, with the unit in, says "10 in").

**Fractions.** In inches you can type `5/8` or, with a whole part, `1+5/8`. The dimension draws them as in AsciiMath (the whole part and the stacked fraction) while they still equal what the dimension measures, and `.875` typed without a leading zero is shown as `.875`. A computed value is shown in decimal: it is never rounded to fractions. Reference and scaled dimensions are always in decimal. In SVG and DXF the fraction is written as plain text (`1 5/8`).

### Scale with units

**Scale with units** (representation scale): for a quantity that is not a length, the scale carries units and the quantity times the scale gives the drawing length.

**Example.** `30'kN[*1'mm/kN]` measures 30 mm and the dimension says "30 kN", **not underlined** (it is not out of scale, it is at the scale you declared).

**Scale as a variable.** The scale can be a text variable, `eF:1'mm/kN`, and each dimension or vector uses it with `[*eF]`. Each one reads the `eF` defined earlier, following the [reading order](07-texto-y-calculo.md#reading-order). If you redefine it further down (`eF:10'mm/kN`), the scale of everything below changes.

**Warnings.** If the quantity times the scale does not give a length (`30'kN[*2'mm]`), the app warns with ⚠. Without a scale, `30'kN` measures 30000 (in SI), and the app warns you too.

**Read-only with another quantity.** A **read-only** dimension with a unit of another quantity (kN) needs a scale with units to read the measurement. Until it has one, it says "⚠ kN". With the scale, it says the measurement divided by the scale (45 mm with `1'mm/kN` says "45 kN").

### Dimensions with unit in formulas

In formulas and calculation texts a dimension with a unit enters as a **quantity**: what its label says, with its quantity and without the scale.

**Example.** With D2 = 126 in and D4 = 20 in, `A:D2*D4=` gives the area (in m²; `A='ft^2` asks for it in ft²).

**Dimension without a unit.** It still enters as a number: to add it to one with a unit, give it the unit in the formula, `D1'mm+D2` (`D1+D2` gives ⚠).

## Read-only (reference)

It measures and shows the value in italics without constraining the geometry.

- Tap a dimension once to **select** it (for example to delete it), **drag** it to reposition it, and **tap twice** to edit its value.

## Formulas

Any dimension can take an expression: `3π/4`, `2π*5`, `10*sin(30)`, `10+1/3`, `√2`, `2^3`. The same applies inside the `expr=` outputs and the `x:...` assignments of the [texts](07-texto-y-calculo.md#assign-and-show-values).

### Ranges

**Ranges** are vectors of evenly spaced numbers:

- `x:start..end;n` defines `x` with `n` elements between `start` and `end` (both included).
- `x:start..step..end` defines `start`, `start+step`... without going past `end` (the step can be negative).

Each part can be a formula. `x=` shows the elements; a vector cannot yet be used inside a numeric formula (it warns).

### Operators and constants

- **Operators**: `+ - * / ^` (also `×`, `÷`, `**`) and implicit multiplication (`2π`, `3(4+1)`).
- **Constants**: `π` (or `pi`) and `e`.

### Single-value functions

- `sin` (or `sen`), `cos`, `tan`, `sec`, `csc`, `cot`: in degrees, or in radians if the argument contains π or is an angle.
- `asin`, `acos`, `atan`: return degrees.
- `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh`.
- `sqrt` (or `raiz`, `√`), `abs`, `exp`, `ln`, `log` (or `log10`).
- `deg(x)` (radians to degrees) and `rad(x)` (degrees to radians).
- `floor` (`piso`), `ceil` (`techo`), `trunc` and `sign` (`signo`).

### Multi-value functions

The values are separated with `;` (or with a comma followed by a space or after a variable; `2,5` is the number 2.5):

- `round(x; n)` (`redondear`): `n` decimals, 0 if omitted; halves round away from zero.
- `min(a; b; ...)`, `max(a; b; ...)`.
- `clamp(x; mínimo; máximo)`.
- `mod(a; b)`: the result takes the sign of `b`.
- `hypot(a; b; ...)`.
- `atan2(y; x)`: degrees.

### Comparisons

`< > <= >= == !=` (also `≤ ≥ ≠`) give 1 if true and 0 if not (`==` and `!=` tolerate rounding).

`if(condición; si_verdadero; si_falso)` (or `si`) chooses between two values: it only calculates the chosen branch, so `if(D1==0; 0; 10/D1)` does not fail.

### Reserved names

The names of these functions cannot be used as a dimension or variable name, nor can `j` (the imaginary unit, lowercase only). `t`, `ω`, `θ` and `α` are free names, like `x` and `y`; inside an actuator and a graph that simulates, `t` is always time and takes precedence over a `t` defined in a text.

## Dimension names and formulas between dimensions

Each dimension has an automatic name by type:

- **D**: distance.
- **A**: angle.
- **R**: arc radius.
- **O**: circle diameter.

This gives D1, D2, A1, R1, O1...; the number is not reused.

**Where to see and change it.** You see it in the [element tree](10-estilo-capas-y-vista.md#element-tree) and when you tap the dimension twice, where you can also **change it** (letters, numbers and _; the new name is updated in the formulas that use it).

**Using it in formulas.** A dimension's name can be used in another's formula: `D1*sin(3π/4)`, `D1/2+1`, `2*O1`.

**Recalculation.** When you change a dimension's value, the ones that depend on it are recalculated automatically and the geometry is solved again. If the result is impossible, the app undoes everything and warns you. A result is impossible if there is a conflict, or if a distance or radius would end up zero or negative.

### Rules

- An **angle** enters the formula as its measure in radians (like π): `sin(A1)` works and `R1*A1` is the arc length.
- **Read-only** (reference) dimensions can be read, see [below](#read-only-dimensions-as-inputs).
- There can be no cycles between driving dimensions (D1 depends on D2 and D2 on D1).
- A diameter (O) is worth the diameter, not the radius.
- If a dimension that another depended on is deleted, the latter keeps its current value and the app warns you.

## Read-only dimensions as inputs

The formula of a driving dimension can read a reference dimension, that is, a measurement of the geometry (the length of a line, an angle, a radius). See [Driving and reference dimensions](conceptos.md#driving-and-reference-dimensions).

### How it is solved

The measurement depends on the geometry, and the geometry depends on the dimension. So the app **solves and recalculates in rounds** until the formula matches the measurement. It uses the secant method and, if that does not converge, damped iteration.

This happens when editing a dimension, when creating one and **while you drag**, so the output dimension moves with the drawing.

**Fixed points.** So that the output does not push the input, the app **keeps fixed the points measured by the read-only dimensions that the formulas read** while solving. In an involute, for example, the chord D1 = R·A1 gets longer without moving the tangent point that A1 measures. If the drawing needs those points to move, the app retries without fixing them.

**While dragging.** When you drag a mechanism with formulas that read measurements, a point on a circle that the mouse cannot reach exactly is pulled in on its own in the first calculation pass.

**If it does not stabilize.** For example, a dimension defined as its own measurement + 1: it is undone and you are warned.

### Example: the wheel that rolls without slipping

**The tangent point T governs** (the input): D1 (read-only) measures the distance from the origin to T and A1 (driving, in radians) is worth `D1/(O1/2)`.

When you drag T along the ground, the wheel turns as much as it advances and the marked point P, which stays as the output, traces the cycloid, over several turns.

**What is best.** It is best for the input to be the most stable measurement (the position of T) and the output the calculated one. Doing it the other way round (dragging P and having the distance read the angle) works, but is ill-conditioned near the ground.

### Limit

A very fast drag may stop converging at some step (the last good state is kept).

## Angles without limit

An angular dimension no longer stays between 0° and 180°.

- Type 250° and the geometry ends up at 250° (the arc is drawn beyond 180°).
- 400° is one full turn and 40° (the arc shows the 40°).

**Direction.** It is measured in the direction (counterclockwise or clockwise) in which the dimension was created.

**Read-only.** A **read-only** angular dimension follows the geometry without jumping: going from 180° to 190°, to 360° and to 400° it keeps growing, and on the way back it goes down again. To do this it takes the equivalent closest to the last value, so it stays correct as long as each change is less than half a turn.

**Old drawings.** They keep their 0° to 180° value until you edit that dimension (by tapping it twice) or drag it to another sector, and from then on it is continuous.

## Position of the angular dimension text

The angular dimension moves like a linear one: drag its text.

- **Between the lines.** The text slides along the arc and its distance to the vertex follows your finger.
- **Outside the extension lines.** Drop it a little beyond one of the lines and the text stays outside the angle, with the arc extended up to it. The margin is up to 30° (less if the angle is small, or a quarter of the neighbouring sector if that one is narrow); farther, in another sector, it changes the dimensioned angle (20° or 160°) and the text goes back to the middle of the arc.
- **Short arc.** If the arc leaves no room for two arrows, they go outside pointing inwards, the arc continues beyond them and turns into a horizontal stub with the text (unidirectional system), like a small linear dimension.

## Degrees or radians

Angular dimensions have a unit selector.

- **Degrees:** sin/cos/tan use degrees (radians if the argument contains π).
- **Radians:** everything is in radians.

Dimension formulas always read degrees; the **calculation texts** and the graphs follow the **Settings → Angles in** option (radians in new drawings, degrees in earlier ones).

## Point color

Tap a point twice and choose its color in the [properties](03-seleccionar-y-editar.md#properties) window (palette or free color; "auto" goes back to the normal color).

The color is only visible on screen: points do not appear in exports.

## Free label

**Free label**: at the end of a dimension's value, `["texto"]` changes what it says: `50["D"]` measures 50 and drives the drawing, but reads "D".

**With a formula.** With `[$fórmula$]` or `[$$fórmula$$]` the label is drawn with the text engine (subscripts, Greek letters, fractions): `50[$D/2$]`, `8[$r_1$]`.

**With the value.** Inside a quoted label, `<>` is the dimension's value (the number with its unit, without the ⌀ or R symbol). For example, `["Acetabulum diameter : <>"]` reads "Acetabulum diameter : 40.052 mm" and follows the dimension if it changes. The `<>` can go at the start, at the end or in the middle (`["<> (nominal)"]`), and can be repeated. If you want the symbol, type it: `["⌀<> H7"]`. It also works on a reference dimension, which has no value to type. In a label with a formula (`$…$`) and in leader lines, `<>` is not replaced.

**With a scale.** It combines with the scale, in that order: `30[*1'mm/kN]["F"]`.

**Editing and removing.** When you edit the dimension it is shown in full; to remove it, delete the bracket.

**Export.** In the SVG and the DXF a label with a formula comes out as plain text.

## Drilling symbols

In the **free label of a dimension**, a **leader line** and a **text** you can type the drilling symbols: **⌀** diameter, **↧** depth, **⌴** counterbore and **⌵** countersink. They are typed with the backslash, like Greek letters: `\diam` becomes ⌀, `\depth` ↧, `\cbore` (or `\counterbore`) ⌴ and `\csink` (or `\countersink`) ⌵ when you type a space or any other non-letter. The text fields also have a bar with the most recently used symbols and a **Symbols** button that opens a panel by families, with each one's name; they insert the symbol at the cursor. A typical drilling note: `M8 \depth 16 \csink 20`. With `\\` in front (`\\cbore`) the word is not converted.

**In a dimension** the symbols go in the dialog's **Dimension text** field, not in the value (which only takes a formula, unit and scale). Empty, the dimension says its value; type the text you want there and use `<>` (the **Value** button) where the value with its unit goes: `⌀<>` reads «⌀8 mm», `M<> ⌵ 16` reads «M8 ⌵ 16». Its buttons bring the drilling symbols, ° and ±. It works with the scale and the unit (`8'mm[*2]` with the text `⌀<>`). If you type a symbol in the value, the dialog tells you where it goes. A formula label (`$…$`) does not accept these symbols. Typed by hand at the end of the value, `8["⌀<>"]` still works and the dialog splits it when it opens.

The symbols do not come from the font: they are drawn with strokes, with the proportions of **ISO 7083:2021** (table 6, from ISO 129-1) and the height of the text digits. So they look the same in any font and on any device, and in the SVG and DXF they come out as lines, not letters. In the field where you type, the symbol is shown with the system font (on an iPad, a ⌴ or ⌵ may look like an empty box), but the drawing is correct.

### Stacked limits and deviations

There are no tolerance fields: they are written as a formula in **Dimension text**.

| For | With a decimal point | With a decimal comma |
|---|---|---|
| Limits | `$${:(1.257),(1.250):}$$` | `$${:(1,257),(1,250):}$$` |
| Nominal and deviations | `$1.250 {:(+0.007),(-0.000):}$` | `$1,250 {:(+0,007),(-0,000):}$` |
| With count and diameter | `$"2x ⌀" {:(0.6257),(0.6250):}$` | `$"2x ⌀" {:(0,6257),(0,6250):}$` |

- The field must **start with `$`**. With text in front of it, you see exactly what you typed.
- Accompanying text goes in **straight quotes** (`"2x ⌀"`). Curly quotes (`“ ”`) do not work: on the iPad, turn off **Settings → General → Keyboard → Smart Punctuation**.
- A **comma** goes between the two parentheses. The first one is on top.
- Type the trailing zeros (`0.6250`): they are shown as typed.
- The numbers are fixed text: **they do not follow the measurement**, and `<>` does not work inside a formula.
- The formula uses the dimension's font.
- **SVG and DXF** exports write the formula as unstacked text; on screen, PNG and PDF it is stacked.

### Geometric tolerances

The 14 characteristic symbols of **ISO 1101** are typed the same way, with the backslash, and drawn with strokes: `\straightness` ⏤, `\flatness` ⏥, `\circularity`, `\cylindricity` ⌭, `\profileline` ⌒, `\profilesurface` ⌓, `\parallelism` ⫽, `\perpendicularity` ⟂, `\angularity`, `\position` ⌖, `\concentricity` (or `\coaxiality`) ◎, `\symmetry` ⌯, `\runout` and `\totalrunout` ⌰. Those without a character of their own (circularity, angularity and circular run-out, so they are not mixed up with the ordinary circle, angle and arrow) stay as `\name` in the text and show as the symbol in the drawing. The **Symbols** button of the text fields inserts them. The proportions come from table 1 of ISO 1101:1983; the tolerance frame (the box with the value and datums) is not there yet.

### Tolerance frame

`\frame{cell | cell | ...}` draws a **tolerance frame** (ISO 1101) in a **dimension label**, a **leader line** or a **text**: a rectangle 2H high (H is the digit height) divided into cells by the `|` bars. Each cell holds text and symbols (`\name` or its character): `\frame{\position | ⌀0,1 \mmc | A | B}` is a position tolerance of ⌀0.1 at maximum material with respect to datums A and B. A single cell, `\frame{25}`, is a theoretically exact dimension and `\frame{A}` a datum. The frame is an inline box: it can sit among text (`Position \frame{...} on 4 holes`), in a dimension label next to `<>`, and it is drawn with strokes the same on screen, in SVG and in DXF. A `\frame{` without its `}` stays as text.

The **Tolerance** button on the symbol bar (in the text field of a dimension, a leader line and a text) opens a box that builds the frame: pick the characteristic, turn on **⌀** if the zone is cylindrical, type the value, the modifier (Ⓜ, Ⓛ or Ⓟ) and up to three datums, each with its own. A preview draws it and **Insert** writes it at the cursor. With the cursor inside a frame already written, the same button opens it to **change** it. There are also **Datum (letter)** and **Theoretically exact dimension** for the single-cell frames.

**Datum triangle.** On a **leader line** (without a body), the **End** field swaps the arrow for the **datum triangle** (ISO 5459), empty or filled: its base sits on the element (on a line or a circle, perpendicular to it) and its apex points to the label, where the line starts. With the label `\frame{A}` it is datum A. The triangle also comes out in the SVG and the DXF. Its side is 16 px of the dimension font (my proportion, not the standard's).

The **ISO 2692** modifiers are more symbols: `\mmc` Ⓜ maximum material, `\lmc` Ⓛ least material and `\proj` Ⓟ projected zone.

## Dimension font size

**Dimension font size**: with **Settings → Dimensions use the text font size** (on in new documents), the dimension font is measured like that of the texts.

- **On:** in **points** with a page and in drawing units without one; dimensions grow and shrink with the zoom along with the drawing, also when exporting.
- **Unchecked** (earlier drawings): the font is in screen pixels and does not change with the zoom.

### Where to choose it

- In the [Style](10-estilo-capas-y-vista.md#style) panel, under **Dimension text**: with no dimensions selected it changes the document's, which all dimensions without their own follow; with dimensions selected, theirs.
- In each dimension's window (double tap), under **Dimension text**, next to the size: the **font** of that dimension (the interface font if you choose none). It works with the text-font option on or off, and it also comes out in the SVG.
- Several at once: in the [Style](10-estilo-capas-y-vista.md#style) panel, the **Font** row also changes the font of the selected measurement dimensions and leader lines. To pick them with a selection box, the selection filter must allow **dimensions and constraints**; without that filter, the box only takes elements.

### Arrows

Arrows and spacing grow with the font. Arrowheads follow the ASME Y14.2 standard: their length is the height of the digits and their base is a third of the length (3:1), filled. Leaders use the same arrow as the document's dimensions; with a line thicker than normal (weight 2), the arrow grows with the weight so the line does not hide it.

## Center mark

![Center mark](../icons/centermark.svg) Select one or more **circles or arcs** and tap **Center mark** (group Dimensions, intersection, split and copies): a thin center-line cross is drawn at their center, with the crossing on a long dash and each arm extending **3 mm** past the outline. The button only adds the mark. To remove it, tap the cross and delete it: the whole mark goes and the circle or arc stays.

**Orientation**: it does not always have to line up with the drawing axes (a rotated part, for example). Select the circles or arcs **and a line** (the part's edge) and tap **Center mark**: the crosses align with that line and **follow it** if the line turns (by a constraint or by dragging it). A copy aligns with its own line if that is copied too; if you only copy the circle, it keeps following the original. In the properties of the circle or arc you can type a **fixed angle** in degrees, or **release it from the line** (it keeps its current angle). If you delete the line, the mark goes back to the drawing axes.

**Radial to an arc**: for holes laid out on an arc, tap the circles **and the arc**, then **Center mark**: in each cross one arm is radial (it points at the arc's center) and the other is tangent, drawn as a stretch of arc concentric with the reference, and they follow if something moves. If the circle is too large for that arc, the tangent arm is drawn straight. When you relate or dimension the mark, its tangent axis counts as a **straight line**. The arc is only a reference and gets no mark. With two arcs, the reference is the last one you tapped. If you pick three or more elements with several arcs, the last one is the reference only if the others are centered on it; otherwise all of them are marked. To release it, use **Release from arc** in the properties.

It is not geometry of its own: it is a property of the circle or arc. The mark follows the element when you move it or change its radius, adds no constraints of its own, travels with copies and is exported to SVG and DXF. A circle on a hidden layer hides its mark too. Its color and pattern scale are the element's; the weight is always thin.

**Relations with the mark**: each mark has two **axes** (that of its first arm and the perpendicular one, or aligned with its reference line) that you can **pick by tapping them**, like a line, and use in relations: a point on the axis (**Coincident**), parallel, perpendicular, collinear, a point-to-axis dimension. The axis goes through the center and follows the mark's orientation, so the relation holds on the drawn axis. The axes are neither drawn nor exported (the mark already is); if you delete an axis it is created again, and if you remove the mark they go away with their relations.

## Center line

![Center line](../icons/centerline.svg) Select the **two edges** of a cylinder (a hole or a shank seen from the side: two nearly parallel lines) and tap **Center line**: its axis is created, a thin «axis» linetype line halfway between the two, sticking out **3 mm** at each end. It does not matter if the edges were drawn in opposite directions.

**Lengthen and shorten**: select the line and drag either end along the axis; the end stays where you drop it (if you drift sideways it snaps back to the axis) and that length is **remembered**: if you later move the edges or change the diameter, each end keeps its distance from the edge. It can be made shorter than the cylinder, but not almost zero-length. Dragging the whole axis sideways puts it back in place.

It is an ordinary line (you can select it, delete it, change its layer or style, and it goes out in SVG and DXF) with one difference: it **follows the two edges**. If you move them, rotate them or change the diameter, the axis recalculates itself; it adds no constraints of its own. **It can be related** to other elements like any line (a point on the axis with **Coincident**, vertical or horizontal, parallel, perpendicular, a dimension from a point to the axis): the axis is the line joining the midpoints of the two edges, so the relation holds on the drawn axis and, if the edges are not fixed, they adjust. If you delete one of the edges, it stays as an ordinary line. A copy or array that includes both edges and the axis carries an axis tied to its copies; if you only copy one of the edges, the copy of the axis stays ordinary.

It is refused if the lines differ by more than 15° (they are not a cylinder) or if there is already a center line between those two. Splitting an edge with Divide releases it (the axis stays ordinary), because the original edge no longer exists.

## Leaders

**Leaders** (annotations): with the dimension tool (or the ![Distance](../icons/dim-dist.svg) Distance button), choose **a point and the element it belongs to**; its window opens. With a line, it is the same gesture as for the vector and the linear actuator: the chosen end is the **head** (see [Head and tail](02-dibujar.md#head-and-tail)).

### Depending on the chosen point

- **Endpoint** of a line, an arc, an elliptical arc or an open spline: **the element itself becomes the leader**. The arrow goes at that endpoint, in the direction of the curve. The color, line type and width are the element's. Change them in the [Style](10-estilo-capas-y-vista.md#style) panel, with the leader or the element selected. The element does not appear in the laser-cut SVG.
- **Center** of a circle or arc, or an **intermediate point**: a straight line of its own is drawn with the arrow at the point and the panel's style.

### The label

The **label is a text of the drawing**: its height is in drawing units, like that of the texts, and its arrow is the same as the document's dimensions.

In its window (when creating it and with a double tap) you choose:

- The label (plain text, `"texto"`, `$fórmula$` or `$$fórmula$$`).
- **Placement**: on a line, an arc or an elliptical arc, an endpoint or the midpoint (by default, the midpoint, beside the line); on a spline, any of its points.
- The **insertion point** of its box (corners, midpoints or center, as in the texts; it is kept a quarter of its height away from the point).
- The **font** and the **height** (with a page, in points, like the texts; it starts with the font and height of new texts).
- **Show only the result**: as in the texts, `$$x=$$` is drawn with its value only (`7.25`), not as `x = 7.25`; a string comes out without quotes.

A label with a formula **reads the drawing's variables** (those of the texts and of the dimensions), like a text: `$$des=$$` shows the value of `des`.

**Dragging.** You can also drag the label: it jumps to the nearest allowed place. If the geometry moves, it goes with it.

**What it does not do.** It constrains nothing: the solver does not see it, and it is deleted with its point or its element (deleting it leaves the element).

**Export.** It appears in the SVG and the DXF, with the formula drawn.

---

[← 5. Constraints](05-restricciones.md) · [Index](README.md) · [7. Text and calculation →](07-texto-y-calculo.md)
