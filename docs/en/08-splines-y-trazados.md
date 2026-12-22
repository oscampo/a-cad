<!-- es: f81ee58823 -->
<!-- es: 26c09dd5a9 -->
# 8. Splines and paths (cams and trajectories)

Free curves that pass through points of the drawing, the path of a moving point and offset curves, the basis of cams and trajectories.

[← 7. Text and calculation](07-texto-y-calculo.md) · [Index](README.md) · [9. Graphical simulations →](09-simulaciones-graficas.md)

---

A spline is a **cubic B-spline** that passes through real points of the drawing.

- **Open:** zero curvature at the ends.
- **Closed:** periodic, smooth all the way around, with no corner at the joint.

Those points behave as free points until you constrain them.

## It is a first-class element

A spline can have points on it, intersections and tangencies with lines, circles and arcs.

The solver solves these relationships exactly, not approximately, together with the rest of the drawing.

## Deformation

Drag a point of the spline, or a point attached to it. The curve deforms and the rest of the drawing follows.

**Follower.** A follower (for example, a point on the spline and on a straight line) runs along the profile while you move the line.

- **Open spline:** a point attached to an open spline cannot go beyond its ends. If you try, the app warns of a conflict and undoes the move.
- **When you release a drag:** a spline with relations recalculates its internal parameters, so that it does not ripple if the points moved a lot. Its shape may change slightly.

## Spline button

![Spline](../icons/spline.svg) **Spline button** (toolbar): tap to draw a spline.

**Dropdown.** Tap the button again or press and hold it to open the [dropdown](desplegables.md#spline-and-paths), which contains:

- Trace point
- Clear trace
- Trace to spline
- Close or open
- Offset

**What it asks for.** Trace to spline and Offset ask you for the number of points or the distance when you use them.

## Trace point

![Trace point](../icons/trace.svg) **Trace point** makes a point draw its path when you move the mechanism.

**Trace to spline.** ![Trace to spline](../icons/spline.svg) **Trace to spline** converts the path (the first turn) into an editable spline.

## Offset

![Offset](../icons/offset.svg) **Offset** creates a parallel copy at a given distance (for example, the roller radius of a cam). It works with lines, arcs, circles, ellipses, elliptical arcs and splines. Select the elements and pick it in the Spline dropdown.

**Direction.** For circles, arcs and closed contours, a positive distance goes outward. For a line or an open contour it goes to the left of the path (which starts at the oldest element). A negative value goes to the other side.

**Both sides at once.** Enter a positive and a negative value, separated by the drawing's argument separator: `3,-2` if the decimal mark is a point, and `3;-2` if it is a comma. Both copies are created, each with its own dimension.

**Lines, arcs and circles.** The copy stays **tied to the original** with **a single dimension**: change it and everything updates. Delete it and the curves become free.

**Contours.** If you select several lines and arcs joined at their ends, corners are trimmed or extended. At tangent joints (a fillet, a slot) the original needs its **Tangent** relation; without it the distance stops being exact when you deform it, and the app warns you.

**Split and trim.** The resulting pieces stay tied to the dimension. The exception: trimming the original where it was tangent to an arc breaks that joint, and the app warns you.

**Ellipses, elliptical arcs and splines.** Their parallel curve is not an ellipse: you get a **free spline** that approximates it. It does not follow the original.

The app warns if the distance exceeds the curvature radius, and creates nothing if a segment would flip.

## Close / open

![Close or open the spline](../icons/spline-closed.svg) **Close / open** closes or opens the selected spline.

In the SVG for laser cutting and in the DXF, splines are exported as exact curves.

## Fixed shape of a spline

**Fixed shape of a spline** (in the spline properties) ties its control points to each other with hidden distances.

**Effect.** The curve moves and turns like a rigid body. It **does not deform** when something drags one of its points (for example, the profile of a gear tooth that turns with its wheel).

**Clearing it.** Clear the option to edit the curve point by point again.

**With arrays.** Turn it on before copying the spline in an array.

---

[← 7. Text and calculation](07-texto-y-calculo.md) · [Index](README.md) · [9. Graphical simulations →](09-simulaciones-graficas.md)
