<!-- es: 6ca4e27625 -->
# Dropdown buttons

Every tool group in the toolbar, with what each one contains and where each tool is explained.

[← 1. Getting started](01-empezar.md) · [Index](README.md) · [2. Drawing →](02-dibujar.md)

---

## How they work

Buttons with a marked corner are **dropdowns**: they show the last tool used from the group.

Tap the corner, tap the button again when it is already active, or press and hold it to see the others.

Some items in a dropdown are not tools but **actions**: they run when you tap them and do not stay active (for example, Filter, Save or Close / open the spline).

In the **Spline** group, the last action used also stays on the button: tapping it runs it again, and if it does not apply right now, the list opens.

If you cannot find a button, tap its icon in the help. The help closes, the dropdown opens and the button is highlighted (see [Help and search](01-empezar.md#help-and-search)).

## The groups at a glance

| Group | Contains |
|---|---|
| [Select](#select) | Select and Filter |
| [Line](#line) | Line, Vector, Midpoint line and Construction line |
| [Circle](#circle) | Circle, Circle through 3 points and Construction circle |
| [Arc](#arc) | Arc by center and ends, Arc by 3 points and the two construction ones |
| [Ellipse](#ellipse) | Ellipse and Partial ellipse |
| [Rectangle](#rectangle) | Rectangle by diagonal and Center rectangle |
| [Spline and paths](#spline-and-paths) | Spline, traces of a point, close or open and offset |
| [Fillet and chamfer](#fillet-and-chamfer) | Fillet and Chamfer |
| [Copy and paste](#copy-and-paste) | Copy and Paste |
| [Actuators and simulation](#actuators-and-simulation) | MR actuator, ML actuator, Graph and Simulation |
| [File](#file) | Save, open, GitHub, insert, data and export |
| [3D](#3d) | 3D window and Extrusion |

## Select

- ![Select](../icons/select.svg) **Select and drag (V)**: see [Select (V)](03-seleccionar-y-editar.md#select-v).
- ![Filter](../icons/filter.svg) **Filter the selection…**: chooses what can be selected. It is an action. See [Filter](03-seleccionar-y-editar.md#filter).

## Line

- ![Line](../icons/line.svg) **Line (L)**: see [Line (L)](02-dibujar.md#line-l).
- ![Vector](../icons/vector.svg) **Vector (W)**: a line with an arrowhead and a magnitude. With a line selected, it turns it into a vector. See [Vector (W)](02-dibujar.md#vector-w).
- ![Midpoint line](../icons/mline.svg) **Midpoint line (M)**: see [Midpoint line (M)](02-dibujar.md#midpoint-line-m).
- ![Construction line](../icons/cline.svg) **Construction line (K)**: see [Construction line (K)](02-dibujar.md#construction-line-k).

## Circle

- ![Circle](../icons/circle.svg) **Circle (C)**: see [Circle (C)](02-dibujar.md#circle-c).
- ![Circle through 3 points](../icons/circle3.svg) **Circle through 3 points**: see [Circle through 3 points](02-dibujar.md#circle-through-3-points).
- ![Construction circle](../icons/ccircle.svg) **Construction circle**: see [Construction circle and arcs](02-dibujar.md#construction-circle-and-arcs).

## Arc

- ![Arc by center and ends](../icons/arc-c.svg) **Arc by center and ends (R)**: see [Arc by center and ends (R)](02-dibujar.md#arc-by-center-and-ends-r).
- ![Arc by 3 points](../icons/arc-3.svg) **Arc by 3 points (A)**: see [Arc by 3 points (A)](02-dibujar.md#arc-by-3-points-a).
- ![Construction arc by center and ends](../icons/carcc.svg) **Construction arc by center and ends** and ![Construction arc by 3 points](../icons/carc3.svg) **Construction arc by 3 points**: see [Construction circle and arcs](02-dibujar.md#construction-circle-and-arcs).

## Ellipse

- ![Ellipse](../icons/ellipse.svg) **Ellipse: center and two axes (O)**: see [Ellipse (O)](02-dibujar.md#ellipse-o).
- ![Partial ellipse](../icons/earc.svg) **Partial ellipse (elliptical arc)**: see [Partial ellipse](02-dibujar.md#partial-ellipse).

## Rectangle

- ![Rectangle](../icons/rect.svg) **Rectangle by diagonal (B)**: see [Rectangle (B)](02-dibujar.md#rectangle-b).
- ![Center rectangle](../icons/rect-c.svg) **Center rectangle**: see [Center rectangle](02-dibujar.md#center-rectangle).

## Spline and paths

- ![Spline](../icons/spline.svg) **Spline through points (S)**: see [Spline (S)](02-dibujar.md#spline-s).
- ![Trace point](../icons/trace.svg) **Trace point (turn on or remove)**: see [Trace point](08-splines-y-trazados.md#trace-point).
- ![Clear trace](../icons/trash.svg) **Clear trace**: see [Spline button](08-splines-y-trazados.md#spline-button).
- ![Reset marks](../icons/mark-reset.svg) **Reset marks**: see [Reset marks](05-restricciones.md#reset-marks).
- ![Trace to spline](../icons/spline.svg) **Trace to spline…**: turns a trace into a spline. See [Trace point](08-splines-y-trazados.md#trace-point).
- ![Close or open the spline](../icons/spline-closed.svg) **Close or open the spline**: see [Close / open](08-splines-y-trazados.md#close--open).
- ![Offset](../icons/offset.svg) **Offset…**: see [Offset](08-splines-y-trazados.md#offset).

## Fillet and chamfer

- ![Fillet](../icons/fillet.svg) **Fillet (F)**: tap a corner, or two elements, and type the radius.
- ![Chamfer](../icons/chamfer.svg) **Chamfer**: tap a corner and type the distance.

Both are explained in [Fillet (F) and Chamfer](03-seleccionar-y-editar.md#fillet-f-and-chamfer).

## Copy and paste

- ![Copy](../icons/copy.svg) **Copy the selection (Ctrl+C)**. It is an action.
- ![Paste](../icons/paste.svg) **Paste (Ctrl+V)**: tap the point where the center of what you copied goes.
- ![Copy readable](../icons/copy-uni.svg) **Copy as readable text**: copies the selected texts, with their results, to the clipboard with common symbols (x⁵ − 10x³ + 15x, √2, ≤). It is useful for pasting them into an email or a post. It is an action.
- ![Copy LaTeX](../icons/copy-tex.svg) **Copy as LaTeX**: copies the same, in LaTeX ($x^{5} - 10x^{3} + 15x$). It is useful for Overleaf, GitHub or forums with formulas.
- ![Copy A-CAD](../icons/copy-acad.svg) **Copy in A-CAD notation**: copies the same, as written in A-CAD (x^5-10*x^3+15*x). It is useful for pasting it into another drawing.

See [Copy / Paste](03-seleccionar-y-editar.md#copy--paste).

## Actuators and simulation

- ![Rotary actuator](../icons/act-r.svg) **MR actuator**: see [MR (rotary)](09-simulaciones-graficas.md#mr-rotary).
- ![Linear actuator](../icons/act-l.svg) **ML actuator**: see [ML (linear)](09-simulaciones-graficas.md#ml-linear).
- ![Graph](../icons/graph.svg) **Graph**: see [Graphs](09-simulaciones-graficas.md#graphs).
- ![Table](../icons/table.svg) **Table**: tap where its top-left corner goes and type the data expression (for example `calendar(2026)`); the header, the label columns and the footer are separate, optional entries. A cell that holds a matrix is drawn as a sub-table with its cell's style.
- ![Simulation](../icons/play.svg) **Simulation**: see [Simulation](09-simulaciones-graficas.md#simulation).

## File

The **File** button only opens the dropdown: it does not run anything by itself. Everything in it is an action.

The dropdown is arranged in sections:

- ![New drawing](../icons/file-plus.svg) **New drawing**, ![Open](../icons/folder-open.svg) **Open…** and ![Save](../icons/save.svg) **Save (.acad)**: see [Save / Open](11-archivo-y-exportacion.md#save--open).
- **GitHub**: ![Open from GitHub](../icons/gh-open.svg) **Open from GitHub…**, ![Save to GitHub](../icons/gh-save.svg) **Save to GitHub…** and ![Set up GitHub](../icons/props.svg) **Set up GitHub…**: see [GitHub](11-archivo-y-exportacion.md#github).
- **Insert**: ![Insert image](../icons/image-plus.svg) **Insert image…** (see [Images](03-seleccionar-y-editar.md#images)) and ![Insert library](../icons/library.svg) **Insert library…** (see [Libraries](09-simulaciones-graficas.md#libraries)).
- ![Data](../icons/database.svg) **Data…**: see [Device data](11-archivo-y-exportacion.md#device-data).
- ![Export](../icons/export.svg) **Export…**: opens a box with these formats: ![PDF](../icons/pdf.svg) PDF, ![PNG](../icons/png.svg) PNG, ![SVG](../icons/svg.svg) SVG, ![SVG for laser cutting](../icons/laser.svg) SVG for laser cutting, ![DXF](../icons/dxf.svg) DXF and ![ONELAB](../icons/onelab.svg) ONELAB. See [Export](11-archivo-y-exportacion.md#export).

---

[← 1. Getting started](01-empezar.md) · [Index](README.md) · [2. Drawing →](02-dibujar.md)

## 3D

- ![3D window](../icons/win3d.svg) **3D window**: tap where its top-left corner goes. Then tap one of its three planes to draw on it. See [3D window](09-simulaciones-graficas.md#3d-window).
- ![Extrusion](../icons/extrude.svg) **Extrusion…**: gives height to the profiles you tap in a sketch of the 3D window. With a fill it makes a solid and with lines, a surface. It is an action. See [Extrusion](09-simulaciones-graficas.md#extrusion).
- ![Revolution](../icons/revolve.svg) **Revolution…**: revolves the profiles you tap about a line or an axis of the sketch. It is an action. See [Revolution](09-simulaciones-graficas.md#revolution).
- ![3D fill](../icons/surface3d.svg) **3D fill…**: makes a surface, flat or warped, in a closed outline that can go through several sketches. It is an action. See [3D fill](09-simulaciones-graficas.md#3d-fill).
- ![Split 3D](../icons/split3d.svg) **Split 3D…**: splits a part or a surface with the lines of a sketch, without removing anything. It is an action. See [Split a part](09-simulaciones-graficas.md#split-a-part).
- ![Trim 3D](../icons/trim3d.svg) **Trim 3D…**: removes the leftover pieces of surfaces that cross or of a split part. It is an action. See [Trim surfaces](09-simulaciones-graficas.md#trim-surfaces).
- ![Merge faces](../icons/merge3d.svg) **Merge faces…**: makes one out of several neighbouring faces on the same surface. It is an action. See [Merge faces](09-simulaciones-graficas.md#merge-faces).
- ![Create solid](../icons/solid3d.svg) **Create solid…**: closes a volume with surfaces you already made and shows the open borders in red. It is an action. See [Create a solid from surfaces](09-simulaciones-graficas.md#create-a-solid-from-surfaces).
- ![3D fillet](../icons/fillet3d.svg) **3D fillet…**: rounds the edges you tap in the 3D window. It is an action. See [Fillets and chamfers](09-simulaciones-graficas.md#fillets-and-chamfers).
- ![3D chamfer](../icons/chamfer3d.svg) **3D chamfer…**: bevels the edges you tap in the 3D window. It is an action. See [Fillets and chamfers](09-simulaciones-graficas.md#fillets-and-chamfers).
