<!-- es: 0d2c5bd2a3 -->
# 10. Style, layers and view

Color, line type, width and fills; layers; what the view shows; and the element tree.

[← 9. Graphical simulations](09-simulaciones-graficas.md) · [Index](README.md) · [11. File and export →](11-archivo-y-exportacion.md)

---

## Style

![Style](../icons/palette.svg) **Style** sets the color, the line type and the width. It applies to the selection and to new elements.

- **Color.**
- **Line type:** continuous, hidden, axis, phantom, dashed, dotted, dash-dot, or a new one with its own pattern.
- **Width:** thin, normal, thick.
- **Layer:** assigns the selection to a layer (or to "None"). It appears when what is selected can carry a layer (lines, circles, arcs, ellipses, splines, fills, texts, dimensions and leader lines). If the elements are on different layers, it says "(various)". It does not change the current layer, which is the one for new things. If you pick a hidden layer, what was assigned gets hidden. It can be undone.

**Mixed selection.** Each property changes only the elements it applies to:

- **Color:** it reaches lines, texts and hatches.
- **Line type and width:** they reach the graphics (lines, circles, arcs, ellipses, splines, leader lines and traces). They do not reach the text or the hatch.
- **Font and height:** they reach only the texts. Their rows appear when a text is selected.
- **Insertion point:** it is the nine-point grid, as in the properties window. It also appears with texts selected and changes it for all of them at once. The point stays and each text arranges itself around it.

Rows that do not apply to the selection are dimmed. If the elements have different values, the control says "(various)" and only changes what you choose.

### Default font and height of the file

In **Settings → Document**:

- **Default font:** for new texts, leader lines and dimensions.
- **Text height:** for new texts and leader lines. In points with a page; otherwise in drawing units.

Both are saved in the file and **do not change what is already drawn**. With “Last used” and an empty height, new items take the last thing you chose.

With a default set, changing the font or height of a selected item only changes that item. If you change it in the Style panel **with nothing selected**, new items use it until you reopen the file or change the default.

The **dimension font size** is set separately: see [Dimension font size](06-cotas.md#dimension-font-size).

## Arrange texts

With texts selected, **Arrange texts** appears: actions that move the texts **once**, without creating constraints between them (unlike Align and Distribute in Constraints). They help build a document: write above, push down, reorganize equations or move them to another sheet. Everything can be undone.

- **Left, Right, Center:** aligns the left edges (with the leftmost), the right edges (with the rightmost) or the centers (with the center of the group). It acts horizontally only.
- **Top, Middle, Bottom:** aligns the top edges (with the highest), the vertical middles (with the middle of the group) or the bottom edges (with the lowest). It is useful, for example, for equations in the same row. It acts vertically only.
- **Stack:** it follows reading order (top to bottom and, at the same height, left to right). Each text goes below the previous one, with the given **Spacing**. The first one does not move.
- **Distribute vertically / horizontally:** the top and bottom ones (or the leftmost and rightmost) do not move. The ones in between get equal spacing. It needs 3 or more texts.
- **Open space:** moves the selection, and everything at its height or below (texts, graphs and images), down by the given **Spacing**. It leaves a gap above.
- **Previous / next page** (with a page): takes the text to the same place within the sheet, one sheet up or down.

With a page, the spacing is in millimeters. A text tied to a constraint or to the geometry does not move. It is tied if its point has a constraint, or if it is the point of a line, an arc or a circle. The message says how many stayed.

## Fill / hatch

![Fill / hatch](../icons/hatch.svg) **Fill / hatch** applies to a closed outline (lines, arcs or a circle).

It can be hatching, cross-hatching or solid, with angle, spacing and opacity.

If you also select an outline inside it, it becomes a hole. A fill can have a **Name** (double-tap the fill): that makes it the region of a plate when you [export to ONELAB](11-archivo-y-exportacion.md#plates).

## Page

In Settings → Page you choose the format (Letter, A4 or custom sizes), the width, the height and the margins. Sheets repeat **downward** from the top edge of the first one. Whatever is drawn **above** that edge falls outside the page (for example, a script that draws upward from the origin).

**Fit the page to what is drawn** moves the first sheet. Its top edge ends up a margin above the highest thing. Its left edge moves only if what is drawn goes past the sides. It does not touch what is drawn, counts only what is visible (a hidden layer does not) and can be undone. If what is drawn does not fit on one sheet, the notice says how many it takes.

With the **imperial** system (Settings → Units) **1 drawing unit is 1 in**: a dimension of "1" without a unit measures 1 in (with SI, 1 mm), and the page, margins, the spacing of "Arrange texts" and the scale and line width of the laser-cut SVG are shown and typed in inches. Switching systems on a drawing with content asks for confirmation: what is drawn **keeps its numbers** (a line of 100 goes from 100 mm to 100 in), while the page and the text size of dimensions and texts with a page keep their physical size. Libraries and classes saved in mm (e.g. screws) are read in the drawing unit: in inches, "8" would be 8 in.

## Layers

![Layers](../icons/layers.svg) **Layers** (top left corner of the drawing) opens the list of layers.

At first there are none, and what you draw belongs to no layer.

### Create, choose and delete

- **Create layer:** makes the new layer the **current layer** (checked circle). Whatever you draw afterwards, including points, texts and fills, goes on it.
- **None:** the "None" row goes back to drawing with no layer.
- **Delete:** the trash can **deletes** the layer, and its elements become "none".
- **Rename:** you can rename a layer in its row.
- **Name on screen:** when there is a **current layer**, its name appears under the Layers button.

### Turn off and on

The eye **turns the layer off or on**.

When the layer is off, this happens with its elements, with the points used only by them, and with their constraints and dimensions:

- They are not visible and cannot be selected.
- They do not cut when [trimming or extending](03-seleccionar-y-editar.md#trim-x).
- They are not exported.

They still exist and the solver respects them.

Turning off the current layer leaves you with no current layer.

### Lock

The padlock ![Lock](../icons/lock.svg) **locks or unlocks** the layer. Its elements are **still visible**, but they cannot be selected, either by tapping or with a selection box. They are also not edited by accident (not when trimming or extending either). It is useful so that, when you work on another layer, the selection box does not take what is on the layer you already finished. You can still **snap** to locked elements.

Locking the current layer leaves you with no current layer. A locked layer cannot be the current one until you unlock it. From the tree grouped by layer you can lock it too.

### Change the layer of an element

To change the layer of an element, double-tap it.

Copy and paste, split and trim keep the layer of the original.

### Dimensions and leaders

**Dimensions** and **leaders** also have a layer. When you create them they get the current one, and you change it in their window, with a double tap.

With the layer off they are not visible and are not exported. A dimension still measures or drives through its formula, for example one that moves a part from a calculation.

**Actuators** also have a layer: you change it in their window (**Layer** field). With the layer off they are not visible, but they keep moving the drawing in the simulation.

## Appearance

**Settings → Appearance** changes the colors of the whole app and the canvas:

- **System** (default): follows the device, light or dark.
- **Light** and **Dark**: you set them, whatever the device uses.
- **Blueprint:** cyanotype-blue paper, bluish-white strokes and a grid of lighter lines, like old technical drawings. The curves of graphs that have no color of their own use a light palette so they stand out on the blue.

It is saved **on this device**, like the language, and not in the file. Two people can see the same drawing with different appearances. It does not change what you export either: SVG, PDF and images use their own background.

A color you picked by hand for an element does not change with the appearance. A fixed black stroke will get lost on the dark or blue background; with the **automatic** color the stroke always contrasts.

## View

![View](../icons/eye.svg) **View** gathers these options:

- **Grid.**
- **Magnet** (to the grid).
- **Soft lock** (and every how many degrees).
- **Snap when moving:** when dragging, the pointer snaps to other points, midpoints and the edge of lines, circles and arcs that do not move. The pointer is the point you grab, or the place where you grabbed a line. A ring shows where it snaps. A whole line or circle that you move ends up exactly tangent to a nearby circle, arc or line that does not move. With a finger ("Finger draws" mode) the 2x circular loupe also appears above the finger while you drag, so you can see where the crosshair lands. With no object nearby, and the **Magnet** on, they fall on the grid. The snap creates no constraints.
- **Time for the snap** to intersections.
- **Show or hide** constraints, points, dimensions and texts.
- **[Free points](#free-points):** marks the points that nothing holds.
- **Finger draws.**
- **Panel labels.**
- **Dash scale.**

### Free points

![Free points](../icons/free-pts.svg) **Free points** marks in the drawing the outline points that no relation or dimension holds: the ones that deform when a variable changes. It is most useful in a parametric drawing. It starts off, is saved with each drawing and is not exported.

- **Hollow colored point:** it is free. On a circle, the mark on the edge means its radius is free.
- **Gray point:** not checked, or not updated since the last change.
- **Normal point:** it is held.

The button in the status bar shows the **degrees of freedom** and how many points are free ("1 degree of freedom · 3 of 40 points free"), or **Outline defined**. **Parts not fixed** (they move as a whole without deforming) are counted there and not marked.

It also counts the **orphan points** ("Outline defined · 2 orphan points"): the ones that belong to no element and hold nothing. They are usually left behind when a line with relations or dimensions is deleted, and they can drift very far away. A loose point that is needed, such as a midpoint that centers something, is not counted. Tapping the button lists them in Diagnostics, where they can be removed.

It updates by itself, a moment after each change. In drawings where that would stop the app for more than about 0.3 s at a time (or when opening one with more than 100 relations) it does not repeat by itself: the outline turns gray, the button says **not updated** and tapping it recalculates. When up to date, the button opens the details in [Diagnostics](05-restricciones.md).

The **degrees of freedom** are the independent movements the outline still has: they tell how much is left to control; the points tell where. Compare them with what you expect:

- **Parametric part:** 0. If there are more, a relation or a dimension is missing.
- **Mechanism:** the movements it should have. A pair of gears linked with **Gear** has 1, even though almost all its points show as free because they move with the rotation. A double pendulum has 2.
- **Free drawing:** the number does not matter.

A part not fixed adds 3 (two shifts and one rotation). They update by themselves after each change, even when the points are **not updated**. They apply to the current position: if the button says **check: they disagree**, it may be an exact tangency or alignment; move the drawing slightly and repeat. The right number does not guarantee that a relation is not missing on one side while another is extra elsewhere: also look for the redundant ones in [Diagnostics](05-restricciones.md).

**Outline defined** does not guarantee that another value of a variable has a solution or that the shape is kept: you see that by trying it.

**Version and build.** In the bottom left corner of the drawing you see in italics the **app version and its build**. The build is the commit the app was compiled from (for example *v1.6.1 7bc0108*; with "+" if it had uncommitted changes). It tells you exactly which build each device is running.

**Current file.** In the top right corner you see the **name of the current file** (or "unnamed").

## Element tree

![Element tree](../icons/list-tree.svg) **Element tree** (first button of the bar) lists lines, circles, arcs, splines, texts, fills, points and relations.

Tap an element to select it and see its points and constraints.

### One place for each thing

Each thing has a single place of its own.

**Points.** A point lives in the first element that uses it (centers, in their circle). In the others it appears as a link *↗* ("↗ Point p1 (in Circle c2)"). Under "Loose points" you only find those that belong to no element.

**Links.** Tapping a link selects the element and opens its own place.

### Relations and dimensions

Relations live in "Relations and dimensions", separated into Dimensions, Geometric, Mechanical and Automatic.

**Automatic.** They are grouped by the operation that created them, numbered in the order it was done ("Circular array 2", "Fillet 1", "Mirror copy 1", "Chamfer", "Split", "Polygon"). Those of fixed shapes and vectors are grouped by their element.

**No origin.** Those with no origin are grouped by type. They are the ones from drawings made before this version, and the ones the magnet adds when drawing on an element.

**Per element.** Under each element there is a single "Relations (n)" row. It has links to its own relations and to those of its points, and it also counts the automatic ones.

### Group by layer

If the drawing has layers, the layers button in the header groups the tree **by layer**.

First comes each layer (empty ones too), with its eye to turn it on or off, and inside it the same groups by type. Then come "No layer" and the relations, actuators, graphs and paths, which have no layer.

A point follows its element even if it is on another layer.

### Outlines

The **Outlines** group joins the lines and arcs with stroke (not construction), elliptical arcs and open splines, chained by their ends. A row looks like this: "Outline 2 · closed · 4 lines, 2 arcs". The outline can be closed, open or branched (if three or more meet at a node).

**When two ends touch.** Two ends touch in three cases: they are the same point, a [coincidence](05-restricciones.md#coincident) ties them, or they are in the same place with nothing tying them. In the last case the app flags it ("1 join without constraint"), because the join can open when the drawing is moved. To tie it, add a coincidence.

**Selecting.** Tapping an outline selects all its elements. Inside it they appear as links, in the order they are traversed.

**Gap.** If a free end is near another (within 1 % of the drawing size), the outline says how large that **gap** is and with which outline ("gap 0.0143 with 2"). If the outline almost closes by itself, it says "between its ends". This is the typical reason a profile that should be closed comes out open.

### Grouping an outline

A detected outline can be **grouped**. The *Create a contour from these elements* button on its row creates an **outline group** (`k1`, `k2`…) with its elements. You can also select stroke elements and use the *Create a contour from the selection* button in the tree header.

A group is a declaration of yours. Its lines and arcs now live **under it**, in "Outlines" (and leave "Lines" and "Arcs"), with everything that belongs to them. The row shows its state, measured every time: "closed", "open · gap 0.05 between its ends", or "disconnected (2 parts)" if the members do not form a chain. You can group elements even if they are not connected and look at the state afterwards.

- **Select:** tapping the group selects all its elements.
- **Properties** (the row button): they show the group's **name**, which is what the tree shows (without a name, its id), its state and its elements. From there you can also select, dissolve or delete.
- **Dissolve** (*Dissolve the contour*): the elements stay where they were, without a group, and go back to "Lines" and "Arcs".
- **Delete** (the trash can): deletes the group **and** its elements.
- **A single group:** an element is in only one group. A circle, a vector, a construction element or a closed spline cannot join.
- **Repair** (in the group properties, only when needed): the state warns about **repeated edges** (the same element drawn twice, which leaves the contour "branched") and **unconstrained joints** (two different points in the same place). *Remove repeated* keeps one of each, the one with the most relations. *Join coincident points* joins each pair into one, and whatever used one now uses the other. Relations between the two points disappear, and the app refuses if a line, an arc or a spline uses both. Both can be undone.
- **Copying:** copying a **complete** group (paste, arrays, mirror copy) forms a new group **without a name** for each copy. If you copy only some of its elements, the copy inherits nothing. Splitting an element leaves the pieces in the group. A fillet or chamfer between two elements of the same group adds the new piece to the group. If a group is left with fewer than two elements, it disappears on its own.

### Groups

A **group** (`g1`, `g2`…) gathers **anything** you want to treat as one unit: elements, texts, dimensions, fills, loose points, outlines and other groups, even if they are not connected. One example is the front view of a part: its outline, a circle, its dimensions and its title. The *Group the selection* button in the tree header creates it. The one that creates an outline is *Create a contour from the selection*.

- **Hierarchy:** every object has **a single group**. A group can be inside another. If you group objects that are already in the same group, the new group stays there. If they come from different places, it stays at the root.
- **In the tree:** the group's children **hang from it** (under "Groups") and leave their by-type list. Tapping the group selects everything it contains.
- **What goes in:** an element of an outline goes in with its **whole outline**. A point used by an element follows its element (only loose points are members). Of the relations only dimensions go in.
- **Properties** (the row button): they show the name and how many objects it contains, and let you select, dissolve or delete. Choose **Add element** and tap the object in the drawing. Tap an empty spot or press Esc to cancel. If you pick part of a contour, confirm to add the entire contour. Objects in other groups stay in their groups.
- **Dissolve** (*Dissolve the group*): what it contains moves up one level (to the group above, or to the root). **Delete** (the trash can): deletes the group and everything it contains.
- **Copying and splitting:** a group with nothing left disappears on its own. Copying a whole group (paste, arrays and mirror) gives a **new group** with the same name, its hierarchy and its own outlines. If you copy only a part, the copy does not enter the original's group. Splitting a group leaves the pieces in their group.
- **Tree by layers:** groups list their children as links, and each child stays in its layer.

---

[← 9. Graphical simulations](09-simulaciones-graficas.md) · [Index](README.md) · [11. File and export →](11-archivo-y-exportacion.md)
