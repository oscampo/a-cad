<!-- es: 556b8923b9 -->
# 11. File and export

Learn to save and open drawings (also in a GitHub repository) and to export to PNG, PDF, SVG, DXF, SVG for laser cutting and ONELAB.

[← 10. Style, layers and view](10-estilo-capas-y-vista.md) · [Index](README.md) · [12. Keyboard shortcuts →](12-atajos-de-teclado.md)

---

## File button

![File](../icons/save.svg) **File button** (bar, between the menu and help) opens the [dropdown](desplegables.md#file) with:

- ![New drawing](../icons/file-plus.svg) **New**, ![Open](../icons/folder-open.svg) **Open** and ![Save](../icons/save.svg) **Save**
- ![Recent](../icons/folder-open.svg) **Recent…**: jump to a drawing you left (see [Recent](#recent))
- **GitHub**: open, save and set up
- **Insert**: image and library
- ![Data](../icons/database.svg) **Data**
- ![Export](../icons/export.svg) **Export…**

## Unsaved changes

The file name (top right of the drawing) carries a **\*** when there are unsaved changes: `pendulo.acad*`. It goes away on **Save** (when the file really goes out: if you close the Share sheet or cancel the dialog, the \* stays), on **Save to GitHub**, and when Undo takes the drawing back to the saved state. Opening a file or starting a new drawing begins without \*. A drawing with content and no name shows `sin nombre*`.

- The \* only says the drawing differs from the last time you saved it **to a file or to GitHub**. It does not tell where: if you downloaded it but meant to push it to GitHub, it does not warn.
- With a normal browser download (no save dialog) the app cannot know whether it was actually saved: it is considered saved when downloaded.
- In **Recent**, a drawing with unsaved changes also carries the \*.

## Tabs

When there is more than one drawing (the current one and at least one copy from [Recent](#recent)), a **tab bar** appears under the toolbar. Each tab is a drawing; tap one to jump to it, **+** starts a new drawing and **×** closes the tab.

- The **order is fixed**: each drawing takes its place when opened, and jumping between tabs does not reorder them. Drawings with no name are numbered (`sin nombre`, `sin nombre 2`).
- The tabs are the same copies as Recent: **only the active one is “live”**. When you jump, the drawing you leave is kept as a copy and its undo history is lost.
- **Closing** a tab discards that drawing (its copy may be the only place its changes are): if it carries `*`, it asks first. Closing the active one opens the next (or the previous).
- An empty drawing is not kept when you leave it: its tab disappears when you jump to another.
- While switching tabs, further taps are ignored.
- **File → Recent…** still shows the full list.

## Recent

When you start a new drawing or open another file, an example or one from GitHub, the drawing you leave is kept as a **copy on this device**. **File → Recent…** (or a tap on the file name, top right of the drawing) lists the last 10 copies with their date: **Open** saves the current drawing and brings that copy; **Remove** takes it off the list without deleting any file.

- They are copies, **not the files**: the app has no access to the folder you opened the file from. If you change the original elsewhere (Drive, your PC), the copy remains the one from when you left it.
- Two drawings with the same name take a single place: the newer copy replaces the older one. A drawing with no name never replaces another.
- An empty drawing is not kept. Starting a new one no longer asks «is what is not saved lost?»: the previous one stays in Recent (if the device cannot keep it, it does ask).
- Going back to a copy loses the undo history.

## Export

![Export](../icons/export.svg) **Export…** opens a box with all the formats. Each format has a line saying what it is for:

- ![PDF](../icons/pdf.svg) **PDF**: vector sheets, to print or share.
- ![PNG](../icons/png.svg) **PNG**: image of the drawing.
- ![SVG](../icons/svg.svg) **SVG**: vector, to edit in another program.
- ![SVG for laser cutting](../icons/laser.svg) **SVG for laser cutting**: real scale in mm, with cut and mark (opens its options).
- ![DXF](../icons/dxf.svg) **DXF**: for AutoCAD and other CAD programs.
- ![ONELAB](../icons/onelab.svg) **ONELAB (.zip)**: finite elements, the shape for Gmsh and the equation for GetDP (see [Export to ONELAB](#export-to-onelab)).

The last format you used is highlighted. The order does not change.

## GitHub

![Open from GitHub](../icons/folder-open.svg) **GitHub** (File → Save to GitHub / Open from GitHub / ![Set up GitHub](../icons/props.svg) Set up GitHub) saves and opens drawings (.acad, and the older .json) in a **private repository**.

It lets you continue a drawing on another device and keep the version history. Each save is a commit (a record of changes in git).

### Setup

Done once per device. The app asks you for:

- Repository (`user/repository`).
- Branch.
- Folder.
- A **fine-grained personal access token** (GitHub → Settings → Developer settings → Fine-grained tokens) limited to that single repository with the "Contents: Read and write" permission.

### Token security

The token stays only in this browser's storage. It is not included in the files or the .acad.

Anyone with access to your browser could use it. That is why you should give the minimum permission and use a repository only for drawings.

### Conflicts and connection

Saving to GitHub never deletes what is on your screen. If GitHub rejects the write because of a conflict, the app tells the cases apart:

- **Temporary conflict** (the branch moved while writing, or GitHub does not see the latest change yet): the app retries by itself, up to three times with a growing pause. If it goes through, it only says it had to retry.
- **Someone else changed the file** (for example, you edited it on another device or tab): the app does not overwrite it. It opens the **GitHub conflict** window, which says what happened and what GitHub answered, with three ways out:
  - **Overwrite GitHub with this version.** If GitHub rejects the file's sha even though it did not change, the app builds a new commit without using that sha. The previous version stays in git history.
  - **Save as a new copy on GitHub.** It creates "name copy.acad" and the drawing continues from that copy. The original is not touched.
  - **Download a local copy.** It delivers the file through the share sheet (or "Save as") and does not touch GitHub.
- **Any other error** (no connection, permissions, rate limit): the message gives the cause and offers to download a local copy.

A second tap on "Save to GitHub" while the first one waits for the network does nothing. There is no automatic merge: one version wins.

### New-version notice

If you open the same drawing on several devices, the one in this browser can go stale: the app reopens it from the autosave without looking at GitHub. So, on startup and when you come back to the app, it compares the version this browser knows with the current one on GitHub (at most once a minute, and never with a window open or while you are typing a text). It only does this for a drawing you opened from GitHub or saved there.

- **Only GitHub changed:** a notice appears with that version's date and two buttons, **Update** and **Not now**. Update opens the GitHub one; Not now closes it and does not warn about that same version again while the app stays open.
- **Both sides changed** (GitHub, and unsaved changes here): the notice says so and offers **Open the GitHub one and download mine** or **Keep mine**. The first one downloads your version first as "name (this device).acad". Nothing is overwritten. If you keep yours, the conflict window acts when you save.
- With no network, no permission or a reached usage limit, it says nothing.
- If a browser never opened or saved that file, it has nothing to compare with and does not warn either.
- It only sees what reached GitHub: what stayed unsaved on the other device cannot be detected from here.

Without a connection, GitHub does not work. Local saving is still available.

### History

The history is visible on GitHub, in the file's tab → History.

## Managing GitHub files

**GitHub files** (File → [Open from GitHub](#github)) is the list of the drawings in the repository. Tap a name to open it.

### Select and act on several

Each row has a checkbox to **select several** ("All" / "None"). With the selection you can:

- **Trash:** moves the files to the repository's `_papelera` subfolder. It does not delete them.
- **Rename:** one at a time.
- **Duplicate:** creates "name copia.acad".
- **Protect** / "Remove protection".

### Trash

The **Trash** tab lets you **Restore** or **Delete permanently**.

Delete permanently is irreversible from the app. The file remains in GitHub's git history.

### Protect

A **protected** file (🔒) asks for a second confirmation to go to the trash and another to be deleted completely.

The mark is saved in the repository (`_ipad-cad.json`, inside the configured folder). That is why it applies on all your devices and travels with the file when it is renamed or moved.

### Move, rename and batches

Moving and renaming create the destination and then delete the original. If something fails halfway, you are left with an extra copy, but the file is never lost.

Each operation is a commit. In large batches, GitHub may throttle consecutive writes. The notice lists what could not be done.

### Current drawing

Above the list appears **Current drawing**: the automatic save of this device. It shows the time of the last save and how many elements it has, with "Save to GitHub" and "Discard and start new".

It exists only on this device and reopens by itself when the app starts.

### Date, search and sort

- **Date:** each file shows the **date of its last change**. The app requests it from GitHub in the background, one per file. A renamed or restored file counts from that move.
- **Search box:** filters by name, ignoring case and accents. What the filter hides is not selected and does not receive actions.
- **Sort:** the button toggles name / date (most recent first).

## Save / Open

The app saves the drawing to an **.acad** file and asks you for the name. Inside it is JSON, so any text editor opens it, but the own extension lets you recognize it. Drawings saved earlier as .json still open the same way, and you can also link or list them in GitHub.

In addition, the app remembers the last drawing **only in this browser**. Save an .acad to back it up.

### Google Drive, iCloud and other folders

**On iPad, iPhone and Android**, **Save** (and also the PNG, PDF, SVG and DXF exports) opens the system **Share** sheet. **Save to Files** lets you choose the folder: Google Drive (with the Google Drive app installed), iCloud or the device. **Open** uses the system file picker, which also shows Google Drive.

**On a PC**, Chrome and Edge open the system **Save as** dialog to choose the folder. With **Google Drive for desktop** installed, you can choose the Google Drive folder (drive G: on Windows). In other browsers the file is downloaded. To open, the file picker also reaches that folder.

If the file takes a while to generate (a large PDF), «… is ready» appears with the **Save or share…** button (on a PC, **Save…**). The system asks for a new tap or click to open the sheet or the dialog.

## Device data

![Data](../icons/folder-open.svg) **File → Data…** shows the data folder of this device, shared by all drawings. It holds the texts saved by `wfile(valor, Nombre)` and read by `rfile(Nombre)` (see [Data between drawings](funciones.md#data-between-drawings)), and the audio files.

### Import and manage

**Import…** adds a file. For an audio file, the app asks you for a name. Then it reduces the audio to one channel, 16 kHz and 8 bits (about 16 KB per second). The audio plays with `play("nombre")` (see [Sounds](funciones.md#sounds)).

Each item can be **tested** (audio), **exported** and **deleted**.

### What travels with the drawing

- **When saving:** a drawing carries the audio files it names in quotes (also inside a library).
- **When opening:** the app restores the audio files if they are missing on the device. It does not overwrite one that already exists with that name: if it is different, it warns and uses the one on the device.
- **Names built from a variable:** a name built from a variable, such as `play(n)`, is not detected and does not travel with the drawing.
- **`wfile` texts:** they do not travel with the drawing.

## PNG

![PNG](../icons/png.svg) **PNG** is an image of the drawing.

![SVG](../icons/svg.svg) **SVG**: vector.

## PDF

![PDF](../icons/pdf.svg) **PDF** creates a PDF file with one sheet per page of the drawing and saves it like any other file (on iPad: Downloads, or Share → Save to Files).

- **Vector**: lines, fills, graphs and equations stay sharp at any zoom. The text can be selected and searched.
- **Sheet size**: each sheet has the exact page size (letter or A4), with no added margins or headers. Whatever falls outside the sheet does not appear. Without a page, a single sheet the size of the drawing comes out.
- **Fonts**: they are embedded in the PDF. TeX Gyre Termes replaces Times (the same design and the same widths; it is the one used for equations). Liberation replaces Helvetica/Arial and Courier New (only the letters used). Both measure the same as the screen fonts, so the text sits in the same place. The math symbols they lack (∇, ∈, ⇒, ℝ…) come from STIX Two Math, in a single style (no bold or italic). Other fonts (Palatino, Optima, the handwritten ones…) come out in the closest Liberation, fitted to the same width. A letter that none of them has is replaced by the closest one (for example `⋅` by `·`). If there is no replacement, the final message names it.
- **Line widths and lettering**: line widths and the lettering of dimensions and graphs come out as they look on screen at actual size.
- **Graphs being calculated**: if a graph is still being calculated, the PDF waits until it finishes.
- **First time**: the app downloads the fonts (between 140 and 400 KB per style). After that it works offline. The symbol font is downloaded with the first PDF that needs it; if there is no connection that day, the PDF comes out without those symbols and the final message names them.

## SVG CUT

![SVG for laser cutting](../icons/laser.svg) **SVG CUT** (laser cutting): SVG at real scale in mm.

Each *line class* (type, color and width) is assigned to:

- **Cut** (cut color, red by default).
- **Mark** (another color, for example folds).
- **Skip.**

The file has two groups, "cut" and "mark". Dimensions, texts, points and fills are not exported.

## Export to ONELAB

![ONELAB](../icons/onelab.svg) **ONELAB (.zip)** takes a drawing and its equation to [ONELAB](https://onelab.info), a free finite element program. The `.zip` holds two files: the `.geo` (the shape, for Gmsh) and the `.pro` (the equation, for GetDP). It works in 2D. You write the equation, so it serves for bars, plates, heat, electricity, magnetism or several at once.

**Examples** (in Spanish):

- Bars: [Open the example](../../ejemplos/grua-onelab.acad), a wall crane with two bars.
- Plate: [Open the example](../../ejemplos/placa-onelab.acad), a plate with a hole.
- Two materials: [Open the example](../../ejemplos/microcinta-onelab.acad), the capacitance of a copper line on a substrate.

### How to open it

- **ONELAB web app** (in the browser, also on the iPad): open `onelab.info/webapp/onelab.html`, use «Open model» and choose the `.zip`.
- **ONELAB installed**: unzip the `.zip` and open the `.pro`.

### Solving without leaving A-CAD

This is experimental. Below the model write `S:femsolve(m)=`, where `m` is your `FEModel`. A-CAD solves it with Gmsh and GetDP, the same programs ONELAB uses, and solves it again when you change the model.

- `S` is 1 when it finishes. If it fails it is 0, and `S.error=` gives the reason.
- Read the results as you asked for them in the `FEModel` list: `S.u(B)=`, `S.N_{BA}=` or `S.max(vm)=`. `S.time=` gives the seconds it took.
- The first time it downloads the engine, about 8 MB. After that it works offline.
- Maps are shown in a graph: `Map(S.vm)` for colors and `Arrows(S.u)` for arrows. Read [Color maps and arrows](09-simulaciones-graficas.md#color-maps-and-arrows). They are saved with the drawing.
- You can solve several models in a drawing with distinct names, for example `S1:femsolve(m1)=` and `S2:femsolve(m2)=`. A-CAD solves one at a time. Identical calls share a result. Removing its last call removes that result from the saved drawing. [Open the example](../../ejemplos/placa-fem.acad).
- A calculation longer than 5 minutes is stopped. To stop it earlier, delete that line.

### Comparing several cases

To see how a result changes with the area and the force, build the models in a `%` block. With `Areas:[100, 200, 300]'mm^2` and `Fuerza:[10, 20, 30]'kN`, and an equation that uses `A_{b}` and `F`:

```
%
for i in 1..3:
  A_{b}: Areas_(i)
  for j in 1..3:
    F: Fuerza_(j)
    m_(i; j): FEModel(Steady(Ec); [c1; c2]; [u(B); σ(A); W]; 1/10)
    S_(i; j): femsolve(m_(i; j))
```

- `S_(2; 3).W=` reads one case: the second area with the third force. `S.W=` gathers them in a matrix, with one row per area. With a single index, `S_(k)`, it gives a column. If the result is a vector, such as `u(B)`, there is one row per case. With two indices, each position holds its vector: `S.u(B)=` shows them all and `(S.u(B)_(2,3))_(1)=` reads one component. For a table of a single component, ask for `u_x(B)` in `FEModel` and read `S.u_x(B)=`.
- It also works in a graph: `Diagram(S_(2; 3).M)`.
- `S_1` is the same as `S_(1)`, so you can write the cases one by one on the sheet and read `S.W=`.
- The block follows its steps in order, as if you wrote them on the sheet. Below it, `A_{b}` and `F` keep their last value.
- It accepts `for`, `if` and assignments. `FEModel` and `femsolve` do not go inside a function.
- A dimension cannot be changed in the block. If the load is an arrow called `P`, multiply it in the equation, `λ*P*w(B)`, and change `λ`.
- Each block solves up to 100 cases, one at a time. Each map takes space in the drawing: if you compare many cases, ask for numbers.

### Choosing and viewing a mesh

`S:femsolve(m)=` uses automatic meshing. To compare two meshes of the same model, keep that line and add

```
M1:Mesh([Placa; T]; [5'mm; 0.2'mm])
S2:femsolve(m; M1)=
```

Give each region a target size with units. This requests 5 mm on the plate and local refinement to 0.2 mm near point T. Gmsh adjusts the size to curves and neighboring regions. For one region use `M1:Mesh(Placa; 5'mm)`.

To request exactly 20 elements on a line with no internal splits, write `M1:Mesh(Viga; Divisions(20))`. In a group the count applies to each line. In a pair of periodic edges it is enough to ask for it on one: both take the same mesh. A bare number such as `20` raises an error. An axial-only bar needs a single element because intermediate nodes would be free to move sideways. If it is attached to a plate with the same unknown, the plate holds those nodes and it can take several.

Enter `MeshPlot(S2.mesh)` in a graph to see the actual mesh edges. You can add `Map(S2.vm)` in the same graph. Use another graph for the mesh of S. The mesh is for plotting only. Read counts with `S2.nodes=` and `S2.elements=`.

If the estimate exceeds 30,000 elements, A-CAD asks for confirmation before meshing. If the actual count exceeds this limit without a prior warning, it asks before running GetDP. If you cancel, press **Retry FEM** in the status bar to request the calculation again with the same inputs.

If saved maps or meshes were omitted due to limited space, **Retry FEM** recalculates the affected solutions one at a time. Numerical results remain available. The size limit applies again when saving.

Maps and meshes across all solutions share a limit of two million characters per drawing. If they exceed this limit, A-CAD omits meshes first and then maps, starting with the oldest solutions. The graph identifies missing data. Numerical results are preserved. If the browser has less space available, autosave may omit additional graphics from the recovery copy.

Older results open without recomputing. If they lack mesh edges, solve with a different mesh to see it.

### What the drawing needs

This section and the next one explain bars. What changes for a plate is in [Plates](#plates), for a beam in [Beams](#beams), and the rest in [Other equations](#other-equations).

- **Bars**: lines inside a named group, for example `Barras`. One line is one bar; where bars meet, they share the point.
- **Named points**: those with a support, a load or a result, for example `A`, `B` and `C`.
- **Data**: ordinary variables with their unit, for example `$A_{b}:1'cm^2$`.
- **Load**: a vector with its magnitude, touching the point where it acts.
- **Model**: a few formulas, in any text you like and between `$`, like any calculation.

### How to write the model

| Part | Example | Rule |
|---|---|---|
| Unknown | `u:UnknownFun(Barras; [1'mm; 1'mm])` | The displacement of each point of the group `Barras`: two components, x and y, each with its unit. `[1; 1]'mm` also works. |
| Test function | `w:TestFun(u)` | The imaginary displacement that multiplies each term of the equation. |
| Equation | `Ec::int_(Barras) (E_{al}*A_{b}*ε(u)*ε(w)) == F*w(B)` | What goes inside the integral needs parentheses. |
| Supports | `c1::u(A) == 0` | At a point or on an edge. Also `c2::u_y(C) == 0` (roller) or `c3::u_y(B) == -2'mm`. If the name has braces, the component goes with parentheses: `(u_{1})_y(C) == 0`. |
| Results | `N::E_{al}*A_{b}*ε(u)` | Optional. The unit is chosen at the end: `σ::E_{al}*ε(u)'MPa`. |
| Model | `m:FEModel(Steady(Ec); [c1; c2]; [u; N; σ; u(B)]; 1/10)` | Puts it all together: how the equation is solved, supports, results, scale and, if needed, [origin](#the-origin-of-the-model). Without a scale, it is 1. |

- You choose the names (`u`, `w`, `Ec`, `c1`, `N`, `m`). `UnknownFun`, `TestFun` and `FEModel` are written like this, with their capital letters. Each part is defined before it is used, in reading order.
- `u`, `w` and `m` are defined with one `:`. The equation, the supports and the results are formulas and take two, `::`.
- A support only counts if it is in the list of `FEModel`. If you define one and leave it out, the app warns you when exporting.
- The scale is compared with the dimensions. If they disagree, nothing is exported.
- `ε(u)` is the stretch of the bar per unit length. The equation also accepts temperature (`ε(u)-α*ΔT`), springs (`k*u(B)*w(B)`), distributed weight (`int_(Barras) (-q*w_y)`) and elastic support (`int_(Barras) (c*u*w)`).
- The data have the values they had where `FEModel` was defined. Exporting an ONELAB ZIP still requires a single model.

### The origin of the model

The origin (0; 0) is the **lower left corner** of the model, not that of the sheet. The axes of its [maps](09-simulaciones-graficas.md#color-maps-and-arrows), the place of a maximum (`S.vmax_x`) and the files for ONELAB are measured from there. This way the axes show the dimensions of the part, and moving it on the sheet does not change the result.

**If the model uses `x` or `y`, you have to say where they are measured from.** Name a point of the drawing, for example `O`, and type it at the end, after the scale:

`m:FEModel(Steady(Ec); [c1; c2]; [T; q]; 1/2; O)`

- In a part of revolution `x` is the radius, so `O` goes on the axis: `Ec::int_(Tubo) (k*grad(T)·grad(w)*x) == 0`.
- The point does not have to touch the part. It also works when you want another origin, such as the center of a disk.

### Beams

A bar only stretches. A beam also bends, and for that the equation needs another unknown: the rotation of the section, `θ`. The kind of part comes from the equation, not from the name of the group.

| Part | Example | Rule |
|---|---|---|
| Displacement | `u:UnknownFun(Barras; [1'mm; 1'mm])` | On every line, whether bar or beam. |
| Rotation | `θ:UnknownFun(CB; 1)`, `ψ:TestFun(θ)` | Only on the beams, here the line `CB`. Positive counterclockwise. |
| Stretching | `int_(Barras) (E_{a}*A_{b}*ε(u)*ε(w))` | Same as in bars. |
| Bending | `int_(CB) (E_{a}*I_{z}*κ(θ)*κ(ψ))` | `κ(θ)` is the curvature and `I_{z}` is the second moment of area of the section. |
| Shear | `int_(CB) (5/6*G_{a}*A_{b}*γ(u; θ)*γ(w; ψ))` | `γ(u; θ)` is the slope of the beam minus its rotation. `5/6` is the factor of a rectangular section. |
| Fixed end | `c1::u(C) == 0`, `c2::θ(C) == 0` | Without `c2`, the beam can rotate at `C`: it is a pin. |
| Moment at the support | `M_{C}::reaction(θ; C)` | It is exact with any mesh. |

The equation is the sum of the three terms, and the load goes on the other side, for example `== F*w(B)`, or `== int_(CB) (-q*w_y)` if it is distributed. A moment at a point is written `M_{o}*ψ(B)`.

- **Sloping or vertical beam, or a frame**: the equation does not change. `κ` and `γ` follow the line.
- **Joining a beam and a bar**: they share the point. Since the bar has no `θ`, the joint is a pin.
- **Joining two beams**: with the same `θ` the joint is rigid. For a pin between them, use two rotations, `θ_{1}` on one and `θ_{2}` on the other.
- **Beam with no force along it**: the sideways displacement is enough, `v:UnknownFun(CB; 1'mm)`, and the stretching term is not needed.
- **Accuracy**: with 4 elements the deflection of a cantilever comes out 1.6 % short; with 8, 0.4 %. You choose it with `Mesh(CB; Divisions(8))`.
- **Moment and shear along the beam**: `M::E_{a}*I_{z}*κ(θ)'(N*m)` and `V::5/6*G_{a}*A_{b}*γ(u; θ)`. Ask for them in the model and draw them with `Diagram(S.M)`. You can also ask for `M(C)`, `max(M)` and `min(M)`.
- **Signs**: they follow the direction in which `Diagram` travels along the line: left to right, bottom to top in a vertical one, and clockwise in a ring. In a horizontal beam, `M` is positive if it bends like a U. It does not matter which end you started drawing from. At a corner the sign can change from one line to the other, because each has its own direction, and `M(C)` gives the value of only one of them. The diagram shows both.
- **Accuracy of the moment**: A-CAD takes it from the equilibrium of each element, with the same equation that GetDP solved. It comes out without steps, and at a support it gives the same value as `reaction`, also if the section changes along the beam. If the load changes a lot inside an element, A-CAD tells you to use more elements. The warning only looks at the moment between nodes, not at the error of the whole solution: for that, compare with a finer mesh. A very narrow load can fall between the points it looks at: give it a mesh with several elements inside it.
- **`max` and `min` on a line**: they are also searched inside each element, with the formula, and `S.max_x` gives the place. In a bar, `min(norm(u))` finds the point that barely moves even if the bar is a single element. A formula that goes up and down several times inside an element needs more elements. `Map` and `Diagram` draw that same peak. Only at a corner, such as the zero of `abs(S.M)`, can their largest or smallest value differ a little. An unknown only exists on its region and where its equation takes it: asking for `v(Q)` elsewhere, or placing a support or a load there, gives a warning. This is only done with `Steady` and a linear equation, on lines without a condition along their whole length, such as `θ(Viga) == const`. In the other cases the curvature is constant in each element, and the moment comes out in steps.
- **With `grad` too**: the curvature of a horizontal beam is `grad(θ)·[1;0]`, and its shear is `grad(u_y)·[1;0]-θ`.

Three drawings to start from (their text is in Spanish):

- [Fixed portal frame](../../ejemplos/portico.acad): two columns and a beam with rigid corners, a distributed load and a push. It compares with the hand solution and checks equilibrium.
- [Beam with a tie](../../ejemplos/viga-y-tirante.acad): a beam and a bar in the same equation, with the beam pinned or fixed at the wall.
- [Convergence](../../ejemplos/convergencia-viga.acad): a cantilever with 1, 2, 4, 8 and 16 elements against the exact solution.

### Plates

The region of the model is a **named fill**. What is filled is material, and an outline inside it is a hole.

1. Select the edge of the part and its holes, and create the fill.
2. Double-tap the fill and type its **Name**, for example `Placa`.
3. Name the edges that carry a support or a load, for example `Izq` and `Der`. An edge can be a line, an arc, a circle, an ellipse, a spline or a group of them.

| Part | Example | Rule |
|---|---|---|
| Unknown | `u:UnknownFun(Placa; [1'mm; 1'mm])` | The displacement of each point of the plate. |
| Material | `D::E_{al}/(1-ν^2)*[1, ν, 0; ν, 1, 0; 0, 0, (1-ν)/2]` | The matrix that turns strains into stresses. This one is for a thin plate; you write it, so it can be another one. |
| Equation | `Ec::int_(Placa) (ε(w)^T*D*ε(u)*t) == int_(Der) (p^T*w*t)` | `t` is the thickness and goes on both sides. `p` is the load per area, a vector: `p:[100; 0]'MPa`. |
| Supports | `c1::u_x(Izq) == 0` | On an edge or at a point. |
| Stresses | `σ::D*ε(u)'MPa` | `σ_1` goes in x, `σ_2` in y, and `σ_3` is the shear. |
| Model | `m:FEModel(Steady(Ec); [c1; c2]; [σ; vm; σ(T); max(vm); u]; 1/2)` | Same as with bars. |

- `ε(u)` is the vector `[ε_x; ε_y; γ_xy]`. The shear is the full angle.
- The vector on the left of a product is written transposed, `ε(w)^T*D*ε(u)`, or with the dot product.
- What you can ask for: `σ` or `vm` give a map, `σ(T)` gives the value at point `T`, `max(vm)` gives the largest value and its place, and `u` gives the deformed plate. `min( )`, `abs( )` and `sqrt( )` also work.
- When it finishes, ONELAB shows the first map. The others are turned on in its panel, under **Post-processing**. The mesh lines are hidden so the color can be seen: they come back with **Options → Mesh → 2D element edges**.
- The von Mises stress is one more formula: `vm::sqrt(σ_1^2-σ_1*σ_2+σ_2^2+3*σ_3^2)`.
- The equation also accepts weight (`int_(Placa) (b^T*w*t)`), temperature (`D*(ε(u)-ε_{0})`), a force at a point (`F*w(B)`) and an edge on springs (`int_(Izq) (k*u_x*w_x*t)`).

**How accurate it is.** It depends on the mesh. In the ONELAB panel, **Mesh** has two values: the size of the elements and how many fit in one turn of an arc. In the example, the stress next to the hole is about 1 % off the handbook formula. For another part, repeat the calculation with smaller elements: if the value barely changes, it is good. If it keeps growing, it is at a corner that goes into the material, at the end of a fixed edge or at a force applied at a point. There the stress has no value. A corner is solved by rounding it with an arc; in the other two cases, read the stress away from that spot.

**What it does not do yet:** a pressure perpendicular to a curved edge, a plate that bends out of its plane and 3D parts.

### Other equations

Nothing is tied to one kind of physics: the regions, the unit of the unknown and the equation change. These are the pieces added to the previous ones.

| Part | Example | Rule |
|---|---|---|
| Several regions | `v:UnknownFun([Aire; Sustrato]; 1'V)` | Each region is a named fill. Two neighboring regions share the edge and none overlaps another: if one goes inside another, the outer fill has it as a hole. |
| Material per region | `k:RegionFun([Aire; Sustrato]; [ε_{0}; 9.8*ε_{0}])` | One value per region, in the same order. |
| Unknown | `T:UnknownFun(Pieza; 1'K)` | A number, or a vector such as `[0; 0; 1'Wb/m]`. A 0 removes that component. |
| Operators | `grad(v)`, `curl(a)`, `ε(u)`, `deriv(T; t)`, `norm(…)` | `·` is the dot product and `×` the cross product. `grad(v)` is drawn ∇v. |
| Conditions | `v(Der) == 1'V`, `v(Der) == const` | `const` is a value equal along the whole edge, which is calculated. `v(Arriba) == v(Abajo)` repeats one edge on the other. `T(Pieza; 0) == 293'K` is the initial value. |
| To infinity | `Inf:InfiniteShell(Aro; 4'cm; 6'cm)` | A fill between two circles with the same center. It is used as one more region. The radii are compared with the drawing. |
| Results | `v`, `T(Q)`, `max(T)`, `reaction(v; Der)`, `int_(Pieza) (q)` | `reaction` gives the total that enters through an edge with a fixed value: the current, the charge, the heat or the force. On a line, `int_(Der) (v)` adds up the value of `v`. Of `grad(v)` only the part along the line is known there: if the formula uses the part across it, it gives an error. For the flux through an edge with a fixed value use `reaction`. If `v` is also declared on the line, as in `UnknownFun([Placa; Der]; 1)`, on `Der` its `grad` is only the change along it. |

The first argument of `FEModel` says how it is solved. It is always written:

| Step | What it does |
|---|---|
| `Steady(Ec)` | No changes in time. |
| `Harmonic(Ec; 50'Hz)` | At one frequency. The imaginary unit is `1i`, and a value comes out with its real and imaginary parts. |
| `Transient(Ec; [0; 10's]; 1's)` | Step by step in time: the interval and how long each step lasts. |
| `Modes(Ec; 6)` | The first natural modes and their frequency. The equation has `deriv(u; t; 2)`. |
| `Iterate(Steady(Ec); 1e-6; 30)` | Repeats until the result settles. It is needed if the material depends on the unknown. |

Several equations in a list are solved together: `Steady([E1; E2])`. Several steps in a list go one after the other: `[Steady(E1); Steady(E2)]`.

- Before you trust a model of your own, try it on a case with a known formula. The app checks the units and the shape, not whether the equation describes what you want.
- On the edge between two materials, a stress or a field can have two values. If you ask for the value at a point of that edge, you get the one from one of the sides.
- In `Modes`, the modes of a part without supports and very high frequencies may need other search data: change them in the `eigen.par` file of the `.zip`.

### How each result is shown

The list of results in `FEModel` says what to show. The app chooses how to show it, from what each result gives:

| Result | Example | How it is shown |
|---|---|---|
| A number at each point | `v`, `T`, `norm(E_{c})` | A color map. |
| A vector | `grad(v)`, `curl(a)`, `-k*grad(T)` | Arrows. To see its size in colors, ask for `norm( )` too. |
| An unknown that is a vector of lengths | `u` | The deformed part, exaggerated so that it can be seen. The color and the scale give the real value. |
| Stresses and strains | `σ`, `ε(u)` | One map per component. |
| A value | `T(Q)`, `max(vm)`, `reaction(v; Der)` | A number in the panel. |

On opening you see the first map of the list. Turn the others on in **Post-processing**. If you change the style in ONELAB, it isn't saved in the drawing.

**You get only what you ask for.** The app adds no results of its own. These are written the same way in any model:

- **The mean value over a part**: `N_{BA}::(int_(BA) (N))/(int_(BA) (1))`. In a bar it is its force, as a number in the panel.
- **An energy check**: `W_{i}::int_(Barras) (N*ε(u))` and `W_{e}::F*u(B)`. They are the work stored by the structure and the work of the load, and they must be equal if the supports don't move.

### GetDP code

It is optional. What the equation and the results cannot say is written as GetDP code: a line **GetDP Operation:** with a code block below it. It goes to the `.pro` as is. The parts are Group, Function, Constraint, Equation, Quantity and Operation; with just **GetDP:**, it goes at the end of the file. The app does not check that code.

### What you change in ONELAB

The data appear in the ONELAB panel and can be changed there. The shape and the direction of the load are changed in the drawing, and you export again.

### Messages

What is badly written is marked with ⚠ next to the formula, and the reason appears in the status bar when you edit the text. When exporting, the shape is checked: a structure that moves, an edge that does not close, a missing support, a scale that does not match. If something is wrong, the app does not export and says what to correct. If something is only doubtful, it shows it and lets you export.

- With bars it does not compute bending or check buckling of the compressed ones.
- The energy check detects a badly solved system, **not** a badly written equation.

---

[← 10. Style, layers and view](10-estilo-capas-y-vista.md) · [Index](README.md) · [12. Keyboard shortcuts →](12-atajos-de-teclado.md)
