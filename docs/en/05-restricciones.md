<!-- es: 9cdd42c89f -->
# 5. Constraints

The geometric relations the solver always maintains: horizontal, parallel, tangent, coincident and the rest, with their numbering in the drawing.

[← 4. Splitting, copying and repeating](04-dividir-copiar-y-repetir.md) · [Index](README.md) · [6. Dimensions →](06-cotas.md)

---

Select the elements and press the button. Each button states what selection it needs.

## Horizontal / Vertical

![Horizontal](../icons/con-h.svg) **Horizontal** and ![Vertical](../icons/con-v.svg) **Vertical** apply to lines, or to 2 points.

## Distribute ↔ / Distribute ↕

![Distribute ↔](../icons/con-dsh.svg) ![Distribute ↕](../icons/con-dsv.svg) **Distribute ↔ / Distribute ↕** apply to 3 or more points or texts (a text, by its insertion point).

**Result.** The points end up **evenly spaced** horizontally (x) or vertically (y). The two at the ends (the leftmost and the rightmost, or the lowest and the highest) do not move when you apply it.

**The other coordinate.** It stays free: to align them as well, use Horizontal or Vertical.

**Behavior.** It is a constraint like the others: the spacing is an unknown. If you drag an end point, the ones in between are spread out again. If you drag one in between, they all move.

**Label.** Each point carries the label ↔1 or ↕1.

## Parallel / Perpendicular

![Parallel](../icons/con-par.svg) **Parallel** and ![Perpendicular](../icons/con-perp.svg) **Perpendicular** apply to 2 or more lines.

## Coincident

![Coincident](../icons/con-coi.svg) **Coincident** accepts three selections:

- **2 or more points:** they end up in the same place.
- **Point(s) and 1 line, arc, circle, ellipse or spline:** the points end up on the element.
- **Lines or arcs and 1 ellipse or spline:** the nearest end of each line or arc ends up on the curve.

![Collinear](../icons/con-col.svg) **Collinear**: 2 or more lines.

## Midpoint

![Midpoint](../icons/con-mid.svg) **Midpoint** applies to 1 point + 1 line.

## Concentric (◎)

![Concentric](../icons/con-conc.svg) **Concentric** applies to 2 or more circles or arcs.

**Which one governs.** The center of the first one governs and the other centers coincide with it.

**If they already coincide.** If they already share the center, the app warns you and adds nothing.

## Equal

![Equal](../icons/equal.svg) **Equal** applies to 2 lines (equal length) or to 2 circles/arcs (equal radius).

**Fillet and chamfer.** When you fillet or chamfer a corner, the lines get shorter. Then the equality of their lengths becomes an equality of distances, between the other end of each line and the virtual vertex of the corner. It shows as "=" next to those points.

## Tangent

![Tangent](../icons/con-tan.svg) **Tangent** accepts these selections:

- Line + circle/arc.
- 2 circles/arcs.
- A spline with a line, circle or arc.
- An **ellipse** (or elliptical arc) with a line, circle or arc.
- 2 ellipses.

With ellipses and splines the contact point appears.

## Fix / release

![Fix / release](../icons/lock.svg) **Fix / release** applies to points, lines or circles.

**Effect.** A fixed point does not move when you drag.

## Reference mark

**Reference mark** is set in the properties of a point, with **Reference mark at** and the line. A mark **is not a fixed point**.

### How it works

The solver does not move it while solving. After each change, the mark is **projected onto its line**, which is already in its new position and orientation. This way it slides along the line by itself, carried by it, and **remembers the distance traveled**: the distance between the mark and another point on the line accumulates the path.

**Versus a position dimension.** A position dimension cannot remember the distance traveled, because it returns to the same value when a trip is closed. The mark can.

**Appearance.** It is drawn as an **x**.

### Reset marks

![Reset marks](../icons/mark-reset.svg) **Reset marks** (button in the Spline group, or **Reset** in the point's properties) returns each mark to its *reference*. The reference is the distance along the line, from its first end, that the mark had when it was assigned.

**What it is for.** It is useful for placing the mechanism somewhere else and starting the reading again from zero.

**Take the current one.** **Take the current one** changes the reference.

### Uses

Use it for rails, wheels that roll on a rotating line and planimeters.

**Example, the polar planimeter.** The pole and the arm with the tracer P follow the outline of a figure. The rail (perpendicular to the arm) passes through P and carries a mark.

- D = distance from the mark to P (read-only).
- The wheel's rotation is `(D-D0)/(O1/2)`.
- The area is `arm length × radius × rotation`.

### Rules and limit

- **A single line:** a mark belongs to a single line and cannot be an end of it.
- **Deleting the line:** if the line is deleted, the mark stops being a mark.
- **Copies and arrays:** copies and arrays reassign the mark to the copy of its line.

**Limit.** The mark advances in steps (each solve), so the accumulated travel has an error. The error decreases with finer drags (in the planimeter, 2 to 4 % with a normal drag).

## Indicators

Each relation is labeled with its letter and number next to the elements it involves. All of them carry the same letter and number.

- **A point with a line, circle or arc:** next to the point and the element.
- **A horizontal or vertical between 2 points:** next to both.
- **Gear:** gear relations are marked with **G**.
- ![Rack](../icons/rack.svg) **[Rack](09-simulaciones-graficas.md#rack):** wheel-and-rack relations are marked with **Cr**.

## Redundant constraints

![Redundant](../icons/redundant.svg) A redundant constraint adds no information, because others already imply the same thing. It slows down every calculation, because the solver solves twice and diagnoses them.

**Removing them.** The **Redundant** button (Constraints group) lists them and offers to remove them. When you open a file that has them, a notice appears.

**Named dimensions.** Named dimensions are not removed automatically, because they may feed formulas.

**If something will not move.** If you drag something and nothing moves, because the solver finds no solution with the current relations, a notice says so. The notice names the relations whose removal unblocks it (removing one is enough). A typical case: a tangency between two pieces of the same ellipse, which are almost the same curve.

## Lines that would collapse to zero

If applying a dimension or constraint (or dragging) would leave a **line with zero length**, or a **circle or arc with zero radius**, the action is **undone** and the message says which element it would be: a line with no length loses its direction, and the constraints that read it (parallel, perpendicular, angle, point on it…) silently stop making sense. A line whose endpoints you explicitly ask to coincide (Coincident constraint or a 0 dimension) does not count. If you ask for a direction (horizontal, vertical, parallel or perpendicular) on a line that points the opposite way, the app **turns** it and looks for the position that moves the drawing least; it is only undone if its other constraints do not let it turn. A line that was already zero when the drawing was opened is not fixed automatically: separate its endpoints.

## What is blocking it?

When a dimension or constraint **does not fit**, the **It does not fit** window appears. **What is blocking it?** searches for a small set of constraints that, once removed, let it fit, and marks the **hidden** ones (created by snapping and not drawn). Tap a row to see its elements. Nothing is removed until you tap **Remove these and apply**, and it can be undone. The set is not unique and may include dimensions of yours: check it first.

### Dragging something that does not move

On release, the app says why it did not move:

- **It is a fixed point**: release it with [Fix / release](#fix--release).
- **Fixed points are holding it**: it names the ones that, released one at a time, let it move.
- **Its relations and dimensions fully define it**: it has no movement left.

It says nothing if it can move in another direction, nor in drawings that are slow to solve.

### Saving a failure

If you think a rejection makes no sense, **Save failure** creates a `.json` file with the drawing before the attempt, what you attempted and the reason the solver gave. It makes it possible to repeat the case and find the error. In **Diagnostics**, **Save failures** gathers the 10 most recent rejections, including those from dragging.

The record only exists while the app is open: if you close or reload it, it is lost. The file contains your whole drawing (without the images) and is not sent anywhere.

## Drawing diagnostics

![Diagnostics](../icons/diagnose.svg) The **Diagnostics** button (Constraints group) opens a list of things that probably should not be there or are wrong, by category:

- **Repeated constraints and dimensions**: same type, same references and same value.
- **Edges drawn twice**: the same stroke repeated.
- **Coincident points**: two different points at the same position, which stop edges from chaining.
- **Points nobody uses** and **zero-length lines** (each one lists the constraints that depend on it; removing it removes them too).
- **Surplus directions**: parallel, perpendicular, collinear, horizontal or vertical that already follows from the others (for example, the four perpendiculars of a rectangle when two parallels and one perpendicular already exist). The solver reports them as a conflict and the drawing gets slow, and the solver does not find them as redundant. They are computed when you open Diagnostics, without the solver, and removing them is safe. **Contradictory directions** (parallel and perpendicular at once) are a real conflict and are not repaired automatically.
- **Redundant constraints** and **Constraints that do not fit with the rest**: searched separately with **Find redundant**, because they use the solver and on a large drawing they can take a few seconds (more if the drawing does not solve). The second ones are the real cause of a "there is a conflict" message: when the drawing does not solve, the solver blames dozens of constraints, but almost all of them only depend on a few. They are found by removing the blamed ones, solving the rest and putting them back one by one; the one that breaks the drawing is the culprit. **Remove and solve** removes them and leaves the drawing in the geometry that does solve (removing them by hand is not enough if the saved geometry is already out of adjustment).
- **Free outline points**: found with **Find free points**. They can move without breaking any relation or dimension, so they get distorted when a variable changes. Texts, axes, center marks and construction lines do not count. **Unanchored parts** are listed separately, because they move as a whole without distortion. Having no free points does not guarantee that another value of a variable has a solution: you find that out by trying it.
- **Orphan points**: they come out of the same search. They belong to no element and hold nothing, even if they still have relations or dimensions. **Remove** takes those along too, without moving the rest. Points with a reference dimension, or with one that a formula uses, are not listed.

**View** selects and centers each finding; **Select all** selects the ones in the category. Each finding has its own repair button (**Merge**, **Remove**) and each category one for all of them at once (**Merge all**, **Remove all…**); it can be undone. They are warnings: nothing is fixed on its own. Repeated dimensions are not removed by the repair, because they may have a name and feed formulas: select and delete them by hand. Of the unused points only the automatic ones are removed.

## Numbering

Each constraint carries a number per type (H1, H2, ⟂1, ∥1, =1, ●1, T1...).

**Several elements.** Those that involve several elements share a single number and are labeled next to each element (for example, two perpendicular lines each show ⟂1).

**Reuse.** The number is not reused if you delete the constraint.

**Element tree.** In the [element tree](10-estilo-capas-y-vista.md#element-tree) each constraint appears with its number. Tap it to select it together with its elements and bring the canvas to it.

**Automatic ones.** The automatic constraints that place a point on an element while drawing (●) are not labeled.

**Contradictions.** If a constraint contradicts the others, the app warns you and undoes the action.

---

[← 4. Splitting, copying and repeating](04-dividir-copiar-y-repetir.md) · [Index](README.md) · [6. Dimensions →](06-cotas.md)
