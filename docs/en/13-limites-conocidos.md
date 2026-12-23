<!-- es: 54e2711d66 -->
# 13. Known limits

Here is what the app does not do yet, or does only under certain conditions. Read it before a big job.

[← 12. Keyboard shortcuts](12-atajos-de-teclado.md) · [Index](README.md) · [14. About →](14-acerca-de.md)

---

## Ellipses and splines

- **Ellipse**: the ![Ellipse](../icons/ellipse.svg) ellipse does not support intersections or tangency with splines. When you trim or extend, the crossings of an ellipse with a spline or another ellipse are computed on the drawn curve. It is a very close approximation, not exact.
- **Tangency with a spline**: it may fail to converge if the contact point starts very far from the solution. The app starts it at the closest point.

### Trimmed spline

A trimmed spline keeps its number of points. It spaces them at equal distances over what remains. If the cut splits it in two, it spaces them according to the length of each piece. It looks very much like the original, but it is not identical.

- **Few points**: if the spline has few points and, keeping only those, it would drift from the original curve (by more than 0.1% of its size), the app adds the necessary ones.
- **Relationships or fixed points**: if the spline has relationships, or any of its points is fixed or used by another element, the points do not move. The app only adds a few next to the cut.

## Solver and constraints

- **Copies**: copies in a circular array and symmetries do not load the solver. A point that is only a copy of another is computed from its source after solving. The solver has fixed memory: 128 MB, or less if the device cannot reserve that much. A very large drawing can exhaust it, and before that each solve can take several seconds. If you add another constraint to a copy point, or use it in a curve with relationships (point on spline, tangency), it becomes an unknown again and counts against that limit.
- **No solution**: if the solver does not converge or there are conflicting constraints, the app undoes the action and shows a warning.

## Drawing, dimensioning and copies

- **Midpoint as a snap**: it is only offered on lines, not on arcs, ellipses or splines. It is also not offered on lines that are very short on screen.
- **Dimensioning**: you cannot dimension a spline against an arc or circle, because the spline has no center. The distance between two parallel lines carries no sign.
- **Splitting into equal parts**: on arcs and circles, it does not leave an equal-angle constraint.
- **Arrays**: the angular dimensions of a circular array cannot be edited by hand, and you have to redo the array. The distance of a linear array can be edited.

## Layers

The ![Layers](../icons/layers.svg) [layers](10-estilo-capas-y-vista.md#layers) only group elements (visibility and current layer). They have no color or line type of their own.

A point that is part of an element follows that element's layer. To change the layer of a whole selection, do it element by element from its properties window.

A constraint or dimension that joins a visible element with a hidden one is also hidden while the layer is off.

## Graphs with simulation in Chrome on iPad

Computing a graph that simulates the mechanism (for example `p41.y vs p41.x` with actuators) can close the page in Chrome on iPad. In Safari, on PC and on the phone it works.

**What was observed.** With the test drawing `prueba-simulaciones.json`, if the page closed while computing, on reopening the graphs are left "paused", with a notice of the progress reached. Computing again (one tap on the graph) can fail again, each time, with the drawing saved automatically. The same file opened from [GitHub](11-archivo-y-exportacion.md#github) ([Open](11-archivo-y-exportacion.md#save--open)) loads without problems.

**What does not fail.** Moving or resizing the graph, and panning or zooming, do not fail, because they do not recompute.

**Cause.** It is not yet confirmed.

**In the meantime.** Open the file from GitHub instead of reopening the automatic save, or use Safari.

---

[← 12. Keyboard shortcuts](12-atajos-de-teclado.md) · [Index](README.md) · [14. About →](14-acerca-de.md)
