<!-- es: 6a1c792b10 -->
# 4. Splitting, copying and repeating

Learn to split an element into sections and to repeat geometry with linear arrays, circular arrays and mirror copies, linked to the original or not.

[← 3. Selecting and editing](03-seleccionar-y-editar.md) · [Index](README.md) · [5. Constraints →](05-restricciones.md)

---

## Split

![Split](../icons/split.svg) **Split** (in the panel, Dimensions section...) cuts an element into sections. Select 1 segment, arc or circle, plus the points that are on it. Split cuts it at those points.

If you select no points, it divides the element into **n equal parts**:

- On lines, each part gets an equal-length constraint. The parallel, perpendicular and angle constraints of the original line stay only on the first piece (the pieces follow the same line).
- On arcs and circles there is no equal-angle constraint.

## Merge and dissolve points

**Merge points** (next to Split) joins 2 or more selected points into **a single one**.

**Which point stays.** The one that weighs most stays (fixed, generated, with more relations, visible). Whatever used the other points now uses it.

**What it is for.** It fixes two different points that sit in the same place and should not (elements do not chain).

**When it refuses.** It refuses if a line, an arc or a spline uses both points.

**When it asks for confirmation.** If the points are not in the same place, or if relations between them would be lost (a dimension between the two, for example), the app warns and **asks for confirmation** before touching anything.

**Dissolve point** is the opposite of Split. It works with 1 selected point that is the common end of one of these pairs:

- **Two aligned lines.**
- **Two arcs of the same circle** that continue each other.
- **Two elliptical arcs of the same ellipse.** Each arc may have its own axis points, like those a script `earc` run by hand leaves, differing only by noise.

The two parts become **a single element** and the point disappears.

**What is kept.** The style of the first element stays. The fill and the contour group keep passing through it.

**When it does nothing.** If the parts are not aligned, if they belong to different circles, or if anything else uses the point, the app does nothing and says why.

**Relations.** The relations of the point and of the absorbed part **are lost**. If there are any, the app warns and **asks for confirmation** before proceeding. Elliptical arcs are the exception: what was said of the absorbed arc passes to the arc that stays. Only the relations that tied the two arcs together, like a tangency, are lost.

Merge and dissolve can be undone.

**Separate point** is the opposite of Merge. It is for a point used by several elements (two splines joined at their end, a line and an arc…).

**With the point and the elements to separate selected**, those elements move to a **new point in the same place** and are no longer joined to the rest.

**With only the point selected**, each element except the first gets its own point.

**Relations.** Relations that touched the point and only what is separating go with the new point. The ones that joined the two parts (a tangency between them, a midpoint…) **are lost**. In that case, the app warns and **asks for confirmation**.

**When it refuses.** It refuses if only one element uses the point, if a script generates the point, or if a text or a vector uses it. Separate point can be undone.

## Linear array

![Linear array](../icons/array.svg) **Linear array**: select what you want to copy.

**Direction 1.** If you choose a line, the direction goes from its start to its end. With no line, it is horizontal.

**Spacing and number.** Define the spacing and the *total number*. The total number includes the original. If you only give the spacing, the total is 2.

**Direction 2.** It is optional and fills a grid. With no line, it is perpendicular to direction 1.

**Highlighting.** An arrow on the canvas highlights the chosen directions.

## Circular array

![Circular array](../icons/array-circ.svg) **Circular array**: define it with this data:

- **Center**: the origin or a point you tap.
- **Total angle**: 360° by default.
- **Total number**.
- **Equal spacing** or **angle between instances**.
- **Reversed direction**.
- *Skip instances*: for example 3, 5.

## Variables in Split and in the arrays

The fields of these tools (number of parts, spacing, total number, angles and skipped instances) accept numbers and formulas. They also accept dimensions and the `x:value` variables defined in the texts.

### Integer fields

Some fields ask for an **integer** (number of parts, total number, skipped instances). In them, a variable or formula is rounded to the nearest integer, like `round(variable;0)`. A plain number must be an integer.

### Variables menu

The dialogs have a **variables menu** with a filter (all, dimensions, angles, text variables). When you choose a variable, its name is inserted into the field where you were typing, at the cursor position.

## Mirror copy

![Mirror copy](../icons/mirror.svg) **Mirror copy**: select what you want to reflect, press the button and tap the line that acts as the axis.

Points on the axis are shared.

## Linked copies

**Linked copies** (option "Link the copies to the original", on by default): each point of the copy is tied to its original with automatic constraints. So the copy is a rigid replica that **follows the original** if you move it, rotate it or change its size.

### Constraints by tool

- **Linear array**: the distance and the direction (the angle relative to the chosen line, or absolute if there is no line).
- **Circular array**: equal distance to the center and the angle at the center.
- **Mirror copy**: symmetry about the axis and, for circles, equal radius.

The axis of a symmetry carries a **mark of two short strokes** (visible when relations are shown). Tap it to highlight the originals and copies; deleting it removes the whole symmetry of that axis without deleting elements. There is a single mark per axis, even if you made several mirror copies about it.

### Array dimensions

**The array dimensions are optional** ("Show the array dimensions"):

- In the linear array, the distance between the original and the first copy.
- In the circular one, the angular dimension.

### Without linking

With the option off, the copies are independent and carry only their internal constraints.

---

[← 3. Selecting and editing](03-seleccionar-y-editar.md) · [Index](README.md) · [5. Constraints →](05-restricciones.md)
